"""
process_monitor.py
Scans running processes with psutil to detect ransomware-like behavior.
- Suspicious process names (ransom, encrypt, crypto, etc.)
- Processes running from temp / AppData directories
Runs in a background daemon thread.
"""
import os
import threading
import time

import psutil

from engine import alert_store
from engine import soar_engine

SUSPICIOUS_NAME_KEYWORDS = [
    "ransom", "encrypt", "decrypt", "crypto", "locker",
    "crypt", "wanna", "petya", "ryuk", "maze", "sodinokibi",
]

SUSPICIOUS_PATHS = [
    os.path.expandvars(r"%TEMP%"),
    os.path.expandvars(r"%TMP%"),
    os.path.expandvars(r"%APPDATA%"),
    os.path.expandvars(r"%LOCALAPPDATA%"),
    "/tmp",
    "/var/tmp",
]

_monitor_thread: threading.Thread | None = None
_stop_event = threading.Event()
SCAN_INTERVAL = 10  # seconds

# Track alerted PIDs to avoid duplicate alerts
_alerted_pids: set[int] = set()
_pid_lock = threading.Lock()


def _is_suspicious_name(name: str) -> bool:
    name_lower = name.lower()
    return any(kw in name_lower for kw in SUSPICIOUS_NAME_KEYWORDS)


def _is_suspicious_path(path: str | None) -> bool:
    if not path:
        return False
    path_lower = path.lower()
    return any(path_lower.startswith(sp.lower()) for sp in SUSPICIOUS_PATHS if sp)


def _scan_processes():
    suspicious = []
    for proc in psutil.process_iter(["pid", "name", "exe", "status", "username", "cmdline"]):
        try:
            info = proc.info
            name = info.get("name") or ""
            exe = info.get("exe") or ""
            pid = info.get("pid")

            flagged_reason = None
            if _is_suspicious_name(name):
                flagged_reason = f"Suspicious process name: {name}"
            elif _is_suspicious_path(exe):
                flagged_reason = f"Process running from suspicious path: {exe}"

            if flagged_reason:
                suspicious.append({
                    "pid": pid,
                    "name": name,
                    "exe": exe,
                    "status": info.get("status", "unknown"),
                    "username": info.get("username", "unknown"),
                    "flagged": True,
                    "reason": flagged_reason,
                })

                with _pid_lock:
                    if pid and pid not in _alerted_pids:
                        _alerted_pids.add(pid)
                        alert = alert_store.add_alert(
                            message=f"Suspicious process detected: {name} (PID {pid})",
                            severity="HIGH",
                            alert_type="PROCESS",
                            details={"pid": pid, "name": name, "exe": exe, "reason": flagged_reason},
                        )
                        soar_engine.respond_to_alert(alert)

        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    return suspicious


def get_all_processes(limit: int = 50) -> list[dict]:
    """Return a snapshot of running processes (top N by CPU)."""
    procs = []
    for proc in psutil.process_iter(["pid", "name", "exe", "status", "cpu_percent", "memory_percent"]):
        try:
            info = proc.info
            name = info.get("name") or ""
            exe = info.get("exe") or ""
            procs.append({
                "pid": info.get("pid"),
                "name": name,
                "exe": exe or "N/A",
                "status": info.get("status", "unknown"),
                "cpu_percent": round(info.get("cpu_percent") or 0.0, 2),
                "memory_percent": round(info.get("memory_percent") or 0.0, 2),
                "flagged": _is_suspicious_name(name) or _is_suspicious_path(exe),
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    # Sort flagged first, then by CPU
    procs.sort(key=lambda p: (-int(p["flagged"]), -p["cpu_percent"]))
    return procs[:limit]


def kill_process(pid: int) -> dict:
    """Attempt to terminate a process by PID."""
    try:
        proc = psutil.Process(pid)
        name = proc.name()
        proc.terminate()
        proc.wait(timeout=3)
        alert_store.add_alert(
            message=f"Process terminated by analyst: {name} (PID {pid})",
            severity="LOW",
            alert_type="PROCESS",
            details={"pid": pid, "name": name, "action": "TERMINATED"},
        )
        return {"success": True, "message": f"Process {pid} ({name}) terminated."}
    except psutil.NoSuchProcess:
        return {"success": False, "message": f"Process {pid} not found."}
    except psutil.AccessDenied:
        return {"success": False, "message": f"Access denied when terminating process {pid}."}
    except Exception as e:
        return {"success": False, "message": str(e)}


def _monitor_loop():
    while not _stop_event.is_set():
        try:
            _scan_processes()
        except Exception:
            pass
        _stop_event.wait(SCAN_INTERVAL)


def start_process_monitor():
    global _monitor_thread
    _stop_event.clear()
    if _monitor_thread is None or not _monitor_thread.is_alive():
        _monitor_thread = threading.Thread(target=_monitor_loop, daemon=True, name="ProcessMonitor")
        _monitor_thread.start()


def stop_process_monitor():
    _stop_event.set()
    global _monitor_thread
    _monitor_thread = None
