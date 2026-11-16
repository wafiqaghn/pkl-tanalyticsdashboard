"""Grounded facts and prompt for the separate project indicator candidate."""
import json

REVIEW_VERSION = "qwen-project-indicators-v2"
SYSTEM_PROMPT = """Kamu adalah reviewer proyek telekomunikasi. Tulis review SATU proyek
berdasarkan hanya fakta dalam pesan pengguna. Status adalah profil cluster
relatif, bukan diagnosis absolut. Jika ada tanda anggaran atau tenggat,
sebutkan sebagai perhatian tanpa menebak penyebab. Data riwayat sintetis.
Jangan mengarang fakta, angka, penyebab, solusi teknis, pegawai, pelanggan,
atau klaim real-time. Jangan mengubah status. Jawab hanya satu objek JSON
dengan tiga string: positive, concern, conclusion. Masing-masing satu atau dua
kalimat bahasa Indonesia sederhana. Jangan menulis angka dalam ketiga string.
"""


def project_facts(row):
    def percent(value):
        return None if value is None else round(float(value) * 100, 1)

    dimensions = {
        name.removeprefix("indicator_state_"): value
        for name, value in row.items()
        if name.startswith("indicator_state_")
    }
    return {
        "project_id": row["project_code"],
        "status": row["status"],
        "status_meaning": row["status_meaning"],
        "budget_used_pct": percent(row.get("cost_used")),
        "progress_pct": percent(row.get("progress_used")),
        "schedule_elapsed_pct": percent(row.get("schedule_elapsed")),
        "budget_overrun_flag": bool(row["budget_overrun_flag"]),
        "overdue_incomplete_flag": bool(row["overdue_incomplete_flag"]),
        "missing_indicators": int(row["missing_indicators"]),
        "indicator_states": dimensions,
        "history_source": "synthetic_reconstructed",
    }


def build_messages(facts, feedback=None):
    positive = []
    if facts["progress_pct"] is not None:
        positive.append("Progres proyek tercatat pada snapshot sebelum cutoff.")
    if facts["budget_used_pct"] is not None:
        positive.append("Penggunaan anggaran tercatat pada snapshot sebelum cutoff.")
    if not positive:
        positive.append("Data proyek yang tersedia masih terbatas.")
    concern = []
    if facts["budget_overrun_flag"]:
        concern.append("Penggunaan anggaran telah melewati anggaran yang tercatat.")
    if facts["overdue_incomplete_flag"]:
        concern.append("Tenggat rencana telah terlewati sementara proyek belum selesai.")
    high = [key.replace("_", " ") for key, value in facts["indicator_states"].items() if value == "higher_relative_risk"]
    if high:
        concern.append("Risiko relatif lebih tinggi pada indikator: " + ", ".join(high) + ".")
    if not concern:
        concern.append("Tidak ada tanda anggaran atau tenggat yang terdeteksi; status tetap relatif terhadap proyek lain.")
    evidence = {"project_id": facts["project_id"], "status": facts["status"], "positive_facts": positive, "concern_facts": concern, "limitations": ["Riwayat proyek sintetis dan direkonstruksi.", "Status cluster bukan probabilitas kegagalan.", "Penyebab kondisi tidak tersedia."]}
    messages = [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": json.dumps(evidence, ensure_ascii=False)}]
    if feedback:
        messages.append({"role": "user", "content": "Jawaban sebelumnya tidak valid: " + str(feedback) + ". Ulangi hanya JSON yang sesuai."})
    return messages


def build_narrative(facts, review):
    def value(percent):
        return "belum tersedia" if percent is None else f"{percent}%"

    return (
        f"Proyek {facts['project_id']} termasuk profil relatif {facts['status']}. "
        f"Anggaran digunakan {value(facts['budget_used_pct'])}, progres {value(facts['progress_pct'])}, "
        f"waktu rencana berlalu {value(facts['schedule_elapsed_pct'])}. "
        f"Kelebihan: {review['positive']} Perhatian: {review['concern']} "
        f"Kesimpulan: {review['conclusion']}"
    )
