# Notebook analytics worker

The approved notebook and ZIP are immutable inputs. Set `DATA_SOURCE=notebook_dataset`,
`ANALYTICS_DATASET_ZIP`, and `ANALYTICS_NOTEBOOK_PATH` to readable absolute paths.
Install the `analytics` optional dependencies from `pyproject.toml`. The ZIP is
checked against `DATASET_MANIFEST.json` before import or modeling.

The ZIP contains only total `cogs` and `material_take`, while the existing
dashboard charts ask for two categories under each total. ZIP import derives
`cogs_operational` + `cogs_non_material` = `cogs`, and `material_posting` +
`material_intech` = `material_take`, using deterministic branch/month/week shares.
These four series are illustrative synthetic allocations, stored as
`financial_dashboard_derived` raw rows and financial facts with a derivation
version. They are excluded from the notebook's original financial input and
must not be treated as independently observed transactions.

The ZIP import also stores `dashboard_target` raw rows for revenue, register,
PI, provisioning, and PS. Each monthly target is exactly 105% of the previous
month's observed total (`synthetic_previous_month_plus_5pct_v1`). Targets are
shown for full-month filters only because revenue is posted periodically; a
flat daily allocation would be misleading. These are synthetic
planning examples, not approved business targets or observed outcomes. The
dashboard API reports actual period-over-period deltas where both observations
exist, and `/dashboard/availability` reports the latest observed operational
date so the UI can start on an available date. It never creates future actuals.
The API-mode browser contract can be checked with
`VITE_DATA_MODE=api npm run test:e2e -- --grep 'API mode starts'`; demo layout
tests use `VITE_DATA_MODE=demo npm run test:e2e`.

Run `python -m app.etl.run` and retain its printed `IMPORT-*` identifier. Then
run `python -m app.jobs.analytics IMPORT-ID` in a separate process. The job
executes notebook cells 1, 2, 4, 6, 8, 10, and 12 in a temporary directory.
The notebook's missing CSV loader is supplied from the matching PostgreSQL
`raw.raw_record` import snapshot; the ZIP fingerprint verifies provenance.
It persists every CSV row under one `RUN-*` identifier. It never executes the
notebook's package-install cell, Qwen cell, or visualization cells.
The same background run additionally stores `health_v2/project_health.csv`,
`health_v2/project_profiles.csv`, and `health_v2/evaluation.json` from a
separately versioned, multi-indicator project candidate, plus corresponding
`health_v2/branch_*` artifacts from a branch indicator candidate. Notebook artifacts
remain intact. `GET /api/v1/analytics/health?entity_type=project&version=v2`
reads the candidate (and `entity_type=branch` reads its branch counterpart);
the default `version=notebook` preserves existing calls.
For new runs, the Qwen worker reads project v2 facts and a separately versioned
prompt; older runs still use the notebook project result. Both paths retain the
notebook's strict JSON/string validator, input-hash cache, and per-project
failure isolation. The v2 prompt explicitly states that the status is a
relative cluster profile and the project history is reconstructed synthetic
data. A one-project smoke test of the quantized Ollama Qwen model succeeded on
this 8 GB host in 38.44 seconds and passed the notebook validator. The pinned
Transformers worker has not been run on this host, and no review from the smoke
test was saved to the database.

For continuous background processing, run `python -m app.jobs.worker` as a
separate process. It polls successful imports and processes each unprocessed
snapshot; HTTP requests never run a model. After an analytics run succeeds,
the default `QWEN_MODEL_REVISION` pins the official model commit
`989aa7980e4cf806f80c7fef2b1adb7bc71aa306` (see the
[official revision tree](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct/tree/989aa7980e4cf806f80c7fef2b1adb7bc71aa306)). Install the separate
`ai` optional dependencies, and run
`python -m app.jobs.worker --with-qwen` in a separate worker process. This command
extracts the notebook's Qwen facts, prompt, generation, and validation functions;
loads the model once; and writes only validated reviews to the database cache.
Per-project failure is recorded without changing the successful analytics run.
For a single local quantized smoke test, with Ollama already installed and its
`qwen2.5:1.5b-instruct` model available, run
`python -m app.ai.qwen_smoke RUN_ID PROJECT_CODE`. It applies the notebook JSON
validator to the v2 prompt, writes neither cache nor review rows, and does not
substitute the quantized Ollama model for the pinned Transformers worker model.

Worker deployment remains a manual operations step until Oracle production
mappings and the host runtime are verified. The ZIP
contains entirely synthetic data. Its project history is reconstructed from
the final project snapshot and must not be used as historical early-warning
validation evidence.

For a read-only comparison of health approaches, run
`python -m app.analytics.health_validation NOTEBOOK_PATH DATASET_ZIP` with the
optional analytics dependencies. It replays only notebook cells 1, 2, 10, and
12 in a temporary directory, then compares one-score K-Means, domain-profile
K-Means, worst-domain K-Means, and per-indicator decision counts. It also tries
three provisional threshold sets for displayed branch indicators. The command
reports silhouette, 80% subsample stability, cluster sizes, and adjusted Rand
agreement. Source project status is synthetic and is only a weak comparison,
not a verified ground truth. No candidate is automatically deployed.
