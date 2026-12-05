"""The campus buildings around the Welcome Plaza (Phase Three).

DRAFT 3D ART. One entry per campus place from `campus_locations`, so a door in
3D opens the same place as the 2D campus map. The Main Academy (Charm School
and the Dining Etiquette Hall, with the restaurant inside) stands north of the
plaza and the Welcome Arch (Welcome Hall) south, so they are not repeated here.
Buildings stand in a ring, in the same order around the plaza as on the 2D map.
"""

from __future__ import annotations

import math

from gua_lib import box, collider, cylinder, dome, join, marker, sphere

# slug, name, 2D map x, 2D map y, style, body color, roof color
DISTRICTS: list[tuple[str, str, int, int, str, str, str]] = [
    ("storybook-library", "Storybook Library", 72, 60, "hall", "cream", "coral"),
    ("achievement-hall", "Achievement Hall", 38, 40, "hall", "white", "sunshine"),
    ("trophy-room", "Trophy Room", 62, 27, "tower", "white", "gold"),
    ("money-lab", "Money Lab", 14, 40, "house", "mint", "teal"),
    ("confidence-center", "Confidence Center", 86, 40, "house", "peach", "coral"),
    ("kindness-garden", "Kindness Garden", 14, 76, "garden", "pink", "leaf"),
    ("emotional-intelligence-center", "Emotional Intelligence Center", 86, 76, "hall", "lavender", "deep_blue"),
    ("digital-safety-center", "Digital Safety Center", 26, 18, "house", "baby_blue", "academy_blue"),
    ("entrepreneur-center", "Entrepreneur Center", 50, 14, "hall", "sunshine", "academy_blue"),
    ("leadership-hall", "Leadership Hall", 74, 18, "tower", "cream", "academy_blue"),
    ("independence-workshop", "Independence Workshop", 30, 86, "house", "peach", "wood"),
    ("wellness-center", "Wellness Center", 69, 87, "house", "mint", "leaf"),
    ("friendship-lounge", "Friendship Lounge", 11, 58, "house", "pink", "coral"),
    ("safety-station", "Safety Station", 91, 58, "house", "white", "coral"),
    ("growth-tower", "Growth Tower", 92, 18, "tower", "mint", "leaf"),
    ("every-ability-center", "Every Ability Center", 62, 52, "hall", "baby_blue", "teal"),
    ("graduation-auditorium", "Graduation Auditorium", 50, 40, "dome", "white", "academy_blue"),
]

RING = 44.0  # meters from the plaza centre to each building's centre
DEPTH = 7.0  # building depth; the front faces the plaza
GAP_NORTH = math.radians(24)  # behind the Main Academy
GAP_SOUTH = math.radians(24)  # around the Welcome Arch and the way in


def ring_angles() -> list[tuple[str, float]]:
    """Each district's angle around the plaza (radians, 0 = east, counter-clockwise),
    keeping the order of the 2D map and leaving the north and south gaps clear."""
    order = sorted(DISTRICTS, key=lambda d: math.atan2(-(d[3] - 52), d[2] - 50) % math.tau)
    # Two arcs: east side (south gap to north gap, through 0) and west side.
    start = -math.pi / 2 + GAP_SOUTH  # just east of south
    span = math.tau - 2 * GAP_SOUTH - 2 * GAP_NORTH + 0  # usable angle
    # Walk counter-clockwise from just east of south, skipping the north gap.
    angles = []
    n = len(order)
    step = span / n
    # Rotate the map order so it starts with the first building east of south.
    first = min(range(n), key=lambda i: (math.atan2(-(order[i][3] - 52), order[i][2] - 50) - start) % math.tau)
    order = order[first:] + order[:first]
    a = start + step / 2
    for d in order:
        if math.pi / 2 - GAP_NORTH < a % math.tau < math.pi / 2 + GAP_NORTH:
            a += 2 * GAP_NORTH
        angles.append((d[0], a))
        a += step
    return angles


def _house(slug: str, body: str, roof: str) -> list:
    return [
        box(f"{slug}_body", (8, DEPTH, 4.6), (0, 0, 2.3), body, bevel=0.2),
        box(f"{slug}_base", (8.5, DEPTH + 0.5, 0.5), (0, 0, 0.25), "stone", bevel=0.1),
        # A prism roof: a three-sided cylinder lying along x.
        cylinder(f"{slug}_roof", 4.6, 8.8, (0, 0, 5.6), roof, vertices=3, bevel=0.12, rot=(math.pi / 2, 0, math.pi / 2)),
    ]


def _hall(slug: str, body: str, roof: str) -> list:
    parts = [
        box(f"{slug}_body", (10, DEPTH, 5.4), (0, 0, 2.7), body, bevel=0.2),
        box(f"{slug}_base", (10.6, DEPTH + 0.6, 0.5), (0, 0, 0.25), "stone", bevel=0.1),
        box(f"{slug}_roof", (10.6, DEPTH + 0.6, 0.7), (0, 0, 5.7), roof, bevel=0.2),
        box(f"{slug}_crown", (4.5, 2.5, 1.4), (0, -DEPTH / 2 + 1.25, 6.6), roof, bevel=0.3),
    ]
    for x in (-3.6, -2.2, 2.2, 3.6):
        parts.append(cylinder(f"{slug}_col_{x}", 0.32, 5.0, (x, -DEPTH / 2 - 0.6, 2.75), "white", vertices=16, bevel=0.03))
    parts.append(box(f"{slug}_porch", (9, 1.6, 0.35), (0, -DEPTH / 2 - 0.6, 5.35), roof, bevel=0.1))
    return parts


def _tower(slug: str, body: str, roof: str) -> list:
    return [
        box(f"{slug}_body", (8, DEPTH, 4.4), (0, 0, 2.2), body, bevel=0.2),
        box(f"{slug}_base", (8.5, DEPTH + 0.5, 0.5), (0, 0, 0.25), "stone", bevel=0.1),
        box(f"{slug}_trim", (8.3, DEPTH + 0.3, 0.4), (0, 0, 4.5), roof, bevel=0.1),
        cylinder(f"{slug}_tower", 2.0, 9.5, (0, 0.6, 4.75), body, vertices=24, bevel=0.1),
        cylinder(f"{slug}_band", 2.1, 0.5, (0, 0.6, 8.8), roof, vertices=24, bevel=0.08),
        dome(f"{slug}_cap", 2.0, (0, 0.6, 9.5), roof),
        sphere(f"{slug}_star", 0.5, (0, 0.6, 11.8), "sunshine", subdivisions=2),
    ]


def _dome(slug: str, body: str, roof: str) -> list:
    return [
        cylinder(f"{slug}_body", 5.0, 5.0, (0, 0.4, 2.5), body, vertices=32, bevel=0.15),
        cylinder(f"{slug}_base", 5.4, 0.5, (0, 0.4, 0.25), "stone", vertices=32, bevel=0.1),
        cylinder(f"{slug}_band", 5.1, 0.45, (0, 0.4, 5.0), "sunshine", vertices=32, bevel=0.08),
        dome(f"{slug}_cap", 4.8, (0, 0.4, 5.2), roof),
        box(f"{slug}_entry", (4.2, 3.0, 4.4), (0, -DEPTH / 2 + 0.6, 2.2), body, bevel=0.2),
    ]


def _garden(slug: str, body: str, roof: str) -> list:
    """An open garden pavilion with a flower hedge instead of walls."""
    parts = [
        box(f"{slug}_floor", (10, DEPTH, 0.4), (0, 0, 0.2), "stone", bevel=0.1),
        box(f"{slug}_hedge_back", (10, 1.2, 1.6), (0, DEPTH / 2 - 0.6, 0.8), roof, bevel=0.3),
        box(f"{slug}_hedge_l", (1.2, DEPTH, 1.6), (-4.4, 0, 0.8), roof, bevel=0.3),
        box(f"{slug}_hedge_r", (1.2, DEPTH, 1.6), (4.4, 0, 0.8), roof, bevel=0.3),
        box(f"{slug}_shed", (4.5, 3.2, 3.6), (0, 1.4, 2.0), body, bevel=0.2),
        cylinder(f"{slug}_shed_roof", 2.8, 5.0, (0, 1.4, 4.4), "coral", vertices=3, bevel=0.1, rot=(math.pi / 2, 0, math.pi / 2)),
    ]
    for i, x in enumerate((-3.2, -1.6, 1.6, 3.2)):
        parts.append(sphere(f"{slug}_flower_{i}", 0.45, (x, -DEPTH / 2 + 0.8, 1.0), "sunshine" if i % 2 else "pink", subdivisions=1))
    return parts


STYLES = {"house": _house, "hall": _hall, "tower": _tower, "dome": _dome, "garden": _garden}


def _front(slug: str, style: str) -> list:
    """Door, windows and a blank sign board on the front face (local -Y).
    The browser writes the building's name on the board."""
    face = -DEPTH / 2 - 0.05
    if style == "dome":
        face = -DEPTH / 2 - 0.95
    parts = [box(f"{slug}_door", (2.0, 0.35, 3.0), (0, face, 1.9), "deep_blue", bevel=0.35)]
    if style != "garden":
        for x in (-2.8, 2.8):
            parts.append(box(f"{slug}_win_{x}", (1.4, 0.2, 1.3), (x, face, 2.6), "glass", bevel=0.1))
            parts.append(box(f"{slug}_sill_{x}", (1.7, 0.3, 0.16), (x, face - 0.08, 1.9), "sunshine", bevel=0.04))
    parts.append(box(f"{slug}_sign", (5.6, 0.25, 1.1), (0, face - 0.12, 4.05 if style != "garden" else 2.2), "white", bevel=0.15))
    return parts


def district(slug: str, name: str, style: str, body: str, roof: str, angle: float) -> None:
    import bpy

    parts = STYLES[style](slug, body, roof) + _front(slug, style)
    obj = join(f"GUA_bldg_{slug.replace('-', '_')}", parts)
    yaw = angle - math.pi / 2  # turn the front (local -Y) toward the plaza
    cx, cy = math.cos(angle) * RING, math.sin(angle) * RING
    obj.rotation_euler = (0, 0, yaw)
    obj.location = (cx, cy, 0)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    def at(local_x: float, local_y: float) -> tuple[float, float]:
        c, s = math.cos(yaw), math.sin(yaw)
        return (cx + local_x * c - local_y * s, cy + local_x * s + local_y * c)

    width = 10.6 if style in ("hall", "garden") else 10.8 if style == "dome" else 8.6
    collider(f"bldg_{slug}", (width, DEPTH + 0.6, 6), (cx, cy, 3), rot_z=yaw)
    face = -DEPTH / 2 - (0.95 if style == "dome" else 0.05)
    sx, sy = at(0, face - 0.3)
    sign_z = 4.05 if style != "garden" else 2.2
    marker(f"SIGN_{slug}", (sx, sy, sign_z), width=5.2, height=0.95, yaw=yaw)
    dx, dy = at(0, face - 3.0)
    marker(f"HOT_place_{slug}", (dx, dy, 0), label=name, kind="place", place=slug)


def build_districts() -> None:
    styles = {d[0]: d for d in DISTRICTS}
    for slug, angle in ring_angles():
        _, name, _, _, style, body, roof = styles[slug]
        district(slug, name, style, body, roof, angle)
