import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
	VERTICAL_GEOMETRY,
	verticalPositions,
} from "../config/dashboardLayout.js";
import {
	DEMO_FINANCE_CARDS,
	DEMO_OPERATIONAL_CARDS,
} from "../data/dashboardDemo.js";
import useMotionPreference from "../hooks/useMotionPreference.js";
import RegionalCard from "./RegionalCard.jsx";
import "./AnimasiVertikal.css";

const VARIANT_LABELS = ["Default", "Variant2", "Variant3", "Variant4"];

export default function AnimasiVertikal({
	className = "",
	duration = 18,
	variant,
	showControls = false,
	viewportHeight = 680,
	cardType = "provisioning",
	autoScroll,
	items,
	geometry = VERTICAL_GEOMETRY,
}) {
	const reduceMotion = useMotionPreference();
	const [activeIndex, setActiveIndex] = useState(
		Math.max(0, VARIANT_LABELS.indexOf(variant)),
	);
	const cards =
		items ??
		(cardType === "finance" ? DEMO_FINANCE_CARDS : DEMO_OPERATIONAL_CARDS);
	const automatic =
		(autoScroll ?? variant == null) &&
		!reduceMotion &&
		duration > 0 &&
		cards.length > 1;
	const controlledIndex =
		autoScroll !== true && variant != null
			? Math.max(0, VARIANT_LABELS.indexOf(variant))
			: activeIndex;
	const mainCardIndex = Math.min(
		controlledIndex,
		Math.max(0, cards.length - 1),
	);
	const { positions, height } = verticalPositions(
		cards.length,
		mainCardIndex,
		geometry,
	);
	const cycleLength = cards.length;
	useEffect(() => {
		if (!automatic || cycleLength < 2) return;
		const timer = window.setInterval(
			() => setActiveIndex((index) => (index + 1) % cycleLength),
			duration * 1000,
		);
		return () => window.clearInterval(timer);
	}, [automatic, duration, cycleLength]);
	const select = (index) => {
		setActiveIndex(index);
	};
	const domain = cardType === "finance" ? "keuangan" : "operasional";
	return (
		<section
			className={`av-vertical${className ? ` ${className}` : ""}`}
			aria-label={`Animasi vertikal ${domain}`}
			style={{
				"--av-card-width": `${geometry.width}px`,
				"--av-compact-width": `${geometry.compactWidth}px`,
				"--av-card-height": `${geometry.height}px`,
				"--av-compact-height": `${geometry.compactHeight}px`,
			}}
		>
			{showControls && (
				<nav className="av-variants" aria-label="Pilih variant animasi">
					{VARIANT_LABELS.slice(0, cards.length).map((label, index) => (
						<button
							className="animation-control"
							aria-pressed={mainCardIndex === index}
							key={label}
							type="button"
							onClick={() => select(index)}
						>
							{label}
						</button>
					))}
				</nav>
			)}
			<div className="av-viewport" style={{ height: viewportHeight }}>
				{cards.length === 0 ? (
					<p className="animation-empty">Belum ada data {domain}.</p>
				) : (
					<motion.div
						className="av-track"
						initial={false}
						animate={{ y: -(positions[mainCardIndex] ?? 0) }}
						transition={
							reduceMotion
								? { duration: 0 }
								: { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
						}
						style={{ height }}
					>
						{cards.map((item, index) => (
							<motion.div
								className="av-card-slot"
								data-state={
									index === mainCardIndex
										? "active"
										: index < mainCardIndex
											? "leaving"
											: "entering"
								}
								key={item.id}
								initial={false}
								animate={{
									top: positions[index],
									scale: 1,
									opacity: index === mainCardIndex ? 1 : 0.72,
								}}
								whileHover={reduceMotion ? undefined : { y: -4 }}
								transition={
									reduceMotion
										? { duration: 0 }
										: { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
								}
							>
								<RegionalCard
									item={item}
									compact={index !== mainCardIndex}
									domain={cardType === "finance" ? "finance" : "operational"}
								/>
							</motion.div>
						))}
					</motion.div>
				)}
			</div>
		</section>
	);
}
