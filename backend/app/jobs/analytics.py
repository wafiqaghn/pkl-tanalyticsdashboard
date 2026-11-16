"""Manual background analytics command: python -m app.jobs.analytics IMPORT_ID."""
import hashlib
import json
import sys
from pathlib import Path
from datetime import date, datetime, timezone
from uuid import uuid4

from sqlalchemy import select

from ..analytics.notebook_runner import run_notebook_cells, source_fingerprint
from ..core.config import get_settings
from ..db.migrate import migrate
from ..db.session import SessionLocal
from ..models import AnalyticsArtifact, AnalyticsRun, ImportRun
from ..models.entities import RawRecord

PROJECT_HEALTH_VERSION = "project-indicator-kmeans-v2"
BRANCH_HEALTH_VERSION = "branch-indicator-kmeans-v2"
MODEL_VERSION = "notebook-20261105-v1+project-v2+branch-v2"
CUTOFF = date(2026, 10, 25)

FRAME_SPECS = {
    ("original", "operational_daily.csv"): ("operational", ("register_count", "pi_count", "provisioning_count", "ps_count", "problem_count", "technician_count", "completed_work")),
    ("original", "financial_transaction.csv"): ("financial", ("amount",)),
    ("original", "project.csv"): ("project", ("budget_amount", "actual_amount", "progress_pct")),
    ("extension", "synthetic_ticket_severity.csv"): ("ticket_severity", ()),
    ("extension", "synthetic_project_weekly_history.csv"): ("project_weekly_history", ()),
}


def load_import_frames(db, import_id):
    """Reconstruct the notebook's five input frames from one raw import."""
    import pandas as pd
    frames = {}
    for key, (entity, numeric_columns) in FRAME_SPECS.items():
        rows = db.scalars(select(RawRecord).where(RawRecord.import_id == import_id, RawRecord.entity_type == entity, RawRecord.validation_status == "valid").order_by(RawRecord.id)).all()
        if not rows:
            raise ValueError(f"Missing imported notebook input: {entity}")
        frame = pd.DataFrame([row.payload for row in rows]).drop(columns=["source_record_id", "updated_at"], errors="ignore")
        for column in numeric_columns:
            frame[column] = pd.to_numeric(frame[column].replace({"None": None, "": None}), errors="raise")
        frames[key] = frame
    return frames


def _key(kind, row, index):
    identity = {key: row.get(key) for key in ("branch_id", "project_code", "entity", "target", "fold", "period_start", "period_end", "nominal_pct", "status", "cluster_id") if key in row}
    return hashlib.sha256(json.dumps([kind, index, identity], sort_keys=True, default=str).encode()).hexdigest()


def run(import_id):
    settings = get_settings()
    if not settings.analytics_dataset_zip or not settings.analytics_notebook_path:
        raise RuntimeError("ANALYTICS_DATASET_ZIP and ANALYTICS_NOTEBOOK_PATH are required")
    migrate()
    dataset_fingerprint = source_fingerprint(settings.analytics_dataset_zip)
    notebook_fingerprint = hashlib.sha256(Path(settings.analytics_notebook_path).read_bytes()).hexdigest()
    db = SessionLocal()
    try:
        imported = db.get(ImportRun, import_id)
        if not imported or imported.status != "success" or imported.source_system != "notebook_dataset":
            raise ValueError("A successful notebook_dataset import_id is required")
        manifest = db.scalar(select(RawRecord).where(RawRecord.import_id == import_id, RawRecord.entity_type == "dataset_manifest"))
        if not manifest or manifest.payload.get("fingerprint") != dataset_fingerprint:
            raise ValueError("Dataset ZIP differs from the imported snapshot")
        frames = load_import_frames(db, import_id)
        raw_fingerprint = hashlib.sha256(json.dumps({f"{group}/{name}": frame.to_dict("records") for (group, name), frame in frames.items()}, sort_keys=True, default=str).encode()).hexdigest()
        fingerprint = hashlib.sha256(f"{dataset_fingerprint}:{notebook_fingerprint}:{raw_fingerprint}".encode()).hexdigest()
        existing = db.scalar(select(AnalyticsRun).where(AnalyticsRun.import_id == import_id, AnalyticsRun.cutoff == CUTOFF, AnalyticsRun.model_version == MODEL_VERSION, AnalyticsRun.input_fingerprint == fingerprint))
        if existing:
            return existing.run_id
        run_id = f"RUN-{uuid4().hex}"
        db.add(AnalyticsRun(run_id=run_id, import_id=import_id, cutoff=CUTOFF, model_version=MODEL_VERSION, input_fingerprint=fingerprint, status="running", config={"notebook_cells": [1, 2, 4, 6, 8, 10, 12], "raw_snapshot_sha256": raw_fingerprint, "project_health_version": PROJECT_HEALTH_VERSION, "branch_health_version": BRANCH_HEALTH_VERSION}, started_at=datetime.now(timezone.utc), completed_at=None, error_detail=None))
        db.commit()
    finally:
        db.close()

    try:
        result = run_notebook_cells(settings.analytics_notebook_path, source_frames=frames, dataset_sha256=dataset_fingerprint)
        from ..analytics.project_health_v2 import MODEL_VERSION as candidate_version, project_health
        if candidate_version != PROJECT_HEALTH_VERSION:
            raise RuntimeError("Project health model version differs from analytics run version")
        projects_v2, profiles_v2, diagnostics_v2 = project_health(
            frames[("original", "project.csv")],
            frames[("extension", "synthetic_project_weekly_history.csv")],
            CUTOFF.isoformat(),
        )
        def records(frame):
            import pandas as pd
            return frame.astype(object).where(pd.notna(frame), None).to_dict("records")
        result["outputs"]["health_v2/project_health.csv"] = records(projects_v2)
        result["outputs"]["health_v2/project_profiles.csv"] = records(profiles_v2)
        result["outputs"]["health_v2/evaluation.json"] = [diagnostics_v2]
        from ..analytics.branch_health_v2 import MODEL_VERSION as branch_version, branch_health
        if branch_version != BRANCH_HEALTH_VERSION:
            raise RuntimeError("Branch health model version differs from analytics run version")
        branches_v2, branch_profiles_v2, branch_diagnostics_v2 = branch_health(
            frames[("original", "operational_daily.csv")],
            frames[("original", "financial_transaction.csv")],
            frames[("extension", "synthetic_ticket_severity.csv")],
            projects_v2,
            CUTOFF.isoformat(),
        )
        result["outputs"]["health_v2/branch_health.csv"] = records(branches_v2)
        result["outputs"]["health_v2/branch_profiles.csv"] = records(branch_profiles_v2)
        result["outputs"]["health_v2/branch_evaluation.json"] = [branch_diagnostics_v2]
        db = SessionLocal()
        try:
            record = db.get(AnalyticsRun, run_id)
            record.config = {**record.config, "notebook_sha256": result["notebook_sha256"], "dataset_sha256": result["dataset_sha256"]}
            for kind, rows in result["outputs"].items():
                for index, row in enumerate(rows):
                    db.add(AnalyticsArtifact(run_id=run_id, kind=kind, row_key=_key(kind, row, index), payload=row))
            record.status = "success"
            record.completed_at = datetime.now(timezone.utc)
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()
        return run_id
    except Exception as error:
        db = SessionLocal()
        try:
            record = db.get(AnalyticsRun, run_id)
            record.status = "failed"
            record.error_detail = str(error)[:1000]
            record.completed_at = datetime.now(timezone.utc)
            db.commit()
        finally:
            db.close()
        raise


if __name__ == "__main__":
    print(run(sys.argv[1]))
