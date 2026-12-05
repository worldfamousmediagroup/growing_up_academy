"""The Charm Crew kids as draft 3D characters: Jordan, Maya, Cameron, Sofia, Elijah.

DRAFT 3D CHARACTERS, labeled "Draft 3D art" until Jay approves them. Built
from simple rounded shapes on the same four-part body as Ms. Grace
(build_ms_grace.py), so they share her animations (idle, wave, nod):
body (still), head (nods and tilts), arm_l and arm_r (sway and wave).

Looks follow the approved 2D Charm Crew (src/components/crew.tsx) and the
character bible's ages and signature colors. Jordan wears the blue hoodie
with a small yellow star from the approved redesign references
(design/documentation/ASSET_INVENTORY.md), which win where they differ.

Kids are about three heads tall (docs/world/3D_CHARACTER_GUIDELINES.md).
Each kid faces -Y in Blender, which the browser treats as "front".
"""

from __future__ import annotations

import math

import bpy

from build_ms_grace import animate, cone, set_origin, torus
from gua_lib import PALETTE, bake_vertex_colors, cylinder, dome, join, sphere

# Colors per kid (sRGB hex). Names become palette entries "<slug>_<part>".
CREW: dict[str, dict] = {
    "jordan": {
        "age": 12, "scale": 1.04, "hair_style": "curly_short",
        "skin": "#8D5A3B", "hair": "#1E1410", "outfit": "#0A6FC9", "trim": "#FFD21F", "pants": "#3D5A80", "shoes": "#F7F7F7",
        "hoodie": True, "star": True,
    },
    "maya": {
        "age": 11, "scale": 1.0, "hair_style": "wavy",
        "skin": "#C98B5F", "hair": "#3A2218", "outfit": "#E8735A", "trim": "#FFD166", "pants": "#5B2A86", "shoes": "#5B2A86",
        "lashes": True, "belt": True,
    },
    "cameron": {
        "age": 10, "scale": 0.97, "hair_style": "spiky",
        "skin": "#F3CBA5", "hair": "#D9622B", "outfit": "#2E9C93", "trim": "#FFFFFF", "pants": "#3D5A80", "shoes": "#E8735A",
        "freckles": True, "ring": True,
    },
    "sofia": {
        "age": 12, "scale": 1.03, "hair_style": "ponytail",
        "skin": "#DDA77E", "hair": "#22160F", "outfit": "#D9A441", "trim": "#FFFFFF", "pants": "#1F2A4D", "shoes": "#E8735A",
        "lashes": True, "collar": True,
    },
    "elijah": {
        "age": 9, "scale": 0.92, "hair_style": "curly",
        "skin": "#5E3B26", "hair": "#140D09", "outfit": "#6FB7E8", "trim": "#FFFFFF", "pants": "#3B4A6B", "shoes": "#F2C14E",
        "glasses": True, "collar": True,
    },
}

HEAD_Z = 0.98
HEAD_R = 0.22
SHOULDER_Z = 0.71


def shade(hex_color: str, amt: float) -> str:
    """Darker (amt < 0) or lighter (amt > 0) version of a hex color."""
    n = int(hex_color[1:], 16)
    ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    ch = [round(c + (255 - c) * amt) if amt > 0 else round(c * (1 + amt)) for c in ch]
    return "#" + "".join(f"{max(0, min(255, c)):02X}" for c in ch)


def register_colors(slug: str, look: dict) -> dict[str, str]:
    """Add the kid's colors to the palette and return part -> material name."""
    names = {}
    for key in ("skin", "hair", "outfit", "trim", "pants", "shoes"):
        names[key] = f"{slug}_{key}"
        PALETTE[names[key]] = look[key]
    names["freckle"] = f"{slug}_freckle"
    PALETTE[names["freckle"]] = shade(look["skin"], -0.3)
    names["lip"] = f"{slug}_lip"
    PALETTE[names["lip"]] = shade(look["skin"], -0.45)
    return names


def star(name: str, outer: float, loc, mat: str):
    """A flat five-point star facing -Y (front), with a little thickness."""
    import bmesh

    from gua_lib import _finish

    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    center = bm.verts.new((0, 0, 0))
    ring = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = outer if i % 2 == 0 else outer * 0.45
        ring.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    for i in range(10):
        bm.faces.new((center, ring[(i + 1) % 10], ring[i]))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = tuple(loc)
    solid = obj.modifiers.new("thick", "SOLIDIFY")
    solid.thickness = 0.012
    return _finish(obj, name, mat, "Scene", smooth=False, bevel=0)


def part(name: str, pieces, pivot):
    obj = join(name, pieces)
    bake_vertex_colors(obj, "crew")
    set_origin(obj, pivot)
    return obj


def body(slug: str, look: dict, c: dict[str, str]):
    p = []
    for s in (-1, 1):
        p.append(sphere(f"{slug}_shoe_{s}", 0.068, (s * 0.085, -0.035, 0.045), c["shoes"], subdivisions=2, scale=(1, 1.5, 0.7)))
        p.append(cylinder(f"{slug}_leg_{s}", 0.058, 0.36, (s * 0.085, 0, 0.25), c["pants"], vertices=12, bevel=0))
    p.append(sphere(f"{slug}_hips", 0.15, (0, 0, 0.44), c["pants"], subdivisions=3, scale=(1.12, 0.85, 0.6)))
    p.append(cylinder(f"{slug}_torso", 0.165, 0.3, (0, 0, 0.58), c["outfit"], vertices=24, bevel=0.04))
    p.append(sphere(f"{slug}_shoulders", 0.165, (0, 0, SHOULDER_Z), c["outfit"], subdivisions=3, scale=(1.3, 0.85, 0.5)))
    p.append(cylinder(f"{slug}_neck", 0.05, 0.1, (0, 0, 0.78), c["skin"], vertices=12, bevel=0))
    if look.get("hoodie"):
        # Hood resting behind the neck, and the hem band.
        hood = torus(f"{slug}_hood", 0.12, 0.045, (0, 0.06, 0.76), c["outfit"])
        hood.rotation_euler = (math.radians(70), 0, 0)
        p.append(hood)
        p.append(torus(f"{slug}_hem", 0.165, 0.025, (0, 0, 0.45), c["outfit"]))
        for s in (-1, 1):
            p.append(cylinder(f"{slug}_string_{s}", 0.008, 0.12, (s * 0.04, -0.165, 0.66), c["trim"], vertices=6, bevel=0))
    if look.get("star"):
        p.append(star(f"{slug}_star", 0.05, (0.07, -0.168, 0.62), c["trim"]))
    if look.get("belt"):
        p.append(torus(f"{slug}_belt", 0.165, 0.022, (0, 0, 0.47), c["trim"]))
    if look.get("ring"):
        ring = torus(f"{slug}_logo", 0.045, 0.012, (0, -0.168, 0.6), c["trim"])
        ring.rotation_euler = (math.radians(90), 0, 0)
        p.append(ring)
    if look.get("collar"):
        p.append(torus(f"{slug}_collar", 0.07, 0.018, (0, -0.005, 0.765), c["trim"]))
    return part(f"GUA_char_{slug}_body", p, (0, 0, 0))


def hair(slug: str, style: str, mat: str):
    z = HEAD_Z
    p = []
    cap = dome(f"{slug}_hair_cap", HEAD_R + 0.018, (0, 0.03, z + 0.01), mat)
    cap.rotation_euler = (math.radians(-24), 0, 0)
    back = sphere(f"{slug}_hair_back", HEAD_R + 0.008, (0, 0.05, z - 0.01), mat, subdivisions=3, scale=(1.03, 0.95, 0.95))
    p += [back, cap]
    if style in ("curly", "curly_short"):
        # Little curls over the top and back of the head.
        bump = 0.055 if style == "curly" else 0.045
        lift = 0.03 if style == "curly" else 0.012
        for ring, (elev, count) in enumerate(((75, 1), (52, 7), (28, 11), (6, 12))):
            for i in range(count):
                a = math.radians(i * 360 / count + ring * 13)
                e = math.radians(elev)
                x = math.cos(e) * math.cos(a)
                y = math.cos(e) * math.sin(a)
                zz = math.sin(e)
                if y < -0.55 and elev < 40:
                    continue  # keep the face clear
                r = HEAD_R + lift
                p.append(sphere(f"{slug}_curl_{ring}_{i}", bump, (x * r, 0.03 + y * r, z + 0.02 + zz * r), mat, subdivisions=2))
    elif style == "spiky":
        for i, (dx, dy, tilt_x, tilt_y) in enumerate([(0, 0.02, -0.5, 0), (-0.1, 0.0, -0.3, -0.5), (0.1, 0.0, -0.3, 0.5), (-0.06, 0.12, 0.3, -0.3), (0.06, 0.12, 0.3, 0.3), (0, -0.09, -0.8, 0)]):
            spike = cone(f"{slug}_spike_{i}", 0.08, 0.0, 0.2, (dx, dy, z + HEAD_R + 0.05), mat)
            spike.rotation_euler = (tilt_x, tilt_y, 0)
            p.append(spike)
    elif style == "wavy":
        p.append(sphere(f"{slug}_hair_long", 0.2, (0, 0.1, z - 0.17), mat, subdivisions=3, scale=(1.2, 0.6, 1.45)))
        for s in (-1, 1):
            for j, dz in enumerate((0.0, -0.13, -0.25)):
                p.append(sphere(f"{slug}_wave_{s}_{j}", 0.075, (s * (0.2 + 0.015 * (j % 2)), 0.01, z - 0.05 + dz), mat, subdivisions=2, scale=(0.75, 0.9, 1.1)))
        p.append(sphere(f"{slug}_fringe", 0.11, (0.06, -0.15, z + 0.13), mat, subdivisions=2, scale=(1.4, 0.6, 0.45)))
    elif style == "ponytail":
        p.append(torus(f"{slug}_tie", 0.04, 0.016, (0, 0.24, z + 0.1), "sunshine"))
        for j, (dy, dz, r) in enumerate(((0.27, 0.08, 0.075), (0.3, -0.03, 0.07), (0.3, -0.13, 0.06), (0.28, -0.22, 0.045))):
            p.append(sphere(f"{slug}_tail_{j}", r, (0, dy, z + dz), mat, subdivisions=2))
    return p


def head(slug: str, look: dict, c: dict[str, str]):
    z = HEAD_Z
    p = [sphere(f"{slug}_head", HEAD_R, (0, 0, z), c["skin"], subdivisions=3)]
    for s in (-1, 1):
        p.append(sphere(f"{slug}_ear_{s}", 0.045, (s * 0.215, 0.01, z - 0.02), c["skin"], subdivisions=2, scale=(0.6, 1, 1.2)))
        p.append(sphere(f"{slug}_eye_{s}", 0.036, (s * 0.08, -0.192, z + 0.0), "eye_dark", subdivisions=2, scale=(1, 0.6, 1.3)))
        p.append(sphere(f"{slug}_glint_{s}", 0.012, (s * 0.072, -0.217, z + 0.022), "white", subdivisions=1))
        p.append(sphere(f"{slug}_blush_{s}", 0.038, (s * 0.125, -0.172, z - 0.06), "blush", subdivisions=2, scale=(1, 0.4, 0.7)))
        p.append(sphere(f"{slug}_brow_{s}", 0.036, (s * 0.085, -0.185, z + 0.08), c["hair"], subdivisions=1, scale=(1.3, 0.4, 0.3)))
        if look.get("lashes"):
            p.append(sphere(f"{slug}_lash_{s}", 0.014, (s * 0.115, -0.18, z + 0.03), "eye_dark", subdivisions=1, scale=(1.4, 0.5, 0.6)))
        if look.get("freckles"):
            for k, (dx, dz) in enumerate(((0.1, -0.035), (0.13, -0.05), (0.115, -0.07))):
                p.append(sphere(f"{slug}_freckle_{s}_{k}", 0.009, (s * dx, -0.192, z + dz), c["freckle"], subdivisions=1))
        if look.get("glasses"):
            lens = torus(f"{slug}_glasses_{s}", 0.052, 0.009, (s * 0.08, -0.215, z + 0.0), "deep_blue")
            lens.rotation_euler = (math.radians(90), 0, 0)
            p.append(lens)
            arm = cylinder(f"{slug}_glasses_arm_{s}", 0.007, 0.2, (s * 0.205, -0.11, z + 0.01), "deep_blue", vertices=6, bevel=0, rot=(math.radians(90), 0, 0))
            p.append(arm)
    if look.get("glasses"):
        p.append(cylinder(f"{slug}_glasses_bridge", 0.007, 0.06, (0, -0.222, z + 0.01), "deep_blue", vertices=6, bevel=0, rot=(0, math.radians(90), 0)))
    p.append(sphere(f"{slug}_smile", 0.042, (0, -0.205, z - 0.09), c["lip"], subdivisions=2, scale=(1.35, 0.4, 0.34)))
    p += hair(slug, look["hair_style"], c["hair"])
    return part(f"GUA_char_{slug}_head", p, (0, 0, 0.8))


def arm(slug: str, side: str, s: int, c: dict[str, str]):
    # s = -1 is the kid's right arm (they face -Y, so their right is -X).
    shoulder = (s * 0.215, 0, SHOULDER_Z)
    p = [
        sphere(f"{slug}_shoulder_{side}", 0.06, shoulder, c["outfit"], subdivisions=2),
        cylinder(f"{slug}_sleeve_{side}", 0.052, 0.28, (s * 0.235, 0, 0.56), c["outfit"], vertices=12, bevel=0.02, rot=(0, s * -0.12, 0)),
        cylinder(f"{slug}_wrist_{side}", 0.038, 0.06, (s * 0.252, 0, 0.405), c["skin"], vertices=10, bevel=0),
        sphere(f"{slug}_hand_{side}", 0.056, (s * 0.256, -0.01, 0.35), c["skin"], subdivisions=2, scale=(0.9, 0.8, 1.1)),
    ]
    return part(f"GUA_char_{slug}_arm_{side}", p, shoulder)


def build(slug: str) -> None:
    look = CREW[slug]
    c = register_colors(slug, look)
    root = bpy.data.objects.new(f"GUA_char_{slug}", None)
    bpy.context.scene.collection.objects.link(root)
    b = body(slug, look, c)
    h = head(slug, look, c)
    al = arm(slug, "l", 1, c)
    ar = arm(slug, "r", -1, c)
    for obj in (b, h, al, ar):
        obj.parent = root
    animate(h, al, ar)
    root.scale = (look["scale"],) * 3
