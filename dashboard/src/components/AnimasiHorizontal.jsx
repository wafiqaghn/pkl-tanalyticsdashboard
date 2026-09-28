import { motion, useReducedMotion } from "framer-motion";
import "./AnimasiHorizontal.css";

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
