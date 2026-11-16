"""Reproduce the approved notebook cells from the immutable source artifact.

This is a background worker entrypoint, never an HTTP request handler. The
notebook and ZIP are read-only; their generated files live in a temporary dir.
"""
import hashlib
import base64
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path
from zipfile import ZipFile


CELLS = (1, 2, 4, 6, 8, 10, 12)
SOURCE_GROUPS = {
    "original": "01_original_synthetic_csv",
    "extension": "02_generated_synthetic_extension",
}
EXPECTED_FILES = {
    "original": ("branch.csv", "operational_daily.csv", "financial_transaction.csv", "project.csv", "ticket.csv"),
    "extension": ("synthetic_ticket_severity.csv", "synthetic_project_weekly_history.csv"),
}


def source_fingerprint(archive_path):
    """Hash exact bytes used by the notebook, including the notebook itself upstream."""
    digest = hashlib.sha256()
    with ZipFile(archive_path) as archive:
        for group, files in EXPECTED_FILES.items():
            for name in files:
                member = f"{SOURCE_GROUPS[group]}/{name}"
                data = archive.read(member)
                digest.update(member.encode())
                digest.update(hashlib.sha256(data).digest())
    return digest.hexdigest()


def verify_archive(archive_path):
    with ZipFile(archive_path) as archive:
        manifest = json.loads(archive.read("DATASET_MANIFEST.json"))
        for group_key, folder in (("source_files", SOURCE_GROUPS["original"]), ("generated_extensions", SOURCE_GROUPS["extension"])):
            for entry in manifest[group_key]:
                actual = hashlib.sha256(archive.read(f"{folder}/{entry['filename']}")).hexdigest()
                if actual != entry["sha256"]:
                    raise ValueError(f"ZIP checksum mismatch: {entry['filename']}")


@contextmanager
def _working_directory(path):
    previous = Path.cwd()
    os.chdir(path)
    try:
        yield
    finally:
        os.chdir(previous)


def run_notebook_cells(notebook_path, archive_path=None, source_frames=None, dataset_sha256=None):
    """Execute the exact modeling cells; return output CSV rows and metadata.

    The original notebook omits read_source_csv, so only that IO helper is
    supplied here. No model formula, parameter, or output code is rewritten.
    """
    if archive_path:
        verify_archive(archive_path)
    if not archive_path and source_frames is None:
        raise ValueError("A ZIP or imported PostgreSQL snapshot is required")
    notebook_bytes = Path(notebook_path).read_bytes()
    notebook = json.loads(notebook_bytes)
    if len(notebook["cells"]) != 20:
        raise ValueError("Unexpected notebook revision; review cell selection")
    import pandas as pd
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.show = lambda *args, **kwargs: plt.close("all")
    archive = ZipFile(archive_path) if archive_path else None

    def read_source_csv(filename, group, parse_dates=None):
        if source_frames is not None:
            frame = source_frames[(group, filename)].copy()
            for column in parse_dates or ():
                frame[column] = pd.to_datetime(frame[column].replace({"None": None, "": None}))
            return frame
        member = f"{SOURCE_GROUPS[group]}/{filename}"
        with archive.open(member) as source:
            return pd.read_csv(source, parse_dates=parse_dates)

    namespace = {"read_source_csv": read_source_csv, "__name__": "__analytics_notebook__"}
    try:
        with tempfile.TemporaryDirectory(prefix="dashboard-analytics-") as temporary:
            with _working_directory(temporary):
                for index in CELLS:
                    source = "".join(notebook["cells"][index]["source"])
                    exec(compile(source, f"notebook:cell:{index}", "exec"), namespace)
                output = {}
                for path in Path("output").rglob("*.csv"):
                    frame = pd.read_csv(path, encoding="utf-8-sig")
                    output[str(path.relative_to("output"))] = frame.astype(object).where(pd.notna(frame), None).to_dict("records")
                for path in Path("output/health_clustered").glob("*_model.joblib"):
                    output[str(path.relative_to("output"))] = [{"binary_base64": base64.b64encode(path.read_bytes()).decode("ascii"), "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}]
                return {
                    "notebook_sha256": hashlib.sha256(notebook_bytes).hexdigest(),
                    "dataset_sha256": dataset_sha256 or source_fingerprint(archive_path),
                    "outputs": output,
                }
    finally:
        if archive:
            archive.close()
