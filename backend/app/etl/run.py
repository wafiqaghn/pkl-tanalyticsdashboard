"""Manual, idempotent ETL entrypoint: python -m app.etl.run."""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import select
from ..adapters.synthetic import SyntheticSourceAdapter
from ..core.config import get_settings
from ..db.migrate import migrate
from ..db.session import SessionLocal
from ..models.entities import Branch, FinancialTransaction, ImportRun, OperationalDaily, Project, RawRecord, Ticket

def adapter():
    if get_settings().data_source == "notebook_dataset":
        from ..adapters.zip_dataset import ZipDatasetAdapter
        path = get_settings().analytics_dataset_zip
        if not path:
            raise RuntimeError("ANALYTICS_DATASET_ZIP is required")
        return ZipDatasetAdapter(path)
    if get_settings().data_source == "oracle":
        from ..adapters.oracle import OracleSourceAdapter

        return OracleSourceAdapter()
    return SyntheticSourceAdapter()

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
        branch_fields = ("branch_code", "branch_name", "region", "province", "is_synthetic", "effective_from", "effective_to")
        for branch in source.fetch_branches():
            existing_branch = db.get(Branch, branch["branch_id"])
            if existing_branch is None:
                db.add(Branch(branch_id=branch["branch_id"], **{key: branch[key] for key in branch_fields}))
                continue
            for key in branch_fields:
                setattr(existing_branch, key, branch[key])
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
                existing = db.scalar(
                    select(model).where(
                        model.source_system == source.source_system,
                        model.source_record_id == row["source_record_id"],
                    )
                )

                values = {key: row[key] for key in fields}

                if existing is not None:
                    for key, value in values.items():
                        setattr(existing, key, value)
                    existing.import_id = import_id
                    existing.is_synthetic = source.source_system in ("synthetic", "notebook_dataset")
                    existing.updated_at = row.get("updated_at", now)
                else:
                    db.add(
                        model(
                            **values,
                            source_system=source.source_system,
                            source_record_id=row["source_record_id"],
                            import_id=import_id,
                            is_synthetic=source.source_system in ("synthetic", "notebook_dataset"),
                            created_at=now,
                            updated_at=row.get("updated_at", now),
                        )
                    )
        if hasattr(source, "fetch_dashboard_financial_supplements"):
            for row in source.fetch_dashboard_financial_supplements():
                total += 1
                db.add(RawRecord(import_id=import_id, entity_type="financial_dashboard_derived", source_record_id=row["source_record_id"], payload={key: str(value) for key, value in row.items()}, validation_status="valid", error_detail=None))
                existing = db.scalar(select(FinancialTransaction).where(FinancialTransaction.source_system == source.source_system, FinancialTransaction.source_record_id == row["source_record_id"]))
                values = {key: row[key] for key in ("branch_id", "business_date", "transaction_type", "amount")}
                if existing is None:
                    db.add(FinancialTransaction(**values, source_system=source.source_system, source_record_id=row["source_record_id"], import_id=import_id, is_synthetic=True, created_at=now, updated_at=now))
                else:
                    for key, value in values.items():
                        setattr(existing, key, value)
                    existing.import_id = import_id
                    existing.updated_at = now
        if hasattr(source, "fetch_dashboard_targets"):
            for row in source.fetch_dashboard_targets():
                total += 1
                db.add(RawRecord(import_id=import_id, entity_type="dashboard_target", source_record_id=row["source_record_id"], payload=row, validation_status="valid", error_detail=None))
        if hasattr(source, "fetch_extensions"):
            for entity, source_record_id, payload in source.fetch_extensions():
                total += 1
                db.add(RawRecord(import_id=import_id, entity_type=entity, source_record_id=source_record_id, payload=payload, validation_status="valid", error_detail=None))
            from ..analytics.notebook_runner import source_fingerprint
            db.add(RawRecord(import_id=import_id, entity_type="dataset_manifest", source_record_id="notebook_input", payload={"fingerprint": source_fingerprint(source.path)}, validation_status="valid", error_detail=None))
        db.flush()
        record=db.get(ImportRun, import_id); record.status="success"; record.completed_at=datetime.now(timezone.utc); record.record_count=total; record.error_count=errors; db.commit(); return import_id
    except Exception:
        db.rollback(); raise
    finally: db.close()

if __name__ == "__main__": print(run())
