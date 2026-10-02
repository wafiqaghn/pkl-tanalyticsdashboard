import { useEffect, useMemo, useState } from "react";
import { dashboardDemo } from "../data/dashboardDemo.js";
import { apiDashboardViewModel, loadBranches, loadDashboard } from "../lib/dashboardApi.js";
import { dashboardViewModel } from "../lib/dashboardViewModel.js";
import { reportingPeriod } from "../lib/reportingPeriod.js";

// Explicit demo provider. No network or automatic fallback to fake live data.
export default function useDashboard({ periodSelection, branchId }) {
	const demoMode = import.meta.env.VITE_DATA_MODE === "demo";
	const demo = useMemo(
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
	const [state, setState] = useState({ data: null, status: "loading", error: null, branches: [] });

	useEffect(() => {
		if (demoMode) return;
		const controller = new AbortController();
		setState((current) => ({ ...current, data: null, status: "loading", error: null }));
		Promise.all([loadDashboard(periodSelection, branchId, controller.signal), loadBranches(controller.signal)])
			.then(([dashboard, branches]) => setState({ data: dashboardViewModel(apiDashboardViewModel(dashboard)), status: "success", error: null, branches: branches.data }))
			.catch((error) => { if (error.name !== "AbortError") setState((current) => ({ ...current, data: null, status: "error", error: error.message })); });
		return () => controller.abort();
	}, [branchId, demoMode, periodSelection]);

	return demoMode ? { ...demo, branches: [] } : state;
}
