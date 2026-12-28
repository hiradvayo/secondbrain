from tests.integration.conftest import PASSWORD


def register(browser, invite, email="new@example.com"):
    return browser.request(
        "POST",
        "/auth/register",
        json={"invite": invite, "email": email, "password": PASSWORD, "display_name": "New"},
    )


def login(browser, email, password=PASSWORD):
    return browser.request("POST", "/auth/login", json={"email": email, "password": password})


def test_registration_needs_a_valid_invite(browsers, make_invite):
    assert register(browsers(), "made-up").status_code == 403
    assert register(browsers(), make_invite(days=-1)).status_code == 403
    assert register(browsers(), make_invite(email="someone@example.com")).status_code == 403


def test_invite_works_only_once(browsers, make_invite):
    invite = make_invite()
    assert register(browsers(), invite).status_code == 201
    assert register(browsers(), invite, "second@example.com").status_code == 403


def test_email_is_unique_whatever_its_case(browsers, make_invite):
    assert register(browsers(), make_invite()).status_code == 201
    response = register(browsers(), make_invite(), "NEW@example.com")
    assert response.status_code == 409
    assert response.json()["code"] == "email_taken"


def test_login_logout(signed_up, browsers):
    _, user = signed_up()
    browser = browsers()
    assert login(browser, user["email"]).status_code == 200
    assert browser.request("GET", "/auth/me").json()["id"] == user["id"]
    assert browser.request("POST", "/auth/logout").status_code == 204
    assert browser.request("GET", "/auth/me").status_code == 401


def test_session_cookie_is_protected(signed_up, browsers):
    _, user = signed_up()
    cookies = login(browsers(), user["email"]).headers.get_list("set-cookie")
    session = next(c for c in cookies if c.startswith("sb_session="))
    assert "HttpOnly" in session and "SameSite=lax" in session


def test_wrong_password_and_unknown_email_look_the_same(signed_up, browsers):
    _, user = signed_up()
    wrong = login(browsers(), user["email"], "not-the-password")
    unknown = login(browsers(), "nobody@example.com", "not-the-password")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_password_guessing_is_limited(signed_up, browsers):
    _, user = signed_up()
    browser = browsers()
    codes = [login(browser, user["email"], "wrong-guess").status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_requests_from_other_sites_are_refused(signed_up):
    browser, _ = signed_up()
    body = {"display_name": "Changed"}
    assert (
        browser.request("PATCH", "/auth/me", json=body, origin="http://evil.test").json()["code"]
        == "bad_origin"
    )
    assert browser.request("PATCH", "/auth/me", json=body, origin=None).status_code == 403
    assert browser.request("PATCH", "/auth/me", json=body, csrf=False).json()["code"] == "bad_csrf"
    assert browser.request("PATCH", "/auth/me", json=body).status_code == 200


def test_changing_password_signs_out_other_devices(signed_up, browsers):
    first, user = signed_up()
    second = browsers()
    assert login(second, user["email"]).status_code == 200

    changed = first.request(
        "POST",
        "/auth/password",
        json={"current_password": PASSWORD, "new_password": "a-different-password"},
    )
    assert changed.status_code == 204
    assert first.request("GET", "/auth/me").status_code == 200
    assert second.request("GET", "/auth/me").status_code == 401
    assert login(browsers(), user["email"]).status_code == 401


def test_one_user_cannot_revoke_anothers_session(signed_up):
    alice, _ = signed_up()
    bob, _ = signed_up()
    alice_session = alice.request("GET", "/auth/sessions").json()[0]["id"]

    assert bob.request("DELETE", f"/auth/sessions/{alice_session}").status_code == 404
    assert [s["current"] for s in bob.request("GET", "/auth/sessions").json()] == [True]
    assert alice.request("GET", "/auth/me").status_code == 200


def test_delete_account(signed_up, browsers):
    browser, user = signed_up()
    assert browser.request("DELETE", "/auth/me", json={"password": "nope"}).status_code == 403
    assert browser.request("DELETE", "/auth/me", json={"password": PASSWORD}).status_code == 204
    assert login(browsers(), user["email"]).status_code == 401


def test_only_admins_manage_invites(signed_up, browsers):
    member, _ = signed_up()
    admin, _ = signed_up(admin=True)

    assert browsers().request("GET", "/invites").status_code == 401
    assert member.request("POST", "/invites", json={}).status_code == 403

    created = admin.request("POST", "/invites", json={})
    assert created.status_code == 201
    assert register(browsers(), created.json()["token"]).status_code == 201


def test_admin_can_revoke_an_invite(signed_up, browsers):
    admin, _ = signed_up(admin=True)
    created = admin.request("POST", "/invites", json={}).json()
    assert admin.request("DELETE", f"/invites/{created['id']}").status_code == 204
    assert register(browsers(), created["token"]).status_code == 403
