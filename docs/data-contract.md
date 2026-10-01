# Data contract and gated backend roadmap

## Current provider contract

`useDashboard({ periodSelection })` returns `{ data, status: "success", error: null }`. The supported selection is `{ mode: "day", date: "YYYY-MM-DD" }` or `{ mode: "month", month: "YYYY-MM" }`. Other modes are rejected. It is explicitly a demo-only provider; there is no environment-controlled or error-triggered substitution of fixtures for real data.

`data` contains `kpis`, `quickMetrics`, `finance`, `regions`, `operationalCards`, `financeCards`, `alerts`, `markers` (presentation join), and `meta`:

```text
schemaVersion: 1
mode: "demo"
asOf: end of selected period
periodMode: "day" | "month"
period: inclusive { start, end } boundaries
comparisonPeriod: previous day for a single-day selection, or previous full month for month mode
timezone: "Asia/Jakarta"
sourceUpdatedAt: null
generatedAt: null
availability: "demo"
```

Do not assign today's clock time to `sourceUpdatedAt`. Fixtures have no verified observation timestamp. All original active numeric strings and explanations remain unchanged, including inconsistent prototype captions.

Current card props intentionally preserve display-ready shapes:

- KPI: `{ key, label, value, badge, foot, metric, color, availability }`.
- Quick/finance metric: `{ key, title, value?, delta?, label?, negative?, materials?: [{ key, title, value, comparisons: [{ period, value }] }], availability }`. The fifth right-side Material tile contains rupiah totals for material issue, material posting, and Intech material, each compared with yesterday, last week, and last month. Current values are illustrative demo data only, with no verified observation timestamp or live source.
- Region: `{ id, name, status, availability }`.
- Vertical card: `{ id, regionId, title, sectionTitle, items: [{ label, value, tone, arrow }], score, status, summary, explanationSource }`.
- Alert card: `{ id, regionId, city, register, provisioning, pi, productivity, score, status, summary, explanationSource }`.

Vertical repeated slot IDs identify presentation slots, not business records. Horizontal duplicate groups/copies are rendering-only. `items=[]` means empty; omitted animation items retain legacy fixture defaults. DatePicker accepts only day or month selections via `value`; in day mode each click replaces the one selected date and `onApply` returns a single-day selection. Month mode returns a full-month selection. `onCancel` closes without applying. StatusIndicator supports healthy/watch/moderate/critical/unavailable and retains its legacy icon branch.

`dashboardViewModel` joins business statuses to static map positions. Missing regions map to unavailable, never an assumed critical/healthy status. Future numeric API records must be mapped and formatted here; the existing demo strings must never be parsed into fabricated source observations.

## Data inventory and ownership

| Original structure                                                       | Consumer                                                                | Classification / future source                                                                    |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| KPI                                                                      | Seven headline cards                                                    | Analytics: regional financial/operational observations, approved targets; project counts deferred |
| QUICK_METRICS                                                            | Left 3 × 2 grid                                                         | Cleaned operational counts; derived comparisons/productivity after definitions                    |
| REVENUE                                                                  | Right quick: 2 × 3; finance cards: four metric tiles plus Finance Score | Material values and comparisons are demo-only; regional cards retain score and explanation        |
| CLOCK                                                                    | Clock and live/date label                                               | Presentation time plus future source freshness; never a business table                            |
| MAP_MARKERS                                                              | Map indicators                                                          | Region identity/status from data; percentages/shapes frontend presentation                        |
| riskItems/domainData                                                     | Vertical panels                                                         | Regional analytics plus demo score/narrative; not predictions                                     |
| DATA                                                                     | Horizontal alerts                                                       | Regional assessments/alerts; provenance required before rule/ML labeling                          |
| Vertical six slots / marquee copies                                      | Animation infrastructure                                                | Presentation only, no entities                                                                    |
| Calendar weekdays/day grid                                               | DatePicker                                                              | Locale/civil-date generation                                                                      |
| Status icons/colors/variant labels                                       | Visual primitives                                                       | Presentation only                                                                                 |
| Inactive KPI_DATA, DISTRICT_DATA, HORIZONTAL_METRICS, inline alert/clock | AnalyticsDashboard prototype                                            | Not source records; do not seed                                                                   |
| Inactive RegionalKpiOverlay.metrics                                      | Overlay prototype                                                       | Duplicate demo/presentation metadata; do not migrate                                              |

No project objects, finance transactions, tickets, model artifacts, SHAP contributions or imports currently exist.

## Reporting rules

Day mode covers only the selected date and compares with the previous date. Month mode covers the full selected month and compares with the previous full month. Backend timestamp predicates should use an exclusive boundary at the start of the following Jakarta day.

The current demo fixtures have no observation dates, so changing the period updates reporting metadata but does not recalculate fixture metric values. Real historical filtering requires dated source observations and approved aggregation rules.

- Sum flow observations only when their grain and overlap rules support summation.
- Backlog and other stocks require as-of observations, not sums of daily snapshots.
- Compute ratios from aggregated numerators/denominators, not averages of percentages.
- Missing values remain unavailable, not zero; a zero comparison denominator produces no percentage change.
- RE, PI, PS, productivity, exposure, net revenue, health/finance score and risk thresholds require source-owner definitions before implementation.
- Do not infer net income from revenue minus COGS alone, or mix regional and project totals.

## Future aggregate API

Initially implement only `GET /api/dashboard?asOf=YYYY-MM-DD&regionId=...` and `GET /api/health`.

```text
DashboardPayload = {
  kpis: Metric[], quickMetrics: Metric[], finance: Metric[],
  regions: RegionStatus[], operationalCards: RegionalCard[],
  financeCards: RegionalCard[], alerts: AlertCard[],
  meta: { schemaVersion, mode, asOf, period, comparisonPeriod,
          timezone, sourceUpdatedAt, generatedAt, availability }
}
Metric = { key, value|null, unit, comparison|null, comparisons?: { previousDay: percentage|null, previousWeek: percentage|null, previousMonth: percentage|null }, target|null, status, availability }
RegionalCard = { id, regionId, domain, metrics[], score|null,
                 status, summary|null, explanationSource }
RegionStatus = { id, name, status, availability }
AlertCard = { id, regionId, domain, severity, metrics[], score|null,
              summary, detectedAt, explanationSource }
```

Exact currency values serialize as decimal strings. Presentation labels, ordering, positions, shapes and number formatting remain client-owned. An adapter must bridge this future numeric contract to current view props. Do not claim the demo DTO is already the production wire format.

The Material tile should map sourced API observations into rupiah totals with percentage comparisons for the previous day, week, and month. Until source, observation dates, comparison aggregation rules, and material category definitions are approved, retain explicitly labeled demo values and do not present them as current verified observations.

Invalid parameters → 400; unknown region → 404; valid empty period → 200 with unavailable metrics/empty lists; unavailable database → 503 with a structured code/message/request ID. One response uses one reporting period and consistent source revision. Private data must never enter public caches.

Only add region/project detail lists, alert pagination, imports and prediction/explanation endpoints when a consuming capability requires them. Dashboard prediction/explanation summaries can remain embedded in the aggregate endpoint.

## Future frontend fetch behavior

Replace the provider inside useDashboard using native fetch. Key requests by reporting date/region, abort obsolete requests and ignore stale responses. Keep panel dimensions while loading. Initial errors offer retry. A refresh error may retain the last successful same-period data with a stale indicator, but a newly selected period must not show prior-period values under its label. Empty data stays empty.

Poll the current period every 60 seconds while visible; historical periods do not poll. Use in-memory cache only and clear private data when access expires. No production demo fallback. Prefer same-origin `/api`; otherwise use an explicit origin allowlist. Public frontend configuration can include `VITE_API_BASE_URL`, never `DATABASE_URL` or secrets. Vite client environment variables are bundled publicly: https://vite.dev/guide/env-and-mode.

## Architecture and data stages

```text
Public deployment → React/Vite demo fixtures
Private deployment → access gateway → React/Vite → REST/Express
                                               → services → Prisma → PostgreSQL
Source → retained raw → validated clean → analytics/KPI
      → optional ML → optional XAI → alerts → dashboard API → frontend
```

Keep source imports and CPU-heavy prediction/explanation jobs outside dashboard requests. Python arrives only when model/data requirements justify it. Rules and analytics work without ML.

## Proposed relational model (not created)

| Table                                           | Purpose / fields                                                                         | Source and relationships                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| regions                                         | ID, source code, name, type, optional parent                                             | Master/source data; self hierarchy                                  |
| regional_financials                             | Region/date/currency, revenue, COGS, source net income, provenance                       | Region FK; cleaned observations, unique source grain                |
| regional_operations                             | Region/date, approved source counts, ratio numerators/denominators, provenance           | Region FK; final columns wait for source dictionary                 |
| alerts                                          | Region/domain/severity, evidence, summary, detected/resolved times, period, rule version | Calculated by approved rules; optional later prediction FK          |
| data_imports (when ingestion starts)            | Source/checksum/raw reference/status/counts/timestamps                                   | Provenance for cleaned records                                      |
| metric_targets (when supplied)                  | Scope/metric/period/value/unit                                                           | Approved targets, not inferred demo strings                         |
| risk_predictions (later)                        | Region/as-of/horizon/model version/prediction/input reference                            | ML-generated; region/input lineage                                  |
| xai_explanations (later)                        | Prediction FK/method/version/baseline/contributions/output scale                         | XAI-generated, tied to exact prediction                             |
| projects and project observation tables (later) | Source ID, region link, dates/status and source-grain observations                       | Only after real project records and aggregation relationships exist |

Use exact decimals for money, civil dates for reporting grain, UTC timestamps for events and unique constraints for import idempotency. Store raw files immutably with import references. No KPI/dashboard snapshot tables until performance or historical reproducibility requires them. Never seed production with fixture metrics or an invented regional hierarchy.

## Incremental follow-up phases

| Phase             | Files / dependencies                                                                                             | Result and gate                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1 — implemented   | Active frontend components, fixtures, config, hook, tokens, date helpers, gauge, tests/docs; dev-only Playwright | Preserved visual composition and truthful demo; inactive prototype files/map untouched  |
| 2 — backend       | backend/package.json; src/app.js, server.js, config/env.js, middleware/errorHandler.js; Express                  | Validated configuration and health endpoint; gateway design before real deployment      |
| 3 — database      | Prisma configuration/schema/migrations, src/db/client.js; PostgreSQL and pinned compatible Prisma packages       | Master data/approved observation model; source definitions required, no fake seed facts |
| 4 — dashboard API | routes/dashboard.js, services/dashboardService.js, serializers and tests/dashboard.test.js                       | One consistent aggregate payload; metric formula/period contracts approved              |
| 5 — integration   | dashboard/src/api/dashboardClient.js, useDashboard.js, vite.config.js and placeholder env examples               | Existing UI consumes API; loading/error/empty/stale/auth transitions verified           |
| 6 — imports       | Source-specific adapters, validators and background jobs                                                         | Real traceable input; source identifiers, mappings and rejection rules approved         |
| 7 — analytics     | Metric calculators and rule alerts                                                                               | Reconciled MTD facts; zero/missing/stock/ratio semantics tested                         |
| 8 — ML            | Separate Python pipeline, feature/model tests, risk_predictions                                                  | Sufficient history/labels; holdout evaluation and leakage checks                        |
| 9 — XAI           | Explanation pipeline, xai_explanations                                                                           | Versioned explanations, correct output scale, no causal claims                          |
| 10 — hardening    | CI/deployment config, gateway integration, monitoring, restore runbook                                           | Protected origin, migrations/recovery tested; operational ownership defined             |

Later phases do not require replacing DesignGallery, map assets or animation structures. Configure gateway protection for both the private frontend and API, disallow direct origin bypass, and keep the public deployment on explicit demo data. Authentication, validation and secrets handling start with their relevant phase, not at the end.

NOW: UI/data separation and definitions. NEXT: real regional observations, finance/count metrics and rule-based alerts. LATER: approved targets, SLA/downtime/productivity, project tracking, evaluated forecasts/anomaly/delay/cost models, then SHAP. Counterfactual/what-if analysis requires separate feasible-action constraints; SHAP alone is insufficient.
