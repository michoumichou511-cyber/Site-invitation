"""Au même cadrage que la vue : profondeur (PNG 16 bits, mètres / 6000) et carte des matières (une couleur unie par matière)."""
import colorsys
import json

import bpy

PORTEE = 6000.0


def sortir(image):
    s = bpy.context.scene
    c = s.cycles
    c.samples, c.use_adaptive_sampling, c.use_denoising = 1, False, False
    c.pixel_filter_type, c.filter_width = "BOX", 0.01  # bords nets : une valeur par point
    s.view_settings.look = "None"
    s.view_settings.view_transform, s.view_settings.exposure = "Raw", 0
    M, legende = [], {}
    for i, m in enumerate(sorted((m for m in bpy.data.materials if m.node_tree and m.users), key=lambda m: m.name)):
        N = m.node_tree
        fin = next((n for n in N.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if not fin:
            continue
        p = next((n for n in N.nodes if n.type == "BSDF_PRINCIPLED"), None)
        e, d, k = N.nodes.new("ShaderNodeEmission"), N.nodes.new("ShaderNodeCameraData"), N.nodes.new("ShaderNodeMath")
        k.operation = "DIVIDE"
        k.inputs[1].default_value = PORTEE
        N.links.new(d.outputs["View Z Depth"], k.inputs[0])
        N.links.new(k.outputs[0], e.inputs["Color"])
        bout = e.outputs[0]
        if p and p.inputs["Alpha"].is_linked:  # le sol est découpé au bord de la mer
            vide, x = N.nodes.new("ShaderNodeBsdfTransparent"), N.nodes.new("ShaderNodeMixShader")
            N.links.new(p.inputs["Alpha"].links[0].from_socket, x.inputs[0])
            N.links.new(vide.outputs[0], x.inputs[1])
            N.links.new(bout, x.inputs[2])
            bout = x.outputs[0]
        N.links.new(bout, fin.inputs[0])
        t = colorsys.hsv_to_rgb(i * 0.618 % 1, 0.55 + 0.4 * (i % 2), 0.95 - 0.3 * (i % 3) / 2)
        legende[m.name] = "#" + "".join(f"{round(q * 255):02x}" for q in t)
        M.append((N, e, t))
    fond = next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND")
    for q in list(fond.inputs["Color"].links):
        s.world.node_tree.links.remove(q)
    fond.inputs["Color"].default_value, fond.inputs["Strength"].default_value = (1, 1, 1, 1), 1
    f = s.render.image_settings
    f.color_mode, f.color_depth = "BW", "16"
    s.render.filepath = image + "-profondeur.png"
    bpy.ops.render.render(write_still=True)
    for N, e, t in M:
        N.links.remove(e.inputs["Color"].links[0])
        e.inputs["Color"].default_value = (*t, 1)
    fond.inputs["Color"].default_value = (0, 0, 0, 1)
    f.color_mode, f.color_depth = "RGB", "8"
    s.render.filepath = image + "-matieres.png"
    bpy.ops.render.render(write_still=True)
    json.dump({"ciel": "#000000", **legende}, open(image + "-matieres.json", "w"), indent=1)
