"""Ciel d'Alger : fin d'après-midi dorée à vrais nuages, puis crépuscule orange, rose et bleu. Le même panorama sert au site."""
import math
import os

import bpy
import numpy as np


class _Noeuds:
    def __init__(self, a):
        self.a = a

    def n(self, genre, **o):
        q = self.a.nodes.new(genre)
        for k, v in o.items():
            setattr(q, k, v)
        return q

    def met(self, e, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.a.links.new(v, e)
        else:
            e.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v

    def m(self, op, *x):
        q = self.n("ShaderNodeMath", operation=op)
        for e, v in zip(q.inputs, x):
            self.met(e, v)
        return q.outputs[0]

    def lisse(self, x, a, b):
        q = self.n("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for e, v in zip(q.inputs, (x, a, b, 0.0, 1.0)):
            self.met(e, v)
        return q.outputs[0]

    def rampe(self, x, points):
        q = self.n("ShaderNodeValToRGB")
        self.met(q.inputs[0], x)
        r = q.color_ramp
        for _ in range(len(points) - 2):
            r.elements.new(0.5)
        for e, (p, c) in zip(r.elements, points):
            e.position = p
        for e, (p, c) in zip(r.elements, points):
            e.color = (*c, 1)
        return q.outputs[0]

    def mele(self, f, a, b):
        q = self.n("ShaderNodeMix", data_type="RGBA")
        for i, v in ((0, f), (6, a), (7, b)):
            self.met(q.inputs[i], v)
        return q.outputs[2]


JOUR = [(0.0, (1.60, 1.12, 0.74)), (0.04, (1.26, 1.04, 0.86)), (0.12, (0.80, 0.90, 1.02)), (0.38, (0.27, 0.47, 0.84)), (1.0, (0.09, 0.20, 0.50))]
SOIR = [(0.0, (0.62, 0.235, 0.075)), (0.05, (0.56, 0.20, 0.10)), (0.14, (0.40, 0.15, 0.145)), (0.26, (0.20, 0.105, 0.19)), (0.46, (0.055, 0.065, 0.17)), (1.0, (0.012, 0.022, 0.075))]


# Ciels photo Poly Haven (CC0), voir SOURCES.txt à côté : (fichier, azimut du soleil de la photo, luminance moyenne voulue, plafond, azimuts vus, air)
PHOTOS = os.environ.get("VILLE_CIELS", "D:/louloua-ville-tmp/hdri")
CIELS = {"jour": ("table_mountain_2_puresky.hdr", None, 0.72, 5.0, (-80, 20), 0.80), "soir": ("belfast_sunset_puresky.hdr", 20, 0.085, 9.0, (0, 75), 0.62)}


def photo(N, fond, moment, soleil):
    """Vrai ciel photographié, tourné pour que son soleil soit au bon azimut ; le disque est plafonné, la lampe fait les ombres."""
    f, azimut, voulu, plafond, vus, air = CIELS[moment]
    azimut = soleil[0] if azimut is None else azimut
    im = bpy.data.images.load(os.path.join(PHOTOS, f))
    l, h = im.size
    T = np.empty(l * h * 4, "f")
    im.pixels.foreach_get(T)
    T = T.reshape(h, l, 4)[:, :, :3]
    lum = T @ np.array((0.2126, 0.7152, 0.0722), "f")
    j, i = np.unravel_index(lum[h // 2:].argmax(), (h - h // 2, l))
    tour = azimut - ((i + 0.5) / l - 0.75) * 360
    el = (np.arange(h) + 0.5) / h * math.pi - math.pi / 2
    poids = np.where(el > 0, np.sin(2 * el), 0)[:, None]
    m = float((np.minimum(lum, np.percentile(lum[h // 2:], 98)) * poids).sum() / (poids.sum() * l))
    force = voulu / m
    co, tourne, img, borne = N.n("ShaderNodeTexCoord"), N.n("ShaderNodeMapping"), N.n("ShaderNodeTexEnvironment"), N.n("ShaderNodeVectorMath", operation="MINIMUM")
    tourne.inputs["Rotation"].default_value = (0, 0, math.radians(tour))
    img.image = im
    N.met(tourne.inputs["Vector"], co.outputs["Generated"])
    N.met(img.inputs["Vector"], tourne.outputs[0])
    N.met(borne.inputs[0], img.outputs[0])
    borne.inputs[1].default_value = (m * plafond,) * 3
    N.met(fond.inputs["Color"], borne.outputs[0])
    fond.inputs["Strength"].default_value = force
    colonnes = [int((0.75 + (a - tour) / 360) % 1 * l) for a in range(*vus)]
    bas = np.minimum(T[int(h * (0.5 + 0.6 / 180)):int(h * (0.5 + 4 / 180))][:, colonnes], m * plafond).mean((0, 1)) * force
    print("ciel photo", f, "soleil à", round(math.degrees(float(el[h // 2 + j]))), "degrés, force", round(force, 3), "horizon", bas)
    return tuple(float(k) * air for k in bas)


def lampe(soleil):
    az, el = (math.radians(k) for k in soleil)
    l = bpy.data.lights.new("soleil", "SUN")
    l.energy, l.color, l.angle = 12.8, (1.0, 0.665, 0.345), math.radians(0.8)
    o = bpy.data.objects.new("soleil", l)
    o.rotation_euler = (math.pi / 2 - el, 0, math.pi - az)
    bpy.context.scene.collection.objects.link(o)


def poser(moment, soleil):
    """Pose le ciel et un soleil ; rend la couleur de l'air à l'horizon, pour la brume."""
    nuit = moment == "soir"
    w = bpy.data.worlds.new("ciel_" + moment)
    bpy.context.scene.world = w
    w.use_nodes = True
    N = _Noeuds(w.node_tree)
    fond = next(q for q in w.node_tree.nodes if q.type == "BACKGROUND")
    if os.path.exists(os.path.join(PHOTOS, CIELS[moment][0])):
        air = photo(N, fond, moment, soleil)
        if not nuit:
            lampe(soleil)
        return air
    co, s = N.n("ShaderNodeTexCoord"), N.n("ShaderNodeSeparateXYZ")
    N.met(s.inputs[0], co.outputs["Generated"])
    x, y, z = s.outputs
    haut = N.m("MAXIMUM", z, 0.0)
    ciel = N.rampe(haut, SOIR if nuit else JOUR)
    az, el = (math.radians(k) for k in soleil)
    S = (math.sin(az), math.cos(az))
    # nuages : un plafond vu en perspective, éclairé du côté du soleil, gris bleuté dessous
    d = N.m("ADD", haut, 0.10)
    def nappe(dx, dy, fin):
        c = N.n("ShaderNodeCombineXYZ")
        N.met(c.inputs[0], N.m("ADD", N.m("DIVIDE", x, d), dx))
        N.met(c.inputs[1], N.m("ADD", N.m("DIVIDE", y, d), dy))
        b = N.n("ShaderNodeTexNoise")
        N.met(b.inputs["Vector"], c.outputs[0])
        for k, v in (("Scale", 0.62), ("Detail", fin), ("Roughness", 0.56), ("Distortion", 0.25)):
            b.inputs[k].default_value = v
        return b.outputs[0]
    a, b = nappe(3.7, 1.9, 9.0), nappe(3.7 + S[0] * 0.16, 1.9 + S[1] * 0.16, 5.0)
    dense = N.lisse(a, 0.50, 0.66)
    clair = N.lisse(N.m("SUBTRACT", a, b), -0.07, 0.10)
    ombre, lumiere = ((0.12, 0.075, 0.12), (0.66, 0.25, 0.16)) if nuit else ((0.50, 0.52, 0.60), (1.75, 1.42, 1.08))
    part = N.m("MULTIPLY", dense, N.m("MULTIPLY", N.lisse(haut, 0.015, 0.10), 0.62 if nuit else 0.88))
    vu = N.mele(part, ciel, N.mele(clair, ombre, lumiere))
    N.met(fond.inputs["Color"], vu)
    fond.inputs["Strength"].default_value = 0.62 if nuit else 1.55
    if not nuit:
        lampe(soleil)
    return tuple(k * (0.40 if nuit else 1.10) for k in (SOIR if nuit else JOUR)[1][1])
