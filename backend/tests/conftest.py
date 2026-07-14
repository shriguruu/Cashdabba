"""Shared test fixtures/helpers for the service-engine unit tests.

The engine functions only read plain attributes off their inputs, so lightweight
`SimpleNamespace` stand-ins are used instead of real SQLAlchemy ORM rows — this
keeps the tests fast, pure, and database-free.
"""

from datetime import date, timedelta
from types import SimpleNamespace

TODAY = date.today()


def make_payable(
    id=1,
    name="Bill",
    amount=1000.0,
    due_in_days=3,
    category="vendor",
    penalty_risk=70,
    operational_importance=90,
    flexibility=15,
    status="pending",
):
    """Build a fake Payable with a due date relative to today."""
    return SimpleNamespace(
        id=id,
        name=name,
        amount=amount,
        due_date=TODAY + timedelta(days=due_in_days),
        category=category,
        penalty_risk=penalty_risk,
        operational_importance=operational_importance,
        flexibility=flexibility,
        status=status,
    )


def make_receivable(
    id=1,
    source="Customer",
    amount=1000.0,
    expected_in_days=3,
    confidence=0.8,
    status="pending",
):
    """Build a fake Receivable with an expected date relative to today."""
    return SimpleNamespace(
        id=id,
        source=source,
        amount=amount,
        expected_date=TODAY + timedelta(days=expected_in_days),
        confidence=confidence,
        status=status,
    )
