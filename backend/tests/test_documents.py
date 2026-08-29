from fastapi.testclient import TestClient

from app.db.models import Document, DocumentStatus


def test_list_and_poll_document_status(client: TestClient, db_session) -> None:
    document = Document(
        filename="chapter-1.pdf",
        unit="Unit 1",
        source_type="notes",
        status=DocumentStatus.PROCESSING,
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)

    listed = client.get("/api/documents?status=processing")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["filename"] == "chapter-1.pdf"

    polled = client.get(f"/api/documents/{document.id}/status")
    assert polled.status_code == 200
    assert polled.json()["status"] == "processing"

    updated = client.patch(f"/api/documents/{document.id}/status", json={"status": "ready"})
    assert updated.status_code == 200
    assert updated.json()["status"] == "ready"
