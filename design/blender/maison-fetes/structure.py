"""Murs percés, arcades sur colonnes, portes de bois, et la coque commune aux six chambres."""
import math

import bpy
from mathutils import Matrix

import cotes as C
import matieres as M
import matieres_maison as MM
from formes import _outrepasse, arrondir, bloc, cordon, famille, maillage, pose, tourne

PI = math.pi


def cintre(l, droit, x=0.0, z=0.0, n=24):
    """Contour en plein cintre : montants droits puis demi-cercle."""
    r = l / 2
    return [(x - r, z)] + [(x - r * math.cos(PI * i / n), z + droit + r * math.sin(PI * i / n)) for i in range(n + 1)] + [(x + r, z)]


def fer(l, naissance, x=0.0, z=0.0, n=30):
    return [(x + a, z + b) for a, b in _outrepasse(l, naissance, n)]


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def plaque(nom, contours, epais, mat, dans, loc=(0, 0, 0), rot=0.0, biseau=0.01):
    """Plaque percée dans le plan (x, z) local ; sa face avant est à y = 0, l'épaisseur part vers +y."""
    c = bpy.data.curves.new(nom, "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = "2D", "BOTH", max(0.001, epais / 2 - biseau), biseau, 2
    for pts in contours:
        s = c.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, (x, z) in zip(s.points, pts):
            p.co = (x, z, 0, 1)
        s.use_cyclic_u = True
    o = pose(nom, c, dans, mat)
    base = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Translation((0, epais / 2, 0)) @ Matrix.Rotation(PI / 2, 4, "X")
    o.matrix_world = base
    # la matière lit la position monde, pour que les motifs verticaux restent droits
    return o


def en_maillage(o):
    """Courbe -> maillage en coordonnées réelles : les matières « xz » tombent juste."""
    bpy.context.view_layer.update()
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    m.transform(o.matrix_world)
    nom, dans = o.name, o.users_collection[0].name
    mats = list(o.data.materials)
    bpy.data.objects.remove(o)
    n = pose(nom, m, dans)
    if not m.materials:
        for k in mats:
            m.materials.append(k)
    return n


def mur(nom, contours, epais, mat, dans="structure", loc=(0, 0, 0), rot=0.0, biseau=0.01):
    return en_maillage(plaque(nom, contours, epais, mat, dans, loc, rot, biseau))


def colonne(nom, loc, h, r=0.115, mat=None, dans="structure"):
    mat = mat or M.marbre("#e9e1d2")
    tourne(nom, [(0, 0), (r * 1.7, 0), (r * 1.72, 0.05), (r * 1.45, 0.075), (r * 1.6, 0.1), (r * 1.5, 0.13), (r * 1.12, 0.16), (r * 1.03, 0.2),
                 (r, h * 0.45), (r * 0.9, h - 0.36), (r * 1.1, h - 0.345), (r * 1.1, h - 0.32), (r * 0.92, h - 0.3),
                 (r * 1.05, h - 0.2), (r * 1.45, h - 0.12), (r * 1.6, h - 0.09), (0, h - 0.09)], mat, dans, loc, 32)
    for k in range(8):  # feuilles du chapiteau
        a = k * PI / 4
        P = [(math.cos(a) * r * q, math.sin(a) * r * q, z) for q, z in ((0.98, h - 0.29), (1.12, h - 0.22), (1.5, h - 0.14), (1.72, h - 0.13), (1.68, h - 0.16))]
        o = cordon(f"{nom}_feuille{k}", P, r * 0.13, mat, dans)
        o.location = loc
    bloc(f"{nom}_tailloir", (r * 3.7, r * 3.7, 0.09), (loc[0], loc[1], loc[2] + h - 0.045), mat, dans, 0.012)


def _contour_arcade(axes, travee, l, naiss, haut, n):
    """Arcs portés par des colonnes : le mur s'arrête au-dessus des tailloirs."""
    bas = naiss - 0.06
    g, d = axes[0] - travee / 2, axes[-1] + travee / 2
    pts = [(g, bas)]
    for x in axes:
        arc = _outrepasse(l, naiss, n)[1:-1]
        pts += [(x - l / 2, bas)] + [(x + a, b) for a, b in arc] + [(x + l / 2, bas)]
    return pts + [(d, bas), (d, haut), (g, haut)]


def arcade(L, nom, axes, z0, haut, loc, rot, mat, travee=C.TRAVEE, l=C.ARC_L, naiss=C.ARC_NAISS, frise=True, bouts=True):
    """Arcade détaillée et sa forme simple. axes : centres des arcs le long de x local ; loc : face avant."""
    e = C.EPAIS_ARC
    base = Matrix.Translation((loc[0], loc[1], z0)) @ Matrix.Rotation(rot, 4, "Z")
    mur(nom, [_contour_arcade(axes, travee, l, naiss, haut, 34)], e, mat, "structure", (loc[0], loc[1], z0), rot)
    L.perce([_contour_arcade(axes, travee, l, naiss, haut, 28)], base, e)
    plan = "xz" if abs(math.cos(rot)) > 0.5 else "yz"
    for i, x in enumerate(axes):  # archivolte en saillie, claveaux de zellige
        ext, int_ = _outrepasse(l + 0.24, naiss, 34), _outrepasse(l + 0.02, naiss, 34)
        mur(f"{nom}_archivolte{i}", [[(x + a, b) for a, b in ext[1:-1]] + [(x + a, b) for a, b in reversed(int_[1:-1])]], 0.035,
            M.zellige("#efe6d4", "#1c5c66", "#b9772c", 0.12, plan), "decor", tuple(base @ Matrix.Translation((0, -0.03, 0)) @ __import__("mathutils").Vector((0, 0, 0))), rot, 0.006)
    if frise:
        g, d = axes[0] - travee / 2, axes[-1] + travee / 2
        q = base @ __import__("mathutils").Vector((0, -0.025, 0))
        mur(nom + "_frise", [rect(g, d, haut - 0.36, haut - 0.1)], 0.03, MM.stuc("#efe5d3", 0.26, plan), "decor", tuple(q), rot, 0.004)
    n = len(axes)
    for i in range(0 if bouts else 1, n + (1 if bouts else 0)):
        x = axes[0] - travee / 2 + i * travee
        p = base @ __import__("mathutils").Vector((x, e / 2, 0))
        colonne(f"{nom}_col{i}", tuple(p), naiss - 0.06)
        L.tour([(0.13, 0), (0.115, 0.2), (0.105, naiss - 0.36), (0.2, naiss - 0.1), (0.2, naiss - 0.06)], tuple(p), 8)


def porte(L, nom, x, y, z, bois="#6b3d20", motif="#c9983f", fond="#1f5a50", carreaux=("#f0e6d2", "#0f5b74", "#c98a2b")):
    """Porte à deux battants fermée, encadrée de marbre et de zellige. y : nu du mur."""
    l, d = C.PORTE_L, C.PORTE_DROIT
    or_ = M.laiton("#c9974a", 0.5)
    mur(f"{nom}_cadre", [cintre(l + 0.3, d, x, z), cintre(l, d, x, z - 0.001)], 0.12, M.marbre("#eee6d8"), "portes", (0, y - 0.05, 0), 0, 0.012)
    mur(f"{nom}_zellige", [rect(x - l / 2 - 0.34, x + l / 2 + 0.34, z, z + C.PORTE_H + 0.36), cintre(l + 0.28, d, x, z - 0.001)], 0.03,
        M.zellige(*carreaux, 0.15, "xz"), "portes", (0, y - 0.022, 0), 0, 0.003)
    mur(f"{nom}_moulure", [rect(x - l / 2 - 0.39, x + l / 2 + 0.39, z, z + C.PORTE_H + 0.41), rect(x - l / 2 - 0.34, x + l / 2 + 0.34, z - 0.001, z + C.PORTE_H + 0.36)],
        0.05, M.bois("#4a2a17", "z"), "portes", (0, y - 0.045, 0), 0, 0.008)
    bloc(f"{nom}_seuil", (l + 0.3, 0.42, 0.05), (x, y + 0.08, z + 0.005), M.marbre("#ddd3c2"), "portes", 0.012)
    yb = y + 0.13
    for c in (-1, 1):  # battants : arc coupé en deux, panneaux moulurés, clous
        r, P = l / 2 - 0.012, []
        for i in range(25):
            a = PI / 2 * i / 24
            P.append((x + c * r * math.cos(a), z + d + r * math.sin(a)))
        P = [(x + c * 0.006, z + 0.02), (x + c * r, z + 0.02)] + P + [(x + c * 0.006, z + d + r)]
        mur(f"{nom}_battant{c}", [P if c > 0 else P[::-1]], 0.06, MM.bois_peint(bois, motif, fond, 0.26, "xz", 0.9), "portes", (0, yb, 0), 0, 0.006)
        cx = x + c * l / 4
        for z0, z1 in ((0.14, 0.72), (0.84, 1.78)):
            K = [(cx - 0.25, yb - 0.012, z + z0), (cx + 0.25, yb - 0.012, z + z0), (cx + 0.25, yb - 0.012, z + z1), (cx - 0.25, yb - 0.012, z + z1)]
            cordon(f"{nom}_panneau{c}{z0}", K, 0.013, M.bois(bois, "z", 0.4), "portes", True)
            K = [(cx + (a - cx) * 0.8, b + 0.004, (k - z - (z0 + z1) / 2) * 0.88 + z + (z0 + z1) / 2) for a, b, k in K]
            cordon(f"{nom}_filet{c}{z0}", K, 0.005, or_, "portes", True)
        for zc in (0.08, 0.78, 1.84):
            for k in range(6):
                bouton(f"{nom}_clou", (cx - 0.24 + k * 0.096, yb, z + zc), 0.013, or_, "portes")
        H = [(x + c * 0.12 + 0.05 * math.cos(6.283 * k / 20), yb - 0.03, z + 1.12 + 0.05 * math.sin(6.283 * k / 20)) for k in range(20)]
        cordon(f"{nom}_anneau{c}", H, 0.008, or_, "portes", True)
        bouton(f"{nom}_rosace", (x + c * 0.12, yb, z + 1.17), 0.03, or_, "portes")
    bloc(f"{nom}_couvre", (0.05, 0.03, d + 0.3), (x, yb - 0.01, z + d / 2 + 0.17), M.bois(bois, "z", 0.4), "portes", 0.01)


_BOUTONS = {}


def bouton(nom, loc, r, mat, dans):
    """Clou ou bouton rond : un seul maillage partagé par taille et matière."""
    m = _BOUTONS.get((r, mat.name))
    if not m:
        prof = [(math.cos(t) * r, math.sin(t) * r * 0.7) for t in (0, 0.4, 0.8, 1.2)] + [(0, r * 0.7)]
        S = [(p * math.cos(k * PI / 6), -h, p * math.sin(k * PI / 6)) for p, h in prof for k in range(12)]
        F = [(j * 12 + k, j * 12 + (k + 1) % 12, (j + 1) * 12 + (k + 1) % 12, (j + 1) * 12 + k) for j in range(4) for k in range(12)]
        m = maillage("bouton", S, F, True)
        m.materials.append(mat)
        _BOUTONS[(r, mat.name)] = m
    return pose(nom, m, dans, None, loc)


def chambre(L, chaux="#eadfca", sol=None, carreaux=("#f0e9da", "#0f5b74", "#c98a2b"), plafond=("#5a3018", "#c9983f", "#1f5a50"),
            fond=(), droite=(), gauche=(), stuc="#efe4d0", dessous="xy"):
    """Coque d'une chambre. fond, gauche, droite : ouvertures (contours en coordonnées le long du mur, z)."""
    l, p, h, e = C.CH_L, C.CH_P, C.CH_H, 0.3
    m = M.enduit(chaux, 0.7)
    y0 = -1.6
    bloc("sol", (l + 0.6, p - y0 + 0.3, 0.1), (0, (p + y0) / 2, -0.05), sol or M.zellige("#e9e0cf", "#2b5f6e", "#8c4a2f", 0.42), "structure")
    L.plan((-l / 2, y0, 0), (l / 2, y0, 0), (l / 2, p, 0), (-l / 2, p, 0))
    # fond : x local = x. Côtés : x local = y du lieu
    mur("mur_fond", [rect(-l / 2 - e, l / 2 + e, -0.02, h + 0.1), *fond], e, m, loc=(0, p, 0))
    L.perce([rect(-l / 2, l / 2, 0, h), *[c for c in fond]], Matrix.Translation((0, p, 0)), 0.28)
    for c, trous in ((-1, gauche), (1, droite)):
        # rot tel que x local -> +y (gauche) ; face avant tournée vers l'intérieur
        rot = PI / 2 if c < 0 else -PI / 2
        K = [[((u if c < 0 else -u), z) for u, z in t] for t in trous]
        g = rect(y0, p, -0.02, h + 0.1) if c < 0 else rect(-p, -y0, -0.02, h + 0.1)
        mur(f"mur_cote{c}", [g, *K], e, m, loc=(c * l / 2, 0, 0), rot=rot)
        g = rect(y0, p, 0, h) if c < 0 else rect(-p, -y0, 0, h)
        L.perce([g, *[k for k in K]], Matrix.Translation((c * l / 2, 0, 0)) @ Matrix.Rotation(rot, 4, "Z"), 0.28)
    for c, trous in ((0, fond), (-1, gauche), (1, droite)):  # fond simple derrière chaque ouverture : pas de vide sur le site
        for t in trous:
            (u0, u1), (z0, z1) = [(min(k) - 0.02, max(k) + 0.02) for k in zip(*t)]
            L.plan(*[(u, p + 0.27, z) if c == 0 else (c * (l / 2 + 0.27), u, z) for u, z in ((u0, z0), (u1, z0), (u1, z1), (u0, z1))])
    b = bloc("mur_seuil", (l + 0.6, 0.1, h + 0.1), (0, y0, h / 2), m, "structure")
    b.visible_camera = False
    # soubassement de zellige, bandeau, frise de stuc
    s = C.SOUBASSEMENT
    coupe = lambda trous: [(min(u for u, _ in t) - 0.02, max(u for u, _ in t) + 0.02) for t in trous if min(z for _, z in t) < s]

    def bandes(a, b_, trous):
        x, R = a, []
        for g_, d_ in sorted(coupe(trous)):
            R.append((x, g_))
            x = d_
        return [k for k in R + [(x, b_)] if k[1] - k[0] > 0.03]

    for nom, a, b_, trous, axe in (("fond", -l / 2, l / 2, fond, "x"), ("g", y0, p, gauche, "y"), ("d", y0, p, droite, "y")):
        def au_mur(u0, u1, ep, z0, z1, mat, k, r=0.004):
            u, w = (u0 + u1) / 2, u1 - u0
            if axe == "x":
                bloc(f"{k}_{nom}", (w, ep, z1 - z0), (u, p - ep / 2, (z0 + z1) / 2), mat, "decor", r)
            else:
                sg = -1 if nom == "g" else 1
                bloc(f"{k}_{nom}", (ep, w, z1 - z0), (sg * (l / 2 - ep / 2), u, (z0 + z1) / 2), mat, "decor", r)
        plan = "xz" if axe == "x" else "yz"
        for u0, u1 in bandes(a, b_, trous):
            au_mur(u0, u1, 0.03, 0, s, M.zellige(*carreaux, 0.16, plan), "faience")
            au_mur(u0, u1, 0.045, s, s + 0.05, M.bois("#4a2a17", "xy"[axe == "y"]), "bandeau", 0.012)
            au_mur(u0, u1, 0.05, 0, 0.09, M.marbre("#d9cfbd"), "plinthe", 0.01)
        au_mur(a, b_, 0.035, h - 0.52, h - 0.14, MM.stuc(stuc, 0.36, plan), "frise")
        au_mur(a, b_, 0.055, h - 0.56, h - 0.52, m, "listel", 0.014)
        au_mur(a, b_, 0.12, h - 0.14, h + 0.02, M.bois(plafond[0], "xy"[axe == "y"]), "corniche", 0.03)
    # cadre de stuc sculpté autour de chaque ouverture
    for c, trous in ((0, fond), (-1, gauche), (1, droite)):
        for k, t in enumerate(trous):
            sg = -1 if c > 0 else 1
            u0, u1 = sorted((sg * min(u for u, _ in t), sg * max(u for u, _ in t)))
            ht = max(z for _, z in t)
            loc, rot = ((0, p - 0.03, 0), 0) if c == 0 else ((c * (l / 2 - 0.03), 0, 0), -c * PI / 2)
            pl, bas, haut = "xz" if c == 0 else "yz", s + 0.055, min(h - 0.57, ht + 0.38)
            cadre = [rect(u0 - 0.36, u1 + 0.36, bas, haut), rect(u0 - 0.14, u1 + 0.14, bas + 0.002, ht + 0.13)]
            if ht + 0.13 > haut - 0.04:  # fenêtre haute : deux montants, sinon les contours se croisent et la bouchent
                cadre = [rect(u0 - 0.36, u0 - 0.14, bas, haut), rect(u1 + 0.14, u1 + 0.36, bas, haut)]
            mur(f"alfiz{c}{k}", cadre, 0.03, MM.stuc(stuc, 0.22, pl), "decor", loc, rot, 0.006)
            mur(f"alfiz_bord{c}{k}", [rect(u0 - 0.4, u1 + 0.4, bas, haut + 0.04), rect(u0 - 0.36, u1 + 0.36, bas + 0.002, haut)], 0.05, m, "decor", loc, rot, 0.014)
    # plafond de bois peint à caissons
    bloc("plafond", (l + 1.2, p - y0 + 0.8, 0.08), (0, (p + y0) / 2 + 0.2, h + 0.18), MM.bois_peint(*plafond[:3], 0.62, "xy", 0.8, *plafond[3:]), "structure")
    n = 9
    for i in range(n + 1):
        bloc(f"poutre_{i:02d}", (0.12, p - y0, 0.16), (-l / 2 + 0.06 + i * (l - 0.12) / n, (p + y0) / 2, h + 0.07), M.bois(plafond[0], "y"), "structure", 0.014)
    for j in range(5):
        y = 0.4 + j * 1.16
        bloc(f"traverse_{j}", (l, 0.07, 0.09), (0, y, h + 0.1), M.bois(plafond[0], "x"), "structure", 0.01)
    L.plan((-l / 2, y0, h), (-l / 2, p, h), (l / 2, p, h), (l / 2, y0, h))


def niche(nom, l, droit, x, z, prof=0.24, axe="fond", c=1, mat=None):
    """Fond d'une niche percée dans un mur, avec son tapis de zellige ou d'enduit. Rend le centre du fond."""
    p, e = C.CH_P, 0.03
    h = droit + l / 2
    if axe == "fond":
        bloc(f"{nom}_dos", (l + 0.1, e, h + 0.1), (x, p + prof + e / 2, z + h / 2), mat, "decor")
        return (x, p + prof * 0.5, z)
    bloc(f"{nom}_dos", (e, l + 0.1, h + 0.1), (c * (C.CH_L / 2 + prof + e / 2), x, z + h / 2), mat, "decor")
    return (c * (C.CH_L / 2 + prof * 0.5), x, z)
