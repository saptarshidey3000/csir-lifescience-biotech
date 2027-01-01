#!/usr/bin/env python3
"""Attach a YouTube playlist URL (and optional per-lecture video URLs) to a subject.

Usage:
  python scripts/attach_playlist.py <subject-slug> "<playlist-url>"
  python scripts/attach_playlist.py <subject-slug> "<playlist-url>" videos.json

Where optional videos.json is a JSON array of {"number": 1, "url": "...", "title": "..."}.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "public" / "data" / "manifest.json"


def main() -> None:
    if len(sys.argv) < 3:
        print('Usage: python scripts/attach_playlist.py <subject-slug> "<playlist-url>" [videos.json]')
        sys.exit(1)

    slug, playlist_url = sys.argv[1], sys.argv[2]
    video_map: dict[int, dict] = {}
    if len(sys.argv) >= 4:
        items = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
        for item in items:
            video_map[int(item["number"])] = item

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    subj = next((s for s in manifest["subjects"] if s["slug"] == slug), None)
    if not subj:
        print(f"Unknown subject slug '{slug}'")
        sys.exit(1)

    subj["playlistUrl"] = playlist_url
    for lec in subj["lectures"]:
        if lec["number"] in video_map:
            v = video_map[lec["number"]]
            lec["youtubeUrl"] = v.get("url", "")
            lec["youtubeTitle"] = v.get("title", "")

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Updated playlist for {subj['name']} ({len(video_map)} lecture videos linked).")


if __name__ == "__main__":
    main()
