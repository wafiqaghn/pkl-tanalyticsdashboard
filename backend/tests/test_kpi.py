from decimal import Decimal
from app.services.kpi.finance_service import gross_margin, gross_profit
from app.services.kpi.operations_service import productivity

def test_finance_formula_and_zero_denominator():
    assert gross_profit(Decimal("100000000"), Decimal("70000000")) == Decimal("30000000")
    assert gross_margin(Decimal("100000000"), Decimal("70000000")) == Decimal("30.0")
    assert gross_margin(Decimal(0), Decimal(0)) is None
    assert gross_margin(None, Decimal(1)) is None

def test_productivity_preserves_missing_and_zero_denominator():
    assert productivity(10, 5) == Decimal("200")
    assert productivity(10, 0) is None
    assert productivity(None, 5) is None
