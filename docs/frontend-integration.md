# Frontend integration

The active UI contract is preserved by a frontend adapter: API numeric values become the existing `{label,value,badge,foot,metric,color}` and grid/card shapes. Components must not parse formatted strings into facts or recompute backend KPI formulas. `VITE_DATA_MODE=api` selects API mode; demo remains explicit for visual development only and is visibly labelled.

API states are loading, success, empty, error, and retry. A newly selected period must not show data from an earlier period under the new label. Branch selector/search must query `GET /api/v1/branches` and pass stable `branch_id`; synthetic region/province labels are marked demo metadata.
