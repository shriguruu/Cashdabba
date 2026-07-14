"""Unit tests for the days-to-zero forward cash simulation.

Includes explicit regression tests for the two correctness bugs fixed in
Phase 1a: truncated projections on the zero-crossing, and overdue payables
being silently dropped.
"""

from services.days_to_zero import calculate_days_to_zero, HORIZON_DAYS
from tests.conftest import make_payable, make_receivable


def test_healthy_business_never_hits_zero():
    dtz, projections, zero_date = calculate_days_to_zero(
        current_cash=100_000, payables=[], receivables=[], daily_burn=100
    )
    assert dtz == HORIZON_DAYS
    assert zero_date is None
    assert len(projections) == HORIZON_DAYS + 1


def test_daily_burn_drains_runway():
    # 1000 cash, 100/day burn applied from day 0 → balance is 0 at day_offset 9
    # (1000 - 100*10 = 0 on the 10th simulated day).
    dtz, _, zero_date = calculate_days_to_zero(1000, [], [], daily_burn=100)
    assert dtz == 9
    assert zero_date is not None


def test_receivable_is_confidence_weighted():
    # A 50%-confidence ₹1000 receivable should contribute ₹500 of expected inflow.
    r = make_receivable(amount=1000, expected_in_days=1, confidence=0.5)
    _, projections, _ = calculate_days_to_zero(0, [], [r], daily_burn=0)
    assert projections[1]["inflows"] == 500.0


# ── Regression: overdue payables must not vanish (Phase 1a) ──────────────────

def test_overdue_payable_folded_into_day_zero():
    overdue = make_payable(amount=800, due_in_days=-5)  # due 5 days ago, unpaid
    _, projections, _ = calculate_days_to_zero(1000, [overdue], [], daily_burn=100)
    # Day 0 outflow = daily burn (100) + the overdue bill (800).
    assert projections[0]["outflows"] == 900.0


def test_paid_payable_is_ignored():
    paid = make_payable(amount=800, due_in_days=0, status="paid")
    _, projections, _ = calculate_days_to_zero(1000, [paid], [], daily_burn=100)
    assert projections[0]["outflows"] == 100.0  # only the burn, bill excluded


# ── Regression: projections must not truncate on zero-crossing (Phase 1a) ────

def test_projections_are_complete_even_after_crossing():
    payable = make_payable(amount=1000, due_in_days=3)
    dtz, projections, zero_date = calculate_days_to_zero(500, [payable], [], daily_burn=0)
    assert dtz == 3  # 500 - 1000 on day 3 → negative
    assert len(projections) == HORIZON_DAYS + 1  # NOT truncated at day 3


def test_recovery_after_crossing_is_modelled():
    # Cross zero on day 3, then a big receivable lands on day 6 — the balance
    # must recover in the projection (pre-fix, the sim stopped at day 3).
    payable = make_payable(amount=1000, due_in_days=3)
    receivable = make_receivable(amount=5000, expected_in_days=6, confidence=1.0)
    dtz, projections, _ = calculate_days_to_zero(500, [payable], [receivable], daily_burn=0)
    assert dtz == 3  # first crossing still recorded
    assert projections[6]["projected_balance"] > 0  # recovered by day 6
