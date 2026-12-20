from fastapi.testclient import TestClient

from app.db.models import Question, QuestionStatus
from sqlalchemy.orm import Session


def _make_question(text: str, status: QuestionStatus) -> Question:
    return Question(
        unit="Unit 1",
        question_text=text,
        question_type="short_answer",
        options=None,
        correct_answer="Answer",
        marks=5,
        difficulty="medium",
        bloom_level="understand",
        source_chunk_ids=[],
        status=status,
    )


def test_list_questions_includes_approved_and_unapproved(client: TestClient, db_session: Session) -> None:
    db_session.add_all(
        [
            _make_question("Pending question?", QuestionStatus.PENDING),
            _make_question("Approved question?", QuestionStatus.APPROVED),
        ]
    )
    db_session.commit()

    response = client.get("/api/questions")

    assert response.status_code == 200
    assert {question["status"] for question in response.json()} == {"pending", "approved"}


def test_paper_builder_uses_only_approved_questions(client: TestClient, db_session: Session) -> None:
    pending = _make_question("Pending question?", QuestionStatus.PENDING)
    approved = _make_question("Approved question?", QuestionStatus.APPROVED)
    db_session.add_all([pending, approved])
    db_session.flush()

    response = client.post(
        "/api/papers/assemble",
        json={
            "blueprint": {
                "total_marks": 5,
                "type_mix": {"short_answer": 1},
                "unit_weightage": {"Unit 1": 5},
            }
        },
    )

    assert response.status_code == 200
    assert [question["question_id"] for question in response.json()["questions"]] == [approved.id]
