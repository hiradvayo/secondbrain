"""Command line tasks.

python -m app.cli bootstrap            invite the first administrator, if there is nobody yet
python -m app.cli invite [--admin]     create an invitation link
python -m app.cli db-role              give the application's database role its password
python -m app.cli openapi              print the API description
"""

import argparse
import asyncio
import json
import sys

import psycopg
from psycopg import sql
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.core.config import get_settings
from app.db.session import get_engine
from app.models.account import User
from app.modules.invites import service as invites


def set_db_role_password() -> None:
    settings = get_settings()
    if not settings.migration_database_url or not settings.app_db_password:
        sys.exit("MIGRATION_DATABASE_URL and APP_DB_PASSWORD are required.")
    url = settings.migration_database_url.get_secret_value().replace("+psycopg", "")
    with psycopg.connect(url, autocommit=True) as connection:
        connection.execute(
            sql.SQL("ALTER ROLE secondbrain_app LOGIN PASSWORD {}").format(
                sql.Literal(settings.app_db_password.get_secret_value())
            )
        )


async def invite(*, admin: bool, only_if_empty: bool, email: str | None) -> None:
    async with async_sessionmaker(get_engine(), expire_on_commit=False)() as db:
        if only_if_empty and await db.scalar(select(func.count()).select_from(User)):
            print("Accounts already exist. Sign in, or run: python -m app.cli invite")
            return
        _, token = await invites.create(db, created_by=None, email=email, is_admin=admin)
    # The token sits after "#", which browsers never send to a server or write to its logs.
    base = get_settings().public_url.rstrip("/")
    kind = "Administrator invitation" if admin else "Invitation"
    print(f"{kind} (works once, expires in {get_settings().invite_days} days):")
    print(f"{base}/en/register#invite={token}")
    await get_engine().dispose()


def main() -> None:
    parser = argparse.ArgumentParser(prog="app.cli")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("bootstrap")
    invite_parser = commands.add_parser("invite")
    invite_parser.add_argument("--admin", action="store_true")
    invite_parser.add_argument("--email", type=str.lower)
    commands.add_parser("db-role")
    commands.add_parser("openapi")
    args = parser.parse_args()

    if args.command == "db-role":
        set_db_role_password()
    elif args.command == "openapi":
        from app.main import create_app

        print(json.dumps(create_app().openapi(), indent=2, sort_keys=True))
    else:
        first = args.command == "bootstrap"
        asyncio.run(
            invite(
                admin=first or args.admin,
                only_if_empty=first,
                email=None if first else args.email,
            )
        )


if __name__ == "__main__":
    main()
