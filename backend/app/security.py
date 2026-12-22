"""Passwords, sessions, the current-user dependency, login throttling and AI quotas."""

import hashlib
import secrets
import threading
import time
from collections import defaultdict, deque
from collections.abc import Coroutine
from datetime import timedelta
from typing import Any

import anyio.from_thread
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, Request, Response
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from .config import Settings
from .db import get_db
from .errors import ApiError
from .models import AuthSession, UsageEvent, User, utcnow

COOKIE_NAME = "puja_session"
_hasher = PasswordHasher()  # argon2id with library defaults
_DUMMY_HASH = _hasher.hash("timing-equaliser")


# ── Passwords ──────────────────────────────────────────────────────────────────


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str | None, password: str) -> bool:
    """Constant-ish time whether or not the user exists."""
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and bool(password_hash)
    except (VerificationError, InvalidHashError):
        return False


# ── Sessions ───────────────────────────────────────────────────────────────────


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, user: User, response: Response, settings: Settings) -> None:
    token = secrets.token_urlsafe(32)
    expires = utcnow() + timedelta(days=settings.session_days)
    db.add(AuthSession(user_id=user.id, token_hash=_token_hash(token), expires_at=expires))
    db.commit()
    response.set_cookie(
        COOKIE_NAME,
        token,
        max_age=settings.session_days * 86400,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        path="/",
    )


def end_session(db: Session, request: Request, response: Response) -> None:
    token = request.cookies.get(COOKIE_NAME)
    if token:
        db.execute(delete(AuthSession).where(AuthSession.token_hash == _token_hash(token)))
        db.commit()
    response.delete_cookie(COOKIE_NAME, path="/")


def optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    session = db.scalar(select(AuthSession).where(AuthSession.token_hash == _token_hash(token)))
    if session is None:
        return None
    if session.expires_at <= utcnow():
        db.delete(session)
        db.commit()
        return None
    return session.user


def current_user(user: User | None = Depends(optional_user)) -> User:
    if user is None:
        raise ApiError(401, "unauthorized", "Please sign in to continue")
    return user


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def run_async(coro: Coroutine[Any, Any, Any]) -> Any:
    """Await a coroutine from a plain `def` endpoint. Those run in a worker thread, so their database
    and image work never blocks the event loop that everyone else's requests share."""

    async def go():
        return await coro

    return anyio.from_thread.run(go)


# ── Login throttling ───────────────────────────────────────────────────────────


class LoginThrottle:
    """Sliding-window counter per key: failed sign-ins, new accounts, anonymous lookups.

    ponytail: per-process memory; move to Redis if the API ever runs as several processes.
    """

    def __init__(self, max_failures: int, window_s: float,
                 message: str = "Too many failed sign-in attempts. Try again in 15 minutes."):
        self.max_failures, self.window_s, self.message = max_failures, window_s, message
        self._fails: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _recent(self, key: str) -> deque[float]:
        q, cutoff = self._fails[key], time.monotonic() - self.window_s
        while q and q[0] < cutoff:
            q.popleft()
        return q

    def exceeded(self, key: str) -> bool:
        return len(self._recent(key)) >= self.max_failures

    def check(self, *keys: str) -> None:
        if any(len(self._recent(k)) >= self.max_failures for k in keys):
            raise ApiError(429, "rate_limited", self.message)

    def fail(self, *keys: str) -> None:
        now = time.monotonic()
        if len(self._fails) > 10_000:  # forget keys whose window has passed
            for k in [k for k, q in self._fails.items() if not q or q[-1] < now - self.window_s]:
                del self._fails[k]
        for k in keys:
            self._fails[k].append(now)

    def take(self, key: str) -> None:
        """Check and count in one step, so requests sent at the same moment can't all pass the check."""
        with self._lock:
            self.check(key)
            self.fail(key)

    def reset(self, *keys: str) -> None:
        for k in keys:
            self._fails.pop(k, None)


# ── AI quotas ──────────────────────────────────────────────────────────────────


_quota_lock = threading.Lock()


def reserve_quota(db: Session, user: User, kind: str, limit: int, total: int | None = None) -> str:
    """Atomically check the daily quota (and the whole site's, if `total`) and record one use (commits).
    Returns the use's id, for `refund_quota` when the work fails through no fault of the user.

    ponytail: process-wide lock; with several API processes use a DB row lock instead.
    """
    with _quota_lock:
        check_quota(db, user, kind, limit)
        since = utcnow() - timedelta(days=1)
        if total is not None and (db.scalar(select(func.count()).select_from(UsageEvent).where(
                UsageEvent.kind == kind, UsageEvent.created_at >= since)) or 0) >= total:
            raise ApiError(429, "site_busy",
                           "The free planner has reached today's limit for everyone. Try again tomorrow.")
        event = UsageEvent(user_id=user.id, kind=kind)
        db.add(event)
        db.commit()
        return event.id


def refund_quota(db: Session, event_id: str) -> None:
    db.execute(delete(UsageEvent).where(UsageEvent.id == event_id))
    db.commit()


def check_quota(db: Session, user: User, kind: str, limit: int) -> None:
    since = utcnow() - timedelta(days=1)
    used = db.scalar(
        select(func.count())
        .select_from(UsageEvent)
        .where(
            UsageEvent.user_id == user.id,
            UsageEvent.kind == kind,
            UsageEvent.created_at >= since,
        )
    )
    if (used or 0) >= limit:
        noun = {"generation": "trip generations", "refinement": "refinement messages"}.get(kind, "place lookups")
        raise ApiError(
            429, "rate_limited", f"You've used today's {limit} {noun}. Try again tomorrow."
        )

