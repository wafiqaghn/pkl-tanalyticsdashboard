from sqlalchemy import text
from .session import Base, engine
from ..models import entities  # noqa: F401
from .versions.analytics_20261105 import TABLES, upgrade

def migrate():
    database = engine()
    if database.dialect.name == "postgresql":
        with database.begin() as connection:
            for schema in ("raw", "master", "fact", "metric"): connection.execute(text(f"CREATE SCHEMA IF NOT EXISTS {schema}"))
    # Legacy tables keep their existing create_all bootstrap path. Analytics
    # has an explicit additive revision so a live database is not recreated.
    Base.metadata.create_all(database, tables=[table for table in Base.metadata.sorted_tables if table not in TABLES])
    with database.begin() as connection:
        upgrade(connection)

if __name__ == "__main__": migrate()
