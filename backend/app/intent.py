from __future__ import annotations

import json
import os
import re
from typing import Any

import httpx
from dotenv import load_dotenv

from app.domain import (
    CAPACITY_VALUES,
    PRIORITY_PROFILES,
    PRIORITY_VALUES,
    normalize_capacity,
    normalize_priority,
)

load_dotenv()

DECOMMISSIONED_MODELS = {
    "mixtral-8x7b-32768",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "llama3-8b-8192",
    "llama3-70b-8192",
    "gemma-7b-it",
    "gemma2-9b-it",
}

def _get_groq_api_key() -> str:
    load_dotenv(override=True)
    return (os.getenv("GROQ_API_KEY") or "").strip()

def _get_groq_model() -> str:
    load_dotenv(override=True)
    val = (os.getenv("GROQ_MODEL") or "groq/compound").strip()
    if not val or val.lower() in DECOMMISSIONED_MODELS or "mixtral" in val.lower() or "llama-3.3" in val.lower():
        return "groq/compound"
    return val

def groq_configured() -> bool:
    return bool(_get_groq_api_key())


def _clamp(value: Any, default: float, lo: float = 0.05, hi: float = 1.0) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    if number > 1:
        number = number / 100.0
    return max(lo, min(hi, number))


def fallback_intent(prompt: str) -> dict[str, Any]:
    text = prompt.lower()
    priority = "balance_territories"
    if any(word in text for word in ("medicine", "specialty", "therapy", "portfolio")):
        priority = "maximize_medicine_match"
    elif "relationship" in text or "preserve" in text or "continuity" in text:
        priority = "preserve_relationships"
    elif "flexible" in text and "travel" in text:
        priority = "reduce_travel_flexible"
    elif any(word in text for word in ("travel", "distance", "windshield", "drive")):
        priority = "reduce_travel_strict"
    elif any(word in text for word in ("potential", "rx", "revenue", "opportunity")):
        priority = "balance_sales_opportunity"

    capacity = "hard_cap" if "hard cap" in text or "hard_cap" in text else "proportional"
    percents = [int(match) / 100 for match in re.findall(r"(\d+)\s*%", text)]
    profile = PRIORITY_PROFILES[priority]
    max_reassignment = percents[0] if percents else profile["max_reassignment"]

    return {
        "priority": priority,
        "capacity": capacity,
        "workload_tolerance": profile["workload_tolerance"],
        "potential_tolerance": profile["potential_tolerance"],
        "max_reassignment": max(0.05, min(1.0, max_reassignment)),
        "detected_city": None,
        "detected_region": None,
        "explanation": (
            "Local rule-based intent used because Groq is not configured. "
            f"Interpreted the prompt as {PRIORITY_PROFILES[priority]['label']} with {capacity} capacity."
        ),
    }


def _parse_json_payload(text: str) -> dict[str, Any]:
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?", "", cleaned).removesuffix("```").strip()
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start >= 0 and end > start:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def _unique_models() -> list[str]:
    raw_list = [
        _get_groq_model(),
        "groq/compound",
        "groq/compound-mini",
        "qwen/qwen3.6-27b",
        "openai/gpt-oss-20b",
    ]
    models: list[str] = []
    for model in raw_list:
        if model and model.lower() not in DECOMMISSIONED_MODELS and model not in models:
            models.append(model)
    return models or ["groq/compound"]


def groq_chat_sync(
    messages: list[dict[str, str]],
    temperature: float = 0.1,
    json_mode: bool = False,
    timeout: float = 35,
    max_models: int | None = None,
) -> str:
    api_key = _get_groq_api_key()
    if not api_key:
        raise RuntimeError("Groq unavailable: GROQ_API_KEY is not configured.")

    last_error: Exception | None = None
    payload_extra = {"response_format": {"type": "json_object"}} if json_mode else {}
    models = _unique_models()
    with httpx.Client(timeout=timeout) as client:
        for model in models:
            try:
                response = client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={"model": model, "messages": messages, "temperature": temperature, **payload_extra},
                )
            except httpx.HTTPError as exc:
                last_error = exc
                continue
            if response.status_code < 400:
                return response.json()["choices"][0]["message"]["content"]
            last_error = RuntimeError(f"Groq unavailable: {response.status_code} {response.text[:240]}")
    raise RuntimeError(str(last_error) if last_error else "Groq unavailable")


async def groq_chat(messages: list[dict[str, str]], temperature: float = 0.2, json_mode: bool = False) -> str:
    api_key = _get_groq_api_key()
    if not api_key:
        raise RuntimeError("Groq unavailable: GROQ_API_KEY is not configured.")

    last_error: Exception | None = None
    payload_extra = {"response_format": {"type": "json_object"}} if json_mode else {}
    async with httpx.AsyncClient(timeout=35) as client:
        for model in _unique_models():
            try:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={"model": model, "messages": messages, "temperature": temperature, **payload_extra},
                )
            except httpx.HTTPError as exc:
                last_error = exc
                continue
            if response.status_code < 400:
                return response.json()["choices"][0]["message"]["content"]
            last_error = RuntimeError(f"Groq unavailable: {response.status_code} {response.text[:240]}")
    raise RuntimeError(str(last_error) if last_error else "Groq unavailable")


_REGION_SPEED_CACHE: dict[str, dict[str, Any]] = {}


def get_dynamic_region_params(city: str, region: str, docs: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    cache_key = f"{city}::{region}"
    if cache_key in _REGION_SPEED_CACHE:
        return _REGION_SPEED_CACHE[cache_key]

    default_params = {
        "speed_kmh": 30.0,
        "circuity": 1.30,
        "reasoning": "Standard baseline default speed applied.",
    }
    coords = [row for row in (docs or []) if row.get("lat") is not None and row.get("lng") is not None]
    coord_context = ""
    if coords:
        lats = [float(row["lat"]) for row in coords]
        lngs = [float(row["lng"]) for row in coords]
        coord_context = (
            f"Geographic Center: ({sum(lats)/len(lats):.4f}, {sum(lngs)/len(lngs):.4f}) | "
            f"Bounding Box: [{min(lats):.4f}, {max(lats):.4f}], [{min(lngs):.4f}, {max(lngs):.4f}]"
        )

    if not _get_groq_api_key():
        _REGION_SPEED_CACHE[cache_key] = default_params
        return default_params

    prompt = f"""
You are a GIS transit and urban traffic specialist.
Provide realistic field sales travel estimates for:
- City: {city}
- Sub-Region: {region}
- {coord_context}

Requirements:
1. "average_speed_kmh": Average realistic driving speed in km/h (typically 15.0 - 24.0 for dense metro cores, 25.0 - 35.0 for outer corridors, 35.0 - 48.0 for semi-urban).
2. "circuity_factor": Actual road distance multiplier over Haversine straight-line distance (typically 1.22 to 1.45).
3. "reasoning": 1 concise sentence describing the urban density/road grid conditions.

Return ONLY a JSON object:
{{
    "average_speed_kmh": 20.0,
    "circuity_factor": 1.34,
    "reasoning": "High-density urban area with frequent traffic signals."
}}
"""
    try:
        content = groq_chat_sync(
            [
                {"role": "system", "content": "You are a GIS transportation expert. Output raw valid JSON only."},
                {"role": "user", "content": prompt},
            ],
            json_mode=True,
            timeout=4.0,
            max_models=1,
        )
        data = _parse_json_payload(content)
        params = {
            "speed_kmh": float(data.get("average_speed_kmh", 30.0)),
            "circuity": float(data.get("circuity_factor", 1.30)),
            "reasoning": data.get("reasoning", "Estimated via regional geographic profile."),
        }
        _REGION_SPEED_CACHE[cache_key] = params
        return params
    except Exception:
        _REGION_SPEED_CACHE[cache_key] = default_params
        return default_params


async def extract_intent(
    prompt: str,
    available_cities: list[str] | None = None,
    available_regions: list[str] | None = None,
) -> dict[str, Any]:
    if not _get_groq_api_key():
        return fallback_intent(prompt)

    cities = available_cities or []
    regions = available_regions or []
    system = f"""
You are an expert Operations Research & Territory Design AI Assistant.
Parse the user's natural language requirement into a structured JSON configuration.

Available Cities: {cities}
Available Regions: {regions}

Return ONLY a JSON object matching this schema:
{{
    "detected_city": string or null,
    "detected_region": string or null,
    "priority": one of {PRIORITY_VALUES},
    "capacity": "proportional" | "hard_cap",
    "workload_tolerance": float between 0.05 and 0.50,
    "potential_tolerance": float between 0.05 and 0.60,
    "max_reassignment": float between 0.05 and 1.00,
    "explanation": string
}}
"""
    try:
        content = await groq_chat(
            [
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            json_mode=True,
        )
        parsed = _parse_json_payload(content)
        priority = normalize_priority(parsed.get("priority") or parsed.get("priority_goal"))
        capacity = normalize_capacity(parsed.get("capacity") or parsed.get("capacity_mode"))
        city = parsed.get("detected_city")
        region = parsed.get("detected_region")
        if city and cities and city not in cities:
            city = next((item for item in cities if item.lower() == str(city).lower()), None)
        if region and regions and region not in regions:
            region = next((item for item in regions if item.lower() == str(region).lower()), None)
        return {
            "priority": priority,
            "capacity": capacity,
            "workload_tolerance": _clamp(parsed.get("workload_tolerance"), PRIORITY_PROFILES[priority]["workload_tolerance"], 0.05, 0.5),
            "potential_tolerance": _clamp(parsed.get("potential_tolerance") or parsed.get("potential_tolerance"), PRIORITY_PROFILES[priority]["potential_tolerance"], 0.05, 0.6),
            "max_reassignment": _clamp(
                parsed.get("max_reassignment") or parsed.get("max_reassignment_pct"),
                PRIORITY_PROFILES[priority]["max_reassignment"],
                0.05,
                1.0,
            ),
            "detected_city": city,
            "detected_region": region,
            "explanation": parsed.get("explanation") or content,
        }
    except Exception as exc:
        raise RuntimeError(str(exc)) from exc
