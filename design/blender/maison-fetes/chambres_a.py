"""Salon des mariés, salon de la visite, chambre du henné."""
import math

import bpy
from mathutils import Vector

import cotes as C
import film
import matieres as M
import matieres_maison as MM
import mobilier as B
import objets as O
import ouvertures as F
import vegetal as V
from formes import bloc, cordon, lanterne, pose, tourne
from outils import Lieu, ph
from structure import chambre, cintre, fer, mur, niche

PI = math.pi
X, P, H = C.CH_L / 2, C.CH_P, C.CH_H


def _lieu(id_):
    L = Lieu(id_, C.VUES_CHAMBRE)
    L.table = (0, C.TABLE_Y, C.TABLE_H[id_])
    return L


def _encadre(nom, contour_ext, contour_int, loc, rot=0.0, mat=None):
    mur(nom, [contour_ext, contour_int], 0.05, mat or M.marbre("#eee6d8"), "decor", loc, rot, 0.012)


def panneau_mural(nom, y, c, mat, l=1.0, droit=1.0, z=1.42):
    """Tissu brodé tendu sous un arc doré, sur un mur de côté."""
    rot, or_ = -c * PI / 2, O.OR()
    if isinstance(mat, tuple):
        mat = M.brocart(*mat, 0.12, "yz")
    mur(nom, [cintre(l, droit, -c * y, z)], 0.02, mat, "textile", (c * (X - 0.022), 0, 0), rot, 0.004)
    _encadre(nom + "_cadre", cintre(l + 0.14, droit, -c * y, z - 0.07), cintre(l, droit, -c * y, z), (c * (X - 0.05), 0, 0), rot, or_)
    _encadre(nom + "_stuc", cintre(l + 0.44, droit, -c * y, z - 0.22), cintre(l + 0.15, droit, -c * y, z - 0.075), (c * (X - 0.035), 0, 0), rot, MM.stuc("#f3ecdf", 0.16, "yz"))


def _service(nom, x, y, z, s, theiere=True):
    """Théière et verres sur un guéridon."""
    zz = O.plateau(f"plateau_{nom}", (x, y, z), 0.26) or z + 0.008
    if theiere:
        O.theiere(f"theiere_{nom}", (x - s * 0.05, y + 0.06, zz), 0.27, 0.3 if s > 0 else 2.8)
    for k, a in enumerate((3.6, 4.4, 5.2, 6.0) if theiere else (0.6, 1.25, 1.9, 2.55)):
        O.verre(f"verre_{nom}{k}", (x + 0.17 * math.cos(a), y + 0.17 * math.sin(a), zz))


def mariage():
    L = _lieu("mariage")
    vert, rouge = M.velours("#0f4634"), M.velours("#6a1524")
    brode, brode_v = M.brocart("#5e1222", "#d2a34e", 0.11), M.brocart("#0d3d2e", "#d2a34e", 0.11)
    ivoire = M.velours("#ece2cf")
    fond = [[(x + s * 2.42, z + 1.32) for x, z in fer(0.7, 1.0)] for s in (-1, 1)]
    cote = [cintre(0.9, 1.05, 4.2, 1.32)]
    chambre(L, "#f0e8da", M.zellige("#f1e9da", "#7a1b2b", "#c9983f", 0.42), ("#f3ecdd", "#0f4f43", "#c9983f"), ("#5a2f18", "#d2a34e", "#143f38"), fond, cote, cote, "#f4ecde")
    for s in (-1, 1):
        q = niche(f"niche{s}", 0.8, 1.35, s * 2.42, 1.32, mat=M.zellige("#f1e9da", "#0f4f43", "#c9983f", 0.1, "xz"))
        O.vase_fleuri(f"vase_niche{s}", (q[0], q[1] - 0.02, q[2]), 0.5, (("#efe2cf", "#fbf4ea"), ("#a8324a", "#d4707f")), 3 + s, "brass_vase_03", 0.18)
        panneau_mural(f"mural{s}", 2.45, s, ("#0d3d2e", "#d2a34e") if s > 0 else ("#5e1222", "#d2a34e"))
        F.moucharabieh(f"moucharabieh{s}", 4.2, 0.9, 1.05, 1.32, s)
        film.panneau(f"soir{s}", 230 if s > 0 else 85, 8200, (s * (X + 1.5), 4.4, 3.1), (0, 3.2, 0.6), (0.5, 0.5))
    # estrade, tenture et trônes
    bloc("estrade", (2.86, 1.75, 0.16), (0, P - 0.9, 0.08), M.bois("#54301a", "x", 0.4), "mobilier", 0.015)
    bloc("estrade_velours", (2.7, 1.66, 0.012), (0, P - 0.9, 0.166), rouge, "mobilier", 0.005)
    cordon("estrade_filet", [(-1.4, P - 1.785, 0.1), (1.4, P - 1.785, 0.1)], 0.009, O.OR(), "mobilier")
    L.boite((2.86, 1.75, 0.17), (0, P - 0.9, 0.085))
    B.tenture(L, "tenture", -1.6, 1.6, P - 0.2, 3.3, rouge, O.OR())
    mur("panneau_fond", [cintre(2.1, 1.85, 0, 0.17)], 0.03, brode, "textile", (0, P - 0.06, 0), 0, 0.004)
    for s in (-1, 1):
        B.trone(L, f"trone_{s}", (s * 0.57, P - 0.85, 0.17), s * -0.08)
    _torcheres(L, [(-1.2, P - 1.5, 0.17), (1.2, P - 1.5, 0.17)])
    V.guirlande("guirlande", [(-1.55, P - 0.36, 2.98), (-1.05, P - 0.42, 2.7), (-0.52, P - 0.42, 2.88), (0, P - 0.42, 2.72), (0.52, P - 0.42, 2.88), (1.05, P - 0.42, 2.7), (1.55, P - 0.36, 2.98)], 120, taille=0.056, epais=0.09, graine=3)
    # sedaris de côté, karakou, miroir
    for s in (-1, 1):
        B.sedari(L, f"sedari{s}", 2.7, (s * (X - 0.45), 3.0, 0), -s * PI / 2, vert, O.OR(), (brode_v, ivoire, brode), graine=4 + s, petits=((-0.5, brode, 0.2), (0.75, ivoire, -0.2)))
    B.karakou(L, "karakou", (-1.9, 4.75, 0), 0.32, "#121f55", "#c9ad70")
    ph("ornate_mirror_01", (2.28, P - 0.42, 0.88), 1.0, 0, "mobilier", incline=(-0.06, 0))
    z = B.console(L, "console", (2.25, P - 0.32, 0), 0, 1.15, "#d2a24c")
    for k, x in enumerate((1.88, 2.02, 2.58)):
        O.bougie(L, f"bougie_console{k}", (x, P - 0.4, z), (0.22, 0.14, 0.18)[k], 0.026)
    # table, tapis, service du thé
    B.grand_tapis(L, "tapis", 3.0, 2.7, (0, 2.4, 0), MM.tapis_noue("#6b1626", "#d2a34e", "#12382f"), M.tissu("#d8b978", 0.002), PI / 2)
    z = B.table_octogonale(L, "table", (0, C.TABLE_Y, 0), 0.46, 0.43)
    L.table = (0, C.TABLE_Y, z)
    V.petales("petales_table", (0, C.TABLE_Y), 0.38, 26, "#a8324a", z + 0.004, 9)
    V.petales("petales", (0, 3.0), 1.3, 260, "#a8324a", 0.02, 2)
    V.petales("petales_estrade", (0, P - 1.45), 0.9, 110, "#efe2cf", 0.176, 3)
    zz = _gueridon(L, "gueridon_the", (-1.02, 2.9, 0))
    _service("the", -1.02, 2.9, zz, 1)
    zz = _gueridon(L, "gueridon_gateaux", (1.02, 2.9, 0))
    O.plateau("plateau_g", (1.02, 2.9, zz), 0.26)
    O.gateaux("gateaux", (1.02, 2.9, zz + 0.01), 0.2, 4)
    for s in (-1, 1):
        zz = _gueridon(L, f"gueridon{s}", (s * 1.95, 2.0, 0), 0.5)
        O.coupe(f"coupe{s}", (s * 1.95, 2.0, zz), 0.15, 0.15)
        O.dragees(f"dragees{s}", (s * 1.95, 2.0, zz + 0.105), 0.13, 220, 5 + s, ("#f3ecdf", "#f3ecdf", "#e3c98f"))
        O.verre(f"verre_g{s}", (s * 1.95 - s * 0.17, 1.9, zz))
    B.lustre(L, (0, 3.0, 2.42), 1.15, H + 0.14, 190)
    for s in (-1, 1):
        for y in (2.7, 5.0):
            lanterne(f"lanterne{s}{y}", 0.44, O.OR(), "lumieres", (s * 2.6, y, 2.78), 16, 2700)
            cordon(f"chaine{s}{y}", [(s * 2.6, y, 3.22), (s * 2.6, y, H + 0.1)], 0.006, O.OR(), "lumieres")
            L.flamme(s * 2.6, y, 2.93, 0.08)
    film.ciel("nuit")
    film.panneau("doux", 90, 4300, (0.8, -1.3, 3.3), (0, 3.6, 1.0), (3.2, 1.4))
    return L


def fiancailles():
    """Salon de la visite : gâteaux, bouquet, écrin de la bague, thé ; fin d'après-midi."""
    L = _lieu("fiancailles")
    chambre(L, "#f3eadd", M.zellige("#f4ecdf", "#c08a8a", "#cfa765", 0.42), ("#f6efe3", "#b8737a", "#d3ab63"), ("#7a5236", "#e0bb7a", "#a8656c"),
            [cintre(1.7, 1.55, 0, 0.98), *[[(x + s * 2.35, z + 1.32) for x, z in fer(0.7, 1.0)] for s in (-1, 1)]], [cintre(1.1, 1.2, 3.9, 1.32)], (), "#f8f1e6")
    F.fenetre("fenetre", 0, 1.7, 1.55, 0.98)
    F.moucharabieh("moucharabieh", 3.9, 1.1, 1.2, 1.32, 1)
    rose, ivoire, or_ = M.velours("#d29a97"), M.velours("#efe5d4"), O.OR()
    fleuri, broc = MM.fleurs_tissu("#f3e8da", "#c47a82", "#9aa87c", 0.08), M.brocart("#c98a88", "#e2bd76", 0.11)
    B.tenture(L, "rideaux", -1.5, 1.5, P - 0.2, 3.32, MM.soie("#e6b9b0"), or_)
    V.guirlande("guirlande", [(-1.45, P - 0.4, 3.0), (-0.75, P - 0.45, 2.78), (0, P - 0.42, 2.95), (0.75, P - 0.45, 2.78), (1.45, P - 0.4, 3.0)], 90, taille=0.055, epais=0.085, graine=5)
    for s in (-1, 1):
        q = niche(f"niche{s}", 0.8, 1.35, s * 2.35, 1.32, mat=M.zellige("#f6efe3", "#b8737a", "#d3ab63", 0.1, "xz"))
        O.vase_fleuri(f"vase_niche{s}", (q[0], q[1] - 0.02, q[2]), 0.52, (("#d98f97", "#f7e3de"), ("#efe2cf", "#fbf4ea")), 13 + s, "antique_ceramic_vase_01", 0.18)
        panneau_mural(f"mural{s}", 2.1, s, ("#c98a88", "#e2bd76"))
        if s < 0:
            panneau_mural("mural_g2", 3.9, s, ("#c98a88", "#e2bd76"))
        B.sedari(L, f"sedari{s}", 2.9, (s * (X - 0.45), 3.3, 0), -s * PI / 2, ivoire, or_, (rose, fleuri, broc), graine=14 + s, petits=((-0.7, broc, 0.2), (0.6, rose, -0.2)))
    B.sedari(L, "sedari_fond", 2.9, (0, P - 0.72, 0), 0, ivoire, or_, (fleuri, rose, ivoire, broc), graine=17, petits=((-1.0, rose, 0.2), (1.0, broc, -0.2)))
    B.grand_tapis(L, "tapis", 3.0, 2.6, (0, 2.6, 0), MM.tapis_noue("#d9b3a8", "#f3e3c8", "#a8656c", 0.44), M.tissu("#f0e2c6", 0.002))
    z = B.table_octogonale(L, "table", (0, C.TABLE_Y, 0), 0.46, 0.43)
    L.table = (0, C.TABLE_Y - 0.15, z)  # devant l'écrin
    O.coffret_bague("ecrin", (0, C.TABLE_Y + 0.1, z), 0.16, 2.5)
    F.projecteur("spot_ecrin", (0.35, C.TABLE_Y - 0.75, z + 1.7), (0, C.TABLE_Y + 0.1, z + 0.12), 26, 3500, 0.34)
    V.petales("petales_table", (0, C.TABLE_Y), 0.4, 30, "#e6b0b0", z + 0.004, 4)
    zz = _gueridon(L, "gueridon_the", (-1.02, 2.9, 0))
    _service("the", -1.02, 2.9, zz, 1)
    zz = _gueridon(L, "gueridon_gateaux", (1.02, 2.9, 0))
    O.plateau("plateau_g", (1.02, 2.9, zz), 0.26)
    O.gateaux("gateaux", (1.02, 3.0, zz + 0.01), 0.15, 6)
    O.coffret_bague("ecrin_cote", (1.0, 2.79, zz + 0.01), 0.1, 1.9)  # celui du centre passe derrière le téléphone
    F.projecteur("spot_ecrin_cote", (0.8, 2.0, zz + 1.7), (1.0, 2.8, zz + 0.1), 22, 3500, 0.32)
    for s in (-1, 1):
        zz = _gueridon(L, f"gueridon{s}", (s * 1.95, 1.95, 0), 0.5)
        O.plateau(f"plateau_g{s}", (s * 1.95, 1.95, zz), 0.24)
        O.gateaux(f"gateaux{s}", (s * 1.95, 1.95, zz + 0.01), 0.18, 8 + s)
        zz = _gueridon(L, f"sellette{s}", (s * 1.75, P - 0.62, 0), 0.92, 0.2)
        O.vase_fleuri(f"bouquet{s}", (s * 1.75, P - 0.62, zz), 0.62, (("#d98f97", "#f7e3de"), ("#efe2cf", "#fbf4ea"), ("#c47a82", "#eec3bf")), 24 + s, "brass_vase_03", 0.25)
    V.petales("petales", (0, 3.0), 1.3, 160, "#e6b0b0", 0.02, 5)
    B.lustre(L, (0, 2.9, 2.55), 1.05, H + 0.14, 70, 3000)
    F.couchant()
    s = bpy.data.lights.new("soleil", "SUN")
    s.energy, s.angle, s.use_temperature, s.temperature = 6.0, math.radians(1), True, 3900
    pose("soleil", s, "lumieres").rotation_euler = Vector((-0.85, -0.35, -0.5)).to_track_quat("-Z", "Y").to_euler()
    film.panneau("fenetre_jour", 330, 5000, (0, P + 1.2, 4.7), (0, 3.2, 0.3), (2.2, 1.0))
    film.panneau("rebond", 66, 4600, (0, -1.3, 3.2), (0, 3.6, 1.2), (3.4, 1.5))
    F.dehors(False)
    F.baie(L)
    return L


def henne():
    """Chambre du henné : bougies, bol de henné, pièce d'or, eau de fleur d'oranger ; nuit."""
    L = _lieu("henne")
    vert, bord = M.velours("#1f4a2c"), M.velours("#5e1426")
    br_v, br_b, ocre = M.brocart("#1c4428", "#d2a34e", 0.11), M.brocart("#5e1426", "#d2a34e", 0.11), M.velours("#b06a28")
    chambre(L, "#e6d3b6", M.zellige("#ead9bd", "#2f5a34", "#a8482a", 0.42), ("#efe3cb", "#2f6340", "#b4502a"), ("#4a2814", "#c98f3a", "#2f5a34"),
            [[(x + s * 2.3, z + 1.32) for x, z in fer(0.75, 1.0)] for s in (-1, 1)], [cintre(0.9, 1.05, 4.0, 1.32)], [cintre(0.9, 1.05, 4.0, 1.32)], "#ecdcc0")
    for s in (-1, 1):
        q = niche(f"niche{s}", 0.85, 1.35, s * 2.3, 1.32, mat=M.zellige("#efe3cb", "#2f6340", "#b4502a", 0.1, "xz"))
        for k in range(5):
            O.bougie(L, f"bougie_niche{s}{k}", (q[0] - 0.24 + 0.12 * k, q[1] + 0.03 * (k % 2), q[2]), (0.16, 0.3, 0.22, 0.34, 0.18)[k], 0.033)
        panneau_mural(f"mural{s}", 2.3, s, ("#1c4428", "#d2a34e") if s > 0 else ("#5e1426", "#d2a34e"))
        F.moucharabieh(f"moucharabieh{s}", 4.0, 0.9, 1.05, 1.32, s)
        film.panneau(f"lune{s}", 30, 6500, (s * (X + 1.5), 4.3, 3.1), (0, 3.0, 0.4), (0.4, 0.4))
        B.sedari(L, f"sedari{s}", 2.9, (s * (X - 0.45), 3.2, 0), -s * PI / 2, vert if s < 0 else bord, O.OR(), (br_b, ocre, br_v), graine=24 + s, petits=((-0.7, br_v, 0.2), (0.6, br_b, -0.2)))
    B.tenture(L, "tenture", -1.55, 1.55, P - 0.2, 3.3, vert, O.OR())
    mur("panneau_fond", [cintre(2.1, 1.85, 0, 0.0)], 0.03, br_b, "textile", (0, P - 0.06, 0), 0, 0.004)
    bloc("estrade", (2.9, 1.3, 0.14), (0, P - 0.72, 0.07), M.bois("#4a2814", "x", 0.4), "mobilier", 0.015)
    L.boite((2.9, 1.3, 0.14), (0, P - 0.72, 0.07))
    B.sedari(L, "place_mariee", 1.9, (0, P - 0.72, 0.14), 0, bord, O.OR(), (br_v, ocre, br_b), graine=29, petits=((-0.6, br_b, 0.25), (0.6, br_v, -0.25)))
    for s in (-1, 1):  # bougies en gradins de chaque côté de l'estrade
        for k in range(7):
            O.bougie(L, f"gradin{s}{k}", (s * (1.12 + 0.13 * (k % 3)), P - 0.75 - 0.17 * (k // 3) - 0.05 * (k % 2), 0.14), 0.12 + 0.11 * ((k * 5) % 4), 0.036)
        lanterne(f"lanterne_sol{s}", 0.5, M.laiton("#a86a35", 0.6), "lumieres", (s * 1.75, 3.55, 0), 14, 2300)
        L.flamme(s * 1.75, 3.55, 0.17, 0.08)
        for y in (2.7, 4.9):
            lanterne(f"lanterne{s}{y}", 0.44, M.laiton("#a86a35", 0.6), "lumieres", (s * 2.5, y, 2.78), 24, 2400)
            cordon(f"chaine{s}{y}", [(s * 2.5, y, 3.22), (s * 2.5, y, H + 0.1)], 0.006, O.OR(), "lumieres")
            L.flamme(s * 2.5, y, 2.93, 0.08)
    V.guirlande("jasmin", [(-1.5, P - 0.4, 2.98), (-0.75, P - 0.45, 2.72), (0, P - 0.42, 2.9), (0.75, P - 0.45, 2.72), (1.5, P - 0.4, 2.98)], 90, (("#f3ecdf", "#fbf7ee"), ("#efe2cf", "#fbf4ea")), 0.045, 0.075, 7)
    B.grand_tapis(L, "tapis", 3.0, 2.6, (0, 2.6, 0), MM.tapis_noue("#7a1f1c", "#d59a3c", "#1f4a2c", 0.42), M.tissu("#c99a55", 0.002))
    z = B.table_octogonale(L, "table", (0, C.TABLE_Y, 0), 0.48, 0.37)
    L.table = (0, C.TABLE_Y, z)
    O.piece_or("piece", (-0.12, C.TABLE_Y - 0.24, z + 0.004), 0.022, (0.12, 0.05, 0))
    O.mrach("mrach", (0.3, C.TABLE_Y + 0.12, z), 0.34)
    for k, a in enumerate((0.0, 2.75, 5.3, 4.3)):
        O.bougie(L, f"bougie_table{k}", (0.4 * math.cos(a), C.TABLE_Y + 0.4 * math.sin(a), z), 0.05, 0.024)
    zz = _gueridon(L, "gueridon_the", (-1.05, 2.95, 0), 0.46)
    _service("the", -1.05, 2.95, zz, 1)
    zz = _gueridon(L, "gueridon_gateaux", (1.05, 2.95, 0), 0.46)
    O.plateau("plateau_g", (1.05, 2.95, zz), 0.27, O.CUIVRE())  # la grande coupe de henné, entourée de bougies
    O.bol_henne("grand_henne", (1.05, 2.98, zz + 0.008), 0.185)
    for k in range(5):
        a = PI + 0.25 + k * 0.66
        O.bougie(L, f"bougie_henne{k}", (1.05 + 0.235 * math.cos(a), 2.95 + 0.235 * math.sin(a), zz + 0.008), 0.05, 0.02)
    B.karakou(L, "karakou", (-1.95, 4.6, 0), 0.32, "#5e1426", "#c9ad70")
    for s, m in ((-1, br_v), (1, ocre)):
        B.pouf(L, f"pouf{s}", (s * 1.7, 2.35, 0), 0.3, m)
    V.petales("petales", (0, 3.1), 1.3, 220, "#a8324a", 0.02, 12)
    film.ciel("nuit")
    film.panneau("doux", 78, 3100, (0.6, -1.3, 3.2), (0, 3.6, 0.9), (3.0, 1.4))
    B.lustre(L, (0, 2.9, 2.62), 1.0, H + 0.14, 55, 2400)
    return L


def _torcheres(L, places, h=1.45):
    """Candélabres de laiton à cinq bougies."""
    for i, (x, y, z) in enumerate(places):
        or_ = O.OR()
        tourne(f"torchere{i}", [(0, 0), (0.15, 0), (0.155, 0.02), (0.05, 0.06), (0.022, 0.1), (0.03, 0.13), (0.016, 0.17), (0.016, h * 0.45), (0.034, h * 0.48), (0.016, h * 0.51), (0.014, h * 0.86), (0.03, h * 0.89), (0.012, h * 0.92),
                                (0.012, h), (0.04, h + 0.02), (0.042, h + 0.03), (0, h + 0.03)], or_, "mobilier", (x, y, z), 32)
        for k in range(4):
            a = k * PI / 2 + PI / 4
            c, s = math.cos(a) * 0.17, math.sin(a) * 0.17
            cordon(f"torchere{i}_bras{k}", [(x + c * t, y + s * t, z + h * 0.88 + w) for t, w in ((0.05, 0), (0.4, -0.05), (0.8, -0.03), (1, 0.05), (1, 0.09))], 0.008, or_, "mobilier")
            tourne(f"torchere{i}_coupelle{k}", [(0, 0), (0.03, 0.006), (0.034, 0.016), (0, 0.016)], or_, "mobilier", (x + c, y + s, z + h * 0.88 + 0.085), 24)
            O.bougie(L, f"torchere{i}_b{k}", (x + c, y + s, z + h * 0.88 + 0.1), 0.17, 0.013, watts=2.2)
        O.bougie(L, f"torchere{i}_bc", (x, y, z + h + 0.03), 0.2, 0.014, watts=2.2)
        L.tour([(0.15, 0), (0.02, 0.1), (0.02, h * 0.85), (0.19, h * 0.92), (0.19, h + 0.12), (0, h + 0.26)], (x, y, z), 6)


def _gueridon(L, nom, loc, h=0.52, r=0.27):
    noyer = M.bois("#5a3219", "z", 0.4)
    tourne(nom, [(0, 0), (0.16, 0), (0.165, 0.02), (0.05, 0.06), (0.03, 0.12), (0.045, 0.2), (0.03, 0.27), (0.04, 0.4), (0.12, h - 0.03), (r, h - 0.025), (r + 0.01, h - 0.012), (r, h), (0, h)], noyer, "mobilier", loc, 48)
    L.tour([(0.16, 0), (0.04, 0.08), (0.04, h - 0.1), (r, h - 0.03), (r, h), (0, h)], loc, 10)
    return loc[2] + h
