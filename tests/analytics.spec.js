import { expect, test } from "@playwright/test";

test("stored analytics are visible on the dashboard without invoking a model", async ({ page }) => {
  await page.route("**/api/v1/analytics/**", async (route) => {
    const url = new URL(route.request().url());
    let body;
    if (url.pathname.endsWith("/dashboard")) {
      body = { availability: "available", data: {
        run: { run_id: "RUN-test", cutoff: "2026-10-25", model_version: "branch-indicator-kmeans-v2", source_system: "notebook_dataset" },
        forecast_intervals: [{ branch_id: "BR-001", target: "register", period_start: "2026-11-01", forecast: 100, lower: 80, upper: 120, nominal_pct: 95 }],
        branch_health_v2: [{ branch_id: "BR-001", status: "At Risk", missing_indicators: 0, indicator_state_sla_burden: "higher_relative_risk" }],
        project_health_v2: [{ project_code: "NFN-P-0001", status: "Critical" }],
        branch_evaluation: [{ silhouette: 0.12, stability_80pct: 0.44 }],
        project_evaluation: [],
        qwen_review: null,
      } };
    } else {
      body = { availability: "missing", data: null };
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Ringkasan analitik tersimpan" })).toBeVisible();
  await expect(page.getByText("Run RUN-test", { exact: false })).toBeVisible();
  await expect(page.getByText("prediksi 100", { exact: false })).toBeVisible();
  await expect(page.getByText("Profil cluster relatif dan eksperimental", { exact: false })).toBeVisible();
  await expect(page.getByText("AI review belum tersedia.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Analitik model" })).toHaveCount(0);
  await page.screenshot({ path: "artifacts/verified/analytics-panel.png" });
});
