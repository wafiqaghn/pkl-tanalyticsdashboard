"""Read-only adapter for the approved synthetic notebook dataset ZIP."""
import csv
import io
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from zipfile import ZipFile

from .base import SourceAdapter
from ..analytics.notebook_runner import SOURCE_GROUPS, verify_archive


class ZipDatasetAdapter(SourceAdapter):
    source_system = "notebook_dataset"

    def __init__(self, path):
        verify_archive(path)
        self.path = path

    def _rows(self, filename, group="original"):
        with ZipFile(self.path) as archive:
            with archive.open(f"{SOURCE_GROUPS[group]}/{filename}") as stream:
                yield from csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))

    def fetch_branches(self):
        for row in self._rows("branch.csv"):
            row.update(is_synthetic=True, effective_from=date.fromisoformat(row["effective_from"]), effective_to=None)
            yield row

    def fetch_operational(self, since=None):
        for row in self._rows("operational_daily.csv"):
            row.update(source_record_id=f"op:{row['branch_id']}:{row['business_date']}", business_date=date.fromisoformat(row["business_date"]))
            for key in ("register_count", "pi_count", "provisioning_count", "ps_count", "problem_count", "technician_count", "completed_work"):
                row[key] = int(row[key]) if row[key] else None
            yield row

    def fetch_financial(self, since=None):
        for row in self._rows("financial_transaction.csv"):
            row.update(source_record_id=f"fin:{row['branch_id']}:{row['business_date']}:{row['transaction_type']}", business_date=date.fromisoformat(row["business_date"]), amount=Decimal(row["amount"]) if row["amount"] else None)
            yield row

    def fetch_dashboard_financial_supplements(self):
        """Deterministic synthetic chart detail, kept outside notebook input rows.

        The source ZIP has only total COGS and material take. These allocations
        are illustrative dashboard data, not independent business observations.
        """
        for row in self._rows("financial_transaction.csv"):
            kind = row["transaction_type"]
            if kind not in ("cogs", "material_take") or not row["amount"]:
                continue
            amount = Decimal(row["amount"])
            branch = row["branch_id"]
            business_date = date.fromisoformat(row["business_date"])
            # Stable branch/month variation creates non-flat weekly charts.
            slot = (int(branch.rsplit("-", 1)[1]) + business_date.month + business_date.day // 7) % 5
            share = Decimal(55 + slot * 5) / Decimal(100)
            categories = ("cogs_operational", "cogs_non_material") if kind == "cogs" else ("material_posting", "material_intech")
            first = (amount * share).quantize(Decimal("0.01"))
            for category, value in zip(categories, (first, amount - first)):
                yield {
                    "source_record_id": f"derived:{branch}:{business_date}:{category}",
                    "branch_id": branch,
                    "business_date": business_date,
                    "transaction_type": category,
                    "amount": value,
                    "derivation": f"synthetic_allocation_v1:{kind}:{share}",
                }

    def fetch_dashboard_targets(self):
        """Versioned planning targets, derived only from the previous month.

        These are synthetic goals for display, never actuals or model inputs.
        """
        observed = defaultdict(lambda: Decimal(0))
        for row in self._rows("operational_daily.csv"):
            month = row["business_date"][:7]
            for metric, column in (("register", "register_count"), ("pi", "pi_count"), ("provisioning", "provisioning_count"), ("ps", "ps_count")):
                if row[column]:
                    observed[(row["branch_id"], month, metric)] += Decimal(row[column])
        for row in self._rows("financial_transaction.csv"):
            if row["transaction_type"] == "revenue" and row["amount"]:
                observed[(row["branch_id"], row["business_date"][:7], "revenue")] += Decimal(row["amount"])
        months = sorted({month for _, month, _ in observed})
        if not months:
            return
        last_year, last_month = map(int, months[-1].split("-"))
        next_month = (date(last_year, last_month, 28) + timedelta(days=4)).replace(day=1).strftime("%Y-%m")
        following = months[1:] + [next_month]
        for prior_month, target_month in zip(months, following):
            for (branch, month, metric), value in sorted(observed.items()):
                if month != prior_month:
                    continue
                target = (value * Decimal("1.05")).quantize(Decimal("0.01"))
                yield {
                    "source_record_id": f"target:{branch}:{target_month}:{metric}",
                    "branch_id": branch,
                    "month": target_month,
                    "metric": metric,
                    "value": str(target),
                    "basis_month": prior_month,
                    "method": "synthetic_previous_month_plus_5pct_v1",
                }

    def fetch_projects(self, since=None):
        for row in self._rows("project.csv"):
            row["source_record_id"] = f"project:{row['project_code']}"
            for key in ("budget_amount", "actual_amount", "progress_pct"):
                row[key] = Decimal(row[key]) if row[key] else None
            for key in ("start_date", "planned_end_date", "actual_end_date"):
                row[key] = date.fromisoformat(row[key]) if row[key] else None
            yield row

    def fetch_tickets(self, since=None):
        for row in self._rows("ticket.csv"):
            row["source_record_id"] = f"ticket:{row['ticket_code']}"
            for key in ("opened_at", "closed_at"):
                row[key] = datetime.fromisoformat(row[key]) if row[key] else None
            row["sla_minutes"] = int(row["sla_minutes"]) if row["sla_minutes"] else None
            yield row

    def fetch_extensions(self):
        for filename, entity, key_columns in (
            ("synthetic_ticket_severity.csv", "ticket_severity", ("ticket_code",)),
            ("synthetic_project_weekly_history.csv", "project_weekly_history", ("project_code", "as_of")),
        ):
            for row in self._rows(filename, "extension"):
                yield entity, ":".join(row[key] for key in key_columns), row
