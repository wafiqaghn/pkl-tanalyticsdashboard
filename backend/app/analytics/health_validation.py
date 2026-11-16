"""Read-only comparison of health clustering candidates on the notebook ZIP.

This is an evaluation command, not a production model or dashboard fallback.
Run: python -m app.analytics.health_validation NOTEBOOK_PATH DATASET_ZIP
"""
import json
import os
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score

from .notebook_runner import SOURCE_GROUPS, verify_archive


def _fit(values):
    model = KMeans(n_clusters=3, n_init=50, random_state=42)
    labels = model.fit_predict(values)
    return model, labels


def _stability(values, labels):
    """Compare labels after deterministic 80% subsamples, ignoring label names."""
    rng = np.random.default_rng(42)
    scores = []
    for _ in range(20):
        selected = np.sort(rng.choice(len(values), size=round(len(values) * .8), replace=False))
        _, sample_labels = _fit(values[selected])
        scores.append(adjusted_rand_score(labels[selected], sample_labels))
    return float(np.mean(scores))


def evaluate(scores, features, source_status=None):
    domains = [column for column in scores if column != "risk_score"]
    ranked = features.rank(pct=True, method="average", na_option="keep")
    candidates = {
        "notebook_risk_1d": scores[["risk_score"]].to_numpy(float),
        "domain_profile": scores[domains].to_numpy(float),
        "worst_domain_1d": scores[domains].max(axis=1).to_numpy(float)[:, None],
    }
    for cutoff in (.7, .8, .9):
        critical = ranked.ge(cutoff).sum(axis=1)
        warning = ranked.ge(.6).sum(axis=1)
        # Counts are indicator decisions, with no weighted averaging.
        candidates[f"indicator_counts_{cutoff:.1f}"] = np.column_stack((critical, warning)).astype(float)
    _, reference = _fit(candidates["notebook_risk_1d"])
    results = []
    for name, values in candidates.items():
        _, labels = _fit(values)
        row = {
            "candidate": name,
            "silhouette": round(float(silhouette_score(values, labels)), 3),
            "stability_80pct": round(_stability(values, labels), 3),
            "agreement_notebook_ari": round(float(adjusted_rand_score(reference, labels)), 3),
            "cluster_sizes": sorted(int((labels == cluster).sum()) for cluster in range(3)),
        }
        if source_status is not None:
            row["agreement_source_status_ari"] = round(float(adjusted_rand_score(source_status, labels)), 3)
        results.append(row)
    return results


def dashboard_branch_flags(namespace, problem_threshold=.08, material_threshold=.10):
    """Exploratory binary decisions from displayed metrics; thresholds are provisional."""
    ops = namespace["operations"].copy()
    fin = namespace["ledger"].copy()
    tickets = namespace["ticket_data"].copy()
    projects = namespace["projects_source"].copy()
    end = pd.Timestamp("2026-10-25")
    current_start = end - pd.Timedelta(days=27)
    previous_start = current_start - pd.Timedelta(days=28)
    branches = namespace["branch_features"].index
    current = ops[ops.business_date.between(current_start, end)].groupby("branch_id").sum(numeric_only=True).reindex(branches, fill_value=0)
    previous = ops[ops.business_date.between(previous_start, current_start - pd.Timedelta(days=1))].groupby("branch_id").sum(numeric_only=True).reindex(branches, fill_value=0)
    current_fin = fin[fin.business_date.between(current_start, end)].pivot_table(index="branch_id", columns="transaction_type", values="amount", aggfunc="sum").reindex(branches).fillna(0)
    previous_fin = fin[fin.business_date.between(previous_start, current_start - pd.Timedelta(days=1))].pivot_table(index="branch_id", columns="transaction_type", values="amount", aggfunc="sum").reindex(branches).fillna(0)
    ticket_recent = tickets[tickets.opened_at >= current_start]
    ticket_counts = ticket_recent.groupby("branch_id").agg(sla_breaches=("sla_breach", "sum")).reindex(branches, fill_value=0)
    resolved = tickets[tickets.closed_at.notna() & (tickets.closed_at <= end + pd.Timedelta(days=1))]
    resolution = resolved.groupby("branch_id").elapsed_minutes.mean().reindex(branches)
    project_counts = projects.assign(critical=projects.status.eq("critical")).groupby("branch_id").critical.sum().reindex(branches, fill_value=0)

    def ratio(numerator, denominator):
        return numerator.div(denominator.replace(0, np.nan))

    flags = pd.DataFrame(index=branches)
    flags["register_decline"] = current.register_count < previous.register_count * .9
    flags["provisioning_decline"] = current.provisioning_count < previous.provisioning_count * .9
    flags["pi_conversion_low"] = ratio(current.pi_count, current.register_count) < .15
    flags["ps_conversion_low"] = ratio(current.ps_count, current.register_count) < .20
    flags["productivity_low"] = ratio(current.completed_work, current.technician_count) * 100 < 50
    flags["problem_rate_high"] = ratio(current.problem_count, current.provisioning_count) > problem_threshold
    flags["revenue_decline"] = current_fin.revenue < previous_fin.revenue * .9
    flags["gross_margin_low"] = ratio(current_fin.revenue - current_fin.cogs, current_fin.revenue) < .20
    flags["material_take_high"] = ratio(current_fin.material_take, current_fin.revenue) > material_threshold
    flags["sla_breach"] = ticket_counts.sla_breaches > 0
    flags["mttr_high"] = resolution > 240
    flags["active_ticket"] = tickets.groupby("branch_id").open_at_snapshot.sum().reindex(branches, fill_value=0) > 0
    flags["critical_project"] = project_counts > 0
    return flags.fillna(False).astype(int)


def main(notebook_path, archive_path):
    verify_archive(archive_path)
    notebook = json.loads(Path(notebook_path).read_text())
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.show = lambda *args, **kwargs: plt.close("all")
    with ZipFile(archive_path) as archive, tempfile.TemporaryDirectory(prefix="health-validation-") as work:
        def read_source_csv(filename, group, parse_dates=None):
            with archive.open(f"{SOURCE_GROUPS[group]}/{filename}") as stream:
                return pd.read_csv(stream, parse_dates=parse_dates)

        namespace = {"read_source_csv": read_source_csv, "__name__": "__health_validation__"}
        previous = Path.cwd()
        try:
            os.chdir(work)
            for index in (1, 2, 10, 12):
                exec(compile("".join(notebook["cells"][index]["source"]), f"notebook:cell:{index}", "exec"), namespace)
            for entity in ("branch", "project"):
                scores = pd.read_csv(f"output/health_clustered/{entity}_domain_scores.csv", index_col=0)
                features = pd.read_csv(f"output/health_clustered/{entity}_features.csv", index_col=0)
                status = None
                if entity == "project":
                    status = namespace["projects_source"].set_index("project_code").reindex(scores.index).status
                print(json.dumps({"entity": entity, "n": len(scores), "candidates": evaluate(scores, features, status)}, indent=2))
            prototypes = []
            for problem_threshold, material_threshold in ((.08, .10), (.10, .15), (.15, .20)):
                flags = dashboard_branch_flags(namespace, problem_threshold, material_threshold)
                flag_values = flags.to_numpy(float)
                _, labels = _fit(flag_values)
                prototypes.append({
                    "problem_threshold": problem_threshold,
                    "material_threshold": material_threshold,
                    "indicators": flags.columns.tolist(),
                    "flag_counts": flags.sum().to_dict(),
                    "silhouette": round(float(silhouette_score(flag_values, labels)), 3),
                    "stability_80pct": round(_stability(flag_values, labels), 3),
                    "agreement_notebook_ari": round(float(adjusted_rand_score(namespace["branch_health_clustered"].cluster_id, labels)), 3),
                    "cluster_sizes": sorted(int((labels == cluster).sum()) for cluster in range(3)),
                })
            print(json.dumps({"entity": "branch_dashboard_prototype", "candidates": prototypes, "caveat": "Provisional thresholds; correlated and missing indicators; no ground truth"}, indent=2))
        finally:
            os.chdir(previous)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
