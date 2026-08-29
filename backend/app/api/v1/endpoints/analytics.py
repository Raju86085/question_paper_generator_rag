from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Document, DocumentStatus, Paper, Question, QuestionStatus
from app.db.session import get_db
from app.schemas.analytics import AnalyticsResponse


router = APIRouter(prefix="/analytics", tags=["analytics"])


def _count(db: Session, model, condition=None) -> int:
    statement = select(func.count()).select_from(model)
    if condition is not None:
        statement = statement.where(condition)
    return db.scalar(statement) or 0


@router.get("/dashboard", response_model=AnalyticsResponse)
def dashboard(db: Session = Depends(get_db)) -> AnalyticsResponse:
    return AnalyticsResponse(
        documents_uploaded=_count(db, Document),
        documents_ready=_count(db, Document, Document.status == DocumentStatus.READY),
        questions_generated=_count(db, Question),
        questions_approved=_count(db, Question, Question.status == QuestionStatus.APPROVED),
        questions_rejected=_count(db, Question, Question.status == QuestionStatus.REJECTED),
        questions_pending=_count(db, Question, Question.status == QuestionStatus.PENDING),
        papers_generated=_count(db, Paper),
    )
