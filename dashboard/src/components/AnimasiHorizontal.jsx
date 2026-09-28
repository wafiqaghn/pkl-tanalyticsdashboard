import { motion, useReducedMotion } from "framer-motion";

const DATA = [
	{
		city: "Banda Aceh",
		register: "12%",
		provisioning: "8%",
		pi: "35%",
		productivity: "45%",
		score: "20",
		status: "Critical",
		summary:
			"Register meningkat 25% sementara Provisioning turun 86% dan PI terlambat 86%. Kondisi ini mengindikasikan risiko penumpukan backlog dan keterlambatan operasional.",
	},
	{
		city: "Piyungan",
		register: "9%",
		provisioning: "14%",
		pi: "28%",
		productivity: "51%",
		score: "42",
		status: "Watch",
		summary:
			"Provisioning mulai membaik, tetapi produktivitas teknisi dan penyelesaian register masih perlu dipantau.",
	},
	{
		city: "Banguntapan",
		register: "7%",
		provisioning: "11%",
		pi: "31%",
		productivity: "48%",
		score: "56",
		status: "Moderate",
		summary:
			"Kinerja layanan berada pada tingkat moderat dengan beberapa indikator yang perlu ditindaklanjuti.",
	},
];

const css = `
.ah{width:100%;min-width:0;overflow:hidden;position:relative;height:265px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 2%,#000 98%,transparent);mask-image:linear-gradient(90deg,transparent,#000 2%,#000 98%,transparent)}.ah__track{display:flex;align-items:center;width:max-content;padding:18px 4px;will-change:transform}.ah__group{display:flex;align-items:center;gap:18px;flex:none;padding-right:18px}.ah__card{position:relative;width:445px;min-height:218px;flex:none;padding:16px 18px;border:1px solid rgba(183,77,77,.74);border-radius:16px;background:linear-gradient(140deg,rgba(75,14,20,.79),rgba(16,14,21,.94));backdrop-filter:blur(9px);box-shadow:0 7px 26px #0006;color:#fffbfb}.ah__card--watch,.ah__card--moderate{border-color:#bba627;background:linear-gradient(140deg,rgba(68,58,7,.8),rgba(22,20,10,.96))}.ah__title{font:700 22px Poppins,'Plus Jakarta Sans',sans-serif;margin:0 0 14px}.ah__body{display:grid;grid-template-columns:minmax(0,1fr) 120px;align-items:center;gap:12px}.ah__block h3{font:500 14px 'Plus Jakarta Sans',sans-serif;margin:0 0 8px;color:#fff}.ah__block ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}.ah__block li{display:flex;justify-content:space-between;gap:10px;font:600 12px 'Plus Jakarta Sans',sans-serif}.ah__block li span:last-child{color:#ff5b60}.ah__block--score{text-align:center}.ah__gauge{position:relative;width:106px;height:72px;margin:auto}.ah__gauge svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.ah__gauge-track,.ah__gauge-value{fill:none;stroke-linecap:round;stroke-width:12}.ah__gauge-track{stroke:rgba(255,255,255,.2)}.ah__gauge-value{stroke:#ff3030;stroke-dasharray:105 190;filter:drop-shadow(0 0 4px rgba(255,50,60,.35))}.ah__card--watch .ah__gauge-value,.ah__card--moderate .ah__gauge-value{stroke:#ff7a22}.ah__score{position:absolute;top:37%;width:100%;font:500 24px Roboto,Arial,sans-serif}.ah__outof{font:9px Roboto,Arial,sans-serif;color:#e6dfe0}.ah__status{font:600 13px Poppins,sans-serif;color:#ffd8d8;margin-top:-3px}.ah__card--watch .ah__status,.ah__card--moderate .ah__status{color:#f5e9aa}.ah__summary{margin:8px 0 0;padding-top:7px;border-top:1px solid #ffffff3d;font-size:10px;line-height:1.35;color:#f0e8e9}
@media(max-width:600px){.ah__card{width:340px;transform:scale(.9);transform-origin:left center}.ah{height:230px}}
@media(prefers-reduced-motion:reduce){.ah__track{will-change:auto}}
`;

function MetricCard({ item, index }) {
	return (
		<motion.article
			className={`ah__card ah__card--${item.status.toLowerCase()}`}
			initial={{ opacity: 0, x: 12 }}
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
							<span>{item.register} ↓</span>
						</li>
						<li>
							<span>Provisioning</span>
							<span>{item.provisioning} ↓</span>
						</li>
						<li>
							<span>PI</span>
							<span>{item.pi} ↑</span>
						</li>
						<li>
							<span>Tech. Prod.</span>
							<span>{item.productivity} ↑</span>
						</li>
					</ul>
				</div>
				<div className="ah__block ah__block--score">
					<h3>Health Score</h3>
					<div className="ah__gauge">
						<svg
							viewBox="0 0 150 100"
							role="img"
							aria-label={`Health score ${item.score} dari 100`}
						>
							<path
								className="ah__gauge-track"
								d="M 15 88 A 60 60 0 1 1 135 88"
							/>
							<path
								className="ah__gauge-value"
								d="M 15 88 A 60 60 0 0 1 44 37"
							/>
						</svg>
						<div className="ah__score">
							{item.score}
							<span className="ah__outof"> /100</span>
						</div>
					</div>
					<div className="ah__status">{item.status}</div>
				</div>
			</div>
			<p className="ah__summary">{item.summary}</p>
		</motion.article>
	);
}

export default function AnimasiHorizontal({
	className = "",
	variant = "Default",
	duration = 25,
}) {
	const reduceMotion = useReducedMotion();
	const data = variant === "Variant2" ? [...DATA].reverse() : DATA;
	const repeated = [
		{ id: "first", items: data },
		{ id: "duplicate", items: data },
	];
	return (
		<section
			className={`ah${className ? ` ${className}` : ""}`}
			data-node-id="294:12890"
			aria-label="Animasi horizontal analitik"
		>
			<style>{css}</style>
			<motion.div
				className="ah__track"
				animate={reduceMotion ? undefined : { x: ["0%", "-50%"] }}
				transition={
					reduceMotion
						? undefined
						: { duration, ease: "linear", repeat: Infinity }
				}
			>
				{repeated.map(({ id, items }) => (
					<div className="ah__group" key={id} aria-hidden={id === "duplicate"}>
						{items.map((item, index) => (
							<MetricCard
								item={item}
								index={index}
								key={`${item.city}-${id}`}
							/>
						))}
					</div>
				))}
			</motion.div>
		</section>
	);
}
