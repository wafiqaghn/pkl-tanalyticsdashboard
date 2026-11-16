"""Project-specific unsupervised health from the imported snapshot.

The notebook result remains available as a separate artifact. This candidate
uses values observable at cutoff and never uses source status as a feature.
"""
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score

MODEL_VERSION = "project-indicator-kmeans-v2"
FEATURES = (
    "budget_progress_gap",
    "schedule_progress_gap",
    "progress_stagnation",
    "recent_spend_progress_gap",
    "overdue_incomplete_days",
    "completion_delay_days",
)
STATUS_ORDER = ("Healthy", "At Risk", "Critical")


def _observations(projects, history, cutoff):
    projects = projects.copy().set_index("project_code", verify_integrity=True)
    projects.index = projects.index.astype(str)
    history = history.copy()
    history["as_of"] = pd.to_datetime(history["as_of"], utc=True, errors="raise").dt.tz_convert("Asia/Jakarta").dt.tz_localize(None)
    history = history[history.as_of < cutoff + pd.Timedelta(days=1)].sort_values(["project_code", "as_of"])
    for name in ("progress_pct", "cumulative_spend"):
        history[name] = pd.to_numeric(history[name], errors="coerce")
    if history.progress_pct.dropna().median() > 1.5:
        history["progress_pct"] = history.progress_pct / 100
    last = history.groupby("project_code").tail(1).set_index("project_code").reindex(projects.index)
    recent = history[history.as_of >= cutoff - pd.Timedelta(days=27)]
    first_recent = recent.groupby("project_code").first().reindex(projects.index)
    last_recent = recent.groupby("project_code").last().reindex(projects.index)
    budget = pd.to_numeric(projects.budget_amount, errors="coerce").replace(0, np.nan)
    progress = last.progress_pct
    spend = last.cumulative_spend.div(budget)
    start = pd.to_datetime(projects.start_date, format="%Y-%m-%d", errors="coerce")
    planned = pd.to_datetime(projects.planned_end_date, format="%Y-%m-%d", errors="coerce")
    actual = pd.to_datetime(projects.actual_end_date, format="%Y-%m-%d", errors="coerce")
    planned_days = (planned - start).dt.days.replace(0, np.nan)
    elapsed = (cutoff - start).dt.days.div(planned_days).clip(lower=0)
    completed_before_cutoff = actual.notna() & actual.le(cutoff)
    features = pd.DataFrame(index=projects.index)
    features["budget_progress_gap"] = spend - progress
    features["schedule_progress_gap"] = elapsed - progress
    features["progress_stagnation"] = -(last_recent.progress_pct - first_recent.progress_pct)
    features["recent_spend_progress_gap"] = (last_recent.cumulative_spend - first_recent.cumulative_spend).div(budget) - (last_recent.progress_pct - first_recent.progress_pct)
    features["overdue_incomplete_days"] = (cutoff - planned).dt.days.clip(lower=0).where(~completed_before_cutoff & progress.lt(1), 0)
    features["completion_delay_days"] = (actual - planned).dt.days.clip(lower=0).where(completed_before_cutoff, 0)
    observations = pd.DataFrame({"project_code": projects.index, "branch_id": projects.branch_id, "project_name": projects.project_name, "as_of": str(cutoff.date()), "progress_used": progress, "cost_used": spend, "schedule_elapsed": elapsed, "source_status": projects.status, "observed_history_at": last.as_of.dt.strftime("%Y-%m-%dT%H:%M:%S")})
    return observations, features.replace([np.inf, -np.inf], np.nan)


def _stability(values, labels):
    rng = np.random.default_rng(42)
    scores = []
    for _ in range(20):
        selection = np.sort(rng.choice(len(values), size=round(len(values) * .8), replace=False))
        sampled = KMeans(n_clusters=3, n_init=50, random_state=42).fit_predict(values[selection])
        scores.append(adjusted_rand_score(labels[selection], sampled))
    return float(np.mean(scores))


def project_health(projects, history, cutoff="2026-10-25"):
    cutoff = pd.Timestamp(cutoff)
    observations, features = _observations(projects, history, cutoff)
    if len(features) < 6:
        raise ValueError("At least six projects are required")
    missing = features.isna().sum(axis=1)
    if features.isna().all().any():
        raise ValueError("Project health has a feature with no observations")
    ranked = features.rank(pct=True, method="average", na_option="keep")
    matrix = ranked.fillna(ranked.median()).to_numpy(float)
    model = KMeans(n_clusters=3, n_init=50, random_state=42)
    labels = model.fit_predict(matrix)
    if len(set(labels)) != 3:
        raise ValueError("Project health did not form three clusters")
    centers = pd.DataFrame(model.cluster_centers_, columns=FEATURES)
    # Naming is post-hoc: number of high-risk indicators, then the worst one.
    order = sorted(range(3), key=lambda cluster: ((centers.loc[cluster] >= .66).sum(), centers.loc[cluster].max(), (centers.loc[cluster] >= .5).sum()))
    status_by_cluster = {cluster: STATUS_ORDER[position] for position, cluster in enumerate(order)}
    result = observations.reset_index(drop=True)
    result["cluster_id"] = labels
    result["status"] = [status_by_cluster[label] for label in labels]
    result["status_meaning"] = "Relative cluster profile, not an absolute project diagnosis"
    result["missing_indicators"] = missing.to_numpy(int)
    result["model_version"] = MODEL_VERSION
    for feature in FEATURES:
        result[f"indicator_{feature}"] = features[feature].to_numpy()
        result[f"relative_risk_{feature}"] = ranked[feature].to_numpy()
        result[f"indicator_state_{feature}"] = np.select(
            [ranked[feature].isna(), ranked[feature].ge(.8), ranked[feature].le(.2)],
            ["missing", "higher_relative_risk", "lower_relative_risk"],
            default="middle_relative_risk",
        )
    result["budget_overrun_flag"] = result.cost_used.gt(1)
    result["overdue_incomplete_flag"] = features.overdue_incomplete_days.gt(0).to_numpy()
    profiles = centers.copy()
    profiles["cluster_id"] = range(3)
    profiles["status"] = [status_by_cluster[index] for index in range(3)]
    profiles["n"] = [(labels == index).sum() for index in range(3)]
    diagnostics = {"model_version": MODEL_VERSION, "cutoff": str(cutoff.date()), "n": len(result), "missing_entities": int((missing > 0).sum()), "silhouette": float(silhouette_score(matrix, labels)), "stability_80pct": _stability(matrix, labels), "cluster_sizes": sorted(int((labels == index).sum()) for index in range(3)), "k_silhouette": {str(k): float(silhouette_score(matrix, KMeans(n_clusters=k, n_init=50, random_state=42).fit_predict(matrix))) for k in (2, 3, 4, 5)}, "source_status_ari_weak_reference": float(adjusted_rand_score(projects.set_index("project_code").reindex(observations.project_code).status, labels))}
    return result, profiles.reset_index(drop=True), diagnostics
