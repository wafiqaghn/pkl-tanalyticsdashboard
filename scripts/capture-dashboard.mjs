import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const name = process.argv[2] || "updated";
if (!/^[a-z-]+$/.test(name)) throw new Error("Invalid capture name");
await mkdir(`artifacts/${name}`, { recursive: true });
const browser = await chromium.launch({
	channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
});
for (const [width, height] of [
	[2400, 1200],
	[1920, 1080],
	[3840, 2160],
]) {
	const page = await browser.newPage({
		viewport: { width, height },
		reducedMotion: "reduce",
	});
	await page.goto("http://127.0.0.1:5173");
	await page.locator(".fix__marker").last().waitFor();
	await page.waitForTimeout(1000); // Allow the legacy baseline entrance animations to settle.
	await page.screenshot({ path: `artifacts/${name}/${width}x${height}.png` });
	await page.close();
}
await browser.close();
