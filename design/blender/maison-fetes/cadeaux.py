"""Gâteau d'anniversaire, cadeaux, livres, diplôme et toque. Aucun lettrage."""
import math
import random

from mathutils import Euler, Matrix, Vector

import matieres as M
import matieres_maison as MM
import vegetal as V
from formes import bloc, cordon, maillage, pose, tourne
from objets import OR, coupe, flamme

PI = math.pi


def cadeau(L, nom, dim, loc, rot, papier, ruban, dans="cadeaux"):
    x, y, z = dim
    c = (loc[0], loc[1], loc[2] + z / 2)
    bloc(nom, dim, c, MM.papier(papier, 0.42), dans, 0.006, (0, 0, rot))
    bloc(nom + "_couvercle", (x + 0.012, y + 0.012, z * 0.24), (loc[0], loc[1], loc[2] + z * 0.88), MM.papier(papier, 0.42), dans, 0.005, (0, 0, rot))
    m = M.velours(ruban)
    for d in ((x + 0.018, 0.035, z + 0.012), (0.035, y + 0.018, z + 0.012)):
        bloc(nom + "_ruban", d, (c[0], c[1], c[2] + 0.004), m, dans, 0.002, (0, 0, rot))
    haut = loc[2] + z + 0.012
    S, F = [], []
    for k in range(6):  # nœud : boucles de ruban plat
        a, g = rot + k * PI / 3 + 0.3, 0.055 + 0.014 * (k % 2)
        for i in range(13):
            t = 2 * PI * i / 12
            u, w = g * (1 - math.cos(t)) * 0.62, 0.55 * g * math.sin(t) + g * 0.18 * (1 - math.cos(t))
            for s in (-1, 1):
                l = 0.015 * (0.45 + 0.55 * math.sin(t / 2))
                S.append((math.cos(a) * u - math.sin(a) * s * l + loc[0], math.sin(a) * u + math.cos(a) * s * l + loc[1], haut + max(0, w)))
            if i:
                b = len(S) - 2
                F.append((b - 2, b - 1, b + 1, b))
    o = pose(nom + "_noeud", maillage(nom + "_noeud", S, F, True), dans, m)
    o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.0015
    L.boite((x, y, z), c, rot)


def livres(nom, loc, n=5, graine=0, rot=0.0, tons=("#6b1f2a", "#1f3f5c", "#2f5a3c", "#8a6a34", "#4a2f22"), dans="objets", debout=False):
    """Livres reliés : dos arrondi, tranche de papier, filets d'or. debout : rangés sur x, dos vers -y local."""
    R, z, x = random.Random(graine), loc[2], 0.0
    for i in range(n):
        l, p, e = R.uniform(0.15, 0.2), R.uniform(0.21, 0.27), R.uniform(0.024, 0.045)
        if debout:
            base = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Translation((x + e / 2, 0, p / 2)) @ Matrix.Rotation(PI / 2, 4, "Y")
            x += e + 0.002
        else:
            base = Matrix.Translation((loc[0], loc[1], z + e / 2)) @ Matrix.Rotation(rot + R.uniform(-0.22, 0.22), 4, "Z")
            z += e
        cuir = M.bois(tons[i % len(tons)], "z", 0.15)
        P = [bloc(f"{nom}{i}_plat{s}", (p, l, 0.003), (0, 0, s * (e / 2 - 0.0015)), cuir, dans, 0.001) for s in (-1, 1)]
        P.append(bloc(f"{nom}{i}_pages", (p - 0.012, l - 0.008, e - 0.006), (0, 0.004, 0), MM.papier("#e9dcc2", 0.85), dans, 0.002))
        P.append(bloc(f"{nom}{i}_dos", (p, 0.008, e), (0, -l / 2 - 0.002, 0), cuir, dans, 0.0035))
        P += [bloc(f"{nom}{i}_nerf", (0.005, 0.004, e * 0.98), (u * p, -l / 2 - 0.0065, 0), OR(), dans, 0.0015) for u in (-0.36, -0.2, 0.2, 0.36)]
        for o in P:
            o.matrix_world = base @ Matrix.Translation(o.location)
    return z


def parchemin(nom, loc, l=0.34, r=0.024, rot=0.3, dans="objets"):
    """Diplôme roulé, ruban noué ; vierge."""
    S, F, n = [], [], 90
    for i in range(n + 1):
        a, q = 6 * PI * i / n, r * (0.5 + 0.5 * i / n)
        S += [(s * l / 2, q * math.cos(a), q * math.sin(a) + r) for s in (-1, 1)]
        if i:
            F.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    o = pose(nom, maillage(nom, S, F, True), dans, MM.papier("#f0e4cb", 0.7), loc, (0, 0, rot))
    o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.0008
    m = M.velours("#8c1f2f")
    q = tourne(nom + "_ruban", [(r * 1.03, -0.011), (r * 1.07, -0.009), (r * 1.07, 0.009), (r * 1.03, 0.011)], m, dans, (loc[0], loc[1], loc[2] + r), 32)
    q.rotation_euler = (0, PI / 2, rot)
    c, s = math.cos(rot), math.sin(rot)
    for k in (-1, 1):
        cordon(f"{nom}_bout{k}", [(loc[0] + s * 0.02, loc[1] - c * r * 1.05, loc[2] + r), (loc[0] + k * 0.02 * c + s * 0.05, loc[1] - c * 0.05 + k * 0.02 * s, loc[2] + 0.004),
                                  (loc[0] + k * 0.05 * c + s * 0.09, loc[1] - c * 0.09, loc[2] + 0.004)], 0.004, m, dans)


def toque(nom, loc, rot=0.4, t=0.26, dans="objets", k=1.0):
    """Toque de lauréat : calotte, plateau carré, gland doré. k : taille de la calotte."""
    m = M.velours("#1b2138")
    tourne(nom + "_calotte", [(a * k, b * k) for a, b in ((0.09, 0), (0.094, 0.004), (0.092, 0.05), (0.085, 0.078), (0, 0.08))], m, dans, loc, 40)
    bloc(nom, (t, t, 0.007), (loc[0], loc[1], loc[2] + 0.084 * k), m, dans, 0.003, (0.03, 0.02, rot))
    x, y, z = loc[0], loc[1], loc[2] + 0.084 * k + 0.006
    bord = Matrix.Translation((*loc[:2], loc[2] + 0.084 * k + 0.002)) @ Euler((0.03, 0.02, rot)).to_matrix().to_4x4()
    cordon(nom + "_bord", [tuple(bord @ Vector((a * t / 2, b * t / 2, 0))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.0035, OR(), dans, True)
    tourne(nom + "_bouton", [(0, 0), (0.011, 0), (0.009, 0.006), (0, 0.008)], OR(), dans, (x, y, z), 16)
    a = rot + PI / 4 - PI / 2
    b = (x + math.cos(a) * t * 0.6, y + math.sin(a) * t * 0.6)
    cordon(nom + "_cordon", [(x, y, z + 0.004), ((x + b[0]) / 2, (y + b[1]) / 2 + 0.012, z), (*b, z - 0.004), (b[0], b[1] - 0.006, z - 0.05)], 0.0028, OR(), dans)
    for i in range(22):
        q = 6.28318 * i / 22
        cordon(nom + "_gland", [(b[0], b[1] - 0.006, z - 0.045), (b[0] + 0.007 * math.cos(q), b[1] - 0.006 + 0.007 * math.sin(q), z - 0.07),
                                (b[0] + 0.009 * math.cos(q), b[1] - 0.006 + 0.009 * math.sin(q), loc[2] + 0.002)], 0.0011, M.tissu("#d2a548"), dans)


def _rosette():
    def fait():
        n, m = 20, 9
        S = []
        for j in range(m + 1):
            t = j / m
            for i in range(n):
                a = 6.28318 * i / n
                r = (1 - t) ** 0.7 * (0.82 + 0.18 * math.cos(6 * a + t * 5))
                S.append((r * math.cos(a), r * math.sin(a), t * 1.15 - 0.1))
        F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)]
        q = maillage("rosette", S, F, True)
        q.materials.append(MM.creme("#f8f0e2"))
        return q
    return V._partage("rosette", fait)


def _fraise():
    S, n, m = [], 20, 12
    for j in range(m + 1):
        t = j / m
        r = 0.0185 * math.sin(PI * min(1, t ** 0.8 * 0.98 + 0.01)) ** 0.75
        S += [(r * math.cos(6.28318 * i / n), r * math.sin(6.28318 * i / n), 0.042 * (1 - t)) for i in range(n)]
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]
    g = maillage("fraise", S, F, True)
    a = M.Atelier("MAT-fraise")
    v = a.n("ShaderNodeTexVoronoi")
    a.met(v.inputs["Vector"], a.co)
    v.inputs["Scale"].default_value = 210
    grain = a.rampe(v.outputs["Distance"], 0.2, 0.32)
    ton = a.melange(a.rampe(a.bruit(40), 0.3, 0.7), M.couleur("#a3141c"), M.couleur("#c9332c"))
    ton = a.melange(grain, M.couleur("#d9b45a"), ton)
    g.materials.append(a.fini(ton, a.rampe(a.bruit(60), 0.3, 0.7, 0.18, 0.32), a.relief(grain, 0.0008, 0.8), Subsurface_Weight=0.15, Subsurface_Scale=0.005, Coat_Weight=0.35))
    return g


def gateau_fete(L, loc, dans="gateau"):
    """Grand gâteau à trois étages : crème, rosettes, fraises et bougies allumées. Rend sa hauteur."""
    x, y, z = loc
    coupe("presentoir", loc, 0.27, 0.1, OR(), dans)
    z += 0.1
    tourne("presentoir_plat", [(0, 0), (0.29, 0), (0.3, 0.008), (0.29, 0.012), (0, 0.012)], OR(), dans, (x, y, z - 0.006), 64)
    z += 0.006
    fraise = V._partage("fraise", _fraise)
    etages = ((0.245, 0.13, "#f5eadb"), (0.175, 0.12, "#eec2bd"), (0.11, 0.11, "#f5eadb"))
    for k, (r, h, c) in enumerate(etages):
        S, n, m = [], 96, 14
        for j in range(m + 1):  # crème lissée à la spatule : stries et bord irrégulier
            for i in range(n):
                a = 6.28318 * i / n
                q = r + 0.0016 * math.sin(j * 2.4 + a * 2) + 0.0012 * math.sin(a * 7 + j)
                S.append((q * math.cos(a), q * math.sin(a), h * j / m + (0.0025 * math.sin(a * 5 + k) if j == m else 0)))
        F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)]
        S.append((0, 0, h))
        F += [(m * n + i, m * n + (i + 1) % n, len(S) - 1) for i in range(n)]
        pose(f"gateau{k}", maillage(f"gateau{k}", S, F, True), dans, MM.creme(c), (x, y, z))
        nb = int(r * 150)
        P = [Matrix.Translation((x + r * 0.985 * math.cos(6.28318 * i / nb), y + r * 0.985 * math.sin(6.28318 * i / nb), z + dz)) @ Matrix.Rotation(i * 2.4, 4, "Z") @ Matrix.Scale(e, 4)
             for i in range(nb) for dz, e in ((0.006, 0.021), (h - 0.004, 0.019))]
        V.seme(f"gateau{k}_rosettes", _rosette(), P, dans)
        if k < 2:  # fraises sur le rebord
            q = (r + etages[k + 1][0]) / 2 + 0.002
            n = int(6.283 * q / 0.05)
            V.seme(f"gateau{k}_fraises", fraise, [Matrix.Translation((x + q * math.cos(6.28318 * i / n), y + q * math.sin(6.28318 * i / n), z + h + 0.002)) @ Matrix.Rotation(i * 1.7, 4, "Z") for i in range(n)], dans)
        L.tour([(r, 0), (r, h), (0, h)], (x, y, z), 10)
        z += h
    for i in range(7):
        a = 6.28318 * i / 7
        px, py, hb = x + 0.07 * math.cos(a), y + 0.07 * math.sin(a), 0.1
        tourne(f"bougie_gateau{i}", [(0, 0), (0.0045, 0), (0.0045, hb), (0, hb)], MM.cire(("#d9707a", "#e6b64a", "#3f8f9a")[i % 3]), dans, (px, py, z), 14)
        flamme(L, px, py, z + hb + 0.003, 0.03, 0.7)
    V.seme("fraises_haut", fraise, [Matrix.Translation((x + 0.03 * math.cos(k * 2.1), y + 0.03 * math.sin(k * 2.1), z)) @ Matrix.Rotation(k, 4, "Z") for k in range(3)], dans)
    return z
