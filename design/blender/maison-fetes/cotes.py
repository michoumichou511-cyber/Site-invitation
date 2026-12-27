"""LA seule source des dimensions de la maison. Mètres, repère Blender : x à droite, y vers le fond, z en haut.
« supposé » : mesure plausible d'une maison d'Alger, sans relevé qui la confirme."""

# ── Cour (wast ed-dar) : origine au centre du sol ──
ETAGE = 3.9            # d'un sol à l'autre, supposé
COUR_X = 3.9            # nu des arcades latérales : trois travées de 2,6 m entre elles
COUR_Y = 5.0           # nu de l'arcade du fond
AVANT = -7.5           # la cour s'arrête derrière la caméra
GALERIE = 1.7          # profondeur des galeries, supposé
TRAVEE = 2.6           # largeur d'une travée
ARC_L, ARC_NAISS = 1.9, 2.05  # ouverture et naissance des arcs outrepassés, supposé
EPAIS_ARC = 0.34
MUR_PORTES = COUR_Y + GALERIE  # nu du mur où sont les portes
ACROTERE = 7.95        # haut du mur
FONTAINE = (0.0, 2.7, 0.0)
RAMPE = 0.8            # hauteur de la balustrade, supposé

# ── Portes : ouverture en plein cintre ──
PORTE_L, PORTE_DROIT = 1.3, 1.85
PORTE_H = PORTE_DROIT + PORTE_L / 2
JAMBAGE = 0.3
PORTES = {             # x, étage
    "fiancailles": (-TRAVEE, 0), "mariage": (0.0, 0), "henne": (TRAVEE, 0),
    "naissance": (-TRAVEE, 1), "anniversaire": (0.0, 1), "reussite": (TRAVEE, 1),
}

# ── Chambres : origine au milieu du seuil, on entre vers +y ──
CH_L, CH_P, CH_H = 6.4, 5.6, 4.0  # supposé
SOUBASSEMENT = 1.12
CHAMBRES = ("mariage", "fiancailles", "henne", "naissance", "anniversaire", "reussite")
TABLE_Y = 2.35         # table basse où repose le téléphone
TABLE_H = {"mariage": 0.46, "fiancailles": 0.46, "henne": 0.4, "naissance": 0.46, "anniversaire": 0.72, "reussite": 0.76}

# ── Caméras : position, visée, angle vertical en degrés ──
VUES_COUR = {"l": ((0, -6.6, 4.1), (0, 5, 4.1), 47), "p": ((0, -6.6, 4.1), (0, 5, 4.1), 59.6)}
VUES_CHAMBRE = {"l": ((0, -0.7, 1.5), (0, 5, 1.5), 52), "p": ((0, -0.7, 1.55), (0, 5, 1.55), 69)}
TAILLES = {"l": (2048, 1152), "p": (1152, 2048)}
EXPO = {"cour": 0.15, "mariage": 0.15, "fiancailles": 0.25, "naissance": 0.45, "reussite": 0.55, "henne": 0.25}  # exposition de chaque lieu
BLANC = {"cour": 4500, "mariage": 4050, "fiancailles": 4600, "henne": 3650, "naissance": 5600, "anniversaire": 4300, "reussite": 5000}  # balance des blancs, kelvins
