"""Obligation scoring model.

Weighted formula: urgency + penalty_risk + operational_importance + flexibility
"""

import math
from datetime import date

# ── Urgency time-decay ──────────────────────────────────────────────────────
# Urgency decays smoothly from 100 (overdue/due-today) toward a floor as the due
# date moves further out: urgency = floor + (100 - floor) * exp(-rate * days).
# Exponential (rather than a step ladder) keeps the curve monotonic and free of
# cliffs, and exposes a single tunable knob (the decay rate).
URGENCY_FLOOR = 30          # minimum urgency for far-future bills
URGENCY_DECAY_RATE = 0.155  # per-day decay; ~74 at 3d, ~54 at 7d, ~38 at 14d

# ── Obligation-score weights ────────────────────────────────────────────────
# Weighted average of four 0..100 axes. The weights MUST sum to 1.0 so the
# resulting score is itself bounded in 0..100 (which the priority cutoffs below
# rely on). Tune these to change how much each axis influences prioritization.
W_URGENCY = 0.30                 # how soon it's due (time pressure)
W_PENALTY_RISK = 0.25            # cost of paying late (fees, legal, cutoff)
W_OPERATIONAL_IMPORTANCE = 0.30  # does the kitchen stop without it
W_FLEXIBILITY = 0.15            # how negotiable/deferrable it is (inverted below)

# ── Priority label cutoffs on the 0..100 obligation score ───────────────────
PRIORITY_HIGH_MIN = 80
PRIORITY_MEDIUM_MIN = 50

# Category defaults applied when user doesn't specify scores
CATEGORY_DEFAULTS = {
    "vendor": {"penalty_risk": 70, "operational_importance": 90, "flexibility": 15},
    "salary": {"penalty_risk": 80, "operational_importance": 85, "flexibility": 5},
    "rent": {"penalty_risk": 90, "operational_importance": 70, "flexibility": 5},
    "emi": {"penalty_risk": 95, "operational_importance": 50, "flexibility": 0},
    "utility": {"penalty_risk": 30, "operational_importance": 30, "flexibility": 60},
    "subscription": {"penalty_risk": 10, "operational_importance": 15, "flexibility": 90},
}


def compute_urgency(due_date: date) -> int:
    """Urgency score (0..100) as a smooth exponential decay of days-until-due.

    Overdue or due today → 100 (maximum). Further-out bills decay toward
    URGENCY_FLOOR. Monotonic and cliff-free, unlike a step ladder.
    """
    days_until_due = (due_date - date.today()).days

    if days_until_due <= 0:
        return 100  # overdue or due today → maximum urgency

    urgency = URGENCY_FLOOR + (100 - URGENCY_FLOOR) * math.exp(
        -URGENCY_DECAY_RATE * days_until_due
    )
    return round(urgency)


def score_payable(payable) -> dict:
    """
    Score a single payable and return obligation_score, priority_label, urgency,
    and the full factors breakdown.

    Args:
        payable: Payable ORM object

    Returns:
        dict with keys: obligation_score, priority_label, urgency, factors
    """
    urgency = compute_urgency(payable.due_date)

    # Use stored values; they are either user-provided or category defaults
    penalty_risk = payable.penalty_risk
    operational_importance = payable.operational_importance
    flexibility = payable.flexibility

    # Flexibility is inverted: a highly flexible (easy-to-defer) bill should
    # LOWER the score, so we feed in (100 - flexibility).
    obligation_score = (
        (W_URGENCY * urgency)
        + (W_PENALTY_RISK * penalty_risk)
        + (W_OPERATIONAL_IMPORTANCE * operational_importance)
        + (W_FLEXIBILITY * (100 - flexibility))
    )
    obligation_score = round(obligation_score, 1)

    # Priority label
    if obligation_score >= PRIORITY_HIGH_MIN:
        priority_label = "High"
    elif obligation_score >= PRIORITY_MEDIUM_MIN:
        priority_label = "Medium"
    else:
        priority_label = "Low"

    return {
        "obligation_score": obligation_score,
        "priority_label": priority_label,
        "urgency": urgency,
        "factors": {
            "urgency": urgency,
            "penalty_risk": penalty_risk,
            "operational_importance": operational_importance,
            "flexibility": flexibility,
        },
    }


def apply_category_defaults(category: str) -> dict:
    """Return default scoring values for a category."""
    return CATEGORY_DEFAULTS.get(
        category,
        {"penalty_risk": 50, "operational_importance": 50, "flexibility": 50},
    )
