import assert from "node:assert/strict";
import test from "node:test";
import { verticalPositions } from "../dashboard/src/config/dashboardLayout.js";
import { dashboardDemo } from "../dashboard/src/data/dashboardDemo.js";
import {
  dashboardViewModel,
  scoreValue,
} from "../dashboard/src/lib/dashboardViewModel.js";
import {
  calendarDays,
  jakartaToday,
  parseDateOnly,
  reportingPeriod,
} from "../dashboard/src/lib/reportingPeriod.js";

test("Jakarta calendar day is independent of UTC day and host timezone", () => {
  assert.equal(jakartaToday(new Date("2026-06-30T16:59:59Z")), "2026-06-30");
  assert.equal(jakartaToday(new Date("2026-06-30T17:00:00Z")), "2026-07-01");
});
test("single-day selection covers and compares exactly one civil day", () => {
  for (const [date, previousDay] of [
    ["2026-03-01", "2026-02-28"],
    ["2024-03-01", "2024-02-29"],
    ["2026-01-01", "2025-12-31"],
    ["2026-07-01", "2026-06-30"],
  ]) {
    const result = reportingPeriod({ mode: "day", date });
    assert.deepEqual(result.period, { start: date, end: date });
    assert.deepEqual(result.comparisonPeriod, {
      start: previousDay,
      end: previousDay,
    });
  }
});
test("month selection reports the full month and compares the previous full month", () => {
  assert.deepEqual(reportingPeriod({ mode: "month", month: "2026-09" }), {
    asOf: "2026-09-30",
    period: { start: "2026-09-01", end: "2026-09-30" },
    comparisonPeriod: { start: "2026-08-01", end: "2026-08-31" },
    periodMode: "month",
    timezone: "Asia/Jakarta",
  });
});
test("unsupported range selections are rejected", () => {
  assert.throws(
    () =>
      reportingPeriod({
        mode: "range",
        start: "2026-09-28",
        end: "2026-10-03",
      }),
    /Expected day or month selection/,
  );
});
test("invalid dates cannot roll into another month", () => {
  for (const date of [
    "2026-06-31",
    "2026-02-29",
    "2026-13-01",
    "2026-00-01",
    "2026-01-00",
    "2026-2-1",
    null,
  ])
    assert.throws(() => parseDateOnly(date), RangeError);
});
test("calendar contains exactly the real days and Monday-first padding", () => {
  for (const [year, month, count] of [
    [2024, 2, 29],
    [2026, 2, 28],
    [2026, 6, 30],
    [2026, 8, 31],
  ]) {
    const days = calendarDays(year, month);
    assert.equal(days.filter((day) => !day.muted).length, count);
    assert.equal(days.length % 7, 0);
    assert.equal(new Date(`${days[0].value}T00:00:00Z`).getUTCDay(), 1);
    assert.equal(new Set(days.map((day) => day.value)).size, days.length);
  }
});
test("missing regional data is unavailable, never critical by fixture fallback", () => {
  const view = dashboardViewModel({ ...dashboardDemo, regions: [] });
  assert.ok(view.markers.every((marker) => marker.status === "unavailable"));
  assert.equal(dashboardDemo.regions[0].status, "critical");
});
test("API map includes every province supplied by the backend", () => {
  const view = dashboardViewModel({ meta: { demo: false }, regions: [
    { id: "jawa-barat", name: "Jawa Barat", status: "watch" },
    { id: "bali", name: "Bali", status: "healthy" },
  ] });
  assert.deepEqual(view.markers.map((marker) => marker.id), ["jawa-barat", "bali"]);
});
test("horizontal alerts reuse the exact operational vertical card data", () => {
  assert.equal(
    dashboardDemo.alerts.length,
    dashboardDemo.operationalCards.length,
  );
  for (const [index, card] of dashboardDemo.operationalCards.entries()) {
    const alert = dashboardDemo.alerts[index];
    assert.equal(alert.city, card.title);
    assert.equal(alert.regionId, card.regionId);
    assert.deepEqual(
      [alert.register, alert.provisioning, alert.pi, alert.productivity],
      card.items.map((item) => item.value),
    );
    assert.equal(alert.score, card.score);
    assert.equal(alert.status, card.status);
    assert.equal(alert.summary, card.summary);
  }
});
test("score 0 is valid; missing, nonnumeric and out-of-range scores are unavailable", () => {
  for (const value of [0, 20, 68, 100])
    assert.equal(scoreValue(String(value)), value);
  for (const value of [null, undefined, "", "bad", -1, 101])
    assert.equal(scoreValue(value), null);
});
test("vertical geometry handles empty, single and all active positions without drift", () => {
  assert.deepEqual(verticalPositions(0, 0), { positions: [], height: 0 });
	assert.deepEqual(verticalPositions(1, 0), { positions: [0], height: 320 });
  for (let active = 0; active < 6; active++) {
    const result = verticalPositions(6, active);
    for (let i = 1; i < 6; i++)
      assert.equal(
        result.positions[i] - result.positions[i - 1],
			(i - 1 === active ? 320 : 228) + 20,
      );
	assert.equal(result.height, 320 + 5 * 228 + 5 * 20);
  }
});
