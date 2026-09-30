import { useEffect, useId, useRef, useState } from "react";
import {
  calendarDays,
  dateOnly,
  formatDateOnly,
  jakartaToday,
  parseDateOnly,
} from "../lib/reportingPeriod.js";
import "./DatePicker.css";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2020, index, 1)),
  ),
);
const MODES = [
  { value: "day", label: "Hari" },
  { value: "month", label: "Bulan" },
];

function normalizeSelection(value) {
  if (typeof value === "string") return { mode: "day", date: value };
  if (value == null) return { mode: "day", date: jakartaToday() };
  if (value.mode === "day" || value.mode === "month") return value;
  throw new RangeError("Expected day or month selection");
}

export default function DatePicker({
  className = "",
  value = jakartaToday(),
  onApply,
  onCancel,
}) {
  const initial = normalizeSelection(value);
  const initialDate =
    initial.mode === "month" ? `${initial.month}-01` : initial.date;
  const [mode, setMode] = useState(initial.mode === "month" ? "month" : "day");
  const [selectedDate, setSelectedDate] = useState(
    initial.mode === "day" ? initial.date : null,
  );
  const [selectedMonth, setSelectedMonth] = useState(initialDate.slice(0, 7));
  const [month, setMonth] = useState(() => initialDate.slice(0, 7));
  const dialog = useRef(null);
  const titleId = useId();
  const { year, month: monthNumber } = parseDateOnly(`${month}-01`);
  const days = calendarDays(year, monthNumber);
  const monthLabel = formatDateOnly(`${month}-01`, {
    day: undefined,
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const previous = document.activeElement;
    const selectedOption = dialog.current.querySelector(
      ".dp__day--selected, .dp__month-option[aria-pressed='true']",
    );
    (
      selectedOption ??
      dialog.current.querySelector('.dp__mode[aria-pressed="true"]')
    )?.focus();
    return () => previous?.focus();
  }, []);

  function navigateMonth(offset) {
    const monthOffset = mode === "month" ? offset * 12 : offset;
    const next = new Date(Date.UTC(year, monthNumber - 1 + monthOffset, 1));
    setMonth(
      dateOnly(next.getUTCFullYear(), next.getUTCMonth() + 1, 1).slice(0, 7),
    );
  }
  function selectDay(dayValue) {
    setSelectedDate(dayValue);
  }
  function applySelection() {
    if (mode === "day" && selectedDate)
      onApply?.({ mode: "day", date: selectedDate });
    if (mode === "month") onApply?.({ mode, month: selectedMonth });
  }
  const hint = {
    day: "Pilih satu hari untuk melihat data.",
    month: "Pilih bulan untuk melihat periode satu bulan penuh.",
  }[mode];
  const selectedLabel = selectedDate
    ? `Satu hari: ${formatDateOnly(selectedDate)}`
    : hint;
  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel?.();
      return;
    }
    if (event.key === "Tab") {
      const buttons = [
        ...dialog.current.querySelectorAll("button:not(:disabled)"),
      ];
      const first = buttons[0],
        last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }
  return (
    <div
      className={`dp${className ? ` ${className}` : ""}`}
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={handleKeyDown}
    >
      <div className="dp__month">
        <button
          className="dp__nav"
          type="button"
          aria-label={
            mode === "month" ? "Tahun sebelumnya" : "Bulan sebelumnya"
          }
          onClick={() => navigateMonth(-1)}
        >
          ‹
        </button>
        <strong id={titleId}>{mode === "month" ? year : monthLabel}</strong>
        <button
          className="dp__nav"
          type="button"
          aria-label={
            mode === "month" ? "Tahun berikutnya" : "Bulan berikutnya"
          }
          onClick={() => navigateMonth(1)}
        >
          ›
        </button>
      </div>
      <nav className="dp__modes" aria-label="Jenis periode">
        {MODES.map((option) => (
          <button
            className="dp__mode"
            aria-pressed={mode === option.value}
            key={option.value}
            type="button"
            onClick={() => setMode(option.value)}
          >
            {option.label}
          </button>
        ))}
      </nav>
      <p className="dp__hint">{mode === "day" ? selectedLabel : hint}</p>
      {mode === "month" ? (
        <div className="dp__months">
          {MONTHS.map((monthName, index) => {
            const monthValue = `${year}-${String(index + 1).padStart(2, "0")}`;
            return (
              <button
                className="dp__month-option"
                aria-pressed={selectedMonth === monthValue}
                key={monthValue}
                type="button"
                onClick={() => {
                  setSelectedMonth(monthValue);
                  setMonth(monthValue);
                }}
              >
                {monthName}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          <div className="dp__week" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="dp__days">
            {days.map(({ value: dayValue, day, muted }) => {
              const selected = mode === "day" && dayValue === selectedDate;
              return (
                <button
                  className={`dp__day${muted ? " dp__day--muted" : ""}${selected ? " dp__day--selected" : ""}`}
                  key={dayValue}
                  type="button"
                  disabled={muted}
                  aria-label={formatDateOnly(dayValue, { month: "long" })}
                  aria-pressed={selected}
                  onClick={() => selectDay(dayValue)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className="dp__footer">
        <button className="dp__button" type="button" onClick={onCancel}>
          Batalkan
        </button>
        <button
          className="dp__button dp__button--apply"
          disabled={mode === "day" && !selectedDate}
          type="button"
          onClick={applySelection}
        >
          Terapkan
        </button>
      </div>
    </div>
  );
}
