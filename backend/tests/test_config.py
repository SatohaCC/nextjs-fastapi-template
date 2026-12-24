"""core/config の単体テスト。"""

import pytest

from app.core.config import load_settings


def test_load_settings_prefers_database_url_over_path(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_PATH", " data/app.db ")
    monkeypatch.setenv("DATABASE_URL", " postgresql://template:template@127.0.0.1:5432/template ")

    loaded = load_settings()

    assert loaded.database_path == "data/app.db"
    assert loaded.database_url == "postgresql://template:template@127.0.0.1:5432/template"
    assert (
        loaded.effective_database_target == "postgresql://template:template@127.0.0.1:5432/template"
    )


def test_load_settings_falls_back_to_database_path(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)

    loaded = load_settings()

    assert loaded.database_url == ""
    assert loaded.effective_database_target == loaded.database_path
