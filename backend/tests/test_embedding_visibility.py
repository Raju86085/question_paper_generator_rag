"""Unembedded chunks must be reported as unembedded.

SQLAlchemy's JSON type stores Python None as the JSON token 'null' unless
none_as_null is set, which made every unembedded chunk look indexed.
"""

from fastapi.testclient import TestClient

from app.db.models import Chunk, Document, DocumentStatus


def _document_with_chunks(db_session, embeddings: list[list[float] | None]) -> Document:
    document = Document(filename="notes.pdf", unit="Unit 1", status=DocumentStatus.READY, raw_text="text")
    db_session.add(document)
    db_session.flush()
    for index, embedding in enumerate(embeddings):
        db_session.add(
            Chunk(document_id=document.id, index=index, text=f"chunk {index}", embedding=embedding)
        )
    db_session.commit()
    db_session.refresh(document)
    return document


def test_documents_without_embeddings_report_zero(client: TestClient, db_session) -> None:
    document = _document_with_chunks(db_session, [None, None])

    body = client.get(f"/api/documents/{document.id}").json()

    assert body["chunk_count"] == 2
    assert body["embedded_chunk_count"] == 0
    assert body["semantic_search_ready"] is False


def test_embedded_chunks_are_counted(client: TestClient, db_session) -> None:
    document = _document_with_chunks(db_session, [[0.1, 0.2], None, [0.3, 0.4]])

    body = client.get(f"/api/documents/{document.id}").json()

    assert body["chunk_count"] == 3
    assert body["embedded_chunk_count"] == 2
    assert body["semantic_search_ready"] is True


def test_dashboard_reports_index_coverage(client: TestClient, db_session) -> None:
    _document_with_chunks(db_session, [[0.1, 0.2], None])

    body = client.get("/api/analytics/dashboard").json()

    assert body["chunks_indexed"] == 2
    assert body["chunks_embedded"] == 1
    assert body["generation_provider"] == "template"


def test_retrieval_reports_when_it_fell_back_to_keywords(client: TestClient, db_session) -> None:
    _document_with_chunks(db_session, [None])

    body = client.post("/api/retrieve", json={"unit": "Unit 1", "topic": "chunk", "top_k": 3}).json()

    assert body["semantic_search_used"] is False
