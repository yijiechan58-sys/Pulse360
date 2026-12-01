import React, { useState } from 'react';
import { 
  Shield, CheckCircle, RefreshCw, Key, Save, AlertCircle, 
  Battery, Activity, Heart, Moon, Zap, UserCheck, AlertTriangle
} from 'lucide-react';
import { Athlete, AthleteConsent, DailyCheckin, PainArea } from '../types';
import { computeRecovery } from '../algorithms/recoveryIndex';
import { assessConfidence } from '../algorithms/dataConfidence';
import { TODAY } from '../data/mockDatabase';

interface AthletePortalProps {
  athletes: Athlete[];
  currentAthleteId: string;
  onSelectAthleteId: (id: string) => void;
  onUpdateConsent: (athleteId: string, consent: AthleteConsent) => void;
  onSubmitCheckin: (athleteId: string, checkin: Omit<DailyCheckin, 'id' | 'athlete_id' | 'submitted_at'>) => void;
  onSimulateSync: (athleteId: string) => void;
}

export const AthletePortal: React.FC<AthletePortalProps> = ({
  athletes,
  currentAthleteId,
  onSelectAthleteId,
  onUpdateConsent,
  onSubmitCheckin,
  onSimulateSync,
}) => {
  const currentAthlete = athletes.find((a) => a.id === currentAthleteId) || athletes[0];
  
  // Token input state
  const [tokenInput, setTokenInput] = useState('');
  const [tokenError, setTokenError] = useState('');

  // Consent editing state
  const [consent, setConsent] = useState<AthleteConsent>(currentAthlete.consent);
  const [consentSaved, setConsentSaved] = useState(false);

  // Check-in form state
  const todayExistingCheckin = currentAthlete.checkins.find((c) => c.date === TODAY);
  const [soreness, setSoreness] = useState(todayExistingCheckin?.soreness ?? 2);
  const [fatigue, setFatigue] = useState(todayExistingCheckin?.fatigue ?? 2);
  const [sleepQuality, setSleepQuality] = useState(todayExistingCheckin?.sleep_quality ?? 4);
  const [stress, setStress] = useState(todayExistingCheckin?.stress ?? 2);
  const [mood, setMood] = useState(todayExistingCheckin?.mood ?? 4);
  const [painAreas, setPainAreas] = useState<PainArea[]>(todayExistingCheckin?.pain_areas ?? ['None']);
  const [notes, setNotes] = useState(todayExistingCheckin?.notes ?? '');
  const [checkinSaved, setCheckinSaved] = useState(false);

  // Recovery calculation from athlete's own perspective (unmasked)
  const recovery = computeRecovery(currentAthlete.metrics_history, TODAY);
  const confidence = assessConfidence(
    currentAthlete.metrics_history,
    TODAY,
    currentAthlete.device.last_sync,
    new Date().toISOString()
  );

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = athletes.find((a) => a.pilot_token.toLowerCase() === tokenInput.trim().toLowerCase());
    if (found) {
      onSelectAthleteId(found.id);
      setConsent(found.consent);
      setTokenError('');
    } else {
      setTokenError(`Token not recognized. Try one of: ${athletes.map((a) => a.pilot_token).slice(0, 3).join(', ')}`);
    }
  };

  const handleToggleConsent = (key: keyof AthleteConsent) => {
    if (typeof consent[key] === 'boolean') {
      const updated = {
        ...consent,
        [key]: !consent[key],
        updated_at: new Date().toISOString(),
      };
      setConsent(updated);
      onUpdateConsent(currentAthlete.id, updated);
      setConsentSaved(true);
      setTimeout(() => setConsentSaved(false), 2000);
    }
  };

  const handlePainToggle = (area: PainArea) => {
    if (area === 'None') {
      setPainAreas(['None']);
      return;
    }

    let next: PainArea[] = painAreas.filter((a) => a !== 'None');
    if (next.includes(area)) {
      next = next.filter((a) => a !== area);
      if (next.length === 0) next = ['None'];
    } else {
      next.push(area);
    }
    setPainAreas(next);
  };

  const handleCheckinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitCheckin(currentAthlete.id, {
      date: TODAY,
      soreness,
      fatigue,
      sleep_quality: sleepQuality,
      stress,
      mood,
      pain_areas: painAreas,
      notes: notes.trim(),
    });
    setCheckinSaved(true);
    setTimeout(() => setCheckinSaved(false), 2500);
  };

  const PAIN_OPTIONS: PainArea[] = [
    'None', 'Knee', 'Hamstring', 'Lower Back', 'Shoulder', 'Ankle', 'Neck', 'Quad', 'Calf', 'Groin'
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Top Banner & Fast Athlete Switcher */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white tracking-tight">Athlete Self-Service Portal</h1>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                Pilot Token Scoped
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Manage your biometric sharing consent, submit daily wellness check-ins, and view personal readiness.
            </p>
          </div>
        </div>

        {/* Quick athlete switcher */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="text-xs text-slate-400 whitespace-nowrap">Switch Pilot Athlete:</div>
          <select
            value={currentAthlete.id}
            onChange={(e) => {
              const ath = athletes.find((a) => a.id === e.target.value);
              if (ath) {
                onSelectAthleteId(ath.id);
                setConsent(ath.consent);
              }
            }}
            className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-2 font-medium focus:outline-none focus:border-emerald-500"
          >
            {athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.pilot_token})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pilot Token Scoped Access Explanation Form */}
      <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5">
          <Key className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <span className="text-slate-300 font-semibold">Active Token: </span>
            <span className="font-mono text-emerald-400 font-bold">{currentAthlete.pilot_token}</span>
            <span className="text-slate-500 ml-2">({currentAthlete.name} · {currentAthlete.sport_role})</span>
          </div>
        </div>

        <form onSubmit={handleTokenSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Enter another pilot token..."
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors"
          >
            Switch
          </button>
        </form>
      </div>

      {tokenError && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tokenError}</span>
        </div>
      )}

      {/* 2-Column Grid: Left: Personal Status & Connected Device; Right: Check-in Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: 5 cols */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Today's Personal Recovery Status */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Today's Readiness Index
              </span>
              <span className="text-[11px] font-mono text-slate-500">{TODAY}</span>
            </div>

            <div className="flex items-center gap-5 p-4 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 ${
                recovery.index !== null
                  ? recovery.index >= 67
                    ? 'border-emerald-500 text-emerald-400'
                    : recovery.index >= 40
                    ? 'border-amber-500 text-amber-400'
                    : 'border-rose-500 text-rose-400'
                  : 'border-slate-700 text-slate-500'
              }`}>
                <span className="text-2xl font-extrabold tabular-nums">{recovery.index ?? '--'}</span>
                <span className="text-[9px] font-mono uppercase text-slate-400">Index</span>
              </div>

              <div className="space-y-1">
                <span className={`text-sm font-bold uppercase tracking-wide ${
                  recovery.status === 'ready' ? 'text-emerald-400' :
                  recovery.status === 'monitor' ? 'text-amber-400' : 'text-rose-400'
                }`}>
                  Status: {recovery.status}
                </span>
                <p className="text-xs text-slate-300 leading-snug">
                  {recovery.explanation}
                </p>
              </div>
            </div>

            {/* Coach Prescription Directives */}
            {currentAthlete.coach_notes && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 text-xs space-y-1">
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Coach Directive for Today:
                </span>
                <p className="text-slate-300 leading-relaxed italic">
                  "{currentAthlete.coach_notes}"
                </p>
              </div>
            )}

            {/* Connected Wearable Device Card */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{currentAthlete.device.provider}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-400">{currentAthlete.device.model}</span>
                </div>
                <span className="flex items-center gap-1 text-slate-300 font-mono text-[11px]">
                  <Battery className="w-3.5 h-3.5 text-emerald-400" />
                  {currentAthlete.device.battery}%
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span>Last Synced: {currentAthlete.device.last_sync.slice(11, 16)} UTC</span>
                <button
                  onClick={() => onSimulateSync(currentAthlete.id)}
                  className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sync Wearable Now</span>
                </button>
              </div>
            </div>

          </div>

          {/* GRANULAR CONSENT & PRIVACY MANAGER */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Privacy & Sharing Consent</h3>
              </div>
              {consentSaved && (
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Updated
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              You own your biometric telemetry. Opting out masks raw data from coaching staff.
              Hidden signals are excluded from recovery calculations and <strong>never</strong> lower your data confidence score.
            </p>

            <div className="space-y-2.5 pt-1">
              <ConsentToggle
                label="Heart Rate Variability (HRV)"
                description="Allows coaches to see nocturnal rMSSD trends"
                icon={<Activity className="w-4 h-4 text-emerald-400" />}
                checked={consent.share_hrv}
                onChange={() => handleToggleConsent('share_hrv')}
              />

              <ConsentToggle
                label="Resting Heart Rate"
                description="Allows coaches to see daily baseline pulse shifts"
                icon={<Heart className="w-4 h-4 text-cyan-400" />}
                checked={consent.share_resting_hr}
                onChange={() => handleToggleConsent('share_resting_hr')}
              />

              <ConsentToggle
                label="Sleep Duration & Stages"
                description="Shares total minutes asleep and sleep quality"
                icon={<Moon className="w-4 h-4 text-indigo-400" />}
                checked={consent.share_sleep}
                onChange={() => handleToggleConsent('share_sleep')}
              />

              <ConsentToggle
                label="Training Load & Strain"
                description="Shares acute 3-day load vs chronic 28-day baseline"
                icon={<Zap className="w-4 h-4 text-amber-400" />}
                checked={consent.share_load}
                onChange={() => handleToggleConsent('share_load')}
              />

              <ConsentToggle
                label="Subjective Morning Check-in"
                description="Shares soreness, fatigue ratings, and notes"
                icon={<UserCheck className="w-4 h-4 text-purple-400" />}
                checked={consent.share_checkin}
                onChange={() => handleToggleConsent('share_checkin')}
              />
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: 7 cols - MORNING CHECK-IN */}
        <div className="lg:col-span-7">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-lg">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-white">Daily Morning Readiness Check-in</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Takes 60 seconds. Provides essential subjective context to pair with wearable telemetry.
                </p>
              </div>
              <span className="text-xs font-mono px-2 py-1 bg-slate-800 text-slate-300 rounded border border-slate-700">
                {TODAY}
              </span>
            </div>

            <form onSubmit={handleCheckinSubmit} className="space-y-5">
              
              {/* Soreness Slider */}
              <div className="space-y-1.5 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">Muscle Soreness</span>
                  <span className={`font-mono font-bold ${soreness >= 4 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    Level {soreness} / 5
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={soreness}
                  onChange={(e) => setSoreness(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>1 · Fully Fresh</span>
                  <span>3 · Moderate Stiffness</span>
                  <span>5 · Extreme Soreness</span>
                </div>
              </div>

              {/* Fatigue Slider */}
              <div className="space-y-1.5 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">Perceived Energy & Fatigue</span>
                  <span className={`font-mono font-bold ${fatigue >= 4 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    Level {fatigue} / 5
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={fatigue}
                  onChange={(e) => setFatigue(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>1 · Energized / High</span>
                  <span>3 · Typical</span>
                  <span>5 · Exhausted</span>
                </div>
              </div>

              {/* Sleep Quality Slider */}
              <div className="space-y-1.5 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">Subjective Sleep Restorativeness</span>
                  <span className={`font-mono font-bold ${sleepQuality <= 2 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    Level {sleepQuality} / 5
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={sleepQuality}
                  onChange={(e) => setSleepQuality(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>1 · Fragmented / Restless</span>
                  <span>3 · Standard</span>
                  <span>5 · Deep & Restored</span>
                </div>
              </div>

              {/* Stress Level */}
              <div className="space-y-1.5 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">Life & Mental Stress</span>
                  <span className={`font-mono font-bold ${stress >= 4 ? 'text-rose-400' : 'text-slate-300'}`}>
                    Level {stress} / 5
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={stress}
                  onChange={(e) => setStress(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>1 · Calm / Centered</span>
                  <span>3 · Moderate</span>
                  <span>5 · High Pressure</span>
                </div>
              </div>

              {/* Pain & Injury Areas Selector */}
              <div className="space-y-2 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                <label className="text-xs font-semibold text-slate-200 block">
                  Report Acute Pain / Injury Areas (Tap all that apply):
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PAIN_OPTIONS.map((area) => {
                    const isSelected = painAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => handlePainToggle(area)}
                        className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                          isSelected
                            ? area === 'None'
                              ? 'bg-emerald-500 text-slate-950 font-bold'
                              : 'bg-rose-500 text-white font-bold'
                            : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-700'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-200 block">
                  Athlete Notes & Context for Coaching Staff
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Traveled late last night, left hamstring tight during warmups..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Submit CTA */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-400">
                  Protected under your squad consent settings.
                </span>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-colors shadow-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>{checkinSaved ? 'Check-in Saved!' : 'Submit Morning Check-in'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>

      </div>

    </div>
  );
};

interface ConsentToggleProps {
  label: string;
  description: string;
  icon: React.ReactNode;
  checked: boolean;
  onChange: () => void;
}

const ConsentToggle: React.FC<ConsentToggleProps> = ({
  label,
  description,
  icon,
  checked,
  onChange,
}) => {
  return (
    <div
      onClick={onChange}
      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
        checked
          ? 'bg-slate-950/80 border-slate-700'
          : 'bg-slate-950/40 border-slate-800 opacity-60'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
          {icon}
        </div>
        <div>
          <div className="text-xs font-semibold text-white flex items-center gap-1.5">
            <span>{label}</span>
            {!checked && (
              <span className="text-[10px] font-mono text-amber-400">(Private)</span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">{description}</div>
        </div>
      </div>

      <div
        className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
          checked ? 'bg-emerald-500' : 'bg-slate-700'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </div>
  );
};
