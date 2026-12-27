"""Matières propres à la maison : stuc sculpté, bois peint, cire, eau, nappe, écorce, ballon, papier, tuile."""
import bpy

import matieres as M
from matieres import Atelier, couleur, unique


def _etoile(a, plan, taille, dec=0.0):
    u, v = [a.math("ADD", a.math("DIVIDE", k, taille), dec) for k in a.axes(plan)]
    x, y = [a.math("ABSOLUTE", a.math("SUBTRACT", a.math("FRACT", k), 0.5)) for k in (u, v)]
    return a.math("MINIMUM", a.math("MAXIMUM", x, y), a.math("DIVIDE", a.math("ADD", x, y), 1.41421))


def _trait(a, d, r, e):
    return a.rampe(a.math("ABSOLUTE", a.math("SUBTRACT", d, r)), e, e * 0.4)


def _entrelacs(a, plan, taille):
    d1, d2 = _etoile(a, plan, taille), _etoile(a, plan, taille, 0.5)
    m = a.math("MAXIMUM", _trait(a, d1, 0.33, 0.035), _trait(a, d2, 0.2, 0.03))
    m = a.math("MAXIMUM", m, _trait(a, d1, 0.2, 0.025))
    return a.math("MAXIMUM", m, a.rampe(d1, 0.1, 0.07)), d1, d2


@unique
def stuc(c="#efe4d0", taille=0.34, plan="xz", creux="#b99f7c"):
    """Plâtre sculpté : entrelacs en vrai relief, creux ombrés."""
    a = Atelier("MAT-stuc")
    m, _, _ = _entrelacs(a, plan, taille)
    ton = a.melange(m, couleur(creux), couleur(c))
    ton = a.melange(a.rampe(a.bruit(3), 0.4, 0.7, 0, 0.25), ton, couleur(creux))
    h = a.math("ADD", m, a.math("MULTIPLY", a.bruit(70), 0.12))
    return a.fini(ton, a.rampe(a.bruit(9), 0.3, 0.7, 0.78, 0.94), a.relief(h, 0.02, 1.0))


@unique
def bois_peint(c="#5a3018", motif="#c9983f", fond="#1f5a50", taille=0.5, plan="xy", force=0.8, coeur="#8c2f22", sombre="#2e170b"):
    """Plafond ou porte de bois peint : étoiles colorées et filets d'or un peu effacés."""
    a = Atelier("MAT-bois-peint")
    m, d1, d2 = _entrelacs(a, plan, taille)
    veine = a.bruit(2.4, 6, 0.6, a.etire(1, 10, 10), 0.5)
    base = a.melange(a.rampe(veine, 0.3, 0.68), couleur(sombre), couleur(c))
    ton = a.melange(a.math("LESS_THAN", d1, 0.31), base, couleur(fond))
    ton = a.melange(a.math("LESS_THAN", d1, 0.18), ton, couleur(coeur))
    ton = a.melange(m, ton, couleur(motif))
    efface = a.rampe(a.bruit(16, 5), 0.52, 0.72, force, force * 0.35)
    ton = a.melange(efface, base, ton)
    h = a.math("ADD", m, a.math("MULTIPLY", veine, 0.25))
    return a.fini(ton, a.rampe(a.bruit(12), 0.3, 0.7, 0.42, 0.62), a.relief(h, 0.006, 0.9), Coat_Weight=0.12, Coat_Roughness=0.3)


@unique
def cire(c="#efe0c2"):
    a = Atelier("MAT-cire")
    ton = a.melange(a.rampe(a.bruit(24), 0.35, 0.7, 0, 0.4), couleur(c), couleur("#d9b980"))
    return a.fini(ton, a.rampe(a.bruit(30), 0.3, 0.7, 0.35, 0.55), a.relief(a.bruit(50), 0.0015, 0.5),
                  Subsurface_Weight=0.5, Subsurface_Scale=0.02)


@unique
def eau(c="#1d5a5c"):
    a = Atelier("MAT-eau")
    ton = a.melange(a.rampe(a.bruit(3), 0.35, 0.7), couleur(c), couleur("#0d3338"))
    h = a.math("ADD", a.bruit(7, 3, tord=1.2), a.math("MULTIPLY", a.bruit(19, 2), 0.4))
    return a.fini(ton, a.rampe(a.bruit(5), 0.3, 0.7, 0.02, 0.06), a.relief(h, 0.02, 0.5), Specular_IOR_Level=0.8)


@unique
def tuile(c="#1f6b57"):
    a = Atelier("MAT-tuile")
    ton = a.melange(a.rampe(a.bruit(6), 0.35, 0.68), couleur(c), couleur("#0f3f3a"))
    ton = a.melange(a.rampe(a.bruit(26), 0.6, 0.75, 0, 0.5), ton, couleur("#8a7a5a"))
    return a.fini(ton, a.rampe(a.bruit(14), 0.3, 0.7, 0.14, 0.4), a.relief(a.bruit(30), 0.002, 0.5), Coat_Weight=0.4)


@unique
def ballon(c="#b43a4a"):
    """Latex : mince, un peu translucide, reflets nets."""
    a = Atelier("MAT-ballon")
    b = couleur(c)
    f = a.n("ShaderNodeLayerWeight")
    f.inputs["Blend"].default_value = 0.4
    ton = a.melange(f.outputs["Facing"], tuple(min(0.86, k * 1.25 + 0.02) for k in b[:3]) + (1,), tuple(k * 0.55 for k in b[:3]) + (1,))
    return a.fini(ton, a.rampe(a.bruit(8), 0.3, 0.7, 0.1, 0.2), a.relief(a.bruit(5), 0.004, 0.15), Subsurface_Weight=0.35, Subsurface_Scale=0.05, Coat_Weight=0.3)


@unique
def papier(c="#f1e7d6", rugueux=0.7):
    a = Atelier("MAT-papier")
    ton = a.melange(a.rampe(a.bruit(40), 0.35, 0.7, 0, 0.3), couleur(c), couleur("#c9b48f"))
    return a.fini(ton, a.rampe(a.bruit(18), 0.3, 0.7, rugueux - 0.08, rugueux + 0.1), a.relief(a.bruit(400, 3), 0.0004, 0.6), Subsurface_Weight=0.1)


@unique
def creme(c="#f3e6d2"):
    """Glaçage, crème, dragée."""
    a = Atelier("MAT-creme")
    b = couleur(c)
    ton = a.melange(a.rampe(a.bruit(30), 0.35, 0.7, 0, 0.35), b, tuple(k * 0.78 for k in b[:3]) + (1,))
    return a.fini(ton, a.rampe(a.bruit(22), 0.3, 0.7, 0.3, 0.48), a.relief(a.bruit(60, 3), 0.0015, 0.5), Subsurface_Weight=0.35, Subsurface_Scale=0.012, Coat_Weight=0.12)


@unique
def petale(c="#e9c4c0", bord="#fbf0ea"):
    a = Atelier("MAT-petale")
    ton = a.melange(a.rampe(a.bruit(34), 0.3, 0.7), couleur(c), couleur(bord))
    return a.fini(ton, a.rampe(a.bruit(40), 0.3, 0.7, 0.5, 0.7), a.relief(a.bruit(120), 0.0008, 0.5), Subsurface_Weight=0.4, Subsurface_Scale=0.01, Sheen_Weight=0.2)


@unique
def fleurs_tissu(fond="#e9dcc6", motif="#b9707a", feuille="#8a9a6b", taille=0.09):
    """Tissu d'ameublement semé de petites fleurs."""
    a = Atelier("MAT-tissu-fleuri")
    v = a.n("ShaderNodeTexVoronoi")
    v.inputs["Scale"].default_value = 1 / taille
    d = a.math("ADD", v.outputs["Distance"], a.math("MULTIPLY", a.math("SUBTRACT", a.bruit(90, 3), 0.5), 0.35))
    ton = a.melange(a.rampe(d, 0.46, 0.4), couleur(fond), couleur(feuille))
    ton = a.melange(a.rampe(d, 0.3, 0.25), ton, couleur(motif))
    ton = a.melange(a.rampe(d, 0.1, 0.07), ton, couleur("#d9b04f"))
    ton = a.melange(a.rampe(a.bruit(6), 0.35, 0.7, 0, 0.2), ton, couleur("#6b5a45"))
    return a.fini(ton, a.rampe(a.bruit(11), 0.3, 0.7, 0.78, 0.93), a.relief(a.bruit(900, 2), 0.0006, 0.6), Sheen_Weight=0.35)


@unique
def voile(c="#f6efe4", opacite=0.45):
    """Voilage : laisse passer la lumière, la trame reste visible dans les plis."""
    a = Atelier("MAT-voile")
    f = a.n("ShaderNodeLayerWeight")
    f.inputs["Blend"].default_value = 0.5
    al = a.math("ADD", opacite, a.math("MULTIPLY", f.outputs["Facing"], 0.5), borne=True)
    ton = a.melange(a.rampe(a.bruit(5), 0.3, 0.7, 0, 0.2), couleur(c), couleur("#cdbb9d"))
    return a.fini(ton, a.rampe(a.bruit(9), 0.3, 0.7, 0.7, 0.9), a.relief(a.bruit(700, 2), 0.0004, 0.5),
                  Alpha=al, Subsurface_Weight=0.3, Subsurface_Scale=0.02, Sheen_Weight=0.4)


def velours_or(arbre, p, source, tissu="#5d1020", seuil=0.16, metal="#d2a24c"):
    """Fauteuil Poly Haven : le bois sombre devient doré, le tissu clair devient velours."""
    N, L = arbre.nodes.new, arbre.links.new
    bw = N("ShaderNodeRGBToBW")
    L(source, bw.inputs[0])
    r = N("ShaderNodeMapRange")
    r.inputs[1].default_value, r.inputs[2].default_value = seuil, seuil + 0.05
    L(bw.outputs[0], r.inputs[0])
    masque = r.outputs[0]

    def mix(f, a, b, mode="MIX"):
        q = N("ShaderNodeMix")
        q.data_type, q.blend_type = "RGBA", mode
        for e, v in ((q.inputs[0], f), (q.inputs[6], a), (q.inputs[7], b)):
            L(v, e) if isinstance(v, bpy.types.NodeSocket) else setattr(e, "default_value", v)
        return q.outputs[2]
    clair = N("ShaderNodeMapRange")  # les ombres du tissu d'origine restent
    clair.inputs[1].default_value, clair.inputs[2].default_value, clair.inputs[3].default_value, clair.inputs[4].default_value = 0.15, 0.6, 0.55, 1.15
    L(bw.outputs[0], clair.inputs[0])
    vel = mix(1.0, couleur(tissu), clair.outputs[0], "MULTIPLY")
    L(mix(masque, couleur(metal), vel), p.inputs["Base Color"])
    inv = N("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    L(masque, inv.inputs[1])
    L(inv.outputs[0], p.inputs["Metallic"])
    ru = N("ShaderNodeMapRange")
    ru.inputs[3].default_value, ru.inputs[4].default_value = 0.27, 0.78
    L(masque, ru.inputs[0])
    L(ru.outputs[0], p.inputs["Roughness"])
    L(masque, p.inputs["Sheen Weight"])
    p.inputs["Sheen Roughness"].default_value = 0.4


@unique
def soie(c="#e7d6b4"):
    """Soie : reflets allongés, moirage discret."""
    a = Atelier("MAT-soie")
    b = couleur(c)
    moire = a.bruit(5, 4, 0.6, a.etire(1, 1, 7), 0.6)
    ton = a.melange(a.rampe(moire, 0.35, 0.68), b, tuple(k * 0.72 for k in b[:3]) + (1,))
    return a.fini(ton, a.rampe(a.bruit(8), 0.3, 0.7, 0.26, 0.42), a.relief(a.bruit(500, 2, 0.5, a.etire(1, 1, 0.1)), 0.0005, 0.5),
                  Sheen_Weight=0.5, Sheen_Roughness=0.3, Anisotropic=0.5)


@unique
def tapis_noue(fond="#6b1626", motif="#d2a34e", second="#12382f", taille=0.38):
    """Tapis noué : champ de médaillons, laine en relief, usure légère."""
    a = Atelier("MAT-tapis")
    d1, d2 = _etoile(a, "xy", taille), _etoile(a, "xy", taille, 0.5)
    fin = _etoile(a, "xy", taille / 4)
    ton = a.melange(a.math("LESS_THAN", d1, 0.36), couleur(fond), couleur(second))
    ton = a.melange(a.math("LESS_THAN", d1, 0.25), ton, couleur(fond))
    m = a.math("MAXIMUM", _trait(a, d1, 0.36, 0.022), a.math("MAXIMUM", _trait(a, d1, 0.25, 0.018), _trait(a, d2, 0.15, 0.02)))
    m = a.math("MAXIMUM", m, a.rampe(d1, 0.09, 0.07))
    m = a.math("MAXIMUM", m, a.math("MULTIPLY", a.math("LESS_THAN", fin, 0.12), 0.7))
    ton = a.melange(m, ton, couleur(motif))
    ton = a.melange(a.rampe(a.bruit(5, 6), 0.35, 0.72, 0, 0.4), ton, couleur("#3a2018"))
    h = a.math("ADD", a.bruit(420, 3), a.math("MULTIPLY", m, 0.6))
    return a.fini(ton, a.rampe(a.bruit(14), 0.3, 0.7, 0.85, 0.97), a.relief(h, 0.004, 0.9), Sheen_Weight=0.45, Sheen_Roughness=0.5)


@unique
def mer(c="#2f7396"):
    a = Atelier("MAT-mer")
    ton = a.melange(a.rampe(a.bruit(0.004, 6, vecteur=a.etire(0.25, 1, 1)), 0.35, 0.7), couleur(c), couleur("#5fa0b4"))
    h = a.math("ADD", a.bruit(0.05, 6, 0.65), a.math("MULTIPLY", a.bruit(0.4, 4), 0.2))
    return a.fini(ton, a.rampe(a.bruit(0.01), 0.3, 0.7, 0.18, 0.34), a.relief(h, 2.0, 0.6))


@unique
def colline(c="#5f7a86"):
    a = Atelier("MAT-colline")
    maisons = a.rampe(a.bruit(0.09, 6, 0.75), 0.56, 0.62)
    ton = a.melange(maisons, a.melange(a.rampe(a.bruit(0.01), 0.35, 0.7), couleur(c), couleur("#6f8f86")), couleur("#d9d6cc"))
    return a.fini(ton, a.rampe(a.bruit(0.05), 0.3, 0.7, 0.8, 0.95), a.relief(a.bruit(0.03, 6), 8, 0.6))
