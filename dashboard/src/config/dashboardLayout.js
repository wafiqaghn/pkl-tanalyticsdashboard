export const DASHBOARD_LAYOUT = Object.freeze({
	width: 2400,
	height: 1200,
	padding: 40,
	headerHeight: 184,
	headerGap: 20,
	mainHeight: 936,
	sideWidth: 460,
	sectionGap: 24,
	verticalTop: 224,
	viewportHeight: 680,
	footerHeight: 328,
});

export const VERTICAL_GEOMETRY = Object.freeze({
	width: 460,
	compactWidth: 320,
	height: 349,
	compactHeight: 255,
	gap: 24,
});

export function verticalPositions(
	count,
	activeIndex,
	geometry = VERTICAL_GEOMETRY,
) {
	let height = 0;
	const positions = Array.from({ length: count }, (_, index) => {
		const top = height;
		height +=
			(index === activeIndex ? geometry.height : geometry.compactHeight) +
			geometry.gap;
		return top;
	});
	return { positions, height: count ? height - geometry.gap : 0 };
}
