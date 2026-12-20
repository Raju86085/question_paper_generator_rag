from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Question, QuestionStatus
from app.db.session import get_db
from app.schemas.generation import GenerationRequest, GenerationResponse
from app.services.generation import GenerationContext, generate_questions
from app.services.question_bank.deduplication import approved_pool, find_duplicate
from app.services.retrieval import fetch_ranked_context
from app.services.ai_settings import get_ai_configuration


router = APIRouter(tags=["generation"])

NO_MATERIAL_DETAIL = (
    "No ready study materials found. Upload a PDF, DOCX, or PPTX document under Study Materials "
    "and wait for extraction to finish before generating questions."
)


@router.post("/generate", response_model=GenerationResponse, summary="Generate grounded questions")
def generate(payload: GenerationRequest, db: Session = Depends(get_db)) -> GenerationResponse:
<<<<<<< HEAD
    if payload.document_id is not None:
        document = db.get(Document, payload.document_id)
        if document is None:
            raise HTTPException(status_code=404, detail="Study material not found.")
        if document.status != DocumentStatus.READY:
            raise HTTPException(status_code=409, detail="Study material is not ready yet.")

    base_statement = (
        select(Chunk)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.status == DocumentStatus.READY)
    )
    if payload.document_id is not None:
        base_statement = base_statement.where(Document.id == payload.document_id)

    statement = base_statement
    if payload.subject_id is not None:
        statement = statement.where(Document.subject_id == payload.subject_id)
=======
    contexts = _retrieve_contexts(payload, db)
    if not contexts:
        raise HTTPException(status_code=404, detail=NO_MATERIAL_DETAIL)
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad

    configuration = get_ai_configuration(db)
    try:
        generated = generate_questions(payload, contexts, configuration=configuration)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    # Compare against the approved bank and against what this batch has already produced,
    # so one request cannot queue the same question twice.
    seen = approved_pool(list(db.scalars(select(Question)).all()))
    persisted = []
    for item in generated:
        duplicate = find_duplicate(item, seen)
        question = Question(
            subject_id=payload.subject_id,
            unit=payload.unit,
            question_text=item.question_text,
            question_type=item.type,
            options=item.options,
            correct_answer=item.correct_answer,
            marks=item.marks,
            difficulty=item.difficulty,
            bloom_level=item.bloom_level,
            source_chunk_ids=item.source_chunk_ids,
            status=QuestionStatus.DUPLICATE if duplicate else QuestionStatus.PENDING,
            duplicate_of_id=duplicate.id if duplicate else None,
        )
        db.add(question)
        db.flush()
        seen.append(question)
        item.id = question.id
        persisted.append(item)
    db.commit()
    return GenerationResponse(questions=persisted, provider=configuration.provider)


def _retrieve_contexts(payload: GenerationRequest, db: Session) -> list[GenerationContext]:
    """Rank chunks by relevance, relaxing the floor rather than returning nothing."""

    top_k = max(payload.count, 5)
    outcome = fetch_ranked_context(
        db,
        subject_id=payload.subject_id,
        unit=payload.unit,
        topic=payload.topic,
        top_k=top_k,
        minimum_score=payload.minimum_score,
    )
    if not outcome.contexts and outcome.candidate_count:
        outcome = fetch_ranked_context(
            db,
            subject_id=payload.subject_id,
            unit=payload.unit,
            topic=payload.topic,
            top_k=top_k,
            minimum_score=0.0,
        )
    return [GenerationContext(chunk_id=item.chunk_id, text=item.text) for item in outcome.contexts]
