import { expect, test } from "@playwright/test";

test("API mode starts on latest observation and shows synthetic target clearly", async ({ page }) => {
  test.skip(process.env.VITE_DATA_MODE !== "api", "Requires API mode");
  const periods = [];
  await page.route("**/api/v1/dashboard/availability*", (route) =>
    route.fulfill({ json: { latest_observed_date: "2026-10-31", source: "notebook_dataset" } }),
  );
  await page.route("**/api/v1/dashboard/summary*", (route) => {
    const period = new URL(route.request().url()).searchParams.get("period");
    periods.push(period);
    const observed = period === "2026-10-31";
    const metric = (value, extra = {}) => ({ value, availability: value == null ? "missing" : "available", ...extra });
    return route.fulfill({ json: {
      meta: { period, demo: true, source: "notebook_dataset", comparison_period: "2026-10-30" },
      data: {
        revenue: metric(observed ? 1200000 : null, { target: 1000000, target_method: "synthetic_previous_month_plus_5pct_v1", delta_pct: observed ? 4 : null }),
        gross_margin: metric(observed ? 25 : null),
        dashboard: { regions: [], operationalCards: [], financeCards: [], alerts: [], finance: [] },
      },
    } });
  });
  await page.goto("/");
  await expect(page.locator(".fix__filter-value")).toContainText("31 Okt 2026");
  await expect(page.locator(".fix__kpi").first()).toContainText("Target sintetis:");
  await expect(page.locator(".fix__kpi").first()).toContainText("Rp");
  expect(periods).toContain("2026-10-31");
});
