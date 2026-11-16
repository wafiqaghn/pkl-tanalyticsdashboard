import { STATUS_CONFIG } from "../config/statusConfig.js";
import HealthGauge from "./HealthGauge.jsx";
import RiskBreakdownList from "./RiskBreakdownList.jsx";
import "./AnimasiVertikal.css";

/** @param {{ item: { title: string, sectionTitle: string, items: Array<{ label: string, value?: string, tone: string, arrow: string }>, score: number | string | null, status: keyof typeof STATUS_CONFIG, summary?: string, explanationSource?: string }, compact?: boolean, domain: "operational" | "finance" }} props */
export default function RegionalCard({ item, compact = false, domain }) {
  const scoreLabel = domain === "finance" ? "Finance Score" : "Health Score";
  const appearance = STATUS_CONFIG[item.status];
  return (
    <article
      className={`av-card av-card--${domain}${compact ? " av-card--compact" : ""}`}
      aria-label={`${item.title}: ${item.sectionTitle}`}
      style={{
        "--region-border": appearance.border,
        "--region-bg": appearance.background,
        "--region-accent": appearance.accent,
        "--region-text": appearance.text,
      }}
    >
      <header className="av-card__header">
        <h2>{item.title}</h2>
        {domain === "finance" ? (
          <section
            className="av-card__metrics av-finance-grid"
            aria-label={item.sectionTitle}
          >
            {item.items.map((metric) => (
              <article
                className="av-finance-tile"
                key={metric.label}
                style={{
                  "--risk-color":
                    STATUS_CONFIG[metric.tone]?.accent ?? appearance.accent,
                }}
              >
                <h3>{metric.label}</h3>
                <div className="av-finance-tile__value">
                  <strong>{metric.value ?? "—"}</strong>
                  <span aria-hidden="true">{metric.arrow}</span>
                </div>
              </article>
            ))}
            <section
              className="av-finance-tile av-finance-score"
              aria-label={scoreLabel}
            >
              <h3>{scoreLabel}</h3>
              <HealthGauge
                score={item.score}
                status={item.status}
                compact
                label={scoreLabel}
                variant="bar"
              />
            </section>
            <p className="av-card__summary av-finance-explanation">
              {item.explanationSource === "demo" && (
                <span className="explanation-label">Penjelasan demo· </span>
              )}
              {item.summary ?? "Penjelasan belum tersedia."}
            </p>
          </section>
        ) : (
          <div className="av-card__metrics">
            <RiskBreakdownList items={item.items} title={item.sectionTitle} />
            <section className="av-health" aria-label={scoreLabel}>
              <h3>{scoreLabel}</h3>
              <HealthGauge
                score={item.score}
                status={item.status}
                compact={compact}
                label={scoreLabel}
              />
            </section>
          </div>
        )}
      </header>
      {domain !== "finance" && (
        <>
          <p className="av-card__summary">
            {item.explanationSource === "demo" && (
              <span className="explanation-label">Penjelasan demo · </span>
            )}
            {item.summary ?? "Penjelasan belum tersedia."}
          </p>
          {item.analytics && <p className="av-card__analytics"><strong>Health v2 · {item.analytics.status}</strong> · profil cluster relatif/eksperimental; {item.analytics.missingIndicators} indikator kosong{item.analytics.risks?.length ? ` · risiko: ${item.analytics.risks.join(", ")}` : ""}</p>}
        </>
      )}
    </article>
  );
}
