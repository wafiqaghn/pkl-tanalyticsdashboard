import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import DesignGallery from "./components/DesignGallery.jsx";
import "./global.css";
import "./styles/tokens.css";

function App() {
	return (
		<div className="app-shell">
			<DesignGallery />
		</div>
	);
}

createRoot(document.getElementById("root")).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
