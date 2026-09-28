import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import DesignGallery from "./components/DesignGallery.jsx";
import "./global.css";

function App() {
	return (
		<main className="app-shell">
			<DesignGallery />
		</main>
	);
}

createRoot(document.getElementById("root")).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
