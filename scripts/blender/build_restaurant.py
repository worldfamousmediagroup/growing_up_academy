"""Charm School Restaurant: the room inside the Main Academy where "A Seat at
the Table" happens.

DRAFT 3D ART, built from code with the approved palette. Layout (meters,
Blender Z up): one room 20 m wide (x) and 16 m deep (y), no ceiling, so the
camera can look in from above. The entrance door is on the south wall (-Y),
the kitchen on the north wall, and the practice table where Ms. Grace waits is
in the middle.

Each wall uses its own materials (wall_s, trim_s, ...). The browser hides the
wall that stands between the camera and the child, like a doll's house.
"""

from __future__ import annotations

import math

from gua_lib import box, collider, cylinder, ground_origin, join, linked_copy, marker, sphere

HALF_X = 10.0
HALF_Y = 8.0
WALL_H = 3.4
WALL_T = 0.4

# The practice table, its top height, and the child's side of it (south).
TABLE = (0.0, 2.5)
TABLE_TOP = 0.68
PLATE = (0.0, 2.15)


def room() -> None:
    # Lawn outside, so a hidden wall shows grass rather than empty sky.
    cylinder("GUA_env_restaurant_lawn", 30, 0.3, (0, 0, -0.2), "grass", vertices=48, bevel=0)
    # Wooden floor in planks of two tones.
    planks = []
    n = 20
    width = (HALF_X * 2) / n
    for i in range(n):
        x = -HALF_X + width * (i + 0.5)
        planks.append(box(f"r_plank_{i}", (width - 0.02, HALF_Y * 2, 0.1), (x, 0, 0.0), "floor" if i % 2 else "floor_dark", bevel=0.01))
    join("GUA_env_restaurant_floor", planks)
    # Rug under the practice table.
    box("GUA_env_restaurant_rug", (4.6, 3.6, 0.04), (TABLE[0], TABLE[1] - 0.2, 0.07), "sunshine", bevel=0.02)
    box("GUA_env_restaurant_rug_inner", (4.0, 3.0, 0.04), (TABLE[0], TABLE[1] - 0.2, 0.09), "cream", bevel=0.02)

    # Four walls, each in its own materials. Lower wall in baby blue, cream above.
    walls = {
        "s": ((HALF_X * 2 + WALL_T, WALL_T, WALL_H), (0, -HALF_Y, WALL_H / 2)),
        "n": ((HALF_X * 2 + WALL_T, WALL_T, WALL_H), (0, HALF_Y, WALL_H / 2)),
        "e": ((WALL_T, HALF_Y * 2, WALL_H), (HALF_X, 0, WALL_H / 2)),
        "w": ((WALL_T, HALF_Y * 2, WALL_H), (-HALF_X, 0, WALL_H / 2)),
    }
    for side, (size, loc) in walls.items():
        sx, sy, _ = size
        parts = [
            box(f"r_wall_{side}", size, loc, f"wall_{side}", bevel=0.05),
            box(f"r_wainscot_{side}", (sx + 0.06, sy + 0.06, 1.0), (loc[0], loc[1], 0.5), f"trim_{side}", bevel=0.03),
            box(f"r_cap_{side}", (sx + 0.12, sy + 0.12, 0.16), (loc[0], loc[1], WALL_H), f"trim_{side}", bevel=0.04),
        ]
        join(f"GUA_bldg_restaurant_wall_{side}", parts)
        collider(f"wall_{side}", size, loc)

    # Windows on the east and west walls, with a picture between each pair.
    for side, x in (("e", HALF_X - 0.24), ("w", -HALF_X + 0.24)):
        parts = []
        for y in (-4.5, 0.0, 4.5):
            parts.append(box(f"r_win_{side}_{y}", (0.12, 1.8, 1.4), (x, y, 1.95), f"win_{side}", bevel=0.05))
            parts.append(box(f"r_winframe_{side}_{y}", (0.08, 2.0, 0.14), (x, y, 1.2), f"trim_{side}", bevel=0.03))
        for y in (-2.25, 2.25):
            parts.append(box(f"r_frame_{side}_{y}", (0.1, 1.1, 0.9), (x, y, 2.1), f"trim_{side}", bevel=0.04))
            parts.append(box(f"r_art_{side}_{y}", (0.12, 0.8, 0.6), (x, y, 2.1), f"art_{side}", bevel=0.02))
        join(f"GUA_bldg_restaurant_windows_{side}", parts)

    # The entrance door (closed) on the south wall, facing into the room.
    door = [
        box("r_door", (2.2, 0.14, 2.6), (0, -HALF_Y + 0.24, 1.3), "door_s", bevel=0.2),
        box("r_door_frame", (2.6, 0.1, 2.9), (0, -HALF_Y + 0.2, 1.45), "trim_s", bevel=0.06),
    ]
    join("GUA_bldg_restaurant_door", door)
    marker("HOT_exit", (0, -HALF_Y + 1.1, 0), label="Back to the Welcome Plaza", kind="door", destination="courtyard")
    marker("SPAWN", (0, -HALF_Y + 4.0, 0), facing=0.0)
    marker("ROOM", (0, 0, 0), half_x=HALF_X, half_z=HALF_Y)


def chair(name: str, color: str) -> object:
    seat = box(f"{name}_seat", (0.5, 0.5, 0.08), (0, 0, 0.42), color, bevel=0.03)
    back = box(f"{name}_back", (0.5, 0.08, 0.5), (0, 0.22, 0.7), color, bevel=0.03)
    legs = [cylinder(f"{name}_leg_{i}", 0.03, 0.42, (dx, dy, 0.21), "wood", vertices=8, bevel=0) for i, (dx, dy) in enumerate([(-0.2, -0.2), (0.2, -0.2), (-0.2, 0.2), (0.2, 0.2)])]
    return ground_origin(join(name, [seat, back, *legs]))


def dining_tables() -> None:
    """Four round tables for other guests, each with three chairs and plates."""
    top = cylinder("t_cloth", 0.95, 0.06, (0, 0, 0.72), "cloth", vertices=32, bevel=0.02)
    skirt = cylinder("t_skirt", 0.92, 0.5, (0, 0, 0.48), "cloth", vertices=32, bevel=0.02)
    base = cylinder("t_base", 0.35, 0.06, (0, 0, 0.03), "academy_blue", vertices=16, bevel=0.02)
    vase = cylinder("t_vase", 0.08, 0.2, (0, 0, 0.85), "baby_blue", vertices=12, bevel=0.02)
    bloom = sphere("t_bloom", 0.1, (0, 0, 1.0), "pink", subdivisions=1)
    plates = [cylinder(f"t_plate_{i}", 0.16, 0.02, (math.cos(a) * 0.6, math.sin(a) * 0.6, 0.76), "white", vertices=20, bevel=0.005) for i, a in enumerate([math.radians(d) for d in (90, 210, 330)])]
    table = ground_origin(join("GUA_prop_round_table", [top, skirt, base, vase, bloom, *plates]))
    seat = chair("GUA_prop_chair", "academy_blue")
    spots = [(-6, -3.5), (6, -3.5), (-6, 3.5), (6, 3.5)]
    first_seat = True
    for i, (x, y) in enumerate(spots):
        t = table if i == 0 else linked_copy(table, f"GUA_prop_round_table.{i:03d}", (x, y, 0))
        if i == 0:
            t.location = (x, y, 0)
        collider(f"round_table_{i}", (2.0, 2.0, 1.0), (x, y, 0.5), shape="cylinder")
        for j, a in enumerate([math.radians(d) for d in (90, 210, 330)]):
            cx, cy = x + math.cos(a) * 1.25, y + math.sin(a) * 1.25
            turn = a - math.pi / 2
            if first_seat:
                seat.location = (cx, cy, 0)
                seat.rotation_euler = (0, 0, turn)
                first_seat = False
            else:
                linked_copy(seat, f"GUA_prop_chair.{i * 3 + j:03d}", (cx, cy, 0), rot_z=turn)
            collider(f"chair_{i}_{j}", (0.6, 0.6, 1.0), (cx, cy, 0.5), rot_z=turn)


def practice_table() -> None:
    """The child's table: a rectangle with one place setting slot on the south side.
    The fork, knife, spoon, glass and napkin are added by the browser as the child sets them."""
    x, y = TABLE
    parts = [
        box("p_top", (2.0, 1.1, 0.08), (x, y, TABLE_TOP - 0.04), "cloth", bevel=0.03),
        box("p_runner", (0.5, 1.12, 0.01), (x + 0.75, y, TABLE_TOP + 0.005), "baby_blue", bevel=0),
        box("p_skirt", (1.96, 1.06, 0.12), (x, y, TABLE_TOP - 0.12), "cloth", bevel=0.02),
    ]
    for dx in (-0.85, 0.85):
        for dy in (-0.42, 0.42):
            parts.append(cylinder(f"p_leg_{dx}_{dy}", 0.05, TABLE_TOP - 0.1, (x + dx, y + dy, (TABLE_TOP - 0.1) / 2), "wood", vertices=10, bevel=0))
    # The plate is already there; everything else is the child's job.
    parts.append(cylinder("p_plate", 0.17, 0.02, (PLATE[0], PLATE[1], TABLE_TOP + 0.01), "white", vertices=28, bevel=0.005))
    parts.append(cylinder("p_plate_rim", 0.19, 0.012, (PLATE[0], PLATE[1], TABLE_TOP + 0.006), "sunshine", vertices=28, bevel=0.003))
    # A little flower vase at the far end.
    parts.append(cylinder("p_vase", 0.07, 0.18, (x + 0.75, y + 0.25, TABLE_TOP + 0.09), "white", vertices=12, bevel=0.02))
    parts.append(sphere("p_bloom", 0.09, (x + 0.75, y + 0.25, TABLE_TOP + 0.24), "sunshine", subdivisions=1))
    join("GUA_prop_practice_table", parts)
    kid_chair = chair("GUA_prop_practice_chair", "sunshine")
    kid_chair.location = (x, y - 0.95, 0)
    kid_chair.rotation_euler = (0, 0, math.pi)
    collider("practice_table", (2.1, 1.2, 1.0), (x, y, 0.5))
    collider("practice_chair", (0.6, 0.6, 1.0), (x, y - 0.95, 0.5))
    # Where each piece goes, from the child's point of view (south of the table).
    py = PLATE[1]
    slots = {
        "left": (-0.31, py),
        "napkin": (-0.47, py),
        "right-inner": (0.29, py),
        "right-outer": (0.41, py),
        "top-right": (0.36, py + 0.27),
    }
    for slot, (sx, sy) in slots.items():
        marker(f"SLOT_{slot.replace('-', '_')}", (PLATE[0] + sx, sy, TABLE_TOP + 0.012), slot=slot)
    marker("SLOT_plate", (PLATE[0], PLATE[1], TABLE_TOP + 0.02), slot="plate")
    # Where the child stands to talk with Ms. Grace, and where she stands.
    marker("HOT_ms_grace", (x + 0.9, y - 1.6, 0), label="Ms. Grace", kind="talk")
    marker("NPC_ms_grace", (x + 1.45, y - 0.7, 0), facing=-2.3)


def kitchen() -> None:
    y = HALF_Y - 0.9
    parts = [
        box("k_counter", (9, 1.0, 1.0), (0, y, 0.5), "white", bevel=0.06),
        box("k_counter_front", (9.04, 0.06, 0.8), (0, y - 0.5, 0.45), "academy_blue", bevel=0.02),
        box("k_counter_top", (9.2, 1.1, 0.08), (0, y, 1.04), "sunshine", bevel=0.03),
        cylinder("k_bell_base", 0.12, 0.03, (1.2, y - 0.2, 1.1), "deep_blue", vertices=16, bevel=0),
        sphere("k_bell", 0.09, (1.2, y - 0.2, 1.14), "gold", subdivisions=2, scale=(1, 1, 0.8)),
    ]
    for i, x in enumerate((-3, -1.6, 2.6, 3.6)):
        parts.append(cylinder(f"k_pot_{i}", 0.22, 0.26, (x, y + 0.15, 1.21), "deep_blue" if i % 2 else "coral", vertices=16, bevel=0.03))
    # Shelves on the wall behind the counter.
    for z in (1.9, 2.5):
        parts.append(box(f"k_shelf_{z}", (6, 0.35, 0.06), (0, HALF_Y - 0.4, z), "wood", bevel=0.02))
        for i in range(8):
            parts.append(cylinder(f"k_jar_{z}_{i}", 0.1, 0.22, (-2.6 + i * 0.75, HALF_Y - 0.4, z + 0.14), ["sunshine", "baby_blue", "coral", "white"][i % 4], vertices=10, bevel=0.02))
    join("GUA_prop_kitchen", parts)
    collider("kitchen", (9.2, 1.2, 1.2), (0, y, 0.6))
    marker("HOT_kitchen", (0, y - 1.6, 0), label="The kitchen", kind="look")


def host_stand_and_plants() -> None:
    stand = [
        box("h_body", (0.8, 0.5, 1.1), (0, 0, 0.55), "academy_blue", bevel=0.06),
        box("h_top", (0.9, 0.6, 0.06), (0, 0, 1.13), "sunshine", bevel=0.02),
        box("h_book", (0.4, 0.3, 0.04), (0, 0, 1.18), "white", bevel=0.01),
    ]
    obj = ground_origin(join("GUA_prop_host_stand", stand))
    obj.location = (-2.6, -HALF_Y + 2.0, 0)
    collider("host_stand", (1.0, 0.7, 1.2), (-2.6, -HALF_Y + 2.0, 0.6))
    pot = cylinder("pl_pot", 0.35, 0.6, (0, 0, 0.3), "coral", vertices=16, bevel=0.04)
    leaves = sphere("pl_leaves", 0.6, (0, 0, 1.15), "leaf", subdivisions=2, scale=(1, 1, 1.3))
    leaves_top = sphere("pl_leaves_top", 0.4, (0.1, 0.05, 1.65), "leaf_light", subdivisions=2)
    plant = ground_origin(join("GUA_prop_plant", [pot, leaves, leaves_top]))
    corners = [(-HALF_X + 0.9, -HALF_Y + 0.9), (HALF_X - 0.9, -HALF_Y + 0.9), (-HALF_X + 0.9, HALF_Y - 0.9), (HALF_X - 0.9, HALF_Y - 0.9), (-3.4, -HALF_Y + 0.9), (3.4, -HALF_Y + 0.9)]
    for i, (x, y) in enumerate(corners):
        p = plant if i == 0 else linked_copy(plant, f"GUA_prop_plant.{i:03d}", (x, y, 0))
        if i == 0:
            p.location = (x, y, 0)
        collider(f"plant_{i}", (1.0, 1.0, 1.6), (x, y, 0.8), shape="cylinder")


def build() -> None:
    room()
    dining_tables()
    practice_table()
    kitchen()
    host_stand_and_plants()
