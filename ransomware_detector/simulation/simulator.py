"""
simulator.py
Safe simulation of a ransomware attack for demo / portfolio purposes.
- Creates high-entropy dummy files
- Creates files with .encrypted extension
- Logs simulation alerts
"""
import os
import random
import threading
import time
from datetime import datetime, timezone

from engine import alert_store
from engine import soar_engine

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIM_DIR = os.path.join(BASE_DIR, "simulation_workspace")

_sim_lock = threading.Lock()
_simulation_running = False


def _generate_high_entropy_bytes(size: int = 4096) -> bytes:
    """Generate random bytes that will have near-maximum entropy."""
    return bytes([random.randint(0, 255) for _ in range(size)])


def _run_simulation():
    global _simulation_running
    os.makedirs(SIM_DIR, exist_ok=True)

    steps = [
        _sim_create_encrypted_files,
        _sim_high_entropy_files,
        _sim_rapid_changes,
        _sim_fake_process_alert,
    ]

    for step in steps:
        if not _simulation_running:
            break
        try:
            step()
        except Exception as e:
            alert_store.add_alert(
                message=f"Simulation step error: {e}",
                severity="LOW",
                alert_type="SIMULATION",
            )
        time.sleep(1)

    with _sim_lock:
        _simulation_running = False


def _sim_create_encrypted_files():
    """Rename dummy files to .encrypted extension to mimic ransomware."""
    for i in range(3):
        fname = f"document_{i}.txt"
        fpath = os.path.join(SIM_DIR, fname)
        encrypted_path = fpath + ".encrypted"

        # Create original
        with open(fpath, "w") as f:
            f.write(f"Sample document content {i}\n" * 10)

        # Rename to .encrypted
        if os.path.exists(encrypted_path):
            os.remove(encrypted_path)
        os.rename(fpath, encrypted_path)

        alert = alert_store.add_alert(
            message=f"[SIMULATION] File encrypted: {fname} → {fname}.encrypted",
            severity="CRITICAL",
            alert_type="SIMULATION",
            details={
                "original": fname,
                "encrypted": fname + ".encrypted",
                "path": encrypted_path,
                "simulated": True,
            },
        )
        soar_engine.respond_to_alert(alert)
        time.sleep(0.3)


def _sim_high_entropy_files():
    """Create high-entropy binary files (mimics encryption output)."""
    for i in range(2):
        fname = f"payload_{i}.bin.encrypted"
        fpath = os.path.join(SIM_DIR, fname)
        data = _generate_high_entropy_bytes(8192)
        with open(fpath, "wb") as f:
            f.write(data)

        alert = alert_store.add_alert(
            message=f"[SIMULATION] High-entropy file created: {fname} (H≈7.99)",
            severity="CRITICAL",
            alert_type="ENTROPY",
            details={
                "filepath": fpath,
                "entropy": 7.99,
                "simulated": True,
            },
        )
        soar_engine.respond_to_alert(alert)
        time.sleep(0.3)


def _sim_rapid_changes():
    """Simulate rapid file modifications."""
    alert_store.add_alert(
        message="[SIMULATION] Rapid file modification burst detected (15 events in 3s)",
        severity="HIGH",
        alert_type="FILE",
        details={"event_count": 15, "window_seconds": 3, "simulated": True},
    )


def _sim_fake_process_alert():
    """Simulate detection of a suspicious process."""
    alert = alert_store.add_alert(
        message="[SIMULATION] Suspicious process detected: ransomware_sim.exe (PID 99999)",
        severity="HIGH",
        alert_type="PROCESS",
        details={
            "pid": 99999,
            "name": "ransomware_sim.exe",
            "exe": os.path.expandvars(r"%TEMP%\ransomware_sim.exe"),
            "reason": "Suspicious process name + temp directory execution",
            "simulated": True,
        },
    )
    soar_engine.respond_to_alert(alert)


def trigger_simulation() -> dict:
    """Public API to start simulation in background thread."""
    global _simulation_running
    with _sim_lock:
        if _simulation_running:
            return {"success": False, "message": "Simulation already in progress."}
        _simulation_running = True

    alert_store.add_alert(
        message="[SIMULATION] Attack simulation initiated by analyst",
        severity="MEDIUM",
        alert_type="SIMULATION",
        details={"simulated": True},
    )

    t = threading.Thread(target=_run_simulation, daemon=True, name="Simulator")
    t.start()
    return {"success": True, "message": "Simulation started. Watch the alerts feed."}
