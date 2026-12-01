"""Simple, transparent recovery index for the coach layer.

Built from raw signals only (resting HR, HRV, sleep duration, training load), never from a
vendor's own recovery or readiness score. Each signal is compared with the athlete's own
recent baseline, turned into a 0-100 component, then combined with fixed weights.

Pure functions, no database or framework imports, so the maths can be unit tested and
explained to coaches line by line.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from statistics import fmean, pstdev

# How much each signal counts. Weights are renormalised over the signals that are present.
WEIGHTS: dict[str, float] = {"hrv": 0.35, "sleep": 0.30, "resting_hr": 0.20, "load": 0.15}

BASELINE_DAYS = 28
MIN_BASELINE_DAYS = 5
MIN_COMPONENTS = 2
TARGET_SLEEP_MINUTES = 480
# Floor on the spread used for z-scores so a very stable athlete does not produce huge swings.
MIN_SD = {"hrv": 4.0, "resting_hr": 1.5}
# Acute (last 3 days) to chronic (baseline window) load ratio above which load starts to cost.
LOAD_RATIO_SAFE = 1.1
LOAD_RATIO_HIGH = 1.5

READY_AT = 67
MONITOR_AT = 40


@dataclass(frozen=True)
class DailyMetrics:
    """One athlete-day of standardised raw signals. None means not recorded."""

    day: date
    resting_hr: float | None = None
    hrv: float | None = None
    sleep_minutes: float | None = None
    load_minutes: float | None = None
    provider: str | None = None


@dataclass(frozen=True)
class Component:
    name: str
    score: float  # 0-100, higher is better recovered
    detail: str
    weight: float


@dataclass(frozen=True)
class RecoveryResult:
    index: int | None
    status: str  # ready | monitor | recover | unavailable
    components: list[Component] = field(default_factory=list)
    explanation: str = ""


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def _baseline(values: list[float], key: str) -> tuple[float, float] | None:
    if len(values) < MIN_BASELINE_DAYS:
        return None
    mean = fmean(values)
    sd = max(pstdev(values), MIN_SD.get(key, 0.0))
    return mean, sd


def _z_score_component(name: str, today: float, history: list[float], higher_is_better: bool) -> Component | None:
    baseline = _baseline(history, name)
    if baseline is None:
        return None
    mean, sd = baseline
    z = (today - mean) / sd
    if not higher_is_better:
        z = -z
    score = _clamp(50 + 25 * z)
    direction = "above" if today >= mean else "below"
    unit = "ms" if name == "hrv" else "bpm"
    label = "HRV" if name == "hrv" else "Resting HR"
    detail = f"{label} {today:.0f} {unit}, {abs(today - mean):.0f} {unit} {direction} your {len(history)}-day average of {mean:.0f}."
    return Component(name, round(score, 1), detail, WEIGHTS[name])


def _sleep_component(today: float, history: list[float]) -> Component:
    # Judged against a fixed target so a long run of short nights cannot hide itself.
    ratio = today / TARGET_SLEEP_MINUTES
    score = _clamp(ratio * 100 if ratio < 1 else 100 - (ratio - 1) * 40)
    detail = f"Slept {today / 60:.1f} h against a target of {TARGET_SLEEP_MINUTES / 60:.0f} h."
    return Component("sleep", round(score, 1), detail, WEIGHTS["sleep"])


def _load_component(recent: list[float], history: list[float]) -> Component | None:
    if len(history) < MIN_BASELINE_DAYS or not recent:
        return None
    chronic = fmean(history)
    if chronic <= 0:
        return None
    acute = fmean(recent)
    ratio = acute / chronic
    if ratio <= LOAD_RATIO_SAFE:
        score = 100.0
    else:
        score = _clamp(100 - (ratio - LOAD_RATIO_SAFE) / (LOAD_RATIO_HIGH - LOAD_RATIO_SAFE) * 100)
    detail = f"Last 3 days of training averaged {ratio:.1f}x your usual load."
    return Component("load", round(score, 1), detail, WEIGHTS["load"])


def status_for(index: int) -> str:
    if index >= READY_AT:
        return "ready"
    if index >= MONITOR_AT:
        return "monitor"
    return "recover"


def compute_recovery(days: list[DailyMetrics], today: date) -> RecoveryResult:
    """Score ``today`` against the athlete's prior days. ``days`` may include today."""
    current = next((d for d in days if d.day == today), None)
    prior = sorted((d for d in days if d.day < today), key=lambda d: d.day)[-BASELINE_DAYS:]
    if current is None:
        return RecoveryResult(None, "unavailable", [], "No data for today yet.")

    def history(attr: str) -> list[float]:
        return [v for d in prior if (v := getattr(d, attr)) is not None]

    components: list[Component] = []
    if current.hrv is not None and (c := _z_score_component("hrv", current.hrv, history("hrv"), True)):
        components.append(c)
    if current.resting_hr is not None and (
        c := _z_score_component("resting_hr", current.resting_hr, history("resting_hr"), False)
    ):
        components.append(c)
    if current.sleep_minutes is not None:
        components.append(_sleep_component(current.sleep_minutes, history("sleep_minutes")))
    recent_load = [v for d in prior[-3:] if (v := d.load_minutes) is not None]
    if c := _load_component(recent_load, history("load_minutes")):
        components.append(c)

    if len(components) < MIN_COMPONENTS:
        return RecoveryResult(
            None,
            "unavailable",
            components,
            "Not enough data to score recovery. Needs at least two signals and a few days of history.",
        )

    total_weight = sum(c.weight for c in components)
    index = round(sum(c.score * c.weight for c in components) / total_weight)
    status = status_for(index)
    weakest = min(components, key=lambda c: c.score)
    explanation = (
        f"Recovery {index}/100 ({status}). Built from {len(components)} signals, each compared with "
        f"your own recent baseline. Weakest signal: {weakest.detail}"
    )
    return RecoveryResult(index, status, components, explanation)
