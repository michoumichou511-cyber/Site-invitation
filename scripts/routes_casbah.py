"""Rues carrossables d'Alger autour de la Casbah, pour la ville 3D de l'accueil.

    python scripts/routes_casbah.py <map.json>

<map.json> : export OpenStreetMap (© les contributeurs d'OpenStreetMap, ODbL) de la même zone que ville.json.
Écrit public/casbah/routes.json :
  r : rues   [classe, points x,z en décimètres, demi-largeur en décimètres à chaque point]
  t : trajets des voitures, d'un bord du plateau à l'autre  [deux sens ?, points x,z en décimètres]
"""
import json
import math
import sys
from collections import defaultdict

LA, LO, R = 36.7850, 3.0605, 345.0  # même origine que ville.json
KX, KZ = 111320 * math.cos(math.radians(LA)), 110950
LARGE = {"primary": 7.6, "secondary": 8, "tertiary": 7, "residential": 5.4, "living_street": 4.6}
RANG = {"primary": 0, "secondary": 0, "tertiary": 1, "residential": 2, "living_street": 3}
ville = json.load(open("public/casbah/ville.json", encoding="utf8"))
carte = json.load(open(sys.argv[1], encoding="utf8"))["elements"]
noeuds = {e["id"]: ((e["lon"] - LO) * KX, -(e["lat"] - LA) * KZ) for e in carte if e["type"] == "node"}
murs = []
for _, _, p, _ in ville["b"]:
    q = [(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)]
    murs += list(zip(q, q[1:] + q[:1]))


def alt(x, z):
    n, r = ville["n"], ville["r"]
    pas = 2 * r / (n - 1)
    u, v = (min(n - 1.001, max(0, (c + r) / pas)) for c in (x, z))
    i, j = int(u), int(v)
    h = lambda p, q: ville["h"][q * n + p] / 10
    a, b = u - i, v - j
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b


def ecart(p, a, b):
    ax, az = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((p[0] - a[0]) * ax + (p[1] - a[1]) * az) / (ax * ax + az * az or 1)))
    return math.hypot(p[0] - a[0] - ax * t, p[1] - a[1] - az * t)


def decoupe(L, pas):
    """Un point tous les « pas » mètres, virages arrondis (deux passages de Chaikin)."""
    for _ in range(2):
        S = [L[0]]
        for a, b in zip(L, L[1:]):
            S += [(a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25), (a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75)]
        L = S + [L[-1]]
    s, sortie, reste = 0, [L[0]], pas
    for a, b in zip(L, L[1:]):
        d, f = math.dist(a, b), 0
        while d - f >= reste:
            f += reste
            sortie.append((a[0] + (b[0] - a[0]) * f / d, a[1] + (b[1] - a[1]) * f / d))
            reste = pas
        reste -= d - f
    if math.dist(sortie[-1], L[-1]) > pas * 0.3:
        sortie.append(L[-1])
    return sortie


voies = []
for e in carte:
    t = e.get("tags", {})
    c = t.get("highway", "").replace("_link", "")
    if e["type"] != "way" or c not in LARGE or t.get("tunnel") == "yes":
        continue
    # au ras de l'eau, le sol 3D est peint en mer : pas de route posée dessus
    n = [q for q in e["nodes"] if q in noeuds]
    suite, garde = [], []
    for q in n + [None]:
        ok = q and math.hypot(*noeuds[q]) < R + 90 and alt(*noeuds[q]) > 2.4
        if ok:
            suite.append(q)
        elif len(suite) > 1:
            garde.append(suite)
            suite = []
        else:
            suite = []
    for s in garde:
        voies.append((c, s, t.get("oneway") == "yes"))

rues = []
for c, s, _ in voies:
    L = [p for p in decoupe([noeuds[q] for q in s], 3) if math.hypot(*p) < R]
    if len(L) < 2:
        continue
    larg = []
    for p in L:
        pres = min(ecart(p, a, b) for a, b in murs if abs(a[0] - p[0]) < 40 and abs(a[1] - p[1]) < 40) if any(
            abs(a[0] - p[0]) < 40 and abs(a[1] - p[1]) < 40 for a, _ in murs) else 99
        larg.append(max(1.2, min(LARGE[c] / 2, pres - 0.35)))
    larg = [min(larg[max(0, i - 2) : i + 3]) for i in range(len(larg))]
    larg = [sum(larg[max(0, i - 2) : i + 3]) / len(larg[max(0, i - 2) : i + 3]) for i in range(len(larg))]
    rues.append([RANG[c], [round(v * 10) for p in L for v in p], [round(v * 10) for v in larg]])

# Trajets : on entre par le bord du plateau et on va tout droit autant que possible.
sorties = defaultdict(list)
for c, s, sens in voies:
    for a, b in zip(s, s[1:]):
        sorties[a].append((b, RANG[c], sens))
        if not sens:
            sorties[b].append((a, RANG[c], sens))
arrivees = {b for a in sorties for b, _, _ in sorties[a]}
bord = [a for a in sorties if math.hypot(*noeuds[a]) > 300 or a not in arrivees]
trajets = []
for d in bord:
    for b, rang, sens in sorties[d]:
        if rang > 2:
            continue
        chemin, vus, double = [d, b], {d, b}, [not sens]
        while True:
            a, p = chemin[-2], chemin[-1]
            va = math.atan2(noeuds[p][1] - noeuds[a][1], noeuds[p][0] - noeuds[a][0])
            choix = []
            for q, r2, s2 in sorties[p]:
                if q in vus:
                    continue
                vb = math.atan2(noeuds[q][1] - noeuds[p][1], noeuds[q][0] - noeuds[p][0])
                virage = abs((vb - va + math.pi) % (2 * math.pi) - math.pi)
                choix.append((virage + 0.35 * abs(r2 - rang), q, r2, s2))
            if not choix or min(choix)[0] > 2.2:
                break
            _, q, rang, s2 = min(choix)
            chemin.append(q)
            vus.add(q)
            double.append(not s2)
        L = [p for p in decoupe([noeuds[q] for q in chemin], 4) if math.hypot(*p) < R - 2]
        lg = sum(math.dist(a, b) for a, b in zip(L, L[1:]))
        if lg > 260:
            trajets.append((lg, sum(double) > len(double) / 2, L))
# trajets presque identiques : on garde le plus long
trajets.sort(key=lambda t: -t[0])
gardes = []
for lg, double, L in trajets:
    neufs = sum(all(math.dist(p, q) > 3 or 0 for _, _, G in gardes for q in G) for p in L[::4]) / len(L[::4])
    if neufs > 0.3:
        gardes.append((lg, double, L))
json.dump(
    {"r": rues, "t": [[int(d), [round(v * 10) for p in L for v in p]] for _, d, L in gardes]},
    open("public/casbah/routes.json", "w"),
    separators=(",", ":"),
)
print(len(rues), "rues,", len(gardes), "trajets :", [round(g[0]) for g in gardes])
