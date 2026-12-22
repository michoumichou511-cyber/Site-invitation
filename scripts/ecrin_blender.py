"""Écrin du voyage : velours, alliances, plateau en laiton gravé, bougies, fleurs. Couvercle animé.

blender --background --python scripts/ecrin_blender.py -- <sortie> <textures> <largeur> <échantillons> <images: 1,16,32 | 1-32>
Unité : 1 = 10 cm. Textures bois : Poly Haven (CC0) dark_wood_{diff,nor_gl,rough}.jpg.
"""
import bmesh
import bpy
import math
import random
import sys
import numpy as np
from mathutils import Matrix, Vector

OUT, TEX, LARG, SPP, IMGS = sys.argv[sys.argv.index("--") + 1:][:5]
FRAMES = 24
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
C = S.collection


# ---------- outils ----------
def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def objet(nom, bm, mat, parent=None, lisse=True):
    me = bpy.data.meshes.new(nom)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if lisse:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(nom, me)
    C.objects.link(o)
    if mat:
        me.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def mod(o, t, **k):
    m = o.modifiers.new(t, t)
    for a, b in k.items():
        setattr(m, a, b)
    return m


class Mat:
    def __init__(s, nom, **k):
        s.m = bpy.data.materials.new(nom)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.b = next(n for n in s.t.nodes if n.type == "BSDF_PRINCIPLED")
        for a, v in k.items():
            s.b.inputs[a.replace("_", " ")].default_value = v

    def n(s, typ, **k):
        x = s.t.nodes.new(typ)
        for a, v in k.items():
            if a.startswith("i_"):
                x.inputs[a[2:].replace("_", " ")].default_value = v
            else:
                setattr(x, a, v)
        return x

    def l(s, a, b):
        s.t.links.new(a, b)

    def rampe(s, src, stops):
        r = s.n("ShaderNodeValToRGB")
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for x, (p, c) in zip(e, stops):
            x.position, x.color = p, c
        s.l(src, r.inputs[0])
        return r.outputs[0]

    def bump(s, h, force, dist, prec=None):
        b = s.n("ShaderNodeBump")
        b.inputs["Strength"].default_value = force
        b.inputs["Distance"].default_value = dist
        s.l(h, b.inputs["Height"])
        if prec:
            s.l(prec, b.inputs["Normal"])
        return b.outputs[0]


# ---------- matières ----------
def velours(nom, sombre, clair):
    m = Mat(nom, Roughness=0.85, Sheen_Weight=1.0, Sheen_Roughness=0.32, Specular_IOR_Level=0.15)
    m.b.inputs["Sheen Tint"].default_value = (1.0, 0.13, 0.16, 1)
    co = m.n("ShaderNodeTexCoord").outputs["Object"]
    # sens du poil : grandes plages claires et sombres, comme un velours touché à la main
    g = m.n("ShaderNodeTexNoise", i_Scale=5.0, i_Detail=5.0, i_Roughness=0.62, i_Distortion=0.9)
    m.l(co, g.inputs["Vector"])
    m.l(m.rampe(g.outputs[0], [(0.34, sombre), (0.68, clair)]), m.b.inputs["Base Color"])
    m.l(m.rampe(g.outputs[0], [(0.3, (0.3,) * 3 + (1,)), (0.7, (0.75,) * 3 + (1,))]), m.b.inputs["Sheen Weight"])
    f = m.n("ShaderNodeTexNoise", i_Scale=620.0, i_Detail=2.0)
    m.l(co, f.inputs["Vector"])
    a = m.bump(g.outputs[0], 0.25, 0.01)
    m.l(m.bump(f.outputs[0], 0.4, 0.003, a), m.b.inputs["Normal"])
    return m.m


VEL = velours("Velours", lin("#33020c"), lin("#6e0a20"))
VEL2 = velours("Velours coussin", lin("#3d0410"), lin("#7a0f27"))

OR = Mat("Or", Metallic=1.0, Roughness=0.09, Base_Color=(1.0, 0.62, 0.26, 1))
_f = OR.n("ShaderNodeTexNoise", i_Scale=90.0, i_Detail=3.0)
OR.l(OR.rampe(_f.outputs[0], [(0.3, (0.06,) * 3 + (1,)), (0.8, (0.16,) * 3 + (1,))]), OR.b.inputs["Roughness"])
OR = OR.m
PLATINE = Mat("Griffes", Metallic=1.0, Roughness=0.08, Base_Color=(0.86, 0.84, 0.8, 1)).m
DIAMANT = Mat("Diamant", Roughness=0.0, IOR=2.42, Transmission_Weight=1.0).m
# verre mince : transparent + reflet de Fresnel (pas d'ombre noire, rendu rapide)
VERRE = Mat("Verre")
_lw, _tr, _gl, _mx = (VERRE.n(t) for t in ("ShaderNodeLayerWeight", "ShaderNodeBsdfTransparent", "ShaderNodeBsdfGlossy", "ShaderNodeMixShader"))
_lw.inputs[0].default_value = 0.12
_gl.inputs["Roughness"].default_value = 0.02
VERRE.l(_lw.outputs["Facing"], _mx.inputs[0])
VERRE.l(_tr.outputs[0], _mx.inputs[1])
VERRE.l(_gl.outputs[0], _mx.inputs[2])
VERRE.l(_mx.outputs[0], next(n for n in VERRE.t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
VERRE = VERRE.m
FEUILLE_OR = Mat("Dorure à chaud", Metallic=1.0, Roughness=0.36, Base_Color=(1.0, 0.68, 0.32, 1)).m


def carte_gravure(n=2048):
    """Relief du plateau : rosace à seize branches, bande de pétales, frise du bord."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    x, y = (x / (n - 1) - 0.5) * 2, (y / (n - 1) - 0.5) * 2
    r, a = np.hypot(x, y), np.arctan2(y, x)
    h = np.ones_like(r)

    def trait(d, w):
        return np.clip(1 - np.abs(d) / w, 0, 1) ** 0.6

    g = np.zeros_like(r)
    for rc, rmax, k, w in ((0.115, 0.30, 16, 0.0045), (0.205, 0.30, 16, 0.0035), (0.36, 0.505, 32, 0.003)):
        for i in range(k):
            t = 2 * math.pi * i / k
            d = x * math.cos(t) + y * math.sin(t) - rc
            g = np.maximum(g, trait(d, w) * (r < rmax) * (r > rc * 0.98))
    for rr in (0.05, 0.30, 0.315, 0.345, 0.505, 0.52, 0.705, 0.72, 0.865, 0.885, 0.965):
        g = np.maximum(g, trait(r - rr, 0.004))
    for k, r0, amp, lim in ((24, 0.53, 0.165, (0.52, 0.705)), (24, 0.53, 0.12, (0.52, 0.705)), (48, 0.53, 0.06, (0.52, 0.705))):
        c = r0 + amp * np.abs(np.cos(a * k / 2)) ** 0.7
        g = np.maximum(g, trait(r - c, 0.0045) * (r > lim[0]) * (r < lim[1]))
    # nervures des pétales
    ph = (a * 24 / (2 * math.pi)) % 1
    ph = np.minimum(ph, 1 - ph)
    g = np.maximum(g, trait(ph * 2 * math.pi / 24 * r, 0.003) * (r > 0.54) * (r < 0.66))
    # rinceau du bord : deux sinusoïdes entrelacées et feuilles
    for s in (1, -1):
        g = np.maximum(g, trait(r - (0.925 + s * 0.022 * np.sin(a * 40)), 0.004))
    u = (a * 40 / math.pi) % 1 - 0.5
    g = np.maximum(g, trait(np.hypot(u * math.pi / 40 * 0.925, r - 0.925) - 0.011, 0.004))
    # fond maté au poinçon entre les motifs
    rng = np.random.default_rng(3)
    pts = rng.random((n // 4, n // 4), dtype=np.float32).repeat(4, 0).repeat(4, 1)
    mat = ((r > 0.315) & (r < 0.345)) | ((r > 0.72) & (r < 0.865)) & (np.abs(np.sin(a * 60 + r * 90)) > 0.55)
    h = h - g * 0.9 - (pts > 0.55) * mat * 0.3
    px = np.ones((n, n, 4), np.float32)
    px[..., :3] = np.clip(h, 0, 1)[..., None]
    im = bpy.data.images.new("gravure", n, n, float_buffer=False)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(px.ravel())
    im.pack()
    return im


def laiton(rayon):
    m = Mat("Laiton", Metallic=1.0, Roughness=0.3)
    co = m.n("ShaderNodeTexCoord").outputs["Object"]
    mp = m.n("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.5 / rayon, 0.5 / rayon, 1)
    mp.inputs["Location"].default_value = (0.5, 0.5, 0)
    m.l(co, mp.inputs["Vector"])
    t = m.n("ShaderNodeTexImage")
    t.image = carte_gravure()
    t.interpolation = "Cubic"
    m.l(mp.outputs[0], t.inputs["Vector"])
    g = m.n("ShaderNodeTexNoise", i_Scale=3.2, i_Detail=9.0, i_Roughness=0.7)
    m.l(co, g.inputs["Vector"])
    patine = m.rampe(g.outputs[0], [(0.32, lin("#85683c")), (0.6, lin("#c2a062")), (0.8, lin("#dcc186"))])
    mx = m.n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
    mx.inputs[0].default_value = 0.8
    m.l(patine, mx.inputs[6])
    m.l(m.rampe(t.outputs[0], [(0.1, (0.16, 0.09, 0.04, 1)), (0.85, (1, 1, 1, 1))]), mx.inputs[7])
    m.l(mx.outputs[2], m.b.inputs["Base Color"])
    m.l(m.rampe(g.outputs[0], [(0.3, (0.42,) * 3 + (1,)), (0.75, (0.2,) * 3 + (1,))]), m.b.inputs["Roughness"])
    ry = m.n("ShaderNodeTexNoise", i_Scale=55.0, i_Detail=6.0)
    m.l(co, ry.inputs["Vector"])
    m.l(m.bump(t.outputs[0], 0.9, 0.006, m.bump(ry.outputs[0], 0.08, 0.004)), m.b.inputs["Normal"])
    return m.m


def bois():
    m = Mat("Bois", Specular_IOR_Level=0.4)
    co = m.n("ShaderNodeTexCoord").outputs["Object"]
    mp = m.n("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.3, 0.3, 0.3)
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(82))
    m.l(co, mp.inputs["Vector"])
    ims = {}
    for k in ("diff", "nor_gl", "rough"):
        t = m.n("ShaderNodeTexImage")
        t.image = bpy.data.images.load(f"{TEX}/dark_wood_{k}.jpg")
        if k != "diff":
            t.image.colorspace_settings.name = "Non-Color"
        m.l(mp.outputs[0], t.inputs["Vector"])
        ims[k] = t.outputs[0]
    m.l(ims["diff"], m.b.inputs["Base Color"])
    m.l(ims["rough"], m.b.inputs["Roughness"])
    nm = m.n("ShaderNodeNormalMap")
    m.l(ims["nor_gl"], nm.inputs["Color"])
    m.l(nm.outputs[0], m.b.inputs["Normal"])
    return m.m


# ---------- écrin ----------
W, D, HB, HL, EP, RC = 0.72, 0.62, 0.25, 0.27, 0.034, 0.085


def bloc(bm, w, d, z0, z1, rc, seg=10):
    """Bloc à angles verticaux arrondis ; renvoie la face du dessus."""
    pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((sx * (w / 2 - rc) + rc * math.cos(a), sy * (d / 2 - rc) + rc * math.sin(a)))
    bas = [bm.verts.new((x, y, z0)) for x, y in pts]
    haut = [bm.verts.new((x, y, z1)) for x, y in pts]
    n = len(pts)
    for i in range(n):
        bm.faces.new((bas[i], bas[(i + 1) % n], haut[(i + 1) % n], haut[i]))
    bm.faces.new(bas[::-1])
    return bm.faces.new(haut)


def coque(nom, h, creux, parent, bourrelet):
    """Boîte ouverte vers le haut : paroi, lèvre arrondie, fond intérieur."""
    bm = bmesh.new()
    f = bloc(bm, W, D, 0, h, RC)
    bm.normal_update()  # sinon le retrait est nul et la paroi n'a pas d'épaisseur
    bmesh.ops.inset_region(bm, faces=[f], thickness=EP, use_even_offset=True)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    vs = [v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=vs, vec=(0, 0, -creux))
    bmesh.ops.delete(bm, geom=[f], context="FACES_ONLY")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = objet(nom, bm, VEL, parent)
    mod(o, "BEVEL", width=bourrelet, segments=5, limit_method="ANGLE", angle_limit=math.radians(40))
    mod(o, "WEIGHTED_NORMAL", keep_sharp=False)
    return o


boite = bpy.data.objects.new("Écrin", None)
C.objects.link(boite)
coque("Socle", HB, 0.12, boite, 0.0145)

# coussins : deux boudins, une fente au milieu pour les alliances
def coussin(nom, y0, y1, z0, z1, parent, bombe=0.02):
    w, d = W - 2 * EP + 0.004, y1 - y0
    bm = bmesh.new()
    nx, ny, nz = 48, 22, 8
    grille = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = i / nx * 2 - 1, j / ny * 2 - 1
            # profil bombé, bord qui retombe franchement
            b = (1 - abs(u) ** 22) ** 0.5 * (1 - abs(v) ** 8) ** 0.5
            z = z0 + (z1 - z0) * b + bombe * (1 - u * u) * (1 - v * v)
            z += 0.0022 * math.sin(u * 9 + v * 3) * b + 0.0015 * math.sin(u * 23 - v * 7) * b
            grille[i, j] = bm.verts.new((u * w / 2, (y0 + y1) / 2 + v * d / 2, z))
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grille[i, j], grille[i + 1, j], grille[i + 1, j + 1], grille[i, j + 1]))
    o = objet(nom, bm, VEL2, parent)
    mod(o, "SUBSURF", levels=1, render_levels=1)
    return o


Y0, Y1 = -D / 2 + EP + 0.002, D / 2 - EP - 0.002
FENTE = 0.045
coussin("Coussin avant", Y0, FENTE - 0.006, HB - 0.075, HB - 0.022, boite)
coussin("Coussin arrière", FENTE + 0.006, Y1, HB - 0.075, HB - 0.016, boite)

# couvercle : même coque, retournée, sur un pivot à la charnière
pivot = bpy.data.objects.new("Charnière", None)
C.objects.link(pivot)
pivot.parent = boite
pivot.location = (0, D / 2 - 0.004, HB + 0.003)
couv = coque("Couvercle", HL, HL - 0.034, pivot, 0.0145)
couv.rotation_euler = (math.pi, 0, 0)
couv.location = (0, -D / 2 + 0.004, HL + 0.002)

# doublure : panneau de satin ivoire dans le couvercle, étoile à huit branches dorée
SATIN = Mat("Satin", Roughness=0.38, Base_Color=lin("#eadbc3"), Sheen_Weight=0.4, Coat_Weight=0.15)
_n = SATIN.n("ShaderNodeTexNoise", i_Scale=7.0, i_Detail=3.0, i_Distortion=1.2)
SATIN.l(SATIN.bump(_n.outputs[0], 0.22, 0.03), SATIN.b.inputs["Normal"])
SATIN = SATIN.m
bm = bmesh.new()
bloc(bm, W - 2 * EP - 0.03, D - 2 * EP - 0.03, 0, 0.016, RC - EP * 0.6)
dbl = objet("Doublure", bm, SATIN, pivot)
mod(dbl, "BEVEL", width=0.012, segments=4, limit_method="ANGLE", angle_limit=math.radians(40))
dbl.rotation_euler = (math.pi, 0, 0)
dbl.location = (0, -D / 2 + 0.004, HL - 0.032)


def ruban(bm, pts, w, z0, z1):
    """Filet plat fermé (étoile, cadre)."""
    n = len(pts)
    P = [Vector(p) for p in pts]
    ext, inn = [], []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        n1, n2 = Vector((-(b - a).y, (b - a).x)).normalized(), Vector((-(c - b).y, (c - b).x)).normalized()
        m = (n1 + n2).normalized()
        m *= w / 2 / max(0.35, m.dot(n1))
        ext.append(b + m)
        inn.append(b - m)
    v = [[bm.verts.new((p.x, p.y, z)) for p in q] for q, z in ((ext, z0), (inn, z0), (ext, z1), (inn, z1))]
    for i in range(n):
        j = (i + 1) % n
        for a, b in ((2, 3), (3, 1), (1, 0), (0, 2)):
            bm.faces.new((v[a][i], v[b][i], v[b][j], v[a][j]))


def etoile(R, w, z0, z1, parent, nom):
    bm = bmesh.new()
    for a0 in (0, math.pi / 4):  # khatam : deux carrés croisés
        ruban(bm, [(R * math.cos(a0 + k * math.pi / 2), R * math.sin(a0 + k * math.pi / 2)) for k in range(4)], w, z0, z1)
    r = R * 0.5
    ruban(bm, [((r if k % 2 else r * 0.62) * math.cos(k * math.pi / 8 + math.pi / 8),
                (r if k % 2 else r * 0.62) * math.sin(k * math.pi / 8 + math.pi / 8)) for k in range(16)], w * 0.75, z0, z1)
    ruban(bm, [(R * 1.13 * math.cos(k * math.pi / 32), R * 1.13 * math.sin(k * math.pi / 32)) for k in range(64)], w * 0.6, z0, z1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, FEUILLE_OR, parent, lisse=False)


e1 = etoile(0.135, 0.0065, 0, 0.0025, pivot, "Étoile intérieure")
e1.rotation_euler = (math.pi, 0, 0)
e1.location = (0, -D / 2 + 0.004, HL - 0.048)
e2 = etoile(0.15, 0.007, 0, 0.003, pivot, "Étoile dessus")
e2.location = (0, -D / 2 + 0.004, HL + 0.0015)

# fermoir et charnières
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.021)
ferm = objet("Fermoir", bm, OR, boite)
ferm.scale = (1, 0.6, 1)
ferm.location = (0, -D / 2 - 0.004, HB - 0.045)
bm = bmesh.new()
bloc(bm, 0.075, 0.012, -0.03, 0.03, 0.004, 4)
pl = objet("Platine fermoir", bm, OR, boite)
pl.location = (0, -D / 2 + 0.002, HB - 0.045)
mod(pl, "BEVEL", width=0.003, segments=3)


# ---------- alliances ----------
def anneau(R, larg, ep, nom):
    """Jonc à profil bombé dehors, confort dedans. Axe = Y."""
    prof = []
    k = 28
    for i in range(k):
        a = 2 * math.pi * i / k
        c, s = math.cos(a), math.sin(a)
        prof.append((R + ep / 2 + ep / 2 * math.copysign(abs(c) ** 0.8, c) * (1.0 if c > 0 else 0.7),
                     larg / 2 * math.copysign(abs(s) ** 0.62, s)))
    bm = bmesh.new()
    n = 160
    V = [[bm.verts.new((r * math.cos(2 * math.pi * j / n), y, r * math.sin(2 * math.pi * j / n))) for r, y in prof] for j in range(n)]
    for j in range(n):
        for i in range(k):
            bm.faces.new((V[j][i], V[j][(i + 1) % k], V[(j + 1) % n][(i + 1) % k], V[(j + 1) % n][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, OR, boite)


a1 = anneau(0.098, 0.050, 0.017, "Alliance homme")
a1.location = (-0.125, FENTE, HB - 0.006)
a1.rotation_euler = (math.radians(-6), 0.3, math.radians(4))
a2 = anneau(0.084, 0.030, 0.014, "Alliance femme")
a2.location = (0.105, FENTE, HB - 0.004)
a2.rotation_euler = (math.radians(-5), 0, math.radians(-5))


def brillant(R, parent):
    """Taille brillant 57 facettes : table, étoiles, bezels, ceinture, pavillon, culasse."""
    bm = bmesh.new()
    P = []
    for i in range(8):  # table
        a = math.pi / 4 * i + math.pi / 8
        P.append((0.53 * math.cos(a), 0.53 * math.sin(a), 0.33))
    for i in range(8):
        a = math.pi / 4 * i
        P.append((0.77 * math.cos(a), 0.77 * math.sin(a), 0.19))
    for z in (0.03, 0.0):
        for i in range(32):
            a = math.pi / 16 * i
            P.append((math.cos(a), math.sin(a), z))
    for i in range(8):
        a = math.pi / 4 * i
        P.append((0.22 * math.cos(a), 0.22 * math.sin(a), -0.68))
    P.append((0, 0, -0.87))
    for p in P:
        bm.verts.new([c * R for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.6), verts=bm.verts, edges=bm.edges)
    return objet("Diamant", bm, DIAMANT, parent, lisse=False)


Zd = 0.084 + 0.014 + 0.020
d1 = brillant(0.029, a2)
d1.location = (0, 0, Zd)
for i in range(6):
    a = math.pi / 3 * i
    x, y = 0.0285 * math.cos(a), 0.0285 * math.sin(a)
    cu = bpy.data.curves.new("Griffe", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", 0.0033, 5, True
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(2)
    for bp, co in zip(sp.bezier_points, ((x * 0.35, y * 0.35, Zd - 0.026), (x * 1.04, y * 1.04, Zd - 0.002), (x * 0.86, y * 0.86, Zd + 0.0075))):
        bp.co = co
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new("Griffe", cu)
    C.objects.link(o)
    o.parent = a2
    cu.materials.append(PLATINE)

boite.rotation_euler = (0, 0, math.radians(-24))
boite.location = (0, 0, 0.022)


# ---------- plateau, table ----------
def tour(prof, seg, mat, nom):
    bm = bmesh.new()
    V = [[bm.verts.new((r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z)) for r, z in prof] for j in range(seg)]
    for j in range(seg):
        for i in range(len(prof) - 1):
            bm.faces.new((V[j][i], V[(j + 1) % seg][i], V[(j + 1) % seg][i + 1], V[j][i + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, mat)


RT = 1.08
prof = [(0, 0.02), (0.3, 0.02), (0.7, 0.02), (0.90, 0.021), (0.925, 0.027), (0.94, 0.042), (0.955, 0.052), (0.98, 0.056), (1.045, 0.06),
        (1.058, 0.066), (1.072, 0.069), (1.08, 0.064), (1.078, 0.056), (1.05, 0.048), (0.97, 0.038), (0.93, 0.01), (0.9, 0.0), (0, 0.0)]
tour(prof, 192, laiton(RT), "Plateau")
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=9)
objet("Table", bm, bois()).location = (0, 0, -0.001)


# ---------- bougies ----------
CIRE = Mat("Cire", Roughness=0.45, Base_Color=lin("#fff1dc"), Subsurface_Weight=0.6, Subsurface_Scale=0.12,
           Emission_Color=(1.0, 0.45, 0.14, 1), Emission_Strength=0.35)
CIRE.b.inputs["Subsurface Radius"].default_value = (1.0, 0.45, 0.2)
CIRE = CIRE.m
FLAMME = bpy.data.materials.new("Flamme")
FLAMME.use_nodes = True
nt = FLAMME.node_tree
nt.nodes.clear()
em, so = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeOutputMaterial")
em.inputs[0].default_value, em.inputs[1].default_value = (1.0, 0.56, 0.2, 1), 45
nt.links.new(em.outputs[0], so.inputs[0])


def bougie(x, y, r, h):
    tour([(0, 0.0), (r, 0.0), (r * 1.02, 0.02), (r * 1.02, h), (r * 0.985, h + 0.004), (r * 0.95, h), (r * 0.95, 0.04), (0, 0.035)], 64, VERRE, "Verre bougie").location = (x, y, 0)
    z = h * 0.62
    tour([(0, 0.042), (r * 0.935, 0.042), (r * 0.935, z), (r * 0.8, z - 0.008), (0, z - 0.014)], 64, CIRE, "Cire").location = (x, y, 0)
    fl = tour([(0, 0), (0.012, 0.012), (0.018, 0.034), (0.013, 0.065), (0.005, 0.095), (0, 0.112)], 24, FLAMME, "Flamme")
    fl.location = (x, y, z + 0.012)
    li = bpy.data.lights.new("Lueur", "POINT")
    li.energy, li.color, li.shadow_soft_size = 3.0, (1.0, 0.52, 0.2), 0.05
    o = bpy.data.objects.new("Lueur", li)
    o.location = (x, y, h + 0.12)
    C.objects.link(o)


bougie(-0.92, 1.18, 0.23, 0.5)
bougie(-0.45, 1.78, 0.27, 0.62)


# ---------- fleurs et feuillage ----------
def petale_mat(nom, c1, c2, sss=0.25):
    m = Mat(nom, Roughness=0.55, Subsurface_Weight=sss, Subsurface_Scale=0.03, Sheen_Weight=0.2)
    m.b.inputs["Subsurface Radius"].default_value = (1, 0.8, 0.55)
    n = m.n("ShaderNodeTexNoise", i_Scale=14.0, i_Detail=4.0)
    m.l(m.rampe(n.outputs[0], [(0.3, lin(c1)), (0.7, lin(c2))]), m.b.inputs["Base Color"])
    return m.m


IVOIRE = petale_mat("Pétale ivoire", "#ffcf94", "#ffe9c4", 0.5)
BLANC = petale_mat("Jasmin", "#efeade", "#ffffff")
COEUR = Mat("Cœur", Roughness=0.6, Base_Color=lin("#d9b23c")).m
FEUILLE = Mat("Eucalyptus", Roughness=0.5, Coat_Weight=0.12, Coat_Roughness=0.4)
_o = FEUILLE.n("ShaderNodeObjectInfo")
_n = FEUILLE.n("ShaderNodeTexNoise", i_Scale=9.0, i_Detail=6.0)
_c = FEUILLE.rampe(_n.outputs[0], [(0.3, lin("#4f6f63")), (0.7, lin("#8fae9e"))])
_h = FEUILLE.n("ShaderNodeHueSaturation")
_mr = FEUILLE.n("ShaderNodeMapRange")
_mr.inputs[3].default_value, _mr.inputs[4].default_value = 0.7, 1.15
FEUILLE.l(_o.outputs["Random"], _mr.inputs[0])
FEUILLE.l(_mr.outputs[0], _h.inputs["Value"])
FEUILLE.l(_c, _h.inputs["Color"])
FEUILLE.l(_h.outputs[0], FEUILLE.b.inputs["Base Color"])
FEUILLE = FEUILLE.m
TIGE = Mat("Tige", Roughness=0.55, Base_Color=lin("#8a7a55")).m


def petale(L, l, creux, pointe, mat, nom="Pétale", recourbe=0.0, nervure=0.0):
    """Pétale ou feuille : part de l'origine vers +Y, face vers +Z."""
    bm = bmesh.new()
    nu, nv = 12, 16
    g = {}
    for j in range(nv + 1):
        v = j / nv
        larg = l * math.sin(math.pi * min(1, v ** 0.75 * 0.97 + 0.03)) ** pointe
        for i in range(nu + 1):
            u = i / nu * 2 - 1
            z = creux * (u * u) * larg / l + recourbe * v * v + nervure * abs(u) ** 0.5
            z += 0.012 * l * math.sin(v * 9 + u * 4)
            g[i, j] = bm.verts.new((u * larg / 2, v * L, z))
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    o = objet(nom, bm, mat)
    mod(o, "SOLIDIFY", thickness=0.0022, offset=0)
    mod(o, "SUBSURF", levels=1, render_levels=1)
    return o


def copie(o, M):
    k = bpy.data.objects.new(o.name, o.data)
    C.objects.link(k)
    for m in o.modifiers:
        n = k.modifiers.new(m.name, m.type)
        for a in ("thickness", "offset", "levels", "render_levels"):
            if hasattr(m, a):
                setattr(n, a, getattr(m, a))
    k.matrix_world = M
    return k


R = lambda a, ax: Matrix.Rotation(math.radians(a), 4, ax)
T = lambda *p: Matrix.Translation(p)


def cache(o):
    o.hide_render = o.hide_viewport = True
    return o


pj = cache(petale(0.088, 0.046, 0.007, 0.75, BLANC, "Pétale jasmin", recourbe=-0.014))
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.0035)
graine = cache(objet("Étamine", bm, COEUR))


def jasmin(x, y, z, incl, rot, s=1.0):
    B = T(x, y, z) @ R(rot, "Z") @ R(incl, "X") @ Matrix.Scale(s, 4)
    for k in range(5):
        copie(pj, B @ R(72 * k + random.uniform(-5, 5), "Z") @ T(0, 0.004, 0) @ R(random.uniform(10, 24), "X"))
    for k in range(9):
        a, r = k * 2.4, 0.0016 * math.sqrt(k) * 2
        copie(graine, B @ T(r * math.cos(a), r * math.sin(a), 0.008 + 0.002 * (k % 3)))


jasmin(-0.60, 0.02, 0.040, 14, 20, 1.15)
jasmin(0.72, -0.60, 0.045, 24, 70, 1.15)
jasmin(-0.52, -0.62, 0.040, 8, 130, 0.95)
for x, y, a in ((-0.70, -0.28, 30), (-0.22, -0.78, 100), (0.36, -0.86, 210), (0.12, -0.70, 300), (-0.40, 0.42, 10), (0.98, -0.98, 60)):
    copie(pj, T(x, y, 0.028 if math.hypot(x, y) < 1 else 0.008) @ R(a, "Z") @ R(random.uniform(2, 9), "X"))

# branche d'eucalyptus : tige courbe, feuilles rondes par paires
pe = cache(petale(0.17, 0.165, 0.016, 0.5, FEUILLE, "Feuille", recourbe=0.012, nervure=0.004))


def branche(pts, tailles):
    cu = bpy.data.curves.new("Tige", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.0058, 4
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(sp.points, pts)):
        p.co, p.radius = (*q, 1), 1.2 - 0.7 * i / len(pts)
    sp.use_endpoint_u, sp.order_u = True, 3
    o = bpy.data.objects.new("Tige", cu)
    C.objects.link(o)
    cu.materials.append(TIGE)
    P = [Vector(p) for p in pts]
    for i, s in enumerate(tailles):
        t = (i + 0.6) / len(tailles) * (len(P) - 1)
        k = min(len(P) - 2, int(t))
        c = P[k].lerp(P[k + 1], t - k)
        d = (P[k + 1] - P[k]).normalized()
        cap = math.degrees(math.atan2(d.y, d.x)) - 90
        for cote in (1, -1):
            copie(pe, T(*c) @ R(cap + cote * random.uniform(48, 70), "Z") @ R(random.uniform(4, 22), "X")
                  @ R(cote * random.uniform(-16, 16), "Y") @ T(0, 0.012, 0) @ Matrix.Scale(s * random.uniform(0.9, 1.08), 4))
    copie(pe, T(*P[-1]) @ R(cap, "Z") @ R(14, "X") @ Matrix.Scale(tailles[-1] * 0.8, 4))


branche([(1.25, 0.18, 0.13), (1.02, -0.06, 0.12), (0.80, -0.27, 0.09), (0.60, -0.50, 0.07), (0.44, -0.72, 0.05)], [1.12, 1.05, 0.98, 0.85, 0.66])


# roses / renoncules du fond (floues) : couronnes de pétales de plus en plus ouvertes
pr = cache(petale(0.30, 0.34, 0.10, 0.42, IVOIRE, "Pétale rose", recourbe=0.05))


def rose(x, y, z, s, vers):
    B = T(x, y, z) @ vers @ Matrix.Scale(s, 4)
    n = 46
    for k in range(n):
        f = k / n
        a = k * 137.5
        ouv = 88 - 74 * f ** 1.25  # du bouton fermé vers l'extérieur
        copie(pr, B @ R(a, "Z") @ T(0, 0.01 + 0.075 * f, -0.10 * f) @ R(ouv, "X") @ Matrix.Scale(0.42 + 0.72 * f, 4))


face = R(48, "X")
rose(0.62, 1.10, 0.40, 1.05, R(-8, "Z") @ face)
rose(1.16, 1.02, 0.36, 0.95, R(-30, "Z") @ face)
rose(1.00, 1.42, 0.78, 1.10, R(-14, "Z") @ face)
rose(0.38, 1.62, 0.70, 0.95, R(10, "Z") @ face)
rose(1.50, 1.36, 0.70, 1.00, R(-34, "Z") @ face)
for k in range(34):
    a = random.uniform(-60, 60)
    copie(pe, T(random.uniform(0.15, 1.7), random.uniform(1.0, 1.7), random.uniform(0.1, 0.75)) @ R(a, "Z") @ R(random.uniform(20, 80), "X")
          @ Matrix.Scale(random.uniform(0.9, 1.7), 4))

# ---------- lumière ----------
w = bpy.data.worlds.new("Monde")
S.world = w
w.use_nodes = True
nt = w.node_tree
bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
env = nt.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(bpy.path.abspath(f"{TEX}/studio.hdr"))
hs = nt.nodes.new("ShaderNodeHueSaturation")
hs.inputs["Saturation"].default_value = 0.0
ch = nt.nodes.new("ShaderNodeMix")
ch.data_type, ch.blend_type = "RGBA", "MULTIPLY"
ch.inputs[0].default_value, ch.inputs[7].default_value = 1.0, (1.0, 0.86, 0.72, 1)
nt.links.new(env.outputs[0], hs.inputs["Color"])
nt.links.new(hs.outputs[0], ch.inputs[6])
nt.links.new(ch.outputs[2], bg.inputs[0])
bg.inputs[1].default_value = 0.75


def surface(nom, pos, cible, taille, watts, coul):
    li = bpy.data.lights.new(nom, "AREA")
    li.energy, li.size, li.color = watts, taille, coul
    o = bpy.data.objects.new(nom, li)
    o.location = pos
    o.rotation_euler = (Vector(cible) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    C.objects.link(o)


surface("Fenêtre", (-2.4, 0.2, 2.3), (0, 0, 0.2), 1.5, 78, (1.0, 0.86, 0.70))
surface("Contre-jour", (1.4, 2.6, 2.2), (0, 0.1, 0.3), 1.0, 60, (1.0, 0.72, 0.45))
surface("Débouchage", (1.8, -2.4, 1.6), (0, 0, 0.2), 2.4, 40, (1.0, 0.93, 0.86))
surface("Éclat", (-0.5, -1.3, 2.4), (0.05, 0, 0.28), 0.22, 12, (1, 0.95, 0.88))

surface("Bouquet", (0.3, -0.2, 2.6), (0.95, 1.3, 0.5), 0.9, 42, (1.0, 0.90, 0.78))

# ---------- caméra et animation ----------
cam = bpy.data.cameras.new("Caméra")
co = bpy.data.objects.new("Caméra", cam)
C.objects.link(co)
S.camera = co
cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, 55
cam.dof.use_dof = True
cam.dof.aperture_fstop = 0.8  # unités ×10 : profondeur d'un vrai f/5,6 en macro


def doux(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


bx = boite.matrix_basis
for f in range(1, FRAMES + 1):
    t = (f - 1) / (FRAMES - 1)
    ouv = 106 * min(1, max(0, (t - 0.03) / 0.94))  # pas réguliers : le défilement amorti fait la douceur
    pivot.rotation_euler = (math.radians(-ouv), 0, 0)
    pivot.keyframe_insert("rotation_euler", frame=f)
    e = doux(0, 1, t)
    pos = Vector((-0.42, -3.0, 2.0)).lerp(Vector((-0.30, -2.72, 1.72)), e)
    vise = Vector((0.0, 0.10, 0.24)).lerp(Vector((0.03, 0.10, 0.31)), e)
    co.location = pos
    co.rotation_euler = (vise - pos).to_track_quat("-Z", "Y").to_euler()
    cam.dof.focus_distance = (Vector((0.0, -0.06, 0.33)) - pos).length
    co.keyframe_insert("location", frame=f)
    co.keyframe_insert("rotation_euler", frame=f)
    cam.dof.keyframe_insert("focus_distance", frame=f)

# ---------- rendu ----------
S.render.engine = "CYCLES"
cy = S.cycles
cy.device, cy.samples, cy.use_adaptive_sampling, cy.adaptive_threshold = "CPU", int(SPP), True, 0.03
cy.use_denoising, cy.denoiser = True, "OPENIMAGEDENOISE"
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 9, 2, 4, 9
cy.caustics_reflective = cy.caustics_refractive = False
cy.sample_clamp_indirect = 6
S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = int(LARG), int(LARG) * 4 // 3
S.view_settings.view_transform = "AgX"
S.view_settings.look = "AgX - Medium High Contrast"
S.view_settings.exposure = 0.35
if "--gros" in sys.argv:  # contrôle de détail : recadrage sur l'écrin
    S.render.use_border = S.render.use_crop_to_border = True
    S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = 0.18, 0.84, 0.22, 0.62
S.render.image_settings.file_format = "PNG"
liste = range(*(lambda a, b: (int(a), int(b) + 1))(*IMGS.split("-"))) if "-" in IMGS else [int(i) for i in IMGS.split(",")]
import os
for f in liste:
    p = f"{OUT}/ecrin_{f:03d}.png"
    if os.path.exists(p):
        continue
    S.frame_set(f)
    S.render.filepath = p
    bpy.ops.render.render(write_still=True)
