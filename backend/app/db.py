from __future__ import annotations

import json
import os
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator
from uuid import uuid4

import psycopg
from dotenv import load_dotenv
from psycopg import sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

load_dotenv()

USERS_SQL = """
CREATE TABLE IF NOT EXISTS public.tiq_users (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    data_schema TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.tiq_users ADD COLUMN IF NOT EXISTS data_schema TEXT;
"""


def normalize_database_url(raw: str) -> str:
    url = (raw or "").strip().strip('"').strip("'")
    if not url:
        return ""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    if not url.startswith("postgresql://") and "@" in url:
        url = f"postgresql://neondb_owner:{url}"
    return url


def _get_database_url() -> str:
    return normalize_database_url(os.getenv("DATABASE_URL", ""))


def database_configured() -> bool:
    return bool(_get_database_url())


def user_schema_name(user_id: str) -> str:
    return "user_" + str(user_id).replace("-", "").lower()


def _t(schema: str, table: str) -> sql.Composed:
    return sql.SQL("{}.{}").format(sql.Identifier(schema), sql.Identifier(table))


@contextmanager
def get_conn() -> Iterator[psycopg.Connection]:
    db_url = _get_database_url()
    if not db_url:
        raise RuntimeError("DATABASE_URL is not configured.")
    conn = psycopg.connect(db_url, connect_timeout=15, row_factory=dict_row)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def ping_db() -> bool:
    if not _get_database_url():
        return False
    try:
        with get_conn() as conn:
            conn.execute("SELECT 1")
        return True
    except Exception:
        return False


def _public_table_exists(conn: psycopg.Connection, name: str) -> bool:
    row = conn.execute("SELECT to_regclass(%s) AS rel", (f"public.{name}",)).fetchone()
    return bool(row and row.get("rel"))


INITIALIZED_SCHEMAS: set[str] = set()


def ensure_user_schema(conn: psycopg.Connection, user_id: str) -> str:
    schema = user_schema_name(user_id)
    if schema in INITIALIZED_SCHEMAS:
        return schema
    conn.execute(sql.SQL("CREATE SCHEMA IF NOT EXISTS {}").format(sql.Identifier(schema)))
    uploads = _t(schema, "uploads")
    hcps = _t(schema, "hcp_records")
    reps = _t(schema, "rep_records")
    opts = _t(schema, "optimizations")
    conn.execute(
        sql.SQL(
            """
            CREATE TABLE IF NOT EXISTS {} (
                id UUID PRIMARY KEY,
                session_id TEXT NOT NULL UNIQUE,
                hcp_filename TEXT,
                rep_filename TEXT,
                hcp_count INTEGER NOT NULL DEFAULT 0,
                rep_count INTEGER NOT NULL DEFAULT 0,
                is_current BOOLEAN NOT NULL DEFAULT TRUE,
                cities JSONB NOT NULL DEFAULT '[]'::jsonb,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        ).format(uploads)
    )
    conn.execute(
        sql.SQL(
            """
            CREATE TABLE IF NOT EXISTS {} (
                id BIGSERIAL PRIMARY KEY,
                upload_id UUID NOT NULL REFERENCES {} (id) ON DELETE CASCADE,
                hcp_id TEXT NOT NULL,
                hcp_name TEXT,
                city TEXT,
                region TEXT,
                lat DOUBLE PRECISION,
                lng DOUBLE PRECISION,
                specialty TEXT,
                rx_potential DOUBLE PRECISION,
                workload DOUBLE PRECISION,
                current_rep TEXT,
                travel_time DOUBLE PRECISION,
                phone TEXT
            )
            """
        ).format(hcps, uploads)
    )
    conn.execute(sql.SQL("ALTER TABLE {} ADD COLUMN IF NOT EXISTS phone TEXT").format(hcps))
    conn.execute(
        sql.SQL(
            """
            CREATE TABLE IF NOT EXISTS {} (
                id BIGSERIAL PRIMARY KEY,
                upload_id UUID NOT NULL REFERENCES {} (id) ON DELETE CASCADE,
                rep_id TEXT NOT NULL,
                rep_name TEXT,
                city TEXT,
                region TEXT,
                capacity DOUBLE PRECISION,
                lat DOUBLE PRECISION,
                lng DOUBLE PRECISION,
                medicine_type TEXT,
                medicine TEXT,
                email TEXT
            )
            """
        ).format(reps, uploads)
    )
    conn.execute(sql.SQL("ALTER TABLE {} ADD COLUMN IF NOT EXISTS email TEXT").format(reps))
    conn.execute(
        sql.SQL(
            """
            CREATE TABLE IF NOT EXISTS {} (
                id UUID PRIMARY KEY,
                upload_id UUID REFERENCES {} (id) ON DELETE SET NULL,
                session_id TEXT,
                city TEXT,
                region TEXT,
                priority TEXT,
                capacity_mode TEXT,
                status TEXT,
                hcp_count INTEGER,
                rep_count INTEGER,
                rx_potential DOUBLE PRECISION,
                workload_improvement DOUBLE PRECISION,
                travel_improvement DOUBLE PRECISION,
                account_continuity DOUBLE PRECISION,
                result JSONB NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        ).format(opts, uploads)
    )
    conn.execute(
        "UPDATE public.tiq_users SET data_schema = %s WHERE id = %s AND (data_schema IS NULL OR data_schema = '')",
        (schema, user_id),
    )
    INITIALIZED_SCHEMAS.add(schema)
    return schema


def _schema_for(conn: psycopg.Connection, user_id: str) -> str:
    row = conn.execute("SELECT data_schema FROM public.tiq_users WHERE id = %s", (user_id,)).fetchone()
    if row and row.get("data_schema"):
        return str(row["data_schema"])
    return ensure_user_schema(conn, user_id)


def _copy_rows(conn: psycopg.Connection, table: sql.Composed, columns: list[str], rows: list[tuple[Any, ...]]) -> None:
    if not rows:
        return
    query = sql.SQL("COPY {} ({}) FROM STDIN").format(
        table,
        sql.SQL(", ").join(sql.Identifier(column) for column in columns),
    )
    with conn.cursor() as cur:
        with cur.copy(query) as copy:
            for row in rows:
                copy.write_row(row)


def _migrate_shared_into_user_schemas(conn: psycopg.Connection) -> None:
    users = conn.execute("SELECT id FROM public.tiq_users").fetchall()
    for user in users:
        ensure_user_schema(conn, str(user["id"]))

    if not _public_table_exists(conn, "tiq_uploads"):
        return

    for user in users:
        user_id = str(user["id"])
        schema = user_schema_name(user_id)
        conn.execute(
            sql.SQL(
                """
                INSERT INTO {} (
                    id, session_id, hcp_filename, rep_filename, hcp_count, rep_count,
                    is_current, cities, created_at, updated_at
                )
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count,
                       COALESCE(is_current, TRUE), COALESCE(cities, '[]'::jsonb), created_at, COALESCE(updated_at, created_at)
                FROM public.tiq_uploads
                WHERE user_id = %s
                ON CONFLICT (id) DO NOTHING
                """
            ).format(_t(schema, "uploads")),
            (user_id,),
        )
        if _public_table_exists(conn, "tiq_hcp_records"):
            conn.execute(
                sql.SQL(
                    """
                    INSERT INTO {} (
                        upload_id, hcp_id, hcp_name, city, region, lat, lng,
                        specialty, rx_potential, workload, current_rep, travel_time
                    )
                    SELECT h.upload_id, h.hcp_id, h.hcp_name, h.city, h.region, h.lat, h.lng,
                           h.specialty, h.rx_potential, h.workload, h.current_rep, h.travel_time
                    FROM public.tiq_hcp_records h
                    JOIN public.tiq_uploads u ON u.id = h.upload_id
                    WHERE u.user_id = %s
                    """
                ).format(_t(schema, "hcp_records")),
                (user_id,),
            )
        if _public_table_exists(conn, "tiq_rep_records"):
            conn.execute(
                sql.SQL(
                    """
                    INSERT INTO {} (
                        upload_id, rep_id, rep_name, city, region, capacity, lat, lng, medicine_type, medicine
                    )
                    SELECT r.upload_id, r.rep_id, r.rep_name, r.city, r.region, r.capacity, r.lat, r.lng,
                           r.medicine_type, r.medicine
                    FROM public.tiq_rep_records r
                    JOIN public.tiq_uploads u ON u.id = r.upload_id
                    WHERE u.user_id = %s
                    """
                ).format(_t(schema, "rep_records")),
                (user_id,),
            )
        if _public_table_exists(conn, "tiq_optimizations"):
            conn.execute(
                sql.SQL(
                    """
                    INSERT INTO {} (
                        id, upload_id, session_id, city, region, priority, capacity_mode, status,
                        hcp_count, rep_count, rx_potential, workload_improvement, travel_improvement,
                        account_continuity, result, created_at
                    )
                    SELECT id, upload_id, session_id, city, region, priority, capacity_mode, status,
                           hcp_count, rep_count, rx_potential, workload_improvement, travel_improvement,
                           account_continuity, result, created_at
                    FROM public.tiq_optimizations
                    WHERE user_id = %s
                    ON CONFLICT (id) DO NOTHING
                    """
                ).format(_t(schema, "optimizations")),
                (user_id,),
            )

    conn.execute("DROP TABLE IF EXISTS public.tiq_hcp_records")
    conn.execute("DROP TABLE IF EXISTS public.tiq_rep_records")
    conn.execute("DROP TABLE IF EXISTS public.tiq_optimizations")
    conn.execute("DROP TABLE IF EXISTS public.tiq_uploads")


def init_db() -> None:
    if not DATABASE_URL:
        return
    with get_conn() as conn:
        conn.execute(USERS_SQL)


def create_user(name: str, email: str, password_hash: str) -> dict[str, Any]:
    user_id = str(uuid4())
    schema = user_schema_name(user_id)
    with get_conn() as conn:
        row = conn.execute(
            """
            INSERT INTO public.tiq_users (id, name, email, password_hash, data_schema)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, name, email, data_schema, created_at
            """,
            (user_id, name, email, password_hash, schema),
        ).fetchone()
        ensure_user_schema(conn, user_id)
    return _serialize_user(row)


def get_user_by_email(email: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT id, name, email, password_hash, data_schema, created_at
            FROM public.tiq_users
            WHERE lower(email) = lower(%s)
            """,
            (email,),
        ).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, name, email, data_schema, created_at FROM public.tiq_users WHERE id = %s",
            (user_id,),
        ).fetchone()
        if row:
            ensure_user_schema(conn, user_id)
    return _serialize_user(row) if row else None


def _executemany(conn: psycopg.Connection, query: sql.Composed, rows: list[tuple[Any, ...]], batch: int = 250) -> None:
    if not rows:
        return
    with conn.cursor() as cur:
        for start in range(0, len(rows), batch):
            cur.executemany(query, rows[start : start + batch])


def save_upload(
    user_id: str,
    session_id: str,
    hcps: list[dict[str, Any]],
    reps: list[dict[str, Any]],
    cities: list[str],
    hcp_filename: str | None,
    rep_filename: str | None,
    user_email: str | None = None,
    user_name: str | None = None,
) -> dict[str, Any]:
    upload_id = str(uuid4())
    email = (user_email or "").strip().lower()
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        uploads = _t(schema, "uploads")
        conn.execute(
            sql.SQL("UPDATE {} SET is_current = FALSE, updated_at = NOW() WHERE is_current = TRUE").format(uploads)
        )
        conn.execute(
            sql.SQL(
                """
                INSERT INTO {} (
                    id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, is_current, cities, updated_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, TRUE, %s, NOW())
                """
            ).format(uploads),
            (upload_id, session_id, hcp_filename, rep_filename, len(hcps), len(reps), Jsonb(cities)),
        )
        _copy_rows(
            conn,
            _t(schema, "hcp_records"),
            [
                "upload_id", "hcp_id", "hcp_name", "city", "region", "lat", "lng",
                "specialty", "rx_potential", "workload", "current_rep", "travel_time", "phone",
            ],
            [
                (
                    upload_id,
                    row.get("hcp_id"),
                    row.get("hcp_name"),
                    row.get("city"),
                    row.get("region"),
                    row.get("lat"),
                    row.get("lng"),
                    row.get("specialty"),
                    row.get("rx_potential"),
                    row.get("workload"),
                    row.get("current_rep"),
                    row.get("travel_time"),
                    row.get("phone"),
                )
                for row in hcps
            ],
        )
        _copy_rows(
            conn,
            _t(schema, "rep_records"),
            [
                "upload_id", "rep_id", "rep_name", "city", "region", "capacity",
                "lat", "lng", "medicine_type", "medicine", "email",
            ],
            [
                (
                    upload_id,
                    row.get("rep_id"),
                    row.get("rep_name"),
                    row.get("city"),
                    row.get("region"),
                    row.get("capacity"),
                    row.get("lat"),
                    row.get("lng"),
                    row.get("medicine_type"),
                    row.get("medicine"),
                    row.get("email"),
                )
                for row in reps
            ],
        )
    return {
        "id": upload_id,
        "session_id": session_id,
        "user_id": user_id,
        "user_email": email,
        "data_schema": user_schema_name(user_id),
        "hcp_count": len(hcps),
        "rep_count": len(reps),
        "cities": cities,
        "hcp_filename": hcp_filename,
        "rep_filename": rep_filename,
        "is_current": True,
    }


def load_upload_dataset(session_id: str, user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        upload = conn.execute(
            sql.SQL(
                """
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, cities, is_current, created_at
                FROM {}
                WHERE session_id = %s
                """
            ).format(_t(schema, "uploads")),
            (session_id,),
        ).fetchone()
        if not upload:
            return None
        hcps = conn.execute(
            sql.SQL(
                """
                SELECT hcp_id, hcp_name, phone, city, region, lat, lng, specialty, rx_potential, workload, current_rep, travel_time
                FROM {}
                WHERE upload_id = %s
                ORDER BY id
                """
            ).format(_t(schema, "hcp_records")),
            (upload["id"],),
        ).fetchall()
        reps = conn.execute(
            sql.SQL(
                """
                SELECT rep_id, rep_name, email, city, region, capacity, lat, lng, medicine_type, medicine
                FROM {}
                WHERE upload_id = %s
                ORDER BY id
                """
            ).format(_t(schema, "rep_records")),
            (upload["id"],),
        ).fetchall()
    payload = _serialize_upload(upload, user_id) or {}
    payload["hcps"] = [dict(row) for row in hcps]
    payload["reps"] = [dict(row) for row in reps]
    return payload


def get_latest_upload(user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        row = conn.execute(
            sql.SQL(
                """
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, cities, is_current, created_at
                FROM {}
                ORDER BY is_current DESC, created_at DESC
                LIMIT 1
                """
            ).format(_t(schema, "uploads"))
        ).fetchone()
    return _serialize_upload(row, user_id) if row else None


def get_upload_by_id(upload_id: str, user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        row = conn.execute(
            sql.SQL(
                """
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, cities, is_current, created_at
                FROM {}
                WHERE id = %s
                """
            ).format(_t(schema, "uploads")),
            (upload_id,),
        ).fetchone()
    return _serialize_upload(row, user_id) if row else None


def load_upload_dataset_by_id(upload_id: str, user_id: str) -> dict[str, Any] | None:
    meta = get_upload_by_id(upload_id, user_id)
    if not meta:
        return None
    return load_upload_dataset(meta["session_id"], user_id)


def get_upload_by_session(session_id: str, user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        row = conn.execute(
            sql.SQL(
                """
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, cities, is_current, created_at
                FROM {}
                WHERE session_id = %s
                """
            ).format(_t(schema, "uploads")),
            (session_id,),
        ).fetchone()
    return _serialize_upload(row, user_id) if row else None


def list_uploads(user_id: str, limit: int = 50) -> list[dict[str, Any]]:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        rows = conn.execute(
            sql.SQL(
                """
                SELECT id, session_id, hcp_filename, rep_filename, hcp_count, rep_count, cities, is_current, created_at
                FROM {}
                ORDER BY created_at DESC
                LIMIT %s
                """
            ).format(_t(schema, "uploads")),
            (limit,),
        ).fetchall()
    return [_serialize_upload(row, user_id) for row in rows]


def list_hcp_records(upload_id: str, user_id: str, limit: int = 100, offset: int = 0) -> list[dict[str, Any]]:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        owned = conn.execute(
            sql.SQL("SELECT id FROM {} WHERE id = %s").format(_t(schema, "uploads")),
            (upload_id,),
        ).fetchone()
        if not owned:
            return []
        rows = conn.execute(
            sql.SQL(
                """
                SELECT hcp_id, hcp_name, phone, city, region, lat, lng, specialty, rx_potential, workload, current_rep
                FROM {}
                WHERE upload_id = %s
                ORDER BY id
                LIMIT %s OFFSET %s
                """
            ).format(_t(schema, "hcp_records")),
            (upload_id, limit, offset),
        ).fetchall()
    return [dict(row) for row in rows]


def list_rep_records(upload_id: str, user_id: str, limit: int = 100, offset: int = 0) -> list[dict[str, Any]]:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        owned = conn.execute(
            sql.SQL("SELECT id FROM {} WHERE id = %s").format(_t(schema, "uploads")),
            (upload_id,),
        ).fetchone()
        if not owned:
            return []
        rows = conn.execute(
            sql.SQL(
                """
                SELECT rep_id, rep_name, email, city, region, capacity, lat, lng, medicine_type, medicine
                FROM {}
                WHERE upload_id = %s
                ORDER BY id
                LIMIT %s OFFSET %s
                """
            ).format(_t(schema, "rep_records")),
            (upload_id, limit, offset),
        ).fetchall()
    return [dict(row) for row in rows]


def save_optimization(
    user_id: str,
    session_id: str,
    result: dict[str, Any],
    city: str,
    region: str,
    priority: str,
    capacity: str,
) -> str:
    run_id = str(uuid4())
    summary = result.get("dashboard_summary") or {}
    impact = result.get("business_impact") or {}
    upload = get_upload_by_session(session_id, user_id)
    payload = {**result, "id": run_id, "created_at": datetime.now(timezone.utc).isoformat()}
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        conn.execute(
            sql.SQL(
                """
                INSERT INTO {} (
                    id, upload_id, session_id, city, region, priority, capacity_mode,
                    status, hcp_count, rep_count, rx_potential, workload_improvement,
                    travel_improvement, account_continuity, result
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """
            ).format(_t(schema, "optimizations")),
            (
                run_id,
                upload["id"] if upload else None,
                session_id,
                city,
                region,
                priority,
                capacity,
                result.get("status") or summary.get("status") or "Optimal",
                summary.get("hcp_count"),
                summary.get("rep_count"),
                summary.get("rx_potential"),
                impact.get("workload_improvement"),
                impact.get("travel_improvement"),
                impact.get("account_continuity"),
                Jsonb(payload),
            ),
        )
    return run_id


def list_optimizations(user_id: str, limit: int = 50) -> list[dict[str, Any]]:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        rows = conn.execute(
            sql.SQL(
                """
                SELECT id, city, region, priority, capacity_mode, status, hcp_count, rep_count,
                       rx_potential, workload_improvement, travel_improvement, account_continuity, created_at
                FROM {}
                ORDER BY created_at DESC
                LIMIT %s
                """
            ).format(_t(schema, "optimizations")),
            (limit,),
        ).fetchall()
    return [_serialize_history(row) for row in rows]


def get_latest_optimization_for_session(session_id: str, user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        row = conn.execute(
            sql.SQL(
                """
                SELECT result FROM {}
                WHERE session_id = %s
                ORDER BY created_at DESC
                LIMIT 1
                """
            ).format(_t(schema, "optimizations")),
            (session_id,),
        ).fetchone()
    if not row:
        return None
    result = row["result"]
    if isinstance(result, str):
        return json.loads(result)
    return result


def get_optimization(run_id: str, user_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        schema = _schema_for(conn, user_id)
        row = conn.execute(
            sql.SQL("SELECT result FROM {} WHERE id = %s").format(_t(schema, "optimizations")),
            (run_id,),
        ).fetchone()
    if not row:
        return None
    result = row["result"]
    if isinstance(result, str):
        return json.loads(result)
    return result


def _serialize_user(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None
    created = row.get("created_at")
    user_id = str(row["id"])
    return {
        "id": user_id,
        "name": row["name"],
        "email": row["email"],
        "data_schema": row.get("data_schema") or user_schema_name(user_id),
        "created_at": created.isoformat() if isinstance(created, datetime) else created,
    }


def _serialize_upload(row: dict[str, Any] | None, user_id: str | None = None) -> dict[str, Any] | None:
    if not row:
        return None
    created = row.get("created_at")
    cities = row.get("cities") or []
    if isinstance(cities, str):
        cities = json.loads(cities)
    return {
        "id": str(row["id"]),
        "user_id": str(user_id) if user_id else None,
        "data_schema": user_schema_name(user_id) if user_id else None,
        "session_id": row.get("session_id"),
        "hcp_filename": row.get("hcp_filename"),
        "rep_filename": row.get("rep_filename"),
        "hcp_count": row.get("hcp_count"),
        "rep_count": row.get("rep_count"),
        "is_current": bool(row.get("is_current", True)),
        "cities": cities,
        "created_at": created.isoformat() if isinstance(created, datetime) else created,
    }


def _pct(value: Any) -> str:
    if value is None:
        return "—"
    try:
        number = float(value)
    except (TypeError, ValueError):
        return "—"
    if abs(number) <= 1:
        number *= 100
    return f"{number:.1f}%"


def _serialize_history(row: dict[str, Any]) -> dict[str, Any]:
    created = row.get("created_at")
    if isinstance(created, datetime):
        date = created.strftime("%b %d, %Y")
        time = created.strftime("%I:%M %p")
        created_iso = created.isoformat()
    else:
        date = str(created or "")
        time = ""
        created_iso = created
    rx = row.get("rx_potential")
    return {
        "id": str(row["id"]),
        "date": date,
        "time": time,
        "created_at": created_iso,
        "city": row.get("city"),
        "region": row.get("region"),
        "status": row.get("status") or "Completed",
        "hcps": row.get("hcp_count"),
        "salesReps": row.get("rep_count"),
        "rxPotential": f"{rx:,.1f}" if isinstance(rx, (int, float)) else rx,
        "improvement": f"{_pct(row.get('workload_improvement'))} workload improvement",
        "travelReduction": _pct(row.get("travel_improvement")),
        "continuity": _pct(row.get("account_continuity")),
        "priority": row.get("priority"),
        "capacity": row.get("capacity_mode"),
    }
