import { useState } from "react";
import "./DatePicker.css";

const WEEKDAYS = ["S", "S", "R", "K", "J", "S", "M"];
const DAYS = Array.from({ length: 35 }, (_, index) => {
	if (index < 3) return { day: 29 + index, muted: true, key: `prev-${index}` };
	if (index > 33) return { day: index - 33, muted: true, key: `next-${index}` };
	return { day: index - 2, muted: false, key: `day-${index - 2}` };
});

export default function DatePicker({ className = "", onApply }) {
	const [selected, setSelected] = useState(22);
	const [monthOffset, setMonthOffset] = useState(0);
	const monthDate = new Date(2026, 5 + monthOffset, 1);
	const monthLabel = new Intl.DateTimeFormat("id-ID", {
		month: "long",
		year: "numeric",
	}).format(monthDate);
	return (
		<div
			className={`dp${className ? ` ${className}` : ""}`}
			data-node-id="291:18650"
		>
			<div className="dp__month">
				<button
					className="dp__nav"
					onClick={() => setMonthOffset((value) => value - 1)}
					type="button"
					aria-label="Bulan sebelumnya"
				>
					‹
				</button>
				<strong>{monthLabel}</strong>
				<button
					className="dp__nav"
					onClick={() => setMonthOffset((value) => value + 1)}
					type="button"
					aria-label="Bulan berikutnya"
				>
					›
				</button>
			</div>
			<div className="dp__week" aria-hidden="true">
				{WEEKDAYS.map((day, index) => (
					<span key={["sun", "mon", "tue", "wed", "thu", "fri", "sat"][index]}>
						{day}
					</span>
				))}
			</div>
			<div className="dp__days">
				{DAYS.map(({ day, muted, key }) => (
					<button
						className={`dp__day${muted ? " dp__day--muted" : ""}${!muted && selected === day ? " dp__day--selected" : ""}`}
						key={key}
						onClick={() => !muted && setSelected(day)}
						type="button"
						aria-pressed={!muted && selected === day}
					>
						{day}
					</button>
				))}
			</div>
			<div className="dp__footer">
				<button
					className="dp__button"
					onClick={() => setSelected(22)}
					type="button"
				>
					Batalkan
				</button>
				<button
					className="dp__button dp__button--apply"
					onClick={() =>
						onApply?.(
							new Date(monthDate.getFullYear(), monthDate.getMonth(), selected),
						)
					}
					type="button"
				>
					Terapkan
				</button>
			</div>
		</div>
	);
}
