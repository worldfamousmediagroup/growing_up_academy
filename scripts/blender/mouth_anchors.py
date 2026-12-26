"""
Where to put the talking mouth on each Meshy character (Academy World).

Meshy characters have their mouth painted into the texture and no mouth
shapes, so the world draws a small cartoon mouth opening over the painted one
while a character speaks (src/world/characters/TalkingMouth.ts). This script
turns the mouth positions picked by eye (scripts/blender/mouth_points.json)
into a point on the face, the direction the face points there, the mouth width
and the lip color, in the model's own glTF coordinates (Y up, facing +Z), on
the undeformed (bind pose) body:

    .venv-blender/bin/python scripts/blender/mouth_anchors.py           # writes src/world/mouths.json
    .venv-blender/bin/python scripts/blender/mouth_anchors.py --render  # front views to pick from, in /tmp/mouth

It reads the slimmed characters in assets/3d/build/<id>.raw.glb (made by
import_meshy.py), so run it after re-importing a character.
"""

from __future__ import annotations

import json
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
POINTS = os.path.join(ROOT, "scripts", "blender", "mouth_points.json")
OUT = os.path.join(ROOT, "src", "world", "mouths.json")
SIDE = 512  # view size in pixels
SPAN = 0.2  # view size in metres


def load(asset_id: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "assets", "3d", "build", f"{asset_id}.raw.glb"))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    body = next(o for o in bpy.data.objects if o.type == "MESH" and o.visible_get() and len(o.data.vertices) > 1000)
    head = next(b for b in arm.data.bones if b.name.endswith("Head"))
    return arm, body, arm.matrix_world @ head.head_local


def render(asset_id: str, above: float) -> None:
    _, _, hw = load(asset_id)
    cam_data = bpy.data.cameras.new("view")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = SPAN
    cam = bpy.data.objects.new("view", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = (hw.x, -3, hw.z + above)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc = bpy.context.scene
    sc.camera = cam
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
    sc.render.resolution_x = sc.render.resolution_y = SIDE
    os.makedirs("/tmp/mouth", exist_ok=True)
    sc.render.filepath = f"/tmp/mouth/{asset_id}.png"
    bpy.ops.render.render(write_still=True)


def lip_color(body, uv_hit, face_index: int) -> str:
    """The painted color just below the mouth line, darkened a little for the lip rim."""
    mat = body.data.materials[body.data.polygons[face_index].material_index]
    tex = next((n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "normal" not in n.image.name.lower()), None)
    if tex is None or uv_hit is None:
        return "#8a3b33"
    w, h = tex.size
    px = list(tex.pixels)
    x = min(w - 1, max(0, int(uv_hit.x * w)))
    y = min(h - 1, max(0, int(uv_hit.y * h)))
    i = (y * w + x) * 4
    r, g, b = px[i : i + 3]
    to8 = lambda c: max(0, min(255, int(((c ** (1 / 2.2)) if c > 0 else 0) * 255 * 0.72)))
    return f"#{to8(r):02x}{to8(g):02x}{to8(b):02x}"


def anchor(asset_id: str, p: dict) -> dict:
    _, body, hw = load(asset_id)
    k = SPAN / SIDE
    x = hw.x + (p["x"] - SIDE / 2) * k
    z = hw.z + p["above_head"] - (p["y"] - SIDE / 2) * k
    deps = bpy.context.evaluated_depsgraph_get()
    ev = body.evaluated_get(deps)
    mw = body.matrix_world

    def cast(cx: float, cz: float):
        return bpy.context.scene.ray_cast(deps, Vector((cx, -3, cz)), Vector((0, 1, 0)))

    def to_bind(loc: Vector, index: int) -> Vector:
        """The same point on the undeformed body. Meshy's rest pose bends the body
        a little away from its bind pose, and the browser places things by the bind
        pose, so anchors are given there (each corner of the hit face, weighted by
        closeness, carried over with its offset)."""
        poly = ev.data.polygons[index]
        total = Vector()
        weight = 0.0
        for vi in poly.vertices:
            here = mw @ ev.data.vertices[vi].co
            w = 1 / max((here - loc).length, 1e-5)
            total += (mw @ body.data.vertices[vi].co + (loc - here)) * w
            weight += w
        return total / weight

    hit, loc, _, index, _, _ = cast(x, z)
    if not hit:
        sys.exit(f"{asset_id}: no face at the mouth point")
    center = to_bind(loc, index)
    # Face direction over the mouth area, from points on either side and above/below.
    half = p["width"] * k / 2
    pts = {}
    for name, (dx, dz) in {"l": (-half, 0), "r": (half, 0), "t": (0, 0.012), "b": (0, -0.012)}.items():
        ok, at, _, i, _, _ = cast(x + dx, z + dz)
        if not ok:
            sys.exit(f"{asset_id}: the mouth is too close to the edge of the face")
        pts[name] = to_bind(at, i)
    across = (pts["r"] - pts["l"]).normalized()
    n = across.cross(pts["t"] - pts["b"]).normalized()
    if n.y > 0:  # make it point out of the face (-Y in Blender)
        n = -n
    loc = center
    # Lip color: the painted lower lip, a little below the mouth line.
    ok, below, _, index, obj, _ = cast(x, z - 0.006)
    poly = ev.data.polygons[index]
    uv_layer = ev.data.uv_layers.active
    best = min(poly.loop_indices, key=lambda li: (mw @ ev.data.vertices[ev.data.loops[li].vertex_index].co - below).length)
    uv = uv_layer.data[best].uv if uv_layer else None
    # Blender (Z up, facing -Y) to glTF (Y up, facing +Z): (x, y, z) -> (x, z, -y).
    r = lambda v: round(v, 4)
    return {
        "position": [r(loc.x), r(loc.z), r(-loc.y)],
        "normal": [r(n.x), r(n.z), r(-n.y)],
        "width": r(p["width"] * k),
        "lip": lip_color(body, uv, index),
    }


def main() -> None:
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    points = {k: v for k, v in json.load(open(POINTS, encoding="utf-8")).items() if not k.startswith("_")}
    if "--render" in args:
        for asset_id, p in points.items():
            render(asset_id, p["above_head"])
        print("front views in /tmp/mouth")
        return
    out = {"_note": "Made by scripts/blender/mouth_anchors.py from scripts/blender/mouth_points.json. Model coordinates (glTF, metres)."}
    for asset_id, p in points.items():
        out[asset_id] = anchor(asset_id, p)
        print(asset_id, out[asset_id])
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=2)
        fh.write("\n")


if __name__ == "__main__":
    main()
