# Comprehensive project audit

Audit date: 29 September 2026. Scope: repository source, configuration, tests, assets, and production build. The date filter follow-up removes range selection and leaves day/month modes only.

## 1. Executive summary

This is a runnable Vite + React 19 dashboard demo, not a full-stack application. The active screen is a deliberately fixed 2400x1200 command-centre composition which scales uniformly; it is not a reflowing mobile dashboard. The active data source is synchronous, hard-coded demo data. There is no route system, network/API client, backend, database, authentication, or environment-based integration in the inspected source.

The code has several good foundations: clear active entry point, a local GeoJSON map, explicit demo provenance, date-only validation, shared display components, cleanup of timers/listeners, and unit/E2E coverage. The date filter now supports exactly one day or one full month; range selections are rejected. The highest maintenance waste is two inactive, self-contained prototype implementations (`AnalyticsDashboard` and `RegionalKpiOverlay`) plus their static asset branch.

Verification performed: `npm run build` passed; `npm test` passed (11 tests); `npm run check` completed with 5 warnings, all in inactive `AnalyticsDashboard.css`. Browser test output showed the principal cases passing; **NEEDS VERIFICATION:** retain a complete CI result/artifact for all 15 Playwright cases, because the collected terminal output ended before its final aggregate line.

## 2. Current architecture

```text
index.html
  -> dashboard/src/main.jsx (App; no router)
    -> DesignGallery.jsx (active page/composition and UI state)
      -> useDashboard({ periodSelection })
        -> reportingPeriod.js (validated civil-date metadata)
        -> dashboardDemo.js (hard-coded demo records)
        -> dashboardViewModel.js (marker/status view-model)
      -> StatCard / MetricGrid / DatePicker
      -> IndonesiaRiskMap (lazy chunk)
        -> local indonesia-38-provinces.geojson + d3-geo
        -> StatusIndicator
      -> AnimasiVertikal -> RegionalCard -> RiskBreakdownList + HealthGauge
      -> AnimasiHorizontal -> HealthGauge
```

There is no Database -> API -> frontend runtime path today. Current data flow is `dashboardDemo` -> `useDashboard` spreads reporting metadata -> `dashboardViewModel` merges region statuses into marker configuration -> component props -> cards/map/animations. Display transformation is mostly appropriately in `dashboardViewModel` and fixture construction, rather than repeatedly in the active page. `AnimasiHorizontal` still maps the regional card model into a flatter alert model, but it consumes the same source fixture and is presentation-specific.

Folder responsibilities: `components/` has both active UI and legacy prototypes; `config/` has layout, status and marker configuration; `data/` is demo data; `hooks/` has dashboard and motion preference hooks; `lib/` holds date, geometry and view-model logic; `styles/` holds fonts/tokens; `assets/` contains fonts, map image, licensed GeoJSON; `tests/` covers pure logic and browser behaviour. No `pages/`, `services/`, route folder, backend, migration, or deployment manifest was found.

## 3. What is already good

- **KEEP:** `main.jsx`, `DesignGallery.jsx`, `useDashboard.js`, `dashboardViewModel.js`, `reportingPeriod.js`, `provinceGeometry.js`, `statusConfig.js`, `dashboardLayout.js`. Responsibilities are understandable and tests cover important pure behaviour.
- **KEEP:** local `assets/maps/indonesia-38-provinces.geojson` and its `DATA_LICENSE.md`. The map no longer depends on the legacy raster asset at runtime.
- **KEEP BUT IMPROVE:** `DatePicker.jsx` uses validated `YYYY-MM-DD`, UTC-only civil-date arithmetic, Jakarta “today”, focus restoration, Escape and keyboard trapping. This directly mitigates the reported `Expected YYYY-MM-DD` class of errors.
- **KEEP:** `useMotionPreference`, interval cleanups in `DesignGallery`/`AnimasiVertikal`, and `ResizeObserver` cleanup in `AnimasiHorizontal`; no confirmed timer/listener leak was found.
- **KEEP:** `tests/reportingPeriod.test.js`, `tests/provinceGeometry.test.js`, and `tests/dashboard.spec.js`. They cover leap dates, geometry immutability, reduced motion, empty states, fixed-stage containment and map path count.
- **KEEP:** `framer-motion`, `d3-geo`, React, Vite and Biome are necessary for the present implementation. Playwright is justified as development-only visual/interaction regression coverage.

## 4. Critical problems

| Type               | Finding                                                                                                                   | Where                                                                                  | Impact and action                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RESOLVED           | Date filtering is day/month only; clicking another day replaces the current selection and unsupported modes are rejected. | `components/DatePicker.jsx`, `lib/reportingPeriod.js`, `tests/reportingPeriod.test.js` | Regression coverage verifies one selected day, month mode, and rejection of unsupported modes.                                                               |
| TECH DEBT          | Active dashboard values do not change after a period selection; only demo metadata changes.                               | `hooks/useDashboard.js`, `data/dashboardDemo.js`                                       | Acceptable for explicitly labelled demo, incorrect if presented as live reporting. **KEEP** demo behaviour until API contract exists; do not fake filtering. |
| TECH DEBT          | Two old visual implementations contain separate hard-coded dashboard data, CSS, external Figma assets and map image.      | `AnalyticsDashboard.*`, `RegionalKpiOverlay.*`                                         | Medium maintenance and bundle/source confusion. **DELETE CANDIDATE**, but only after owner confirms they are not intended Figma references.                  |
| NEEDS VERIFICATION | No production deploy config, access gateway, backend or environment example is in this repository.                        | repository root                                                                        | Cannot assess deployment/security architecture from source.                                                                                                  |

## 5. Frontend audit and file decisions

| Area/file                                                                                       | Classification                        | Reason                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/DesignGallery.jsx`                                                                  | KEEP BUT IMPROVE                      | Correct composition owner; it owns popover, period and scale state. Extract no component now. When API arrives, it should render provider loading/error/empty states rather than destructuring only `data`.       |
| `components/DatePicker.jsx`                                                                     | KEEP                                  | Accessible day/month picker; selecting another day replaces the current choice.                                                                                                                                   |
| `components/IndonesiaRiskMap.jsx`                                                               | KEEP BUT IMPROVE                      | Appropriate vector map and lazy loading. Hoist `provinceByName` outside component and replace `foreignObject` only if cross-browser testing exposes a need; current cost is small (38 paths, 9 markers).          |
| `components/AnimasiVertikal.jsx`                                                                | KEEP                                  | Clear rendering responsibility and controlled/uncontrolled behaviour. `variant` preview compatibility is not active; do not redesign before a real requirement.                                                   |
| `components/AnimasiHorizontal.jsx`                                                              | KEEP BUT IMPROVE                      | Handles 0/1/many items and reduced motion. It creates duplicate DOM intentionally for seamless marquee; this is not dead code. Consider an explicit pause control only if motion becomes user-facing requirement. |
| `StatCard`, `MetricGrid`, `RegionalCard`, `RiskBreakdownList`, `HealthGauge`, `StatusIndicator` | KEEP                                  | Useful visual composition boundaries. No harmful prop drilling: data crosses only one or two layers.                                                                                                              |
| `RegionalCardGrid.jsx`                                                                          | NEEDS VERIFICATION / DELETE CANDIDATE | No production import found. It is small and may be future layout work; confirm intent before deletion.                                                                                                            |
| `AnalyticsDashboard.*`, `RegionalKpiOverlay.*`                                                  | DELETE CANDIDATE                      | No production import found; they duplicate dashboard concepts and retain unreachable remote Figma URL/image branches. Archive externally if visual reference is needed.                                           |
| `assets/map-background.png`                                                                     | DELETE CANDIDATE                      | Imported only by inactive `RegionalKpiOverlay`. 227 KB; do not remove until that prototype decision is approved.                                                                                                  |
| `config/mapMarkers.js`                                                                          | KEEP BUT IMPROVE                      | `x/y` and initial type are stale presentation fields: active vector map ignores x/y and view-model overrides type. Remove those fields only with API/map-model cleanup.                                           |
| `data/dashboardDemo.js`                                                                         | KEEP BUT IMPROVE                      | Correctly labelled demo, but contains display strings and fixture-calculated scores. Keep it as fixture; do not allow it as production fallback.                                                                  |

No unused imports were reported by Biome. No active component has a confirmed unnecessary `useEffect`, derived-state bug, or repeated API request: there are no requests.

## 6. CSS/UI audit

Active CSS is component-scoped through stable prefixes (`fix`, `ah`, `av`, `dp`, `indonesia-map`, `health-gauge`, `status-indicator`), which avoids major cascade collision. `styles/tokens.css` defines spacing/radius tokens only inside `.fix`; active component CSS sensibly owns its own interiors. It is large enough to benefit from adding a **small** colour/text token layer, not a full token system: status colors currently repeat between `statusConfig.js`, CSS, and legacy CSS.

The fixed canvas with absolute/grid geometry is intentional for a room screen. It is fragile for ordinary responsive web use but not a bug under the documented fixed-stage requirement. At 480x800 it scales instead of reflowing; content is visually very small. This is **NOT A REAL PROBLEM** for a wallboard, and **HIGH** only if mobile operation is a product requirement.

Confirmed lint warnings: three `!important` height overrides and two descending-specificity warnings in inactive `components/AnalyticsDashboard.css`. Action: delete the whole prototype after approval; do not spend time cleaning dead CSS first. No active `!important` was found. No active CSS custom-property conflict was confirmed.

## 7. Date and filter audit

The current parser correctly rejects non-date, malformed, and impossible calendar dates. It keeps civil dates as strings and avoids local timezone parsing; that is the correct direction. The remaining mismatch is product scope, not the `Expected YYYY-MM-DD` validation itself.

Adopt this single contract:

```json
{ "mode": "day", "date": "YYYY-MM-DD", "timezone": "Asia/Jakarta" }
{ "mode": "month", "month": "YYYY-MM", "timezone": "Asia/Jakarta" }
```

Frontend sends only mode + date/month as query parameters. Backend validates strict formats, derives inclusive `start`/`end` in `Asia/Jakarta`, and returns them in metadata. Do not send JavaScript `Date`, ISO timestamp, browser locale text, or client-calculated period boundaries. The backend should use half-open timestamp predicates internally (`>= start local midnight`, `< next local midnight`) while API metadata remains date-only.

## 8. Map audit and decision

The active map is **not** a static image: `IndonesiaRiskMap.jsx` renders 38 local GeoJSON province paths through `d3-geo`, then places status markers at geographic centroids. It supports dynamic marker status and is responsive inside the fixed stage. The static PNG is only an inactive prototype dependency.

For this project, the sensible approach is **C: GeoJSON rendered as SVG with the existing `d3-geo` projection**, plus backend region IDs and status/metric data. It is sufficient for 38 provinces, accessible as a labelled SVG, light enough, and avoids the complexity of tile providers, pan/zoom engines and GIS lifecycle. Canvas gives no practical win at this feature count. A full mapping library is **DO NOT BUILD YET** unless requirements add pan/zoom, thousands of points, base tiles, geocoding, or drilldown navigation. SVG self-rendering without `d3-geo` is worse because projection/path generation already works here.

Migration plan: retain canonical GeoJSON -> add a backend `region_id` matching a documented map feature mapping -> API returns region status/value -> view-model joins API data to map IDs -> optionally add province `tabindex`, click/tooltip and fill colour -> add zoom/pan only after user workflow confirms it. Trade-off: SVG remains simple and maintainable; interactive GIS features later cost design, accessibility and data governance work.

## 9. Backend readiness and API/data flow

Current classification: KPI, quick metric, finance, regional cards, alerts and regions are **HARDCODED/MOCKED/FRONTEND-CALCULATED** demo fixtures. GeoJSON is **STATIC**. The provider is not **BACKEND-READY** in implementation, but its `data` shape and `reportingPeriod` metadata are useful starting points.

Recommended minimum endpoint, not a large endpoint suite:

| Method/path                             | Purpose                                                                      | Input                                                                                                                  | Output                                                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/dashboard`                    | Return one fully aggregated dashboard view for selected day/month.           | `mode=day&date=YYYY-MM-DD` or `mode=month&month=YYYY-MM`; authenticated context; optional `regionId` only when needed. | `{ meta, kpis, quickMetrics, finance, regions, operationalCards, financeCards, alerts }`, numeric raw values plus display metadata/status. |
| `GET /api/dashboard/regions/{regionId}` | **LIKELY LATER** detail/drill-down only after clicking a region is designed. | region ID plus same period contract.                                                                                   | Region trend/detail records; do not build now.                                                                                             |

Ideal flow: UI selection -> validated query -> authenticated API -> backend derives period and authorizes scope -> database aggregation -> response with `generatedAt`, `sourceUpdatedAt`, availability and region IDs -> client formatter/view-model -> cards/map. Backend owns aggregation, KPI targets, comparison, severity/status rules and period filtering. Frontend owns interaction state, rendering, animation, local display formatting and map join only.

Loading/error/empty readiness is incomplete for real API: a map lazy-load fallback exists, and animation lists show empties, but `useDashboard` always returns success and `DesignGallery` has no API loading, retry, timeout, invalid-filter, partial-data, missing-region or missing-image state. Add these together with the fetch layer, not before it.

## 10. Database readiness

**REQUIRED NOW (when backend begins):** `regions(id, name, province_code, active)`, a timestamped atomic operational/financial fact source keyed by region and observation time, and a reporting aggregation/query layer that returns period totals and status. Store raw numeric amounts/counts/ratios and units/currency; never store UI strings such as `Rp 58.2B` as the analytical source.

**LIKELY LATER:** `metric_definitions`/targets, incident/ticket facts, daily aggregate/materialized aggregate table once query volume proves it, and audit/import run metadata (`source_updated_at`, `generated_at`, source version). Index facts by `(observed_at, region_id, metric_id)` or match the real source query pattern. Use a stable map-compatible `province_code`/canonical region ID.

**DO NOT BUILD YET:** generic report builder, arbitrary range schema, event sourcing, ML/XAI tables, a map tile database, or an enterprise permissions matrix. Authentication/roles are **NEEDS VERIFICATION** because no identity requirement or source exists.

## 11. Performance audit

| Severity           | Finding                                                                                                                | Evidence / action                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| HIGH, conditional  | ~1.5 MB of local font assets are emitted as 14 font files, while the active page uses several families/weights.        | Build output. Subset/consolidate only fonts actually used and preload the first critical weight after visual verification. |
| MEDIUM             | Initial main JS gzip is 117.78 kB and the lazy map chunk is 39.66 kB gzip; map lazy loading already isolates `d3-geo`. | Keep current split. Do not add bundle tooling until growth continues.                                                      |
| LOW                | `IndonesiaRiskMap` rebuilds a `Map` from 38 features on each render.                                                   | Hoist to module scope or `useMemo` when touching map code; negligible today.                                               |
| LOW                | Marquee intentionally duplicates cards/groups and uses `will-change`.                                                  | Necessary for continuous motion; reduced-motion/manual states mitigate it. Recheck with much larger alert data.            |
| NOT A REAL PROBLEM | 38 SVG paths, nine markers, current status animation, date/calendar calculation, and seconds clock.                    | Small bounded DOM/work. No micro-optimization recommended.                                                                 |

No duplicated API requests, expensive per-render sort/filter, leaked event listener, or uncontrolled render chain is confirmed in active code.

## 12. Security audit

**CONFIRMED:** no secrets, API calls, `VITE_` variables, browser storage usage, auth implementation or database credentials were found. `.gitignore` excludes `.env*` except examples. Therefore no exposed-secret vulnerability is evidenced.

**POTENTIAL (when backend is added):** client-only date validation is insufficient; validate/authorize filter and region inputs server-side. Public Vite variables must contain only public configuration. Serve UI and API through an authenticated gateway or equivalent that prevents direct API bypass; return safe error messages and use a strict CORS allowlist if cross-origin. Avoid `dangerouslySetInnerHTML`; none was found.

**NOT ENOUGH INFORMATION:** authentication model, authorization scope, CORS policy, transport/TLS, rate limits, data classification, server logs and deployment secrets.

## 13. Waste / redundant code and deletions

| What / where                                                | Why wasteful                                                                                                 | Impact                                                      | Action                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------- |
| `AnalyticsDashboard.jsx/.css`                               | Entire inactive dashboard, its hard-coded data and remote Figma asset URL duplicate active responsibilities. | Source/CSS audit noise; Biome warnings.                     | DELETE after owner approval.                                   |
| `RegionalKpiOverlay.jsx/.css` + `assets/map-background.png` | Inactive alternate overlay and 227 KB image duplicate present map/KPI display.                               | Bundle unaffected today (not imported), repository clutter. | DELETE after owner approval.                                   |
| `RegionalCardGrid.jsx`                                      | No import found.                                                                                             | Tiny, but ambiguous unused code.                            | KEEP until intent is confirmed, then DELETE if no roadmap use. |
| `MAP_MARKERS.x/y` and baseline `indicatorType`              | Active geographic map computes centroid; view-model overwrites type.                                         | Misleading config fields, not runtime cost.                 | REFACTOR together with a canonical map-ID contract.            |
| Period modes                                                | Only day and month are supported; unsupported modes are rejected.                                            | Keeps the future API contract unambiguous.                  | KEEP; regression-test day/month and rejection of other modes.  |

No active duplicate CSS/component needs merging now. Do not delete animation duplication: it is intentional marquee mechanics.

## 14. What should not change yet

- Keep JavaScript/JSX; no conversion to TSX is justified by this small stable codebase.
- Keep the current local SVG/GeoJSON map and `d3-geo`; do not add Leaflet/Mapbox/Canvas.
- Keep local React state; do not add Redux, Zustand or another state library.
- Keep one dashboard endpoint as the first backend surface, rather than one endpoint per card.
- Keep fixed-stage scaling if this remains a room-screen product. Build a separate operator/mobile view only after that user journey is confirmed.
- Do not replace the demo values with fabricated calculations or silently use them as API fallback.

## 15. Recommended architecture

```text
React fixed-stage UI
  -> feature/dashboard: selection + provider state
  -> services/dashboardApi: one authenticated query contract
  -> API: period validation + authorization + aggregation
  -> relational facts + regions + metric definitions

Client only: UI state, display formatting, map join, animation
Server: period derivation, raw-to-KPI aggregation, comparisons, status, access control
```

When implementation starts, introduce `features/dashboard/` only if it reduces active-component coupling: `DashboardScreen`, `useDashboardQuery`, `dashboardApi`, `dashboardViewModel`. Keep present reusable visual components in `components/`. This is a small feature boundary, not an enterprise module system.

## 16. Documentation plan

| Document                                                             | Purpose / contents                                                                               | Priority             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------- |
| `README.md`                                                          | Run, verify, demo boundary, fixed-stage intent. Already present; update when API becomes real.   | MUST HAVE            |
| `docs/COMPREHENSIVE_PROJECT_AUDIT.md`                                | This evidence-based decision record, roadmap and non-goals.                                      | MUST HAVE            |
| `docs/DATE_CONTRACT.md` (or revise existing `docs/data-contract.md`) | Day/month payload, timezone, validation, comparison and API examples. Avoid duplicate documents. | MUST HAVE before API |
| `docs/ARCHITECTURE.md`                                               | Active rendering/data flow and ownership once backend exists.                                    | SHOULD HAVE          |
| `docs/API.md` + `docs/DATA_MODEL.md`                                 | Endpoint schema/error states and minimal data model, created together with backend work.         | SHOULD HAVE          |
| `docs/MAP.md`                                                        | GeoJSON provenance, ID mapping and interaction policy when API map data is wired.                | SHOULD HAVE          |
| `docs/FRONTEND.md`, `BACKEND.md`, `DEPLOYMENT.md`                    | Separate guides only when more than one contributor/deploy target makes them useful.             | DO NOT BUILD YET     |

## 17. Prioritized roadmap

### Phase 0 — Correctness contract

Objective: make filter behaviour match the product requirement. **Complete:** `DatePicker.jsx`, `reportingPeriod.js`, `DesignGallery.jsx`, associated tests and `docs/data-contract.md` now support only one day or one full month. Selecting another day replaces the selection; unsupported period modes are rejected. Unit and browser tests pass. Result: unambiguous API-ready selection.

### Phase 1 — Remove confirmed dead prototypes

Objective: remove audit noise and duplicate designs. Files: inactive prototype JSX/CSS and raster asset. Tasks: confirm reference value, remove as one coherent change, rerun check/build/tests. Dependency: owner approval. Risk: losing a Figma reference. Result: active architecture is obvious and lint warnings disappear.

### Phase 2 — Data contract and feature boundary

Objective: define the real data payload before a backend framework is chosen. Files: existing data contract documentation; later `services/` or `features/dashboard/`. Tasks: choose canonical IDs/numeric units/status ownership and API response; preserve demo provider behind an explicit adapter. Dependency: Phase 0. Risk: premature schema. Result: one stable interface.

### Phase 3 — Backend preparation

Objective: supply real aggregated data securely. Files: backend repository/service **NEEDS VERIFICATION**. Tasks: implement `GET /api/dashboard`, server validation, access control, source freshness metadata and error semantics; then replace demo provider. Dependency: Phase 2 and source-system access. Risk: business metric definitions are unknown. Result: real data, no silent demo fallback.

### Phase 4 — Map data connection

Objective: bind canonical regional API data to existing GeoJSON. Files: map config/view-model/API response. Tasks: document feature-to-region ID mapping; support unavailable/partial state; add click/tooltip only if user need exists. Dependency: Phase 3. Risk: province versus operational-region granularity mismatch. Result: truthful dynamic map.

### Phase 5 — UX/performance/production readiness

Objective: make real-data operation reliable. Files: provider/UI states, font assets, deployment config **NEEDS VERIFICATION**. Tasks: loading/error/empty/retry, input observability, font subsetting, full CI browser results, deploy/security controls. Dependency: real API and hosting choice. Risk: optimising a demo prematurely. Result: production-ready path, not merely a visual demo.

## 18. Exact next actions

1. **Priority P1 — Effort Small — Impact Medium — Dependency: owner decision:** decide whether `AnalyticsDashboard`, `RegionalKpiOverlay`, `RegionalCardGrid` and `map-background.png` are retained visual references. Delete only the confirmed obsolete group.
2. **Priority P1 — Effort Medium — Impact High — Dependency: business owner/data owner:** define exact KPI formulas, units, data freshness and the canonical region ID list; update one data contract document.
3. **Priority P2 — Effort Medium/Large — Impact High — Dependency: action 2:** implement one authenticated aggregated dashboard endpoint and real provider states. Do not add a state-management library.
4. **Priority P2 — Effort Medium — Impact Medium — Dependency: endpoint region IDs:** wire API region status/values to the existing GeoJSON map, then validate unavailable/partial records.
5. **Priority P3 — Effort Small/Medium — Impact Medium — Dependency: visual baseline:** consolidate/subset font assets and retain full E2E artifacts in CI.
6. **Priority P3 — Effort Large — Impact conditional — Dependency: confirmed mobile user journey:** design a separate responsive operator view. Do not distort the room-screen composition preemptively.

Approval is required before any code refactor or deletion. This audit intentionally stops at documentation and roadmap.
