from datetime import datetime


def is_sla_violated(sla_due_at: datetime | None, closed_at: datetime | None, now: datetime) -> bool | None:
    if sla_due_at is None:
        return None
    return (closed_at or now) > sla_due_at


def mttr_hours(opened_at: datetime, closed_at: datetime | None) -> float | None:
    return None if closed_at is None else (closed_at - opened_at).total_seconds() / 3600
