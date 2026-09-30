# Dashboard audit and frontend milestone

## Scope and evidence

The audit read every application JSX/CSS file, entrypoint, HTML, package metadata, lockfile direct versions, Biome configuration, README, ignore rules, and editor integration structure without printing secrets. No source API, database, routing layer, environment files, or prior tests were present.

Browser execution was unavailable during the initial planning audit. During implementation, Playwright with installed Chrome captured the unchanged baseline before layout edits and verified the updated application. Local screenshots are in ignored `artifacts/baseline/`, `artifacts/updated/`, and `artifacts/verified/`; these are development evidence, not production assets.

## Rendering/dependency map

```text
main.jsx (StrictMode → App; global styles/tokens)
└── DesignGallery (active root)
    ├── useDashboard → dashboardDemo → dashboardViewModel
    ├── KpiCard × 7
    ├── QuickMetrics × 2
    ├── DashboardClock (real WIB clock, separate demo label)
    ├── local map + mapMarkers + regional statuses → StatusIndicator
    ├── AnimasiVertikal (operational/finance) → HealthGauge
    ├── DatePicker → reportingPeriod helpers
    └── AnimasiHorizontal → HealthGauge
```

| Classification | Files/logic |
| --- | --- |
| Active | DesignGallery, animation components, StatusIndicator, DatePicker, HealthGauge, their styles, local map, shared data/config/hooks/libs |
| Unused prototypes | AnalyticsDashboard.jsx/.css and RegionalKpiOverlay.jsx/.css; preserved unchanged |
| Inactive branches | StatusIndicator's remote Figma icons, animation variant preview controls; retained for compatibility |
| Intentional duplication | Two marquee groups and coverage copies; six vertical demo slots; never persisted as business records |
| Consolidated | Active business fixtures, gauge geometry, vertical animation dimensions, fixed-stage CSS, duplicate status base rule |
| Possible later removal | Inactive prototypes, empty components/dashboard directory, unused @vitejs/plugin-react dependency; no deletion performed |

## Problems addressed

- Two generations of DesignGallery layout rules were consolidated into one fixed composition.
- The former footer intersected each 460px side panel's bounds by 12.5px. Shared grid tracks now provide 24px clearance.
- Header/main dimensions previously exceeded the 1200px stage by approximately 1.2px. The main ends at stage y=1180.
- Finance divider rules incorrectly inherited three-column assumptions. Each two-column row is now styled consistently.
- Vertical JS heights 348/257.51 differed from CSS 349/255; viewport props 530 were overridden by 680px `!important`. A shared geometry object now drives both placement and rendered heights.
- Compact typography was enlarged by parent overrides, causing narrative spill. Card interiors and compact styles now belong to the component.
- Nested hover transforms were reduced to one optional slot animation. Reduced-motion disables it and automatic playback.
- Scores 20/42/56/68 all used the same gauge arc; shared HealthGauge now uses a 0–100 path length and actual accessible score.
- The fixed calendar included invalid dates and changed only its month label. Calendar days now derive from the real month; cancel discards drafts, apply emits a civil-date string, Escape closes, Tab stays in the dialog, focus returns to the trigger.
- Hardcoded live/clock claims were replaced by a real WIB clock plus explicit demo disclosure.
- Nested main landmarks were reduced to one. Animation controls provide access to offscreen cards.
- Environment file exclusions were added before introducing future server credentials.

## Preserved deliberately

- The 2400 × 1200 fit-stage root and seven-KPI/map/side-panel/marquee arrangement.
- Existing business fixture values, directional arrows, source captions and narrative text. A one-time field-by-field comparison against the original tracked source confirmed preservation.
- Existing map pixels, percentages, region labels and icon shapes. The asset is 1024 × 768 but displayed as 1200 × 480; changing this requires a separate geographic calibration task.
- Left quick panel 620px and right quick panel 360px, because they contain six versus four metrics.
- Vertical automatic four-state sequence and return behavior, default variant support, original durations, horizontal Variant2 reversal.
- Current dependency versions and inactive prototype source files.
- Font fallbacks. The named fonts are not bundled; typography may vary by machine. No font download was added.

## Layout ownership

| Owner | Responsibility |
| --- | --- |
| dashboardLayout.js | 2400 × 1200 stage, 184px header, 20px header gap, 936px main, 460px side columns, 24px section gap, 224px vertical start, 680px viewport, 328px footer; card geometry 349/255px and gap 24px |
| tokens.css | Scoped 4/8/12/16/20/24 spacing, 40px canvas inset, 14px compact exception, card/panel/risk radii |
| DesignGallery.css | Placement, grid, scaling, map coordinate space, quick-metric grids |
| Component CSS | Card interiors, typography, compact variants, masks, controls |

## Remaining business limitations

Net Revenue (Rp 58.2B) and finance Revenue (58jt) have no shared verified scope. Gross Margin repeats revenue target/pace. Banda Aceh narrative percentages do not reconcile with displayed breakdowns. Project counts have no project records. RE/PI/PS/productivity/health/exposure formulas and status thresholds are undefined. These remain demo fixtures, not corrected with invented facts.

No blanket deletion of lint warnings was performed. The remaining CSS warnings belong to the unchanged inactive AnalyticsDashboard prototype. The build's Framer Motion module-directive warnings predate this milestone.

## Verification

- Node tests: Jakarta midnight boundaries, MTD month/year/leap boundaries, invalid-date rejection, Monday-first calendars, missing-region status, gauge input validity, empty/single/multiple vertical geometry.
- Browser tests: 2400 × 1200, 1920 × 1080, 3840 × 2160 and 480 × 800; one main landmark, seven KPIs, stage dimensions, 24px clearance, content containment; calendar cancel/apply/focus; finance dividers; reduced-motion/manual access; empty/single/two/multiple inputs; gauge semantics; vertical state wrap/pause; horizontal equal-group seam at 32 seconds.
- Real browser screenshots were inspected against the baseline. Visible intentional partial cards remain within marquee/vertical viewports; full card internals must not overflow their own bounds.

Room-screen hardware performance, extended unattended operation and cross-browser font rendering still warrant deployment-specific checks. They are not inferred from a passing build.
