# Integrated analytics plan

This plan is based on the current application, not a replacement design. The
primary screen is `dashboard/src/components/DesignGallery.jsx`; its existing
KPI cards, map, two vertical branch-card rails, finance panel, alert rail, and
date picker remain the composition.

| File | Current behavior | Change | Why / backend dependency |
| --- | --- | --- | --- |
| `backend/app/api/routes.py` | Analytics data is exposed through several detail endpoints and is only requested after opening a UI panel. | Add a read-only dashboard summary endpoint that returns one successful stored run, v2 branch/project rows, 95% monthly intervals, evaluation artifacts, and a previously validated Qwen review. | Avoid fan-out/duplicate requests and never run analytics or Qwen in HTTP. Reuses `AnalyticsRun`, `AnalyticsArtifact`, and `ProjectReview`; no migration. |
| `dashboard/src/lib/dashboardApi.js` | `loadAnalytics` fan-outs after the button is clicked. | Replace it with a single `loadDashboardAnalytics` client call. | Keeps the API adapter as the boundary and makes loading explicit. |
| `dashboard/src/components/DesignGallery.jsx` | The Analitik model control gates all analytics behind an overlay. | Load saved analytics on page load; enrich existing KPI/branch-card view data and place a compact read-only analytical strip below the existing main visuals. Remove the gating control and overlay. | Essential outputs become visible without navigation. The strip labels actuals, forecast intervals, experimental clustering, evaluation, provenance, and Qwen availability. |
| `dashboard/src/components/IntegratedAnalyticsPanel.jsx` | No persistent integrated analytical summary. | New presentational component with safe empty/loading/error states. | Supports forecast/model/Qwen disclosure without mock data or a card-in-card dashboard redesign. |
| `dashboard/src/components/RegionalCard.jsx` | Branch cards show operational score calculated by dashboard presentation. | Render optional stored health-v2 context: relative cluster profile, high-risk indicators, data completeness and run/cutoff; preserve legacy score as operational score. | Prevents K-Means clusters from being described as objective health categories. |
| `dashboard/src/components/StatCard.jsx` | KPI foot shows only API metric metadata. | Render optional analytic hint supplied by the view model. | Shows forecast only where a saved matching metric exists; otherwise nothing is fabricated. |
| `dashboard/src/components/DesignGallery.css` | Fixed 2400x1200 composition reserves a bottom alert rail and has an analytics overlay. | Style the compact integrated strip within the existing bottom rail and remove overlay-only styling. | Retains the navy/cyan/yellow/red visual identity and stage scaling at common screens. |
| `tests/analytics.spec.js` | Verifies analytics only after pressing the button. | Verify direct visibility, API reads only, missing Qwen state, and no model-execution request. | Locks in the primary requirement. |
