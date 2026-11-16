from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from zoneinfo import ZoneInfo
from ..core.config import get_settings
from ..db.session import get_db
from ..models import AnalyticsArtifact, AnalyticsRun, Branch, FinancialTransaction, ImportRun, OperationalDaily, Project, ProjectReview, Ticket
from ..models.entities import RawRecord
from ..services.kpi.finance_service import gross_margin, gross_profit
from ..services.kpi.assurance_service import ticket_period_metrics
from ..services.kpi.project_service import project_metrics
from ..services.kpi.branch_dashboard_service import branch_metrics, finance_trends
from ..services.kpi.dashboard_presentation_service import dashboard_presentation

router = APIRouter(prefix="/api/v1")

def metric(value, unit, source="synthetic", import_id=None, target=None, target_method=None, delta_pct=None):
    return {"value": float(value) if isinstance(value, Decimal) else value, "unit": unit, "availability": "available" if value is not None else "missing", "source": source, "import_id": import_id, "demo": source in ("synthetic", "notebook_dataset"), "target": float(target) if target is not None else None, "target_method": target_method if target is not None else None, "delta_pct": delta_pct}


def _comparison_dates(start, end):
    previous_end = start - timedelta(days=1)
    if start.day == 1 and end.day == monthrange(end.year, end.month)[1]:
        return previous_end.replace(day=1), previous_end
    return previous_end, previous_end


def _delta(current, previous):
    if current is None or previous in (None, 0):
        return None
    return round(float((Decimal(current) - Decimal(previous)) / abs(Decimal(previous)) * 100), 2)


def _synthetic_targets(db, month, branch_id, daily):
    if daily:
        return {}, None
    imported = db.scalar(select(ImportRun).where(ImportRun.source_system == "notebook_dataset", ImportRun.status == "success").order_by(ImportRun.completed_at.desc()).limit(1))
    if not imported:
        return {}, None
    rows = db.scalars(select(RawRecord).where(RawRecord.import_id == imported.import_id, RawRecord.entity_type == "dashboard_target", RawRecord.validation_status == "valid")).all()
    values = {}
    for record in rows:
        payload = record.payload
        if payload["month"] != month or (branch_id and payload["branch_id"] != branch_id):
            continue
        values[payload["metric"]] = values.get(payload["metric"], Decimal(0)) + Decimal(payload["value"])
    return values, imported.import_id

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


@router.get("/dashboard/availability")
def dashboard_availability(db: Session = Depends(get_db)):
    latest = db.scalar(select(func.max(OperationalDaily.business_date)).where(OperationalDaily.source_system == get_settings().data_source))
    return {"latest_observed_date": latest, "source": get_settings().data_source}

@router.get("/dashboard/summary")
def summary(period: str = Query(...), branch_id: str | None = None, db: Session = Depends(get_db)):
    if branch_id and not db.get(Branch, branch_id):
        raise HTTPException(404, detail={"error":{"code":"INVALID_BRANCH_ID","message":"Unknown branch_id","details":{"branch_id":branch_id}}})
    start,end=dates(period)
    comparison_start, comparison_end = _comparison_dates(start, end)
    filters=[FinancialTransaction.business_date.between(start,end)]
    if branch_id: filters.append(FinancialTransaction.branch_id==branch_id)
    revenue=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="revenue"))
    cogs=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="cogs"))
    material_take=db.scalar(select(func.sum(FinancialTransaction.amount)).where(*filters, FinancialTransaction.transaction_type=="material_take"))
    comparison_finance_filters=[FinancialTransaction.business_date.between(comparison_start,comparison_end)]
    if branch_id: comparison_finance_filters.append(FinancialTransaction.branch_id==branch_id)
    previous_finance={kind:db.scalar(select(func.sum(FinancialTransaction.amount)).where(*comparison_finance_filters,FinancialTransaction.transaction_type==kind)) for kind in ("revenue","cogs","material_take")}
    op_filters=[OperationalDaily.business_date.between(start,end)] + ([OperationalDaily.branch_id==branch_id] if branch_id else [])
    op_values=db.execute(select(
        func.sum(OperationalDaily.register_count), func.sum(OperationalDaily.pi_count),
        func.sum(OperationalDaily.provisioning_count), func.sum(OperationalDaily.ps_count),
        func.sum(OperationalDaily.problem_count), func.sum(OperationalDaily.technician_count),
        func.sum(OperationalDaily.completed_work),
    ).where(*op_filters)).one()
    register, pi, provisioning, ps, problem, technicians, completed_work = op_values
    comparison_op_filters=[OperationalDaily.business_date.between(comparison_start,comparison_end)] + ([OperationalDaily.branch_id==branch_id] if branch_id else [])
    previous_ops=db.execute(select(func.sum(OperationalDaily.register_count),func.sum(OperationalDaily.pi_count),func.sum(OperationalDaily.provisioning_count),func.sum(OperationalDaily.ps_count),func.sum(OperationalDaily.problem_count)).where(*comparison_op_filters)).one()
    previous_operational=dict(zip(("register","pi","provisioning","ps","problem"),previous_ops))
    targets,target_import_id=_synthetic_targets(db, start.strftime("%Y-%m"), branch_id, len(period)==10) if get_settings().data_source=="notebook_dataset" else ({},None)
    target_method="synthetic_previous_month_plus_5pct_v1" if targets else None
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
    comparison_period=comparison_start.isoformat() if comparison_start==comparison_end else comparison_start.strftime("%Y-%m")
    return {"meta":{"period":period,"comparison_period":comparison_period,"generated_at":datetime.now(timezone.utc).isoformat(),"timezone":"Asia/Jakarta","source":source,"demo":source in ("synthetic", "notebook_dataset"),"freshness":None,"target_import_id":target_import_id},"data":{
        "revenue":metric(revenue,"IDR",source,target=targets.get("revenue"),target_method=target_method,delta_pct=_delta(revenue,previous_finance["revenue"])), "cogs":metric(cogs,"IDR",source,delta_pct=_delta(cogs,previous_finance["cogs"])),
        "gross_profit":metric(gross_profit(revenue,cogs),"IDR",source),
        "gross_margin":metric(gross_margin(revenue,cogs),"percent",source),
        "material_take":metric(material_take,"IDR",source,delta_pct=_delta(material_take,previous_finance["material_take"])),
        "register":metric(register,"units",source,target=targets.get("register"),target_method=target_method,delta_pct=_delta(register,previous_operational["register"])), "pi":metric(pi,"units",source,target=targets.get("pi"),target_method=target_method,delta_pct=_delta(pi,previous_operational["pi"])),
        "provisioning":metric(provisioning,"units",source,target=targets.get("provisioning"),target_method=target_method,delta_pct=_delta(provisioning,previous_operational["provisioning"])), "ps":metric(ps,"units",source,target=targets.get("ps"),target_method=target_method,delta_pct=_delta(ps,previous_operational["ps"])),
        "problem":metric(problem,"problems",source,delta_pct=_delta(problem,previous_operational["problem"])), "productivity":metric(productivity,"index",source),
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


def _run(db, run_id):
    record = db.get(AnalyticsRun, run_id)
    if not record or record.status != "success":
        raise HTTPException(404, detail={"error": {"code": "RUN_NOT_AVAILABLE", "message": "Analytics run is not available", "details": {"run_id": run_id}}})
    return record


@router.get("/analytics/runs/latest")
def latest_analytics_run(cutoff: date | None = None, db: Session = Depends(get_db)):
    query = select(AnalyticsRun).where(AnalyticsRun.status == "success")
    if cutoff:
        query = query.where(AnalyticsRun.cutoff == cutoff)
    record = db.scalar(query.order_by(AnalyticsRun.completed_at.desc()).limit(1))
    if not record:
        return {"availability": "missing", "data": None}
    imported = db.get(ImportRun, record.import_id)
    return {"availability": "available", "data": {"run_id": record.run_id, "import_id": record.import_id, "cutoff": record.cutoff, "model_version": record.model_version, "input_fingerprint": record.input_fingerprint, "source_system": imported.source_system if imported else None, "completed_at": record.completed_at}}


@router.get("/analytics/dashboard")
def analytics_dashboard(period: str | None = None, db: Session = Depends(get_db)):
    """Read the latest saved analytical snapshot for the main dashboard.

    This is deliberately a read-only composition endpoint: it never queues the
    notebook worker or Qwen. Detail endpoints below remain available for
    technical/drill-down views.
    """
    statement = select(AnalyticsRun).where(AnalyticsRun.status == "success")
    if period:
        _, selected_end = dates(period)
        statement = statement.where(AnalyticsRun.cutoff <= selected_end)
    run = db.scalar(statement.order_by(AnalyticsRun.cutoff.desc(), AnalyticsRun.completed_at.desc()).limit(1))
    if not run:
        return {"availability": "missing", "data": None}

    imported = db.get(ImportRun, run.import_id)
    artifacts = db.scalars(
        select(AnalyticsArtifact).where(AnalyticsArtifact.run_id == run.run_id)
    ).all()
    by_kind = {}
    for artifact in artifacts:
        by_kind.setdefault(artifact.kind, []).append(artifact.payload)

    branches = by_kind.get("health_v2/branch_health.csv", [])
    projects = by_kind.get("health_v2/project_health.csv", [])
    intervals = [
        row for row in by_kind.get("interval/november_intervals.csv", [])
        if row.get("nominal_pct") == 95
    ]
    priority = next(
        (row for row in projects if row.get("status") == "Critical"),
        next((row for row in projects if row.get("status") == "At Risk"), None),
    )
    review = None
    if priority and priority.get("project_code"):
        record = db.scalar(
            select(ProjectReview).where(
                ProjectReview.run_id == run.run_id,
                ProjectReview.project_code == priority["project_code"],
                ProjectReview.status == "valid",
            )
        )
        if record:
            review = {"project_code": record.project_code, "data": record.payload}

    return {
        "availability": "available",
        "data": {
            "run": {
                "run_id": run.run_id,
                "import_id": run.import_id,
                "cutoff": run.cutoff,
                "model_version": run.model_version,
                "input_fingerprint": run.input_fingerprint,
                "source_system": imported.source_system if imported else None,
                "completed_at": run.completed_at,
            },
            "forecast_intervals": intervals,
            "branch_health_v2": branches,
            "project_health_v2": projects,
            "branch_evaluation": by_kind.get("health_v2/branch_evaluation.json", []),
            "project_evaluation": by_kind.get("health_v2/evaluation.json", []),
            "qwen_review": review,
        },
    }


def _artifacts(db, run_id, kinds, branch_id=None, target=None, entity_id=None):
    _run(db, run_id)
    rows = db.scalars(select(AnalyticsArtifact).where(AnalyticsArtifact.run_id == run_id, AnalyticsArtifact.kind.in_(kinds)).order_by(AnalyticsArtifact.id)).all()
    data = [r.payload | {"artifact_kind": r.kind} for r in rows]
    if branch_id:
        data = [r for r in data if r.get("branch_id") == branch_id]
    if target:
        data = [r for r in data if r.get("target") == target]
    if entity_id:
        data = [r for r in data if r.get("branch_id", r.get("project_code")) == entity_id]
    return {"availability": "available" if data else "missing", "run_id": run_id, "data": data}


@router.get("/analytics/forecast")
def analytics_forecast(run_id: str, frequency: str = Query(pattern="^(monthly|weekly)$"), branch_id: str | None = None, target: str | None = None, kind: str | None = None, db: Session = Depends(get_db)):
    kinds = ("forecast/november_branch.csv", "interval/november_intervals.csv", "forecast/backtest.csv", "forecast/metrics.csv") if frequency == "monthly" else ("weekly/weekly_forecast.csv", "weekly/weekly_intervals.csv", "weekly/weekly_backtest.csv", "weekly/weekly_metrics.csv")
    if kind:
        if kind not in kinds:
            raise HTTPException(422, detail={"error": {"code": "INVALID_ARTIFACT_KIND", "message": "Unsupported forecast artifact", "details": {"kind": kind}}})
        kinds = (kind,)
    return _artifacts(db, run_id, kinds, branch_id, target)


@router.get("/analytics/health")
def analytics_health(run_id: str, entity_type: str = Query(pattern="^(branch|project)$"), entity_id: str | None = None, version: str = Query(default="notebook", pattern="^(notebook|v2)$"), db: Session = Depends(get_db)):
    kind = f"health_v2/{entity_type}_health.csv" if version == "v2" else f"health_clustered/{entity_type}_health.csv"
    return _artifacts(db, run_id, (kind,), entity_id=entity_id)


@router.get("/analytics/projects/{project_code}/review")
def analytics_project_review(project_code: str, run_id: str, db: Session = Depends(get_db)):
    _run(db, run_id)
    record = db.scalar(select(ProjectReview).where(ProjectReview.run_id == run_id, ProjectReview.project_code == project_code))
    if not record:
        return {"availability": "missing", "run_id": run_id, "project_code": project_code, "data": None}
    return {"availability": "available" if record.status == "valid" else record.status, "run_id": run_id, "project_code": project_code, "data": record.payload if record.status == "valid" else None}
