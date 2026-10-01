import { useMemo } from "react";
import { dashboardDemo } from "../data/dashboardDemo.js";
import { dashboardViewModel } from "../lib/dashboardViewModel.js";
import { reportingPeriod } from "../lib/reportingPeriod.js";

// Explicit demo provider. No network or automatic fallback to fake live data.
export default function useDashboard({ periodSelection }) {
	return useMemo(
		() => ({
			data: dashboardViewModel({
				...dashboardDemo,
				meta: {
					...reportingPeriod(periodSelection),
					schemaVersion: 1,
					mode: "demo",
					sourceUpdatedAt: null,
					generatedAt: null,
					availability: "demo",
				},
			}),
			status: "success",
			error: null,
		}),
		[periodSelection],
	);
}
