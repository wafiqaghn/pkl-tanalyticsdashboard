import { motion, useReducedMotion } from "framer-motion";
import mapImage from "../assets/map-background.png";

const metrics = [
	{
		id: "total-re",
		label: "Total RE",
		value: "150 Units",
		change: "+5.2%",
		trend: "up",
		x: 7,
		y: 9,
		side: "left",
	},
	{
		id: "total-pi",
		label: "Total PI",
		value: "34 Units",
		change: "+5.2% from yesterday",
		trend: "up",
		x: 52,
		y: 9,
		side: "left",
	},
	{
		id: "technician-productivity",
		label: "Technician Productivity",
		value: "34%",
		change: "+5.2% from yesterday",
		trend: "up",
		x: 52,
		y: 64,
		side: "left",
	},
	{
		id: "total-ps",
		label: "Total PS",
		value: "30 Units",
		change: "-9.2% from yesterday",
		trend: "down",
		x: 7,
		y: 64,
		side: "left",
	},
	{
		id: "total-ticket",
		label: "Total Ticket",
		value: "150 Ticket",
		change: "+5.2% from yesterday",
		trend: "up",
		x: 7,
		y: 9,
		side: "right",
	},
	{
		id: "total-problem",
		label: "Total Problem",
		value: "30 Problem",
		change: "-9.2% from yesterday",
		trend: "down",
		x: 7,
		y: 64,
		side: "right",
	},
];

const css = `
.rko{--rko-cyan:#7eedfb;--rko-card:rgba(15,22,36,.78);position:relative;width:min(100%,760px);aspect-ratio:760/355;color:#fff;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;isolation:isolate}
.rko__map{position:absolute;z-index:-2;inset:13% 23%;width:54%;height:74%;object-fit:contain;opacity:.33;filter:brightness(.62) saturate(.7)}
.rko__wash{position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(32,135,164,.1),transparent 57%)}
.rko__panel{position:absolute;inset:0 auto auto 0;width:57%;height:100%;border:1px solid rgba(154,188,220,.28);border-radius:20px;background:linear-gradient(145deg,rgba(29,39,55,.82),rgba(8,14,25,.86));backdrop-filter:blur(14px);box-shadow:0 22px 70px rgba(0,0,0,.38),inset 0 1px rgba(255,255,255,.1)}
.rko__panel--right{left:auto;right:0;width:38%}
.rko__metric{position:absolute;z-index:2;width:36%;min-height:90px;padding:0 4px}
.rko__metric--total-re{left:7%;top:10%}.rko__metric--total-pi{left:52%;top:10%}.rko__metric--technician-productivity{left:52%;top:65%}.rko__metric--total-ps{left:7%;top:65%}.rko__metric--total-ticket,.rko__metric--total-problem{left:65%;width:31%}.rko__metric--total-ticket{top:10%}.rko__metric--total-problem{top:65%}
.rko__label{margin:0 0 7px;font-family:Poppins,'Plus Jakarta Sans',sans-serif;font-size:16px;font-weight:600;line-height:1.3;white-space:nowrap}.rko__value{margin:0;color:var(--rko-cyan);font-family:Poppins,'Plus Jakarta Sans',sans-serif;font-size:22px;font-weight:700;line-height:1.3;white-space:nowrap}.rko__change{display:flex;gap:4px;align-items:center;margin:3px 0 0;color:#f4f5f7;font-size:10px;white-space:nowrap}.rko__change--up{color:#04ff00}.rko__change--down{color:#ff4646}.rko__trend{width:7px;height:11px;object-fit:contain}
.rko__connector{position:absolute;z-index:1;left:43.5%;top:27%;width:12%;height:1px;background:linear-gradient(90deg,#8999ad,#7eedfb);transform:rotate(90deg);transform-origin:left center;opacity:.75}.rko__connector::before,.rko__connector::after{content:"";position:absolute;width:8px;height:8px;border:1px solid #7eedfb;border-radius:50%;background:#0b1521;top:50%;transform:translateY(-50%)}.rko__connector::before{left:0}.rko__connector::after{right:0}
.rko__bridge{position:absolute;z-index:0;left:30%;top:48%;width:46%;height:1px;background:linear-gradient(90deg,transparent,#8495aa 12%,#8495aa 88%,transparent);opacity:.75}.rko__bridge::before,.rko__bridge::after{content:"";position:absolute;top:-3px;width:6px;height:6px;border-radius:50%;background:#7eedfb;box-shadow:0 0 10px #7eedfb}.rko__bridge::before{left:0}.rko__bridge::after{right:0}
@media(max-width:580px){.rko{min-width:460px;transform-origin:top left;transform:scale(.72);margin-bottom:-95px}.rko__label{font-size:13px}.rko__value{font-size:17px}.rko__metric{min-height:65px}}
@media(prefers-reduced-motion:reduce){.rko *{scroll-behavior:auto}}
`;

function Metric({ metric, index, reduceMotion }) {
	return (
		<motion.section
			className={`rko__metric rko__metric--${metric.id}`}
			aria-label={`${metric.label}: ${metric.value}, ${metric.change}`}
			initial={reduceMotion ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.42, delay: index * 0.06 }}
		>
			<h2 className="rko__label">{metric.label}</h2>
			<p className="rko__value">{metric.value}</p>
			<p className={`rko__change rko__change--${metric.trend}`}>
				<span aria-hidden="true">{metric.trend === "up" ? "↑" : "↓"}</span>
				{metric.change}
			</p>
		</motion.section>
	);
}

export default function RegionalKpiOverlay({ className = "" }) {
	const reduceMotion = useReducedMotion();
	return (
		<section
			className={`rko${className ? ` ${className}` : ""}`}
			data-node-id="308:19780"
			aria-label="Regional performance indicators"
		>
			<style>{css}</style>
			<img className="rko__map" src={mapImage} alt="" aria-hidden="true" />
			<div className="rko__wash" />
			<div className="rko__panel" data-node-id="308:19781" />
			<div className="rko__panel rko__panel--right" data-node-id="308:19817" />
			<div className="rko__connector" aria-hidden="true" />
			<div className="rko__bridge" aria-hidden="true" />
			{metrics.map((metric, index) => (
				<Metric
					key={metric.id}
					metric={metric}
					index={index}
					reduceMotion={reduceMotion}
				/>
			))}
		</section>
	);
}
