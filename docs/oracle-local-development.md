# Dummy Oracle local development

This repository can run a local, deterministic **demo** Oracle source database.
It is for development and ETL testing only; its branch names, regions and provinces
are explicitly synthetic and are not company data.

## Architecture

```text
Oracle (APP_SOURCE/FREEPDB1) -> Python ETL -> PostgreSQL analytics -> FastAPI -> React
```

`DATA_SOURCE=synthetic` keeps using `SyntheticSourceAdapter`. Set
`DATA_SOURCE=oracle` to use the read-only `OracleSourceAdapter` instead.

## Setup

From `backend/`:

```bash
cp .env.example .env
# Edit both local passwords before the first Oracle startup.
docker compose up -d --build
docker compose logs -f oracle
```

The first Oracle initialization can take several minutes, especially while its
image is being pulled. Wait for the `oracle` healthcheck to report healthy
before running an Oracle ETL. The backend can still run in synthetic mode while
Oracle initializes. The image uses a persistent `oracle-data` volume. SQL files in
`oracle/init/` run only when that volume is first initialized, in numeric order.

## Environment

Inside Docker the backend uses `ORACLE_HOST=oracle`; it must not use `localhost`.
The local default service is `FREEPDB1`, and the ETL account is `APP_SOURCE`.
`ORACLE_ADMIN_PASSWORD` belongs only to Oracle `SYS`/`SYSTEM` initialization;
the ETL never uses it.

## DBeaver

Create an Oracle connection with:

```text
Host: localhost
Port: 1521
Service name: FREEPDB1
Username: APP_SOURCE
Password: value of ORACLE_PASSWORD in backend/.env
```

Connection path: `DBeaver -> localhost:1521 -> Oracle Docker -> FREEPDB1 -> APP_SOURCE`.

After the service is healthy, run:

```sql
SELECT COUNT(*) FROM BRANCH;
SELECT COUNT(*) FROM OPERATIONAL_DAILY;
SELECT COUNT(*) FROM FINANCIAL_TRANSACTION;
SELECT COUNT(*) FROM PROJECT;
SELECT COUNT(*) FROM TICKET;

SELECT * FROM BRANCH FETCH FIRST 10 ROWS ONLY;
```

## ETL and validation

Set `DATA_SOURCE=oracle` in `backend/.env`, then recreate the backend so Compose
reads it:

```bash
docker compose up -d --build backend
docker compose exec backend python -m app.etl.run
docker compose exec backend python -m app.etl.run
```

The first and second ETL runs produce different `ImportRun` IDs but must keep the
same fact counts because `source_system + source_record_id` is unique. The ETL
flushes its `ImportRun` parent before inserting raw/fact children.

To test backend-to-Oracle directly, this query is equivalent to the adapter's
branch check:

```bash
docker compose exec backend python -c "from app.adapters.oracle import OracleSourceAdapter; print(len(OracleSourceAdapter().fetch_branches()))"
```

## Reset warning

Use the following only when deliberately recreating the local Oracle seed data:

```bash
docker compose down -v
docker compose up -d --build
```

`docker compose down -v` permanently removes local Docker volumes, including the
Oracle and PostgreSQL databases. It is never required for a normal restart.

## Troubleshooting

- `ORA-12514` or connection refused: wait for `docker compose ps` to show Oracle
  as healthy, then inspect `docker compose logs oracle`.
- Backend connection fails: confirm `ORACLE_HOST=oracle` inside Compose and
  `ORACLE_SERVICE_NAME=FREEPDB1`.
- DBeaver fails: use host `localhost`, not Docker service name `oracle`.
- Seed changes do not appear: initialization files only run for a new volume;
  reset only if deleting local databases is acceptable.
