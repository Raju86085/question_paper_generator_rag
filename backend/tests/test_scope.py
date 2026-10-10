from app.db.models import Chunk, Document, DocumentStatus, Subject


def test_retrieval_does_not_cross_units(client, db_session):
    document = Document(
        filename="notes.pdf", unit="Unit 10", status=DocumentStatus.READY
    )
    db_session.add(document)
    db_session.flush()
    db_session.add(
        Chunk(
            document_id=document.id,
            index=0,
            text="Plants need sunlight for photosynthesis.",
        )
    )
    db_session.commit()
    result = client.post("/api/generate", json={"unit": "Unit 1", "count": 1})
    assert result.status_code == 404
    assert (
        client.post("/api/generate", json={"unit": "unit-10", "count": 1}).status_code
        == 200
    )


def test_generation_accepts_subject_without_topic_and_keeps_subject_scope(
    client, db_session
):
    biology = Subject(name="Biology")
    chemistry = Subject(name="Chemistry")
    db_session.add_all([biology, chemistry])
    db_session.flush()
    document = Document(
        filename="biology.pdf", subject_id=biology.id, status=DocumentStatus.READY
    )
    db_session.add(document)
    db_session.flush()
    db_session.add(
        Chunk(
            document_id=document.id,
            index=0,
            text="Plants convert light energy into chemical energy.",
        )
    )
    db_session.commit()
    assert (
        client.post("/api/generate", json={"subject_id": chemistry.id}).status_code
        == 404
    )
    result = client.post("/api/generate", json={"subject_id": biology.id})
    assert result.status_code == 200
    assert (
        client.get(f"/api/questions?subject_id={biology.id}").json()[0]["subject_id"]
        == biology.id
    )
