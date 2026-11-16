"""Additive analytics tables; existing raw/master/fact tables are unchanged."""
from ...models.entities import AnalyticsArtifact, AnalyticsRun, ProjectReview, QwenCache

REVISION = "analytics_20261105"
TABLES = (AnalyticsRun.__table__, AnalyticsArtifact.__table__, ProjectReview.__table__, QwenCache.__table__)


def upgrade(connection):
    for table in TABLES:
        table.create(connection, checkfirst=True)
