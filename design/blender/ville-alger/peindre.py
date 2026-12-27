"""Alger la Blanche : repeint le sol nu du plan.  python peindre.py  →  D:/louloua-ville-tmp/sol/alger2_{sol,masque,matiere}.png
Le plan ne dit rien de ces terrains : allées et dalles claires, jardins bordés de haies, parkings marqués,
un peu de terre brune. C'est RECONSTITUÉ ; les rues, les places, les parkings et les bâtiments peints restent ceux du plan."""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

import cotes as C

TMP = os.environ.get("VILLE_TMP", "D:/louloua-ville-tmp/sol")
ouvre = lambda n: np.asarray(Image.open(os.path.join(C.ICI, f"alger_{n}.png")).convert("RGB"))


def main():
    os.makedirs(TMP, exist_ok=True)
    Image.MAX_IMAGE_PIXELS = None
    S, M, T = ouvre("sol").astype("float32"), ouvre("masque").copy(), ouvre("matiere").copy()
    N = len(S)
    K = N / (2 * C.R)
    g = np.random.default_rng(12)

    def bruit(maille):  # taches régulières de cette taille (m), entre 0 et 1
        q = maille * K
        n = int(N / q) + 4
        a = nd.zoom(g.random((n, n)).astype("float32"), q, order=1)[:N, :N]
        return a
    r, v, b = S[..., 0], S[..., 1], S[..., 2]
    route = (T[..., 2] > 90) | (M[..., 2] > 60)
    eau = M[..., 0] > 90
    vert = (M[..., 1] > 90) & ~route & ~eau
    # tout ce qui est encore couleur de sable, même hors du calque « terre »
    sable = ((T[..., 0] > 90) | ((r > 135) & (r - b > 34) & (r - v < 70))) & ~route & ~eau & ~vert
    bati = np.asarray(Image.fromarray(C.BATI.astype("uint8") * 255).resize((N, N), Image.NEAREST)) > 0
    pas = 4
    dm = nd.distance_transform_edt(~bati[::pas, ::pas]).astype("float32") * pas / K
    dr = nd.distance_transform_edt(~route[::pas, ::pas]).astype("float32") * pas / K
    grand = lambda a: nd.zoom(a, pas, order=1)[:N, :N]
    dm, dr = grand(dm), grand(dr)
    # parcelles de tailles inégales, aux bords arrondis, séparées par des allées dallées
    m = N // pas
    ang = 0.30
    yy, xx = np.mgrid[:m, :m].astype("float32") * pas / K
    pts = np.array([(i * 25 + g.uniform(-11, 11), j * 21 + g.uniform(-9, 9)) for i in range(-1, 44) for j in range(-1, 52)])
    dist, qui = cKDTree(pts).query(np.stack([xx, yy], -1).reshape(-1, 2), k=2)
    ecart, qui = (dist[:, 1] - dist[:, 0]).reshape(m, m).astype("float32"), qui[:, 0].reshape(m, m)
    tir = g.random(len(pts))[qui]
    mer = np.asarray(Image.fromarray(C.MER.astype("uint8") * 255).resize((m, m), Image.NEAREST)) > 0
    large_ = nd.distance_transform_edt(~mer).astype("float32") * pas / K  # distance à l'eau
    prom = large_ < 36  # promenade du bord de mer : dalles, une longue bande plantée, palmiers alignés (cotes.promenade)
    plus_pres = np.minimum(dm[::pas, ::pas], dr[::pas, ::pas])[:m, :m]
    dedans = (ecart > 3.2) & (plus_pres > 2.4) & ~prom
    genre = np.where(large_ < 120, np.where(tir < 0.30, 1, np.where(tir < 0.72, 3, 0)), np.where(tir < 0.60, 1, np.where(tir < 0.67, 2, np.where(tir < 0.80, 3, 0)))) * dedans
    long_ = xx * np.sin(ang) - yy * np.cos(ang)  # le long du rivage, à peu près
    bande = prom & (np.abs(large_ - 17) < 1.5) & ((long_ % 27) > 5) & (plus_pres > 2)
    genre = np.where(bande, 1, genre)
    lisse = lambda c: nd.gaussian_filter(nd.zoom(nd.gaussian_filter(c.astype("float32"), 3), pas, order=1)[:N, :N], 1) > 0.5
    jardin, terre, parc = (sable & lisse(genre == i) for i in (1, 2, 3))
    dalle = sable & ~jardin & ~terre & ~parc
    cote_ = grand(large_)
    zone = np.zeros((N, N), "uint8")
    zone[dalle & (cote_ < 130)] = 3
    zone[sable & (cote_ < 38)] = 1
    zone[parc] = 2
    Image.fromarray(zone[int(K / 2)::int(K), int(K / 2)::int(K)][:1040, :1040] if N % 1040 == 0 else np.asarray(Image.fromarray(zone).resize((1040, 1040), Image.NEAREST))).save(os.path.join(TMP, "alger2_zone.png"))
    fin = 0.55 * bruit(1.1) + 0.45 * bruit(0.35)
    large = bruit(9)
    # dalles : pierre claire, joints tous les 1,2 m, plus sombres par rangées
    yy, xx = np.mgrid[:N, :N].astype("float32")
    c = 1.2 * K
    joint = ((xx % c) < 1.1) | ((yy % c) < 1.1)
    teinte = g.uniform(0.90, 1.06, (int(N / c) + 2, int(N / c) + 2)).astype("float32")[(yy // c).astype(int), (xx // c).astype(int)]
    ton = np.array((186, 180, 170), "float32") * (teinte * (0.86 + 0.24 * fin) * np.where(joint, 0.80, 1) * (0.92 + 0.14 * large))[..., None]
    # promenade : bandes sombres en travers tous les 6 m, liseré le long de l'eau
    pr = dalle & (cote_ < 34)
    travers = ((xx * np.sin(ang) - yy * np.cos(ang)) / K) % 6
    ton[pr & (travers < 0.7)] *= (0.66, 0.62, 0.58)
    ton[pr & (np.abs(cote_ - 6.5) < 0.35)] *= (0.62, 0.70, 0.80)
    ton[pr & (np.abs(cote_ - 24) < 0.35)] *= (0.62, 0.70, 0.80)
    ton[pr & (cote_ < 1.6)] *= 1.08
    S[dalle] = ton[dalle]
    herbe = np.array((74, 98, 44), "float32") * (0.62 + 0.72 * fin)[..., None] + np.array((26, 14, -4), "float32") * large[..., None]
    S[jardin] = herbe[jardin]
    brun = np.array((116, 88, 62), "float32") * (0.70 + 0.55 * fin)[..., None]
    S[terre] = brun[terre]
    # parkings : enrobé, places de 2,5 m, voies de 6 m
    xx, yy = xx / K, yy / K
    a, q = xx * np.cos(ang) + yy * np.sin(ang), -xx * np.sin(ang) + yy * np.cos(ang)
    enrobe = np.array((78, 78, 80), "float32") * (0.86 + 0.26 * fin)[..., None]
    enrobe[(((q % 16) < 10) & ((a % 2.5) < 0.14)) | (np.abs((q % 16) - 5) < 0.07)] = (206, 204, 198)
    S[parc] = enrobe[parc]
    # bordure de pierre autour des jardins
    bord = jardin & ~nd.binary_erosion(jardin, iterations=3)
    S[bord] = (198, 192, 180)
    haie = nd.binary_erosion(jardin, iterations=3) & ~nd.binary_erosion(jardin, iterations=int(1.2 * K))
    S[haie] *= 0.62
    del ton, herbe, brun, enrobe, xx, yy, a, q
    for m in (dalle, jardin, terre, parc):
        T[m] = 0
    T[parc, 2] = 255
    T[dalle, 1], T[terre, 0] = 255, 255
    M[jardin, 1] = 255
    M[dalle | terre | parc, 1] = 0
    Image.fromarray(S.clip(0, 255).astype("uint8")).save(os.path.join(TMP, "alger2_sol.png"))
    Image.fromarray(M).save(os.path.join(TMP, "alger2_masque.png"))
    Image.fromarray(T).save(os.path.join(TMP, "alger2_matiere.png"))
    t = sable.sum()
    print(f"sable repeint : {t / N / N:.0%} de la carte → dalles {dalle.sum() / t:.0%}, jardins {jardin.sum() / t:.0%}, terre {terre.sum() / t:.0%}, parkings {parc.sum() / t:.0%}")


if __name__ == "__main__":
    main()
