"""Les convives du dîner (sans Blender) : tenues de fête algériennes et costumes, assis, debout, serveurs, enfants.
Vus de dos, de profil ou à moyenne distance : pas de portrait. Regard vers +x, mètres."""
import math
import random

import numpy as np

from fete_formes import OR, Forme, verre

PEAU = ("#b98a68", "#a87755", "#c99b78", "#d3a983")
CHEVEUX = ("#17100d", "#21150f", "#2d1c13", "#3a2519")
FEMMES = ("karakou", "caftan", "robe", "caftan", "karakou", "robe")
HOMMES = ("costume", "costume", "chemise", "gandoura", "burnous", "costume")
RICHES = ("#5e1020", "#123a4a", "#14463a", "#3a1a4a", "#8a5a1a", "#7a2340", "#1b2a55", "#a06a72", "#c9b28c")
SOMBRES = ("#161b27", "#23262c", "#2a2f3b", "#1a1a1d", "#3a3631")


def jupe(f, P, R, c, k=11, amp=0.06):
    """Tissu qui tombe en plis : anneaux le long de P (vertical ou assis), plis plus marqués vers le bas."""
    n, A = f.n(44, 7), []
    for i, (p, r) in enumerate(zip(P, R)):
        p = np.array(p, float)
        t = np.array(P[min(len(P) - 1, i + 1)], float) - np.array(P[max(0, i - 1)], float)
        t /= np.linalg.norm(t) + 1e-9
        u = np.array((0, 1.0, 0))
        w = np.cross(t, u)
        q = amp * i / (len(P) - 1) if f.fin else 0
        A.append([p + (u * r[0] * math.cos(a) + w * r[1] * math.sin(a)) * (1 + q * (math.cos(k * a) + 0.5 * math.cos((k + 6) * a + i * 0.4))) for a in np.arange(n) * 2 * math.pi / n])
    f.loft(A, c)


def tete(f, x, z, cap, R, femme, coiffe, k=1.0):
    """Tête tournée de « cap » : crâne, mâchoire, nez, oreilles, coiffure ou foulard."""
    g, peau, poil = Forme(f.fin), R.choice(PEAU), R.choice(CHEVEUX)
    if not femme and coiffe == "age":
        poil = "#4d4843"
    g.tube([(-0.012, 0, -0.17), (-0.006, 0, -0.09)], [(0.05, 0.052), (0.047, 0.05)], peau, haut=(1, 0, 0))
    F = [(0.018, -0.118, 0.026, 0.030), (0.016, -0.095, 0.046, 0.060), (0.008, -0.055, 0.062, 0.082), (0.004, -0.01, 0.069, 0.092), (0.0, 0.035, 0.070, 0.094), (-0.004, 0.075, 0.060, 0.080), (-0.006, 0.108, 0.034, 0.046)]
    g.tube([(a, 0, b) for a, b, _, _ in F], [(c, d) for _, _, c, d in F], peau, f.n(18, 6), haut=(1, 0, 0))
    if f.fin:
        g.tube([(0.088, 0, 0.022), (0.102, 0, -0.012), (0.112, 0, -0.03), (0.092, 0, -0.042)], [0.007, 0.010, 0.014, 0.008], peau, 8, haut=(0, 1, 0))
        for s in (-1, 1):
            g.boule(-0.004, s * 0.071, -0.012, 0.022, peau, 8, (0.75, 0.35, 1.25))
            g.boule(0.080, s * 0.029, 0.012, 0.010, "#1c1411", 6, (0.5, 1.3, 0.5))
            g.tube([(0.088, s * 0.014, 0.031), (0.084, s * 0.034, 0.035), (0.070, s * 0.05, 0.029)], [0.004, 0.004, 0.002], poil, 5, haut=(0, 0, 1))
        g.tube([(0.082, -0.022, -0.066), (0.093, 0, -0.064), (0.082, 0.022, -0.066)], [0.004, 0.007, 0.004], "#8f4038" if femme else "#8a5548", 6)
        if not femme and R.random() < 0.6:  # barbe courte
            g.tube([(0.016, 0, -0.124), (0.016, 0, -0.098), (0.004, 0, -0.06), (-0.002, 0, -0.03)], [(0.03, 0.036), (0.05, 0.064), (0.0655, 0.0835), (0.070, 0.07)], poil, 18, haut=(1, 0, 0))
    if coiffe == "foulard":
        c = R.choice(("#b9a58a", "#8f5a5c", "#6d1f30", "#24464f", "#8a6a3a", "#3c3a4a"))
        g.tube([(-0.045, 0, -0.19), (-0.03, 0, -0.13), (-0.022, 0, -0.06), (-0.02, 0, 0.02), (-0.018, 0, 0.08), (-0.012, 0, 0.125)], [(0.15, 0.13), (0.098, 0.105), (0.084, 0.092), (0.086, 0.098), (0.074, 0.088), (0.03, 0.036)], c, f.n(20, 6), haut=(1, 0, 0))
    elif coiffe == "chechia":
        g.tour(-0.008, 0, 0.055, [(0.084, 0), (0.079, 0.07), (0.07, 0.078), (0.005, 0.08)], "#8a1a22", f.n(18, 6))
    else:
        def meche(i, j):
            return poil
        g.tube([(-0.034, 0, -0.075), (-0.03, 0, -0.03), (-0.022, 0, 0.02), (-0.016, 0, 0.07), (-0.012, 0, 0.108), (-0.01, 0, 0.128)], [(0.05, 0.05), (0.071, 0.066), (0.079, 0.082), (0.075, 0.092), (0.052, 0.066), (0.016, 0.022)], meche, f.n(20, 6), haut=(1, 0, 0))
        if femme and coiffe == "chignon":
            g.boule(-0.115, 0, 0.02, 0.052, poil, f.n(14, 5))
            if f.fin:  # peigne et fil de perles
                for i in range(9):
                    t = -1.2 + i * 0.3
                    g.boule(-0.012 + 0.03 * math.cos(t * 2), math.sin(t) * 0.083, 0.062 + 0.05 * math.cos(t), 0.0075, OR, 5)
        elif femme:
            g.tube([(-0.075, 0, 0.05), (-0.11, 0, -0.06), (-0.13, 0, -0.2), (-0.125, 0, -0.34), (-0.115, 0, -0.42)], [(0.06, 0.035), (0.083, 0.045), (0.09, 0.04), (0.075, 0.032), (0.03, 0.014)], poil, f.n(14, 5), haut=(1, 0, 0))
    f.pose(g, x, 0, z, cap, k)


def personne(fin, tenue, seed, assis=True, regard=0.0, plateau=False, k=1.0):
    f, R = Forme(fin), random.Random(seed * 101 + 7)
    femme = tenue in FEMMES or tenue == "fillette"
    c = R.choice(RICHES if femme else SOMBRES)
    haut, bas, trait = c, c, None
    if tenue == "karakou":
        haut, bas, trait = R.choice(("#4a0c1a", "#141c3c", "#10372c", "#241026")), R.choice(("#e4d3ac", "#d9bfa0", "#efe6d2")), OR
    elif tenue == "caftan":
        trait = OR
    elif tenue in ("chemise", "serveur", "garcon"):
        haut, bas = "#efece4", R.choice(SOMBRES)
    elif tenue in ("gandoura", "burnous"):
        haut = bas = R.choice(("#ece6d8", "#dcd0b8", "#f0ece2"))
        trait = "#c2a566"
    elif tenue == "fillette":
        haut = bas = R.choice(("#e7b8bd", "#f1e6da", "#c9d6e6", "#d9a441"))
    zb, ze, zt = (0.55, 0.985, 1.215) if assis else (0.93, 1.40, 1.632)
    x0, x1 = (-0.10, -0.015) if assis else (0.0, 0.0)
    pench = R.uniform(-0.02, 0.05) if assis else 0.0
    m = lambda t, dx=0.0: (x0 + (x1 + pench - x0) * t + dx, 0, zb + (ze - zb) * t)
    larg = 0.93 if femme else 1.08
    T = [(0.165, 0.125), (0.15, 0.11), (0.142, 0.105), (0.165, 0.118), (0.185, 0.105), (0.13, 0.075), (0.052, 0.05)]
    P = [m(0), m(0.22), m(0.42), m(0.70, 0.012), m(0.93), m(1.05), m(1.16)]
    plastron = (lambda i, j: trait if (abs(j - 0.25) < 0.045 or i == 5) else haut) if trait else haut
    if tenue == "costume":
        plastron = lambda i, j: "#f1eee7" if abs(j - 0.25) < 0.028 and i > 3 or i == 5 else haut
    if tenue == "serveur":
        plastron = lambda i, j: "#f1eee7" if i > 4 or (abs(j - 0.25) < 0.05 and i > 2) else "#5a1020"
    f.tube(P, [(a * larg, b * larg) for a, b in T], plastron, f.n(26, 6), haut=(1, 0, 0))
    long_ = femme or tenue in ("gandoura", "burnous")
    if trait and f.fin and tenue != "burnous":  # ceinture brodée
        f.tube([m(0.30), m(0.36), m(0.42)], [(0.152 * larg, 0.114 * larg), (0.153 * larg, 0.115 * larg), (0.149 * larg, 0.112 * larg)], OR, 26, haut=(1, 0, 0), bouts=(False, False))
    if long_ and assis:
        jupe(f, [(-0.12, 0, 0.62), (-0.02, 0, 0.585), (0.2, 0, 0.58), (0.38, 0, 0.55), (0.47, 0, 0.40), (0.49, 0, 0.20), (0.50, 0, 0.03)], [(0.16, 0.10), (0.20, 0.12), (0.205, 0.10), (0.215, 0.095), (0.225, 0.09), (0.24, 0.10), (0.265, 0.12)], (lambda i, j: trait if i == 5 and f.fin else bas) if trait else bas)
    elif long_:
        jupe(f, [(0, 0, 1.08), (0, 0, 0.95), (0, 0, 0.70), (0, 0, 0.40), (0, 0, 0.09), (0, 0, 0.02)], [(0.14, 0.10), (0.175, 0.14), (0.19, 0.16), (0.22, 0.19), (0.255, 0.225), (0.26, 0.23)], (lambda i, j: trait if (i == 4 or abs(j - 0.75) < 0.03) and f.fin else bas) if trait else bas)
    else:
        for s in (-1, 1):
            e = 0.02 if s > 0 else -0.02
            if assis:
                f.tube([(-0.08, s * 0.085, 0.555), (0.16, s * 0.095, 0.565), (0.36, s * 0.105, 0.545), (0.42, s * 0.105, 0.42), (0.40 + e, s * 0.105, 0.25), (0.41 + e, s * 0.105, 0.07)], [(0.085, 0.085), (0.08, 0.078), (0.066, 0.068), (0.06, 0.06), (0.055, 0.058), (0.058, 0.064)], bas, f.n(14, 5), haut=(0, 1, 0))
                px = 0.42 + e
            else:
                q = 0.05 * s
                f.tube([(0, s * 0.085, 0.97), (q * 0.5, s * 0.09, 0.7), (q, s * 0.095, 0.48), (q * 0.9, s * 0.095, 0.25), (q * 0.8, s * 0.10, 0.06)], [(0.092, 0.10), (0.082, 0.09), (0.062, 0.068), (0.054, 0.06), (0.056, 0.066)], bas, f.n(14, 5), haut=(0, 1, 0))
                px = q * 0.8
            f.tube([(px - 0.09, s * 0.10, 0.045), (px, s * 0.10, 0.055), (px + 0.11, s * 0.105, 0.035), (px + 0.17, s * 0.105, 0.025)], [(0.038, 0.04), (0.045, 0.05), (0.045, 0.032), (0.022, 0.018)], "#15100d", f.n(10, 4), haut=(0, 0, 1))
    if tenue == "costume" and f.fin:  # pan de veste
        f.tube([m(0.42), m(0.2), m(0.0), (x0, 0, zb - (0.02 if assis else 0.14))], [(0.158, 0.118), (0.17, 0.13), (0.182, 0.142), (0.186, 0.148)], haut, 26, haut=(1, 0, 0), bouts=(False, False))
    peau = R.choice(PEAU)
    ep, geste = ze - 0.045, R.random()
    for s in (-1, 1):
        y = s * 0.20 * larg
        if plateau and s > 0:
            B = [(0.0, y, ep), (0.02, y + 0.07, ep - 0.24), (0.14, y + 0.08, ep - 0.02), (0.20, y + 0.05, ep + 0.12)]
        elif assis and (geste < 0.35) and s > 0:  # porte le verre ou la cuillère
            B = [(x1 + pench, y, ep), (0.13, y + 0.03, ep - 0.25), (0.27, y - 0.03, ep - 0.13), (0.33, y - 0.07, ep - 0.02)]
        elif assis:
            B = [(x1 + pench, y, ep), (0.12, y + s * 0.045, ep - 0.21), (0.32, y - s * 0.01, 0.80), (0.42, y - s * 0.06, 0.80)]
        elif geste < 0.5 and s > 0:
            B = [(0.0, y, ep), (0.01, y + 0.05, ep - 0.27), (0.20, y - 0.01, ep - 0.24), (0.29, y - 0.05, ep - 0.18)]
        else:
            B = [(0.0, y, ep), (-0.02, y + s * 0.045, ep - 0.28), (0.05, y + s * 0.04, ep - 0.50), (0.08, y + s * 0.03, ep - 0.58)]
        am = 1.35 if tenue in ("caftan", "gandoura", "burnous") else 1.0
        f.tube(B[:3], [(0.052, 0.058), (0.046 * am, 0.046 * am), (0.036 * am, 0.038 * am)], (lambda i, j: trait if i == 1 and j < 0.2 else haut) if trait else haut, f.n(12, 4), haut=(0, 1, 0))
        f.tube([B[2], tuple(0.4 * a + 0.6 * b for a, b in zip(B[2], B[3])), B[3]], [(0.026, 0.026), (0.034, 0.02), (0.018, 0.012)], peau, f.n(9, 4), haut=(0, 1, 0))
        f.boule(x1 + pench, s * 0.165 * larg, ep - 0.005, 0.066, haut if tenue != "serveur" else "#f1eee7", f.n(12, 4))
        if plateau and s > 0:
            x, y, z = B[3][0] + 0.02, B[3][1], B[3][2] + 0.03
            f.tour(x, y, z, [(0.02, 0), (0.21, 0.004), (0.22, 0.022), (0.205, 0.01), (0.01, 0.01)], "or:#d8c9a0", f.n(28, 8))
            for i in range(f.n(7, 4)):
                t = i * 0.9
                verre(f, x + math.cos(t) * 0.13, y + math.sin(t) * 0.13, z + 0.012, "verre:#e7efe6", "#b5722a")
    if tenue == "burnous":  # grand manteau de laine, capuche dans le dos
        d = 0.0 if assis else -0.42
        jupe(f, [m(1.04, -0.02), m(0.9, -0.035), m(0.55, -0.05), m(0.1, -0.06), (x0 - 0.05, 0, zb - 0.1 + d * 0.4), (x0 - 0.05, 0, zb - 0.2 + d)], [(0.10, 0.09), (0.225, 0.13), (0.25, 0.165), (0.27, 0.19), (0.285, 0.21), (0.30, 0.22)], haut, 9, 0.05)
        f.tube([(x1 - 0.06, 0, ze + 0.07), (x1 - 0.13, 0, ze), (x1 - 0.17, 0, ze - 0.12), (x1 - 0.17, 0, ze - 0.24)], [(0.10, 0.05), (0.12, 0.06), (0.085, 0.045), (0.015, 0.012)], haut, f.n(14, 5), haut=(1, 0, 0))
    coiffe = R.choice(("chignon", "longs", "chignon", "longs", "foulard")) if femme else "chechia" if tenue in ("gandoura", "burnous") and R.random() < 0.6 else "age" if R.random() < 0.25 else "court"
    tete(f, x1 + pench + 0.02, zt, regard, R, femme, coiffe, 1.0 if k == 1 else 1.28)
    if k != 1:
        f.V = [(a * k, b * k, z * k + (0.2 if assis else 0)) for a, b, z in f.V]
    return f


def modeles(fin):
    """Tous les personnages : nom → forme."""
    M = {}
    for i in range(6):
        M[f"assise{i}"] = personne(fin, FEMMES[i], i, True, (0.0, 0.9, -0.8, 0.5, -1.0, 1.1)[i])
        M[f"assis{i}"] = personne(fin, HOMMES[i], 20 + i, True, (0.0, -0.9, 0.8, 0.0, 0.6, 1.1)[i])
    for i in range(4):
        M[f"dame{i}"] = personne(fin, FEMMES[i], 40 + i, False, (0.5, -0.7, 0.0, 0.8)[i])
        M[f"homme{i}"] = personne(fin, ("costume", "burnous", "chemise", "gandoura")[i], 60 + i, False, (-0.5, 0.6, 0.0, 0.0)[i])
    for i in range(2):
        M[f"serveur{i}"] = personne(fin, "serveur", 80 + i, False, 0.2, True)
        M[f"fillette{i}"] = personne(fin, "fillette", 90 + i, False, 0.3, k=0.64 + 0.06 * i)
    M["garcon0"] = personne(fin, "garcon", 95, False, -0.4, k=0.68)
    return M
