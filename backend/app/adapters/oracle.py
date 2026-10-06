"""Read-only mapping from the local Oracle source schema to ETL records."""
import re
from datetime import date

import oracledb

from .base import SourceAdapter
from ..core.config import get_settings


class OracleSourceAdapter(SourceAdapter):
    """Uses parameterized SELECT statements only; it never mutates Oracle."""
    source_system = "oracle"

    def __init__(self):
        self.settings = get_settings()
        if not all((self.settings.oracle_user, self.settings.oracle_password, self.dsn)):
            raise RuntimeError("Oracle credentials and host/service configuration are required when DATA_SOURCE=oracle")
        self.schema = self._identifier(self.settings.oracle_schema or self.settings.oracle_user)

    @property
    def dsn(self):
        if self.settings.oracle_dsn:
            return self.settings.oracle_dsn
        if self.settings.oracle_host:
            return oracledb.makedsn(self.settings.oracle_host, self.settings.oracle_port, service_name=self.settings.oracle_service_name)
        return None

    @staticmethod
    def _identifier(value):
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_$#]{0,29}", value or ""):
            raise ValueError("ORACLE_SCHEMA must be a simple Oracle identifier")
        return value.upper()

    def _select(self, table, columns, since=None):
        sql = f"SELECT {columns} FROM {self.schema}.{table}"
        params = {}
        if since is not None:
            sql += " WHERE UPDATED_AT >= :since"
            params["since"] = since
        sql += " ORDER BY SOURCE_RECORD_ID" if table != "BRANCH" else " ORDER BY BRANCH_ID"
        connection = oracledb.connect(user=self.settings.oracle_user, password=self.settings.oracle_password, dsn=self.dsn)
        try:
            with connection.cursor() as cursor:
                cursor.execute(sql, params)
                names = [column[0].lower() for column in cursor.description]
                return [dict(zip(names, row)) for row in cursor]
        finally:
            connection.close()

    def fetch_branches(self):
        rows = self._select("BRANCH", "BRANCH_ID, BRANCH_CODE, BRANCH_NAME, REGION, PROVINCE, IS_ACTIVE")
        for row in rows:
            row.update(is_synthetic=True, effective_from=date(2026, 1, 1), effective_to=None,
                       source_record_id=f"branch-{row['branch_id'].lower()}")
        return rows

    def fetch_operational(self, since=None):
        return self._select("OPERATIONAL_DAILY", "SOURCE_RECORD_ID, BRANCH_ID, BUSINESS_DATE, REGISTER_COUNT, PI_COUNT, PROVISIONING_COUNT, PS_COUNT, PROBLEM_COUNT, TECHNICIAN_COUNT, COMPLETED_WORK, UPDATED_AT", since)

    def fetch_financial(self, since=None):
        rows = self._select("FINANCIAL_TRANSACTION", "SOURCE_RECORD_ID, BRANCH_ID, BUSINESS_DATE, TRANSACTION_TYPE, AMOUNT, UPDATED_AT", since)
        for row in rows:
            row["transaction_type"] = row["transaction_type"].lower()
        return rows

    def fetch_projects(self, since=None):
        return self._select("PROJECT", "SOURCE_RECORD_ID, BRANCH_ID, PROJECT_CODE, PROJECT_NAME, BUDGET_AMOUNT, ACTUAL_AMOUNT, PROGRESS_PCT, STATUS, START_DATE, PLANNED_END_DATE, ACTUAL_END_DATE, UPDATED_AT", since)

    def fetch_tickets(self, since=None):
        return self._select("TICKET", "SOURCE_RECORD_ID, BRANCH_ID, TICKET_CODE, OPENED_AT, CLOSED_AT, SLA_MINUTES, STATUS, UPDATED_AT", since)
