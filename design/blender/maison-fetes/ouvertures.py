"""Fenêtres, moucharabiehs, voilages, vue du dehors, et la baie d'Alger évoquée derrière la fenêtre du bureau."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import cotes as C
import film
import matieres as M
import matieres_maison as MM
import objets as O
import vegetal as V
from formes import bloc, cordon, maillage, pose, rideau
from structure import cintre, mur

PI = math.pi
X, P, H = C.CH_L / 2, C.CH_P, C.CH_H


def fenetre(nom, x, l, droit, z, axe="fond", c=1, croisee=True):
    """Fenêtre cintrée : encadrement, dormant, croisillons de bois, appui de marbre."""
    bois = M.bois("#e6dac4", "z", 0.15)
    rot, u = (0, x) if axe == "fond" else (-c * PI / 2, -c * x)
    en = lambda d: (0, P + d, 0) if axe == "fond" else (c * (X + d), 0, 0)
    mur(nom + "_cadre", [cintre(l + 0.24, droit, u, z), cintre(l, droit, u, z + 0.001)], 0.06, M.marbre("#eee6d8"), "decor", en(-0.045), rot, 0.014)
    p = (x, P - 0.02, z - 0.03) if axe == "fond" else (c * (X - 0.02), x, z - 0.03)
    bloc(nom + "_appui", (l + 0.36, 0.2, 0.06) if axe == "fond" else (0.2, l + 0.36, 0.06), p, M.marbre("#e6dccb"), "decor", 0.014)
    if not croisee:
        return
    prof, r = 0.16, l / 2
    mur(nom + "_dormant", [cintre(l, droit, u, z), cintre(l - 0.12, droit - 0.05, u, z + 0.05)], 0.05, bois, "decor", en(prof), rot, 0.008)
    for k, (dx, dz, w) in enumerate(((0.05, droit + r - 0.03, (droit + r) / 2), (l - 0.02, 0.05, droit), (l - 0.02, 0.05, droit * 0.5))):
        if axe == "fond":
            bloc(f"{nom}_croisee{k}", (dx, 0.045, dz), (x, P + prof + 0.025, z + w), bois, "decor", 0.008)
        else:
            bloc(f"{nom}_croisee{k}", (0.045, dx, dz), (c * (X + prof + 0.025), x, z + w), bois, "decor", 0.008)


def moucharabieh(nom, x, l, droit, z, c=1, pas=0.085):
    """Grille de bois tourné dans une ouverture de côté : la lumière passe en taches."""
    bois = M.bois("#6b4023", "z", 0.25)
    fenetre(nom, x, l, droit, z, "cote", c, False)
    r, xx = l / 2, c * (X + 0.12)
    dedans = lambda a, b: abs(a) < r - 0.01 and (b < droit or math.hypot(a, b - droit) < r - 0.01)
    S = [(0.021 * math.sin(PI * j / 8) * math.cos(6.28318 * i / 12), 0.021 * math.sin(PI * j / 8) * math.sin(6.28318 * i / 12), 0.021 * math.cos(PI * j / 8)) for j in range(9) for i in range(12)]
    F = [(j * 12 + i, j * 12 + (i + 1) % 12, (j + 1) * 12 + (i + 1) % 12, (j + 1) * 12 + i) for j in range(8) for i in range(12)]
    boule = maillage("noix", S, F, True)
    boule.materials.append(bois)
    B, n = [], int(r / pas) + 1
    K = bpy.data.curves.new(nom + "_grille", "CURVE")
    K.dimensions, K.bevel_depth, K.bevel_resolution = "3D", 0.0085, 2
    for i in range(-n, n + 1):
        for j in range(int((droit + r) / pas) + 1):
            a, b = i * pas, j * pas + 0.03
            if not dedans(a, b):
                continue
            B.append(Matrix.Translation((xx, x + a, z + b)))
            for da, db in ((pas, 0), (0, pas)):
                if dedans(a + da, b + db):
                    s = K.splines.new("POLY")
                    s.points.add(1)
                    s.points[0].co, s.points[1].co = (xx, x + a, z + b, 1), (xx, x + a + da, z + b + db, 1)
    pose(nom + "_grille", K, "decor", bois)
    V.seme(nom + "_noix", boule, B, "decor")


def voilages(L, nom, x, l, h, axe="fond", c=1, mat=None):
    """Deux voiles légers devant une fenêtre ; ils bougent sur le site."""
    mat = mat or MM.voile()
    lp, y = l * 0.5, P - 0.19
    for s in (-1, 1):
        o = rideau(f"{nom}_{s}", lp, h, mat, "textile", (0, 0, 0), 0, 8, None, 11 + s)
        d = x + s * (l / 2 + 0.2 - lp / 2)
        coins = ((-1, 0), (1, 0), (1, h), (-1, h))
        if axe == "fond":
            o.location = (d, y, 0.02)
            L.plan(*[(d + a * lp / 2, y, z) for a, z in coins], nom="voile")
        else:
            o.location, o.rotation_euler = (c * (X - 0.19), d, 0.02), (0, 0, -c * PI / 2)
            L.plan(*[(c * (X - 0.19), d + a * lp / 2, z) for a, z in coins], nom="voile")
    q = l / 2 + 0.45
    cordon(nom + "_tringle", [(x + s * q, y, h + 0.03) if axe == "fond" else (c * (X - 0.19), x + s * q, h + 0.03) for s in (-1, 1)], 0.014, O.OR(), "textile")


def projecteur(nom, loc, cible, watts, kelvin=3100, angle=0.5):
    """Petit spot doux qui désigne l'objet de la fête."""
    l = bpy.data.lights.new(nom, "SPOT")
    l.energy, l.spot_size, l.spot_blend, l.shadow_soft_size, l.use_temperature, l.temperature = watts, angle, 0.8, 0.06, True, kelvin
    o = pose(nom, l, "lumieres", None, loc)
    o.rotation_euler = (Vector(cible) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def couchant(bas=(1.0, 0.46, 0.24), haut=(0.33, 0.36, 0.60), force=1.1):
    """Ciel de fin de journée : horizon pêche, zénith lilas."""
    film.ciel("crepuscule")
    a = bpy.context.scene.world.node_tree
    r = next(n for n in a.nodes if n.type == "VALTORGB").color_ramp
    while len(r.elements) > 2:
        r.elements.remove(r.elements[1])
    for e, p, c in zip(r.elements, (0.5, 0.68), (bas, haut)):
        e.position, e.color = p, (*c, 1)
    next(n for n in a.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = force


def dehors(fond=True):
    """Derrière les fenêtres : murs blancs voisins et orangers."""
    if fond:
        bloc("voisin", (7, 0.3, 3.4), (-2.5, P + 6.5, 0.4), M.enduit("#efe6d4", 0.7), "dehors", 0.02)
        V.oranger("oranger_dehors", (-1.3, P + 2.6, -0.4), 2.6, 5, 0.75, "dehors")
    bloc("voisin2", (0.3, 7, 3.2), (X + 6.0, 4.2, 0.2), M.enduit("#efe6d4", 0.7), "dehors", 0.02)
    V.oranger("oranger_dehors2", (X + 2.4, 4.6, -0.4), 2.6, 6, 0.75, "dehors")


def baie(L):
    """La baie vue de la fenêtre : mer, colline au loin, maisons blanches en gradins. Vue évoquée, pas un relevé."""
    y0 = P + 1.0
    bloc("mer", (5200, 4000, 0.5), (0, 2060, -62), MM.mer(), "dehors", 0.01)
    R = random.Random(21)
    S, n, m = [], 160, 26
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = i / n, j / m
            crete = 95 * math.exp(-((u - 0.55) / 0.3) ** 2) + 13 * math.sin(u * 11 + 1) + 14 * math.sin(u * 23)
            S.append((-900 + 2600 * u, 1650 + 650 * v, -61 + max(0, crete + 30) * math.sin(PI * v * 0.5) ** 0.8 + R.uniform(-2, 2) * v))
    F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)]
    pose("colline_loin", maillage("colline_loin", S, F, True), "dehors", MM.colline())
    mu = [M.enduit(c, 0.6) for c in ("#f4eee2", "#efe5d2", "#e9dcc4")]
    noir = M.bois("#3a2a20", "z", 0.1)
    for k in range(170):  # maisons blanches en gradins, sous l'appui
        d = R.uniform(9, 75)
        x, z = R.uniform(-1, 1) * (6 + d * 0.8), -2.6 - d * 0.36
        l, p, h = R.uniform(3, 6), R.uniform(3, 6), R.uniform(3, 5.5)
        zc = z - h / 2 + 2 + R.uniform(-.8, .8)
        bloc(f"maison{k}", (l, p, h), (x, y0 + d, zc), mu[k % 3], "dehors", 0.05)
        for w in range(R.randrange(1, 4)):
            bloc(f"maison{k}_fen{w}", (0.6, 0.06, 0.9), (x - l / 2 + 0.7 + w * 1.2, y0 + d - p / 2, zc + h * 0.18), noir, "dehors", 0.01)
        if k % 3 == 0:
            bloc(f"terrasse{k}", (l * 0.4, p * 0.4, 1.8), (x + l * 0.2, y0 + d, zc + h / 2 + 0.85), mu[(k + 1) % 3], "dehors", 0.04)
    for k in range(4):
        V.oranger(f"arbre{k}", (-3.4 + k * 2.2, y0 + 4.2 + (k % 2), -3.1), 3.2, k + 40, 1.0, "dehors")
