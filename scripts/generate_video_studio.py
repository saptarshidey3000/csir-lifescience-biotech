#!/usr/bin/env python3
"""7-Step Transcript-Grounded Video Learning Studio Pipeline.

Never generates educational content from a video title alone!
Requires either a permitted YouTube transcript (when youtube-transcript-api is
installed and captions are enabled) OR an authorized local .txt/.srt/.vtt file.

Usage:
  # Stage/normalize a transcript for Antigravity IDE generation:
  python scripts/generate_video_studio.py \\
    --video-id AI8Hd-Z6Tug \\
    --playlist-id youtube-PLdrssI0Y3cR4 \\
    --subject plant-developmental-biology \\
    --transcript path/to/transcript.srt \\
    --stage-only

  # Validate an already-generated Video Learning Studio JSON:
  python scripts/generate_video_studio.py --validate public/data/video_content/AI8Hd-Z6Tug.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data" / "video_content"
STAGING_DIR = ROOT / "transcripts"
REQUIRED_KEYS = {
    "video_id",
    "playlist_id",
    "subject_id",
    "title",
    "transcript_status",
    "content_status",
    "generated_at",
}


def parse_time_to_seconds(time_str: str) -> int:
    clean = re.sub(r"[^\d:]", "", time_str)
    parts = [int(p) for p in clean.split(":") if p != ""]
    if len(parts) == 3:
        return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if len(parts) == 2:
        return parts[0] * 60 + parts[1]
    return 0


def format_seconds(sec: int) -> str:
    h = sec // 3600
    m = (sec % 3600) // 60
    s = sec % 60
    return f"{h}:{m:02d}:{s:02d}" if h > 0 else f"{m:02d}:{s:02d}"


def parse_transcript_text(raw: str) -> list[dict]:
    lines = raw.replace("\r\n", "\n").split("\n")
    segments: list[dict] = []
    pending_time: tuple[str, int] | None = None
    time_re = re.compile(r"^(?:\[)?(\d{1,2}:)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?(?:\])?\s*(?:[-–—]\s*)?(.*)$")

    for raw_line in lines:
        line = raw_line.strip()
        if not line or line == "WEBVTT" or line.isdigit():
            continue
        if "-->" in line:
            start = line.split("-->", 1)[0].strip()
            secs = parse_time_to_seconds(start)
            pending_time = (format_seconds(secs), secs)
            continue
        if pending_time:
            segments.append({"time": pending_time[0], "seconds": pending_time[1], "text": line})
            pending_time = None
            continue
        m = time_re.match(line)
        if m and m.group(4):
            t_raw = f"{m.group(1) or ''}{m.group(2)}:{m.group(3)}"
            secs = parse_time_to_seconds(t_raw)
            segments.append({"time": format_seconds(secs), "seconds": secs, "text": m.group(4).strip()})
        else:
            segments.append({"time": "", "seconds": 0, "text": line})
    return segments


def chunk_segments(segments: list[dict], chunk_chars: int = 4000) -> list[list[dict]]:
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    size = 0
    for seg in segments:
        tlen = len(seg["text"])
        if cur and size + tlen > chunk_chars:
            chunks.append(cur)
            cur = []
            size = 0
        cur.append(seg)
        size += tlen
    if cur:
        chunks.append(cur)
    return chunks


def validate_studio_json(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    missing = REQUIRED_KEYS - set(data.keys())
    if missing:
        raise ValueError(f"Missing required keys in {path.name}: {sorted(missing)}")
    if data["content_status"] == "ready" and data["transcript_status"] == "unavailable":
        raise ValueError("Refusing content_status='ready' when transcript_status='unavailable'!")
    print(f"OK: {path} validated (status={data['content_status']}, transcript={data['transcript_status']}).")


def main() -> None:
    parser = argparse.ArgumentParser(description="Transcript-grounded Video Learning Studio pipeline.")
    parser.add_argument("--validate", help="Validate an existing video_content/<id>.json file")
    parser.add_argument("--video-id", help="11-char YouTube video ID")
    parser.add_argument("--playlist-id", help="Internal playlist ID from playlists.json")
    parser.add_argument("--subject", help="Subject slug")
    parser.add_argument("--title", default="", help="Video title")
    parser.add_argument("--transcript", help="Path to authorized local .txt/.srt/.vtt transcript")
    parser.add_argument("--language", default="English", help="Transcript language")
    parser.add_argument("--stage-only", action="store_true", help="Normalize & chunk transcript for AI generation")
    args = parser.parse_args()

    if args.validate:
        validate_studio_json(Path(args.validate))
        return

    if not args.video_id or not args.playlist_id or not args.subject:
        print("Error: --video-id, --playlist-id, and --subject are required.")
        sys.exit(1)

    segments: list[dict] = []
    if args.transcript:
        raw = Path(args.transcript).read_text(encoding="utf-8")
        segments = parse_transcript_text(raw)
        source_status = "uploaded"
    else:
        try:
            from youtube_transcript_api import YouTubeTranscriptApi  # type: ignore

            fetched = YouTubeTranscriptApi.get_transcript(args.video_id)
            segments = [
                {
                    "time": format_seconds(int(item["start"])),
                    "seconds": int(item["start"]),
                    "text": str(item["text"]).replace("\n", " ").strip(),
                }
                for item in fetched
            ]
            source_status = "available"
        except Exception as exc:
            print(f"Transcript unavailable for {args.video_id}: {exc}")
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            pending_path = OUT_DIR / f"{args.video_id}.json"
            payload = {
                "video_id": args.video_id,
                "playlist_id": args.playlist_id,
                "subject_id": args.subject,
                "title": args.title or args.video_id,
                "transcript_status": "unavailable",
                "content_status": "pending_transcript",
                "generated_at": datetime.now(timezone.utc).isoformat(),
            }
            pending_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
            print(f"Wrote pending marker to {pending_path} (no fabricated notes generated).")
            return

    chunks = chunk_segments(segments)
    STAGING_DIR.mkdir(parents=True, exist_ok=True)
    staged_path = STAGING_DIR / f"{args.video_id}.normalized.json"
    staged_path.write_text(
        json.dumps(
            {
                "video_id": args.video_id,
                "playlist_id": args.playlist_id,
                "subject_id": args.subject,
                "title": args.title or args.video_id,
                "transcript_status": source_status,
                "transcript_language": args.language,
                "segment_count": len(segments),
                "chunk_count": len(chunks),
                "chunks": chunks,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"Staged {len(segments)} segments ({len(chunks)} chunks) -> {staged_path}")
    if args.stage_only:
        return
    print("Next step: feed staged chunks into your AI generator and validate with --validate.")


if __name__ == "__main__":
    main()
