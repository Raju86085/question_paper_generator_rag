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


def test_generate_questions_uses_only_the_selected_document(client: TestClient, db_session) -> None:
    selected_document = Document(
        filename="mechanics.pdf",
        status=DocumentStatus.READY,
    )
    other_document = Document(
        filename="biology.pdf",
        status=DocumentStatus.READY,
    )
    db_session.add_all([selected_document, other_document])
    db_session.flush()
    selected_chunk = Chunk(
        document_id=selected_document.id,
        index=0,
        text="Newton's first law describes how an object moves unless a force acts on it.",
    )
    db_session.add_all(
        [
            selected_chunk,
            Chunk(
                document_id=other_document.id,
                index=0,
                text="Photosynthesis is the process plants use to convert sunlight into energy.",
            ),
        ]
    )
    db_session.commit()

    response = client.post(
        "/api/generate",
        json={"document_id": selected_document.id, "count": 1},
    )

    assert response.status_code == 200
    assert response.json()["questions"][0]["source_chunk_ids"] == [selected_chunk.id]


def test_generate_questions_rejects_a_document_that_is_not_ready(client: TestClient, db_session) -> None:
    document = Document(
        filename="processing.pdf",
        status=DocumentStatus.PROCESSING,
    )
    db_session.add(document)
    db_session.commit()

    response = client.post(
        "/api/generate",
        json={"document_id": document.id},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Study material is not ready yet."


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
