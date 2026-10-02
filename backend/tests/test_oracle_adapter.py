from datetime import date
from types import SimpleNamespace

from app.adapters.oracle import OracleSourceAdapter


def test_oracle_adapter_maps_demo_branch(monkeypatch):
    settings = SimpleNamespace(oracle_user="APP_SOURCE", oracle_password="secret", oracle_dsn="oracle:1521/FREEPDB1", oracle_schema="APP_SOURCE")
    monkeypatch.setattr("app.adapters.oracle.get_settings", lambda: settings)
    adapter = OracleSourceAdapter()
    monkeypatch.setattr(adapter, "_select", lambda *args: [{"branch_id": "BR-001", "branch_code": "BR-001", "branch_name": "Demo", "region": "Demo", "province": "Demo", "is_active": 1}])

    assert adapter.fetch_branches() == [{"branch_id": "BR-001", "branch_code": "BR-001", "branch_name": "Demo", "region": "Demo", "province": "Demo", "is_active": 1, "is_synthetic": True, "effective_from": date(2026, 1, 1), "effective_to": None, "source_record_id": "branch-br-001"}]


def test_oracle_schema_rejects_unsafe_identifier(monkeypatch):
    settings = SimpleNamespace(oracle_user="APP_SOURCE", oracle_password="secret", oracle_dsn="oracle:1521/FREEPDB1", oracle_schema="APP_SOURCE; DROP TABLE BRANCH")
    monkeypatch.setattr("app.adapters.oracle.get_settings", lambda: settings)

    try:
        OracleSourceAdapter()
    except ValueError as error:
        assert "identifier" in str(error)
    else:
        raise AssertionError("unsafe Oracle schema was accepted")
