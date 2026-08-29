from fastapi.testclient import TestClient

from app.db.models import Chunk, Document, DocumentStatus


def test_generate_questions_uses_ready_chunks(client: TestClient, db_session) -> None:
    document = Document(
        filename="mechanics.pdf",
        unit="Unit 1",
        status=DocumentStatus.READY,
    )
    db_session.add(document)
    db_session.flush()
    db_session.add(
        Chunk(
            document_id=document.id,
            index=0,
            text="Newton's first law states that an object remains at rest or in uniform motion unless acted upon by a force.",
        )
    )
    db_session.commit()

    response = client.post(
        "/api/generate",
        json={
            "unit": "Unit 1",
            "topic": "Newton's laws",
            "question_type": "mcq",
            "difficulty": "easy",
            "bloom_level": "remember",
            "marks": 2,
            "count": 1,
        },
    )

    assert response.status_code == 200
    question = response.json()["questions"][0]
    assert question["type"] == "mcq"
    assert question["options"][0].startswith("Newton's first law")
    assert question["correct_answer"] == "A"
    assert question["source_chunk_ids"] == [1]


def test_generate_requires_unit_or_topic(client: TestClient) -> None:
    response = client.post("/api/generate", json={})

    assert response.status_code == 422


def test_repeats_within_one_batch_are_flagged_as_duplicates(client: TestClient, db_session) -> None:
    """A single chunk with one usable sentence cannot fill three distinct questions."""

    document = Document(filename="short.pdf", unit="Unit 2", status=DocumentStatus.READY)
    db_session.add(document)
    db_session.flush()
    db_session.add(
        Chunk(document_id=document.id, index=0, text="Paging divides memory into fixed size frames.")
    )
    db_session.commit()

    response = client.post(
        "/api/generate",
        json={"unit": "Unit 2", "topic": "paging", "question_type": "short_answer", "count": 3},
    )

    assert response.status_code == 200
    statuses = [question["status"] for question in client.get("/api/questions").json()]
    assert statuses.count("duplicate") == 2, "only the first of three identical questions stays pending"
    assert statuses.count("pending") == 1
