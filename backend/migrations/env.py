import os

from alembic import context
from sqlalchemy import create_engine
from sqlalchemy.engine import Connection, make_url

from app.clients.task_database import (
    create_task_engine,
    database_url,
    metadata,
    migration_connection,
)
from app.core.config import load_settings


def run_with_connection(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=metadata)
    with context.begin_transaction():
        context.run_migrations()


def run_postgres_migrations(postgres_url: str) -> None:
    """DATABASE_URL が指定された場合に PostgreSQL へマイグレーションを実行する。"""
    engine = create_engine(make_url(postgres_url))
    try:
        with engine.connect() as connection:
            run_with_connection(connection)
    finally:
        engine.dispose()


def run_migrations() -> None:
    connection = context.config.attributes.get("connection")
    if connection is not None:
        run_with_connection(connection)
        return

    postgres_url = os.environ.get("DATABASE_URL", "").strip()
    if postgres_url:
        run_postgres_migrations(postgres_url)
        return

    database_path = load_settings().database_path
    if context.is_offline_mode():
        context.configure(url=database_url(database_path), target_metadata=metadata)
        with context.begin_transaction():
            context.run_migrations()
        return

    engine = create_task_engine(database_path)
    try:
        with migration_connection(engine) as connection:
            run_with_connection(connection)
    finally:
        engine.dispose()


run_migrations()
