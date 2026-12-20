from types import SimpleNamespace

from app.core.config import settings
from app.db.models import AISettings, Chunk, Document, DocumentStatus
from app.services.ai_settings import get_ai_configuration


def auth_headers(client):
    result = client.post(
        "/api/auth/signup",
        json={"email": "settings@example.com", "password": "password123"},
    )
    return {"Authorization": f"Bearer {result.json()['access_token']}"}


def test_settings_require_authentication(client):
    assert client.get("/api/settings/ai").status_code == 401
    assert (
        client.put(
            "/api/settings/ai", json={"provider": "template", "model": "demo"}
        ).status_code
        == 401
    )


def test_saved_key_is_hidden_preserved_replaced_and_removed(client, db_session):
    headers = auth_headers(client)
    payload = {"provider": "openai", "model": "my-model", "api_key": "secret-first"}
    response = client.put("/api/settings/ai", headers=headers, json=payload)
    assert response.status_code == 200
    assert response.json() == {
        "provider": "openai",
        "model": "my-model",
        "api_key_configured": True,
    }
    assert "secret-first" not in client.get("/api/settings/ai", headers=headers).text
    db_session.expire_all()
    assert get_ai_configuration(db_session).api_key == "secret-first"
    assert (
        client.put(
            "/api/settings/ai",
            headers=headers,
            json={"provider": "openai", "model": "updated", "api_key": "  "},
        ).status_code
        == 200
    )
    assert db_session.get(AISettings, 1).api_key == "secret-first"
    assert (
        client.put(
            "/api/settings/ai",
            headers=headers,
            json={**payload, "api_key": "secret-second"},
        ).status_code
        == 200
    )
    assert db_session.get(AISettings, 1).api_key == "secret-second"
    response = client.put(
        "/api/settings/ai",
        headers=headers,
        json={"provider": "template", "model": "updated", "clear_api_key": True},
    )
    assert response.status_code == 200
    assert response.json()["api_key_configured"] is False
    assert db_session.get(AISettings, 1).api_key is None


def test_openai_requires_key_and_rejects_conflicting_key_actions(client, monkeypatch):
    monkeypatch.setattr(settings, "llm_api_key", None)
    headers = auth_headers(client)
    payload = {"provider": "openai", "model": "demo"}
    assert (
        client.put("/api/settings/ai", headers=headers, json=payload).status_code == 422
    )
    assert (
        client.put(
            "/api/settings/ai",
            headers=headers,
            json={**payload, "api_key": "secret", "clear_api_key": True},
        ).status_code
        == 422
    )
    assert (
        client.put(
            "/api/settings/ai", headers=headers, json={**payload, "model": " "}
        ).status_code
        == 422
    )


def test_environment_defaults_are_used_before_first_save(client, monkeypatch):
    monkeypatch.setattr(settings, "llm_provider", "openai")
    monkeypatch.setattr(settings, "llm_model", "environment-model")
    monkeypatch.setattr(settings, "llm_api_key", "environment-secret")
    response = client.get("/api/settings/ai", headers=auth_headers(client))
    assert response.json() == {
        "provider": "openai",
        "model": "environment-model",
        "api_key_configured": True,
    }


def test_generation_uses_saved_key_and_model(client, db_session, monkeypatch):
    headers = auth_headers(client)
    response = client.put(
        "/api/settings/ai",
        headers=headers,
        json={"provider": "openai", "model": "saved-model", "api_key": "saved-secret"},
    )
    assert response.status_code == 200
    document = Document(
        filename="notes.pdf", unit="Unit 1", status=DocumentStatus.READY
    )
    db_session.add(document)
    db_session.flush()
    chunk = Chunk(
        document_id=document.id,
        index=0,
        text="Photosynthesis converts light energy into chemical energy.",
    )
    db_session.add(chunk)
    db_session.commit()
    calls = {}

    def create(**kwargs):
        calls.update(kwargs)
        return SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(
                        content='{"questions": [{"question_text": "Explain the process of photosynthesis.", "correct_answer": "It converts light energy to chemical energy."}]}'
                    )
                )
            ]
        )

    def fake_openai(**kwargs):
        calls.update(kwargs)
        return SimpleNamespace(
            chat=SimpleNamespace(completions=SimpleNamespace(create=create))
        )

    monkeypatch.setattr("openai.OpenAI", fake_openai)
    response = client.post("/api/generate", json={"unit": "Unit 1", "count": 1})
    assert response.status_code == 200
    assert response.json()["provider"] == "openai"
    assert calls["api_key"] == "saved-secret"
    assert calls["model"] == "saved-model"
    assert (
        client.get("/api/analytics/dashboard").json()["generation_provider"] == "openai"
    )
