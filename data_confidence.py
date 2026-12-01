"""Data confidence label for the coach layer.

Answers one question next to every recovery signal: can this number be trusted today?
Five simple, checkable rules produce High, Medium or Low plus a plain-language reason.
Thresholds live in ``ConfidenceThresholds`` so they can be tuned with real coaches.

Pure functions, no database or framework imports.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

try:
    from app.algorithms.recovery_index import DailyMetrics
except ModuleNotFoundError:
    from recovery_index import DailyMetrics

PASS, WARN, FAIL = "pass", "warn", "fail"


@dataclass(frozen=True)
class ConfidenceThresholds:
    max_sync_age_hours: float = 24.0
    stale_sync_hours: float = 72.0
    min_night_sleep_minutes: float = 300.0  # under this the device was likely not worn most of the night
    window_days: int = 7
    max_missing_nights_warn: int = 1
    max_missing_nights_fail: int = 3
    min_baseline_days: int = 7
    baseline_window_days: int = 14


@dataclass(frozen=True)
class Check:
    name: str
    status: str  # pass | warn | fail
    detail: str


@dataclass(frozen=True)
class ConfidenceResult:
    label: str  # High | Medium | Low
    reason: str
    checks: list[Check] = field(default_factory=list)


def _window(days: list[DailyMetrics], today: date, n: int) -> list[DailyMetrics]:
    start = today - timedelta(days=n - 1)
    return [d for d in days if start <= d.day <= today]


def _check_sync(last_sync: datetime | None, now: datetime, t: ConfidenceThresholds) -> Check:
    if last_sync is None:
        return Check("Sync recency", FAIL, "No sync recorded yet.")
    age_h = (now - last_sync).total_seconds() / 3600
    if age_h <= t.max_sync_age_hours:
        return Check("Sync recency", PASS, f"Last sync {age_h:.0f} h ago.")
    if age_h <= t.stale_sync_hours:
        return Check("Sync recency", WARN, f"Last sync {age_h / 24:.1f} days ago.")
    return Check("Sync recency", FAIL, f"No sync for {age_h / 24:.0f} days.")


def _check_wear(days: list[DailyMetrics], today: date, t: ConfidenceThresholds) -> Check:
    week = _window(days, today, t.window_days)
    by_day = {d.day: d for d in week}
    missing = 0
    short = 0
    for i in range(t.window_days):
        d = by_day.get(today - timedelta(days=i))
        if d is None or d.sleep_minutes is None:
            missing += 1
        elif d.sleep_minutes < t.min_night_sleep_minutes:
            short += 1
    bad = missing + short
    if bad <= 0:
        return Check("Wear time", PASS, "Device worn for most of every recent night.")
    detail = f"Sleep data missing or very short for {bad} of the last {t.window_days} nights."
    if bad <= t.max_missing_nights_warn:
        return Check("Wear time", WARN, detail)
    if bad <= t.max_missing_nights_fail:
        return Check("Wear time", WARN, detail)
    return Check("Wear time", FAIL, detail)


def _check_completeness(days: list[DailyMetrics], today: date) -> Check:
    d = next((x for x in days if x.day == today), None)
    if d is None:
        return Check("Completeness", FAIL, "No data for today.")
    missing = [
        label
        for label, value in (("sleep", d.sleep_minutes), ("heart rate", d.resting_hr), ("HRV", d.hrv))
        if value is None
    ]
    if not missing:
        return Check("Completeness", PASS, "Sleep, heart rate and HRV all present today.")
    status = FAIL if len(missing) >= 2 else WARN
    return Check("Completeness", status, f"Missing today: {', '.join(missing)}.")


def _check_history(days: list[DailyMetrics], today: date, t: ConfidenceThresholds) -> Check:
    window = _window(days, today - timedelta(days=1), t.baseline_window_days)
    have = sum(1 for d in window if d.hrv is not None and d.resting_hr is not None)
    if have >= t.min_baseline_days:
        return Check("History", PASS, f"{have} days of history for a personal baseline.")
    status = WARN if have >= 3 else FAIL
    return Check("History", status, f"Only {have} days of history, baseline needs {t.min_baseline_days}.")


def _check_source(days: list[DailyMetrics], today: date, t: ConfidenceThresholds) -> Check:
    providers = {d.provider for d in _window(days, today, t.window_days) if d.provider}
    if len(providers) <= 1:
        return Check("Source consistency", PASS, "Same device used across the week.")
    return Check("Source consistency", WARN, f"Data came from {len(providers)} devices this week.")


def assess_confidence(
    days: list[DailyMetrics],
    today: date,
    last_sync: datetime | None,
    now: datetime,
    thresholds: ConfidenceThresholds | None = None,
) -> ConfidenceResult:
    t = thresholds or ConfidenceThresholds()
    checks = [
        _check_sync(last_sync, now, t),
        _check_wear(days, today, t),
        _check_completeness(days, today),
        _check_history(days, today, t),
        _check_source(days, today, t),
    ]
    fails = [c for c in checks if c.status == FAIL]
    warns = [c for c in checks if c.status == WARN]

    if fails:
        label = "Low"
    elif len(warns) >= 2:
        label = "Medium"
    elif warns:
        label = "Medium" if warns[0].name != "Source consistency" else "High"
    else:
        label = "High"

    flagged = fails or warns
    reason = flagged[0].detail if flagged else "All data checks passed."
    return ConfidenceResult(label, reason, checks)
