# Crew character voices

Each Crew character speaks in their own recorded voice. Jay chose ElevenLabs for the voices (2026-12-20).

## How it works

- Every line a Crew character speaks is collected by `scripts/voices/generate_voices.py`: storybook dialogue (`supabase/content/*.json`) and each Academy World adventure guide's lines and prompts (`src/world/missions/*.json`). 214 lines, about 9,800 characters, today.
- Each recording is saved once as `public/voices/<character>/<id>.mp3`. The id comes from the character and the exact words (`clipId` in `src/lib/voices.ts`, the same in the script), so a changed line simply has no recording until the script runs again.
- `public/voices/manifest.json` lists the recordings and who voices each character (source, status, license).
- The storybook reader and Academy World adventures play the character's recording when there is one. Otherwise they use the device's own voice, as before, so nothing goes silent. Mute in the comfort bar stops recordings too.
- Recordings are made on the build side only. The website never sends text anywhere, and the script sends only fictional, approved line text: never any child or family data.

## Voices today

All six are **free stand-ins** (Kokoro, Apache-2.0, commercial use allowed; kids are adult voices raised a few semitones) until each ElevenLabs voice is picked and approved.

## Switching to ElevenLabs

1. Jay chooses a paid plan (commercial use needs a paid plan; Starter covers today's ~9,800 characters) and creates an API key.
2. Jay picks and approves one voice per character in the ElevenLabs Voice Library or Voice Design. ElevenLabs does not allow child or child-like voices, so the kids will be young-sounding adult or teen voices.
3. Put each voice id in `scripts/voices/casting.json` (`elevenlabs_voice`), update `source`, set `status` to `approved` and `license` to the plan's terms.
4. `ELEVENLABS_API_KEY=... python3 scripts/voices/generate_voices.py --list --elevenlabs` (or `--only maya elijah`). It prints the characters used and the cost (about $0.08 per 1,000 characters).
5. Listen, commit `public/voices/`, open a PR.

`--list` also writes `scripts/voices/lines/<character>.md`, the full script for each character with each line's file name; `--import DIR` brings in recordings made elsewhere (for example a voice actor) named `<character>/<id>.wav`.
