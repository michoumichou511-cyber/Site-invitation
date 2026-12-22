"""Lumière d'ambiance de l'écrin (rebonds, ombres de contact), calculée par Cycles et rangée
dans une seule image : moitié basse boîte fermée, moitié haute boîte ouverte.
blender --background --python scripts/ecrin_lumiere.py -- <dossier des formes> <échantillons>"""
import json, sys
import bpy

D, SPP = sys.argv[sys.argv.index("--") + 1:][:2]
N = 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
S.cycles.device = "CPU"
S.cycles.samples = int(SPP)
S.cycles.max_bounces = 5
S.render.threads_mode = "FIXED"
S.render.threads = 3
w = bpy.data.worlds.new("Ciel")
S.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
im = bpy.data.images.new("lumiere", N, N, float_buffer=True, is_data=True)
mats = {}


def matiere(o):
    cle = (tuple(round(c, 3) for c in o["rgb"]), o["metal"] > .5, "c" in o)
    if cle not in mats:
        m = bpy.data.materials.new("m")
        m.use_nodes = True
        n = m.node_tree.nodes
        b = n["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*cle[0], 1)
        b.inputs["Roughness"].default_value = .6
        b.inputs["Metallic"].default_value = 1. if cle[1] else 0.
        if cle[2]:
            t = n.new("ShaderNodeTexImage")
            t.image = im
            n.active = t
        mats[cle] = m
    return mats[cle]


for ouvert in (0, 1):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    cibles = []
    for k, d in enumerate(json.load(open(f"{D}/formes-{ouvert}.json"))):
        p, i = d["p"], d["idx"]
        me = bpy.data.meshes.new(f"f{k}")
        faces = [t for t in (i[j:j + 3] for j in range(0, len(i), 3)) if len(set(t)) == 3]
        me.from_pydata([p[j:j + 3] for j in range(0, len(p), 3)], [], faces)
        for f in me.polygons:
            f.use_smooth = True
        if "c" in d:
            uv = me.uv_layers.new(name="uv")
            for l in me.loops:
                v = l.vertex_index
                uv.data[l.index].uv = (d["uv"][2 * v], d["uv"][2 * v + 1] + .5 * ouvert)
        me.materials.append(matiere(d))
        ob = bpy.data.objects.new(f"f{k}", me)
        S.collection.objects.link(ob)
        if "c" in d:
            cibles.append(ob)
    for ob in cibles:
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=ouvert == 0, margin=5)
    print("cuit", ouvert, len(cibles), flush=True)

px = list(im.pixels)
im8 = bpy.data.images.new("sortie", N, N, is_data=True)
# 1 (plein ciel) → 0,69 : il reste de la place pour les rebonds plus clairs
im8.pixels = [min(1., c * .69) if j % 4 < 3 else 1. for j, c in enumerate(px)]
im8.filepath_raw = f"{D}/lumiere.png"
im8.file_format = "PNG"
im8.save()
