"""Unit tests for the decision engine (score → sort → simulate → recommend)."""

from services.decision_engine import generate_recommendations
from tests.conftest import make_payable, make_receivable


def _by_name(actions):
    return {a["name"]: a for a in actions}


def test_actions_sorted_by_obligation_score_desc():
    payables = [
        make_payable(id=1, name="Low", due_in_days=20, penalty_risk=10,
                     operational_importance=10, flexibility=90),
        make_payable(id=2, name="High", due_in_days=0, penalty_risk=90,
                     operational_importance=90, flexibility=0),
    ]
    actions = generate_recommendations(payables, [], [], current_cash=100_000, daily_burn=0)
    payable_actions = [a for a in actions if a["category"] != "receivable"]
    scores = [a["obligation_score"] for a in payable_actions]
    assert scores == sorted(scores, reverse=True)


def test_affordable_bill_with_healthy_runway_is_action_needed():
    p = make_payable(amount=1000, due_in_days=2)
    actions = generate_recommendations([p], [], [], current_cash=100_000, daily_burn=100)
    assert actions[0]["recommendation"] == "action_needed"


def test_runway_protection_delays_affordable_bill():
    """A bill the owner CAN afford is still delayed if paying it would strand
    the business below the minimum safe runway."""
    p = make_payable(amount=950, due_in_days=1)
    # Cash barely covers it, and burn would push runway under the threshold.
    actions = generate_recommendations([p], [], [], current_cash=1000, daily_burn=500)
    assert actions[0]["recommendation"] == "delay"


def test_greedy_wallet_drains_in_priority_order():
    """The higher-priority bill is paid first; the second may be delayed once
    the simulated wallet is drained."""
    high = make_payable(id=1, name="Salary", amount=6000, due_in_days=3,
                        category="salary", penalty_risk=80, operational_importance=85,
                        flexibility=5)
    gas = make_payable(id=2, name="Gas", amount=3000, due_in_days=2)
    actions = _by_name(generate_recommendations([high, gas], [], [], 10000, 500))
    assert actions["Salary"]["recommendation"] == "action_needed"
    # After paying salary, paying gas too would collapse runway → delayed.
    assert actions["Gas"]["recommendation"] == "delay"


def test_flexible_trivial_bill_is_cancel_when_cash_short():
    # Can't afford it, low score, highly flexible + unimportant → cancel.
    p = make_payable(amount=5000, due_in_days=10, category="subscription",
                     penalty_risk=10, operational_importance=10, flexibility=90)
    actions = generate_recommendations([p], [], [], current_cash=100, daily_burn=0)
    assert actions[0]["recommendation"] == "cancel"


def test_overdue_receivable_becomes_followup_action():
    r = make_receivable(source="Sharma", amount=7000, expected_in_days=-2, status="overdue")
    actions = generate_recommendations([], [r], [], current_cash=1000, daily_burn=0)
    followups = [a for a in actions if a["recommendation"] == "follow_up"]
    assert len(followups) == 1
    assert "Sharma" in followups[0]["name"]


def test_reasoning_provider_is_used_when_injected():
    """Injected reasoning_provider overrides the template and receives the
    pre-decision runway (baseline_dtz) in its context."""
    captured = {}

    def provider(ctx):
        captured.update(ctx)
        return "INJECTED"

    p = make_payable(amount=1000, due_in_days=2)
    actions = generate_recommendations([p], [], [], 100_000, 100, reasoning_provider=provider)
    assert actions[0]["reasoning"] == "INJECTED"
    assert "dtz" in captured  # baseline runway surfaced to the provider
    assert "fallback_reasoning" in captured  # template still available as fallback


def test_no_provider_uses_deterministic_template():
    p = make_payable(amount=1000, due_in_days=2)
    actions = generate_recommendations([p], [], [], 100_000, 100)
    assert actions[0]["reasoning"] != "INJECTED"
    assert len(actions[0]["reasoning"]) > 0
