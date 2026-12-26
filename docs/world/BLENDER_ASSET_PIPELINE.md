# Blender asset pipeline

Every 3D asset is made by a script (or an artist's `.blend` file), checked, compressed and registered by two commands. Nothing reaches students unchecked.

## Setup (build side only)

Blender runs as its official Python module. No Blender install is needed on anyone's computer, and the website never runs Blender.

```
python3 -m venv .venv-blender
.venv-blender/bin/pip install bpy==5.3.0      # Blender 5.3, Python 3.13
```

## Build

```
.venv-blender/bin/python scripts/blender/build_all.py --preview   # or: build_all.py courtyard
node scripts/asset-export/optimize.mjs
```

1. **Build** (`build_<id>.py`): shapes from `gua_lib.py`, approved colors from `PALETTE`, standard sun-and-sky light rig.
2. **Save** the editable source to `assets/3d/source/blender/<id>.blend`.
3. **Render** a 512 px thumbnail (`public/world/thumbnails/<id>.jpg`) and, with `--preview`, a 1600x900 preview for approval (`assets/3d/build/previews/`, not committed).
4. **Export** GLB to `assets/3d/build/<id>.raw.glb` (not committed).
5. **Optimize** (`optimize.mjs`): pulls collision shapes and markers out into `src/world/scenes/<id>.scene.json`, then dedups, instances repeated objects, merges meshes by material, and compresses with Meshopt.
6. **Check** against the budget for its category (`scripts/asset-validation/budgets.mjs`); a failure stops the build.
7. **Register** in `assets/3d/manifests/assets.json`. A rebuild never changes `approval`, `license`, `program` or `name`: people set those.

## Naming rules

| Name | Meaning |
| --- | --- |
| `GUA_<category>_<name>` | Visible object (`env`, `bldg`, `prop`, `sky`, `char`) |
| `GUA_MAT_<color>` | Material; one per palette color. The browser reads material names to decide shadows, so clouds and hills have their own |
| `COL_<name>` | Invisible collision shape, with `collider`, `size` and `yaw` properties |
| `HOT_<id>` | A place a child can visit; `label`, `kind` (`look`, `door`, `map`) |
| `SPAWN`, `LOGO_SLOT` | Player start; where the browser places the approved logo, flat and unchanged |

1 unit = 1 meter. Children are about 1.3 m tall.

## Registry fields

`id, name, category, program, license, approval (draft, in_review, approved, retired), source, buildScript, file, thumbnail, version (content hash), bytes, triangles, drawCalls, maxTextureSize, animations, blender, builtAt`.

## Licensing

Default is original work made in this repository. Third-party assets only under CC0 (for example Poly Haven, Kenney), with the license link recorded. No unknown owners. Paid packs, plugins and services need Jay's authorization first.

## Storage

Compressed GLB, thumbnails and small `.blend` sources live in the repo. When sources grow past about 50 MB in total, move `.blend` and texture sources to Git LFS (check the current GitHub allowance first). Serving files from Cloudflare R2 is planned past about 1,000 students and needs Jay's OK then.

## Characters (Phase Two)

Ms. Grace (`build_ms_grace.py`) is built from parts (body, head, arms) under one root, with colors baked into vertex colors so each part is one draw call. Animations (idle, wave, nod) are NLA tracks exported as glTF animations. Characters skip flatten/instance/join in `optimize.mjs` so their parts and animations survive.

## Gotchas

- `dedup` must not merge materials: walls fade by material name (`GUA_MAT_wall_n` and so on) and shadows are chosen by material name too.
- Put each object's origin at the floor (`ground_origin`) or it sinks into the floor.
- Indoor rooms have no ceiling; walls between the camera and the child fade out.

## Characters from Meshy (2026-12-20)

Meshy (meshy.ai) turns the approved painted Crew art into textured, rigged, animated characters. The whole Crew and Ms. Grace now come from Meshy (`crew_<name>_meshy`, `ms_grace_meshy`); the blocky drafts (`crew_<name>`, `ms_grace`) stay in the repository but the world no longer shows them. All stay labeled draft until Jay approves them.

1. In Meshy: Image to 3D from the cut front, side and back pictures (`assets/3d/source/meshy/<name>/`), Multi-view on, Pose A-Pose, License Private (paid plan).
2. Animate, Rig: remesh to 10K triangles first, then Humanoid. Add Idle, Wave One Hand and Agree Gesture (the nod).
3. Download: glb, Mixamo skeleton, All Added, Single file.
4. `.venv-blender/bin/python scripts/blender/import_meshy.py crew_maya_meshy 1.30 idle=FILE.glb:Idle wave=FILE.glb:Wave_One_Hand nod=FILE.glb:Agree_Gesture`, then `node scripts/asset-export/optimize.mjs`. The script keeps one mesh and one material, shrinks textures to 1024 px, drops metal/roughness, names everything GUA_* and keeps only the clips the world plays. Each result is about 1 MB, 10,000 triangles, 1 draw call.

Heights (feet to top of hair): Jordan 1.35, Sofia 1.34, Maya 1.30, Cameron 1.26, Elijah 1.20, Ms. Grace 1.72. Every Meshy character shares the same Mixamo skeleton, so a clip can come from another character's file: Jordan's nod is Sofia's Agree Gesture.

The Meshy files are not kept in the repository; the characters live in the Meshy account.

## Talking characters (2026-12-26)

- Meshy characters have no mouth shapes or jaw bone, so the world draws a cartoon mouth (`src/world/characters/TalkingMouth.ts`) on a small plane fixed to the Head bone, shown only while the character speaks.
- `scripts/blender/mouth_anchors.py` finds each mouth (picked points in `mouth_points.json`, `--render` makes front views) and writes `src/world/mouths.json` in bind-pose coordinates. Meshy's rest pose is about 9 cm off its bind pose at the face; three.js places things by the bind pose, so always convert. Re-run it after any re-import.
- `import_meshy.py` calms Meshy's Idle (the body and head turned up to 90 degrees, showing their backs) to a tenth of its turning, lifts every clip so feet never sink, and `Clip@first-last` cuts frames: `nod` is the first 2.5 s of Agree_Gesture, `talk` is the whole gesture, played while a character speaks (not with "Less movement").

## Not yet

Textures and KTX2 compression (everything uses colors only), baked lighting and bone rigs arrive with the first textured assets and the artist's Ms. Grace.
