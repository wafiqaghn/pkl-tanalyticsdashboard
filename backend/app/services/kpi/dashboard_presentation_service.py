"""API-only presentation payload for the existing fixed dashboard UI."""

from datetime import datetime


MARKER_IDS = {
    "Aceh": "banda-aceh",
    "Sumatera Utara": "sumatera-utara",
    "Kalimantan Tengah": "kalimantan-tengah",
    "Kalimantan Selatan": "kalimantan-selatan",
    "Sulawesi Selatan": "sulawesi-selatan",
    "Sulawesi Utara": "sulawesi-utara",
    "Papua Barat": "papua-barat",
    "Maluku Utara": "maluku-utara",
    "Jawa Timur": "jawa-timur",
}
SCORE_BY_TONE = {"healthy": 95, "warning": 60, "critical": 20}


def _idr(value):
    if value is None:
        return "—"
    if abs(value) >= 1_000_000:
        return f"Rp {value / 1_000_000:,.1f} jt".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"Rp {value:,.0f}".replace(",", ".")


def _number(value, suffix=""):
    return "—" if value is None else f"{value:,.0f}".replace(",", ".") + suffix


def _tone(value, critical, warning, higher_is_worse=False):
    if value is None:
        return "unavailable"
    if higher_is_worse:
        return "critical" if value >= critical else "warning" if value >= warning else "healthy"
    return "critical" if value <= critical else "warning" if value <= warning else "healthy"


def _score(items):
    scores = [SCORE_BY_TONE[item["tone"]] for item in items if item["tone"] in SCORE_BY_TONE]
    if not scores:
        return None, "unavailable"
    score = round(sum(scores) / len(scores))
    return score, "critical" if score < 40 else "watch" if score < 70 else "healthy"


def _operational_card(branch):
    register = branch.get("register")
    provisioning_rate = branch.get("provisioning") / register if register else None
    pi_rate = branch.get("pi") / register if register else None
    problem_rate = branch.get("problems") / register if register else None
    items = [
        {"label": "Register", "value": _number(register), "tone": _tone(problem_rate, .15, .08, True)},
        {"label": "Provisioning", "value": _number(branch.get("provisioning")), "tone": _tone(provisioning_rate, .25, .40)},
        {"label": "PI", "value": _number(branch.get("pi")), "tone": _tone(pi_rate, .15, .25)},
        {"label": "Tech. Prod.", "value": _number(branch.get("productivity")), "tone": _tone(branch.get("productivity"), 50, 80)},
    ]
    for item in items:
        item["arrow"] = "↓" if item["tone"] == "critical" else "↑"
    score, status = _score(items)
    return {"id": f"operational-{branch['branch_id']}", "regionId": branch["branch_id"], "title": branch["branch_name"], "sectionTitle": "Risk Breakdown", "items": items, "score": score, "status": status, "summary": f"Data operasional {branch['branch_name']} untuk periode terpilih.", "explanationSource": "api"}


def _finance_card(branch):
    revenue, cogs = branch.get("revenue"), branch.get("cogs")
    gross_profit = revenue - cogs if revenue is not None and cogs is not None else None
    margin = gross_profit / revenue * 100 if gross_profit is not None and revenue else None
    cogs_ratio = cogs / revenue if cogs is not None and revenue else None
    items = [
        {"label": "Revenue", "value": _idr(revenue), "tone": "healthy" if revenue is not None else "unavailable"},
        {"label": "Gross Profit", "value": _idr(gross_profit), "tone": _tone(margin, 0, 20)},
        {"label": "COGS", "value": _idr(cogs), "tone": _tone(cogs_ratio, 1, .8, True)},
        {"label": "Pengambilan Material", "value": _idr(branch.get("material_take")), "tone": "healthy" if branch.get("material_take") is not None else "unavailable"},
    ]
    for item in items:
        item["arrow"] = "↓" if item["tone"] == "critical" else "↑"
    score, status = _score(items)
    return {"id": f"finance-{branch['branch_id']}", "regionId": branch["branch_id"], "title": branch["branch_name"], "sectionTitle": "Financial Breakdown", "items": items, "score": score, "status": status, "summary": f"Margin {_number(margin, '%')}; material take {_idr(branch.get('material_take'))}.", "explanationSource": "api"}


def dashboard_presentation(branches, trends):
    operational = sorted((_operational_card(branch) for branch in branches if branch.get("register") is not None), key=lambda item: item["score"] if item["score"] is not None else 101)
    finance = sorted((_finance_card(branch) for branch in branches if branch.get("revenue") is not None), key=lambda item: item["score"] if item["score"] is not None else 101)
    branch_by_id = {branch["branch_id"]: branch for branch in branches}
    provinces = {}
    for card in operational:
        province = branch_by_id[card["regionId"]].get("province")
        marker_id = MARKER_IDS.get(province) or (province or "").lower().replace(" ", "-")
        if marker_id and (marker_id not in provinces or card["score"] < provinces[marker_id]["score"]):
            provinces[marker_id] = {"id": marker_id, "name": province, "status": card["status"], "score": card["score"]}
    weeks = [f"Minggu {index}" for index in range(1, 5)]
    revenue = sum(branch["revenue"] for branch in branches) if branches and all(branch.get("revenue") is not None for branch in branches) else None
    cogs = sum(branch["cogs"] for branch in branches) if branches and all(branch.get("cogs") is not None for branch in branches) else None
    gross_profit = revenue - cogs if revenue is not None and cogs is not None else None
    categories = trends["categories"]
    chart_variants = []
    for key, label in (("cogs_operational", "Operasional"), ("cogs_non_material", "Non-Material")):
        points = categories[key]
        chart_variants.append({"label": label, "value": _idr(next((value for value in reversed(points) if value is not None), None)), "points": points, "availability": "available" if any(value is not None for value in points) else "missing", "color": "#77e8f5"})
    chart = {"key": "trend-cogs", "title": "Trend COGS", "chart": {"weeks": weeks, "variants": chart_variants}}
    material_rows = (
        ("material_take", "pengambilan-nilai-material", "Pengambilan Nilai Material", "#f6c445"),
        ("material_posting", "posting-material", "Nilai Posting Material", "#9a8cff"),
        ("material_intech", "material-intech", "Nilai Material Intech", "#44eb79"),
    )
    materials = [{"key": key, "title": title, "value": _idr(next((value for value in reversed(categories[source]) if value is not None), None)), "color": color, "points": categories[source], "emphasis": source == "material_take", "availability": "available" if any(value is not None for value in categories[source]) else "missing", "comparisons": []} for source, key, title, color in material_rows]
    material = {"key": "material", "title": "Nilai Material", "materials": materials, "chartSeries": materials, "weeks": weeks}
    alerts = [{"id": card["id"], "regionId": card["regionId"], "city": card["title"], "register": card["items"][0]["value"], "provisioning": card["items"][1]["value"], "pi": card["items"][2]["value"], "productivity": card["items"][3]["value"], "score": card["score"], "status": card["status"], "summary": card["summary"], "explanationSource": "api"} for card in operational if card["status"] in ("critical", "watch")]
    return {"finance": [{"key": "revenue", "title": "Revenue", "value": _idr(revenue), "delta": "", "label": "Periode terpilih"}, {"key": "gross-profit", "title": "Gross Profit", "value": _idr(gross_profit), "delta": "", "label": "Periode terpilih"}, {"key": "cogs", "title": "COGS", "value": _idr(cogs), "delta": "", "label": "Periode terpilih"}, chart, material], "regions": list(provinces.values()), "operationalCards": operational, "financeCards": finance, "alerts": alerts}
