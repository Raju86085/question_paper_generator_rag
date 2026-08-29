from difflib import SequenceMatcher

from app.db.models import Question, QuestionStatus


def find_duplicate(text: str, approved_questions: list[Question], threshold: float = 0.9) -> Question | None:
    normalised = " ".join(text.casefold().split())
    for question in approved_questions:
        candidate = " ".join(question.question_text.casefold().split())
        if SequenceMatcher(None, normalised, candidate).ratio() >= threshold:
            return question
    return None


def approved_pool(questions: list[Question]) -> list[Question]:
    return [question for question in questions if question.status == QuestionStatus.APPROVED]
