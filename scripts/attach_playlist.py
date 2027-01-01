#!/usr/bin/env python3
"""Manage YouTube playlists for the CSIR NET Preparation Video Library.

Backward-compatible legacy usage:
  python scripts/attach_playlist.py <subject-slug> "<playlist-url>"
  python scripts/attach_playlist.py <subject-slug> "<playlist-url>" videos.json

Extended subject-based Video Library usage (writes to public/data/playlists.json):
  python scripts/attach_playlist.py <subject-slug> "<playlist-url>" \\
    --title "Playlist Title" \\
    --scope subject-wide \\
    --channel "PW CSIR NET & GATE" \\
    --language English \\
    --topics "Topic 1, Topic 2" \\
    --subjects "cell-biology,cell-communication-and-signalling" \\
    --chapters "cell-biology-01,cell-biology-02" \\
    --video-count 12 \\
    --thumbnail "https://i.ytimg.com/vi/VIDEO_ID/hqdefault.jpg" \\
    --description "Playlist summary"
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "public" / "data" / "manifest.json"
PLAYLISTS = ROOT / "public" / "data" / "playlists.json"


def extract_playlist_id(url: str) -> str | None:
    try:
        parsed = urlparse(url.strip())
    except ValueError:
        return None
    host = (parsed.hostname or "").lower()
    if host not in {
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "youtu.be",
    }:
        return None
    qs = parse_qs(parsed.query)
    values = qs.get("list")
    if not values:
        return None
    pid = values[0].strip()
    return pid if re.fullmatch(r"[A-Za-z0-9_-]{8,}", pid) else None


def main() -> None:
    parser = argparse.ArgumentParser(description="Attach/manage YouTube playlists.")
    parser.add_argument("subject_slug", help="Primary subject slug from manifest.json")
    parser.add_argument("playlist_url", help="Official YouTube playlist URL with ?list=...")
    parser.add_argument("videos_json", nargs="?", help="Optional legacy per-lecture videos JSON")
    parser.add_argument("--title", help="Playlist title (required for playlists.json entry)")
    parser.add_argument("--scope", choices=["subject-wide", "chapter-specific"], default="subject-wide")
    parser.add_argument("--channel", default="YouTube", help="YouTube channel name")
    parser.add_argument("--curated-by", default="", help="Optional curator name")
    parser.add_argument("--language", default="English", help="Playlist language")
    parser.add_argument("--topics", default="", help="Comma-separated topics covered")
    parser.add_argument("--subjects", default="", help="Comma-separated subject slugs")
    parser.add_argument("--chapters", default="", help="Comma-separated chapter IDs (for chapter-specific scope)")
    parser.add_argument("--video-count", type=int, default=0, help="Exact number of videos in playlist")
    parser.add_argument("--thumbnail", default="", help="Thumbnail image URL")
    parser.add_argument("--description", default="", help="Short factual description")
    parser.add_argument("--inactive", action="store_true", help="Mark playlist inactive")
    parser.add_argument("--import-videos", help="JSON file of [{id, position, title}] to import into videos[]")
    parser.add_argument("--add-video", action="append", default=[], help='Add single video as "VIDEO_ID|Title" (repeatable)')
    parser.add_argument("--legacy-only", action="store_true", help="Only update manifest.json (legacy)")
    args = parser.parse_args()

    playlist_id = extract_playlist_id(args.playlist_url)
    if not playlist_id:
        print(f"Error: Invalid YouTube playlist URL: {args.playlist_url}")
        sys.exit(1)

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    subj = next((s for s in manifest["subjects"] if s["slug"] == args.subject_slug), None)
    if not subj:
        print(f"Unknown subject slug '{args.subject_slug}'")
        sys.exit(1)

    canonical_url = f"https://www.youtube.com/playlist?list={playlist_id}"

    # Legacy manifest behavior preserved when videos_json is passed or --legacy-only is used
    if args.videos_json or args.legacy_only:
        video_map: dict[int, dict] = {}
        if args.videos_json:
            items = json.loads(Path(args.videos_json).read_text(encoding="utf-8"))
            for item in items:
                video_map[int(item["number"])] = item
        subj["playlistUrl"] = canonical_url
        for lec in subj["lectures"]:
            if lec["number"] in video_map:
                v = video_map[lec["number"]]
                lec["youtubeUrl"] = v.get("url", "")
                lec["youtubeTitle"] = v.get("title", "")
        MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Updated legacy manifest playlist for {subj['name']} ({len(video_map)} lecture videos linked).")

    # Also update playlists.json unless --legacy-only
    if not args.legacy_only:
        if PLAYLISTS.exists():
            catalog = json.loads(PLAYLISTS.read_text(encoding="utf-8"))
        else:
            catalog = {"schemaVersion": 1, "playlists": []}

        subject_ids = [s.strip() for s in args.subjects.split(",") if s.strip()]
        if args.subject_slug not in subject_ids:
            subject_ids.insert(0, args.subject_slug)

        chapter_ids = (
            [c.strip() for c in args.chapters.split(",") if c.strip()]
            if args.scope == "chapter-specific"
            else []
        )
        if args.scope == "chapter-specific" and not chapter_ids:
            print("Error: --chapters is required when --scope is chapter-specific.")
            sys.exit(1)

        topics = [t.strip() for t in args.topics.split(",") if t.strip()]
        entry_id = f"youtube-{playlist_id}"
        existing = next((p for p in catalog["playlists"] if p.get("youtubePlaylistId") == playlist_id), None)

        # Merge individual video items without inventing IDs
        videos_list = list(existing.get("videos", [])) if existing else []
        if args.import_videos:
            imported = json.loads(Path(args.import_videos).read_text(encoding="utf-8"))
            videos_list = []
            for idx, item in enumerate(imported, start=1):
                vid_id = str(item.get("id", "")).strip()
                title = str(item.get("title", "")).strip()
                if not re.fullmatch(r"[A-Za-z0-9_-]{11}", vid_id):
                    print(f"Error: Invalid 11-char YouTube video ID at index {idx}: {vid_id}")
                    sys.exit(1)
                videos_list.append({
                    "id": vid_id,
                    "position": int(item.get("position", idx)),
                    "title": title,
                })
            videos_list.sort(key=lambda x: x["position"])

        for raw_vid in args.add_video:
            if "|" not in raw_vid:
                print(f'Error: --add-video expects "VIDEO_ID|Title", got: {raw_vid}')
                sys.exit(1)
            vid_id, vid_title = raw_vid.split("|", 1)
            vid_id = vid_id.strip()
            if not re.fullmatch(r"[A-Za-z0-9_-]{11}", vid_id):
                print(f"Error: Invalid 11-char YouTube video ID: {vid_id}")
                sys.exit(1)
            if not any(v["id"] == vid_id for v in videos_list):
                videos_list.append({
                    "id": vid_id,
                    "position": len(videos_list) + 1,
                    "title": vid_title.strip(),
                })

        computed_count = (
            len(videos_list)
            if videos_list
            else (args.video_count if args.video_count > 0 else (existing.get("videoCount") if existing else None))
        )

        new_entry = {
            "id": existing["id"] if existing else entry_id,
            "subjectId": args.subject_slug,
            "subjectIds": subject_ids,
            "title": args.title or (existing["title"] if existing else f"{subj['name']} Playlist"),
            "youtubePlaylistId": playlist_id,
            "youtubeUrl": canonical_url,
            "thumbnail": args.thumbnail or (existing.get("thumbnail", "") if existing else ""),
            "channelName": args.channel if args.channel != "YouTube" or not existing else existing.get("channelName", "YouTube"),
            "curatedBy": args.curated_by or (existing.get("curatedBy", "") if existing else ""),
            "videoCount": computed_count,
            "language": args.language or (existing.get("language", "English") if existing else "English"),
            "description": args.description or (existing.get("description", "") if existing else ""),
            "topics": topics if topics else (existing.get("topics", []) if existing else []),
            "scope": args.scope,
            "chapterIds": chapter_ids,
            "active": not args.inactive,
            "videos": videos_list,
        }

        if not new_entry["curatedBy"]:
            del new_entry["curatedBy"]
        if new_entry["videoCount"] is None:
            del new_entry["videoCount"]

        if existing:
            idx = catalog["playlists"].index(existing)
            catalog["playlists"][idx] = new_entry
            action = "Updated"
        else:
            catalog["playlists"].append(new_entry)
            action = "Added"

        PLAYLISTS.parent.mkdir(parents=True, exist_ok=True)
        PLAYLISTS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"{action} playlist '{new_entry['title']}' ({playlist_id}, scope={args.scope}) in {PLAYLISTS}.")


if __name__ == "__main__":
    main()
