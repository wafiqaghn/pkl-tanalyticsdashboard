from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from zoneinfo import ZoneInfo
from ..core.config import get_settings
from ..db.session import get_db
from ..models import Branch, FinancialTransaction, OperationalDaily, Project, Ticket
from ..services.kpi.finance_service import gross_margin, gross_profit
from ..services.kpi.assurance_service import ticket_period_metrics
from ..services.kpi.project_service import project_metrics
from ..services.kpi.branch_dashboard_service import branch_metrics, finance_trends
from ..services.kpi.dashboard_presentation_service import dashboard_presentation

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
    material_take=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="material_take"))
    op_filters=[OperationalDaily.business_date.between(start,end)] + ([OperationalDaily.branch_id==branch_id] if branch_id else [])
    op_values=db.execute(select(
        func.sum(OperationalDaily.register_count), func.sum(OperationalDaily.pi_count),
        func.sum(OperationalDaily.provisioning_count), func.sum(OperationalDaily.ps_count),
        func.sum(OperationalDaily.problem_count), func.sum(OperationalDaily.technician_count),
        func.sum(OperationalDaily.completed_work),
    ).where(*op_filters)).one()
    register, pi, provisioning, ps, problem, technicians, completed_work = op_values
    productivity = None
    if completed_work is not None and technicians not in (None, 0):
        productivity = Decimal(completed_work) / Decimal(technicians) * Decimal(100)

    project_filters = [] if branch_id is None else [Project.branch_id == branch_id]
    project_rows = db.execute(select(Project.status, Project.budget_amount, Project.actual_amount).where(*project_filters)).all()
    projects = project_metrics(project_rows)

    jakarta = ZoneInfo("Asia/Jakarta")
    period_start = datetime.combine(start, time.min, tzinfo=jakarta).astimezone(timezone.utc)
    period_end = datetime.combine(end + timedelta(days=1), time.min, tzinfo=jakarta).astimezone(timezone.utc)
    ticket_filters = [Ticket.opened_at < period_end]
    if branch_id: ticket_filters.append(Ticket.branch_id == branch_id)
    ticket_rows = db.execute(select(Ticket.opened_at, Ticket.closed_at, Ticket.sla_minutes).where(*ticket_filters)).all()
    tickets = ticket_period_metrics(ticket_rows, period_start, period_end)
    source = get_settings().data_source
    branches = branch_metrics(db, start, end, branch_id)
    trends = finance_trends(db, start, end, branch_id)
    presentation = dashboard_presentation(branches, trends)
    return {"meta":{"period":period,"comparison_period":None,"generated_at":datetime.now(timezone.utc).isoformat(),"timezone":"Asia/Jakarta","source":source,"demo":source == "synthetic","freshness":None},"data":{
        "revenue":metric(revenue,"IDR",source), "cogs":metric(cogs,"IDR",source),
        "gross_profit":metric(gross_profit(revenue,cogs),"IDR",source),
        "gross_margin":metric(gross_margin(revenue,cogs),"percent",source),
        "material_take":metric(material_take,"IDR",source),
        "register":metric(register,"units",source), "pi":metric(pi,"units",source),
        "provisioning":metric(provisioning,"units",source), "ps":metric(ps,"units",source),
        "problem":metric(problem,"problems",source), "productivity":metric(productivity,"index",source),
        "tickets_opened":metric(tickets["opened"],"tickets",source),
        "active_tickets":metric(tickets["active"],"tickets",source),
        "sla_violations":metric(tickets["sla_violations"],"tickets",source),
        "mttr_hours":metric(tickets["mttr_hours"],"hours",source),
        "critical_projects":metric(projects["critical"],"projects",source),
        "watchlist_projects":metric(projects["watchlist"],"projects",source),
        "project_exposure":metric(projects["exposure"],"IDR",source),
        "branch_metrics":branches,
        "finance_trends":trends,
        "dashboard":presentation,
    }}

@router.get("/dashboard")
def dashboard(period: str = Query(...), branch_id: str | None = None, db: Session = Depends(get_db)):
    return summary(period, branch_id, db)

@router.get("/dashboard/branches")
def dashboard_branches(period: str = Query(...), db: Session = Depends(get_db)):
    return {"period":period,"data":[{"branch_id":b.branch_id,"branch_name":b.branch_name} for b in db.scalars(select(Branch).order_by(Branch.branch_code)).all()]}

@router.get("/kpis")
def kpis():
    return {"data":["revenue","cogs","gross_profit","gross_margin","register","pi","provisioning","ps","problem","productivity","active_ticket","sla_violation","mttr"]}
