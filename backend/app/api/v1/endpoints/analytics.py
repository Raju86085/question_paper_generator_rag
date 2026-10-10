from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Chunk, Document, DocumentStatus, Paper, Question, QuestionStatus
from app.db.session import get_db
from app.schemas.analytics import AnalyticsResponse
from app.services.embeddings import embeddings_available
from app.services.ai_settings import get_ai_configuration


router = APIRouter(prefix="/analytics", tags=["analytics"])


def _count(db: Session, model, condition=None) -> int:
    statement = select(func.count()).select_from(model)
    if condition is not None:
        statement = statement.where(condition)
    return db.scalar(statement) or 0


@router.get("/dashboard", response_model=AnalyticsResponse)
def dashboard(db: Session = Depends(get_db)) -> AnalyticsResponse:
    chunks_embedded = _count(db, Chunk, Chunk.embedding.is_not(None))
    return AnalyticsResponse(
        documents_uploaded=_count(db, Document),
        documents_ready=_count(db, Document, Document.status == DocumentStatus.READY),
        questions_generated=_count(db, Question),
        questions_approved=_count(db, Question, Question.status == QuestionStatus.APPROVED),
        questions_rejected=_count(db, Question, Question.status == QuestionStatus.REJECTED),
        questions_pending=_count(db, Question, Question.status == QuestionStatus.PENDING),
        papers_generated=_count(db, Paper),
        chunks_indexed=_count(db, Chunk),
        chunks_embedded=chunks_embedded,
        # Both halves of hybrid retrieval must be present for semantic search to run.
        semantic_search_enabled=bool(chunks_embedded) and embeddings_available(),
        generation_provider=get_ai_configuration(db).provider,
    )
