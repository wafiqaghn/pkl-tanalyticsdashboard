import RegionalCard from "./RegionalCard.jsx";

/** @param {{ regions: Array<{ regionId: string, title: string, sectionTitle: string, items: Array<{ label: string, value?: string, tone: string, arrow: string }>, score: number | string | null, status: string }> }} props */
export default function RegionalCardGrid({ regions }) {
	const uniqueRegions = Array.from(
		new Map(regions.map((region) => [region.regionId, region])).values(),
	);
	return (
		<section className="fix__regional-grid" aria-label="Regional risk overview">
			{uniqueRegions.map((region) => (
				<RegionalCard
					compact
					domain="operational"
					item={region}
					key={region.regionId}
				/>
			))}
		</section>
	);
}
