import { MAP_MARKERS } from "../config/mapMarkers.js";

export const STATUS_LABELS = {
	healthy: "Sehat",
	watch: "Perlu dipantau",
	moderate: "Perlu dipantau",
	critical: "Kritis",
	unavailable: "Data tidak tersedia",
};

export function normalizeStatus(status) {
	const value =
		typeof status === "string" ? status.toLowerCase() : "unavailable";
	return Object.hasOwn(STATUS_LABELS, value) ? value : "unavailable";
}

export function scoreValue(value) {
	if (value == null || value === "") return null;
	const number = Number(value);
	return Number.isFinite(number) && number >= 0 && number <= 100
		? number
		: null;
}

// The demo uses legacy display strings intentionally. Real API numbers must get
// explicit unit-aware formatting here; never parse demo strings into analytics.
export function dashboardViewModel(data) {
	const regions = new Map(data.regions.map((region) => [region.id, region]));
	const markerSource = data.meta?.demo === false
		? data.regions.map((region) => ({ id: region.id, name: region.name }))
		: MAP_MARKERS;
	return {
		...data,
		markers: markerSource.map((marker) => ({
			...marker,
			name: regions.get(marker.id)?.name ?? marker.name,
			status: normalizeStatus(regions.get(marker.id)?.status),
			indicatorType:
				normalizeStatus(regions.get(marker.id)?.status) === "critical"
					? "triangle"
					: "circle",
		})),
	};
}
