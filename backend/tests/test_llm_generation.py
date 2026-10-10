"""Tests for the OpenAI generation path, driven by a fake client."""

import json
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.db.models import Chunk, Document, DocumentStatus
from app.schemas.generation import GenerationRequest
from app.services.generation import GenerationContext
from app.services.generation.openai_provider import GenerationProviderError, generate_with_openai


class FakeChatCompletions:
    def __init__(self, content: str) -> None:
        self._content = content
        self.calls: list[dict] = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=self._content))]
        )


class FakeClient:
    """Mimics the surface of openai.OpenAI that the provider actually uses."""

    def __init__(self, content: str) -> None:
        self.completions = FakeChatCompletions(content)
        self.chat = SimpleNamespace(completions=self.completions)


CONTEXTS = [
    GenerationContext(chunk_id=11, text="Round Robin scheduling assigns each process a fixed time quantum."),
    GenerationContext(chunk_id=12, text="A deadlock occurs when processes each hold a resource and wait for another."),
]


def _request(**overrides) -> GenerationRequest:
    payload = {
        "unit": "Unit 1",
        "topic": "CPU scheduling",
        "question_type": "short_answer",
        "difficulty": "medium",
        "bloom_level": "understand",
        "marks": 5,
        "count": 1,
    }
    payload.update(overrides)
    return GenerationRequest(**payload)


def test_openai_questions_are_parsed_and_grounded() -> None:
    content = json.dumps(
        {
            "questions": [
                {
                    "question_text": "Explain how Round Robin scheduling shares CPU time between processes.",
                    "correct_answer": "Each process receives a fixed time quantum in turn.",
                    "source_chunk_ids": [11],
                }
            ]
        }
    )
    client = FakeClient(content)

    questions = generate_with_openai(_request(), CONTEXTS, client=client)

    assert len(questions) == 1
    assert questions[0].question_text.startswith("Explain how Round Robin")
    assert questions[0].source_chunk_ids == [11]
    assert questions[0].marks == 5
    assert questions[0].bloom_level == "understand"


def test_prompt_carries_bloom_difficulty_and_context() -> None:
    client = FakeClient(json.dumps({"questions": [{"question_text": "Evaluate the fairness of Round Robin."}]}))

    generate_with_openai(_request(bloom_level="evaluate", difficulty="hard"), CONTEXTS, client=client)

    system_prompt = client.completions.calls[0]["messages"][0]["content"]
    user_prompt = client.completions.calls[0]["messages"][1]["content"]
    assert "Bloom level: evaluate" in system_prompt
    assert "Difficulty: hard" in system_prompt
    assert "judge, justify, or critique" in system_prompt
    assert "[chunk_id: 11]" in user_prompt
    assert "Round Robin scheduling assigns" in user_prompt


def test_mcq_answer_text_is_normalised_to_a_letter() -> None:
    content = json.dumps(
        {
            "questions": [
                {
                    "question_text": "Which statement about Round Robin scheduling is correct?",
                    "options": ["It is preemptive.", "It never preempts.", "It ignores quanta.", "It is FIFO only."],
                    "correct_answer": "It is preemptive.",
                    "source_chunk_ids": [11],
                }
            ]
        }
    )

    questions = generate_with_openai(_request(question_type="mcq"), CONTEXTS, client=FakeClient(content))

    assert questions[0].correct_answer == "A"
    assert len(questions[0].options) == 4


def test_hallucinated_chunk_ids_are_discarded() -> None:
    content = json.dumps(
        {
            "questions": [
                {
                    "question_text": "Explain what causes a deadlock between competing processes.",
                    "source_chunk_ids": [999, 12],
                }
            ]
        }
    )

    questions = generate_with_openai(_request(), CONTEXTS, client=FakeClient(content))

    assert questions[0].source_chunk_ids == [12]


def test_mcq_with_too_few_options_is_rejected() -> None:
    content = json.dumps(
        {"questions": [{"question_text": "Which one is correct?", "options": ["A only", "B only"]}]}
    )

    with pytest.raises(GenerationProviderError, match="no usable questions"):
        generate_with_openai(_request(question_type="mcq"), CONTEXTS, client=FakeClient(content))


def test_malformed_json_is_reported_clearly() -> None:
    with pytest.raises(GenerationProviderError, match="malformed JSON"):
        generate_with_openai(_request(), CONTEXTS, client=FakeClient("not json at all"))


def test_missing_questions_array_is_reported_clearly() -> None:
    with pytest.raises(GenerationProviderError, match="no \"questions\" array"):
        generate_with_openai(_request(), CONTEXTS, client=FakeClient(json.dumps({"result": []})))


def test_provider_failure_surfaces_as_502(client: TestClient, db_session, monkeypatch) -> None:
    document = Document(filename="os.pdf", unit="Unit 1", status=DocumentStatus.READY)
    db_session.add(document)
    db_session.flush()
    db_session.add(Chunk(document_id=document.id, index=0, text="Round Robin uses a fixed time quantum."))
    db_session.commit()

    monkeypatch.setattr(settings, "llm_provider", "openai")
    monkeypatch.setattr(settings, "llm_api_key", None)

    response = client.post(
        "/api/generate",
        json={"unit": "Unit 1", "topic": "scheduling", "question_type": "short_answer", "count": 1},
    )

    assert response.status_code == 502
    assert "LLM_API_KEY" in response.json()["detail"]


def test_generate_endpoint_uses_the_configured_llm(client: TestClient, db_session, monkeypatch) -> None:
    document = Document(filename="os.pdf", unit="Unit 1", status=DocumentStatus.READY)
    db_session.add(document)
    db_session.flush()
    db_session.add(Chunk(document_id=document.id, index=0, text="Round Robin uses a fixed time quantum."))
    db_session.commit()

    content = json.dumps(
        {"questions": [{"question_text": "Explain the role of the time quantum in Round Robin scheduling."}]}
    )
    monkeypatch.setattr(settings, "llm_provider", "openai")
    monkeypatch.setattr(
        "app.services.generation.openai_provider.build_client", lambda configuration=None: FakeClient(content)
    )

    response = client.post(
        "/api/generate",
        json={"unit": "Unit 1", "topic": "scheduling", "question_type": "short_answer", "count": 1},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["provider"] == "openai"
    assert body["questions"][0]["question_text"].startswith("Explain the role of the time quantum")
    assert body["questions"][0]["id"] is not None
