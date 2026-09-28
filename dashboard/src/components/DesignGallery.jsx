import { motion } from "framer-motion";
import { useLayoutEffect, useState } from "react";
import mapImage from "../assets/map-background.png";
import AnimasiHorizontal from "./AnimasiHorizontal.jsx";
import AnimasiVertikal from "./AnimasiVertikal.jsx";
import DatePicker from "./DatePicker.jsx";
import StatusIndicator from "./StatusIndicator.jsx";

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

const css = `
.fix{--fix-bg:#070c18;--fix-panel:#0a0d15;min-height:100vh;width:100%;padding:39.844px;background:var(--fix-bg);color:#f5f6fa;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;}.fix__canvas{max-width:2812.5px;min-height:calc(100vh - 79.688px);margin:auto;position:relative}.fix__top{display:grid;grid-template-columns:minmax(0,1fr) 421.875px;gap:39.844px;align-items:start;border-bottom:1.172px solid #202431;padding:0 0 18.75px}.fix__kpis{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:9.375px}.fix__kpi{height:165.234px;min-width:0;padding:16.406px;border:1.172px solid color-mix(in srgb,var(--fix-accent),transparent 23%);border-radius:21.094px;background:linear-gradient(150deg,#0d1421,#070b14 80%);box-shadow:0 9.375px 28.125px #0003}.fix__kpi-head{display:flex;align-items:center;justify-content:space-between;gap:5.859px}.fix__kpi h2{margin:0;color:#c7cad1;font-size:14.062px;line-height:1.25;font-weight:500;white-space:nowrap}.fix__badge{display:inline-flex;align-items:center;justify-content:center;max-width:103.125px;min-height:23.438px;padding:2.344px 7.031px;border:1.172px solid color-mix(in srgb,var(--fix-accent),transparent 68%);border-radius:7.031px;background:color-mix(in srgb,var(--fix-accent),transparent 91%);color:var(--fix-accent);font-size:11.719px;font-weight:800;text-align:center;line-height:1.1}.fix__kpi-value{margin:19.922px 0 14.062px;font-size:22.266px;font-weight:800;letter-spacing:-.35px;white-space:nowrap}.fix__kpi-foot{display:flex;justify-content:space-between;gap:7.031px;align-items:flex-start;color:#aeb4c0;font-size:11.719px;line-height:1.25}.fix__kpi-foot span{max-width:65%}.fix__kpi-foot strong{color:var(--fix-accent);font-size:12.891px;text-align:right}.fix__clock{text-align:right;padding-top:2.344px}.fix__clock-row{display:flex;align-items:center;justify-content:flex-end;gap:11.719px}.fix__clock time{font:700 39.844px Poppins,Arial,sans-serif;letter-spacing:-1.172px;white-space:nowrap}.fix__live{display:inline-flex;align-items:center;gap:7.031px;border-radius:23.438px;padding:7.031px 11.719px;background:#ffffff18;color:#f5f6fa;font-size:14.062px}.fix__live i{width:10.547px;height:10.547px;border-radius:50%;background:#3cff16;box-shadow:0 0 11.719px #3cff16}.fix__date{margin:4.688px 0 0;font:400 23.438px Poppins,Arial,sans-serif;color:#e5e5e9;white-space:nowrap}
.fix__main{height:925.781px;position:relative;margin-top:21.094px}.fix__left-quick,.fix__right-quick{position:absolute;z-index:4;top:11.719px;width:403.125px;display:grid;grid-template-columns:1fr 1fr;gap:0 11.719px;border:1.172px solid #262832;border-radius:23.438px;padding:14.062px 17.578px;background:#0b0d14}.fix__left-quick{left:0}.fix__right-quick{right:0}.fix__quick{min-width:0;padding:3.516px 0 9.375px;border-bottom:1.172px solid #31313a}.fix__quick:nth-last-child(-n+3){border-bottom:0;padding-top:9.375px;padding-bottom:0}.fix__quick h3{font-size:14.062px;margin:0 0 5.859px}.fix__quick strong{display:block;font-size:22.266px;color:#77e8f5;line-height:1.15}.fix__quick p{margin:3.516px 0 0;font-size:11.719px;white-space:nowrap}.fix__quick p em{font-style:normal;color:#04ff00}.fix__quick p em.is-negative{color:#ff242b}.fix__map{position:absolute;inset:110.156px 369.141px 79.688px;overflow:visible}.fix__map-image{position:absolute;width:100%;height:100%;object-fit:contain;opacity:.83;filter:brightness(1.12) saturate(.72)}.fix__map-glow{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 48%,var(--fix-bg) 100%)}.fix__marker{position:absolute;z-index:2;display:block;translate:-50% -50%}.fix__left-vertical,.fix__right-vertical{position:absolute;top:257.812px;z-index:5;width:459.375px;height:628.125px;overflow:visible}.fix__left-vertical{left:0}.fix__right-vertical{right:0}.fix__vlabel{display:none}.fix__left-vertical .av-vertical,.fix__right-vertical .av-vertical{width:100%;--av-card-width:459.375px;--av-compact-width:321.094px;--av-card-height:349.219px;--av-compact-height:255.469px}.fix__left-vertical .av-viewport,.fix__right-vertical .av-viewport{height:621.094px!important;mask-image:linear-gradient(transparent,#000 4%,#000 96%,transparent)}.fix__left-vertical .av-track,.fix__right-vertical .av-track{gap:23.438px}.fix__left-vertical .av-card,.fix__right-vertical .av-card{border-radius:30.469px;padding:19.922px;gap:10.547px;height:349px;flex-basis:var(--av-card-height)}.fix__left-vertical .av-card--compact,.fix__right-vertical .av-card--compact{height:255px;flex-basis:var(--av-compact-height);padding:14.062px}.fix__left-vertical .av-card__header h2,.fix__right-vertical .av-card__header h2{font-size:28.125px}.fix__left-vertical .av-breakdown h3,.fix__right-vertical .av-breakdown h3,.fix__left-vertical .av-health h3,.fix__right-vertical .av-health h3{font-size:19.922px}.fix__left-vertical .av-gauge,.fix__right-vertical .av-gauge{transform:scale(.84);transform-origin:top center;height:128.906px}.fix__left-vertical .av-gauge--compact,.fix__right-vertical .av-gauge--compact{transform:scale(.68);height:89.062px}.fix__left-vertical .av-card__summary,.fix__right-vertical .av-card__summary{font-size:14.062px;letter-spacing:.15px}.fix__bottom{position:absolute;z-index:6;left:50%;bottom:0;transform:translateX(-50%);width:min(1425px,calc(100% - 820.312px));height:328.125px;padding:14.062px 16.406px;border:1.172px solid #5b5b61;border-radius:25.781px 25.781px 0 0;background:linear-gradient(145deg,rgba(16,21,34,.98),rgba(9,13,23,.99));box-shadow:0 -7.031px 35.156px #0006}.fix__bottom .ah{height:287.109px;overflow:hidden;mask-image:none}.fix__bottom .ah__track{padding:4.688px 0}.fix__bottom .ah__group{gap:21.094px;padding-right:21.094px}.fix__bottom .ah__card{width:clamp(304.688px,calc((100vw - 1103.906px)/3),405.469px);min-height:257.812px;padding:15.234px;border-radius:15.234px}.fix__bottom .ah__title{font-size:22.266px;margin-bottom:10.547px}.fix__bottom .ah__body{grid-template-columns:minmax(0,1fr) 114.844px;gap:9.375px}.fix__bottom .ah__gauge{width:112.5px;height:79.688px}.fix__bottom .ah__score{font-size:25.781px}.fix__bottom .ah__block h3{font-size:14.062px}.fix__bottom .ah__block li{font-size:11.719px}.fix__bottom .ah__summary{font-size:10.547px;line-height:1.3;margin-top:7.031px;padding-top:5.859px}.fix__filter{position:absolute;right:0;top:-21.094px;z-index:9;width:227.344px}.fix__filter .dp{transform:scale(.75);transform-origin:top right;width:445.312px}.fix__filter-button{display:inline-flex;gap:9.375px;align-items:center;padding:9.375px 14.062px;border:1.172px solid #282d39;border-radius:25.781px;background:#0d111c;color:#d5d8df;font:15.234px inherit;cursor:pointer}.fix__filter-popover{position:absolute;top:49.219px;right:0;width:333.984px;z-index:10}.fix__filter-popover .dp{width:445.312px;transform:scale(.75);transform-origin:top right}
.fix__right-vertical .av-card--finance{border-color:#bba627;background:linear-gradient(145deg,rgba(68,58,7,.82),rgba(22,20,10,.96));box-shadow:0 17.578px 67.969px rgba(0,0,0,.32),inset 0 1.172px rgba(255,245,150,.12)}.fix__right-vertical .av-card--finance .av-card__summary{border-color:rgba(250,226,74,.33)}.fix__right-vertical .av-card--finance .av-gauge__track{stroke:rgba(255,225,115,.24)}

.fix{position:fixed;inset:0;width:100vw;height:100vh;min-height:0;padding:0;overflow:hidden;background:#070c18}
.fix__stage{position:absolute;left:50%;top:50%;width:2400px;height:1200px;transform:translate(-50%,-50%) scale(var(--fix-scale,1));transform-origin:center center}
.fix__canvas{position:relative;width:2400px;height:1200px;min-height:0;max-width:none;margin:0;padding:40px 40px 0}
.fix__main{height:955px;margin-top:21px}
.fix__left-quick{width:620px;height:200px;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:0 14px;padding:14px 16px}
.fix__right-quick{width:360px;height:200px;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:0 14px;padding:14px 16px}
.fix__quick:nth-last-child(-n+3){border-bottom:0;padding-top:8px;padding-bottom:0}
.fix__map{left:640px;top:90px;right:auto;bottom:auto;width:1200px;height:480px}
.fix__map-image{object-fit:fill}
.fix__left-vertical,.fix__right-vertical{top:235px;width:460px;height:680px}
.fix__left-vertical .av-vertical,.fix__right-vertical .av-vertical{--av-card-width:460px;--av-compact-width:320px;--av-card-height:349px;--av-compact-height:255px}
.fix__left-vertical .av-viewport,.fix__right-vertical .av-viewport{height:680px!important;min-height:0}
.fix__bottom{width:1425px;height:327px;padding:20px}
.fix__bottom .ah{height:287px}
.fix__bottom .ah__card{width:445px;min-height:258px}
.fix__bottom .ah__group{gap:21px;padding-right:21px}
.fix__bottom .ah__card{width:445px;min-height:258px}
.fix__bottom .ah__summary{font-size:13px;line-height:1.3}
.fix__filter{top:-38px}
.fix__filter-button{font-size:13px}
.fix__right-quick .fix__quick:nth-last-child(-n+2){border-bottom:0}
`;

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
			<style>{css}</style>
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
