# Character bible: the Charm Crew

The characters are recurring across the books, the academy and the handbook. Their **personalities and growth areas below come from the master brief and are approved**. Their **appearance is not yet designed**: every character's appearance is "proposed" in the database until the owner approves character sheets. No final character art exists; the site uses placeholder shapes and signature colors.

| Character | Age | Personality | Growth area | Signature color |
| --- | --- | --- | --- | --- |
| **Jordan** | 12 | Natural leader, confident, ambitious, sometimes impatient | Humility, teamwork and consideration | royal purple `#5B2A86` |
| **Maya** | 11 | Creative, intelligent, thoughtful, sometimes doubts herself | Confidence and self-expression | coral `#E8735A` |
| **Cameron** | 10 | Funny, energetic, adventurous, sometimes impulsive | Manners, patience and self-control | teal `#2E9C93` |
| **Sofia** | 12 | Confident, outspoken, expressive, sometimes interrupts others | Listening, empathy and understanding | gold `#D9A441` |
| **Elijah** | 9 | Kindhearted, compassionate, sometimes shy | Confidence, independence and standing up for himself | sky `#6FB7E8` |
| **Ms. Grace** | adult | Warm, stylish, intelligent, encouraging | The academy's official mentor | midnight `#1F2A4D` |

Ms. Grace's signature line: *"True charm isn't about how you look, what you wear, or how much you have. It's about how you carry yourself and how you treat others."*

## Rules

- Each character grows over time; they are never mocked for their weaknesses.
- Characters model behavior; they never lecture or shame.
- Appearance (skin tone, hair, clothing, proportions, expressions, voice) is versioned in `character_versions`. A version is used in artwork only after the owner approves it in the admin center (Characters page, owner only).
- Character art is produced by a human illustrator from approved sheets (recommendation pending the owner's decision 6). AI tools may be used for drafts only, never as final art without approval.
- **Draft cartoon art (2026-12-04):** the site uses simple drawn-in-code cartoon versions of the Crew (`src/components/crew.tsx`) so children see friendly characters now. They are placeholders, labeled "Draft character art" wherever they appear, and will be replaced by the illustrator's approved sheets. Looks follow the descriptions above and each character's signature color.
- Narration voices are chosen and approved per character (decision 7). Each character's recorded voice and its source are in `public/voices/manifest.json`; see `docs/VOICES.md` (Jay chose ElevenLabs, 2026-12-20; free stand-ins until each voice is approved).
- Each character's educational role and program mentorship can be recorded (`educational_role`, `program_id`, `relationships`).
