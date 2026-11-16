from types import SimpleNamespace
from datetime import date

from app.ai.reviewer import _cache_key
from app.ai.project_v2 import build_messages as build_v2_messages, project_facts as project_v2_facts
from app.adapters.zip_dataset import ZipDatasetAdapter
from app.api.routes import _comparison_dates, _delta
from app.jobs.analytics import _key
from app.services.kpi.dashboard_presentation_service import dashboard_presentation


def test_artifact_identity_includes_row_position():
    row = {"branch_id": "BR-001", "target": "register", "period_start": "2026-11-01"}
    assert _key("forecast/november_branch.csv", row, 0) != _key("forecast/november_branch.csv", row, 1)


def test_qwen_cache_invalidates_for_facts_data_model_and_prompt():
    functions = {"build_messages": lambda facts: [{"content": facts["status"]}], "QWEN_MODEL": "qwen", "MODEL_REVISION": "commit-1", "REVIEW_VERSION": "review-v1", "SYSTEM_PROMPT": "prompt-v1"}
    run = SimpleNamespace(input_fingerprint="data-v1", model_version="cluster-v1")
    facts = {"project_id": "P-1", "status": "Healthy"}
    original = _cache_key(facts, functions, run)
    assert original != _cache_key({**facts, "status": "Critical"}, functions, run)
    assert original != _cache_key(facts, functions, SimpleNamespace(input_fingerprint="data-v2", model_version="cluster-v1"))
    assert original != _cache_key(facts, {**functions, "QWEN_MODEL": "qwen-revision-2"}, run)
    assert original != _cache_key(facts, {**functions, "MODEL_REVISION": "commit-2"}, run)
    assert original != _cache_key(facts, {**functions, "SYSTEM_PROMPT": "prompt-v2"}, run)


def test_dashboard_financial_supplements_preserve_source_totals():
    adapter = object.__new__(ZipDatasetAdapter)
    source = [
        {"branch_id": "BR-001", "business_date": "2026-10-11", "transaction_type": "cogs", "amount": "120.00"},
        {"branch_id": "BR-001", "business_date": "2026-10-11", "transaction_type": "material_take", "amount": "30.00"},
        {"branch_id": "BR-001", "business_date": "2026-10-11", "transaction_type": "revenue", "amount": "200.00"},
    ]
    adapter._rows = lambda filename: iter(source)
    rows = list(adapter.fetch_dashboard_financial_supplements())
    assert len(rows) == 4
    amounts = {row["transaction_type"]: row["amount"] for row in rows}
    assert amounts["cogs_operational"] + amounts["cogs_non_material"] == 120
    assert amounts["material_posting"] + amounts["material_intech"] == 30
    assert all(row["derivation"].startswith("synthetic_allocation_v1:") for row in rows)


def test_dashboard_map_keeps_provinces_outside_the_old_marker_list():
    branch = {"branch_id": "BR-018", "branch_name": "Bandung", "province": "Jawa Barat", "register": 100, "provisioning": 50, "pi": 30, "ps": 25, "problems": 1, "productivity": 85, "revenue": 200, "cogs": 100, "material_take": 10}
    trends = {"categories": {key: [None] * 4 for key in ("cogs_operational", "cogs_non_material", "material_take", "material_posting", "material_intech")}}
    result = dashboard_presentation([branch], trends)
    assert result["regions"] == [{"id": "jawa-barat", "name": "Jawa Barat", "status": "healthy", "score": 95}]


def test_synthetic_target_uses_previous_month_only():
    adapter = object.__new__(ZipDatasetAdapter)
    def rows(filename):
        if filename == "operational_daily.csv":
            return iter([
                {"branch_id": "BR-001", "business_date": "2026-01-01", "register_count": "10", "pi_count": "2", "provisioning_count": "5", "ps_count": "3"},
                {"branch_id": "BR-001", "business_date": "2026-02-01", "register_count": "20", "pi_count": "4", "provisioning_count": "10", "ps_count": "6"},
            ])
        return iter([
            {"branch_id": "BR-001", "business_date": "2026-01-04", "transaction_type": "revenue", "amount": "100.00"},
            {"branch_id": "BR-001", "business_date": "2026-02-04", "transaction_type": "revenue", "amount": "200.00"},
        ])
    adapter._rows = rows
    targets = list(adapter.fetch_dashboard_targets())
    assert next(row for row in targets if row["month"] == "2026-02" and row["metric"] == "revenue")["value"] == "105.00"
    assert next(row for row in targets if row["month"] == "2026-03" and row["metric"] == "revenue")["value"] == "210.00"
    assert all(row["method"] == "synthetic_previous_month_plus_5pct_v1" for row in targets)


def test_comparison_period_and_zero_denominator():
    assert _comparison_dates(date(2026, 10, 1), date(2026, 10, 31)) == (date(2026, 9, 1), date(2026, 9, 30))
    assert _comparison_dates(date(2026, 11, 6), date(2026, 11, 6)) == (date(2026, 11, 5), date(2026, 11, 5))
    assert _delta(105, 100) == 5
    assert _delta(0, 0) is None


def test_missing_cogs_does_not_create_gross_profit():
    branch = {"branch_id": "BR-001", "branch_name": "A", "province": "Aceh", "register": 10, "provisioning": 5, "pi": 3, "ps": 2, "problems": 0, "productivity": 90, "revenue": 100, "cogs": None, "material_take": None}
    trends = {"categories": {key: [None] * 4 for key in ("cogs_operational", "cogs_non_material", "material_take", "material_posting", "material_intech")}}
    result = dashboard_presentation([branch], trends)
    assert result["finance"][1]["value"] == "—"


def test_qwen_v2_facts_use_only_project_indicator_result():
    row = {"project_code": "NFN-P-0001", "status": "At Risk", "status_meaning": "relative", "cost_used": 1.1, "progress_used": .7, "schedule_elapsed": 1.2, "budget_overrun_flag": True, "overdue_incomplete_flag": True, "missing_indicators": 0, "indicator_state_budget_progress_gap": "higher_relative_risk"}
    facts = project_v2_facts(row)
    messages = build_v2_messages(facts)
    assert facts["budget_used_pct"] == 110
    assert "Penggunaan anggaran telah melewati" in messages[1]["content"]
    assert "Tenggat rencana telah terlewati" in messages[1]["content"]
    assert "synthetic_reconstructed" not in messages[1]["content"]
