from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

from app.core.config import get_settings

if context.config.config_file_name:
    fileConfig(context.config.config_file_name)

settings = get_settings()
# Migrations need the owner; the application itself only ever gets the restricted role.
url = (settings.migration_database_url or settings.database_url).get_secret_value()

if context.is_offline_mode():
    context.configure(url=url, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(url, poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection)
        with context.begin_transaction():
            context.run_migrations()
