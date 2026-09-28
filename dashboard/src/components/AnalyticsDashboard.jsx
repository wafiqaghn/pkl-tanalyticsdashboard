import { motion, useReducedMotion } from "framer-motion";
import AnimasiVertikal from "./AnimasiVertikal.jsx";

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

const css = `
.ad-page{--ad-text:#f8f7f7;--ad-muted:#c4c5cb;--ad-glass:rgba(13,20,33,.74);min-height:100vh;background:#080b12;color:var(--ad-text);font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;padding:32px;overflow:hidden}
.ad-dashboard{width:min(100%,2320px);min-height:1120px;margin:auto;position:relative;background:radial-gradient(ellipse at 51% 46%,rgba(14,26,43,.6),transparent 65%)}
.ad-header{height:198px;display:flex;align-items:flex-start;justify-content:space-between;position:relative;z-index:2}.ad-brand{display:flex;gap:16px;align-items:center}.ad-mark{width:46px;height:46px;border:1px solid rgba(126,237,251,.5);border-radius:15px;display:grid;place-items:center;color:#7eedfb;font-weight:800;font-size:20px;background:rgba(126,237,251,.09);box-shadow:0 0 32px #7eedfb26}.ad-title{margin:0;font-size:27px;letter-spacing:-.8px}.ad-subtitle{margin:5px 0 0;color:var(--ad-muted);font-size:13px;letter-spacing:.4px}.ad-clock{text-align:right}.ad-clock__top{display:flex;gap:14px;align-items:center;justify-content:flex-end}.ad-clock time{font-family:Poppins,Arial,sans-serif;font-size:40px;font-weight:700;letter-spacing:-1px}.ad-live{display:flex;align-items:center;gap:8px;border:1px solid #49eb824a;background:#49eb8214;border-radius:20px;padding:8px 13px;font-weight:700;font-size:13px;color:#72ef92}.ad-live i{width:8px;height:8px;border-radius:50%;background:#4be979;box-shadow:0 0 10px #4be979}.ad-date{margin:0;color:white;font-family:Poppins,Arial,sans-serif;font-size:19px;letter-spacing:.7px}
.ad-kpis{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;position:relative;z-index:2;margin:0 20px 28px}.ad-kpi{min-height:144px;position:relative;overflow:hidden;border:1px solid color-mix(in srgb,var(--ad-accent),transparent 55%);border-radius:18px;padding:15px;background:linear-gradient(145deg,rgba(17,26,48,.87),rgba(9,15,28,.82));backdrop-filter:blur(12px);box-shadow:0 10px 28px #0005}.ad-kpi::after{content:"";height:2px;position:absolute;left:15px;right:15px;bottom:0;background:linear-gradient(90deg,transparent,var(--ad-accent),transparent);opacity:.7}.ad-kpi__top{display:flex;align-items:flex-start;justify-content:space-between;gap:6px}.ad-kpi h2{margin:0;color:#d5d5d5;font-size:12px;font-weight:500}.ad-kpi__change{padding:4px 6px;border-radius:6px;background:color-mix(in srgb,var(--ad-accent),transparent 86%);color:var(--ad-accent);font-size:10px;font-weight:800;white-space:nowrap}.ad-kpi__value{font-size:23px;font-weight:800;letter-spacing:-.5px;margin:18px 0 10px;white-space:nowrap}.ad-kpi__foot{display:flex;justify-content:space-between;gap:3px;color:#b8bbc4;font-size:10px}.ad-kpi__foot strong{color:var(--ad-accent)}
.ad-content{height:610px;display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:24px;position:relative;z-index:1}.ad-map{position:relative;min-width:0;border:1px solid #222f42;border-radius:25px;overflow:hidden;background:linear-gradient(180deg,#101b2a99,#080e1899);box-shadow:inset 0 0 70px #0005}.ad-map__head{position:absolute;z-index:1;top:23px;left:26px}.ad-map__head h2{margin:0;font-size:19px}.ad-map__head p{margin:5px 0;color:#b4bdc8;font-size:12px}.ad-map__image{position:absolute;inset:14% 12% 4%;width:76%;height:82%;object-fit:contain;opacity:.83;filter:saturate(.82) brightness(.84)}.ad-map__grid{position:absolute;inset:0;opacity:.19;background-image:linear-gradient(#53647e33 1px,transparent 1px),linear-gradient(90deg,#53647e33 1px,transparent 1px);background-size:54px 54px;mask-image:radial-gradient(ellipse,#000 25%,transparent 78%)}.ad-map__district{position:absolute;z-index:1;transform:translate(-50%,-50%);border:1px solid color-mix(in srgb,var(--district),transparent 28%);background:#07101bd9;box-shadow:0 0 26px color-mix(in srgb,var(--district),transparent 65%);border-radius:9px;padding:8px 10px;min-width:122px}.ad-map__district strong{display:block;color:var(--district);font-size:12px}.ad-map__district span{display:block;margin-top:3px;color:#fff;font-size:11px}.ad-map__pin{position:absolute;width:11px;height:11px;border:2px solid #fff;border-radius:50%;background:var(--district);box-shadow:0 0 13px var(--district);top:calc(100% + 8px);left:50%;transform:translateX(-50%)}.ad-filter{position:absolute;right:22px;top:20px;display:flex;gap:8px;align-items:center;border:1px solid #454950;border-radius:24px;background:#0e1421cc;color:#ddd;padding:9px 14px;font-size:12px}.ad-map__legend{position:absolute;bottom:19px;left:23px;display:flex;gap:15px;color:#d4d9e2;font-size:11px}.ad-map__legend span{display:flex;align-items:center;gap:6px}.ad-map__legend i{height:7px;width:7px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}
.ad-side{height:100%;overflow:hidden;border:1px solid #793f45;border-radius:22px;background:linear-gradient(145deg,#3a151bbf,#130c11e8);padding:14px;box-shadow:0 14px 55px #0007}.ad-side__label{color:#f2bcbc;text-transform:uppercase;letter-spacing:1.3px;font-size:10px;margin:0 0 12px 5px}.ad-side .av-vertical{width:100%;--av-card-width:100%;--av-compact-width:88%;--av-card-height:316px;--av-compact-height:236px}.ad-side .av-viewport{height:550px!important;mask-image:linear-gradient(transparent,#000 5%,#000 95%,transparent)}.ad-side .av-track{gap:17px}.ad-side .av-card{border-radius:22px;padding:16px;flex-basis:var(--av-card-height)}.ad-side .av-card--compact{flex-basis:var(--av-compact-height);padding:12px}.ad-side .av-card__header h2{font-size:23px}.ad-side .av-breakdown h3,.ad-side .av-health h3{font-size:17px}.ad-side .av-gauge{transform:scale(.83);transform-origin:top center;height:110px}.ad-side .av-gauge--compact{transform:scale(.72);height:80px}.ad-side .av-card__summary{font-size:11px}
.ad-bottom{height:190px;margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:16px}.ad-summary{border:1px solid #34343b;border-radius:22px;background:linear-gradient(115deg,#17191fd9,#141317c9);padding:18px 20px;display:flex;gap:30px;align-items:center;overflow:hidden}.ad-summary__metric{min-width:130px}.ad-summary__metric h3{font-size:13px;margin:0 0 8px}.ad-summary__metric strong{font-family:Poppins,Arial,sans-serif;color:#7eedfb;font-size:23px}.ad-summary__metric p{font-size:11px;margin:5px 0;color:#d3d3d3}.ad-summary__metric em{color:#04ff00;font-style:normal}.ad-alert{display:flex;gap:15px;align-items:center;border:1px solid #ed7a422f;border-radius:22px;padding:18px 22px;background:linear-gradient(110deg,#341e19c9,#161317d9)}.ad-alert__icon{flex:none;display:grid;place-items:center;width:43px;height:43px;border-radius:14px;background:#ff89551c;color:#ff9c6c;font-size:21px}.ad-alert h2{font-size:14px;margin:0 0 6px}.ad-alert p{font-size:11px;line-height:1.5;color:#d0c6c3;margin:0}.ad-alert strong{color:#ffad83}
@media(max-width:1250px){.ad-page{padding:20px}.ad-dashboard{min-height:auto}.ad-header{height:150px}.ad-kpis{grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 20px}.ad-content{height:auto;grid-template-columns:minmax(0,1fr) 350px}.ad-map{height:570px}.ad-side{height:570px}.ad-side .av-viewport{height:520px!important}.ad-bottom{height:auto;grid-template-columns:1fr}.ad-summary,.ad-alert{min-height:145px}}
@media(max-width:760px){.ad-page{padding:14px}.ad-header{height:auto;min-height:140px;gap:15px}.ad-title{font-size:19px}.ad-subtitle{font-size:11px}.ad-mark{width:38px;height:38px}.ad-clock time{font-size:27px}.ad-date{font-size:13px}.ad-live{font-size:10px;padding:6px 9px}.ad-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ad-kpi{min-height:125px;padding:12px}.ad-kpi__value{font-size:19px}.ad-content{grid-template-columns:1fr;gap:14px}.ad-map{height:470px}.ad-side{height:470px}.ad-side .av-viewport{height:420px!important}.ad-map__image{inset:19% 2% 8%;width:96%;height:72%}.ad-map__district{min-width:94px;padding:6px}.ad-map__district strong,.ad-map__district span{font-size:9px}.ad-map__legend{gap:8px;bottom:12px;font-size:9px}.ad-bottom{margin-top:14px}.ad-summary{gap:12px;padding:14px}.ad-summary__metric{min-width:0;flex:1}.ad-summary__metric strong{font-size:19px}.ad-alert{padding:14px}.ad-filter{top:auto;bottom:15px;right:12px}}
@media(prefers-reduced-motion:reduce){.ad-kpi{scroll-behavior:auto}}
`;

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
			<style>{css}</style>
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
