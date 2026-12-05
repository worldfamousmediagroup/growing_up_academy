"""Build every Academy World asset: source .blend, GLB, thumbnail, preview, manifest entry.

    pip install bpy==5.3.0          # Blender as a Python module, build side only
    python3 scripts/blender/build_all.py [--preview]

Outputs (paths relative to the repo root):
- assets/3d/source/blender/<id>.blend   editable source (compressed)
- assets/3d/build/<id>.raw.glb          unoptimized export (ignored by git)
- public/world/thumbnails/<id>.jpg       512 px thumbnail for the admin
- assets/3d/build/previews/<id>.png      1600x900 preview render (--preview)
- assets/3d/build/<id>.stats.json        triangle count etc., read by the manifest step
Then run `node scripts/asset-export/optimize.mjs` to compress and register.
"""

from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

import bpy  # noqa: E402

import gua_lib as g  # noqa: E402

ASSETS = {
    "courtyard": {
        "module": "build_courtyard",
        "thumb_cam": ((46, -56, 46), (0, 4, 2)),
        "preview_cam": ((10, -46, 11), (0, 8, 4)),
        "overview_cam": ((0, -78, 70), (0, 0, 0)),
    },
    "restaurant": {
        "module": "build_restaurant",
        "thumb_cam": ((9, -17, 15), (0, 1, 0)),
        "preview_cam": ((3, -16, 9), (0, 2, 0.5)),
    },
    "grocery": {
        "module": "build_grocery",
        "thumb_cam": ((8, -15, 14), (0, 0.5, 0)),
        "preview_cam": ((2, -14, 8), (0, 1, 0.5)),
    },
    "ms_grace": {
        "module": "build_ms_grace",
        "thumb_cam": ((0.9, -2.6, 1.35), (0, 0, 1.0)),
        "preview_cam": ((1.2, -3.6, 1.5), (0, 0, 0.95)),
        "lens": 50,
    },
}
# The Charm Crew kids (build_crew.py), one asset each, sharing Ms. Grace's animations.
for _slug in ("jordan", "maya", "cameron", "sofia", "elijah"):
    ASSETS[f"crew_{_slug}"] = {
        "module": "build_crew",
        "args": (_slug,),
        "thumb_cam": ((0.6, -1.9, 0.95), (0, 0, 0.68)),
        "preview_cam": ((0.9, -3.4, 1.05), (0, 0, 0.62)),
        "lens": 50,
    }


def main() -> None:
    preview = "--preview" in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    for asset_id, cfg in ASSETS.items():
        if only and asset_id not in only:
            continue
        g.reset_scene()
        module = __import__(cfg["module"])
        module.build(*cfg.get("args", ()))
        g.light_rig()
        tris = g.triangle_count()
        g.save_blend(os.path.join(ROOT, "assets/3d/source/blender", f"{asset_id}.blend"))
        g.export_glb(os.path.join(ROOT, "assets/3d/build", f"{asset_id}.raw.glb"))
        thumb = g.camera("GUA_Cam_Thumb", *cfg["thumb_cam"], lens=cfg.get("lens", 30))
        g.render(os.path.join(ROOT, "public/world/thumbnails", f"{asset_id}.jpg"), thumb, 512, 512, samples=24, jpeg=True)
        if preview:
            cam = g.camera("GUA_Cam_Preview", *cfg["preview_cam"], lens=cfg.get("lens", 28))
            g.render(os.path.join(ROOT, "assets/3d/build/previews", f"{asset_id}.png"), cam, 1600, 900, samples=64)
            if "overview_cam" in cfg:
                top = g.camera("GUA_Cam_Overview", *cfg["overview_cam"], lens=24)
                g.render(os.path.join(ROOT, "assets/3d/build/previews", f"{asset_id}_overview.png"), top, 1600, 1000, samples=32)
        g.write_json(
            os.path.join(ROOT, "assets/3d/build", f"{asset_id}.stats.json"),
            {"id": asset_id, "triangles": tris, "blender": bpy.app.version_string},
        )
        print(f"built {asset_id}: {tris} triangles")


if __name__ == "__main__":
    main()
