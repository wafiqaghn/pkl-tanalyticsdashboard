import { motion } from "framer-motion";
import { useLayoutEffect, useState } from "react";
import mapImage from "../assets/map-background.png";
import AnimasiHorizontal from "./AnimasiHorizontal.jsx";
import AnimasiVertikal from "./AnimasiVertikal.jsx";
import DatePicker from "./DatePicker.jsx";
import StatusIndicator from "./StatusIndicator.jsx";
import "./DesignGallery.css";

const KPI = [
	{
		label: "Net Revenue",
		value: "Rp 58.2B",
		badge: "↗ +8.4%",
		foot: "Target: Rp 53.7B",
		metric: "108.3% Pace",
		color: "green",
	},
	{
		label: "Gross Margin",
		value: "42.4%",
		badge: "⌁ -1.6%",
		foot: "Target: Rp 53.7B",
		metric: "108.3% Pace",
		color: "yellow",
	},
	{
		label: "Financial Exposure",
		value: "Rp 8.6B",
		badge: "14.7% CapEx",
		foot: "High risk tranches",
		metric: "14.7% Total",
		color: "red",
	},
	{
		label: "Critical Projects",
		value: "12 Projects",
		badge: "●",
		foot: "Immediate action needed",
		metric: "4 Segments",
		color: "red",
	},
	{
		label: "Watchlist",
		value: "27 Projects",
		badge: "+4 WoW",
		foot: "Close monitoring",
		metric: "6 Regions",
		color: "yellow",
	},
	{
		label: "Provisioning Backlog",
		value: "4,820 Units",
		badge: "88% Pace",
		foot: "On-track for Q4 rollout",
		metric: "92% Target",
		color: "cyan",
	},
	{
		label: "Active Assurance",
		value: "1,284 Tickets",
		badge: "86 Breaches",
		foot: "Mean MTTR: 3.4 hrs",
		metric: "SLA 4.0h",
		color: "red",
	},
];
const QUICK_METRICS = [
	{
		title: "Total RE",
		value: "150 Units",
		delta: "+5.2%",
		label: "from yesterday",
	},
	{
		title: "Total PI",
		value: "34 Units",
		delta: "+5.2%",
		label: "from yesterday",
	},
	{
		title: "Total Ticket",
		value: "150 Tickets",
		delta: "+5.2%",
		label: "from yesterday",
	},
	{
		title: "Total PS",
		value: "30 Units",
		delta: "-9.2%",
		label: "from yesterday",
		negative: true,
	},
	{
		title: "Technician Productivity",
		value: "34%",
		delta: "+5.2%",
		label: "from yesterday",
	},
	{
		title: "Total Problem",
		value: "30 Problems",
		delta: "-9.2%",
		label: "from yesterday",
		negative: true,
	},
];
const CLOCK = {
	time: "10:28 AM",
	date: "Senin, 26 Juni 2026",
	status: "live",
};
const REVENUE = [
	{ title: "Revenue", value: "58jt", delta: "+5.2%" },
	{ title: "Gross Profit", value: "34jt", delta: "+5.2%" },
	{ title: "COGS", value: "24jt", delta: "-9.2%", negative: true },
	{ title: "Net Income", value: "15jt", delta: "+5.2%" },
];
const MAP_MARKERS = [
	{
		id: "banda-aceh",
		name: "Banda Aceh",
		x: 6,
		y: 27,
		indicatorType: "triangle",
		status: "critical",
	},
	{
		id: "sumatera-utara",
		name: "Sumatera Utara",
		x: 8,
		y: 46,
		indicatorType: "circle",
		status: "critical",
	},
	{
		id: "kalimantan-tengah",
		name: "Kalimantan Tengah",
		x: 41,
		y: 33,
		indicatorType: "circle",
		status: "critical",
	},
	{
		id: "kalimantan-selatan",
		name: "Kalimantan Selatan",
		x: 34,
		y: 57,
		indicatorType: "triangle",
		status: "critical",
	},
	{
		id: "sulawesi-selatan",
		name: "Sulawesi Selatan",
		x: 54,
		y: 72,
		indicatorType: "circle",
		status: "critical",
	},
	{
		id: "sulawesi-utara",
		name: "Sulawesi Utara",
		x: 63,
		y: 37,
		indicatorType: "circle",
		status: "critical",
	},
	{
		id: "papua-barat",
		name: "Papua Barat",
		x: 82,
		y: 48,
		indicatorType: "triangle",
		status: "critical",
	},
	{
		id: "maluku-utara",
		name: "Maluku Utara",
		x: 83,
		y: 80,
		indicatorType: "circle",
		status: "critical",
	},
	{
		id: "jawa-timur",
		name: "Jawa Timur",
		x: 25,
		y: 86,
		indicatorType: "circle",
		status: "critical",
	},
];

function KpiCard({ item }) {
	const color = {
		green: "#22cc62",
		yellow: "#e5dc20",
		red: "#ed303b",
		cyan: "#18c9d7",
	}[item.color];
	return (
		<motion.article className="fix__kpi" style={{ "--fix-accent": color }}>
			<div className="fix__kpi-head">
				<h2>{item.label}</h2>
				<span className="fix__badge">{item.badge}</span>
			</div>
			<p className="fix__kpi-value">{item.value}</p>
			<div className="fix__kpi-foot">
				<span>{item.foot}</span>
				<strong>{item.metric}</strong>
			</div>
		</motion.article>
	);
}

function QuickMetrics({ items, className }) {
	return (
		<section className={className}>
			{items.map((item) => (
				<article className="fix__quick" key={item.title}>
					<h3>{item.title}</h3>
					<strong>{item.value}</strong>
					<p>
						<em className={item.negative ? "is-negative" : ""}>{item.delta}</em>{" "}
						{item.label}
					</p>
				</article>
			))}
		</section>
	);
}

export default function DesignGallery() {
	const [dateOpen, setDateOpen] = useState(false);
	const [appliedDate, setAppliedDate] = useState(null);
	const [stageScale, setStageScale] = useState(1);

	useLayoutEffect(() => {
		const fitStage = () => {
			setStageScale(
				Math.min(window.innerWidth / 2400, window.innerHeight / 1200),
			);
		};
		fitStage();
		window.addEventListener("resize", fitStage);
		return () => window.removeEventListener("resize", fitStage);
	}, []);

	return (
		<main className="fix">
			<div className="fix__stage" style={{ "--fix-scale": stageScale }}>
				<div className="fix__canvas">
					<header className="fix__top">
						<section className="fix__kpis" aria-label="Performance metrics">
							{KPI.map((item) => (
								<KpiCard item={item} key={item.label} />
							))}
						</section>
						<div className="fix__clock">
							<div className="fix__clock-row">
								<time>{CLOCK.time}</time>
								<span className="fix__live">
									<i />
									{CLOCK.status}
								</span>
							</div>
							<p className="fix__date">{CLOCK.date}</p>
						</div>
					</header>
					<div className="fix__main">
						<QuickMetrics className="fix__left-quick" items={QUICK_METRICS} />
						<QuickMetrics className="fix__right-quick" items={REVENUE} />
						<section
							className="fix__map"
							aria-label="Peta Indonesia dan titik risiko"
						>
							<img
								className="fix__map-image"
								src={mapImage}
								alt="Peta Indonesia"
							/>
							<div className="fix__map-glow" />
							{MAP_MARKERS.map((marker) => (
								<StatusIndicator
									className="fix__marker"
									key={marker.id}
									label={`${marker.name}: ${marker.status}`}
									status={marker.status}
									style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
									type={marker.indicatorType}
								/>
							))}
						</section>
						<div className="fix__left-vertical">
							<AnimasiVertikal
								duration={8}
								viewportHeight={530}
								cardType="provisioning"
								autoScroll
							/>
						</div>
						<div className="fix__right-vertical">
							<AnimasiVertikal
								duration={10}
								viewportHeight={530}
								variant="Default"
								cardType="finance"
								autoScroll
							/>
						</div>
						<button
							className="fix__filter-button fix__filter"
							onClick={() => setDateOpen((open) => !open)}
							type="button"
						>
							<span>▦</span>
							{appliedDate
								? appliedDate.toLocaleDateString("id-ID")
								: "Hari ini"}
							<span>⌄</span>
						</button>
						{dateOpen && (
							<div className="fix__filter-popover">
								<DatePicker
									onApply={(date) => {
										setAppliedDate(date);
										setDateOpen(false);
									}}
								/>
							</div>
						)}
						<section className="fix__bottom" aria-label="Metric cards">
							<AnimasiHorizontal duration={32} />
						</section>
					</div>
				</div>
			</div>
		</main>
	);
}
