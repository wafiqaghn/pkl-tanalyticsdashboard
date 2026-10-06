from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from ..core.config import get_settings


class Base(DeclarativeBase): pass


def engine():
    return create_engine(get_settings().database_url, future=True)


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine())


def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()
