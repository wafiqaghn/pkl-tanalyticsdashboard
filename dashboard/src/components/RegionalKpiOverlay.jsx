import { motion, useReducedMotion } from "framer-motion";
import mapImage from "../assets/map-background.png";
import "./RegionalKpiOverlay.css";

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
