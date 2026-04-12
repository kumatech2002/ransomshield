"""
soar_engine.py
Security Orchestration, Automation and Response engine.
Generates incident IDs and orchestrates automated reactions.
"""
import uuid
import threading
from datetime import datetime, timezone

from engine import alert_store

_lock = threading.Lock()
_processed_alert_ids: set[str] = set()

# Severity levels that trigger auto-response
AUTO_RESPOND_SEVERITIES = {"CRITICAL", "HIGH"}


def generate_incident_id() -> str:
    return f"INC-{uuid.uuid4().hex[:8].upper()}"


def respond_to_alert(alert: dict):
    """
    Called by detectors when an alert is raised.
    For high/critical alerts, creates an incident record.
    """
    alert_id = alert.get("id", "")

    with _lock:
        if alert_id in _processed_alert_ids:
            return
        _processed_alert_ids.add(alert_id)

    severity = alert.get("severity", "")
    if severity not in AUTO_RESPOND_SEVERITIES:
        return

    incident_id = generate_incident_id()
    incident = {
        "incident_id": incident_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "trigger_alert_id": alert_id,
        "trigger_message": alert.get("message", ""),
        "severity": severity,
        "type": alert.get("type", "GENERAL"),
        "actions_taken": _build_actions(alert),
        "status": "OPEN",
    }
    alert_store.add_incident(incident)


def _build_actions(alert: dict) -> list[str]:
    actions = ["Incident logged"]
    alert_type = alert.get("type", "")

    if alert_type == "ENTROPY":
        actions.append("High-entropy file flagged for quarantine review")
    elif alert_type == "FILE":
        actions.append("Suspicious file path recorded")
    elif alert_type == "PROCESS":
        actions.append("Suspicious process flagged for termination review")
    elif alert_type == "SIMULATION":
        actions.append("Simulation scenario recorded")

    actions.append("SOC analyst notification queued")
    return actions
