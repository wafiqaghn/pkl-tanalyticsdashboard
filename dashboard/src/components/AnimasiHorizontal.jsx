import { motion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { DEMO_ALERTS } from "../data/dashboardDemo.js";
import useMotionPreference from "../hooks/useMotionPreference.js";
import { normalizeStatus } from "../lib/dashboardViewModel.js";
import HealthGauge from "./HealthGauge.jsx";
import "./AnimasiHorizontal.css";

function MetricCard({ item, index, reduceMotion, duplicate }) {
	return (
		<motion.article
			aria-hidden={duplicate || undefined}
			inert={duplicate || undefined}
			className={`ah__card ah__card--${normalizeStatus(item.status)}`}
			initial={reduceMotion ? false : { opacity: 0, x: 12 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{ delay: index * 0.08, duration: 0.35 }}
		>
			<h3 className="ah__title">{item.city}</h3>
			<div className="ah__body">
				<div className="ah__block">
					<h3>Risk Breakdown</h3>
					<ul>
						<li>
							<span>Register</span>
							<span>{item.register ?? "—"} ↓</span>
						</li>
						<li>
							<span>Provisioning</span>
							<span>{item.provisioning ?? "—"} ↓</span>
						</li>
						<li>
							<span>PI</span>
							<span>{item.pi ?? "—"} ↑</span>
						</li>
						<li>
							<span>Tech. Prod.</span>
							<span>{item.productivity ?? "—"} ↑</span>
						</li>
					</ul>
				</div>
				<div className="ah__block ah__block--score">
					<h3>Health Score</h3>
					<HealthGauge score={item.score} status={item.status} compact />
				</div>
			</div>
			<p className="ah__summary">
				{item.explanationSource === "demo" && (
					<span className="explanation-label">Penjelasan demo · </span>
				)}
				{item.summary ?? "Penjelasan belum tersedia."}
			</p>
		</motion.article>
	);
}

export default function AnimasiHorizontal({
	className = "",
	variant = "Default",
	duration = 25,
	items = DEMO_ALERTS,
}) {
	const reduceMotion = useMotionPreference();
	const [copies, setCopies] = useState(1);
	const viewport = useRef(null);
	const data = variant === "Variant2" ? [...items].reverse() : items;
	const manual = reduceMotion || data.length < 2 || duration <= 0;
	const itemCount = data.length;
	useLayoutEffect(() => {
		const element = viewport.current;
		const measure = () => {
			const card = element.querySelector(".ah__card");
			const group = element.querySelector(".ah__group");
			if (!card || !group || !itemCount) return;
			const stride =
				card.offsetWidth + Number.parseFloat(getComputedStyle(group).gap);
			setCopies(
				Math.max(1, Math.ceil(element.clientWidth / (itemCount * stride))),
			);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, [itemCount]);
	const cycle = Array.from({ length: manual ? 1 : copies }, (_, copy) =>
		data.map((item, index) => ({ item, index, copy })),
	).flat();
	function handleScrollKey(event) {
		if (!manual) return;
		const element = viewport.current;
		const targets = {
			Home: 0,
			End: element.scrollWidth,
			ArrowLeft: element.scrollLeft - 200,
			ArrowRight: element.scrollLeft + 200,
		};
		if (Object.hasOwn(targets, event.key)) {
			event.preventDefault();
			element.scrollLeft = targets[event.key];
		}
	}
	return (
		<section
			className={`ah${manual ? " ah--manual" : ""}${className ? ` ${className}` : ""}`}
			aria-label="Animasi horizontal analitik"
		>
			<section
				className="ah__viewport"
				ref={viewport}
				onKeyDown={handleScrollKey}
				tabIndex={manual && data.length ? 0 : undefined}
				aria-label={
					manual
						? "Daftar alert, geser horizontal untuk membaca"
						: "Alert bergulir"
				}
			>
				{data.length === 0 ? (
					<p className="animation-empty">Belum ada alert.</p>
				) : (
					<div
						className="ah__track"
						style={{ "--marquee-duration": `${duration}s` }}
					>
						{["first", "duplicate"].map((group) => (
							<div
								className="ah__group"
								key={group}
								aria-hidden={group === "duplicate"}
								inert={group === "duplicate"}
							>
								{cycle.map(({ item, index, copy }) => (
									<MetricCard
										item={item}
										index={index}
										reduceMotion={reduceMotion}
										duplicate={copy > 0}
										key={`${item.id}-${copy}`}
									/>
								))}
							</div>
						))}
					</div>
				)}
			</section>
		</section>
	);
}
