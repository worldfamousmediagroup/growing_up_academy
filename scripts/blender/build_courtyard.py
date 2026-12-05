"""Academy courtyard (Welcome Plaza): the first Academy World scene.

DRAFT 3D ART. Built entirely from code with the approved palette, so it can be
rebuilt, restyled and re-exported at any time. Layout (meters, Blender Z up):
- Round plaza (radius 11) with a fountain in the middle.
- Main Academy building to the north (+Y), welcome arch to the south (-Y).
- Four paths toward the districts, trees, flower beds, benches, lamps, signs.
- Phase Three: a ring road (radius 34.8 to 38.2) with every campus building
  around it (campus_districts.py), facing the plaza.
"""

from __future__ import annotations

import math
import random

from gua_lib import (
    box,
    collider,
    cylinder,
    dome,
    join,
    linked_copy,
    marker,
    sphere,
)
from campus_districts import build_districts

random.seed(7)  # same courtyard every build


def ground() -> None:
    cylinder("GUA_env_lawn", 62, 0.4, (0, 0, -0.2), "grass", vertices=96, bevel=0.15)
    # The ring road shows between the outer lawn and the inner lawn.
    cylinder("GUA_env_ring_road", 38.2, 0.04, (0, 0, 0.02), "path", vertices=96, bevel=0)
    cylinder("GUA_env_lawn_inner", 34.8, 0.06, (0, 0, 0.03), "grass", vertices=96, bevel=0)
    cylinder("GUA_env_plaza", 11, 0.08, (0, 0, 0.04), "stone", vertices=64, bevel=0.03)
    cylinder("GUA_env_plaza_ring", 11.6, 0.075, (0, 0, 0.0375), "path", vertices=64, bevel=0.02)
    # Paths: north to the Academy, south to the arch, east and west to the ring road.
    box("GUA_env_path_n", (4, 14, 0.07), (0, 17, 0.035), "path", bevel=0.02)
    box("GUA_env_path_s", (4, 26, 0.07), (0, -23, 0.035), "path", bevel=0.02)
    box("GUA_env_path_e", (25, 3.4, 0.07), (23, 0, 0.035), "path", bevel=0.02)
    box("GUA_env_path_w", (25, 3.4, 0.07), (-23, 0, 0.035), "path", bevel=0.02)
    # Gentle hills at the edge so the world feels closed in, not endless.
    for i in range(22):
        a = i / 22 * math.tau + 0.2
        r = 59 + random.uniform(-1, 1)
        sphere(f"GUA_env_hill_{i:02d}", random.uniform(6, 8.5), (math.cos(a) * r, math.sin(a) * r, -1.5), "hill", subdivisions=3, scale=(1.4, 1.4, 0.55))
    # Invisible edge so nobody walks off the world.
    for i in range(24):
        a = i / 24 * math.tau
        collider(f"edge_{i:02d}", (15, 1, 4), (math.cos(a) * 54, math.sin(a) * 54, 2), rot_z=a + math.pi / 2)


def fountain() -> None:
    parts = [
        cylinder("f_basin", 3.0, 0.7, (0, 0, 0.35), "white", vertices=40, bevel=0.12),
        cylinder("f_rim", 3.15, 0.14, (0, 0, 0.72), "baby_blue", vertices=40, bevel=0.05),
        cylinder("f_pillar", 0.55, 1.6, (0, 0, 1.3), "white", vertices=24, bevel=0.08),
        cylinder("f_bowl", 1.3, 0.3, (0, 0, 2.1), "baby_blue", vertices=32, bevel=0.1),
        sphere("f_star", 0.45, (0, 0, 2.7), "sunshine", subdivisions=2),
    ]
    join("GUA_prop_fountain", parts)
    cylinder("GUA_prop_fountain_water", 2.75, 0.06, (0, 0, 0.62), "water", vertices=40, bevel=0)
    cylinder("GUA_prop_fountain_water_top", 1.15, 0.05, (0, 0, 2.22), "water", vertices=32, bevel=0)
    collider("fountain", (6.4, 6.4, 3), (0, 0, 1.5), shape="cylinder")
    marker("HOT_fountain", (0, -3.6, 0), label="Make a wish for someone else", kind="look")


def academy_building() -> None:
    y = 27
    parts = [
        box("a_body", (18, 7, 6.5), (0, y, 3.25), "white", bevel=0.25),
        box("a_base", (18.6, 7.6, 0.6), (0, y, 0.3), "baby_blue", bevel=0.15),
        box("a_trim", (18.4, 7.4, 0.35), (0, y, 6.5), "academy_blue", bevel=0.12),
        cylinder("a_roof", 3.7, 18.2, (0, y, 6.6), "academy_blue", vertices=24, bevel=0.1, rot=(0, math.pi / 2, 0)),
        cylinder("a_tower", 2.6, 10, (0, y - 1.5, 5), "white", vertices=32, bevel=0.15),
        cylinder("a_tower_band", 2.72, 0.5, (0, y - 1.5, 9.4), "sunshine", vertices=32, bevel=0.1),
        sphere("a_star", 0.7, (0, y - 1.5, 13.3), "sunshine", subdivisions=2),
    ]
    dome_obj = dome("a_dome", 2.6, (0, y - 1.5, 10), "sunshine")
    parts.append(dome_obj)
    # Door and windows on the south face (facing the plaza).
    face = y - 3.55
    parts.append(box("a_door", (2.4, 0.4, 4.0), (0, y - 4.05, 2.0), "deep_blue", bevel=0.45))
    for x in (-7, -4.5, 4.5, 7):
        for z in (2.2, 4.6):
            parts.append(box(f"a_win_{x}_{z}", (1.5, 0.2, 1.4), (x, face, z), "glass", bevel=0.12))
            parts.append(box(f"a_sill_{x}_{z}", (1.8, 0.35, 0.18), (x, face - 0.1, z - 0.8), "sunshine", bevel=0.05))
    join("GUA_bldg_main_academy", parts)
    collider("main_academy", (19, 8, 8), (0, y, 4))
    collider("main_academy_tower", (5.6, 5.6, 8), (0, y - 1.5, 4), shape="cylinder")
    marker("HOT_academy_door", (0, y - 6.0, 0), label="Main Academy", kind="door", destination="restaurant")


def welcome_arch() -> None:
    y = -25
    parts = []
    for x in (-4.2, 4.2):
        parts.append(cylinder(f"w_pillar_{x}", 0.7, 6, (x, y, 3), "white", vertices=24, bevel=0.1))
        parts.append(cylinder(f"w_band_{x}", 0.78, 0.4, (x, y, 5.6), "sunshine", vertices=24, bevel=0.08))
        parts.append(sphere(f"w_ball_{x}", 0.6, (x, y, 6.6), "sunshine", subdivisions=2))
    parts.append(box("w_beam", (10, 1.0, 1.6), (0, y, 6.9), "academy_blue", bevel=0.35))
    parts.append(box("w_board", (6.6, 0.4, 2.4), (0, y + 0.15, 8.6), "white", bevel=0.3))
    join("GUA_bldg_welcome_arch", parts)
    # The approved logo is shown flat on the board by the browser, never modeled.
    marker("LOGO_SLOT", (0, y + 0.4, 8.6), width=5.6, height=2.0)
    for x in (-4.2, 4.2):
        collider(f"arch_pillar_{x}", (1.6, 1.6, 6), (x, y, 3), shape="cylinder")
    # High up, so nobody bumps it; it keeps the camera from passing through the sign.
    collider("arch_top", (10.4, 1.2, 4.2), (0, y, 8.2))
    marker("SPAWN", (0, -13, 0), facing=0.0)


def trees() -> None:
    trunk = cylinder("GUA_prop_tree_trunk", 0.35, 2.4, (0, 0, 1.2), "wood", vertices=12, bevel=0.05)
    crown_a = sphere("GUA_prop_tree_crown", 1.8, (0, 0, 3.4), "leaf", subdivisions=2)
    crown_b = sphere("GUA_prop_tree_crown_top", 1.25, (0.4, 0.2, 4.6), "leaf_light", subdivisions=2)
    tree = join("GUA_prop_tree", [trunk, crown_a, crown_b])
    spots = []
    for i in range(40):
        a = i / 40 * math.tau + 0.17
        # Inside the ring road, and behind the campus buildings.
        r = random.uniform(14.5, 26) if i % 2 == 0 else random.uniform(50, 53)
        x, y = math.cos(a) * r, math.sin(a) * r
        # Keep paths and the big buildings clear.
        if r < 40 and (abs(x) < 3.5 or abs(y) < 3.0 or (y > 20 and abs(x) < 11) or (y < -20 and abs(x) < 6)):
            continue
        spots.append((x, y))
    tree.location = (*spots[0], 0)
    for i, (x, y) in enumerate(spots):
        t = tree if i == 0 else linked_copy(tree, f"GUA_prop_tree.{i:03d}", (x, y, 0), rot_z=random.uniform(0, math.tau), scale=random.uniform(0.85, 1.2))
        if i == 0:
            t.location = (x, y, 0)
        collider(f"tree_{i:02d}", (0.9, 0.9, 3), (x, y, 1.5), shape="cylinder")


def flowers() -> None:
    colors = ["sunshine", "pink", "white", "coral"]
    beds = [(-6.5, 6.5), (6.5, 6.5), (-6.5, -6.5), (6.5, -6.5)]
    for bi, (bx, by) in enumerate(beds):
        cylinder(f"GUA_prop_flowerbed_{bi}", 1.9, 0.35, (bx, by, 0.17), "grass_dark", vertices=28, bevel=0.1)
        collider(f"flowerbed_{bi}", (3.8, 3.8, 1), (bx, by, 0.5), shape="cylinder")
        for fi in range(9):
            a = fi / 9 * math.tau
            r = 0.4 if fi == 0 else 1.1
            sphere(f"GUA_prop_flower_{bi}_{fi}", 0.26, (bx + math.cos(a) * r, by + math.sin(a) * r, 0.5), colors[(fi + bi) % 4], subdivisions=1)
    # Little flower clusters along the lawn.
    for i in range(30):
        a = random.uniform(0, math.tau)
        r = random.uniform(12.5, 26)
        x, y = math.cos(a) * r, math.sin(a) * r
        if abs(x) < 3 or abs(y) < 2.5:
            continue
        sphere(f"GUA_prop_lawnflower_{i:02d}", 0.18, (x, y, 0.15), colors[i % 4], subdivisions=1)


def benches_and_lamps() -> None:
    seat = box("b_seat", (2.4, 0.7, 0.18), (0, 0, 0.55), "wood", bevel=0.06)
    back = box("b_back", (2.4, 0.16, 0.6), (0, 0.32, 0.95), "wood", bevel=0.06)
    legs = [box(f"b_leg_{x}", (0.16, 0.6, 0.5), (x, 0, 0.25), "academy_blue", bevel=0.04) for x in (-1, 1)]
    bench = join("GUA_prop_bench", [seat, back, *legs])
    post = cylinder("l_post", 0.12, 3.6, (0, 0, 1.8), "deep_blue", vertices=12, bevel=0.02)
    lamp_top = sphere("l_globe", 0.38, (0, 0, 3.8), "cream", subdivisions=2)
    lamp_cap = cylinder("l_cap", 0.3, 0.14, (0, 0, 4.2), "sunshine", vertices=12, bevel=0.03)
    lamp = join("GUA_prop_lamp", [post, lamp_top, lamp_cap])
    for i, a in enumerate([math.radians(d) for d in (35, 145, 215, 325)]):
        r = 9.2
        x, y = math.cos(a) * r, math.sin(a) * r
        b = bench if i == 0 else linked_copy(bench, f"GUA_prop_bench.{i:03d}", (x, y, 0), rot_z=a + math.pi / 2)
        if i == 0:
            b.location = (x, y, 0)
            b.rotation_euler = (0, 0, a + math.pi / 2)
        collider(f"bench_{i}", (2.6, 1.0, 1.2), (x, y, 0.6), rot_z=a + math.pi / 2)
    for i, a in enumerate([math.radians(d) for d in (0, 60, 120, 180, 240, 300)]):
        r = 10.8
        x, y = math.cos(a) * r, math.sin(a) * r
        if abs(x) < 3 and y < 0:
            continue
        lp = lamp if i == 0 else linked_copy(lamp, f"GUA_prop_lamp.{i:03d}", (x, y, 0))
        if i == 0:
            lp.location = (x, y, 0)
        collider(f"lamp_{i}", (0.5, 0.5, 4), (x, y, 2), shape="cylinder")


def signposts() -> None:
    """Direction signs at the east and west paths. Words are added by the browser."""
    for side, x in (("east", 12.5), ("west", -12.5)):
        post = cylinder(f"s_post_{side}", 0.14, 3.2, (x, 2.6, 1.6), "wood", vertices=10, bevel=0.02)
        boards = [
            box(f"s_board_{side}_{i}", (2.2, 0.16, 0.5), (x + (0.9 if side == "east" else -0.9), 2.6, 2.7 - i * 0.62), c, bevel=0.08)
            for i, c in enumerate(["sunshine", "baby_blue", "white"])
        ]
        join(f"GUA_prop_signpost_{side}", [post, *boards])
        collider(f"signpost_{side}", (0.6, 0.6, 3), (x, 2.6, 1.5), shape="cylinder")
        marker(f"HOT_sign_{side}", (x, 0.8, 0), label="Signpost", kind="map")


def clouds() -> None:
    for i in range(7):
        a = i / 7 * math.tau + 0.4
        r = random.uniform(30, 48)
        cx, cy, cz = math.cos(a) * r, math.sin(a) * r, random.uniform(16, 21)
        puffs = [
            sphere(f"c_{i}_{j}", random.uniform(1.6, 2.6), (cx + dx, cy + dy, cz + dz), "cloud", subdivisions=2, scale=(1.3, 1, 0.75))
            for j, (dx, dy, dz) in enumerate([(0, 0, 0), (2.2, 0.3, -0.3), (-2.1, -0.2, -0.4), (0.8, 0.6, 0.9)])
        ]
        join(f"GUA_sky_cloud_{i}", puffs)


def build() -> None:
    ground()
    fountain()
    academy_building()
    welcome_arch()
    trees()
    flowers()
    benches_and_lamps()
    signposts()
    build_districts()
    clouds()
