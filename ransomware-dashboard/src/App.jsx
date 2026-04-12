import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'
import {
  DEMO_STATUS, DEMO_ALERTS, DEMO_INCIDENTS,
  DEMO_PROCESSES, DEMO_FLAGGED_FILES,
} from './demoData'

const API = '' // vite proxy handles /api -> localhost:5000

function App() {
  // ── State ──────────────────────────────────────────────────────────────
  const [status, setStatus] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [incidents, setIncidents] = useState([])
  const [processes, setProcesses] = useState([])
  const [flaggedFiles, setFlaggedFiles] = useState([])
  const [connected, setConnected] = useState(false)
  const [demoMode, setDemoMode] = useState(false)
  const failCountRef = useRef(0)
  const [watchPath, setWatchPath] = useState('')
  const [toasts, setToasts] = useState([])
  const [activeTab, setActiveTab] = useState('alerts')
  const alertsEndRef = useRef(null)

  // ── Toast helper ───────────────────────────────────────────────────────
  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000)
  }, [])

  // ── API helpers ────────────────────────────────────────────────────────
  const fetchJSON = useCallback(async (url) => {
    const res = await fetch(`${API}${url}`)
    if (!res.ok) throw new Error(res.statusText)
    return res.json()
  }, [])

  const postJSON = useCallback(async (url, body = {}) => {
    const res = await fetch(`${API}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res.json()
  }, [])

  // ── Load demo data ─────────────────────────────────────────────────────
  const loadDemoData = useCallback(() => {
    setDemoMode(true)
    setConnected(false)
    setStatus(DEMO_STATUS)
    setAlerts(DEMO_ALERTS)
    setIncidents(DEMO_INCIDENTS)
    setProcesses(DEMO_PROCESSES)
    setFlaggedFiles(DEMO_FLAGGED_FILES)
  }, [])

  // ── Polling ────────────────────────────────────────────────────────────
  const poll = useCallback(async () => {
    try {
      const [s, a, inc, p, f] = await Promise.all([
        fetchJSON('/api/status'),
        fetchJSON('/api/alerts?limit=100'),
        fetchJSON('/api/incidents'),
        fetchJSON('/api/processes'),
        fetchJSON('/api/flagged-files'),
      ])
      setStatus(s)
      setAlerts(a)
      setIncidents(inc)
      setProcesses(p)
      setFlaggedFiles(f)
      setConnected(true)
      setDemoMode(false)
      failCountRef.current = 0
    } catch {
      failCountRef.current += 1
      // After 2 failed attempts, switch to demo mode
      if (failCountRef.current >= 2 && !demoMode) {
        loadDemoData()
      }
      setConnected(false)
    }
  }, [fetchJSON, demoMode, loadDemoData])

  useEffect(() => {
    poll()
    const id = setInterval(poll, 3000)
    return () => clearInterval(id)
  }, [poll])

  // ── Actions ────────────────────────────────────────────────────────────
  const handleStart = async () => {
    if (demoMode) { addToast('▶ Monitoring would start here — run Flask backend for live mode', 'info'); return }
    try {
      const body = watchPath ? { path: watchPath } : {}
      const res = await postJSON('/api/start', body)
      addToast(res.message, res.success ? 'success' : 'error')
      poll()
    } catch { addToast('Failed to start monitoring', 'error') }
  }

  const handleStop = async () => {
    if (demoMode) { addToast('■ Monitoring would stop here — run Flask backend for live mode', 'info'); return }
    try {
      const res = await postJSON('/api/stop')
      addToast(res.message, res.success ? 'success' : 'error')
      poll()
    } catch { addToast('Failed to stop monitoring', 'error') }
  }

  const handleSimulate = async () => {
    if (demoMode) { addToast('⚡ Simulation data already loaded in demo mode', 'info'); return }
    try {
      const res = await postJSON('/api/simulate')
      addToast(res.message, res.success ? 'success' : 'info')
      setTimeout(poll, 1000)
    } catch { addToast('Failed to start simulation', 'error') }
  }

  const handleKillProcess = async (pid, name) => {
    if (demoMode) { addToast(`🔒 Would terminate ${name} (PID ${pid}) in live mode`, 'info'); return }
    if (!confirm(`Terminate process ${name} (PID ${pid})?`)) return
    try {
      const res = await postJSON('/api/kill-process', { pid })
      addToast(res.message, res.success ? 'success' : 'error')
      poll()
    } catch { addToast(`Failed to kill PID ${pid}`, 'error') }
  }

  // ── Time formatter ────────────────────────────────────────────────────
  const fmtTime = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  // ── Render ─────────────────────────────────────────────────────────────
  const monitoring = status?.monitoring ?? false
  const totalAlerts = status?.total_alerts ?? 0
  const criticalAlerts = status?.critical_alerts ?? 0
  const highAlerts = status?.high_alerts ?? 0
  const totalIncidents = status?.total_incidents ?? 0

  return (
    <div className="app">
      {/* ── Connection Banner ── */}
      {demoMode && (
        <div className="connection-bar info" style={{
          background: 'var(--accent-dim)',
          color: 'var(--accent)',
          border: '1px solid rgba(0,210,255,0.2)',
          display: 'block',
        }}>
          🎯 DEMO MODE — Showing simulated data for portfolio preview. Run the Flask backend locally for live detection.
        </div>
      )}
      {!connected && !demoMode && (
        <div className="connection-bar error">
          ⚠ Connecting to backend API...
        </div>
      )}

      {/* ── Header ── */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">🛡️</div>
          <div>
            <div className="header-title">RansomShield</div>
            <div className="header-subtitle">Behavior-Based Ransomware Detection</div>
          </div>
        </div>
        <div className="header-controls">
          <div className={`status-indicator ${monitoring ? 'active' : 'inactive'}`}>
            <span className={`status-dot ${monitoring ? 'active' : 'inactive'}`}></span>
            {monitoring ? 'MONITORING' : 'STANDBY'}
          </div>
          {!monitoring ? (
            <button className="btn btn-primary" onClick={handleStart} id="btn-start">▶ Start</button>
          ) : (
            <button className="btn btn-danger" onClick={handleStop} id="btn-stop">■ Stop</button>
          )}
          <button className="btn btn-warning" onClick={handleSimulate} id="btn-simulate">⚡ Simulate Attack</button>
        </div>
      </header>

      {/* ── Stats Row ── */}
      <section className="stats-grid" id="stats-section">
        <div className="stat-card accent">
          <span className="stat-icon">📊</span>
          <span className="stat-value">{totalAlerts}</span>
          <span className="stat-label">Total Alerts</span>
        </div>
        <div className="stat-card critical">
          <span className="stat-icon">🔴</span>
          <span className="stat-value">{criticalAlerts}</span>
          <span className="stat-label">Critical</span>
        </div>
        <div className="stat-card high">
          <span className="stat-icon">🟠</span>
          <span className="stat-value">{highAlerts}</span>
          <span className="stat-label">High Severity</span>
        </div>
        <div className="stat-card safe">
          <span className="stat-icon">🗂️</span>
          <span className="stat-value">{totalIncidents}</span>
          <span className="stat-label">Incidents</span>
        </div>
      </section>

      {/* ── Tab Navigation ── */}
      <div className="dashboard-grid">
        {/* Left Column — Alerts / Incidents Tabs */}
        <div className="card" id="feed-panel" style={{ animationDelay: '0.1s' }}>
          <div className="card-header">
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                className={`btn btn-sm ${activeTab === 'alerts' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab('alerts')}
                id="tab-alerts"
              >
                🔔 Alerts
              </button>
              <button
                className={`btn btn-sm ${activeTab === 'incidents' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab('incidents')}
                id="tab-incidents"
              >
                🚨 Incidents
              </button>
              <button
                className={`btn btn-sm ${activeTab === 'files' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab('files')}
                id="tab-files"
              >
                📁 Flagged Files
              </button>
            </div>
            <span className="card-badge" style={{
              background: criticalAlerts > 0 ? 'var(--critical-dim)' : 'var(--accent-dim)',
              color: criticalAlerts > 0 ? 'var(--critical)' : 'var(--accent)',
              border: `1px solid ${criticalAlerts > 0
                ? 'rgba(255,59,92,0.2)'
                : 'rgba(0,210,255,0.2)'}`,
            }}>
              {activeTab === 'alerts' && `${alerts.length} alerts`}
              {activeTab === 'incidents' && `${incidents.length} incidents`}
              {activeTab === 'files' && `${flaggedFiles.length} files`}
            </span>
          </div>

          {/* Alerts Tab */}
          {activeTab === 'alerts' && (
            <div className="alerts-list">
              {alerts.length === 0 ? (
                <div className="empty-state">
                  <span className="emoji">🔇</span>
                  <p>No alerts yet. Start monitoring or run a simulation.</p>
                </div>
              ) : (
                alerts.map((a, i) => (
                  <div className="alert-item" key={a.id || i} style={{ animationDelay: `${i * 0.03}s` }}>
                    <span className={`alert-severity ${a.severity}`}>{a.severity}</span>
                    <div className="alert-content">
                      <div className="alert-message">{a.message}</div>
                      <div className="alert-meta">
                        <span className="alert-type-tag">{a.type}</span>
                        <span>{fmtTime(a.timestamp)}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.5 }}>{a.id}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={alertsEndRef} />
            </div>
          )}

          {/* Incidents Tab */}
          {activeTab === 'incidents' && (
            <div className="incidents-list">
              {incidents.length === 0 ? (
                <div className="empty-state">
                  <span className="emoji">✅</span>
                  <p>No incidents recorded. The SOAR engine will create incidents for critical/high alerts.</p>
                </div>
              ) : (
                incidents.map((inc, i) => (
                  <div className="incident-item" key={inc.incident_id || i} style={{ animationDelay: `${i * 0.04}s` }}>
                    <div className="incident-header">
                      <span className="incident-id">{inc.incident_id}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span className="incident-time">{fmtTime(inc.timestamp)}</span>
                        <span className="incident-status">{inc.status}</span>
                      </div>
                    </div>
                    <div className="incident-trigger">{inc.trigger_message}</div>
                    <div className="incident-actions">
                      {(inc.actions_taken || []).map((action, j) => (
                        <span className="incident-action-tag" key={j}>{action}</span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Flagged Files Tab */}
          {activeTab === 'files' && (
            <div className="flagged-files-list">
              {flaggedFiles.length === 0 ? (
                <div className="empty-state">
                  <span className="emoji">📂</span>
                  <p>No suspicious files detected yet.</p>
                </div>
              ) : (
                flaggedFiles.map((f, i) => (
                  <div className="flagged-file-item" key={f.filepath || i} style={{ animationDelay: `${i * 0.03}s` }}>
                    <div className="flagged-file-info">
                      <div className="flagged-file-name">{f.filename}</div>
                      <div className="flagged-file-reason">{f.reason} — {fmtTime(f.timestamp)}</div>
                    </div>
                    {f.entropy > 0 && (
                      <span className="entropy-badge">H={f.entropy}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Column — Processes + Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          {/* Process Monitor */}
          <div className="card" id="process-panel" style={{ animationDelay: '0.15s' }}>
            <div className="card-header">
              <div className="card-title">
                <span className="emoji">⚙️</span> Process Monitor
              </div>
              <span className="card-badge" style={{
                background: processes.some(p => p.flagged) ? 'var(--critical-dim)' : 'var(--accent-dim)',
                color: processes.some(p => p.flagged) ? 'var(--critical)' : 'var(--accent)',
                border: `1px solid ${processes.some(p => p.flagged)
                  ? 'rgba(255,59,92,0.2)'
                  : 'rgba(0,210,255,0.2)'}`,
              }}>
                {processes.filter(p => p.flagged).length} flagged
              </span>
            </div>
            <div className="process-table-wrap">
              {processes.length === 0 ? (
                <div className="empty-state">
                  <span className="emoji">🔍</span>
                  <p>Process data will appear once the backend is connected.</p>
                </div>
              ) : (
                <table className="process-table">
                  <thead>
                    <tr>
                      <th>PID</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>CPU %</th>
                      <th>Mem %</th>
                      <th>Flag</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {processes.map((p, i) => (
                      <tr key={p.pid || i} className={p.flagged ? 'flagged' : ''}>
                        <td className="process-pid">{p.pid}</td>
                        <td className="process-name">{p.name}</td>
                        <td>{p.status}</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{p.cpu_percent}</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{p.memory_percent}</td>
                        <td>{p.flagged && <span className="flagged-badge">⚠ FLAGGED</span>}</td>
                        <td>
                          {p.flagged && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleKillProcess(p.pid, p.name)}
                              id={`kill-${p.pid}`}
                            >
                              Kill
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="card" id="controls-panel" style={{ animationDelay: '0.2s' }}>
            <div className="card-header">
              <div className="card-title">
                <span className="emoji">🎛️</span> Controls
              </div>
            </div>
            <div className="card-body controls-body">
              <div className="control-group">
                <label className="control-label" htmlFor="watch-path-input">Watch Directory</label>
                <div className="control-row">
                  <input
                    id="watch-path-input"
                    className="control-input"
                    type="text"
                    placeholder="C:\Users\You\Documents (default)"
                    value={watchPath}
                    onChange={e => setWatchPath(e.target.value)}
                  />
                </div>
              </div>

              <div className="control-group">
                <span className="control-label">Quick Actions</span>
                <div className="control-actions">
                  {!monitoring ? (
                    <button className="btn btn-primary" onClick={handleStart} id="ctrl-start">▶ Start Monitoring</button>
                  ) : (
                    <button className="btn btn-danger" onClick={handleStop} id="ctrl-stop">■ Stop Monitoring</button>
                  )}
                  <button className="btn btn-warning" onClick={handleSimulate} id="ctrl-simulate">⚡ Simulate Attack</button>
                </div>
              </div>

              <div className="control-group" style={{ paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                <span className="control-label">System Info</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  <span>Backend: {connected ? '🟢 Connected' : '🔴 Disconnected'}</span>
                  <span>Monitoring: {monitoring ? '🟢 Active' : '⚫ Inactive'}</span>
                  <span>Processes tracked: {processes.length}</span>
                  <span>Flagged files: {flaggedFiles.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer style={{
        textAlign: 'center',
        padding: 'var(--space-lg)',
        fontSize: '0.75rem',
        color: 'var(--text-muted)',
        borderTop: '1px solid var(--border)',
      }}>
        RansomShield v1.0 — Behavior-Based Ransomware Detection System — Built for SOC Analyst Portfolio
      </footer>

      {/* ── Toasts ── */}
      <div className="toast-container">
        {toasts.map(t => (
          <div className={`toast ${t.type}`} key={t.id}>{t.message}</div>
        ))}
      </div>
    </div>
  )
}

export default App
