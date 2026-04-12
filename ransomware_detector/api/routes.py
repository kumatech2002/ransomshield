"""
routes.py
All REST API endpoints for the Ransomware Detection Dashboard.
"""
from flask import Blueprint, jsonify, request

from engine import alert_store, file_monitor, process_monitor, soar_engine
from simulation.simulator import trigger_simulation

api = Blueprint("api", __name__, url_prefix="/api")


# ── Status ──────────────────────────────────────────────────────────────────
@api.route("/status", methods=["GET"])
def get_status():
    alerts = alert_store.get_alerts(limit=500)
    incidents = alert_store.get_incidents()
    return jsonify({
        "monitoring": file_monitor.is_monitoring(),
        "total_alerts": len(alerts),
        "total_incidents": len(incidents),
        "critical_alerts": sum(1 for a in alerts if a["severity"] == "CRITICAL"),
        "high_alerts": sum(1 for a in alerts if a["severity"] == "HIGH"),
    })


# ── Alerts ───────────────────────────────────────────────────────────────────
@api.route("/alerts", methods=["GET"])
def get_alerts():
    limit = request.args.get("limit", 50, type=int)
    return jsonify(alert_store.get_alerts(limit=limit))


# ── Incidents ────────────────────────────────────────────────────────────────
@api.route("/incidents", methods=["GET"])
def get_incidents():
    return jsonify(alert_store.get_incidents())


# ── Processes ────────────────────────────────────────────────────────────────
@api.route("/processes", methods=["GET"])
def get_processes():
    return jsonify(process_monitor.get_all_processes())


# ── Suspicious Files ─────────────────────────────────────────────────────────
@api.route("/flagged-files", methods=["GET"])
def get_flagged_files():
    return jsonify(file_monitor.get_flagged_files())


# ── Control: Start ───────────────────────────────────────────────────────────
@api.route("/start", methods=["POST"])
def start_monitoring():
    if file_monitor.is_monitoring():
        return jsonify({"success": False, "message": "Monitoring already active."}), 200
    data = request.get_json(silent=True) or {}
    watch_path = data.get("path")
    file_monitor.start_monitoring(watch_path)
    process_monitor.start_process_monitor()
    alert_store.add_alert(
        message="Monitoring started by analyst",
        severity="LOW",
        alert_type="GENERAL",
    )
    return jsonify({"success": True, "message": "Monitoring started."})


# ── Control: Stop ────────────────────────────────────────────────────────────
@api.route("/stop", methods=["POST"])
def stop_monitoring():
    file_monitor.stop_monitoring()
    process_monitor.stop_process_monitor()
    alert_store.add_alert(
        message="Monitoring stopped by analyst",
        severity="LOW",
        alert_type="GENERAL",
    )
    return jsonify({"success": True, "message": "Monitoring stopped."})


# ── Simulate Attack ───────────────────────────────────────────────────────────
@api.route("/simulate", methods=["POST"])
def simulate():
    result = trigger_simulation()
    return jsonify(result)


# ── Kill Process ──────────────────────────────────────────────────────────────
@api.route("/kill-process", methods=["POST"])
def kill_process():
    data = request.get_json(silent=True) or {}
    pid = data.get("pid")
    if not pid:
        return jsonify({"success": False, "message": "PID is required"}), 400
    result = process_monitor.kill_process(int(pid))
    return jsonify(result)
