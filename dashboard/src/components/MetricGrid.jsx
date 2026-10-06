import { useEffect, useState } from "react";

function LineChart({ series, weeks, className = "" }) {
  const chartValues = series.flatMap((item) =>
    item.points.filter((value) => Number.isFinite(value)),
  );
  const min = chartValues.length ? Math.min(...chartValues) : 0;
  const range = chartValues.length
    ? Math.max(...chartValues) - min || 1
    : 1;
  const point = (value, index) => [
    weeks.length > 1 ? 8 + (index * 94) / (weeks.length - 1) : 55,
    40 - ((value - min) / range) * 30,
  ];
  return (
    <svg
      aria-hidden="true"
      className={`fix__line-chart ${className}`}
      viewBox="0 0 110 54"
      preserveAspectRatio="xMidYMid meet"
    >
      {[10, 20, 30, 40].map((y) => (
        <line
          className="fix__chart-grid"
          key={y}
          x1="8"
          x2="102"
          y1={y}
          y2={y}
        />
      ))}
      {[...series]
        .sort((first, second) => Number(first.emphasis) - Number(second.emphasis))
        .map((item, index) => (
          <g key={item.key ?? item.label ?? index}>
            {item.points.some((value) => Number.isFinite(value)) && (
              <polyline
                fill="none"
                points={item.points
                  .map((value, pointIndex) =>
                    Number.isFinite(value)
                      ? point(value, pointIndex).join(",")
                      : null,
                  )
                  .filter(Boolean)
                  .join(" ")}
                stroke={item.color ?? "#77e8f5"}
                strokeWidth={item.emphasis ? "4" : "2.5"}
                vectorEffect="non-scaling-stroke"
              />
            )}
            {item.points.map((value, pointIndex) =>
              Number.isFinite(value) ? (
                <circle
                  cx={point(value, pointIndex)[0]}
                  cy={point(value, pointIndex)[1]}
                  fill={item.color ?? "#77e8f5"}
                  key={weeks[pointIndex]}
                  r={item.emphasis ? "3.2" : "2.2"}
                />
              ) : null,
            )}
          </g>
        ))}
      {weeks.map((week, index) => (
        <text
          className="fix__chart-label"
          key={week}
          x={weeks.length > 1 ? 8 + (index * 94) / (weeks.length - 1) : 55}
          y="52"
          textAnchor={
            index === 0
              ? "start"
              : index === weeks.length - 1
                ? "end"
                : "middle"
          }
        >
          {week.replace("Minggu ", "M")}
        </text>
      ))}
    </svg>
  );
}

function CogsChart({ item }) {
  const [index, setIndex] = useState(0);
  const { variants, weeks } = item.chart;
  const active = variants[index];
  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % variants.length),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [variants.length]);
  return (
    <>
      <div className="fix__cogs-info">
        <h3>
          {active.label}
        </h3>
        <div className="fix__cogs-value">
          <strong>{active.value}</strong>
          <em className={active.negative ? "is-negative" : ""}>
            {active.delta}
          </em>
        </div>
      </div>
      <LineChart
        className="fix__line-chart--cogs"
        series={[active]}
        weeks={weeks}
      />
    </>
  );
}

export default function MetricGrid({ className, items }) {
  return (
    <section className={className} aria-label="Ringkasan metrik">
      {items.map((item) => (
        <article
          className={`fix__quick${item.materials ? " fix__quick--material" : ""}${item.chart ? " fix__quick--chart" : ""}`}
          key={item.key}
        >
          {item.materials ? (
            <>
              <div className="fix__material-title">
                <h3>{item.title}</h3>
                <span>{item.sourceLabel ?? "Data demo"}</span>
              </div>
              <div className="fix__material-body">
                <div className="fix__material-values">
                  {item.materials.map((material) => (
                    <div key={material.key}>
                      <i style={{ "--series": material.color }} />
                      {material.title.replace("Nilai ", "")}{" "}
                      <strong>{material.value ?? "—"}</strong>
                      {material.comparisons?.[0]?.value && (
                        <em
                          className={
                            material.comparisons[0].value.startsWith("-")
                              ? "is-negative"
                              : ""
                          }
                        >
                          {material.comparisons[0].value}
                        </em>
                      )}
                    </div>
                  ))}
                </div>
                <LineChart
                  series={item.chartSeries ?? item.materials}
                  weeks={item.weeks}
                />
              </div>
            </>
          ) : item.chart ? (
            <CogsChart item={item} />
          ) : (
            <>
              <h3>{item.title}</h3>
              <strong>{item.value ?? "—"}</strong>
              <p>
                <em className={item.negative ? "is-negative" : ""}>
                  {item.delta}
                </em>{" "}
                {item.label}
              </p>
            </>
          )}
        </article>
      ))}
    </section>
  );
}
