/**
 * demoData.js
 * Realistic mock data for portfolio demo mode.
 * Used when the Flask backend is not available (e.g. Vercel deployment).
 */

const now = () => new Date().toISOString()
let alertCounter = 1000

const makeId = () => `ALT-${Date.now() + alertCounter++}`
const incId = (i) => `INC-${(0xA1B2C3D0 + i).toString(16).toUpperCase().slice(0, 8)}`

// ── Static demo alerts ──────────────────────────────────────────────────
export const DEMO_ALERTS = [
  {
    id: makeId(), timestamp: now(), severity: "CRITICAL", type: "SIMULATION",
    message: "[SIMULATION] File encrypted: document_0.txt → document_0.txt.encrypted",
    details: { original: "document_0.txt", encrypted: "document_0.txt.encrypted", simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "CRITICAL", type: "SIMULATION",
    message: "[SIMULATION] File encrypted: document_1.txt → document_1.txt.encrypted",
    details: { original: "document_1.txt", simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "CRITICAL", type: "SIMULATION",
    message: "[SIMULATION] File encrypted: document_2.txt → document_2.txt.encrypted",
    details: { simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "CRITICAL", type: "ENTROPY",
    message: "[SIMULATION] High-entropy file created: payload_0.bin.encrypted (H≈7.99)",
    details: { entropy: 7.99, simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "CRITICAL", type: "ENTROPY",
    message: "[SIMULATION] High-entropy file created: payload_1.bin.encrypted (H≈7.99)",
    details: { entropy: 7.99, simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "HIGH", type: "FILE",
    message: "[SIMULATION] Rapid file modification burst detected (15 events in 3s)",
    details: { event_count: 15, window_seconds: 3, simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "HIGH", type: "PROCESS",
    message: "[SIMULATION] Suspicious process detected: ransomware_sim.exe (PID 99999)",
    details: { pid: 99999, name: "ransomware_sim.exe", simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "MEDIUM", type: "SIMULATION",
    message: "[SIMULATION] Attack simulation initiated by analyst",
    details: { simulated: true },
  },
  {
    id: makeId(), timestamp: now(), severity: "LOW", type: "GENERAL",
    message: "Monitoring started by analyst",
    details: {},
  },
]

// ── Static demo incidents ───────────────────────────────────────────────
export const DEMO_INCIDENTS = [
  {
    incident_id: incId(1), timestamp: now(), trigger_alert_id: "ALT-1001",
    trigger_message: "[SIMULATION] File encrypted: document_0.txt → document_0.txt.encrypted",
    severity: "CRITICAL", type: "SIMULATION", status: "OPEN",
    actions_taken: ["Incident logged", "Simulation scenario recorded", "SOC analyst notification queued"],
  },
  {
    incident_id: incId(2), timestamp: now(), trigger_alert_id: "ALT-1002",
    trigger_message: "[SIMULATION] File encrypted: document_1.txt → document_1.txt.encrypted",
    severity: "CRITICAL", type: "SIMULATION", status: "OPEN",
    actions_taken: ["Incident logged", "Simulation scenario recorded", "SOC analyst notification queued"],
  },
  {
    incident_id: incId(3), timestamp: now(), trigger_alert_id: "ALT-1003",
    trigger_message: "[SIMULATION] File encrypted: document_2.txt → document_2.txt.encrypted",
    severity: "CRITICAL", type: "SIMULATION", status: "OPEN",
    actions_taken: ["Incident logged", "Simulation scenario recorded", "SOC analyst notification queued"],
  },
  {
    incident_id: incId(4), timestamp: now(), trigger_alert_id: "ALT-1004",
    trigger_message: "[SIMULATION] High-entropy file created: payload_0.bin.encrypted (H≈7.99)",
    severity: "CRITICAL", type: "ENTROPY", status: "OPEN",
    actions_taken: ["Incident logged", "High-entropy file flagged for quarantine review", "SOC analyst notification queued"],
  },
  {
    incident_id: incId(5), timestamp: now(), trigger_alert_id: "ALT-1006",
    trigger_message: "[SIMULATION] Suspicious process detected: ransomware_sim.exe (PID 99999)",
    severity: "HIGH", type: "PROCESS", status: "OPEN",
    actions_taken: ["Incident logged", "Suspicious process flagged for termination review", "SOC analyst notification queued"],
  },
]

// ── Static demo processes ───────────────────────────────────────────────
export const DEMO_PROCESSES = [
  { pid: 4812, name: "svchost.exe", exe: "C:\\Windows\\System32\\svchost.exe", status: "running", cpu_percent: 12.5, memory_percent: 3.2, flagged: false },
  { pid: 1204, name: "explorer.exe", exe: "C:\\Windows\\explorer.exe", status: "running", cpu_percent: 4.1, memory_percent: 5.8, flagged: false },
  { pid: 99999, name: "ransomware_sim.exe", exe: "C:\\Users\\Analyst\\AppData\\Local\\Temp\\ransomware_sim.exe", status: "running", cpu_percent: 45.2, memory_percent: 8.1, flagged: true },
  { pid: 7788, name: "chrome.exe", exe: "C:\\Program Files\\Google\\Chrome\\chrome.exe", status: "running", cpu_percent: 8.3, memory_percent: 12.4, flagged: false },
  { pid: 3344, name: "python.exe", exe: "C:\\Python311\\python.exe", status: "running", cpu_percent: 22.1, memory_percent: 1.9, flagged: false },
  { pid: 5566, name: "crypto_miner.exe", exe: "C:\\Users\\Analyst\\AppData\\Local\\Temp\\crypto_miner.exe", status: "running", cpu_percent: 67.8, memory_percent: 4.5, flagged: true },
  { pid: 9900, name: "csrss.exe", exe: "C:\\Windows\\System32\\csrss.exe", status: "running", cpu_percent: 1.2, memory_percent: 0.8, flagged: false },
  { pid: 1122, name: "code.exe", exe: "C:\\Program Files\\VS Code\\code.exe", status: "running", cpu_percent: 6.7, memory_percent: 9.3, flagged: false },
  { pid: 4455, name: "conhost.exe", exe: "C:\\Windows\\System32\\conhost.exe", status: "running", cpu_percent: 0.3, memory_percent: 0.5, flagged: false },
  { pid: 6677, name: "taskmgr.exe", exe: "C:\\Windows\\System32\\Taskmgr.exe", status: "running", cpu_percent: 2.1, memory_percent: 1.1, flagged: false },
]

// ── Static demo flagged files ───────────────────────────────────────────
export const DEMO_FLAGGED_FILES = [
  { filepath: "C:\\sim\\document_0.txt.encrypted", filename: "document_0.txt.encrypted", reason: "Suspicious extension: .encrypted", entropy: 0, timestamp: now() },
  { filepath: "C:\\sim\\document_1.txt.encrypted", filename: "document_1.txt.encrypted", reason: "Suspicious extension: .encrypted", entropy: 0, timestamp: now() },
  { filepath: "C:\\sim\\document_2.txt.encrypted", filename: "document_2.txt.encrypted", reason: "Suspicious extension: .encrypted", entropy: 0, timestamp: now() },
  { filepath: "C:\\sim\\payload_0.bin.encrypted", filename: "payload_0.bin.encrypted", reason: "High entropy (possible encryption)", entropy: 7.9921, timestamp: now() },
  { filepath: "C:\\sim\\payload_1.bin.encrypted", filename: "payload_1.bin.encrypted", reason: "High entropy (possible encryption)", entropy: 7.9887, timestamp: now() },
]

// ── Demo status ─────────────────────────────────────────────────────────
export const DEMO_STATUS = {
  monitoring: true,
  total_alerts: DEMO_ALERTS.length,
  total_incidents: DEMO_INCIDENTS.length,
  critical_alerts: DEMO_ALERTS.filter(a => a.severity === "CRITICAL").length,
  high_alerts: DEMO_ALERTS.filter(a => a.severity === "HIGH").length,
}
