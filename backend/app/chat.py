from __future__ import annotations

import json
from typing import Any

from app.intent import groq_chat, groq_configured


def _summarize(result: dict[str, Any]) -> str:
    summary = result.get("dashboard_summary") or {}
    impact = result.get("business_impact") or {}
    audit = result.get("audit_results") or {}
    return json.dumps(
        {
            "city": summary.get("city"),
            "region": summary.get("region"),
            "hcp_count": summary.get("hcp_count"),
            "rep_count": summary.get("rep_count"),
            "business_impact": impact,
            "proof_metrics": result.get("proof_metrics"),
            "audit_results": audit,
            "reassignment_count": len(result.get("flows") or []),
            "rep_comparison": result.get("rep_comparison"),
        },
        default=str,
    )[:8000]


def local_answer(message: str, result: dict[str, Any] | None) -> str:
    if not result:
        return "Run an optimization first, then ask about workload, travel, continuity, or reassignments."
    text = message.lower()
    impact = result.get("business_impact") or {}
    summary = result.get("dashboard_summary") or {}
    flows = result.get("flows") or []
    if "reassign" in text or "moved" in text:
        return (
            f"{impact.get('reassigned_hcps', len(flows))} HCPs were reassigned in "
            f"{summary.get('city')} → {summary.get('region')}. Continuity is "
            f"{round(float(impact.get('account_continuity', 0)) * 100, 1)}%."
        )
    if "travel" in text:
        return (
            f"Average travel improved by {round(float(impact.get('travel_improvement', 0)) * 100, 1)}% "
            "after hybrid MILP optimization."
        )
    if "workload" in text or "balance" in text:
        return (
            f"Workload imbalance improved by {round(float(impact.get('workload_improvement', 0)) * 100, 1)}%. "
            "See rep_comparison for per-representative before/after values."
        )
    if "lock" in text:
        audit = result.get("audit_results") or {}
        return f"Locks honored: {audit.get('locks_honored', 0)} of {audit.get('locks_requested', 0)}."
    return (
        f"Optimized {summary.get('hcp_count')} HCPs across {summary.get('rep_count')} reps in "
        f"{summary.get('city')} → {summary.get('region')}. "
        f"Workload improved {round(float(impact.get('workload_improvement', 0)) * 100, 1)}%, "
        f"travel {round(float(impact.get('travel_improvement', 0)) * 100, 1)}%, "
        f"continuity {round(float(impact.get('account_continuity', 0)) * 100, 1)}%."
    )


async def answer_chat(message: str, result: dict[str, Any] | None) -> str:
    if groq_configured() and result:
        try:
            content = await groq_chat(
                [
                    {
                        "role": "system",
                        "content": (
                            "You are TerritoryIQ, a local chatbot for pharmaceutical territory optimization. "
                            "Answer only from the provided optimization JSON. Be concise."
                        ),
                    },
                    {
                        "role": "user",
                        "content": f"Optimization data:\n{_summarize(result)}\n\nQuestion: {message}",
                    },
                ],
                temperature=0.2,
            )
            return content.strip()
        except Exception:
            return local_answer(message, result)
    return local_answer(message, result)
