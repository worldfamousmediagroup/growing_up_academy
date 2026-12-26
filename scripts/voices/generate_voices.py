#!/usr/bin/env python3
"""Make the Crew's recorded lines (docs/VOICES.md).

Build side only. Collects every line a Crew character speaks (storybook
dialogue in supabase/content/*.json, and each Academy World mission guide's
lines and prompts in src/world/missions/*.json, and what the Crew and Ms. Grace
say when a child talks to them in the world, src/world/talk-lines.json), then:

  --list                 writes the per-character scripts (scripts/voices/lines/<character>.md)
                         that voice actors record from, with each line's file name
  --elevenlabs           records every line of each character that has an
                         "elevenlabs_voice" in casting.json with ElevenLabs
                         (needs ELEVENLABS_API_KEY; replaces stand-ins). Only
                         the fictional line text is sent.
  --kokoro MODEL VOICES  makes free stand-in recordings with Kokoro (Apache-2.0)
                         for lines that have no recording yet
  --import DIR           copies approved recordings named <character>/<id>.wav|mp3
                         (as listed in the scripts) into public/voices/

Every run rewrites public/voices/manifest.json, which lists the recordings that
exist. Only fictional lines are ever sent anywhere; no family data is read.

Needs: ffmpeg; for --kokoro, `pip install kokoro-onnx soundfile` and the model
files from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0).
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "voices")
CASTING = os.path.join(os.path.dirname(__file__), "casting.json")
LINES_DIR = os.path.join(os.path.dirname(__file__), "lines")


def normalize(text):
    return re.sub(r"\s+", " ", re.sub("[\"\u201c\u201d]", "", text)).strip()


def clip_id(character, text):
    """Same as clipId() in src/lib/voices.ts: FNV-1a 32-bit over UTF-8 bytes."""
    h = 0x811C9DC5
    for b in f"{character}|{normalize(text)}".encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


NARRATOR = "narrator"


def activity_lines(act):
    """What the narrator reads for a book activity: activityLines() in src/lib/voices.ts, plus the answers' feedback."""
    c = act.get("config") or {}
    out = [f"{act.get('title', '')}. {act.get('prompt', '')}"]
    out += [o.get("label") for o in c.get("options", []) if isinstance(o, dict)]
    out += [f.get("text") for f in c.get("finds", []) if isinstance(f, dict)]
    out += [s for s in c.get("steps", []) if isinstance(s, str)]
    out += [o.get("response") for o in c.get("options", []) if isinstance(o, dict) and o.get("response")]
    if c.get("explanation"):
        out += [c["explanation"], f"Yes! {c['explanation']}"]
    out.append("Not quite. Have another try!")
    return [t for t in out if isinstance(t, str) and t.strip()]


def collect(cast):
    """{(character, id): (text, where)} for every line a cast member speaks."""
    lines = {}

    def add(ch, text, where):
        if ch in cast and isinstance(text, str) and normalize(text):
            lines.setdefault((ch, clip_id(ch, text)), (normalize(text), where))

    def walk(o, where):
        if isinstance(o, dict):
            if isinstance(o.get("speaker"), str) and isinstance(o.get("text"), str):
                add(o["speaker"], o["text"], where)
            for v in o.values():
                walk(v, where)
        elif isinstance(o, list):
            for v in o:
                walk(v, where)

    for f in sorted(glob.glob(os.path.join(ROOT, "supabase", "content", "*.json"))):
        walk(json.load(open(f, encoding="utf-8")), "storybook " + os.path.basename(f)[:-5])
    for f in sorted(glob.glob(os.path.join(ROOT, "src", "world", "missions", "*.json"))):
        m = json.load(open(f, encoding="utf-8"))
        guide = (m.get("characters") or [None])[0]
        for step in m.get("steps", []):
            for text in step.get("lines", []):
                add(guide, text, "adventure " + m["slug"])
            if "prompt" in step:
                add(guide, step["prompt"], "adventure " + m["slug"])
    # Illustrated books: every word, read by the narrator except what a character says.
    for f in sorted(glob.glob(os.path.join(ROOT, "supabase", "content", "books", "*.json"))):
        b = json.load(open(f, encoding="utf-8"))
        where = "book " + b.get("slug", os.path.basename(f)[:-5])
        for page in b.get("pages", []):
            if page.get("activity"):
                continue  # read as the activity below
            add(NARRATOR, page.get("title"), where)
            for para in page.get("paras", []):
                for run in para:
                    add(run.get("s") or NARRATOR, run.get("t"), where)
        for act in b.get("activities", []):
            for text in activity_lines(act):
                add(NARRATOR, text, where + " activity")
    talk = os.path.join(ROOT, "src", "world", "talk-lines.json")
    if os.path.exists(talk):
        for spot, entry in json.load(open(talk, encoding="utf-8")).items():
            if isinstance(entry, dict):
                for text in entry.get("lines", []):
                    add(entry.get("speaker"), text, "world " + spot)
    return lines


def write_scripts(lines, cast):
    os.makedirs(LINES_DIR, exist_ok=True)
    for ch in cast:
        mine = sorted(((k[1], v) for k, v in lines.items() if k[0] == ch), key=lambda x: (x[1][1], x[0]))
        with open(os.path.join(LINES_DIR, f"{ch}.md"), "w", encoding="utf-8") as fh:
            fh.write(f"# {ch}: lines to record ({len(mine)})\n\n")
            fh.write("Save each take as `<file name>.wav` (mono, 44.1 or 48 kHz). Generated by scripts/voices/generate_voices.py --list; do not edit by hand.\n\n")
            fh.write("| File name | Where | Line |\n| --- | --- | --- |\n")
            for cid, (text, where) in mine:
                fh.write(f"| {cid} | {where} | {text.replace('|', '/')} |\n")


def to_mp3(src, dest, semitones=0):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    f = "loudnorm=I=-16:TP=-1.5"
    if semitones:
        r = 2 ** (semitones / 12)
        f = f"rubberband=pitch={r:.5f}:formant=shifted,{f}"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", f, "-ac", "1", "-ar", "44100", "-b:a", "64k", dest], check=True)


def kokoro(lines, cast, model, voices):
    from kokoro_onnx import Kokoro
    import soundfile as sf

    k = Kokoro(model, voices)
    made = 0
    with tempfile.TemporaryDirectory() as tmp:
        for (ch, cid), (text, _) in sorted(lines.items()):
            dest = os.path.join(OUT, ch, f"{cid}.mp3")
            if os.path.exists(dest):
                continue
            c = cast[ch]
            audio, sr = k.create(text, voice=c["voice"], speed=c["speed"], lang="en-us")
            wav = os.path.join(tmp, "line.wav")
            sf.write(wav, audio, sr)
            to_mp3(wav, dest, c.get("semitones", 0))
            made += 1
    print(f"made {made} stand-in recordings")


ELEVEN_MODEL = "eleven_multilingual_v2"  # $0.08 per 1,000 characters (docs/studio/GUA_PRODUCTION_COSTS.md)


def elevenlabs(lines, cast, only=None, missing=False, credits_left=None):
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        sys.exit("Set ELEVENLABS_API_KEY first.")
    todo = []
    for (ch, cid), (text, _) in sorted(lines.items()):
        if not cast[ch].get("elevenlabs_voice") or (only and ch not in only):
            continue
        if missing and os.path.exists(os.path.join(OUT, ch, f"{cid}.mp3")):
            continue  # keep the take we already have
        todo.append(((ch, cid), text))
    need = sum(len(t) for _, t in todo)
    # Use only credits already in the plan: never run into pay-as-you-go.
    try:
        req = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": key})
        with urllib.request.urlopen(req, timeout=60) as r:
            sub = json.loads(r.read())
        left = sub["character_limit"] - sub["character_count"]
    except Exception as e:
        # The key may not be allowed to read the plan; then a person reads it on the
        # ElevenLabs subscription page and passes it as --credits-left.
        if credits_left is None:
            print(f"Could not read the plan's remaining credits ({e}); recording nothing. Pass --credits-left.")
            return
        left = credits_left
    if credits_left is not None:
        left = min(left, credits_left)
    print(f"{len(todo)} lines need about {need} credits; the plan has {left} left.")
    if need > left:
        print("NOT ENOUGH CREDITS: recording nothing. Wait for the refill.")
        return
    made = chars = 0
    with tempfile.TemporaryDirectory() as tmp:
        for (ch, cid), text in todo:
            c = cast[ch]
            voice = c.get("elevenlabs_voice")
            body = json.dumps({
                "text": text,
                "model_id": c.get("elevenlabs_model", ELEVEN_MODEL),
                "voice_settings": c.get("elevenlabs_settings", {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3}),
            }).encode()
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
                data=body, headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
            )
            for attempt in range(4):
                try:
                    with urllib.request.urlopen(req, timeout=120) as r:
                        audio = r.read()
                    break
                except Exception as e:  # rate limits and network blips
                    if attempt == 3:
                        raise
                    print(f"retrying {ch}/{cid}: {e}")
                    time.sleep(2 ** attempt * 3)
            raw = os.path.join(tmp, "line.mp3")
            with open(raw, "wb") as fh:
                fh.write(audio)
            to_mp3(raw, os.path.join(OUT, ch, f"{cid}.mp3"), c.get("elevenlabs_semitones", 0))
            made += 1
            chars += len(text)
    print(f"recorded {made} lines with ElevenLabs ({chars} characters, about ${chars * 0.08 / 1000:.2f})")


def import_dir(lines, src_dir):
    n = 0
    for (ch, cid) in lines:
        for ext in ("wav", "mp3", "m4a"):
            src = os.path.join(src_dir, ch, f"{cid}.{ext}")
            if os.path.exists(src):
                to_mp3(src, os.path.join(OUT, ch, f"{cid}.mp3"))
                n += 1
                break
    print(f"imported {n} recordings")


def write_manifest(lines, cast):
    clips = sorted(f"{ch}/{cid}" for (ch, cid) in lines if os.path.exists(os.path.join(OUT, ch, f"{cid}.mp3")))
    manifest = {
        "cast": {ch: {k: cast[ch][k] for k in ("source", "status", "license")} for ch in cast},
        "clips": clips,
    }
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=1)
        fh.write("\n")
    print(f"{len(clips)} of {len(lines)} lines have a recording")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--elevenlabs", action="store_true")
    ap.add_argument("--only", nargs="*", metavar="CHARACTER", help="with --elevenlabs: just these characters")
    ap.add_argument("--missing", action="store_true", help="with --elevenlabs: only lines that have no recording yet")
    ap.add_argument("--credits-left", type=int, help="with --elevenlabs: credits left on the plan, as shown on the ElevenLabs subscription page")
    ap.add_argument("--kokoro", nargs=2, metavar=("MODEL", "VOICES"))
    ap.add_argument("--import", dest="import_dir", metavar="DIR")
    a = ap.parse_args()
    cast = {k: v for k, v in json.load(open(CASTING, encoding="utf-8")).items() if not k.startswith("_")}
    lines = collect(cast)
    if a.list:
        write_scripts(lines, cast)
    if a.import_dir:
        import_dir(lines, a.import_dir)
    if a.elevenlabs:
        elevenlabs(lines, cast, a.only, a.missing, a.credits_left)
    if a.kokoro:
        kokoro(lines, cast, *a.kokoro)
    write_manifest(lines, cast)


if __name__ == "__main__":
    sys.exit(main())
