from __future__ import annotations

import os
import re
import smtplib
import ssl
from email.message import EmailMessage
from html import escape
from typing import Any

from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _env(name: str, default: str = "") -> str:
    load_dotenv(override=True)
    val = (os.getenv(name) or "").strip()
    return val or default


def smtp_configured() -> bool:
    return bool(_env("EMAIL_USER") and _env("EMAIL_PASS"))


def _sender() -> str:
    return _env("EMAIL_FROM") or _env("EMAIL_USER")


def _password() -> str:
    return _env("EMAIL_PASS").replace(" ", "")


def _valid_email(value: Any) -> str:
    text = str(value or "").strip()
    return text if EMAIL_RE.match(text) else ""


def _cell(value: Any) -> str:
    text = str(value or "").strip()
    if not text or text in {"—", "-"} or text.lower() in {"nan", "none", "null"}:
        return "—"
    return text


def _phone_from_row(row: dict[str, Any]) -> str:
    for key in ("phone", "hcp_phone", "doc_phone", "doctor_phone"):
        text = str(row.get(key) or "").strip()
        if text and text not in {"—", "-"} and text.lower() not in {"nan", "none", "null"}:
            return text
    return ""


def _doctors_for_rep(assignments: list[dict[str, Any]], rep_id: str) -> list[dict[str, str]]:
    doctors = []
    for row in assignments:
        assigned = str(row.get("new_rep") or row.get("newRep") or "")
        if assigned != str(rep_id):
            continue
        doctors.append(
            {
                "doc_id": _cell(row.get("hcp_id") or row.get("doc_id")),
                "doc_name": _cell(row.get("hcp_name") or row.get("doctor_name")),
                "phone": _cell(_phone_from_row(row)),
                "specialty": _cell(row.get("specialty")),
            }
        )
    return doctors


def _rep_lookup(session_reps: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(row.get("rep_id")): row for row in session_reps if row.get("rep_id")}


def _html_table(doctors: list[dict[str, str]]) -> str:
    rows = "".join(
        (
            "<tr>"
            f"<td style='padding:8px;border:1px solid #e2e8f0'>{escape(item['doc_id'])}</td>"
            f"<td style='padding:8px;border:1px solid #e2e8f0'>{escape(item['doc_name'])}</td>"
            f"<td style='padding:8px;border:1px solid #e2e8f0'>{escape(item['phone'])}</td>"
            f"<td style='padding:8px;border:1px solid #e2e8f0'>{escape(item['specialty'])}</td>"
            "</tr>"
        )
        for item in doctors
    )
    return (
        "<table style='border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:14px'>"
        "<thead><tr>"
        "<th style='padding:8px;border:1px solid #e2e8f0;background:#f8fafc;text-align:left'>Doc ID</th>"
        "<th style='padding:8px;border:1px solid #e2e8f0;background:#f8fafc;text-align:left'>Doc Name</th>"
        "<th style='padding:8px;border:1px solid #e2e8f0;background:#f8fafc;text-align:left'>Doc Ph.No</th>"
        "<th style='padding:8px;border:1px solid #e2e8f0;background:#f8fafc;text-align:left'>Doc Specialty</th>"
        "</tr></thead>"
        f"<tbody>{rows}</tbody></table>"
    )


def _text_table(doctors: list[dict[str, str]]) -> str:
    lines = ["Doc ID | Doc Name | Doc Ph.No | Doc Specialty", "-" * 72]
    for item in doctors:
        lines.append(f"{item['doc_id']} | {item['doc_name']} | {item['phone']} | {item['specialty']}")
    return "\n".join(lines)


def _send_message(to_email: str, subject: str, text_body: str, html_body: str) -> None:
    if not smtp_configured():
        raise HTTPException(status_code=503, detail="Email is not configured. Set EMAIL_USER and EMAIL_PASS.")
    message = EmailMessage()
    message["From"] = _sender()
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    host = _env("SMTP_HOST", "smtp.gmail.com")
    port = int(_env("SMTP_PORT", "587") or "587")
    context = ssl.create_default_context()
    try:
        with smtplib.SMTP(host, port, timeout=20) as smtp:
            smtp.starttls(context=context)
            smtp.login(_env("EMAIL_USER"), _password())
            smtp.send_message(message)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Could not send notification email: {exc}") from exc


def notify_representatives(
    *,
    assignments: list[dict[str, Any]],
    reps: list[dict[str, Any]],
    rep_ids: list[str],
    city: str = "",
    region: str = "",
) -> dict[str, Any]:
    wanted = [str(item).strip() for item in rep_ids if str(item).strip()]
    if not wanted:
        raise HTTPException(status_code=422, detail="Select at least one representative to notify.")
    if not assignments:
        raise HTTPException(status_code=400, detail="Run optimization before sending assignment notifications.")

    lookup = _rep_lookup(reps)
    sent: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []
    scope = " ".join(part for part in (city, region) if part).strip() or "your territory"

    for rep_id in wanted:
        doctors = _doctors_for_rep(assignments, rep_id)
        if not doctors:
            skipped.append({"rep_id": rep_id, "reason": "No assigned doctors in this result."})
            continue
        sample = next((row for row in assignments if str(row.get("new_rep") or "") == rep_id), {})
        profile = lookup.get(rep_id) or {}
        email = _valid_email(sample.get("new_rep_email") or profile.get("email"))
        name = profile.get("rep_name") or sample.get("new_rep_name") or rep_id
        if not email:
            skipped.append({"rep_id": rep_id, "reason": "No valid email on the sales-rep dataset."})
            continue
        subject = f"TerritoryIQ assignment update — {len(doctors)} doctors in {scope}"
        text_body = (
            f"Hello {name},\n\n"
            f"Your optimized doctor assignments for {scope} are below.\n\n"
            f"{_text_table(doctors)}\n\n"
            "Regards,\nTerritoryIQ"
        )
        html_body = (
            f"<p>Hello {escape(str(name))},</p>"
            f"<p>Your optimized doctor assignments for <strong>{escape(scope)}</strong> are below.</p>"
            f"{_html_table(doctors)}"
            "<p>Regards,<br>TerritoryIQ</p>"
        )
        _send_message(email, subject, text_body, html_body)
        sent.append({"rep_id": rep_id, "email": email, "doctors": len(doctors)})

    if not sent and skipped:
        raise HTTPException(
            status_code=422,
            detail=skipped[0]["reason"] if len(skipped) == 1 else "No representatives could be notified. Check emails on the sales-rep file.",
        )
    return {"sent": sent, "skipped": skipped, "sent_count": len(sent), "skipped_count": len(skipped)}
