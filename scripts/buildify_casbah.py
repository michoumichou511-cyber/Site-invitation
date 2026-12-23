"""Étape 2 : Buildify (Pavel Oliva, gratuit) habille les maisons réelles de la Casbah avec nos pièces.

  blender --background --factory-startup --disable-autoexec --python scripts/buildify_casbah.py -- \
      <buildify_1.0.blend> <plan.json> <public/casbah/pieces.json> [image de contrôle.png]

Le fichier de Buildify n'est pas dans le dépôt (sa licence interdit de le redistribuer) :
https://paveloliva.gumroad.com/l/buildify. Seules nos pièces et leurs positions vont dans le site.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import buildify_pieces as P  # noqa: E402

BFY, PLAN, SORTIE, *IMG = sys.argv[sys.argv.index("--") + 1 :]
PLAN = json.load(open(PLAN, encoding="utf-8"))
TOUT = PLAN["maisons"]
CHOISIS = [b for b in TOUT if b["ok"]]


def dans(x, z, p):
    d, j = False, len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > z) != (p[j][1] > z) and x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]:
            d = not d
        j = i
    return d


def dist(x, z, p):
    m = 1e9
    for i in range(len(p)):
        (ax, az), (bx, bz) = p[i - 1], p[i]
        dx, dz = bx - ax, bz - az
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1)))
        m = min(m, math.hypot(ax + dx * t - x, az + dz * t - z))
    return m


def simple(p):
    """Contour sans points presque alignés : des façades entières, donc des fenêtres régulières."""
    p = [tuple(q) for q in p]
    bouge = True
    while bouge and len(p) > 3:
        bouge = False
        for i in range(len(p)):
            a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]
            l = math.hypot(c[0] - a[0], c[1] - a[1]) or 1
            if abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < 0.3:
                p.pop(i)
                bouge = True
                break
    return p


bpy.ops.wm.open_mainfile(filepath=BFY, load_ui=False, use_scripts=False)
sc = bpy.context.scene
modele = bpy.data.objects["building_base"]
modele.hide_render = True
modele.modifiers.clear()
racine = bpy.data.node_groups["building"]


def collection(nom, faiseurs):
    c = bpy.data.collections.new(nom)
    sc.collection.children.link(c)
    for i, f in enumerate(faiseurs):
        n = f.__name__ if f.__name__ != "<lambda>" else "variante"
        f().objet(f"{nom}.{i}.{n}", c)
    bpy.context.view_layer.layer_collection.children[nom].exclude = True
    return c


toits = {k: collection("terrasse-" + k, v) for k, v in P.TERRASSE.items()}
objets = []
for style, kit in P.KIT.items():
    cols = {k: collection(f"{style}-{k}", v) for k, v in kit.items()}
    g = racine.copy()
    g.name = "buildify-" + style
    for n in g.nodes:
        if n.type != "GROUP":
            continue
        e = n.inputs
        if n.node_tree.name == "Walls":
            quoi = {"ground_floor_walls": "rez", "middle_floor_walls": "etage", "trim": "haut"}[e["Wall modules"].default_value.name]
            e["Wall modules"].default_value = cols[quoi]
            e["Pillar modules"].default_value = cols["pilier"] if quoi != "haut" else toits_vide if (toits_vide := bpy.data.collections.get("vide")) else collection("vide", [P.rien] * 3)
            e["Offset from pillar"].default_value = 0
        elif n.node_tree.name == "Wall props":
            e["Props density"].default_value = 0
        elif n.node_tree.name == "Flat roof":
            e["Details small"].default_value = toits["petit"]
            e["Details medium"].default_value = toits["petit"]
            e["Details big"].default_value = toits["petit"]
            e["Details density"].default_value = 0.85
    me = bpy.data.meshes.new("plan-" + style)
    V, F, W = [], [], []
    for b in (b for b in CHOISIS if b["im"] == (style == "immeuble")):
        p = simple(b["p"])
        b["et"] = max(2, round((b["top"] - b["haut"]) / P.H))
        F.append(tuple(range(len(V), len(V) + len(p))))
        V += [(x, -z, 0) for x, z in p]
        W += [(b["et"] + 1) / 100] * len(p)
    me.from_pydata(V, [], F)
    me.update()
    if sum(q.normal.z for q in me.polygons) < 0:
        me.flip_normals()
    o = bpy.data.objects.new("plan-" + style, me)
    sc.collection.objects.link(o)
    vg = o.vertex_groups.new(name="building:levels")
    for i, w in enumerate(W):
        vg.add([i], w, "REPLACE")
    m = o.modifiers.new("Buildify", "NODES")
    m.node_group = g
    for it in g.interface.items_tree:
        if it.item_type == "SOCKET" and it.in_out == "INPUT":
            v = {"- BLOSM or ADE -": True, "- Randomize floor numbers - ": False, "Module width": P.L, "Module height": P.H}.get(it.name)
            if v is not None:
                try:
                    m[it.identifier] = v
                except TypeError:
                    getattr(m.properties.inputs, it.identifier).value = v
    objets.append(o)

bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
cases = {}
for b in TOUT:
    X, Z = [q[0] for q in b["p"]], [q[1] for q in b["p"]]
    b["bo"] = (min(X), max(X), min(Z), max(Z))
    for i in range(int(min(X) // 20), int(max(X) // 20) + 1):
        for j in range(int(min(Z) // 20), int(max(Z) // 20) + 1):
            cases.setdefault((i, j), []).append(b)
autour = lambda x, z: cases.get((int(x // 20), int(z // 20)), [])
# Ce que la caméra voit pendant le survol : le reste n'est pas envoyé au téléphone.
V, F = [], []
for b in TOUT:
    n, k = len(V), len(b["p"])
    V += [(x, -z, b["haut"] - 8) for x, z in b["p"]] + [(x, -z, b["top"]) for x, z in b["p"]]
    F += [(n + j, n + (j + 1) % k, n + k + (j + 1) % k, n + k + j) for j in range(k)] + [tuple(range(n + k, n + 2 * k))]
masse = BVHTree.FromPolygons(V, F)
CAMS = [(Vector((a, -c, b)), (Vector((d, -f, e)) - Vector((a, -c, b))).normalized()) for a, b, c, d, e, f in PLAN["cameras"]]


def visible(p, dehors, portee):
    for c, axe in CAMS:
        d = c - p
        l = d.length
        if l > portee or (dehors and d.dot(dehors) < 0.04 * l) or -d.dot(axe) < 0.62 * l:
            continue
        d /= l
        if masse.ray_cast(p + d * 0.05, d, l - 0.1)[0] is None:
            return True
    return False


lots, brut, pris, poses, modeles = {}, 0, {}, [], {}
MARGES = dict(pergola=2.5, linge=2.1, edicule=1.8, verriere=2.0, citerne=1.1)
# Au plus tant de fois la même pièce sur un toit (et une de plus par tranche de surface, en m²).
QUOTA = dict(pergola=(1, 450), edicule=(1, 700), verriere=(1, 600), linge=(1, 350), citerne=(1, 220), cheminee=(2, 150), events=(1, 200), pots=(3, 60))
MODELE = {o.name.split(".")[2]: o.name for o in bpy.data.objects if o.name.count(".") >= 2}


def surface(p):
    return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2


def hasard(*a):
    q = math.sin(sum(v * k for v, k in zip(a, (12.9898, 78.233, 37.719)))) * 43758.5453
    return q - math.floor(q)


def ordonne(piece, b, x, z, etage):
    """Façade d'architecte : même colonne, même baie ; balcons au premier et au dernier étage ; une couleur."""
    if piece.startswith("imm_"):
        vert = hasard(b["n"], 3) > 0.68
        if hasard(round(x), round(z), b["n"]) > 0.9 and b["et"] >= 3:
            return "imm_bow"
        if etage == 1 or etage == b["et"] - 1:
            return "imm_balcon_vert" if vert else "imm_balcon"
        return "imm_fenetre_verte" if vert else "imm_fenetre"
    if piece.startswith("maison_fenetre"):
        return "maison_fenetre_miel" if hasard(b["n"], 5) > 0.6 else "maison_fenetre"
    return piece


marge_de = lambda nom: MARGES.get(nom.split(".")[2], 0.7) if nom.startswith("terrasse") else 9
bruts = [
    (i.object.original.name, i.parent.original.name, i.matrix_world.copy())
    for i in dg.object_instances
    if i.is_instance and i.parent and i.parent.original.name.startswith("plan-") and "." in i.object.original.name
]
bruts.sort(key=lambda q: -marge_de(q[0]))  # les grandes pièces choisissent leur place d'abord
for nom, parent, mat in bruts:
    if nom.split(".")[2] in ("rien", "maison_vide"):
        continue
    brut += 1
    pos, rot, ech = mat.decompose()
    x, y, z = pos.x, pos.z, -pos.y
    dehors = rot @ Vector((0, -1, 0))
    r = math.atan2(dehors.x, -dehors.y)  # rotation autour de la verticale, dans le repère du site
    piece = nom.split(".")[2]
    if nom.startswith("terrasse"):
        b = next((b for b in autour(x, z) if b["ok"] and dans(x, z, b["p"])), None)
        marge = marge_de(nom)
        if not b or dist(x, z, b["p"]) < marge + 0.15 or any(dans(x, z, h) or dist(x, z, h) < marge for h in b["T"]):
            continue
        voisins = pris.setdefault(b["n"], [])
        base, tranche = QUOTA[piece]
        if sum(q[3] == piece for q in voisins) >= base + int(surface(b["p"]) // tranche):
            continue
        if any(math.hypot(x - a, z - c) < (6 if q == piece != "pots" else marge + m) for a, c, m, q in voisins):
            continue
        if not visible(Vector((x, -z, b["top"] + 1.6)), None, 165):
            continue
        voisins.append((x, z, marge, piece))
        g, e = (1, 1), b["top"]
    else:
        # la maison est celle qui se trouve juste derrière la pièce (deux maisons partagent souvent un mur)
        ix, iz = x - dehors.x * 0.7, z + dehors.y * 0.7
        b = next((b for b in autour(ix, iz) if b["ok"] and dans(ix, iz, b["p"])), None)
        if not b or dist(x, z, b["p"]) > 0.8 or not 0.6 < ech.x < 1.7:
            continue
        ky = (b["top"] - (0.6 if b["im"] else 0.15) - b["haut"]) / (b["et"] * P.H)
        e, g = b["haut"] + y * ky, (ech.x, ky)
        if nom.split(".")[0].endswith("haut"):
            e, g = b["top"] - 0.02, (ech.x, 1)
        # mur mitoyen : rien si une autre maison bouche la vue juste devant
        piece = ordonne(piece, b, x, z, round(y / P.H))
        nom = MODELE[piece]
        dx, dz = dehors.x, -dehors.y
        h = e + (0.3 if nom.split(".")[0].endswith("haut") else 2.4)
        if any(o["n"] != b["n"] and o["para"] > h - 0.6 and dans(x + dx * 1.1, z + dz * 1.1, o["p"]) for o in autour(x + dx * 1.1, z + dz * 1.1)):
            continue
        if any(dans(x + dx, z + dz, h_) for h_ in b["T"]):
            continue
        o = Vector((x, -z, 0)) + dehors * 0.35
        if not any(visible(Vector((o.x, o.y, e + q)), dehors, 95) for q in ((0.3,) if nom.split(".")[0].endswith("haut") else (1.2, 2.9))):
            continue
    cle = nom.split(".")[0].split("-")[0] + "." + piece
    modeles.setdefault(cle, nom)
    lots.setdefault(cle, []).append([round(x, 2), round(e, 2), round(z, 2), round(r, 3), round(g[0], 2), round(g[1], 2), b["n"]])
    poses.append((bpy.data.objects[nom], Matrix.LocRotScale((x, -z, e), rot, (g[0], 1, g[1]))))

pieces = {}
tri = 0
for nom, l in lots.items():
    me = bpy.data.objects[modeles[nom]].data
    me.calc_loop_triangles()
    s = [round(c * 1000) for v in me.vertices for c in (v.co.x, v.co.z, -v.co.y)]
    t = [k for f in me.loop_triangles for k in (*f.vertices, f.material_index)]
    pieces[nom] = dict(s=s, t=t, l=[k for q in l for k in q])
    tri += len(me.loop_triangles) * len(l)
    print(f"{nom:34s} {len(me.loop_triangles):5d} triangles × {len(l)}")
json.dump(
    dict(
        source="Pièces Lou'lou'a posées avec Buildify 1.0 (Pavel Oliva)",
        palette=[c for c in P.PALETTE.values()], vitre=P.NOMS.index("VITRE"),
        maisons=[b["n"] for b in CHOISIS], pieces=pieces,
    ),
    open(SORTIE, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False,
)
print("BUILDIFY", brut, "pièces ;", len(poses), "gardées ;", tri, "triangles ;", os.path.getsize(SORTIE) // 1024, "Ko")

if IMG:  # image de contrôle : un quartier habillé
    for o in list(sc.objects):
        o.hide_render = True
    c = bpy.data.collections.new("controle")
    sc.collection.children.link(c)
    sx, sz = 60.0, -115.0
    for o, mt in poses:
        if math.hypot(mt.translation.x - sx, -mt.translation.y - sz) < 95:
            q = bpy.data.objects.new("i", o.data)
            q.matrix_world = mt
            c.objects.link(q)
    for style in (0, 1):
        V, F = [], []
        for b in TOUT:
            if math.hypot(b["p"][0][0] - sx, b["p"][0][1] - sz) > 170:
                continue
            n, p = len(V), b["p"]
            V += [(x, -z, b["haut"] - 6) for x, z in p] + [(x, -z, b["top"]) for x, z in p]
            k = len(p)
            F += [(n + j, n + (j + 1) % k, n + k + (j + 1) % k, n + k + j) for j in range(k)] + [tuple(range(n + k, n + 2 * k))]
        if style:
            break
        me = bpy.data.meshes.new("murs")
        me.from_pydata(V, [], F)
        me.materials.append(P.matiere("CHAUX"))
        c.objects.link(bpy.data.objects.new("murs", me))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    c.objects.link(cam)
    sol = next(b["top"] for b in CHOISIS if math.hypot(b["p"][0][0] - sx, b["p"][0][1] - sz) < 40)
    cam.location = (sx - 45, -sz - 38, sol + 26)
    cam.rotation_euler = (Vector((sx, -sz, sol - 4)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 32
    cam.data.clip_end = 900
    s = bpy.data.objects.new("soleil", bpy.data.lights.new("soleil", "SUN"))
    s.data.energy, s.data.angle = 3.2, 0.02
    s.rotation_euler = (0.9, 0.15, -0.7)
    c.objects.link(s)
    sc.world = bpy.data.worlds.new("ciel")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.48, 0.75, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    sc.camera = cam
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = e
            break
        except TypeError:
            pass
    sc.use_nodes = False
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1600, 900, 100
    sc.render.filepath = IMG[0]
    bpy.ops.render.render(write_still=True)
