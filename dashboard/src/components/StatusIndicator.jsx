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
			<>
				<style>{`
					.status-indicator{display:inline-flex;align-items:center;justify-content:center;flex:none}
					.status-indicator--circle{width:12px;height:12px;border-radius:50%;background:var(--status-color);box-shadow:0 0 8px color-mix(in srgb,var(--status-color),transparent 45%);animation:status-pulse 2.8s ease-in-out infinite}
					.status-indicator--triangle{width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:15px solid var(--status-color);filter:drop-shadow(0 0 4px color-mix(in srgb,var(--status-color),transparent 35%));animation:status-triangle-pulse 2.8s ease-in-out infinite}
					.status-indicator--healthy{--status-color:#44eb79}.status-indicator--watch,.status-indicator--moderate{--status-color:#e5dc20}.status-indicator--critical{--status-color:#ff3030}
					@keyframes status-pulse{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.08);opacity:1}}
					@keyframes status-triangle-pulse{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.06);opacity:1}}
					@media(prefers-reduced-motion:reduce){.status-indicator--circle,.status-indicator--triangle{animation:none}}
				`}</style>
				<span
					className={`status-indicator status-indicator--${indicatorType} status-indicator--${normalizedStatus}${className ? ` ${className}` : ""}`}
					role="img"
					aria-label={
						label ?? `Status ${statusLabels[normalizedStatus] ?? status}`
					}
					style={style}
				/>
			</>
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
			<style>{`.status-indicator{display:inline-flex;align-items:center;justify-content:center;flex:none}.status-indicator--icon img{display:block;width:19px;height:19px}`}</style>
			<img
				alt=""
				width="19"
				height="19"
				src={ICONS[variant] ?? ICONS.Default}
			/>
		</span>
	);
}
