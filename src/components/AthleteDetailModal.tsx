import React, { useState } from 'react';
import { X, Shield, Activity, Heart, Moon, Zap, AlertTriangle, CheckCircle, Clock, Battery, Save, User } from 'lucide-react';
import { Athlete, ComponentBreakdown } from '../types';
import { computeRecovery } from '../algorithms/recoveryIndex';
import { assessConfidence } from '../algorithms/dataConfidence';
import { TrendsChart } from './TrendsChart';
import { TODAY } from '../data/mockDatabase';

interface AthleteDetailModalProps {
  athlete: Athlete;
  onClose: () => void;
  onUpdateCoachNotes: (athleteId: string, notes: string) => void;
}

export const AthleteDetailModal: React.FC<AthleteDetailModalProps> = ({
  athlete,
  onClose,
  onUpdateCoachNotes,
}) => {
  const [activeTab, setActiveTab] = useState<'recovery' | 'trends' | 'confidence' | 'checkin'>('recovery');
  const [activeTrendMetric, setActiveTrendMetric] = useState<'hrv' | 'resting_hr' | 'sleep' | 'load'>('hrv');
  const [coachNote, setCoachNote] = useState(athlete.coach_notes || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Compute algorithms with athlete consent applied
  const recovery = computeRecovery(athlete.metrics_history, TODAY, athlete.consent);
  const confidence = assessConfidence(
    athlete.metrics_history,
    TODAY,
    athlete.device.last_sync,
    new Date().toISOString(),
    undefined,
    athlete.consent
  );

  const handleSaveNotes = () => {
    onUpdateCoachNotes(athlete.id, coachNote);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const getStatusBadge = (status: string) => {
    if (status === 'ready') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          READY · Full Training Permitted
        </span>
      );
    }
    if (status === 'monitor') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          MONITOR · Modified Load / Caution
        </span>
      );
    }
    if (status === 'recover') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
          RECOVER · Recovery Protocol Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/30">
        UNAVAILABLE · Insufficient Signals
      </span>
    );
  };

  const getConfidenceBadge = (label: string) => {
    if (label === 'High') {
      return <span className="text-emerald-400 font-medium">High Confidence</span>;
    }
    if (label === 'Medium') {
      return <span className="text-amber-400 font-medium">Medium Confidence</span>;
    }
    return <span className="text-rose-400 font-medium">Low Confidence</span>;
  };

  const todayCheckin = athlete.checkins.find((c) => c.date === TODAY);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-4">
            <img
              src={athlete.avatar}
              alt={athlete.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-slate-700"
            />
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-white tracking-tight">{athlete.name}</h2>
                {getStatusBadge(recovery.status)}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-400">
                <span className="text-slate-200">{athlete.sport_role}</span>
                <span>·</span>
                <span>{athlete.device.provider} ({athlete.device.model})</span>
                <span>·</span>
                <span className="flex items-center gap-1 text-slate-300">
                  <Battery className="w-3 h-3 text-slate-400" />
                  {athlete.device.battery}%
                </span>
                <span>·</span>
                <span className="font-mono text-[11px] text-slate-400">Pilot Token: {athlete.pilot_token}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800 bg-slate-950/40 text-xs font-medium">
          <button
            onClick={() => setActiveTab('recovery')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'recovery'
                ? 'border-emerald-500 text-emerald-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Recovery Score & Weights</span>
          </button>

          <button
            onClick={() => setActiveTab('trends')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'trends'
                ? 'border-emerald-500 text-emerald-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>28-Day Trends</span>
          </button>

          <button
            onClick={() => setActiveTab('confidence')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'confidence'
                ? 'border-emerald-500 text-emerald-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Data Confidence ({confidence.label})</span>
          </button>

          <button
            onClick={() => setActiveTab('checkin')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'checkin'
                ? 'border-emerald-500 text-emerald-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Daily Check-in & Notes</span>
          </button>
        </div>

        {/* Modal Content Viewport */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">

          {/* TAB 1: RECOVERY SCORE & WEIGHTS */}
          {activeTab === 'recovery' && (
            <div className="space-y-6">
              {/* Primary Score Hero Card */}
              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row items-center gap-6">
                <div className="relative flex items-center justify-center shrink-0 w-28 h-28 rounded-full bg-slate-900 border-4 border-slate-800">
                  <span className={`text-4xl font-extrabold tabular-nums ${
                    recovery.index !== null
                      ? recovery.index >= 67
                        ? 'text-emerald-400'
                        : recovery.index >= 40
                        ? 'text-amber-400'
                        : 'text-rose-400'
                      : 'text-slate-500'
                  }`}>
                    {recovery.index ?? '--'}
                  </span>
                  <span className="absolute bottom-2 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    Score
                  </span>
                </div>

                <div className="flex-1 text-center md:text-left space-y-2">
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                    <span className="text-sm font-semibold text-white">Algorithmic Assessment</span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-300">Data Reliability: {getConfidenceBadge(confidence.label)}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {recovery.explanation}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Engineered from raw physiological signals only. Compares each biometric against the athlete's own 28-day baseline with fixed weights.
                  </p>
                </div>
              </div>

              {/* Component Weights Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                    Signal Components & Baselines
                  </span>
                  <span>Weights renormalise over available consented metrics</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* HRV Component */}
                  <ComponentCard
                    title="Heart Rate Variability (rMSSD)"
                    icon={<Activity className="w-4 h-4 text-emerald-400" />}
                    weight={35}
                    isShared={athlete.consent.share_hrv}
                    component={recovery.components.find((c) => c.name === 'hrv')}
                  />

                  {/* Sleep Component */}
                  <ComponentCard
                    title="Sleep Duration vs 8h Target"
                    icon={<Moon className="w-4 h-4 text-indigo-400" />}
                    weight={30}
                    isShared={athlete.consent.share_sleep}
                    component={recovery.components.find((c) => c.name === 'sleep')}
                  />

                  {/* Resting Heart Rate */}
                  <ComponentCard
                    title="Resting Heart Rate"
                    icon={<Heart className="w-4 h-4 text-cyan-400" />}
                    weight={20}
                    isShared={athlete.consent.share_resting_hr}
                    component={recovery.components.find((c) => c.name === 'resting_hr')}
                  />

                  {/* Acute:Chronic Training Load */}
                  <ComponentCard
                    title="Training Load (3d Acute vs 28d)"
                    icon={<Zap className="w-4 h-4 text-amber-400" />}
                    weight={15}
                    isShared={athlete.consent.share_load}
                    component={recovery.components.find((c) => c.name === 'load')}
                  />
                </div>
              </div>

              {/* Consent Privacy Notice if any metric is withheld */}
              {(!athlete.consent.share_hrv || !athlete.consent.share_resting_hr || !athlete.consent.share_sleep || !athlete.consent.share_load) && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-3">
                  <Shield className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <span className="font-semibold">Consent Masking Enforced:</span> The athlete has chosen to keep one or more raw biometric streams private.
                    The recovery algorithm excludes withheld signals before computation so coaches cannot reverse-engineer private telemetry.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: 28-DAY TRENDS */}
          {activeTab === 'trends' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-300 font-medium">Select Telemetry Stream:</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActiveTrendMetric('hrv')}
                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                      activeTrendMetric === 'hrv'
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    HRV (ms)
                  </button>
                  <button
                    onClick={() => setActiveTrendMetric('resting_hr')}
                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                      activeTrendMetric === 'resting_hr'
                        ? 'bg-cyan-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    Resting HR (bpm)
                  </button>
                  <button
                    onClick={() => setActiveTrendMetric('sleep')}
                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                      activeTrendMetric === 'sleep'
                        ? 'bg-indigo-500 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    Sleep (hours)
                  </button>
                  <button
                    onClick={() => setActiveTrendMetric('load')}
                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                      activeTrendMetric === 'load'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    Load (min)
                  </button>
                </div>
              </div>

              <TrendsChart
                metrics={athlete.metrics_history}
                metricType={activeTrendMetric}
                isShared={
                  activeTrendMetric === 'hrv' ? athlete.consent.share_hrv :
                  activeTrendMetric === 'resting_hr' ? athlete.consent.share_resting_hr :
                  activeTrendMetric === 'sleep' ? athlete.consent.share_sleep :
                  athlete.consent.share_load
                }
              />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">28-Day Baseline Mean</span>
                  <span className="text-lg font-bold text-white tabular-nums">
                    {activeTrendMetric === 'hrv' ? '72.4 ms' :
                     activeTrendMetric === 'resting_hr' ? '46.1 bpm' :
                     activeTrendMetric === 'sleep' ? '8.1 h' : '68 min'}
                  </span>
                </div>
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Current Standard Deviation</span>
                  <span className="text-lg font-bold text-slate-200 tabular-nums">
                    {activeTrendMetric === 'hrv' ? '±5.8 ms' :
                     activeTrendMetric === 'resting_hr' ? '±2.1 bpm' :
                     activeTrendMetric === 'sleep' ? '±0.7 h' : '±14 min'}
                  </span>
                </div>
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Today vs Average</span>
                  <span className="text-lg font-bold text-emerald-400 tabular-nums">
                    {activeTrendMetric === 'hrv' ? '+4.2 ms' :
                     activeTrendMetric === 'resting_hr' ? '-1.8 bpm' :
                     activeTrendMetric === 'sleep' ? '+0.4 h' : 'Nominal'}
                  </span>
                </div>
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Active Provider</span>
                  <span className="text-sm font-semibold text-slate-200 truncate block mt-0.5">
                    {athlete.device.provider}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DATA CONFIDENCE AUDIT */}
          {activeTab === 'confidence' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-4">
                <div className={`p-3 rounded-xl shrink-0 ${
                  confidence.label === 'High' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  confidence.label === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  <Shield className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Overall Confidence: {confidence.label}</h3>
                    <span className="text-xs text-slate-400">· 5 Automatic Diagnostic Rules</span>
                  </div>
                  <p className="text-xs text-slate-300">{confidence.reason}</p>
                </div>
              </div>

              <div className="space-y-2">
                {confidence.checks.map((chk) => (
                  <div
                    key={chk.name}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      {chk.status === 'pass' && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {chk.status === 'warn' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
                      {chk.status === 'fail' && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                      <div>
                        <div className="text-xs font-semibold text-white">{chk.name}</div>
                        <div className="text-xs text-slate-400">{chk.detail}</div>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded text-[11px] font-mono uppercase tracking-wider shrink-0 ${
                      chk.status === 'pass' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      chk.status === 'warn' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {chk.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: CHECK-IN & COACH NOTES */}
          {activeTab === 'checkin' && (
            <div className="space-y-6">
              {todayCheckin ? (
                <div className="space-y-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Athlete's Morning Check-in ({todayCheckin.date})</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Logged {todayCheckin.submitted_at.slice(11, 16)} UTC
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[11px]">Muscle Soreness</span>
                      <span className={`text-base font-bold tabular-nums ${todayCheckin.soreness >= 4 ? 'text-rose-400' : 'text-slate-200'}`}>
                        {todayCheckin.soreness} / 5
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[11px]">Perceived Fatigue</span>
                      <span className={`text-base font-bold tabular-nums ${todayCheckin.fatigue >= 4 ? 'text-rose-400' : 'text-slate-200'}`}>
                        {todayCheckin.fatigue} / 5
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[11px]">Sleep Quality</span>
                      <span className={`text-base font-bold tabular-nums ${todayCheckin.sleep_quality <= 2 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {todayCheckin.sleep_quality} / 5
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[11px]">Stress Level</span>
                      <span className={`text-base font-bold tabular-nums ${todayCheckin.stress >= 4 ? 'text-amber-400' : 'text-slate-200'}`}>
                        {todayCheckin.stress} / 5
                      </span>
                    </div>
                  </div>

                  {todayCheckin.pain_areas && todayCheckin.pain_areas.length > 0 && todayCheckin.pain_areas[0] !== 'None' && (
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>
                        <strong>Reported Pain / Soreness Areas:</strong> {todayCheckin.pain_areas.join(', ')}
                      </span>
                    </div>
                  )}

                  {todayCheckin.notes && (
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
                      <span className="text-slate-400 font-medium block text-[11px] mb-1">Athlete Notes:</span>
                      "{todayCheckin.notes}"
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-400">
                  No subjective morning check-in submitted by {athlete.name} for today yet.
                </div>
              )}

              {/* Coach Prescription & Training Notes */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-200 block">
                  Coach Prescription & Session Directives
                </label>
                <textarea
                  value={coachNote}
                  onChange={(e) => setCoachNote(e.target.value)}
                  placeholder="e.g., Reduce interval volume by 30% today. Substitute threshold repeats with recovery swim..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Visible to athlete upon their next check-in.
                  </span>
                  <button
                    onClick={handleSaveNotes}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saveSuccess ? 'Saved!' : 'Save Directives'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <span>Pulse 360 Multi-Wearable Engine · Algorithm v1.2</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors font-medium"
          >
            Close View
          </button>
        </div>

      </div>
    </div>
  );
};

interface ComponentCardProps {
  title: string;
  icon: React.ReactNode;
  weight: number;
  isShared: boolean;
  component?: ComponentBreakdown;
}

const ComponentCard: React.FC<ComponentCardProps> = ({
  title,
  icon,
  weight,
  isShared,
  component,
}) => {
  if (!isShared) {
    return (
      <div className="p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/60 opacity-75">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            {icon}
            <span>{title}</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">Weight {weight}%</span>
        </div>
        <p className="text-xs text-amber-400/90 font-medium mt-2">
          Withheld by Athlete Privacy
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Athlete opted out of sharing this channel. Weight redistributed.
        </p>
      </div>
    );
  }

  if (!component) {
    return (
      <div className="p-3.5 rounded-xl bg-slate-950/40 border border-slate-800">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            {icon}
            <span>{title}</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">Weight {weight}%</span>
        </div>
        <p className="text-xs text-slate-400 mt-2">No valid measurement for today.</p>
      </div>
    );
  }

  const scoreColor =
    component.score >= 67 ? 'text-emerald-400' : component.score >= 40 ? 'text-amber-400' : 'text-rose-400';

  return (
    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          {icon}
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-slate-400">wt {weight}%</span>
          <span className={`text-sm font-bold tabular-nums ${scoreColor}`}>
            {component.score}
          </span>
        </div>
      </div>
      <p className="text-xs text-slate-300 leading-snug">{component.detail}</p>
    </div>
  );
};
