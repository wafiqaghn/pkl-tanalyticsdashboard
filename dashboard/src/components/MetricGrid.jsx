import { useEffect, useState } from "react";

function LineChart({ series, weeks, className = "" }) {
	const values = series.flatMap((item) => item.points);
	const min = Math.min(...values);
	const range = Math.max(...values) - min || 1;
	const point = (value, index) => [
		8 + index * 23,
		37 - ((value - min) / range) * 29,
	];
	return (
		<svg
			aria-hidden="true"
			className={`fix__line-chart ${className}`}
			viewBox="0 0 110 48"
			preserveAspectRatio="xMidYMid meet"
		>
			{[12, 24, 36].map((y) => (
				<line
					className="fix__chart-grid"
					key={y}
					x1="8"
					x2="102"
					y1={y}
					y2={y}
				/>
			))}
			{series.map((item) => (
				<g key={item.label}>
					<polyline
						fill="none"
						points={item.points
							.map((value, index) => point(value, index).join(","))
							.join(" ")}
						stroke={item.color ?? "#77e8f5"}
						strokeWidth="1.5"
						vectorEffect="non-scaling-stroke"
					/>
					{item.points.map((value, index) => (
						<circle
							cx={point(value, index)[0]}
							cy={point(value, index)[1]}
							fill={item.color ?? "#77e8f5"}
							key={weeks[index]}
							r="1.5"
						/>
					))}
				</g>
			))}
			{weeks.map((week, index) => (
				<text
					className="fix__chart-label"
					key={week}
					x={8 + index * 23}
					y="46"
					textAnchor={index === 0 ? "start" : index === 4 ? "end" : "middle"}
				>
					{week.replace(" ", "")}
				</text>
			))}
		</svg>
	);
}

function CogsChart({ item }) {
	const [index, setIndex] = useState(0);
	const { variants, weeks } = item.chart;
	const active = variants[index];
	useEffect(() => {
		const timer = window.setInterval(
			() => setIndex((current) => (current + 1) % variants.length),
			5000,
		);
		return () => window.clearInterval(timer);
	}, [variants.length]);
	return (
		<>
			<h3>
				{active.label}
				<small>Auto</small>
			</h3>
			<div className="fix__cogs-value">
				<strong>{active.value}</strong>
				<em className={active.negative ? "is-negative" : ""}>{active.delta}</em>
			</div>
			<LineChart
				className="fix__line-chart--cogs"
				series={[active]}
				weeks={weeks}
			/>
		</>
	);
}

export default function MetricGrid({ className, items }) {
	return (
		<section className={className} aria-label="Ringkasan metrik">
			{items.map((item) => (
				<article
					className={`fix__quick${item.materials ? " fix__quick--material" : ""}${item.chart ? " fix__quick--chart" : ""}`}
					key={item.key}
				>
					{item.materials ? (
						<>
							<div className="fix__material-title">
								<h3>{item.title}</h3>
								<span>Data demo</span>
							</div>
							<div className="fix__material-body">
								<div className="fix__material-values">
									{item.materials.map((material) => (
										<div key={material.key}>
											<i style={{ "--series": material.color }} />
											{material.title.replace("Nilai ", "")}{" "}
											<strong>{material.value}</strong>
											<em
												className={
													material.comparisons[0].value.startsWith("-")
														? "is-negative"
														: ""
												}
											>
												{material.comparisons[0].value}
											</em>
										</div>
									))}
								</div>
								<LineChart series={item.materials} weeks={item.weeks} />
							</div>
						</>
					) : item.chart ? (
						<CogsChart item={item} />
					) : (
						<>
							<h3>{item.title}</h3>
							<strong>{item.value ?? "—"}</strong>
							<p>
								<em className={item.negative ? "is-negative" : ""}>
									{item.delta}
								</em>{" "}
								{item.label}
							</p>
						</>
					)}
				</article>
			))}
		</section>
	);
}
