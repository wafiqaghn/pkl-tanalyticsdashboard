from calendar import monthrange
from datetime import date, datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..core.config import get_settings
from ..db.session import get_db
from ..models import Branch, FinancialTransaction, OperationalDaily
from ..services.kpi.finance_service import gross_margin, gross_profit

router = APIRouter(prefix="/api/v1")

def metric(value, unit, source="synthetic", import_id=None):
    return {"value": float(value) if isinstance(value, Decimal) else value, "unit": unit, "availability": "available" if value is not None else "missing", "source": source, "import_id": import_id, "demo": source == "synthetic"}

def dates(period: str):
    try:
        if len(period) == 7 and period[4] == "-":
            year, month = map(int, period.split("-"))
            return date(year, month, 1), date(year, month, monthrange(year, month)[1])
        if len(period) == 10:
            value = date.fromisoformat(period)
            return value, value
    except ValueError:
        pass
    raise HTTPException(422, detail={"error":{"code":"INVALID_PERIOD","message":"Expected YYYY-MM or YYYY-MM-DD","details":{}}})

@router.get("/branches")
def branches(db: Session = Depends(get_db)):
    rows=db.scalars(select(Branch).order_by(Branch.branch_code)).all()
    return {"data":[{"branch_id":r.branch_id,"branch_code":r.branch_code,"branch_name":r.branch_name,"region":r.region,"province":r.province,"is_synthetic":r.is_synthetic} for r in rows]}

@router.get("/dashboard/summary")
def summary(period: str = Query(...), branch_id: str | None = None, db: Session = Depends(get_db)):
    if branch_id and not db.get(Branch, branch_id):
        raise HTTPException(404, detail={"error":{"code":"INVALID_BRANCH_ID","message":"Unknown branch_id","details":{"branch_id":branch_id}}})
    start,end=dates(period)
    filters=[FinancialTransaction.business_date.between(start,end)]
    if branch_id: filters.append(FinancialTransaction.branch_id==branch_id)
    revenue=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="revenue"))
    cogs=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="cogs"))
    op_filters=[OperationalDaily.business_date.between(start,end)] + ([OperationalDaily.branch_id==branch_id] if branch_id else [])
    register=db.scalar(select(func.sum(OperationalDaily.register_count)).where(*op_filters))
    source = get_settings().data_source
    return {"meta":{"period":period,"comparison_period":None,"generated_at":datetime.now(timezone.utc).isoformat(),"timezone":"Asia/Jakarta","source":source,"demo":source == "synthetic","freshness":None},"data":{"revenue":metric(revenue,"IDR",source),"cogs":metric(cogs,"IDR",source),"gross_profit":metric(gross_profit(revenue,cogs),"IDR",source),"gross_margin":metric(gross_margin(revenue,cogs),"percent",source),"register":metric(register,"units",source)}}

@router.get("/dashboard")
def dashboard(period: str = Query(...), branch_id: str | None = None, db: Session = Depends(get_db)):
    return summary(period, branch_id, db)

@router.get("/dashboard/branches")
def dashboard_branches(period: str = Query(...), db: Session = Depends(get_db)):
    return {"period":period,"data":[{"branch_id":b.branch_id,"branch_name":b.branch_name} for b in db.scalars(select(Branch).order_by(Branch.branch_code)).all()]}

@router.get("/kpis")
def kpis():
    return {"data":["revenue","cogs","gross_profit","gross_margin","register","pi","provisioning","ps","problem","productivity","active_ticket","sla_violation","mttr"]}
