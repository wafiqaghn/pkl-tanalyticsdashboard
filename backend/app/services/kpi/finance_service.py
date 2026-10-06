from decimal import Decimal


def gross_profit(revenue: Decimal | None, cogs: Decimal | None) -> Decimal | None:
    if revenue is None or cogs is None:
        return None
    return revenue - cogs


def gross_margin(revenue: Decimal | None, cogs: Decimal | None) -> Decimal | None:
    if revenue is None or cogs is None or revenue == 0:
        return None
    return (revenue - cogs) / revenue * Decimal("100")
