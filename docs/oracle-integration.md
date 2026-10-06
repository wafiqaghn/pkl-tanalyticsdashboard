# Oracle integration

`OracleSourceAdapter` maps the local deterministic demo schema owned by
`APP_SOURCE`: `BRANCH`, `OPERATIONAL_DAILY`, `FINANCIAL_TRANSACTION`, `PROJECT`,
and `TICKET`. It uses only parameterized `SELECT` statements; no DML/DDL is
permitted. For a real source, obtain an approved mapping and replace the mapping
deliberately rather than assuming this demo schema represents production.

Obtain from IT/database owners: host, port, service name/SID, schema, read-only
account/VPN requirements, approved tables/views, keys, `updated_at`/watermark,
business date/timezone, numeric units/currency, status/SLA definitions, and
official branch master mapping. Local Docker details are in
`oracle-local-development.md`.
