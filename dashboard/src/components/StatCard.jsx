import { motion } from "framer-motion";
import { KPI_ACCENT } from "../config/statusConfig.js";

/** @param {{ item: { color: keyof typeof KPI_ACCENT, label: string, badge: string, value?: string, foot: string, metric: string } }} props */
export default function StatCard({ item }) {
	return (
		<motion.article
			className="fix__kpi"
			style={{ "--fix-accent": KPI_ACCENT[item.color] }}
		>
			<div className="fix__kpi-head">
				<h2>{item.label}</h2>
				<span className="fix__badge">{item.badge}</span>
			</div>
			<p className="fix__kpi-value">{item.value ?? "—"}</p>
			<div className="fix__kpi-foot">
				<span>{item.foot}</span>
				<strong>{item.metric}</strong>
			</div>
			{item.analyticsHint && <p className="fix__kpi-analytics">{item.analyticsHint}</p>}
		</motion.article>
	);
}
