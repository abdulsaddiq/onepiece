import base64
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import secrets

try:
    import jwt as pyjwt
except ImportError:  # pragma: no cover - stdlib HS256 fallback
    pyjwt = None

_EPHEMERAL_FALLBACK_KEY = secrets.token_urlsafe(48)
_SCRYPT_N = 2**14
_SCRYPT_R = 8
_SCRYPT_P = 1


import os


def _get_jwt_secret() -> str:
    try:
        from ..core.config import settings

        configured = (settings.jwt_secret_key or "").strip()
    except ImportError:
        configured = os.getenv("JWT_SECRET_KEY", "").strip()
    if configured:
        return configured
    return _EPHEMERAL_FALLBACK_KEY


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=64,
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    if not password or not stored_hash:
        return False
    parts = stored_hash.split("$")
    if len(parts) != 6 or parts[0] != "scrypt":
        return False
    try:
        n, r, p = int(parts[1]), int(parts[2]), int(parts[3])
        salt = bytes.fromhex(parts[4])
        expected = bytes.fromhex(parts[5])
    except ValueError:
        return False
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=n,
        r=r,
        p=p,
        dklen=len(expected),
    )
    return hmac.compare_digest(derived, expected)


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(val: str) -> bytes:
    padding = "=" * (-len(val) % 4)
    return base64.urlsafe_b64decode(val + padding)


def create_access_token(
    user_id: int,
    email: str = "",
    expires_minutes: int | None = None,
    secret: str | None = None,
    username: str | None = None,
) -> str:
    if expires_minutes is not None:
        ttl = expires_minutes
    else:
        try:
            from ..core.config import settings

            ttl = settings.jwt_expire_minutes
        except ImportError:
            ttl = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "username": username or "",
        "email": email or "",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=ttl)).timestamp()),
    }
    signing_key = secret if secret is not None else _get_jwt_secret()
    if pyjwt is not None:
        return pyjwt.encode(payload, signing_key, algorithm="HS256")

    header_b64 = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(signing_key.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(sig)}"


def decode_access_token(token: str, secret: str | None = None) -> dict:
    if not token or not isinstance(token, str):
        raise ValueError("Missing token.")
    signing_key = secret if secret is not None else _get_jwt_secret()
    if pyjwt is not None:
        try:
            return pyjwt.decode(token, signing_key, algorithms=["HS256"])
        except pyjwt.PyJWTError as exc:
            raise ValueError("Invalid or expired authentication token.") from exc

    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Malformed authentication token.")
    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64))
        if header.get("alg") != "HS256":
            raise ValueError("Unsupported token algorithm.")
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(signing_key.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_decode(sig_b64), expected_sig):
            raise ValueError("Invalid token signature.")
        payload = json.loads(_b64url_decode(payload_b64))
    except Exception as exc:
        raise ValueError("Invalid authentication token.") from exc

    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or datetime.now(timezone.utc).timestamp() >= exp:
        raise ValueError("Authentication token has expired.")
    return payload
