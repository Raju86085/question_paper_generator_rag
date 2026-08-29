"""Near-duplicate detection for the question bank.

Multiple-choice stems are frequently identical by design ("Which statement is
correct?"), so the options form part of the comparison; otherwise every MCQ
would collide with every other MCQ.
"""

from difflib import SequenceMatcher
from typing import Any

from app.db.models import Question, QuestionStatus


def signature(question: Any) -> str:
    """Build the comparable form of a question, accepting ORM or schema objects."""

    text = " ".join(str(getattr(question, "question_text", "") or "").casefold().split())
    options = getattr(question, "options", None) or []
    if not options:
        return text
    rendered = " | ".join(" ".join(str(option).casefold().split()) for option in options)
    return f"{text} | {rendered}"


def find_duplicate(candidate: Any, existing: list[Question], threshold: float = 0.9) -> Question | None:
    """Return the first stored question that is a near-duplicate of the candidate."""

    candidate_signature = signature(candidate)
    if not candidate_signature:
        return None
    for question in existing:
        if SequenceMatcher(None, candidate_signature, signature(question)).ratio() >= threshold:
            return question
    return None


def approved_pool(questions: list[Question]) -> list[Question]:
    return [question for question in questions if question.status == QuestionStatus.APPROVED]
