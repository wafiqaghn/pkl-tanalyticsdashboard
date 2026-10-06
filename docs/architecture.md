# Architecture

The production boundary is `Oracle (read-only) -> adapter -> ETL -> PostgreSQL analytics -> FastAPI -> React`. Local development replaces only the adapter with deterministic synthetic data. Oracle is never called by React and React never owns a KPI formula.

PostgreSQL namespaces: `raw` holds import runs and raw payload provenance; `master` holds stable branches; `fact` holds daily/transaction observations; `metric` is reserved for persisted aggregates/targets. The current implementation calculates the initial dashboard query on demand; materialized daily/monthly KPI rows are the next migration once source field semantics are approved.
