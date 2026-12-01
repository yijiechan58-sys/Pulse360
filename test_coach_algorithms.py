from datetime import UTC, date, datetime, timedelta

from app.algorithms.data_confidence import assess_confidence
from app.algorithms.recovery_index import DailyMetrics, compute_recovery

TODAY = date(2026, 11, 11)
NOW = datetime(2026, 11, 11, 8, 0, tzinfo=UTC)


def make_days(n: int = 14, **overrides) -> list[DailyMetrics]:
    """n prior days plus today, all with the same steady values unless overridden for today."""
    base = {"resting_hr": 50.0, "hrv": 80.0, "sleep_minutes": 480.0, "load_minutes": 60.0, "provider": "garmin"}
    days = [DailyMetrics(day=TODAY - timedelta(days=i), **base) for i in range(n, 0, -1)]
    days.append(DailyMetrics(day=TODAY, **{**base, **overrides}))
    return days


class TestRecoveryIndex:
    def test_steady_athlete_is_ready(self) -> None:
        result = compute_recovery(make_days(), TODAY)
        assert result.index is not None
        assert result.index >= 67
        assert result.status == "ready"

    def test_poor_night_and_suppressed_hrv_lowers_status(self) -> None:
        days = make_days(hrv=55.0, resting_hr=58.0, sleep_minutes=300.0)
        result = compute_recovery(days, TODAY)
        assert result.index is not None
        assert result.status in {"monitor", "recover"}
        assert result.index < compute_recovery(make_days(), TODAY).index

    def test_spike_in_load_is_penalised(self) -> None:
        days = make_days()
        spiked = [d if d.day >= TODAY - timedelta(days=3) is False else d for d in days]
        spiked = [
            DailyMetrics(d.day, d.resting_hr, d.hrv, d.sleep_minutes, 120.0 if d.day < TODAY else d.load_minutes, d.provider)
            if d.day >= TODAY - timedelta(days=3)
            else d
            for d in days
        ]
        load = next(c for c in compute_recovery(spiked, TODAY).components if c.name == "load")
        assert load.score < 100

    def test_too_little_history_is_unavailable(self) -> None:
        result = compute_recovery(make_days(n=2), TODAY)
        assert result.index is None
        assert result.status == "unavailable"

    def test_missing_signals_are_skipped_not_zeroed(self) -> None:
        full = compute_recovery(make_days(), TODAY)
        partial = compute_recovery(make_days(hrv=None), TODAY)
        assert partial.index is not None
        assert {c.name for c in partial.components} == {"sleep", "resting_hr", "load"}
        assert abs(partial.index - full.index) < 15

    def test_no_row_for_today(self) -> None:
        assert compute_recovery(make_days()[:-1], TODAY).status == "unavailable"

    def test_explanation_names_weakest_signal(self) -> None:
        result = compute_recovery(make_days(sleep_minutes=240.0), TODAY)
        assert "Slept 4.0 h" in result.explanation


class TestDataConfidence:
    def test_clean_data_is_high(self) -> None:
        result = assess_confidence(make_days(), TODAY, NOW - timedelta(hours=3), NOW)
        assert result.label == "High"
        assert all(c.status == "pass" for c in result.checks)

    def test_stale_sync_is_low(self) -> None:
        result = assess_confidence(make_days(), TODAY, NOW - timedelta(days=5), NOW)
        assert result.label == "Low"
        assert "5 days" in result.reason

    def test_never_synced_is_low(self) -> None:
        assert assess_confidence(make_days(), TODAY, None, NOW).label == "Low"

    def test_missing_nights_reduce_confidence_with_reason(self) -> None:
        days = [
            DailyMetrics(d.day, d.resting_hr, d.hrv, None if d.day in {TODAY - timedelta(days=2), TODAY - timedelta(days=4)} else d.sleep_minutes, d.load_minutes, d.provider)
            for d in make_days()
        ]
        result = assess_confidence(days, TODAY, NOW - timedelta(hours=3), NOW)
        assert result.label == "Medium"
        assert result.reason == "Sleep data missing or very short for 2 of the last 7 nights."

    def test_two_missing_signals_today_is_low(self) -> None:
        result = assess_confidence(make_days(hrv=None, sleep_minutes=None), TODAY, NOW - timedelta(hours=2), NOW)
        assert result.label == "Low"

    def test_new_athlete_without_history_is_low(self) -> None:
        result = assess_confidence(make_days(n=1), TODAY, NOW - timedelta(hours=2), NOW)
        assert result.label == "Low"
        assert any(c.name == "History" and c.status == "fail" for c in result.checks)

    def test_device_switch_alone_stays_high(self) -> None:
        days = make_days()
        days[-1] = DailyMetrics(TODAY, 50.0, 80.0, 480.0, 60.0, "oura")
        result = assess_confidence(days, TODAY, NOW - timedelta(hours=3), NOW)
        assert result.label == "High"
        assert any(c.name == "Source consistency" and c.status == "warn" for c in result.checks)
