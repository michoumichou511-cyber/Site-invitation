"""La cour (wast ed-dar) : arcades sur deux niveaux, six portes, fontaine, orangers, jasmin, fin de journée."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import cotes as C
import film
import decor_portes as D
import matieres as M
import matieres_maison as MM
import mobilier as B
import objets as O
import vegetal as V
from formes import bloc, cordon, coussin, lanterne, pose, tapis, tourne
from outils import Lieu, ph
from structure import arcade, cintre, mur, porte, rect

PI = math.pi
TONS = {  # bois, motif, fond, zellige du tour
    "mariage": ("#7a4a22", "#d9ab4e", "#6a1524", ("#f0e6d2", "#7a1b2b", "#cf9a3a")),
    "fiancailles": ("#7d5638", "#d8b273", "#a8656c", ("#f3e9da", "#b8737a", "#cfa257")),
    "henne": ("#5c3216", "#c98f3a", "#2f5a34", ("#efe3cb", "#2f6340", "#b4502a")),
    "naissance": ("#8a6a4c", "#e0c591", "#6f98a3", ("#f5eee0", "#7fb0b8", "#e2c48e")),
    "anniversaire": ("#74441f", "#e0b04a", "#1c6a7c", ("#f2e8d4", "#127080", "#d9772c")),
    "reussite": ("#4f2e19", "#cfa04a", "#1d3f6b", ("#f0e7d6", "#1d4a80", "#c9963a")),
}


def _balustrade(L, nom, a, b, z):
    """Garde-corps de bois tourné entre deux points."""
    a, b = Vector(a), Vector(b)
    d = b - a
    l, rot = d.length, math.atan2(d.y, d.x)
    noyer = M.bois("#54301a", "x", 0.3)
    m = (a + b) / 2
    for zz, h, p in ((0.05, 0.06, 0.07), (C.RAMPE - 0.02, 0.06, 0.09), (C.RAMPE * 0.76, 0.03, 0.045)):
        bloc(f"{nom}_lisse{zz:.2f}", (l, p, h), (m.x, m.y, z + zz), noyer, "balustrade", 0.012, (0, 0, rot))
    n = int(l / 0.105)
    prof = [(0.018, 0.07), (0.018, 0.14), (0.027, 0.17), (0.014, 0.2), (0.026, 0.3), (0.028, 0.34), (0.014, 0.42), (0.024, 0.45), (0.014, 0.48), (0.018, 0.52), (0.018, C.RAMPE - 0.04)]
    modele = bpy.data.meshes.get("fuseau")
    if not modele:
        o = tourne("fuseau", prof, M.bois("#5e3820", "z", 0.3), "balustrade", (0, 0, 0), 14)
        modele = o.data
        bpy.data.objects.remove(o)
    P = [Matrix.Translation(a.lerp(b, (i + 0.5) / n) + Vector((0, 0, z))) for i in range(n)]
    V.seme(nom + "_fuseaux", modele, P, "balustrade")
    L.boite((l, 0.05, C.RAMPE), (m.x, m.y, z + C.RAMPE / 2), rot)


def _tuiles(nom, x0, x1, y, z, rot, long=0.42):
    """Rang de tuiles vernissées en bord de toit, chacune un peu décalée."""
    R = random.Random(4)
    S, F = [], []
    for j in range(5):
        for i in range(9):
            a = PI * i / 8
            S.append((0.066 * math.cos(a) * (1 - 0.03 * j), -long * j / 4, 0.058 * math.sin(a)))
    F = [(j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i) for j in range(4) for i in range(8)]
    from formes import maillage
    m = maillage("tuile", S, F, True)
    m.materials.append(MM.tuile())
    n = int((x1 - x0) / 0.125)
    base = Matrix.Rotation(rot, 4, "Z")
    P = []
    for i in range(n):
        x = x0 + (i + 0.5) * (x1 - x0) / n
        for rang in range(2):
            P.append(base @ Matrix.Translation((x + R.uniform(-.004, .004), y - rang * 0.33 + 0.3, z - rang * 0.12 + 0.1 + R.uniform(-.004, .004))) @ Matrix.Rotation(0.36 + R.uniform(-.02, .02), 4, "X"))
    o = V.seme(nom, m, P, "toit")
    o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.012


def _fontaine(L):
    x, y, _ = C.FONTAINE
    marbre = M.marbre("#ebe4d6")
    r = 1.12
    pr = [(0, 0), (r, 0), (r, 0.05), (r * 0.95, 0.07), (r * 0.95, 0.4), (r * 1.03, 0.43), (r * 1.05, 0.47), (r * 1.03, 0.5), (r * 0.86, 0.5), (r * 0.84, 0.47), (r * 0.84, 0.3), (0, 0.3)]
    tourne("bassin", pr, marbre, "fontaine", (x, y, 0), 8)
    for k in range(8):  # panneaux de zellige sur chaque pan
        a = (k + 0.5) * PI / 4
        q = r * 0.95 * math.cos(PI / 8) + 0.004
        bloc(f"bassin_zellige{k}", (0.7, 0.014, 0.27), (x + q * math.cos(a), y + q * math.sin(a), 0.235), M.zellige("#f0e6d2", "#0f5b74", "#c98a2b", 0.1, "xz"), "fontaine", 0.003, (0, 0, a + PI / 2))
    tourne("eau", [(r * 0.85, 0.42), (r * 0.5, 0.421), (0, 0.42)], MM.eau("#2f8f96"), "fontaine", (x, y, 0), 48)
    tourne("vasque", [(0, 0.3), (0.2, 0.3), (0.21, 0.36), (0.1, 0.42), (0.07, 0.5), (0.1, 0.6), (0.065, 0.68), (0.075, 0.8), (0.3, 0.9), (0.4, 0.985), (0.41, 1.0),
                      (0.385, 1.0), (0.28, 0.93), (0.05, 0.9), (0.045, 1.0), (0.07, 1.04), (0.03, 1.1), (0, 1.12)], marbre, "fontaine", (x, y, 0), 48)
    tourne("eau_vasque", [(0.35, 0.975), (0, 0.975)], MM.eau("#2f8f96"), "fontaine", (x, y, 0), 40)
    for k in range(16):  # rideau de filets d'eau, un peu irréguliers
        a, q = k * PI / 8 + 0.1 * math.sin(k * 7), 0.13 + 0.05 * math.sin(k * 3)
        cordon(f"filet{k}", [(x + math.cos(a) * (0.4 + q * t), y + math.sin(a) * (0.4 + q * t), 0.995 - 0.57 * t * t) for t in [i / 10 for i in range(11)]], 0.0055 + 0.002 * math.sin(k * 5), M.vitre(), "fontaine")
    for k in range(7):  # bouquet d'eau au sommet
        a = k * 2 * PI / 7
        cordon(f"jet{k}", [(x + math.cos(a) * 0.2 * t, y + math.sin(a) * 0.2 * t, 1.1 + 1.5 * t - 1.63 * t * t) for t in [i / 12 for i in range(13)]], 0.006, M.vitre(), "fontaine")
    for k in range(5):  # ronds dans l'eau
        a = k * 2.4
        cordon(f"rond{k}", O.cercle((x + 0.56 * math.cos(a), y + 0.56 * math.sin(a), 0), 0.07 + 0.02 * (k % 3), 0.421, 40), 0.004, MM.eau("#2f8f96"), "fontaine", True)
    V.petales("petales_eau", (x, y), 0.7, 60, "#d88a94", 0.425, 5)
    L.tour([(r, 0), (r * 0.95, 0.42), (r * 1.05, 0.5), (r * 0.85, 0.5), (r * 0.84, 0.42)], (x, y, 0), 8)
    L.tour([(r * 0.85, 0.42), (0, 0.42)], (x, y, 0), 12, "eau")
    L.tour([(0.2, 0.42), (0.08, 0.55), (0.08, 0.8), (0.4, 1.0), (0, 1.1)], (x, y, 0), 10)


def construit():
    L = Lieu("cour", C.VUES_COUR)
    chaux, chaux2 = M.enduit("#f2ebdf", 0.6), M.enduit("#efe6d8", 0.65)
    X, Y, E, G = C.COUR_X, C.COUR_Y, C.ETAGE, C.GALERIE
    bord = X + C.EPAIS_ARC + G - 0.3
    # ── Sols ──
    bloc("sol_cour", (2 * bord, C.MUR_PORTES - C.AVANT, 0.12), (0, (C.MUR_PORTES + C.AVANT) / 2, -0.06), M.zellige("#e6dcc8", "#37616a", "#a35c38", 0.52), "structure")
    bloc("sol_centre", (4.6, 4.6, 0.02), (0, C.FONTAINE[1], 0.002), M.zellige("#efe7d6", "#0f5b74", "#c98a2b", 0.3), "structure", 0.004)
    L.plan((-bord, C.AVANT, 0), (bord, C.AVANT, 0), (bord, C.MUR_PORTES, 0), (-bord, C.MUR_PORTES, 0))
    # ── Mur des portes ──
    trous = [cintre(C.PORTE_L, C.PORTE_DROIT, x, et * E - (0.001 if not et else 0)) for x, et in C.PORTES.values()]
    mur("mur_portes", [rect(-bord, bord, -0.02, C.ACROTERE), *trous], C.JAMBAGE, chaux, loc=(0, C.MUR_PORTES, 0))
    L.perce([rect(-bord, bord, 0, C.ACROTERE), *[cintre(C.PORTE_L, C.PORTE_DROIT, x, et * E + (0.002 if not et else 0), 28) for x, et in C.PORTES.values()]], Matrix.Translation((0, C.MUR_PORTES, 0)), C.JAMBAGE)
    portes = []
    for id_, (x, et) in C.PORTES.items():
        b, m, f, z = TONS[id_]
        porte(L, "porte_" + id_, x, C.MUR_PORTES, et * E, b, m, f, z)
        portes.append({"id": id_, "pos": [round(x, 4), et * E, -C.MUR_PORTES], "cap": 0, "l": C.PORTE_L, "h": C.PORTE_H, "arc": C.PORTE_DROIT})
    for et in (0, 1):  # soubassement entre les portes
        lims = [-bord] + [k for x in (-C.TRAVEE, 0, C.TRAVEE) for k in (x - 1.04, x + 1.04)] + [bord]
        for i in range(0, 8, 2):
            a, b = lims[i], lims[i + 1]
            bloc(f"faience{et}{i}", (b - a, 0.03, 1.15), ((a + b) / 2, C.MUR_PORTES - 0.015, et * E + 0.575), M.zellige("#f0e9da", "#0f5b74", "#c98a2b", 0.16, "xz"), "decor")
            bloc(f"bandeau{et}{i}", (b - a, 0.05, 0.05), ((a + b) / 2, C.MUR_PORTES - 0.025, et * E + 1.17), M.bois("#4a2a17"), "decor", 0.012)
        bloc(f"frise_portes{et}", (2 * bord, 0.03, 0.34), (0, C.MUR_PORTES - 0.015, et * E + 3.05), MM.stuc("#f3ecdf", 0.3), "decor")
    # ── Galeries : dalle, plafond de bois, murs latéraux ──
    for et in (0, 1):
        z = (et + 1) * E if et == 0 else C.ACROTERE - 0.45
        for nom, dim, loc in (("fond", (2 * bord, G + 0.02, 0.22), (0, Y + G / 2, z - 0.11)), ("g", (G + 0.04, Y - C.AVANT, 0.22), (-bord + G / 2 - 0.02, (Y + C.AVANT) / 2, z - 0.11)),
                              ("d", (G + 0.04, Y - C.AVANT, 0.22), (bord - G / 2 + 0.02, (Y + C.AVANT) / 2, z - 0.11))):
            bloc(f"dalle{et}_{nom}", dim, loc, M.zellige("#e6dcc8", "#8c4a2f", "#37616a", 0.3) if et == 0 else chaux, "structure", 0.01)
            bloc(f"plafond{et}_{nom}", (dim[0], dim[1], 0.03), (loc[0], loc[1], loc[2] - 0.13), MM.bois_peint("#5a3018", "#c9983f", "#1f5a50", 0.5), "structure", 0.004)
        for i in range(26):
            bloc(f"solive{et}_{i:02d}", (0.08, G, 0.12), (-bord + 0.2 + i * (2 * bord - 0.4) / 25, Y + G / 2 + 0.1, z - 0.3), M.bois("#4a2a17", "y"), "structure", 0.01)
    L.boite((2 * bord, G, 0.22), (0, Y + G / 2, E - 0.11))
    for c in (-1, 1):
        mur(f"mur_lateral{c}", [rect(-9, 9, -0.02, C.ACROTERE)], 0.3, chaux2, loc=(c * bord, 0, 0), rot=-c * PI / 2)
        L.plan((c * bord, C.AVANT, 0), (c * bord, C.MUR_PORTES, 0), (c * bord, C.MUR_PORTES, C.ACROTERE), (c * bord, C.AVANT, C.ACROTERE))
        L.boite((G, Y - C.AVANT, 0.22), (c * (bord - G / 2), (Y + C.AVANT) / 2, E - 0.11))
        for et in (0, 1):
            for k in range(3):  # arcs aveugles de zellige sur les murs de côté
                yc, zc = -c * (Y - C.TRAVEE * (k + 0.5)), et * E + 1.2
                pos = lambda d: (c * (bord - d), 0, 0)
                mur(f"aveugle{c}{et}{k}", [cintre(1.15, 0.85, yc, zc)], 0.025, M.zellige("#f3ecdf", ("#0f5b74", "#7a1b2b", "#2f6340")[k], "#c98a2b", 0.2, "yz"), "decor", pos(0.025), -c * PI / 2, 0.004)
                mur(f"aveugle_cadre{c}{et}{k}", [cintre(1.45, 0.85, yc, zc), cintre(1.15, 0.85, yc, zc + 0.001)], 0.06, MM.stuc("#f3ecdf", 0.16, "yz"), "decor", pos(0.06), -c * PI / 2, 0.012)
            bloc(f"faience_lat{c}{et}", (0.03, Y - C.AVANT + G, 1.15), (c * (bord - 0.015), (C.MUR_PORTES + C.AVANT) / 2, et * E + 0.575), M.zellige("#f0e9da", "#2f6340", "#c98a2b", 0.16, "yz"), "decor")
    # ── Arcades ──
    for et in (0, 1):
        haut = E if et == 0 else C.ACROTERE - E
        arcade(L, f"arc_fond{et}", [-C.TRAVEE, 0, C.TRAVEE], et * E, haut, (0, Y, 0), 0, chaux)
        ys = [Y - C.TRAVEE * (k + 0.5) for k in range(4)]
        arcade(L, f"arc_d{et}", sorted(-y for y in ys), et * E, haut, (X, 0, 0), -PI / 2, chaux)
        arcade(L, f"arc_g{et}", sorted(ys), et * E, haut, (-X, 0, 0), PI / 2, chaux)
        z = (et + 1) * E if et == 0 else C.ACROTERE  # corniche
        for nom, dim, loc in (("f", (2 * X, 0.16, 0.1), (0, Y - 0.05, z)), ("g", (0.16, 11, 0.1), (-X + 0.05, Y - 5.5, z)), ("d", (0.16, 11, 0.1), (X - 0.05, Y - 5.5, z))):
            bloc(f"corniche{et}{nom}", dim, loc, M.marbre("#e4dac8"), "decor", 0.03)
    n = [-3.9, -1.3, 1.3, 3.9]
    for a, b in zip(n, n[1:]):
        _balustrade(L, f"rampe_f{a}", (a + 0.16, Y + 0.17, 0), (b - 0.16, Y + 0.17, 0), E)
    for c in (-1, 1):
        for k in range(4):
            y0, y1 = Y - C.TRAVEE * k, Y - C.TRAVEE * (k + 1)
            _balustrade(L, f"rampe_{c}{k}", (c * (X + 0.17), y1 + 0.16, 0), (c * (X + 0.17), y0 - 0.16, 0), E)
    _tuiles("tuiles_f", -X - 0.3, X + 0.3, Y - 0.05, C.ACROTERE + 0.03, 0)
    _tuiles("tuiles_g", -6.2, Y + 0.1, X - 0.05, C.ACROTERE + 0.03, PI / 2)
    _tuiles("tuiles_d", -Y - 0.1, 6.2, X - 0.05, C.ACROTERE + 0.03, -PI / 2)
    L.boite((2 * X + 0.6, 0.6, 0.25), (0, Y - 0.1, C.ACROTERE + 0.1))
    _fontaine(L)
    _vie(L)
    _lumiere()
    # le ciel : un grand plan au fond
    L.plan((-60, 60, -30), (60, 60, -30), (60, 60, 60), (-60, 60, 60))
    return L, portes


def _vie(L):
    """Ce qui se passe devant chaque porte, et la verdure."""
    E, Yp, X = C.ETAGE, C.MUR_PORTES, C.COUR_X
    for k, (x, y) in enumerate(((-3.2, 4.35), (3.2, 4.35))):
        V.oranger(f"oranger{k}", (x, y, 0), 2.15, k + 2, 0.56)
        L.tour([(0.2, 0), (0.33, 0.45), (0.05, 0.6), (0.05, 1.0), (0.45, 1.25), (0.6, 1.6), (0.45, 1.95), (0, 2.15)], (x, y, 0), 8)
    for k, (x, y, h) in enumerate(((-3.3, 1.2, 0.5), (3.35, 0.9, 0.46), (-3.45, 0.2, 0.34), (3.45, -0.1, 0.36))):
        ph(["potted_plant_01", "potted_plant_02"][k % 2], (x, y, 0), h * 1.6, k, "vegetation")
    # jasmin : monte le long des colonnes du fond et retombe de la galerie
    J = [[(c * 3.75, 4.85, 0.2), (c * 3.72, 4.82, 1.9), (c * 3.4, 4.84, 3.2), (c * 2.7, 4.84, 3.72), (c * 1.9, 4.85, 3.86)] for c in (-1, 1)]
    J += [[(c * 3.8, 4.8, 3.95), (c * 3.72, 4.84, 5.6), (c * 3.5, 4.85, 7.0), (c * 2.8, 4.85, 7.5), (c * 2.0, 4.85, 7.72)] for c in (-1, 1)]
    for d in range(3):  # trois brins côte à côte : une vraie masse de feuilles
        dec = lambda P: [(q[0] + 0.11 * math.sin(d * 2.1 + i), q[1] - 0.05 * d, q[2] + 0.12 * math.cos(d * 1.7 + i)) for i, q in enumerate(P)]
        V.jasmin(f"jasmin{d}", [dec(P) for P in J[:1] + J[3:]], 150, 2 + d)
        V.jasmin(f"bougainvillier{d}", [dec(P) for P in J[1:3]], 150, 8 + d, c="#466b34", fleur=("#b02f63", "#d8638d"))
    # lanternes sous les arcs
    or_ = M.laiton("#b98a45", 0.6)
    for et in (0, 1):
        for x in (-C.TRAVEE, 0, C.TRAVEE):
            z = et * E + 2.72
            lanterne(f"lanterne{et}{x}", 0.5, or_, "lumieres", (x, C.COUR_Y + 0.85, z), 34 if et == 0 else 80, 2600)
            cordon(f"chaine{et}{x}", [(x, C.COUR_Y + 0.85, z + 0.5), (x, C.COUR_Y + 0.85, (et + 1) * E - 0.2)], 0.007, or_, "lumieres")
            L.flamme(x, C.COUR_Y + 0.85, z + 0.17, 0.09)
    for c in (-1, 1):
        for et in (0, 1):
            for y in (3.7, 1.1):
                lanterne(f"lanterne_lat{c}{et}{y}", 0.46, or_, "lumieres", (c * (X + 0.95), y, et * E + 2.72), 24, 2500)
                cordon(f"chaine_lat{c}{et}{y}", [(c * (X + 0.95), y, et * E + 3.18), (c * (X + 0.95), y, (et + 1) * E - 0.2)], 0.007, or_, "lumieres")
        lanterne(f"lanterne_sol{c}", 0.44, or_, "lumieres", (c * 1.45, 4.55, 0), 12, 2400)
        L.flamme(c * 1.45, 4.55, 0.16, 0.07)
    D.toutes(L)
    # coin du thé et tapis de part et d'autre de la fontaine
    for s, (x, y, a, f, m, g) in enumerate(((-1.95, 3.85, 0.12, "#6b1626", "#d2a34e", "#12382f"), (1.95, 3.85, -0.12, "#1f4a5c", "#e2c088", "#8c3a2a"))):
        tapis(f"tapis_cour{s}", 1.7, 1.15, MM.tapis_noue(f, m, g, 0.3), M.tissu("#e2cfa4", 0.002), loc=(x, y, 0.012), rot=a, graine=s + 3)
        cote = -1 if s == 0 else 1
        B.pouf(L, f"pouf_cour{s}", (x + cote * 0.42, y - 0.02, 0.02), 0.25, M.velours(("#0f4634", "#b06a28")[s]))
        coussin(f"coussin_cour{s}", 0.55, 0.55, 0.2, M.brocart(("#5e1222", "#163a52")[s], "#d2a34e", 0.1), "textile", (x - cote * 0.3, y + 0.34, 0.12), (-PI / 2 + 0.12, 0, 0.4), s, O.OR())
        z = O.plateau(f"plateau_cour{s}", (x + cote * 0.02, y - 0.22, 0.03), 0.3)
        if s == 0:
            O.theiere("theiere_cour", (x + 0.02, y - 0.18, z), 0.27, 2.6)
        else:
            O.gateaux("gateaux_cour", (x + 0.02, y - 0.2, z), 0.2, 5)
        for k in range(3):
            O.verre(f"verre_cour{s}{k}", (x + 0.17 * math.cos(3.6 + k), y - 0.22 + 0.19 * math.sin(3.6 + k), z))


def _lumiere():
    film.ciel("crepuscule", 0.6)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.15
    s = bpy.data.lights.new("soleil", "SUN")
    s.energy, s.angle, s.use_temperature, s.temperature = 6.0, math.radians(1.2), True, 3400
    o = pose("soleil", s, "lumieres")
    o.rotation_euler = Vector((0.62, 0.72, -0.44)).to_track_quat("-Z", "Y").to_euler()
    film.panneau("ciel_ouvert", 330, 7200, (0, 0.5, 11), (0, 2.5, 0), (7, 9))
