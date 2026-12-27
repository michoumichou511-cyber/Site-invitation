"""Petits objets : bougies, vases, thé, gâteaux, dragées, ballons, henné, bague. loc = point de pose."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import matieres as M
import matieres_maison as MM
import vegetal as V
from formes import bloc, cordon, maillage, pose, tourne

PI = math.pi
OR = lambda: M.laiton("#cfa04e", 0.25)
CUIVRE = lambda: M.laiton("#b8743f", 0.5)
ARGENT = lambda: M.laiton("#cfc8ba", 0.35)


def cercle(loc, r, z, n=48):
    return [(loc[0] + r * math.cos(6.28318 * i / n), loc[1] + r * math.sin(6.28318 * i / n), loc[2] + z) for i in range(n)]


def flamme(L, x, y, z, h=0.045, watts=1.6):
    """Flamme en goutte, plus une petite lumière chaude."""
    prof = [(0, 0), (h * 0.12, h * 0.08), (h * 0.17, h * 0.28), (h * 0.12, h * 0.6), (h * 0.04, h * 0.88), (0, h)]
    tourne("flamme", prof, M.lueur(1950, 14), "flammes", (x, y, z), 14)
    if watts:
        l = bpy.data.lights.new("lumiere_flamme", "POINT")
        l.energy, l.shadow_soft_size, l.use_temperature, l.temperature = watts, 0.02, True, 2100
        pose("lumiere_flamme", l, "flammes", None, (x, y, z + h * 0.6))
    L.flamme(x, y, z + h * 0.45, h * 1.6)


def bougie(L, nom, loc, h=0.16, r=0.03, c="#efe0c2", watts=1.6):
    x, y, z = loc
    R = random.Random(round(x * 97 + y * 53 + h * 31, 3))
    tourne(nom, [(0, 0), (r, 0), (r * 1.01, h * 0.5), (r * 0.98, h * 0.97), (r * 0.9, h), (r * 0.7, h - 0.004), (r * 0.25, h - 0.012), (0, h - 0.012)], MM.cire(c), "bougies", loc, 28)
    for k in range(3):  # coulures
        a, q = R.uniform(0, 6.28), h * R.uniform(0.25, 0.6)
        cordon(f"{nom}_coulure{k}", [(x + math.cos(a) * r * 1.01, y + math.sin(a) * r * 1.01, z + h - t * q) for t in (0, 0.3, 0.7, 1)], r * 0.13, MM.cire(c), "bougies")
    cordon(nom + "_meche", [(x, y, z + h - 0.013), (x + 0.001, y, z + h + 0.008)], 0.0012, M.bois("#1d120b", "z", 0), "bougies")
    flamme(L, x, y, z + h + 0.004, 0.04, watts)


def vase_fleuri(nom, loc, h=0.4, tons=(("#d98f97", "#f7e3de"),), graine=0, modele="brass_vase_03", rayon=None):
    from outils import ph
    _, d = ph(modele, loc, h * 0.55, graine, "fleurs")
    r = rayon or h * 0.42
    V.bouquet(nom + "_bouquet", (loc[0], loc[1], loc[2] + d.z + r * 0.42), r, int(26 + r * 60), tons, graine, "fleurs", r * 0.23)


def ballon(L, nom, loc, r, c, pied):
    S, n, k = [], 26, 32
    for j in range(n + 1):
        t = PI * j / n
        z = -math.cos(t)
        q = math.sin(t) * (1 - 0.13 * max(0, -z) ** 1.5)
        for i in range(k):
            a = 6.28318 * i / k
            S.append((q * r * math.cos(a), q * r * math.sin(a), z * r * (1.16 if z < 0 else 1.04)))
    F = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(n) for i in range(k)]
    pose(nom, maillage(nom, S, F, True), "ballons", MM.ballon(c), loc)
    b = Vector(loc) - Vector((0, 0, r * 1.16))
    tourne(nom + "_noeud", [(0.004, 0.012), (0.012, 0), (0.017, -0.012), (0.004, -0.012)], MM.ballon(c), "ballons", b, 14)
    p = Vector(pied)
    cordon(nom + "_fil", [b.lerp(p, t) + Vector((math.sin(t * 7 + r * 90) * 0.02, math.cos(t * 5) * 0.015, 0)) for t in [i / 14 for i in range(15)]], 0.0013, M.tissu("#e6dcc8"), "ballons")
    L.tour([(0, -r * 1.1), (r * 0.75, -r * 0.7), (r, 0), (r * 0.7, r * 0.7), (0, r)], loc, 8)


def ballons(L, nom, pied, n, tons, graine=0, haut=1.7, r=0.15, etale=0.28, poids="#8c2f3f"):
    R, places = random.Random(graine), []
    for i in range(n):
        for _ in range(60):
            q = Vector((pied[0] + R.uniform(-etale, etale), pied[1] + R.uniform(-etale * .6, etale * .6), pied[2] + haut + R.uniform(-0.32, 0.42)))
            if all((q - o).length > 2.02 * r for o in places):
                break
        places.append(q)
        ballon(L, f"{nom}{i}", q, r * R.uniform(0.9, 1.05), tons[i % len(tons)], pied)
    bloc(nom + "_poids", (0.09, 0.09, 0.07), (pied[0], pied[1], pied[2] + 0.035), M.velours(poids), "ballons", 0.01)


def plateau(nom, loc, r=0.32, mat=None, dans="objets"):
    """Plateau ciselé à bord relevé. Rend la hauteur de pose."""
    tourne(nom, [(0, 0), (r * 0.9, 0), (r * 0.96, 0.012), (r, 0.024), (r * 1.01, 0.03), (r * 0.985, 0.03), (r * 0.94, 0.014), (r * 0.88, 0.008), (0, 0.008)], mat or OR(), dans, loc, 64)
    for q in (0.3, 0.55, 0.78):
        P = [(loc[0] + r * q * math.cos(6.28318 * i / 80) * (1 + 0.05 * math.sin(i * PI / 5)), loc[1] + r * q * math.sin(6.28318 * i / 80) * (1 + 0.05 * math.sin(i * PI / 5)), loc[2] + 0.0085) for i in range(80)]
        cordon(f"{nom}_cisel{q}", P, 0.0016, CUIVRE(), dans, True)
    return loc[2] + 0.008


def theiere(nom, loc, h=0.26, rot=0.0, mat=None, dans="objets"):
    mat, k = mat or OR(), h / 0.26
    prof = ((0, 0), (0.05, 0), (0.052, 0.008), (0.04, 0.016), (0.062, 0.035), (0.082, 0.075), (0.078, 0.11), (0.05, 0.145), (0.036, 0.165), (0.04, 0.172), (0.043, 0.178),
            (0.036, 0.19), (0.016, 0.215), (0.009, 0.225), (0.013, 0.235), (0.011, 0.246), (0, 0.255))
    tourne(nom, [(r * k, z * k) for r, z in prof], mat, dans, loc, 40)
    c, s = math.cos(rot), math.sin(rot)
    X = lambda u, z: (loc[0] + u * k * c, loc[1] + u * k * s, loc[2] + z * k)
    o = cordon(nom + "_bec", [X(0.07, 0.07), X(0.105, 0.085), X(0.12, 0.12), X(0.135, 0.165), X(0.155, 0.178)], 0.009 * k, mat, dans)
    for p, r in zip(o.data.splines[0].points, (1.6, 1.25, 0.95, 0.75, 0.6)):
        p.radius = r
    cordon(nom + "_anse", [X(-0.045, 0.16), X(-0.09, 0.175), X(-0.12, 0.15), X(-0.118, 0.1), X(-0.095, 0.065), X(-0.07, 0.06)], 0.0055 * k, mat, dans)


def verre(nom, loc, h=0.085, dans="objets", the="#8a4d18"):
    tourne(nom, [(0, 0), (0.02, 0), (0.021, 0.004), (0.0225, h * 0.4), (0.029, h), (0.0275, h), (0.021, h * 0.4), (0.019, 0.008), (0, 0.008)], M.vitre(), dans, loc, 32)
    tourne(nom + "_the", [(0, 0.009), (0.0188, 0.009), (0.0205, h * 0.4), (0.0245, h * 0.72), (0, h * 0.72)], M.bois(the, vernis=1.0), dans, loc, 32)
    for z, r in ((h * 0.97, 0.0291), (h * 0.55, 0.0246)):
        cordon(f"{nom}_filet{z:.2f}", cercle(loc, r, z, 32), 0.0009, OR(), dans, True)


def _boule(mat, r):
    S = [(r * math.sin(PI * j / 8) * math.cos(6.28318 * i / 14), r * math.sin(PI * j / 8) * math.sin(6.28318 * i / 14), r * 0.9 - r * 0.9 * math.cos(PI * j / 8)) for j in range(9) for i in range(14)]
    F = [(j * 14 + i, j * 14 + (i + 1) % 14, (j + 1) * 14 + (i + 1) % 14, (j + 1) * 14 + i) for j in range(8) for i in range(14)]
    m = maillage("boule", S, F, True)
    m.materials.append(mat)
    return m


def _prisme(nom, contour, couches, mat):
    n = len(contour)
    S = [(x * k, y * k, z) for z, k in couches for x, y in contour]
    F = [tuple(range(n - 1, -1, -1)), tuple(range((len(couches) - 1) * n, len(couches) * n))]
    F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(couches) - 1) for i in range(n)]
    m = maillage(nom, S, F)
    m.materials.append(mat)
    return m


def gateaux(nom, loc, r=0.2, graine=0, etages=3, dans="objets"):
    """Pyramide de petits gâteaux aux amandes : losanges dorés, boules, étoiles glacées."""
    R = random.Random(graine)
    etoile = [(0.027 * (1 if i % 2 else 0.66) * math.cos(PI * i / 8), 0.027 * (1 if i % 2 else 0.66) * math.sin(PI * i / 8)) for i in range(16)]
    plat = ((0, 0.93), (0.014, 1), (0.022, 0.8))
    sortes = [("dore", V._partage("losange", lambda: _prisme("losange", [(0.034, 0), (0, 0.021), (-0.034, 0), (0, -0.021)], plat, M.enduit("#c98d46", 0.7)))),
              ("glace", V._partage("etoile_g", lambda: _prisme("etoile", etoile, plat, MM.creme("#f4e9d8")))),
              ("rose", V._partage("etoile_r", lambda: _prisme("etoile", etoile, plat, MM.creme("#e9b9b6")))),
              ("vert", V._partage("boule_v", lambda: _boule(MM.creme("#b9c79a"), 0.02)))]
    perle = V._partage("perle", lambda: _boule(MM.creme("#e8d6b0"), 0.006))
    P, B = {k: [] for k, _ in sortes}, []
    for e in range(etages):
        ray, z, rang = r * (1 - e * 0.3), loc[2] + e * 0.023, 0
        while ray > 0.02:
            n, cle = max(1, int(6.283 * ray / 0.062)), sortes[(rang + e) % len(sortes)][0]
            for i in range(n):
                a = 6.283 * i / n + e * 0.4
                x, y = loc[0] + ray * math.cos(a), loc[1] + ray * math.sin(a)
                P[cle].append(Matrix.Translation((x, y, z + R.uniform(0, 0.002))) @ Matrix.Rotation(a + R.uniform(-.1, .1), 4, "Z"))
                B.append(Matrix.Translation((x, y, z + (0.034 if cle == "vert" else 0.021))))
            ray, rang = ray - 0.056, rang + 1
    for cle, m in sortes:
        if P[cle]:
            V.seme(f"{nom}_{cle}", m, P[cle], dans)
    V.seme(nom + "_perles", perle, B, dans)


def dragees(nom, loc, r=0.1, n=120, graine=0, tons=("#f3ecdf", "#e9bfc0", "#bcd3d8"), dans="objets"):
    """Tas de dragées dans une coupe."""
    R = random.Random(graine)

    def fait(c):
        S = [(0.013 * math.sin(PI * a / 8) * math.cos(6.28318 * i / 12), 0.0085 * math.sin(PI * a / 8) * math.sin(6.28318 * i / 12), 0.006 * math.cos(PI * a / 8)) for a in range(9) for i in range(12)]
        F = [(a * 12 + i, a * 12 + (i + 1) % 12, (a + 1) * 12 + (i + 1) % 12, (a + 1) * 12 + i) for a in range(8) for i in range(12)]
        m = maillage("dragee", S, F, True)
        m.materials.append(MM.creme(c))
        return m
    for j, c in enumerate(tons):
        P = []
        for _ in range(n // len(tons)):
            a, q = R.uniform(0, 6.283), r * R.random() ** 0.5
            z = loc[2] + (1 - (q / r) ** 2) * r * 0.55 * R.uniform(0.55, 1)
            P.append(Matrix.Translation((loc[0] + q * math.cos(a), loc[1] + q * math.sin(a), z)) @ Matrix.Rotation(R.uniform(0, 6), 4, "Z") @ Matrix.Rotation(R.uniform(-.7, .7), 4, "X"))
        V.seme(f"{nom}_{j}", V._partage(("dragee", c), lambda c=c: fait(c)), P, dans)


def coupe(nom, loc, r=0.12, h=0.12, mat=None, dans="objets"):
    """Coupe sur pied ; le fond est à 58 % de h."""
    tourne(nom, [(0, 0), (r * 0.5, 0), (r * 0.52, h * 0.06), (r * 0.16, h * 0.16), (r * 0.12, h * 0.4), (r * 0.3, h * 0.52), (r * 0.85, h * 0.8), (r, h), (r * 0.96, h), (r * 0.8, h * 0.84), (r * 0.25, h * 0.6), (0, h * 0.58)], mat or OR(), dans, loc, 48)


def mrach(nom, loc, h=0.27, dans="objets", mat=None):
    """Aspersoir à eau de fleur d'oranger : panse ronde, long col fin."""
    k, mat = h / 0.27, mat or ARGENT()
    prof = ((0, 0), (0.034, 0), (0.036, 0.006), (0.018, 0.016), (0.02, 0.022), (0.05, 0.048), (0.056, 0.07), (0.046, 0.095), (0.02, 0.115), (0.012, 0.135), (0.015, 0.142),
            (0.01, 0.15), (0.007, 0.2), (0.0055, 0.24), (0.009, 0.247), (0.0095, 0.256), (0.004, 0.264), (0, 0.265))
    tourne(nom, [(r * k, z * k) for r, z in prof], mat, dans, loc, 40)
    for a in range(8):
        q = a * PI / 4
        cordon(f"{nom}_cote{a}", [(loc[0] + r * k * math.cos(q), loc[1] + r * k * math.sin(q), loc[2] + z * k) for r, z in ((0.021, 0.024), (0.05, 0.047), (0.057, 0.07), (0.047, 0.094), (0.021, 0.114))], 0.0016 * k, mat, dans)


def bol_henne(nom, loc, r=0.13, dans="objets"):
    tourne(nom, [(0, 0), (r * 0.5, 0), (r * 0.5, 0.01), (r * 0.42, 0.02), (r * 0.8, r * 0.42), (r, r * 0.72), (r * 1.03, r * 0.76), (r * 0.98, r * 0.76), (r * 0.78, r * 0.48), (0, r * 0.3)], CUIVRE(), dans, loc, 48)
    a = M.Atelier("MAT-henne")
    ton = a.melange(a.rampe(a.bruit(30), 0.35, 0.7), M.couleur("#4c4a1c"), M.couleur("#6b5a22"))
    pate = a.fini(ton, a.rampe(a.bruit(24), 0.3, 0.7, 0.35, 0.6), a.relief(a.bruit(45, 4, tord=1.5), 0.008, 0.9))
    S, F = [], []
    for j in range(10):
        q = j / 9
        for i in range(36):
            t = 6.28318 * i / 36
            S.append((r * 0.9 * q * math.cos(t), r * 0.9 * q * math.sin(t), r * (0.62 + 0.16 * (1 - q * q) + 0.03 * math.sin(q * 14 + t))))
        if j:
            F += [((j - 1) * 36 + i, (j - 1) * 36 + (i + 1) % 36, j * 36 + (i + 1) % 36, j * 36 + i) for i in range(36)]
    pose(nom + "_pate", maillage(nom + "_pate", S, F, True), dans, pate, loc)


def piece_or(nom, loc, r=0.016, incline=(0.2, 0.1, 0), dans="objets"):
    o = tourne(nom, [(0, 0), (r, 0), (r * 1.02, 0.0008), (r, 0.0022), (r * 0.9, 0.0022), (r * 0.87, 0.0015), (0, 0.0015)], M.laiton("#e0b04c", 0.15), dans, loc, 48)
    o.rotation_euler = incline


def coffret_bague(nom, loc, rot=0.0, k=1.0, dans="objets"):
    """Écrin ouvert, coussin de satin et bague."""
    base = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(k, 4)
    vel = M.velours("#6e1a30")
    for o, l, inc in ((bloc(nom, (0.11, 0.09, 0.045), (0, 0, 0), vel, dans, 0.006), (0, 0, 0.0225), 0),
                      (bloc(nom + "_couvercle", (0.11, 0.09, 0.026), (0, 0, 0), vel, dans, 0.006), (0, 0.062, 0.082), 1.25),
                      (bloc(nom + "_satin", (0.096, 0.076, 0.018), (0, 0, 0), M.velours("#efe3d0"), dans, 0.007), (0, 0, 0.042), 0)):
        o.data.transform(base @ Matrix.Translation(l) @ Matrix.Rotation(-inc, 4, "X"))
    A = [tuple(base @ Vector((0.0125 * math.cos(t), 0, 0.066 + 0.0125 * math.sin(t)))) for t in [6.28318 * i / 40 for i in range(40)]]
    cordon(nom + "_anneau", A, 0.0014 * k, OR(), dans, True)
    tourne(nom + "_pierre", [(0, 0), (0.0052 * k, 0.005 * k), (0.0052 * k, 0.0062 * k), (0.0032 * k, 0.0085 * k), (0, 0.0085 * k)], M.vitre(), dans, tuple(base @ Vector((0, 0, 0.0785))), 8)
