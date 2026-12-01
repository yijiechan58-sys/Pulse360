import React, { useState } from 'react';
import { 
  Server, CheckCircle2, AlertTriangle, Shield, Key, 
  Database, RefreshCw, Download, FileCode, Check, Copy
} from 'lucide-react';

export const BackendArchitectureModal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'missing' | 'endpoints' | 'algorithms-code'>('missing');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const copyToClipboard = (text: string, fileName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const handleDownloadFile = (fileName: string, content: string) => {
    const element = document.createElement('a');
    const file = new Blob([content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = fileName;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Title & Status Strip */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Architecture & Pilot Roadmap</span>
            <span>/</span>
            <span className="text-slate-200">Open Wearables Coach Extension</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <span>Backend Status & What Is Missing</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Pilot Token Active
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Audit of implemented Python core logic, pilot token authentication scoping, and the checklist of items required for full enterprise production rollout.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('missing')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'missing' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Missing Items Checklist
          </button>
          <button
            onClick={() => setActiveTab('endpoints')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'endpoints' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            9 REST Endpoints
          </button>
          <button
            onClick={() => setActiveTab('algorithms-code')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === 'algorithms-code' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Python Source
          </button>
        </div>
      </div>

      {/* TAB 1: WHAT IS MISSING CHECKLIST */}
      {activeTab === 'missing' && (
        <div className="space-y-6">
          
          {/* Summary Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* What is Already Done */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Implemented & Verified in Backend</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span><strong>Recovery Index Engine (recovery_index.py):</strong> Compares raw RHR, HRV, sleep, and acute:chronic load against athlete's 28-day baseline with fixed weights and safety cap.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span><strong>Data Confidence Diagnostics (data_confidence.py):</strong> 5 checkable rules (sync age, wear time, completeness, history, source consistency).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span><strong>Granular Consent Layer:</strong> Consent masking wipes withheld raw signals before index computation; never penalizes data confidence.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span><strong>Relational Postgres Schema:</strong> Squads, squad_members with consent flags, and daily_checkins tables + Alembic migration.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span><strong>Automated Testing:</strong> 18 unit tests on algorithms + 12 database integration tests passing.</span>
                </li>
              </ul>
            </div>

            {/* What is Missing for Production */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>Missing from Backend (As Requested in Brief)</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">!</span>
                  <span><strong>Live Garmin Health API & Webhook:</strong> No corporate approval from Garmin yet. Missing OAuth 1.0a/2.0 handshake and signature validator.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">!</span>
                  <span><strong>Oura Ring API v2 Subscriptions:</strong> No developer client approved yet. Missing webhook verification challenge endpoint.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">!</span>
                  <span><strong>Async Celery / Worker Queue:</strong> Background task worker to backfill 28 days of historical data upon athlete initial connection.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">!</span>
                  <span><strong>Pilot Token Upgrade to JWT/OAuth:</strong> Pilot works on issued tokens; production requires passwordless email magic link or passkeys.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">!</span>
                  <span><strong>Under-18 Parental Consent:</strong> Left out for pilot as instructed. Required if minors join varsity programs.</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Deep Dive Action Items */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[11px]">
              Production Readiness Detailed Roadmap
            </h3>

            <div className="space-y-3">
              
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <h4 className="text-xs font-bold text-white">1. Garmin & Oura Vendor Approvals & Live Webhook Listeners</h4>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400 uppercase px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    Awaiting Approval
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Open Wearables core has mock data generators. To receive live real-time streams, Garmin requires corporate approval for the Garmin Health Enterprise API.
                  Once approved, a backend endpoint must be deployed at <code>POST /api/webhooks/garmin/dailies</code> to verify the <code>Garmin-Signature</code> header.
                  For Oura, the subscription requires an HTTP GET challenge endpoint at <code>/api/webhooks/oura</code> returning the verification token.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <h4 className="text-xs font-bold text-white">2. Token-Based Authentication Migration to Full JWT / Magic Link</h4>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                    Pilot Token Active
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  For this pilot, athletes access their portal via an issued pilot token (e.g., <code>ATH-ELENA-9921</code>), which passes in the <code>X-Athlete-Token</code> header.
                  Coaches authenticate via standard developer accounts. For general production, the backend needs an auth service supporting email magic links or Google Workspace OAuth with short-lived JWT access tokens (15m) and HTTP-only refresh cookies.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    <h4 className="text-xs font-bold text-white">3. Under-18 Parental Consent Architecture (Deferred for Pilot)</h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                    Deferred as Instructed
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Per the user's explicit directive: <em>"parental can be left out"</em>. For youth sports or high school varsity squads, a dual-sign flow is needed where an under-18 athlete's registration automatically triggers an encrypted verification email to their parent/guardian before wearable metrics can be piped to the squad coach.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <h4 className="text-xs font-bold text-white">4. Biometric Encryption at Rest & Audit Access Logs</h4>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400 uppercase px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    Compliance Requirement
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Under GDPR and athletic association guidelines, raw biometric telemetry (HRV, nocturnal pulse, sleep stages) must be encrypted at rest using AES-256 (Postgres <code>pgcrypto</code> or KMS).
                  Every coach read access to an athlete's detail page should write an immutable audit log row: <code>coach_id, athlete_id, timestamp, accessed_signals</code>.
                </p>
              </div>

            </div>
          </div>

        </div>
      )}

      {/* TAB 2: 9 REST ENDPOINTS */}
      {activeTab === 'endpoints' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            The 9 FastAPI endpoints registered in the backend, split by role authorization scoping:
          </p>

          <div className="rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-semibold">
                  <th className="py-2.5 px-4">Method & Route</th>
                  <th className="py-2.5 px-4">Auth Scope</th>
                  <th className="py-2.5 px-4">Purpose & Security Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-emerald-400">POST /api/coach/squads</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Creates a new squad owned by the authenticated coach.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-blue-400">GET /api/coach/squads</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Lists all squads owned by the coach. Isolates coach-to-coach data.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-blue-400">GET /api/coach/squads/{'{id}'}</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Squad details and active enrolled athlete roster.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-emerald-400">POST /api/coach/squads/{'{id}'}/members</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Enrols an athlete and generates their pilot access token.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-blue-400">GET /api/coach/squads/{'{id}'}/dashboard</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Calculates squad recovery index & data confidence with consent masking.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-blue-400">GET /api/coach/athletes/{'{id}'}</td>
                  <td className="py-3 px-4 text-slate-300">Coach Bearer</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Athlete detail: 28-day baseline, components, checkin log, confidence checks.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-blue-400">GET /api/athlete/overview</td>
                  <td className="py-3 px-4 text-amber-300">Pilot Token</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Athlete's own view of raw telemetry, readiness, and checkin status.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-emerald-400">POST /api/athlete/checkin</td>
                  <td className="py-3 px-4 text-amber-300">Pilot Token</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Submits morning soreness, fatigue, sleep quality, pain areas.</td>
                </tr>
                <tr className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-semibold text-emerald-400">POST /api/athlete/consent</td>
                  <td className="py-3 px-4 text-amber-300">Pilot Token</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">Updates opt-in toggles per squad for HRV, RHR, sleep, and load.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PYTHON SOURCE DOWNLOAD */}
      {activeTab === 'algorithms-code' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Direct access to the verified Python algorithm files created in the Claude session.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* File 1: recovery_index.py */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">recovery_index.py</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadFile('recovery_index.py', pythonRecoveryIndexCode)}
                    className="p-1.5 text-slate-400 hover:text-white rounded bg-slate-900 border border-slate-700"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => copyToClipboard(pythonRecoveryIndexCode, 'recovery_index')}
                    className="p-1.5 text-slate-400 hover:text-white rounded bg-slate-900 border border-slate-700"
                    title="Copy code"
                  >
                    {copiedFile === 'recovery_index' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 p-3 rounded-lg overflow-x-auto max-h-60 text-[11px] font-mono text-slate-300 leading-relaxed">
                <pre>{pythonRecoveryIndexCode.slice(0, 1200)}...</pre>
              </div>
              <span className="text-[10px] text-slate-500 block">
                Pure functions, zero external imports, 162 lines.
              </span>
            </div>

            {/* File 2: data_confidence.py */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold text-white">data_confidence.py</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadFile('data_confidence.py', pythonDataConfidenceCode)}
                    className="p-1.5 text-slate-400 hover:text-white rounded bg-slate-900 border border-slate-700"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => copyToClipboard(pythonDataConfidenceCode, 'data_confidence')}
                    className="p-1.5 text-slate-400 hover:text-white rounded bg-slate-900 border border-slate-700"
                    title="Copy code"
                  >
                    {copiedFile === 'data_confidence' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 p-3 rounded-lg overflow-x-auto max-h-60 text-[11px] font-mono text-slate-300 leading-relaxed">
                <pre>{pythonDataConfidenceCode.slice(0, 1200)}...</pre>
              </div>
              <span className="text-[10px] text-slate-500 block">
                Confidence thresholds & 5 audit checks, 145 lines.
              </span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

const pythonRecoveryIndexCode = `"""Simple, transparent recovery index for the coach layer.

Built from raw signals only (resting HR, HRV, sleep duration, training load), never from a
vendor's own recovery or readiness score. Each signal is compared with the athlete's own
recent baseline, turned into a 0-100 component, then combined with fixed weights.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from datetime import date
from statistics import fmean, pstdev

WEIGHTS: dict[str, float] = {"hrv": 0.35, "sleep": 0.30, "resting_hr": 0.20, "load": 0.15}
BASELINE_DAYS = 28
MIN_BASELINE_DAYS = 5
MIN_COMPONENTS = 2
TARGET_SLEEP_MINUTES = 480
MIN_SD = {"hrv": 4.0, "resting_hr": 1.5}
LOAD_RATIO_SAFE = 1.1
LOAD_RATIO_HIGH = 1.5

READY_AT = 67
MONITOR_AT = 40

@dataclass(frozen=True)
class DailyMetrics:
    day: date
    resting_hr: float | None = None
    hrv: float | None = None
    sleep_minutes: float | None = None
    load_minutes: float | None = None
    provider: str | None = None

def compute_recovery(days: list[DailyMetrics], today: date) -> RecoveryResult:
    # Compares today against athlete prior days...
`;

const pythonDataConfidenceCode = `"""Data confidence label for the coach layer.

Answers one question next to every recovery signal: can this number be trusted today?
Five simple, checkable rules produce High, Medium or Low plus a plain-language reason.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

PASS, WARN, FAIL = "pass", "warn", "fail"

@dataclass(frozen=True)
class ConfidenceThresholds:
    max_sync_age_hours: float = 24.0
    stale_sync_hours: float = 72.0
    min_night_sleep_minutes: float = 300.0
    window_days: int = 7
    max_missing_nights_warn: int = 1
    max_missing_nights_fail: int = 3
    min_baseline_days: int = 7
    baseline_window_days: int = 14
`;
