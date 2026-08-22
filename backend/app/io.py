from __future__ import annotations

import math
import re
from io import BytesIO
from typing import Any

import pandas as pd
from fastapi import HTTPException, UploadFile


HCP_ALIASES = {
    "hcp_id": [
        "doctor_id",
        "hcp_id",
        "hcpid",
        "id",
        "hcp",
        "hcp_code",
        "physician_id",
        "doc_id",
        "doctorid",
    ],
    "hcp_name": [
        "hcp_name",
        "doctor_name",
        "doc_name",
        "docname",
        "name",
        "physician_name",
        "doctor",
        "hcpname",
    ],
    "phone": [
        "phone",
        "ph_no",
        "phno",
        "phone_no",
        "phone_number",
        "mobile",
        "contact",
        "doc_ph_no",
        "doc_phone",
        "doctor_phone",
        "doctor_phone_number",
        "doc_phone_number",
        "doctor_ph_no",
        "doc_ph_no",
        "hcp_phone",
        "contact_number",
        "mobile_number",
    ],
    "city": ["city", "market", "metro"],
    "region": ["region", "sub_region", "zone", "territory_region", "operating_region"],
    "lat": ["latitude", "lat", "y"],
    "lng": ["longitude", "lng", "lon", "long", "x"],
    "specialty": ["specialty", "speciality", "therapy_area"],
    "rx_potential": [
        "potential_score",
        "rx_potential",
        "potential",
        "rx",
        "revenue_potential",
        "rxpotential",
    ],
    "workload": ["workload_score", "workload", "workload_index", "effort", "calls"],
    "current_rep": ["current_rep", "assigned_rep", "current_sales_rep"],
    "travel_time": ["travel_time", "travel", "avg_travel"],
}

REP_ALIASES = {
    "rep_id": ["rep_id", "repid", "id", "sales_rep", "rep", "rep_code"],
    "rep_name": ["rep_name", "name", "sales_rep_name"],
    "city": ["city", "market", "metro"],
    "region": ["region", "zone"],
    "capacity": ["max_workload", "capacity", "max_hcps"],
    "lat": ["latitude", "lat", "home_lat"],
    "lng": ["longitude", "lng", "lon", "long", "home_lng"],
    "medicine_type": ["medicine_type", "therapy_line", "therapy", "portfolio"],
    "medicine": ["medicine", "product", "brand"],
    "email": ["email", "rep_email", "mail", "e_mail", "email_id", "emailid"],
}


def _norm(col: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(col).strip().lower()).strip("_")


def _pick(columns: list[str], aliases: list[str]) -> str | None:
    lookup = {_norm(c): c for c in columns}
    for alias in aliases:
        if alias in lookup:
            return lookup[alias]
    return None


def _pick_phone(columns: list[str], aliases: list[str]) -> str | None:
    found = _pick(columns, aliases)
    if found:
        return found
    for column in columns:
        key = _norm(column)
        if "phone" in key or key.endswith("_ph_no") or key.endswith("_phno"):
            return column
    return None


def _to_float(value: Any, default: float | None = 0.0) -> float | None:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _to_str(value: Any, default: str = "") -> str:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return default
    text = str(value).strip()
    return text if text and text.lower() != "nan" else default


def _to_phone(value: Any) -> str:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return ""
    if isinstance(value, bool):
        return ""
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        if value.is_integer():
            return str(int(value))
        return str(value).strip()
    text = str(value).strip()
    if text.lower() in {"", "nan", "<na>", "none", "null"}:
        return ""
    if re.fullmatch(r"-?\d+\.0+", text):
        return text.split(".", 1)[0]
    return text


def _phone_series(frame: pd.DataFrame, column: str | None) -> pd.Series:
    if not column:
        return pd.Series([""] * len(frame), index=frame.index, dtype="object")
    return frame[column].map(_to_phone).astype("object")


def _str_series(frame: pd.DataFrame, column: str | None, default: str = "") -> pd.Series:
    if not column:
        return pd.Series([default] * len(frame), index=frame.index, dtype="object")
    series = frame[column]
    out = series.astype("string").fillna(default).str.strip()
    blank = out.str.lower().isin(["", "nan", "<na>", "none", "null"])
    return out.mask(blank, default).astype("object")


def _float_series(frame: pd.DataFrame, column: str | None, default: float | None) -> pd.Series:
    if not column:
        return pd.Series([default] * len(frame), index=frame.index, dtype="object")
    numeric = pd.to_numeric(frame[column], errors="coerce")
    if default is None:
        return numeric.where(numeric.notna(), None).astype("object")
    return numeric.fillna(default).astype("object")


def read_table(upload: UploadFile) -> pd.DataFrame:
    raw = upload.file.read()
    if not raw:
        raise HTTPException(status_code=422, detail=f"{upload.filename or 'file'} is empty.")
    buffer = BytesIO(raw)
    name = (upload.filename or "").lower()
    try:
        if name.endswith(".csv"):
            return pd.read_csv(buffer)
        if name.endswith(".xlsx") or name.endswith(".xls"):
            try:
                return pd.read_excel(buffer, engine="calamine")
            except Exception:
                buffer.seek(0)
                return pd.read_excel(buffer, engine="openpyxl")
        try:
            buffer.seek(0)
            return pd.read_csv(buffer)
        except Exception:
            buffer.seek(0)
            try:
                return pd.read_excel(buffer, engine="calamine")
            except Exception:
                buffer.seek(0)
                return pd.read_excel(buffer, engine="openpyxl")
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not parse {upload.filename}: {exc}") from exc


def _map_rows(df: pd.DataFrame, aliases: dict[str, list[str]], kind: str) -> list[dict[str, Any]]:
    if df.empty:
        raise HTTPException(status_code=422, detail=f"{kind} file has no rows.")
    columns = list(df.columns)
    mapping: dict[str, str] = {}
    for field, names in aliases.items():
        if kind == "HCP" and field == "phone":
            found = _pick_phone(columns, names)
        else:
            found = _pick(columns, names)
        if found:
            mapping[field] = found

    required = "hcp_id" if kind == "HCP" else "rep_id"
    if required not in mapping:
        raise HTTPException(
            status_code=422,
            detail=(
                f"{kind} file is missing an ID column. Expected one of: "
                f"{', '.join(['Doctor_ID' if kind == 'HCP' else 'Rep_ID'] + aliases[required])}."
            ),
        )

    if kind == "HCP":
        mapped = pd.DataFrame(
            {
                "hcp_id": _str_series(df, mapping.get("hcp_id")),
                "hcp_name": _str_series(df, mapping.get("hcp_name")),
                "phone": _phone_series(df, mapping.get("phone")),
                "city": _str_series(df, mapping.get("city"), "Unknown"),
                "region": _str_series(df, mapping.get("region"), "Unknown"),
                "lat": _float_series(df, mapping.get("lat") if "lat" in mapping else None, None),
                "lng": _float_series(df, mapping.get("lng") if "lng" in mapping else None, None),
                "specialty": _str_series(df, mapping.get("specialty"), "General Physician"),
                "rx_potential": _float_series(df, mapping.get("rx_potential"), 50),
                "workload": _float_series(df, mapping.get("workload"), 40),
                "current_rep": _str_series(df, mapping.get("current_rep")),
                "travel_time": _float_series(df, mapping.get("travel_time"), 0),
            }
        )
        mapped = mapped[mapped["hcp_id"] != ""]
        mapped.loc[mapped["hcp_name"] == "", "hcp_name"] = mapped["hcp_id"]
    else:
        mapped = pd.DataFrame(
            {
                "rep_id": _str_series(df, mapping.get("rep_id")),
                "rep_name": _str_series(df, mapping.get("rep_name")),
                "city": _str_series(df, mapping.get("city"), "Unknown"),
                "region": _str_series(df, mapping.get("region")),
                "capacity": _float_series(df, mapping.get("capacity"), 0),
                "lat": _float_series(df, mapping.get("lat") if "lat" in mapping else None, None),
                "lng": _float_series(df, mapping.get("lng") if "lng" in mapping else None, None),
                "medicine_type": _str_series(df, mapping.get("medicine_type")),
                "medicine": _str_series(df, mapping.get("medicine")),
                "email": _str_series(df, mapping.get("email")),
            }
        )
        mapped = mapped[mapped["rep_id"] != ""]
        mapped.loc[mapped["rep_name"] == "", "rep_name"] = mapped["rep_id"]

    rows = mapped.to_dict("records")
    for row in rows:
        for key, value in row.items():
            if value is None:
                continue
            if isinstance(value, float) and math.isnan(value):
                row[key] = None
            elif hasattr(value, "item"):
                try:
                    native = value.item()
                    row[key] = None if isinstance(native, float) and math.isnan(native) else native
                except (ValueError, AttributeError):
                    pass
    if not rows:
        raise HTTPException(status_code=422, detail=f"No valid {kind} records were detected.")
    return rows


def parse_hcp_file(upload: UploadFile) -> list[dict[str, Any]]:
    return _map_rows(read_table(upload), HCP_ALIASES, "HCP")


def parse_rep_file(upload: UploadFile) -> list[dict[str, Any]]:
    return _map_rows(read_table(upload), REP_ALIASES, "Sales representative")


def unique_cities(hcps: list[dict[str, Any]], reps: list[dict[str, Any]]) -> list[str]:
    values = {row["city"] for row in hcps if row.get("city")}
    values.update(row["city"] for row in reps if row.get("city"))
    return sorted(values)


def regions_for_city(hcps: list[dict[str, Any]], city: str) -> list[str]:
    needle = city.strip().lower()
    values = sorted({row["region"] for row in hcps if str(row.get("city", "")).lower() == needle and row.get("region")})
    return values
