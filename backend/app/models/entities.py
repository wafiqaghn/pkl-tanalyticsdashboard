from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, JSON, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from ..db.session import Base


class ImportRun(Base):
    __tablename__ = "import_run"; __table_args__ = {"schema": "raw"}
    import_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    source_system: Mapped[str] = mapped_column(String(40)); source_type: Mapped[str] = mapped_column(String(40))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(20)); record_count: Mapped[int] = mapped_column(Integer, default=0); error_count: Mapped[int] = mapped_column(Integer, default=0)

class RawRecord(Base):
    __tablename__ = "raw_record"; __table_args__ = (UniqueConstraint("import_id", "entity_type", "source_record_id", name="uq_raw_snapshot"), {"schema": "raw"})
    id: Mapped[int] = mapped_column(primary_key=True); import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id")); entity_type: Mapped[str] = mapped_column(String(40)); source_record_id: Mapped[str] = mapped_column(String(120)); payload: Mapped[dict] = mapped_column(JSON); validation_status: Mapped[str] = mapped_column(String(20)); error_detail: Mapped[str | None] = mapped_column(String(500))


class Branch(Base):
    __tablename__ = "branch"; __table_args__ = {"schema": "master"}
    branch_id: Mapped[str] = mapped_column(String(20), primary_key=True); branch_code: Mapped[str] = mapped_column(String(20), unique=True)
    branch_name: Mapped[str] = mapped_column(String(120)); region: Mapped[str | None] = mapped_column(String(80)); province: Mapped[str | None] = mapped_column(String(80)); is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False)
    effective_from: Mapped[date] = mapped_column(Date); effective_to: Mapped[date | None] = mapped_column(Date)


class OperationalDaily(Base):
    __tablename__ = "operational_daily"; __table_args__ = (UniqueConstraint("source_system", "source_record_id", name="uq_operational_source"), {"schema":"fact"})
    id: Mapped[int] = mapped_column(primary_key=True); branch_id: Mapped[str] = mapped_column(ForeignKey("master.branch.branch_id")); business_date: Mapped[date] = mapped_column(Date)
    register_count: Mapped[int | None] = mapped_column(Integer); pi_count: Mapped[int | None] = mapped_column(Integer); provisioning_count: Mapped[int | None] = mapped_column(Integer); ps_count: Mapped[int | None] = mapped_column(Integer); problem_count: Mapped[int | None] = mapped_column(Integer); technician_count: Mapped[int | None] = mapped_column(Integer); completed_work: Mapped[int | None] = mapped_column(Integer)
    source_system: Mapped[str] = mapped_column(String(40)); source_record_id: Mapped[str] = mapped_column(String(120)); import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id")); is_synthetic: Mapped[bool] = mapped_column(Boolean); created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class FinancialTransaction(Base):
    __tablename__ = "financial_transaction"; __table_args__ = (UniqueConstraint("source_system", "source_record_id", name="uq_financial_source"), {"schema":"fact"})
    id: Mapped[int] = mapped_column(primary_key=True); branch_id: Mapped[str] = mapped_column(ForeignKey("master.branch.branch_id")); business_date: Mapped[date] = mapped_column(Date); transaction_type: Mapped[str] = mapped_column(String(30)); amount: Mapped[Decimal | None] = mapped_column(Numeric(20,2))
    source_system: Mapped[str] = mapped_column(String(40)); source_record_id: Mapped[str] = mapped_column(String(120)); import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id")); is_synthetic: Mapped[bool] = mapped_column(Boolean); created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Project(Base):
    __tablename__ = "project"; __table_args__ = (UniqueConstraint("source_system", "source_record_id", name="uq_project_source"), {"schema": "fact"})
    id: Mapped[int] = mapped_column(primary_key=True); branch_id: Mapped[str] = mapped_column(ForeignKey("master.branch.branch_id")); project_code: Mapped[str] = mapped_column(String(60)); project_name: Mapped[str] = mapped_column(String(200))
    budget_amount: Mapped[Decimal | None] = mapped_column(Numeric(20, 2)); actual_amount: Mapped[Decimal | None] = mapped_column(Numeric(20, 2)); progress_pct: Mapped[Decimal | None] = mapped_column(Numeric(5, 2)); status: Mapped[str] = mapped_column(String(30))
    start_date: Mapped[date | None] = mapped_column(Date); planned_end_date: Mapped[date | None] = mapped_column(Date); actual_end_date: Mapped[date | None] = mapped_column(Date)
    source_system: Mapped[str] = mapped_column(String(40)); source_record_id: Mapped[str] = mapped_column(String(120)); import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id")); is_synthetic: Mapped[bool] = mapped_column(Boolean); created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Ticket(Base):
    __tablename__ = "ticket"; __table_args__ = (UniqueConstraint("source_system", "source_record_id", name="uq_ticket_source"), {"schema": "fact"})
    id: Mapped[int] = mapped_column(primary_key=True); branch_id: Mapped[str] = mapped_column(ForeignKey("master.branch.branch_id")); ticket_code: Mapped[str] = mapped_column(String(60)); opened_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True)); sla_minutes: Mapped[int | None] = mapped_column(Integer); status: Mapped[str] = mapped_column(String(30))
    source_system: Mapped[str] = mapped_column(String(40)); source_record_id: Mapped[str] = mapped_column(String(120)); import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id")); is_synthetic: Mapped[bool] = mapped_column(Boolean); created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True)); updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


# Analytics is append-only by import snapshot. Existing fact tables remain untouched.
class AnalyticsRun(Base):
    __tablename__ = "analytics_run"; __table_args__ = (UniqueConstraint("import_id", "cutoff", "model_version", "input_fingerprint", name="uq_analytics_input"), {"schema": "metric"})
    run_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    import_id: Mapped[str] = mapped_column(ForeignKey("raw.import_run.import_id"))
    cutoff: Mapped[date] = mapped_column(Date)
    model_version: Mapped[str] = mapped_column(String(80))
    input_fingerprint: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(20))
    config: Mapped[dict] = mapped_column(JSON)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    error_detail: Mapped[str | None] = mapped_column(String(1000))


class AnalyticsArtifact(Base):
    __tablename__ = "analytics_artifact"; __table_args__ = (UniqueConstraint("run_id", "kind", "row_key", name="uq_analytics_artifact"), {"schema": "metric"})
    id: Mapped[int] = mapped_column(primary_key=True)
    run_id: Mapped[str] = mapped_column(ForeignKey("metric.analytics_run.run_id"))
    kind: Mapped[str] = mapped_column(String(80))
    row_key: Mapped[str] = mapped_column(String(240))
    payload: Mapped[dict] = mapped_column(JSON)


class ProjectReview(Base):
    __tablename__ = "project_review"; __table_args__ = (UniqueConstraint("run_id", "project_code", name="uq_project_review_run"), {"schema": "metric"})
    id: Mapped[int] = mapped_column(primary_key=True)
    run_id: Mapped[str] = mapped_column(ForeignKey("metric.analytics_run.run_id"))
    project_code: Mapped[str] = mapped_column(String(60))
    status: Mapped[str] = mapped_column(String(20))
    cache_key: Mapped[str | None] = mapped_column(String(64))
    payload: Mapped[dict | None] = mapped_column(JSON)
    error_detail: Mapped[str | None] = mapped_column(String(1000))


class QwenCache(Base):
    __tablename__ = "qwen_cache"; __table_args__ = {"schema": "metric"}
    cache_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    model_version: Mapped[str] = mapped_column(String(240))
    prompt_version: Mapped[str] = mapped_column(String(80))
    data_version: Mapped[str] = mapped_column(String(120))
    payload: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
