export const DASHBOARD_LAYOUT = Object.freeze({
  width: 2400,
  height: 1200,
  padding: 40,
  headerHeight: 184,
  headerGap: 20,
  mainHeight: 936,
  sideWidth: 460,
  sectionGap: 24,
	verticalTop: 260,
	viewportHeight: 620,
  footerHeight: 328,
});

export const VERTICAL_GEOMETRY = Object.freeze({
	width: 440,
	compactWidth: 300,
	height: 320,
	compactHeight: 228,
	gap: 20,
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
