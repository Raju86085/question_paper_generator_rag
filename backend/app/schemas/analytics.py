from pydantic import BaseModel


class AnalyticsResponse(BaseModel):
    documents_uploaded: int
    documents_ready: int
    questions_generated: int
    questions_approved: int
    questions_rejected: int
    questions_pending: int
    papers_generated: int
