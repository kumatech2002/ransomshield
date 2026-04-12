# 🛡️ RansomShield — Behavior-Based Ransomware Detection System

A full-stack, real-time ransomware detection dashboard built for SOC analyst portfolio demonstration. Features behavioral analysis, entropy-based encryption detection, process monitoring, and automated SOAR incident response.

> **[🔴 Live Demo](https://your-vercel-url.vercel.app)** — Dashboard runs in demo mode with simulated attack data.

---

## 🎯 Features

### Detection Engine (Python Backend)
- **File System Monitoring** — Real-time watchdog-based filesystem surveillance for suspicious activity
- **Entropy Analysis** — Shannon entropy calculation to detect encrypted/high-entropy files (threshold > 7.5)
- **Process Monitoring** — Background scanning for processes with ransomware-like names or running from suspicious paths (Temp, AppData)
- **Rapid Change Detection** — Burst detection for mass file modifications (10+ events in 5 seconds)
- **Suspicious Extension Tracking** — Flags files renamed to `.encrypted`, `.locked`, `.crypt`, `.ransom`, etc.

### SOAR Engine
- **Automated Incident Creation** — Generates incident IDs (INC-XXXXXXXX) for CRITICAL/HIGH severity alerts
- **Response Actions** — Logs quarantine reviews, termination recommendations, and SOC analyst notifications
- **Incident Timeline** — Full audit trail of automated actions per incident

### Dashboard (React Frontend)
- **Real-Time Polling** — 3-second API polling for live alert/incident/process data
- **Stats Overview** — Total alerts, critical/high counts, active incidents at a glance
- **Alert Feed** — Color-coded severity badges (CRITICAL 🔴 / HIGH 🟠 / MEDIUM 🟡 / LOW 🟢)
- **Incident Panel** — SOAR incident cards with IDs, triggers, actions taken, and status
- **Process Monitor** — Live process table with CPU/memory metrics, flagged detection, and kill capability
- **Flagged Files** — Suspicious file list with entropy values and detection reasons
- **Attack Simulator** — One-click simulation of ransomware behavior for demonstration
- **Demo Mode** — Automatic fallback to realistic simulated data when backend is unavailable

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                  React Dashboard                     │
│         (Vite + React 19 + Vanilla CSS)             │
│                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐│
│  │  Alerts  │ │Incidents │ │ Processes│ │Controls ││
│  │   Feed   │ │  Panel   │ │  Table   │ │  Panel  ││
│  └──────────┘ └──────────┘ └──────────┘ └─────────┘│
└────────────────────┬────────────────────────────────┘
                     │ REST API (polling every 3s)
                     ▼
┌─────────────────────────────────────────────────────┐
│               Flask API Server                       │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │              API Routes (/api/*)              │   │
│  │  /status  /alerts  /incidents  /processes     │   │
│  │  /flagged-files  /start  /stop  /simulate     │   │
│  └──────────────────┬───────────────────────────┘   │
│                     │                                │
│  ┌─────────┐ ┌──────┴──────┐ ┌──────────┐          │
│  │ File    │ │  Entropy    │ │ Process  │          │
│  │ Monitor │ │  Detector   │ │ Monitor  │          │
│  │(watchdog)│ │(Shannon H) │ │(psutil)  │          │
│  └────┬────┘ └─────────────┘ └────┬─────┘          │
│       │                           │                  │
│  ┌────┴───────────────────────────┴─────┐           │
│  │         Alert Store + SOAR Engine     │           │
│  │  (Thread-safe, file-backed logging)   │           │
│  └──────────────────────────────────────┘           │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/ransomshield.git
cd ransomshield
```

### 2. Start the Backend
```bash
cd ransomware_detector
pip install -r requirements.txt
python app.py
```
Backend runs at `http://localhost:5000`

### 3. Start the Frontend
```bash
cd ransomware-dashboard
npm install
npm run dev
```
Dashboard runs at `http://localhost:5173`

### 4. Try It Out
1. Open `http://localhost:5173` in your browser
2. Click **▶ Start** to begin monitoring
3. Click **⚡ Simulate Attack** to generate demo alerts
4. Watch alerts, incidents, and flagged files appear in real-time

---

## 📁 Project Structure

```
├── ransomware_detector/          # Python Backend
│   ├── app.py                    # Flask entry point
│   ├── requirements.txt          # Python dependencies
│   ├── api/
│   │   └── routes.py             # REST API endpoints
│   ├── engine/
│   │   ├── alert_store.py        # Thread-safe alert/incident storage
│   │   ├── entropy_detector.py   # Shannon entropy calculator
│   │   ├── file_monitor.py       # Watchdog filesystem monitor
│   │   ├── process_monitor.py    # psutil process scanner
│   │   └── soar_engine.py        # Automated incident response
│   └── simulation/
│       └── simulator.py          # Safe attack simulation
│
└── ransomware-dashboard/         # React Frontend
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx               # Dashboard application
        ├── App.css               # Component styles
        ├── index.css             # Design system
        └── demoData.js           # Demo mode mock data
```

---

## 🛠️ Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, Vite 8, Vanilla CSS       |
| Backend  | Python 3, Flask, Flask-CORS         |
| Monitoring | watchdog (filesystem), psutil (processes) |
| Detection | Shannon entropy analysis            |
| SOAR     | Custom incident response engine     |
| Hosting  | Vercel (frontend), Local (backend)  |

---

## 📝 License

This project is built for educational and portfolio purposes. Feel free to fork and adapt.

---

**Built by Orkuma** — SOC Analyst Portfolio Project
