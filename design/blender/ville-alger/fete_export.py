"""Le dîner de mariage pour le site : formes légères et places.  python fete_export.py  →  public/alger/fete.bin.gz
Fichier : longueur de l'en-tête (4 octets), en-tête JSON, puis les blocs d'entiers 16 bits (octets bas, puis octets hauts)."""
import gzip
import json
import os
import struct

import numpy as np

import cotes as C
import fete

SORTIE = os.path.join(C.ICI, "..", "..", "..", "public", "alger", "fete.bin.gz")


def main():
    M, lieux = fete.modeles(False), sorted(fete.lieux(), key=lambda q: -q[1])
    couleurs, S, I, tete = [], [], [], []
    for nom, f in M.items():
        T = [fete.monde(d, l, h, a) + (k,) for m, d, l, h, a, k in lieux if m == nom]
        if not T:
            continue
        vus, sommets, faces = {}, [], []
        for q, c in zip(f.F, f.C):
            if c not in couleurs:
                couleurs.append(c)
            c = couleurs.index(c)
            o = []
            for i in q:
                cle = (*(round((v + 3) * 6000) for v in f.V[i]), c)
                if cle not in vus:
                    vus[cle] = len(sommets)
                    sommets.append(cle)
                o.append(vus[cle])
            faces += [t for i in range(1, len(o) - 1) if len({*(t := (o[0], o[i], o[i + 1]))}) == 3]
        S.append(np.array(sommets).T)
        S.append(np.array(faces).T)
        I.append(np.array([(round((x + 600) * 50), round((y + 600) * 50), round(z * 500), round(a % 6.2832 * 1000), round(k * 1000)) for x, y, z, a, k in T]).T)
        tete.append([len(sommets), len(faces), len(T)])
    A = np.array([(round((x + 600) * 50), round((y + 600) * 50), round(z * 500), k) for d, l, h, k in fete.ampoules() for x, y, z, _ in [fete.monde(d, l, h)]]).T
    chaud = np.array([(round((x + 600) * 50), round((y + 600) * 50), round(z * 500)) for d, l in fete.tables() for x, y, z, _ in [fete.monde(d, l, 0.92)]]).T
    feux = np.array([(round((x + 600) * 50), round((y + 600) * 50), round(z * 500)) for m, d, l, h, a, k in lieux if m in ("lanterne", "suspension") for x, y, z, _ in [fete.monde(d, l, h + 0.2)]]).T
    fils = np.array([(round((x + 600) * 50), round((y + 600) * 50), round(z * 500)) for d0, l0, z0, d1, l1, z1, _ in fete.guirlandes() for t in np.linspace(0, 1, 17)
                     for x, y, z, _ in [fete.monde(d0 + (d1 - d0) * t, l0 + (l1 - l0) * t, z0 + (z1 - z0) * t - fete.fleche(d0, l0, d1, l1) * 4 * t * (1 - t))]]).T
    blocs = [b.ravel() for b in (*S, *I, A, chaud, feux, fils)]
    u = np.concatenate(blocs)
    assert u.min() >= 0 and u.max() < 65536, (u.min(), u.max())
    u = u.astype("<u2")
    t = json.dumps(dict(couleurs=couleurs, modeles=tete, ampoules=A.shape[1], chaud=chaud.shape[1], feux=feux.shape[1], fils=fils.shape[1]), separators=(",", ":")).encode()
    b = gzip.compress(struct.pack("<I", len(t)) + t + (u & 255).astype("u1").tobytes() + (u >> 8).astype("u1").tobytes(), 9, mtime=0)
    open(SORTIE, "wb").write(b)
    tri = sum(f * n for _, f, n in tete)
    print(f"{len(tete)} modèles, {sum(n for *_, n in tete)} exemplaires, {tri} triangles, {len(b) / 1024:.0f} Ko")


main()
