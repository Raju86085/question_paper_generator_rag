from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.db.models import DocumentStatus


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    stored_path: str | None
    content_type: str | None
    subject_id: int | None
    unit: str | None
    source_type: str | None
    page_count: int | None
    status: DocumentStatus
    error_message: str | None
    created_at: datetime
    updated_at: datetime


class DocumentDetail(DocumentRead):
    has_extracted_text: bool
    chunk_count: int
    embedded_chunk_count: int = 0
    semantic_search_ready: bool = False


class DocumentStatusRead(BaseModel):
    id: int
    status: DocumentStatus
    error_message: str | None
    updated_at: datetime


class DocumentStatusUpdate(BaseModel):
    status: DocumentStatus
    error_message: str | None = Field(default=None, max_length=5000)


class DocumentUploadAccepted(BaseModel):
    document_id: int
    status: DocumentStatus


class DocumentListResponse(BaseModel):
    items: list[DocumentRead]
    total: int
    skip: int
    limit: int
