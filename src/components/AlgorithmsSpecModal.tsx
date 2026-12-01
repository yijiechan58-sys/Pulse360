import React, { useState } from 'react';
import { Cpu, Activity, Heart, Moon, Zap, Shield, CheckCircle, AlertTriangle } from 'lucide-react';
import { WEIGHTS, TARGET_SLEEP_MINUTES, READY_AT, MONITOR_AT, statusFor } from '../algorithms/recoveryIndex';

export const AlgorithmsSpecModal: React.FC = () => {
  // Interactive Simulator Sliders
  const [hrvToday, setHrvToday] = useState(74);
  const [hrvBaseline, setHrvBaseline] = useState(70);
  const [hrvSD] = useState(5.0);

  const [rhrToday, setRhrToday] = useState(46);
  const [rhrBaseline, setRhrBaseline] = useState(48);
  const [rhrSD] = useState(2.0);

  const [sleepHours, setSleepHours] = useState(7.8);
  const [loadRatio, setLoadRatio] = useState(1.1);

  // Consent Toggles
  const [consentHrv, setConsentHrv] = useState(true);
  const [consentRhr, setConsentRhr] = useState(true);
  const [consentSleep, setConsentSleep] = useState(true);
  const [consentLoad, setConsentLoad] = useState(true);

  // Calculations
  // 1. HRV
  const hrvZ = (hrvToday - hrvBaseline) / hrvSD;
  const hrvRawScore = Math.max(0, Math.min(100, 50 + 25 * hrvZ));

  // 2. RHR (lower is better, so z is reversed)
  const rhrZ = -((rhrToday - rhrBaseline) / rhrSD);
  const rhrRawScore = Math.max(0, Math.min(100, 50 + 25 * rhrZ));

  // 3. Sleep
  const sleepMinutes = sleepHours * 60;
  const sleepRatio = sleepMinutes / TARGET_SLEEP_MINUTES;
  const sleepRawScore = Math.max(0, Math.min(100, sleepRatio < 1 ? sleepRatio * 100 : 100 - (sleepRatio - 1) * 40));

  // 4. Load
  let loadRawScore = 100;
  if (loadRatio > 1.1) {
    loadRawScore = Math.max(0, Math.min(100, 100 - ((loadRatio - 1.1) / (1.5 - 1.1)) * 100));
  }

  // Active Components with Consent Masking applied
  const activeComponents: { name: string; score: number; weight: number }[] = [];
  if (consentHrv) activeComponents.push({ name: 'HRV', score: hrvRawScore, weight: WEIGHTS.hrv });
  if (consentRhr) activeComponents.push({ name: 'Resting HR', score: rhrRawScore, weight: WEIGHTS.resting_hr });
  if (consentSleep) activeComponents.push({ name: 'Sleep', score: sleepRawScore, weight: WEIGHTS.sleep });
  if (consentLoad) activeComponents.push({ name: 'Load', score: loadRawScore, weight: WEIGHTS.load });

  let computedIndex: number | null = null;
  let computedStatus: string = 'unavailable';
  let isGuardrailTriggered = false;

  if (activeComponents.length >= 2) {
    const totalWeight = activeComponents.reduce((acc, c) => acc + c.weight, 0);
    const weightedSum = activeComponents.reduce((acc, c) => acc + c.score * c.weight, 0);
    let index = Math.round(weightedSum / totalWeight);

    let status = statusFor(index);
    const weakest = activeComponents.reduce((min, c) => (c.score < min.score ? c : min), activeComponents[0]);
    if (weakest.score < 45 && status === 'ready') {
      status = 'monitor';
      index = Math.min(index, 64);
      isGuardrailTriggered = true;
    }

    computedIndex = index;
    computedStatus = status;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Algorithm Specification</span>
            <span>/</span>
            <span className="text-slate-200">recovery_index.py & data_confidence.py</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2">
            <span>Interactive Mathematics & Simulator</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Test how raw biometric z-scores, sleep penalty curves, acute:chronic load ratios, and consent masking interact in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30">
          <Cpu className="w-4 h-4" />
          <span>Pure Functions · Fixed Weights</span>
        </div>
      </div>

      {/* Simulator 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Sliders & Consent Controls */}
        <div className="lg:col-span-7 space-y-4">
          
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                1. Biometric Signal Inputs
              </span>
              <span className="text-[11px] text-slate-400">Adjust values to test edge cases</span>
            </div>

            {/* HRV Slider */}
            <div className={`p-3.5 rounded-xl border transition-colors ${
              consentHrv ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-950/30 border-slate-900 opacity-50'
            }`}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span className="font-semibold text-white">HRV (Today: {hrvToday} ms)</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentHrv}
                      onChange={(e) => setConsentHrv(e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>Consent</span>
                  </label>
                  <span className="text-xs font-bold font-mono text-emerald-400 tabular-nums">
                    Score: {Math.round(hrvRawScore)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="30"
                max="120"
                value={hrvToday}
                disabled={!consentHrv}
                onChange={(e) => setHrvToday(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>30 ms (Severely Depressed)</span>
                <span>Baseline: {hrvBaseline} ms (Z: {hrvZ.toFixed(2)})</span>
                <span>120 ms (Elevated)</span>
              </div>
            </div>

            {/* Resting HR Slider */}
            <div className={`p-3.5 rounded-xl border transition-colors ${
              consentRhr ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-950/30 border-slate-900 opacity-50'
            }`}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-white">Resting HR (Today: {rhrToday} bpm)</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentRhr}
                      onChange={(e) => setConsentRhr(e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>Consent</span>
                  </label>
                  <span className="text-xs font-bold font-mono text-cyan-400 tabular-nums">
                    Score: {Math.round(rhrRawScore)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="38"
                max="75"
                value={rhrToday}
                disabled={!consentRhr}
                onChange={(e) => setRhrToday(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>38 bpm (Athletic Low)</span>
                <span>Baseline: {rhrBaseline} bpm (Z: {rhrZ.toFixed(2)})</span>
                <span>75 bpm (Elevated Fatigue)</span>
              </div>
            </div>

            {/* Sleep Slider */}
            <div className={`p-3.5 rounded-xl border transition-colors ${
              consentSleep ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-950/30 border-slate-900 opacity-50'
            }`}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span className="font-semibold text-white">Sleep Duration ({sleepHours.toFixed(1)} hours)</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentSleep}
                      onChange={(e) => setConsentSleep(e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>Consent</span>
                  </label>
                  <span className="text-xs font-bold font-mono text-indigo-400 tabular-nums">
                    Score: {Math.round(sleepRawScore)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="3.0"
                max="10.0"
                step="0.1"
                value={sleepHours}
                disabled={!consentSleep}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>3.0h (Severe Deficit)</span>
                <span>Target: 8.0h (Fixed Target)</span>
                <span>10.0h (Extended)</span>
              </div>
            </div>

            {/* Load Ratio Slider */}
            <div className={`p-3.5 rounded-xl border transition-colors ${
              consentLoad ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-950/30 border-slate-900 opacity-50'
            }`}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-white">Acute:Chronic Load Ratio ({loadRatio.toFixed(2)}x)</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentLoad}
                      onChange={(e) => setConsentLoad(e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>Consent</span>
                  </label>
                  <span className="text-xs font-bold font-mono text-amber-400 tabular-nums">
                    Score: {Math.round(loadRawScore)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={loadRatio}
                disabled={!consentLoad}
                onChange={(e) => setLoadRatio(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>0.5x (Deload)</span>
                <span>1.1x (Safe Threshold)</span>
                <span>1.5x+ (Injury Risk Zone)</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Output & Guardrail Explainer */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <span className="text-xs font-bold text-white uppercase tracking-wider block border-b border-slate-800 pb-3">
              2. Real-Time Index Output
            </span>

            <div className="flex items-center gap-5 p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 ${
                computedIndex !== null
                  ? computedIndex >= 67
                    ? 'border-emerald-500 text-emerald-400'
                    : computedIndex >= 40
                    ? 'border-amber-500 text-amber-400'
                    : 'border-rose-500 text-rose-400'
                  : 'border-slate-700 text-slate-500'
              }`}>
                <span className="text-2xl font-extrabold tabular-nums">{computedIndex ?? '--'}</span>
                <span className="text-[9px] font-mono uppercase text-slate-400">Score</span>
              </div>

              <div className="space-y-1">
                <span className={`text-sm font-bold uppercase tracking-wider ${
                  computedStatus === 'ready' ? 'text-emerald-400' :
                  computedStatus === 'monitor' ? 'text-amber-400' :
                  computedStatus === 'recover' ? 'text-rose-400' : 'text-slate-500'
                }`}>
                  Status: {computedStatus}
                </span>
                <p className="text-xs text-slate-300">
                  Renormalised over {activeComponents.length} consented channels.
                </p>
              </div>
            </div>

            {/* Guardrail Callout */}
            {isGuardrailTriggered && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <span className="font-bold">Athlete Safety Guardrail Engaged:</span> One signal scored below 45 (severe acute deficit).
                  The status is locked to <strong>MONITOR</strong> and score capped at 64 so an athlete cannot read "Ready" when sleep or HRV is dangerously low.
                </div>
              </div>
            )}

            {/* Weights Redistribution Table */}
            <div className="space-y-2 text-xs">
              <span className="text-slate-400 font-semibold block text-[11px]">
                Weight Redistribution in Action:
              </span>
              <div className="space-y-1.5 font-mono text-[11px]">
                {activeComponents.map((c) => {
                  const total = activeComponents.reduce((acc, x) => acc + x.weight, 0);
                  const effectiveWeight = Math.round((c.weight / total) * 100);
                  return (
                    <div key={c.name} className="flex justify-between p-2 bg-slate-950/60 rounded-lg">
                      <span className="text-slate-300">{c.name}</span>
                      <span className="text-slate-400">Effective: <strong className="text-white">{effectiveWeight}%</strong></span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3 bg-slate-950/40 rounded-xl text-[11px] text-slate-400 leading-relaxed">
              <strong>Fixed Weights:</strong> HRV (35%), Sleep (30%), Resting HR (20%), Acute:Chronic Load (15%). Minimum 2 signals and 5+ baseline days required.
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
