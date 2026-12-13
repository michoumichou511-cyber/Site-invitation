"""
Bijoux 3D du site, modélisés avec Blender :

    blender --background --python scripts/decor_blender.py

public/models/brand.glb : l'emblème Lou'lou'a au centre de l'anneau d'invitations.
public/models/gem.glb   : l'étoile, les anneaux, la perle et la pierre de la bande « relief ».
Coordonnées : x à droite, y en haut, z vers la caméra. Les matières sont posées par le site.
"""

import math
from pathlib import Path

import bmesh
import bpy

MODELS = Path(__file__).resolve().parent.parent / "public" / "models"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def link(name, bm, bevel=0.0, segments=3, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel:
        mod = obj.modifiers.new("chanfrein", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(30)
        mod.use_clamp_overlap = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if name.startswith(("gem_star", "gem_inlay", "gem_ring")):  # coordonnées de texture : seulement pour le métal brossé
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.cube_project(cube_size=0.8)
        bpy.ops.object.mode_set(mode="OBJECT")
    else:
        while obj.data.uv_layers:
            obj.data.uv_layers.remove(obj.data.uv_layers[0])
    if smooth:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    obj.select_set(False)
    return obj


def star_points(outer, inner, turn=0.0):
    pts = []
    for i in range(16):
        r = inner if i % 2 else outer
        a = i * math.pi / 8 + turn
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def star(name, outer, inner, z0, z1, turn=0.0, engrave=0.0, bevel=0.03):
    """Étoile khatam épaisse, avec un sillon gravé sur la face avant."""
    bm = bmesh.new()
    pts = star_points(outer, inner, turn)
    low = [bm.verts.new((x, y, z0)) for x, y in pts]
    high = [bm.verts.new((x, y, z1)) for x, y in pts]
    top = bm.faces.new(high)
    bm.faces.new(list(reversed(low)))
    for i in range(16):
        j = (i + 1) % 16
        bm.faces.new((low[i], low[j], high[j], high[i]))
    if engrave:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for depth in (0.0, -engrave, 0.0, engrave):
            bmesh.ops.inset_region(bm, faces=[top], thickness=0.035, depth=depth, use_even_offset=True)
    return link(name, bm, bevel=bevel)


def torus(name, major, minor, seg=144):
    bm = bmesh.new()
    sides = 12
    rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for k in range(sides):
            b = 2 * math.pi * k / sides
            r = major + minor * math.cos(b)
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(b))))
        rings.append(row)
    for i in range(seg):
        for k in range(sides):
            a, b = rings[i], rings[(i + 1) % seg]
            bm.faces.new((a[k], b[k], b[(k + 1) % sides], a[(k + 1) % sides]))
    return bm


def beaded(name, major, minor, beads, bead):
    """Anneau serti de petites perles."""
    bm = torus(name, major, minor)
    for i in range(beads):
        a = 2 * math.pi * i / beads
        tmp = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=bead)
        bmesh.ops.translate(bm, verts=tmp["verts"], vec=(major * math.cos(a), major * math.sin(a), 0))
    return link(name, bm)


def sphere(name, radius, z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=radius)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, z))
    return link(name, bm)


def diamond(name, radius):
    """Pierre taillée à facettes (table, couronne, culasse)."""
    bm = bmesh.new()
    n = 12
    def ring(r, z, turn):
        return [bm.verts.new((r * math.cos(2 * math.pi * (i + turn) / n), r * math.sin(2 * math.pi * (i + turn) / n), z)) for i in range(n)]
    table = ring(radius * 0.55, radius * 0.5, 0)
    crown = ring(radius * 0.85, radius * 0.28, 0.5)
    girdle = ring(radius, 0, 0)
    tip = bm.verts.new((0, 0, -radius * 0.95))
    bm.faces.new(table)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((table[i], crown[i], table[j]))
        bm.faces.new((table[i], crown[i - 1], crown[i]))
        bm.faces.new((crown[i], girdle[i], girdle[j]))
        bm.faces.new((crown[i], girdle[j], table[j]))
        bm.faces.new((girdle[i], tip, girdle[j]))
    return link(name, bm, smooth=False)


def export(file):
    out = MODELS / file
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_materials="NONE", export_yup=True)
    faces = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    print(f"OK {file} : {len(bpy.context.scene.objects)} pièces, {faces} faces, {out.stat().st_size // 1024} Ko")


# ---------- emblème Lou'lou'a (mêmes noms et tailles que le moteur attend) ----------
reset()
star("brand_star", 1.2, 0.62, 0.0, 0.18, engrave=0.03, bevel=0.022)
star("brand_star2", 0.68, 0.36, 0.14, 0.26, turn=math.pi / 16, engrave=0.018, bevel=0.016)
beaded("brand_ring", 1.38, 0.028, 48, 0.042)
link("brand_ring2", torus("brand_ring2", 1.56, 0.016))
sphere("brand_pearl", 0.2, z=0.32)
bm = bmesh.new()  # croissant posé au sommet
outer, inner = 0.2, 0.165
pts = [(outer * math.cos(a), outer * math.sin(a)) for a in [math.radians(55 + 250 * i / 40) for i in range(41)]]
p0, p1 = pts[0], pts[-1]
cx = 0.075
a0 = math.atan2(p1[1], p1[0] - cx)
a1 = math.atan2(p0[1], p0[0] - cx)
ri = math.dist((cx, 0), p0)
span = (a1 - a0) % (2 * math.pi) - 2 * math.pi
pts += [(cx + ri * math.cos(a0 + span * i / 32), ri * math.sin(a0 + span * i / 32)) for i in range(1, 32)]
low = [bm.verts.new((x, y + 1.72, -0.03)) for x, y in pts]
high = [bm.verts.new((x, y + 1.72, 0.05)) for x, y in pts]
bm.faces.new(high)
bm.faces.new(list(reversed(low)))
for i in range(len(pts)):
    j = (i + 1) % len(pts)
    bm.faces.new((low[i], low[j], high[j], high[i]))
link("brand_moon", bm, bevel=0.012)
export("brand.glb")

# ---------- bande « relief » : étoile, incrustation, trois anneaux, perle, pierre ----------
reset()
star("gem_star", 1.28, 0.8, -0.18, 0.18, engrave=0.045, bevel=0.05)
star("gem_inlay", 0.6, 0.36, 0.12, 0.27, turn=math.pi / 8, engrave=0.02, bevel=0.022)
link("gem_ring1", torus("gem_ring1", 1.75, 0.022))
beaded("gem_ring2", 2.05, 0.022, 64, 0.038)
link("gem_ring3", torus("gem_ring3", 2.35, 0.034))
sphere("gem_pearl", 1.0)
diamond("gem_stone", 1.0)
export("gem.glb")
