const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

function query(params) {
  const values = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) values.set(key, value);
  return values.toString();
}

async function get(path, params = {}, signal) {
  const response = await fetch(`${API_BASE_URL}${path}?${query(params)}`, { signal });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json();
}

export function loadBranches(signal) {
  return get("/branches", {}, signal);
}

export function loadDashboard(periodSelection, branchId, signal) {
  const period = periodSelection.mode === "month" ? periodSelection.month : periodSelection.date;
  return get("/dashboard/summary", { period, branch_id: branchId }, signal);
}

function formatIdr(value) {
  if (value == null) return "—";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatNumber(value, suffix = "") {
  return value == null ? "—" : `${new Intl.NumberFormat("id-ID").format(value)}${suffix}`;
}

function apiKpi(label, value, format, color) {
  return { key: label.toLowerCase().replaceAll(" ", "-"), label, value: format(value), badge: "Live", foot: "Sesuai filter aktif", metric: value == null ? "Tidak tersedia" : "Tersedia", color, availability: value == null ? "missing" : "available" };
}

export function apiDashboardViewModel(response) {
  const values = response.data;
  return {
    kpis: [
      apiKpi("Net Revenue", values.revenue.value, formatIdr, "green"),
      apiKpi("Gross Margin", values.gross_margin.value, (value) => formatNumber(value, "%"), "yellow"),
      apiKpi("Gross Profit", values.gross_profit.value, formatIdr, "green"),
      apiKpi("COGS", values.cogs.value, formatIdr, "red"),
      apiKpi("Register", values.register.value, (value) => formatNumber(value, " Units"), "cyan"),
    ],
    quickMetrics: [], finance: [], regions: [], operationalCards: [], financeCards: [], alerts: [],
    meta: response.meta,
  };
}
