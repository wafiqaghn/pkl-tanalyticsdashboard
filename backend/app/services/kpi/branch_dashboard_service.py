"""Period aggregates that retain the branch grain needed by the dashboard."""

from collections import defaultdict
from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from ...models import Branch, FinancialTransaction, OperationalDaily
from .operations_service import productivity


def _number(value):
    """JSON-safe numeric values; missing source observations remain missing."""
    return float(value) if isinstance(value, Decimal) else value


def branch_metrics(
    db: Session, start: date, end: date, branch_id: str | None = None
) -> list[dict]:
    """Return raw, numeric dashboard inputs by branch for a reporting period.

    This deliberately does not assign dashboard severity or format display values.
    Those presentation rules belong to the frontend transformer.
    """
    operation_filters = [OperationalDaily.business_date.between(start, end)]
    finance_filters = [FinancialTransaction.business_date.between(start, end)]
    if branch_id:
        operation_filters.append(OperationalDaily.branch_id == branch_id)
        finance_filters.append(FinancialTransaction.branch_id == branch_id)

    operational_rows = db.execute(
        select(
            Branch.branch_id,
            Branch.branch_name,
            Branch.province,
            func.sum(OperationalDaily.register_count).label("register"),
            func.sum(OperationalDaily.provisioning_count).label("provisioning"),
            func.sum(OperationalDaily.pi_count).label("pi"),
            func.sum(OperationalDaily.ps_count).label("ps"),
            func.sum(OperationalDaily.problem_count).label("problems"),
            func.sum(OperationalDaily.technician_count).label("technicians"),
            func.sum(OperationalDaily.completed_work).label("completed_work"),
        )
        .join(Branch, Branch.branch_id == OperationalDaily.branch_id)
        .where(*operation_filters)
        .group_by(Branch.branch_id, Branch.branch_name, Branch.province)
    ).all()

    financial_rows = db.execute(
        select(
            Branch.branch_id,
            Branch.branch_name,
            Branch.province,
            func.sum(
                case(
                    (FinancialTransaction.transaction_type == "revenue", FinancialTransaction.amount),
                    else_=0,
                )
            ).label("revenue"),
            func.sum(
                case(
                    (FinancialTransaction.transaction_type == "cogs", FinancialTransaction.amount),
                    else_=0,
                )
            ).label("cogs"),
            func.sum(
                case(
                    (FinancialTransaction.transaction_type == "material_take", FinancialTransaction.amount),
                    else_=0,
                )
            ).label("material_take"),
        )
        .join(Branch, Branch.branch_id == FinancialTransaction.branch_id)
        .where(*finance_filters)
        .group_by(Branch.branch_id, Branch.branch_name, Branch.province)
    ).all()

    records = defaultdict(dict)
    for row in operational_rows:
        records[row.branch_id].update(
            branch_id=row.branch_id,
            branch_name=row.branch_name,
            province=row.province,
            register=_number(row.register),
            provisioning=_number(row.provisioning),
            pi=_number(row.pi),
            ps=_number(row.ps),
            problems=_number(row.problems),
            technicians=_number(row.technicians),
            completed_work=_number(row.completed_work),
        )
    for row in financial_rows:
        records[row.branch_id].update(
            branch_id=row.branch_id,
            branch_name=row.branch_name,
            province=row.province,
            revenue=_number(row.revenue),
            cogs=_number(row.cogs),
            material_take=_number(row.material_take),
        )

    result = []
    for record in records.values():
        record["productivity"] = _number(
            productivity(record.get("completed_work"), record.get("technicians"))
        )
        result.append(record)
    return sorted(result, key=lambda record: record["branch_id"])


def finance_trends(
    db: Session, start: date, end: date, branch_id: str | None = None
) -> dict:
    """Return four calendar-week buckets for the selected date's month."""
    month_start = date(end.year, end.month, 1)
    month_end = date(end.year, end.month, monthrange(end.year, end.month)[1])
    categories = (
        "cogs_operational",
        "cogs_non_material",
        "material_take",
        "material_posting",
        "material_intech",
    )
    filters = [
        FinancialTransaction.business_date.between(month_start, month_end),
        FinancialTransaction.transaction_type.in_((*categories, "cogs")),
    ]
    if branch_id:
        filters.append(FinancialTransaction.branch_id == branch_id)
    rows = db.execute(
        select(
            FinancialTransaction.business_date,
            FinancialTransaction.transaction_type,
            func.sum(FinancialTransaction.amount).label("amount"),
        )
        .where(*filters)
        .group_by(
            FinancialTransaction.business_date,
            FinancialTransaction.transaction_type,
        )
        .order_by(FinancialTransaction.business_date)
    ).all()
    weeks = [month_start + timedelta(days=index * 7) for index in range(4)]
    transaction_types = (*categories, "cogs")
    observed = {row.transaction_type for row in rows}
    values = {
        transaction_type: ([0.0] * 4 if transaction_type in observed else [None] * 4)
        for transaction_type in transaction_types
    }
    for row in rows:
        index = min((row.business_date.day - 1) // 7, 3)
        values[row.transaction_type][index] += _number(row.amount) or 0
    return {
        "weeks": [week.isoformat() for week in weeks],
        "categories": values,
    }
