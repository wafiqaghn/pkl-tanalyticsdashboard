"""Qwen worker preserving the notebook's facts, prompt and validator."""
import ast
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

from sqlalchemy import select

from ..core.config import get_settings
from ..db.session import SessionLocal
from ..models import AnalyticsArtifact, AnalyticsRun, ProjectReview, QwenCache

FUNCTIONS = {"safe_percent", "project_facts", "interpret_project", "build_messages", "load_qwen", "generate_review", "extract_json", "parse_review", "format_percent", "build_narrative"}
CONSTANTS = {"MAX_NEW_TOKENS", "MAX_ATTEMPTS", "REVIEW_VERSION", "FIELDS", "SYSTEM_PROMPT", "FORBIDDEN_TERMS"}
_runtime = None
_runtime_model = None


def notebook_review_functions(path):
    """Load only Qwen definitions, never its top-level all-project loop."""
    import pandas as pd
    from packaging.version import Version

    source = "".join(json.loads(Path(path).read_text())["cells"][14]["source"])
    tree = ast.parse(source)
    selected = []
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name in FUNCTIONS:
            selected.append(node)
        elif isinstance(node, ast.Assign) and any(isinstance(target, ast.Name) and target.id in CONSTANTS for target in node.targets):
            selected.append(node)
    namespace = {"pd": pd, "Version": Version, "json": json, "re": re, "hashlib": hashlib, "QWEN_MODEL": get_settings().qwen_model_path, "MODEL_REVISION": get_settings().qwen_model_revision}
    exec(compile(ast.Module(body=selected, type_ignores=[]), "notebook:qwen:definitions", "exec"), namespace)
    return namespace


def _bind_runtime_dependencies(functions):
    import torch
    import transformers
    from transformers import AutoTokenizer, AutoModelForCausalLM
    revision = functions["MODEL_REVISION"]
    functions.update(
        torch=torch,
        transformers=transformers,
        AutoTokenizer=SimpleNamespace(from_pretrained=lambda model: AutoTokenizer.from_pretrained(model, revision=revision)),
        AutoModelForCausalLM=SimpleNamespace(from_pretrained=lambda model, **kwargs: AutoModelForCausalLM.from_pretrained(model, revision=revision, **kwargs)),
    )


def _cache_key(facts, functions, run):
    source = {"facts": facts, "messages": functions["build_messages"](facts), "model": functions["QWEN_MODEL"], "model_revision": functions.get("MODEL_REVISION"), "review_version": functions["REVIEW_VERSION"], "prompt": functions["SYSTEM_PROMPT"], "data_version": run.input_fingerprint, "model_version": run.model_version}
    return hashlib.sha256(json.dumps(source, ensure_ascii=False, sort_keys=True, default=str).encode()).hexdigest()


def review_run(run_id):
    """Run after analytics; per-project failure cannot invalidate the model run."""
    global _runtime, _runtime_model
    settings = get_settings()
    if not settings.analytics_notebook_path:
        raise RuntimeError("ANALYTICS_NOTEBOOK_PATH is required")
    if not settings.qwen_model_revision:
        raise RuntimeError("QWEN_MODEL_REVISION must pin an immutable model revision before review caching")
    functions = notebook_review_functions(settings.analytics_notebook_path)
    db = SessionLocal()
    try:
        run = db.get(AnalyticsRun, run_id)
        if not run or run.status != "success":
            raise ValueError("Successful analytics run required")
        artifacts = db.scalars(select(AnalyticsArtifact).where(AnalyticsArtifact.run_id == run_id, AnalyticsArtifact.kind == "health_v2/project_health.csv")).all()
        health_version = "v2" if artifacts else "notebook"
        if not artifacts:
            artifacts = db.scalars(select(AnalyticsArtifact).where(AnalyticsArtifact.run_id == run_id, AnalyticsArtifact.kind == "health_clustered/project_health.csv")).all()
        if not artifacts:
            raise ValueError("Project clustering output missing")
        if health_version == "v2":
            from . import project_v2
            functions.update(
                SYSTEM_PROMPT=project_v2.SYSTEM_PROMPT,
                REVIEW_VERSION=project_v2.REVIEW_VERSION,
                project_facts=project_v2.project_facts,
                build_messages=project_v2.build_messages,
                build_narrative=project_v2.build_narrative,
            )
        for artifact in artifacts:
            row = artifact.payload
            project_code = row.get("project_code") or row.get("Unnamed: 0")
            if not project_code:
                raise ValueError("Project clustering output has no project_code")
            existing = db.scalar(select(ProjectReview).where(ProjectReview.run_id == run_id, ProjectReview.project_code == project_code))
            if existing and existing.status == "valid":
                continue
            try:
                from types import SimpleNamespace
                facts = functions["project_facts"](row if health_version == "v2" else SimpleNamespace(**{**row, "project_code": project_code}))
                key = _cache_key(facts, functions, run)
                cached = db.get(QwenCache, key)
                review = None
                source = "qwen"
                if cached:
                    try:
                        review = functions["parse_review"](json.dumps(cached.payload, ensure_ascii=False))
                        source = "qwen_cache"
                    except (ValueError, TypeError):
                        review = None
                if review is None:
                    _bind_runtime_dependencies(functions)
                    runtime_identity = f"{functions['QWEN_MODEL']}@{functions['MODEL_REVISION']}"
                    if _runtime is None or _runtime_model != runtime_identity:
                        _runtime = functions["load_qwen"]()
                        _runtime_model = runtime_identity
                    last_error = None
                    for attempt in range(1, functions["MAX_ATTEMPTS"] + 1):
                        raw = functions["generate_review"](facts, _runtime, attempt, last_error)
                        try:
                            review = functions["parse_review"](raw)
                            break
                        except ValueError as error:
                            last_error = str(error)
                    if review is None:
                        raise ValueError(f"Invalid Qwen output after retries: {last_error}")
                    if cached:
                        cached.payload = review
                    else:
                        db.add(QwenCache(cache_key=key, model_version=f"{functions['QWEN_MODEL']}@{functions['MODEL_REVISION']}", prompt_version=functions["REVIEW_VERSION"], data_version=run.input_fingerprint, payload=review, created_at=datetime.now(timezone.utc)))
                payload = {"positive": review["positive"], "concern": review["concern"], "conclusion": review["conclusion"], "narrative": functions["build_narrative"](facts, review), "review_source": source, "health_version": health_version, "review_version": functions["REVIEW_VERSION"]}
                if existing:
                    existing.status, existing.cache_key, existing.payload, existing.error_detail = "valid", key, payload, None
                else:
                    db.add(ProjectReview(run_id=run_id, project_code=project_code, status="valid", cache_key=key, payload=payload, error_detail=None))
                db.commit()
            except Exception as error:
                db.rollback()
                if existing:
                    existing.status, existing.cache_key, existing.payload, existing.error_detail = "failed", None, None, str(error)[:1000]
                else:
                    db.add(ProjectReview(run_id=run_id, project_code=project_code, status="failed", cache_key=None, payload=None, error_detail=str(error)[:1000]))
                db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    import sys
    review_run(sys.argv[1])
