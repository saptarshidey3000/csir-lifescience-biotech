#!/usr/bin/env python3
"""Create compact, evenly-sampled timestamped transcript digests for each video.

Writes transcripts/digests/<video_id>.txt with exact timestamps spanning the
entire lecture from start to finish (plus full text for short videos!).
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TX_DIR = ROOT / "transcripts"
DIGEST_DIR = TX_DIR / "digests"


def build_digest(data: dict, max_chars: int = 16000) -> str:
    segs = data.get("segments", [])
    if not segs:
        return ""

    # Group into ~30-second blocks so timestamps stay super clean & readable
    blocks: list[tuple[str, int, str]] = []
    cur_t = segs[0]["time"]
    cur_s = segs[0]["seconds"]
    cur_words: list[str] = []
    for seg in segs:
        if seg["seconds"] - cur_s >= 30 and cur_words:
            blocks.append((cur_t, cur_s, " ".join(cur_words)))
            cur_t = seg["time"]
            cur_s = seg["seconds"]
            cur_words = []
        cur_words.append(seg["text"])
    if cur_words:
        blocks.append((cur_t, cur_s, " ".join(cur_words)))

    full_lines = [f"[{t}] {txt}" for t, _s, txt in blocks]
    total_len = sum(len(l) + 1 for l in full_lines)

    header = (
        f"VIDEO_ID: {data['video_id']}\n"
        f"PLAYLIST_ID: {data['playlist_id']}\n"
        f"SUBJECT_ID: {data['subject_id']}\n"
        f"TITLE: {data['title']}\n"
        f"LANGUAGE: {data.get('language', 'Hindi (auto-generated)')}\n"
        f"DURATION_END: {data.get('duration_end', '')}\n"
        f"TOTAL_BLOCKS: {len(blocks)}\n"
        f"---\n"
    )

    if total_len <= max_chars:
        return header + "\n".join(full_lines)

    # Evenly sample blocks spanning 0%..100% of the lecture (always keep first 4 and last 3)
    target_blocks = max(16, int(max_chars / 260))
    indices: list[int] = []
    for i in range(min(4, len(blocks))):
        indices.append(i)
    if len(blocks) > 7:
        step = (len(blocks) - 7) / max(1, target_blocks - 7)
        for k in range(max(1, target_blocks - 7)):
            idx = 4 + int(round(k * step))
            if idx < len(blocks) - 3 and idx not in indices:
                indices.append(idx)
    for i in range(max(0, len(blocks) - 3), len(blocks)):
        if i not in indices:
            indices.append(i)
    indices.sort()

    sampled = [f"[{blocks[i][0]}] {blocks[i][2][:280]}" for i in indices]
    return header + f"(Evenly sampled {len(sampled)}/{len(blocks)} 30s blocks across full duration)\n" + "\n".join(sampled)


def main() -> None:
    DIGEST_DIR.mkdir(parents=True, exist_ok=True)
    count = 0
    for p in sorted(TX_DIR.glob("*.json")):
        if p.name.startswith("_"):
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        out = DIGEST_DIR / f"{data['video_id']}.txt"
        out.write_text(build_digest(data), encoding="utf-8")
        count += 1
    print(f"Wrote {count} timestamped digests to {DIGEST_DIR}.")


if __name__ == "__main__":
    main()
