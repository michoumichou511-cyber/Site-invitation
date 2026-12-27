"""python publier.py <lieu> [l,p] [final|filaire] : image de rendu -> WebP du site, ou contrôle filaire de l'alignement."""
import json
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

R = "D:/louloua-maison-tmp/rendus"
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../public/maison")
T = {"l": (2048, 1152), "p": (1152, 2048)}
id_, modes, quoi = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "l,p").split(","), (sys.argv[3] if len(sys.argv) > 3 else "")


def projette(v, taille, p):
    d = [v["vers"][i] - v["pos"][i] for i in range(3)]
    n = math.sqrt(sum(k * k for k in d))
    f = [k / n for k in d]
    r = (-f[2], 0, f[0])
    n = math.hypot(r[0], r[2])
    r = (r[0] / n, 0, r[2] / n)
    u = (r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0])
    q = [p[i] - v["pos"][i] for i in range(3)]
    dot = lambda a, b: sum(x * y for x, y in zip(a, b))
    z, k = dot(q, f), 1 / math.tan(math.radians(v["fov"]) / 2)
    return None if z < 0.05 else ((dot(q, r) * k / v["aspect"] / z + 1) / 2 * taille[0], (1 - dot(q, u) * k / z) / 2 * taille[1])


for m in modes:
    im = Image.open(f"{R}/{id_}-{m}{'-final' if quoi == 'final' else ''}.png").convert("RGB")
    if quoi == "filaire":
        M = json.load(open(f"{PUB}/maison.json", encoding="utf8"))
        L = M["cour"] if id_ == "cour" else M["chambres"][id_]
        im = im.resize((im.size[0] * 2, im.size[1] * 2))
        d = ImageDraw.Draw(im)
        for f in L["formes"]:
            P = [projette(L["vues"][m], im.size, f["p"][i:i + 3]) for i in range(0, len(f["p"]), 3)]
            for a, b, c in zip(*[iter(f["i"])] * 3):
                for s, t in ((a, b), (b, c), (c, a)):
                    if P[s] and P[t]:
                        d.line([P[s], P[t]], fill=(0, 255, 255), width=1)
        im.save(f"{R}/{id_}-{m}-fil.jpg")
        continue
    im = im.resize(T[m], Image.LANCZOS) if im.size != T[m] else im.filter(ImageFilter.UnsharpMask(1.2, 45, 2))
    f = f"{PUB}/{id_}-{m}.webp"
    q = 88 if quoi == "final" else 74
    im.save(f + ".tmp", "WEBP", quality=q, method=6)
    while os.path.getsize(f + ".tmp") > 350 * 1024 and q > 60:  # poids visé pour le téléphone
        q -= 3
        im.save(f + ".tmp", "WEBP", quality=q, method=6)
    os.replace(f + ".tmp", f)
    print(f, os.path.getsize(f) // 1024, "Ko, qualité", q)
