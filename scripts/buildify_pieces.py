"""Pièces algériennes pour Buildify : fenêtres, moucharabiehs, balcons, portes, corniches, terrasses.

Convention Buildify : pièce de 3 m de large, origine en bas au milieu du mur, extérieur vers -Y.
Chaque matière est une couleur de PALETTE ; VITRE s'allume dans la scène du site.
"""
import math
import bpy

L, H = 3.0, 3.3
PALETTE = dict(
    CHAUX="#e6dfd0", PIERRE="#b9ad97", BLEU="#1f5c86", NUIT="#143c5c", BOIS="#4f2e1c", MIEL="#7d4e2c",
    FER="#1d1f22", VITRE="#20242c", TUILE="#a5472c", VERTE="#1f6a4f", BLANC="#d8d8d4", FEUILLE="#3f6b2f",
    CLAIR="#5c8a3c", FLEUR="#c23a5e", TERRE="#8f4a2c", LIN="#e9e4d8", ROUGE="#8e2a2c", OR="#d9a441",
    INDIGO="#2d5c86", ZINC="#8f9294", FAIENCE="#1d4f8a", CUIVRE="#a86a3a",
)
NOMS = list(PALETTE)


class Piece:
    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def _faces(self, pts, faces, c):
        n = len(self.v)
        self.v += pts
        self.f += [tuple(n + i for i in f) for f in faces]
        self.c += [NOMS.index(c)] * len(faces)
        return self

    def boite(self, x0, x1, y0, y1, z0, z1, c, dos=False):
        """Parallélépipède ; la face contre le mur (y1) n'est faite que si on la voit."""
        p = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        f = [(0, 1, 5, 4), (1, 3, 7, 5), (2, 0, 4, 6), (4, 5, 7, 6), (0, 2, 3, 1)]
        return self._faces(p, f + ([(3, 2, 6, 7)] if dos else []), c)

    def quad(self, a, b, c_, d, c):
        return self._faces([a, b, c_, d], [(0, 1, 2, 3)], c)

    def cyl(self, x, y, z0, z1, r0, r1, n, c, haut=True):
        a = [2 * math.pi * i / n for i in range(n)]
        p = [(x + r0 * math.cos(t), y + r0 * math.sin(t), z0) for t in a]
        p += [(x + r1 * math.cos(t), y + r1 * math.sin(t), z1) for t in a]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return self._faces(p, f + ([tuple(range(n, 2 * n))] if haut else []), c)

    def rondin(self, x, z, y0, y1, r, c):
        n = 6
        a = [2 * math.pi * i / n for i in range(n)]
        p = [(x + r * math.cos(t), y0, z + r * math.sin(t)) for t in a]
        p += [(x + r * math.cos(t), y1, z + r * math.sin(t)) for t in a]
        return self._faces(p, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1]], c)

    def arc(self, r, x, zc, ep, y, c, n=10, outre=0.0):
        """Encadrement en arc (outrepassé si outre > 0), en saillie de y sur le mur."""
        a = [-outre + (math.pi + 2 * outre) * i / n for i in range(n + 1)]
        pt = lambda R, t, Y: (x + R * math.cos(t), Y, zc + R * math.sin(t))
        for t, s in zip(a, a[1:]):
            R = r + ep
            self.quad(pt(r, s, y), pt(r, t, y), pt(R, t, y), pt(R, s, y), c)
            self.quad(pt(R, s, y), pt(R, t, y), pt(R, t, 0), pt(R, s, 0), c)
            self.quad(pt(r, t, y), pt(r, s, y), pt(r, s, 0), pt(r, t, 0), c)
        return self

    def disque(self, r, x, zc, y, c, n=10):
        """Demi-disque plat (haut d'une baie en arc)."""
        p = [(x, y, zc)] + [(x + r * math.cos(math.pi * i / n), y, zc + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
        return self._faces(p, [(0, i + 1, i + 2)[::-1] for i in range(n)], c)

    def objet(self, nom, collection):
        m = bpy.data.meshes.new(nom)
        m.from_pydata(self.v, [], self.f)
        for n in NOMS:
            mat = bpy.data.materials.get("k_" + n) or matiere(n)
            m.materials.append(mat)
        m.polygons.foreach_set("material_index", self.c)
        m.update()
        o = bpy.data.objects.new(nom, m)
        collection.objects.link(o)
        return o


def lin(h):
    v = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]


def matiere(n):
    m = bpy.data.materials.new("k_" + n)
    m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*lin(PALETTE[n]), 1)
    b.inputs["Roughness"].default_value = 0.8
    if n == "VITRE":
        b.inputs["Emission Color"].default_value = (1, 0.55, 0.2, 1)
        b.inputs["Emission Strength"].default_value = 2.5
    return m


# ---------- morceaux communs ----------
def cadre(k, w, z0, z1, ep=0.13, y=-0.12, c="CHAUX"):
    k.boite(-w - ep, -w, y, 0, z0, z1, c).boite(w, w + ep, y, 0, z0, z1, c)
    k.boite(-w - ep, w + ep, y, 0, z1, z1 + ep, c)
    return k.boite(-w - ep - 0.07, w + ep + 0.07, y - 0.12, 0, z0 - 0.1, z0, c)


def vitres(k, w, z0, z1, c="NUIT"):
    k.quad((-w, -0.015, z0), (w, -0.015, z0), (w, -0.015, z1), (-w, -0.015, z1), "VITRE")
    k.boite(-0.03, 0.03, -0.05, 0, z0, z1, c)
    z = z0 + (z1 - z0) * 0.68
    return k.boite(-w, w, -0.045, 0, z - 0.025, z + 0.025, c)


def persiennes(k, w, z0, z1, c="BLEU", bord="NUIT"):
    for s in (-1, 1):
        a, b = sorted((s * (w + 0.14), s * (w + 0.14 + w * 0.92)))
        k.boite(a, b, -0.05, 0, z0, z1, bord)
        n = 6
        for i in range(n):
            z = z0 + 0.06 + (z1 - z0 - 0.12) * i / n
            e = (z1 - z0 - 0.12) / n
            k.quad((a + 0.05, -0.105, z), (b - 0.05, -0.105, z), (b - 0.05, -0.055, z + e * 0.92), (a + 0.05, -0.055, z + e * 0.92), c)
    return k


def garde_corps(k, w, prof, z, h=0.95, n=11):
    """Fer forgé : barreaux, lisses et volutes en losange."""
    k.boite(-w, w, -prof, 0, z - 0.14, z, "CHAUX", True)
    k.boite(-w - 0.05, w + 0.05, -prof - 0.05, 0, z - 0.19, z - 0.14, "PIERRE", True)
    for zz in (z + 0.08, z + h):
        k.boite(-w, w, -prof + 0.02, -prof + 0.06, zz - 0.02, zz + 0.02, "FER", True)
        for s in (-w, w - 0.04):
            k.boite(s, s + 0.04, -prof + 0.02, 0, zz - 0.02, zz + 0.02, "FER", True)
    for i in range(n):
        x = -w + 0.02 + (2 * w - 0.04) * i / (n - 1)
        k.quad((x - 0.014, -prof + 0.04, z), (x + 0.014, -prof + 0.04, z), (x + 0.014, -prof + 0.04, z + h), (x - 0.014, -prof + 0.04, z + h), "FER")
        k.quad((x + 0.014, -prof + 0.045, z), (x - 0.014, -prof + 0.045, z), (x - 0.014, -prof + 0.045, z + h), (x + 0.014, -prof + 0.045, z + h), "FER")
    for i in range(1, n - 1, 3):
        x = -w + 0.02 + (2 * w - 0.04) * (i + 0.5) / (n - 1)
        r, y, m = 0.1, -prof + 0.015, z + h * 0.52
        k.quad((x, y, m - 2 * r), (x + r, y, m), (x, y, m + 2 * r), (x - r, y, m), "FER")
    for s in (-1, 1):  # consoles de pierre
        x = s * (w - 0.18)
        k._faces([(x - 0.08, -prof * 0.8, z - 0.19), (x + 0.08, -prof * 0.8, z - 0.19), (x + 0.08, 0, z - 0.6), (x - 0.08, 0, z - 0.6), (x - 0.08, 0, z - 0.19), (x + 0.08, 0, z - 0.19)],
                 [(0, 3, 2, 1), (0, 4, 3), (1, 2, 5)], "PIERRE")
    return k


# ---------- maisons de la Casbah ----------
def maison_vide():
    return Piece().boite(-0.09, 0.09, -0.03, 0, 2.3, 2.42, "PIERRE")


def maison_lucarne():
    k = cadre(Piece(), 0.3, 1.35, 2.15)
    vitres(k, 0.3, 1.35, 2.15, "BOIS")
    for i in range(4):
        x = -0.225 + 0.15 * i
        k.boite(x - 0.012, x + 0.012, -0.1, -0.075, 1.35, 2.15, "FER")
    for i in range(4):
        z = 1.45 + 0.2 * i
        k.boite(-0.3, 0.3, -0.1, -0.075, z - 0.012, z + 0.012, "FER")
    return k


def maison_fenetre(c="BLEU", bord="NUIT"):
    k = cadre(Piece(), 0.42, 0.95, 2.2)
    return persiennes(vitres(k, 0.42, 0.95, 2.2, bord), 0.42, 0.95, 2.2, c, bord)


def maison_arc():
    k = Piece()
    w, z = 0.4, 1.75
    k.quad((-w, -0.015, 0.9), (w, -0.015, 0.9), (w, -0.015, z), (-w, -0.015, z), "VITRE").disque(w, 0, z, -0.015, "VITRE")
    k.arc(w, 0, z, 0.14, -0.13, "CHAUX")
    k.boite(-w - 0.14, -w, -0.13, 0, 0.9, z, "CHAUX").boite(w, w + 0.14, -0.13, 0, 0.9, z, "CHAUX")
    k.boite(-w - 0.24, w + 0.24, -0.24, 0, 0.8, 0.9, "FAIENCE").boite(-0.03, 0.03, -0.05, 0, 0.9, z + w, "BOIS")
    return k.boite(-w, w, -0.05, 0, z - 0.03, z + 0.03, "BOIS")


def moucharabieh():
    """Balcon de bois fermé et ajouré, posé sur des rondins de thuya, comme rue de la Mer Rouge."""
    k = Piece()
    w, p, z0, z1 = 0.95, 0.75, 0.55, 2.75
    for i in range(5):
        k.rondin(-w + 0.12 + i * (2 * w - 0.24) / 4, z0 - 0.08, -p - 0.12, 0, 0.07, "BOIS")
    k.boite(-w, w, -p, 0, z0, z0 + 0.75, "MIEL", False)
    for i in range(4):
        x = -w + 0.08 + i * (2 * w - 0.16) / 4
        k.boite(x + 0.04, x + (2 * w - 0.16) / 4 - 0.04, -p - 0.03, -p, z0 + 0.12, z0 + 0.62, "BOIS")
    k.boite(-w + 0.05, w - 0.05, -p + 0.08, 0, z0 + 0.75, z1, "VITRE")
    pas = 0.24
    n = int(2 * w / pas)
    for i in range(n + 1):
        x = -w + 2 * w * i / n
        k.boite(x - 0.028, x + 0.028, -p, -p + 0.05, z0 + 0.75, z1, "MIEL")
    for i in range(4):
        z = z0 + 0.9 + i * 0.34
        k.boite(-w, w, -p - 0.012, -p, z - 0.02, z + 0.02, "BOIS")
        for s in (-1, 1):
            a, b = sorted((s * w, s * (w + 0.012)))
            k.boite(a, b, -p, 0, z - 0.02, z + 0.02, "BOIS")
    for i in range(4):
        y = -p + p * i / 4
        for s in (-1, 1):
            a, b = sorted((s * w, s * (w - 0.05)))
            k.boite(a, b, y, y + 0.055, z0 + 0.75, z1, "MIEL")
    k.boite(-w - 0.08, w + 0.08, -p - 0.08, 0, z1, z1 + 0.1, "BOIS")
    k.quad((-w - 0.16, -p - 0.2, z1 + 0.08), (w + 0.16, -p - 0.2, z1 + 0.08), (w + 0.16, 0, z1 + 0.42), (-w - 0.16, 0, z1 + 0.42), "VERTE")
    for i in range(12):
        x = -w - 0.12 + i * (2 * w + 0.24) / 11
        k.quad((x - 0.035, -p - 0.21, z1 + 0.13), (x + 0.035, -p - 0.21, z1 + 0.13), (x + 0.035, 0, z1 + 0.47), (x - 0.035, 0, z1 + 0.47), "VERTE")
    return k


def porte(c="BOIS", clous="CUIVRE"):
    """Porte cloutée dans son arc outrepassé, tympan de faïence et lanterne."""
    k = Piece()
    w, z = 0.62, 1.75
    k.boite(-w, w, -0.05, 0, 0, z, c).disque(w, 0, z, -0.05, "FAIENCE")
    k.boite(-0.02, 0.02, -0.07, 0, 0, z, "FER")
    for i in range(6):
        for j in range(8):
            x, zz = -w + 0.12 + i * (2 * w - 0.24) / 5, 0.2 + j * 0.2
            k._faces([(x - 0.032, -0.05, zz - 0.032), (x + 0.032, -0.05, zz - 0.032), (x + 0.032, -0.05, zz + 0.032), (x - 0.032, -0.05, zz + 0.032), (x, -0.085, zz)],
                     [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], clous)
    k.arc(w, 0, z + 0.08, 0.24, -0.16, "PIERRE", 12, 0.22)
    for s in (-1, 1):
        a, b = sorted((s * w, s * (w + 0.24)))
        k.boite(a, b, -0.16, 0, 0, z + 0.02, "PIERRE")
        k.boite(a - 0.04, b + 0.04, -0.2, 0, z - 0.1, z + 0.02, "CHAUX")
    k.boite(-w - 0.35, w + 0.35, -0.45, 0, -0.16, 0, "PIERRE")
    k.boite(-0.02, 0.02, -0.42, -0.1, 2.86, 2.9, "FER").cyl(0, -0.4, 2.45, 2.75, 0.1, 0.13, 6, "VITRE").cyl(0, -0.4, 2.75, 2.92, 0.16, 0.02, 6, "FER")
    return k


def faitage():
    """Haut des maisons : acrotère à petits merlons et rang de tuiles vertes."""
    k = Piece()
    k.boite(-1.5, 1.5, -0.16, 0, -0.08, 0.04, "CHAUX", False)
    k.quad((-1.5, -0.24, 0.02), (1.5, -0.24, 0.02), (1.5, 0, 0.2), (-1.5, 0, 0.2), "VERTE")
    for i in range(10):
        x = -1.35 + i * 0.3
        k.quad((x - 0.045, -0.25, 0.06), (x + 0.045, -0.25, 0.06), (x + 0.045, 0, 0.25), (x - 0.045, 0, 0.25), "VERTE")
    return k


# ---------- immeubles blancs d'Alger ----------
def imm_fenetre(c="BLEU", bord="NUIT"):
    k = cadre(Piece(), 0.5, 0.55, 2.55, 0.15, -0.14)
    persiennes(vitres(k, 0.5, 0.55, 2.55, "CHAUX"), 0.5, 0.55, 2.55, c, bord)
    k.boite(-0.78, 0.78, -0.3, 0, 2.78, 2.88, "CHAUX")
    return k


def imm_balcon(c="BLEU", bord="NUIT"):
    k = cadre(Piece(), 0.55, 0.16, 2.55, 0.15, -0.14)
    persiennes(vitres(k, 0.55, 0.16, 2.55, "CHAUX"), 0.55, 0.16, 2.55, c, bord)
    k.arc(0.62, 0, 2.62, 0.1, -0.2, "PIERRE", 8)
    return garde_corps(k, 1.3, 0.85, 0.14)


def imm_bow():
    """Oriel arrondi des immeubles du front de mer."""
    k = Piece()
    n = 5
    a = [math.pi * i / n for i in range(n + 1)]
    pt = lambda t, z, r=1.0: (-1.05 * r * math.cos(t), -0.9 * r * math.sin(t), z)
    for t, s in zip(a, a[1:]):
        for z0, z1, c, r in ((0, 0.8, "CHAUX", 1), (0.8, 2.6, "VITRE", 0.97), (2.6, 3.3, "CHAUX", 1)):
            k.quad(pt(t, z0, r), pt(s, z0, r), pt(s, z1, r), pt(t, z1, r), c)
        k.quad(pt(t, 0.8, 1.06), pt(s, 0.8, 1.06), pt(s, 0.72, 1.06), pt(t, 0.72, 1.06), "PIERRE")
        k.quad(pt(t, 0.8, 1.06), pt(t, 0.8, 0.95), pt(s, 0.8, 0.95), pt(s, 0.8, 1.06), "CHAUX")
        k.quad(pt(t, 2.62, 1.05), pt(s, 2.62, 1.05), pt(s, 2.72, 1.05), pt(t, 2.72, 1.05), "PIERRE")
    for t in a[1:-1] + [(p + q) / 2 for p, q in zip(a, a[1:])]:
        x, y, _ = pt(t, 0)
        k.cyl(x, y, 0.8, 2.6, 0.045, 0.045, 4, "CHAUX", False)
    return k


def arcade(devanture="VITRE"):
    """Rez-de-chaussée à arcades, avec rideau baissé ou boutique éclairée."""
    k = Piece()
    r, z = 1.12, 1.75
    k.boite(-r, r, -0.02, 0, 0, z, devanture).disque(r, 0, z, -0.02, "NUIT" if devanture == "VITRE" else "BOIS")
    k.arc(r, 0, z, 0.2, -0.24, "PIERRE", 12)
    for s in (-1, 1):
        a, b = sorted((s * r, s * 1.5))
        k.boite(a, b, -0.24, 0, 0, z, "PIERRE").boite(a - 0.03, b + 0.03, -0.29, 0, z - 0.12, z, "CHAUX").boite(a - 0.03, b + 0.03, -0.29, 0, 0, 0.3, "PIERRE")
    if devanture == "VITRE":
        for x in (-0.38, 0.38):
            k.boite(x - 0.03, x + 0.03, -0.07, 0, 0, z, "BOIS")
        k.boite(-r, r, -0.09, 0, 0, 0.5, "BOIS").boite(-r, r, -0.09, 0, z - 0.06, z + 0.06, "BOIS")
        for i in range(6):  # store de toile rayée
            x0, x1 = -1.1 + i * 2.2 / 6, -1.1 + (i + 1) * 2.2 / 6
            k.quad((x0, -1.05, 1.95), (x1, -1.05, 1.95), (x1, -0.2, 2.4), (x0, -0.2, 2.4), ("ROUGE", "LIN")[i % 2])
            k.quad((x0, -1.05, 1.78), (x1, -1.05, 1.78), (x1, -1.05, 1.95), (x0, -1.05, 1.95), ("ROUGE", "LIN")[i % 2])
    else:
        for i in range(12):
            k.boite(-r, r, -0.05, 0, 0.05 + i * 0.14, 0.13 + i * 0.14, "ZINC")
    return k.boite(-1.5, 1.5, -0.3, 0, 3.12, 3.3, "CHAUX")


def corniche():
    k = Piece()
    k.boite(-1.5, 1.5, -0.55, 0, -0.1, 0.06, "CHAUX").boite(-1.5, 1.5, -0.42, 0, -0.24, -0.1, "PIERRE")
    for i in range(6):
        x = -1.25 + i * 0.5
        k.boite(x - 0.08, x + 0.08, -0.38, 0, -0.55, -0.24, "CHAUX")
    k.boite(-1.5, 1.5, -0.07, 0, 0.8, 0.95, "CHAUX")
    for i in range(6):
        x = -1.25 + i * 0.5
        k.boite(x - 0.07, x + 0.07, -0.06, 0, 0.1, 0.8, "PIERRE")
    return k


def rien():
    return Piece()._faces([(0, 0, 0), (0.001, 0, 0), (0, 0.001, 0)], [(0, 1, 2)], "CHAUX")


def pilastre():
    return Piece().boite(-0.22, 0.22, -0.1, 0.05, 0, 3.0, "PIERRE", True).boite(-0.27, 0.27, -0.14, 0.05, 3.0, 3.3, "CHAUX", True)


# ---------- terrasses ----------
def cheminee():
    k = Piece().boite(-0.28, 0.28, -0.22, 0.22, 0, 1.05, "CHAUX", True).boite(-0.35, 0.35, -0.29, 0.29, 1.05, 1.14, "PIERRE", True)
    for x in (-0.13, 0.13):
        k.cyl(x, 0, 1.14, 1.42, 0.09, 0.075, 6, "TERRE")
    return k


def feuillage(k, x, y, z, r, n, graine=0, fleurs=True):
    for i in range(n):
        a, e = i * 2.4 + graine, (i * 0.618) % 1
        q = r * math.sqrt((i + 0.5) / n)
        px, py, pz = x + q * math.cos(a), y + q * math.sin(a), z + r * 0.9 * e
        s = r * (0.5 if n < 20 else 0.24)
        c = "FLEUR" if fleurs and i % 4 == 0 else ("FEUILLE", "CLAIR")[i % 2]
        ux, uy = math.cos(a + 1.2) * s, math.sin(a + 1.2) * s
        k.quad((px - ux, py - uy, pz), (px + math.sin(a) * s * 0.5, py - math.cos(a) * s * 0.5, pz - s * 0.35), (px + ux, py + uy, pz + s * 0.2), (px - math.sin(a) * s * 0.5, py + math.cos(a) * s * 0.5, pz + s * 0.6), c)
    return k


def pots():
    k = Piece()
    for i, (x, y, r) in enumerate(((-0.45, 0, 0.24), (0.1, 0.15, 0.3), (0.55, -0.1, 0.2))):
        k.cyl(x, y, 0, r * 1.5, r * 0.7, r, 8, ("TERRE", "FAIENCE", "TERRE")[i])
        feuillage(k, x, y, r * 1.5, r * 1.5, 14, i)
    return k


def events():
    k = Piece()
    for x, h in ((-0.2, 0.9), (0.2, 0.6)):
        k.cyl(x, 0, 0, h, 0.07, 0.07, 6, "ZINC").cyl(x, 0, h, h + 0.16, 0.15, 0.02, 6, "ZINC")
    return k


def citerne():
    k = Piece().boite(-0.75, 0.75, -0.6, 0.6, 0, 0.35, "PIERRE", True)
    k.cyl(0, 0, 0.35, 1.6, 0.56, 0.56, 12, "BLANC").cyl(0, 0, 1.6, 1.78, 0.56, 0.2, 12, "BLANC").cyl(0, 0, 0.9, 0.96, 0.585, 0.585, 12, "ZINC")
    return k.cyl(0.66, 0, 0.35, 1.3, 0.03, 0.03, 4, "ZINC")


def linge():
    k = Piece()
    for x in (-1.6, 1.6):
        k.boite(x - 0.03, x + 0.03, -0.03, 0.03, 0, 1.95, "BOIS", True)
    for y in (-0.18, 0.18):
        k.boite(-1.6, 1.6, y - 0.008, y + 0.008, 1.88, 1.9, "LIN", True)
    x = -1.5
    for i, c in enumerate(("LIN", "ROUGE", "BLANC", "INDIGO", "OR", "LIN", "VERTE")):
        w, h, y = 0.36 + (i * 37 % 5) * 0.03, 0.75 + (i * 53 % 7) * 0.09, (-0.18, 0.18)[i % 2]
        for s in (0.004, -0.004):
            q = [(x, y + s, 1.9 - h), (x + w / 2, y + s + 0.07, 1.9 - h), (x + w / 2, y + s, 1.89), (x, y + s, 1.89)]
            r = [(x + w / 2, y + s + 0.07, 1.9 - h), (x + w, y + s - 0.03, 1.9 - h), (x + w, y + s, 1.89), (x + w / 2, y + s, 1.89)]
            for f in (q, r):
                k.quad(*(f if s < 0 else f[::-1]), c)
        x += w + 0.05
    return k


def pergola():
    """Treille de terrasse : vigne et bougainvillier, banquette, tapis et plateau à thé."""
    k = Piece()
    w, d, h = 1.55, 1.15, 2.25
    for x in (-w, w):
        for y in (-d, d):
            k.boite(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, h, "BOIS", True)
        k.boite(x - 0.05, x + 0.05, -d - 0.25, d + 0.25, h, h + 0.12, "BOIS", True)
    for i in range(9):
        y = -d - 0.15 + i * (2 * d + 0.3) / 8
        k.boite(-w - 0.2, w + 0.2, y - 0.035, y + 0.035, h + 0.12, h + 0.2, "MIEL", True)
    feuillage(k, -0.6, 0.3, h + 0.15, 1.2, 90, 1)
    feuillage(k, 1.1, -0.5, h + 0.1, 0.7, 36, 3)
    k.boite(-1.3, 1.3, -0.95, 0.95, 0, 0.03, "ROUGE", True).boite(-1.1, 1.1, -0.75, 0.75, 0.03, 0.036, "OR", True).boite(-0.95, 0.95, -0.6, 0.6, 0.036, 0.042, "INDIGO", True)
    k.boite(-1.45, 1.45, 0.65, 1.1, 0.03, 0.38, "CHAUX", True)
    for i in range(5):
        x = -1.2 + i * 0.6
        k.boite(x - 0.26, x + 0.26, 0.72, 1.05, 0.38, 0.52, ("OR", "ROUGE", "LIN", "ROUGE", "OR")[i], True)
    return k.cyl(0, 0, 0.04, 0.34, 0.12, 0.3, 8, "CUIVRE").cyl(0, 0, 0.34, 0.37, 0.4, 0.4, 12, "CUIVRE").cyl(0.1, 0, 0.37, 0.58, 0.07, 0.03, 6, "ZINC").cyl(0, 0, 1.75, 2.0, 0.1, 0.14, 6, "VITRE")


def edicule():
    """Sortie d'escalier voûtée avec sa porte bleue."""
    k = Piece()
    w, d, h = 1.0, 1.25, 2.1
    k.boite(-w, w, -d, d, 0, h, "CHAUX", True)
    n = 8
    a = [math.pi * i / n for i in range(n + 1)]
    pt = lambda t, y: (w * math.cos(t), y, h + 0.62 * math.sin(t))
    for t, s in zip(a, a[1:]):
        k.quad(pt(t, -d), pt(t, d), pt(s, d), pt(s, -d), "CHAUX")
        for y in (-d, d):
            f = (pt(t, y), pt(s, y), (0, y, h))
            k._faces(list(f), [(0, 1, 2)[:: -1 if y > 0 else 1]], "CHAUX")
    k.boite(-0.42, 0.42, -d - 0.05, -d, 0, 1.75, "BLEU").boite(-0.02, 0.02, -d - 0.07, -d, 0, 1.75, "NUIT")
    k.boite(-0.56, -0.42, -d - 0.09, -d, 0, 1.85, "PIERRE").boite(0.42, 0.56, -d - 0.09, -d, 0, 1.85, "PIERRE").boite(-0.6, 0.6, -d - 0.13, -d, 1.8, 1.95, "PIERRE")
    return k


def verriere():
    """Verrière éclairée au-dessus d'un puits de lumière."""
    k = Piece()
    w, d = 1.35, 1.35
    k.boite(-w, w, -d, d, 0, 0.5, "CHAUX", True).boite(-w - 0.07, w + 0.07, -d - 0.07, d + 0.07, 0.5, 0.58, "PIERRE", True)
    s = [(-w, -d, 0.58), (w, -d, 0.58), (w, d, 0.58), (-w, d, 0.58)]
    t = (0, 0, 1.35)
    for i in range(4):
        a, b = s[i], s[(i + 1) % 4]
        k._faces([a, b, t], [(0, 1, 2)], "VITRE")
        for j in range(5):
            u = j / 4
            p = [a[q] * (1 - u) + b[q] * u for q in range(3)]
            m = [p[q] * 0.03 + t[q] * 0.97 for q in range(3)]
            dx, dy = (b[0] - a[0]) / (2 * w) * 0.025, (b[1] - a[1]) / (2 * w) * 0.025
            k.quad((p[0] - dx, p[1] - dy, p[2] + 0.03), (p[0] + dx, p[1] + dy, p[2] + 0.03), (m[0] + dx, m[1] + dy, m[2] + 0.03), (m[0] - dx, m[1] - dy, m[2] + 0.03), "FER")
    return k


# Variantes nommées : une seule couleur de volets par maison (voir « ordonne » dans buildify_casbah.py).
def maison_fenetre_miel():
    return maison_fenetre("MIEL", "BOIS")


def porte_bleue():
    return porte("NUIT")


def imm_fenetre_verte():
    return imm_fenetre("VERTE", "FEUILLE")


def imm_balcon_vert():
    return imm_balcon("VERTE", "FEUILLE")


def arcade_fermee():
    return arcade("ZINC")


# Collection Buildify -> pièces ; un doublon rend la pièce plus fréquente (Buildify tire au sort).
KIT = {
    "maison": dict(
        rez=[porte, maison_lucarne, maison_vide, porte_bleue, maison_vide],
        etage=[maison_lucarne, maison_fenetre, moucharabieh, maison_vide, maison_arc, maison_fenetre_miel, maison_vide],
        haut=[faitage],
        pilier=[rien, rien, rien],
    ),
    "immeuble": dict(
        rez=[arcade, arcade_fermee, arcade],
        etage=[imm_fenetre, imm_balcon, imm_bow, imm_fenetre_verte, imm_balcon_vert],
        haut=[corniche],
        pilier=[pilastre, rien, pilastre],
    ),
}
TERRASSE = dict(petit=[cheminee, pots, events, citerne, linge, pergola, edicule, verriere, pots, cheminee, citerne, linge])
