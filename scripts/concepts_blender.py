"""
Essais d'invitations : quatre univers sans rien en commun, en photo calculée (Cycles, processeur).

    blender --background --python scripts/concepts_blender.py -- <dossier de sortie> [1 2 3 4]

1. Écrin : coffret de velours, or et bijou.      2. Parchemin : rouleau sur le sable, soleil bas.
3. Fanous : nuit bleue, lanterne allumée.        4. Verre : plaque givrée, fleurs blanches, jour.
"""

import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1 :]
OUT = Path(ARGS[0])
WANTED = [int(a) for a in ARGS[1:]] or [1, 2, 3, 4]
FONT = "C:/Windows/Fonts/Gabriola.ttf"
random.seed(7)


def mat(color, metal=0.0, rough=0.5, emit=0.0, transmission=0.0, sheen=0.0):
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def noisy(material, scale, strength):
    """Grain en relief (velours, sable, papier)."""
    nt = material.node_tree
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 8
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    return material


def obj(name, mesh, material, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, mesh)
    o.location, o.rotation_euler = loc, rot
    bpy.context.collection.objects.link(o)
    if material:
        o.data.materials.append(material)
    return o


def box(size, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.04):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new("box")
    bm.to_mesh(me)
    bm.free()
    o = obj("box", me, material, loc, rot)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL")
        mod.width, mod.segments = bevel, 5
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def prim(kind, material, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, **kw):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(location=loc, rotation=rot, **kw)
    o = bpy.context.object
    o.data.materials.append(material)
    if smooth:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


def text(body, size, material, loc, rot=(0, 0, 0), depth=0.008):
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size, c.align_x, c.align_y = body, size, "CENTER", "CENTER"
    c.extrude = depth
    c.font = bpy.data.fonts.load(FONT, check_existing=True)
    o = bpy.data.objects.new("t", c)
    o.location, o.rotation_euler = loc, rot
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o


def star(material, r, loc, rot=(0, 0, 0), depth=0.08):
    bm = bmesh.new()
    pts = [((r if i % 2 == 0 else r * 0.55) * math.cos(i * math.pi / 8), (r if i % 2 == 0 else r * 0.55) * math.sin(i * math.pi / 8)) for i in range(16)]
    low = [bm.verts.new((x, y, 0)) for x, y in pts]
    high = [bm.verts.new((x, y, depth)) for x, y in pts]
    bm.faces.new(high)
    bm.faces.new(list(reversed(low)))
    for i in range(16):
        bm.faces.new((low[i], low[(i + 1) % 16], high[(i + 1) % 16], high[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("star")
    bm.to_mesh(me)
    bm.free()
    o = obj("star", me, material, loc, rot)
    mod = o.modifiers.new("b", "BEVEL")
    mod.width, mod.segments = r * 0.04, 4
    return o


def light(loc, energy, color=(1, 1, 1), size=3.0, target=(0, 0, 0)):
    l = bpy.data.lights.new("a", "AREA")
    l.energy, l.color, l.size = energy, color, size
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


def stage(world, cam_loc, target, lens=60):
    cam = bpy.data.cameras.new("c")
    cam.lens = lens
    cam.dof.use_dof = True
    cam.dof.focus_distance = (Vector(cam_loc) - Vector(target)).length
    cam.dof.aperture_fstop = 1.4
    o = bpy.data.objects.new("c", cam)
    o.location = cam_loc
    o.rotation_euler = (Vector(target) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    sc = bpy.context.scene
    sc.camera = o
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (*world, 1)


# ---------- 1. L'écrin ----------
def ecrin():
    velvet = noisy(mat((0.13, 0.004, 0.018), rough=0.85, sheen=0.6), 60, 0.25)
    satin = noisy(mat((0.55, 0.42, 0.28), rough=0.35, sheen=0.8), 9, 0.5)
    gold = mat((0.83, 0.56, 0.2), metal=1, rough=0.22)
    ivory = mat((0.86, 0.8, 0.68), rough=0.55)
    ink = mat((0.09, 0.01, 0.02), rough=0.4)
    box((12, 12, 0.2), noisy(mat((0.012, 0.006, 0.008), rough=0.7), 4, 0.3), (0, 0, -0.62))
    box((3.3, 2.5, 0.5), velvet, (0, 0, -0.27), bevel=0.16)
    box((3.0, 2.2, 0.12), satin, (0, 0, 0.0), bevel=0.06)
    tilt = math.radians(102)
    box((3.3, 2.5, 0.28), velvet, (0, 1.52, 1.18), (tilt, 0, 0), bevel=0.14)
    box((2.9, 2.1, 0.05), satin, (0, 1.36, 1.19), (tilt, 0, 0), bevel=0.02)
    text("Yacine\n& Meriem", 0.46, gold, (0, 1.31, 1.22), (tilt, 0, 0), depth=0.012)
    box((2.3, 1.55, 0.04), ivory, (-0.18, -0.12, 0.09), (0, 0, math.radians(-4)), bevel=0.008)
    text("Vous êtes invités", 0.24, ink, (-0.2, 0.28, 0.115), (0, 0, math.radians(-4)))
    text("Yacine & Meriem", 0.36, ink, (-0.19, -0.08, 0.115), (0, 0, math.radians(-4)))
    text("12 juin · Alger", 0.2, gold, (-0.17, -0.5, 0.115), (0, 0, math.radians(-4)))
    for x, y in ((0.98, -0.62), (1.14, -0.4)):
        prim("torus", gold, (x, y, 0.14), (math.radians(8), 0.1, 0), major_radius=0.22, minor_radius=0.034, major_segments=96, minor_segments=24)
    prim("ico_sphere", mat((0.9, 0.95, 1), rough=0.0, transmission=1), (0.98, -0.62, 0.22), smooth=False, radius=0.085, subdivisions=2)
    star(gold, 0.3, (-1.22, 0.72, 0.07), (0, 0, 0.3), depth=0.06)
    stage((0.002, 0.0015, 0.003), (0.3, -7.6, 5.2), (0, 0.4, 0.55), lens=55)
    light((-4, -2, 5), 420, (1, 0.86, 0.66), 2.5)
    light((4.5, 1, 2.5), 160, (1, 0.45, 0.45), 2)
    light((0, -3, 6), 90, (1, 0.95, 0.9), 5)


# ---------- 2. Le parchemin du désert ----------
def parchemin():
    paper = noisy(mat((0.8, 0.68, 0.46), rough=0.75), 26, 0.18)
    wood = noisy(mat((0.09, 0.03, 0.008), rough=0.4), 14, 0.3)
    brass = mat((0.7, 0.45, 0.14), metal=1, rough=0.3)
    ink = mat((0.055, 0.02, 0.006), rough=0.6)
    wax = mat((0.3, 0.012, 0.008), rough=0.28)
    sand = noisy(mat((0.42, 0.16, 0.05), rough=0.95), 55, 0.45)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=220, y_subdivisions=220, size=30, location=(0, 4, -0.34))
    g = bpy.context.object
    for v in g.data.vertices:  # dunes au loin, sable lisse sous le rouleau
        far = max(0.0, min(1.0, (v.co.y - 0.5) / 6))
        v.co.z = far * (1.3 * abs(math.sin(v.co.x * 0.42 + v.co.y * 0.3)) + 0.5 * math.sin(v.co.x * 0.9)) + 0.025 * math.sin(v.co.x * 9 + v.co.y * 4)
    g.data.materials.append(sand)
    for p in g.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=90, size=1, location=(0, 0, 0))
    sheet = bpy.context.object
    for v in sheet.data.vertices:
        x, y = v.co.x * 2.3, v.co.y * 3.4
        curl = max(0.0, abs(y) - 1.45) ** 2 * 2.2
        v.co = (x, y, 0.03 + curl + 0.018 * math.sin(x * 4) * math.cos(y * 3))
    sheet.data.materials.append(paper)
    for p in sheet.data.polygons:
        p.use_smooth = True
    for y in (-1.74, 1.74):
        prim("cylinder", wood, (0, y, 0.22), (0, math.pi / 2, 0), radius=0.14, depth=2.75, vertices=64)
        for x in (-1.45, 1.45):
            prim("uv_sphere", brass, (x, y, 0.22), radius=0.17, segments=48, ring_count=24)
    for body, size, y in (("Au nom de la joie", 0.24, 0.98), ("Yacine\n& Meriem", 0.46, 0.33), ("vous convient à leur noce", 0.19, -0.33), ("le 12 juin, à Alger", 0.22, -0.66)):
        text(body, size * 1.08, ink, (0, y, 0.051), depth=0.0)
    prim("uv_sphere", wax, (0, -1.13, 0.07), radius=0.24, segments=48, ring_count=24).scale = (1, 1, 0.32)
    star(brass, 0.14, (0, -1.13, 0.13), depth=0.02)
    for _ in range(14):  # dattes et cailloux
        prim("uv_sphere", mat((0.12, 0.035, 0.008), rough=0.35), (random.choice((-1, 1)) * random.uniform(1.7, 2.7), random.uniform(-1.6, 1.4), -0.24), (0, 0, random.random() * 3), radius=0.11).scale = (1.7, 1, 0.85)
    stage((0.22, 0.2, 0.34), (0.3, -6.0, 4.9), (0, 0.1, 0.1), lens=56)
    sun = bpy.data.lights.new("s", "SUN")
    sun.energy, sun.color, sun.angle = 3.2, (1, 0.82, 0.6), math.radians(5)
    s = bpy.data.objects.new("s", sun)
    s.rotation_euler = (math.radians(58), math.radians(-52), 0)
    bpy.context.collection.objects.link(s)


# ---------- 3. Le fanous dans la nuit ----------
def fanous():
    brass = mat((0.78, 0.5, 0.15), metal=1, rough=0.26)
    glass = mat((1.0, 0.62, 0.22), rough=0.12, emit=4.5)
    deep = mat((0.004, 0.012, 0.05), rough=0.18)
    silver = mat((0.75, 0.8, 0.95), metal=1, rough=0.2)
    box((16, 16, 0.2), deep, (0, 0, -1.72), bevel=0)
    cx, cy = -0.95, 0.35
    prim("cylinder", brass, (cx, cy, -1.5), radius=0.62, depth=0.16, vertices=8, smooth=False)
    prim("cylinder", glass, (cx, cy, -0.72), radius=0.5, depth=1.35, vertices=8, smooth=False)
    for i in range(8):
        a = i * math.pi / 4
        x, y = cx + 0.52 * math.cos(a), cy + 0.52 * math.sin(a)
        prim("cylinder", brass, (x, y, -0.72), radius=0.035, depth=1.42)
        prim("torus", brass, ((x + cx + 0.52 * math.cos(a + math.pi / 4)) / 2, (y + cy + 0.52 * math.sin(a + math.pi / 4)) / 2, -0.72), (math.pi / 2, 0, a + math.pi / 8 + math.pi / 2), major_radius=0.15, minor_radius=0.014)
    for z, r in ((-1.37, 0.6), (-0.04, 0.6)):
        prim("torus", brass, (cx, cy, z), major_radius=r - 0.05, minor_radius=0.05, major_segments=8, smooth=False)
    prim("cone", brass, (cx, cy, 0.34), radius1=0.62, radius2=0.12, depth=0.72, vertices=8, smooth=False)
    prim("uv_sphere", brass, (cx, cy, 0.79), radius=0.13)
    prim("torus", brass, (cx, cy, 1.04), (math.pi / 2, 0, 0), major_radius=0.17, minor_radius=0.03)
    tilt = (math.radians(90), 0, math.radians(-9))
    turn = (0, 0, math.radians(-9))
    box((1.86, 0.04, 2.56), brass, (0.86, 0.22, 0.02), turn, bevel=0.01)
    box((1.76, 0.05, 2.46), mat((0.01, 0.03, 0.12), rough=0.55), (0.855, 0.2, 0.02), turn, bevel=0.01)
    glow = mat((1.0, 0.78, 0.4), emit=2.2)
    pale = mat((0.8, 0.86, 1.0), emit=1.4)
    text("Yacine\n&\nMeriem", 0.45, glow, (0.82, 0.13, 0.12), tilt, depth=0.004)
    text("La nuit du henné", 0.24, pale, (0.82, 0.13, 0.98), tilt, depth=0.002)
    text("12 juin · Alger", 0.22, pale, (0.82, 0.13, -0.88), tilt, depth=0.002)
    star(glow, 0.09, (0.82, 0.14, -0.6), (math.pi / 2, 0, math.radians(-9)), depth=0.01)
    for _ in range(170):
        prim("ico_sphere", mat((0.75, 0.82, 1), emit=random.uniform(3, 14)), (random.uniform(-7, 7), random.uniform(3, 9), random.uniform(-1.3, 6)), radius=random.uniform(0.008, 0.03), subdivisions=1)
    bm = prim("torus", mat((1, 0.85, 0.55), emit=5), (2.2, 4.5, 3.4), (math.pi / 2, 0, 0), major_radius=0.55, minor_radius=0.05)
    bm.scale = (1, 1, 1)
    prim("uv_sphere", mat((0.002, 0.004, 0.02), rough=1), (2.42, 4.3, 3.52), radius=0.55)
    stage((0.001, 0.003, 0.016), (0, -8.0, 0.9), (0, 0, -0.1), lens=62)
    light((-3.5, -3, 3), 90, (0.45, 0.6, 1), 3)
    light((3.5, -2, 1), 60, (1, 0.7, 0.45), 2)


# ---------- 4. La plaque de verre et le jardin blanc ----------
def verre():
    frost = mat((0.93, 0.97, 0.96), rough=0.32, transmission=1)
    white = noisy(mat((0.9, 0.87, 0.84), rough=0.55, sheen=0.3), 18, 0.15)
    blush = mat((0.85, 0.5, 0.45), rough=0.55)
    leaf = mat((0.16, 0.3, 0.19), rough=0.5)
    ink = mat((0.03, 0.08, 0.07), rough=0.4)
    gold = mat((0.85, 0.62, 0.28), metal=1, rough=0.18)
    wall = noisy(mat((0.62, 0.72, 0.68), rough=0.9), 3, 0.25)
    box((20, 0.2, 20), wall, (0, 2.6, 0), bevel=0)
    box((20, 20, 0.2), mat((0.82, 0.78, 0.72), rough=0.35), (0, 0, -1.85), bevel=0)
    box((2.1, 0.07, 3.0), frost, (0, 0, 0.05), bevel=0.03)
    for x in (-0.8, 0.8):
        prim("cylinder", gold, (x, -0.02, -1.68), radius=0.11, depth=0.2, vertices=48)
    face = (math.pi / 2, 0, 0)
    text("Yacine", 0.56, ink, (-0.08, -0.06, 0.55), face)
    text("&", 0.3, gold, (0, -0.06, 0.14), face)
    text("Meriem", 0.56, ink, (0.08, -0.06, -0.27), face)
    text("12 . 06", 0.2, ink, (0, -0.06, -0.88), face)

    def flower(center, r, material):
        for ring, n, tilt, scale in ((0, 7, 0.35, 1.0), (1, 6, 0.85, 0.72), (2, 4, 1.25, 0.45)):
            for i in range(n):
                a = i * 2 * math.pi / n + ring * 0.5
                d = r * scale * 0.55
                p = prim("uv_sphere", material, (center[0] + d * math.cos(a), center[1] - ring * r * 0.16, center[2] + d * math.sin(a)), radius=r * scale * 0.55, segments=24, ring_count=12)
                p.scale = (1, 0.16, 0.62)
                p.rotation_euler = (tilt * math.sin(a), -a, tilt * math.cos(a))
        prim("uv_sphere", gold, (center[0], center[1] - r * 0.5, center[2]), radius=r * 0.16)

    for center, r, m in (((-1.08, -0.22, 1.38), 0.5, white), ((-0.62, -0.3, 1.68), 0.3, blush), ((1.12, -0.28, -1.22), 0.55, white), ((0.62, -0.4, -1.55), 0.32, blush), ((-1.32, -0.14, 0.86), 0.24, white)):
        flower(center, r, m)
    for _ in range(46):
        side = random.choice(((-1.15, 1.22), (1.15, -1.3)))
        p = prim("uv_sphere", leaf, (side[0] + random.uniform(-0.55, 0.5), random.uniform(-0.12, 0.14), side[1] + random.uniform(-0.5, 0.55)), radius=0.17, segments=20, ring_count=10)
        p.scale = (1.5, 0.07, 0.6)
        p.rotation_euler = (0, random.uniform(0, 6.28), 0)
    stage((0.75, 0.8, 0.82), (1.1, -7.6, 0.45), (0, 0, -0.08), lens=66)
    sun = bpy.data.lights.new("s", "SUN")
    sun.energy, sun.color, sun.angle = 2.2, (1, 0.93, 0.84), math.radians(8)
    s = bpy.data.objects.new("s", sun)
    s.rotation_euler = (math.radians(48), math.radians(-38), 0)
    bpy.context.collection.objects.link(s)


for n, (name, build) in enumerate((("ecrin", ecrin), ("parchemin", parchemin), ("fanous", fanous), ("verre", verre)), 1):
    if n not in WANTED:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(7)
    build()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 40
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 1200
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.filepath = str(OUT / f"{n}-{name}.png")
    bpy.ops.render.render(write_still=True)
    print(f"RENDU {n} {name}")
