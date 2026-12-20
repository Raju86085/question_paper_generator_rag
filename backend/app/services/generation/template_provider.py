"""Offline question generation used when no LLM provider is configured.

This keeps the application demonstrable without an API key. Unlike a bare
template, the Bloom level and difficulty requested by the caller change the
question that is produced, so the two fields are not merely labels.
"""

from __future__ import annotations

from collections.abc import Sequence
import re
from typing import Any

from app.schemas.generation import GeneratedQuestion, GenerationRequest


# Every frame introduces the grounding statement after a colon, so the statement can be
# quoted verbatim. Re-casing it produced wrong capitals such as "first Come First Served".
_BLOOM_FRAMES: dict[str, str] = {
    "remember": "State what the study material says about the following point: {focus}",
    "understand": "Explain in your own words: {focus}",
    "apply": "Apply the following idea to a practical situation: {focus}",
    "analyze": "Analyse the following, explaining how the ideas involved relate to one another: {focus}",
    "evaluate": "Evaluate the following, justifying your judgement with reasons from the topic: {focus}",
    "create": "Propose an example or approach of your own that builds on the following: {focus}",
}

_DIFFICULTY_SUFFIX: dict[str, str] = {
    "easy": " Answer briefly.",
    "medium": "",
    "hard": " Support your answer with reasoning throughout.",
}


def generate_with_template(
    request: GenerationRequest, contexts: Sequence[Any]
) -> list[GeneratedQuestion]:
    """Build grounded questions from the retrieved context without an LLM."""

    questions: list[GeneratedQuestion] = []
    reuse_counts: dict[int, int] = {}
    for index in range(request.count):
        context = contexts[index % len(contexts)]
        # Asking for more questions than there are chunks must not repeat one question;
        # each reuse of a chunk moves on to its next sentence.
        occurrence = reuse_counts.get(context.chunk_id, 0)
        reuse_counts[context.chunk_id] = occurrence + 1
        heading, statement = _split_heading(context.text, occurrence)
        question_text, answer, options = _build_question(request, statement, heading)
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


def _build_question(
    request: GenerationRequest, statement: str, heading: str | None
) -> tuple[str, str | None, list[str] | None]:
    if request.question_type == "mcq":
        return _build_mcq(statement, heading)

    focus = _focus_phrase(statement, heading)
    if request.question_type == "numerical":
        text = (
            "Using the method or principle described in the study material, set out the calculation "
            f"that applies to the following: {focus}"
        )
    else:
        text = _BLOOM_FRAMES[request.bloom_level].format(focus=focus)

    text = _ensure_sentence(text)
    if request.question_type == "long_answer":
        text = f"{text} Develop your answer as a structured essay."

    suffix = _DIFFICULTY_SUFFIX[request.difficulty]
    if request.question_type == "long_answer" and request.difficulty == "easy":
        suffix = ""  # "Answer briefly" contradicts an essay-length answer.
    return f"{text}{suffix}", statement, None


def _build_mcq(statement: str, heading: str | None) -> tuple[str, str, list[str]]:
    topic = heading or "this topic"
    options = [
        statement,
        f"The study material makes no statement about {topic.casefold()}.",
        f"The opposite of the position the study material takes on {topic.casefold()}.",
        "None of the above statements is supported by the study material.",
    ]
    stem = (
        f"Which of the following statements about {heading} is supported by the study material?"
        if heading
        else "Which of the following statements is supported by the study material?"
    )
    return stem, "A", options


def _split_heading(text: str, occurrence: int = 0) -> tuple[str | None, str]:
    """Separate the chunker's heading prefix, and pick which sentence to build on."""

    parts = text.split("\n\n", maxsplit=1)
    if len(parts) == 2:
        candidate = parts[0].strip()
        if candidate and len(candidate) <= 120 and not candidate.endswith((".", "?", "!")):
            return candidate, _statement_at(parts[1], occurrence)
    return None, _statement_at(text, occurrence)


def _statement_at(text: str, occurrence: int = 0) -> str:
    """Return the nth usable sentence, wrapping around when the chunk runs out."""

    statements = _statements(text)
    if not statements:
        return " ".join(text.split())
    return statements[occurrence % len(statements)]


def _statements(text: str) -> list[str]:
    compact = " ".join(text.split())
    candidates = [part.strip().rstrip(".!?") for part in re.split(r"(?<=[.!?])\s+", compact)]
    # Very short fragments make poor questions, so only keep substantial sentences.
    return [candidate for candidate in candidates if len(candidate.split()) >= 4]


def _focus_phrase(statement: str, heading: str | None) -> str:
    """Choose what the question should point at, quoted exactly as the source wrote it."""

    phrase = statement.strip()
    if heading and len(phrase.split()) > 24:
        # A long statement reads badly inside a frame; name the section instead.
        return heading
    return phrase


def _ensure_sentence(text: str) -> str:
    """Close the frame with a full stop unless it already ends in punctuation."""

    stripped = text.rstrip()
    return stripped if stripped.endswith((".", "?", "!")) else f"{stripped}."
