"""La façade de la maison où finit le vol (reconstituée), en détail :
  blender -b -P facade_porte.py -- <mur|battants|lanterne|jour> <pixels par mètre> <échantillons>   → D:/louloua-ville-tmp/facade/*.png
  blender -b -P facade_porte.py -- scene   → facade.blend, repris par rendre.py dans la ville
Mètres ; x à droite vu de la rue, la rue vers -y, z en haut, 0 au milieu du seuil. Mêmes cotes que passage.ts et cotes.PORTE."""
import math
import os
import random
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
SKILLS = "C:/Users/loulou/.claude/skills"
# « cotes » est ici celui de la maison : ses portes et ses matières servent telles quelles
sys.path[:0] = [os.path.join(ICI, "..", "maison-fetes"), f"{SKILLS}/film-3d-realiste/scripts", f"{SKILLS}/blender-prototype-3d/scripts", ICI]
import bpy
from mathutils import Matrix

import ciel
import film
import matieres as M
import matieres_maison as MM
import vegetal as V
from formes import bloc, cordon, lanterne, maillage, pose, tourne
from structure import bouton, cintre, colonne, mur, rect

PI = math.pi
SORTIE = os.environ.get("VILLE_FACADE", "D:/louloua-ville-tmp/facade")
L, H = 3.0, 4.6  # arche
DEMI, HAUT = 5.02, 10.68  # le mur entier
OEIL, RECUL = 4.4, 12.0  # caméra : hauteur et distance, celles du vol à 0,84
CADRE = (-5.3, 5.3, -1.1, 10.9)
LANTERNE = (3.05, 2.72, 0.45)  # écart, bas, saillie


def arche(l, h, n=48, bas=0.0):
    """Arche outrepassée, comme arche() dans passage.ts."""
    r, R = l / 2, l / 2 * 1.07
    a, y = math.acos(1 / 1.07), h - R
    arc = [(R * math.cos(t), y + R * math.sin(t)) for t in (-a + (PI + 2 * a) * i / n for i in range(n + 1))]
    return [(-r, bas), (r, bas)] + arc


@M.unique
def enduit_use(c="#f1ece1"):
    """Chaux blanche passée et repassée : coulures sous la corniche, pied taché, quelques éclats où paraît la pierre."""
    a = M.Atelier("MAT-enduit-use")
    x, z = a.axes("xz")
    coulure = a.rampe(a.bruit(1.0, 6, 0.65, a.etire(5.5, 1, 0.32)), 0.50, 0.74)
    haut = a.math("MULTIPLY", coulure, a.rampe(z, 5.5, 10.4, 0.10, 0.62))
    pied = a.math("MULTIPLY", a.rampe(a.bruit(2.4, 6, 0.6), 0.30, 0.62), a.rampe(z, 1.7, 0.1, 0, 0.62))
    ton = a.melange(a.rampe(a.bruit(0.7, 6, 0.6), 0.36, 0.68, 0, 0.55), M.couleur(c), M.couleur("#d9cdb6"))
    ton = a.melange(haut, ton, M.couleur("#9c9080"))
    ton = a.melange(pied, ton, M.couleur("#a08c70"))
    eclat = a.math("ADD", a.bruit(1.25, 7, 0.62), a.math("MULTIPLY", a.rampe(z, 2.6, 0.2), 0.055))
    nu = a.rampe(eclat, 0.655, 0.668)
    pierre = a.melange(a.rampe(a.bruit(9, 5), 0.35, 0.68), M.couleur("#b79a75"), M.couleur("#7d6248"))
    ton = a.melange(nu, ton, pierre)
    creux = a.math("SUBTRACT", a.math("MULTIPLY", a.bruit(6, 5), 0.35), a.math("MULTIPLY", nu, 1.0))
    taloche = a.relief(a.bruit(2.2, 4, 0.5), 0.03, 0.55)
    return a.fini(ton, a.rampe(a.bruit(7, 5), 0.3, 0.7, 0.82, 0.96), a.relief(a.bruit(130, 4), 0.0015, 0.6, a.relief(creux, 0.018, 0.8, taloche)))


@M.unique
def pierre_usee(c="#b8a98f"):
    a = M.Atelier("MAT-pierre-usee")
    ton = a.melange(a.rampe(a.bruit(2.2, 7, 0.65), 0.34, 0.70), M.couleur(c), M.couleur("#7f705a"))
    ton = a.melange(a.rampe(a.bruit(28, 4), 0.58, 0.72, 0, 0.5), ton, M.couleur("#e2d8c4"))
    return a.fini(ton, a.rampe(a.bruit(8), 0.3, 0.7, 0.42, 0.78), a.relief(a.bruit(11, 7, 0.65), 0.016, 0.8))


@M.unique
def rideau(nuit):
    """Voilage éclairé de l'intérieur : plis, plus sombre en haut et sur les bords."""
    a = M.Atelier("MAT-rideau")
    x, z = a.axes("xz")
    plis = a.math("ADD", a.math("MULTIPLY", a.math("SINE", a.math("ADD", a.math("MULTIPLY", x, 46.0), a.math("MULTIPLY", a.bruit(1.4, 3), 7.0))), 0.5), 0.5)
    force = a.math("MULTIPLY", a.rampe(plis, 0.0, 1.0, 0.16, 0.42), a.rampe(z, 9.1, 7.6, 0.45, 1.0))
    a.met(a.p.inputs["Emission Color"], (1.0, 0.56, 0.24, 1))
    a.met(a.p.inputs["Emission Strength"], force if nuit else 0.0)
    return a.fini((0.62, 0.55, 0.45, 1), 0.85)


def anneau(nom, ext, dedans, saillie, mat, biseau=0.012):
    return mur(nom, [arche(*ext), arche(*dedans, bas=-0.001)], saillie, mat, "facade", (0, -saillie, 0), 0, biseau)


def cadre(nom, ext, dedans, saillie, mat, biseau=0.01):
    (a, b), (c, d) = ext, dedans
    return mur(nom, [rect(-a, a, 0, b), rect(-c, c, -0.001, d)], saillie, mat, "facade", (0, -saillie, 0), 0, biseau)


def portail():
    marbre, ivoire, or_ = M.marbre("#ece4d6"), MM.stuc("#efe5d2", 0.24, "xz"), M.laiton("#c9974a", 0.5)
    # arc : trois ressauts de marbre, un cordon torsadé, un rang de perles
    anneau("arc_dedans", (L + 0.16, H + 0.08), (L, H), 0.10, marbre)
    anneau("arc_milieu", (L + 0.42, H + 0.21), (L + 0.14, H + 0.07), 0.16, M.zellige("#f2eadb", "#0f5b74", "#c98a2b", 0.14, "xz"), 0.004)
    anneau("arc_dehors", (L + 0.58, H + 0.29), (L + 0.40, H + 0.20), 0.22, marbre, 0.02)
    P = [(x, -0.225, z) for x, z in arche(L + 0.49, H + 0.245, 150)[2:]]
    for k in range(2):  # torsade : deux brins enroulés
        T, s = [], 0.0
        for i, (p, q) in enumerate(zip(P, P[1:] + P[-1:])):
            n = math.hypot(p[0], p[2] - 2.995)
            u = ((p[0]) / n, (p[2] - 2.995) / n)
            f = s / 0.16 * 2 * PI + k * PI
            T.append((p[0] + u[0] * 0.022 * math.cos(f), p[1] + 0.022 * math.sin(f), p[2] + u[1] * 0.022 * math.cos(f)))
            s += math.dist(p, q)
        cordon(f"torsade{k}", T, 0.024, marbre, "facade")
    for x, z in arche(L + 0.10, H + 0.05, 74)[2:]:
        bouton("perle", (x, -0.10, z), 0.02, marbre, "facade")
    # écoinçons sculptés, rosaces, bandeau de zellige entre deux listels
    mur("ecoincons", [rect(-1.98, 1.98, 0, 5.10), arche(L + 0.56, H + 0.28, bas=-0.001)], 0.09, ivoire, "facade", (0, -0.09, 0), 0, 0.006)
    for c in (-1, 1):
        for r, y in ((0.27, 0.04), (0.20, 0.07), (0.11, 0.10)):
            o = tourne(f"rosace{c}{r}", [(0, 0), (r, 0), (r, 0.6 * y), (r * 0.9, y), (0, y)], marbre if r != 0.20 else M.zellige("#f2eadb", "#0f5b74", "#c98a2b", 0.09, "xy"), "facade", (0, 0, 0), 32)
            o.location, o.rotation_euler = (c * 1.60, -0.09, 4.74), (PI / 2, 0, 0)
        for k in range(12):
            a = k * PI / 6
            bouton("petale", (c * 1.60 + 0.235 * math.cos(a), -0.13, 4.74 + 0.235 * math.sin(a)), 0.026, marbre, "facade")
    cadre("listel_dedans", (2.06, 5.18), (1.97, 5.09), 0.15, marbre)
    cadre("zellige", (2.44, 5.56), (2.05, 5.17), 0.11, M.zellige("#f1e8d6", "#0e4f78", "#c4832a", 0.195, "xz"), 0.004)
    cadre("listel_dehors", (2.56, 5.68), (2.43, 5.55), 0.17, marbre, 0.018)
    for c in (-1, 1):  # colonnettes devant les pieds-droits
        colonne(f"colonnette{c}", (c * 1.70, -0.26, 0.42), 2.02, 0.078, marbre, "facade")
        bloc(f"base{c}", (0.34, 0.34, 0.42), (c * 1.70, -0.20, 0.21), marbre, "facade", 0.014)
        bloc(f"imposte{c}", (0.40, 0.36, 0.11), (c * 1.70, -0.19, 2.50), marbre, "facade", 0.02)
    # auvent : rondins de thuya, planches peintes, trois rangs de tuiles vernissées
    cedre = M.bois("#5a341c", "y", 0.15)
    for i in range(13):
        x = -2.76 + i * 0.46
        o = tourne(f"rondin{i}", [(0, 0), (0.052, 0), (0.058, 0.03), (0.055, 0.92), (0, 0.93)], cedre, "facade", (0, 0, 0), 16)
        o.location, o.rotation_euler = (x, 0.05, 5.86), (PI / 2, 0, 0)
    bloc("sabliere", (5.86, 0.10, 0.12), (0, -0.80, 5.96), M.bois("#54301a", "x", 0.2), "facade", 0.012)
    pente = math.atan2(0.42, 0.95)
    bloc("planches", (5.80, 1.02, 0.035), (0, -0.45, 6.17), MM.bois_peint("#6b3d20", "#c9983f", "#1f5a50", 0.42), "facade", 0.004, (pente, 0, 0))
    tuiles("tuiles_auvent", -2.95, 2.95, -0.98, 5.99, 3, pente)
    for c in (-1, 1):
        cordon(f"console{c}", [(c * 2.76, -0.02, 5.10), (c * 2.76, -0.16, 5.16), (c * 2.76, -0.32, 5.34), (c * 2.76, -0.50, 5.62), (c * 2.76, -0.74, 5.80)], 0.055, M.bois("#4a2a17", "z"), "facade")
    # seuil et marches de pierre polie par les pas
    bloc("marche_haute", (5.2, 1.40, 0.16), (0, -0.62, -0.08), pierre_usee("#cfc2aa"), "facade", 0.03)
    bloc("marche_basse", (5.9, 1.90, 2.0), (0, -0.85, -1.16), pierre_usee("#c1b297"), "facade", 0.035)
    for c in (-1, 1):
        cordon(f"heurt{c}", [(c * 1.62, -0.30, 0.44), (c * 1.62, -0.30, 0.45)], 0.01, or_, "facade")


def tuiles(nom, x0, x1, y, z, rangs, pente):
    """Tuiles canal vernissées, chacune un peu décalée ; y, z : bord bas du toit."""
    R, S = random.Random(4), []
    for j in range(5):
        for i in range(9):
            a = PI * i / 8
            S.append((0.070 * math.cos(a) * (1 - 0.03 * j), 0.40 * j / 4, 0.060 * math.sin(a)))
    m = maillage("tuile_" + nom, S, [(j * 9 + i, (j + 1) * 9 + i, (j + 1) * 9 + i + 1, j * 9 + i + 1) for j in range(4) for i in range(8)], True)
    m.materials.append(MM.tuile())
    n, P = round((x1 - x0) / 0.132), []
    for i in range(n):
        for k in range(rangs):
            d = k * 0.34
            P.append(Matrix.Translation((x0 + (i + 0.5) * (x1 - x0) / n + R.uniform(-.005, .005), y + d * math.cos(pente), z + d * math.sin(pente) + 0.03 + 0.014 * k + R.uniform(-.004, .004)))
                     @ Matrix.Rotation(pente - 0.04 + R.uniform(-.025, .025), 4, "X") @ Matrix.Rotation(R.uniform(-.02, .02), 4, "Z"))
    V.seme(nom, m, P, "facade").modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.012


def fenetres(nuit):
    marbre, fer, cedre = M.marbre("#e6dece"), M.laiton("#2f4a63", 0.6), M.bois("#5e3820", "z", 0.25)
    chaud, voilage = M.lueur(2500, 1.1 if nuit else 0.0), rideau(nuit)
    # moucharabieh : caisse de cèdre, bois tourné, petite toiture
    x, z0, z1, d = 0.95, 7.12, 9.02, 0.44
    pose("clarte", maillage("clarte", [(-x, -0.012, z0), (x, -0.012, z0), (x, -0.012, z1), (-x, -0.012, z1)], [(0, 1, 2, 3)]), "facade", chaud)
    for a in (-x, -x / 3, x / 3, x):
        bloc(f"poteau{a:.2f}", (0.075, 0.075, z1 - z0), (a, -d, (z0 + z1) / 2), cedre, "facade", 0.012)
    for b in (z0, z0 + 0.62, z1):
        bloc(f"traverse{b:.2f}", (2 * x + 0.12, 0.10, 0.09), (0, -d, b), cedre, "facade", 0.014)
        for c in (-1, 1):
            bloc(f"retour{c}{b:.2f}", (0.075, d, 0.08), (c * x, -d / 2, b), cedre, "facade", 0.01)
    bloc("allege", (2 * x, 0.03, 0.54), (0, -d, z0 + 0.31), MM.bois_peint("#6b3d20", "#c9983f", "#1f5a50", 0.27, "xz", 0.7), "facade", 0.004)
    pas = 0.082
    G = [(-x + 0.06 + i * pas, z0 + 0.70 + j * pas) for i in range(int((2 * x - 0.1) / pas) + 1) for j in range(int((z1 - z0 - 0.76) / pas) + 1)]
    for i in range(int((2 * x - 0.1) / pas) + 1):
        cordon(f"fuseau_v{i}", [(-x + 0.06 + i * pas, -d, z0 + 0.62), (-x + 0.06 + i * pas, -d, z1)], 0.0085, cedre, "facade")
    for j in range(int((z1 - z0 - 0.76) / pas) + 1):
        cordon(f"fuseau_h{j}", [(-x, -d, z0 + 0.70 + j * pas), (x, -d, z0 + 0.70 + j * pas)], 0.0085, cedre, "facade")
    o = tourne("grain", [(0.004, -0.024), (0.019, -0.012), (0.022, 0), (0.019, 0.012), (0.004, 0.024)], cedre, "facade", (0, 0, 0), 10)
    m = o.data
    bpy.data.objects.remove(o)
    V.seme("bois_tourne", m, [Matrix.Translation((a, -d, b)) for a, b in G], "facade")
    bloc("plancher", (2 * x + 0.2, d + 0.12, 0.09), (0, -d / 2, z0 - 0.05), cedre, "facade", 0.016)
    for a in (-0.75, 0, 0.75):  # corbeaux
        cordon(f"corbeau{a}", [(a, 0, z0 - 0.62), (a, -0.10, z0 - 0.55), (a, -0.24, z0 - 0.34), (a, -d + 0.02, z0 - 0.12)], 0.05, cedre, "facade")
    tuiles("tuiles_moucharabieh", -x - 0.14, x + 0.14, -d - 0.16, z1 + 0.10, 2, 0.5)
    bloc("sous_toit", (2 * x + 0.24, d + 0.12, 0.05), (0, -d / 2, z1 + 0.07), cedre, "facade", 0.01)
    for c in (-1, 1):  # fenêtres cintrées : zellige, appui de marbre, grille en fer bleu
        a = c * 3.25
        mur(f"tour_fenetre{c}", [cintre(1.46, 1.30, a, 7.06), cintre(1.06, 1.18, a, 7.20)], 0.06, M.zellige("#f1e8d6", "#1c6a5c", "#c4832a", 0.115, "xz"), "facade", (0, -0.06, 0), 0, 0.006)
        bloc(f"appui{c}", (1.62, 0.24, 0.08), (a, -0.09, 7.05), marbre, "facade", 0.018)
        pose(f"piece{c}", maillage("piece", [(a - 0.6, 0.30, 7.1), (a + 0.6, 0.30, 7.1), (a + 0.6, 0.30, 9.1), (a - 0.6, 0.30, 9.1)], [(0, 1, 2, 3)]), "facade", voilage)
        bloc(f"dormant{c}", (0.06, 0.05, 1.8), (a, 0.22, 8.0), cedre, "facade", 0.008)
        for b in (7.65, 8.15):
            bloc(f"croisillon{c}{b}", (1.1, 0.04, 0.045), (a, 0.22, b), cedre, "facade", 0.006)
        for i in range(8):
            t = -0.46 + i * 0.1314
            cordon(f"barreau{c}{i}", [(a + t, -0.09, 7.12), (a + t, -0.09, 8.38 + math.sqrt(max(0, 0.53 ** 2 - t * t)))], 0.0095, fer, "facade")
        for b in (7.32, 8.36):
            cordon(f"lisse{c}{b}", [(a - 0.55, -0.09, b), (a + 0.55, -0.09, b)], 0.011, fer, "facade")
        for i in range(7):  # volutes
            t = -0.394 + i * 0.1314
            cordon(f"volute{c}{i}", [(a + t + 0.05 * math.cos(q * 0.45) * (1 - q / 22), -0.095, 7.86 + 0.09 * math.sin(q * 0.45) * (1 - q / 22)) for q in range(20)], 0.006, fer, "facade")


def corniche():
    chaux, brique = enduit_use(), M.enduit("#b5714c", 0.8)
    n = 62  # dents de scie
    cube = maillage("dent", [(a, b, c) for a in (-0.055, 0.055) for b in (-0.055, 0.055) for c in (-0.045, 0.045)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    cube.materials.append(brique)
    V.seme("dents", cube, [Matrix.Translation((-DEMI + 0.08 + i * (2 * DEMI - 0.16) / (n - 1), -0.03, 9.76)) @ Matrix.Rotation(PI / 4, 4, "Z") for i in range(n)], "facade")
    bloc("bandeau_bas", (2 * DEMI, 0.07, 0.07), (0, -0.03, 9.67), chaux, "facade", 0.012)
    bloc("bandeau_haut", (2 * DEMI, 0.18, 0.10), (0, -0.06, 9.86), chaux, "facade", 0.02)
    bloc("bandeau_tuiles", (2 * DEMI, 0.24, 0.05), (0, -0.09, 9.935), M.bois("#54301a", "x"), "facade", 0.01)
    tuiles("tuiles_corniche", -DEMI, DEMI, -0.28, 9.97, 1, 0.52)
    R, P = random.Random(9), pierre_usee()
    for rang, z in ((0, -0.05), (1, 0.27)):  # soubassement de pierre de part et d'autre de la porte
        for c in (-1, 1):
            x = 2.58
            while x < DEMI - 0.1:
                l = min(R.uniform(0.42, 0.78), DEMI - x)
                bloc(f"pierre{rang}{c}{x:.2f}", (l - 0.012, 0.07 + R.uniform(-.012, .012), 0.31), (c * (x + l / 2), -0.03, z + 0.155), P, "facade", 0.02)
                x += l


def verdure():
    """Un jasmin accroché au mur, à droite de la porte."""
    V.jasmin("jasmin", [[(4.55, -0.08, 0.1), (4.42, -0.10, 1.6), (4.52, -0.10, 3.4), (4.25, -0.10, 5.2), (4.40, -0.12, 6.5)],
                        [(4.45, -0.12, 4.6), (4.05, -0.13, 5.6), (3.45, -0.16, 6.25), (2.95, -0.20, 6.5)],
                        [(4.40, -0.12, 6.3), (4.75, -0.12, 7.3), (4.70, -0.12, 8.6)]], 190, 3)


def lanternes(nuit):
    for c in (-1, 1):
        x, z, y = c * LANTERNE[0], LANTERNE[1], -LANTERNE[2]
        lanterne(f"lanterne{c}", 0.72, M.laiton("#c9974a", 0.45), "lanternes", (x, y, z), 62 if nuit else 0.001, 2350)
        fer = M.laiton("#3a2c1c", 0.8)
        cordon(f"potence{c}", [(x, -0.03, z + 1.02)] + [(x, y * (0.5 - 0.5 * math.cos(a)), z + 1.02 + 0.17 * math.sin(a)) for a in (PI * i / 16 for i in range(1, 17))] + [(x, y, z + 0.72)], 0.014, fer, "lanternes")
        cordon(f"potence_b{c}", [(x, -0.03 + (y * 0.62 + 0.03) * (1 - math.cos(a)), z + 0.74 + 0.42 * math.sin(a)) for a in (PI / 2 * i / 12 for i in range(13))], 0.010, fer, "lanternes")
        o = tourne(f"platine{c}", [(0, 0), (0.09, 0), (0.08, 0.03), (0, 0.035)], fer, "lanternes", (0, 0, 0), 24)
        o.location, o.rotation_euler = (x, 0, z + 0.95), (PI / 2, 0, 0)


def battants(dans="battants"):
    """Deux vantaux de cèdre cloutés de laiton, fermés."""
    or_, cadre_ = M.laiton("#c9974a", 0.55), M.bois("#5a3219", "z", 0.35)
    for c in (-1, 1):
        # moitié droite de l'arche, du bas du joint au sommet ; l'autre est son miroir
        A = [(0.006, 0.0)] + [(x, z) for x, z in arche(L - 0.02, H - 0.01) if x > 0.006] + [(0.006, H - 0.012)]
        A = [(c * x, z) for x, z in A]
        mur(f"vantail{c}", [A if c > 0 else A[::-1]], 0.09, MM.bois_peint("#6d3f20", "#c9983f", "#1d5a52", 0.36, "xz", 0.30), dans, (0, 0.30, 0), 0, 0.006)
        x = c * 0.75
        for z0, z1 in ((0.22, 1.02), (1.20, 2.36), (2.54, 3.42)):
            K = [(x - 0.56, 0.285, z0), (x + 0.56, 0.285, z0), (x + 0.56, 0.285, z1), (x - 0.56, 0.285, z1)]
            cordon(f"panneau{c}{z0}", K, 0.026, cadre_, dans, True)
            q = [(x + (a - x) * 0.88, 0.296, (z0 + z1) / 2 + (b - (z0 + z1) / 2) * 0.86) for a, _, b in K]
            cordon(f"filet{c}{z0}", q, 0.007, or_, dans, True)
        for z in (0.11, 1.11, 2.45, 3.53):
            for k in range(13):
                bouton("clou", (x - 0.60 + k * 0.10, 0.30, z), 0.024, or_, dans)
        for k in range(30):
            bouton("clou", (c * 0.065, 0.30, 0.2 + k * 0.142), 0.018, or_, dans)
        for k in range(2):  # heurtoirs
            cordon(f"anneau{c}{k}", [(c * 0.34 + 0.10 * math.cos(6.283 * i / 28), 0.26, 1.72 - 0.10 + 0.10 * math.sin(6.283 * i / 28)) for i in range(28)], 0.014, or_, dans, True)
        o = tourne(f"platine_porte{c}", [(0, 0), (0.085, 0), (0.07, 0.02), (0.03, 0.045), (0, 0.05)], or_, dans, (0, 0, 0), 32)
        o.location, o.rotation_euler = (c * 0.34, 0.30, 1.73), (PI / 2, 0, 0)
    bloc("couvre_joint", (0.075, 0.04, H - 0.1), (0, 0.285, H / 2 - 0.03), cadre_, dans, 0.012)


def construit(nuit):
    trous = [arche(L, H, bas=0.0)] + [cintre(1.06, 1.18, c * 3.25, 7.20) for c in (-1, 1)]
    mur("mur_facade", [rect(-DEMI, DEMI, -1.3, HAUT), *trous], 0.55, enduit_use(), "facade", (0, 0, 0), 0, 0.012)
    portail()
    fenetres(nuit)
    corniche()
    verdure()
    lanternes(nuit)
    battants()


def lampe(nom, watts, kelvin, loc, taille, vers=(PI / 2, 0, 0)):
    l = bpy.data.lights.new(nom, "AREA")
    l.shape, l.size, l.size_y, l.energy, l.use_temperature, l.temperature = "RECTANGLE", *taille, watts, True, kelvin
    return pose(nom, l, "lumieres_porte", None, loc, vers)


def main():
    A = sys.argv[sys.argv.index("--") + 1:]
    os.makedirs(SORTIE, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mode, nuit = A[0], A[0] != "jour"
    if mode == "scene":
        construit(True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, "facade.blend"), compress=True)
        return
    ppm, ech = float(A[1]), int(A[2])
    s = film.moteur(ech, (round((CADRE[1] - CADRE[0]) * ppm), round((CADRE[3] - CADRE[2]) * ppm)), exposition=0.9 if nuit else -1.5)
    s.render.threads_mode, s.render.threads = "FIXED", int(os.environ.get("FILS", "2"))
    f = ciel.CIELS["soir"]
    ciel.CIELS["soir"] = (f[0], -20, *f[2:])  # la façade regarde au sud-ouest : le ciel tourne d'autant
    ciel.poser("soir" if nuit else "jour", (144.0, 20.0))
    construit(nuit)
    pose("rue", maillage("rue", [(-30, -40, -0.34), (30, -40, -0.34), (30, 0.2, -0.34), (-30, 0.2, -0.34)], [(0, 1, 2, 3)]), "alentour", pierre_usee("#a99c86"))
    if nuit:  # la cour éclairée derrière la porte
        lampe("cour", 95 if mode != "battants" else 0.01, 2700, (0, 1.4, 2.2), (2.8, 3.8), (-PI / 2, 0, 0))
    voir = lambda nom, oui: [setattr(o, "visible_camera", oui) for o in bpy.data.collections[nom].objects]
    if mode in ("mur", "jour"):
        for o in bpy.data.collections["battants"].objects:
            o.hide_render = mode == "mur"
        voir("lanternes", False)  # posées à part dans le site, elles éclairent et ombrent le mur
    if mode == "lanterne":
        s.render.film_transparent = True
        for n in ("facade", "alentour", "battants", "vegetation"):
            if n in bpy.data.collections:
                voir(n, False)
    c = bpy.data.objects.new("vue", bpy.data.cameras.new("vue"))
    s.collection.objects.link(c)
    s.camera = c
    c.location, c.rotation_euler = (0, -RECUL, OEIL), (PI / 2, 0, 0)
    l, h = CADRE[1] - CADRE[0], CADRE[3] - CADRE[2]
    c.data.sensor_fit, c.data.sensor_width = "HORIZONTAL", 36
    c.data.lens = 36 * RECUL / l
    c.data.shift_y = ((CADRE[2] + CADRE[3]) / 2 - OEIL) / l
    bord = {"battants": (-1.75, 1.75, -0.2, 4.8), "lanterne": (2.55, 3.55, 2.55, 4.05)}.get(mode)
    if bord:
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x = ((k - CADRE[0]) / l for k in bord[:2])
        s.render.border_min_y, s.render.border_max_y = ((k - CADRE[2]) / h for k in bord[2:])
    s.render.filepath = os.path.join(SORTIE, f"{mode}{A[3] if len(A) > 3 else ''}.png")
    bpy.ops.render.render(write_still=True)
    print("FACADE", mode, "faite")


main()
