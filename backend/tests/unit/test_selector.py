"""Blueprint selection must honour the requested type mix."""

from app.db.models import Question, QuestionStatus
from app.schemas.paper import Blueprint
from app.services.assembly import select_questions


def _question(question_id: int, question_type: str, marks: int, unit: str = "Unit 1") -> Question:
    return Question(
        id=question_id,
        question_text=f"Question {question_id}",
        question_type=question_type,
        marks=marks,
        difficulty="medium",
        bloom_level="understand",
        source_chunk_ids=[1],
        unit=unit,
        status=QuestionStatus.APPROVED,
    )


def test_types_absent_from_the_mix_are_excluded() -> None:
    pool = [
        _question(1, "short_answer", 5),
        _question(2, "short_answer", 5),
        _question(3, "long_answer", 10),
    ]

    selected, warnings = select_questions(pool, Blueprint(total_marks=15, type_mix={"short_answer": 3}))

    assert [question.question_type for question in selected] == ["short_answer", "short_answer"]
    assert any("Shortfall for short_answer" in warning for warning in warnings)


def test_an_empty_type_mix_leaves_the_type_unconstrained() -> None:
    pool = [_question(1, "short_answer", 5), _question(2, "long_answer", 10)]

    selected, _ = select_questions(pool, Blueprint(total_marks=15, type_mix={}))

    assert len(selected) == 2


def test_the_requested_count_per_type_is_capped() -> None:
    pool = [_question(index, "mcq", 2) for index in range(1, 6)]

    selected, _ = select_questions(pool, Blueprint(total_marks=10, type_mix={"mcq": 3}))

    assert len(selected) == 3


def test_unit_weightage_caps_marks_per_unit() -> None:
    pool = [
        _question(1, "short_answer", 5, unit="Unit 1"),
        _question(2, "short_answer", 5, unit="Unit 1"),
        _question(3, "short_answer", 5, unit="Unit 2"),
    ]

    selected, _ = select_questions(
        pool,
        Blueprint(total_marks=15, type_mix={"short_answer": 3}, unit_weightage={"Unit 1": 5, "Unit 2": 5}),
    )

    assert sorted(question.unit for question in selected) == ["Unit 1", "Unit 2"]


def test_unit_cap_checks_marks_of_next_question() -> None:
    pool = [_question(1, "short_answer", 3), _question(2, "short_answer", 4)]
    selected, _ = select_questions(pool, Blueprint(total_marks=10, unit_weightage={"Unit 1": 5}))
    assert sum(question.marks for question in selected) <= 5


def test_units_outside_requested_distribution_are_excluded() -> None:
    pool = [_question(1, "short_answer", 5, "Unit 2"), _question(2, "short_answer", 5, "Unit 1")]
    selected, _ = select_questions(pool, Blueprint(total_marks=10, unit_weightage={"Unit 1": 10}))
    assert [question.unit for question in selected] == ["Unit 1"]
