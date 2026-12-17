from collections import deque
import threading
import time

from fastapi import HTTPException

_LOCK = threading.Lock()
_BUCKETS: dict[tuple[str, str], deque[float]] = {}


def check_rate_limit(bucket: str, key: str, limit: int, window_sec: int = 60) -> None:
    from ..core.config import settings

    if not settings.rate_limit_enabled or limit <= 0:
        return
    now = time.monotonic()
    cutoff = now - window_sec
    full_key = (bucket, key)
    with _LOCK:
        dq = _BUCKETS.setdefault(full_key, deque())
        while dq and dq[0] <= cutoff:
            dq.popleft()
        if len(dq) >= limit:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please wait a moment before trying again.",
            )
        dq.append(now)


def reset_rate_limits() -> None:
    with _LOCK:
        _BUCKETS.clear()
