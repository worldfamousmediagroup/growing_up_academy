"""Shared helpers for every Growing Up Academy World Blender script.

Run with Blender's Python (the `bpy` module, Blender 5.3):
    python3 scripts/blender/build_all.py
Nothing here runs on the website. These scripts build source files, preview
renders and GLB files on the build side only.

Rules every asset follows (docs/world/BLENDER_ASSET_PIPELINE.md):
- Object names: GUA_<category>_<name>; collision shapes COL_<name>;
  interaction points HOT_<id>; the player start SPAWN.
- Colors come only from PALETTE below (the approved brand colors plus a few
  natural colors for grass, wood and stone).
- 1 Blender unit = 1 meter. Children are about 1.3 m tall.
"""

from __future__ import annotations

import json
import math
import os
from typing import Iterable

import bpy
from mathutils import Vector

# Approved brand colors (BRAND_GUIDELINES.md, Every Ability color PR #22) and
# natural colors for the world. Values are sRGB hex; Blender wants linear.
PALETTE: dict[str, str] = {
    "baby_blue": "#7CC4F2",
    "academy_blue": "#0A6FC9",
    "deep_blue": "#0B3A7E",
    "sunshine": "#FFD21F",
    "white": "#FFFFFF",
    "cream": "#FFF6E0",
    "stone": "#E9E4DA",
    "path": "#F3E3B8",
    "grass": "#7CCB5A",
    "grass_dark": "#5BAE45",
    "leaf": "#4FB04A",
    "leaf_light": "#8BD66B",
    "wood": "#B9804A",
    "water": "#5EC8F0",
    "coral": "#F28B7A",
    "pink": "#F7A8C8",
    "gold": "#F2B705",
    "glass": "#BFE6FF",
    # Same colors under their own names, so the browser can tell them apart
    # after meshes are merged by material (clouds cast no shadows).
    "cloud": "#FFFFFF",
    "hill": "#5BAE45",
    # Charm School restaurant (Phase Two).
    "floor": "#E2B07A",
    "floor_dark": "#CF9A62",
    "cloth": "#FFFFFF",
    "navy": "#1F2A4D",
    # Ms. Grace, from the approved 2D Charm Crew look (src/components/crew.tsx).
    "grace_skin": "#A8693F",
    "grace_hair": "#2A1A12",
    "grace_gold": "#D9A441",
    "eye_dark": "#1A1A2E",
    "lip": "#8A3B32",
    "blush": "#C97B5A",
    # Campus district accents (Phase Three).
    "teal": "#2BB3A3",
    "mint": "#9BE3C9",
    "lavender": "#B9A6F2",
    "peach": "#FFC59A",
    "sky_roof": "#4FA3E0",
    # Academy Market (Phase Four).
    "floor_tile": "#DCEFFB",
}

# Restaurant walls get one material per side (n, s, e, w), all in the same
# colors, so the browser can fade the wall between the camera and the child.
for _side in "nsew":
    PALETTE[f"wall_{_side}"] = "#FFF6E0"  # cream
    PALETTE[f"trim_{_side}"] = "#7CC4F2"  # baby blue
    PALETTE[f"win_{_side}"] = "#BFE6FF"  # glass
    PALETTE[f"art_{_side}"] = "#F7A8C8"  # picture inside a frame
    PALETTE[f"door_{_side}"] = "#0B3A7E"  # deep blue


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(hex_color: str) -> tuple[float, float, float, float]:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name: str, roughness: float = 0.6, emission: float = 0.0, alpha: float = 1.0) -> bpy.types.Material:
    """A shared material named GUA_MAT_<name>, created once per file."""
    key = f"GUA_MAT_{name}"
    mat = bpy.data.materials.get(key)
    if mat:
        return mat
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    color = hex_rgba(PALETTE[name])
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = color
        bsdf.inputs["Emission Strength"].default_value = emission
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def vertex_material(name: str, roughness: float = 0.6) -> bpy.types.Material:
    """One material whose color comes from the mesh's vertex colors (GUA_MAT_<name>)."""
    key = f"GUA_MAT_{name}"
    mat = bpy.data.materials.get(key)
    if mat:
        return mat
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    mat.node_tree.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def bake_vertex_colors(obj: bpy.types.Object, material_name: str) -> bpy.types.Object:
    """Turn every palette material on obj into vertex colors and one shared
    material, so a character part is a single draw call."""
    mesh = obj.data
    attr = mesh.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    for poly in mesh.polygons:
        mat = mesh.materials[poly.material_index] if mesh.materials else None
        color = mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value if mat else (1, 1, 1, 1)
        for li in poly.loop_indices:
            attr.data[li].color = tuple(color)
    mesh.color_attributes.active_color = attr
    mesh.materials.clear()
    mesh.materials.append(vertex_material(material_name))
    return obj


def collection(name: str) -> bpy.types.Collection:
    col = bpy.data.collections.get(name)
    if not col:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def _finish(obj: bpy.types.Object, name: str, mat: str | None, col: str, smooth: bool, bevel: float) -> bpy.types.Object:
    obj.name = name
    if obj.data is not None:
        obj.data.name = name
    if mat:
        obj.data.materials.clear()
        obj.data.materials.append(material(mat))
    if bevel > 0:
        mod = obj.modifiers.new("round", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    if smooth and obj.type == "MESH":
        for p in obj.data.polygons:
            p.use_smooth = True
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection(col).objects.link(obj)
    return obj


def box(name: str, size: Iterable[float], loc: Iterable[float], mat: str, col: str = "Scene", bevel: float = 0.06, rot_z: float = 0.0) -> bpy.types.Object:
    sx, sy, sz = size
    bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(loc), rotation=(0, 0, rot_z))
    obj = bpy.context.object
    obj.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    return _finish(obj, name, mat, col, smooth=False, bevel=bevel)


def cylinder(name: str, radius: float, depth: float, loc: Iterable[float], mat: str, col: str = "Scene", vertices: int = 24, bevel: float = 0.04, rot: Iterable[float] = (0, 0, 0)) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=tuple(loc), rotation=tuple(rot))
    return _finish(bpy.context.object, name, mat, col, smooth=True, bevel=bevel)


def sphere(name: str, radius: float, loc: Iterable[float], mat: str, col: str = "Scene", subdivisions: int = 2, scale: Iterable[float] = (1, 1, 1)) -> bpy.types.Object:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=radius, location=tuple(loc))
    obj = bpy.context.object
    obj.scale = tuple(scale)
    bpy.ops.object.transform_apply(scale=True)
    return _finish(obj, name, mat, col, smooth=True, bevel=0)


def dome(name: str, radius: float, loc: Iterable[float], mat: str, col: str = "Scene", segments: int = 24) -> bpy.types.Object:
    """Half sphere, flat side down."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=radius, location=tuple(loc))
    obj = bpy.context.object
    mesh = obj.data
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    return _finish(obj, name, mat, col, smooth=True, bevel=0)


def linked_copy(src: bpy.types.Object, name: str, loc: Iterable[float], rot_z: float = 0.0, scale: float = 1.0) -> bpy.types.Object:
    """A copy that shares the mesh, so the exporter can instance it."""
    obj = src.copy()
    obj.name = name
    obj.location = tuple(loc)
    obj.rotation_euler = (0, 0, rot_z)
    obj.scale = (scale, scale, scale)
    for c in src.users_collection:
        c.objects.link(obj)
    return obj


def join(name: str, parts: list[bpy.types.Object], col: str = "Scene") -> bpy.types.Object:
    """Apply modifiers and merge parts into one object (fewer draw calls)."""
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    for p in parts:
        bpy.context.view_layer.objects.active = p
        for m in list(p.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name
    return obj


def ground_origin(obj: bpy.types.Object) -> bpy.types.Object:
    """Move obj's origin to the world origin (its feet), without moving the mesh,
    so copies placed at (x, y, 0) stand on the floor."""
    cursor = bpy.context.scene.cursor
    cursor.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return obj


def collider(name: str, size: Iterable[float], loc: Iterable[float], shape: str = "box", rot_z: float = 0.0) -> bpy.types.Object:
    """An invisible collision shape. The browser turns it into a physics collider."""
    sx, sy, sz = size
    if shape == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=sx / 2, depth=sz, location=tuple(loc))
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(loc), rotation=(0, 0, rot_z))
        bpy.context.object.scale = (sx, sy, sz)
        bpy.ops.object.transform_apply(scale=True)
    obj = bpy.context.object
    obj["collider"] = shape
    # Exact size and turn for the browser, in glTF axes (x, up, depth). The
    # exporter may bake the turn into the mesh, which would blur its bounds.
    obj["size"] = [sx, sz, sy] if shape == "box" else [sx, sz, sx]
    obj["yaw"] = rot_z
    obj.display_type = "WIRE"
    return _finish(obj, f"COL_{name}", None, "Collision", smooth=False, bevel=0)


def marker(name: str, loc: Iterable[float], **props: str | float) -> bpy.types.Object:
    """An empty the browser reads by name (SPAWN, HOT_<id>) with custom properties."""
    obj = bpy.data.objects.new(name, None)
    obj.location = tuple(loc)
    obj.empty_display_size = 0.5
    for k, v in props.items():
        obj[k] = v
    collection("Markers").objects.link(obj)
    return obj


def light_rig(sun_strength: float = 4.0) -> None:
    """The standard soft sunny-day lighting for preview renders."""
    world = bpy.data.worlds.new("GUA_Sky")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = hex_rgba("#8FCBFF")
    bg.inputs["Strength"].default_value = 0.9
    bpy.context.scene.world = world
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), math.radians(10), math.radians(35)))
    sun = bpy.context.object
    sun.name = "GUA_Light_Sun"
    sun.data.energy = sun_strength
    sun.data.angle = math.radians(8)
    sun.data.color = (1.0, 0.97, 0.9)


def camera(name: str, loc: Iterable[float], target: Iterable[float], lens: float = 35) -> bpy.types.Object:
    bpy.ops.object.camera_add(location=tuple(loc))
    cam = bpy.context.object
    cam.name = name
    cam.data.lens = lens
    direction = Vector(tuple(target)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return cam


def render(path: str, cam: bpy.types.Object, width: int, height: int, samples: int = 32, jpeg: bool = False) -> None:
    scene = bpy.context.scene
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "JPEG" if jpeg else "PNG"
    if jpeg:
        scene.render.image_settings.quality = 85
    scene.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Hide collision shapes and markers in renders.
    for obj in bpy.data.objects:
        if obj.name.startswith("COL_"):
            obj.hide_render = True
    bpy.ops.render.render(write_still=True)


def export_glb(path: str) -> None:
    """Export visible meshes, collision shapes and markers. Lights and cameras stay in Blender."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_apply=True,
        export_yup=True,
        export_lights=False,
        export_cameras=False,
        export_gpu_instances=True,
        export_vertex_color="ACTIVE",
        export_animation_mode="NLA_TRACKS",
    )


def save_blend(path: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True)


def triangle_count() -> int:
    deps = bpy.context.evaluated_depsgraph_get()
    total = 0
    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.name.startswith("COL_"):
            continue
        mesh = obj.evaluated_get(deps).to_mesh()
        mesh.calc_loop_triangles()
        total += len(mesh.loop_triangles)
        obj.evaluated_get(deps).to_mesh_clear()
    return total


def write_json(path: str, data: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
        f.write("\n")
