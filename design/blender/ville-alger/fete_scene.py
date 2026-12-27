"""Pose le dîner de mariage (fete.py) dans la scène Blender du soir : matières, ampoules, tapis, dallage.
  blender -b -P fete_scene.py -- <image.png> <d> <h> <visée l> <largeur> <échantillons>   : essai rapide, fête et façade seules"""
import math
import os
import random
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/skills/film-3d-realiste/scripts")
sys.path[:0] = [p for p in (ICI, SKILL, os.path.join(SKILL, "..", "..", "blender-prototype-3d", "scripts")) if p not in sys.path]
import bpy
import numpy as np
from mathutils import Matrix, Vector

import cotes as C
import fete
import matieres as M
from formes import pose
from ville_vie import lin


def matieres():
    """Tissus et vaisselle, laiton, verre, flammes : la couleur vient de chaque face."""
    S = []
    for nom in ("tissu", "laiton", "verre", "flamme"):
        a = M.Atelier("MAT-fete-" + nom)
        c = a.n("ShaderNodeAttribute", attribute_name="teinte").outputs["Color"]
        if nom == "tissu":  # légère usure, trame fine, un peu de velours sur les bords
            a.fini(a.melange(a.rampe(a.bruit(6.0, 4), 0.3, 0.75, 0.0, 0.16), c, (0.10, 0.07, 0.05, 1), "MULTIPLY"), 0.72, a.relief(a.bruit(38.0, 4, 0.6), 0.18, 0.02), Sheen_Weight=0.25, Sheen_Roughness=0.4)
        elif nom == "laiton":
            a.fini(c, a.rampe(a.bruit(22.0, 4), 0.3, 0.7, 0.2, 0.42), a.relief(a.bruit(60.0, 3), 0.12, 0.01), Metallic=1.0)
        elif nom == "verre":
            a.fini(c, 0.04, None, Transmission_Weight=0.92, IOR=1.3)
        else:
            a.fini(c, 0.6)
            a.met(a.p.inputs["Emission Color"], c)
            a.p.inputs["Emission Strength"].default_value = 9.0
            a.m.cycles.emission_sampling = "NONE"  # les vraies lampes éclairent ; la flamme se voit seulement
        S.append(a.m)
    return S


def maillage(nom, f, mats):
    m = bpy.data.meshes.new(nom)
    m.from_pydata(f.V, [], f.F)
    genre = {"or": 1, "verre": 2, "feu": 3}
    q = [c.split(":") for c in f.C]
    m.attributes.new("teinte", "FLOAT_COLOR", "FACE").data.foreach_set("color", np.array([(*lin(c[-1]), 1.0) for c in q], "f").ravel())
    for k in mats:
        m.materials.append(k)
    m.polygons.foreach_set("material_index", [genre[c[0]] if len(c) > 1 else 0 for c in q])
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    m.update()
    m.set_sharp_from_angle(angle=math.radians(42))
    return m


def dallage():
    """Grandes dalles de pierre usées, irrégulières, joints sombres ; léger poli là où l'on marche."""
    a = M.Atelier("MAT-fete-dalles")
    b = a.n("ShaderNodeTexBrick")
    b.inputs["Scale"].default_value, b.inputs["Mortar Size"].default_value, b.inputs["Mortar Smooth"].default_value = 1.0, 0.012, 0.35
    b.inputs["Brick Width"].default_value, b.inputs["Row Height"].default_value, b.offset = 0.92, 0.58, 0.43
    b.inputs["Color1"].default_value, b.inputs["Color2"].default_value, b.inputs["Mortar"].default_value = (0.36, 0.31, 0.25, 1), (0.27, 0.235, 0.195, 1), (0.055, 0.045, 0.036, 1)
    g = a.n("ShaderNodeTexCoord")
    a.met(b.inputs["Vector"], g.outputs["Object"])
    c = a.melange(a.rampe(a.bruit(0.7, 6), 0.35, 0.72, 0.0, 0.55), b.outputs["Color"], (0.50, 0.42, 0.33, 1), "MULTIPLY")
    c = a.melange(a.rampe(a.bruit(9.0, 5), 0.45, 0.75, 0.0, 0.35), c, (0.45, 0.40, 0.34, 1))
    a.fini(c, a.rampe(a.bruit(1.3, 5), 0.3, 0.7, 0.34, 0.66), a.relief(a.math("ADD", a.math("MULTIPLY", b.outputs["Fac"], -1.0), a.math("MULTIPLY", a.bruit(7.0, 5), 0.5)), 0.45, 0.02))
    return a.m


def tapis():
    """Long tapis de l'allée : bordures, losanges et étoiles, d'un point tous les 4 cm."""
    m, n = 90, 850
    X, Y = np.meshgrid((np.arange(n) + 0.5) / n * 34.0, ((np.arange(m) + 0.5) / m - 0.5) * 2.5)
    rouge, nuit, or_, creme, vert = (np.array(lin(c)) for c in ("#8c1526", "#1c2342", "#c9953c", "#e9dcc0", "#28524a"))
    U, V = np.abs((X % 2.0) - 1.0), np.abs(Y)
    L = U / 0.92 + V / 0.80
    c = np.where((np.abs(((X * 5) % 2) - 1) + np.abs(((Y * 5) % 2) - 1) < 0.55)[..., None], rouge * 1.5, rouge)
    for r, k in ((0.96, or_), (0.90, nuit), (0.62, or_), (0.57, creme), (0.50, rouge), (0.26, or_), (0.20, vert)):
        c = np.where((L < r)[..., None], k, c)
    c = np.where(((L > 0.66) & (L < 0.86) & (np.abs(((X * 7) % 1) - 0.5) + np.abs(((Y * 7) % 1) - 0.5) < 0.3))[..., None], creme, c)
    for r, k in ((0.90, or_), (0.94, nuit), (1.16, or_), (1.20, rouge)):
        c = np.where((V > r)[..., None], k, c)
    c = np.where(((V > 0.97) & (V < 1.13) & (np.abs(((X * 4) % 1) - 0.5) * 0.35 + np.abs(V - 1.05) < 0.09))[..., None], creme, c)
    c = c * np.random.default_rng(3).uniform(0.82, 1.08, c.shape[:2])[..., None]
    gx, gy = np.meshgrid(np.linspace(0, 34.0, n + 1), np.linspace(-1.25, 1.25, m + 1))
    gz = 0.012 + 0.006 * np.sin(gx * 2.3 + gy) * np.sin(gy * 3 + gx * 0.7)
    k = (np.arange(m)[:, None] * (n + 1) + np.arange(n)[None]).ravel()
    t = bpy.data.meshes.new("fete_tapis")
    t.from_pydata(np.stack([gx, gy, gz], -1).reshape(-1, 3).tolist(), [], np.stack([k, k + 1, k + n + 2, k + n + 1], -1).tolist())
    t.attributes.new("teinte", "FLOAT_COLOR", "FACE").data.foreach_set("color", np.concatenate([c, np.ones((*c.shape[:2], 1))], -1).astype("f").ravel())
    a = M.Atelier("MAT-fete-tapis")
    a.fini(a.n("ShaderNodeAttribute", attribute_name="teinte").outputs["Color"], 0.95, a.relief(a.bruit(90.0, 3), 0.5, 0.012), Sheen_Weight=0.4)
    t.materials.append(a.m)
    return t


def vider():
    """Retire arbres, voitures, bancs et passants de la placette, et les anciennes lampes : ils traverseraient les tables."""
    noms = {}
    for o in list(bpy.data.objects):
        if o.parent or not C.sur_placette(o.location.x, o.location.y, 0.8) or C.local(o.location.x, o.location.y)[0] < 0.2:
            continue
        if abs(o.location.z - fete.SOL) < 9 and o.name not in ("sol", "vue", "maison"):
            k = o.name.rsplit(".", 1)[0].rsplit("_", 1)[0]
            noms[k] = noms.get(k, 0) + 1
            bpy.data.objects.remove(o)
    print("retirés de la placette :", noms)


def zone(me):
    """Milieu de chaque face, en mètres depuis la porte (d, l)."""
    c = np.empty(len(me.polygons) * 3, "f")
    me.polygons.foreach_get("center", c)
    c = c.reshape(-1, 3)
    a, x, y = math.radians(C.PORTE["cap"]), c[:, 0] - C.PORTE["x"], c[:, 1] - C.PORTE["y"]
    return x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a), c


def retoucher():
    """Autour de la fête : plus de pétales ni d'ampoules carrées en l'air ; les arcades de l'immeuble du fond s'éclairent."""
    for nom in ("bougainvilliers", "guirlandes"):
        if nom not in bpy.data.objects:
            continue
        me = bpy.data.objects[nom].data
        d, l, _ = zone(me)
        k = (d > -26) & (d < 45) & (np.abs(l) < 32)
        n = np.empty(len(me.polygons), "i")
        me.polygons.foreach_get("loop_total", n)
        if int(n.sum()) != len(me.vertices):
            print("points partagés, laissé :", nom)
            continue
        S = np.empty(len(me.vertices) * 3, "f")
        me.vertices.foreach_get("co", S)
        S[2::3][np.repeat(k, n)] -= 900
        me.vertices.foreach_set("co", S)
        me.update()
        print(nom, ":", int(k.sum()), "faces retirées")
    me = bpy.data.objects["fenetres"].data
    d, l, c = zone(me)
    q = np.empty(len(me.polygons) * 4, "f")
    me.attributes["teinte"].data.foreach_get("color", q)
    q = q.reshape(-1, 4)
    q[(q[:, 3] > 1.5) & (q[:, 2] > 0.45), :3] = (1.0, 0.58, 0.26)  # aucune vitre bleue sous les ampoules chaudes
    A = np.flatnonzero((np.abs(q[:, :3] - (0.035, 0.03, 0.027)).max(1) < 0.004) & (d > -34) & (d < -8) & (l > -34) & (l < -3))
    lampe = bpy.data.lights.new("fete_galerie", "POINT")
    lampe.energy, lampe.use_temperature, lampe.temperature, lampe.shadow_soft_size = 75, True, 2700, 0.15
    a = math.radians(C.PORTE["cap"])
    for i, k in enumerate(A[np.argsort(l[A])]):
        if i % 3 == 2:
            continue  # quelques-unes restent dans l'ombre
        q[k] = (1.0, 0.34, 0.10, 1.50 + 0.07 * (i % 2))
        pose(f"fete_gal_{i:02d}", lampe, "lumieres", None, (c[k][0] + 1.3 * math.cos(a), c[k][1] + 1.3 * math.sin(a), c[k][2] + 0.9))
    me.attributes["teinte"].data.foreach_set("color", q.ravel())
    me.update()
    print(len(A), "arcades")


def poser_fete():
    vider()
    if "fenetres" in bpy.data.objects:
        retoucher()
    cap = math.radians(C.PORTE["cap"])
    P = {n: maillage("fete_" + n, f, S) for S in [matieres()] for n, f in fete.modeles(True).items()}
    for i, (m, d, l, h, a, k) in enumerate(fete.lieux()):
        x, y, z, a = fete.monde(d, l, h, a)
        pose(f"fete_{i:04d}", P[m], "fete", None, (x, y, z), (0, 0, a)).scale = (k, k, k)
    socle = Matrix.Translation((*C.place(0, 0), fete.SOL)) @ Matrix.Rotation(cap, 4, "Z")
    d0, d1, l0, l1 = C.PLACETTE
    a0, a1, b0, b1 = C.COIN
    v = [(x, y, z) for z in (0, -4.5) for x, y in ((0.35, l0), (d1 + 1, l0), (d1 + 1, l1), (0.35, l1))]
    v += [(x, y, z) for z in (-0.002, -4.5) for x, y in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]
    t = bpy.data.meshes.new("fete_sol")
    t.from_pydata(v, [], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (8, 9, 10, 11), (8, 12, 13, 9), (8, 11, 15, 12), (9, 13, 14, 10)])
    t.materials.append(dallage())
    pose("fete_sol", t, "fete").matrix_world = socle
    pose("fete_tapis", tapis(), "fete").matrix_world = socle @ Matrix.Translation((1.15, 0, 0))
    # guirlandes : fils, ampoules visibles, et une vraie lampe pour cinq ampoules
    a = M.Atelier("MAT-fete-ampoule")
    a.fini((1.0, 0.62, 0.28, 1), 0.3)
    a.p.inputs["Emission Color"].default_value, a.p.inputs["Emission Strength"].default_value = (1.0, 0.56, 0.22, 1), 26.0
    a.m.cycles.emission_sampling = "NONE"
    b = bpy.data.meshes.new("fete_ampoule")
    from fete_formes import Forme
    f = Forme(True)
    f.boule(0, 0, 0, 0.042, "#ffffff", 10, (1, 1, 1.25))
    b.from_pydata(f.V, [], f.F)
    b.materials.append(a.m)
    lampe = bpy.data.lights.new("fete_lampe", "POINT")
    lampe.energy, lampe.use_temperature, lampe.temperature, lampe.shadow_soft_size = 46, True, 3350, 0.12
    for i, (d, l, h, k) in enumerate(fete.ampoules()):
        x, y, z, _ = fete.monde(d, l, h)
        o = pose(f"fete_amp_{i:04d}", b, "fete", None, (x, y, z))
        # le site dessine fils et ampoules en direct ; dans la vue projetée, ils se plaqueraient sur le mur du fond
        o.visible_shadow = o.visible_camera = False
        if i % 5 == 2:
            pose(f"fete_lum_{i:04d}", lampe, "lumieres", None, (x, y, z - 0.12))
    fil = Forme(True)
    for d0, l0, z0, d1, l1, z1, _ in fete.guirlandes():
        q = fete.fleche(d0, l0, d1, l1)
        fil.tube([(d0 + (d1 - d0) * t, l0 + (l1 - l0) * t, z0 + (z1 - z0) * t - q * 4 * t * (1 - t)) for t in np.linspace(0, 1, 19)], [0.008] * 19, "#17120e", 4, lisse=False)
    t = bpy.data.meshes.new("fete_fils")
    t.from_pydata(fil.V, [], fil.F)
    t.materials.append(bpy.data.materials["MAT-fete-laiton"])
    o = pose("fete_fils", t, "fete")
    o.matrix_world, o.visible_camera = socle, False
    petite = bpy.data.lights.new("fete_bougie", "POINT")  # lueur des bougies sur les nappes et les visages
    petite.energy, petite.use_temperature, petite.temperature, petite.shadow_soft_size = 4.0, True, 2300, 0.05
    for i, (d, l) in enumerate(fete.tables()):
        x, y, z, _ = fete.monde(d, l, 1.35)
        pose(f"fete_bougie_{i:02d}", petite, "lumieres", None, (x, y, z))


def essai(A):
    import film
    bpy.ops.wm.read_factory_settings(use_empty=True)
    l = int(A[4])
    film.moteur(int(A[5]), (l, round(l * 0.72)), exposition=0.9)
    w = bpy.data.worlds.new("nuit")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value, w.node_tree.nodes["Background"].inputs[1].default_value = (0.10, 0.07, 0.13, 1), 0.5
    poser_fete()
    c = bpy.data.objects.new("vue", bpy.data.cameras.new("vue"))
    bpy.context.scene.collection.objects.link(c)
    bpy.context.scene.camera = c
    d, h, lat = map(float, A[1:4])
    x, y, z, _ = fete.monde(d, lat * 0.35, h)
    u, v, q, _ = fete.monde(max(-4, d - 14), lat, 1.0)
    c.data.angle, c.location = math.radians(58), (x, y, z)
    c.rotation_euler = (Vector((u, v, q)) - c.location).to_track_quat("-Z", "Y").to_euler()
    s = bpy.context.scene
    s.render.threads_mode, s.render.threads, s.render.filepath = "FIXED", 5, A[0]
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    essai(sys.argv[sys.argv.index("--") + 1:])
