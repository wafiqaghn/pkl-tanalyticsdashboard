# Backend quick start

```bash
cp .env.example .env
docker compose up -d postgres
python -m pip install -e '.[test]'
python -m app.db.migrate
python -m app.etl.run
uvicorn app.main:app --reload
pytest
```

PostgreSQL is published on host port `5433` (container port `5432`) to avoid
colliding with an existing local PostgreSQL service.

Open `http://localhost:8000/docs`. `DATA_SOURCE=synthetic` is the default. A
deterministic local Oracle source is also available with `DATA_SOURCE=oracle`;
follow `../docs/oracle-local-development.md` first, including setting local
Oracle passwords in `.env` before starting the service.
