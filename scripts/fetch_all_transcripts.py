#!/usr/bin/env python3
"""Fetch real permitted YouTube transcripts for all unique videos in playlists.json.

Saves each transcript to transcripts/<video_id>.json with verbatim timed segments
and writes a summary report to transcripts/_status.json.
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAYLISTS = ROOT / "public" / "data" / "playlists.json"
OUT_DIR = ROOT / "transcripts"
CONTENT_DIR = ROOT / "public" / "data" / "video_content"


def format_seconds(sec: int) -> str:
    h = sec // 3600
    m = (sec % 3600) // 60
    s = sec % 60
    return f"{h}:{m:02d}:{s:02d}" if h > 0 else f"{m:02d}:{s:02d}"


def fetch_one(api, video_id: str) -> tuple[str, str, list[dict]]:
    # Support both v1.x (api.list) and v0.6.x (YouTubeTranscriptApi.list_transcripts)
    if hasattr(api, "list"):
        tx_list = api.list(video_id)
    else:
        tx_list = api.list_transcripts(video_id)

    chosen = None
    # Prefer English, then Hindi, then any available generated/manual track
    for pref in (["en", "en-IN", "en-US"], ["hi", "hi-IN"]):
        try:
            chosen = tx_list.find_manually_created_transcript(pref)
            break
        except Exception:
            pass
    if chosen is None:
        for pref in (["en", "en-IN", "en-US"], ["hi", "hi-IN"]):
            try:
                chosen = tx_list.find_generated_transcript(pref)
                break
            except Exception:
                pass
    if chosen is None:
        for tx in tx_list:
            chosen = tx
            break
    if chosen is None:
        raise RuntimeError("No transcripts available")

    raw_items = chosen.fetch()
    segments: list[dict] = []
    for item in raw_items:
        if isinstance(item, dict):
            start = int(item.get("start", 0))
            text = str(item.get("text", "")).replace("\n", " ").strip()
        else:
            start = int(getattr(item, "start", 0))
            text = str(getattr(item, "text", "")).replace("\n", " ").strip()
        if text:
            segments.append({
                "time": format_seconds(start),
                "seconds": start,
                "text": text,
            })

    lang = getattr(chosen, "language", "Unknown")
    is_gen = bool(getattr(chosen, "is_generated", False))
    lang_label = lang if "(auto-generated)" in lang.lower() else (f"{lang} (auto-generated)" if is_gen else lang)
    return ("available", lang_label, segments)


def main() -> None:
    from youtube_transcript_api import YouTubeTranscriptApi  # type: ignore

    # Instantiate if v1.x API
    try:
        api = YouTubeTranscriptApi()
    except TypeError:
        api = YouTubeTranscriptApi

    catalog = json.loads(PLAYLISTS.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    seen: dict[str, dict] = {}
    for pl in catalog["playlists"]:
        for v in pl.get("videos", []):
            vid = v["id"]
            if vid not in seen:
                seen[vid] = {
                    "video_id": vid,
                    "playlist_id": pl["id"],
                    "subject_id": pl["subjectId"],
                    "title": v["title"],
                    "position": v["position"],
                }

    only_ids = set(sys.argv[1:]) if len(sys.argv) > 1 else None
    report = {}
    ok_count = 0
    fail_count = 0

    for idx, (vid, meta) in enumerate(seen.items(), start=1):
        if only_ids and vid not in only_ids:
            continue
        out_path = OUT_DIR / f"{vid}.json"
        if out_path.exists():
            data = json.loads(out_path.read_text(encoding="utf-8"))
            if data.get("segment_count", 0) > 0:
                report[vid] = {"status": "cached", "segments": data["segment_count"], "language": data.get("language")}
                ok_count += 1
                continue

        try:
            status, lang, segments = fetch_one(api, vid)
            payload = {
                **meta,
                "transcript_status": status,
                "language": lang,
                "segment_count": len(segments),
                "duration_end": segments[-1]["time"] if segments else "00:00",
                "segments": segments,
            }
            out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
            report[vid] = {"status": "ok", "segments": len(segments), "language": lang, "duration": payload["duration_end"]}
            ok_count += 1
            print(f"[{idx}/{len(seen)}] OK {vid} ({len(segments)} segs, {lang}, end {payload['duration_end']})")
        except Exception as exc:
            err_msg = str(exc).splitlines()[0][:140]
            report[vid] = {"status": "unavailable", "error": err_msg, "title": meta["title"]}
            fail_count += 1
            print(f"[{idx}/{len(seen)}] MISS {vid}: {err_msg}")
        time.sleep(0.35)

    status_path = OUT_DIR / "_status.json"
    status_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDone: {ok_count} fetched/cached, {fail_count} unavailable -> {status_path}")


if __name__ == "__main__":
    main()
