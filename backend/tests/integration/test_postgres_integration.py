"""PostgreSQL でのマイグレーションとタスク永続化の統合テスト。"""

import os
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine

_ALEMBIC_INI = Path(__file__).resolve().parents[2] / "alembic.ini"


def _postgres_url() -> str:
    return os.environ.get("TEST_POSTGRES_URL", "").strip()


def _reset_postgres_schema(postgres_url: str) -> None:
    engine = create_engine(postgres_url)
    try:
        with engine.begin() as connection:
            connection.execute(sa.text("DROP SCHEMA IF EXISTS public CASCADE"))
            connection.execute(sa.text("CREATE SCHEMA public"))
    finally:
        engine.dispose()


def test_postgres_migrations_and_task_roundtrip(monkeypatch: pytest.MonkeyPatch) -> None:
    """TEST_POSTGRES_URL 指定時にマイグレーションとタスクの保存・取得を検証する。"""
    postgres_url = _postgres_url()
    if not postgres_url:
        pytest.skip("TEST_POSTGRES_URL が未設定のため PostgreSQL 統合テストをスキップします")

    _reset_postgres_schema(postgres_url)
    monkeypatch.setenv("DATABASE_URL", postgres_url)
    try:
        command.upgrade(Config(str(_ALEMBIC_INI)), "head")

        engine = create_engine(postgres_url)
        try:
            with engine.begin() as connection:
                connection.execute(
                    sa.text(
                        "INSERT INTO tasks (id, title, description, status, priority, "
                        "created_at, updated_at) "
                        "VALUES (:id, :title, :description, :status, :priority, "
                        ":created_at, :updated_at)"
                    ),
                    {
                        "id": "postgres-1",
                        "title": "PostgreSQL のタスク",
                        "description": "統合テストのメモ",
                        "status": "open",
                        "priority": "high",
                        "created_at": "2026-12-24T00:00:00+00:00",
                        "updated_at": "2026-12-24T00:00:00+00:00",
                    },
                )
                title = connection.execute(
                    sa.text("SELECT title FROM tasks WHERE id = :id"),
                    {"id": "postgres-1"},
                ).scalar_one()
            assert title == "PostgreSQL のタスク"
        finally:
            engine.dispose()

        command.downgrade(Config(str(_ALEMBIC_INI)), "-1")
        command.upgrade(Config(str(_ALEMBIC_INI)), "head")
    finally:
        _reset_postgres_schema(postgres_url)
