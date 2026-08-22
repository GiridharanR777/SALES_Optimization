from __future__ import annotations

from typing import Any


SPECIALTY_MEDICINE_AFFINITY: dict[str, list[str]] = {
    "Diabetologist": ["Anti-Diabetic"],
    "Cardiologist": ["Cardiovascular"],
    "General Physician": [
        "General Medicine & Anti-Infective",
        "Anti-Diabetic",
        "Cardiovascular",
        "Respiratory Care",
        "Gastroenterology",
        "Orthopedics & Pain",
    ],
    "Pulmonologist": ["Respiratory Care"],
    "Gastroenterologist": ["Gastroenterology"],
    "Orthopedician": ["Orthopedics & Pain"],
    "Neurologist": ["Neuro-Psychiatry"],
    "Oncologist": ["Oncology Care"],
}

SPECIALTY_ALIASES = {
    "cardiology": "Cardiologist",
    "cardiologist": "Cardiologist",
    "diabetology": "Diabetologist",
    "diabetologist": "Diabetologist",
    "endocrinology": "Diabetologist",
    "endocrinologist": "Diabetologist",
    "general physician": "General Physician",
    "general": "General Physician",
    "gp": "General Physician",
    "internal medicine": "General Physician",
    "pulmonology": "Pulmonologist",
    "pulmonologist": "Pulmonologist",
    "respiratory": "Pulmonologist",
    "gastroenterology": "Gastroenterologist",
    "gastroenterologist": "Gastroenterologist",
    "orthopedics": "Orthopedician",
    "orthopedician": "Orthopedician",
    "orthopaedics": "Orthopedician",
    "neurology": "Neurologist",
    "neurologist": "Neurologist",
    "oncology": "Oncologist",
    "oncologist": "Oncologist",
}

PRIORITY_PROFILES = {
    "balance_territories": {
        "label": "Balance Territories (Recommended)",
        "travel": 1.0,
        "potential": 0.8,
        "disruption": 1.5,
        "medicine": 2.5,
        "workload_tolerance": 0.14,
        "potential_tolerance": 0.20,
        "max_reassignment": 1.0,
    },
    "maximize_medicine_match": {
        "label": "Maximize Medicine & Specialty Match",
        "travel": 0.8,
        "potential": 0.6,
        "disruption": 0.5,
        "medicine": 6.0,
        "workload_tolerance": 0.18,
        "potential_tolerance": 0.25,
        "max_reassignment": 1.0,
    },
    "reduce_travel_strict": {
        "label": "Reduce Travel (Strict Balance)",
        "travel": 3.5,
        "potential": 0.6,
        "disruption": 0.8,
        "medicine": 1.5,
        "workload_tolerance": 0.14,
        "potential_tolerance": 0.25,
        "max_reassignment": 1.0,
    },
    "reduce_travel_flexible": {
        "label": "Reduce Travel (Flexible / Max Savings)",
        "travel": 4.5,
        "potential": 0.3,
        "disruption": 0.6,
        "medicine": 1.0,
        "workload_tolerance": 0.25,
        "potential_tolerance": 0.35,
        "max_reassignment": 1.0,
    },
    "balance_sales_opportunity": {
        "label": "Balance Sales Opportunity",
        "travel": 0.5,
        "potential": 2.5,
        "disruption": 0.8,
        "medicine": 2.0,
        "workload_tolerance": 0.15,
        "potential_tolerance": 0.10,
        "max_reassignment": 1.0,
    },
    "preserve_relationships": {
        "label": "Preserve Existing Relationships",
        "travel": 0.3,
        "potential": 0.3,
        "disruption": 8.0,
        "medicine": 1.5,
        "workload_tolerance": 0.20,
        "potential_tolerance": 0.30,
        "max_reassignment": 0.30,
    },
}

PRIORITY_VALUES = list(PRIORITY_PROFILES.keys())
CAPACITY_VALUES = ["proportional", "hard_cap"]

GROQ_PRIORITY_MAP = {
    "balance territories (recommended)": "balance_territories",
    "balance territories": "balance_territories",
    "maximize medicine & specialty match": "maximize_medicine_match",
    "maximize medicine and specialty match": "maximize_medicine_match",
    "reduce travel (strict balance)": "reduce_travel_strict",
    "reduce travel (flexible / max savings)": "reduce_travel_flexible",
    "balance sales opportunity": "balance_sales_opportunity",
    "preserve existing relationships": "preserve_relationships",
    "balance_workload": "balance_territories",
    "balanced": "balance_territories",
    "maximize_potential": "balance_sales_opportunity",
    "minimize_travel": "reduce_travel_strict",
}


def normalize_specialty(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return "General Physician"
    return SPECIALTY_ALIASES.get(text.lower(), text)


def allowed_medicine_types(specialty: Any) -> list[str]:
    key = normalize_specialty(specialty)
    return SPECIALTY_MEDICINE_AFFINITY.get(key, ["General Medicine & Anti-Infective"])


def medicine_matches(specialty: Any, medicine_type: Any) -> bool:
    med = str(medicine_type or "").strip().lower()
    if not med:
        return False
    return any(med == item.lower() for item in allowed_medicine_types(specialty))


def normalize_priority(value: Any) -> str:
    if not value:
        return "balance_territories"
    text = str(value).strip()
    if text in PRIORITY_PROFILES:
        return text
    cleaned = " ".join(text.replace("⚖️", "").replace("💊", "").replace("🚗", "").replace("💰", "").replace("🤝", "").split()).lower()
    return GROQ_PRIORITY_MAP.get(cleaned, "balance_territories")


def normalize_capacity(value: Any) -> str:
    text = str(value or "proportional").strip().lower()
    if text in {"hard_cap", "hard cap", "strict", "strict hard cap"}:
        return "hard_cap"
    if text in {"equal", "unconstrained"}:
        return "proportional"
    return "proportional"
