"""Enable the PostgreSQL extensions the application relies on.

Revision ID: 0001
Revises:
"""

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")  # semantic search
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")  # partial and typo-tolerant search


def downgrade() -> None:
    op.execute("DROP EXTENSION IF EXISTS pg_trgm")
    op.execute("DROP EXTENSION IF EXISTS vector")
