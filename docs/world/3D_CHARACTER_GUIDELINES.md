# 3D character guidelines

The Charm Crew's personalities, ages, growth areas and signature colors come from [../CHARACTER_BIBLE.md](../CHARACTER_BIBLE.md) and do not change. Their 3D looks are new designs that Jay approves before use.

## Route (approved decision 3: option C)

1. Claude builds draft 3D Crew and props on a shared rig, labeled "Draft 3D art".
2. Later, with a separate budget approval, a professional 3D character artist builds Ms. Grace first to set the quality bar (estimate $2,000 to $5,000 per stylized character), then the rest.
3. AI image-to-3D tools are not used for official characters.

## Shared body system

- One rounded, kid-proportioned base: about 3 heads tall for the kids, 5 for Ms. Grace.
- One shared skeleton for every character, the student avatar and the inclusive Crew, so animations are made once.
- Faces by swappable eye and mouth textures (12 expressions), readable on an iPad.

## Reference sheet (per character, approved by Jay)

Front, side, back and three-quarter views; happy, thinking, surprised, proud, worried and calm expressions; outfit details; color swatches; height chart; personality summary.

## Animation set

Idle, walk, run, sit, wave, talk, think, read, point, help, celebrate; wheelchair push, roll and turn. Reduced-motion mode plays calmer versions or still poses.

## Inclusion

Characters with disabilities are complete people with their own interests and goals. Assistive devices (wheelchair, forearm crutches, hearing aids, AAC tablet, glasses, cane) are part of the shared kit. No character is defined by a device or a diagnosis.

## Phase One

Only a draft student stand-in (`src/world/characters/DraftAvatar.tsx`) built from simple shapes and the child's saved avatar colors. It is not final art.

## Phase Three: draft Crew

Jordan, Maya, Cameron, Sofia and Elijah are draft 3D characters built by `scripts/blender/build_crew.py` on Ms. Grace's four-part body (body, head, two arms) with her idle, wave and nod animations. Colors follow `src/components/crew.tsx`; Jordan wears the blue hoodie with a yellow star from the approved redesign references. They stand in the Welcome Plaza (`src/world/crew.ts`) with scripted lines only. All five stay `draft` in `assets/3d/manifests/assets.json` until Jay approves them.
