"""
Téléphone 3D de l'accueil, modélisé avec Blender (remplace la version Sculta) :

    blender --background --python scripts/iphone_blender.py

Écrit public/models/iphone.glb. Mêmes noms de pièces et mêmes dimensions que le moteur attend
(x = largeur, y = hauteur, z = vers l'écran ; PhoneShowcase3D pose les écrans à z = 0,0752).
Les matières sont données par le site : seules la forme et les normales comptent ici.
"""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent.parent / "public" / "models" / "iphone.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)


def rounded_rect(cx, cy, hx, hy, r, steps=24):
    """Contour d'un rectangle à coins ronds, dans le sens inverse des aiguilles."""
    pts = []
    for sx, sy, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(steps + 1):
            a = math.radians(start + 90 * i / steps)
            pts.append((cx + sx * (hx - r) + r * math.cos(a), cy + sy * (hy - r) + r * math.sin(a)))
    out = []
    for p in pts:  # sans doublons (côtés de longueur nulle, pour les pastilles)
        if not out or math.dist(p, out[-1]) > 1e-5:
            out.append(p)
    if math.dist(out[0], out[-1]) < 1e-5:
        out.pop()
    return out


def add_prism(bm, outline, z0, z1):
    low = [bm.verts.new((x, y, z0)) for x, y in outline]
    high = [bm.verts.new((x, y, z1)) for x, y in outline]
    n = len(outline)
    bm.faces.new(high)
    bm.faces.new(list(reversed(low)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((low[i], low[j], high[j], high[i]))


def finish(name, bm, bevel=0.0, segments=5):
    """Objet lissé, arêtes vives adoucies par un chanfrein rond."""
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
        mod.angle_limit = math.radians(35)
        mod.use_clamp_overlap = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if name == "iph_frame":  # coordonnées de texture : seulement pour le métal brossé
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.cube_project(cube_size=0.8)
        bpy.ops.object.mode_set(mode="OBJECT")
    else:
        while obj.data.uv_layers:
            obj.data.uv_layers.remove(obj.data.uv_layers[0])
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    obj.select_set(False)
    return obj


def slab(name, outlines, z0, z1, bevel=0.0, segments=5):
    bm = bmesh.new()
    for o in outlines:
        add_prism(bm, o, z0, z1)
    return finish(name, bm, bevel, segments)


def lathe(bm, center, profile, steps=96):
    """Solide de révolution autour d'un axe parallèle à z. profile : [(rayon, z)], fermé."""
    cx, cy = center
    rings = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        rings.append([bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), z)) for r, z in profile])
    for i in range(steps):
        a, b = rings[i], rings[(i + 1) % steps]
        for k in range(len(profile)):
            l = (k + 1) % len(profile)
            bm.faces.new((a[k], b[k], b[l], a[l]))


# ---------- corps : cadre en titane et les deux verres ----------
slab("iph_frame", [rounded_rect(0, 0, 0.64, 1.32, 0.235)], -0.07, 0.07, bevel=0.026, segments=8)
slab("iph_front", [rounded_rect(0, 0, 0.612, 1.292, 0.205)], 0.062, 0.0745, bevel=0.005, segments=3)
slab("iph_back", [rounded_rect(0, 0, 0.612, 1.292, 0.205)], -0.076, -0.062, bevel=0.007, segments=4)

# ---------- encoche « île » au-dessus des écrans ----------
slab("iph_island", [rounded_rect(0, 1.19, 0.2, 0.05, 0.05, 20)], 0.0745, 0.079, bevel=0.0015, segments=2)

# ---------- bloc photo ----------
LENSES = [(0.17, 1.04), (0.17, 0.72), (0.45, 0.88)]
slab("iph_plate", [rounded_rect(0.305, 0.885, 0.3, 0.335, 0.17)], -0.096, -0.074, bevel=0.009, segments=5)

bm = bmesh.new()
for c in LENSES:  # bague chromée au bord arrondi
    lathe(bm, c, [(0.118, -0.094), (0.156, -0.094), (0.156, -0.122), (0.15, -0.129), (0.14, -0.132), (0.126, -0.131), (0.12, -0.127), (0.118, -0.12)])
finish("iph_ring", bm)

bm = bmesh.new()
for c in LENSES:  # verre bombé, avec la pupille en retrait
    dome = [(0.001, -0.134)]
    for i in range(1, 9):
        t = i / 8
        dome.append((0.119 * t, -0.134 + 0.016 * t**2))
    dome += [(0.119, -0.106), (0.001, -0.106)]
    lathe(bm, c, dome)
finish("iph_lens", bm)

bm = bmesh.new()
lathe(bm, (0.47, 1.12), [(0.001, -0.102), (0.045, -0.102), (0.045, -0.099), (0.04, -0.096), (0.001, -0.096)], 48)
lathe(bm, (0.47, 0.64), [(0.001, -0.101), (0.024, -0.101), (0.024, -0.096), (0.001, -0.096)], 32)
finish("iph_flash", bm)

# ---------- boutons sur la tranche ----------
slab(
    "iph_keys",
    [
        rounded_rect(-0.646, 0.9, 0.017, 0.055, 0.012, 6),
        rounded_rect(-0.646, 0.62, 0.017, 0.095, 0.012, 6),
        rounded_rect(-0.646, 0.36, 0.017, 0.095, 0.012, 6),
        rounded_rect(0.646, 0.55, 0.017, 0.165, 0.012, 6),
    ],
    -0.028,
    0.028,
    bevel=0.01,
    segments=4,
)

# ---------- marque au dos : notre étoile khatam à huit branches ----------
star = []
for i in range(16):
    r = 0.062 if i % 2 else 0.125
    a = i * math.pi / 8
    star.append((r * math.cos(a), -0.1 + r * math.sin(a)))
slab("iph_mark", [star], -0.0795, -0.0755, bevel=0.0012, segments=2)

bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_materials="NONE", export_yup=True)
faces = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
print(f"OK {OUT.name} : {len(bpy.context.scene.objects)} pièces, {faces} faces, {OUT.stat().st_size // 1024} Ko")
