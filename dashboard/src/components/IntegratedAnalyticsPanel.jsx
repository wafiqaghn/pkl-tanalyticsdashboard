function compactNumber(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(Number(value));
}

function riskIndicators(row) {
  if (!row) return [];
  return Object.entries(row)
    .filter(([key, value]) => key.startsWith("indicator_state_") && value === "higher_relative_risk")
    .map(([key]) => key.replace("indicator_state_", "").replaceAll("_", " "));
}

function Evaluation({ title, evaluation }) {
  if (!evaluation) return null;
  const metrics = ["mae", "rmse", "wape", "silhouette", "stability_80pct"]
    .filter((key) => evaluation[key] != null)
    .map((key) => `${key.toUpperCase()}: ${compactNumber(evaluation[key])}`);
  return <p><strong>{title}</strong> · {metrics.length ? metrics.join(" · ") : "metrik tidak tersedia"}</p>;
}

export default function IntegratedAnalyticsPanel({ analytics, selectedPeriod }) {
  if (analytics.status === "loading") return <section className="fix__integrated-analytics" aria-label="Ringkasan analitik"><p>Memuat hasil analitik tersimpan…</p></section>;
  if (analytics.status === "error") return <section className="fix__integrated-analytics" aria-label="Ringkasan analitik"><p>Analitik tersimpan tidak dapat dimuat. KPI operasional tetap ditampilkan.</p></section>;
  const data = analytics.data;
  if (!data?.run) return <section className="fix__integrated-analytics" aria-label="Ringkasan analitik"><p>Belum ada hasil model tersimpan.</p></section>;
  const branch = data.branch_health_v2?.find((row) => row.status === "Critical")
    ?? data.branch_health_v2?.find((row) => row.status === "At Risk");
  const forecast = data.forecast_intervals?.[0];
  const review = data.qwen_review;
  const branchEvaluation = data.branch_evaluation?.[0];
  const projectEvaluation = data.project_evaluation?.[0];
  const indicators = riskIndicators(branch);

  return (
    <section className="fix__integrated-analytics" aria-label="Ringkasan analitik tersimpan">
      <header>
        <div><h2>Analitik tersimpan</h2><p>{data.run.source_system === "notebook_dataset" ? "Dataset sintetis · " : ""}Run {data.run.run_id} · cutoff {data.run.cutoff} · {data.run.model_version}{selectedPeriod && selectedPeriod !== data.run.cutoff ? ` · KPI dipilih: ${selectedPeriod}` : ""}</p></div>
        <span className="fix__analytics-state">Tidak menjalankan model dari dashboard</span>
      </header>
      <div className="fix__analytics-grid">
        <article>
          <h3>Forecast 95%</h3>
          {forecast ? <p><strong>{forecast.target}</strong> · prediksi {compactNumber(forecast.forecast)}<br /><span>interval {compactNumber(forecast.lower)}–{compactNumber(forecast.upper)} · {forecast.period_start}</span></p> : <p>Forecast belum tersedia.</p>}
        </article>
        <article>
          <h3>Health cabang v2</h3>
          {branch ? <p><strong>{branch.branch_id} · {branch.status}</strong><br /><span>Profil cluster relatif dan eksperimental; {branch.missing_indicators ?? 0} indikator kosong{indicators.length ? ` · risiko: ${indicators.slice(0, 2).join(", ")}` : ""}</span></p> : <p>Health v2 belum tersedia.</p>}
        </article>
        <article>
          <h3>Status model</h3>
          <Evaluation title="Branch" evaluation={branchEvaluation} />
          <Evaluation title="Proyek" evaluation={projectEvaluation} />
          {!branchEvaluation && !projectEvaluation && <p>Evaluasi belum tersedia.</p>}
        </article>
        <article>
          <h3>Insight Qwen</h3>
          {review ? <p><strong>{review.project_code}</strong> · interpretasi AI tervalidasi<br /><span>{review.data?.narrative ?? "Review tersimpan tanpa narasi."}</span></p> : <p>AI review belum tersedia.</p>}
        </article>
      </div>
    </section>
  );
}
