"""
alert_store.py
Thread-safe, file-backed store for alerts and incidents.
"""
import threading
import json
import os
import time
from datetime import datetime, timezone

_lock = threading.Lock()

# In-memory stores
_alerts: list[dict] = []
_incidents: list[dict] = []

# File paths (relative to project root; resolved at runtime)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALERTS_LOG = os.path.join(BASE_DIR, "logs", "alerts.log")
INCIDENTS_FILE = os.path.join(BASE_DIR, "logs", "incidents.json")

# Ensure log directory exists
os.makedirs(os.path.join(BASE_DIR, "logs"), exist_ok=True)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def add_alert(
    message: str,
    severity: str = "MEDIUM",
    alert_type: str = "GENERAL",
    details: dict | None = None,
) -> dict:
    """Add an alert and persist to alerts.log."""
    alert = {
        "id": f"ALT-{int(time.time() * 1000)}",
        "timestamp": _now(),
        "message": message,
        "severity": severity,  # CRITICAL / HIGH / MEDIUM / LOW
        "type": alert_type,    # FILE / ENTROPY / PROCESS / SIMULATION
        "details": details or {},
    }
    with _lock:
        _alerts.append(alert)
        # Keep last 500 alerts in memory
        if len(_alerts) > 500:
            _alerts.pop(0)

    # Append to file
    try:
        with open(ALERTS_LOG, "a", encoding="utf-8") as f:
            f.write(json.dumps(alert) + "\n")
    except OSError:
        pass

    return alert


def get_alerts(limit: int = 100) -> list[dict]:
    with _lock:
        return list(reversed(_alerts[-limit:]))


def add_incident(incident: dict) -> dict:
    """Record a SOAR incident and persist to incidents.json."""
    with _lock:
        _incidents.append(incident)

    try:
        with open(INCIDENTS_FILE, "w", encoding="utf-8") as f:
            json.dump(_incidents, f, indent=2)
    except OSError:
        pass

    return incident


def get_incidents() -> list[dict]:
    with _lock:
        return list(_incidents)


def clear_all():
    with _lock:
        _alerts.clear()
        _incidents.clear()
