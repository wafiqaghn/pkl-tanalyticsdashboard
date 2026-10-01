import { normalizeStatus, STATUS_LABELS } from "../lib/dashboardViewModel.js";
import "./StatusIndicator.css";

const ICONS = {
	Default:
		"https://www.figma.com/api/mcp/asset/2521b9f2-c046-494e-89e4-198c88288f39.svg",
	Variant2:
		"https://www.figma.com/api/mcp/asset/29e61b63-7d35-4544-953c-f29aaae77018.svg",
};

export default function StatusIndicator({
	variant = "Default",
	className = "",
	status = "healthy",
	type,
	label,
	style,
}) {
	const normalizedStatus = normalizeStatus(status);
	const indicatorType = type ?? "icon";

	if (indicatorType === "circle" || indicatorType === "triangle") {
		return (
			<span
				className={`status-indicator status-indicator--${indicatorType} status-indicator--${normalizedStatus}${className ? ` ${className}` : ""}`}
				role="img"
				aria-label={label ?? `Status ${STATUS_LABELS[normalizedStatus]}`}
				style={style}
			/>
		);
	}

	return (
		<span
			className={`status-indicator status-indicator--icon${className ? ` ${className}` : ""}`}
			data-node-id="134:947"
			role="img"
			aria-label={
				label ?? (variant === "Default" ? "Status normal" : "Status alternatif")
			}
			style={style}
		>
			<img
				alt=""
				width="19"
				height="19"
				src={ICONS[variant] ?? ICONS.Default}
			/>
		</span>
	);
}
