"""Unit tests for the obligation scorer (per-bill priority scoring)."""

from datetime import date, timedelta

from services.obligation_scorer import (
    compute_urgency,
    score_payable,
    apply_category_defaults,
    URGENCY_FLOOR,
    PRIORITY_HIGH_MIN,
    PRIORITY_MEDIUM_MIN,
    W_URGENCY,
    W_PENALTY_RISK,
    W_OPERATIONAL_IMPORTANCE,
    W_FLEXIBILITY,
)
from tests.conftest import make_payable, TODAY


# ── compute_urgency ─────────────────────────────────────────────────────────

def test_overdue_is_max_urgency():
    assert compute_urgency(TODAY - timedelta(days=5)) == 100
    assert compute_urgency(TODAY) == 100  # due today also maxes out


def test_urgency_is_monotonic_non_increasing():
    vals = [compute_urgency(TODAY + timedelta(days=d)) for d in range(0, 31)]
    assert all(vals[i] >= vals[i + 1] for i in range(len(vals) - 1))


def test_urgency_stays_within_floor_and_ceiling():
    vals = [compute_urgency(TODAY + timedelta(days=d)) for d in range(0, 60)]
    assert min(vals) >= URGENCY_FLOOR
    assert max(vals) <= 100


def test_urgency_decays_with_distance():
    near = compute_urgency(TODAY + timedelta(days=2))
    far = compute_urgency(TODAY + timedelta(days=20))
    assert near > far


# ── score_payable ───────────────────────────────────────────────────────────

def test_score_matches_weighted_formula():
    """score_payable must equal the documented weighted-average of its axes,
    with flexibility inverted. Recomputed independently from the public
    constants so it also guards against silent weight/label drift."""
    p = make_payable(amount=3000, due_in_days=2, penalty_risk=70,
                     operational_importance=90, flexibility=15)
    u = compute_urgency(p.due_date)
    expected = round(
        W_URGENCY * u
        + W_PENALTY_RISK * 70
        + W_OPERATIONAL_IMPORTANCE * 90
        + W_FLEXIBILITY * (100 - 15),
        1,
    )
    result = score_payable(p)
    assert result["obligation_score"] == expected
    assert result["priority_label"] == "High"


def test_flexibility_is_inverted():
    """Higher flexibility must LOWER the score, all else equal."""
    rigid = make_payable(flexibility=0)
    flexible = make_payable(flexibility=100)
    assert score_payable(rigid)["obligation_score"] > score_payable(flexible)["obligation_score"]


def test_priority_labels_partition_by_thresholds():
    high = score_payable(make_payable(due_in_days=0, penalty_risk=100,
                                      operational_importance=100, flexibility=0))
    low = score_payable(make_payable(due_in_days=45, penalty_risk=0,
                                     operational_importance=0, flexibility=100))
    assert high["obligation_score"] >= PRIORITY_HIGH_MIN
    assert high["priority_label"] == "High"
    assert low["obligation_score"] < PRIORITY_MEDIUM_MIN
    assert low["priority_label"] == "Low"


def test_factors_breakdown_present():
    result = score_payable(make_payable())
    assert set(result["factors"]) >= {
        "urgency", "penalty_risk", "operational_importance", "flexibility"
    }


# ── apply_category_defaults ─────────────────────────────────────────────────

def test_known_category_defaults():
    emi = apply_category_defaults("emi")
    assert emi["penalty_risk"] == 95 and emi["flexibility"] == 0


def test_unknown_category_falls_back_to_neutral():
    unknown = apply_category_defaults("mystery")
    assert unknown == {"penalty_risk": 50, "operational_importance": 50, "flexibility": 50}
