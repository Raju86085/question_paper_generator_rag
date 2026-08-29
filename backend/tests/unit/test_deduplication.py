"""Duplicate detection must compare what actually distinguishes two questions."""

from app.db.models import Question, QuestionStatus
from app.services.question_bank.deduplication import approved_pool, find_duplicate


def _question(question_id: int, text: str, options: list[str] | None = None) -> Question:
    return Question(
        id=question_id,
        question_text=text,
        question_type="mcq" if options else "short_answer",
        options=options,
        marks=2,
        difficulty="easy",
        bloom_level="remember",
        source_chunk_ids=[1],
        status=QuestionStatus.APPROVED,
    )


SHARED_STEM = "Which of the following statements is supported by the study material?"


def test_mcqs_sharing_a_stem_but_not_options_are_distinct() -> None:
    existing = [_question(1, SHARED_STEM, ["Paging uses fixed frames.", "b", "c", "d"])]
    candidate = _question(2, SHARED_STEM, ["Round Robin uses a time quantum.", "b", "c", "d"])

    assert find_duplicate(candidate, existing) is None


def test_mcqs_with_the_same_options_are_duplicates() -> None:
    options = ["Paging uses fixed frames.", "b", "c", "d"]
    existing = [_question(1, SHARED_STEM, options)]

    assert find_duplicate(_question(2, SHARED_STEM, list(options)), existing) is not None


def test_rewording_is_still_caught() -> None:
    existing = [_question(1, "Explain how paging divides memory into fixed size frames.")]
    candidate = _question(2, "Explain how paging divides memory into fixed-size frames.")

    assert find_duplicate(candidate, existing) is not None


def test_different_questions_are_not_duplicates() -> None:
    existing = [_question(1, "Explain how paging divides memory into fixed size frames.")]
    candidate = _question(2, "Evaluate the fairness of Round Robin scheduling for interactive jobs.")

    assert find_duplicate(candidate, existing) is None


def test_approved_pool_filters_by_status() -> None:
    approved = _question(1, "Approved question text here.")
    pending = _question(2, "Pending question text here.")
    pending.status = QuestionStatus.PENDING

    assert approved_pool([approved, pending]) == [approved]
