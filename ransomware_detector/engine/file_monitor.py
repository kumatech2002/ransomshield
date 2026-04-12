"""
file_monitor.py
Watches a directory for suspicious file system activity using watchdog.
- Rapid file modifications
- Rename events to .encrypted / .locked extensions
- High-entropy files (delegates to entropy_detector)
"""
import os
import time
import threading
from datetime import datetime, timezone
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

from engine.entropy_detector import check_file_entropy
from engine import alert_store
from engine import soar_engine

SUSPICIOUS_EXTENSIONS = {".encrypted", ".locked", ".crypt", ".enc", ".crypted", ".ransom"}
RAPID_CHANGE_WINDOW = 5.0   # seconds
RAPID_CHANGE_THRESHOLD = 10  # file events in window

_observer: Observer | None = None
_event_timestamps: list[float] = []
_event_lock = threading.Lock()

# Shared list of flagged files visible to API
flagged_files: list[dict] = []
_files_lock = threading.Lock()


def _flag_file(filepath: str, reason: str, entropy: float = 0.0):
    entry = {
        "filepath": filepath,
        "filename": os.path.basename(filepath),
        "reason": reason,
        "entropy": round(entropy, 4),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    with _files_lock:
        # Avoid duplicates
        if not any(f["filepath"] == filepath for f in flagged_files):
            flagged_files.append(entry)
    return entry


def _check_rapid_changes() -> bool:
    """Return True if more than RAPID_CHANGE_THRESHOLD events in the last window."""
    now = time.time()
    with _event_lock:
        # Prune old timestamps
        cutoff = now - RAPID_CHANGE_WINDOW
        while _event_timestamps and _event_timestamps[0] < cutoff:
            _event_timestamps.pop(0)
        _event_timestamps.append(now)
        return len(_event_timestamps) >= RAPID_CHANGE_THRESHOLD


class RansomwareEventHandler(FileSystemEventHandler):
    def _handle(self, event, path: str):
        if event.is_directory:
            return

        # 1. Rapid change detection
        if _check_rapid_changes():
            alert = alert_store.add_alert(
                message=f"Rapid file modifications detected ({RAPID_CHANGE_THRESHOLD}+ events in {RAPID_CHANGE_WINDOW}s)",
                severity="HIGH",
                alert_type="FILE",
                details={"path": path},
            )
            soar_engine.respond_to_alert(alert)

        # 2. Suspicious extension check
        ext = os.path.splitext(path)[1].lower()
        if ext in SUSPICIOUS_EXTENSIONS:
            flagged = _flag_file(path, f"Suspicious extension: {ext}")
            alert = alert_store.add_alert(
                message=f"File renamed with ransomware extension: {os.path.basename(path)}",
                severity="CRITICAL",
                alert_type="FILE",
                details=flagged,
            )
            soar_engine.respond_to_alert(alert)
            return

        # 3. Entropy check (only for modified / created files)
        if os.path.isfile(path):
            result = check_file_entropy(path)
            if result["flagged"]:
                flagged = _flag_file(path, "High entropy (possible encryption)", result["entropy"])
                alert = alert_store.add_alert(
                    message=f"High-entropy file detected: {os.path.basename(path)} (H={result['entropy']})",
                    severity="CRITICAL",
                    alert_type="ENTROPY",
                    details=flagged,
                )
                soar_engine.respond_to_alert(alert)

    def on_modified(self, event):
        self._handle(event, event.src_path)

    def on_created(self, event):
        self._handle(event, event.src_path)

    def on_moved(self, event):
        self._handle(event, event.dest_path)


def start_monitoring(watch_path: str = None):
    global _observer
    if _observer and _observer.is_alive():
        return  # Already running

    if watch_path is None:
        watch_path = os.path.join(os.path.expanduser("~"), "Documents")

    os.makedirs(watch_path, exist_ok=True)

    event_handler = RansomwareEventHandler()
    _observer = Observer()
    _observer.schedule(event_handler, watch_path, recursive=True)
    _observer.start()


def stop_monitoring():
    global _observer
    if _observer and _observer.is_alive():
        _observer.stop()
        _observer.join(timeout=3)
        _observer = None


def is_monitoring() -> bool:
    return _observer is not None and _observer.is_alive()


def get_flagged_files() -> list[dict]:
    with _files_lock:
        return list(reversed(flagged_files[-100:]))
