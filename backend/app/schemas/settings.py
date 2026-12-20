from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr


class AISettingsRead(BaseModel):
    provider: str
    model: str
    api_key_configured: bool


class AISettingsUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    provider: Literal["template", "openai"]
    model: str = Field(min_length=1, max_length=255)
    api_key: SecretStr | None = Field(default=None, max_length=4096)
    clear_api_key: bool = False
