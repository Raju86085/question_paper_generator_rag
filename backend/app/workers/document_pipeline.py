"""Background processing for uploaded source documents."""

from __future__ import annotations

import logging
from pathlib import Path

from sqlalchemy import delete

from app.db.models import Chunk, Document, DocumentStatus
from app.db.session import SessionLocal
from app.services.chunking import split_text
from app.services.embeddings.local import EmbeddingUnavailableError, LocalEmbeddingProvider
from app.services.ingestion import extract_document


logger = logging.getLogger(__name__)


def process_document(document_id: int) -> None:
    """Extract, chunk, and embed a document after its upload request returns."""

    db = SessionLocal()
    try:
        document = db.get(Document, document_id)
        if document is None:
            logger.warning("Document %s disappeared before processing started.", document_id)
            return
        if not document.stored_path:
            _mark_failed(db, document, "The uploaded file path is missing.")
            return

        document.status = DocumentStatus.PROCESSING
        document.error_message = None
        db.commit()

        extracted = extract_document(Path(document.stored_path))
        drafts = split_text(extracted.raw_text)
        if not drafts:
            _mark_failed(db, document, "No retrievable chunks could be created from this document.")
            return

        embeddings = _embed_chunks([draft.text for draft in drafts])
        db.execute(delete(Chunk).where(Chunk.document_id == document.id))
        db.flush()

        for draft, embedding in zip(drafts, embeddings, strict=True):
            db.add(
                Chunk(
                    document_id=document.id,
                    index=draft.index,
                    text=draft.text,
                    metadata_={"heading": draft.heading} if draft.heading else None,
                    char_start=draft.char_start,
                    char_end=draft.char_end,
                    vector_id=f"document-{document.id}-chunk-{draft.index}",
                    embedding=embedding,
                )
            )

        document.raw_text = extracted.raw_text
        document.page_count = extracted.page_count
        document.status = DocumentStatus.READY
        document.error_message = None
        db.commit()
        logger.info("Processed document %s into %s chunks.", document.id, len(drafts))
    except Exception as exc:  # Keep background failures visible in the document record.
        db.rollback()
        document = db.get(Document, document_id)
        if document is not None:
            _mark_failed(db, document, str(exc))
        logger.exception("Document %s processing failed.", document_id)
    finally:
        db.close()


def _embed_chunks(texts: list[str]) -> list[list[float] | None]:
    """Embed in one batch; retain keyword-search usability when unavailable."""

    try:
        return LocalEmbeddingProvider().embed_texts(texts)
    except EmbeddingUnavailableError as exc:
        logger.warning("Semantic embeddings were skipped: %s", exc)
        return [None] * len(texts)


def _mark_failed(db, document: Document, message: str) -> None:
    document.status = DocumentStatus.FAILED
    document.error_message = message[:5_000]
    db.commit()
