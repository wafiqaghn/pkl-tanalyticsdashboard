from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from .base import SourceAdapter

SEED = 42
START, END = date(2026, 1, 1), date(2026, 10, 31)
MAP_PROVINCES = (
    "Aceh",
    "Sumatera Utara",
    "Kalimantan Tengah",
    "Kalimantan Selatan",
    "Sulawesi Selatan",
    "Sulawesi Utara",
    "Papua Barat",
    "Maluku Utara",
    "Jawa Timur",
)
INDONESIAN_BRANCH_LOCATIONS = (
    ("Aceh", "Banda Aceh"), ("Aceh", "Lhokseumawe"), ("Aceh", "Meulaboh"),
    ("Sumatera Utara", "Medan"), ("Sumatera Utara", "Binjai"), ("Sumatera Utara", "Pematangsiantar"),
    ("Sumatera Barat", "Padang"), ("Sumatera Barat", "Bukittinggi"), ("Riau", "Pekanbaru"),
    ("Kepulauan Riau", "Batam"), ("Jambi", "Jambi"), ("Sumatera Selatan", "Palembang"),
    ("Bengkulu", "Bengkulu"), ("Lampung", "Bandar Lampung"), ("Kepulauan Bangka Belitung", "Pangkalpinang"),
    ("DKI Jakarta", "Jakarta Pusat"), ("Banten", "Tangerang"), ("Jawa Barat", "Bandung"),
    ("Jawa Barat", "Bekasi"), ("Jawa Barat", "Bogor"), ("Jawa Tengah", "Semarang"),
    ("Jawa Tengah", "Surakarta"), ("DI Yogyakarta", "Yogyakarta"), ("Jawa Timur", "Surabaya"),
    ("Jawa Timur", "Malang"), ("Jawa Timur", "Jember"), ("Bali", "Denpasar"),
    ("Nusa Tenggara Barat", "Mataram"), ("Nusa Tenggara Timur", "Kupang"),
    ("Kalimantan Barat", "Pontianak"), ("Kalimantan Tengah", "Palangka Raya"),
    ("Kalimantan Selatan", "Banjarmasin"), ("Kalimantan Timur", "Samarinda"),
    ("Kalimantan Timur", "Balikpapan"), ("Kalimantan Utara", "Tarakan"),
    ("Sulawesi Utara", "Manado"), ("Gorontalo", "Gorontalo"), ("Sulawesi Tengah", "Palu"),
    ("Sulawesi Barat", "Mamuju"), ("Sulawesi Selatan", "Makassar"), ("Sulawesi Selatan", "Parepare"),
    ("Sulawesi Tenggara", "Kendari"), ("Maluku", "Ambon"), ("Maluku Utara", "Ternate"),
    ("Papua Barat", "Manokwari"), ("Papua", "Jayapura"), ("Papua Selatan", "Merauke"),
    ("Papua Tengah", "Nabire"), ("Papua Pegunungan", "Wamena"), ("Papua Barat Daya", "Sorong"),
    ("DKI Jakarta", "Jakarta Selatan"), ("Jawa Barat", "Cirebon"), ("Jawa Tengah", "Tegal"),
    ("Jawa Timur", "Kediri"), ("Banten", "Serang"), ("Riau", "Dumai"),
    ("Sumatera Selatan", "Lubuklinggau"), ("Lampung", "Metro"), ("Kalimantan Barat", "Singkawang"),
    ("Kalimantan Selatan", "Banjarbaru"), ("Sulawesi Tengah", "Luwuk"), ("Maluku", "Tual"),
    ("Papua", "Timika"), ("Aceh", "Takengon"), ("Sumatera Utara", "Padangsidimpuan"),
)


class SyntheticSourceAdapter(SourceAdapter):
    """Deterministic, deliberately imperfect local data; no random source."""
    source_system = "synthetic"

    def fetch_branches(self):
        return [{"branch_id": f"BR-{i:03d}", "branch_code": f"BR-{i:03d}",
                 "branch_name": city,
                 "region": province,
                 "province": province,
                 "is_synthetic": True, "effective_from": START, "effective_to": None,
                 "source_record_id": f"branch-{i:03d}", "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)}
                for i, (province, city) in enumerate(INDONESIAN_BRANCH_LOCATIONS, start=1)]

    def fetch_operational(self, since=None):
        rows = []
        day = START
        while day <= END:
            for i in range(1, 66):
                # Missing observation and missing numeric fields are intentional edge cases.
                if (i == 3 and day == date(2026, 3, 15)) or (i == 64 and day.month == 8):
                    continue
                workload = 12 + (i * 7 + day.timetuple().tm_yday) % 55
                is_critical_branch = i == 7
                rows.append({"source_record_id": f"op-{i}-{day.isoformat()}", "branch_id": f"BR-{i:03d}", "business_date": day,
                    "register_count": workload, "pi_count": 0 if is_critical_branch else workload // 3, "provisioning_count": 0 if is_critical_branch else workload // 2,
                    "ps_count": workload // 4, "problem_count": workload if is_critical_branch else (workload // 11) + (3 if i == 52 else 0),
                    "technician_count": 0 if i == 65 and day == date(2026, 9, 30) else 4 + i % 8,
                    "completed_work": None if i == 63 and day == date(2026, 7, 1) else workload // 2,
                    "updated_at": datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)})
            day += timedelta(days=1)
        return rows

    def fetch_financial(self, since=None):
        rows = []
        for month in range(1, 11):
            days = (4, 11, 18, 25)
            for week, day_of_month in enumerate(days, start=1):
                d = date(2026, month, day_of_month)
                for i in range(1, 66):
                    revenue = Decimal(40_000_000 + i * 1_100_000 + month * 320_000) / len(days)
                    revenue += Decimal(week * ((i % 5) + 1) * 25_000)
                    if i == 65 and month == 9: revenue = Decimal(0)
                    cogs = revenue * (Decimal("0.55") + Decimal(i % 9) / 100)
                    if i == 2 and month == 9: cogs = revenue * Decimal("1.15")
                    material_take = revenue * Decimal(".08")
                    operational_share = Decimal(".55") + Decimal(week - 1) * Decimal(".035")
                    material_posting_share = Decimal(".50") + Decimal(week - 1) * Decimal(".05")
                    for kind, amount in (
                        ("revenue", revenue),
                        ("cogs", cogs),
                        ("cogs_operational", cogs * operational_share),
                        ("cogs_non_material", cogs * (1 - operational_share)),
                        ("material_take", material_take),
                        ("material_posting", material_take * material_posting_share),
                        ("material_intech", material_take * (1 - material_posting_share)),
                    ):
                        rows.append({"source_record_id": f"fin-{i}-{month}-{day_of_month}-{kind}", "branch_id": f"BR-{i:03d}", "business_date": d, "transaction_type": kind, "amount": amount, "updated_at": datetime(2026, 10, 1, tzinfo=timezone.utc)})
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
