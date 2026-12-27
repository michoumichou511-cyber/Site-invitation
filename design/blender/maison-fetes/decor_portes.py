"""Ce qui fait reconnaître chaque porte sans lire : roses, rubans, bougies, voile et mobile, ballons, toque."""
import math

import bpy
from mathutils import Vector

import cadeaux as K
import cotes as C
import enfance as N
import matieres as M
import matieres_maison as MM
import mobilier as B
import objets as O
import vegetal as V
from formes import bloc, cordon, maillage, pose, tourne
from outils import ph

PI = math.pi
E, YP = C.ETAGE, C.MUR_PORTES


class Muet:
    """Lieu qui n'enregistre rien : décor trop fin pour les formes du site."""
    def __getattr__(self, _):
        return lambda *a, **k: None


def bande(nom, P, W, mat, dans="rubans", m=6):
    """Ruban : P = points du milieu, W = demi-largeurs (vecteurs)."""
    S, n = [], len(P)
    for p, w in zip(P, W):
        for j in range(m + 1):
            S.append(tuple(Vector(p) + Vector(w) * (2 * j / m - 1)))
    o = pose(nom, maillage(nom, S, N.grille(m, n - 1), True), dans, mat)
    o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.003


def noeud(nom, loc, k, mat, pans=0.55):
    """Grand nœud : deux boucles, deux pans qui tombent, un cœur plissé."""
    x, y, z = loc
    for s in (-1, 1):
        P, W = [], []
        for i in range(41):  # boucle vue de face, large au milieu et pincée au centre
            t = i / 40
            a = 2 * PI * t
            r = k * (0.5 - 0.5 * math.cos(a))
            P.append((x + s * r * 0.95, y - 0.03 - k * 0.24 * math.sin(a), z + r * 0.18 + 0.012 * k * math.sin(5 * a)))
            W.append((0, 0.0, k * (0.07 + 0.2 * (0.5 - 0.5 * math.cos(a)) ** 0.8)))
        bande(f"{nom}_boucle{s}", P, W, mat)
        P, W = [], []
        for i in range(31):
            t = i / 30
            P.append((x + s * k * (0.08 + 0.42 * t + 0.05 * math.sin(7 * t)), y - 0.03 - 0.03 * math.sin(6 * t + s), z - pans * t))
            W.append((k * (0.07 + 0.1 * t), 0.012 * math.sin(5 * t), k * 0.06 * t * s))
        bande(f"{nom}_pan{s}", P, W, mat)
    bloc(nom + "_coeur", (k * 0.19, k * 0.2, k * 0.21), (x, y - 0.05, z + 0.005), mat, "rubans", k * 0.07)


def drape(nom, x, z, mat, rayon=0.95, bas=0.55, larg=0.075):
    """Ruban qui suit l'arc de la porte et tombe de chaque côté."""
    y, P, W = YP - 0.13, [], []
    for i in range(121):
        t = i / 120
        ond = 0.022 * math.sin(t * 70) + 0.012 * math.sin(t * 31)
        if t < 0.27 or t > 0.73:
            s, u = (-1, t / 0.27) if t < 0.5 else (1, (1 - t) / 0.27)
            P.append((x + s * (rayon + 0.02 * math.sin(u * 9)), y + ond, z + bas + (C.PORTE_DROIT - bas) * u))
            W.append((-s * larg, 0.02 * math.sin(t * 50), 0))
        else:
            a = PI * (t - 0.27) / 0.46
            P.append((x - rayon * math.cos(a), y + ond, z + C.PORTE_DROIT + rayon * math.sin(a)))
            W.append((larg * math.cos(a), 0.02 * math.sin(t * 50), -larg * math.sin(a)))
    bande(nom, P, W, mat)


def sellette(L, nom, loc, h, r=0.19):
    """Haute petite table : ce qu'elle porte dépasse la balustrade."""
    tourne(nom, [(0, 0), (0.17, 0), (0.175, 0.02), (0.05, 0.06), (0.028, 0.14), (0.045, 0.3), (0.026, 0.45), (0.036, h - 0.12), (0.1, h - 0.03), (r, h - 0.026), (r + 0.01, h - 0.012), (r, h), (0, h)], M.bois("#5a3219", "z", 0.4), "decor", loc, 40)
    L.tour([(0.16, 0), (0.04, 0.08), (0.04, h - 0.1), (r, h - 0.03), (r, h), (0, h)], loc, 8)
    return (loc[0], loc[1], loc[2] + h)


def mariage(L, x, z):
    y = YP - 0.17
    arc = [(x - 0.9 * math.cos(PI * i / 14), y, z + C.PORTE_DROIT + 0.06 + 0.9 * math.sin(PI * i / 14)) for i in range(15)]
    V.guirlande("guirlande_mariage", [(x - 0.93, y, z + 0.55)] + arc + [(x + 0.93, y, z + 0.55)], 170, (("#f1e6d6", "#fdf8f0"), ("#f3ecdf", "#fbf7ee"), ("#a8324a", "#d4707f")), 0.066, 0.1, 1)
    for s in (-1, 1):
        O.vase_fleuri(f"vase_mariage{s}", (x + s * 1.02, YP - 0.36, z), 0.72, (("#f1e6d6", "#fdf8f0"), ("#a8324a", "#d4707f")), 50 + s, "brass_vase_03", 0.27)
        L.tour([(0.12, 0), (0.12, 0.3), (0.27, 0.45), (0.24, 0.68), (0, 0.78)], (x + s * 1.02, YP - 0.36, z), 8)


def fiancailles(L, x, z):
    satin = MM.soie("#dba19f")
    drape("ruban_fiancailles", x, z, satin)
    noeud("noeud_fiancailles", (x, YP - 0.17, z + C.PORTE_DROIT + 0.96), 0.4, satin, 0.62)
    for s in (-1, 1):
        noeud(f"petit_noeud{s}", (x + s * 0.95, YP - 0.17, z + 1.55), 0.17, satin, 0.45)
        O.vase_fleuri(f"vase_fianc{s}", (x + s * 0.99, YP - 0.33, z), 0.58, (("#d98f97", "#f7e3de"), ("#efe2cf", "#fbf4ea")), 20 + s, "antique_ceramic_vase_01", 0.21)


def henne(L, x, z):
    for s in (-1, 1):
        for k in range(9):
            O.bougie(L, f"bougie_henne{s}{k}", (x + s * (0.8 + 0.15 * (k % 3)), YP - 0.2 - 0.17 * (k // 3), z), 0.95 - 0.28 * (k // 3) + 0.09 * ((k * 2) % 3), 0.055, watts=3)
        L.boite((0.42, 0.45, 0.6), (x + s * 0.95, YP - 0.37, z + 0.3))
    # devant l'arc : grandes bougies sur un plateau de cuivre, pour qu'aucune colonne ne les cache en paysage
    O.plateau("plateau_bougies", (x - 0.42, C.COUR_Y - 0.42, z), 0.36, O.CUIVRE())
    for k, (dx, dy, h) in enumerate(((0, 0.12, 0.92), (-0.17, 0.06, 0.7), (0.17, 0.08, 0.6), (-0.1, -0.13, 0.44), (0.1, -0.14, 0.34), (0.25, -0.06, 0.26), (-0.26, -0.06, 0.3))):
        O.bougie(L, f"bougie_cour{k}", (x - 0.42 + dx, C.COUR_Y - 0.42 + dy, z + 0.008), h, 0.062, watts=4)
    L.boite((0.6, 0.45, 0.8), (x - 0.42, C.COUR_Y - 0.38, z + 0.4))
    O.bol_henne("bol_porte", (x + 0.5, YP - 0.62, z), 0.17)
    V.guirlande("feuillage_henne", [(x - 0.95, YP - 0.15, z + 1.7)] + [(x - 0.9 * math.cos(PI * i / 12), YP - 0.15, z + C.PORTE_DROIT + 0.06 + 0.9 * math.sin(PI * i / 12)) for i in range(1, 12)] + [(x + 0.95, YP - 0.15, z + 1.7)],
                110, (("#f3ecdf", "#fbf7ee"),), 0.045, 0.09, 6)


def naissance(L, x, z):
    avant = set(bpy.data.objects)
    B.tenture(Muet(), "voile_naissance", x - 1.16, x + 1.16, YP - 0.17, 2.84, MM.voile("#c9e0e6", 0.62), M.tissu("#f4ead8", 0.001))
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - avant:
        o.location.z += z
    N.mobile("mobile_porte", x - 0.84, YP - 0.5, z + 2.25, 0.19, z + 3.3, 1.25)
    q = sellette(L, "sellette_naissance", (x + 0.86, YP - 0.5, z), 0.95, 0.2)
    ph("wicker_basket_01", q, 0.2, 0.3)
    V.bouquet("fleurs_naissance", (q[0], q[1], q[2] + 0.24), 0.16, 26, (("#cfe0e4", "#f2f6f5"), ("#f3ecdf", "#fbf7ee"), ("#e9c4c0", "#fbf0ea")), 4)


def anniversaire(L, x, z):
    tons = ("#c23b4c", "#e2a83a", "#1f7a88", "#f0dcc0", "#d97f8f")
    O.ballons(L, "ballons", (x + 1.0, YP - 0.45, z), 7, tons, 7, 1.85, 0.16, 0.3)
    O.ballons(L, "ballons_g", (x - 1.0, YP - 0.45, z), 7, tons[::-1], 9, 1.75, 0.16, 0.3)
    N.fanions([(x - 0.98, YP - 0.2, z + 2.72), (x - 0.5, YP - 0.24, z + 2.5), (x, YP - 0.24, z + 2.42), (x + 0.5, YP - 0.24, z + 2.5), (x + 0.98, YP - 0.2, z + 2.72)], tons, 0.17)


def reussite(L, x, z):
    satin = MM.soie("#24508c")
    drape("ruban_reussite", x, z, satin, larg=0.06)
    noeud("noeud_reussite", (x, YP - 0.17, z + C.PORTE_DROIT + 0.96), 0.32, MM.soie("#d3a548"), 0.5)
    q = sellette(L, "sellette_reussite", (x - 0.88, YP - 0.55, z), 1.12, 0.24)
    h = K.livres("livres_porte", q, 3, 4, 0.15)
    K.toque("toque_porte", (q[0], q[1], h), 0.6, 0.46)
    q = sellette(L, "sellette_diplome", (x + 0.86, YP - 0.5, z), 0.92, 0.22)
    O.vase_fleuri("vase_reussite", q, 0.5, (("#e6c25a", "#f8ecc2"), ("#efe2cf", "#fbf4ea")), 31, "brass_vase_03", 0.18)
    K.parchemin("diplome_porte", (q[0] - 0.02, q[1] - 0.15, q[2] + 0.002), 0.34, 0.026, 0.1)


def toutes(L):
    for id_, (x, et) in C.PORTES.items():
        globals()[id_](L, x, et * E)
