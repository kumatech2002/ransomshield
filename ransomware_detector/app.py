"""
app.py
Flask application entry point for the Ransomware Detection Dashboard.
"""
import os
from flask import Flask, send_from_directory
from flask_cors import CORS

from api.routes import api

# ─── App Setup ──────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "..", "frontend", "dist")

app = Flask(
    __name__,
    static_folder=STATIC_DIR if os.path.isdir(STATIC_DIR) else None,
    static_url_path="/",
)

# Allow requests from React dev server (port 5173) and same origin
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173", "*"]}})

# ─── Register Blueprints ────────────────────────────────────────────────────
app.register_blueprint(api)


# ─── Serve React Build (optional, for production) ───────────────────────────
if os.path.isdir(STATIC_DIR):
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_react(path):
        target = os.path.join(STATIC_DIR, path)
        if path and os.path.exists(target):
            return send_from_directory(STATIC_DIR, path)
        return send_from_directory(STATIC_DIR, "index.html")


# ─── Health check ────────────────────────────────────────────────────────────
@app.route("/health")
def health():
    return {"status": "ok", "service": "ransomware-detector"}


if __name__ == "__main__":
    print("\n🛡️  Ransomware Detection Dashboard – Backend")
    print("   API: http://localhost:5000/api/status")
    print("   Press Ctrl+C to stop\n")
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
