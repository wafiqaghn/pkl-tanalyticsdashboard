# PKL Analytics Command Center

A React/Vite regional telecom dashboard with a fixed **2400 × 1200** room-screen composition. The public application is an explicitly labeled **demo**. Existing fixture values and narratives are not verified business observations, predictions, or XAI output.

## Run and verify

```sh
npm ci
npm run dev
npm run build
npm run lint
npm test
npm run test:e2e
```

Browser tests use installed Google Chrome by default. Alternatively install Playwright Chromium (`npx playwright install chromium`) and run `PLAYWRIGHT_CHANNEL=chromium npm run test:e2e`. Tests start Vite automatically when needed. On restricted systems, Chrome may require permission to run outside the filesystem sandbox.

With Vite running, `npm run capture:dashboard -- updated` captures 2400 × 1200, 1920 × 1080, and 3840 × 2160 screenshots under ignored `artifacts/updated/`. Baseline captures from the pre-cleanup implementation are retained locally under `artifacts/baseline/`. Browser tests also capture a 480 × 800 fit check in `artifacts/verified/`.

## Active rendering and data

```text
index.html → main.jsx → App → DesignGallery
                              ↑ useDashboard({ asOf })
                              ↑ dashboardViewModel
                              ↑ dashboardDemo
```

`DesignGallery` still renders seven KPIs, two quick-metric groups, the Indonesia map, two vertical panels, the date picker, and the bottom marquee. `AnalyticsDashboard` and `RegionalKpiOverlay` are inactive prototypes; their files are intentionally retained.

- `data/dashboardDemo.js`: original active fixture fields, with stable IDs and demo provenance. The six repeated vertical slots are presentation fixtures, not six business records.
- `config/mapMarkers.js`: existing image-relative positions/shapes. Business status comes from regional data.
- `config/dashboardLayout.js`: stage dimensions and one source of vertical card geometry.
- `styles/tokens.css`: scoped spacing/radius tokens; component CSS owns card interiors.
- `hooks/useDashboard.js`: explicit synchronous demo provider. No network request or silent production fallback exists.
- `lib/reportingPeriod.js`: validated date-only MTD and prior-month comparison periods.

The clock shows current Asia/Jakarta time. It is **not** a data-freshness indicator. The picker selects month-to-date through a calendar date; the previous-month period ends on the equivalent day, capped at month end. Selecting a period updates metadata, not fixture numbers. Existing `from yesterday` fixture captions are preserved and must not be interpreted as calculated MTD comparisons.

## Interaction and layout

The complete canvas scales uniformly to fit the viewport, with letterboxing when needed. It does not reflow into a mobile dashboard. The map asset and its stretched coordinate system are preserved.

Vertical panels retain their four-state automatic sequence (8 seconds operational, 10 seconds finance), with previous/next controls for all cards. Pause stops automatic advancement. The 32-second horizontal loop uses two equal groups; additional hidden copies fill a short list's loop width. Empty and single-item lists stay static. Pausing horizontal motion switches to a readable scrolling list; resuming restarts the loop. Use Left/Right or Home/End when its viewport is focused. Reduced-motion users get static/manual controls automatically.

## Boundaries

This milestone implements frontend cleanup only. There is no backend, database, authentication, import job, business KPI calculation, ML model, or SHAP explanation. No business observations are fabricated. No application dependency versions were upgraded; Playwright is development-only.

See [the audit](docs/dashboard-audit.md) and [the data contract and backend roadmap](docs/data-contract.md). Future real data must be private behind an access gateway protecting **both** UI and API, with origin bypass prevented. Database credentials must never enter frontend code or any `VITE_` variable. Environment files are ignored except `.env.example` files.
