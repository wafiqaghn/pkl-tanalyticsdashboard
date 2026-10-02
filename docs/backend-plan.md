# Backend foundation plan

## Current architecture (inspected 2026-10-02)

The active UI path is `index.html -> dashboard/src/main.jsx -> DesignGallery -> useDashboard -> dashboardDemo -> dashboardViewModel`. It is a Vite/React 19 JSX application with no router, API client, backend, database, environment file, or state provider. `useDashboard` synchronously returns the demo fixture and must never be a production fallback. `AnalyticsDashboard.jsx` and `RegionalKpiOverlay.jsx` are inactive prototypes.

The supported reporting selections are a Jakarta civil day (`YYYY-MM-DD`) or whole month (`YYYY-MM`). The display is a fixed 2400x1200 command-center stage. Existing component prop shapes will be preserved by a frontend API view-model adapter.

## Target architecture

`SourceAdapter (Synthetic | Oracle read-only) -> raw PostgreSQL snapshot -> validation/normalization -> fact/master tables -> KPI services/metric tables -> FastAPI -> dashboard adapter -> existing React components`.

Oracle is intentionally a configuration-only, SELECT-only skeleton until official tables, keys, and data dictionary are supplied. PostgreSQL is the analytics source of truth; React only renders API view models.

## Delivery stages

1. Define data/KPI/API contracts and frontend inventory.
2. Add deterministic synthetic source for 65 stable branch IDs and January--September 2026 edge cases.
3. Add SQLAlchemy models, Alembic baseline migration, PostgreSQL compose service, provenance/import tracking, and constraints.
4. Implement idempotent extract/raw/validate/normalize/aggregate ETL.
5. Implement backend KPI services and FastAPI query endpoints.
6. Add unit, ETL, and API tests.
7. Replace the frontend demo provider with an explicit API provider and view-model adapter, including loading/error/empty/retry, branch selection, and a visible demo indicator.
8. Add frontend Playwright coverage and run the complete local flow.

## Planned files

- `backend/app/`: configuration, database/session, ORM models, adapters, ETL, KPI services, schemas, API, and entry point.
- `backend/migrations/`: Alembic schema baseline.
- `backend/tests/`: formula, source/ETL, and API coverage.
- `backend/docker-compose.yml`, `.env.example`, `backend/pyproject.toml`, `backend/README.md`.
- `dashboard/src/api/`: fetch client plus adapter; `useDashboard.js` and `DesignGallery.jsx` are the only active integration changes.
- `docs/`: inventory, data dictionary, KPI definitions, data/API contract, architecture, ETL, Oracle, and frontend integration.

## Database and flow

Schemas logically separate `raw` (snapshots/provenance), `master` (stable branch keys), `fact` (daily operational, financial/material transactions, projects, tickets), and `metric` (targets/daily/monthly KPIs). Every record carries source identity/import linkage where applicable. Money uses `NUMERIC`; timestamps are UTC and reporting dates are Asia/Jakarta civil dates.

The ETL is watermark-aware and idempotent: each source record has a source-system/source-record uniqueness constraint and each execution has a tracked import. Invalid rows are recorded as errors, not silently converted to zero. KPI service output always keeps `null` distinct from numeric zero.

## Test strategy

Formula tests cover missing input and zero denominators. ETL tests cover deterministic extraction, validation, raw provenance, duplicate source records, and reruns. API tests cover health, filters, comparison periods, empty/missing data, and structured errors. Frontend Playwright covers fetch success/loading/error/empty, branch selection/search, and period selection. Full visual verification remains separate from build/unit evidence.
