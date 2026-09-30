import { defineConfig } from "@playwright/test";
export default defineConfig({
	testDir: "./tests",
	testMatch: "**/*.spec.js",
	// Keep generated JSON/traces outside Biome's source scan without changing
	// the repository's existing Biome configuration.
	outputDir: "./node_modules/.cache/playwright-results",
	timeout: 60000,
	fullyParallel: true,
	workers: 2,
	use: {
		baseURL: "http://127.0.0.1:5173",
		viewport: { width: 2400, height: 1200 },
		channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
		trace: "retain-on-failure",
	},
	webServer: {
		command: "npm run dev -- --host 127.0.0.1",
		url: "http://127.0.0.1:5173",
		reuseExistingServer: !process.env.CI,
	},
});
