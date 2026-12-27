"""Repères, formes simples pour le site, caméras, modèles Poly Haven, rendu et export."""
import json
import math
import os
import sys

SKILLS = "C:/Users/loulou/.claude/skills"
sys.path[:0] = [f"{SKILLS}/film-3d-realiste/scripts", f"{SKILLS}/blender-prototype-3d/scripts", os.path.dirname(os.path.abspath(__file__))]
import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

import cotes as C

RACINE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
PUBLIC = os.path.join(RACINE, "public", "maison")
POLY = os.environ.get("MAISON_PH", "D:/louloua-maison-tmp/ph")


def vers_three(p):
    """Blender (z en haut) -> three.js (y en haut, z vers le visiteur)."""
    return [round(p[0], 4), round(p[2], 4), round(-p[1], 4)]


def place(loc=(0, 0, 0), rot=0.0):
    return Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z")


class Lieu:
    """Ce que le site doit savoir d'un lieu : formes simples, flammes, table, vues."""

    def __init__(self, id_, vues):
        self.id, self.vues, self.formes, self.flammes, self.table = id_, vues, [], [], None

    def forme(self, S, F, nom=None, mat=None):
        p = [k for v in S for k in vers_three((mat @ Vector(v)) if mat else v)]
        i = [k for f in F for j in range(1, len(f) - 1) for k in (f[0], f[j], f[j + 1])]
        q = {"p": p, "i": i}
        if nom:
            q["nom"] = nom
        self.formes.append(q)

    def boite(self, dim, loc, rot=0.0, nom=None):
        x, y, z = (k / 2 for k in dim)
        S = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
        self.forme(S, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], nom, place(loc, rot))

    def tour(self, profil, loc, n=10, nom=None):
        S = [(r * math.cos(6.28318 * i / n), r * math.sin(6.28318 * i / n), z) for r, z in profil for i in range(n)]
        F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profil) - 1) for i in range(n)]
        self.forme(S, F, nom, place(loc))

    def plan(self, a, b, c, d, nom=None):
        self.forme([a, b, c, d], [(0, 1, 2, 3)], nom)

    def perce(self, contours, mat, epais=0.0, nom=None):
        """Mur plat percé : contours en (x, z), le premier est l'extérieur. epais : profondeur des tranches (+y)."""
        L = [[Vector((x, 0, z)) for x, z in c] for c in contours]
        S = [v for c in L for v in c]
        F = [tuple(t) for t in tessellate_polygon(L)]
        if epais:
            k = 0
            for c in L:
                n = len(c)
                b = len(S)
                S += [v + Vector((0, epais, 0)) for v in c]
                F += [(k + i, k + (i + 1) % n, b + (i + 1) % n, b + i) for i in range(n)]
                k += n
        self.forme(S, F, nom, mat)

    def flamme(self, x, y, z, taille=0.05):
        self.flammes.append([*vers_three((x, y, z)), taille])

    def json(self):
        def vue(m):
            (pos, vise, fov), (w, h) = self.vues[m], C.TAILLES[m]
            return {"pos": vers_three(pos), "vers": vers_three(vise), "fov": fov, "aspect": w / h}
        d = {"vues": {m: vue(m) for m in "lp"}, "formes": self.formes, "flammes": self.flammes}
        if self.table:
            d["table"] = vers_three(self.table)
        return d


# ───────────── Modèles Poly Haven (CC0) ─────────────
_PH = {}


def modele(nom, garde=None):
    """Charge une fois un modèle dans une collection cachée. garde : fonction(nom d'objet) -> bool."""
    cle = (nom, garde.__name__ if garde else "")
    if cle in _PH:
        return _PH[cle]
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{POLY}/{nom}/{nom}.gltf")
    neufs = [o for o in bpy.data.objects if o not in avant]
    c = bpy.data.collections.new("PH_" + nom + cle[1])
    bpy.context.view_layer.update()
    for o in neufs:
        m = o.matrix_world.copy()
        for k in list(o.users_collection):
            k.objects.unlink(o)
        o.parent = None
        o.matrix_world = m
        if o.type == "MESH" and (garde is None or garde(o.name)):
            c.objects.link(o)
    _PH[cle] = c
    return c


def boite_de(c):
    P = [o.matrix_basis @ Vector(k) for o in c.objects for k in o.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])


def ph(nom, loc, haut=None, rot=0.0, dans="objets", garde=None, large=None, incline=(0, 0)):
    """Pose un modèle : centré, posé sur sa base, à la hauteur (ou largeur) voulue. Rend (objet, dimensions)."""
    from formes import pose
    c = modele(nom, garde)
    a, b = boite_de(c)
    k = haut / (b.z - a.z) if haut else (large / (b.x - a.x) if large else 1.0)
    e = pose(nom, None, dans, None, (0, 0, 0))
    e.instance_type, e.instance_collection = "COLLECTION", c
    c.instance_offset = ((a.x + b.x) / 2, (a.y + b.y) / 2, a.z)
    e.scale = (k, k, k)
    e.location, e.rotation_euler = loc, (*incline, rot)
    return e, (b - a) * k


def teinte_modele(nom, reglage, garde=None):
    """Retouche le matériau d'un modèle : reglage(arbre, principled, couleur_d_origine)."""
    for o in modele(nom, garde).objects:
        for s in o.material_slots:
            a = s.material.node_tree
            p = next(n for n in a.nodes if n.type == "BSDF_PRINCIPLED")
            e = p.inputs["Base Color"]
            reglage(a, p, e.links[0].from_socket if e.links else None)


# ───────────── Caméras, rendu ─────────────
def camera(vue, taille):
    s = bpy.context.scene
    pos, vise, fov = vue
    c = bpy.data.cameras.new("cam")
    c.sensor_fit, c.angle = "VERTICAL", math.radians(fov)
    c.clip_start, c.clip_end = 0.05, 3000
    o = bpy.data.objects.new("cam", c)
    s.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(vise) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = taille
    bpy.context.view_layer.update()
    return o


def projette(vue, taille, p):
    """Projection façon three.js (lookAt + fov vertical), pour vérifier l'alignement sans Blender."""
    pos, vise, fov = Vector(vue["pos"]), Vector(vue["vers"]), vue["fov"]
    z = (pos - vise).normalized()
    x = Vector((0, 1, 0)).cross(z).normalized()
    y = z.cross(x)
    d = Vector(p) - pos
    f = 1 / math.tan(math.radians(fov) / 2)
    q = -d.dot(z)
    return ((d.dot(x) * f / vue["aspect"] / q + 1) / 2 * taille[0], (1 - d.dot(y) * f / q) / 2 * taille[1])


def alignement(lieu):
    """Écart maximal, en pixels, entre la caméra de Blender et celle décrite dans maison.json."""
    from bpy_extras.object_utils import world_to_camera_view
    s, pire, D = bpy.context.scene, 0.0, lieu.json()
    for m, taille in C.TAILLES.items():
        o = camera(lieu.vues[m], taille)
        for f in D["formes"][:12]:
            for i in range(0, len(f["p"]), 3):
                t = f["p"][i:i + 3]
                b = world_to_camera_view(s, o, Vector((t[0], -t[2], t[1])))
                if b.z < 0.3:
                    continue
                u, v = projette(D["vues"][m], taille, t)
                if 0 <= u <= taille[0] and 0 <= v <= taille[1]:
                    pire = max(pire, math.hypot(u - b.x * taille[0], v - (1 - b.y) * taille[1]))
    print(f"ALIGNEMENT {lieu.id} : {pire:.3f} px")
    return pire


def ecrit(lieu, portes=None):
    """Met à jour la partie d'un lieu dans maison.json sans toucher aux autres."""
    os.makedirs(PUBLIC, exist_ok=True)
    f = os.path.join(PUBLIC, "maison.json")
    d = json.load(open(f, encoding="utf8")) if os.path.exists(f) else {"cour": None, "portes": [], "chambres": {}}
    if lieu.id == "cour":
        d["cour"], d["portes"] = lieu.json(), portes
    else:
        d["chambres"][lieu.id] = lieu.json()
    with open(f + ".tmp", "w", encoding="utf8") as g:
        json.dump(d, g, separators=(",", ":"))
    os.replace(f + ".tmp", f)
    n = sum(len(k["i"]) // 3 for k in lieu.json()["formes"])
    print(f"JSON {lieu.id} : {len(lieu.formes)} formes, {n} triangles")
