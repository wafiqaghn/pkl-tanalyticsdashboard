# Data contract

This replaces the prior demo-only integration contract. Requests accept `period=YYYY-MM` (or `date=YYYY-MM-DD`) and optional `branch_id=BR-001`. A selected branch is validated against the master. API data is numeric and source-traceable; the frontend adapter owns display formatting only.

```json
{"meta":{"period":"2026-09","comparison_period":"2026-08","timezone":"Asia/Jakarta","source":"synthetic","demo":true,"freshness":"2026-10-02T00:00:00Z"},"data":{"gross_margin":{"value":31.4,"unit":"percent","availability":"available","source":"synthetic","import_id":"IMPORT-...","demo":true}}}
```

`{ "value": null, "availability": "missing" }` is distinct from `{ "value": 0, "availability": "available" }`. Errors use `{ "error": { "code", "message", "details" } }`.
