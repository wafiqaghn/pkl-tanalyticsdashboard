export const TIMEZONE = "Asia/Jakarta";

export function jakartaToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function dateOnly(year, month, day) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new RangeError("Expected YYYY-MM-DD");
  const [year, month, day] = value.split("-").map(Number);
  if (
    year < 100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month)
  )
    throw new RangeError("Invalid calendar date");
  return { year, month, day };
}

export function reportingPeriod(asOf) {
  const selection =
    typeof asOf === "string" ? { mode: "day", date: asOf } : asOf;
  const mode = selection?.mode ?? "day";
  let start;
  let end;
  if (mode === "day") {
    end = selection.date;
    parseDateOnly(end);
    start = end;
  } else if (mode === "month") {
    if (
      typeof selection.month !== "string" ||
      !/^\d{4}-\d{2}$/.test(selection.month)
    )
      throw new RangeError("Expected YYYY-MM");
    const firstDay = `${selection.month}-01`;
    const { year, month } = parseDateOnly(firstDay);
    start = firstDay;
    end = dateOnly(year, month, daysInMonth(year, month));
  } else {
    throw new RangeError("Expected day or month selection");
  }

  const { year, month } = parseDateOnly(end);
  const previousMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const previousYear = previousMonthDate.getUTCFullYear();
  const previousMonth = previousMonthDate.getUTCMonth() + 1;
  let comparisonPeriod;
  if (mode === "day") {
    const previousDay = shiftDate(end, -1);
    comparisonPeriod = {
      start: previousDay,
      end: previousDay,
    };
  } else if (mode === "month") {
    comparisonPeriod = {
      start: dateOnly(previousYear, previousMonth, 1),
      end: dateOnly(
        previousYear,
        previousMonth,
        daysInMonth(previousYear, previousMonth),
      ),
    };
  }
  return {
    asOf: end,
    period: { start, end },
    comparisonPeriod,
    periodMode: mode,
    timezone: TIMEZONE,
  };
}

function shiftDate(value, offset) {
  const { year, month, day } = parseDateOnly(value);
  const shifted = new Date(Date.UTC(year, month - 1, day + offset));
  return dateOnly(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

export function formatDateOnly(value, options = {}) {
  const { year, month, day } = parseDateOnly(value);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

// Monday-first calendar; UTC is used only for civil-date arithmetic.
export function calendarDays(year, month) {
  const leading = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = Math.ceil((leading + daysInMonth(year, month)) / 7) * 7;
  return Array.from({ length }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, index - leading + 1));
    return {
      value: dateOnly(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate(),
      ),
      day: date.getUTCDate(),
      muted: date.getUTCMonth() !== month - 1,
    };
  });
}
