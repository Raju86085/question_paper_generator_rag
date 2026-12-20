"""Provider dispatch for context-grounded question generation."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from app.core.config import settings
from app.schemas.generation import GeneratedQuestion, GenerationRequest
from app.services.ai_settings import AIConfiguration
from app.services.generation.openai_provider import (
    GenerationProviderError,
    generate_with_openai,
)
from app.services.generation.template_provider import generate_with_template

TEMPLATE_PROVIDER = "template"
OPENAI_PROVIDER = "openai"


@dataclass(frozen=True, slots=True)
class GenerationContext:
    """One retrieved chunk offered to the generator as grounding."""

    chunk_id: int
    text: str


def active_provider() -> str:
    """The configured provider, normalised."""

    return settings.llm_provider.strip().casefold() or TEMPLATE_PROVIDER


def generate_questions(
    request: GenerationRequest,
    contexts: Sequence[GenerationContext],
    *,
    client: object | None = None,
    configuration: AIConfiguration | None = None,
) -> list[GeneratedQuestion]:
    """Generate questions from the supplied context without inventing source facts.

    ``client`` is only used by the OpenAI provider and exists so the LLM path can
    be tested without a network call.
    """

    if not contexts:
        return []

    provider = configuration.provider if configuration else active_provider()
    if provider == OPENAI_PROVIDER:
        return generate_with_openai(request, contexts, client=client, configuration=configuration)
    if provider != TEMPLATE_PROVIDER:
        raise GenerationProviderError(
            f"Unknown LLM_PROVIDER '{provider}'. Use 'openai' or 'template'."
        )
    return generate_with_template(request, contexts)
