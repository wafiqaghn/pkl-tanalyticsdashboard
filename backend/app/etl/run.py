"""Manual, idempotent ETL entrypoint: python -m app.etl.run."""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import select
from ..adapters.oracle import OracleSourceAdapter
from ..adapters.synthetic import SyntheticSourceAdapter
from ..core.config import get_settings
from ..db.migrate import migrate
from ..db.session import SessionLocal
from ..models.entities import Branch, FinancialTransaction, ImportRun, OperationalDaily, Project, RawRecord, Ticket

def adapter():
    return OracleSourceAdapter() if get_settings().data_source == "oracle" else SyntheticSourceAdapter()

def validate(entity, row):
    missing = [key for key in ("source_record_id", "branch_id") if not row.get(key)]
    if entity == "operational" and not row.get("business_date"): missing.append("business_date")
    return (not missing, f"missing required: {', '.join(missing)}" if missing else None)

def run():
    migrate(); source = adapter(); import_id = f"IMPORT-{datetime.now(timezone.utc):%Y%m%d%H%M%S}-{uuid4().hex[:6]}"; now=datetime.now(timezone.utc)
    db=SessionLocal(); total=errors=0
    try:
        db.add(ImportRun(import_id=import_id, source_system=source.source_system, source_type=f"{source.source_system}_adapter", started_at=now, completed_at=None, status="running", record_count=0, error_count=0))
        # Make the provenance parent exist before any raw/fact child references it.
        db.flush()
        for branch in source.fetch_branches():
            if not db.get(Branch, branch["branch_id"]): db.add(Branch(**{k: branch[k] for k in ("branch_id","branch_code","branch_name","region","province","is_synthetic","effective_from","effective_to")}))
        sources = (
            ("operational", source.fetch_operational(), OperationalDaily, ("branch_id", "business_date", "register_count", "pi_count", "provisioning_count", "ps_count", "problem_count", "technician_count", "completed_work")),
            ("financial", source.fetch_financial(), FinancialTransaction, ("branch_id", "business_date", "transaction_type", "amount")),
            ("project", source.fetch_projects(), Project, ("branch_id", "project_code", "project_name", "budget_amount", "actual_amount", "progress_pct", "status", "start_date", "planned_end_date", "actual_end_date")),
            ("ticket", source.fetch_tickets(), Ticket, ("branch_id", "ticket_code", "opened_at", "closed_at", "sla_minutes", "status")),
        )
        for entity, rows, model, fields in sources:
            for row in rows:
                total += 1; ok, detail=validate(entity, row)
                db.add(RawRecord(import_id=import_id, entity_type=entity, source_record_id=row["source_record_id"], payload={k: str(v) for k,v in row.items()}, validation_status="valid" if ok else "invalid", error_detail=detail))
                if not ok: errors += 1; continue
                exists=db.scalar(select(model.id).where(model.source_system==source.source_system, model.source_record_id==row["source_record_id"]))
                if exists: continue
                db.add(model(**{k:row[k] for k in fields}, source_system=source.source_system, source_record_id=row["source_record_id"], import_id=import_id, is_synthetic=source.source_system=="synthetic", created_at=now, updated_at=row.get("updated_at",now)))
        db.flush()
        record=db.get(ImportRun, import_id); record.status="success"; record.completed_at=datetime.now(timezone.utc); record.record_count=total; record.error_count=errors; db.commit(); return import_id
    except Exception:
        db.rollback(); raise
    finally: db.close()

if __name__ == "__main__": print(run())
