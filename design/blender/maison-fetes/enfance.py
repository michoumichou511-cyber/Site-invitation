"""Berceau à ciel de voile, petits burnous, mobile, fanions, table nappée."""
import math

from mathutils import Vector

import cotes as C
import matieres as M
import matieres_maison as MM
import mobilier as B
import objets as O
import vegetal as V
from formes import bloc, cordon, coussin, maillage, pose, tourne
from outils import place
from structure import mur

PI = math.pi
H = C.CH_H


def grille(nx, ny):
    return [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]


def berceau(L, loc, rot=0.0):
    """Berceau de bois tourné sur patins, matelas, couverture, ciel de lit en voile."""
    T = place(loc, rot)
    bois = M.bois("#c49a6a", "x", 0.35)
    l, p, h0, h1 = 1.05, 0.58, 0.34, 0.86
    pt = lambda x, y, z: tuple(T @ Vector((x, y, z)))
    for sx in (-1, 1):  # têtes cintrées et patins
        tete = [(-p / 2, 0.2), (p / 2, 0.2)] + [(p / 2 * math.cos(PI * i / 18), 0.86 + 0.2 * math.sin(PI * i / 18)) for i in range(19)]
        rond = [(0.09 * math.cos(2 * PI * i / 24), 0.84 + 0.09 * math.sin(2 * PI * i / 24)) for i in range(24)]
        mur(f"berceau_tete{sx}", [tete, rond], 0.035, bois, "berceau", pt(sx * l / 2, 0, 0), rot + PI / 2, 0.01)
        cordon(f"berceau_patin{sx}", [pt(sx * l / 2, -0.46 + 0.92 * i / 16, 0.03 + 0.15 * ((i / 8 - 1) ** 2)) for i in range(17)], 0.022, bois, "berceau")
        for y in (-1, 1):
            cordon(f"berceau_pied{sx}{y}", [pt(sx * l / 2, y * p * 0.42, 0.06), pt(sx * l / 2, y * p * 0.46, 0.3)], 0.02, bois, "berceau")
    fus = [(0.011, 0), (0.017, 0.06), (0.009, 0.1), (0.018, 0.2), (0.019, 0.24), (0.009, 0.34), (0.016, 0.39), (0.011, h1 - h0)]
    for y in (-1, 1):
        for z in (h0, h1):
            bloc(f"berceau_lisse{y}{z}", (l, 0.045, 0.045), pt(0, y * p / 2, z), bois, "berceau", 0.012, (0, 0, rot))
        for i in range(12):
            tourne(f"berceau_fuseau{y}{i}", fus, M.bois("#c49a6a", "z", 0.35), "berceau", pt(-l / 2 + (i + 0.7) * l / 12.4, y * p / 2, h0), 14)
    bloc("berceau_fond", (l - 0.03, p - 0.03, 0.03), pt(0, 0, h0), bois, "berceau", 0.006, (0, 0, rot))
    bloc("berceau_matelas", (l - 0.06, p - 0.06, 0.34), pt(0, 0, h0 + 0.19), M.tissu("#f3ebdd"), "berceau", 0.06, (0, 0, rot))
    coussin("berceau_oreiller", 0.4, 0.28, 0.13, M.tissu("#f6efe4"), "berceau", pt(-l / 2 + 0.22, 0, h0 + 0.41), (-PI / 2 + 0.25, 0, rot + PI / 2), 3)
    S, n, m = [], 60, 48  # couverture matelassée qui retombe sur les barreaux
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = i / n, 2 * j / m - 1
            y = v * 0.52
            z = h0 + 0.385 + 0.014 * abs(math.sin(u * 22)) * abs(math.sin(v * 13)) + 0.012 * math.sin(u * 7 + v * 3)
            b = abs(y) - 0.2
            if b > 0:  # monte sur la lisse puis tombe devant
                z = z + (h1 + 0.03 - z) * min(1, b / 0.11) if b < 0.11 else h1 + 0.03 - (b - 0.11) * 1.5 + 0.004 * math.sin(u * 40)
                y = math.copysign(min(abs(y), 0.325 + 0.012 * math.sin(u * 19 + 2) * min(1, max(0, b - 0.11) * 8)), y)
            S.append(pt(-0.1 + u * 0.56, y, z))
    q = pose("berceau_couverture", maillage("berceau_couverture", S, grille(n, m), True), "berceau", MM.fleurs_tissu("#f1e6da", "#d8a3a6", "#a9bda5", 0.055))
    q.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.012
    haut, cx = 2.4, 0.0
    cordon("ciel_anneau", [pt(cx + 0.16 * math.cos(6.28318 * i / 40), 0.16 * math.sin(6.28318 * i / 40), haut) for i in range(40)], 0.011, O.OR(), "berceau", True)
    a = pt(cx, 0, 0)
    cordon("ciel_corde", [(a[0], a[1], haut + 0.02), (a[0], a[1], H + 0.12)], 0.006, O.OR(), "berceau")
    S, n, m = [], 300, 60
    for j in range(m + 1):  # voile ouvert vers l'avant
        t = j / m
        for i in range(n + 1):
            a = -PI / 2 + 0.62 + (2 * PI - 1.24) * i / n  # ouvert vers l'avant
            pli = 1 + (0.03 + 0.09 * t) * math.sin(26 * a + math.sin(t * 3 + 1) * 0.8) + 0.03 * t * math.sin(9 * a + 2)
            o = 0.16 + (t ** 0.62) * 0.55
            S.append(pt(cx + (o * 1.12 * t + 0.16 * (1 - t)) * math.cos(a) * pli, (o * 0.72 * t + 0.16 * (1 - t)) * math.sin(a) * pli, haut - t * (haut - 0.02)))
    pose("ciel_voile", maillage("ciel_voile", S, grille(n, m), True), "textile", MM.voile("#f7efe6", 0.3))
    V.guirlande("ciel_fleurs", [pt(cx + 0.17 * math.cos(a), 0.17 * math.sin(a), haut) for a in [6.28318 * i / 14 for i in range(15)]], 26, (("#cfe0e4", "#f2f6f5"), ("#f3ecdf", "#fbf7ee"), ("#e9c4c0", "#fbf0ea")), 0.034, 0.03, 6)
    L.boite((l, p, 0.62), pt(0, 0, 0.56), rot)


def burnous(L, nom, loc, h, c, galon):
    """Petit burnous sur un cintre de bois : cape à capuche, galon et pompon."""
    x, y, z = loc
    plis = lambda a, t: 1 + 0.09 * t * math.sin(13 * a + 1) + 0.05 * t * math.sin(7 * a)
    A = B.lisse([(z, 0.035, 0.035), (z - h * 0.06, 0.1, 0.05), (z - h * 0.12, 0.17, 0.065), (z - h * 0.4, 0.215, 0.1), (z - h * 0.75, 0.26, 0.125), (z - h, 0.29, 0.14)], 8)
    m = M.tissu(c, 0.0022, 0.15)
    B.lofte(nom, [(p[0], p[1], p[2], 0) for p in A], m, "vetements", (x, y, 0), 0, 160, plis, False)
    for s in (-1, 1):
        cordon(f"{nom}_galon{s}", [(x + s * (0.012 + 0.004 * k), y - a[2] * 1.03 - 0.006, a[0]) for k, a in enumerate(A[4::3])], 0.006, galon, "vetements")
    k_ = lambda i: plis(6.28318 * i / 160, 1)
    cordon(nom + "_bas", [(x + A[-1][1] * k_(i) * math.cos(6.28318 * i / 160), y + A[-1][2] * k_(i) * math.sin(6.28318 * i / 160), A[-1][0]) for i in range(160)], 0.006, galon, "vetements", True)
    S = []
    for j in range(13):  # capuche repliée, pointe et pompon
        t = j / 12
        for i in range(25):
            a, r = PI * i / 24, 0.085 * (1 - t) ** 0.7
            S.append((x + r * math.cos(a) * 1.1, y - 0.075 - 0.03 * math.sin(a) * (1 - t) - 0.02 * t, z - h * 0.05 - t * h * 0.24 - r * math.sin(a) * 0.35))
    q = pose(nom + "_capuche", maillage(nom + "_capuche", S, grille(24, 12), True), "vetements", m)
    q.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.006
    for k in range(26):
        a = 6.28318 * k / 26
        cordon(nom + "_pompon", [(x, y - 0.1, z - h * 0.3), (x + 0.013 * math.cos(a), y - 0.1 + 0.013 * math.sin(a), z - h * 0.3 - 0.02), (x + 0.012 * math.cos(a), y - 0.1 + 0.012 * math.sin(a), z - h * 0.3 - 0.06)], 0.0018, galon, "vetements")
    cordon(nom + "_cintre", [(x - 0.17, y, z - h * 0.115), (x, y, z - 0.005), (x + 0.17, y, z - h * 0.115)], 0.009, M.bois("#a87c4d", "x"), "vetements")
    cordon(nom + "_crochet", [(x, y, z), (x, y, z + 0.05), (x + 0.02, y + 0.005, z + 0.075), (x, y + 0.02, z + 0.09)], 0.003, O.OR(), "vetements")
    L.boite((0.5, 0.2, h), (x, y, z - h / 2))


def mobile(nom, x0, y0, z, r=0.26, plafond=H + 0.1, k_=1.0):
    """Mobile d'étoiles et de lunes de laiton sous un anneau de bois."""
    or_ = O.OR()
    cordon(nom + "_anneau", O.cercle((x0, y0, 0), r, z), 0.008 * k_, M.bois("#b98f62", "x"), "objets", True)
    for k in range(3):
        a = k * 2 * PI / 3
        cordon(nom + "_corde", [(x0 + r * math.cos(a), y0 + r * math.sin(a), z), (x0, y0, z + r * 1.3)], 0.002, or_, "objets")
    cordon(nom + "_attache", [(x0, y0, z + r * 1.3), (x0, y0, plafond)], 0.003, or_, "objets")
    e = 0.07 * k_
    for k in range(6):
        a, d = k * PI / 3, (0.28 + 0.14 * (k % 3)) * k_
        x, y = x0 + r * math.cos(a), y0 + r * math.sin(a)
        cordon(nom + "_fil", [(x, y, z), (x, y, z - d)], 0.0012, or_, "objets")
        if k % 2:
            c = [(e * (1 if i % 2 else 0.55) * math.cos(PI * i / 5 + PI / 10), e * (1 if i % 2 else 0.55) * math.sin(PI * i / 5 + PI / 10)) for i in range(10)]
        else:  # croissant : grand arc puis petit arc en sens inverse
            c = [(e * math.cos(t), e * math.sin(t)) for t in [0.9 + (2 * PI - 1.8) * i / 24 for i in range(25)]]
            c += [(0.36 * e + 0.8 * e * math.cos(t), 0.8 * e * math.sin(t)) for t in [2 * PI - 1.33 - (2 * PI - 2.66) * i / 20 for i in range(1, 20)]]
        mur(f"{nom}_{k}", [[(u, w - d + z - e) for u, w in c]], 0.012, or_, "objets", (x, y, 0), 0.4 * k, 0.003)


def fanions(pts, tons, h=0.2, n=10):
    P_ = B.lisse(pts, n)
    cordon("fanions_fil", [tuple(p) for p in P_], 0.0035, M.tissu("#e8d8ba", 0.001), "guirlandes")
    for i in range(1, len(P_) - 1):
        a, b, c = P_[i].lerp(P_[i + 1], 0.06), P_[i].lerp(P_[i + 1], 0.94), (P_[i] + P_[i + 1]) / 2
        S = []
        for j in range(7):
            t = j / 6
            for k in range(5):
                q = a.lerp(c, t).lerp(b.lerp(c, t), k / 4)
                S.append((q.x, q.y + 0.018 * math.sin(i * 1.7 + t * 2.5) * t, q.z - h * t))
        o = pose(f"fanion{i}", maillage("fanion", S, grille(4, 6), True), "guirlandes", M.tissu(tons[i % len(tons)], 0.0014, 0.12))
        o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.002


def buffet(L, nom, c, l, p, h, galon="#d9772c", chemin=("#f3e3c4", "#c9434f", "#2f8088"), fleurs=(("#e6a23a", "#f6dfa6"), ("#d9505f", "#f0a6a2"), ("#f3ecdf", "#fbf7ee"))):
    """Table nappée : plis, galons, chemin de table et guirlande de fleurs."""
    x0, y0 = c
    nappe = M.tissu("#f4ead8", 0.0014, 0.12)
    bloc(nom + "_dessus", (l, p, 0.012), (x0, y0, h), nappe, "mobilier", 0.005)
    N, tour = [(l / 2, -p / 2), (l / 2, p / 2), (-l / 2, p / 2), (-l / 2, -p / 2)], []
    for i in range(4):
        a, b = N[i], N[(i + 1) % 4]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        for k in range(int(d / 0.012)):
            t = k / int(d / 0.012)
            tour.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[1] - a[1]) / d, -(b[0] - a[0]) / d))
    n, S, nz = len(tour), [], 18
    for j in range(nz + 1):
        t = j / nz
        for i, (x, y, nx, ny) in enumerate(tour):
            q = (0.02 + 0.035 * (1 + math.sin(i * 0.36 + 0.8 * math.sin(i * 0.05)))) * t ** 0.8
            S.append((x0 + x + nx * q, y0 + y + ny * q, h - 0.004 - t * (h - 0.03)))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(nz) for i in range(n)]
    pose(nom + "_nappe", maillage(nom + "_nappe", S, F, True), "mobilier", nappe)
    for k, r in ((3, 0.007), (nz - 1, 0.009)):
        cordon(f"{nom}_galon{k}", [(x0 + (S[k * n + i][0] - x0) * 1.004, y0 + (S[k * n + i][1] - y0) * 1.008, S[k * n + i][2]) for i in range(n)], r, M.tissu(galon, 0.001) if k > 3 else O.OR(), "mobilier", True)
    bloc(nom + "_chemin", (l * 0.9, p * 0.5, 0.006), (x0, y0, h + 0.008), MM.fleurs_tissu(*chemin, 0.08), "mobilier", 0.002)
    f = y0 - p / 2 - 0.07
    V.guirlande(nom + "_fleurs", [(x0 - l / 2, f, h - 0.03), (x0 - l / 4, f - 0.03, h - 0.2), (x0, f, h - 0.05), (x0 + l / 4, f - 0.03, h - 0.2), (x0 + l / 2, f, h - 0.03)], 70, fleurs, 0.036, 0.04, 8)
    L.boite((l, p, h), (x0, y0, h / 2))
