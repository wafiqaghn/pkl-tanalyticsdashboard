import { motion, useReducedMotion } from "framer-motion";
import AnimasiVertikal from "./AnimasiVertikal.jsx";
import "./AnalyticsDashboard.css";

const MAP_IMAGE =
	"https://www.figma.com/api/mcp/asset/96ea7394-4c65-4bb5-aca5-45936c307b7f.png";
const KPI_DATA = [
	{
		id: "net-revenue",
		label: "Net Revenue",
		value: "Rp 58.2B",
		change: "+8.4%",
		note: "Target: Rp 53.7B",
		pace: "108.3%",
		color: "green",
	},
	{
		id: "gross-margin",
		label: "Gross Margin",
		value: "42.4%",
		change: "-1.6%",
		note: "Target: Rp 53.7B",
		pace: "108.3%",
		color: "yellow",
	},
	{
		id: "financial-exposure",
		label: "Financial Exposure",
		value: "Rp 8.6B",
		change: "14.7%",
		note: "High risk tranches",
		pace: "14.7%",
		color: "red",
	},
	{
		id: "provisioning-backlog",
		label: "Provisioning Backlog",
		value: "4,820 Units",
		change: "88% Pace",
		note: "On-track for Q4 rollout",
		pace: "92% Target",
		color: "blue",
	},
];
const DISTRICT_DATA = [
	{
		id: "piyungan",
		name: "Piyungan",
		x: "43%",
		y: "43%",
		value: "Rp 10.4B",
		color: "#ff5151",
	},
	{
		id: "banguntapan",
		name: "Banguntapan",
		x: "69%",
		y: "40%",
		value: "Rp 8.2B",
		color: "#f5dc45",
	},
	{
		id: "sewon",
		name: "Sewon",
		x: "59%",
		y: "57%",
		value: "Rp 6.8B",
		color: "#7eedfb",
	},
	{
		id: "kasihan",
		name: "Kasihan",
		x: "34%",
		y: "57%",
		value: "Rp 5.1B",
		color: "#73e98b",
	},
];
const HORIZONTAL_METRICS = [
	{
		label: "Total RE",
		value: "150 Units",
		delta: "+5.2%",
		caption: "from yesterday",
	},
	{
		label: "Revenue",
		value: "58jt",
		delta: "+5.2%",
		caption: "from yesterday",
	},
	{ label: "COGS", value: "24jt", delta: "-9.2%", caption: "from yesterday" },
];

function KpiCard({ item, index }) {
	return (
		<motion.article
			className="ad-kpi"
			style={{
				"--ad-accent":
					item.color === "green"
						? "#45f36b"
						: item.color === "yellow"
							? "#fdf14a"
							: item.color === "red"
								? "#ff5252"
								: "#61f7f7",
			}}
			initial={{ opacity: 0, y: -12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: index * 0.07, duration: 0.45 }}
		>
			<div className="ad-kpi__top">
				<h2>{item.label}</h2>
				<span className="ad-kpi__change">{item.change}</span>
			</div>
			<p className="ad-kpi__value">{item.value}</p>
			<div className="ad-kpi__foot">
				<span>{item.note}</span>
				<strong>{item.pace}</strong>
			</div>
		</motion.article>
	);
}

function MapPanel() {
	return (
		<section className="ad-map" aria-label="Peta performa kabupaten">
			<div className="ad-map__grid" />
			<header className="ad-map__head">
				<h2>Operational Overview</h2>
				<p>Regional performance · Kabupaten Bantul</p>
			</header>
			<button className="ad-filter" type="button" aria-label="Filter tanggal">
				<span aria-hidden="true">▦</span> Hari ini{" "}
				<span aria-hidden="true">⌄</span>
			</button>
			<img
				className="ad-map__image"
				src={MAP_IMAGE}
				alt="Peta wilayah operasional"
			/>
			{DISTRICT_DATA.map((district) => (
				<motion.div
					className="ad-map__district"
					key={district.id}
					style={{
						left: district.x,
						top: district.y,
						"--district": district.color,
					}}
					initial={{ opacity: 0, scale: 0.8 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ delay: 0.5, duration: 0.35 }}
				>
					<strong>{district.name}</strong>
					<span>{district.value}</span>
					<i className="ad-map__pin" />
				</motion.div>
			))}
			<div className="ad-map__legend">
				<span>
					<i style={{ "--c": "#73e98b" }} />
					Low risk
				</span>
				<span>
					<i style={{ "--c": "#f5dc45" }} />
					Moderate
				</span>
				<span>
					<i style={{ "--c": "#ff5151" }} />
					High risk
				</span>
			</div>
		</section>
	);
}

function BottomCards() {
	return (
		<div className="ad-bottom">
			<section className="ad-summary" aria-label="Ringkasan metrik">
				{HORIZONTAL_METRICS.map((metric) => (
					<div className="ad-summary__metric" key={metric.label}>
						<h3>{metric.label}</h3>
						<strong>{metric.value}</strong>
						<p>
							<em>{metric.delta}</em> {metric.caption}
						</p>
					</div>
				))}
			</section>
			<section className="ad-alert" aria-label="Peringatan operasional">
				<div className="ad-alert__icon" aria-hidden="true">
					!
				</div>
				<div>
					<h2>Operational Risk Alert</h2>
					<p>
						Backlog provisioning mencapai <strong>4,820 unit</strong>. Pantau
						penyelesaian agar target rollout kuartal ini tetap tercapai.
					</p>
				</div>
			</section>
		</div>
	);
}

export default function AnalyticsDashboard() {
	const reduceMotion = useReducedMotion();
	return (
		<main className="ad-page">
			<div className="ad-dashboard" data-node-id="255:5220">
				<header className="ad-header">
					<div className="ad-brand">
						<div className="ad-mark" aria-hidden="true">
							P
						</div>
						<div>
							<h1 className="ad-title">PKL Analytics</h1>
							<p className="ad-subtitle">Operational Intelligence Dashboard</p>
						</div>
					</div>
					<div className="ad-clock">
						<div className="ad-clock__top">
							<time>10:28 AM</time>
							<span className="ad-live">
								<i />
								live
							</span>
						</div>
						<p className="ad-date">Senin, 26 Juni 2026</p>
					</div>
				</header>
				<section className="ad-kpis" aria-label="Key performance indicators">
					{[
						...KPI_DATA,
						...KPI_DATA.slice(0, 3).map((item) => ({
							...item,
							id: `${item.id}-repeat`,
						})),
					].map((item, index) => (
						<KpiCard key={item.id} item={item} index={index} />
					))}
				</section>
				<div className="ad-content">
					<MapPanel />
					<aside className="ad-side">
						<p className="ad-side__label">Risk breakdown · live monitoring</p>
						<AnimasiVertikal duration={reduceMotion ? 0 : 22} />
					</aside>
				</div>
				<BottomCards />
			</div>
		</main>
	);
}
