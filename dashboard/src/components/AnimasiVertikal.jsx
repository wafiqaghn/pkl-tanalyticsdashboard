import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const styles = `
.av-vertical{--av-card-width:460px;--av-card-height:348px;--av-compact-width:320px;--av-compact-height:257.51px;width:min(100%,var(--av-card-width));color:#fffbfb;font-family:'Plus Jakarta Sans','Inter',Arial,sans-serif}
.av-viewport{height:680px;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(transparent,#000 5%,#000 95%,transparent);mask-image:linear-gradient(transparent,#000 5%,#000 95%,transparent)}
.av-variants{display:flex;gap:8px;justify-content:center;margin:0 auto 18px;width:min(100%,460px)}
.av-variants button{border:1px solid rgba(255,255,255,.2);border-radius:999px;background:rgba(255,255,255,.06);color:#ddd;padding:8px 13px;font:600 12px inherit;cursor:pointer;transition:background .2s,border-color .2s,color .2s}
.av-variants button.is-active{background:rgba(255,76,83,.18);border-color:#b74d4d;color:#fff}
.av-track{align-items:flex-end;display:flex;flex-direction:column;gap:24px;position:relative;will-change:transform}
.av-card-slot{flex:none}
.av-card{backdrop-filter:blur(10px);background:linear-gradient(135deg,rgba(255,255,255,.075),transparent 42%),linear-gradient(145deg,rgba(71,0,0,.72),rgba(22,10,13,.94));border:1px solid rgba(255,120,120,.55);border-radius:31px;box-shadow:0 15px 76px rgba(0,0,0,.28),inset 0 1px rgba(255,255,255,.12);box-sizing:border-box;display:flex;flex:0 0 var(--av-card-height);flex-direction:column;gap:14px;justify-content:space-between;padding:20px;width:var(--av-card-width)}
.av-card--compact{border-radius:22px;flex-basis:var(--av-compact-height);gap:10px;padding:14px;width:var(--av-compact-width)}
.av-card__header{min-width:0}.av-card__header h2{font-family:Poppins,'Plus Jakarta Sans',sans-serif;font-size:32px;font-weight:700;letter-spacing:-1.33px;line-height:1.15;margin:0 0 14px}
.av-card--compact .av-card__header h2{font-size:22px;letter-spacing:-.92px;margin-bottom:10px}
.av-card__metrics{align-items:flex-start;display:flex;justify-content:space-between;gap:10px}.av-breakdown h3,.av-health h3{font-size:24px;font-weight:500;letter-spacing:-.6px;line-height:1.2;margin:0 0 7px;white-space:nowrap}
.av-card--compact .av-breakdown h3,.av-card--compact .av-health h3{font-size:16.7px;margin-bottom:5px}
.av-breakdown ul{list-style:none;margin:0;padding:0}.av-risk{align-items:center;display:flex;gap:7px;min-height:23px}.av-card--compact .av-risk{gap:5px;min-height:16px}.av-risk__dot{border-radius:50%;flex:0 0 9px;height:9px}.av-card--compact .av-risk__dot{flex-basis:6px;height:6px}.av-risk__dot--critical{background:#ff3030}.av-risk__dot--warning{background:#fff200}.av-risk__dot--healthy{background:#44eb79}.av-risk__label{flex:1;font-size:16px;font-weight:600;letter-spacing:-.55px;white-space:nowrap}.av-card--compact .av-risk__label{font-size:11.2px;letter-spacing:-.3px}.av-risk__arrow,.av-risk__value{font-size:16px;font-weight:700}.av-card--compact .av-risk__arrow,.av-card--compact .av-risk__value{font-size:11.2px}.av-risk__value{min-width:36px;text-align:right}.av-card--compact .av-risk__value{min-width:25px}.av-risk__arrow--critical,.av-risk__value--critical{color:#ff3030}.av-risk__arrow--warning,.av-risk__value--warning{color:#fff200}.av-risk__arrow--healthy,.av-risk__value--healthy{color:#44eb79}.av-health{align-items:center;display:flex;flex-direction:column}.av-card--finance{border-color:rgba(224,196,43,.82);background:linear-gradient(135deg,rgba(255,255,255,.055),transparent 42%),linear-gradient(145deg,rgba(66,57,5,.68),rgba(23,20,8,.96))}.av-card--finance .av-gauge__value{stroke:#ff7a22}
.av-gauge{height:130px;position:relative;width:150px}.av-gauge--compact{height:91px;width:106px}.av-gauge__dial{height:100%;inset:0;overflow:visible;position:absolute;width:100%}.av-gauge__track,.av-gauge__value{fill:none;stroke-linecap:round;stroke-width:12}.av-gauge__track{stroke:rgba(255,255,255,.18)}.av-gauge__value{stroke:#ff4b50;stroke-dasharray:105 190;filter:drop-shadow(0 0 5px rgba(255,50,60,.55))}.av-gauge__needle{fill:#fff}.av-gauge__score{align-items:baseline;display:flex;justify-content:center;position:absolute;top:35%;width:100%}.av-gauge__score strong{font-family:Roboto,Arial,sans-serif;font-size:39px;font-weight:500;letter-spacing:-2px}.av-gauge__score span{font-family:Roboto,Arial,sans-serif;font-size:13px;margin-left:2px}.av-gauge--compact .av-gauge__score strong{font-size:27px}.av-gauge--compact .av-gauge__score span{font-size:9px}.av-gauge__status{color:#ffd8d8;font-family:Poppins,sans-serif;font-size:26px;left:0;position:absolute;text-align:center;top:70%;width:100%}.av-gauge--compact .av-gauge__status{font-size:18px}
.av-card__summary{border-top:1px solid rgba(255,255,255,.3);font-size:16px;font-weight:500;letter-spacing:.35px;line-height:1.35;margin:0;padding-top:7px}.av-card--compact .av-card__summary{font-size:11.2px;letter-spacing:.2px;padding-top:5px}
@media(max-width:480px){.av-vertical{--av-card-width:min(460px,calc(100vw - 32px));--av-compact-width:min(320px,82vw)}.av-viewport{height:600px}.av-card{border-radius:25px;padding:16px}.av-card__header h2{font-size:28px}.av-breakdown h3,.av-health h3{font-size:19px}.av-risk__label,.av-risk__arrow,.av-risk__value{font-size:13px}.av-card__summary{font-size:13px}}
@media(prefers-reduced-motion:reduce){.av-track{will-change:auto}}
`;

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
			<style>{styles}</style>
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
