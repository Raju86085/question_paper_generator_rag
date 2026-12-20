from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.db.models import AISettings
from app.db.session import get_db
from app.schemas.settings import AISettingsRead, AISettingsUpdate
from app.services.ai_settings import get_ai_configuration

router = APIRouter(
    prefix="/settings", tags=["settings"], dependencies=[Depends(get_current_user)]
)


def _response(db: Session) -> AISettingsRead:
    config = get_ai_configuration(db)
    return AISettingsRead(
        provider=config.provider,
        model=config.model,
        api_key_configured=bool(config.api_key),
    )


@router.get("/ai", response_model=AISettingsRead)
def read_ai_settings(db: Annotated[Session, Depends(get_db)]) -> AISettingsRead:
    return _response(db)


@router.put("/ai", response_model=AISettingsRead)
def save_ai_settings(
    payload: AISettingsUpdate, db: Annotated[Session, Depends(get_db)]
) -> AISettingsRead:
    current = get_ai_configuration(db)
    supplied_key = payload.api_key.get_secret_value().strip() if payload.api_key else ""
    if payload.clear_api_key and supplied_key:
        raise HTTPException(
            status_code=422,
            detail="Choose either a replacement key or remove the saved key.",
        )
    key = None if payload.clear_api_key else supplied_key or current.api_key
    if payload.provider == "openai" and not key:
        raise HTTPException(status_code=422, detail="Enter an API key to use OpenAI.")
    saved = db.get(AISettings, 1)
    if saved is None:
        saved = AISettings(id=1)
        db.add(saved)
    saved.provider = payload.provider
    saved.model = payload.model
    saved.api_key = key
    db.commit()
    return _response(db)
