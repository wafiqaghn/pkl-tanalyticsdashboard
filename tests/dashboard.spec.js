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

test("finance dividers are symmetrical", async ({ page }) => {
  await page.goto("/");
  expect(
    await page
      .locator(".fix__right-quick .fix__quick")
      .evaluateAll((items) =>
        items.map((item) => getComputedStyle(item).borderBottomWidth),
      ),
  ).toEqual(["1px", "1px", "0px", "0px"]);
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
