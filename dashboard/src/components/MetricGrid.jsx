/** @param {{ className: string, items: Array<{ key: string, title: string, value?: string, unit?: string, delta?: string, label?: string, negative?: boolean, availability?: string, materials?: Array<{ key: string, title: string, value: string, comparisons: Array<{ period: string, value: string }> }> }> }} props */
export default function MetricGrid({ className, items }) {
  return (
    <section className={className} aria-label="Ringkasan metrik">
      {items.map((item) => (
        <article
          className={`fix__quick${item.materials ? " fix__quick--material" : ""}`}
          key={item.key}
        >
          {item.materials ? (
            <table className="fix__material-table">
              <caption>
                {item.title}
                {item.availability === "demo" && <span>Data demo</span>}
              </caption>
              <colgroup>
                <col className="fix__material-type" />
                <col className="fix__material-value" />
                <col />
                <col />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Jenis</th>
                  <th scope="col">Nilai</th>
                  {item.materials[0].comparisons.map((comparison) => (
                    <th scope="col" key={comparison.period}>
                      {comparison.period}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {item.materials.map((material) => (
                  <tr key={material.key}>
                    <th scope="row">{material.title}</th>
                    <td>{material.value ?? "—"}</td>
                    {material.comparisons.map((comparison) => (
                      <td
                        className={
                          comparison.value.startsWith("-") ? "is-negative" : ""
                        }
                        key={comparison.period}
                      >
                        {comparison.value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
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
