/** @typedef {"healthy" | "watch" | "moderate" | "critical" | "unavailable"} MetricStatus */
/** @typedef {"healthy" | "warning" | "critical" | "unavailable"} RiskTone */

/** @type {Record<MetricStatus, { label: string, accent: string, border: string, background: string, text: string }>} */
export const STATUS_CONFIG = {
	healthy: {
		label: "Sehat",
		accent: "#44eb79",
		border: "#44eb794d",
		background: "#063d2033",
		text: "#8df7af",
	},
	watch: {
		label: "Perlu dipantau",
		accent: "#f5c542",
		border: "#f5c5424d",
		background: "#4a350d33",
		text: "#ffe093",
	},
	moderate: {
		label: "Perlu dipantau",
		accent: "#f5c542",
		border: "#f5c5424d",
		background: "#4a350d33",
		text: "#ffe093",
	},
	critical: {
		label: "Kritis",
		accent: "#ff5b65",
		border: "#ff5b654d",
		background: "#4a101933",
		text: "#ffabb0",
	},
	unavailable: {
		label: "Data tidak tersedia",
		accent: "#8792a5",
		border: "#8792a54d",
		background: "#20293866",
		text: "#c1c8d4",
	},
};

/** @type {Record<RiskTone, Pick<(typeof STATUS_CONFIG)[MetricStatus], "accent" | "text">>} */
export const RISK_TONE_CONFIG = {
	healthy: STATUS_CONFIG.healthy,
	warning: STATUS_CONFIG.watch,
	critical: STATUS_CONFIG.critical,
	unavailable: STATUS_CONFIG.unavailable,
};

export const KPI_ACCENT = {
	green: "#22cc62",
	yellow: "#e5dc20",
	red: "#ed303b",
	cyan: "#18c9d7",
};
