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
	const normalizedStatus = status.toLowerCase();
	const indicatorType = type ?? "icon";
	const statusLabels = {
		healthy: "Sehat",
		watch: "Perlu dipantau",
		moderate: "Perlu dipantau",
		critical: "Kritis",
	};

	if (indicatorType === "circle" || indicatorType === "triangle") {
		return (
			<span
				className={`status-indicator status-indicator--${indicatorType} status-indicator--${normalizedStatus}${className ? ` ${className}` : ""}`}
				role="img"
				aria-label={
					label ?? `Status ${statusLabels[normalizedStatus] ?? status}`
				}
				style={style}
			/>
		);
	}

	return (
		<span
			className={`status-indicator status-indicator--icon${className ? ` ${className}` : ""}`}
			data-node-id="134:947"
			role="img"
			aria-label={variant === "Default" ? "Status normal" : "Status alternatif"}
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
