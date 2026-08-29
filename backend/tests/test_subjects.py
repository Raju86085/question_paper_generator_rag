from fastapi.testclient import TestClient


def test_create_and_list_subjects(client: TestClient) -> None:
    created = client.post(
        "/api/subjects",
        json={"name": "Data Structures", "code": "CS301", "description": "Core course"},
    )

    assert created.status_code == 201
    assert created.json()["name"] == "Data Structures"

    listed = client.get("/api/subjects")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["code"] == "CS301"


def test_duplicate_subject_is_rejected(client: TestClient) -> None:
    payload = {"name": "Database Systems", "code": "CS302"}
    assert client.post("/api/subjects", json=payload).status_code == 201

    duplicate = client.post("/api/subjects", json=payload)
    assert duplicate.status_code == 409
