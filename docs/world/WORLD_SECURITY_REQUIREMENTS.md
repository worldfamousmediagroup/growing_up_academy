# World security and child safety requirements

Academy World launches as a private, single-player space with no way for a child to reach another person.

## Never built without separate approval

Public multiplayer, chat, voice, video, friend lists, public profiles, trading, user-made content, ads, real-money purchases, random or paid rewards, AI conversations with children.

## Data

- Stored: mission answers, checkpoints, settings, avatar choices, minutes spent.
- Never stored: movement paths, camera positions, click rates or anything like a recording.
- No guessing of disabilities or behavior from play.
- New tables follow existing rules: row-level security, children reach only their own rows through their device session, parents their household, staff changes in the audit log, included in data export and deletion.

## Trust

- The browser is never trusted for completion or rewards: database functions check every step and grant once.
- Uploaded 3D files: GLB only, size and content checked, never executed. Blender and its Python never run on the website.
- Content Security Policy: `'wasm-unsafe-eval'` (physics and mesh decompression bundled with the site; it does not allow `eval`), `worker-src 'self' blob:` and `connect-src blob:` for textures packed inside the site's own files. No third-party hosts were added.
- Digital Safety missions use pretend, built-in screens; nothing loads from the open internet.

## Before public launch

Children's privacy legal review (COPPA), security review, accessibility specialist review and family usability testing.
