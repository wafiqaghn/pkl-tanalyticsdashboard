import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import "./AnimasiVertikal.css";

const riskItems = [
	{ label: "Register", value: "12%", tone: "critical", arrow: "↓" },
	{ label: "Provisioning", value: "8%", tone: "critical", arrow: "↓" },
	{ label: "PI", value: "35%", tone: "warning", arrow: "↑" },
	{ label: "Tech. Prod.", value: "45%", tone: "warning", arrow: "↑" },
];

const domainData = {
	provisioning: {
		title: "Banda Aceh",
		sectionTitle: "Risk Breakdown",
		items: riskItems,
		score: "20",
		status: "Critical",
		summary:
			"Register meningkat 25% sementara Provisioning turun 86% dan PI terlambat 86%. Kondisi ini mengindikasikan risiko penumpukan backlog dan keterlambatan operasional.",
	},
	finance: {
		title: "Banda Aceh",
		sectionTitle: "Financial Breakdown",
		items: [
			{ label: "Revenue", value: "58jt", tone: "healthy", arrow: "↑" },
			{ label: "Gross Profit", value: "34jt", tone: "healthy", arrow: "↑" },
			{ label: "COGS", value: "24jt", tone: "warning", arrow: "↓" },
			{ label: "Net Income", value: "15jt", tone: "healthy", arrow: "↑" },
		],
		score: "68",
		status: "Watch",
		summary:
			"Revenue 58jt dan gross profit 34jt. COGS 24jt perlu dipantau untuk menjaga net income dan margin tetap sesuai target.",
	},
};

function Gauge({ compact = false, score, status }) {
	return (
		<div
			className={`av-gauge${compact ? " av-gauge--compact" : ""}`}
			role="img"
			aria-label={`Health score 20 dari 100, ${status}`}
		>
			<svg
				className="av-gauge__dial"
				viewBox="0 0 150 100"
				role="img"
				aria-hidden="true"
			>
				<path className="av-gauge__track" d="M 15 88 A 60 60 0 1 1 135 88" />
				<path className="av-gauge__value" d="M 15 88 A 60 60 0 0 1 44 37" />
				<circle className="av-gauge__needle" cx="75" cy="88" r="3" />
			</svg>
			<div className="av-gauge__score">
				<strong>{score}</strong>
				<span>/ 100</span>
			</div>
			<span className="av-gauge__status">{status}</span>
		</div>
	);
}

function RiskBreakdown({ items, title }) {
	return (
		<section className="av-breakdown" aria-label="Risk Breakdown">
			<h3>{title}</h3>
			<ul>
				{items.map((item) => (
					<li className="av-risk" key={item.label}>
						<span className={`av-risk__dot av-risk__dot--${item.tone}`} />
						<span className="av-risk__label">{item.label}</span>
						<span
							className={`av-risk__arrow av-risk__arrow--${item.tone}`}
							aria-hidden="true"
						>
							{item.arrow}
						</span>
						<strong className={`av-risk__value av-risk__value--${item.tone}`}>
							{item.value}
						</strong>
					</li>
				))}
			</ul>
		</section>
	);
}

function AnalyticsCard({
	compact = false,
	index = 0,
	cardType = "provisioning",
}) {
	const data = domainData[cardType] ?? domainData.provisioning;
	return (
		<motion.article
			className={`av-card av-card--${cardType}${compact ? " av-card--compact" : ""}`}
			aria-label={`Ringkasan risiko Banda Aceh ${index + 1}`}
			initial={false}
			whileHover={{ y: -4, scale: 1.012 }}
			transition={{ type: "spring", stiffness: 260, damping: 22 }}
		>
			<header className="av-card__header">
				<h2>{data.title}</h2>
				<div className="av-card__metrics">
					<RiskBreakdown items={data.items} title={data.sectionTitle} />
					<section className="av-health" aria-label="Health Score">
						<h3>{cardType === "finance" ? "Finance Score" : "Health Score"}</h3>
						<Gauge compact={compact} score={data.score} status={data.status} />
					</section>
				</div>
			</header>
			<p className="av-card__summary">{data.summary}</p>
		</motion.article>
	);
}

const CARD_VARIANTS = {
	resting: { y: 0, scale: 1 },
	hover: { y: -4, scale: 1.012 },
};

const VARIANT_LABELS = ["Default", "Variant2", "Variant3", "Variant4"];
const MAIN_CARD_BY_VARIANT = {
	Default: 0,
	Variant2: 1,
	Variant3: 2,
	Variant4: 3,
};

/**
 * Four Figma states position the large card at indices 0 through 3.
 */
export default function AnimasiVertikal({
	className = "",
	duration = 18,
	variant,
	showControls = false,
	viewportHeight = 680,
	cardType = "provisioning",
	autoScroll,
}) {
	const shouldReduceMotion = useReducedMotion();
	const [activeVariant, setActiveVariant] = useState(variant ?? "Default");
	const [automatic, setAutomatic] = useState(autoScroll ?? variant == null);
	const playsAutomatically = autoScroll ?? automatic;
	const selectedVariant =
		playsAutomatically || variant == null ? activeVariant : variant;
	const mainCardIndex = MAIN_CARD_BY_VARIANT[selectedVariant] ?? 0;
	const cards = Array.from({ length: 6 }, (_, index) => ({
		id: `banda-aceh-${index + 1}`,
		variant: index === mainCardIndex ? "Besar" : "Kecil",
	}));
	const heightOf = (card) => (card.variant === "Besar" ? 348 : 257.51);
	const positions = cards.map((__, index) =>
		cards
			.slice(0, index)
			.reduce((top, previous) => top + heightOf(previous) + 24, 0),
	);
	const activeTop = positions[mainCardIndex] ?? 0;
	const trackHeight = positions.at(-1) + heightOf(cards.at(-1));

	useEffect(() => {
		if (!playsAutomatically || shouldReduceMotion) return undefined;
		const timer = window.setInterval(() => {
			setActiveVariant((current) => {
				const currentIndex = VARIANT_LABELS.indexOf(current);
				return VARIANT_LABELS[(currentIndex + 1) % VARIANT_LABELS.length];
			});
		}, duration * 1000);
		return () => window.clearInterval(timer);
	}, [playsAutomatically, duration, shouldReduceMotion]);

	return (
		<section
			className={`av-vertical${className ? ` ${className}` : ""}`}
			aria-label="Animasi vertikal analitik risiko"
		>
			{showControls && (
				<nav className="av-variants" aria-label="Pilih variant animasi">
					{VARIANT_LABELS.map((label) => (
						<button
							className={selectedVariant === label ? "is-active" : ""}
							key={label}
							type="button"
							onClick={() => {
								setAutomatic(false);
								setActiveVariant(label);
							}}
						>
							{label}
						</button>
					))}
				</nav>
			)}
			<div className="av-viewport" style={{ height: viewportHeight }}>
				<motion.div
					className="av-track"
					animate={{ y: shouldReduceMotion ? 0 : -activeTop }}
					transition={
						shouldReduceMotion
							? { duration: 0 }
							: { type: "spring", stiffness: 70, damping: 22 }
					}
					style={{ height: trackHeight }}
				>
					{cards.map((card, index) => (
						<motion.div
							className="av-card-slot"
							key={card.id}
							variants={CARD_VARIANTS}
							initial="resting"
							whileHover={shouldReduceMotion ? undefined : "hover"}
							transition={{ type: "spring", stiffness: 260, damping: 22 }}
							style={{
								position: "absolute",
								top: positions[index],
								right: 0,
								width: "100%",
							}}
						>
							<AnalyticsCard
								compact={card.variant === "Kecil"}
								index={index % cards.length}
								cardType={cardType}
							/>
						</motion.div>
					))}
				</motion.div>
			</div>
		</section>
	);
}
