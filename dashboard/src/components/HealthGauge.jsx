import { STATUS_CONFIG } from "../config/statusConfig.js";
import { normalizeStatus, scoreValue } from "../lib/dashboardViewModel.js";
import "./HealthGauge.css";

/** @param {{ score: number | string | null | undefined, status?: string, compact?: boolean, label?: string }} props */
export default function HealthGauge({
	score,
	status,
	compact = false,
	label = "Health score",
}) {
	const value = scoreValue(score);
	const tone = value == null ? "unavailable" : normalizeStatus(status);
	const appearance = STATUS_CONFIG[tone];
	return (
		<div
			className={`health-gauge health-gauge--${tone}${compact ? " health-gauge--compact" : ""}`}
			role="img"
			aria-label={`${label} ${value == null ? "tidak tersedia" : `${value} dari 100`}, ${status ?? "Data tidak tersedia"}`}
			style={{
				"--gauge-color": appearance.accent,
				"--gauge-text": appearance.text,
				"--gauge-tint": appearance.background,
			}}
		>
			<svg viewBox="0 0 150 100" aria-hidden="true">
				<path
					className="health-gauge__track"
					d="M 15 88 A 60 60 0 0 1 135 88"
				/>
				{value != null && value > 0 && (
					<path
						className="health-gauge__value"
						d="M 15 88 A 60 60 0 0 1 135 88"
						pathLength="100"
						strokeDasharray={`${value} 100`}
						style={{ "--gauge-fill": `${value} 100` }}
					/>
				)}
			</svg>
			<div className="health-gauge__score">
				<strong>{value ?? "—"}</strong>
				<span>/ 100</span>
			</div>
			<span className="health-gauge__status">
				{value == null ? "Tidak tersedia" : appearance.label}
			</span>
		</div>
	);
}
