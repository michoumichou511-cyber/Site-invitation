"""Plantes et fleurs : rose, bouquet, guirlande, oranger, jasmin. Maillages partagés, feuilles séparées."""
import math
import random

import bpy
from mathutils import Euler, Matrix, Vector

import matieres as M
import matieres_maison as MM
from formes import cordon, maillage, pose, tourne

_PARTAGE = {}


def _partage(cle, fait):
    m = _PARTAGE.get(cle)
    if not m:
        m = _PARTAGE[cle] = fait()
    return m


def rose_maillage(coeur="#d98f97", bord="#f7e3de", graine=0):
    """Rose de rayon 1 : pétales en spirale, bords retournés."""
    def fait():
        R, S, F = random.Random(graine), [], []
        for k in range(26):
            t = k / 25
            a0, ouvre, haut, larg = k * 2.4, 0.16 + 0.95 * t ** 1.25, 1.0 - 0.42 * t, 0.42 + 0.42 * t
            b = len(S)
            for j in range(6):
                v = j / 5
                for i in range(7):
                    u = i / 3 - 1
                    creux = 1 - 0.22 * u * u
                    r = 0.06 + ouvre * (v ** 0.75) * creux + 0.10 * t * max(0, v - 0.75) * 4
                    a = a0 + u * larg * math.sin(math.pi * min(1, 0.18 + v * 0.72)) / max(0.35, ouvre + 0.2)
                    z = haut * v * (1 - 0.18 * u * u) - 0.16 * t * max(0, v - 0.7) * 3 + 0.03 * math.sin(u * 5 + k)
                    S.append((r * math.cos(a), r * math.sin(a), z + R.uniform(-0.01, 0.01)))
            F += [(b + j * 7 + i, b + j * 7 + i + 1, b + (j + 1) * 7 + i + 1, b + (j + 1) * 7 + i) for j in range(5) for i in range(6)]
        m = maillage("rose", S, F, True)
        m.materials.append(MM.petale(coeur, bord))
        return m
    return _partage(("rose", coeur, bord, graine), fait)


def feuille_maillage(l=1.0, c="#3f6a2c"):
    def fait():
        S, F = [], []
        for j in range(7):
            t = j / 6
            w = 0.24 * math.sin(math.pi * min(1, 0.05 + t * 0.95)) ** 0.8
            z = 0.16 * math.sin(t * 2.6)
            S += [(-w, t, z + 0.07 * w * 4), (0, t, z), (w, t, z + 0.07 * w * 4)]
        for j in range(6):
            a = j * 3
            F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
        m = maillage("feuille", [(x * l, y * l, z * l) for x, y, z in S], F, True)
        m.materials.append(M.feuille(c))
        return m
    return _partage(("feuille", l, c), fait)


def seme(nom, source, poses, dans="vegetation"):
    """Fond en un seul maillage beaucoup de copies d'un petit maillage : poses = [Matrix, …]. Léger pour Cycles."""
    import numpy as np
    nv, S0 = len(source.vertices), np.empty(len(source.vertices) * 3)
    source.vertices.foreach_get("co", S0)
    S0 = np.c_[S0.reshape(-1, 3), np.ones(nv)]
    S = np.concatenate([(S0 @ np.array(p).T)[:, :3] for p in poses])
    F0 = [tuple(p.vertices) for p in source.polygons]
    F = [tuple(v + k * nv for v in f) for k in range(len(poses)) for f in F0]
    m = maillage(nom, S.tolist(), F, True)
    for k in source.materials:
        m.materials.append(k)
    return pose(nom, m, dans)


def _mat(loc, rot, k):
    return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(k, 4)


def _vers(loc, direction, tour, k):
    return Matrix.Translation(loc) @ Vector(direction).to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Rotation(tour, 4, "Z") @ Matrix.Scale(k, 4)


def bouquet(nom, loc, rayon=0.2, n=34, tons=(("#d98f97", "#f7e3de"), ("#efe2cf", "#fbf4ea"), ("#a8324a", "#d4707f")), graine=0, dans="fleurs", taille=0.042, plat=0.75):
    """Boule de roses serrées, feuilles et petites fleurs blanches ; loc = centre."""
    R, P, V, B = random.Random(graine), {t: [] for t in tons}, [], []
    for i in range(n):
        z = 1 - 1.35 * (i + 0.5) / n
        a, r = i * 2.39996, math.sqrt(max(0, 1 - z * z))
        d = Vector((r * math.cos(a), r * math.sin(a), z))
        k = rayon * R.uniform(0.86, 1.06)
        q = Vector((d.x * k, d.y * k, d.z * k * plat)) + Vector(loc)
        P[R.choice(tons)].append(_vers(q, d + Vector((0, 0, 0.35)), R.uniform(0, 6), taille * R.uniform(0.82, 1.15)))
        for _ in range(2):
            e = (d + Vector((R.uniform(-0.6, 0.6), R.uniform(-0.6, 0.6), R.uniform(-0.6, 0.3)))).normalized()
            V.append(_vers(Vector(loc) + Vector((e.x, e.y, e.z * plat)) * rayon * 0.92, e.cross(Vector((0.3, 0.2, 1))) + e * 0.8, R.uniform(0, 6), taille * R.uniform(1.3, 2.0)) @ Matrix.Rotation(-1.2, 4, "X"))
        for _ in range(3):
            e = (d + Vector((R.uniform(-0.5, 0.5), R.uniform(-0.5, 0.5), R.uniform(-0.3, 0.6)))).normalized()
            B.append(_vers(Vector(loc) + Vector((e.x, e.y, e.z * plat)) * rayon * R.uniform(1.0, 1.16), e, 0, taille * 0.16))
    for j, (t, L) in enumerate(P.items()):
        if L:
            seme(f"{nom}_roses{j}", rose_maillage(*t, graine=j), L, dans)
    seme(nom + "_feuilles", feuille_maillage(1.0, "#4c6b3a"), V, dans)
    seme(nom + "_gypsophile", rose_maillage("#f3ecdf", "#fbf7ee", 9), B, dans)


def guirlande(nom, pts, n, tons=(("#efe2cf", "#fbf4ea"), ("#d98f97", "#f7e3de")), taille=0.04, epais=0.05, graine=0, dans="fleurs"):
    """Guirlande de roses et de feuilles le long d'une ligne brisée."""
    R = random.Random(graine)
    pts = [Vector(p) for p in pts]
    longs = [0]
    for a, b in zip(pts, pts[1:]):
        longs.append(longs[-1] + (b - a).length)

    def en(t):
        d = t * longs[-1]
        i = next(k for k in range(1, len(longs)) if d <= longs[k] + 1e-6)
        return pts[i - 1].lerp(pts[i], (d - longs[i - 1]) / max(1e-6, longs[i] - longs[i - 1]))
    P, V = {t: [] for t in tons}, []
    for i in range(n):
        q = en((i + R.random()) / n)
        d = Vector((R.uniform(-1, 1), R.uniform(-1.4, -0.2), R.uniform(-0.8, 0.8))).normalized()
        P[R.choice(tons)].append(_vers(q + d * epais * R.uniform(0.3, 1), d, R.uniform(0, 6), taille * R.uniform(0.7, 1.15)))
        for _ in range(4):
            e = Vector((R.uniform(-1, 1), R.uniform(-1, 0.4), R.uniform(-1, 1))).normalized()
            V.append(_vers(en(R.random()) + e * epais * 0.5, e, R.uniform(0, 6), taille * R.uniform(1.2, 2.1)) @ Matrix.Rotation(-0.9, 4, "X"))
    for j, (t, L) in enumerate(P.items()):
        if L:
            seme(f"{nom}_r{j}", rose_maillage(*t, graine=j), L, dans)
    seme(nom + "_f", feuille_maillage(1.0, "#47683a"), V, dans)


def pot(nom, loc, h=0.42, r=0.24, mat=None, dans="vegetation"):
    mat = mat or M.enduit("#b0633c", 0.8)
    tourne(nom, [(0, 0), (r * 0.62, 0), (r * 0.7, h * 0.08), (r * 0.98, h * 0.62), (r, h * 0.8), (r * 1.12, h * 0.86), (r * 1.13, h * 0.98),
                 (r * 1.05, h), (r * 0.95, h * 0.97), (r * 0.92, h * 0.86), (0, h * 0.86)], mat, dans, loc, 40)
    tourne(nom + "_terre", [(r * 0.93, h * 0.87), (r * 0.5, h * 0.9), (0, h * 0.89)], M.enduit("#3b271a", 1.0), dans, loc, 24)


def oranger(nom, loc, h=2.3, graine=0, rayon=0.62, dans="vegetation"):
    """Oranger en pot : tronc, branches, feuilles vernies, oranges et fleurs."""
    R = random.Random(graine)
    hp = 0.5
    pot(nom + "_pot", loc, hp, 0.32)
    c, base = Vector((loc[0], loc[1], loc[2] + h - rayon)), Vector((loc[0], loc[1], loc[2] + hp * 0.88))
    ecorce = M.bois("#5a4634", "z", 0.0)
    cordon(nom + "_tronc", [base, base.lerp(c, 0.4) + Vector((0.03, 0.02, 0)), c - Vector((0, 0, rayon * 0.3))], 0.032, ecorce, dans)
    V, O, B = [], [], []
    for k in range(26):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0.15, 0.9))).normalized()
        bout = c + Vector((d.x, d.y, d.z * 0.88)) * rayon * R.uniform(0.55, 0.92)
        dep = c - Vector((0, 0, rayon * R.uniform(0.1, 0.5)))
        cordon(f"{nom}_br{k}", [dep, dep.lerp(bout, 0.5) + Vector((R.uniform(-.05, .05), R.uniform(-.05, .05), 0.04)), bout], 0.007, ecorce, dans)
        for _ in range(58):
            e = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
            q = bout + e * rayon * 0.34 * R.random() ** 0.5
            V.append(_vers(q, e + Vector((0, 0, 0.3)), R.uniform(0, 6), R.uniform(0.06, 0.095)) @ Matrix.Rotation(R.uniform(-1.4, -0.4), 4, "X"))
        if k % 2 == 0:
            O.append(bout + d * 0.12 - Vector((0, 0, 0.05)))
        for _ in range(3):
            B.append(_vers(bout + d * rayon * 0.3 + Vector((R.uniform(-.1, .1), R.uniform(-.1, .1), R.uniform(-.1, .1))), d, 0, 0.016))
    seme(nom + "_feuillage", feuille_maillage(1.0, "#2f5a26"), V, dans)
    seme(nom + "_fleurs", rose_maillage("#f3ecdf", "#fbf7ee", 9), B, dans)
    m = _partage("orange", lambda: _boule_orange())
    for k, q in enumerate(O):
        pose(f"{nom}_orange{k}", m, dans, None, q, (R.random(), R.random(), 0)).scale = (1, 1, 1)


def _boule_orange():
    S, F, n, r = [], [], 18, 0.038
    for j in range(n + 1):
        t = math.pi * j / n
        for i in range(24):
            a = 6.28318 * i / 24
            S.append((r * math.sin(t) * math.cos(a), r * math.sin(t) * math.sin(a), r * 0.94 * math.cos(t)))
    for j in range(n):
        for i in range(24):
            F.append((j * 24 + i, j * 24 + (i + 1) % 24, (j + 1) * 24 + (i + 1) % 24, (j + 1) * 24 + i))
    m = maillage("orange", S, F, True)
    a = M.Atelier("MAT-orange")
    ton = a.melange(a.rampe(a.bruit(22), 0.3, 0.7), M.couleur("#d9771c"), M.couleur("#e79a35"))
    m.materials.append(a.fini(ton, a.rampe(a.bruit(30), 0.3, 0.7, 0.3, 0.45), a.relief(a.bruit(420, 2), 0.001, 0.7), Subsurface_Weight=0.1))
    return m


def jasmin(nom, lignes, dense=70, graine=0, dans="vegetation", c="#3c6430", fleur=("#f3ecdf", "#fbf7ee")):
    """Jasmin grimpant : tiges sinueuses le long des lignes, feuilles et petites fleurs étoilées."""
    R, V, B = random.Random(graine), [], []
    for k, pts in enumerate(lignes):
        P = [Vector(p) for p in pts]
        fin = []
        for a, b in zip(P, P[1:]):
            m = max(2, int((b - a).length / 0.12))
            fin += [a.lerp(b, i / m) + Vector((R.uniform(-.03, .03), R.uniform(-.03, .03), R.uniform(-.03, .03))) for i in range(m)]
        fin.append(P[-1])
        cordon(f"{nom}_tige{k}", fin, 0.008, M.bois("#5a4634", "z", 0.0), dans)
        for q in fin:
            for _ in range(max(1, dense // 8)):
                e = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
                V.append(_vers(q + e * 0.13 * R.random() ** 0.6, e, R.uniform(0, 6), R.uniform(0.04, 0.075)) @ Matrix.Rotation(R.uniform(-1.3, -0.2), 4, "X"))
            if R.random() < 0.75:
                e = Vector((R.uniform(-1, 1), R.uniform(-1, 0.1), R.uniform(-1, 1))).normalized()
                B += [_vers(q + e * 0.13 + Vector((R.uniform(-.04, .04), 0, R.uniform(-.04, .04))), e, 0, R.uniform(0.013, 0.02)) for _ in range(2)]
    seme(nom + "_feuilles", feuille_maillage(1.0, c), V, dans)
    seme(nom + "_fleurs", rose_maillage(*fleur, 9), B, dans)


def petales(nom, centre, rayon, n, tons="#c04a5c", z=0.02, graine=0, dans="fleurs"):
    """Pétales tombés au sol ou sur une table."""
    R = random.Random(graine)
    def fait():
        S = [((i / 2 - 1) * (0.55 + 0.45 * math.sin(math.pi * j / 4)) * 0.5, j / 4 - 0.5, 0.18 * ((i / 2 - 1) ** 2) + 0.1 * (j / 4 - 0.5) ** 2) for j in range(5) for i in range(5)]
        F = [(j * 5 + i, j * 5 + i + 1, (j + 1) * 5 + i + 1, (j + 1) * 5 + i) for j in range(4) for i in range(4)]
        m = maillage("petale", S, F, True)
        m.materials.append(MM.petale(tons, "#e9b7b4"))
        return m
    P = []
    for _ in range(n):
        a, r = R.uniform(0, 6.28), rayon * R.random() ** 0.6
        P.append(_mat((centre[0] + r * math.cos(a), centre[1] + r * math.sin(a), z + R.uniform(0, 0.006)), (R.uniform(-.35, .35), R.uniform(-.35, .35), R.uniform(0, 6)), R.uniform(0.022, 0.036)))
    seme(nom, _partage(("petale", tons), fait), P, dans)
