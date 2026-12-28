"""The database must keep users apart even if application code forgets to."""

import psycopg
import pytest


@pytest.fixture
def two_users(clean):
    """Alice has an item and a collection; Bob has nothing of his own."""
    with psycopg.connect(clean["owner"], autocommit=True) as db:
        alice, bob = (
            db.execute(
                "INSERT INTO users (email, password_hash, display_name) "
                "VALUES (%s, 'x', %s) RETURNING id",
                (f"{name}@example.com", name),
            ).fetchone()[0]
            for name in ("alice", "bob")
        )
        item = db.execute(
            "INSERT INTO items (user_id, type, title) VALUES (%s, 'note', 'secret') RETURNING id",
            (alice,),
        ).fetchone()[0]
    return {"url": clean["app"], "alice": alice, "bob": bob, "item": item}


def as_user(url, user_id):
    db = psycopg.connect(url)
    db.execute("SELECT set_config('app.user_id', %s, true)", (str(user_id or ""),))
    return db


def test_the_application_role_is_restricted(two_users):
    with psycopg.connect(two_users["url"]) as db:
        row = db.execute(
            "SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user"
        ).fetchone()
    assert row == ("secondbrain_app", False, False)


@pytest.mark.parametrize("who", ["bob", None])
def test_others_cannot_see_or_change_rows(two_users, who):
    with as_user(two_users["url"], who and two_users[who]) as db:
        assert db.execute("SELECT count(*) FROM items").fetchone()[0] == 0
        assert db.execute("UPDATE items SET title = 'taken'").rowcount == 0
        assert db.execute("DELETE FROM items").rowcount == 0


def test_the_owner_sees_their_rows(two_users):
    with as_user(two_users["url"], two_users["alice"]) as db:
        assert db.execute("SELECT title FROM items").fetchall() == [("secret",)]


def test_cannot_create_rows_for_someone_else(two_users):
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        with as_user(two_users["url"], two_users["bob"]) as db:
            db.execute(
                "INSERT INTO items (user_id, type, title) VALUES (%s, 'note', 'planted')",
                (two_users["alice"],),
            )


def test_cannot_put_anothers_item_in_your_collection(two_users):
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        with as_user(two_users["url"], two_users["bob"]) as db:
            collection = db.execute(
                "INSERT INTO collections (user_id, name) VALUES (%s, 'mine') RETURNING id",
                (two_users["bob"],),
            ).fetchone()[0]
            db.execute(
                "INSERT INTO collection_items (user_id, collection_id, item_id) "
                "VALUES (%s, %s, %s)",
                (two_users["bob"], collection, two_users["item"]),
            )
