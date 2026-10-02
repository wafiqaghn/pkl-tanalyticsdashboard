# Frontend KPI inventory

Inspection date: 2026-10-02. All values below are active frontend demo fixtures in `dashboard/src/data/dashboardDemo.js`, unless noted. They are not verified business observations.

| KPI | Existing frontend source | Existing formula | Unit | Required backend input | Target backend endpoint |
| --- | --- | --- | --- | --- | --- |
| Net Revenue | `KPI[0]`, display string | `formula_status = DEMO_ASSUMPTION` | IDR | financial amount/type/date/branch | `GET /api/v1/dashboard` |
| Gross Margin | `KPI[1]`, display string | `formula_status = DEMO_ASSUMPTION` | percent | revenue, COGS | `GET /api/v1/dashboard` |
| Financial Exposure | `KPI[2]` | `formula_status = DEMO_ASSUMPTION` | IDR | project budget/actual/risk rules | `GET /api/v1/dashboard` |
| Critical Projects | `KPI[3]` | count fixture | projects/status | `GET /api/v1/dashboard` |
| Watchlist | `KPI[4]` | count fixture | projects/status | `GET /api/v1/dashboard` |
| Provisioning Backlog | `KPI[5]` | `formula_status = DEMO_ASSUMPTION` | units | operational daily/target | `GET /api/v1/dashboard` |
| Active Assurance | `KPI[6]` | fixture count/MTTR | tickets/status/SLA timestamps | `GET /api/v1/dashboard` |
| RE/Register | `QUICK_METRICS[0]` | `formula_status = DEMO_ASSUMPTION` | units | operational_daily.register_count | `GET /api/v1/dashboard/summary` |
| PI | `QUICK_METRICS[1]` | `formula_status = DEMO_ASSUMPTION` | units | operational_daily.pi_count | `GET /api/v1/dashboard/summary` |
| Ticket | `QUICK_METRICS[2]` | `formula_status = DEMO_ASSUMPTION` | tickets | ticket | `GET /api/v1/dashboard/summary` |
| PS | `QUICK_METRICS[3]` | `formula_status = DEMO_ASSUMPTION` | units | operational_daily.ps_count | `GET /api/v1/dashboard/summary` |
| Technician Productivity | `QUICK_METRICS[4]` | `formula_status = DEMO_ASSUMPTION` | percent | completed work, technician count | `GET /api/v1/dashboard/summary` |
| Problem | `QUICK_METRICS[5]` | `formula_status = DEMO_ASSUMPTION` | problems | operational_daily.problem_count | `GET /api/v1/dashboard/summary` |
| Revenue / Gross Profit / COGS | `REVENUE` cards | display fixtures | IDR | financial transactions | `GET /api/v1/dashboard` |
| Material take/post/intech | `finance.materials` | display fixtures | IDR | material transactions | `GET /api/v1/dashboard` |
| Regional risk/finance score | `createDemoCard` | mean of synthetic tone weights (20/60/95) | score | approved backend health rule; otherwise missing | `GET /api/v1/dashboard/branches` |

The map's province names are static visual GeoJSON labels, not a business branch master. The current card labels use six named regional fixtures; the new 65 branch master must not claim those are official locations.
