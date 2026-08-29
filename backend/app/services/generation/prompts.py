"""Prompt construction for LLM-backed question generation.

Difficulty and Bloom level are turned into explicit instructions here so that
they change the generated question rather than only labelling it afterwards.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.schemas.generation import GenerationRequest
    from app.services.generation.service import GenerationContext


BLOOM_GUIDANCE: dict[str, str] = {
    "remember": "Ask the candidate to recall or state a fact, definition, or list exactly as the source presents it.",
    "understand": "Ask the candidate to explain, describe, or summarise an idea in their own words.",
    "apply": "Ask the candidate to use a stated principle, rule, or procedure in a concrete situation.",
    "analyze": "Ask the candidate to compare, contrast, or break down the relationships between the ideas in the source.",
    "evaluate": "Ask the candidate to judge, justify, or critique using criteria that the source supports.",
    "create": "Ask the candidate to design, propose, or construct something new that builds on the source material.",
}

BLOOM_STEMS: dict[str, str] = {
    "remember": "State",
    "understand": "Explain",
    "apply": "Apply",
    "analyze": "Analyse",
    "evaluate": "Evaluate",
    "create": "Design",
}

DIFFICULTY_GUIDANCE: dict[str, str] = {
    "easy": "Keep it direct and answerable from a single sentence of the source. Use plain wording.",
    "medium": "Require the candidate to connect two or three related points from the source.",
    "hard": "Require reasoning across the whole context, or a non-obvious implication of it. Avoid trick wording.",
}

TYPE_GUIDANCE: dict[str, str] = {
    "mcq": (
        "Write a multiple-choice question with exactly four options. Exactly one option must be correct "
        "and supported by the context. The three distractors must be plausible and on-topic but clearly "
        'wrong given the context. Set "correct_answer" to the letter "A", "B", "C", or "D".'
    ),
    "short_answer": (
        "Write a short-answer question answerable in two to four sentences. "
        'Put a concise model answer in "correct_answer".'
    ),
    "long_answer": (
        "Write an essay-style question that requires a structured, multi-paragraph answer. "
        'Put an outline of the expected answer in "correct_answer".'
    ),
    "numerical": (
        "Write a numerical problem that can be solved using only the data, formulae, or principles in the "
        'context. Put the worked answer, including units, in "correct_answer". '
        "If the context contains no quantitative data, ask for a derivation or a formula statement instead."
    ),
}


def build_system_prompt(request: "GenerationRequest") -> str:
    """Describe the task, the grounding rules, and the exact JSON contract."""

    return "\n".join(
        [
            "You are an experienced university examiner writing questions for a formal examination paper.",
            "",
            "GROUNDING RULES (these override every other instruction):",
            "- Use ONLY the facts in the supplied context. Never introduce outside knowledge.",
            "- Every question must be answerable by a candidate who has read only that context.",
            "- Do not invent numbers, names, dates, definitions, or citations.",
            "- If the context cannot support the requested question, write the best question it does support "
            "rather than inventing material.",
            "",
            "QUESTION SPECIFICATION:",
            f"- Produce exactly {request.count} question(s).",
            f"- Question type: {request.question_type}. {TYPE_GUIDANCE[request.question_type]}",
            f"- Bloom level: {request.bloom_level}. {BLOOM_GUIDANCE[request.bloom_level]}",
            f"- Difficulty: {request.difficulty}. {DIFFICULTY_GUIDANCE[request.difficulty]}",
            f"- Each question is worth {request.marks} mark(s); scope the question to that weight.",
            "- Each question must be self-contained. Never write 'according to the passage' or "
            "'as stated above' — the candidate will not see the source text.",
            "- Do not repeat the same question twice with different wording.",
            "",
            "OUTPUT FORMAT:",
            'Return a single JSON object: {"questions": [...]}. Each array element must be an object with keys:',
            '  "question_text"     (string, the question as it will appear on the paper)',
            '  "options"           (array of exactly 4 strings for mcq, otherwise null)',
            '  "correct_answer"    (string; the letter A-D for mcq, otherwise the model answer)',
            '  "source_chunk_ids"  (array of integers naming the chunk ids the question came from)',
            "Return nothing outside that JSON object.",
        ]
    )


def build_user_prompt(request: "GenerationRequest", contexts: Sequence["GenerationContext"]) -> str:
    """Supply the retrieved context, labelled so the model can cite chunk ids."""

    scope: list[str] = []
    if request.topic:
        scope.append(f"Topic: {request.topic}")
    if request.unit:
        scope.append(f"Unit: {request.unit}")

    blocks = [f"[chunk_id: {item.chunk_id}]\n{item.text}" for item in contexts]
    return "\n".join(
        [
            *( [" | ".join(scope), ""] if scope else [] ),
            "CONTEXT:",
            "",
            "\n\n---\n\n".join(blocks),
            "",
            f"Now write {request.count} {request.question_type} question(s) grounded in the context above.",
        ]
    )
