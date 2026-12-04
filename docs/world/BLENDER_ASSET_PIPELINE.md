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

## Not yet

Textures and KTX2 compression (the courtyard uses colors only), baked lighting, rigged characters and animation export arrive with the first textured and animated assets in Phase Two and Three.
