"""Days-to-Zero calculation engine.

Day-by-day forward cash simulation over 30 days.
"""

from datetime import date, timedelta
from typing import Optional

# Forward simulation horizon. Runway is capped/reported at this many days when
# the balance never crosses zero within the window.
HORIZON_DAYS = 30


def calculate_days_to_zero(
    current_cash: float,
    payables: list,
    receivables: list,
    daily_burn: float,
) -> tuple[int, list[dict], Optional[date]]:
    """
    Simulate cash balance day-by-day for 30 days.

    Args:
        current_cash: bank_balance + petty_cash
        payables: list of Payable ORM objects (status != 'paid')
        receivables: list of Receivable ORM objects (status == 'pending')
        daily_burn: sum of active daily expenses

    Returns:
        (days_to_zero, projections_list, zero_date_or_none)
    """
    today = date.today()
    running_balance = current_cash
    projections = []
    zero_date = None
    days_to_zero = HORIZON_DAYS  # capped runway when balance never hits zero

    for day_offset in range(HORIZON_DAYS + 1):
        current_date = today + timedelta(days=day_offset)

        # Daily burn rate
        outflows = daily_burn

        # Payables hitting this day. Overdue bills (due before today) are still
        # owed, so fold them into day 0 rather than silently dropping them.
        for p in payables:
            if p.status == "paid":
                continue
            effective_due = max(p.due_date, today)
            if effective_due == current_date:
                outflows += p.amount

        # Receivables expected on this date (confidence-weighted expected value)
        inflows = 0.0
        for r in receivables:
            if r.expected_date == current_date and r.status == "pending":
                inflows += r.amount * r.confidence

        running_balance = running_balance - outflows + inflows

        projections.append(
            {
                "date": current_date,
                "projected_balance": round(running_balance, 2),
                "inflows": round(inflows, 2),
                "outflows": round(outflows, 2),
            }
        )

        # Record the first zero-crossing but keep simulating so the projection
        # series stays complete (all HORIZON_DAYS+1 points) and any post-crossing
        # recovery from later receivables is still modeled.
        if running_balance <= 0 and zero_date is None:
            zero_date = current_date
            days_to_zero = day_offset

    return days_to_zero, projections, zero_date
