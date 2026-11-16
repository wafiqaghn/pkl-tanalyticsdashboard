"""Exploratory branch clustering over observable dashboard indicators.

Every input is an oriented indicator; source status and synthetic chart splits
are excluded. Labels are post-hoc relative profiles, not business KPI claims.
"""
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score

MODEL_VERSION = "branch-indicator-kmeans-v2"
FEATURES = (
    "register_decline", "pi_conversion_risk", "provisioning_conversion_risk",
    "ps_conversion_risk", "productivity_risk", "problem_rate",
    "revenue_decline", "gross_margin_risk", "material_intensity",
    "severity_burden", "sla_burden", "mttr_minutes", "open_backlog",
    "project_overdue_share",
)
STATUS_ORDER = ("Healthy", "At Risk", "Critical")


def _ratio(numerator, denominator):
    return numerator.div(denominator.replace(0, np.nan))


def branch_health(operations, financial, tickets, projects_v2, cutoff="2026-10-25"):
    cutoff = pd.Timestamp(cutoff)
    current_start = cutoff - pd.Timedelta(days=27)
    previous_start = current_start - pd.Timedelta(days=28)
    cutoff_end = cutoff + pd.Timedelta(days=1)
    ops = operations.copy()
    ops["business_date"] = pd.to_datetime(ops.business_date, format="%Y-%m-%d", errors="raise")
    fin = financial.copy()
    fin["business_date"] = pd.to_datetime(fin.business_date, format="%Y-%m-%d", errors="raise")
    fin["amount"] = pd.to_numeric(fin.amount, errors="raise")
    branches = pd.Index(sorted(ops.branch_id.dropna().unique()), name="branch_id")

    def op_period(start, end):
        return ops[ops.business_date.between(start, end)].groupby("branch_id").sum(numeric_only=True).reindex(branches, fill_value=0)

    def finance_period(start, end):
        return fin[fin.business_date.between(start, end)].pivot_table(index="branch_id", columns="transaction_type", values="amount", aggfunc="sum").reindex(branches)

    current = op_period(current_start, cutoff)
    previous = op_period(previous_start, current_start - pd.Timedelta(days=1))
    money = finance_period(current_start, cutoff)
    prior_money = finance_period(previous_start, current_start - pd.Timedelta(days=1))
    t = tickets.copy()
    for column in ("opened_at", "closed_at"):
        t[column] = pd.to_datetime(t[column], utc=True, errors="coerce").dt.tz_convert("Asia/Jakarta").dt.tz_localize(None)
    t = t[t.opened_at.notna() & t.opened_at.lt(cutoff_end)]
    t["severity_weight"] = pd.to_numeric(t.severity_weight, errors="coerce")
    t["sla_minutes"] = pd.to_numeric(t.sla_minutes, errors="coerce")
    t["effective_end"] = t.closed_at.where(t.closed_at.notna() & t.closed_at.lt(cutoff_end), cutoff_end)
    t["elapsed_minutes"] = (t.effective_end - t.opened_at).dt.total_seconds().div(60).clip(lower=0)
    t["sla_breach"] = t.sla_minutes.notna() & t.elapsed_minutes.gt(t.sla_minutes)
    t["open_at_cutoff"] = t.closed_at.isna() | t.closed_at.ge(cutoff_end)
    recent = t[t.opened_at.ge(current_start)]
    recent_sum = recent.groupby("branch_id").agg(severity=("severity_weight", "sum"), sla=("sla_breach", "sum")).reindex(branches, fill_value=0)
    resolved = t[t.closed_at.notna() & t.closed_at.lt(cutoff_end)]
    mttr = resolved.groupby("branch_id").elapsed_minutes.mean().reindex(branches)
    backlog = t.groupby("branch_id").open_at_cutoff.sum().reindex(branches, fill_value=0)
    project_counts = projects_v2.groupby("branch_id").agg(projects=("project_code", "count"), overdue=("overdue_incomplete_flag", "sum")).reindex(branches)

    features = pd.DataFrame(index=branches)
    features["register_decline"] = -np.log1p(current.register_count.clip(lower=0)) + np.log1p(previous.register_count.clip(lower=0))
    features["pi_conversion_risk"] = -_ratio(current.pi_count, current.register_count)
    features["provisioning_conversion_risk"] = -_ratio(current.provisioning_count, current.register_count)
    features["ps_conversion_risk"] = -_ratio(current.ps_count, current.register_count)
    features["productivity_risk"] = -_ratio(current.completed_work, current.technician_count)
    features["problem_rate"] = _ratio(current.problem_count, current.provisioning_count)
    features["revenue_decline"] = -np.log1p(money.revenue.clip(lower=0)) + np.log1p(prior_money.revenue.clip(lower=0))
    features["gross_margin_risk"] = -_ratio(money.revenue - money.cogs, money.revenue)
    features["material_intensity"] = _ratio(money.material_take, money.revenue)
    features["severity_burden"] = _ratio(recent_sum.severity, current.provisioning_count)
    features["sla_burden"] = _ratio(recent_sum.sla, current.provisioning_count)
    features["mttr_minutes"] = mttr
    features["open_backlog"] = _ratio(backlog, current.provisioning_count)
    features["project_overdue_share"] = _ratio(project_counts.overdue, project_counts.projects)
    features = features.replace([np.inf, -np.inf], np.nan)
    if features.isna().all().any():
        raise ValueError("Branch health has an indicator without observations")
    ranked = features.rank(pct=True, method="average", na_option="keep")
    missing = ranked.isna().sum(axis=1)
    matrix = ranked.fillna(ranked.median()).to_numpy(float)
    model = KMeans(n_clusters=3, n_init=50, random_state=42)
    labels = model.fit_predict(matrix)
    centers = pd.DataFrame(model.cluster_centers_, columns=FEATURES)
    order = sorted(range(3), key=lambda cluster: ((centers.loc[cluster] >= .66).sum(), centers.loc[cluster].max(), (centers.loc[cluster] >= .5).sum()))
    status_by_cluster = {cluster: STATUS_ORDER[position] for position, cluster in enumerate(order)}
    result = pd.DataFrame({"branch_id": branches, "as_of": str(cutoff.date()), "cluster_id": labels, "status": [status_by_cluster[label] for label in labels], "missing_indicators": missing.to_numpy(int), "model_version": MODEL_VERSION, "status_meaning": "Relative cluster profile, not an absolute branch diagnosis"})
    for feature in FEATURES:
        result[f"relative_risk_{feature}"] = ranked[feature].to_numpy()
        result[f"indicator_state_{feature}"] = np.select([ranked[feature].isna(), ranked[feature].ge(.8), ranked[feature].le(.2)], ["missing", "higher_relative_risk", "lower_relative_risk"], default="middle_relative_risk")
    profiles = centers.copy()
    profiles["cluster_id"] = range(3)
    profiles["status"] = [status_by_cluster[index] for index in range(3)]
    profiles["n"] = [(labels == index).sum() for index in range(3)]
    rng = np.random.default_rng(42)
    stability = []
    for _ in range(20):
        selection = np.sort(rng.choice(len(matrix), size=round(len(matrix) * .8), replace=False))
        sampled = KMeans(n_clusters=3, n_init=50, random_state=42).fit_predict(matrix[selection])
        stability.append(adjusted_rand_score(labels[selection], sampled))
    diagnostics = {"model_version": MODEL_VERSION, "cutoff": str(cutoff.date()), "n": len(result), "missing_entities": int((missing > 0).sum()), "silhouette": float(silhouette_score(matrix, labels)), "stability_80pct": float(np.mean(stability)), "cluster_sizes": sorted(int((labels == index).sum()) for index in range(3)), "k_silhouette": {str(k): float(silhouette_score(matrix, KMeans(n_clusters=k, n_init=50, random_state=42).fit_predict(matrix))) for k in (2, 3, 4, 5)}}
    return result, profiles.reset_index(drop=True), diagnostics
