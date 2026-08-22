from __future__ import annotations

from dataclasses import dataclass, field
from threading import Lock
from typing import Any
from uuid import uuid4


@dataclass
class Session:
    session_id: str
    hcps: list[dict[str, Any]] = field(default_factory=list)
    reps: list[dict[str, Any]] = field(default_factory=list)
    cities: list[str] = field(default_factory=list)
    locks: dict[str, str] = field(default_factory=dict)
    last_result: dict[str, Any] | None = None
    last_scope: dict[str, Any] = field(default_factory=dict)


class SessionStore:
    def __init__(self) -> None:
        self._sessions: dict[str, Session] = {}
        self._lock = Lock()

    def create(self, hcps: list[dict[str, Any]], reps: list[dict[str, Any]], cities: list[str]) -> Session:
        session = Session(session_id=str(uuid4()), hcps=hcps, reps=reps, cities=cities)
        with self._lock:
            self._sessions[session.session_id] = session
        return session

    def restore(
        self,
        session_id: str,
        hcps: list[dict[str, Any]],
        reps: list[dict[str, Any]],
        cities: list[str],
    ) -> Session:
        session = Session(session_id=session_id, hcps=hcps, reps=reps, cities=cities)
        with self._lock:
            existing = self._sessions.get(session_id)
            if existing:
                session.locks = existing.locks
                session.last_result = existing.last_result
                session.last_scope = existing.last_scope
            self._sessions[session.session_id] = session
        return session

    def get(self, session_id: str | None) -> Session:
        if not session_id:
            raise KeyError("Missing session")
        with self._lock:
            session = self._sessions.get(session_id)
        if not session:
            raise KeyError("Missing session")
        return session


store = SessionStore()
