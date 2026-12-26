#!/usr/bin/env python3
"""Find and audition ElevenLabs voices for each Crew character (docs/VOICES.md).

Runs in GitHub Actions (.github/workflows/voices.yml) with the
ELEVENLABS_API_KEY repository secret. For each character it searches the
ElevenLabs Voice Library with the brief in AUDITIONS, has the top few voices
read the character's sample line, and saves the takes to
design/voices/auditions/<character>/ with auditions.json (voice ids, names,
descriptions) so Jay can listen and pick. Only fictional sample lines are sent.
"""
import base64, glob, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ROUND = os.environ.get("AUDITION_ROUND", "1")
OUT = os.path.join(ROOT, "design", "voices", "auditions" if ROUND == "1" else f"auditions-{ROUND}")
PREVIOUS = os.path.join(ROOT, "design", "voices", "auditions", "auditions.json")
API = "https://api.elevenlabs.io"
PER_CHARACTER = int(os.environ.get("AUDITION_PER_CHARACTER", "3"))

# ElevenLabs does not offer child voices, so the kids get young-sounding voices.
AUDITIONS = {
    "ms-grace": {"gender": "female", "age": "middle_aged", "search": ["warm", "friendly", "storyteller"],
                 "line": "True charm isn't about how you look, what you wear, or how much you have. It's about how you carry yourself, and how you treat others."},
    "narrator": {"gender": "male", "age": None, "use_case": "narrative_story", "search": ["storyteller", "children's audiobook", "warm narrator", "bedtime story"],
                 "line": "A boy in a blue cap came down the hill like a dropped marble. He was not late. He was nineteen minutes early. His watch had been wrong since Thursday."},
    "narrator-woman": {"gender": "female", "age": None, "use_case": "narrative_story", "search": ["children's storyteller", "warm narrator", "bedtime story", "audiobook"],
                       "line": "A boy in a blue cap came down the hill like a dropped marble. He was not late. He was nineteen minutes early. His watch had been wrong since Thursday."},
    "jordan": {"design": "A confident, upbeat young teenage boy, about 13, with a bright, clear voice. Friendly cartoon hero energy, American accent.", "gender": "male", "age": "young", "search": ["confident", "energetic", "animation"],
               "line": "Alright, Crew, let's go! I've got a plan. But first... what do you all think?"},
    "maya": {"design": "A gentle, thoughtful young teenage girl, about 12, with a soft, bright, clear voice. Warm and a little shy, American accent, cartoon character.", "gender": "female", "age": "young", "search": ["soft", "thoughtful", "animation"],
             "line": "I drew something for the fair. It's not perfect... but you know what? I'm proud of it."},
    "cameron": {"design": "A funny, bouncy, high-energy young boy cartoon character voice, high-pitched and playful, American accent.", "gender": "male", "age": "young", "search": ["playful", "cartoon", "energetic"],
                "line": "Whoa, this is the best day ever! Okay, okay. I'll wait my turn. Probably!"},
    "sofia": {"design": "A bold, expressive young teenage girl, about 13, with a bright, lively, clear voice. Cartoon heroine, American accent.", "gender": "female", "age": "young", "search": ["confident", "expressive", "bright"],
              "line": "Oh, I have an idea! Wait, sorry, you go first. I'm listening."},
    "elijah": {"design": "A soft-spoken, kind, slightly shy young boy cartoon character voice, light and high-pitched, American accent.", "gender": "male", "age": "young", "search": ["gentle", "soft", "shy"],
               "line": "Um... can I help too? I'm really good at sharing."},
    # Male only, any use case: the youngest-sounding natural boy voices.
    "elijah-boy": {"gender": "male", "age": "young", "any_use": True, "search": ["teen boy", "teenage boy", "young boy", "boy", "teen", "youthful", "high pitched", "kid"],
                   "line": "Um... can I help too? I'm really good at sharing."},
    # Natural, everyday (not cartoon) voices for a realistic 9-year-old boy.
    "elijah-natural": {"gender": "male", "age": "young", "use_case": "conversational", "search": ["natural", "soft", "teen", "calm", "young"],
                       "line": "Um... can I help too? I'm really good at sharing."},
    "elijah-natural-woman": {"gender": "female", "age": "young", "use_case": "conversational", "search": ["natural", "soft", "young", "gentle", "boy"],
                             "line": "Um... can I help too? I'm really good at sharing."},
    # Animation often casts women as young boys: young female voices that can play a 9-year-old boy.
    "elijah-woman": {"gender": "female", "age": "young", "search": ["young boy", "boy", "kid", "tomboy"],
                     "line": "Um... can I help too? I'm really good at sharing."},
}


def call(method, path, key, body=None, query=None, raw=False):
    url = API + path + ("?" + urllib.parse.urlencode(query) if query else "")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"xi-api-key": key, "Content-Type": "application/json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                out = r.read()
                return out if raw else json.loads(out or b"{}")
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(3 * 2 ** attempt)
                continue
            raise RuntimeError(f"{method} {path}: {e.code} {e.read()[:300]!r}") from None


def search(key, brief):
    seen, found = set(), []
    for term in brief["search"] + [""]:
        q = {"page_size": 30, "language": "en", "accent": "american", "sort": "usage_character_count_1y"}
        for field in ("gender", "age"):
            if brief.get(field):
                q[field] = brief[field]
        if brief.get("use_case"):
            q["use_cases"] = brief["use_case"]
        elif ROUND != "1" and not brief.get("any_use"):
            q["use_cases"] = "characters_animation"
        if term:
            q["search"] = term
        for v in call("GET", "/v1/shared-voices", key, query=q).get("voices", []):
            if v["voice_id"] not in seen and v["voice_id"] not in EXCLUDE and not re.search(r"sultry|sexy|seductive|flirt|romantic|inspired by", (v.get("name", "") + v.get("description", "")).lower()):
                seen.add(v["voice_id"])
                found.append(v)
        if len(found) >= PER_CHARACTER * 3:
            break
    return found


DESIGN_EXTRA = {
    "jordan": "Okay, team, here is the plan, and everybody gets a turn to share an idea.",
    "maya": "I used every color in the box, and I even drew the whole Crew at the picnic.",
    "cameron": "Wait, is that a snack table? Okay, I will say please and thank you first. Promise!",
    "sofia": "Tell me everything, from the very beginning. I really want to hear your whole idea.",
    "elijah": "I can pass out the napkins, and I can save a seat for anyone who wants one."
}


def design(key, description, text, ch=""):
    """Voice Design: returns (generated_voice_id, mp3 bytes) previews for a described voice (text must be 100+ characters)."""
    if len(text) < 100:
        text = f"{text} {DESIGN_EXTRA.get(ch, '')}".strip()
    out = call("POST", "/v1/text-to-voice/design", key, body={"voice_description": description, "text": text, "model_id": "eleven_multilingual_ttv_v2"})
    return [(p["generated_voice_id"], base64.b64decode(p["audio_base_64"])) for p in out.get("previews", [])]


def younger(src, dest, semitones=3):
    """A copy raised a few semitones, so a young adult voice sounds more like a kid."""
    r = 2 ** (semitones / 12)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", f"rubberband=pitch={r:.5f}:formant=shifted", "-b:a", "128k", dest], check=True)


def speak(key, voice_id, text):
    return call("POST", f"/v1/text-to-speech/{voice_id}", key, raw=True, query={"output_format": "mp3_44100_128"},
                body={"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3}})


EXCLUDE = set()
DESIGN_ONLY = os.environ.get("AUDITION_DESIGN_ONLY") == "1"


def main():
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        sys.exit("ELEVENLABS_API_KEY is not set.")
    only = sys.argv[1:] or list(AUDITIONS)
    if ROUND != "1":
        # Never offer a voice from an earlier round again.
        for prev in glob.glob(os.path.join(ROOT, "design", "voices", "auditions*", "auditions.json")):
            for v in json.load(open(prev)).values():
                EXCLUDE.update(t["voice_id"] for t in v["takes"] if t.get("voice_id"))
    extra_terms = [t for t in os.environ.get("AUDITION_SEARCH", "").split(",") if t]
    results = {}
    for ch in only:
        brief = dict(AUDITIONS[ch])
        if extra_terms:
            brief["search"] = extra_terms
        os.makedirs(os.path.join(OUT, ch), exist_ok=True)
        takes = []
        for v in ([] if DESIGN_ONLY else search(key, brief)):
            if len(takes) == PER_CHARACTER:
                break
            vid = v["voice_id"]
            try:
                audio = speak(key, vid, brief["line"])
            except RuntimeError:
                # A library voice has to be added to the account before it can speak.
                try:
                    added = call("POST", f"/v1/voices/add/{v['public_owner_id']}/{vid}", key, body={"new_name": f"GUA {ch} audition {v['name']}"[:60]})
                    vid = added.get("voice_id", vid)
                    audio = speak(key, vid, brief["line"])
                except RuntimeError as e:
                    print(f"skip {v['name']}: {e}")
                    continue
            n = len(takes) + 1
            slug = re.sub(r"[^a-z0-9]+", "-", v["name"].lower()).strip("-")[:30]
            path = os.path.join(OUT, ch, f"{n}-{slug}.mp3")
            with open(path, "wb") as fh:
                fh.write(audio)
            takes.append({"option": n, "file": os.path.relpath(path, ROOT), "voice_id": vid, "name": v["name"],
                          "description": (v.get("description") or "")[:300], "accent": v.get("accent"), "age": v.get("age"),
                          "gender": v.get("gender"), "use_case": v.get("use_case")})
            print(f"{ch}: option {n} = {v['name']}")
        if ROUND != "1" and brief.get("design"):
            for t in list(takes):
                src = os.path.join(ROOT, t["file"])
                dest = src[:-4] + "-younger.mp3"
                younger(src, dest)
                takes.append({**t, "option": len(takes) + 1, "file": os.path.relpath(dest, ROOT), "pitch": "+3 semitones"})
            if brief.get("design"):
                try:
                    for gid, audio in design(key, brief["design"], brief["line"], ch)[:3]:
                        n = len(takes) + 1
                        path = os.path.join(OUT, ch, f"{n}-designed.mp3")
                        with open(path, "wb") as fh:
                            fh.write(audio)
                        takes.append({"option": n, "file": os.path.relpath(path, ROOT), "generated_voice_id": gid, "name": "Designed voice", "description": brief["design"]})
                        print(f"{ch}: option {n} = designed voice")
                except RuntimeError as e:
                    print(f"{ch}: voice design refused or failed: {e}")
        results[ch] = {"line": brief["line"], "takes": takes}
    path = os.path.join(OUT, "auditions.json")
    old = json.load(open(path)) if os.path.exists(path) else {}
    old.update(results)
    with open(path, "w") as fh:
        json.dump(old, fh, indent=2)
        fh.write("\n")


if __name__ == "__main__":
    main()
