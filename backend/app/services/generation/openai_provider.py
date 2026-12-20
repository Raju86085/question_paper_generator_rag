"""OpenAI-backed question generation.

The client is injectable so the provider can be exercised in tests without a
network call or an API key.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Sequence
from typing import Any, Protocol

from app.schemas.generation import GeneratedQuestion, GenerationRequest
from app.services.ai_settings import AIConfiguration, get_ai_configuration
from app.services.generation.prompts import build_system_prompt, build_user_prompt

logger = logging.getLogger(__name__)

_MCQ_LETTERS = ("A", "B", "C", "D")


class GenerationProviderError(RuntimeError):
    """Raised when the configured LLM cannot produce usable questions."""


class ChatClient(Protocol):
    """The single method this module needs from an OpenAI-style client."""

    chat: Any


def build_client(configuration: AIConfiguration | None = None) -> ChatClient:
    """Construct a real OpenAI client from configuration."""

    configuration = configuration or get_ai_configuration()
    if not configuration.api_key:
        raise GenerationProviderError(
            "LLM_API_KEY is required when LLM_PROVIDER=openai. Add it in Settings or backend/.env."
        )
    try:
        from openai import OpenAI
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise GenerationProviderError(
            "OpenAI support requires the openai package. Install the backend dependencies."
        ) from exc
    return OpenAI(api_key=configuration.api_key)


def generate_with_openai(
    request: GenerationRequest,
    contexts: Sequence[Any],
    *,
    client: ChatClient | None = None,
    configuration: AIConfiguration | None = None,
) -> list[GeneratedQuestion]:
    """Ask the model for grounded questions and validate what comes back."""

    configuration = configuration or get_ai_configuration()
    client = client or build_client(configuration)
    try:
        response = client.chat.completions.create(
            model=configuration.model,
            temperature=0.3,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": build_system_prompt(request)},
                {"role": "user", "content": build_user_prompt(request, contexts)},
            ],
        )
    except GenerationProviderError:
        raise
    except Exception as exc:  # The SDK raises provider-specific errors.
        raise GenerationProviderError("The AI request failed. Check the API key and model in Settings, then try again.") from exc

    content = _extract_content(response)
    raw_questions = _parse_payload(content)
    valid_ids = {item.chunk_id for item in contexts}
    fallback_id = contexts[0].chunk_id if contexts else None

    questions: list[GeneratedQuestion] = []
    for item in raw_questions:
        question = _coerce_question(item, request, valid_ids, fallback_id)
        if question is not None:
            questions.append(question)
        if len(questions) == request.count:
            break

    if not questions:
        raise GenerationProviderError(
            "The LLM returned no usable questions. Try a narrower topic or a different model."
        )
    if len(questions) < request.count:
        logger.warning(
            "Requested %s questions but only %s were usable.", request.count, len(questions)
        )
    return questions


def _extract_content(response: Any) -> str:
    try:
        content = response.choices[0].message.content
    except (AttributeError, IndexError, TypeError) as exc:
        raise GenerationProviderError("The LLM response had an unexpected shape.") from exc
    if not content or not content.strip():
        raise GenerationProviderError("The LLM returned an empty response.")
    return content


def _parse_payload(content: str) -> list[dict[str, Any]]:
    try:
        payload = json.loads(content)
    except json.JSONDecodeError as exc:
        raise GenerationProviderError("The LLM returned malformed JSON.") from exc

    questions = payload.get("questions") if isinstance(payload, dict) else None
    if isinstance(payload, list):  # Tolerate a bare array.
        questions = payload
    if not isinstance(questions, list) or not questions:
        raise GenerationProviderError('The LLM response contained no "questions" array.')
    return [item for item in questions if isinstance(item, dict)]


def _coerce_question(
    item: dict[str, Any],
    request: GenerationRequest,
    valid_ids: set[int],
    fallback_id: int | None,
) -> GeneratedQuestion | None:
    """Convert one raw item into a question, or drop it if it is unusable."""

    text = str(item.get("question_text") or "").strip()
    if len(text) < 10:
        return None

    options: list[str] | None = None
    correct_answer = item.get("correct_answer")
    if request.question_type == "mcq":
        options = _coerce_options(item.get("options"))
        if options is None:
            return None
        correct_answer = _coerce_mcq_answer(correct_answer, options)
    elif correct_answer is not None:
        correct_answer = str(correct_answer).strip() or None

    return GeneratedQuestion(
        question_text=text,
        type=request.question_type,
        options=options,
        correct_answer=correct_answer,
        marks=request.marks,
        difficulty=request.difficulty,
        bloom_level=request.bloom_level,
        source_chunk_ids=_coerce_source_ids(item.get("source_chunk_ids"), valid_ids, fallback_id),
    )


def _coerce_options(raw: Any) -> list[str] | None:
    if not isinstance(raw, list):
        return None
    options = [str(option).strip() for option in raw if str(option).strip()]
    return options[:4] if len(options) >= 4 else None


def _coerce_mcq_answer(raw: Any, options: list[str]) -> str:
    """Normalise the answer to a letter, accepting either a letter or the option text."""

    candidate = str(raw or "").strip()
    letter = candidate.rstrip(".)").upper()
    if letter in _MCQ_LETTERS:
        return letter
    for index, option in enumerate(options):
        if option.casefold() == candidate.casefold():
            return _MCQ_LETTERS[index]
    return _MCQ_LETTERS[0]


def _coerce_source_ids(raw: Any, valid_ids: set[int], fallback_id: int | None) -> list[int]:
    """Keep only chunk ids that were actually supplied as context."""

    selected: list[int] = []
    if isinstance(raw, list):
        for value in raw:
            try:
                chunk_id = int(value)
            except (TypeError, ValueError):
                continue
            if chunk_id in valid_ids and chunk_id not in selected:
                selected.append(chunk_id)
    if selected:
        return selected
    return [fallback_id] if fallback_id is not None else []
