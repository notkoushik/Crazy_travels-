#!/usr/bin/env python3
"""
High-efficiency concurrent web video optimizer for Crazy Tours Travel.

Compresses MP4 videos in public/Video/optimized/ to a target streaming size
(default <= 2.5 MB) using H.264 High Profile, VBV bitrate capping, +faststart
moov-atom placement, and multi-threaded execution so hero and destination
backgrounds load instantly without browser lag or memory spikes.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIR = ROOT / "public" / "Video" / "optimized"
LOCAL_FFMPEG = ROOT / "node_modules" / "ffmpeg-static" / "ffmpeg.exe"


def find_ffmpeg() -> str:
    if LOCAL_FFMPEG.exists():
        return str(LOCAL_FFMPEG)
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    raise FileNotFoundError("ffmpeg binary not found in node_modules/ffmpeg-static or PATH")


def probe_video(ffmpeg: str, path: Path) -> tuple[float, int, int]:
    proc = subprocess.run(
        [ffmpeg, "-i", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    info = proc.stderr
    dur_match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", info)
    duration = 15.0
    if dur_match:
        h, m, s = map(float, dur_match.groups())
        duration = max(1.0, h * 3600 + m * 60 + s)

    res_match = re.search(r"Stream #\d+:\d+.*?Video:.*?,\s*(\d{3,4})x(\d{3,4})", info)
    width, height = (1280, 720)
    if res_match:
        width, height = map(int, res_match.groups())
    return duration, width, height


def optimize_one(
    ffmpeg: str,
    video_path: Path,
    target_mb: float,
    max_width: int,
    force: bool,
) -> tuple[str, float, float, str]:
    orig_mb = video_path.stat().st_size / (1024 * 1024)
    if not force and orig_mb <= target_mb + 0.35:
        return video_path.name, orig_mb, orig_mb, "skipped (already optimal)"

    duration, width, height = probe_video(ffmpeg, video_path)

    # Calculate VBV-capped bitrate in kbps so total file size stays near target_mb.
    ideal_kbps = int((target_mb * 8192 * 0.90) / duration)
    maxrate_kbps = max(450, min(1450, ideal_kbps))
    bufsize_kbps = maxrate_kbps * 2

    # Scale down only if larger than max_width while preserving aspect ratio & even dims.
    scale_filter = (
        f"scale='if(gt(iw,ih),min(iw,{max_width}),-2)':'if(gt(ih,iw),min(ih,{max_width}),-2)'"
    )

    tmp_path = video_path.with_suffix(".tmp.mp4")
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(video_path),
        "-vf",
        scale_filter,
        "-c:v",
        "libx264",
        "-profile:v",
        "high",
        "-level",
        "4.0",
        "-preset",
        "slow",
        "-crf",
        "24",
        "-maxrate",
        f"{maxrate_kbps}k",
        "-bufsize",
        f"{bufsize_kbps}k",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        str(tmp_path),
    ]

    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 or not tmp_path.exists():
        if tmp_path.exists():
            tmp_path.unlink()
        raise RuntimeError(f"FFmpeg failed on {video_path.name}: {proc.stderr[-400:]}")

    new_mb = tmp_path.stat().st_size / (1024 * 1024)
    if new_mb < orig_mb or force:
        shutil.move(str(tmp_path), str(video_path))
        status = f"optimized ({maxrate_kbps}k cap, {duration:.1f}s)"
        return video_path.name, orig_mb, new_mb, status

    tmp_path.unlink()
    return video_path.name, orig_mb, orig_mb, "kept original (already smaller)"


def main() -> int:
    parser = argparse.ArgumentParser(description="Optimize MP4 videos for fast web streaming.")
    parser.add_argument("--dir", type=Path, default=DEFAULT_DIR, help="Directory of MP4 videos")
    parser.add_argument("--target-mb", type=float, default=2.5, help="Target max size in MB (default: 2.5)")
    parser.add_argument("--max-width", type=int, default=1280, help="Max dimension in px (default: 1280)")
    parser.add_argument("--workers", type=int, default=min(4, os.cpu_count() or 2), help="Parallel workers")
    parser.add_argument("--force", action="store_true", help="Re-encode even if already below target")
    parser.add_argument("--file", type=str, default="", help="Optimize a single filename")
    args = parser.parse_args()

    ffmpeg = find_ffmpeg()
    videos = sorted(args.dir.glob("*.mp4"))
    if args.file:
        videos = [v for v in videos if v.name == args.file]

    if not videos:
        print("No matching MP4 files found.")
        return 1

    print(f"Using FFmpeg: {ffmpeg}")
    print(f"Optimizing {len(videos)} video(s) | target <= {args.target_mb:.1f} MB | workers={args.workers}\n")

    total_before = 0.0
    total_after = 0.0
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {
            pool.submit(optimize_one, ffmpeg, v, args.target_mb, args.max_width, args.force): v
            for v in videos
        }
        for fut in concurrent.futures.as_completed(futures):
            name, before, after, status = fut.result()
            total_before += before
            total_after += after
            saved_pct = ((before - after) / before * 100) if before > 0 else 0.0
            print(f"  {name:<36} {before:6.2f} MB -> {after:6.2f} MB  ({saved_pct:5.1f}% saved)  [{status}]")

    print(f"\nTotal: {total_before:.2f} MB -> {total_after:.2f} MB (saved {total_before - total_after:.2f} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
