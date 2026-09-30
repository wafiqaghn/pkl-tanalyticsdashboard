import { createRoot } from "react-dom/client";
import AnimasiHorizontal from "../../dashboard/src/components/AnimasiHorizontal.jsx";
import AnimasiVertikal from "../../dashboard/src/components/AnimasiVertikal.jsx";
import HealthGauge from "../../dashboard/src/components/HealthGauge.jsx";
import StatusIndicator from "../../dashboard/src/components/StatusIndicator.jsx";
import {
	DEMO_ALERTS,
	DEMO_OPERATIONAL_CARDS,
} from "../../dashboard/src/data/dashboardDemo.js";
import "../../dashboard/src/global.css";

const count = Number(new URLSearchParams(location.search).get("count") ?? 3);
createRoot(document.getElementById("root")).render(
	<div style={{ padding: 40, width: 1400 }}>
		<AnimasiHorizontal items={DEMO_ALERTS.slice(0, count)} duration={32} />
		<div style={{ marginTop: 40 }}>
			<AnimasiVertikal
				items={DEMO_OPERATIONAL_CARDS.slice(0, count)}
				autoScroll
				duration={8}
			/>
		</div>
		<div className="test-gauges">
			{[0, 20, 68, 100, null].map((score) => (
				<HealthGauge key={String(score)} score={score} status="Watch" />
			))}
		</div>
		<StatusIndicator type="circle" status={null} />
	</div>,
);
