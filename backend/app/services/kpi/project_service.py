from decimal import Decimal
from typing import Iterable


def project_metrics(
    projects: Iterable[tuple[str, Decimal | None, Decimal | None]],
) -> dict[str, int | Decimal | None]:
    rows = list(projects)
    if not rows:
        return {"critical": None, "watchlist": None, "exposure": None}

    exposure = None
    if all(budget is not None and actual is not None for _, budget, actual in rows):
        exposure = sum(
            (max(budget - actual, Decimal(0)) for _, budget, actual in rows),
            Decimal(0),
        )

    return {
        "critical": sum(status.lower() == "critical" for status, _, _ in rows),
        "watchlist": sum(status.lower() == "watchlist" for status, _, _ in rows),
        "exposure": exposure,
    }