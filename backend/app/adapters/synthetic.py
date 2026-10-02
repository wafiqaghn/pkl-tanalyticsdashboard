from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from .base import SourceAdapter

SEED = 42
START, END = date(2026, 1, 1), date(2026, 9, 30)


class SyntheticSourceAdapter(SourceAdapter):
    """Deterministic, deliberately imperfect local data; no random source."""
    source_system = "synthetic"

    def fetch_branches(self):
        return [{"branch_id": f"BR-{i:03d}", "branch_code": f"BR-{i:03d}",
                 "branch_name": f"Synthetic Branch {i:03d}",
                 "region": f"Synthetic Region {(i - 1) // 13 + 1}",
                 "province": f"Synthetic Province {(i - 1) % 13 + 1}",
                 "is_synthetic": True, "effective_from": START, "effective_to": None,
                 "source_record_id": f"branch-{i:03d}", "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)}
                for i in range(1, 66)]

    def fetch_operational(self, since=None):
        rows = []
        day = START
        while day <= END:
            for i in range(1, 66):
                # Missing observation and missing numeric fields are intentional edge cases.
                if (i == 3 and day == date(2026, 3, 15)) or (i == 64 and day.month == 8):
                    continue
                workload = 12 + (i * 7 + day.timetuple().tm_yday) % 55
                rows.append({"source_record_id": f"op-{i}-{day.isoformat()}", "branch_id": f"BR-{i:03d}", "business_date": day,
                    "register_count": workload, "pi_count": workload // 3, "provisioning_count": workload // 2,
                    "ps_count": workload // 4, "problem_count": (workload // 11) + (3 if i in (7, 52) else 0),
                    "technician_count": 0 if i == 65 and day == date(2026, 9, 30) else 4 + i % 8,
                    "completed_work": None if i == 63 and day == date(2026, 7, 1) else workload // 2,
                    "updated_at": datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)})
            day += timedelta(days=1)
        return rows

    def fetch_financial(self, since=None):
        rows = []
        for month in range(1, 10):
            d = date(2026, month, 28)
            for i in range(1, 66):
                revenue = Decimal(40_000_000 + i * 1_100_000 + month * 320_000)
                if i == 65 and month == 9: revenue = Decimal(0)
                cogs = revenue * (Decimal("0.55") + Decimal(i % 9) / 100)
                if i == 2 and month == 9: cogs = revenue * Decimal("1.15")
                for kind, amount in (("revenue", revenue), ("cogs", cogs), ("material_take", revenue * Decimal(".08"))):
                    rows.append({"source_record_id": f"fin-{i}-{month}-{kind}", "branch_id": f"BR-{i:03d}", "business_date": d, "transaction_type": kind, "amount": amount, "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)})
        return rows

    def fetch_projects(self, since=None):
        statuses = ["critical", "watchlist", "healthy"]
        return [{"source_record_id": f"project-{i}", "project_code": f"SYN-P-{i:03d}", "project_name": f"Synthetic Project {i:03d}", "branch_id": f"BR-{(i % 65) + 1:03d}", "status": statuses[i % 3], "budget_amount": Decimal(100_000_000 + i * 1_000_000), "actual_amount": Decimal(70_000_000 + i * 900_000), "progress_pct": Decimal(10 + i % 90), "start_date": date(2026, 1 + i % 3, 1), "planned_end_date": date(2026, 6 + i % 3, 15), "actual_end_date": None if i % 5 == 0 else date(2026, 6 + i % 3, 20 if i % 4 == 0 else 10), "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)} for i in range(1, 91)]

    def fetch_tickets(self, since=None):
        base = datetime(2026, 9, 1, 0, tzinfo=timezone.utc)
        rows=[]
        for i in range(1, 131):
            opened=base + timedelta(hours=i * 5)
            rows.append({"source_record_id": f"ticket-{i}", "ticket_code": f"SYN-T-{i:03d}", "branch_id": f"BR-{(i % 65) + 1:03d}", "opened_at": opened, "sla_minutes": None if i % 17 == 0 else 240, "closed_at": None if i % 6 == 0 else opened + timedelta(hours=2 if i % 5 else 9), "status": "open" if i % 6 == 0 else "closed", "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)})
        return rows
