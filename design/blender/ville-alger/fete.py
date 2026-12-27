"""Le grand dîner de mariage devant la maison : qui est où. Une seule liste, lue par Blender (fete_scene.py) et par le site (exporter.py).
RECONSTITUÉ : la fête, les tables, les convives et la terrasse dallée n'existent pas dans le plan.
Repère : d mètres devant la porte, l mètres vers la droite de la caméra ; l'allée |l| < 1,8 m reste libre, la caméra y passe."""
import math
import random

import cotes as C
import fete_formes as F
import fete_gens as G

SOL = C.seuil() - 0.33 + 0.03  # dessus du dallage
COLONNES = (3.95, 8.15, 12.3)
MATS = [(1.6, -6.05), (1.6, 6.05), (12.5, -6.05), (12.5, 6.05), (23.4, -6.05), (23.4, 6.05), (31, -6.05), (31, 6.05), (12.5, 14.3), (23.4, 14.3), (1.6, 14.3), (-6.5, -8.6), (-6.5, -16.4), (1.6, -14.6)]


def modeles(fin):
    M = {f"table{v}": F.table(fin, v) for v in range(3)}
    M |= dict(chaise=F.chaise(fin), buffet=F.buffet(fin), charrette=F.charrette(fin), tenture=F.tenture(fin), the=F.coin_the(fin), mat=F.mat(fin), lanterne=F.grosse_lanterne(fin), suspension=F.lanterne_suspendue(fin))
    M |= {f"laurier{i}": F.laurier(fin, c) for i, c in enumerate(("#d9476a", "#f0e4e0", "#b32a63"))}
    return M | G.modeles(fin)


def tables():
    """Centres des tables : trois colonnes de chaque côté, en quinconce, là où le plan est libre."""
    r, T = random.Random(4), []
    for c, l in enumerate(COLONNES):
        for s in (-1, 1):
            if s < 0 and c == 2:
                continue
            for i in range(8):
                d = 5.9 + i * 3.85 + (1.95 if c == 1 else 0) + r.uniform(-0.12, 0.12)
                if d > 31 or (s < 0 and c == 1 and d < 7) or any(C.lu(C.BATI, *C.place(d + a, s * l + b)) and not _faux(d + a, s * l + b) for a in (-1.8, 0, 1.8) for b in (-1.8, 0, 1.8)):
                    continue
                T.append((d, s * l + r.uniform(-0.1, 0.1)))
    return T + [(-1.9, -11.0), (-5.2, -14.0), (-9.3, -11.2)]  # le coin à gauche de la maison


def _faux(d, l):
    """Dans l'un des deux petits blocs retirés (encore dessinés dans la carte des bâtiments)."""
    return 4 < d < 24 and 2 < l < 18


def lieux():
    """(modèle, d, l, hauteur au-dessus du dallage, angle depuis l'axe de l'allée, taille)."""
    r, L = random.Random(11), []
    met = lambda m, d, l, h=0.0, a=0.0, k=1.0: L.append((m, d, l, h, a, k))
    for n, (d, l) in enumerate(tables()):
        a0 = r.uniform(-0.2, 0.2)
        met(f"table{n % 3}", d, l, 0, a0 + math.pi / 2 * (n % 2))
        pres = abs(l) < 5 and d < 16
        for i in range(8):
            t = (i + 0.5) * math.pi / 4 + a0
            face = math.cos(t) < -0.35  # assis de l'autre côté : il regarderait la caméra
            q = 1.17 + r.uniform(-0.03, 0.07)
            occupe = r.random() < (0.45 if pres and face else 0.9)
            if -1 < d < 9.5 and math.cos(t) < 0.3:  # devant la porte, on arrive tout près : seulement des convives de dos
                occupe = False
            x, y = d + math.cos(t) * q, l + math.sin(t) * q
            met("chaise", x, y, 0, t + math.pi + r.uniform(-0.12, 0.12))
            if occupe:
                k = r.randrange(6)
                if pres and face:
                    k = r.choice((1, 2, 4, 5))  # tête tournée vers son voisin
                met(("assise" if r.random() < 0.55 else "assis") + str(k), x, y, 0, t + math.pi + r.uniform(-0.1, 0.1), r.uniform(0.96, 1.04))
    debout = lambda m, d, l, a: met(m, d, l, 0, a, r.uniform(0.96, 1.04))
    for m, d, l, a in (("serveur0", 8.5, 5.95, 2.6), ("serveur1", 14.6, -6.0, 3.3), ("serveur0", 20.6, 6.0, 0.4), ("serveur1", 25.0, -6.1, 3.0), ("serveur0", 17.2, 10.3, 1.7)):
        debout(m, d, l, a)
    groupes = ((10.4, -11.2, 3), (19.0, -11.4, 4), (27.5, -11.0, 3), (31.2, 4.4, 3), (31.4, -4.0, 3), (1.4, 12.5, 3), (29.0, 14.2, 2))
    noms = [f"dame{i}" for i in range(4)] + [f"homme{i}" for i in range(4)]
    for d, l, n in groupes:  # petits cercles de gens qui parlent
        t0 = r.uniform(0, 6.28)
        for i in range(n):
            t = t0 + i * 6.283 / n
            debout(r.choice(noms), d + math.cos(t) * 0.62, l + math.sin(t) * 0.62, t + math.pi + r.uniform(-0.3, 0.3))
    # près des marches : ils regardent la maison, on les voit de dos
    for m, d, l, a in (("dame2", 2.5, -5.3, 3.3), ("homme2", 2.4, -4.6, 3.0), ("homme3", 2.6, 5.1, 3.25), ("dame2", 2.5, 5.8, 2.95), ("homme0", 3.4, 9.5, 3.4), ("dame0", 3.2, 10.2, 2.8), ("dame1", -3.2, -8.6, 2.6), ("homme1", -3.6, -9.3, 1.9)):
        debout(m, d, l, a)
    for m, d, l, a in (("fillette0", 3.6, -2.5, 3.3), ("garcon0", 4.1, -3.1, 2.9), ("fillette1", 12.6, 2.2, 3.4), ("fillette0", 21.0, -6.3, 1.0), ("garcon0", 21.8, -5.7, 3.9), ("garcon0", 6.2, 10.4, 2.0), ("fillette1", 6.9, 10.9, 4.0), ("fillette1", 28.6, 6.1, 3.0)):
        met(m, d, l, 0, a)
    met("the", 4.6, -9.6, 0, 0.0)
    for m, x, y, a in (("assis3", -1.45, -0.9, 0.0), ("assise3", -1.45, 0.4, 0.1), ("assis4", 0.2, 2.1, -1.5708), ("assise0", 1.1, 2.1, -1.7)):
        met(m, 4.6 + x, -9.6 + y, -0.1, a)
    met("buffet", 1.5, 8.6, 0, 0.0)
    met("charrette", 1.2, -14.0, 0, 0.5)
    for i, (d, l) in enumerate(((1.0, -2.75), (1.0, 2.75), (0.8, -4.9), (0.8, 4.9), (0.9, 6.3), (4.0, -6.6), (8.6, -12.2), (16.0, -12.4), (24.0, -12.3), (31.6, -2.3), (31.6, 2.3), (0.9, 11.2), (6.5, 14.4), (17.5, 14.5), (28.0, 14.6), (-1.2, -7.9), (-11.4, -8.4), (-11.6, -15.6), (4.6, -15.8))):
        met(f"laurier{i % 3}", d, l, 0, i * 1.3, 1.25 if i > 1 else 1.1)
    for i in range(5):  # devant le grand mur nu de droite
        met("tenture", 4.4 + i * 5.75, 15.1, 0, math.pi / 2)
    for i in range(9):  # lanternes au sol, le long du tapis
        for s in (-1, 1):
            met("lanterne", 2.6 + i * 3.4, s * 1.55, 0, i * 0.5)
    for d, l in MATS:
        met("mat", d, l)
    for d0, l0, z0, d1, l1, z1, _ in guirlandes():
        if abs(l0 - l1) > 9 and d0 == d1:  # de chaque côté de l'allée : au milieu, elles cachaient la porte
            for s in (-1, 1):
                met("suspension", d0, s * 3.3, z0 - fleche(d0, l0, d1, l1) * (1 - (3.3 / 6.05) ** 2) - 0.6)
    return L


def fleche(d0, l0, d1, l1):
    return 0.055 * math.hypot(d1 - d0, l1 - l0) + 0.15


def guirlandes():
    """Fils d'ampoules : (d, l, hauteur) des deux bouts, et numéro."""
    G_, h = [], 6.35
    par = sorted({d for d, l in MATS if abs(l) < 7})
    for a in par:
        if a == 12.5:  # la caméra passe juste dessous
            continue
        G_.append((a, -6.05, h, a, 6.05, h))
    for a, b in zip(par, par[1:]):
        for s in (-1, 1):
            G_ += [(a, s * 6.05, h, b, s * 6.05, h), (a, s * 6.05, h, (a + b) / 2, -s * 6.05 * 0, h - 0.9)]
    for d in (1.6, 12.5, 23.4):  # vers les façades et les mâts de droite
        G_ += [(d, 6.05, h, d, 14.3, h), (d, -6.05, h, d + 0.8, -13.2, h + 0.9)][: 1 if d == 1.6 else 2]
    G_ += [(1.6, -6.05, h, 1.6, -14.6, h), (1.6, -14.6, h, -6.5, -16.4, h), (1.6, -14.6, h, -6.5, -8.6, h), (-6.5, -8.6, h, -6.5, -16.4, h)]
    G_ += [(1.6, 14.3, h, 12.5, 14.3, h), (12.5, 14.3, h, 23.4, 14.3, h)]
    G_ = [g for g in G_ if g[4] != 0.0]
    return [(*g, i) for i, g in enumerate(G_)]


def ampoules(pas=0.52):
    """(d, l, hauteur, numéro du fil) de chaque ampoule."""
    A = []
    for d0, l0, z0, d1, l1, z1, k in guirlandes():
        L, f = math.hypot(d1 - d0, l1 - l0), fleche(d0, l0, d1, l1)
        n = int(L / pas)
        A += [(d0 + (d1 - d0) * t, l0 + (l1 - l0) * t, z0 + (z1 - z0) * t - f * 4 * t * (1 - t) - 0.09, k) for t in ((i + 0.5) / n for i in range(n))]
    return A


def monde(d, l, h=0.0, a=0.0):
    x, y = C.place(d, l)
    return x, y, SOL + h, a + math.radians(C.PORTE["cap"])


if __name__ == "__main__":
    L = lieux()
    gens = sum(m[:3] in ("ass", "dam", "hom", "ser", "fil", "gar") for m, *_ in L)
    print(len(tables()), "tables,", gens, "personnes,", len(L), "objets,", len(ampoules()), "ampoules,", len(guirlandes()), "fils")
