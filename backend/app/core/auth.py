import base64
import hashlib
import hmac
import json
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import User
from app.db.session import get_db


bearer = HTTPBearer(auto_error=False)


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt, expected = stored.split("$", maxsplit=1)
    actual = hash_password(password, bytes.fromhex(salt)).split("$", maxsplit=1)[1]
    return hmac.compare_digest(actual, expected)


def create_access_token(user: User) -> str:
    payload = {"sub": user.id, "role": user.role.value, "exp": int((datetime.now(UTC) + timedelta(hours=8)).timestamp())}
    encoded = _encode(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(settings.auth_secret.encode(), encoded.encode(), hashlib.sha256).digest()
    return f"{encoded}.{_encode(signature)}"


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)
) -> User:
    if credentials is None or credentials.scheme.casefold() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        encoded_payload, encoded_signature = credentials.credentials.split(".", maxsplit=1)
        expected = hmac.new(settings.auth_secret.encode(), encoded_payload.encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(_decode(encoded_signature), expected):
            raise ValueError
        payload = json.loads(_decode(encoded_payload))
        if int(payload["exp"]) < int(datetime.now(UTC).timestamp()):
            raise ValueError
        user = db.get(User, int(payload["sub"]))
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        user = None
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


def require_reviewer(user: User = Depends(get_current_user)) -> User:
    if user.role.value not in {"admin", "faculty", "reviewer"}:
        raise HTTPException(status_code=403, detail="Review permission required")
    return user


def _encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode().rstrip("=")


def _decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))
