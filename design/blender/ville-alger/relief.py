"""Retouches du relevé d'altitude d'Alger : grands espaces libres adoucis, terrasses aplanies pour la fête."""
import math
import os

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))


def palier(Z, pas, porte, h, zone, bord):
    """Sol aplani à la hauteur h. zone : d et l, mètres devant la porte puis vers la droite de la caméra."""
    a, k = math.radians(porte["cap"]), (len(Z) - 1) / 2
    J, I = np.mgrid[0 : len(Z), 0 : len(Z)]
    x, y = (I - k) * pas - porte["x"], (J - k) * pas - porte["y"]
    d, l = x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a)
    q = np.minimum(1.0, np.hypot(np.maximum(0, np.maximum(zone[0] - d, d - zone[1])), np.maximum(0, np.maximum(zone[2] - l, l - zone[3]))) / bord)
    Z += (h - Z) * (1 - q * q * (3 - 2 * q))


def lisser(Z, bati, mer, pas, r):
    """Le relevé bosselle les grands espaces libres : le boulevard ondulait. Rien ne bouge au pied des immeubles ni des quais."""
    f = os.path.join(ICI, "relief-lisse.npz")  # calculé une fois : Blender n'a pas scipy. L'effacer pour le refaire
    if os.path.exists(f):
        Z[:] = np.load(f)["Z"]
        return
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    q = ((np.arange(len(Z)) - (len(Z) - 1) / 2) * pas + r).clip(0, len(bati) - 1).astype(int)
    lire = lambda M: M[len(M) - 1 - q][:, q]
    terre = ~lire(mer)
    doux = gaussian_filter(np.where(terre, Z, 0.0), 7) / (gaussian_filter(terre.astype(float), 7) + 1e-6)
    w = np.clip((lire(distance_transform_edt(~bati)) - 5) / 22, 0, 1)
    w = np.minimum(w, np.clip((lire(distance_transform_edt(~mer)) - 14) / 26, 0, 1))
    Z[:] += np.clip(doux - Z, -3.5, 3.5) * w * w * (3 - 2 * w)
    np.savez_compressed(f, Z=Z.astype("float32"))
