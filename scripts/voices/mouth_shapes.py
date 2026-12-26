#!/usr/bin/env python3
"""Mouth shapes for every recorded line, so 3D characters move their lips in time.

Build side only, free, no AI: it listens to each recording in public/voices/
and writes public/voices/mouths.json, one letter per 1/30 s for each clip:

  X  closed (resting smile)      B  slightly open, teeth (ee, s, t)
  C  open (eh, ah)               D  wide open (loud ah)
  E  rounded (oh, oo, w)

The letters come from loudness and how "hissy" the sound is (zero crossings),
smoothed so a shape lasts at least two frames and leads the sound by one frame,
the way animators time lip-sync. Run after recording (the voices workflow does):

    python3 scripts/voices/mouth_shapes.py

Needs ffmpeg. Only the clips listed in public/voices/manifest.json are read.
"""

from __future__ import annotations

import array
import json
import math
import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VOICES = os.path.join(ROOT, "public", "voices")
FPS = 30
RATE = 16000
HOP = RATE // FPS
VERSION = 2  # bump when the rules change, so every clip is worked out again


def samples(path: str) -> array.array:
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
        check=True, capture_output=True,
    ).stdout
    a = array.array("h")
    a.frombytes(raw)
    if sys.byteorder == "big":
        a.byteswap()
    return a


def shapes(a: array.array) -> str:
    frames = []
    for i in range(0, max(len(a) - HOP + 1, 1), HOP):
        chunk = a[i : i + HOP]
        if not chunk:
            break
        rms = math.sqrt(sum(x * x for x in chunk) / len(chunk))
        zc = sum(1 for j in range(1, len(chunk)) if (chunk[j - 1] < 0) != (chunk[j] < 0)) / len(chunk)
        frames.append((rms, zc))
    if not frames:
        return ""
    loud = sorted(r for r, _ in frames)
    top = loud[int(len(loud) * 0.95) - 1 if len(loud) > 1 else 0] or 1.0
    out = []
    for rms, zc in frames:
        r = rms / top
        if r < 0.12:
            s = "X"
        elif zc > 0.18:
            s = "B"  # hissy: s, sh, f, t, ee
        elif r < 0.4:
            s = "B"
        elif zc < 0.05 and r < 0.8:
            s = "E"  # low and round: oh, oo, w
        elif r < 0.85:
            s = "C"
        else:
            s = "D"
        out.append(s)
    # Lead the sound by one frame, then hold every shape for at least two frames.
    out = out[1:] + ["X"]
    i = 0
    while i < len(out):
        j = i
        while j < len(out) and out[j] == out[i]:
            j += 1
        if j - i == 1 and 0 < i < len(out) - 1:
            out[i] = out[i - 1]
        i = j
    return "".join(out).rstrip("X") + "X"


def main() -> int:
    manifest = json.load(open(os.path.join(VOICES, "manifest.json"), encoding="utf-8"))
    path = os.path.join(VOICES, "mouths.json")
    old = json.load(open(path, encoding="utf-8")).get("clips", {}) if os.path.exists(path) else {}
    mouths = {}
    for clip in manifest.get("clips", []):
        mp3 = os.path.join(VOICES, f"{clip}.mp3")
        stamp = f"{os.path.getsize(mp3)}:{VERSION}"
        prev = old.get(clip)
        if isinstance(prev, dict) and prev.get("size") == stamp:
            mouths[clip] = prev
            continue
        mouths[clip] = {"size": stamp, "shapes": shapes(samples(mp3))}
    with open(path, "w", encoding="utf-8") as fh:
        json.dump({"fps": FPS, "clips": mouths}, fh, separators=(",", ":"), sort_keys=True)
        fh.write("\n")
    print(f"mouth shapes for {len(mouths)} recordings")
    return 0


if __name__ == "__main__":
    sys.exit(main())
