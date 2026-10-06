# ETL

Run manually from `backend/` with `python -m app.etl.run`. It creates an import run, snapshots every extracted source row, validates required identity/date fields, normalizes valid operational/financial rows, and uses `(source_system, source_record_id)` uniqueness to avoid duplication on rerun. The generated `import_id` links raw and fact records.

Watermark support is represented by the adapter `since` parameter. The synthetic adapter is deterministic; Oracle mapping must use an approved `updated_at` or business-date watermark. Invalid inputs are recorded with `validation_status=invalid`, not coerced to zero. Scheduling belongs in cron/Airflow/external orchestration, never in a FastAPI request.
