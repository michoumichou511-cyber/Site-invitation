"""Meubles : trônes, sedari, karakou sur mannequin sans tête, tables, tentures, lustre, berceau, bureau."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import matieres as M
import matieres_maison as MM
from formes import _outrepasse, banquette, bloc, cordon, coussin, maillage, pose, rideau, tapis, tourne
from objets import OR
from outils import modele, ph, place, teinte_modele
from structure import cintre, mur, rect

PI = math.pi


def lofte(nom, anneaux, mat, dans, loc=(0, 0, 0), rot=0.0, n=96, plis=None, fermer=True):
    """Peau tendue sur des ellipses : anneaux = [(z, rx, ry, cy), …]. plis = f(a, t) -> facteur de rayon."""
    S = []
    for j, (z, rx, ry, cy) in enumerate(anneaux):
        t = j / (len(anneaux) - 1)
        for i in range(n):
            a = 6.28318 * i / n
            k = plis(a, t) if plis else 1
            S.append((rx * k * math.cos(a), cy + ry * k * math.sin(a), z))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(anneaux) - 1) for i in range(n)]
    if fermer:
        F += [tuple(range(n - 1, -1, -1)), tuple(range(len(S) - n, len(S)))]
    return pose(nom, maillage(nom, S, F, True), dans, mat, loc, (0, 0, rot))


def lisse(P, n=6):
    """Points intermédiaires adoucis (Catmull-Rom) pour des anneaux ou des chemins."""
    P = [Vector(p) for p in P]
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]


def _dore_fauteuil(nom, tissu):
    teinte_modele(nom, lambda a, p, s: MM.velours_or(a, p, s, tissu))


def trone(L, nom, loc, rot=0.0, tissu="#5d1020", l=0.96, droit=0.95):
    """Fauteuil doré à très haut dossier capitonné, fronton sculpté."""
    if not any(k == nom.split("_")[0] for k in trone.faits):
        _dore_fauteuil("ArmChair_01", tissu)
        trone.faits.add(nom.split("_")[0])
    ph("ArmChair_01", loc, 1.06, rot, "mobilier")
    B = place(loc, rot)
    or_, vel = OR(), M.velours(tissu)
    y, ri, zc = 0.27, l / 2 - 0.08, 0.53 + droit
    ht = zc + l / 2  # sommet du cadre
    ext, dedans = cintre(l, zc - 0.45, 0, 0.45), cintre(2 * ri, droit, 0, 0.53)
    P = tuple(B @ Vector((0, y, 0)))
    mur(nom + "_cadre", [ext, dedans], 0.075, or_, "mobilier", P, rot, 0.02)
    # capitonnage : bosses entre les boutons
    S, F, nx, nz = [], [], 56, 120
    for j in range(nz + 1):
        z = 0.5 + (droit + ri + 0.03) * j / nz
        for i in range(nx + 1):
            x = (i / nx - 0.5) * 2 * (ri + 0.02)
            r = math.hypot(x, max(0, z - zc)) / (ri + 0.01)
            u, v = x / 0.128, (z - 0.6) / 0.16
            d = min(math.hypot(u - k - (0.5 if m % 2 else 0), (v - m) * 1.25) for k in range(-4, 5) for m in range(int(v) - 1, int(v) + 3))
            bosse = 0.05 * min(1, d / 0.55) ** 0.6 * max(0, 1 - r ** 6)
            S.append((x, y + 0.045 - bosse, z))
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)
         if math.hypot(S[j * (nx + 1) + i][0], max(0, S[j * (nx + 1) + i][2] - zc)) < ri + 0.025]
    pose(nom + "_capiton", maillage(nom + "_capiton", S, F, True), "mobilier", vel, loc, (0, 0, rot))
    for m in range(9):
        for k in range(-3, 4):
            x, z = (k + (0.5 if m % 2 else 0)) * 0.128, 0.6 + m * 0.16
            if math.hypot(x, max(0, z - zc)) < ri - 0.03:
                q = B @ Vector((x, y + 0.03, z))
                tourne(f"{nom}_bouton{m}{k}", [(0, 0), (0.011, 0), (0.008, 0.006), (0, 0.008)], or_, "mobilier", tuple(q), 14).rotation_euler = (PI / 2, 0, rot)
    # fronton : volutes, palmette, perles
    def volute(cx, cz, r, sens, tours=1.6, n=44):
        return [tuple(B @ Vector((cx + sens * r * (1 - 0.8 * i / n) * math.cos(tours * 2 * PI * i / n), y + 0.02, cz + r * (1 - 0.8 * i / n) * math.sin(tours * 2 * PI * i / n)))) for i in range(n)]
    for s in (-1, 1):
        cordon(f"{nom}_volute{s}", volute(s * 0.17, ht + 0.06, 0.085, -s), 0.017, or_, "mobilier")
        cordon(f"{nom}_volute2{s}", volute(s * 0.33, ht - 0.05, 0.06, -s), 0.013, or_, "mobilier")
    for k in range(-3, 4):
        a = k * 0.32
        cordon(f"{nom}_palme{k}", [tuple(B @ Vector((q * math.sin(a), y + 0.02 - 0.02 * q / 0.24, ht - 0.01 + q * math.cos(a)))) for q in (0, 0.08, 0.16, 0.24 - abs(k) * 0.022)], 0.017, or_, "mobilier")
    for i in range(46):  # perles sur le tour
        a = PI * i / 45
        q = B @ Vector((-(l / 2 - 0.04) * math.cos(a), y - 0.006, zc + (l / 2 - 0.04) * math.sin(a)))
        tourne(f"{nom}_perle", [(0, 0), (0.009, 0.002), (0.0075, 0.007), (0, 0.009)], or_, "mobilier", tuple(q), 10).rotation_euler = (PI / 2, 0, rot)
    coussin(nom + "_coussin", 0.42, 0.34, 0.15, M.brocart("#6b1524", "#d2a34e", 0.1), "mobilier", tuple(B @ Vector((0, 0.1, 0.62))), (-0.3, 0, rot), 4, or_)
    L.boite((0.8, 0.74, 0.66), tuple(B @ Vector((0, -0.05, 0.31))), rot)
    L.boite((l, 0.1, ht - 0.4), tuple(B @ Vector((0, y + 0.02, (ht + 0.4) / 2))), rot)


trone.faits = set()


def sedari(L, nom, l, loc, rot, mat, dossier, coussins, bois_=None, prof=0.8, graine=1, petits=()):
    """Banquette de salon et ses coussins ; façade de bois à arcatures."""
    bois_ = bois_ or M.bois("#54301a", "x", 0.35)
    banquette(nom, l, mat, dossier, bois_, loc, rot, prof, "mobilier", graine, coussins)
    B, n = place(loc, rot), max(3, round(l / 0.42))
    for i in range(n):  # petits arcs sculptés sur la façade
        x = (i + 0.5) * l / n - l / 2
        P = [tuple(B @ Vector((x + a, -prof / 2 - 0.004, 0.035 + b))) for a, b in _outrepasse(0.2, 0.07, 14)]
        cordon(f"{nom}_arcature{i}", P, 0.007, OR(), "mobilier")
    for k, (x, m, inc) in enumerate(petits):
        coussin(f"{nom}_petit{k}", 0.4, 0.4, 0.17, m, "mobilier", tuple(B @ Vector((x, 0.03, 0.6))), (-0.42, 0.12 * (-1) ** k, rot + inc), graine * 9 + k, OR())
    L.boite((l, prof, 0.43), tuple(B @ Vector((0, 0, 0.215))), rot)
    L.boite((l, 0.24, 0.5), tuple(B @ Vector((0, prof / 2 - 0.13, 0.62))), rot)


def karakou(L, nom, loc, rot=0.0, veste="#4a0f1e", jupe="#e7d6b4"):
    """Karakou : veste de velours brodée d'or posée sur un mannequin sans tête, longue jupe de soie."""
    or_, B = OR(), place(loc, rot)
    vel = M.velours(veste)
    soie = MM.soie(jupe)
    tourne(nom + "_pied", [(0, 0), (0.2, 0), (0.21, 0.02), (0.05, 0.06), (0.03, 0.12), (0.03, 0.9), (0, 0.9)], M.bois("#4a2a17", "z", 0.4), "costume", loc, 32)
    # jupe à godets
    R = random.Random(5)
    ph_ = [R.uniform(0, 6) for _ in range(3)]
    plis = lambda a, t: 1 + (1 - t) ** 0.8 * (0.085 * math.sin(11 * a + ph_[0]) + 0.05 * math.sin(17 * a + ph_[1]) + 0.03 * math.sin(5 * a))
    A = lisse([(0.02, 0.43, 0.40, 0), (0.3, 0.385, 0.35, 0), (0.62, 0.30, 0.255, 0), (0.86, 0.215, 0.165, 0), (1.0, 0.16, 0.12, 0)][:0] or
              [Vector((0.02, 0.43, 0.40)), Vector((0.3, 0.385, 0.35)), Vector((0.62, 0.30, 0.255)), Vector((0.86, 0.215, 0.165)), Vector((1.02, 0.15, 0.115))], 9)
    lofte(nom + "_jupe", [(p[0], p[1], p[2], 0) for p in A], soie, "costume", loc, rot, 260, plis, False)
    # veste : basque évasée, taille, poitrine, épaules, col
    A = lisse([Vector(p) for p in ((0.86, 0.222, 0.175), (0.93, 0.186, 0.142), (1.02, 0.158, 0.12), (1.12, 0.172, 0.132), (1.24, 0.196, 0.152), (1.34, 0.2, 0.128), (1.41, 0.182, 0.1), (1.45, 0.11, 0.078), (1.475, 0.066, 0.062))], 7)
    lofte(nom + "_veste", [(p[0], p[1], p[2], 0) for p in A], vel, "costume", loc, rot, 120, lambda a, t: 1 + 0.02 * max(0, 1 - t * 4) * math.sin(9 * a), False)
    tourne(nom + "_cou", [(0.058, 1.465), (0.056, 1.54), (0.05, 1.555), (0, 1.56)], M.bois("#7a4e2c", "z", 0.4), "costume", loc, 32)
    # manches : tubes le long d'un bras un peu écarté
    for s in (-1, 1):
        C = lisse([Vector(p) for p in ((s * 0.165, 0.0, 1.385), (s * 0.235, -0.005, 1.33), (s * 0.275, -0.02, 1.18), (s * 0.29, -0.06, 1.04), (s * 0.27, -0.13, 0.9))], 9)
        S, n = [], 36
        for j, c in enumerate(C):
            t = j / (len(C) - 1)
            d = (C[min(j + 1, len(C) - 1)] - C[max(0, j - 1)]).normalized()
            u = d.cross(Vector((0, 1, 0))).normalized()
            v = d.cross(u)
            r = 0.078 - 0.03 * t + 0.012 * max(0, t - 0.8) * 5
            for i in range(n):
                a = 6.28318 * i / n
                k = r * (1 + 0.035 * math.sin(j * 1.1 + 3 * math.cos(a)) * (0.3 + t))
                S.append(tuple(c + u * k * math.cos(a) + v * k * math.sin(a)))
        F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(C) - 1) for i in range(n)]
        pose(f"{nom}_manche{s}", maillage(nom + "_manche", S, F, True), "costume", vel, loc, (0, 0, rot))
        bout = S[-n:]
        for dz, rr in ((0, 0.006), (0.012, 0.004)):
            cordon(f"{nom}_galon_manche{s}{dz}", [tuple(B @ (Vector(p) + Vector((0, 0, dz)))) for p in bout], rr, or_, "costume", True)
    # galons : bords de la veste, col, devant ; fleurs de fil d'or
    y = lambda z: next((-(p[2]) for p in A if p[0] >= z), -0.1)
    dev = lambda x, z: tuple(B @ Vector((x, y(z) * math.sqrt(max(0.05, 1 - (x / 0.2) ** 2)) - 0.004, z)))
    for x in (-0.012, 0.012, -0.03, 0.03):
        cordon(f"{nom}_devant{x}", [dev(x, 0.88 + 0.55 * i / 30) for i in range(31)], 0.0035, or_, "costume")
    for z, r in ((0.862, 0.006), (0.885, 0.003), (1.473, 0.005), (1.445, 0.003)):
        p = min(A, key=lambda q: abs(q[0] - z))
        cordon(f"{nom}_bord{z}", [tuple(B @ Vector(((p[1] + 0.003) * math.cos(6.28318 * i / 60), (p[2] + 0.003) * math.sin(6.28318 * i / 60), z))) for i in range(60)], r, or_, "costume", True)
    for s in (-1, 1):
        for k, z in enumerate((0.96, 1.08, 1.2, 1.31)):
            r = 0.026 + 0.006 * k
            cordon(f"{nom}_rosace{s}{k}", [dev(s * (0.066 + 0.01 * k) + r * math.cos(t) * (0.75 + 0.25 * math.cos(6 * t)), z + r * math.sin(t) * (0.75 + 0.25 * math.cos(6 * t))) for t in [6.28318 * i / 48 for i in range(48)]], 0.0024, or_, "costume", True)
    for i in range(9):  # boutons
        q = dev(0, 0.92 + 0.055 * i)
        tourne(f"{nom}_bouton{i}", [(0, 0), (0.008, 0.001), (0.006, 0.008), (0, 0.01)], or_, "costume", q, 12).rotation_euler = (PI / 2, 0, rot)
    cordon(nom + "_ourlet", [tuple(B @ Vector((0.432 * plis(6.28318 * i / 240, 0) * math.cos(6.28318 * i / 240), 0.402 * plis(6.28318 * i / 240, 0) * math.sin(6.28318 * i / 240), 0.03))) for i in range(240)], 0.006, or_, "costume", True)
    L.tour([(0.43, 0), (0.3, 0.62), (0.16, 1.0), (0.2, 1.3), (0.07, 1.46), (0, 1.56)], loc, 10)


def table_octogonale(L, nom, loc, r=0.42, h=0.44, plateau_=True):
    """Table basse à huit pans, arcatures de bois découpé, grand plateau de laiton."""
    noyer, ivoire = M.bois("#5a3219", "z", 0.35), M.bois("#d9c39a", "z", 0.3)
    B = place(loc)
    l = 2 * r * 0.86 * math.sin(PI / 8)
    q = r * 0.86 * math.cos(PI / 8)
    for k in range(8):
        a = (k + 0.5) * PI / 4
        p = B @ Vector((q * math.cos(a), q * math.sin(a), 0))
        mur(f"{nom}_pan{k}", [rect(-l / 2, l / 2, 0, h), [(x, z + 0.0) for x, z in _outrepasse(l * 0.62, h * 0.42, 20)]][:2], 0.02, noyer, "mobilier", tuple(p), a - PI / 2 + PI, 0.003)
        cordon(f"{nom}_marq{k}", [tuple(Matrix.Translation(p) @ Matrix.Rotation(a + PI / 2, 4, "Z") @ Vector((x, -0.003, z))) for x, z in _outrepasse(l * 0.74, h * 0.42, 20)], 0.0035, ivoire, "mobilier")
        cordon(f"{nom}_marqh{k}", [tuple(Matrix.Translation(p) @ Matrix.Rotation(a + PI / 2, 4, "Z") @ Vector((x, -0.003, h - 0.03))) for x in (-l * 0.44, l * 0.44)], 0.0035, ivoire, "mobilier")
    t = tourne(nom + "_dessus", [(0, h), (r * 0.9, h), (r * 0.94, h + 0.008), (r * 0.94, h + 0.018), (r * 0.9, h + 0.024), (0, h + 0.024)], noyer, "mobilier", loc, 8)
    t.rotation_euler.z = 0
    L.tour([(r * 0.8, 0), (r * 0.8, h), (r, h + 0.03), (0, h + 0.03)], loc, 12)
    if plateau_:
        from objets import plateau
        return plateau(nom + "_plateau", (loc[0], loc[1], loc[2] + h + 0.024), r)
    return loc[2] + h + 0.024


def console(L, nom, loc, rot, l=1.25, ton=None):
    """Console sculptée Poly Haven, dorée."""
    if ton and not console.faite:
        teinte_modele("ClassicConsole_01", lambda a, p, s: MM.velours_or(a, p, s, "#5d1020", 0.95, ton))
        console.faite = True
    _, d = ph("ClassicConsole_01", loc, None, rot, "mobilier", None, l)
    L.boite((d.x, d.y, 0.12), tuple(place(loc, rot) @ Vector((0, 0, d.z - 0.06))), rot)
    return loc[2] + d.z


console.faite = False


def lustre(L, loc, haut, plafond, watts=95, kelvin=2700):
    """Lustre à bougies ; loc = bas du lustre."""
    _, d = ph("Chandelier_03", loc, haut, 0.2, "lumieres")
    for k in range(5):
        a = k * 2 * PI / 5
        l = bpy.data.lights.new("lustre", "POINT")
        l.energy, l.shadow_soft_size, l.use_temperature, l.temperature = watts / 5, 0.05, True, kelvin
        pose("lustre", l, "lumieres", None, (loc[0] + d.x * 0.36 * math.cos(a), loc[1] + d.x * 0.36 * math.sin(a), loc[2] + haut * 0.62))
    k = haut / 1.0406  # flammes au bout des dix-huit bougies du modèle
    for r, bout, nb, dec in ((0.234, 0.584, 6, 0.0), (0.352, 0.661, 12, 0.235)):
        for i in range(nb):
            a, h = 0.2 + dec + i * 2 * PI / nb, 0.05 * haut
            tourne("lustre_flamme", [(0, 0), (h * 0.13, h * 0.1), (h * 0.18, h * 0.3), (h * 0.12, h * 0.62), (h * 0.04, h * 0.9), (0, h)], M.lueur(2100, 16), "flammes",
                   (loc[0] + r * k * math.cos(a), loc[1] + r * k * math.sin(a), loc[2] + haut - bout * k), 12)
    if loc[2] + haut < plafond:
        cordon("lustre_chaine", [(loc[0], loc[1], loc[2] + haut - 0.02), (loc[0], loc[1], plafond)], 0.012, OR(), "lumieres")
    L.tour([(0, 0), (d.x * 0.45, haut * 0.3), (d.x * 0.45, haut * 0.55), (0.04, haut * 0.7), (0.03, haut)], loc, 8)


def tenture(L, nom, x0, x1, y, h, mat, galon, doublure=None):
    """Deux pans retenus par des embrasses et un lambrequin en festons, devant le mur du fond."""
    l = x1 - x0
    for s in (-1, 1):
        lp = l * 0.36
        o = rideau(f"{nom}_pan{s}", lp, h - 0.05, mat, "textile", (0, 0, 0), 0, 8, 1.25, 7 + s)
        for v in o.data.vertices:  # l'embrasse tire vers l'extérieur
            v.co.x *= -s * -1 if s > 0 else 1
        if s > 0:
            o.data.flip_normals()
            for v in o.data.vertices:
                v.co.x *= -1
        o.location = ((x0 + lp / 2) if s < 0 else (x1 - lp / 2), y, 0.02)
        L.boite((lp * 0.55, 0.14, h), ((x0 + lp * 0.28) if s < 0 else (x1 - lp * 0.28), y, h / 2))
    n = max(3, round(l / 0.62))
    S, F, nu, nv = [], [], n * 26, 22
    for j in range(nv + 1):
        for i in range(nu + 1):
            u = i / nu * n
            f = abs(math.sin(PI * (u % 1)))
            chute = 0.2 + 0.26 * f
            v = j / nv
            S.append((x0 + l * i / nu, y - 0.12 - 0.05 * f * math.sin(PI * v) - 0.018 * math.sin(v * 22 + 5 * f), h - chute * v))
    F = [(j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1) for j in range(nv) for i in range(nu)]
    o = pose(nom + "_lambrequin", maillage(nom + "_lambrequin", S, F, True), "textile", mat)
    o.modifiers.new("épaisseur", "SOLIDIFY").thickness = 0.006
    bas = [S[nv * (nu + 1) + i] for i in range(nu + 1)]
    cordon(nom + "_galon", bas, 0.012, galon, "textile")
    c = bpy.data.curves.new(nom + "_franges", "CURVE")
    c.dimensions, c.bevel_depth = "3D", 0.0022
    for x, yy, z in bas[::1]:
        s = c.splines.new("POLY")
        s.points.add(1)
        s.points[0].co, s.points[1].co = (x, yy, z, 1), (x, yy, z - 0.055, 1)
    pose(nom + "_franges", c, "textile", galon)
    bloc(nom + "_tringle", (l + 0.12, 0.16, 0.1), ((x0 + x1) / 2, y - 0.06, h + 0.04), OR(), "textile", 0.025)
    L.boite((l, 0.1, 0.42), ((x0 + x1) / 2, y - 0.12, h - 0.2))


def grand_tapis(L, nom, l, p, loc, mat, bordure, rot=0.0, graine=0):
    tapis(nom, l, p, mat, bordure, loc=loc, rot=rot, graine=graine)


def pouf(L, nom, loc, r, mat):
    """Pouf rond à côtes, bouton central."""
    S, n, m = [], 96, 20
    for j in range(m + 1):
        t = PI * j / m
        for i in range(n):
            a = 6.28318 * i / n
            k = 1 - 0.05 * abs(math.cos(6 * a)) ** 10 * math.sin(t)
            e = 0.35
            c, s_ = math.cos(t), math.sin(t)
            S.append((r * k * abs(s_) ** (1 - e) * math.cos(a), r * k * abs(s_) ** (1 - e) * math.sin(a), 0.2 - 0.2 * math.copysign(abs(c) ** (1 - e * 0.4), c)))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)]
    pose(nom, maillage(nom, S, F, True), "mobilier", mat, loc)
    for z in (0.14, 0.26):
        cordon(f"{nom}_galon{z}", [(loc[0] + r * 1.002 * math.cos(6.28318 * i / 64), loc[1] + r * 1.002 * math.sin(6.28318 * i / 64), loc[2] + z) for i in range(64)], 0.006, OR(), "mobilier", True)
    tourne(nom + "_bouton", [(0, 0), (0.03, 0), (0.024, 0.012), (0, 0.016)], OR(), "mobilier", (loc[0], loc[1], loc[2] + 0.395), 20)
    L.tour([(r * 0.8, 0), (r, 0.12), (r, 0.28), (r * 0.7, 0.39), (0, 0.4)], loc, 10)
