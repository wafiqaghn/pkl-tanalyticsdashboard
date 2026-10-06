from datetime import datetime, timedelta, timezone
from decimal import Decimal
from app.services.kpi.assurance_service import ticket_period_metrics
from app.services.kpi.finance_service import gross_margin, gross_profit
from app.services.kpi.operations_service import productivity
from app.services.kpi.project_service import project_metrics

def test_finance_formula_and_zero_denominator():
    assert gross_profit(Decimal("100000000"), Decimal("70000000")) == Decimal("30000000")
    assert gross_margin(Decimal("100000000"), Decimal("70000000")) == Decimal("30.0")
    assert gross_margin(Decimal(0), Decimal(0)) is None
    assert gross_margin(None, Decimal(1)) is None

def test_productivity_preserves_missing_and_zero_denominator():
    assert productivity(10, 5) == Decimal("200")
    assert productivity(10, 0) is None
    assert productivity(None, 5) is None


def test_project_metrics_count_statuses_and_exposure():
    result = project_metrics([
        ("critical", Decimal("100"), Decimal("70")),
        ("watchlist", Decimal("80"), Decimal("90")),
        ("healthy", Decimal("50"), Decimal("30")),
    ])
    assert result == {"critical": 1, "watchlist": 1, "exposure": Decimal("50")}
    assert project_metrics([])["exposure"] is None
    assert project_metrics([("critical", None, Decimal("10"))])["exposure"] is None


def test_ticket_metrics_respect_period_boundary_and_missing_sla():
    start = datetime(2026, 9, 1, tzinfo=timezone.utc)
    end = datetime(2026, 10, 1, tzinfo=timezone.utc)
    opened = datetime(2026, 9, 2, tzinfo=timezone.utc)
    result = ticket_period_metrics([
        (opened, None, 60),
        (opened, opened + timedelta(minutes=30), 60),
        (opened, opened + timedelta(hours=2), None),
    ], start, end)
    assert result == {"opened": 3, "active": 1, "sla_violations": None, "mttr_hours": 1.25}


def test_ticket_metrics_return_sla_count_when_all_targets_exist():
    start = datetime(2026, 9, 1, tzinfo=timezone.utc)
    end = datetime(2026, 10, 1, tzinfo=timezone.utc)
    opened = datetime(2026, 9, 2, tzinfo=timezone.utc)
    result = ticket_period_metrics([(opened, opened + timedelta(hours=2), 60)], start, end)
    assert result["sla_violations"] == 1
    assert result["mttr_hours"] == 2
