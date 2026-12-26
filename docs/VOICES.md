# Crew character voices

Each Crew character speaks in their own recorded voice. Jay chose ElevenLabs for the voices (2026-12-20).

## How it works

- Every line a Crew character speaks is collected by `scripts/voices/generate_voices.py`: storybook dialogue (`supabase/content/*.json`) and each Academy World adventure guide's lines and prompts (`src/world/missions/*.json`). 214 lines, about 9,800 characters, today.
- Each recording is saved once as `public/voices/<character>/<id>.mp3`. The id comes from the character and the exact words (`clipId` in `src/lib/voices.ts`, the same in the script), so a changed line simply has no recording until the script runs again.
- `public/voices/manifest.json` lists the recordings and who voices each character (source, status, license).
- The storybook reader and Academy World adventures play the character's recording when there is one. Otherwise they use the device's own voice, as before, so nothing goes silent. Mute in the comfort bar stops recordings too.
- Recordings are made on the build side only. The website never sends text anywhere, and the script sends only fictional, approved line text: never any child or family data.

## Voices today

Picked by Jay from ElevenLabs auditions (`design/voices/auditions*/`): Ms. Grace = Victoria, Jordan = Lukas, Maya = Lily, Cameron = Valf, Sofia = Candy (replaced Yuria 2026-12-26), Elijah = Austin. All 214 lines are recorded with ElevenLabs. ElevenLabs does not offer child voices, so the kids use young cartoon voices, some raised a few semitones to sound younger. Each character's source, status and license are in `scripts/voices/casting.json` and `public/voices/manifest.json`.

## Making recordings (GitHub Actions)

The ElevenLabs key is the `ELEVENLABS_API_KEY` repository secret (Jay's existing ElevenLabs Creator account). `.github/workflows/voices.yml` runs when `scripts/voices/request.json` changes on a branch named `voices/...`, and commits the audio back to that branch:

- `{"action": "audition", "round": 2, "only": ["elijah"], "per_character": 4, "search": ["gentle", "boy"]}` tries new Voice Library voices (never one offered before) plus younger-sounding copies, into `design/voices/auditions-<round>/`.
- `{"action": "record", "only": [...]}` records every line of those characters with the voice in `casting.json` (`elevenlabs_voice`, `elevenlabs_semitones`) and prints the cost (about $0.08 per 1,000 characters; all 214 lines are about 9,800).

Then listen, and merge the branch into a PR. Locally the same scripts run with `ELEVENLABS_API_KEY=... python3 scripts/voices/generate_voices.py --list --elevenlabs`.

`--list` also writes `scripts/voices/lines/<character>.md`, the full script for each character with each line's file name; `--import DIR` brings in recordings made elsewhere (for example a voice actor) named `<character>/<id>.wav`. The API key has no Voice Design permission, so designed voices are not used.

## Talking in the 3D world

- The world's greeting lines live in `src/world/talk-lines.json` (scripted DRAFT wording, never AI-generated). `generate_voices.py` reads them with the lesson lines; `"missing": true` in `request.json` records only lines that have no mp3 yet.
- `scripts/voices/mouth_shapes.py` (run by the voices workflow) works out mouth shapes for every recording from its loudness, 30 per second, into `public/voices/mouths.json`. Free, no AI, cached by file size.
- `src/world/speech.ts` plays a line (recording, else the device voice, else a reading-time timer) and tells the 3D character which mouth to show; with sound off the mouth follows the letters. `SpokenLine` lights each word as it is said, so every line is also readable.

## Narrator

Every word no character says (story text, page titles, activity questions, choices and feedback in the illustrated books) is read by the narrator, voice id `narrator` (Kenneth, picked by Jay 2026-12-26). The reader looks up a recording for `narrator` whenever a line has no speaker, so recorded lessons and games will play the same way once their lines are collected.

Recording only spends credits already in the plan. The API key cannot read the plan, so add `"credits_left": N` to `request.json` with the number shown on the ElevenLabs subscription page; nothing is recorded when the lines need more than that.
