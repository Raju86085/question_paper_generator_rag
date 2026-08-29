from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Question, QuestionStatus
from app.db.session import get_db
from app.core.auth import require_reviewer
from app.schemas.question import QuestionRead, QuestionUpdate


router = APIRouter(prefix="/questions", tags=["question-bank"])


@router.get("", response_model=list[QuestionRead])
def list_questions(
    subject_id: int | None = Query(default=None, ge=1),
    unit: str | None = None,
    question_status: QuestionStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> list[Question]:
    statement = select(Question).order_by(Question.created_at.desc(), Question.id.desc())
    if subject_id is not None:
        statement = statement.where(Question.subject_id == subject_id)
    if unit:
        statement = statement.where(Question.unit == unit.strip())
    if question_status is not None:
        statement = statement.where(Question.status == question_status)
    return list(db.scalars(statement).all())


@router.put("/{question_id}", response_model=QuestionRead)
def update_question(question_id: int, payload: QuestionUpdate, db: Session = Depends(get_db)) -> Question:
    question = db.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(question, field, value)
    db.commit()
    db.refresh(question)
    return question


def _set_review_status(question_id: int, next_status: QuestionStatus, db: Session) -> Question:
    question = db.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")
    question.status = next_status
    db.commit()
    db.refresh(question)
    return question


@router.post("/{question_id}/approve", response_model=QuestionRead)
def approve_question(question_id: int, db: Session = Depends(get_db), _user=Depends(require_reviewer)) -> Question:
    return _set_review_status(question_id, QuestionStatus.APPROVED, db)


@router.post("/{question_id}/reject", response_model=QuestionRead)
def reject_question(question_id: int, db: Session = Depends(get_db), _user=Depends(require_reviewer)) -> Question:
    return _set_review_status(question_id, QuestionStatus.REJECTED, db)
