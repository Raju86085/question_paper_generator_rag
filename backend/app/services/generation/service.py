"""Provider-independent, context-grounded question generation for the MVP."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
import re

from app.schemas.generation import GeneratedQuestion, GenerationRequest
from app.core.config import settings


@dataclass(frozen=True, slots=True)
class GenerationContext:
    chunk_id: int
    text: str


def generate_questions(
    request: GenerationRequest, contexts: Sequence[GenerationContext]
) -> list[GeneratedQuestion]:
    """Generate questions from supplied context without inventing source facts."""

    if not contexts:
        return []
    if settings.llm_provider.casefold() == "openai":
        return _generate_with_openai(request, contexts)

    questions: list[GeneratedQuestion] = []
    for index in range(request.count):
        context = contexts[index % len(contexts)]
        statement = _first_statement(context.text)
        question_text, answer, options = _build_question(request, statement)
        questions.append(
            GeneratedQuestion(
                question_text=question_text,
                type=request.question_type,
                options=options,
                correct_answer=answer,
                marks=request.marks,
                difficulty=request.difficulty,
                bloom_level=request.bloom_level,
                source_chunk_ids=[context.chunk_id],
            )
        )
    return questions


def _generate_with_openai(
    request: GenerationRequest, contexts: Sequence[GenerationContext]
) -> list[GeneratedQuestion]:
    if not settings.llm_api_key:
        raise RuntimeError("LLM_API_KEY is required when LLM_PROVIDER=openai")
    try:
        from openai import OpenAI
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise RuntimeError("OpenAI support requires the openai package") from exc

    context_text = "\n\n".join(f"[Chunk {item.chunk_id}] {item.text}" for item in contexts)
    prompt = (
        "Create exactly the requested number of exam questions using only the supplied context. "
        "If the context is insufficient, say so in the question rather than inventing facts. "
        f"Type: {request.question_type}; difficulty: {request.difficulty}; Bloom level: {request.bloom_level}; "
        f"marks: {request.marks}; count: {request.count}. Return JSON with a questions array."
    )
    response = OpenAI(api_key=settings.llm_api_key).chat.completions.create(
        model=settings.llm_model,
        temperature=0.2,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": prompt},
            {"role": "user", "content": context_text},
        ],
    )
    content = response.choices[0].message.content or "{}"
    try:
        payload = __import__("json").loads(content)
        raw_questions = payload["questions"]
        return [
            GeneratedQuestion(
                question_text=item["question_text"],
                options=item.get("options"),
                correct_answer=item.get("correct_answer"),
                type=request.question_type,
                marks=request.marks,
                difficulty=request.difficulty,
                bloom_level=request.bloom_level,
                source_chunk_ids=_source_ids(item, contexts),
            )
            for item in raw_questions[: request.count]
        ]
    except (KeyError, TypeError, ValueError, IndexError) as exc:
        raise RuntimeError("The LLM returned malformed question JSON") from exc


def _source_ids(item: dict, contexts: Sequence[GenerationContext]) -> list[int]:
    requested = item.get("source_chunk_ids")
    valid_ids = {context.chunk_id for context in contexts}
    if isinstance(requested, list):
        selected = [int(value) for value in requested if int(value) in valid_ids]
        if selected:
            return selected
    return [contexts[0].chunk_id]


def _first_statement(text: str) -> str:
    compact = " ".join(text.split())
    statement = re.split(r"(?<=[.!?])\s+", compact, maxsplit=1)[0]
    return statement.rstrip(".!?") or compact


def _build_question(
    request: GenerationRequest, statement: str
) -> tuple[str, str | None, list[str] | None]:
    if request.question_type == "mcq":
        options = [
            statement,
            "This statement is not supported by the source material.",
            "The source gives no definition related to this topic.",
            "None of the statements applies.",
        ]
        return "Which statement is supported by the study material?", "A", options
    if request.question_type == "numerical":
        return f"Using the principle described in the source, state the calculation or method that applies to: {statement}.", None, None
    if request.question_type == "long_answer":
        return f"Explain and evaluate the following source-grounded idea, using relevant reasoning: {statement}.", None, None
    return f"What does the study material explain about: {statement}?", None, None
