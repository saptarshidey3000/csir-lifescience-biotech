#!/usr/bin/env python3
"""Sync all generated chapter JSONs with public/data/manifest.json.

Guarantees every chapter JSON inherits the exact verified driveViewUrl and
originalFilename from manifest.json, and updates manifest.json with each
chapter's title, topicSummary, focusTip, and studio-ready flags.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "public" / "data" / "manifest.json"
CHAPTERS = ROOT / "public" / "data" / "chapters"


def main() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    synced = 0

    for subj in manifest["subjects"]:
        for lec in subj["lectures"]:
            cp = CHAPTERS / subj["slug"] / f"{lec['code']}.json"
            if not cp.exists():
                continue
            chapter = json.loads(cp.read_text(encoding="utf-8"))

            # Enforce exact verified Google Drive metadata from manifest
            chapter["driveViewUrl"] = lec["driveViewUrl"]
            chapter["sourcePdf"] = lec["originalFilename"]
            cp.write_text(json.dumps(chapter, indent=2, ensure_ascii=False), encoding="utf-8")

            # Push rich metadata back into manifest for the tracker cards
            lec["title"] = chapter["title"]
            lec["topicSummary"] = chapter["topicSummary"]
            lec["focusTip"] = chapter["focusTip"]
            lec["hasStudioContent"] = True
            lec["hasNotes"] = True
            lec["hasMindmap"] = True
            lec["hasInfographic"] = True
            lec["chapterPath"] = f"./data/chapters/{subj['slug']}/{lec['code']}.json"
            synced += 1

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Synced {synced} Chapter Studio JSONs with {MANIFEST}.")


if __name__ == "__main__":
    main()
