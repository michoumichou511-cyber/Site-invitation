"""Chambre du bébé, salon d'anniversaire, bureau du lauréat."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import cadeaux as K
import cotes as C
import enfance as E
import film
import matieres as M
import matieres_maison as MM
import mobilier as B
import objets as O
import ouvertures as F
import vegetal as V
from chambres_a import _encadre, _gueridon, _lieu, _service, panneau_mural
from formes import bloc, cordon, coussin, lanterne, pose, tourne
from outils import ph, teinte_modele
from structure import chambre, cintre, fer, mur, niche

PI = math.pi
X, P, H = C.CH_L / 2, C.CH_P, C.CH_H


def _clair(arbre, p, source, force=3.2):
    """Osier et bois blonds : le modèle d'origine est presque noir."""
    n = arbre.nodes.new("ShaderNodeHueSaturation")
    n.inputs["Value"].default_value, n.inputs["Saturation"].default_value = force, 0.85
    arbre.links.new(source, n.inputs["Color"])
    arbre.links.new(n.outputs["Color"], p.inputs["Base Color"])


def naissance():
    """Matin doux, blanc crème, bleu ciel et or pâle : le berceau au centre, sous son ciel de voile."""
    L = _lieu("naissance")
    chambre(L, "#f7f1e6", M.zellige("#f6efe2", "#8fb9c4", "#dcc28a", 0.42), ("#f8f2e7", "#7fb0be", "#dcc28a"), ("#e9dcc3", "#cfae6a", "#a9c8cf", "#f1e4c6", "#c9b48f"),
            [cintre(0.95, 1.6, s * 2.3, 1.2) for s in (-1, 1)], [cintre(1.1, 1.25, 4.1, 1.2)], (), "#faf4e9")
    or_, ivoire, ciel = O.OR(), M.velours("#f1e8d8"), M.velours("#a9cbd6")
    bleu, rose = MM.fleurs_tissu("#f1eadc", "#8fb3ba", "#cdb47c", 0.075), MM.fleurs_tissu("#f6ebe2", "#e0b3b0", "#b6c4a6", 0.06)
    teinte_modele("wicker_basket_01", _clair)
    teinte_modele("vintage_wooden_drawer_01", lambda a, p, s: _clair(a, p, s, 1.25))
    for s in (-1, 1):
        F.fenetre(f"fenetre{s}", s * 2.3, 0.95, 1.6, 1.2)
        F.voilages(L, f"voile{s}", s * 2.3, 0.95, 3.25)
        B.sedari(L, f"sedari{s}", 2.7, (s * (X - 0.45), 3.0, 0), -s * PI / 2, ciel, or_, (ivoire, bleu, rose), M.bois("#c49a6a", "x", 0.3), graine=8 + s, petits=((-0.6, bleu, 0.2), (0.65, ivoire, -0.2)))
        panneau_mural(f"mural{s}", 2.2, s, ("#8fb9c4", "#e2c787"))
        for y in (2.7, 5.0):
            lanterne(f"lanterne{s}{y}", 0.44, or_, "lumieres", (s * 2.65, y, 2.78), 7, 2900)
            cordon(f"chaine{s}{y}", [(s * 2.65, y, 3.22), (s * 2.65, y, H + 0.1)], 0.006, or_, "lumieres")
    F.fenetre("fenetre_droite", 4.1, 1.1, 1.25, 1.2, "cote", 1)
    panneau_mural("mural_g2", 4.1, -1, ("#8fb9c4", "#e2c787"))
    # grande arche brodée et fleurie derrière le berceau
    mur("arche", [cintre(2.5, 1.95)], 0.03, M.brocart("#a9cbd6", "#e8d09a", 0.17), "decor", (0, P - 0.04, 0), 0, 0.004)
    _encadre("arche_cadre", cintre(2.66, 1.95), cintre(2.5, 1.95, 0, 0.001), (0, P - 0.075, 0), 0, or_)
    _encadre("arche_stuc", cintre(3.06, 1.95), cintre(2.67, 1.95, 0, 0.001), (0, P - 0.05, 0), 0, MM.stuc("#faf4e9", 0.18))
    arc = [(-1.36 * math.cos(PI * i / 20), P - 0.17, 1.95 + 1.36 * math.sin(PI * i / 20)) for i in range(21)]
    V.guirlande("arche_fleurs", [(-1.38, P - 0.16, 1.1)] + arc + [(1.38, P - 0.16, 1.1)], 210, (("#f6efe2", "#fffaf0"), ("#cfe0e4", "#f2f6f5"), ("#ecc9c4", "#fbf0ea"), ("#ecd9a8", "#fbf3dc")), 0.06, 0.1, 6)
    bloc("estrade", (2.7, 1.5, 0.14), (0, P - 0.8, 0.07), M.bois("#c49a6a", "x", 0.35), "mobilier", 0.015)
    L.boite((2.7, 1.5, 0.14), (0, P - 0.8, 0.07))
    avant = set(bpy.data.objects)
    E.berceau(_Muet(), (0, P - 0.85, 0.14), 0)
    _grandit(avant, (0, P - 0.85, 0.14), 1.28)
    L.boite((1.35, 0.75, 0.95), (0, P - 0.85, 0.62))
    L.tour([(0.9, 0), (0.75, 1.2), (0.45, 2.3), (0.2, 3.1), (0, 3.15)], (0, P - 0.75, 0.14), 12)
    E.mobile("mobile", 0, P - 1.75, 3.35, 0.34, k_=1.5)
    # petites tenues sur un portant, commode et corbeille
    clair, x0, y0 = M.bois("#d3ac7a", "z", 0.35), -1.78, P - 0.95
    for d in (-0.5, 0.5):
        cordon(f"portant_pied{d}", [(x0 + d, y0, 0.02), (x0 + d, y0, 1.42)], 0.017, clair, "vetements")
        cordon(f"portant_base{d}", [(x0 + d, y0 - 0.2, 0.02), (x0 + d, y0 + 0.2, 0.02)], 0.02, clair, "vetements")
    cordon("portant_barre", [(x0 - 0.56, y0, 1.4), (x0 + 0.56, y0, 1.4)], 0.016, M.bois("#d3ac7a", "x", 0.35), "vetements")
    for k, (d, h, c) in enumerate(((-0.24, 0.72, "#f6efe2"), (0.27, 0.78, "#9cc3d0"))):
        E.burnous(L, f"burnous{k}", (x0 + d, y0, 1.3), h, c, M.tissu(("#cfa65a", "#f3e8d2")[k], 0.001))
    _, d = ph("vintage_wooden_drawer_01", (1.95, P - 0.42, 0), 0.8, 0, "mobilier")
    L.boite(d, (1.95, P - 0.42, 0.4))
    ph("wicker_basket_01", (1.72, P - 0.5, 0.8), None, 0.15, large=0.36)
    for k in range(3):
        coussin(f"linge{k}", 0.22, 0.18, 0.06, M.tissu(("#f8f1e4", "#bcd8df", "#f3d9d3")[k]), "objets", (1.72, P - 0.5, 0.93 + 0.04 * k), (-PI / 2, 0, 0.2 * k), k)
    O.vase_fleuri("vase_commode", (2.2, P - 0.5, 0.8), 0.5, (("#cfe0e4", "#f2f6f5"), ("#f6efe2", "#fffaf0"), ("#ecc9c4", "#fbf0ea")), 12, "antique_ceramic_vase_01", 0.19)
    _, d = ph("wicker_basket_01", (1.62, 3.75, 0), None, 0.4, large=0.58)
    L.boite(d, (1.62, 3.75, d.z / 2), 0.4)
    for k, c in enumerate(("#bcd8df", "#f6ead2", "#f3d9d3")):
        coussin(f"doudou{k}", 0.27, 0.27, 0.14, M.tissu(c, 0.002), "objets", (1.52 + 0.1 * k, 3.75 + 0.05 * (k % 2), d.z + 0.02 + 0.02 * k), (-0.7, 0.3 * k, 0.3 + k), 20 + k)
    B.pouf(L, "pouf", (-1.62, 3.7, 0), 0.3, M.velours("#ecc9c4"))
    # tapis, table, dragées et gâteaux
    B.grand_tapis(L, "tapis", 3.0, 2.5, (0, 2.5, 0), MM.tapis_noue("#dfe9ea", "#dcc28a", "#86b0bd", 0.44), M.tissu("#f3e8d2", 0.002))
    z = B.table_octogonale(L, "table", (0, C.TABLE_Y, 0), 0.46, 0.43)
    L.table = (0, C.TABLE_Y, z)
    V.petales("petales_table", (0, C.TABLE_Y), 0.4, 60, "#f7ede4", z + 0.004, 4)
    zz = _gueridon(L, "gueridon_dragees", (-1.02, 2.9, 0))
    O.plateau("plateau_dragees", (-1.02, 2.9, zz), 0.26)
    O.coupe("coupe_dragees", (-1.02, 2.95, zz + 0.008), 0.17, 0.17)
    O.dragees("dragees", (-1.02, 2.95, zz + 0.125), 0.15, 320, 1)
    O.dragees("dragees_plateau", (-1.02, 2.8, zz + 0.012), 0.1, 40, 3)
    zz = _gueridon(L, "gueridon_gateaux", (1.02, 2.9, 0))
    O.plateau("plateau_g", (1.02, 2.9, zz), 0.26)
    O.gateaux("gateaux", (1.02, 2.9, zz + 0.01), 0.21, 6)
    V.petales("petales", (0, 3.2), 1.3, 120, "#f6efe2", 0.02, 5)
    film.ciel("matin")
    film.panneau("matin_gauche", 380, 5200, (-2.3, P + 1.2, 4.6), (-0.8, 3.0, 0.3), (1.5, 1.0))
    film.panneau("matin_droit", 100, 5000, (X + 1.3, 4.1, 2.8), (0, 3.4, 0.6), (1.4, 1.7))
    film.panneau("rebond", 100, 5000, (0, -1.3, 3.2), (0, 3.6, 1.2), (3.6, 1.7))
    F.dehors()
    return L


def _grandit(avant, pied, k):
    """Agrandit autour de son pied tout ce qui a été posé depuis « avant »."""
    bpy.context.view_layer.update()
    T = Matrix.Translation(pied) @ Matrix.Scale(k, 4) @ Matrix.Translation([-q for q in pied])
    for o in set(bpy.data.objects) - avant:
        o.data.transform(T @ o.matrix_world) if o.data and o.data.users == 1 and o.type in ("MESH", "CURVE") else setattr(o, "matrix_world", T @ o.matrix_world)
        if o.data and o.data.users == 1 and o.type in ("MESH", "CURVE"):
            o.matrix_world = Matrix.Identity(4)


class _Muet:
    """Lieu qui n'enregistre rien : les ballons de l'arche sont déjà résumés par un ruban."""
    def __getattr__(self, _):
        return lambda *a, **k: None


def _arche(L, tons, y):
    R = random.Random(12)
    ou = lambda a: (-1.5 * math.cos(a), 0.25 + 2.75 * max(0, math.sin(a)) ** 0.62)
    for i in range(50):
        x, z = ou(PI * i / 49)
        r = R.uniform(0.1, 0.17)
        O.ballon(_Muet(), f"arche{i}", (x + R.uniform(-.12, .12), y + R.uniform(-.13, .1), z + R.uniform(-.1, .1)), r, tons[R.randrange(len(tons))], (x, y, z - r * 1.3))
    for i in range(16):
        a, b = ou(PI * i / 16), ou(PI * (i + 1) / 16)
        ca, cb = [(-math.cos(PI * k / 16) * 0.18, math.sin(PI * k / 16) * 0.18) for k in (i, i + 1)]
        L.forme([(a[0] - ca[0], y - 0.12, a[1] - ca[1]), (b[0] - cb[0], y - 0.12, b[1] - cb[1]), (b[0] + cb[0], y - 0.12, b[1] + cb[1]), (a[0] + ca[0], y - 0.12, a[1] + ca[1])], [(0, 1, 2, 3)])


def anniversaire():
    L = _lieu("anniversaire")
    chambre(L, "#f5e6cb", M.zellige("#f2e8d4", "#127080", "#d9772c", 0.42), ("#f2e8d4", "#127080", "#d9772c"), ("#6b3a1c", "#e0b04a", "#176472"),
            [[(x + s * 2.3, z + 1.32) for x, z in fer(0.75, 1.0)] for s in (-1, 1)], [cintre(1.2, 1.25, 4.1, 1.0)], (), "#f6e8cc")
    F.fenetre("fenetre_droite", 4.1, 1.2, 1.25, 1.0, "cote", 1)
    for s in (-1, 1):
        q = niche(f"niche{s}", 0.85, 1.35, s * 2.3, 1.32, mat=M.zellige("#f2e8d4", "#d9772c", "#127080", 0.1, "xz"))
        O.vase_fleuri(f"vase_niche{s}", (q[0], q[1] - 0.02, q[2]), 0.48, (("#e6a23a", "#f6dfa6"), ("#d9505f", "#f0a6a2"), ("#f3ecdf", "#fbf7ee")), 40 + s, "antique_ceramic_vase_01", 0.17)
    mur("panneau", [cintre(2.3, 1.75)], 0.03, M.zellige("#f2e8d4", "#127080", "#d9772c", 0.2, "xz"), "decor", (0, P - 0.06, 0), 0, 0.004)
    _encadre("panneau_cadre", cintre(2.5, 1.75), cintre(2.3, 1.75, 0, 0.001), (0, P - 0.075, 0), 0, O.OR())
    tons = ("#c23b4c", "#e2a83a", "#1f7a88", "#f0dcc0", "#e58a4a", "#d97f8f")
    _arche(L, tons, P - 0.32)
    E.fanions([(-X + 0.05, 2.6, 3.35), (-1.4, 3.3, 2.95), (0, 3.6, 3.3), (1.4, 3.3, 2.95), (X - 0.05, 2.6, 3.35)], tons)
    E.fanions([(-X + 0.05, 4.7, 3.3), (-1.7, 4.5, 2.98), (0, 4.4, 3.38), (1.7, 4.5, 2.98), (X - 0.05, 4.7, 3.3)], tons[::-1])
    E.buffet(L, "buffet", (0, 4.35), 2.3, 0.72, 0.78)
    avant = set(bpy.data.objects)
    K.gateau_fete(L, (0, 4.3, 0.785))
    _grandit(avant, (0, 4.3, 0.785), 1.4)
    L.tour([(0.4, 0), (0.4, 0.3), (0.2, 0.75), (0, 0.8)], (0, 4.3, 0.785), 10)
    for s in (-1, 1):
        O.plateau(f"plateau{s}", (s * 0.62, 4.3, 0.787), 0.23)
        O.gateaux(f"gateaux{s}", (s * 0.62, 4.3, 0.797), 0.17, 9 + s)
        for k in range(3):
            O.verre(f"verre{s}{k}", (s * (0.92 + 0.08 * (k % 2)), 4.16 + 0.12 * k, 0.787), 0.1, the="#c9572f")
        B.sedari(L, f"sedari{s}", 2.5, (s * (X - 0.45), 3.3, 0), -s * PI / 2, M.velours("#14606c"), O.OR(), (M.velours("#d9772c"), MM.fleurs_tissu("#f3e3c4", "#c9434f", "#2f8088", 0.1), M.velours("#e2b04a")),
                 graine=20 + s, petits=((-0.6, M.velours("#c23b4c"), 0.2), (0.6, M.velours("#e2b04a"), -0.2)))
    T = (("#c23b4c", "#e2b04a"), ("#1f7a88", "#f0dcc0"), ("#e8c15a", "#c23b4c"), ("#f0dcc0", "#1f7a88"), ("#d97f8f", "#f0dcc0"), ("#e58a4a", "#14606c"))
    for k, (x, y, z, d, r) in enumerate(((-1.78, 4.75, 0, (0.44, 0.4, 0.34), 0.2), (-1.74, 4.76, 0.36, (0.3, 0.28, 0.22), -0.25), (-1.5, 4.0, 0, (0.3, 0.3, 0.26), 0.5),
                                         (1.78, 4.75, 0, (0.42, 0.42, 0.4), -0.15), (1.8, 4.73, 0.42, (0.28, 0.3, 0.17), 0.3), (1.5, 3.95, 0, (0.34, 0.26, 0.2), -0.45))):
        K.cadeau(L, f"cadeau{k}", d, (x, y, z), r, *T[k])
    O.ballons(L, "ballons_g", (-2.1, 2.65, 0), 6, tons, 31, 2.1, 0.16, 0.3)
    O.ballons(L, "ballons_d", (2.1, 2.65, 0), 6, tons[::-1], 33, 2.1, 0.16, 0.3)
    B.grand_tapis(L, "tapis", 3.0, 2.3, (0, 2.55, 0), MM.tapis_noue("#c9572f", "#f0cf8a", "#14606c", 0.42), M.tissu("#f0dcae", 0.002))
    z = _gueridon(L, "gueridon", (0, C.TABLE_Y, 0), 0.62, 0.33)
    L.table = (0, C.TABLE_Y, z)
    O.coupe("coupe_table", (-0.2, C.TABLE_Y + 0.16, z), 0.095, 0.11)
    O.dragees("dragees_table", (-0.2, C.TABLE_Y + 0.16, z + 0.078), 0.083, 120, 3, ("#c23b4c", "#e2a83a", "#1f7a88", "#f0dcc0"))
    for k, a in enumerate((0.2, 0.75)):
        O.verre(f"verre_table{k}", (0.26 * math.cos(a), C.TABLE_Y + 0.26 * math.sin(a), z), 0.1, the="#c9572f")
    V.petales("confettis_table", (0, C.TABLE_Y), 0.28, 26, "#c23b4c", z + 0.004, 8)
    or_vert = ("#14606c", "#e2b04a")
    panneau_mural("mural_g", 4.1, -1, or_vert)
    panneau_mural("mural_g2", 2.2, -1, ("#b8432f", "#e2b04a"))
    panneau_mural("mural_d", 2.3, 1, or_vert)
    V.petales("confettis", (0, 2.8), 1.6, 110, "#e2a83a", 0.02, 6)
    V.petales("confettis2", (0, 2.9), 1.6, 110, "#1f7a88", 0.02, 7)
    B.lustre(L, (0, 2.9, 2.62), 1.0, H + 0.14, 150, 3000)
    film.ciel("dore")
    film.panneau("fenetre", 190, 5200, (X + 1.3, 4.1, 2.6), (0, 3.4, 0.6), (1.4, 1.6))
    film.panneau("rebond", 75, 4200, (0, -1.3, 3.2), (0, 3.6, 1.1), (3.4, 1.5))
    F.dehors()
    return L


def reussite():
    L = _lieu("reussite")
    chambre(L, "#f4ecdd", M.zellige("#f1e8d8", "#2a5a8c", "#c9963a", 0.42), ("#f3ebdc", "#1d4a80", "#c9963a"), ("#7a4a28", "#dcb05c", "#2a5688"), [cintre(2.0, 1.75, 0, 0.92)], (), (), "#f1e7d3")
    F.fenetre("fenetre", 0, 2.0, 1.75, 0.92)
    B.tenture(L, "rideaux", -1.75, 1.75, P - 0.2, 3.36, M.velours("#1d3a5c"), O.OR())
    for s in (-1, 1):
        _bibliotheque(L, f"biblio{s}", s * 2.42, s)
        B.sedari(L, f"sedari{s}", 2.1, (s * (X - 0.45), 3.0, 0), -s * PI / 2, M.velours("#7a5a2e"), O.OR(), (M.velours("#1d3a5c"), M.tissu("#e6d7b9"), M.brocart("#1d3a5c", "#d2a34e", 0.1)), graine=30 + s)
    for s in (-1, 1):
        for k, y in enumerate((2.1, 3.7)):
            panneau_mural(f"mural{s}{k}", y, s, ("#1d3a5c", "#d2a34e"))
    _bureau(L, (0, 4.05))
    F.baie(L)
    B.grand_tapis(L, "tapis", 3.0, 2.5, (0, 2.7, 0), MM.tapis_noue("#1f3a5c", "#d8b06a", "#6b2a22", 0.44), M.tissu("#e0c894", 0.002))
    z = _gueridon(L, "gueridon", (0, C.TABLE_Y, 0), 0.62, 0.34)
    L.table = (0, C.TABLE_Y, z)
    B.lustre(L, (0, 2.9, 2.75), 0.95, H + 0.14, 125, 3100)
    fete = ("#1d3f78", "#d8a83e", "#8fb4d6", "#f3ead8")
    zz = _gueridon(L, "gueridon_the", (-1.02, 2.9, 0))
    _service("the", -1.02, 2.9, zz, 1, False)
    zz = K.livres("pile_cote", (-1.03, 2.86, zz + 0.008), 2, 11, 0.25)
    K.toque("toque_cote", (-1.03, 2.84, zz), 0.45, 0.4, k=1.35)
    F.projecteur("spot_toque", (-0.7, 2.0, zz + 1.7), (-1.03, 2.86, zz + 0.05), 24, 3200, 0.34)
    # haut des murs : bandeau de faïence et fanions
    for s in (-1, 1):
        bloc(f"bandeau_haut_fond{s}", (X - 1.5, 0.03, 0.22), (s * (X + 1.5) / 2, P - 0.015, 3.31), M.zellige("#f3ebdc", "#1d4a80", "#c9963a", 0.11, "xz"), "decor", 0.004)
        bloc(f"bandeau_haut_cote{s}", (0.03, P + 1.6, 0.22), (s * (X - 0.015), (P - 1.6) / 2, 3.31), M.zellige("#f3ebdc", "#1d4a80", "#c9963a", 0.11, "yz"), "decor", 0.004)
        E.fanions([(s * 3.12, P - 0.1, 3.16), (s * 2.75, P - 0.12, 2.95), (s * 2.4, P - 0.12, 2.88), (s * 2.05, P - 0.12, 2.95), (s * 1.72, P - 0.1, 3.16)], fete, 0.19, 2)
    zz = _gueridon(L, "gueridon_gateaux", (1.02, 2.9, 0))
    O.plateau("plateau_g", (1.02, 2.9, zz), 0.26)
    O.gateaux("gateaux", (1.02, 2.9, zz + 0.01), 0.2, 9)
    for s in (-1, 1):
        for y in (2.7, 4.6):
            lanterne(f"lanterne{s}{y}", 0.44, O.OR(), "lumieres", (s * 2.6, y, 2.78), 9, 2900)
            cordon(f"chaine{s}{y}", [(s * 2.6, y, 3.22), (s * 2.6, y, H + 0.1)], 0.006, O.OR(), "lumieres")
    for s in (-1, 1):
        O.ballons(L, f"ballons{s}", (s * 1.5, 4.5, 0), 6, fete, 40 + s, 2.05, 0.155, 0.27, "#1d3a5c")
    O.coupe("coupe_dragees", (0.33, 4.2, 0.78), 0.12, 0.13)
    O.dragees("dragees", (0.33, 4.2, 0.875), 0.105, 200, 5, ("#f6efe0", "#8fb4d6", "#dcb45c"))
    F.projecteur("spot_bureau", (-0.3, 2.5, 2.9), (-0.35, 4.0, 0.9), 75, 3000, 0.75)
    ph("potted_plant_02", (-1.75, 4.6, 0), 0.8, 0.4, "vegetation")
    L.boite((0.5, 0.5, 0.9), (-1.75, 4.6, 0.4))
    film.ciel("matin")
    s = bpy.data.lights.new("soleil", "SUN")
    s.energy, s.angle, s.use_temperature, s.temperature = 5.5, math.radians(0.8), True, 5200
    pose("soleil", s, "lumieres").rotation_euler = Vector((0.35, -0.8, -0.62)).to_track_quat("-Z", "Y").to_euler()
    film.panneau("fenetre_jour", 420, 5600, (0, P + 1.2, 5.1), (0, 3.0, 0.3), (2.6, 1.1))
    film.panneau("rebond", 125, 4800, (0, -1.3, 3.2), (0, 3.6, 1.2), (3.4, 1.5))
    return L


def _bibliotheque(L, nom, x, s):
    """Bibliothèque de noyer, garnie de livres sans titre et de cuivres."""
    noyer, l, h, p = M.bois("#74441f", "z", 0.4), 1.12, 2.5, 0.34
    y = P - p / 2 - 0.05
    for sx in (-1, 1):
        bloc(f"{nom}_joue{sx}", (0.045, p, h), (x + sx * l / 2, y, h / 2), noyer, "mobilier", 0.006)
        bloc(f"{nom}_porte{sx}", (l / 2 - 0.05, 0.022, 0.6), (x + sx * l / 4, y - p / 2 + 0.012, 0.45), MM.bois_peint("#5a3219", "#cfa04a", "#1d3f6b", 0.24, "xz", 0.7), "mobilier", 0.006)
        tourne(f"{nom}_poignee{sx}", [(0, 0), (0.014, 0), (0.011, 0.012), (0, 0.016)], O.OR(), "mobilier", (x + sx * 0.06, y - p / 2, 0.47), 16).rotation_euler = (PI / 2, 0, 0)
    bloc(nom + "_dos", (l, 0.02, h), (x, y + p / 2 - 0.01, h / 2), noyer, "mobilier", 0.003)
    bloc(nom + "_corniche", (l + 0.16, p + 0.08, 0.09), (x, y - 0.02, h + 0.03), noyer, "mobilier", 0.03)
    bloc(nom + "_socle", (l + 0.1, p + 0.05, 0.12), (x, y - 0.01, 0.06), noyer, "mobilier", 0.02)
    niveaux = (0.12, 0.78, 1.2, 1.62, 2.04)
    for z in niveaux:
        bloc(f"{nom}_tablette{z}", (l - 0.04, p - 0.02, 0.028), (x, y, z), M.bois("#5a3219", "x", 0.4), "mobilier", 0.005)
    for k, z in enumerate(niveaux[1:]):
        g, z = 50 + k * 3 + (s > 0) * 20, z + 0.015
        if k == 1:
            K.livres(f"{nom}_l{k}", (x - l / 2 + 0.05, y - 0.02, z), 17, g, 0, debout=True)
            ph("brass_vase_02", (x + 0.35, y, z), 0.3, 0.4 * s)
        elif k == 3:
            K.livres(f"{nom}_l{k}", (x - 0.08, y - 0.02, z), 15, g, 0, debout=True)
            K.livres(f"{nom}_p{k}", (x - 0.32, y - 0.01, z), 4, g, 0.1)
        else:
            K.livres(f"{nom}_l{k}", (x - l / 2 + 0.05, y - 0.02, z), 27, g, 0, debout=True)
    L.boite((l + 0.05, p, h + 0.08), (x, y, h / 2 + 0.04))


def _bureau(L, c):
    """Bureau de noyer à caissons, sous-main, livres, toque, diplôme, bouquet."""
    x, y = c
    noyer, l, p, h = M.bois("#7a4826", "x", 0.55), 1.9, 0.78, 0.78
    bloc("bureau_dessus", (l, p, 0.045), (x, y, h - 0.022), noyer, "bureau", 0.014)
    bloc("bureau_ceinture", (l - 0.1, p - 0.08, 0.1), (x, y, h - 0.09), noyer, "bureau", 0.008)
    for s in (-1, 1):
        q = x + s * (l / 2 - 0.3)
        bloc(f"bureau_caisson{s}", (0.46, p - 0.1, h - 0.17), (q, y, (h - 0.17) / 2 + 0.05), noyer, "bureau", 0.01)
        bloc(f"bureau_plinthe{s}", (0.5, p - 0.06, 0.07), (q, y, 0.035), noyer, "bureau", 0.014)
        for r, z0, z1, e, m in ((0.18, 0.14, 0.58, 0.011, noyer), (0.15, 0.17, 0.55, 0.0045, O.OR())):
            cordon(f"bureau_moulure{s}{r}", [(q + a * r, y - p / 2 + 0.046, z) for a, z in ((-1, z0), (1, z0), (1, z1), (-1, z1))], e, m, "bureau", True)
    bloc("bureau_voilette", (l - 1.0, 0.025, 0.48), (x, y - p / 2 + 0.16, 0.44), MM.bois_peint("#5e3519", "#cfa04a", "#1d3f6b", 0.24, "xz", 0.7), "bureau", 0.006)
    L.boite((l, p, h), (x, y, h / 2))
    bloc("sous_main", (0.62, 0.42, 0.006), (x, y - 0.1, h + 0.003), M.velours("#23402f"), "bureau", 0.003)
    z = K.livres("pile_g", (x - 0.52, y + 0.02, h), 5, 3, 0.1)
    K.toque("toque", (x - 0.52, y - 0.02, z), 0.5, 0.56, k=1.7)
    L.boite((0.3, 0.26, z - h + 0.1), (x - 0.52, y, (z + h) / 2 + 0.05))
    K.parchemin("diplome", (x + 0.14, y - 0.17, h + 0.006), 0.7, 0.062, 0.16)
    O.vase_fleuri("bouquet_bureau", (x + 0.7, y + 0.02, h), 0.52, (("#e6c25a", "#f8ecc2"), ("#f3ecdf", "#fbf7ee"), ("#d98f97", "#f7e3de")), 17, "brass_vase_03", 0.21)
    L.tour([(0.1, 0), (0.1, 0.25), (0.24, 0.35), (0.2, 0.55), (0, 0.6)], (x + 0.7, y + 0.02, h), 8)
