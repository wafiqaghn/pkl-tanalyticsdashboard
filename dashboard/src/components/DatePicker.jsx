import { useState } from "react";

const WEEKDAYS = ["S", "S", "R", "K", "J", "S", "M"];
const DAYS = Array.from({ length: 35 }, (_, index) => {
	if (index < 3) return { day: 29 + index, muted: true, key: `prev-${index}` };
	if (index > 33) return { day: index - 33, muted: true, key: `next-${index}` };
	return { day: index - 2, muted: false, key: `day-${index - 2}` };
});

const styles = `
.dp{width:100%;max-width:380px;padding:20px;border-radius:16px;background:#0e1421;color:#fdfdff;font:14px Manrope,'Plus Jakarta Sans',sans-serif;box-shadow:0 1px 15px #0004;border:1px solid #242e3d}
.dp__month{display:flex;align-items:center;justify-content:space-between;margin-bottom:17px}.dp__month strong{font-size:17px;font-weight:700}.dp__nav{border:0;background:transparent;color:#a2a8b1;font-size:24px;cursor:pointer;width:32px;height:32px;border-radius:8px}.dp__nav:hover{background:#ffffff12;color:white}
.dp__week,.dp__days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));justify-items:center;gap:4px}.dp__week{margin-bottom:8px;color:#a2a8b1;font-size:12px;font-weight:700}.dp__day{width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#fff;font:400 15px Manrope,sans-serif;cursor:pointer}.dp__day:hover{background:#ffffff14}.dp__day--muted{color:#697381}.dp__day--selected{background:#3c5793;color:#fdfdff}.dp__footer{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}.dp__button{min-width:110px;padding:10px 16px;border:0;border-radius:8px;background:transparent;color:#fff;font:700 14px Manrope,sans-serif;cursor:pointer}.dp__button--apply{background:#14203a}.dp__button:hover{filter:brightness(1.25)}
`;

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
			<style>{styles}</style>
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
