"""Ce qui rend un mur vrai de près : reprises d'enduit, coulures, tuyaux, câbles, compteurs, climatiseurs, plantes grimpantes.
Seulement sur les bâtiments proches du vol (cotes.pres_du_vol). Reconstitué."""
import math
import random

from creuse import climatiseur, libre
from decor import touffes
from ville_vie import Lot, lin

GRIS, FIL, PVC = (0.40, 0.40, 0.38), (0.05, 0.05, 0.055), (0.62, 0.61, 0.57)
VERT, VIGNE = (0.048, 0.092, 0.026), (0.078, 0.130, 0.030)


def habiller(V, a, b, sol, top, c, grand):
    L, H = math.dist(a, b), top - sol
    if L < 1.4 or H < 2.5:
        return
    r = random.Random(round(V.hasard * 1e6) + round(a[0] * 37 + a[1] * 91))
    u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    ext = (u[1], -u[0])
    P = lambda s, d: (a[0] + u[0] * s + ext[0] * d, a[1] + u[1] * s + ext[1] * d)
    ton = lambda k, t=(1, 1, 1): tuple(min(0.92, q * k * e) for q, e in zip(c, t))
    for _ in range(min(9, int(L * H / 24 * r.uniform(0.6, 1.7) + r.random()))):  # reprises d'enduit
        s, z = r.uniform(0.2, L - 0.2), r.uniform(sol + 0.4, top - 0.5)
        rx, rz, k, n = r.uniform(0.25, 1.2), r.uniform(0.2, 0.85), r.uniform(0.80, 1.07), 11
        t = r.choice(((1, 1, 1), (1, 0.97, 0.90), (0.95, 0.98, 1.0)))
        if not libre(V, s - rx * 1.1, s + rx * 1.1, z - rz * 1.1, z + rz * 1.1):
            continue  # jamais une plaque d'enduit devant une fenêtre creusée
        F = []
        for i in range(n):
            q = i / n * 6.2832
            e = r.uniform(0.72, 1.1)
            F.append((*P(min(L - 0.05, max(0.05, s + math.cos(q) * rx * e)), 0.006), min(top - 0.1, max(sol + 0.05, z + math.sin(q) * rz * e))))
        V.murs.face(F, ton(k, t))
    for i in range(int(L / 3.4 + r.random())):  # gargouille de terrasse et sa coulure
        s = min(L - 0.3, max(0.3, (i + r.uniform(0.2, 0.8)) * 3.4))
        z = top - 1.02
        V.murs.boite(P(s, 0.16), u, ext, 0.13, 0.34, z, z + 0.10, ton(0.8))
        for _ in range(r.randint(1, 3)):
            e, w, l, k = s + r.uniform(-0.12, 0.12), r.uniform(0.04, 0.13), r.uniform(0.7, min(3.4, H * 0.55)), r.uniform(0.60, 0.82)
            l = min([l] + [z - q[3] - 0.18 for q in V.trous if q[0] - w < e < q[1] + w and q[3] < z])
            if l < 0.25:
                continue
            V.murs.face([(*P(e + w * 0.2, 0.009), z - l), (*P(e + w, 0.009), z - l * 0.45), (*P(e + w * 0.9, 0.009), z), (*P(e - w * 0.9, 0.009), z), (*P(e - w, 0.009), z - l * 0.6)], ton(k, (1, 0.95, 0.87)))
    for _ in range(r.randint(0, 2) if L > 2.4 else 1):  # tuyaux
        s, k, d = r.uniform(0.15, L - 0.15), r.choice((PVC, PVC, GRIS, (0.30, 0.17, 0.10))), r.choice((0.05, 0.08, 0.11))
        z1 = top - r.uniform(0.1, 0.9)
        s = next((q for q in [s] + [r.uniform(0.15, L - 0.15) for _ in range(12)] if libre(V, q - 0.1, q + 0.1, sol, z1)), None)
        if s is None:
            continue
        V.fer.boite(P(s, d / 2 + 0.03), u, ext, d, d, sol, z1, k)
        for j in range(int((z1 - sol) / 1.9)):
            V.fer.boite(P(s, d / 2 + 0.02), u, ext, d + 0.06, d + 0.05, sol + 0.8 + j * 1.9, sol + 0.85 + j * 1.9, (0.14, 0.13, 0.12))
    if L > 2.4:
        for _ in range(r.randint(1, 3)):  # câbles agrafés, un peu mous
            z, n = sol + r.uniform(2.5, max(2.6, H - 1.2)), max(2, int(L / 1.1))
            pts = [(L * i / n, z + r.uniform(-0.03, 0.03) - 0.10 * (i % 2)) for i in range(n + 1)]
            for (s0, z0), (s1, z1) in zip(pts, pts[1:]):
                V.fer.face([(*P(s0, 0.035), z0), (*P(s1, 0.035), z1), (*P(s1, 0.035), z1 + 0.028), (*P(s0, 0.035), z0 + 0.028)], FIL)
            s = r.uniform(0.3, L - 0.3)
            V.murs.boite(P(s, 0.07), u, ext, 0.26, 0.14, z - 0.2, z + 0.16, GRIS)
            V.fer.boite(P(s, 0.03), u, ext, 0.028, 0.028, sol + 0.6, z, FIL)
    if L > 2.0:
        s = r.uniform(0.4, L - 0.4)
        if libre(V, s - 0.25, s + 0.25, sol + 0.7, sol + 1.4):
            V.murs.boite(P(s, 0.08), u, ext, 0.42, 0.16, sol + 0.75, sol + 1.35, r.choice((GRIS, lin("#c9b98a"), lin("#7d9aa8"))))  # compteur
        for _ in range(r.randint(0, 3)):  # bouches d'aération
            s, z = r.uniform(0.3, L - 0.3), r.uniform(sol + 2.0, top - 0.6)
            if libre(V, s - 0.12, s + 0.12, z, z + 0.2):
                V.fer.boite(P(s, 0.012), u, ext, 0.2, 0.02, z, z + 0.2, (0.09, 0.09, 0.09))
    if not grand and L > 2.2:
        for _ in range(r.choice((0, 1, 1, 2)) if L > 4 else r.choice((0, 0, 1))):  # climatiseurs des petites maisons
            q = climatiseur(V, P, u, ext, r, L, sol + 2.4, top - 1.5)
            if not q or not libre(V, q[0] - 0.15, q[0] + 0.2, q[1] - 1.6, q[1]):
                continue
            s, z = q
            k = r.uniform(0.5, 1.6)
            V.murs.face([(*P(s + 0.02, 0.01), z - k), (*P(s + 0.16, 0.01), z), (*P(s - 0.12, 0.01), z)], ton(0.7, (1, 0.95, 0.88)))
    hasard = r.random()
    if L > 2.8 and hasard < (0.30 if not grand else 0.10):  # plante qui retombe de la terrasse, ou qui grimpe depuis la rue
        s = r.uniform(1.3, L - 1.3)
        bas = r.random() < 0.42 and not grand
        V.grimpants.append((*P(s, 0.0), sol if bas else top, math.atan2(-u[1], -u[0]), r.randrange(6) + (6 if bas else 0), r.uniform(0.8, 1.2)))


def grimpant(k):
    """0 à 5 : retombe d'un acrotère ; 6 à 11 : grimpe depuis le sol. Mur en y = 0, dehors vers +y."""
    R, L, monte = random.Random(k + 70), Lot(), k > 5
    boules = []
    if monte:
        haut = R.uniform(3.0, 4.6)
        for i in range(26):
            t = (i + 1) / 26
            boules.append((R.gauss(0, 0.25 + 0.75 * t), 0.22 + R.uniform(0, 0.25) * t, haut * t ** 0.7, R.uniform(0.18, 0.42) * (0.6 + 0.6 * t)))
        for i in range(3):
            L.boite((R.uniform(-0.1, 0.1), 0.12), (1, 0), (0, 1), 0.06, 0.06, 0, haut * 0.6, (0.10, 0.075, 0.05))
    else:
        for _ in range(8):
            boules.append((R.uniform(-1.15, 1.15), R.uniform(-0.25, 0.2), R.uniform(0.0, 0.3), R.uniform(0.22, 0.40)))
        for _ in range(9):  # mèches de longueurs inégales
            x, l = R.uniform(-1.1, 1.1), R.uniform(0.5, 2.7)
            for j in range(int(l / 0.22)):
                boules.append((x + R.gauss(0, 0.05), 0.20 + R.uniform(-0.03, 0.05), -j * 0.22, max(0.09, 0.24 - 0.05 * j * 0.22)))
    fleur = lin(("#c2307a", "#b5286b", "#d14f8e")[k % 3]) if k % 6 < 4 else None
    touffes(L, R, boules, 5200, 0.12, VERT if fleur else VIGNE)
    if fleur:
        touffes(L, R, boules, 3300, 0.085, fleur)
    return L


def eteint(modele):
    """Luminaire de jour : verre dépoli gris au lieu d'une boule claire, et mât plus visible (il se perdait sur le bitume)."""
    def fait():
        L = modele()
        for i in range(0, len(L.C), 4):
            if L.C[i + 3] > 1.5:
                L.C[i:i + 4] = type(L.C)("f", (0.20, 0.21, 0.21, 1.0))
            elif max(L.C[i:i + 3]) < 0.08:
                L.C[i:i + 3] = type(L.C)("f", (0.10, 0.14, 0.15))
        return L
    return fait
