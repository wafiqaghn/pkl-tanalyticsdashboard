import { expect, test } from "@playwright/test";

for (const [width, height] of [
  [2400, 1200],
  [1920, 1080],
  [3840, 2160],
  [480, 800],
]) {
  test(`fixed composition and content containment at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator(".fix__kpi")).toHaveCount(7);
    await expect(page.locator(".indonesia-map__provinces path")).toHaveCount(
      38,
    );
    await page.evaluate(() => document.fonts.ready);
    const geometry = await page.evaluate(() => {
      const box = (selector) => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          right: r.right,
          bottom: r.bottom,
        };
      };
      return {
        stage: box(".fix__stage"),
        map: box(".indonesia-map"),
        left: box(".fix__left-vertical"),
        right: box(".fix__right-vertical"),
        bottom: box(".fix__bottom"),
        leftCards: document.querySelectorAll(".fix__left-vertical .av-card")
          .length,
        rightCards: document.querySelectorAll(".fix__right-vertical .av-card")
          .length,
        horizontalCards: document.querySelectorAll(
          ".fix__bottom .ah__card:not([aria-hidden=true])",
        ).length,
        overflow: [
          ...document.querySelectorAll(".fix__kpi,.fix__quick,.av-card"),
        ]
          .filter(
            (el) =>
              el.scrollHeight > el.clientHeight + 2 ||
              el.scrollWidth > el.clientWidth + 2,
          )
          .map((el) => el.className),
      };
    });
    const scale = Math.min(width / 2400, height / 1200);
    expect(geometry.stage.width).toBeCloseTo(2400 * scale, 1);
    expect(geometry.stage.height).toBeCloseTo(1200 * scale, 1);
    expect(geometry.left.x).toBeCloseTo(geometry.stage.x + 40 * scale, 1);
    expect(geometry.right.right).toBeCloseTo(
      geometry.stage.right - 40 * scale,
      1,
    );
    expect(geometry.bottom.x + geometry.bottom.width / 2).toBeCloseTo(
      geometry.stage.x + 1200 * scale,
      1,
    );
    expect(geometry.leftCards).toBe(6);
    expect(geometry.rightCards).toBe(6);
    expect(geometry.horizontalCards).toBeGreaterThanOrEqual(3);
    expect(geometry.bottom.bottom).toBeLessThanOrEqual(
      geometry.stage.bottom - 19 * scale,
    );
    expect(geometry.overflow).toEqual([]);
    await page.screenshot({
      path: `artifacts/verified/${width}x${height}.png`,
    });
  });
}

test("calendar applies a single day and a full month", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-31T04:00:00Z"));
  await page.goto("/");
  const trigger = page.locator(".fix__filter-button");
  await expect(trigger).toContainText("31 Mar 2026");
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Hari" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(dialog.getByRole("button", { name: "Rentang" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Bulan sebelumnya" }).click();
  await expect(
    dialog.getByRole("button", { name: "28 Februari 2026", exact: true }),
  ).toBeEnabled();
  await expect(
    dialog.getByRole("button", { name: "29 Februari 2026", exact: true }),
  ).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "28 Februari 2026", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Batalkan" }).click();
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("31 Mar 2026");
  await trigger.click();
  await dialog.getByRole("button", { name: "Bulan sebelumnya" }).click();
  await dialog
    .getByRole("button", { name: "28 Februari 2026", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Terapkan" }).click();
  await expect(trigger).toContainText("28 Feb 2026");
  await expect(page.locator(".fix__kpi-value").first()).toHaveText("Rp 58.2B");
  await trigger.click();
  await dialog.getByRole("button", { name: "Bulan", exact: true }).click();
  await dialog.getByRole("button", { name: "Februari", exact: true }).click();
  await dialog.getByRole("button", { name: "Terapkan" }).click();
  await expect(trigger).toContainText("Februari 2026");
  await trigger.click();
  await dialog.getByRole("button", { name: "Hari", exact: true }).click();
  for (let month = 0; month < 7; month++)
    await dialog.getByRole("button", { name: "Bulan berikutnya" }).click();
  await dialog.getByRole("button", { name: "10 September 2026" }).click();
  await dialog.getByRole("button", { name: "15 September 2026" }).click();
  await expect(
    dialog.getByRole("button", { name: "10 September 2026" }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(
    dialog.getByRole("button", { name: "15 September 2026" }),
  ).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Terapkan" }).click();
  await expect(trigger).toContainText("15 Sep 2026");
  await trigger.click();
  await dialog.getByRole("button", { name: "Terapkan" }).focus();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Bulan sebelumnya" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Terapkan" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator(".fix__kpi-value").first()).toHaveText("Rp 58.2B");
  await expect(page.locator(".fix__filter-value")).not.toContainText("to");
});

test("finance metrics show three material values with four weekly trends", async ({
  page,
}) => {
  await page.goto("/");
  const panel = page.locator(".fix__right-quick");
  const tiles = panel.locator(".fix__quick");
  await expect(tiles).toHaveCount(5);
  const material = panel.locator(".fix__quick--material");
  await expect(material.locator("h3")).toHaveText("Nilai Material");
  await expect(material.locator(".fix__material-title span")).toHaveText(
    /Data (demo|aktual)/,
  );
  const materialRows = material.locator(".fix__material-values > div");
  await expect(materialRows).toHaveCount(3);
  await expect(materialRows.nth(0)).toContainText("Pengambilan Material");
  await expect(materialRows.nth(1)).toContainText("Posting Material");
  await expect(materialRows.nth(2)).toContainText("Material Intech");
  await expect(materialRows.nth(0).locator("strong")).toHaveText(/^(Rp|—)/);
  await expect(
    material.locator(".fix__material-body .fix__chart-label"),
  ).toHaveText(["M1", "M2", "M3", "M4"]);
  await expect(material.locator(".fix__material-body svg")).toHaveCount(1);
  await expect(material.locator(".fix__material-body polyline")).toHaveCount(3);
  const materialLineSpreads = await material
    .locator(".fix__material-body polyline")
    .evaluateAll((lines) =>
      lines.map((line) => {
        const values = line
          .getAttribute("points")
          .trim()
          .split(/\s+/)
          .map((point) => Number(point.split(",")[1]));
        return Math.max(...values) - Math.min(...values);
      }),
    );
  expect(materialLineSpreads.every((spread) => spread > 0)).toBe(true);
  await expect(panel.locator(".fix__quick--chart polyline")).toHaveCount(1);
  const cogsLayout = await panel
    .locator(".fix__quick--chart")
    .evaluate((element) => {
      const info = element
        .querySelector(".fix__cogs-info")
        .getBoundingClientRect();
      const chart = element
        .querySelector(".fix__line-chart--cogs")
        .getBoundingClientRect();
      return {
        infoRight: info.right,
        chartLeft: chart.left,
        chartWidth: chart.width,
      };
    });
  expect(cogsLayout.chartLeft).toBeGreaterThanOrEqual(cogsLayout.infoRight - 1);
  expect(cogsLayout.chartWidth).toBeGreaterThan(0);
  await expect(material).not.toContainText("meter");
  const rowCount = await panel.evaluate(
    (element) => getComputedStyle(element).gridTemplateRows.split(" ").length,
  );
  expect(rowCount).toBe(3);
  const materialOverflows = await material.evaluate(
    (element) => element.scrollHeight > element.clientHeight + 2,
  );
  expect(materialOverflows).toBe(false);
});

test("finance cards retain score gauge and demo explanation", async ({
  page,
}) => {
  await page.goto("/");
  const card = page.locator(".fix__right-vertical .av-card--finance").first();
  await expect(card.locator(".av-finance-tile h3")).toHaveText([
    "Revenue",
    "Gross Profit",
    "COGS",
    "Pengambilan Material",
    "Finance Score",
  ]);
  const tileGeometry = await card.evaluate((element) => {
    const revenue = element.querySelector(".av-finance-tile:nth-child(1)");
    const grossProfit = element.querySelector(".av-finance-tile:nth-child(2)");
    const cogs = element.querySelector(".av-finance-tile:nth-child(3)");
    const score = element.querySelector(".av-finance-score");
    const revenueBox = revenue.getBoundingClientRect();
    const grossProfitBox = grossProfit.getBoundingClientRect();
    const cogsBox = cogs.getBoundingClientRect();
    const scoreBox = score.getBoundingClientRect();
    return {
      revenueWidth: revenueBox.width,
      revenueLeft: revenueBox.left,
      grossProfitLeft: grossProfitBox.left,
      scoreWidth: scoreBox.width,
      scoreLeft: scoreBox.left,
      scoreTop: scoreBox.top,
      cogsTop: cogsBox.top,
    };
  });
  expect(tileGeometry.scoreLeft).toBeCloseTo(tileGeometry.revenueLeft, 0);
  expect(tileGeometry.scoreTop).toBeGreaterThan(tileGeometry.cogsTop);
  expect(tileGeometry.scoreWidth).toBeCloseTo(tileGeometry.revenueWidth, 0);
  await expect(
    card.getByRole("heading", { name: "Finance Score" }),
  ).toBeVisible();
  await expect(card.locator(".av-finance-score .health-gauge")).toHaveAttribute(
    "aria-label",
    /Finance Score \d+ dari 100/,
  );
  await expect(
    card.locator(".av-finance-score .health-gauge__bar-score strong"),
  ).toHaveText(/\d+/);
  await expect(
    card.locator(".av-finance-score .health-gauge__bar-track"),
  ).toBeVisible();
  await expect(
    card.locator(".av-finance-score .health-gauge__status"),
  ).toBeVisible();
  await expect(card.locator(".explanation-label")).toHaveText(
    "Penjelasan demo·",
  );
  const explanation = card.locator(
    ".av-finance-score + .av-finance-explanation",
  );
  await expect(explanation).toBeVisible();
  await expect(explanation).not.toBeEmpty();
  await expect(card.locator(".av-finance-score")).toHaveCSS(
    "border-bottom-width",
    "1px",
  );
  await expect(explanation).toHaveCSS("border-top-width", "1px");
});

test("finance dividers are symmetrical", async ({ page }) => {
  await page.goto("/");
  expect(
    await page
      .locator(".fix__right-quick .fix__quick")
      .evaluateAll((items) =>
        items.map((item) => getComputedStyle(item).borderBottomWidth),
      ),
  ).toEqual(["1px", "1px", "1px", "1px", "0px"]);
});

test("reduced motion renders both complete vertical stacks", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const side of ["left", "right"]) {
    const cards = page.locator(`.fix__${side}-vertical .av-card`);
    await expect(cards).toHaveCount(6);
    await expect(cards.first()).toBeVisible();
    await expect(cards.last()).toBeVisible();
  }
});

for (const count of [0, 1, 2, 3])
  test(`animation inputs: ${count} items and gauge semantics`, async ({
    page,
  }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/tests/fixtures/components.html?count=${count}`);
    await expect(page.locator(".av-card")).toHaveCount(count);
    await expect(
      page
        .locator(".ah__group")
        .first()
        .locator(".ah__card:not([aria-hidden=true])"),
    ).toHaveCount(count);
    if (count === 0)
      await expect(page.getByText("Belum ada alert.")).toBeVisible();
    if (count === 1)
      await expect(page.locator(".ah")).toHaveClass(/ah--manual/);
    const gauges = page.locator(".test-gauges .health-gauge");
    for (const [index, score] of [0, 20, 68, 100].entries())
      await expect(gauges.nth(index)).toHaveAttribute(
        "aria-label",
        `Health score ${score} dari 100, Watch`,
      );
    await expect(gauges.nth(0).locator(".health-gauge__value")).toHaveCount(0);
    await expect(gauges.nth(2).locator(".health-gauge__value")).toHaveAttribute(
      "stroke-dasharray",
      "68 100",
    );
    await expect(gauges.nth(4)).toHaveAttribute("aria-label", /tidak tersedia/);
    await expect(page.locator(".status-indicator")).toHaveAttribute(
      "aria-label",
      "Status Data tidak tersedia",
    );
    expect(errors).toEqual([]);
  });

test("left vertical and horizontal animations share the same unique regions", async ({
  page,
}) => {
  await page.goto("/");
  const verticalNames = await page
    .locator(".fix__left-vertical .av-card h2")
    .allTextContents();
  const horizontalNames = await page
    .locator(".fix__bottom .ah__group")
    .first()
    .locator(".ah__card .ah__title")
    .allTextContents();
  expect(verticalNames).toHaveLength(6);
  expect(new Set(verticalNames).size).toBe(6);
  expect(horizontalNames).toEqual(verticalNames);
});

test("finance cards on the right receive status-driven palette variables", async ({
  page,
}) => {
  await page.goto("/");
  const backgrounds = await page
    .locator(".fix__right-vertical .av-card")
    .evaluateAll((cards) =>
      cards.map((card) =>
        getComputedStyle(card).getPropertyValue("--region-bg"),
      ),
    );
  expect(new Set(backgrounds).size).toBeGreaterThan(1);
});

test("horizontal cards pair their border and surface tint by status", async ({
  page,
}) => {
  await page.goto("/");
  const palettes = await page
    .locator(".fix__bottom .ah__group[aria-hidden=false] .ah__card")
    .evaluateAll((cards) =>
      cards.map((card) => {
        const style = getComputedStyle(card);
        return {
          status: [...card.classList].find((name) =>
            name.startsWith("ah__card--"),
          ),
          border: style.borderTopColor,
          tint: style.getPropertyValue("--ah-status-tint").trim(),
        };
      }),
    );
  const expected = {
    "ah__card--healthy": ["rgb(68, 235, 121)", "#063d20b8"],
    "ah__card--watch": ["rgb(245, 197, 66)", "#4a350dcc"],
    "ah__card--critical": ["rgb(255, 91, 101)", "#4a1019c9"],
    "ah__card--unavailable": ["rgb(135, 146, 165)", "#202938aa"],
  };
  for (const palette of palettes) {
    expect(palette.border).toBe(expected[palette.status][0]);
    expect(palette.tint).toBe(expected[palette.status][1]);
  }
});

for (const reducedMotion of ["reduce", "no-preference"]) {
  test(`map and motion have no React warnings or vertical arrows (${reducedMotion})`, async ({
    page,
  }) => {
    const issues = [];
    page.on("console", (message) => {
      if (["warning", "error"].includes(message.type()))
        issues.push(message.text());
    });
    page.on("pageerror", (error) => issues.push(error.message));
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await expect(page.locator(".indonesia-map__provinces path")).toHaveCount(
      38,
    );
    const names = await page
      .locator(".indonesia-map__provinces path")
      .evaluateAll((paths) =>
        paths.map((path) => path.getAttribute("aria-label")),
      );
    expect(new Set(names).size).toBe(38);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".av-controls")).toHaveCount(0);
    expect(issues).toEqual([]);
  });
}
