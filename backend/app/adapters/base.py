from abc import ABC, abstractmethod
from datetime import date, datetime
from typing import Iterable


class SourceAdapter(ABC):
    """Read-only source boundary. Implementations return source-shaped records."""
    source_system: str

    @abstractmethod
    def fetch_branches(self) -> Iterable[dict]: ...

    @abstractmethod
    def fetch_operational(self, since: datetime | None = None) -> Iterable[dict]: ...

    @abstractmethod
    def fetch_financial(self, since: datetime | None = None) -> Iterable[dict]: ...

    @abstractmethod
    def fetch_projects(self, since: datetime | None = None) -> Iterable[dict]: ...

    @abstractmethod
    def fetch_tickets(self, since: datetime | None = None) -> Iterable[dict]: ...
