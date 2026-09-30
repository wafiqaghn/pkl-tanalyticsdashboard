/** @param {{ className: string, items: Array<{ key: string, title: string, value?: string, delta: string, label?: string, negative?: boolean }> }} props */
export default function MetricGrid({ className, items }) {
	return (
		<section className={className} aria-label="Ringkasan metrik">
			{items.map((item) => (
				<article className="fix__quick" key={item.key}>
					<h3>{item.title}</h3>
					<strong>{item.value ?? "—"}</strong>
					<p>
						<em className={item.negative ? "is-negative" : ""}>{item.delta}</em>{" "}
						{item.label}
					</p>
				</article>
			))}
		</section>
	);
}
