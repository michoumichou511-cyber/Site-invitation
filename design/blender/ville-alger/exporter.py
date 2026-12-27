"""Écrit la forme légère de la ville pour le site :  python exporter.py   →  public/alger/ville.bin.gz, sol.webp, ville.json, routes.json"""
import gzip
import json
import math
import os
from collections import defaultdict

import numpy as np
from PIL import Image

import cotes as C

SORTIE = os.path.join(C.ICI, "..", "..", "..", "public", "alger")
hexa = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
AUTO = {"trunk": (0, 13), "primary": (0, 11), "secondary": (0, 10), "tertiary": (1, 8), "residential": (2, 6.2), "living_street": (3, 5)}


def carte_ombre(B, T):
    """Hauteurs au mètre, puis soleil rasant : l'ombre portée des immeubles et des arbres est peinte dans le sol."""
    from PIL import ImageDraw
    n = 1040
    g = np.arange(n) + 0.5
    k = (len(C.Z) - 1) / 2
    ix, iy = (g - C.R) / C.PAS + k, (C.R - g) / C.PAS + k
    from scipy.ndimage import map_coordinates, gaussian_filter
    sol = np.maximum(1.7, map_coordinates(C.Z, np.meshgrid(iy, ix, indexing="ij"), order=1))
    haut = Image.fromarray(sol.astype("float32"))
    d = ImageDraw.Draw(haut)
    for b in B:
        d.polygon([(x + C.R, C.R - y) for x, y in b["p"]], fill=b["top"])
    for x, y, zz, genre, v, t, a in T:
        if genre != 2:
            r = (1.9 if genre else 2.3) * t
            d.ellipse((x + C.R - r, C.R - y - r, x + C.R + r, C.R - y + r), fill=zz + (8.5 if genre else 6.2) * t)
    haut = np.asarray(haut)
    az, el = map(math.radians, C.SOLEIL)
    ux, uy, pente = math.sin(az), -math.cos(az), math.tan(el)
    yy, xx = np.mgrid[:n, :n].astype("float32")
    ombre = np.zeros((n, n), "float32")
    for s in np.arange(1.5, 130, 1.0):
        q = map_coordinates(haut, [yy + uy * s, xx + ux * s], order=1, mode="nearest")
        ombre = np.maximum(ombre, np.clip((q - s * pente - sol) / 0.8, 0, 1))
    occl = np.clip((gaussian_filter(haut - sol, 7)) / 14, 0, 1)
    return gaussian_filter(ombre, 0.6), occl


def sol(B, T):
    n = 2048
    grand = lambda q: np.asarray(Image.fromarray(q.astype("float32")).resize((n, n), Image.BICUBIC))
    ombre, occl = map(grand, carte_ombre(B, T))
    Image.MAX_IMAGE_PIXELS = None
    s = np.asarray(Image.open(os.path.join(C.SOL, "alger2_sol.png")).convert("RGB").resize((n, n), Image.LANCZOS)).astype("float32") / 255
    # sous les bâtiments, rien ne se voit : couleur unie, fichier plus léger
    bati = np.asarray(Image.fromarray(C.BATI.astype("uint8") * 255).resize((n, n))) > 250
    from scipy.ndimage import binary_erosion
    s[binary_erosion(bati, iterations=5)] = (0.5, 0.48, 0.45)
    px = lambda d, l: ((C.place(d, l)[0] + C.R) * n / 1040, (C.R - C.place(d, l)[1]) * n / 1040)
    from PIL import ImageDraw
    d0, d1, l0, l1 = C.PLACETTE
    place = Image.new("L", (n, n))
    ImageDraw.Draw(place).polygon([px(0.3, l0), px(d1, l0), px(d1, l1), px(0.3, l1)], fill=255)
    a0, a1, b0, b1 = C.COIN
    ImageDraw.Draw(place).polygon([px(a0, b0), px(a1, b0), px(a1, b1), px(a0, b1)], fill=255)
    s[np.asarray(place) > 0] = (0.60, 0.545, 0.47)  # terrasse dallée du dîner, sous la photo de la porte
    ImageDraw.Draw(place).polygon([px(1.2, -1.25), px(34, -1.25), px(34, 1.25), px(1.2, 1.25)], fill=99)
    s[np.asarray(place) == 99] = (0.42, 0.075, 0.09)  # tapis de l'allée
    chaud, froid = np.array((1.36, 1.17, 0.90)), np.array((0.50, 0.56, 0.69))
    p = np.asarray(place) > 0  # la terrasse n'a plus les ombres des deux petits blocs retirés
    ombre, occl = np.where(p, 0.55, ombre), np.where(p, 0.1, occl)
    lum = froid * (1 - 0.45 * occl[..., None]) + (chaud - froid) * (1 - ombre[..., None])
    s = np.clip(s * lum, 0, 1)
    a = np.asarray(Image.fromarray(np.where(C.MER, 0, 255).astype("uint8")).resize((n, n), Image.BILINEAR))
    Image.fromarray(np.dstack([(s * 255).astype("uint8"), a])).save(os.path.join(SORTIE, "sol.webp"), quality=40, alpha_quality=70, method=6)


def zigzag(a):
    a = np.asarray(a, "int32")
    return np.where(a < 0, -2 * a - 1, 2 * a).astype("uint16")


def decoupe(P, pas):
    for _ in range(2):
        S = [P[0]]
        for a, b in zip(P, P[1:]):
            S += [(a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25), (a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75)]
        P = S + [P[-1]]
    reste, S = pas, [P[0]]
    for a, b in zip(P, P[1:]):
        D, f = math.dist(a, b), 0
        while D - f >= reste:
            f += reste
            S.append((a[0] + (b[0] - a[0]) * f / D, a[1] + (b[1] - a[1]) * f / D))
            reste = pas
        reste -= D - f
    return S


def routes():
    """Trajets des voitures : tout droit autant que possible, d'un bord à l'autre. z du site = -y du plan."""
    cle = lambda q: (round(q[0], 1), round(q[1], 1))
    suite, noeud = defaultdict(list), {}
    for g, p, t in C.E:
        c = t.get("highway", "").replace("_link", "")
        if g != "rue" or c not in AUTO:
            continue
        for a, b in zip(p, p[1:]):
            ka, kb = cle(a), cle(b)
            noeud[ka], noeud[kb] = a, b
            suite[ka].append((kb, AUTO[c][0], AUTO[c][1]))
            suite[kb].append((ka, AUTO[c][0], AUTO[c][1]))
    dedans = lambda q: max(abs(q[0]), abs(q[1])) < C.R - 4 and not C.lu(C.MER, *q)
    bouts = [a for a in suite if len(suite[a]) == 1 or max(abs(a[0]), abs(a[1])) > C.R - 40]
    T = []
    for d in bouts:
        for b, rang, l in suite[d]:
            if rang > 2:
                continue
            ch, vus, larg = [d, b], {d, b}, [l]
            while True:
                a, p = noeud[ch[-2]], noeud[ch[-1]]
                va = math.atan2(p[1] - a[1], p[0] - a[0])
                choix = []
                for q, r2, l2 in suite[ch[-1]]:
                    if q not in vus:
                        w = math.atan2(noeud[q][1] - p[1], noeud[q][0] - p[0])
                        choix.append((abs((w - va + math.pi) % (2 * math.pi) - math.pi) + 0.35 * abs(r2 - rang), q, r2, l2))
                if not choix or min(choix)[0] > 1.6:
                    break
                _, q, rang, l2 = min(choix)
                ch.append(q)
                vus.add(q)
                larg.append(l2)
            P = [q for q in decoupe([noeud[q] for q in ch], 4)]
            # on garde le plus long morceau continu dans le carré
            m, cour = [], []
            for q in P + [None]:
                if q and dedans(q):
                    cour.append(q)
                else:
                    m, cour = max(m, cour, key=len), []
            if len(m) > 55:
                T.append((len(m) * 4, sum(larg) / len(larg) >= 9, m))
    T.sort(key=lambda t: -t[0])
    G = []
    for lg, dbl, P in T:
        neuf = sum(all(math.dist(p, q) > 3 for _, _, O in G for q in O) for p in P[::4]) / len(P[::4])
        if neuf > 0.3:
            G.append((lg, dbl, P))
    print(len(G), "trajets :", [g[0] for g in G])
    return G


def main():
    os.makedirs(SORTIE, exist_ok=True)
    B = C.batiments()
    T = C.arbres(B)
    json.dump(T, open(os.path.join(C.SOL, "plantes.json"), "w"))  # Blender n'a pas de quoi lire les images peintes
    A = C.alentours()
    g, H = C.lointain()
    print(len(B), "bâtiments,", len(T), "plantes,", len(A), "immeubles autour")
    n = 265 - 4  # le relief dépasse un peu : on garde -520 → 520
    zc = np.maximum(1.7, C.Z[2:-2, 2:-2])
    q = np.round(zc * 10).astype("int32")
    delta = np.diff(q, axis=1, prepend=np.concatenate([[[0]], q[:-1, :1]])) 
    blocs = {"relief": zigzag(delta), "loin": zigzag(np.diff(np.round(H * 10).astype("int32").ravel(), prepend=0))}
    tete, xy = [], []
    for b in B:
        cote = 1 if b["mosquee"] else 2 if b["grand"] else 3 if b["petit"] else 4 if b["tuiles"] else 0
        tete += [len(b["p"]), cote | b["mur"] << 3 | b["toit"] << 6, round(b["bas"] * 10) + 100, round(b["top"] * 10), round(b["ton"] * 100)]
        p = np.round(np.array(b["p"]) * 10).astype(int)
        xy += p[0].tolist() + np.diff(p, axis=0).ravel().tolist()
    blocs["bati"], blocs["contours"] = np.array(tete, "uint16"), zigzag(xy)
    blocs["plantes"] = np.array([(round((x + 1200) * 20), round((y + 1200) * 20), round(zz * 10), k << 3 | v, round(t * 100), round((a % 6.2832) * 100)) for x, y, zz, k, v, t, a in T], "uint16").T.ravel()
    blocs["autour"] = np.array([(round(x * 5) + 32768, round(y * 5) + 32768, round((a % 6.2832) * 1000), round(l * 10), round(p * 10), round(b * 10) + 200, round(t * 10), round(s * 1000)) for x, y, a, l, p, b, t, s in A], "uint16").T.ravel()
    O = C.objets(B)
    json.dump(dict(objets=O, lampadaires=C.lampadaires()), open(os.path.join(C.SOL, "objets.json"), "w"))
    print(len(O), "objets :", {g: sum(o[3] == g for o in O) for g in range(11)})
    blocs["objets"] = np.array([(round((x + 600) * 20), round((y + 600) * 20), round(zz * 10), g << 4 | v, round((a % 6.2832) * 100)) for x, y, zz, g, v, a in O], "uint16").T.ravel()
    lampes = [(x, y, C.z(x, y), a) for x, y, a in C.lampadaires()] + [(x, y, C.z(x, y), -1) for x, y, a in C.VIE["lanterne"]]
    blocs["lampes"] = np.array([(round((x + 600) * 20), round((y + 600) * 20), round(zz * 10), 65535 if a == -1 else round((a % 6.2832) * 1000)) for x, y, zz, a in lampes], "uint16").T.ravel()
    qu = []
    for genre, p, _ in C.E:
        if genre in ("cote", "jetee"):
            p = [tuple(q) for q in p]
            traces = [p + p[:1]] if genre == "jetee" and len(p) > 2 and math.dist(p[0], p[-1]) < 40 else [p]
            if genre == "jetee" and len(traces[0]) == len(p):  # jetée étroite : ses deux bords
                traces = []
                for s in (-3.5, 3.5):
                    t = []
                    for i, c in enumerate(p):
                        m, w = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]
                        D = math.dist(m, w) or 1
                        t.append((c[0] - (w[1] - m[1]) / D * s, c[1] + (w[0] - m[0]) / D * s))
                    traces.append(t)
            for t in traces:
                t = [q for q in t if max(abs(q[0]), abs(q[1])) < 900]
                qu += [len(t)] + [round(v * 10) + 32768 for q in t for v in q]
    blocs["quais"] = np.array(qu, "uint16")
    index, corps, o = {}, b"", 0
    for nom, a in blocs.items():
        index[nom] = [o, len(a.ravel())]
        # octets bas puis octets hauts : bien mieux compressé
        u = a.ravel().astype("<u2")
        corps += (u & 255).astype("u1").tobytes() + (u >> 8).astype("u1").tobytes()
        o += len(u) * 2
    with open(os.path.join(SORTIE, "ville.bin.gz"), "wb") as f:
        f.write(gzip.compress(corps, 9, mtime=0))
    R = routes()
    f = lambda P: [v for x, y in P for v in (round(x * 10), round(-y * 10))]
    meta = dict(n=n, r=C.R, blocs=index, loin=[len(g), C.L], murs=C.MURS, toits=C.TOITS, soleil=C.SOLEIL,
                routes=[[int(d), f(P)] for _, d, P in R], trajet=[[t, *(round(v, 2) for v in (p[0], p[2], -p[1], c[0], c[2], -c[1]))] for t, p, c in C.TRAJET])
    meta["porte"] = dict(p=[C.PORTE["x"], round(C.seuil(), 2), -C.PORTE["y"]], cap=C.PORTE["cap"], l=C.PORTE["l"], h=C.PORTE["h"])
    json.dump(meta, open(os.path.join(SORTIE, "ville.json"), "w"), separators=(",", ":"))
    sol(B, T)
    for k in sorted(os.listdir(SORTIE)):
        print(f"  {k}: {os.path.getsize(os.path.join(SORTIE, k)) / 1024:.0f} Ko")


main()
