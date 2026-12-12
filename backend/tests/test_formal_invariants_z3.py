"""タスクの状態契約を形式モデルで照合するサンプル。"""

from typing import get_args

import pytest
from hypothesis import example, given
from hypothesis import strategies as st
from pydantic import TypeAdapter, ValidationError

# z3-solver は型スタブを提供していない。
from z3 import Or, Solver, String, sat, unsat  # type: ignore[import-untyped]

from app.schemas.tasks import TaskStatus


def test_task_status_model_detects_extra_values() -> None:
    """API の状態集合を照合し、制約を緩めたモデルで反例が得られることを確認する。"""
    status = String("status")
    api_values = Or(*(status == value for value in get_args(TaskStatus)))
    expected_values = Or(status == "open", status == "done")
    solver = Solver()
    solver.add(api_values != expected_values)
    assert solver.check() == unsat

    mutated = Solver()
    mutated.add(Or(api_values, status == "unknown") != expected_values)
    assert mutated.check() == sat
    assert mutated.model().eval(status).as_string() == "unknown"


@given(st.text())
@example("open")
@example("done")
def test_status_validation_obeys_supported_values(value: str) -> None:
    """任意の文字列が実際の API 型で既定の状態だけに制限されることを確認する。"""
    adapter = TypeAdapter(TaskStatus)
    if value in {"open", "done"}:
        assert adapter.validate_python(value) == value
    else:
        with pytest.raises(ValidationError):
            adapter.validate_python(value)
