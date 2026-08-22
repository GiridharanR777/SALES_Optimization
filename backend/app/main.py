from __future__ import annotations

import os
from contextlib import asynccontextmanager
from typing import Any
from uuid import uuid4

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel
from psycopg.errors import UniqueViolation

from app.analysis import run_hypothesis_tests, unwrap_milp_result
from app.auth import get_current_user, login_user, public_user, signup_user
from app.chat import answer_chat
from app.db import (
    get_latest_optimization_for_session,
    get_latest_upload,
    get_optimization,
    init_db,
    list_hcp_records,
    list_optimizations,
    list_rep_records,
    list_uploads,
    load_upload_dataset,
    load_upload_dataset_by_id,
    ping_db,
    save_optimization,
    save_upload,
)
from app.domain import PRIORITY_PROFILES
from app.export import build_excel
from app.intent import CAPACITY_VALUES, PRIORITY_VALUES, extract_intent, groq_configured
from app.io import parse_hcp_file, parse_rep_file, regions_for_city, unique_cities
from app.notify import notify_representatives, smtp_configured
from app.optimizer import run_optimization
from app.store import store


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        init_db()
    except Exception as exc:
        print(f"Database init failed: {exc}")
    yield


app = FastAPI(title="TerritoryIQ API", version="1.0.0", lifespan=lifespan)

@app.middleware("http")
async def cors_middleware(request: Request, call_next):
    if request.method == "OPTIONS":
        response = Response(status_code=204)
    else:
        try:
            response = await call_next(request)
        except Exception as exc:
            origin = request.headers.get("origin") or "*"
            requested_headers = request.headers.get("access-control-request-headers", "")
            allowed_headers = f"Authorization, Content-Type, Accept, Origin, X-Requested-With, bypass-tunnel-reminder, {requested_headers}".strip(", ")
            headers = {
                "Access-Control-Allow-Origin": origin,
                "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
                "Access-Control-Allow-Headers": allowed_headers,
                "Access-Control-Allow-Private-Network": "true",
            }
            if origin != "*":
                headers["Access-Control-Allow-Credentials"] = "true"
            return JSONResponse(
                status_code=500,
                content={"detail": f"Internal server error: {str(exc)}"},
                headers=headers,
            )

    origin = request.headers.get("origin")
    requested_headers = request.headers.get("access-control-request-headers", "")
    allowed_headers = f"Authorization, Content-Type, Accept, Origin, X-Requested-With, bypass-tunnel-reminder, {requested_headers}".strip(", ")

    response.headers["Access-Control-Allow-Origin"] = origin if origin else "*"
    if origin and origin != "*":
        response.headers["Access-Control-Allow-Credentials"] = "true"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
    response.headers["Access-Control-Allow-Headers"] = allowed_headers
    response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


from fastapi.exceptions import RequestValidationError


def get_cors_headers(request: Request) -> dict[str, str]:
    origin = request.headers.get("origin") or "*"
    requested_headers = request.headers.get("access-control-request-headers", "")
    allowed_headers = f"Authorization, Content-Type, Accept, Origin, X-Requested-With, bypass-tunnel-reminder, {requested_headers}".strip(", ")
    headers = {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
        "Access-Control-Allow-Headers": allowed_headers,
        "Access-Control-Allow-Private-Network": "true",
    }
    if origin != "*":
        headers["Access-Control-Allow-Credentials"] = "true"
    return headers


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors()},
        headers=get_cors_headers(request),
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=get_cors_headers(request),
    )


def require_session(session_id: str | None, user: dict[str, Any] | None = None):
    try:
        return store.get(session_id)
    except KeyError:
        if user and session_id:
            payload = load_upload_dataset(session_id, user["id"])
            if payload:
                cities = payload.get("cities") or unique_cities(payload["hcps"], payload["reps"])
                return store.restore(session_id, payload["hcps"], payload["reps"], cities)
        if user:
            latest = get_latest_upload(user["id"])
            if latest:
                payload = load_upload_dataset(latest["session_id"], user["id"])
                if payload:
                    cities = payload.get("cities") or unique_cities(payload["hcps"], payload["reps"])
                    return store.restore(latest["session_id"], payload["hcps"], payload["reps"], cities)
        raise HTTPException(
            status_code=400,
            detail="Missing session. Upload the HCP and sales representative datasets first.",
        )


class AuthRequest(BaseModel):
    name: str | None = None
    email: str
    password: str


class IntentRequest(BaseModel):
    session_id: str | None = None
    prompt: str


class LockRequest(BaseModel):
    session_id: str | None = None
    hcp_id: str
    rep_id: str | None = None


class OptimizeRequest(BaseModel):
    session_id: str | None = None
    city: str
    region: str
    priority: str = "balance_territories"
    capacity: str | None = None
    capacity_mode: str | None = None
    workload_tolerance: float = 0.15
    potential_tolerance: float = 0.15
    max_reassignment: float = 0.2
    prompt: str | None = None


class ChatRequest(BaseModel):
    session_id: str | None = None
    message: str = ""
    question: str = ""
    prompt: str = ""


class HypothesisRequest(BaseModel):
    session_id: str | None = None
    result: dict[str, Any] | None = None


class OptimizeDecisionRequest(BaseModel):
    session_id: str | None = None


class NotifyRepsRequest(BaseModel):
    session_id: str | None = None
    rep_ids: list[str] = []


def require_session(session_id: str | None, user: dict[str, Any] | None = None):
    try:
        return store.get(session_id)
    except KeyError:
        if user and session_id:
            payload = load_upload_dataset(session_id, user["id"])
            if payload:
                cities = payload.get("cities") or unique_cities(payload["hcps"], payload["reps"])
                return store.restore(session_id, payload["hcps"], payload["reps"], cities)
        raise HTTPException(
            status_code=400,
            detail="Missing session. Upload the HCP and sales representative datasets first.",
        )


def _milp_result_for_tests(
    session_id: str | None,
    user: dict[str, Any],
    body_result: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    if isinstance(body_result, dict) and body_result:
        payload = unwrap_milp_result(body_result)
        if payload:
            return payload
    if not session_id:
        return None
    session = require_session(session_id, user)
    if session.last_result:
        return unwrap_milp_result(session.last_result)
    saved = get_latest_optimization_for_session(session_id, user["id"])
    if saved:
        session.last_result = saved
        return unwrap_milp_result(saved)
    return None


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "service": "TerritoryIQ FastAPI",
        "status": "ok",
        "docs": "/docs",
        "health": "/api/health",
        "frontend": "http://localhost:5173",
        "message": "This is the API. Open the React app at http://localhost:5173",
    }


@app.get("/api/health")
def health() -> dict[str, Any]:
    db_ok = ping_db()
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "TerritoryIQ FastAPI",
        "groq": "ok" if groq_configured() else "unavailable",
        "database": "ok" if db_ok else "unavailable",
        "email": "ok" if smtp_configured() else "unavailable",
        "solver": "CBC",
    }


@app.post("/api/auth/signup")
def signup(body: AuthRequest) -> dict[str, Any]:
    try:
        return signup_user(body.name or "", body.email, body.password)
    except UniqueViolation:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not create account: {exc}") from exc


@app.post("/api/auth/login")
def login(body: AuthRequest) -> dict[str, Any]:
    try:
        return login_user(body.email, body.password)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Could not sign in right now: {exc}") from exc


@app.get("/api/auth/me")
def me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": public_user(user)}


@app.get("/api/priority-options")
def priority_options() -> dict[str, list[dict[str, str]]]:
    return {"options": [{"id": item, "label": PRIORITY_PROFILES[item]["label"]} for item in PRIORITY_VALUES]}


@app.get("/api/capacity-modes")
def capacity_modes() -> dict[str, list[dict[str, str]]]:
    labels = {
        "proportional": "Proportional sizing (scale to regional demand)",
        "hard_cap": "Strict hard cap (workload ≤ Max_Workload)",
    }
    return {"options": [{"id": item, "label": labels[item]} for item in CAPACITY_VALUES]}


@app.post("/api/upload")
def upload(
    hcp_file: UploadFile = File(...),
    rep_file: UploadFile = File(...),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    hcps = parse_hcp_file(hcp_file)
    reps = parse_rep_file(rep_file)
    cities = unique_cities(hcps, reps)
    session = store.create(hcps, reps, cities)
    try:
        saved = save_upload(
            user_id=user["id"],
            session_id=session.session_id,
            hcps=hcps,
            reps=reps,
            cities=cities,
            hcp_filename=hcp_file.filename,
            rep_filename=rep_file.filename,
            user_email=user.get("email"),
            user_name=user.get("name"),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not store this user's dataset in Neon: {exc}") from exc
    return {
        "session_id": session.session_id,
        "upload_id": saved["id"],
        "user_id": user["id"],
        "user_email": user.get("email"),
        "hcp_count": len(hcps),
        "rep_count": len(reps),
        "cities": cities,
        "hcp_filename": hcp_file.filename,
        "rep_filename": rep_file.filename,
    }


@app.get("/api/uploads")
def uploads(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"uploads": list_uploads(user["id"]), "user": {"id": user["id"], "email": user.get("email"), "name": user.get("name")}}


@app.get("/api/uploads/latest")
def latest_upload(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    latest = get_latest_upload(user["id"])
    return {"upload": latest}


@app.post("/api/uploads/{upload_id}/activate")
def activate_upload(upload_id: str, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    payload = load_upload_dataset_by_id(upload_id, user["id"])
    if not payload:
        raise HTTPException(status_code=404, detail="Dataset was not found for this account.")
    session = store.restore(payload["session_id"], payload["hcps"], payload["reps"], payload.get("cities") or unique_cities(payload["hcps"], payload["reps"]))
    return {
        "session_id": session.session_id,
        "upload_id": payload["id"],
        "hcp_count": payload.get("hcp_count") or len(payload["hcps"]),
        "rep_count": payload.get("rep_count") or len(payload["reps"]),
        "cities": payload.get("cities") or [],
        "hcp_filename": payload.get("hcp_filename"),
        "rep_filename": payload.get("rep_filename"),
        "user_email": payload.get("user_email"),
    }


@app.get("/api/uploads/{upload_id}/hcps")
def upload_hcps(
    upload_id: str,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    rows = list_hcp_records(upload_id, user["id"], limit=limit, offset=offset)
    return {"rows": rows, "limit": limit, "offset": offset}


@app.get("/api/uploads/{upload_id}/reps")
def upload_reps(
    upload_id: str,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    rows = list_rep_records(upload_id, user["id"], limit=limit, offset=offset)
    return {"rows": rows, "limit": limit, "offset": offset}


@app.get("/api/regions")
def regions(
    session_id: str = Query(...),
    city: str = Query(...),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, list[str]]:
    session = require_session(session_id, user)
    return {"regions": regions_for_city(session.hcps, city)}


@app.post("/api/extract-intent")
async def extract(
    body: IntentRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    if not body.prompt.strip():
        raise HTTPException(status_code=422, detail="Enter a natural language prompt before extracting intent.")
    cities = session.cities
    regions = sorted({row.get("region") for row in session.hcps if row.get("region")})
    try:
        return await extract_intent(body.prompt, cities, regions)
    except RuntimeError as exc:
        message = str(exc)
        if "groq" in message.lower():
            raise HTTPException(status_code=503, detail=message) from exc
        raise HTTPException(status_code=500, detail=message) from exc


@app.post("/api/lock")
def lock(body: LockRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    hcp = next((row for row in session.hcps if row["hcp_id"] == body.hcp_id), None)
    if not hcp:
        raise HTTPException(status_code=404, detail=f"HCP {body.hcp_id} was not found in this session.")
    rep_id = body.rep_id or hcp.get("current_rep")
    if not rep_id:
        raise HTTPException(status_code=422, detail="Provide a rep_id to lock this HCP, or ensure the HCP has a current assignment.")
    session.locks[body.hcp_id] = rep_id
    return {
        "hcp_id": body.hcp_id,
        "rep_id": rep_id,
        "locks": [{"hcp_id": key, "rep_id": value} for key, value in session.locks.items()],
    }


@app.delete("/api/lock/{hcp_id}")
def unlock(
    hcp_id: str,
    session_id: str = Query(...),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    session = require_session(session_id, user)
    session.locks.pop(hcp_id, None)
    return {
        "hcp_id": hcp_id,
        "locks": [{"hcp_id": key, "rep_id": value} for key, value in session.locks.items()],
    }


@app.post("/api/optimize")
def optimize(body: OptimizeRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    capacity = body.capacity or body.capacity_mode or "proportional"
    result = run_optimization(
        hcps=session.hcps,
        reps=session.reps,
        locks=session.locks,
        city=body.city,
        region=body.region,
        priority=body.priority,
        capacity=capacity,
        workload_tolerance=body.workload_tolerance,
        potential_tolerance=body.potential_tolerance,
        max_reassignment=body.max_reassignment,
    )
    pending_id = str(uuid4())
    result["id"] = pending_id
    result["decision"] = "pending"
    result["accepted"] = False
    session.last_result = result
    session.last_scope = {"city": body.city, "region": body.region, "priority": body.priority, "capacity": capacity}
    return result


@app.post("/api/optimize/accept")
def accept_optimization(
    body: OptimizeDecisionRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    result = session.last_result
    if not result:
        raise HTTPException(status_code=400, detail="Run optimization before accepting a result.")
    if result.get("accepted"):
        return result
    scope = session.last_scope or {}
    result["decision"] = "accepted"
    result["accepted"] = True
    run_id = save_optimization(
        user_id=user["id"],
        session_id=session.session_id,
        result=result,
        city=scope.get("city") or "",
        region=scope.get("region") or "",
        priority=scope.get("priority") or "balance_territories",
        capacity=scope.get("capacity") or "proportional",
    )
    result["id"] = run_id
    session.last_result = result
    return result


@app.post("/api/optimize/reject")
def reject_optimization(
    body: OptimizeDecisionRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    session.last_result = None
    return {"decision": "rejected", "accepted": False}


def _meaningful_text(value: Any) -> str:
    text = str(value or "").strip()
    if not text or text in {"—", "-"} or text.lower() in {"nan", "none", "null"}:
        return ""
    return text


def _enrich_assignments(session) -> list[dict[str, Any]]:
    result = session.last_result or {}
    assignments = [dict(row) for row in (result.get("assignments") or [])]
    hcps = {str(row.get("hcp_id")): row for row in (session.hcps or [])}
    reps = {str(row.get("rep_id")): row for row in (session.reps or [])}
    for row in assignments:
        hcp = hcps.get(str(row.get("hcp_id") or "")) or {}
        rep = reps.get(str(row.get("new_rep") or "")) or {}
        row["phone"] = _meaningful_text(row.get("phone")) or _meaningful_text(hcp.get("phone")) or ""
        row["hcp_name"] = row.get("hcp_name") or hcp.get("hcp_name") or ""
        row["specialty"] = row.get("specialty") or hcp.get("specialty") or ""
        row["new_rep_email"] = row.get("new_rep_email") or rep.get("email") or ""
        row["new_rep_name"] = row.get("new_rep_name") or rep.get("rep_name") or row.get("new_rep")
    return assignments


@app.post("/api/notify-reps")
def notify_reps(
    body: NotifyRepsRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    session = require_session(body.session_id, user)
    scope = session.last_scope or {}
    return notify_representatives(
        assignments=_enrich_assignments(session),
        reps=session.reps or [],
        rep_ids=body.rep_ids,
        city=str(scope.get("city") or ""),
        region=str(scope.get("region") or ""),
    )


@app.get("/api/history")
def history(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"history": list_optimizations(user["id"])}


@app.get("/api/history/{run_id}")
def history_detail(run_id: str, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    result = get_optimization(run_id, user["id"])
    if not result:
        raise HTTPException(status_code=404, detail="Optimization run was not found.")
    return result


@app.get("/api/hypothesis-test")
def hypothesis_test(
    session_id: str = Query(...),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    result = _milp_result_for_tests(session_id, user)
    if not result:
        raise HTTPException(status_code=400, detail="Run optimization before requesting hypothesis tests.")
    return run_hypothesis_tests(result)


@app.post("/api/hypothesis-test")
def hypothesis_test_post(
    body: HypothesisRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    result = _milp_result_for_tests(body.session_id, user, body.result)
    if not result:
        raise HTTPException(status_code=400, detail="Run optimization before requesting hypothesis tests.")
    return run_hypothesis_tests(result)


@app.get("/api/export")
def export_excel(
    session_id: str = Query(...),
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    session = require_session(session_id, user)
    if not session.last_result:
        raise HTTPException(status_code=400, detail="Run optimization before exporting.")
    payload = build_excel(session.last_result)
    city = (session.last_scope or {}).get("city", "territory")
    region = (session.last_scope or {}).get("region", "export")
    filename = f"TerritoryIQ_{city}_{region}.xlsx".replace(" ", "_")
    return Response(
        content=payload,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.post("/api/chat")
async def chat(body: ChatRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    session = require_session(body.session_id, user)
    message = (body.message or body.question or body.prompt).strip()
    if not message:
        raise HTTPException(status_code=422, detail="Enter a question before sending.")
    reply = await answer_chat(message, session.last_result)
    return {"reply": reply, "answer": reply, "message": reply}
