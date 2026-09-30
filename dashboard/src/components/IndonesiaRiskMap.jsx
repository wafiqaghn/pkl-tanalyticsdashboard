import { geoCentroid, geoNaturalEarth1, geoPath } from "d3-geo";
import { motion } from "framer-motion";
import provincesGeoJson from "../assets/maps/indonesia-38-provinces.geojson?raw";
import useMotionPreference from "../hooks/useMotionPreference.js";
import { normalizeProvinceGeometry } from "../lib/provinceGeometry.js";
import StatusIndicator from "./StatusIndicator.jsx";
import "./IndonesiaRiskMap.css";

const WIDTH = 960;
const HEIGHT = 440;
const provinceAliases = { "banda aceh": "aceh" };
const provinces = normalizeProvinceGeometry(JSON.parse(provincesGeoJson));
const projection = geoNaturalEarth1().fitExtent(
	[
		[16, 14],
		[WIDTH - 16, HEIGHT - 14],
	],
	provinces,
);
const path = geoPath(projection);

export default function IndonesiaRiskMap({
	className = "",
	markers = [],
	statusLabels = {},
}) {
	const reduceMotion = useMotionPreference();
	const provinceByName = new Map(
		provinces.features.map((feature) => [
			feature.properties.PROVINSI.toLocaleLowerCase("id-ID"),
			feature,
		]),
	);

	return (
		<section
			className={`indonesia-map${className ? ` ${className}` : ""}`}
			aria-label="Peta Indonesia dan titik risiko"
		>
			<div className="indonesia-map__glow" />
			<svg
				className="indonesia-map__svg"
				viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
				role="img"
				aria-label="Peta 38 provinsi Indonesia"
			>
				<title>Peta Indonesia dengan batas provinsi</title>
				<g className="indonesia-map__provinces">
					{provinces.features.map((feature) => (
						<path
							d={path(feature) ?? undefined}
							key={`${feature.properties.KODE_PROV}-${feature.properties.PROVINSI}`}
							aria-label={feature.properties.PROVINSI}
						/>
					))}
				</g>
				{markers.map((marker, index) => {
					const markerName = marker.name.toLocaleLowerCase("id-ID");
					const feature = provinceByName.get(
						provinceAliases[markerName] ?? markerName,
					);
					if (!feature) return null;
					const [x, y] = projection(geoCentroid(feature)) ?? [0, 0];
					return (
						<foreignObject
							className="indonesia-map__marker"
							x={x - 12}
							y={y - 12}
							width="24"
							height="24"
							key={marker.id}
						>
							<motion.div
								className="indonesia-map__marker-inner"
								initial={reduceMotion ? false : { opacity: 0, scale: 0.5 }}
								animate={
									reduceMotion
										? { opacity: 1, scale: 1 }
										: { opacity: 1, scale: 1 }
								}
								transition={{
									duration: reduceMotion ? 0 : 0.45,
									delay: index * 0.13,

									ease: "easeInOut",
								}}
							>
								<StatusIndicator
									className="fix__marker"
									label={`${marker.name}: ${statusLabels[marker.status] ?? statusLabels.unavailable}`}
									status={marker.status}
									type={marker.indicatorType}
								/>
							</motion.div>
						</foreignObject>
					);
				})}
			</svg>
		</section>
	);
}
