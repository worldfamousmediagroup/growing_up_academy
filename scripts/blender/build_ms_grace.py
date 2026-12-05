"""Ms. Grace, the Charm School teacher: the first Academy World character.

DRAFT 3D CHARACTER. Built from simple rounded shapes in the colors of the
approved 2D Charm Crew (src/components/crew.tsx): warm brown skin, dark hair in
a bun, navy dress with gold trim, gold shoes and a gold pendant. The plan is for
an illustrator-led model to replace her later (decision 3).

Four parts, each one draw call (colors are baked into vertex colors):
body (still), head (nods and tilts), arm_l and arm_r (sway and wave). Each part's
origin is its joint, so the animations below turn it at the right place.
Animations (NLA tracks, exported as glTF animations): idle, wave, nod.
She faces -Y in Blender, which is the direction the browser treats as "front".
"""

from __future__ import annotations

import math

import bpy

from gua_lib import _finish, bake_vertex_colors, cylinder, dome, join, sphere

FPS = 24


def cone(name: str, r_bottom: float, r_top: float, depth: float, loc, mat: str):
    bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=r_bottom, radius2=r_top, depth=depth, location=tuple(loc))
    return _finish(bpy.context.object, name, mat, "Scene", smooth=True, bevel=0.03)


def torus(name: str, major: float, minor: float, loc, mat: str):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=28, minor_segments=8, location=tuple(loc))
    return _finish(bpy.context.object, name, mat, "Scene", smooth=True, bevel=0)


def set_origin(obj, point) -> None:
    bpy.context.scene.cursor.location = tuple(point)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.scene.cursor.location = (0, 0, 0)


def part(name: str, pieces, pivot):
    obj = join(name, pieces)
    bake_vertex_colors(obj, "grace")
    set_origin(obj, pivot)
    return obj


def body():
    pieces = []
    for s in (-1, 1):
        pieces.append(sphere(f"g_shoe_{s}", 0.075, (s * 0.1, -0.04, 0.05), "grace_gold", subdivisions=2, scale=(1, 1.5, 0.7)))
        pieces.append(cylinder(f"g_leg_{s}", 0.06, 0.5, (s * 0.1, 0, 0.32), "grace_skin", vertices=12, bevel=0))
    pieces.append(cone("g_skirt", 0.34, 0.2, 0.5, (0, 0, 0.6), "navy"))
    pieces.append(torus("g_belt", 0.2, 0.025, (0, 0, 0.84), "grace_gold"))
    pieces.append(cylinder("g_torso", 0.2, 0.36, (0, 0, 1.0), "navy", vertices=24, bevel=0.04))
    pieces.append(sphere("g_shoulders", 0.2, (0, 0, 1.16), "navy", subdivisions=3, scale=(1.35, 0.85, 0.5)))
    pieces.append(torus("g_collar", 0.085, 0.018, (0, -0.01, 1.24), "grace_gold"))
    pieces.append(sphere("g_pendant", 0.03, (0, -0.17, 1.12), "grace_gold", subdivisions=2))
    pieces.append(cylinder("g_neck", 0.06, 0.14, (0, 0, 1.28), "grace_skin", vertices=12, bevel=0))
    return part("GUA_char_grace_body", pieces, (0, 0, 0))


def head():
    z = 1.52
    pieces = [sphere("g_head", 0.24, (0, 0, z), "grace_skin", subdivisions=3)]
    for s in (-1, 1):
        pieces.append(sphere(f"g_ear_{s}", 0.05, (s * 0.235, 0.01, z - 0.02), "grace_skin", subdivisions=2, scale=(0.6, 1, 1.2)))
        pieces.append(sphere(f"g_earring_{s}", 0.022, (s * 0.24, -0.005, z - 0.09), "grace_gold", subdivisions=1))
        pieces.append(sphere(f"g_eye_{s}", 0.034, (s * 0.085, -0.212, z + 0.01), "eye_dark", subdivisions=2, scale=(1, 0.6, 1.25)))
        pieces.append(sphere(f"g_glint_{s}", 0.011, (s * 0.078, -0.235, z + 0.03), "white", subdivisions=1))
        pieces.append(sphere(f"g_blush_{s}", 0.04, (s * 0.135, -0.19, z - 0.06), "blush", subdivisions=2, scale=(1, 0.4, 0.7)))
        pieces.append(sphere(f"g_brow_{s}", 0.04, (s * 0.09, -0.2, z + 0.085), "grace_hair", subdivisions=1, scale=(1.3, 0.4, 0.3)))
    pieces.append(sphere("g_smile", 0.04, (0, -0.222, z - 0.095), "lip", subdivisions=2, scale=(1.35, 0.4, 0.32)))
    hair = dome("g_hair", 0.27, (0, 0.035, z + 0.0), "grace_hair")
    hair.rotation_euler = (math.radians(-22), 0, 0)
    pieces.append(sphere("g_hair_back", 0.25, (0, 0.06, z - 0.03), "grace_hair", subdivisions=3, scale=(1.03, 0.95, 0.95)))
    pieces.append(hair)
    pieces.append(sphere("g_bun", 0.12, (0, 0.03, z + 0.31), "grace_hair", subdivisions=3))
    pieces.append(torus("g_bun_band", 0.085, 0.02, (0, 0.03, z + 0.225), "grace_gold"))
    return part("GUA_char_grace_head", pieces, (0, 0, 1.3))


def arm(side: str, s: int):
    # s = -1 is her right arm (she faces -Y, so her right is -X).
    shoulder = (s * 0.27, 0, 1.17)
    pieces = [
        sphere(f"g_shoulder_{side}", 0.075, shoulder, "navy", subdivisions=2),
        cylinder(f"g_sleeve_{side}", 0.062, 0.42, (s * 0.3, 0, 0.95), "navy", vertices=12, bevel=0.02, rot=(0, s * -0.12, 0)),
        cylinder(f"g_cuff_{side}", 0.066, 0.05, (s * 0.322, 0, 0.75), "grace_gold", vertices=12, bevel=0, rot=(0, s * -0.12, 0)),
        cylinder(f"g_wrist_{side}", 0.045, 0.08, (s * 0.327, 0, 0.7), "grace_skin", vertices=10, bevel=0),
        sphere(f"g_hand_{side}", 0.068, (s * 0.33, -0.01, 0.63), "grace_skin", subdivisions=2, scale=(0.9, 0.8, 1.1)),
    ]
    return part(f"GUA_char_grace_arm_{side}", pieces, shoulder)


def keyframes(obj, track: str, keys: list[tuple[int, tuple[float, float, float]]]) -> None:
    """Rotation keys on one object, stored as an NLA track named after the animation."""
    obj.animation_data_create()
    for frame, rot in keys:
        obj.rotation_euler = rot
        obj.keyframe_insert("rotation_euler", frame=frame)
    action = obj.animation_data.action
    action.name = f"{track}_{obj.name}"
    obj.animation_data.action = None
    nla = obj.animation_data.nla_tracks.new()
    nla.name = track
    nla.strips.new(track, keys[0][0], action)
    obj.rotation_euler = (0, 0, 0)


def animate(head_obj, arm_l, arm_r) -> None:
    bpy.context.scene.render.fps = FPS
    # idle: 4 seconds, a gentle head tilt and a little arm sway, looping.
    keyframes(head_obj, "idle", [(1, (0, 0, 0)), (25, (0.03, 0, 0.05)), (49, (0, 0, 0)), (73, (0.03, 0, -0.04)), (97, (0, 0, 0))])
    keyframes(arm_l, "idle", [(1, (0, 0, 0)), (49, (0.04, -0.03, 0)), (97, (0, 0, 0))])
    keyframes(arm_r, "idle", [(1, (0, 0, 0)), (49, (0.04, 0.03, 0)), (97, (0, 0, 0))])
    # wave: her right arm goes up, waves three times and comes down (about 2 seconds).
    keyframes(arm_r, "wave", [(1, (0, 0, 0)), (10, (0, 2.55, 0)), (16, (0, 2.85, 0)), (22, (0, 2.45, 0)), (28, (0, 2.85, 0)), (34, (0, 2.45, 0)), (40, (0, 2.6, 0)), (50, (0, 0, 0))])
    # nod: two small, warm nods ("yes, well done").
    keyframes(head_obj, "nod", [(1, (0, 0, 0)), (7, (0.2, 0, 0)), (13, (0, 0, 0)), (19, (0.16, 0, 0)), (25, (0, 0, 0))])


def build() -> None:
    root = bpy.data.objects.new("GUA_char_ms_grace", None)
    bpy.context.scene.collection.objects.link(root)
    b = body()
    h = head()
    al = arm("l", 1)
    ar = arm("r", -1)
    for obj in (b, h, al, ar):
        obj.parent = root
    animate(h, al, ar)
