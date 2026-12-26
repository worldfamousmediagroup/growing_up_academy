"""
Bring a Meshy character into Academy World.

Meshy (meshy.ai) makes a textured, rigged 3D character from approved 2D art.
Its files are far too heavy for an iPad, so this script slims one down to the
character budget (docs/world/WORLD_PERFORMANCE_BUDGETS.md) and writes the raw
file that scripts/asset-export/optimize.mjs finishes:

    .venv-blender/bin/python scripts/blender/import_meshy.py crew_jordan_meshy 1.35 \\
        idle=Jordan_animate.glb:Idle wave=Jordan_animate.glb:Wave_One_Hand
    # or, one Meshy download per animation:
    #   idle=Jordan_Idle.glb wave=Jordan_Wave.glb
    node scripts/asset-export/optimize.mjs

Arguments: the asset id, the character's height in metres (feet to top of
hair), then one clip=file[:MeshyAnimationName[@first-last]] per clip. The
first file gives the character; each clip is renamed to the name the world
plays (idle, wave, nod, talk), and every other animation is dropped. @first-last
keeps only those frames, so one long Meshy clip can give a short nod and a
longer talking loop.

What it does:
1. Joins the body into one mesh and one material (one draw call).
2. Reduces it to about 14,000 triangles with Blender's Decimate (Collapse),
   which keeps the skin weights so the rig still bends it.
3. Shrinks every texture to 1024 px and drops the ones the world does not use
   (metal/roughness), keeping colour and the normal map.
4. Scales the character to the given height, with the feet on the ground (Y = 0)
   and never below it in any clip
   and facing the same way as the other Crew (-Y in Blender, +Z in the browser).
5. Names every node GUA_* (the asset naming rule) and keeps the animation
   paths working.

The original Meshy files are never changed and are not kept in the repository:
only the slimmed result is. The source of truth is the character in the Meshy
account; download it again to rebuild.
"""

from __future__ import annotations

import json
import math
import os
import re
import sys

import bpy
from mathutils import Quaternion, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TARGET_TRIANGLES = 14000
TEXTURE_SIDE = 1024


def reset() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(path: str) -> list[bpy.types.Object]:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def clean(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9_.]", "_", name)


def triangles(obj: bpy.types.Object) -> int:
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def lowest_point(body: bpy.types.Object, arm: bpy.types.Object, action: bpy.types.Action) -> float:
    """The lowest point of the skinned body across one clip (world Z)."""
    ad = arm.animation_data or arm.animation_data_create()
    before = ad.action
    ad.action = action
    f0, f1 = (int(f) for f in action.frame_range)
    low = math.inf
    for f in range(f0, f1 + 1, max(1, (f1 - f0) // 12)):
        bpy.context.scene.frame_set(f)
        ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        low = min(low, min((ev.matrix_world @ v.co).z for v in ev.data.vertices))
    ad.action = before
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.scene.frame_set(0)
    return low


def main(asset_id: str, height: float, clips: list[tuple[str, str, str]]) -> None:
    reset()
    first_file = clips[0][1]
    objs = import_glb(first_file)
    arm = next((o for o in objs if o.type == "ARMATURE"), None)
    # The glTF importer adds a bone-shape mesh in "glTF_not_exported": skip it.
    meshes = [o for o in objs if o.type == "MESH" and not any(c.name.startswith("glTF_not_exported") for c in o.users_collection)]
    if not meshes:
        sys.exit(f"{first_file} has no mesh")

    # --- Animations, renamed to the world's clip names (idle, wave, nod, walk). ---
    # Meshy can put every animation in one file ("All added, single file") or one per file.
    actions: dict[str, bpy.types.Action] = {}
    sources: dict[tuple[str, str], bpy.types.Action] = {}  # a Meshy clip can feed two world clips
    for clip, path, source in clips:
        source, _, span = source.partition("@")
        pick = sources.get((path, source))
        if pick is None:
            if path != first_file:
                extra = import_glb(path)
            found = [a for a in bpy.data.actions if a not in actions.values()]
            if source:
                pick = next((a for a in found if a.name == source), None) or next((a for a in found if source.lower() in a.name.lower()), None)
            elif found:
                pick = found[-1]
            if path != first_file:
                for o in extra:
                    bpy.data.objects.remove(o, do_unlink=True)
            if pick is None:
                print(f"  {clip}: no animation {source or ''} found, skipped")
                continue
            sources[(path, source)] = pick
        if pick in actions.values() or span:
            pick = pick.copy()
        if span:
            # clip=file.glb:Name@first-last keeps only those frames (e.g. the first nod of a long gesture).
            lo, hi = (float(v) for v in span.split("-"))
            for fc in all_fcurves(pick):
                for kp in reversed(list(fc.keyframe_points)):
                    if kp.co[0] < lo or kp.co[0] > hi:
                        fc.keyframe_points.remove(kp)
                for kp in fc.keyframe_points:
                    kp.co[0] -= lo
                    kp.handle_left[0] -= lo
                    kp.handle_right[0] -= lo
                fc.update()
            pick.frame_range = (0, hi - lo)
        pick.name = clip
        pick.use_fake_user = True
        actions[clip] = pick
    if "idle" in actions:
        print(f"  idle: calmed the turning of {calm_clip(actions['idle'])} bones")
    # Drop the clips the world does not use (Meshy adds running and walking by itself).
    for a in list(bpy.data.actions):
        if a not in actions.values():
            bpy.data.actions.remove(a)

    # --- Mesh: one object, one material, about 14k triangles. ---
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.hide_set(False)
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    before = triangles(body)
    if before > TARGET_TRIANGLES:
        dec = body.modifiers.new("decimate", "DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = TARGET_TRIANGLES / before
        dec.use_collapse_triangulate = True
        # Decimate must run before the skin so it is applied to the rest pose.
        while body.modifiers.find("decimate") > 0:
            bpy.ops.object.modifier_move_up(modifier="decimate")
        bpy.ops.object.modifier_apply(modifier="decimate")
    after = triangles(body)
    print(f"  triangles {before} -> {after}")

    while len(body.data.materials) > 1:
        body.data.materials.pop(index=len(body.data.materials) - 1)
    mat = body.data.materials[0] if body.data.materials else None
    if mat and mat.use_nodes:
        mat.name = f"GUA_MAT_{asset_id}"
        tree = mat.node_tree
        bsdf = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf:
            for socket in ("Metallic", "Roughness"):
                for link in list(bsdf.inputs[socket].links):
                    tree.links.remove(link)
            bsdf.inputs["Metallic"].default_value = 0.0
            bsdf.inputs["Roughness"].default_value = 0.8
    for img in bpy.data.images:
        if img.users == 0 or img.size[0] == 0:
            continue
        w, h = img.size
        side = max(w, h)
        if side > TEXTURE_SIDE:
            k = TEXTURE_SIDE / side
            img.scale(max(1, int(w * k)), max(1, int(h * k)))
        img.name = clean(f"GUA_TEX_{asset_id}_{img.name}")
    for img in [i for i in bpy.data.images if i.users == 0]:
        bpy.data.images.remove(img)

    # --- Size and placement. ---
    root = arm or body
    bpy.context.view_layer.update()
    pts = [body.matrix_world @ Vector(c) for c in body.bound_box]
    low = min(p.z for p in pts)
    tall = max(p.z for p in pts) - low
    k = height / tall
    root.scale = tuple(s * k for s in root.scale)
    bpy.context.view_layer.update()
    pts = [body.matrix_world @ Vector(c) for c in body.bound_box]
    root.location.z -= min(p.z for p in pts)
    print(f"  height {tall:.3f} -> {height:.3f} (x{k:.4f})")
    # The skinned body sits lower than its bare mesh (Meshy's bind pose differs a
    # little), and waving or nodding bends the knees a bit more. Lift the feet so
    # they never go below the ground in any clip (at most a couple of cm above it).
    if arm and actions:
        drop = min(lowest_point(body, arm, a) for a in actions.values())
        root.location.z -= drop
        print(f"  lowest foot {drop:+.3f} across the clips, lifted to 0")

    # --- Names: GUA_* for every node (bones become nodes in glTF). ---
    body.name = f"GUA_char_{asset_id}_body"
    body.data.name = body.name
    if arm:
        arm.name = f"GUA_char_{asset_id}"
        arm.data.name = arm.name
        renames = {}
        for bone in arm.data.bones:
            new = clean(f"GUA_bone_{bone.name}")
            renames[bone.name] = new
        for old, new in renames.items():
            arm.data.bones[old].name = new
        # Bone renames only fix the action assigned to the armature: fix the rest by hand.
        for act in actions.values():
            for fc in all_fcurves(act):
                m = re.match(r'pose\.bones\["(.+?)"\]', fc.data_path)
                if m and m.group(1) in renames:
                    fc.data_path = fc.data_path.replace(f'"{m.group(1)}"', f'"{renames[m.group(1)]}"', 1)
        # Every clip as its own NLA track, so the exporter writes them all.
        ad = arm.animation_data or arm.animation_data_create()
        ad.action = None
        for t in list(ad.nla_tracks):
            ad.nla_tracks.remove(t)
        for clip, act in actions.items():
            track = ad.nla_tracks.new()
            track.name = clip
            strip = track.strips.new(clip, int(act.frame_range[0]), act)
            strip.name = clip
            if hasattr(strip, "action_slot") and act.slots:
                strip.action_slot = act.slots[0]

    out = os.path.join(ROOT, "assets/3d/build", f"{asset_id}.raw.glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    if arm:
        arm.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_lights=False,
        export_cameras=False,
        export_animation_mode="NLA_TRACKS",
        export_image_format="JPEG",
        export_jpeg_quality=88,
    )
    stats = {"blender": bpy.app.version_string, "triangles": after, "clips": list(actions)}
    with open(os.path.join(ROOT, "assets/3d/build", f"{asset_id}.stats.json"), "w") as f:
        json.dump(stats, f, indent=2)
    # No .blend is kept: the source is the character in Meshy, and the Meshy file rebuilds this.
    print(f"wrote {out}: {after} triangles, clips {', '.join(actions)}")


# Meshy's "Idle" looks all around: the body turns up to 90 degrees and the head
# even further, so a character talking to the child keeps showing their back.
# Keep a tenth of that turning (still alive, never looking away).
CALM_BONES = re.compile(r"(Hips|Spine\d?|Neck|Head)$")
CALM_SHARE = 0.1


def calm_clip(act: bpy.types.Action, share: float = CALM_SHARE) -> int:
    """Shrinks a clip's body and head turning toward its first frame (slerp)."""
    groups: dict[str, dict[int, bpy.types.FCurve]] = {}
    moves: list[bpy.types.FCurve] = []
    for fc in all_fcurves(act):
        m = re.match(r'pose\.bones\["(.+?)"\]\.(rotation_quaternion|location)', fc.data_path)
        if not m or not CALM_BONES.search(m.group(1)):
            continue
        if m.group(2) == "rotation_quaternion":
            groups.setdefault(m.group(1), {})[fc.array_index] = fc
        elif m.group(1).endswith("Hips"):
            moves.append(fc)
    for chans in groups.values():
        if len(chans) != 4:
            continue
        keys = [chans[i].keyframe_points for i in range(4)]
        count = min(len(k) for k in keys)
        if not count:
            continue
        first = Quaternion([keys[i][0].co[1] for i in range(4)])
        for j in range(count):
            q = Quaternion([keys[i][j].co[1] for i in range(4)])
            if first.dot(q) < 0:
                q.negate()
            calm = first.slerp(q, share)
            for i in range(4):
                keys[i][j].co[1] = calm[i]
                keys[i][j].handle_left_type = keys[i][j].handle_right_type = "AUTO_CLAMPED"
        for c in chans.values():
            c.update()
    for fc in moves:
        start = fc.keyframe_points[0].co[1] if fc.keyframe_points else 0
        for kp in fc.keyframe_points:
            kp.co[1] = start + (kp.co[1] - start) * share
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
        fc.update()
    return len(groups)


def all_fcurves(act: bpy.types.Action):
    """F-curves of an action, for both the old flat actions and Blender 4.4+ layered ones."""
    if getattr(act, "layers", None):
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    yield from bag.fcurves
    else:
        yield from act.fcurves


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    if len(args) < 3:
        sys.exit(__doc__)
    asset_id, height = args[0], float(args[1])
    # Each clip is clip=file.glb (one animation per file) or clip=file.glb:MeshyName
    # (pick that animation from a file that holds several).
    clips = []
    for a in args[2:]:
        clip, rest = a.split("=", 1)
        path, _, source = rest.partition(".glb:")
        path = path if path.endswith(".glb") else path + ".glb"
        clips.append((clip, os.path.abspath(path), source))
    main(asset_id, height, clips)
