const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

function query(params) {
  const values = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value) values.set(key, value);
  return values.toString();
}

async function get(path, params = {}, signal) {
  const response = await fetch(`${API_BASE_URL}${path}?${query(params)}`, {
    signal,
  });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json();
}

export function loadBranches(signal) {
  return get("/branches", {}, signal);
}

export function loadDashboardAvailability(signal) {
  return get("/dashboard/availability", {}, signal);
}

export function loadDashboard(periodSelection, branchId, signal) {
  const period =
    periodSelection.mode === "month"
      ? periodSelection.month
      : periodSelection.date;
  return get("/dashboard/summary", { period, branch_id: branchId }, signal);
}

export function loadDashboardAnalytics(periodSelection, signal) {
  const period = periodSelection.mode === "month" ? periodSelection.month : periodSelection.date;
  return get("/analytics/dashboard", { period }, signal);
}

export async function loadAnalytics(branchId, frequency, signal) {
  const latest = await get("/analytics/runs/latest", {}, signal);
  if (!latest.data) return { run: null, forecast: [], health: [], healthV2: [], projects: [], projectsV2: [] };
  const runId = latest.data.run_id;
  const kind = frequency === "weekly" ? "weekly/weekly_intervals.csv" : "interval/november_intervals.csv";
  const [forecast, health, healthV2, projects, projectsV2] = await Promise.all([
    get("/analytics/forecast", { run_id: runId, frequency, kind, branch_id: branchId }, signal),
    get("/analytics/health", { run_id: runId, entity_type: "branch", entity_id: branchId }, signal),
    get("/analytics/health", { run_id: runId, entity_type: "branch", entity_id: branchId, version: "v2" }, signal),
    get("/analytics/health", { run_id: runId, entity_type: "project" }, signal),
    get("/analytics/health", { run_id: runId, entity_type: "project", version: "v2" }, signal),
  ]);
  return {
    run: latest.data,
    forecast: forecast.data.filter((row) => row.nominal_pct === 95),
    health: health.data,
    healthV2: healthV2.data,
    projects: projects.data,
    projectsV2: projectsV2.data,
  };
}

export function loadProjectReview(runId, projectCode, signal) {
  return get(`/analytics/projects/${encodeURIComponent(projectCode)}/review`, { run_id: runId }, signal);
}

function formatIdr(value) {
  if (value == null) return "—";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatNumber(value, suffix = "") {
  return value == null
    ? "—"
    : `${new Intl.NumberFormat("id-ID").format(value)}${suffix}`;
}

function formatDelta(metric) {
  const delta = metric?.delta_pct;
  if (delta == null) return "";
  return `${delta > 0 ? "+" : ""}${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(delta)}% vs sebelumnya`;
}

function apiKpi(
  label,
  metric,
  format,
  color,
  meta,
  foot = "Sesuai filter aktif",
) {
  const value = metric?.value ?? null;
  return {
    key: label.toLowerCase().replaceAll(" ", "-"),
    label,
    value: format(value),
    badge: meta.demo ? "DEMO" : "LIVE",
    foot: metric?.target != null
      ? `Target sintetis: ${format(metric.target)} · ${foot}`
      : foot,
    metric: value == null ? "Tidak tersedia" : "Tersedia",
    color,
    availability: metric?.availability ?? "missing",
  };
}

export function apiDashboardViewModel(response) {
  const values = response.data;
  const dashboard = values.dashboard ?? {};
  const number = (key, suffix = "") => formatNumber(values[key]?.value, suffix);
  const money = (key) => formatIdr(values[key]?.value);
  const metricTile = (key, title, value, label = "Periode terpilih") => ({
    key,
    title,
    value,
    delta: formatDelta(values[key]),
    label,
    availability: values[key]?.availability ?? "missing",
  });
  return {
    kpis: [
      apiKpi("Net Revenue", values.revenue, formatIdr, "green", response.meta),
      apiKpi(
        "Gross Margin",
        values.gross_margin,
        (value) => formatNumber(value, "%"),
        "yellow",
        response.meta,
      ),
      apiKpi(
        "Project Exposure",
        values.project_exposure,
        formatIdr,
        "red",
        response.meta,
        "Snapshot proyek",
      ),
      apiKpi(
        "Critical Projects",
        values.critical_projects,
        (value) => formatNumber(value),
        "red",
        response.meta,
        "Snapshot proyek",
      ),
      apiKpi(
        "Watchlist",
        values.watchlist_projects,
        (value) => formatNumber(value),
        "yellow",
        response.meta,
        "Snapshot proyek",
      ),
      apiKpi(
        "Provisioning",
        values.provisioning,
        (value) => formatNumber(value, " Units"),
        "cyan",
        response.meta,
      ),
      apiKpi(
        "Active Tickets",
        values.active_tickets,
        (value) => formatNumber(value, " Tickets"),
        "cyan",
        response.meta,
        `SLA breach: ${number("sla_violations")} | MTTR: ${number("mttr_hours", " jam")}`,
      ),
    ],
    quickMetrics: [
      metricTile("register", "Total RE", number("register", " Units")),
      metricTile("pi", "Total PI", number("pi", " Units")),
      metricTile(
        "tickets_opened",
        "Total Ticket",
        number("tickets_opened", " Tickets"),
      ),
      metricTile("ps", "Total PS", number("ps", " Units")),
      metricTile("productivity", "Productivity Index", number("productivity")),
      metricTile("problem", "Total Problem", number("problem", " Problems")),
    ],
    finance: [
      metricTile("revenue", "Revenue", money("revenue")),
      metricTile("gross_profit", "Gross Profit", money("gross_profit")),
      metricTile("cogs", "COGS", money("cogs")),
      metricTile("material_take", "Material Take", money("material_take")),
    ],
    regions: [],
    operationalCards: [],
    financeCards: [],
    alerts: [],
    meta: response.meta,
    ...dashboard,
    finance: (dashboard.finance ?? []).map((item) =>
      item.materials
        ? {
            ...item,
            sourceLabel: response.meta.demo ? "Data demo" : "Data aktual",
          }
        : { ...item, delta: formatDelta(values[item.key === "gross-profit" ? "gross_profit" : item.key]) || item.delta },
    ),
  };
}
