"""Resolve saved AI settings without mutating process-wide environment settings."""

from dataclasses import dataclass, field

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import AISettings


@dataclass(frozen=True)
class AIConfiguration:
    provider: str
    model: str
    api_key: str | None = field(default=None, repr=False)


def get_ai_configuration(db: Session | None = None) -> AIConfiguration:
    saved = db.get(AISettings, 1) if db is not None else None
    if saved is not None:
        return AIConfiguration(saved.provider, saved.model, saved.api_key)
    return AIConfiguration(
        settings.llm_provider.strip().casefold() or "template",
        settings.llm_model,
        settings.llm_api_key,
    )
