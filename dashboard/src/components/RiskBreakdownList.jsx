import { RISK_TONE_CONFIG } from "../config/statusConfig.js";

/** @param {{ title: string, items: Array<{ label: string, value?: string, tone: keyof typeof RISK_TONE_CONFIG, arrow: string }> }} props */
export default function RiskBreakdownList({ items, title }) {
	return (
		<section className="av-breakdown" aria-label={title}>
			<h3>{title}</h3>
			<ul>
				{items.map((metric) => {
					const tone = RISK_TONE_CONFIG[metric.tone];
					return (
						<li
							className="av-risk"
							key={metric.label}
							style={{ "--risk-color": tone.accent }}
						>
							<span className="av-risk__dot" aria-hidden="true" />
							<span className="av-risk__label">{metric.label}</span>
							<span className="av-risk__arrow" aria-hidden="true">
								{metric.arrow}
							</span>
							<strong className="av-risk__value">{metric.value ?? "—"}</strong>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
