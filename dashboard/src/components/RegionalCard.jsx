import { STATUS_CONFIG } from "../config/statusConfig.js";
import HealthGauge from "./HealthGauge.jsx";
import RiskBreakdownList from "./RiskBreakdownList.jsx";
import "./AnimasiVertikal.css";

/** @param {{ item: { title: string, sectionTitle: string, items: Array<{ label: string, value?: string, tone: string, arrow: string }>, score: number | string | null, status: keyof typeof STATUS_CONFIG, summary?: string, explanationSource?: string }, compact?: boolean, domain: "operational" | "finance" }} props */
export default function RegionalCard({ item, compact = false, domain }) {
	const scoreLabel = domain === "finance" ? "Finance Score" : "Health Score";
	const appearance = STATUS_CONFIG[item.status];
	return (
		<article
			className={`av-card av-card--${domain}${compact ? " av-card--compact" : ""}`}
			aria-label={`${item.title}: ${item.sectionTitle}`}
			style={{
				"--region-border": appearance.border,
				"--region-bg": appearance.background,
				"--region-accent": appearance.accent,
				"--region-text": appearance.text,
			}}
		>
			<header className="av-card__header">
				<h2>{item.title}</h2>
				<div className="av-card__metrics">
					<RiskBreakdownList items={item.items} title={item.sectionTitle} />
					<section className="av-health" aria-label={scoreLabel}>
						<h3>{scoreLabel}</h3>
						<HealthGauge
							score={item.score}
							status={item.status}
							compact={compact}
							label={scoreLabel}
						/>
					</section>
				</div>
			</header>
			<p className="av-card__summary">
				{item.explanationSource === "demo" && (
					<span className="explanation-label">Penjelasan demo · </span>
				)}
				{item.summary ?? "Penjelasan belum tersedia."}
			</p>
		</article>
	);
}
