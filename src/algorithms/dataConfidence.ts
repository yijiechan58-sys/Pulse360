/**
 * Data Confidence Label Engine
 * Direct TypeScript implementation of the verified data_confidence.py engine.
 * 
 * Evaluates five checkable rules: Sync Recency, Wear Time, Completeness,
 * Baseline History, and Source Consistency.
 */

import { AthleteConsent, CheckStatus, ConfidenceCheck, ConfidenceResult, ConfidenceStatus, DailyMetrics } from '../types';

export interface ConfidenceThresholds {
  maxSyncAgeHours: number; // default 24.0
  staleSyncHours: number; // default 72.0
  minNightSleepMinutes: number; // default 300.0 (5h)
  windowDays: number; // default 7
  maxMissingNightsWarn: number; // default 1
  maxMissingNightsFail: number; // default 3
  minBaselineDays: number; // default 7
  baselineWindowDays: number; // default 14
}

export const DEFAULT_THRESHOLDS: ConfidenceThresholds = {
  maxSyncAgeHours: 24.0,
  staleSyncHours: 72.0,
  minNightSleepMinutes: 300.0,
  windowDays: 7,
  maxMissingNightsWarn: 1,
  maxMissingNightsFail: 3,
  minBaselineDays: 7,
  baselineWindowDays: 14,
};

function parseDate(dStr: string): Date {
  return new Date(`${dStr}T00:00:00Z`);
}

function addDays(dStr: string, days: number): string {
  const d = parseDate(dStr);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

function getWindow(days: DailyMetrics[], todayStr: string, n: number): DailyMetrics[] {
  const startStr = addDays(todayStr, -(n - 1));
  return days.filter((d) => d.day >= startStr && d.day <= todayStr);
}

function checkSync(
  lastSyncIso: string | null | undefined,
  nowIso: string,
  t: ConfidenceThresholds
): ConfidenceCheck {
  if (!lastSyncIso) {
    return {
      name: 'Sync recency',
      status: 'fail',
      detail: 'No sync recorded yet.',
    };
  }

  const lastSyncTime = new Date(lastSyncIso).getTime();
  const nowTime = new Date(nowIso).getTime();
  const ageHours = Math.max(0, (nowTime - lastSyncTime) / (1000 * 3600));

  if (ageHours <= t.maxSyncAgeHours) {
    const rounded = Math.round(ageHours * 10) / 10;
    const detail = rounded < 1 ? 'Last synced just minutes ago.' : `Last synced ${rounded.toFixed(0)}h ago.`;
    return { name: 'Sync recency', status: 'pass', detail };
  }

  if (ageHours <= t.staleSyncHours) {
    const days = (ageHours / 24).toFixed(1);
    return { name: 'Sync recency', status: 'warn', detail: `Last sync was ${days} days ago.` };
  }

  const days = Math.floor(ageHours / 24);
  return { name: 'Sync recency', status: 'fail', detail: `Stale telemetry: No sync for ${days} days.` };
}

function checkWear(
  days: DailyMetrics[],
  todayStr: string,
  t: ConfidenceThresholds
): ConfidenceCheck {
  const week = getWindow(days, todayStr, t.windowDays);
  const byDay = new Map<string, DailyMetrics>();
  week.forEach((d) => byDay.set(d.day, d));

  let missing = 0;
  let short = 0;

  for (let i = 0; i < t.windowDays; i++) {
    const checkDay = addDays(todayStr, -i);
    const d = byDay.get(checkDay);

    if (!d || d.sleep_minutes == null) {
      missing += 1;
    } else if (d.sleep_minutes < t.minNightSleepMinutes) {
      short += 1;
    }
  }

  const bad = missing + short;
  if (bad === 0) {
    return {
      name: 'Wear time',
      status: 'pass',
      detail: 'Device worn consistently across all recent nights (>5h per night).',
    };
  }

  const detail = `Sleep telemetry missing or under 5h for ${bad} of the last ${t.windowDays} nights.`;
  if (bad <= t.maxMissingNightsFail) {
    return { name: 'Wear time', status: 'warn', detail };
  }

  return { name: 'Wear time', status: 'fail', detail };
}

function checkCompleteness(
  days: DailyMetrics[],
  todayStr: string,
  consent?: AthleteConsent
): ConfidenceCheck {
  const today = days.find((d) => d.day === todayStr);
  if (!today) {
    return { name: 'Completeness', status: 'fail', detail: 'No wearable metrics received for today.' };
  }

  // If athlete has not consented to share a metric, it is NOT counted as missing data
  const missingLabels: string[] = [];
  
  if (consent ? consent.share_sleep : true) {
    if (today.sleep_minutes == null) missingLabels.push('Sleep duration');
  }
  if (consent ? consent.share_resting_hr : true) {
    if (today.resting_hr == null) missingLabels.push('Resting heart rate');
  }
  if (consent ? consent.share_hrv : true) {
    if (today.hrv == null) missingLabels.push('HRV');
  }

  if (missingLabels.length === 0) {
    return {
      name: 'Completeness',
      status: 'pass',
      detail: 'All consented biometric channels (Sleep, RHR, HRV) present for today.',
    };
  }

  const status: CheckStatus = missingLabels.length >= 2 ? 'fail' : 'warn';
  return {
    name: 'Completeness',
    status,
    detail: `Missing today: ${missingLabels.join(', ')}.`,
  };
}

function checkHistory(
  days: DailyMetrics[],
  todayStr: string,
  t: ConfidenceThresholds
): ConfidenceCheck {
  const yesterdayStr = addDays(todayStr, -1);
  const baselineWindow = getWindow(days, yesterdayStr, t.baselineWindowDays);

  const daysWithBiometrics = baselineWindow.filter(
    (d) => typeof d.hrv === 'number' && typeof d.resting_hr === 'number'
  ).length;

  if (daysWithBiometrics >= t.minBaselineDays) {
    return {
      name: 'History baseline',
      status: 'pass',
      detail: `${daysWithBiometrics} days of biometric history available for personal baseline.`,
    };
  }

  const status: CheckStatus = daysWithBiometrics >= 3 ? 'warn' : 'fail';
  return {
    name: 'History baseline',
    status,
    detail: `Only ${daysWithBiometrics} baseline days logged; standard model requires ${t.minBaselineDays}+ days.`,
  };
}

function checkSource(
  days: DailyMetrics[],
  todayStr: string,
  t: ConfidenceThresholds
): ConfidenceCheck {
  const week = getWindow(days, todayStr, t.windowDays);
  const providers = new Set<string>();
  week.forEach((d) => {
    if (d.provider) providers.add(d.provider);
  });

  if (providers.size <= 1) {
    const single = Array.from(providers)[0] || 'Primary wearable';
    return {
      name: 'Source consistency',
      status: 'pass',
      detail: `Stable signal source (${single}) maintained across the 7-day window.`,
    };
  }

  return {
    name: 'Source consistency',
    status: 'warn',
    detail: `Switched between ${providers.size} devices (${Array.from(providers).join(', ')}) this week. Different optical sensors may distort HRV baselines.`,
  };
}

/**
 * Assesses overall data confidence for coach decision making.
 */
export function assessConfidence(
  days: DailyMetrics[],
  todayStr: string,
  lastSyncIso: string | null | undefined,
  nowIso: string = new Date().toISOString(),
  thresholds: ConfidenceThresholds = DEFAULT_THRESHOLDS,
  consent?: AthleteConsent
): ConfidenceResult {
  const checks: ConfidenceCheck[] = [
    checkSync(lastSyncIso, nowIso, thresholds),
    checkWear(days, todayStr, thresholds),
    checkCompleteness(days, todayStr, consent),
    checkHistory(days, todayStr, thresholds),
    checkSource(days, todayStr, thresholds),
  ];

  const fails = checks.filter((c) => c.status === 'fail');
  const warns = checks.filter((c) => c.status === 'warn');

  let label: ConfidenceStatus = 'High';

  if (fails.length > 0) {
    label = 'Low';
  } else if (warns.length >= 2) {
    label = 'Medium';
  } else if (warns.length === 1) {
    // If only source consistency warned, still high or medium depending on significance
    label = warns[0].name === 'Source consistency' ? 'High' : 'Medium';
  } else {
    label = 'High';
  }

  const flagged = fails.length > 0 ? fails : warns;
  const reason = flagged.length > 0 ? flagged[0].detail : 'All 5 data confidence checks passed.';

  return {
    label,
    reason,
    checks,
  };
}
