import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import {
  DASHBOARD_LAYOUT,
  VERTICAL_GEOMETRY,
} from "../config/dashboardLayout.js";
import useDashboard from "../hooks/useDashboard.js";
import { STATUS_LABELS } from "../lib/dashboardViewModel.js";
import {
  formatDateOnly,
  jakartaToday,
  TIMEZONE,
} from "../lib/reportingPeriod.js";
import AnimasiHorizontal from "./AnimasiHorizontal.jsx";
import AnimasiVertikal from "./AnimasiVertikal.jsx";
import DatePicker from "./DatePicker.jsx";
import MetricGrid from "./MetricGrid.jsx";
import StatCard from "./StatCard.jsx";

const IndonesiaRiskMap = lazy(() => import("./IndonesiaRiskMap.jsx"));

import "./DesignGallery.css";

function formatPeriodSelection(selection) {
  if (selection.mode === "month")
    return formatDateOnly(`${selection.month}-01`, {
      day: undefined,
      month: "long",
      year: "numeric",
    });
  return formatDateOnly(selection.date);
}

export default function DesignGallery() {
  const [dateOpen, setDateOpen] = useState(false);
  const [appliedPeriod, setAppliedPeriod] = useState(() => ({
    mode: "day",
    date: jakartaToday(),
  }));
  const [branchId, setBranchId] = useState("");
  const { data, status, error, branches } = useDashboard({
    periodSelection: appliedPeriod,
    branchId,
  });
  const [stageScale, setStageScale] = useState(1);

  useLayoutEffect(() => {
    const fitStage = () => {
      setStageScale(
        Math.min(
          window.innerWidth / DASHBOARD_LAYOUT.width,
          window.innerHeight / DASHBOARD_LAYOUT.height,
        ),
      );
    };
    fitStage();
    window.addEventListener("resize", fitStage);
    return () => window.removeEventListener("resize", fitStage);
  }, []);

  return (
    <main
      className="fix"
      style={{
        "--stage-width": `${DASHBOARD_LAYOUT.width}px`,
        "--stage-height": `${DASHBOARD_LAYOUT.height}px`,
        "--canvas-padding": `${DASHBOARD_LAYOUT.padding}px`,
        "--header-height": `${DASHBOARD_LAYOUT.headerHeight}px`,
        "--header-gap": `${DASHBOARD_LAYOUT.headerGap}px`,
        "--main-height": `${DASHBOARD_LAYOUT.mainHeight}px`,
        "--side-width": `${DASHBOARD_LAYOUT.sideWidth}px`,
        "--section-gap": `${DASHBOARD_LAYOUT.sectionGap}px`,
        "--vertical-top": `${DASHBOARD_LAYOUT.verticalTop}px`,
        "--footer-height": `${DASHBOARD_LAYOUT.footerHeight}px`,
      }}
    >
      <h1 className="sr-only">Analytics Command Center | demo</h1>
      <div className="fix__stage" style={{ "--fix-scale": stageScale }}>
        <div className="fix__canvas">
          <header className="fix__top">
            <section className="fix__kpis" aria-label="Performance metrics">
              {(data?.kpis ?? []).map((item) => (
                <StatCard item={item} key={item.key} />
              ))}
            </section>
            <div className="fix__clock">
              <DashboardClock />
              <div className="fix__date-filter">
                <span className="fix__date-filter-label">Choose dates</span>
                <button
                  className="fix__filter-button"
                  aria-haspopup="dialog"
                  aria-expanded={dateOpen}
                  onClick={() => setDateOpen(!dateOpen)}
                  type="button"
                >
                  <span className="fix__filter-value">
                    {formatPeriodSelection(appliedPeriod)}
                  </span>
                  <svg
                    className="fix__filter-calendar"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="16"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path d="M3 9H21" stroke="currentColor" strokeWidth="1.8" />
                    <path
                      d="M8 3V7M16 3V7"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                {dateOpen && (
                  <div className="fix__filter-popover">
                    <DatePicker
                      value={appliedPeriod}
                      onCancel={() => setDateOpen(false)}
                      onApply={(period) => {
                        setAppliedPeriod(period);
                        setDateOpen(false);
                      }}
                    />
                  </div>
                )}
                <label className="fix__branch-filter">
                  <span>Cabang</span>
                  <select
                    aria-label="Filter cabang"
                    value={branchId}
                    disabled={status === "loading"}
                    onChange={(event) => setBranchId(event.target.value)}
                  >
                    <option value="">Semua cabang</option>
                    {branches.map((branch) => (
                      <option key={branch.branch_id} value={branch.branch_id}>
                        {branch.branch_code} — {branch.branch_name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </header>
          <div className="fix__main">
            {status === "loading" && <div className="fix__api-state" role="status">Memuat data sesuai filter…</div>}
            {status === "error" && <div className="fix__api-state" role="alert">Data tidak dapat dimuat: {error}. Pastikan FastAPI berjalan pada port 8000.</div>}
            <MetricGrid className="fix__left-quick" items={data?.quickMetrics ?? []} />
            <MetricGrid className="fix__right-quick" items={data?.finance ?? []} />
            <Suspense
              fallback={
                <div className="indonesia-map" role="status">
                  Memuat peta…
                </div>
              }
            >
              <IndonesiaRiskMap
                className="fix__map"
                markers={data?.markers ?? []}
                statusLabels={STATUS_LABELS}
              />
            </Suspense>
            <div className="fix__left-vertical">
              <AnimasiVertikal
                duration={8}
                viewportHeight={DASHBOARD_LAYOUT.viewportHeight}
                geometry={VERTICAL_GEOMETRY}
                cardType="provisioning"
                items={data?.operationalCards ?? []}
                autoScroll
              />
            </div>
            <div className="fix__right-vertical">
              <AnimasiVertikal
                duration={10}
                viewportHeight={DASHBOARD_LAYOUT.viewportHeight}
                geometry={VERTICAL_GEOMETRY}
                cardType="finance"
                items={data?.financeCards ?? []}
                autoScroll
              />
            </div>
            <section className="fix__bottom" aria-label="Metric cards">
              <AnimasiHorizontal duration={32} items={data?.alerts ?? []} />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function DashboardClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <>
      <div className="fix__clock-row">
        <time dateTime={now.toISOString()}>
          {new Intl.DateTimeFormat("id-ID", {
            timeZone: TIMEZONE,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          }).format(now)}{" "}
          WIB
        </time>
      </div>
      <p className="fix__date">
        {new Intl.DateTimeFormat("id-ID", {
          timeZone: TIMEZONE,
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(now)}
      </p>
    </>
  );
}
