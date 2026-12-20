from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Chunk, Document, DocumentStatus, Subject
from app.db.session import get_db
from app.schemas.document import (
    DocumentDetail,
    DocumentListResponse,
    DocumentRead,
    DocumentStatusRead,
    DocumentStatusUpdate,
    DocumentUploadAccepted,
)
from app.services.ingestion.service import UploadValidationError, save_upload, validate_upload
from app.workers.document_pipeline import process_document

router = APIRouter(tags=["documents"])
SOURCE_TYPES = {"notes", "textbook", "syllabus", "previous_paper", "other"}


def _get_document_or_404(document_id: int, db: Session) -> Document:
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return document


@router.post(
    "/upload",
    response_model=DocumentUploadAccepted,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Upload study material for processing",
)
def upload_document(
    background_tasks: BackgroundTasks,
    file: Annotated[UploadFile, File(description="PDF, DOCX, or PPTX study material")],
    subject_id: Annotated[str | None, Form()] = None,
    unit: Annotated[str | None, Form(max_length=255)] = None,
    source_type: Annotated[str, Form(max_length=100)] = "notes",
    db: Session = Depends(get_db),
) -> DocumentUploadAccepted:
    """Persist an upload and process it after the accepted response is returned."""

    try:
        validate_upload(file.filename)
    except UploadValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    normalised_source_type = source_type.strip().casefold()
    if normalised_source_type not in SOURCE_TYPES:
        allowed = ", ".join(sorted(SOURCE_TYPES))
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"source_type must be one of: {allowed}.",
        )

    resolved_subject_id: int | None = None
    if subject_id and subject_id.strip():
        val = subject_id.strip()
        if val.isdigit():
            sub = db.get(Subject, int(val))
            if sub:
                resolved_subject_id = sub.id
        else:
            sub = db.scalar(select(Subject).where((Subject.code.ilike(val)) | (Subject.name.ilike(val))))
            if sub:
                resolved_subject_id = sub.id
            else:
                try:
                    new_sub = Subject(name=val.upper(), code=val.upper()[:32])
                    db.add(new_sub)
                    db.flush()
                    resolved_subject_id = new_sub.id
                except Exception:
                    db.rollback()
                    sub = db.scalar(select(Subject).where((Subject.code.ilike(val)) | (Subject.name.ilike(val))))
                    if sub:
                        resolved_subject_id = sub.id

    document = Document(
        filename=file.filename or "upload",
        content_type=file.content_type,
        subject_id=resolved_subject_id,
        unit=unit.strip() if unit and unit.strip() else None,
        source_type=normalised_source_type,
        status=DocumentStatus.UPLOADED,
    )
    stored_path = None
    try:
        db.add(document)
        db.flush()
        stored_path = save_upload(file, settings.storage_root / "uploads", document.id)
        document.stored_path = str(stored_path)
        db.commit()
    except UploadValidationError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except OSError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="The upload could not be stored.") from exc
    except Exception:
        db.rollback()
        if stored_path is not None:
            stored_path.unlink(missing_ok=True)
        raise

    background_tasks.add_task(process_document, document.id)
    return DocumentUploadAccepted(document_id=document.id, status=document.status)


@router.get("", response_model=DocumentListResponse, summary="List documents")
def list_documents(
    subject_id: int | None = Query(default=None, ge=1),
    unit: str | None = Query(default=None, min_length=1, max_length=255),
    document_status: DocumentStatus | None = Query(default=None, alias="status"),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> DocumentListResponse:
    query = select(Document)
    count_query = select(func.count()).select_from(Document)

    if subject_id is not None:
        query = query.where(Document.subject_id == subject_id)
        count_query = count_query.where(Document.subject_id == subject_id)
    if unit is not None:
        query = query.where(Document.unit == unit)
        count_query = count_query.where(Document.unit == unit)
    if document_status is not None:
        query = query.where(Document.status == document_status)
        count_query = count_query.where(Document.status == document_status)

    total = db.scalar(count_query) or 0
    documents = db.scalars(
        query.order_by(Document.created_at.desc(), Document.id.desc()).offset(skip).limit(limit)
    ).all()
    return DocumentListResponse(items=documents, total=total, skip=skip, limit=limit)


@router.get("/{document_id}/status", response_model=DocumentStatusRead, summary="Get document processing status")
def get_document_status(document_id: int, db: Session = Depends(get_db)) -> Document:
    return _get_document_or_404(document_id, db)


@router.patch("/{document_id}/status", response_model=DocumentStatusRead, summary="Update document processing status")
def update_document_status(
    document_id: int, payload: DocumentStatusUpdate, db: Session = Depends(get_db)
) -> Document:
    document = _get_document_or_404(document_id, db)
    document.status = payload.status
    document.error_message = payload.error_message
    db.commit()
    db.refresh(document)
    return document


@router.get("/{document_id}", response_model=DocumentDetail, summary="Get document metadata")
def get_document(document_id: int, db: Session = Depends(get_db)) -> DocumentDetail:
    document = _get_document_or_404(document_id, db)
    chunk_count = db.scalar(select(func.count()).select_from(Chunk).where(Chunk.document_id == document.id)) or 0
    embedded_count = (
        db.scalar(
            select(func.count())
            .select_from(Chunk)
            .where(Chunk.document_id == document.id, Chunk.embedding.is_not(None))
        )
        or 0
    )
    return DocumentDetail(
        **DocumentRead.model_validate(document).model_dump(),
        has_extracted_text=bool(document.raw_text and document.raw_text.strip()),
        chunk_count=chunk_count,
        embedded_chunk_count=embedded_count,
        semantic_search_ready=embedded_count > 0,
    )
