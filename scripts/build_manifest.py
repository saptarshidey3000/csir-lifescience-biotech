#!/usr/bin/env python3
"""Build public/data/manifest.json from scripts/drive_files.json.

Groups all 219 PDFs under the exact 13 subject names present in the Drive
filenames, sorted strictly by lecture number (01..NN), preserving exact
Drive file IDs, original filenames, and direct view/download URLs.

Also preserves any previously populated lecture metadata (topic title,
youtubeUrl, hasNotes, hasMindmap, hasInfographic, focusTip, durationMin)
when re-run!
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_PATH = ROOT / "scripts" / "drive_files.json"
OUT_PATH = ROOT / "public" / "data" / "manifest.json"
CHAPTERS_DIR = ROOT / "public" / "data" / "chapters"

# Exact ordering mapped to the 4 study phases from our master plan
SUBJECT_META = [
    ("Biochemistry", "biochemistry", "Phase 1 · Foundations", "Unit 1 · Biomolecules, enzymes, metabolism & energetics"),
    ("Cell Biology", "cell-biology", "Phase 1 · Foundations", "Unit 2 · Membranes, organelles, cytoskeleton & cell cycle"),
    ("Molecular Biology", "molecular-biology", "Phase 1 · Foundations", "Unit 3 · Replication, transcription, translation & gene regulation"),
    ("Cell Communication and Signalling", "cell-communication-and-signalling", "Phase 2 · Core Biology", "Unit 4 · Host-pathogen, receptors, cascades & cancer biology"),
    ("Inheritance Biology", "inheritance-biology", "Phase 2 · Core Biology", "Unit 8 · Mendelian genetics, mapping, pedigrees & mutations"),
    ("Development Biology", "development-biology", "Phase 2 · Core Biology", "Unit 5 · Gametogenesis, axis formation & animal organogenesis"),
    ("Plant Developmental Biology", "plant-developmental-biology", "Phase 2 · Core Biology", "Unit 5 · Embryogenesis, SAM/RAM, ABC model & flowering"),
    ("Plant Physiology", "plant-physiology", "Phase 3 · Systems & Ecology", "Unit 6 · Photosynthesis, hormones, transport & photobiology"),
    ("Animal Physiology", "animal-physiology", "Phase 3 · Systems & Ecology", "Unit 7 · Neural, cardiac, renal, endocrine & respiratory systems"),
    ("Diversity of Life Forms", "diversity-of-life-forms", "Phase 3 · Systems & Ecology", "Unit 9 · Taxonomy, classification & comparative organization"),
    ("Ecology", "ecology", "Phase 3 · Systems & Ecology", "Unit 10 · Population, community, ecosystems & conservation"),
    ("Evolution", "evolution", "Phase 3 · Systems & Ecology", "Unit 11 · Speciation, phylogenetics & molecular evolution"),
    ("Methods in Biology", "methods-in-biology", "Phase 4 · Techniques & LS-BT", "Unit 13 · Molecular, immunochemical, biophysical & microscopy tools"),
]

SUBJECT_LOOKUP = {name: (slug, phase, subtitle) for name, slug, phase, subtitle in SUBJECT_META}
NAME_RE = re.compile(r"^_?(.+?)\s+(\d+)\s*_?\s*Class\s+Notes.*$", re.IGNORECASE)


def format_size_mb(size_bytes: int) -> float:
    return round(size_bytes / (1024 * 1024), 2)


def main() -> None:
    raw_text = RAW_PATH.read_text(encoding="utf-8-sig")
    items = json.loads(raw_text)

    # Preserve existing enriched fields if manifest already exists
    existing_lectures: dict[str, dict] = {}
    existing_playlists: dict[str, str] = {}
    if OUT_PATH.exists():
        try:
            old = json.loads(OUT_PATH.read_text(encoding="utf-8"))
            for subj in old.get("subjects", []):
                if subj.get("playlistUrl"):
                    existing_playlists[subj["name"]] = subj["playlistUrl"]
                for lec in subj.get("lectures", []):
                    existing_lectures[lec["driveId"]] = lec
        except Exception:
            pass

    grouped: dict[str, list[dict]] = {name: [] for name, *_ in SUBJECT_META}
    unmatched: list[str] = []

    for item in items:
        orig_name = item["name"]
        m = NAME_RE.match(orig_name.strip())
        if not m:
            unmatched.append(orig_name)
            continue
        subj_name = re.sub(r"\s+", " ", m.group(1)).strip()
        lec_num = int(m.group(2))
        if subj_name not in grouped:
            unmatched.append(orig_name)
            continue

        slug = SUBJECT_LOOKUP[subj_name][0]
        drive_id = item["id"]
        size_bytes = int(item.get("size", 0))
        chapter_file = CHAPTERS_DIR / slug / f"{lec_num:02d}.json"
        has_content = chapter_file.exists()

        old_lec = existing_lectures.get(drive_id, {})
        lec_entry = {
            "id": f"{slug}-{lec_num:02d}",
            "number": lec_num,
            "code": f"{lec_num:02d}",
            "title": old_lec.get("title") or f"{subj_name} — Lecture {lec_num:02d}",
            "topicSummary": old_lec.get("topicSummary", ""),
            "originalFilename": orig_name,
            "driveId": drive_id,
            "driveViewUrl": f"https://drive.google.com/file/d/{drive_id}/view",
            "driveDownloadUrl": f"https://drive.google.com/uc?export=download&id={drive_id}",
            "sizeMB": format_size_mb(size_bytes),
            "modifiedTime": item.get("modifiedTime", ""),
            "estMinutes": old_lec.get("estMinutes", 90),
            "focusTip": old_lec.get("focusTip", ""),
            "youtubeUrl": old_lec.get("youtubeUrl", ""),
            "youtubeTitle": old_lec.get("youtubeTitle", ""),
            "hasStudioContent": has_content,
            "hasNotes": has_content,
            "hasMindmap": has_content,
            "hasInfographic": has_content,
            "chapterPath": f"./data/chapters/{slug}/{lec_num:02d}.json" if has_content else None,
        }
        grouped[subj_name].append(lec_entry)

    if unmatched:
        raise RuntimeError(f"Unmatched filenames ({len(unmatched)}): {unmatched[:10]}")

    subjects_out = []
    total_lectures = 0
    total_bytes = 0
    for name, slug, phase, subtitle in SUBJECT_META:
        lecs = sorted(grouped[name], key=lambda x: x["number"])
        total_lectures += len(lecs)
        subj_mb = round(sum(l["sizeMB"] for l in lecs), 1)
        total_bytes += subj_mb
        subjects_out.append({
            "name": name,
            "slug": slug,
            "phase": phase,
            "subtitle": subtitle,
            "lectureCount": len(lecs),
            "totalSizeMB": subj_mb,
            "playlistUrl": existing_playlists.get(name, ""),
            "lectures": lecs,
        })

    manifest = {
        "schemaVersion": 1,
        "portalTitle": "CSIR UGC NET · LS-BT Study Portal",
        "eyebrow": "JOINT CSIR UGC NET · LIFE SCIENCES & BIOTECHNOLOGY",
        "driveFolderUrl": "https://drive.google.com/drive/folders/15fmSpPF1wMXS1EsslHmD2waz9lJBQxDd",
        "examDate": "2027-06-20",
        "totalSubjects": len(subjects_out),
        "totalLectures": total_lectures,
        "totalSizeMB": round(total_bytes, 1),
        "phases": [
            "Phase 1 · Foundations",
            "Phase 2 · Core Biology",
            "Phase 3 · Systems & Ecology",
            "Phase 4 · Techniques & LS-BT",
        ],
        "subjects": subjects_out,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {OUT_PATH} with {len(subjects_out)} subjects, {total_lectures} lectures ({round(total_bytes, 1)} MB).")


if __name__ == "__main__":
    main()
