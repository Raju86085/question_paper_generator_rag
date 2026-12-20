from fastapi import APIRouter

from app.api.v1.endpoints import analytics, auth, documents, generation, papers, questions, retrieval, subjects, settings

api_router = APIRouter()
api_router.include_router(subjects.router, prefix="/subjects")
api_router.include_router(documents.router, prefix="/documents")
api_router.include_router(retrieval.router)
api_router.include_router(generation.router)
api_router.include_router(questions.router)
api_router.include_router(papers.router)
api_router.include_router(auth.router)
api_router.include_router(analytics.router)
api_router.include_router(settings.router)
