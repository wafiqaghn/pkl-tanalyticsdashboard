from datetime import datetime, timedelta
from statistics import mean
from typing import Iterable


def is_sla_violated(sla_due_at: datetime | None, closed_at: datetime | None, now: datetime) -> bool | None:
    if sla_due_at is None:
        return None
    return (closed_at or now) > sla_due_at


def mttr_hours(opened_at: datetime, closed_at: datetime | None) -> float | None:
    return None if closed_at is None else (closed_at - opened_at).total_seconds() / 3600


def ticket_period_metrics(
    tickets: Iterable[tuple[datetime, datetime | None, int | None]],
    start: datetime,
    end_exclusive: datetime,
) -> dict[str, int | float | None]:
    rows = [ticket for ticket in tickets if ticket[0] < end_exclusive]
    in_period = [ticket for ticket in rows if ticket[0] >= start]
    active = [ticket for ticket in rows if ticket[1] is None or ticket[1] >= end_exclusive]
    sla_violations = 0
    sla_complete = True
    resolution_hours = []

    for opened_at, closed_at, sla_minutes in rows:
        if sla_minutes is None:
            sla_complete = False
        else:
            due_at = opened_at + timedelta(minutes=sla_minutes)
            assessment_at = min(closed_at, end_exclusive) if closed_at else end_exclusive
            if assessment_at > due_at:
                sla_violations += 1

        if closed_at is not None and start <= closed_at < end_exclusive:
            resolution_hours.append(mttr_hours(opened_at, closed_at))

    return {
        "opened": len(in_period),
        "active": len(active),
        "sla_violations": sla_violations if sla_complete else None,
        "mttr_hours": mean(resolution_hours) if resolution_hours else None,
    }
