from __future__ import annotations

import hashlib
import hmac
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.db import create_user, get_user_by_email, get_user_by_id

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET", "").strip() or secrets.token_hex(32)
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 7
security = HTTPBearer(auto_error=False)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200_000).hex()
    return f"pbkdf2${salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt, digest = stored.split("$", 2)
    except ValueError:
        return False
    if scheme != "pbkdf2":
        return False
    check = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200_000).hex()
    return hmac.compare_digest(check, digest)


def create_token(user: dict[str, Any]) -> str:
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])


def public_user(user: dict[str, Any]) -> dict[str, Any]:
    user_id = str(user["id"])
    return {
        "id": user_id,
        "name": user.get("name"),
        "email": user.get("email"),
        "data_schema": user.get("data_schema") or f"user_{user_id.replace('-', '')}",
        "created_at": user.get("created_at"),
    }


def signup_user(name: str, email: str, password: str) -> dict[str, Any]:
    clean_name = (name or "").strip()
    clean_email = (email or "").strip().lower()
    if len(clean_name) < 2:
        raise HTTPException(status_code=422, detail="Enter your name.")
    if not EMAIL_RE.match(clean_email):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    if len(password or "") < 8:
        raise HTTPException(status_code=422, detail="Password must be at least 8 characters.")
    if get_user_by_email(clean_email):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = create_user(clean_name, clean_email, hash_password(password))
    return {"token": create_token(user), "user": public_user(user)}


def login_user(email: str, password: str) -> dict[str, Any]:
    clean_email = (email or "").strip().lower()
    row = get_user_by_email(clean_email)
    if not row or not verify_password(password or "", row.get("password_hash") or ""):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    user = public_user(row)
    return {"token": create_token(user), "user": user}


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> dict[str, Any]:
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    try:
        payload = decode_token(credentials.credentials)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again.")
    user = get_user_by_id(str(payload.get("sub") or ""))
    if not user:
        raise HTTPException(status_code=401, detail="Account was not found. Please sign in again.")
    return user
