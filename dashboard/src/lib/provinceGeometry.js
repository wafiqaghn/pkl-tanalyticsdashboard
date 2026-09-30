// d3-geo expects the opposite ring winding from the source GeoJSON.
// Copy every ring so normalization never changes the imported source.
export function normalizeProvinceGeometry(collection) {
	const reversePolygon = (polygon) =>
		polygon.map((ring) => [...ring].reverse());
	return {
		...collection,
		features: collection.features.map((feature) => ({
			...feature,
			geometry: {
				...feature.geometry,
				coordinates:
					feature.geometry.type === "Polygon"
						? reversePolygon(feature.geometry.coordinates)
						: feature.geometry.coordinates.map(reversePolygon),
			},
		})),
	};
}
