import pytest

NOTE = {"type": "note", "title": "Spaced repetition", "content": "## Why\n\nReview **later**."}


def create(browser, **fields):
    response = browser.request("POST", "/items", json=NOTE | fields)
    assert response.status_code == 201, response.text
    return response.json()


def titles(browser, query=""):
    return [item["title"] for item in browser.request("GET", f"/items{query}").json()["items"]]


@pytest.mark.parametrize("kind", ["note", "link", "article", "idea", "quote", "resource"])
def test_every_type_can_be_created_edited_and_deleted(signed_up, kind):
    browser, _ = signed_up()
    item = create(browser, type=kind, source_url="https://example.com/a")

    changed = browser.request("PATCH", f"/items/{item['id']}", json={"title": "New title"})
    assert changed.json()["title"] == "New title"
    assert changed.json()["content"] == NOTE["content"]
    assert browser.request("DELETE", f"/items/{item['id']}").status_code == 204
    assert browser.request("GET", f"/items/{item['id']}").status_code == 404


def test_signing_in_is_required(browsers):
    assert browsers().request("GET", "/items").status_code == 401
    assert browsers().request("POST", "/items", json=NOTE).status_code == 401


@pytest.mark.parametrize(
    "url", ["javascript:alert(1)", "data:text/html,x", "example.com", "https://a b.com"]
)
def test_only_web_addresses_are_accepted(signed_up, url):
    browser, _ = signed_up()
    body = NOTE | {"type": "link", "source_url": url}
    assert browser.request("POST", "/items", json=body).status_code == 422


def test_a_link_needs_an_address(signed_up):
    browser, _ = signed_up()
    response = browser.request("POST", "/items", json=NOTE | {"type": "link"})
    assert response.json()["code"] == "link_needs_url"
    item = create(browser, type="link", source_url="https://example.com")
    cleared = browser.request("PATCH", f"/items/{item['id']}", json={"source_url": ""})
    assert cleared.status_code == 422


def test_null_is_refused(signed_up):
    browser, _ = signed_up()
    item = create(browser)
    response = browser.request("PATCH", f"/items/{item['id']}", json={"title": None})
    assert response.status_code == 422


def test_others_cannot_reach_your_items(signed_up):
    alice, _ = signed_up()
    bob, _ = signed_up()
    item = create(alice, tags=["private"])
    path = f"/items/{item['id']}"

    assert bob.request("GET", path).status_code == 404
    assert bob.request("PATCH", path, json={"title": "taken"}).status_code == 404
    assert bob.request("DELETE", path).status_code == 404
    assert bob.request("POST", f"{path}/view").status_code == 404
    assert titles(bob) == []
    assert bob.request("GET", "/tags").json() == []
    tag = item["tags"][0]["id"]
    assert titles(bob, f"?tag={tag}") == []
    assert bob.request("DELETE", f"/tags/{tag}").status_code == 404
    assert titles(alice) == [NOTE["title"]]


def test_tags_ignore_case_and_are_counted(signed_up):
    browser, _ = signed_up()
    create(browser, title="one", tags=["Learning", "learning", "یادگیری"])
    create(browser, title="two", tags=["LEARNING"])

    tags = {t["name"]: t["count"] for t in browser.request("GET", "/tags").json()}
    assert tags == {"Learning": 2, "یادگیری": 1}


def test_rename_and_delete_tags(signed_up):
    browser, _ = signed_up()
    item = create(browser, tags=["a", "b"])
    a, b = item["tags"]

    assert browser.request("PATCH", f"/tags/{a['id']}", json={"name": "B"}).status_code == 409
    assert browser.request("PATCH", f"/tags/{a['id']}", json={"name": "c"}).status_code == 200
    assert browser.request("DELETE", f"/tags/{b['id']}").status_code == 204
    kept = browser.request("GET", f"/items/{item['id']}").json()["tags"]
    assert [t["name"] for t in kept] == ["c"]


def test_filters(signed_up):
    browser, _ = signed_up()
    create(browser, title="note", tags=["x"])
    create(browser, title="idea", type="idea", is_favorite=True)

    assert titles(browser, "?type=idea") == ["idea"]
    assert titles(browser, "?favorite=true") == ["idea"]
    tag = browser.request("GET", "/tags").json()[0]["id"]
    assert titles(browser, f"?tag={tag}") == ["note"]


def test_pages_do_not_repeat_or_skip(signed_up):
    browser, _ = signed_up()
    for number in range(5):
        create(browser, title=str(number))

    seen, cursor = [], ""
    while True:
        page = browser.request("GET", f"/items?limit=2{cursor}").json()
        seen += [item["title"] for item in page["items"]]
        if not page["next_cursor"]:
            break
        cursor = f"&cursor={page['next_cursor']}"
    assert seen == ["4", "3", "2", "1", "0"]
    assert browser.request("GET", "/items?cursor=nonsense").status_code == 422


def test_favouriting_and_viewing_do_not_count_as_edits(signed_up):
    browser, _ = signed_up()
    item = create(browser)
    path = f"/items/{item['id']}"
    browser.request("PATCH", path, json={"is_favorite": True})
    assert browser.request("POST", f"{path}/view").status_code == 204
    assert browser.request("GET", path).json()["updated_at"] == item["updated_at"]


def test_excerpt_is_plain_text(signed_up):
    browser, _ = signed_up()
    create(browser, content="# Head\n\n- **bold** [site](https://example.com)")
    assert browser.request("GET", "/items").json()["items"][0]["excerpt"] == "Head bold site"


def test_a_tag_disappears_with_its_last_item(signed_up):
    browser, _ = signed_up()
    first = create(browser, tags=["shared", "only-first"])
    second = create(browser, tags=["shared", "only-second"])

    def names():
        return [tag["name"] for tag in browser.request("GET", "/tags").json()]

    browser.request("PATCH", f"/items/{first['id']}", json={"tags": ["shared"]})
    assert names() == ["only-second", "shared"]
    browser.request("DELETE", f"/items/{second['id']}")
    assert names() == ["shared"]
