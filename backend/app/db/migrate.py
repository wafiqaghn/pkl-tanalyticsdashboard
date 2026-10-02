from sqlalchemy import text
from .session import Base, engine
from ..models import entities  # noqa: F401

def migrate():
    database = engine()
    if database.dialect.name == "postgresql":
        with database.begin() as connection:
            for schema in ("raw", "master", "fact", "metric"): connection.execute(text(f"CREATE SCHEMA IF NOT EXISTS {schema}"))
    Base.metadata.create_all(database)

if __name__ == "__main__": migrate()
