"""Vues réalistes d'Alger, prises aux caméras du trajet (cotes.py), projetées ensuite sur la forme légère du site.
  blender -b -P rendre.py -- construire <jour|soir>              → D:/louloua-ville-tmp/blender/alger-<moment>.blend
  blender -b -P rendre.py -- ciel                               → ciel-jour.png, ciel-soir.png
  blender -b -P rendre.py -- vue <moment défilement> <jour|soir> <largeur> <échantillons> [passes]   → vue-XX.png, -profondeur.png, -matieres.png
Réutilise le skill film-3d-realiste sans le modifier. Lancer peindre.py puis exporter.py avant. Un seul Blender à la fois : prendre le verrou."""
import json
import math
import os
import random
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/skills/film-3d-realiste/scripts")
sys.path[:0] = [ICI, SKILL, os.path.join(SKILL, "..", "..", "blender-prototype-3d", "scripts")]
import bpy
import numpy as np
from mathutils import Vector

import cotes as C
from alleger import alleger
import creuse
import film
import matieres as M
import ville_details
import ville_reelle as VR
import ville_vie
from ciel import poser as poser_ciel
from decor import MODELES, arbre, facade, massif, vitre
from habillage import eteint, grimpant, habiller
from formes import maillage, pose
from passes import sortir as sortir_passes
from ville_vie import Lot, embrumer, lin, matiere, peupler

EXPO = -1.5
VUES = os.environ.get("VILLE_VUES")  # dossier des images, si différent de celui des scènes
SORTIE = os.environ.get("VILLE_RENDUS", "D:/louloua-ville-tmp/blender")
ville_vie.arbre = arbre  # feuilles ovales, fines et nombreuses, au lieu de grands losanges
_parabole = ville_details.parabole
ville_details.parabole = lambda V, o, z, r, rouille: _parabole(V, o, z, r, False)  # aucune rouillée
ville_details.FER = (0.018, 0.065, 0.125)  # ferronnerie bleue d'Alger


def eau(brume):
    """Mer de la baie : houle, clapot, rides, risées claires et un peu d'écume. Le large garde sa couleur, distincte du ciel."""
    w, jour = M.Atelier("MAT-mer-alger"), brume[0][0] > 0.5
    fond, clair = ((0.006, 0.060, 0.090), (0.016, 0.115, 0.155)) if jour else ((0.004, 0.030, 0.050), (0.010, 0.070, 0.095))
    risee = w.rampe(w.bruit(0.02, 5, 0.6, w.etire(1, 0.35, 1)), 0.40, 0.64)
    vague = w.bruit(0.20, 6, 0.62, w.etire(1, 0.42, 1), 0.4)
    teinte = w.melange(risee, (*fond, 1), (*clair, 1))
    teinte = w.melange(w.rampe(vague, 0.46, 0.70, 0, 0.42), teinte, tuple(k * 1.6 for k in clair) + (1,))  # crêtes traversées par la lumière
    ecume = w.math("MULTIPLY", w.rampe(vague, 0.665, 0.70), w.rampe(w.bruit(1.9, 4), 0.50, 0.60))
    teinte = w.melange(ecume, teinte, (0.62, 0.68, 0.70, 1))
    houle = w.relief(w.bruit(0.055, 3, 0.5, w.etire(1, 0.4, 1)), 1.6, 0.55)
    clapot = w.relief(vague, 0.75, 0.75, houle)
    w.fini(teinte, w.rampe(risee, 0, 1, 0.08, 0.24), w.relief(w.bruit(1.7, 5, 0.62), 0.09, 0.7, clapot), IOR=1.33)
    embrumer(w, (0.42, 0.60, 0.78) if jour else (0.115, 0.058, 0.085), brume[1])
    return w.m


class Alger(VR.Ville):
    facade = facade

    def __init__(self):
        super().__init__(os.path.join(ICI, "alger.npz"))
        self.base = os.path.join(C.SOL, "alger2")
        self.B, self.grimpants = C.batiments(), []

    def z(self, x, y):
        return C.z(x, y)

    def en_mer(self, x, y):
        return C.lu(C.MER, x, y) if max(abs(x), abs(y)) < C.R else False

    def batiment(self, b):
        """Comme ville_reelle, mais hauteurs, teintes et toits viennent de cotes.py : la photo se pose au bon endroit."""
        p, top, n = b["p"], b["top"], len(b["p"])
        s = abs(math.sin(b["k"] * 127.1 + 311.7) * 43758.5453) % 1  # même tirage que ville.ts
        self.hasard = s
        self.module, self.R = int((s * 7.13) % 1 * 7), random.Random(b["k"] + 99)
        c = tuple(k * b["ton"] for k in (lin("#f7f4ec") if b["mosquee"] else self.MURS[b["mur"]]))
        proche = C.pres_du_vol(p, 260)
        for i in range(n):
            u, v = p[i], p[(i + 1) % n]
            self.trous, L = [], math.dist(u, v)
            if b["petit"]:
                if L > 0.4:
                    d = ((v[0] - u[0]) / L, (v[1] - u[1]) / L)
                    creuse.en_retrait(self, u, d, (d[1], -d[0]), c, lambda: VR.kiosque(self, u, v, b["sol"], top, c), lambda q: 0.2, (0.05, 0.06, 0.08))
            elif b["mosquee"]:
                if L > 0.4:
                    d = ((v[0] - u[0]) / L, (v[1] - u[1]) / L)
                    creuse.en_retrait(self, u, d, (d[1], -d[0]), c, lambda: self.baies(u, v, max(self.z(*u), self.z(*v)), top, c), lambda q: 0.35)
            else:
                self.facade(u, v, max(self.z(*u), self.z(*v)), top, c, b["grand"])
                if proche:
                    habiller(self, u, v, max(self.z(*u), self.z(*v)), top, c, b["grand"])
            creuse.mur(self.murs, u, v, b["bas"], top, c, self.trous)
        if b["tuiles"]:
            return VR.tuiles(self, p, top, c)
        q, toit = VR.rentrer(p, 0.28), self.TOITS[b["toit"]]
        toit = tuple(0.45 * a + 0.55 * k for a, k in zip(toit, lin("#cfcac0")))  # étanchéité blanchie par le soleil
        if not q:
            return VR.plat(self.toits, p, top, toit)
        for i in range(n):
            j = (i + 1) % n
            self.murs.face([(*p[i], top), (*p[j], top), (*q[j], top), (*q[i], top)], c)
            self.murs.face([(*q[j], top - 0.95), (*q[i], top - 0.95), (*q[i], top), (*q[j], top)], c)
        VR.plat(self.toits, q, top - 0.95, toit)
        x, y = sum(k[0] for k in q) / n, sum(k[1] for k in q) / n
        if b["mosquee"]:
            self.mosquee(x, y, top, b["A"], p, b["bas"], c)
        elif b["A"] > 38:
            pres = C.pres_du_vol(p)  # ici, le mobilier vient de cotes.objets
            if not pres:
                self.terrasse(p, x, y, top - 0.95, b["A"], c)
            i = max(range(n), key=lambda k: math.dist(p[k - 1], p[k]))
            L = math.dist(p[i - 1], p[i])
            VR.toit_plus(self, q, ((p[i][0] - p[i - 1][0]) / L, (p[i][1] - p[i - 1][1]) / L), top - 0.95, b["A"] * (0.3 if pres else 1), c, b["grand"])

    def terrain(self, brume):
        """Matières du skill, mais sol carré jusqu'au bord, collines autour et mer jusqu'à l'horizon."""
        avant = set(bpy.data.objects)
        self.large = False
        super().sol(brume)
        sol = bpy.data.objects["sol"].data.materials[0]
        for o in set(bpy.data.objects) - avant:
            bpy.data.objects.remove(o)
        n = 521
        g = np.linspace(-C.R, C.R, n)
        X, Y = np.meshgrid(g, g)
        Z = np.vectorize(C.z)(X, Y)
        F = lambda n: [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]
        S = lambda X, Y, Z: np.stack([X, Y, Z], -1).reshape(-1, 3).tolist()
        pose("sol", maillage("sol", S(X, Y, Z), F(n), True), "terrain", sol)
        g, H = C.lointain()
        X, Y = np.meshgrid(g, g)
        a = M.Atelier("MAT-collines")  # rues claires, dalles et jardins, sans zone unie
        vert = a.rampe(a.math("ADD", a.math("MULTIPLY", a.bruit(0.03, 4), 0.7), a.math("MULTIPLY", a.bruit(0.4, 3), 0.3)), 0.44, 0.50)
        pierre = a.melange(a.bruit(0.8, 5), (0.13, 0.125, 0.12, 1), (0.34, 0.31, 0.27, 1))
        a.fini(a.melange(vert, pierre, a.melange(a.bruit(1.4, 5), (0.022, 0.045, 0.012, 1), (0.085, 0.115, 0.035, 1))), 0.9, a.relief(a.bruit(1.1, 5), 0.4, 0.8))
        embrumer(a, *brume)
        pose("collines", maillage("collines", S(X, Y, H), F(len(g)), True), "terrain", a.m)
        k = 180
        cercle = lambda r: [(math.cos(6.28318 * i / k) * r, math.sin(6.28318 * i / k) * r, 0) for i in range(k)]
        pose("mer", maillage("mer", cercle(3000) + cercle(38000), [tuple(range(k))] + [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)]), "mer", eau(brume))

    def autour(self):
        """Quartiers reconstitués : volumes de cotes.alentours(), fenêtres, bandeaux, acrotères, citernes."""
        for i, (x, y, a, l, p, bas, haut, s) in enumerate(C.alentours()):
            r = random.Random(i)
            part = r.uniform(0.05, 0.6)
            u, v = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
            ton = r.uniform(0.86, 1.0)
            c = tuple(k * ton * e for k, e in zip(r.choice(self.MURS), (1.0, 0.985, 0.94)))  # même ton sur les trois couleurs : plus de murs mauves
            self.murs.boite((x, y), u, v, l, p, bas, haut, c)
            for m, e, L, P in ((0, 1, l, p), (0, -1, l, p), (1, 1, p, l), (1, -1, p, l)):
                d, w = ((u, v) if m == 0 else (v, u))
                w = (w[0] * e, w[1] * e)
                o = (x + w[0] * P / 2, y + w[1] * P / 2)
                self.murs.boite((o[0], o[1]), d, w, L, 0.24, haut - 0.1, haut + 0.8, c)
                if math.hypot(x, y) > 1500 and w[0] * x + w[1] * y > 0:
                    continue  # face cachée, tournée vers le large
                nb, et = int(L / 3.1), int((haut - bas - 3) / 3.2)
                bleu = r.choice(self.VOLETS)
                for f in range(et):
                    z = haut - 3.0 - f * 3.2
                    if f and r.random() < 0.4:
                        self.murs.boite((o[0] + w[0] * 0.4, o[1] + w[1] * 0.4), d, w, L * 0.8, 0.8, z - 0.75, z - 0.62, c)
                    for j in range(nb):
                        q = (j + 0.5) * L / nb - L / 2
                        g = lambda t, n=0.02: (o[0] + d[0] * (q + t) + w[0] * n, o[1] + d[1] * (q + t) + w[1] * n)
                        t0, t1 = (-0.55, 0.55) if d[0] * w[1] - d[1] * w[0] < 0 else (0.55, -0.55)
                        F = [(*g(t0), z), (*g(t1), z), (*g(t1), z + 1.7), (*g(t0), z + 1.7)]
                        if r.random() < 0.3:
                            self.volet.face(F, bleu)
                        else:
                            self.verre.face(F, vitre(r, part))
            for _ in range(r.randint(1, 4)):
                q = (x + u[0] * r.uniform(-0.35, 0.35) * l + v[0] * r.uniform(-0.3, 0.3) * p, y + u[1] * r.uniform(-0.35, 0.35) * l + v[1] * r.uniform(-0.3, 0.3) * p)
                if r.random() < 0.5:
                    self.murs.boite(q, u, v, 2.6, 2.6, haut, haut + 2.4, c)
                else:
                    self.bois.tour(*q, 0.6, haut, [(1, 0.1), (1, 1.4), (0.4, 1.6), (0.02, 1.65)], r.choice((lin("#2d5f8a"), lin("#dcdcd6"))), 10)

    def plantes(self, brume):
        feuille = bpy.data.materials["MAT-feuillage"]
        T = json.load(open(os.path.join(C.SOL, "plantes.json")))
        m = [[bpy.data.meshes[f"arbre{i}"] for i in range(5)], [bpy.data.meshes[f"palmier{i}"] for i in range(3)],
             [massif(random.Random(i)).maillage(f"massif{i}", feuille) for i in range(5)]]
        for i, (x, y, z, g, v, t, a) in enumerate(T):
            pose(f"plante_{i:05d}", m[g][v], "vegetation", None, (x, y, z), (0, 0, a)).scale = (t, t, t)

        r = random.Random(3)
        for i in range(5200):  # bosquets des collines, hors du carré
            a, q = r.uniform(0, 6.283), r.uniform(950, 3300)
            x, y = math.cos(a) * q, math.sin(a) * q
            if max(abs(x), abs(y)) < C.R + 10 or not C._dans(C.TERRE, np.array([x]), np.array([y]))[0]:
                continue
            for _ in range(r.randint(1, 4)):
                u, v, t = x + r.gauss(0, 9), y + r.gauss(0, 9), r.uniform(0.9, 1.7)
                pose(f"bosquet_{i:05d}", m[0][r.randrange(5)], "vegetation", None, (u, v, float(C.loin_z(u, v)) - 0.5), (0, 0, r.uniform(0, 6.28))).scale = (t, t, t)

    def objets(self, brume):
        """Terrasses habitées, bancs, passants et voitures rangées : positions communes au site."""
        O = json.load(open(os.path.join(C.SOL, "objets.json")))
        mat = matiere("MAT-terrasses", 0.6, brume=brume)
        murs = [tuple(k * 0.97 for k in c) for c in self.MURS]
        m = [[f(k, murs).maillage(f"{f.__name__}{k}", mat) for k in range(n)] for f, n in MODELES]
        vie = {"banc": [], "passant": [], "voiture": []}
        for i, (x, y, z, g, v, a) in enumerate(O["objets"]):
            if g < len(m):
                pose(f"objet_{i:05d}", m[g][v % len(m[g])], "terrasses", None, (x, y, z), (0, 0, a))
            else:
                vie[("banc", "passant", "voiture")[g - len(m)]].append((x, y, a))
        return vie, O["lampadaires"]

    def maison(self):
        """La façade détaillée de la maison où finit le vol (facade_porte.py -- scene), devant le mur nu de son immeuble."""
        f = os.path.join(os.environ.get("VILLE_FACADE", "D:/louloua-ville-tmp/facade"), "facade.blend")
        avant = set(bpy.data.objects)
        with bpy.data.libraries.load(f) as (de, vers):
            vers.collections = [c for c in de.collections if c != "alentour"]
        socle = bpy.data.objects.new("maison", None)
        bpy.context.scene.collection.objects.link(socle)
        socle.location = (C.PORTE["x"], C.PORTE["y"], C.seuil())
        socle.rotation_euler = (0, 0, math.radians(C.PORTE["cap"] + 90))
        socle.location += Vector((math.cos(math.radians(C.PORTE["cap"])), math.sin(math.radians(C.PORTE["cap"])), 0)) * 0.03
        for c in vers.collections:
            bpy.context.scene.collection.children.link(c)
        for o in set(bpy.data.objects) - avant - {socle}:
            if o.parent is None:
                o.parent = socle

    def construire(self, nuit, brume):
        self.terrain(brume)
        for b in self.B:
            self.batiment(b)
        self.R = random.Random(7)
        self.autour()
        self.r = 734.0  # les quais et les murets vont jusqu'aux coins du carré
        self.quais()
        for genre, p, t in self.E:
            if genre == "muret":
                self.muret(p, t)
        self.r = C.R
        pierres = Lot()
        x, y, a, s = self.semis["bordures"].T
        c = np.where((s == 1)[:, None], lin("#b23a2e"), np.where((s == 2)[:, None], lin("#e6e0d2"), lin("#b5aea2")))
        ville_details.repandre(pierres, ville_details.boite_g(0.975, 0.22, 0.17), x, y, ville_details.hauteurs(self, x, y), a, np.ones(len(x)), c)
        pierres.objet("bordures", matiere("MAT-bordure", 0.85, brume=brume), "terrain")
        for lot, nom, mat in ((self.murs, "murs", VR.crepi("MAT-murs", salete=0.32, brume=brume)), (self.toits, "toits", VR.crepi("MAT-toits", 0.92, 0.5, brume=brume)),
                              (self.bois, "volets", VR.crepi("MAT-volets", 0.6, 0.25, 0.1, brume)), (self.volet, "lamelles", VR.lames("MAT-lamelles", brume))):
            lot.objet(nom, mat, "batiments")
        mer, self.mer = self.mer, np.zeros_like(self.mer)  # les mouettes volent en direct sur le site, pas dans l'image
        VR.dans_la_rue(self, self.bati, nuit, brume)
        self.mer = mer
        self.fer.objet("ferronnerie", VR.crepi("MAT-fer", 0.5, 0.0, 0.0, brume), "menuiseries")
        v = M.Atelier("MAT-fenetre")
        q = v.n("ShaderNodeAttribute", attribute_name="teinte")
        v.fini((0.02, 0.028, 0.035, 1), v.rampe(v.bruit(0.4), 0.3, 0.7, 0.05, 0.22))
        if nuit:
            v.met(v.p.inputs["Emission Color"], q.outputs["Color"])
            v.met(v.p.inputs["Emission Strength"], v.math("MULTIPLY", 0.5, v.math("MAXIMUM", 0.0, v.math("SUBTRACT", q.outputs["Alpha"], 1.4))))
        embrumer(v, *brume)
        self.verre.objet("fenetres", v.m, "menuiseries")
        self.maison()
        # les voitures des vraies rues roulent en direct : on n'en laisse pas de fixes sur leurs trajets
        meta = json.load(open(os.path.join(ICI, "..", "..", "..", "public", "alger", "ville.json")))
        route = np.concatenate([np.array(p, float).reshape(-1, 2) for _, p in meta["routes"]]) * (0.1, -0.1)
        libre = lambda L, d: [k for k in L if np.hypot(*(route - k[:2]).T).min() > d]
        plus, lampes = self.objets(brume)
        vie = {**self.vie, "lampadaire": lampes, "arbre": [], "palmier": [], "cortege": [], **{k: libre(self.vie[k], d) for k, d in (("voiture", 3.7), ("bus", 5.5))}}
        r = random.Random(21)
        for (x, y), (u, v) in C.rues(("footway", "pedestrian", "living_street", "residential", "steps"), 7, 240):  # passants, seuls ou par deux
            if r.random() < 0.5:
                q = r.uniform(-1.6, 1.6)
                x, y, a = x - v * q, y + u * q, math.atan2(v, u) + r.choice((0, 3.14)) + r.gauss(0, 0.25)
                if not C.lu(C.BATI, x, y) and not C.lu(C.MER, x, y):
                    plus["passant"] += [(x, y, a)] + ([(x - math.sin(a) * 0.65, y + math.cos(a) * 0.65, a)] if r.random() < 0.35 else [])
        if not nuit:
            ville_vie.lampadaire, ville_vie.lanterne_mur = eteint(ville_vie.lampadaire), eteint(ville_vie.lanterne_mur)
        for k, L in plus.items():
            vie[k] = list(vie.get(k, [])) + L
        print(len(vie["voiture"]), "voitures garées sur", len(self.vie["voiture"]))
        peupler(self, vie, nuit, brume)
        if nuit:  # rues éclairées sous la fin du vol : peupler() n'allume que les lampes du centre de la carte
            deja = sorted(vie["lampadaire"], key=lambda q: math.hypot(q[0], q[1]))[:170]
            reste = [q for q in vie["lampadaire"] if q not in deja]
            for x, y, a in sorted(reste, key=lambda q: math.hypot(q[0] + 95, q[1] + 200))[:90]:
                l = bpy.data.lights.new("lampe", "POINT")
                l.energy, l.use_temperature, l.temperature, l.shadow_soft_size = 420, True, 2600, 0.15
                pose("lampe_proche", l, "lumieres", None, (x + math.cos(a) * 1.1, y + math.sin(a) * 1.1, self.z(x, y) + 4.9))
        if nuit:  # la placette devant la porte, comme sur le site (lumieres.ts)
            a = math.radians(C.PORTE["cap"])
            for d, q in ((9, -9), (9, 9), (20, -10), (20, 10), (32, 0)):
                x, y = C.PORTE["x"] + d * math.cos(a) - q * math.sin(a), C.PORTE["y"] + d * math.sin(a) + q * math.cos(a)
                if C.lu(C.BATI, x, y):
                    continue
                l = bpy.data.lights.new("applique", "POINT")
                l.energy, l.use_temperature, l.temperature, l.shadow_soft_size = 340, True, 2500, 0.2
                pose("applique", l, "lumieres", None, (x, y, self.z(x, y) + 4.4))
        self.plantes(brume)
        G = [grimpant(k).maillage(f"grimpant{k}", bpy.data.materials["MAT-feuillage"]) for k in range(12)]
        for i, (x, y, zz, a, k, t) in enumerate(self.grimpants):
            pose(f"grimpant_{i:04d}", G[k], "vegetation", None, (x, y, zz), (0, 0, a)).scale = (t, 1, t)
        print(len(self.grimpants), "plantes grimpantes,", len(vie["passant"]), "passants")
        print(sum(len(k.n) for k in (self.murs, self.toits, self.bois, self.fer, self.verre, self.volet)), "faces de bâtiments")


def main():
    A = sys.argv[sys.argv.index("--") + 1:]
    os.makedirs(SORTIE, exist_ok=True)
    if A[0] == "ciel":  # panorama du ciel seul, pour que le site montre exactement le même
        for moment in ("jour", "soir"):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            film.moteur(16, (3072, 1536), exposition=0.9 if moment == "soir" else EXPO)
            print(moment, "brume", poser_ciel(moment, C.SOLEIL))
            c = bpy.data.cameras.new("pano")
            c.type, c.panorama_type = "PANO", "EQUIRECTANGULAR"
            o = bpy.data.objects.new("pano", c)
            o.rotation_euler = (math.pi / 2, 0, 0)
            s = bpy.context.scene
            s.collection.objects.link(o)
            s.camera = o
            s.render.use_border = s.render.use_crop_to_border = True
            s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = 0, 1, 0.4896, 0.84375
            s.render.filepath = os.path.join(SORTIE, f"ciel-{moment}.png")
            bpy.ops.render.render(write_still=True)
        return
    moment = A[1] if A[0] == "construire" else A[2]
    fichier = os.path.join(SORTIE, f"alger-{moment}.blend")
    if A[0] == "construire":
        bpy.ops.wm.read_factory_settings(use_empty=True)
        nuit = moment == "soir"
        film.moteur(32, (960, 834), exposition=0.9 if nuit else EXPO)
        brume = poser_ciel(moment, C.SOLEIL)
        Alger().construire(nuit, (brume, 5200 if nuit else 9000))
        c = bpy.data.objects.new("vue", bpy.data.cameras.new("vue"))
        bpy.context.scene.collection.objects.link(c)
        bpy.context.scene.camera = c
        bpy.ops.wm.save_as_mainfile(filepath=fichier, compress=False)
        return
    bpy.ops.wm.open_mainfile(filepath=fichier)
    t, l, ech = float(A[1]), int(A[3]), int(A[4])
    s = bpy.context.scene
    th, tv = (math.tan(math.radians(k / 2)) for k in C.CHAMP)
    s.render.resolution_x, s.render.resolution_y = l, round(l * tv / th)
    s.cycles.samples = ech
    s.render.threads_mode, s.render.threads = "FIXED", int(os.environ.get("FILS", "5"))  # le PC sert à autre chose pendant ce temps
    s.render.use_persistent_data, s.cycles.debug_use_compact_bvh = False, True  # la scène entière tient alors en mémoire
    if A[2] == "jour":  # plus haut au début du vol : lumière plus blanche, ombres plus courtes
        soleil, h = bpy.data.objects["soleil"], C.soleil(t)
        k = (h - C.SOLEIL[1]) / 17
        soleil.rotation_euler = (math.pi / 2 - math.radians(h), 0, math.pi - math.radians(C.azimut(t)))
        soleil.data.color = (1.0, 0.665 + 0.185 * k, 0.345 + 0.315 * k)
        soleil.data.energy = 12.8 - 3.0 * k
    o, (p, v) = s.camera, C.camera(t)
    o.data.sensor_fit, o.data.angle = "HORIZONTAL", math.radians(C.CHAMP[0])
    o.data.clip_start, o.data.clip_end = 1.0, 60000  # au-delà de l'horizon : plus de bande sombre sur la mer
    o.location = p
    o.rotation_euler = (Vector(v) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    alleger(o, C.CHAMP)
    if A[2] == "soir" and t > 0.7:  # le grand dîner devant la porte ; plus loin, il ne se verrait pas
        from fete_scene import poser_fete
        poser_fete()
    # feuillages plus clairs et plus verts : au soleil bas, ils tombaient au noir
    N = bpy.data.materials["MAT-feuillage"].node_tree
    p = next(n for n in N.nodes if n.type == "BSDF_PRINCIPLED")
    q, f = p.inputs["Base Color"], N.nodes.new("ShaderNodeHueSaturation")
    f.inputs["Value"].default_value, f.inputs["Saturation"].default_value = 2.1, 0.92
    if q.is_linked:
        N.links.new(q.links[0].from_socket, f.inputs["Color"])
    else:
        f.inputs["Color"].default_value = q.default_value
    N.links.new(f.outputs[0], q)
    image = os.path.join(VUES or SORTIE, f"vue-{round(t * 100):02d}")
    s.render.filepath = image + ".png"
    bpy.ops.render.render(write_still=True)
    if "passes" in A:
        sortir_passes(image)


main()
