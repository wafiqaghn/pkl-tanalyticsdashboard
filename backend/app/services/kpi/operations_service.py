from decimal import Decimal


def productivity(completed_work: int | None, technician_count: int | None) -> Decimal | None:
    if completed_work is None or technician_count in (None, 0):
        return None
    return Decimal(completed_work) / Decimal(technician_count) * Decimal("100")
