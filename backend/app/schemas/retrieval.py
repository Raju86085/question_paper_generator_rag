from pydantic import BaseModel, Field


class RetrievalRequest(BaseModel):
    subject_id: int | None = Field(default=None, ge=1)
    unit: str | None = Field(default=None, min_length=1, max_length=255)
    topic: str | None = Field(default=None, min_length=2, max_length=500)
    top_k: int = Field(default=5, ge=1, le=20)
    minimum_score: float = Field(default=0.15, ge=0, le=1)


class RetrievedChunk(BaseModel):
    chunk_id: int
    text: str
    score: float
    source_doc: str
    subject_id: int | None
    unit: str | None
    heading: str | None


class RetrievalResponse(BaseModel):
    chunks: list[RetrievedChunk]
    semantic_search_used: bool = Field(
        default=False,
        description="False when ranking fell back to keyword matching because no vectors were available.",
    )
