"""Simple polling worker; no queue service or HTTP-triggered model execution."""
import argparse
import importlib.util
import logging
import time

from sqlalchemy import func, select

from ..db.session import SessionLocal
from ..models import AnalyticsArtifact, AnalyticsRun, ImportRun, ProjectReview
from .analytics import MODEL_VERSION, run

LOG = logging.getLogger(__name__)


def process_once(with_qwen=False):
    db = SessionLocal()
    try:
        imports = db.scalars(select(ImportRun).where(ImportRun.status == "success", ImportRun.source_system == "notebook_dataset").order_by(ImportRun.started_at)).all()
        pending = []
        for imported in imports:
            if not db.scalar(select(AnalyticsRun).where(AnalyticsRun.import_id == imported.import_id, AnalyticsRun.model_version == MODEL_VERSION)):
                pending.append(imported.import_id)
        successful_ids = []
        if with_qwen:
            successful = db.scalars(select(AnalyticsRun).where(AnalyticsRun.status == "success")).all()
            for record in successful:
                expected = db.scalar(select(func.count()).select_from(AnalyticsArtifact).where(AnalyticsArtifact.run_id == record.run_id, AnalyticsArtifact.kind == "health_clustered/project_health.csv"))
                reviewed = db.scalar(select(func.count()).select_from(ProjectReview).where(ProjectReview.run_id == record.run_id))
                if expected and reviewed < expected:
                    successful_ids.append(record.run_id)
    finally:
        db.close()
    for import_id in pending:
        try:
            successful_ids.append(run(import_id))
        except Exception:
            LOG.exception("Analytics failed for import %s", import_id)
    if with_qwen:
        from ..ai.reviewer import review_run
        for run_id in successful_ids:
            try:
                review_run(run_id)
            except Exception:
                LOG.exception("Qwen review failed for run %s", run_id)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--with-qwen", action="store_true", help="Enable separate background Qwen inference")
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--poll-seconds", type=int, default=30)
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO)
    if args.poll_seconds < 1:
        parser.error("--poll-seconds must be positive")
    if args.with_qwen and any(importlib.util.find_spec(module) is None for module in ("torch", "transformers", "accelerate")):
        parser.error("--with-qwen requires the optional ai dependencies")
    while True:
        process_once(args.with_qwen)
        if args.once:
            break
        time.sleep(args.poll_seconds)


if __name__ == "__main__":
    main()
