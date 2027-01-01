#!/usr/bin/env python3
"""Download all PDFs for one subject slug from manifest.json into pdfs/<slug>/."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "public" / "data" / "manifest.json"
PDFS_DIR = ROOT / "pdfs"


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python scripts/download_subject.py <subject-slug>")
        sys.exit(1)

    slug = sys.argv[1]
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    subj = next((s for s in manifest["subjects"] if s["slug"] == slug), None)
    if not subj:
        available = ", ".join(s["slug"] for s in manifest["subjects"])
        print(f"Unknown subject slug '{slug}'. Available: {available}")
        sys.exit(1)

    out_dir = PDFS_DIR / slug
    out_dir.mkdir(parents=True, exist_ok=True)

    for lec in subj["lectures"]:
        dest = out_dir / f"{lec['code']}.pdf"
        if dest.exists() and dest.stat().st_size > 1024:
            print(f"[skip] {dest.name} already exists ({dest.stat().st_size} bytes)")
            continue
        print(f"[download] {subj['name']} {lec['code']} ({lec['sizeMB']} MB) -> {dest.name}")
        res = subprocess.run(
            ["gdrive", "readonly", "download", lec["driveId"], "--out", str(dest)],
            check=False,
        )
        if res.returncode != 0:
            print(f"[error] Failed downloading {lec['originalFilename']} (exit {res.returncode})")
            sys.exit(res.returncode)

    print(f"Done! Downloaded {subj['lectureCount']} PDFs into {out_dir}")


if __name__ == "__main__":
    main()
