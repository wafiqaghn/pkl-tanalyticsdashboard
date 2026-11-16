"""One-project Ollama Qwen smoke test; read-only, never caches a review.

Usage: python -m app.ai.qwen_smoke RUN_ID PROJECT_CODE
This tests a quantized local model, not the pinned Transformers worker weights.
"""
import json
import sys
import time
from urllib.request import Request, urlopen

from sqlalchemy import select

from ..core.config import get_settings
from ..db.session import SessionLocal
from ..models import AnalyticsArtifact
from . import project_v2
from .reviewer import notebook_review_functions

OLLAMA_MODEL = "qwen2.5:1.5b-instruct"


def main(run_id, project_code):
    settings = get_settings()
    functions = notebook_review_functions(settings.analytics_notebook_path)
    with SessionLocal() as db:
        artifact = db.scalar(select(AnalyticsArtifact).where(
            AnalyticsArtifact.run_id == run_id,
            AnalyticsArtifact.kind == "health_v2/project_health.csv",
            AnalyticsArtifact.payload["project_code"].as_string() == project_code,
        ))
        if artifact is None:
            raise ValueError("Project v2 artifact not found")
        facts = project_v2.project_facts(artifact.payload)
    payload = {
        "model": OLLAMA_MODEL,
        "messages": project_v2.build_messages(facts),
        "format": "json",
        "stream": False,
        "options": {"temperature": 0.2, "num_predict": 220, "num_ctx": 4096},
        "keep_alive": 0,
    }
    request = Request("http://127.0.0.1:11434/api/chat", data=json.dumps(payload, ensure_ascii=False).encode(), headers={"Content-Type": "application/json"})
    started = time.monotonic()
    with urlopen(request, timeout=180) as response:
        output = json.load(response)
    raw = output["message"]["content"]
    review = functions["parse_review"](raw)
    print(json.dumps({"project_code": project_code, "model": OLLAMA_MODEL, "ollama_digest": output.get("model"), "elapsed_seconds": round(time.monotonic() - started, 2), "valid": True, "review": review, "saved": False}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
