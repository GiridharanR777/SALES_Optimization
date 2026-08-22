from __future__ import annotations

from io import BytesIO
from typing import Any

from openpyxl import Workbook

HIDDEN_EXPORT_KEYS = {
    "average_speed_kmh",
    "circuity_factor",
    "circuity",
}


def _export_field_name(key: str) -> str | None:
    if key in HIDDEN_EXPORT_KEYS:
        return None
    if key == "hcp_id":
        return "doc_id"
    return key


def build_excel(result: dict[str, Any]) -> bytes:
    wb = Workbook()
    summary_sheet = wb.active
    summary_sheet.title = "Summary"
    summary = result.get("dashboard_summary") or {}
    impact = result.get("business_impact") or {}
    summary_sheet.append(["Field", "Value"])
    for key, value in {**summary, **impact}.items():
        name = _export_field_name(str(key))
        if name is None:
            continue
        summary_sheet.append([name, value])

    metrics = wb.create_sheet("Target Metrics")
    metrics.append(["Metric", "Current", "Optimized", "Improvement %", "Status"])
    for row in result.get("target_metrics") or []:
        metrics.append([
            row.get("kpi"),
            row.get("before"),
            row.get("after"),
            row.get("improvement_pct"),
            row.get("status"),
        ])

    reps = wb.create_sheet("Rep Comparison")
    reps.append([
        "Rep ID", "Rep Name", "Therapy Line", "Medicine", "HCPs Before", "HCPs After",
        "Workload Before", "Workload After", "Target Capacity", "Travel Before", "Travel After",
    ])
    for row in result.get("rep_comparison") or []:
        reps.append([
            row.get("rep_id"), row.get("rep_name"), row.get("medicine_type"), row.get("medicine"),
            row.get("hcps_before"), row.get("hcps_after"),
            row.get("workload_before"), row.get("workload_after"), row.get("target_capacity"),
            row.get("travel_before"), row.get("travel_after"),
        ])

    assigns = wb.create_sheet("Assignments")
    assigns.append([
        "doc_id", "Doctor Name", "Phone", "Specialty", "Previous Rep", "New Rep", "New Rep Email",
        "Assignment Status",
        "Medicine Type", "Medicine Match", "Rx Potential", "Workload", "Reason", "Locked",
    ])
    for row in result.get("assignments") or []:
        assigns.append([
            row.get("hcp_id"), row.get("hcp_name"), row.get("phone"), row.get("specialty"), row.get("previous_rep"),
            row.get("new_rep"), row.get("new_rep_email"), row.get("assignment_status"), row.get("new_rep_medicine_type"),
            row.get("medicine_matched"), row.get("rx_potential"), row.get("workload"),
            row.get("reason"), row.get("locked"),
        ])

    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()
