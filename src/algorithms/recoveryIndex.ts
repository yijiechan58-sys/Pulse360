/**
 * Transparent Recovery Index Algorithm
 * Direct TypeScript implementation of the verified recovery_index.py engine.
 * 
 * Compares raw signals (HRV, Sleep, Resting HR, Training Load) against the
 * athlete's own 28-day baseline with fixed weights.
 */

import { AthleteConsent, ComponentBreakdown, DailyMetrics, RecoveryResult, RecoveryStatus } from '../types';

export const WEIGHTS: Record<'hrv' | 'sleep' | 'resting_hr' | 'load', number> = {
  hrv: 0.35,
  sleep: 0.30,
  resting_hr: 0.20,
  load: 0.15,
};

export const BASELINE_DAYS = 28;
export const MIN_BASELINE_DAYS = 5;
export const MIN_COMPONENTS = 2;
export const TARGET_SLEEP_MINUTES = 480; // 8 hours

export const MIN_SD: Record<'hrv' | 'resting_hr', number> = {
  hrv: 4.0,
  resting_hr: 1.5,
};

export const LOAD_RATIO_SAFE = 1.1;
export const LOAD_RATIO_HIGH = 1.5;

export const READY_AT = 67;
export const MONITOR_AT = 40;

function clamp(value: number, low = 0.0, high = 100.0): number {
  return Math.max(low, Math.min(high, value));
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function populationStandardDeviation(values: number[]): number {
  if (values.length <= 1) return 0;
  const avg = mean(values);
  const variance = values.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / values.length;
  return Math.sqrt(variance);
}

function getBaseline(values: number[], key: 'hrv' | 'resting_hr'): [number, number] | null {
  if (values.length < MIN_BASELINE_DAYS) return null;
  const avg = mean(values);
  const sd = Math.max(populationStandardDeviation(values), MIN_SD[key] ?? 0.0);
  return [avg, sd];
}

function zScoreComponent(
  name: 'hrv' | 'resting_hr',
  today: number,
  history: number[],
  higherIsBetter: boolean
): ComponentBreakdown | null {
  const baseline = getBaseline(history, name);
  if (!baseline) return null;

  const [avg, sd] = baseline;
  let z = (today - avg) / sd;
  if (!higherIsBetter) {
    z = -z;
  }

  const score = clamp(50 + 25 * z);
  const direction = today >= avg ? 'above' : 'below';
  const unit = name === 'hrv' ? 'ms' : 'bpm';
  const label = name === 'hrv' ? 'HRV' : 'Resting HR';
  const detail = `${label} ${Math.round(today)} ${unit}, ${Math.round(Math.abs(today - avg))} ${unit} ${direction} your ${history.length}-day baseline (${Math.round(avg)} ${unit}).`;

  return {
    name,
    label,
    score: Math.round(score * 10) / 10,
    detail,
    weight: WEIGHTS[name],
    todayValue: today,
    baselineMean: avg,
    unit,
    isShared: true,
  };
}

function sleepComponent(todayMinutes: number): ComponentBreakdown {
  const ratio = todayMinutes / TARGET_SLEEP_MINUTES;
  const score = clamp(ratio < 1 ? ratio * 100 : 100 - (ratio - 1) * 40);
  const hours = (todayMinutes / 60).toFixed(1);
  const targetHours = (TARGET_SLEEP_MINUTES / 60).toFixed(0);
  const detail = `Slept ${hours}h against the ${targetHours}h athletic recovery target.`;

  return {
    name: 'sleep',
    label: 'Sleep Duration',
    score: Math.round(score * 10) / 10,
    detail,
    weight: WEIGHTS.sleep,
    todayValue: todayMinutes,
    baselineMean: TARGET_SLEEP_MINUTES,
    unit: 'min',
    isShared: true,
  };
}

function loadComponent(recentLoad: number[], historyLoad: number[]): ComponentBreakdown | null {
  if (historyLoad.length < MIN_BASELINE_DAYS || recentLoad.length === 0) return null;
  const chronic = mean(historyLoad);
  if (chronic <= 0) return null;

  const acute = mean(recentLoad);
  const ratio = acute / chronic;

  let score = 100.0;
  if (ratio > LOAD_RATIO_SAFE) {
    score = clamp(100 - ((ratio - LOAD_RATIO_SAFE) / (LOAD_RATIO_HIGH - LOAD_RATIO_SAFE)) * 100);
  }

  const detail = `Last 3 days acute training load averaged ${ratio.toFixed(1)}x your 28-day chronic baseline.`;

  return {
    name: 'load',
    label: 'Training Strain',
    score: Math.round(score * 10) / 10,
    detail,
    weight: WEIGHTS.load,
    todayValue: acute,
    baselineMean: chronic,
    unit: 'min',
    isShared: true,
  };
}

export function statusFor(index: number): RecoveryStatus {
  if (index >= READY_AT) return 'ready';
  if (index >= MONITOR_AT) return 'monitor';
  return 'recover';
}

/**
 * Computes transparent recovery index for a given date.
 * If consent is specified, metrics the athlete chose NOT to share are withheld
 * from calculations entirely and marked as not shared.
 */
export function computeRecovery(
  days: DailyMetrics[],
  todayStr: string,
  consent?: AthleteConsent
): RecoveryResult {
  const current = days.find((d) => d.day === todayStr);
  const prior = days
    .filter((d) => d.day < todayStr)
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-BASELINE_DAYS);

  if (!current) {
    return {
      index: null,
      status: 'unavailable',
      components: [],
      explanation: 'No biometric data synced for today yet.',
      rawSignalCount: 0,
    };
  }

  const getHistory = (key: keyof DailyMetrics): number[] => {
    return prior.map((d) => d[key] as number | null | undefined).filter((v): v is number => typeof v === 'number');
  };

  const components: ComponentBreakdown[] = [];

  // 1. HRV
  const canShareHRV = consent ? consent.share_hrv : true;
  if (canShareHRV) {
    if (typeof current.hrv === 'number') {
      const comp = zScoreComponent('hrv', current.hrv, getHistory('hrv'), true);
      if (comp) components.push(comp);
    }
  }

  // 2. Resting HR
  const canShareRHR = consent ? consent.share_resting_hr : true;
  if (canShareRHR) {
    if (typeof current.resting_hr === 'number') {
      const comp = zScoreComponent('resting_hr', current.resting_hr, getHistory('resting_hr'), false);
      if (comp) components.push(comp);
    }
  }

  // 3. Sleep
  const canShareSleep = consent ? consent.share_sleep : true;
  if (canShareSleep) {
    if (typeof current.sleep_minutes === 'number') {
      components.push(sleepComponent(current.sleep_minutes));
    }
  }

  // 4. Training Load
  const canShareLoad = consent ? consent.share_load : true;
  if (canShareLoad) {
    const recentLoad = prior.slice(-3).map((d) => d.load_minutes).filter((v): v is number => typeof v === 'number');
    const comp = loadComponent(recentLoad, getHistory('load_minutes'));
    if (comp) components.push(comp);
  }

  if (components.length < MIN_COMPONENTS) {
    const withheldCount = consent
      ? [!consent.share_hrv, !consent.share_resting_hr, !consent.share_sleep, !consent.share_load].filter(Boolean).length
      : 0;

    const explanation = withheldCount > 0
      ? `Insufficient signals to score recovery (${components.length} active). Athlete privacy withheld ${withheldCount} metrics.`
      : `Needs at least 2 active biometric signals and 5+ days of baseline history to compute index.`;

    return {
      index: null,
      status: 'unavailable',
      components,
      explanation,
      rawSignalCount: components.length,
    };
  }

  // Renormalize weights across active components
  const totalWeight = components.reduce((acc, c) => acc + c.weight, 0);
  const weightedSum = components.reduce((acc, c) => acc + c.score * c.weight, 0);
  let index = Math.round(weightedSum / totalWeight);

  // Critical Athlete Guardrail: If any signal is severely low (e.g., severe sleep deprivation < 5h / score < 45),
  // cap status at 'monitor' or 'recover' so athlete is never falsely marked 'ready'
  const weakest = components.reduce((min, c) => (c.score < min.score ? c : min), components[0]);
  let status = statusFor(index);

  if (weakest.score < 45 && status === 'ready') {
    status = 'monitor';
    index = Math.min(index, 64);
  }

  const explanation = `Recovery Index ${index}/100 (${status.toUpperCase()}). Evaluated from ${components.length} personalized signals vs 28-day baseline. Weakest driver: ${weakest.detail}`;

  return {
    index,
    status,
    components,
    explanation,
    rawSignalCount: components.length,
    weakestSignal: weakest,
  };
}
