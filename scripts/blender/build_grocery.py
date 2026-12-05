"""The Academy Market: the grocery store inside the Money Lab where "The
Grocery Store Challenge" happens.

DRAFT 3D ART, built from code with the approved palette. Layout (meters,
Blender Z up): one room 18 m wide (x) and 14 m deep (y), no ceiling. The
entrance is on the south wall (-Y); fruit and vegetables on the west side,
three rows of shelves on the east side, the bakery along the north wall and
the checkout by the door. Cameron waits near the entrance with the list.

Walls use the same per-side materials as the restaurant (wall_s, trim_s, ...),
so the browser hides the wall between the camera and the child.
"""

from __future__ import annotations

import math

from gua_lib import box, collider, cylinder, ground_origin, join, linked_copy, marker, sphere

HALF_X = 9.0
HALF_Y = 7.0
WALL_H = 3.4
WALL_T = 0.4

PRODUCT_COLORS = ["academy_blue", "coral", "sunshine", "teal", "lavender", "mint", "white", "peach"]


def room() -> None:
    cylinder("GUA_env_grocery_lawn", 30, 0.3, (0, 0, -0.2), "grass", vertices=48, bevel=0)
    # Checkerboard floor tiles.
    tiles = []
    size = 1.0
    for i in range(int(HALF_X * 2)):
        for j in range(int(HALF_Y * 2)):
            x = -HALF_X + size * (i + 0.5)
            y = -HALF_Y + size * (j + 0.5)
            tiles.append(box(f"g_tile_{i}_{j}", (size - 0.02, size - 0.02, 0.1), (x, y, 0.0), "floor_tile" if (i + j) % 2 else "cream", bevel=0))
    join("GUA_env_grocery_floor", tiles)
    walls = {
        "s": ((HALF_X * 2 + WALL_T, WALL_T, WALL_H), (0, -HALF_Y, WALL_H / 2)),
        "n": ((HALF_X * 2 + WALL_T, WALL_T, WALL_H), (0, HALF_Y, WALL_H / 2)),
        "e": ((WALL_T, HALF_Y * 2, WALL_H), (HALF_X, 0, WALL_H / 2)),
        "w": ((WALL_T, HALF_Y * 2, WALL_H), (-HALF_X, 0, WALL_H / 2)),
    }
    for side, (size3, loc) in walls.items():
        sx, sy, _ = size3
        parts = [
            box(f"g_wall_{side}", size3, loc, f"wall_{side}", bevel=0.05),
            box(f"g_wainscot_{side}", (sx + 0.06, sy + 0.06, 1.0), (loc[0], loc[1], 0.5), f"trim_{side}", bevel=0.03),
            box(f"g_cap_{side}", (sx + 0.12, sy + 0.12, 0.16), (loc[0], loc[1], WALL_H), f"trim_{side}", bevel=0.04),
        ]
        join(f"GUA_bldg_grocery_wall_{side}", parts)
        collider(f"wall_{side}", size3, loc)
    # Big shop windows either side of the door.
    parts = []
    for x in (-5.5, 5.5):
        parts.append(box(f"g_win_s_{x}", (3.2, 0.12, 1.5), (x, -HALF_Y + 0.24, 1.9), "win_s", bevel=0.05))
    parts.append(box("g_door", (2.2, 0.14, 2.6), (0, -HALF_Y + 0.24, 1.3), "door_s", bevel=0.2))
    parts.append(box("g_door_frame", (2.6, 0.1, 2.9), (0, -HALF_Y + 0.2, 1.45), "trim_s", bevel=0.06))
    join("GUA_bldg_grocery_front", parts)
    marker("HOT_exit", (0, -HALF_Y + 1.1, 0), label="Back to the Welcome Plaza", kind="door", destination="courtyard")
    marker("SPAWN", (0, -HALF_Y + 3.8, 0), facing=0.0)
    marker("ROOM", (0, 0, 0), half_x=HALF_X, half_z=HALF_Y)


def produce() -> None:
    """Two slanted crate tables of fruit and vegetables on the west side."""
    crate = [
        box("p_table", (2.4, 1.5, 0.8), (0, 0, 0.4), "wood", bevel=0.05),
        box("p_tray", (2.3, 1.4, 0.12), (0, 0, 0.86), "academy_blue", bevel=0.03),
    ]
    fruit_kinds = [("coral", 0.09, (1, 1, 1)), ("peach", 0.095, (1, 1, 1)), ("sunshine", 0.07, (2.4, 1, 0.9)), ("leaf", 0.1, (1, 1, 0.9))]
    for qi, (color, r, scale) in enumerate(fruit_kinds):
        qx = -0.85 + qi * 0.57
        for k in range(6):
            fx = qx + (k % 2) * 0.22 - 0.11
            fy = -0.45 + (k // 2) * 0.42
            crate.append(sphere(f"p_fruit_{qi}_{k}", r, (fx, fy, 0.98), color, subdivisions=1, scale=scale))
    stand = ground_origin(join("GUA_prop_produce_stand", crate))
    for i, y in enumerate((-1.6, 2.0)):
        s = stand if i == 0 else linked_copy(stand, f"GUA_prop_produce_stand.{i:03d}", (-6.2, y, 0))
        if i == 0:
            s.location = (-6.2, y, 0)
        collider(f"produce_{i}", (2.5, 1.6, 1.1), (-6.2, y, 0.55))
    marker("HOT_produce", (-4.3, 0.2, 0), label="Fruit and vegetables", kind="look")


def shelves() -> None:
    """Three rows of shelves full of boxes and jars, running north to south."""
    parts = [box("s_back", (0.12, 5.6, 1.8), (0, 0, 0.9), "white", bevel=0.02)]
    for side in (-1, 1):
        for t, z in enumerate((0.25, 0.85, 1.45)):
            parts.append(box(f"s_shelf_{side}_{t}", (0.38, 5.6, 0.05), (side * 0.25, 0, z), "deep_blue", bevel=0.01))
            for k in range(9):
                y = -2.45 + k * 0.6
                color = PRODUCT_COLORS[(k + t * 3 + (side > 0) * 2) % len(PRODUCT_COLORS)]
                if (k + t) % 3 == 0:
                    parts.append(cylinder(f"s_jar_{side}_{t}_{k}", 0.1, 0.3, (side * 0.27, y, z + 0.17), color, vertices=10, bevel=0.02))
                else:
                    parts.append(box(f"s_box_{side}_{t}_{k}", (0.26, 0.42, 0.42), (side * 0.27, y, z + 0.23), color, bevel=0.03))
    parts.append(box("s_top_sign", (0.1, 2.0, 0.4), (0, 0, 2.15), "sunshine", bevel=0.04))
    unit = ground_origin(join("GUA_prop_shelf_unit", parts))
    for i, x in enumerate((2.6, 5.4)):
        u = unit if i == 0 else linked_copy(unit, f"GUA_prop_shelf_unit.{i:03d}", (x, 2.0, 0))
        if i == 0:
            u.location = (x, 2.0, 0)
        collider(f"shelf_{i}", (0.9, 5.8, 2.0), (x, 2.0, 1.0))
    # One more row against the east wall (only its front side shows).
    wall_unit = linked_copy(unit, "GUA_prop_shelf_unit.wall", (HALF_X - 0.55, 2.0, 0))
    wall_unit.location = (HALF_X - 0.55, 2.0, 0)
    collider("shelf_wall", (0.9, 5.8, 2.0), (HALF_X - 0.55, 2.0, 1.0))
    marker("HOT_shelves", (4.0, -1.5, 0), label="The shelves", kind="look")


def bakery() -> None:
    y = HALF_Y - 0.6
    parts = [
        box("b_counter", (6.0, 0.9, 0.9), (-3.5, y, 0.45), "white", bevel=0.05),
        box("b_counter_top", (6.2, 1.0, 0.08), (-3.5, y, 0.94), "sunshine", bevel=0.03),
        box("b_glass", (6.0, 0.05, 0.5), (-3.5, y - 0.45, 1.25), "glass", bevel=0.01),
    ]
    for i in range(9):
        x = -6.0 + i * 0.62
        parts.append(sphere(f"b_loaf_{i}", 0.16, (x, y + 0.05, 1.06), "wood", subdivisions=2, scale=(1.6, 1, 0.75)))
    for z in (1.8, 2.35):
        parts.append(box(f"b_shelf_{z}", (6.0, 0.35, 0.05), (-3.5, HALF_Y - 0.4, z), "wood", bevel=0.02))
        for i in range(10):
            parts.append(sphere(f"b_roll_{z}_{i}", 0.12, (-6.2 + i * 0.6, HALF_Y - 0.4, z + 0.12), "peach" if i % 2 else "wood", subdivisions=1, scale=(1.3, 1, 0.8)))
    join("GUA_prop_bakery", parts)
    collider("bakery", (6.2, 1.1, 1.2), (-3.5, y, 0.6))
    marker("HOT_bakery", (-3.5, y - 1.7, 0), label="The bakery", kind="look")


def checkout() -> None:
    x, y = 5.2, -4.6
    parts = [
        box("c_counter", (3.2, 0.9, 0.9), (x, y, 0.45), "academy_blue", bevel=0.05),
        box("c_belt", (2.2, 0.6, 0.05), (x - 0.4, y, 0.92), "deep_blue", bevel=0.01),
        box("c_register", (0.5, 0.45, 0.3), (x + 1.1, y, 1.05), "white", bevel=0.04),
        box("c_screen", (0.4, 0.06, 0.28), (x + 1.1, y - 0.12, 1.35), "baby_blue", bevel=0.02),
        cylinder("c_light_post", 0.04, 1.2, (x + 1.5, y + 0.3, 1.5), "deep_blue", vertices=8, bevel=0),
        sphere("c_light", 0.12, (x + 1.5, y + 0.3, 2.15), "sunshine", subdivisions=2),
    ]
    join("GUA_prop_checkout", parts)
    collider("checkout", (3.3, 1.0, 1.2), (x, y, 0.6))
    marker("HOT_checkout", (x - 0.3, y + 1.4, 0), label="The checkout", kind="look")
    # Shopping baskets stacked by the door.
    stack = []
    for k in range(3):
        stack.append(box(f"k_basket_{k}", (0.55, 0.38, 0.22), (0, 0, 0.12 + k * 0.16), "coral", bevel=0.04))
    stack.append(cylinder("k_handle", 0.02, 0.6, (0, 0, 0.7), "deep_blue", vertices=6, bevel=0, rot=(0, math.radians(90), 0)))
    baskets = ground_origin(join("GUA_prop_baskets", stack))
    baskets.location = (-2.2, -HALF_Y + 1.0, 0)
    collider("baskets", (0.7, 0.5, 0.8), (-2.2, -HALF_Y + 1.0, 0.4))


def guide() -> None:
    # Where the child stands to talk with Cameron, and where he stands.
    marker("HOT_cameron", (0.3, -1.7, 0), label="Cameron", kind="talk")
    marker("NPC_cameron", (0.8, -0.4, 0), facing=-2.8)


def build() -> None:
    room()
    produce()
    shelves()
    bakery()
    checkout()
    guide()
