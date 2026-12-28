"""Accounts, invitations and the core library tables, with per-user isolation.

Revision ID: 0002
Revises: 0001
"""

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

# Library tables. Every row belongs to one user and only that user can reach it.
OWNED = ("items", "tags", "item_tags", "collections", "collection_items")

STATEMENTS = """
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (email = lower(email)),
    password_hash text NOT NULL,
    display_name text NOT NULL,
    is_admin boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (email);

CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    user_agent text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE invites (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    token_hash text NOT NULL UNIQUE,
    email text,
    is_admin boolean NOT NULL DEFAULT false,
    created_by uuid REFERENCES users ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    used_by uuid REFERENCES users ON DELETE SET NULL
);

CREATE TABLE items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    type text NOT NULL
        CHECK (type IN ('note', 'link', 'article', 'file', 'idea', 'quote', 'resource')),
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    content text NOT NULL DEFAULT '',
    source_url text,
    source_author text,
    metadata jsonb NOT NULL DEFAULT '{}',
    is_favorite boolean NOT NULL DEFAULT false,
    processing_status text NOT NULL DEFAULT 'ready'
        CHECK (processing_status IN ('pending', 'processing', 'ready', 'failed')),
    processing_error text,
    content_hash text,
    last_viewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', title), 'A')
        || setweight(to_tsvector('simple', description), 'B')
        || setweight(to_tsvector('simple', content), 'C')
    ) STORED,
    UNIQUE (user_id, id)
);
CREATE INDEX items_recent_idx ON items (user_id, updated_at DESC);
CREATE INDEX items_viewed_idx ON items (user_id, last_viewed_at DESC);
CREATE INDEX items_favorite_idx ON items (user_id) WHERE is_favorite;
CREATE INDEX items_search_idx ON items USING gin (search_vector);
CREATE INDEX items_title_trgm_idx ON items USING gin (title gin_trgm_ops);

CREATE TABLE tags (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, id)
);
CREATE UNIQUE INDEX tags_name_key ON tags (user_id, lower(name));

CREATE TABLE collections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, id)
);
CREATE UNIQUE INDEX collections_name_key ON collections (user_id, lower(name));

-- Composite keys: the database itself refuses to join one user's row to another user's.
CREATE TABLE item_tags (
    user_id uuid NOT NULL,
    item_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    PRIMARY KEY (item_id, tag_id),
    FOREIGN KEY (user_id, item_id) REFERENCES items (user_id, id) ON DELETE CASCADE,
    FOREIGN KEY (user_id, tag_id) REFERENCES tags (user_id, id) ON DELETE CASCADE
);

CREATE TABLE collection_items (
    user_id uuid NOT NULL,
    collection_id uuid NOT NULL,
    item_id uuid NOT NULL,
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (collection_id, item_id),
    FOREIGN KEY (user_id, collection_id) REFERENCES collections (user_id, id) ON DELETE CASCADE,
    FOREIGN KEY (user_id, item_id) REFERENCES items (user_id, id) ON DELETE CASCADE
);
"""


def upgrade() -> None:
    op.execute(STATEMENTS)

    # The application connects as this role. It owns nothing, so row-level security applies to it.
    # `python -m app.cli db-role` gives it a password after every migration.
    op.execute("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'secondbrain_app') THEN
                CREATE ROLE secondbrain_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
            END IF;
        END $$
    """)
    op.execute("GRANT USAGE ON SCHEMA public TO secondbrain_app")
    tables = ", ".join(("users", "sessions", "invites", *OWNED))
    op.execute(f"GRANT SELECT, INSERT, UPDATE, DELETE ON {tables} TO secondbrain_app")

    for table in OWNED:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"""
            CREATE POLICY {table}_owner ON {table}
            USING (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
            WITH CHECK (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
        """)


def downgrade() -> None:
    for table in (*reversed(OWNED), "invites", "sessions", "users"):
        op.execute(f"DROP TABLE {table}")
