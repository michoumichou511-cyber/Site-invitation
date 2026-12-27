"""Formes du grand dîner de mariage devant la maison (sans Blender) : mêmes modèles pour les rendus (fins) et pour le site (légers).
Mètres, z vers le haut, chaque modèle regarde vers +x. Couleur : "#rrggbb", "T" (teinte de l'exemplaire), préfixes "or:" "verre:" "feu:"."""
import math
import random

import numpy as np

V3 = lambda *a: np.array(a, float)


class Forme:
    def __init__(self, fin):
        self.fin, self.V, self.F, self.C = fin, [], [], []

    def n(self, fin, leger):
        return fin if self.fin else leger

    def loft(self, A, c, bouts=(True, True)):
        """Peau tendue entre des anneaux de même taille. c : couleur, ou fonction (anneau, côté)."""
        o, n = len(self.V), len(A[0])
        for a in A:
            self.V += [tuple(p) for p in a]
        g = c if callable(c) else lambda i, j: c
        for i in range(len(A) - 1):
            for j in range(n):
                k = (j + 1) % n
                self.F.append((o + i * n + j, o + i * n + k, o + (i + 1) * n + k, o + (i + 1) * n + j))
                self.C.append(g(i, j / n))
        if bouts[0]:
            self.F.append(tuple(o + j for j in reversed(range(n))))
            self.C.append(g(0, 0))
        if bouts[1]:
            self.F.append(tuple(o + (len(A) - 1) * n + j for j in range(n)))
            self.C.append(g(len(A) - 2, 0))

    def tour(self, x, y, z, prof, c, n=None, pli=None, bouts=(False, True)):
        """Forme tournée : prof = [(rayon, hauteur)]. pli(anneau, angle) : rayon multiplié."""
        n = n or self.n(28, 9)
        A = [[(x + math.cos(t) * r * (pli(i, t) if pli else 1), y + math.sin(t) * r * (pli(i, t) if pli else 1), z + h) for t in np.arange(n) * 2 * math.pi / n] for i, (r, h) in enumerate(prof)]
        self.loft(A, c, bouts)

    def tube(self, P, R, c, n=None, bouts=(True, True), haut=(0, 0, 1), lisse=True):
        """Volume le long d'un chemin ; R = [(demi-largeur, demi-épaisseur)] à chaque point."""
        P, R = [V3(*p) for p in P], [r if isinstance(r, tuple) else (r, r) for r in R]
        g = c if callable(c) else None
        if self.fin and lisse and len(P) > 2:
            Q, S, T, m = [], [], [], 3
            for i in range(len(P) - 1):
                p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
                r0, r1, r2, r3 = (np.array(R[k]) for k in (max(0, i - 1), i, i + 1, min(len(P) - 1, i + 2)))
                cr = lambda a, b, d, e, t: 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t**3)
                for k in range(m):
                    Q.append(cr(p0, p1, p2, p3, k / m))
                    S.append(tuple(np.maximum(0.004, cr(r0, r1, r2, r3, k / m))))
                    T.append(i)
            Q.append(P[-1]), S.append(R[-1]), T.append(len(P) - 2)
            P, R = Q, S
            if g:
                g = lambda i, j: c(T[i], j)
        n, A, h = n or self.n(16, 6), [], V3(*haut)
        for i, p in enumerate(P):
            t = P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]
            t = t / (np.linalg.norm(t) + 1e-9)
            u = np.cross(h, t)
            u = u / np.linalg.norm(u) if np.linalg.norm(u) > 0.05 else V3(0, 1, 0)
            w = np.cross(t, u)
            A.append([p + u * R[i][0] * math.cos(a) + w * R[i][1] * math.sin(a) for a in np.arange(n) * 2 * math.pi / n])
        self.loft(A, g or c, bouts)

    def boule(self, x, y, z, r, c, n=None, k=(1, 1, 1)):
        n = n or self.n(12, 6)
        m = max(3, n // 2)
        A = [[(x + math.cos(t) * math.sin(f) * r * k[0], y + math.sin(t) * math.sin(f) * r * k[1], z - math.cos(f) * r * k[2]) for t in np.arange(n) * 2 * math.pi / n] for f in np.linspace(0.12, math.pi - 0.12, m + 1)]
        self.loft(A, c)

    def boite(self, x, y, z, l, p, h, c, a=0.0):
        q = [(x + math.cos(a) * i * l / 2 - math.sin(a) * j * p / 2, y + math.sin(a) * i * l / 2 + math.cos(a) * j * p / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.loft([[(*k, z) for k in q], [(*k, z + h) for k in q]], c)

    def face(self, P, c):
        o = len(self.V)
        self.V += [tuple(p) for p in P]
        self.F.append(tuple(range(o, o + len(P))))
        self.C.append(c)

    def pose(self, G, x=0, y=0, z=0, a=0.0, k=1.0):
        """Ajoute une autre forme, tournée et déplacée."""
        o, ca, sa = len(self.V), math.cos(a) * k, math.sin(a) * k
        self.V += [(x + p[0] * ca - p[1] * sa, y + p[0] * sa + p[1] * ca, z + p[2] * k) for p in G.V]
        self.F += [tuple(o + i for i in f) for f in G.F]
        self.C += G.C


BLANC, IVOIRE, BORDEAUX, OR = "#f5efe2", "#ece0c8", "#6d0f22", "or:#d9a441"


# ── Tables ───────────────────────────────────────────────────────────────────────────────────────────────
def nappe(f, r=0.92, h=0.76):
    """Nappe ronde qui tombe jusqu'au sol avec ses plis, bas brodé d'or, chemin de table bordeaux et or."""
    n = f.n(120, 24)
    amp = f.n((0, 0, 0.012, 0.035, 0.055, 0.07, 0.075, 0.075), (0, 0, 0.02, 0.05, 0.06))
    prof = f.n([(0.02, h), (r * 0.97, h), (r, h - 0.02), (r * 1.02, h - 0.2), (r * 1.05, h - 0.42), (r * 1.08, 0.14), (r * 1.085, 0.11), (r * 1.09, 0.012)], [(0.02, h), (r * 0.98, h), (r * 1.01, h - 0.05), (r * 1.06, 0.12), (r * 1.09, 0.01)])
    k = f.n(20, 8)
    bas = len(prof) - 2
    f.tour(0, 0, 0, prof, lambda i, j: OR if i == bas - f.n(1, 0) and f.fin else BLANC, n, lambda i, t: 1 + amp[i] * (0.7 * math.cos(k * t) + 0.3 * math.cos((k + 5) * t + 1)), (True, False))
    for (l0, l1, c, dz) in ((-0.23, 0.23, BORDEAUX, 0.006), (-0.215, -0.18, OR, 0.01), (0.18, 0.215, OR, 0.01)):
        x = r * 1.0
        P = [(-x - 0.13, 0.36), (-x - 0.09, h - 0.08), (-x - 0.01, h + dz), (x + 0.01, h + dz), (x + 0.09, h - 0.08), (x + 0.13, 0.36)]
        for (a, za), (b, zb) in zip(P, P[1:]):
            f.face([(a, l0, za), (b, l0, zb), (b, l1, zb), (a, l1, za)], c)


def assiette(f, x, y, z, a):
    if f.fin:
        f.tour(x, y, z, [(0.02, 0.004), (0.15, 0.006), (0.155, 0.012)], OR, 28)
        f.tour(x, y, z + 0.008, [(0.07, 0.0), (0.105, 0.006), (0.128, 0.018), (0.13, 0.02), (0.1, 0.012), (0.01, 0.01)], "#f7f3ea", 28)
        f.tour(x, y, z + 0.02, [(0.05, 0.0), (0.09, 0.014), (0.092, 0.016), (0.06, 0.006), (0.005, 0.005)], "#fbf8f1", 24)
        for s in (-1, 1):  # couverts dorés
            f.boite(x + math.cos(a + 1.571) * 0.185 * s, y + math.sin(a + 1.571) * 0.185 * s, z, 0.2, 0.014, 0.006, OR, a)
        f.tour(x + math.cos(a) * 0.02, y + math.sin(a) * 0.02, z + 0.03, [(0.045, 0), (0.05, 0.02), (0.02, 0.09), (0.005, 0.1)], BORDEAUX, 7)
    else:
        f.tour(x, y, z, [(0.15, 0.012), (0.05, 0.014)], "#f1e6cd", 6)


def verre(f, x, y, z, c="verre:#e9f2f2", plein=None):
    f.tour(x, y, z, [(0.028, 0), (0.026, 0.004), (0.031, 0.05), (0.036, 0.115)] if f.fin else [(0.03, 0), (0.036, 0.115)], c, f.n(14, 4), None, (True, False))
    if plein and f.fin:
        f.tour(x, y, z + 0.004, [(0.026, 0), (0.030, 0.07), (0.002, 0.072)], plein, 14)


def carafe(f, x, y, z, jus):
    f.tour(x, y, z, [(0.055, 0), (0.07, 0.03), (0.072, 0.13), (0.035, 0.2), (0.03, 0.25), (0.045, 0.285)] if f.fin else [(0.06, 0), (0.072, 0.13), (0.035, 0.27)], "verre:#dfeceb", f.n(18, 6), None, (True, False))
    if f.fin:
        f.tour(x, y, z + 0.005, [(0.05, 0), (0.066, 0.03), (0.067, 0.12), (0.004, 0.125)], jus, f.n(16, 6))


def couscous(f, x, y, z, R):
    """Grand plat : semoule en dôme, légumes, pois chiches, viande."""
    f.tour(x, y, z, [(0.12, 0), (0.2, 0.02), (0.29, 0.065), (0.3, 0.07), (0.27, 0.055), (0.02, 0.05)], lambda i, j: OR if i == 2 else "#a4522a" if int(j * 24) % 2 else "#e9d9b4", f.n(48, 10))
    f.tour(x, y, z + 0.045, [(0.255, 0), (0.22, 0.05), (0.14, 0.1), (0.05, 0.125), (0.005, 0.128)], "#dcae5c", f.n(30, 9))
    if f.fin:
        for _ in range(420):  # grains et pois chiches
            t, r = R.uniform(0, 6.283), 0.24 * math.sqrt(R.random())
            f.boule(x + math.cos(t) * r, y + math.sin(t) * r, z + 0.05 + 0.125 * (1 - (r / 0.25) ** 1.6), 0.0055, R.choice(("#e6bd6f", "#d39c49", "#efd08d")), 4)
    for i in range(f.n(15, 6)):
        t, r = i * 2.4, R.uniform(0.03, 0.15)
        c = ("#d9641e", "#5f8a34", "#8a4a26", "#e0a53a", "#7a3a1c")[i % 5]
        zz = z + 0.055 + 0.125 * (1 - (r / 0.25) ** 1.6)
        d = R.uniform(0, 3.14)
        f.tube([(x + math.cos(t) * r - math.cos(d) * 0.045, y + math.sin(t) * r - math.sin(d) * 0.045, zz), (x + math.cos(t) * r, y + math.sin(t) * r, zz + 0.012), (x + math.cos(t) * r + math.cos(d) * 0.045, y + math.sin(t) * r + math.sin(d) * 0.045, zz)], [0.012, 0.019, 0.01], c, f.n(8, 4))


def soupiere(f, x, y, z):
    f.tour(x, y, z, [(0.07, 0), (0.06, 0.02), (0.12, 0.07), (0.135, 0.12), (0.125, 0.15)], lambda i, j: OR if i == 3 else "#f6f1e6", f.n(28, 8))
    f.tour(x, y, z + 0.15, [(0.135, 0), (0.11, 0.045), (0.04, 0.075), (0.015, 0.08), (0.022, 0.105), (0.004, 0.118)], lambda i, j: OR if i >= 3 or i == 0 else "#f6f1e6", f.n(28, 8))
    for s in (-1, 1):
        f.boite(x, y + s * 0.15, z + 0.1, 0.05, 0.05, 0.018, OR)


def plat(f, x, y, z, genre, R):
    """Bourek, salade, dattes, gâteaux ou pain."""
    if genre == "pain":
        f.tour(x, y, z, [(0.1, 0), (0.13, 0.05), (0.14, 0.07)], "#9a6a36", f.n(24, 8))
        for i in range(f.n(7, 3)):
            t = i * 2.4
            f.boule(x + math.cos(t) * 0.055, y + math.sin(t) * 0.055, z + 0.07 + 0.012 * (i % 3), 0.055, "#c98a43", f.n(12, 5), (1, 1, 0.5))
        return
    f.tour(x, y, z, [(0.06, 0), (0.12, 0.012), (0.15, 0.03), (0.13, 0.022), (0.01, 0.02)], "#f6f1e6" if genre != "dattes" else "or:#c9973e", f.n(28, 8))
    if genre == "bourek":
        for i in range(f.n(14, 6)):
            k, e = i % 5, i // 5
            f.tube([(x - 0.075, y - 0.075 + k * 0.036 + e * 0.012, z + 0.034 + e * 0.028), (x + 0.075, y - 0.075 + k * 0.036 + e * 0.012, z + 0.034 + e * 0.028)], [0.015, 0.015], R.choice(("#c47a2c", "#d58e3a", "#b56a24")), f.n(9, 4))
    else:
        cs = {"salade": ("#5f8f35", "#86ad4b", "#c93a28", "#e9dcc0", "#d9641e"), "dattes": ("#4a2412", "#5f3018", "#6d3a1c"), "gateaux": ("#e8c98e", "#f0dcb0", "#c98a4a", "#e9b7b9", "#a9c08a")}[genre]
        for i in range(f.n(46, 9)):
            t, r = i * 2.4, 0.115 * math.sqrt((i + 0.5) / f.n(46, 9))
            f.boule(x + math.cos(t) * r, y + math.sin(t) * r, z + 0.035 + 0.05 * (1 - r / 0.12), 0.019 if f.fin else 0.034, cs[i % len(cs)], f.n(7, 4), (1.2, 0.85, 0.75))


def theiere(f, x, y, z, a=0.0):
    f.tour(x, y, z, [(0.05, 0), (0.045, 0.012), (0.082, 0.06), (0.078, 0.1), (0.045, 0.14), (0.05, 0.146), (0.03, 0.175), (0.01, 0.185), (0.014, 0.2), (0.003, 0.212)], "or:#d8d2c4", f.n(24, 7))
    c, s = math.cos(a), math.sin(a)
    f.tube([(x + c * 0.07, y + s * 0.07, z + 0.06), (x + c * 0.115, y + s * 0.115, z + 0.09), (x + c * 0.135, y + s * 0.135, z + 0.145)], [0.015, 0.011, 0.007], "or:#d8d2c4", f.n(9, 4))
    f.tube([(x - c * 0.075, y - s * 0.075, z + 0.11), (x - c * 0.13, y - s * 0.13, z + 0.1), (x - c * 0.12, y - s * 0.12, z + 0.05), (x - c * 0.075, y - s * 0.075, z + 0.045)], [0.007] * 4, "or:#d8d2c4", f.n(7, 3))


def bouquet(f, x, y, z, R, k=1.0):
    f.tour(x, y, z, [(0.05 * k, 0), (0.045 * k, 0.02 * k), (0.03 * k, 0.09 * k), (0.06 * k, 0.17 * k)], OR, f.n(18, 6))
    for i in range(f.n(34, 9)):
        t, u = i * 2.4, (i + 0.5) / f.n(34, 9)
        q = 0.15 * k * math.sin(u * 1.75)
        o = (x + math.cos(t) * q, y + math.sin(t) * q, z + 0.21 * k + 0.13 * k * math.cos(u * 1.75))
        c = ("#f6e9e2", "#d9828f", "#a51d38", "#f3d3cd", "#fbf6ec")[i % 5]
        if f.fin:  # rose : trois couronnes de pétales
            for e, (r, h) in enumerate(((0.036, 0.0), (0.026, 0.01), (0.014, 0.018))):
                f.tour(o[0], o[1], o[2] + h * k, [(r * 0.4 * k, 0), (r * k, 0.012 * k), (r * 0.86 * k, 0.024 * k)], c, 9, lambda i, t, e=e: 1 + 0.13 * math.cos(5 * t + e), (True, False))
        else:
            f.boule(*o, 0.055 * k, c, 5)
    for i in range(f.n(26, 6)):
        t = i * 2.4 + 1
        a, b = 0.1 * k, R.uniform(0.15, 0.2) * k
        P = lambda q, d: (x + math.cos(t + d) * q, y + math.sin(t + d) * q, z + (0.2 + R.uniform(-0.03, 0.05)) * k)
        f.face([P(a, 0), P((a + b) / 2, 0.16), P(b, 0), P((a + b) / 2, -0.16)], "#4d6b34")


def lanterne(f, x, y, z, k=1.0):
    """Lanterne de laiton ajouré, bougie dedans."""
    f.tour(x, y, z, [(0.07 * k, 0), (0.075 * k, 0.02 * k), (0.06 * k, 0.03 * k)], OR, 8)
    f.tour(x, y, z + 0.03 * k, [(0.034 * k, 0), (0.034 * k, 0.09 * k)], "feu:#ffb45c", f.n(8, 5))
    for i in range(f.n(8, 4)):
        t = i * 2 * math.pi / f.n(8, 4)
        f.boite(x + math.cos(t) * 0.062 * k, y + math.sin(t) * 0.062 * k, z + 0.03 * k, 0.008 * k, 0.008 * k, 0.15 * k, OR, t)
    f.tour(x, y, z + 0.18 * k, [(0.078 * k, 0), (0.05 * k, 0.05 * k), (0.012 * k, 0.09 * k), (0.012 * k, 0.12 * k)], OR, 8)


def table(fin, v):
    """Grande table ronde de huit couverts, dressée. v : disposition des plats."""
    f, R, h = Forme(fin), random.Random(50 + v), 0.772
    nappe(f)
    for i in range(8):
        t = (i + 0.5) * math.pi / 4
        assiette(f, math.cos(t) * 0.735, math.sin(t) * 0.735, h, t)
        verre(f, math.cos(t + 0.2) * 0.56, math.sin(t + 0.2) * 0.56, h, plein=("#d9812a", "#dfe9e8", "#b5273b")[(i + v) % 3])
    places = [(math.cos(k * 1.0472 + 0.3) * 0.385, math.sin(k * 1.0472 + 0.3) * 0.385) for k in range(6)]
    if v % 3 == 1:
        bouquet(f, 0, 0, h, R, 1.5)
        couscous(f, *places[0], h, R)
        couscous(f, *places[3], h, R)
        reste = [places[1], places[2], places[4], places[5]]
        quoi = ("soupiere", "bourek", "salade", "theiere")
    else:
        couscous(f, 0, 0, h, R)
        reste = places
        quoi = ("soupiere", "bourek", "salade", "bouquet", "pain", "dattes") if v % 3 == 0 else ("theiere", "gateaux", "bouquet", "bourek", "soupiere", "salade")
    for (x, y), q in zip(reste, quoi):
        if q == "soupiere":
            soupiere(f, x, y, h)
        elif q == "theiere":
            theiere(f, x, y, h, 1.0)
            for i in range(4):
                verre(f, x + math.cos(i * 1.2 + 3) * 0.13, y + math.sin(i * 1.2 + 3) * 0.13, h, "verre:#e7efe6", "#8a4a16")
        elif q == "bouquet":
            bouquet(f, x, y, h, R)
        else:
            plat(f, x, y, h, q, R)
    for i, c in enumerate(("#e7efee", "#e08a24")):
        t = 0.82 + i * 3.1416
        carafe(f, math.cos(t) * 0.55, math.sin(t) * 0.55, h, c)
        lanterne(f, math.cos(t + 1.05) * 0.53, math.sin(t + 1.05) * 0.53, h, 0.9)
    return f


def chaise(fin):
    """Chaise habillée de blanc, ceinture bordeaux nouée derrière. L'assise est au centre, le dossier vers -x."""
    f = Forme(fin)
    n = f.n(28, 4)
    def carre(l, p, z, x=0.0, e=0.0):
        r = []
        for t in np.arange(n) * 2 * math.pi / n:
            c, s = math.cos(t + math.pi / n), math.sin(t + math.pi / n)
            q = (abs(c) ** 5 + abs(s) ** 5) ** -0.2 * (1 + e * math.cos(9 * t))
            r.append((x + c * q * l / 2, s * q * p / 2, z))
        return r
    if not fin:  # trois cents chaises sur le site : le strict nécessaire
        f.loft([carre(0.50, 0.50, 0.01), carre(0.45, 0.45, 0.43), carre(0.40, 0.40, 0.48)], BLANC, (False, True))
        D = ((0.46, 0.07, 0.42, -0.2), (0.455, 0.07, 0.625, -0.215), (0.45, 0.07, 0.73, -0.225), (0.40, 0.05, 0.96, -0.252))
        f.loft([carre(p, l, z, x) for l, p, z, x in D], lambda i, j: BORDEAUX if i == 1 else BLANC, (False, True))
        f.face([(-0.268, -0.03, 0.70), (-0.268, 0.03, 0.70), (-0.285, 0.09, 0.36), (-0.285, -0.09, 0.36)], BORDEAUX)
        return f
    f.loft([carre(0.50, 0.50, 0.01, 0, f.n(0.05, 0)), carre(0.47, 0.47, 0.2, 0, f.n(0.02, 0)), carre(0.45, 0.45, 0.43), carre(0.43, 0.43, 0.47), carre(0.3, 0.3, 0.485)], BLANC)
    D = [(0.46, 0.07, 0.42, -0.2), (0.45, 0.065, 0.62, -0.215), (0.455, 0.07, 0.625, -0.215), (0.45, 0.07, 0.73, -0.225), (0.44, 0.062, 0.735, -0.225), (0.42, 0.055, 0.93, -0.25), (0.3, 0.035, 0.985, -0.255)]
    f.loft([carre(p, l, z, x) for l, p, z, x in D], lambda i, j: BORDEAUX if i in (1, 2, 3) else BLANC)
    for s in (-1, 1):  # nœud
        f.tube([(-0.262, 0, 0.68), (-0.285, s * 0.07, 0.72), (-0.28, s * 0.12, 0.68), (-0.27, s * 0.06, 0.65), (-0.262, 0, 0.675)], [(0.03, 0.008)] * 5, BORDEAUX, f.n(6, 4))
        f.tube([(-0.265, 0, 0.67), (-0.275, s * 0.035, 0.52), (-0.27, s * 0.06, 0.36)], [(0.02, 0.006), (0.03, 0.006), (0.035, 0.005)], BORDEAUX, f.n(6, 4))
    return f


def buffet(fin):
    """Longue table des gâteaux et du thé."""
    f, R, h = Forme(fin), random.Random(9), 0.82
    n = f.n(140, 20)
    def tour_(l, p, z, e):
        r = []
        for t in np.arange(n) * 2 * math.pi / n:
            c, s = math.cos(t), math.sin(t)
            q = (abs(c) ** 9 + abs(s) ** 9) ** (-1 / 9) * (1 + e * math.cos(34 * t))
            r.append((c * q * p / 2, s * q * l / 2, z))
        return r
    e = f.n(0.02, 0)
    f.loft([tour_(3.7, 1.02, 0.01, e), tour_(3.64, 0.98, 0.35, e), tour_(3.62, 0.97, 0.4, e), tour_(3.6, 0.94, h - 0.03, 0), tour_(3.56, 0.9, h, 0)], lambda i, j: OR if i == 1 else BORDEAUX)
    for i in range(3):  # présentoirs à étages
        y = -1.25 + i * 1.25
        for k, (r, z) in enumerate(((0.24, 0.1), (0.18, 0.3), (0.12, 0.48))):
            f.tour(0.12, y, h + z, [(0.02, 0), (r, 0.004), (r * 1.03, 0.016), (0.01, 0.014)], OR, f.n(28, 8))
            for q in range(f.n(int(r * 90), 5)):
                t = q * 2.4
                rr = r * 0.88 * math.sqrt((q + 0.5) / f.n(int(r * 90), 5))
                f.boule(0.12 + math.cos(t) * rr, y + math.sin(t) * rr, h + z + 0.03, 0.026 if f.fin else 0.05, ("#efd9a8", "#c98a4a", "#e6b4b8", "#b4c795", "#f6efe0")[q % 5], f.n(7, 4), (1, 1, 0.8))
        f.tour(0.12, y, h, [(0.09, 0), (0.015, 0.02), (0.012, 0.6), (0.02, 0.63), (0.002, 0.66)], OR, f.n(10, 4))
    for i in range(2):
        theiere(f, -0.2, -0.75 + i * 1.3, h, 3.1)
        for q in range(f.n(10, 4)):
            verre(f, -0.3 + 0.09 * (q % 2), -0.55 + i * 1.3 + 0.075 * (q // 2), h, "verre:#e7efe6", "#8a4a16")
    bouquet(f, 0, 1.62, h, R, 1.5)
    bouquet(f, 0, -1.62, h, R, 1.5)
    return f


def coin_the(fin):
    """Sedari bas en angle, coussins, tapis, table basse au grand plateau de cuivre."""
    f, R = Forme(fin), random.Random(12)
    f.boite(0.3, 0.2, 0.012, 3.4, 4.4, 0.02, "#7d1a26")
    f.boite(0.3, 0.2, 0.034, 3.1, 4.1, 0.006, "or:#c08e3a")
    f.boite(0.3, 0.2, 0.042, 2.95, 3.95, 0.006, "#5a1222")
    for x, y, l, p in ((-1.45, 0.2, 0.8, 4.2), (0.35, 2.05, 2.8, 0.8)):
        f.boite(x, y, 0.03, l, p, 0.16, "#5a3a22")
        f.boite(x, y, 0.19, l * 0.99, p * 0.99, 0.2, "#e9ddc4")
        f.boite(x, y, 0.33, l, p, 0.03, "or:#c79a48")
    for i in range(6):
        c = ("#7d1a2c", "#1f5a5c", "#c98a2f", "#a83a4a", "#e9ddc4", "#27466b")[i]
        f.boule(-1.7, -1.5 + i * 0.66, 0.62, 0.27, c, f.n(16, 6), (0.42, 1, 0.85))
    for i in range(4):
        c = ("#c98a2f", "#7d1a2c", "#e9ddc4", "#1f5a5c")[i]
        f.boule(-0.6 + i * 0.66, 2.3, 0.62, 0.27, c, f.n(16, 6), (1, 0.42, 0.85))
    f.tour(0.35, 0.1, 0.05, [(0.42, 0), (0.42, 0.34), (0.44, 0.35)], lambda i, j: "#6b3d20" if int(j * 16) % 2 else "#8a5530", 8)
    f.tour(0.35, 0.1, 0.41, [(0.02, 0), (0.6, 0.003), (0.63, 0.03), (0.6, 0.012), (0.01, 0.01)], "or:#c98a42", f.n(40, 10))
    theiere(f, 0.35, 0.1, 0.42, 0.4)
    theiere(f, 0.2, 0.36, 0.42, 2.0)
    for i in range(f.n(9, 5)):
        t = i * 0.7
        verre(f, 0.35 + math.cos(t) * 0.42, 0.1 + math.sin(t) * 0.42, 0.42, "verre:#e7efe6", "#8a4a16")
    plat(f, 0.55, -0.1, 0.42, "gateaux", R)
    for x, y in ((1.5, -1.4), (1.3, 1.2)):  # poufs de cuir
        f.tour(x, y, 0.04, [(0.24, 0), (0.33, 0.1), (0.33, 0.22), (0.22, 0.32), (0.02, 0.34)], lambda i, j: "#8a4524" if int(j * 12) % 2 else "#a65a30", f.n(24, 8))
    lanterne(f, 1.6, 2.1, 0.03, 2.6)
    lanterne(f, -1.4, -2.2, 0.03, 2.2)
    return f


# ── Verdure, lumière ─────────────────────────────────────────────────────────────────────────────────────
def laurier(fin, fleur):
    """Laurier-rose ou bougainvillier en pot de terre."""
    f, R = Forme(fin), random.Random(sum(map(ord, fleur)))
    f.tour(0, 0, 0, [(0.2, 0), (0.29, 0.38), (0.33, 0.4), (0.33, 0.47), (0.27, 0.46), (0.02, 0.42)], "#a9572f", f.n(26, 8))
    n = f.n(1500, 130)
    for i in range(n):
        t, u = R.uniform(0, 6.283), R.uniform(-0.75, 1)
        q = R.uniform(0.35, 1) ** 0.4 * 0.62
        s = math.sqrt(1 - u * u)
        o = V3(math.cos(t) * s * q, math.sin(t) * s * q, 1.12 + u * q * 1.05)
        a, b = V3(*(R.gauss(0, 1) for _ in range(3))), V3(*(R.gauss(0, 1) for _ in range(3)))
        fl = R.random() < 0.24 and q > 0.45
        l, w = (0.075, 0.034) if f.fin else (0.2, 0.085)
        a, b = a / np.linalg.norm(a) * l, b / np.linalg.norm(b) * (w * (1.5 if fl else 1))
        f.face([o - a, o + b, o + a, o - b], fleur if fl else R.choice(("#3f5e2c", "#527537", "#31491f", "#6a8a45")))
    return f


def mat(fin):
    """Mât fin de bois et de laiton qui porte les guirlandes, au pied fleuri."""
    f, R = Forme(fin), random.Random(3)
    f.tour(0, 0, 0, [(0.05, 0), (0.045, 6.4), (0.07, 6.42), (0.07, 6.5), (0.002, 6.6)], lambda i, j: OR if i > 0 else "#4a2f1c", f.n(12, 5))
    f.tour(0, 0, 0, [(0.26, 0), (0.3, 0.32), (0.26, 0.33), (0.02, 0.3)], "#a9572f", f.n(20, 7))
    for i in range(f.n(240, 26)):
        t, q = i * 2.4, R.uniform(0.08, 0.32)
        o = V3(math.cos(t) * q, math.sin(t) * q, 0.36 + R.uniform(0, 0.2))
        a, b = V3(*(R.gauss(0, 1) for _ in range(3))), V3(*(R.gauss(0, 1) for _ in range(3)))
        a, b = a / np.linalg.norm(a) * f.n(0.05, 0.13), b / np.linalg.norm(b) * f.n(0.03, 0.08)
        f.face([o - a, o + b, o + a, o - b], ("#f4e8e2", "#c8405a", "#4f7034", "#4f7034")[i % 4])
    return f


def charrette(fin):
    """Charrette de fleurs en bois peint : deux roues à rayons, ridelles, brassées de roses, de jasmin et de verdure."""
    f, R = Forme(fin), random.Random(31)
    f.boite(0, 0, 0.62, 1.0, 2.0, 0.07, "#6b4326")
    for x in (-0.48, 0.48):
        f.boite(x, 0, 0.69, 0.045, 2.0, 0.2, "#1f5a5c")
        f.boite(x, 0, 0.86, 0.06, 2.04, 0.035, OR)
    for y in (-0.98, 0.98):
        f.boite(0, y, 0.69, 1.0, 0.045, 0.2, "#1f5a5c")
    for x in (-0.6, 0.6):
        C_ = [(x, 0.25 + math.cos(t) * 0.52, 0.55 + math.sin(t) * 0.52) for t in np.linspace(0, 2 * math.pi, f.n(29, 11))]
        f.tube(C_, [0.032] * len(C_), "#7d1a26", f.n(8, 4))
        for i in range(f.n(10, 5)):
            t = i * 2 * math.pi / f.n(10, 5)
            f.tube([(x, 0.25, 0.55), (x, 0.25 + math.cos(t) * 0.5, 0.55 + math.sin(t) * 0.5)], [0.028, 0.018], "#e6d6b2", f.n(6, 3))
        f.tube([(x * 0.7, -0.95, 0.66), (x * 0.7, -1.5, 0.84), (x * 0.7, -1.95, 0.86)], [0.03, 0.028, 0.024], "#6b4326", f.n(8, 4))
        f.boite(x * 0.7, -0.9, 0.0, 0.06, 0.06, 0.63, "#6b4326")
    for i in range(f.n(1500, 190)):
        x, y = R.uniform(-0.46, 0.46), R.uniform(-0.96, 0.96)
        o = V3(x * 1.1, y * 1.04, 0.86 + 0.42 * R.random() ** 0.6 * (1.15 - abs(x)) * (0.75 + 0.25 * math.sin(y * 7)))
        a, b = V3(*(R.gauss(0, 1) for _ in range(3))), V3(*(R.gauss(0, 1) for _ in range(3)))
        l = f.n(0.05, 0.13)
        a, b = a / np.linalg.norm(a) * l, b / np.linalg.norm(b) * l * 0.7
        bande = ("#c8274a", "#f3ece4", "#e58aa0", "#e2a63a")[int((y + 1) * 2) % 4]
        f.face([o - a, o + b, o + a, o - b], bande if R.random() < 0.62 else R.choice(("#3f5e2c", "#527537")))
    return f


def tenture(fin):
    """Grand rideau de fête, 5,4 m, à larges bandes, sous une frise à festons brodée d'or."""
    f = Forme(fin)
    n = f.n(270, 36)
    Y = np.linspace(-2.7, 2.7, n + 1)
    Z = f.n((3.05, 2.6, 1.9, 1.2, 0.6, 0.1, 0.03), (3.05, 1.4, 0.03))
    onde = lambda y, i: (0.035 + 0.03 * i / len(Z)) * math.sin(y * 21 + 0.5 * math.sin(y * 3 + i * 0.25))
    for i in range(len(Z) - 1):
        for a, b in zip(Y, Y[1:]):
            c = OR if i == len(Z) - 2 and fin else BORDEAUX if int((a + b) / 2 / 0.9 + 9) % 2 else "#eadfc8"
            f.face([(onde(a, i), a, Z[i]), (onde(a, i + 1), a, Z[i + 1]), (onde(b, i + 1), b, Z[i + 1]), (onde(b, i), b, Z[i])], c)
    bas = lambda y, e: 2.86 - e - 0.24 * abs(math.sin(y * math.pi / 0.9))
    for a, b in zip(Y, Y[1:]):
        for x in (-0.12, 0.12):
            f.face([(x, a, 3.1), (x, a, bas(a, 0)), (x, b, bas(b, 0)), (x, b, 3.1)], BORDEAUX)
            f.face([(x, a, bas(a, 0)), (x, a, bas(a, 0.06)), (x, b, bas(b, 0.06)), (x, b, bas(b, 0))], OR)
    f.tube([(0, -2.75, 3.12), (0, 2.75, 3.12)], [0.04, 0.04], OR, f.n(10, 4))
    for y in (-2.72, 2.72):
        f.tour(0, y, 0, [(0.05, 0), (0.04, 3.1), (0.07, 3.15), (0.01, 3.3)], "#4a2f1c", f.n(12, 5))
    return f


def grosse_lanterne(fin):
    f = Forme(fin)
    lanterne(f, 0, 0, 0, 2.4)
    return f


def lanterne_suspendue(fin):
    f = Forme(fin)
    f.tour(0, 0, 0, [(0.02, 0), (0.12, 0.09), (0.15, 0.2), (0.1, 0.33), (0.03, 0.4), (0.008, 0.5)], lambda i, j: "feu:#ff9f45" if 0 < i < 3 and int(j * 16) % 2 else OR, f.n(16, 8))
    return f
