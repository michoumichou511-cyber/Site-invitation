"""blender -b -P rendre.py -- <lieu,lieu> <json|controle|essai|brouillon|final> [l,p] [largeur] [échantillons]
essai : images dans D:/louloua-maison-tmp/rendus. brouillon et final : images du site dans public/maison."""
import importlib
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import outils as U
import cotes as C

A = sys.argv[sys.argv.index("--") + 1:]
LIEUX, MODE = A[0].split(","), A[1]
MODES = A[2].split(",") if len(A) > 2 else ["l", "p"]
LARGEUR = int(A[3]) if len(A) > 3 else {"final": 2048}.get(MODE, 640)
ECH = int(A[4]) if len(A) > 4 else {"final": 48}.get(MODE, 16)
SORTIE = "D:/louloua-maison-tmp/rendus"
FAIT = {**dict.fromkeys(("mariage", "fiancailles", "henne"), "chambres_a"), **dict.fromkeys(("naissance", "anniversaire", "reussite"), "chambres_b")}


def monte(id_):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for m in ("matieres", "vegetal", "structure", "mobilier"):  # caches d'une scène à l'autre
        mod = importlib.import_module(m)
        for k in ("EMPREINTES", "_PARTAGE", "_BOUTONS"):
            getattr(mod, k, {}).clear()
    U._PH.clear()
    import mobilier
    mobilier.trone.faits.clear()
    mobilier.console.faite = False
    if id_ == "cour":
        import cour
        return cour.construit()
    return getattr(importlib.import_module(FAIT[id_]), id_)(), None


for id_ in LIEUX:
    t0 = time.time()
    lieu, portes = monte(id_)
    bpy.context.view_layer.update()
    print(f"MONTE {id_} en {time.time() - t0:.0f} s, {len(bpy.context.scene.objects)} objets")
    U.ecrit(lieu, portes)
    if U.alignement(lieu) > 3:
        raise SystemExit("ALIGNEMENT RATÉ")
    if MODE == "json":
        continue
    import film
    s = film.moteur(ECH, (64, 64), exposition=C.EXPO.get(id_, 0.0))
    s.view_settings.use_white_balance = True
    s.view_settings.white_balance_temperature = C.BLANC[id_]
    s.render.threads_mode, s.render.threads = "FIXED", 5  # limiter la chauffe du PC
    s.cycles.adaptive_threshold = 0.03 if MODE == "final" else 0.06
    for m in MODES:
        w, h = C.TAILLES[m]
        k = LARGEUR / 2048
        U.camera(lieu.vues[m], (round(w * k), round(h * k)))
        if MODE == "controle":
            from controle import controler
            controler()
            break
        s.render.image_settings.file_format = "PNG"
        s.render.filepath = f"{SORTIE}/{id_}-{m}{'-final' if MODE == 'final' else ''}.png"
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"RENDU {id_}-{m} {LARGEUR}px {ECH}ech en {time.time() - t:.0f} s")
print("FINI")
