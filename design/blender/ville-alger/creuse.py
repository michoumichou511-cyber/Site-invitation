"""Ouvertures creusées dans l'épaisseur des murs : le mur reste à sa place, on y découpe des trous avec tableau et fond en retrait.
V.trous : ouvertures du mur en cours, (s0, s1, z0, z1) en mètres le long du mur."""
import math


def libre(V, s0, s1, z0, z1, marge=0.0):
    return all(s1 + marge <= t[0] or s0 - marge >= t[1] or z1 + marge <= t[2] or z0 - marge >= t[3] for t in V.trous)


def contour(pts):
    """Bas gauche, bas droite, puis le haut de droite à gauche, quel que soit l'ordre reçu."""
    pts = list(dict.fromkeys((round(s, 4), round(z, 4)) for s, z in pts))
    bas = min(z for _, z in pts)
    pied = sorted(q for q in pts if q[1] < bas + 0.001)
    a, b = pied[0], pied[-1]
    return [a, b] + sorted((q for q in pts if q not in (a, b)), key=lambda q: -q[0])


def percer(lot, trous, P, pts, prof, c):
    """Découpe l'ouverture et pose ses tableaux. Rend les points du fond, ou None si la place est prise."""
    q = contour(pts)
    s0, s1, z0, z1 = q[0][0], q[1][0], q[0][1], max(z for _, z in q)
    if any(s1 > t[0] and s0 < t[1] and z1 > t[2] and z0 < t[3] for t in trous):
        return None
    trous.append((s0, s1, z0, z1))
    haut = q[2:]
    for (x, y), (u, v) in zip(haut, haut[1:]):  # écoinçons d'un arc
        if min(y, v) < z1 - 0.002:
            lot.face([(*P(u, 0), v), (*P(x, 0), y), (*P(x, 0), z1), (*P(u, 0), z1)], c)
    for (x, y), (u, v) in zip(q, q[1:] + q[:1]):
        lot.face([(*P(x, 0), y), (*P(u, 0), v), (*P(u, -prof), v), (*P(x, -prof), y)], tuple(k * 0.94 for k in c))
    return [(*P(s, -prof), z) for s, z in q]


def mur(lot, a, b, bas, top, c, trous):
    """Le mur entier moins ses ouvertures, en bandes."""
    L = math.dist(a, b)
    if L < 0.001:
        return
    f = lambda s: (a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L)
    Z = sorted({bas, top, *(min(top, max(bas, z)) for t in trous for z in t[2:])})
    for z0, z1 in zip(Z, Z[1:]):
        if z1 - z0 < 0.0005:
            continue
        m, s = (z0 + z1) / 2, 0.0
        for t in sorted(t for t in trous if t[2] < m < t[3]) + [(L, L)]:
            if t[0] - s > 0.0005:
                lot.face([(*f(s), z0), (*f(t[0]), z0), (*f(t[0]), z1), (*f(s), z1)], c)
            s = max(s, t[1])


class Guet:
    """Se met devant un lot de V pendant une fonction du skill : retient, déplace ou creuse certaines pièces sans toucher au skill."""
    def __init__(self, lot, boite=None, face=None):
        self.lot, self._boite, self._face = lot, boite, face

    def boite(self, o, *r):
        if not (self._boite and self._boite(o, *r)):
            self.lot.boite(o, *r)

    def face(self, pts, c):
        if not (self._face and self._face(pts, c)):
            self.lot.face(pts, c)

    def __getattr__(self, k):
        return getattr(self.lot, k)


def guetter(V, f, **gardes):
    """gardes : lot=(boite, face)."""
    vrais = {k: getattr(V, k) for k in gardes}
    for k, g in gardes.items():
        setattr(V, k, Guet(vrais[k], *g))
    try:
        f()
    finally:
        for k, lot in vrais.items():
            setattr(V, k, lot)


def en_retrait(V, a, u, ext, c, f, prof, pieces=()):
    """Lance f (rez, baies, kiosque) : ses vitres et ses rideaux de fer passent au fond d'une ouverture."""
    P = lambda s, d: (a[0] + u[0] * s + ext[0] * d, a[1] + u[1] * s + ext[1] * d)
    le_long = lambda o: (o[0] - a[0]) * u[0] + (o[1] - a[1]) * u[1]
    vu, bois = {}, V.bois

    def vitre(pts, t):
        fond = percer(V.murs, V.trous, P, [(le_long(q), q[2]) for q in pts], prof(pts), c)
        if fond:
            verre.face(fond, t)
        return bool(fond)

    def rideau(o, e, w, l, p, z0, z1, t):
        if round(p, 3) not in pieces:
            return False
        vu.setdefault((round(le_long(o), 2), round(l, 3)), []).append((o, e, w, l, p, z0, z1, t))
        return True

    verre = V.verre
    guetter(V, f, verre=(None, vitre), bois=(rideau, None))
    for (s, l), B in vu.items():
        z0, z1 = min(b[5] for b in B), max(b[6] for b in B)
        d = 0.18 if percer(V.murs, V.trous, P, [(s - l / 2, z0), (s + l / 2, z0), (s + l / 2, z1), (s - l / 2, z1)], 0.2, c) else 0
        for o, *r in B:
            bois.boite((o[0] - ext[0] * d, o[1] - ext[1] * d), *r)


def climatiseur(V, P, u, ext, r, L, bas, haut):
    """Unité posée sur le plein du mur, jamais devant une fenêtre."""
    for _ in range(9):
        s, z = r.uniform(0.5, max(0.51, L - 0.5)), r.uniform(bas, max(bas + 0.01, haut))
        if libre(V, s - 0.42, s + 0.42, z - 0.05, z + 0.6):
            gris = (0.66, 0.655, 0.62)
            V.murs.boite(P(s, 0.24), u, ext, 0.8, 0.32, z, z + 0.55, gris)
            V.verre.boite(P(s - 0.12, 0.405), u, ext, 0.42, 0.01, z + 0.07, z + 0.48, (0.05, 0.05, 0.055))
            V.fer.boite(P(s + 0.32, 0.05), u, ext, 0.035, 0.035, z - r.uniform(0.8, 1.8), z, (0.4, 0.4, 0.38))
            return s, z
    return None


def portes_et_murs(V, a, u, ext, L, f):
    """facade_plus du skill : ses portes et ses climatiseurs sont retenus pour être refaits creusés. Rend (portes, zones prises, nombre de clims)."""
    le_long = lambda o: (o[0] - a[0]) * u[0] + (o[1] - a[1]) * u[1]
    est = lambda x, y: abs(x - y) < 1e-6
    portes, pris, clims = [], [], []

    def murs(o, e, w, l, p, z0, z1, c):
        s = le_long(o)
        if est(l, 1.5) and est(p, 0.14):
            portes.append([s, z0, c, None])
            pris.append((s - 0.85, s + 0.85, z0 - 0.5, z1 + 0.1))
            return True
        if est(l, 0.8) and est(p, 0.32):
            clims.append(s)
            return True
        if est(p, 0.76):
            pris.append((s - l / 2 - 0.1, s + l / 2 + 0.1, z0 - 1.1, z1 + 0.05))
        return False

    def bois(o, e, w, l, p, z0, z1, c):
        if est(l, 1.02) and est(p, 0.05) and portes:
            portes[-1][3] = c
            return True
        return est(l, 0.9) and est(p, 0.03)

    guetter(V, f, murs=(murs, None), bois=(bois, None), verre=(lambda o, e, w, l, p, *r: est(l, 0.42), None),
            fer=(lambda o, e, w, l, p, *r: est(l, 0.035) and est(p, 0.035), None))
    return portes, pris, len(clims)


def porte(V, P, u, ext, s, z, pierre, teinte, c):
    """Porte au fond de l'embrasure, encadrement de pierre autour du vide, panneaux et imposte."""
    if not percer(V.murs, V.trous, P, [(s - 0.51, z), (s + 0.51, z), (s + 0.51, z + 2.12), (s - 0.51, z + 2.12)], 0.24, pierre):
        return
    for q in (-1, 1):
        V.murs.boite(P(s + q * 0.63, 0.04), u, ext, 0.24, 0.12, z, z + 2.12, pierre)
    V.murs.boite(P(s, 0.04), u, ext, 1.5, 0.12, z + 2.12, z + 2.45, pierre)
    V.bois.boite(P(s, -0.21), u, ext, 1.02, 0.05, z, z + 2.12, teinte)
    for q in (-0.25, 0.25):
        for z0, z1 in ((0.18, 0.75), (0.88, 1.45), (1.58, 1.98)):
            V.bois.boite(P(s + q, -0.18), u, ext, 0.36, 0.03, z + z0, z + z1, tuple(k * 0.72 for k in teinte))
