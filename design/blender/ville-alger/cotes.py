"""Alger, une seule description pour le site (exporter.py) et pour Blender (rendre.py) : mêmes hauteurs, mêmes arbres,
mêmes caméras, sinon les images ne se posent pas sur la forme légère.
VRAI (OpenStreetMap, Terrain Tiles) : contours, rues, relief, trait de côte dans le carré de 1 040 m.
RECONSTITUÉ : hauteurs sans étage connu, façades, maisons de comblement, arbres ajoutés, et tout ce qui est hors du carré."""
import json
import math
import os
import random

import numpy as np

import relief

ICI = os.path.dirname(os.path.abspath(__file__))
R = 520.0
SOLEIL = (184.0, 17.0)  # azimut depuis le nord, hauteur (degrés) : lumière dorée, basse, de côté (mise en scène)
SOLEILS = {0.0: 33.0, 0.18: 24.0, 0.36: 17.0, 0.53: 8.0}  # le soleil descend pendant le vol ; mêmes valeurs dans scene.ts
AZIMUTS = {0.0: 122.0, 0.10: 132.0, 0.27: 166.0, 0.36: 184.0}  # et tourne : le matin, il éclaire de face la ville vue du large
MURS = ("#f0eeea", "#eae7e0", "#f3f1ed", "#e6e2d8", "#ddd2bd", "#efece6", "#e4dbc9", "#cfbd9f")
TOITS = ("#a8683f", "#b98a63", "#b7ab98", "#9c9388", "#c2b7a4", "#8f5a3c")

d = np.load(os.path.join(ICI, "alger.npz"))
Z, PAS = d["relief"], float(d["pas"])
E = json.loads(str(d["plan"]))
VIE = json.loads(str(d["vie"]))
AJOUTS = json.loads(str(d["ajouts"]))
MER, BATI = d["mer"], d["bati"]  # un point par mètre, ligne 0 au nord


def z(x, y, Z=None):
    Z = globals()["Z"] if Z is None else Z
    k = (len(Z) - 1) / 2
    i, j = (min(len(Z) - 1.01, max(0, q / PAS + k)) for q in (x, y))
    a, b, u, v = int(i), int(j), i % 1, j % 1
    return max(1.7, float(Z[b, a] * (1 - u) * (1 - v) + Z[b, a + 1] * u * (1 - v) + Z[b + 1, a] * (1 - u) * v + Z[b + 1, a + 1] * u * v))


def lu(M, x, y):
    n = len(M)
    return bool(M[min(n - 1, max(0, int(R - y))), min(n - 1, max(0, int(x + R)))])


def aire(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def batiments():
    """Un dictionnaire par bâtiment : contour (sens direct), bas, haut, genre, teintes. Hasard propre à chacun."""
    B, vus = [], set()
    source = [(p, t, 0) for g, p, t in E if g == "bati"] + [(p, {}, 1) for p in AJOUTS]
    for p, t, ajout in source:
        p = [tuple(q) for q in p]
        cx, cy = sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)
        if max(max(abs(q[0]), abs(q[1])) for q in p) > R - 2:
            continue
        cle = (round(cx), round(cy), round(abs(aire(p)) / 5))
        if cle in vus:  # le plan contient parfois deux fois le même bâtiment
            continue
        vus.add(cle)
        if aire(p) < 0:
            p = p[::-1]
        A = aire(p)
        if A < 9:
            continue
        r = random.Random(len(B) * 7919 + 13)
        sols = [z(*q, ZB) for q in p]
        mosquee = t.get("religion") == "muslim" or t.get("building") == "mosque"
        grand = A > 260 and not mosquee
        try:
            H = float(str(t.get("height", "")).split()[0])
        except (ValueError, IndexError):
            try:
                H = float(t["building:levels"]) * 3.2 + 0.8
            except (KeyError, ValueError):
                H = 9.5 if mosquee else r.choice((13, 16.2, 19.4)) if grand else r.uniform(6.2, 11.5)
        petit = A < 42 and not mosquee and "building:levels" not in t
        if petit:
            H = min(H, r.uniform(3.4, 5.2) if len(p) < 7 else 3.1)
        n = len(p)
        B.append(dict(p=p, t=t, A=A, k=len(B), ajout=ajout, mosquee=mosquee, grand=grand, petit=petit, bas=min(sols) - 1.5, sol=max(sols),
                      top=max(sols) + H + r.uniform(0, 0.45), mur=r.randrange(len(MURS)), ton=r.uniform(0.9, 1.04), toit=r.randrange(len(TOITS)),
                      tuiles=n == 4 and not mosquee and not petit and 45 < A < 420 and r.random() < 0.22))
    # ces deux petits blocs, ajoutés par moi, bouchaient la placette de la fête ; retirés après coup : les autres gardent leur hasard
    return [b for b in B if b["k"] not in (1411, 1413)]


# ── Hors du carré : la ville continue (reconstituée) ─────────────────────────────────────────────────────
COTE = [(217, 520), (120, 690), (-60, 860), (-330, 1010), (-720, 1190), (-1150, 1560), (-1500, 2200), (-1750, 3300)]
SUD = [(392, -520), (470, -640), (430, -820), (520, -1040), (640, -1330), (900, -1760), (1400, -2220), (2200, -2620), (3300, -2900)]
ILOT = [(505, 262), (590, 258), (665, 222), (705, 172), (680, 122), (610, 126), (505, 135)]  # le port de l'Amirauté, simplifié
MOLES = [[(455, -600), (740, -520), (750, -556), (468, -642)], [(440, -830), (790, -770), (796, -812), (452, -880)], [(560, -1080), (930, -1050), (930, -1096), (575, -1130)]]
L = 3800.0
PL = 40.0  # 520 doit tomber sur un point de la grille, sinon un vide apparaît au bord


def _dans(p, x, y):
    c = np.zeros(x.shape, bool)
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i - 1], p[i]
        if y0 != y1:
            c ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return c


def _dist(p, x, y):
    m = np.full(x.shape, 1e9)
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        m = np.minimum(m, np.hypot(x - x0 - t * dx, y - y0 - t * dy))
    return m


TERRE = [(-L * 2, L * 2), (-1750, L * 2)] + COTE[::-1] + [(300, 420), (300, -420)] + SUD + [(L * 2, -2900), (L * 2, -L * 2), (-L * 2, -L * 2)]


def loin_z(x, y):
    """Altitude hors du carré : prolonge le bord vrai, puis les hauteurs qui dominent la baie."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    cx, cy = np.clip(x, -R + 4, R - 4), np.clip(y, -R + 4, R - 4)
    bord = np.vectorize(z)(cx, cy)
    dehors = np.hypot(x - cx, y - cy)
    dc = np.minimum(_dist(COTE, x, y), _dist(SUD, x, y))
    s = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
    vallon = 0.35 + 0.65 * s(200, 1500, np.hypot(x + 700, y - 900))  # Bab El Oued, plus bas
    h = 3 + (95 * s(90, 800, dc) + 130 * s(700, 2400, dc)) * vallon + 14 * np.sin(x / 210 + 1) * np.cos(y / 260) * s(250, 900, dc)
    t = s(0, 420, dehors)
    return np.maximum(2.2, bord * (1 - t) + h * t)


def lointain():
    """Grille large : altitude, ou -6 sous l'eau et sous le carré vrai."""
    n = int(2 * L / PL) + 1
    g = np.linspace(-L, L, n)
    X, Y = np.meshgrid(g, g)
    terre = _dans(TERRE, X, Y)
    H = np.where(terre, loin_z(X, Y), -6.0)
    H[(np.abs(X) < R - 1) & (np.abs(Y) < R - 1)] = -14.0
    return g, H


def alentours():
    """Immeubles simples autour du carré : (x, y, angle, longueur, profondeur, bas, haut, hasard)."""
    r, B = random.Random(21), []
    g, H = lointain()
    def ajoute(pas, r0, r1, saute):
        for i in range(int(-r1 / pas), int(r1 / pas) + 1):
            for j in range(int(-r1 / pas), int(r1 / pas) + 1):
                # rues courbes : la trame suit doucement le relief
                a = 0.35 * math.sin(i * pas / 420) + 0.45 * math.cos(j * pas / 520 + 1)
                x, y = i * pas + pas * 0.3 * math.sin(j * 0.7), j * pas + pas * 0.3 * math.cos(i * 0.6)
                q = max(abs(x), abs(y))
                if i % 5 == 0 or j % 7 == 0 or q < R + 14 or math.hypot(x, y) < r0 or math.hypot(x, y) > r1 or r.random() < saute:
                    continue
                X, Y = np.array([x, x + 26, x - 26, x, x]), np.array([y, y, y, y + 26, y - 26])
                if not _dans(TERRE, X, Y).all():
                    continue
                h = loin_z(X, Y)
                l, p = pas * r.uniform(0.62, 0.9), pas * r.uniform(0.42, 0.66)
                et = r.choice((3, 4, 4, 5, 5, 6, 6, 7)) if h[0] < 90 else r.choice((2, 3, 3, 4, 5))
                B.append((x, y, a + r.choice((0, 1.5708)), l, p, float(h.min()) - 3, float(h.max()) + et * 3.2, r.random()))
    ajoute(27.0, 0, 1150, 0.10)
    ajoute(42.0, 1150, 2350, 0.16)
    ajoute(60.0, 2350, 3700, 0.34)  # les hauteurs du fond ne restent pas nues
    # petites maisons serrées entre les immeubles, au sud du carré (bord gauche de l'arrivée sur la baie) : pas de terrain nu
    G = [(b[0], b[1], max(b[3], b[4]) * 0.5) for b in B if abs(b[0]) < 750 and -1150 < b[1] < -480]
    gx, gy, gr = (np.array(k) for k in zip(*G))
    for i in range(-36, 38):
        for j in range(47):
            x, y = i * 15 + r.uniform(-2.5, 2.5), -541 - j * 13 + r.uniform(-1.5, 1.5)
            l, p = r.uniform(8.5, 13), r.uniform(7.5, 11)
            if (np.hypot(gx - x, gy - y) - gr).min() < max(l, p) * 0.55 or r.random() < 0.12:
                continue
            X, Y = np.array([x, x + 8, x - 8, x, x]), np.array([y, y, y, y + 8, y - 8])
            if _dans(TERRE, X, Y).all():
                h = loin_z(X, Y)
                B.append((x, y, r.gauss(0, 0.12), l, p, float(h.min()) - 3, float(h.max()) + r.uniform(4, 10.5), r.random()))
    for m in MOLES + [ILOT]:  # hangars des quais, bâtiments de l'Amirauté
        (x0, y0), (x1, y1) = m[0], m[1] if m is not ILOT else m[3]
        a = math.atan2(y1 - y0, x1 - x0)
        k = 5
        for i in range(1, k):
            t = i / k
            B.append((x0 + (x1 - x0) * t + 10 * math.sin(a), y0 + (y1 - y0) * t - 22 * math.cos(a), a, 34, 13, -2, 2.2 + r.uniform(6, 10), r.random()))
    return B


def sur_placette(x, y, marge=0.0):
    d, l = local(x, y)
    return any(q[0] - marge < d < q[1] + marge and q[2] - marge < l < q[3] + marge for q in (PLACETTE, COIN))


# ── Végétation : celle du plan, plus des bosquets dans les terrains nus ──────────────────────────────────
SOL = os.environ.get("VILLE_TMP", "D:/louloua-ville-tmp/sol")  # sol repeint : lancer peindre.py d'abord


def arbres(B):
    """(x, y, z, genre 0 arbre 1 palmier 2 buisson, variante, taille, angle)."""
    from PIL import Image
    r, T = random.Random(5), []
    M = np.asarray(Image.open(os.path.join(SOL, "alger2_masque.png")))[::4, ::4]
    vert, auto = M[..., 1] > 120, M[..., 2] > 60
    def libre(x, y, m):
        return all(not lu(BATI, x + a, y + b) and not lu(MER, x + a, y + b) and not lu(auto, x + a, y + b) for a, b in ((0, 0), (m, 0), (-m, 0), (0, m), (0, -m)))
    def pose(x, y, g, a=None):
        T.append((x, y, z(x, y), g, r.randrange(3 if g == 1 else 5), r.uniform(0.75, 1.25), a if a is not None else r.uniform(0, 6.28)))
    for g, nom in ((0, "arbre"), (1, "palmier")):
        for x, y, a in VIE[nom]:
            if libre(x, y, 1.2 if g else 2.0):
                pose(x, y, g, a)
    for x, y, _ in promenade()["palmier"]:
        if libre(x, y, 0.8):
            pose(x, y, 1)
    for i, (x, y, _) in enumerate(promenade()["allee"]):  # allées ombragées de l'esplanade
        if libre(x, y, 2.2):
            pose(x, y, 0 if i % 5 else 1)
    for (x, y), (u, v) in rues(("residential", "service", "living_street", "pedestrian", "tertiary", "secondary"), 9):  # arbres de rue
        c, q = r.choice((-1, 1)), r.uniform(2.6, 4.6)
        x, y = x - v * c * q, y + u * c * q
        if r.random() < 0.55 and libre(x, y, 1.3):
            T.append((x, y, z(x, y), 0, r.randrange(5), r.uniform(0.5, 0.85), r.uniform(0, 6.28)))
    ys, xs = np.nonzero(vert)
    n = len(ys)
    for _ in range(1050):  # jardins : un arbre ou un palmier, des petits, des massifs serrés
        i = r.randrange(n)
        cx, cy = xs[i] - R + 0.5, R - ys[i] - 0.5
        for j in range(r.randint(3, 8)):
            a, q = r.uniform(0, 6.28), 1.2 + abs(r.gauss(0, 4))
            x, y = cx + math.cos(a) * q, cy + math.sin(a) * q
            g = (0 if r.random() < 0.8 else 1) if j == 0 and r.random() < 0.75 else 2
            if abs(x) < R - 3 and abs(y) < R - 3 and lu(vert, x, y) and libre(x, y, 2.4 if g == 0 else 0.9):
                pose(x, y, g)
    for _ in range(900):  # rues plantées et jardins autour du carré : la ville ne s'arrête pas net
        cx, cy = r.uniform(-900, 900), r.uniform(-1000, 900)
        for _ in range(r.randint(1, 4)):
            x, y = cx + r.gauss(0, 7), cy + r.gauss(0, 7)
            if max(abs(x), abs(y)) > R + 6 and _dans(TERRE, np.array([x]), np.array([y]))[0]:
                T.append((x, y, float(loin_z(x, y)) - 0.3, 0 if r.random() < 0.7 else 1, r.randrange(3), r.uniform(0.8, 1.3), r.uniform(0, 6.28)))
    # rien devant la porte où finit le vol : un arbre y cachait une lanterne
    vol = [camera(0.775 + 0.005 * i)[0] for i in range(20)]  # ni dans les derniers mètres du vol : trop près, ce n'était qu'une masse noire
    return [q for q in T if not sur_placette(*q[:2], 3) and min(math.hypot(q[0] - v[0], q[1] - v[1]) for v in vol) > 11]


def rues(genres, pas, d=330):
    """Un point tous les « pas » mètres le long des vraies rues proches du vol, avec la direction de la rue."""
    vol = [camera(t / 20)[0] for t in range(0, 18)]
    for g, p, t in E:
        if g != "rue" or t.get("highway") not in genres:
            continue
        reste = pas / 2
        for a, b in zip(p, p[1:]):
            L = math.dist(a, b)
            while reste < L:
                q = tuple(a[i] + (b[i] - a[i]) * reste / L for i in (0, 1))
                if min(math.hypot(q[0] - c[0], q[1] - c[1]) for c in vol) < d:
                    yield q, ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
                reste += pas
            reste -= L


# ── Promenade du bord de mer et terrasses habitées (reconstituées) ───────────────────────────────────────
def zones():
    """Un point par mètre : 1 promenade, 2 parking (peindre.py)."""
    from PIL import Image
    return np.asarray(Image.open(os.path.join(SOL, "alger2_zone.png")))


def rangee(D, zone, dist, pas, genre=1):
    """Points tous les « pas » mètres, à « dist » mètres de l'eau, avec l'angle vers le large."""
    from scipy.spatial import cKDTree
    j, i = np.nonzero((np.abs(D - dist) < 0.8) & (zone == genre))
    if not len(i):
        return []
    P, reste = np.stack([i - R + 0.5, R - j - 0.5], -1), np.ones(len(i), bool)
    arbre, o, S = cKDTree(P), 0, []
    gy, gx = np.gradient(D)
    while True:
        S.append((float(P[o][0]), float(P[o][1]), math.atan2(gy[j[o], i[o]], -gx[j[o], i[o]])))
        reste[arbre.query_ball_point(P[o], pas - 0.5)] = False
        q = np.flatnonzero(reste)
        if not len(q):
            return S
        o = q[np.argmin(np.hypot(*(P[q] - P[o]).T))]


def promenade():
    global _PROM
    try:
        return _PROM
    except NameError:
        pass
    from scipy.ndimage import distance_transform_edt
    r, D, zone = random.Random(31), distance_transform_edt(~MER), zones()
    ligne = lambda d, pas: rangee(D, zone, d, pas)
    monde = []
    for x, y, a in ligne(9, 7):
        for _ in range(r.choice((0, 1, 1, 2, 3))):
            monde.append((x + r.uniform(-4, 4), y + r.uniform(-4, 4), a + r.choice((1.57, -1.57)) + r.uniform(-0.3, 0.3)))
    _PROM = dict(palmier=ligne(17, 8.5) + ligne(33, 8.5), allee=[q for d in (52, 60, 76, 84, 100, 108) for q in rangee(D, zone, d, 8.5, 3)], banc=ligne(13.5, 11) + [q for d in (56, 80) for q in rangee(D, zone, d, 17, 3)], lampadaire=ligne(4.5, 19) + ligne(30, 24) + rangee(D, zone, 68, 22, 3), passant=monde)
    return _PROM


def garees():
    """Voitures rangées dans les places peintes par peindre.py (même trame penchée)."""
    r, zone, V = random.Random(8), zones(), []
    c, s = math.cos(0.30), math.sin(0.30)
    for m in range(-20, 95):
        for bande, sens in ((2.5, 1), (7.5, -1)):
            for k in range(-160, 620):
                a, q = k * 2.5 + 1.32, m * 16 + bande
                x, y = a * c - q * s, a * s + q * c  # repère de l'image : x vers l'est, y vers le sud
                X, Y = x - R, R - y
                if max(abs(X), abs(Y)) > R - 4 or r.random() > 0.62:
                    continue
                if all(zone[int(R - Y + e), int(X + R + f)] == 2 for e, f in ((0, 0), (2, 0), (-2, 0), (0, 2), (0, -2))):
                    V.append((X, Y, -(0.30 + 1.5708 * sens), r.randrange(8)))
    return V


CITERNE, EDICULE, PARABOLE, LINGE, TABLE, ABRI, POTS, CAISSON, BANC, PASSANT, VOITURE = range(11)


def _dedans(p, x, y):
    d = False
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i - 1], p[i]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            d = not d
    return d


def pres_du_vol(p, d=330):
    x, y = sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)
    return min(math.hypot(x - q[0], y - q[1]) for q in (camera(t / 20)[0] for t in range(0, 18))) < d


def objets(B):
    """(x, y, z, genre, variante, angle) : ce qui se voit d'en haut. Les mêmes sur le site et dans Blender."""
    T = []
    for b in B:
        p = b["p"]
        if b["tuiles"] or b["mosquee"] or b["petit"] or b["A"] < 34 or not pres_du_vol(p):
            continue
        r, n, z0 = random.Random(b["k"] * 31 + 5), len(p), b["top"] - 0.95
        i = max(range(n), key=lambda k: math.dist(p[k - 1], p[k]))
        a = math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])
        xs, ys, pris = [q[0] for q in p], [q[1] for q in p], []
        def met(g, rayon, var, angle, dz=0.0):
            for _ in range(22):
                x, y = r.uniform(min(xs), max(xs)), r.uniform(min(ys), max(ys))
                m = rayon + 0.35
                if all(_dedans(p, x + m * math.cos(k * 0.7854), y + m * math.sin(k * 0.7854)) for k in range(8)) and all(math.hypot(x - u, y - v) > rayon + w for u, v, w in pris):
                    pris.append((x, y, rayon))
                    T.append((x, y, z0 + dz, g, var, angle))
                    return
        A = b["A"]
        met(EDICULE, 1.75, b["mur"], a + r.choice((0, 1.5708, 3.1416)))
        if b["grand"]:  # immeuble : édicules, rangées de citernes et de caissons, linge, quelques coins habités
            for _ in range(int(A / 380)):
                met(EDICULE, 1.75, b["mur"], a)
            for _ in range(min(16, 2 + int(A / 55))):
                met(CITERNE, 0.8, r.choice((0, 0, 1, 2)), a)
            for _ in range(min(12, int(A / 90))):
                met(CAISSON, 1.2, 0, a)
        else:
            for _ in range(r.choice((1, 1, 2, 2, 3))):
                met(CITERNE, 0.8, r.choice((0, 0, 1, 2)), a)
        for g, rayon, par, chance, var in ((TABLE, 1.45, 95, 0.55, 4), (LINGE, 1.8, 85, 0.75, 4), (ABRI, 1.75, 130, 0.45, 4), (POTS, 0.75, 45, 0.9, 3), (PARABOLE, 0.6, 60, 0.95, 2)):
            for _ in range(min(10, int(A / par + r.random() * chance + 0.35))):
                met(g, rayon, r.randrange(var), a + (r.choice((0, 1.5708)) if g in (LINGE, ABRI) else 0) if g != PARABOLE else -0.61)
    # deux parasols sur trois en moins sur les grands toits, un sur trois sur les petits : ils se répétaient trop.
    # Ceux du premier plan de la photo jour2 (t = 0,36) restent : on les voit dans l'image.
    aires = [(min(q[0] for q in b["p"]), max(q[0] for q in b["p"]), min(q[1] for q in b["p"]), max(q[1] for q in b["p"]), b) for b in B if b["A"] > 300]
    tri = random.Random(77)
    def garde(o):
        d = tri.random()
        if o[3] != TABLE or math.hypot(o[0] + 60, o[1] + 318) < 110:
            return True
        grand = any(x0 < o[0] < x1 and y0 < o[1] < y1 and _dedans(b["p"], o[0], o[1]) for x0, x1, y0, y1, b in aires)
        return d > (0.68 if grand else 0.35)
    T = [o for o in T if garde(o)]
    prom = promenade()
    for x, y, a in prom["banc"]:
        T.append((x, y, z(x, y), BANC, 0, a - 1.5708))
    for x, y, a in prom["passant"]:
        if not lu(MER, x, y) and not lu(BATI, x, y):
            T.append((x, y, z(x, y), PASSANT, random.Random(x).randrange(8), a))
    for x, y, a, v in garees():
        T.append((x, y, z(x, y), VOITURE, v, a))
    return [o for o in T if o[3] < BANC or not sur_placette(o[0], o[1], 1)]


def lampadaires():
    # celui de (-74, -279) dépassait seul derrière une terrasse : son globe semblait flotter
    return [q for q in VIE["lampadaire"] if math.hypot(q[0] + 74, q[1] + 279) > 4] + promenade()["lampadaire"]


# ── Trajet : (moment du défilement, position, point visé, moment de la journée 0 or → 1 soir) ────────────
def H(x, y, h):
    return (x, y, z(x, y) + h)


# La maison où l'on entre, vraie parcelle du plan au bord d'une placette de la Casbah : milieu du seuil, sol, cap du dehors (degrés).
# La porte elle-même est reconstituée : arche de 3 m sur 4,6 m.
PORTE = dict(x=-64.33, y=-2.86, cap=-130.14, l=3.0, h=4.6)


def devant(d, h):
    """Point à d mètres devant la porte, h mètres au-dessus de son seuil."""
    a = math.radians(PORTE["cap"])
    return (PORTE["x"] + d * math.cos(a), PORTE["y"] + d * math.sin(a), seuil() + h)


def seuil():
    """Deux marches au-dessus du palier."""
    return z(PORTE["x"] + 1.5 * math.cos(math.radians(PORTE["cap"])), PORTE["y"] + 1.5 * math.sin(math.radians(PORTE["cap"]))) + 0.33


PLACETTE = (-6.0, 32.0, -13.0, 15.0)  # d et l (mètres devant la porte, vers la droite de la caméra) : terrasse du dîner de mariage


def place(d, l):
    """Point du plan à d mètres devant la porte et l mètres sur le côté."""
    a = math.radians(PORTE["cap"])
    return PORTE["x"] + d * math.cos(a) - l * math.sin(a), PORTE["y"] + d * math.sin(a) + l * math.cos(a)


def local(x, y):
    a = math.radians(PORTE["cap"])
    x, y = x - PORTE["x"], y - PORTE["y"]
    return x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a)


PLACETTE = (-6.0, 32.0, -13.0, 15.0)  # d et l (mètres devant la porte, vers la droite de la caméra) : terrasse du dîner de mariage
COIN = (-12.5, 5.5, -17.0, -7.4)  # la terrasse se prolonge à gauche de la maison

relief.lisser(Z, BATI, MER, PAS, R)
relief.palier(Z, PAS, PORTE, seuil() - 0.33, (-4, 8, -8, 8), 9)
ZB = Z.copy()  # hauteur des immeubles : elle ne change pas avec la terrasse, sinon les vues déjà prises ne se posent plus
relief.palier(Z, PAS, PORTE, seuil() - 0.33, PLACETTE, 6)
relief.palier(Z, PAS, PORTE, seuil() - 0.33, COIN, 4)


TRAJET = [  # le tour : large, front de mer, sud, terrasses, colline au couchant, retour sur la baie le soir, porte. La suite est dans la cour.
    (0.00, (655, 118, 110), (-60, -88, 40)),  # la première image : la vue y est prise exactement
    (0.10, (622, 4, 101), (-60, -104, 40)),
    (0.18, (540, -290, 88), (-90, -140, 42)),
    (0.27, (275, -405, 76), (-100, -175, 45)),
    (0.315, (105, -384, 93), (-102, -158, 49)),  # un peu à l'écart des toits : les vues gardent leur netteté
    (0.36, (-60, -318, 76), (-105, -140, 52)),  # point de vue des photos jour2 et vecue1
    (0.395, (-166, -374, 111), (-112, -126, 51)),
    (0.44, (-290, -410, 135), (-120, -110, 50)),
    (0.53, (-520, -270, 190), (-60, -70, 28)),
    (0.61, (-385, -225, 152), (30, -30, 24)),
    (0.69, (-165, -275, 104), (110, 10, 22)),  # point de vue de la photo soir1
    (0.755, (-138, -135, 82), (-55, 5, 49)),
    (0.80, devant(45, 17), devant(-3, 3.4)),
    (0.84, devant(12, 4.4), devant(-4, 2.9)),
    (0.87, devant(0, 2.6), devant(-12, 2.7)),
]


def soleil(t):
    """Hauteur du soleil (degrés) au moment t, comme hauteurSoleil dans scene.ts."""
    return float(np.interp(t, list(SOLEILS), list(SOLEILS.values())))


def azimut(t):
    return float(np.interp(t, list(AZIMUTS), list(AZIMUTS.values())))


def camera(t):
    """Position et point visé au moment t : courbe lisse qui passe exactement par TRAJET (même calcul que trajet.ts)."""
    K = [(a, (*p, *c)) for a, p, c in TRAJET]
    t = min(t, K[-1][0])
    i = max(0, min(len(K) - 2, sum(1 for k in K if k[0] <= t) - 1))
    def pente(j):
        if j in (0, len(K) - 1):
            return (0.0,) * 6
        (t0, a), (t1, b) = K[j - 1], K[j + 1]
        return tuple((v - u) / (t1 - t0) for u, v in zip(a, b))
    (t0, a), (t1, b), h = K[i], K[i + 1], K[i + 1][0] - K[i][0]
    s, m, n = (t - t0) / h, pente(i), pente(i + 1)
    f = (2 * s**3 - 3 * s**2 + 1, (s**3 - 2 * s**2 + s) * h, -2 * s**3 + 3 * s**2, (s**3 - s**2) * h)
    v = [f[0] * a[k] + f[1] * m[k] + f[2] * b[k] + f[3] * n[k] for k in range(6)]
    return tuple(v[:3]), tuple(v[3:])


CHAMP = (64.0, 57.0)  # champ horizontal et vertical des images : le paysage et le portrait y sont découpés
