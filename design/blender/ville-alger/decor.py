"""Façades et feuillages d'Alger pour rendre.py. Sept façades, les mêmes que facades.glsl.ts (même numéro par bâtiment)."""
import math

from creuse import climatiseur, en_retrait, mur, percer, porte, portes_et_murs
from ville_details import facade_plus, parabole, rambarde, rez
from ville_plus import fenetre, store
from ville_vie import Lot, lin

BLEUS = [lin(c) for c in ("#1f5c8c", "#2f7aa8", "#3b8fbd", "#18486f")]
LINGE = [lin(c) for c in ("#f4f2ec", "#f4f2ec", "#f4f2ec", "#b8433a", "#2f6f9f", "#e2b64a", "#7f9a6a")]
SOMBRE = (0.03, 0.04, 0.05)
BANNES = [lin(c) for c in ("#d9d3c4", "#b9b4a8", "#8c8f8e", "#6f5a45", "#cfc3a6", "#54708a")]
LAMPES = [(1.0, 0.50, 0.17)] * 5 + [(1.0, 0.66, 0.34)] * 3 + [(0.95, 0.86, 0.70)] * 2 + [(1.0, 0.76, 0.46)]


def vitre(R, part):
    """Fenêtre éteinte, ou allumée d'une teinte et d'une force au hasard (alpha entre 2 et 6 : force)."""
    return (*R.choice(LAMPES), 2 + 4 * R.random() ** 1.6) if R.random() < part else SOMBRE


# (demi-largeur en travée, demi-hauteur en étage, centre en étage), comme dans le site
BAIES = [(0.15, 0.25, 0.50), (0.17, 0.36, 0.41), (0.17, 0.30, 0.50), (0.15, 0.35, 0.42), (0.33, 0.30, 0.52), (0.10, 0.15, 0.56), (0.15, 0.34, 0.42)]


def facade(V, a, b, sol, top, c, grand):
    R, m = V.R, V.module
    part = 0.08 + 0.55 * ((V.hasard * 53.7) % 1)  # des immeubles presque éteints, d'autres très habités
    L = math.dist(a, b)
    nb = int(L / (2.9 if grand else 3.2))
    if L < 1.5:
        return
    nb = max(1, nb)
    u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    ext = (u[1], -u[0])
    P = lambda s, d: (a[0] + u[0] * s + ext[0] * d, a[1] + u[1] * s + ext[1] * d)
    et = max(1, round((top - 1 - sol) / 3.3)) if grand else max(1, round((top - 0.9 - sol) / 3.0))
    h = max(2, (top - 1 - sol) / et) if grand else max(2.4, (top - 0.9 - sol) / et)  # jusqu'en haut : aucun mur nu
    volet = R.choice(V.VOLETS[1:3]) if m == 6 else lin("#8f9894") if m == 3 else R.choice(BLEUS)
    arcades = grand and L > 6 and et > 1 and 0 < m < 5
    if arcades:
        en_retrait(V, a, u, ext, c, lambda: rez(V, a, u, ext, L, sol, c, m in (2, 3, 4)), lambda q: 0.55 if len(q) > 4 else 0.16, (0.06, 0.09))
    portes, pris, clims = portes_et_murs(V, a, u, ext, L, lambda: facade_plus(V, a, u, ext, L, sol, top, c, grand, et, h))
    for s, z, pierre, bois in portes:
        porte(V, P, u, ext, s, z, pierre, bois or volet, c)
    travee, (fx, fy, y0) = L / nb, BAIES[m]
    H = __import__("random").Random(V.hasard)  # mêmes proportions sur tout l'immeuble, différentes du voisin
    fx, fy = min(0.40, fx * H.uniform(0.86, 1.12)), fy * H.uniform(0.90, 1.05)
    creux, banne = H.uniform(0.16, 0.25), H.choice(BANNES)
    for e in range(1 if arcades else 0, et):
        z = sol + e * h
        filant = m == 1 and grand and 1 < e < et - 1 and L > 5
        if filant:
            V.murs.boite(P(L / 2, 0.45), u, ext, L - 0.6, 0.9, z - 0.12, z + 0.04, c)
            rambarde(V, a, u, ext, 0.3, L - 0.3, z + 0.04, 0.87, 0.15)
        if grand and e and m != 5:  # bandeau d'étage
            V.murs.boite(P(L / 2, 0.05), u, ext, L, 0.14, z - 0.16, z, c)
        for k in range(nb):
            s = (k + 0.5) * travee
            if m == 5:
                s += R.uniform(-0.12, 0.12) * travee
            if not grand and R.random() < 0.05:
                continue
            l, z0, z1 = 2 * fx * travee, z + max(0.06, (y0 - fy) * h), z + (y0 + fy) * h
            z1 = min(z1, top - 0.45)
            if l < 0.35 or z1 - z0 < 0.7 or any(s + l / 2 > q[0] and s - l / 2 < q[1] and z1 > q[2] and z0 < q[3] for q in pris):
                continue
            s = min(L - l / 2 - 0.12, max(l / 2 + 0.12, s))
            arc = m == 2
            haut = (lambda x: z1 - l / 2 + math.sqrt(max(0, (l / 2) ** 2 - (x - s) ** 2))) if arc else (lambda x: z1)
            xs = [s - l / 2 + l * i / 10 for i in range(11)] if arc else [s - l / 2, s + l / 2]
            F = percer(V.murs, V.trous, P, [(xs[0], z0), (xs[-1], z0)] + [(x, haut(x)) for x in xs[::-1]], creux, c)
            if not F:
                continue
            dedans = lambda x, d: P(x, d - creux)
            V.murs.boite(P(s, 0.05), u, ext, l + 0.3, 0.18, z0 - 0.12, z0, c)  # appui
            if arc:  # archivolte en relief
                for x, y in zip(xs, xs[1:]):
                    V.murs.face([(*P(x, 0.09), haut(x)), (*P(y, 0.09), haut(y)), (*P(y, 0.09), haut(y) + 0.17), (*P(x, 0.09), haut(x) + 0.17)], c)
            else:
                V.murs.boite(P(s, 0.03), u, ext, l + 0.34, 0.12, z1, z1 + 0.16, c)
            g = R.random()
            if m == 4:  # loggia : fond sombre, garde-corps plein, joues
                V.verre.face(F, vitre(R, part))
                V.murs.boite(P(s, 0.10), u, ext, l + 0.1, 0.16, z0, z0 + 0.85, tuple(q * R.uniform(0.8, 1) for q in c))
                V.murs.boite(P(s, 0.0), u, ext, 0.16, 0.2, z0, z1, c)
                if g < 0.35:
                    V.bois.boite(P(s + l * 0.25, 0.04), u, ext, l * 0.42, 0.05, z0 + 0.85, z1, R.choice(LINGE))
                elif g < 0.6:  # loggia fermée par des vitres, comme partout à Alger
                    fenetre(V, lambda x, d: P(x, d - 0.05), s, l, z0 + 0.85, z1, volet)
            elif g < 0.03:  # baie murée
                V.murs.boite(P(s, -0.12), u, ext, l, 0.12, z0, z1, tuple(q * 0.82 for q in c))
            elif m not in (2, 5) and g < 0.27:  # volets clos, plus ou moins enfoncés
                V.volet.face([(*P(x, -0.05 - 0.07 * R.random()), z) for x, z in ((s - l / 2, z0), (s + l / 2, z0), (s + l / 2, z1), (s - l / 2, z1))], volet)
            else:
                V.verre.face(F, vitre(R, part))
                if m != 5:
                    fenetre(V, dedans, s, l, z0, haut(s - l * 0.499) if arc else z1, volet)
                if m not in (2, 5) and g < 0.62:  # volets ouverts, parfois un seul, parfois entrebâillés
                    for q in (-1, 1):
                        if R.random() < 0.09:
                            V.volet.boite(P(s + q * l / 4, -0.05), u, ext, l / 2, 0.04, z0, z1, volet)
                        else:
                            w = R.choice((0.42, 0.42, 0.40, 0.30))
                            V.volet.boite(P(s + q * (l / 2 + w / 2 + 0.01), 0.04 + (0.42 - w) * 0.6), u, ext, w, 0.05, z0, z1, volet)
                elif m not in (2, 5):  # store roulant à mi-hauteur
                    f = R.choice((0.0, 0.15, 0.25, 0.4, 0.5, 0.65, 0.8))
                    V.murs.boite(P(s, -0.06), u, ext, l, 0.14, z1 - 0.16, z1, banne)
                    if f:
                        V.volet.boite(P(s, -0.07), u, ext, l, 0.03, z1 - 0.1 - (z1 - z0 - 0.1) * f, z1 - 0.1, banne)
                if m == 5:  # grille
                    for i in range(6):
                        V.fer.boite(P(s + (i / 5 - 0.5) * l, -0.05), u, ext, 0.025, 0.025, z0, z1, (0.02, 0.03, 0.04))
                    V.fer.boite(P(s, -0.05), u, ext, l, 0.025, (z0 + z1) / 2, (z0 + z1) / 2 + 0.03, (0.02, 0.03, 0.04))
            balcon = e and not filant and ((m == 3 and (k + e) % 2) or (m == 6 and R.random() < 0.5) or (m == 1 and not grand))
            if balcon:
                w = min(travee - 0.2, l + 0.9)
                V.murs.boite(P(s, 0.42), u, ext, w, 0.84, z - 0.1, z + 0.05, c)
                if R.random() < 0.16 and z + h < top - 0.3:  # balcon fermé en véranda
                    V.murs.boite(P(s, 0.42), u, ext, w, 0.84, z + 0.05, z + 0.95, tuple(q * 0.92 for q in c))
                    V.verre.boite(P(s, 0.40), u, ext, w - 0.06, 0.78, z + 0.95, z + 2.2, SOMBRE)
                    for i in range(4):
                        V.bois.boite(P(s + (i / 3 - 0.5) * (w - 0.06), 0.80), u, ext, 0.06, 0.05, z + 0.95, z + 2.2, lin("#e4dfd4"))
                    V.murs.boite(P(s, 0.45), u, ext, w + 0.1, 0.92, z + 2.2, z + 2.3, c)
                    continue
                rambarde(V, a, u, ext, s - w / 2, s + w / 2, z + 0.05, 0.8, 0.13)
            if (balcon or filant) and R.random() < (0.55 if m == 6 else 0.12):  # linge
                for i in range(R.randint(2, 4)):
                    x, w, y = s - 0.8 + i * 0.5, R.uniform(0.3, 0.46), R.uniform(0.5, 0.8)
                    V.murs.face([(*P(x, 0.93), z + 1.0 - y), (*P(x + w, 0.93), z + 1.0 - y), (*P(x + w, 0.93), z + 1.0), (*P(x, 0.93), z + 1.0)], R.choice(LINGE))
            if grand and e and m in (0, 4) and R.random() < 0.10:
                store(V, P, s, l + 0.8, z)
    for _ in range(clims):
        climatiseur(V, P, u, ext, R, L, sol + 2.5, top - 1.6)


def feuille(L, o, u, w, lg, la, c):
    """Feuille ovale à pointe, un peu pliée : six points au lieu d'un losange."""
    n = math.sqrt(sum(q * q for q in u)) or 1
    u = [q / n for q in u]
    d = sum(p * q for p, q in zip(u, w))
    w = [q - d * p for p, q in zip(u, w)]
    n = math.sqrt(sum(q * q for q in w)) or 1
    w = [q / n for q in w]
    p = lambda t, s, z=0.0: (o[0] + u[0] * lg * t + w[0] * la * s, o[1] + u[1] * lg * t + w[1] * la * s, o[2] + u[2] * lg * t + w[2] * la * s - z * lg)
    L.face([p(0, 0), p(0.32, 0.5, 0.02), p(0.7, 0.38, 0.06), p(1, 0, 0.14), p(0.7, -0.38, 0.06), p(0.32, -0.5, 0.02)], c)


def touffes(L, R, boules, nb, lg, ton):
    poids = [b[3] ** 2 for b in boules]
    for _ in range(nb):
        x, y, z, r = R.choices(boules, poids)[0]
        t, c = R.uniform(0, 6.283), R.uniform(-0.8, 1)
        s, q = math.sqrt(1 - c * c), r * R.uniform(0.15, 1.0) ** 0.4 * R.uniform(0.88, 1.14)
        g = R.uniform(0.65, 1.35) * (0.72 + 0.28 * c)
        feuille(L, (x + math.cos(t) * s * q, y + math.sin(t) * s * q, z + c * q * 0.8), [R.gauss(0, 1) for _ in range(3)], [R.gauss(0, 1) for _ in range(3)],
                lg * R.uniform(0.7, 1.3), lg * 0.42, tuple(k * g for k in ton))


def arbre(R, h=7.0):
    L, bois = Lot(), (0.085, 0.062, 0.042)
    L.tour(0, 0, 0.17, -0.4, [(1.3, 0), (1, 0.8), (0.8, h * 0.45), (0.3, h * 0.7)], bois, 9)
    boules = [(R.uniform(-1, 1) * h * 0.19, R.uniform(-1, 1) * h * 0.19, h * R.uniform(0.5, 0.84), h * R.uniform(0.09, 0.19)) for _ in range(16)]
    for x, y, z, r in boules:
        for d in ((0.045, 0), (0, 0.045)):
            L.face([(-d[0], -d[1], h * 0.36), (d[0], d[1], h * 0.36), (x + d[0] * 0.3, y + d[1] * 0.3, z), (x - d[0] * 0.3, y - d[1] * 0.3, z)], bois)
    touffes(L, R, boules, 15000, 0.17, R.choice(((0.050, 0.092, 0.024), (0.066, 0.098, 0.040), (0.040, 0.080, 0.026))))
    return L


def massif(R):
    L = Lot()
    boules = [(R.uniform(-0.6, 0.6), R.uniform(-0.6, 0.6), R.uniform(0.25, 0.7), R.uniform(0.25, 0.45)) for _ in range(7)]
    touffes(L, R, boules, 3200, 0.12, (0.045, 0.088, 0.022))
    if R.random() < 0.6:
        touffes(L, R, boules, 380, 0.09, lin(R.choice(("#c2307a", "#d8743a", "#e9e2d2"))))
    return L


# ── Terrasses habitées : les modèles de cotes.objets, un maillage par variante ───────────────────────────
X, Y = (1.0, 0.0), (0.0, 1.0)
TOILES = [("#e9e2d2", "#1f5c8c"), ("#c8553d", "#efe6d4"), ("#e2b64a", "#f1ead9"), ("#f1ead9", "#d9cfb8")]


class _V:
    """Tous les lots de parabole() dans le même maillage."""
    def __init__(self, L):
        self.murs = self.fer = L


def citerne(k, _):
    L, c = Lot(), lin(("#2d5f8a", "#dcdcd6", "#4a4d50")[k])
    L.boite((0, 0), X, Y, 1.3, 1.3, 0, 0.3, lin("#d8d2c4"))
    L.tour(0, 0, 0.6, 0.3, [(1 - 0.035 * (i % 2), i * 0.1) for i in range(13)] + [(0.8, 1.38), (0.36, 1.48), (0.36, 1.57), (0.02, 1.6)], c, 20)
    L.boite((0.75, 0), X, Y, 0.3, 0.05, 0.1, 0.15, (0.3, 0.3, 0.3))
    return L


def edicule(k, murs):
    L, c = Lot(), murs[k]
    Q = [(-1.2, -1.3), (1.2, -1.3), (1.2, 1.3), (-1.2, 1.3)]
    for i in range(4):
        a, b, trous = Q[i], Q[(i + 1) % 4], []
        l = math.dist(a, b)
        u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        P = lambda s, d: (a[0] + u[0] * s + u[1] * d, a[1] + u[1] * s - u[0] * d)
        if i < 2:
            s0, s1, z0, z1 = ((0.75, 1.65, 0.0, 2.0), (1.2, 1.8, 1.1, 1.7))[i]
            L.face(percer(L, trous, P, [(s0, z0), (s1, z0), (s1, z1), (s0, z1)], 0.16, c), SOMBRE if i else BLEUS[k % 4] if k % 3 else lin("#4f7d5f"))
        mur(L, a, b, 0, 2.3, c, trous)
    L.boite((0, 0), X, Y, 2.8, 3.0, 2.3, 2.45, tuple(q * 0.95 for q in c))
    return L


def linge(k, _):
    R, L = __import__("random").Random(k), Lot()
    for s in (-1.7, 1.7):
        L.boite((s, 0), X, Y, 0.06, 0.06, 0, 1.95, (0.2, 0.19, 0.18))
    for y in (-0.22, 0.22):
        L.boite((0, y), X, Y, 3.4, 0.012, 1.88, 1.895, (0.3, 0.3, 0.3))
        x = -1.6
        while x < 1.2:
            w, h, c, b = R.uniform(0.4, 0.85), R.uniform(0.7, 1.35), R.choice(LINGE), R.uniform(-0.15, 0.15)
            f = lambda i, j: (x + w * i / 4, y + b * j * j + 0.035 * math.sin(i * 1.9 + k) * j, 1.88 - h * j)
            for i in range(4):
                for j in range(3):
                    L.face([f(i, (j + 1) / 3), f(i + 1, (j + 1) / 3), f(i + 1, j / 3), f(i, j / 3)], c)
            x += w + 0.06
    return L


def table(k, _):
    L, (a, b) = Lot(), [lin(c) for c in TOILES[k]]
    bois = lin("#7a5232")
    L.tour(0, 0, 0.55, 0.72, [(1, 0), (1, 0.05), (0.02, 0.06)], lin("#efeae0"), 16)
    L.tour(0, 0, 0.05, 0, [(1, 0), (1, 2.5)], bois, 8)
    for i in range(16):  # toile à pans, bord festonné
        p = lambda i, r, z: (math.cos(i * 0.3927) * r, math.sin(i * 0.3927) * r, z)
        c = a if (i // 2) % 2 else b
        L.face([p(i, 1.4, 2.12), p(i + 1, 1.4, 2.12), (0, 0, 2.62)], c)
        L.face([p(i, 1.42, 1.95), p(i + 1, 1.42, 1.95), p(i + 1, 1.4, 2.12), p(i, 1.4, 2.12)], c)
    for i in range(4):
        t = i * 1.5708 + 0.5
        o, u, v = (math.cos(t) * 0.95, math.sin(t) * 0.95), (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
        L.boite(o, u, v, 0.42, 0.42, 0.42, 0.46, BLEUS[k])
        L.boite((o[0] + u[0] * 0.2, o[1] + u[1] * 0.2), u, v, 0.04, 0.42, 0.46, 0.9, BLEUS[k])
        for s in (-0.18, 0.18):
            L.boite((o[0] + v[0] * s, o[1] + v[1] * s), u, v, 0.38, 0.03, 0, 0.42, BLEUS[k])
    return L


def abri(k, _):
    """Pergola : canisse ou tôle, banquette et coussins dessous."""
    L, bois = Lot(), lin("#5b4632")
    for x in (-1.5, 1.5):
        for y in (-1.1, 1.1):
            L.boite((x, y), X, Y, 0.09, 0.09, 0, 2.25, bois)
    c = lin(("#b99a68", "#a3a19a", "#c7ad7c", "#8a5a3c")[k])
    if k % 2 == 0:  # treille : la vigne couvre la pergola et retombe sur les côtés
        R = __import__("random").Random(k + 9)
        B = [(R.uniform(-1.6, 1.6), R.uniform(-1.2, 1.2), 2.38 + R.uniform(-0.05, 0.12), R.uniform(0.22, 0.42)) for _ in range(34)]
        B += [(R.choice((-1.7, 1.7)), R.uniform(-1.1, 1.1), R.uniform(1.5, 2.3), R.uniform(0.12, 0.22)) for _ in range(14)]
        touffes(L, R, B, 6500, 0.16, (0.078, 0.130, 0.030))
    for i in range(34):
        q = 0.72 + 0.5 * ((i * 7 + k) % 5) / 5
        L.boite((-1.7 + i * 0.103, 0), X, Y, 0.085, 2.6, 2.28 + 0.02 * (i % 2), 2.31 + 0.02 * (i % 2), tuple(e * q for e in c))
    L.boite((0, 0.85), X, Y, 2.6, 0.6, 0, 0.38, lin("#e6e0d2"))
    for i in range(4):
        L.boite((-0.95 + i * 0.63, 0.85), X, Y, 0.56, 0.56, 0.38, 0.5, lin(("#b8433a", "#2f6f9f", "#e2b64a", "#f1ead9")[(i + k) % 4]))
    return L


def pots(k, _):
    R, L = __import__("random").Random(k + 40), Lot()
    for i in range(4):
        x, y, r = (i % 2 - 0.5) * 0.7 + R.uniform(-0.1, 0.1), (i // 2 - 0.5) * 0.7, R.uniform(0.15, 0.24)
        L.tour(x, y, r, 0, [(0.7, 0), (1, 0.35), (1.1, 0.36), (1.1, 0.42), (0.1, 0.4)], lin("#a8623f") if i % 3 else BLEUS[1], 12)
        touffes(L, R, [(x, y, 0.75, 0.3)], 260, 0.13, (0.045, 0.095, 0.022))
        if i % 2:
            touffes(L, R, [(x, y, 0.8, 0.32)], 60, 0.09, lin(("#c2307a", "#c0392b", "#e9e2d2")[k]))
    return L


def caisson(k, _):
    L = Lot()
    L.boite((0, 0), X, Y, 1.7, 1.1, 0.15, 1.15, lin("#c4c2ba"))
    for i in range(6):
        L.boite((0, -0.56), X, Y, 1.5, 0.03, 0.3 + i * 0.13, 0.37 + i * 0.13, (0.2, 0.2, 0.2))
    L.tour(0, 0, 0.42, 1.15, [(1, 0), (1, 0.06), (0.9, 0.06), (0.02, 0.03)], (0.12, 0.12, 0.12), 18)
    return L


def antenne(k, _):
    L = Lot()
    parabole(_V(L), (0, 0), 0, 0.36 if k else 0.5, False)  # jamais rouillées : de loin, on dirait des ballons orange
    return L


MODELES = [(citerne, 3), (edicule, 8), (antenne, 2), (linge, 4), (table, 4), (abri, 4), (pots, 3), (caisson, 1)]
