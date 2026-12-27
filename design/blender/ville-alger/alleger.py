"""Avant une vue : retire ce qui ne peut ni se voir ni faire de l'ombre dans le cadre. La scène entière dépasse la mémoire du PC."""
import math

import bpy
import numpy as np

OMBRE = 130.0  # m gardés autour du champ, et derrière la caméra, pour les ombres et la lumière renvoyée
FIN = 0.00007  # largeur vue (radians) sous laquelle une pièce ne compte plus : environ un dixième de point en 2048


def _garde(o, cam, champ, x, y, z, marge):
    """Vrai pour les points dans le champ élargi de marge. o : place, cam : axes (droite, haut, arrière)."""
    d = np.stack([x - o[0], y - o[1], z - o[2]], -1) @ cam
    f = -d[:, 2]
    th, tv = (math.tan(math.radians(k / 2)) for k in champ)
    return (f > -marge) & (np.abs(d[:, 0]) < np.maximum(f, 0) * th + marge * math.hypot(1, th)) & (np.abs(d[:, 1]) < np.maximum(f, 0) * tv + marge * math.hypot(1, tv))


def alleger(camera, champ):
    m = np.array(camera.matrix_basis)
    o, cam = m[:3, 3], m[:3, :3]
    avant = apres = 0
    for ob in [q for q in bpy.data.objects if q.type == "MESH" and len(q.data.polygons) > 60000 and q.data.users == 1]:
        me = ob.data
        nf, nv = len(me.polygons), len(me.vertices)
        S, n, C = np.empty(nv * 3, "f"), np.empty(nf, "i"), None
        me.vertices.foreach_get("co", S)
        me.polygons.foreach_get("loop_total", n)
        if "teinte" not in me.attributes or int(n.sum()) != nv:
            continue  # maillage à points partagés : terrain
        S = S.reshape(-1, 3)
        C = np.empty(nf * 4, "f")
        me.attributes["teinte"].data.foreach_get("color", C)
        debut = np.cumsum(n) - n
        bas, haut = np.minimum.reduceat(S, debut), np.maximum.reduceat(S, debut)
        c, t = (bas + haut) / 2, np.sort(haut - bas, 1)
        loin = np.maximum(np.linalg.norm(c - o, axis=1), 1)
        g = _garde(o, cam, champ, *c.T, OMBRE + t[:, 2]) & (t[:, 1] > FIN * loin)
        pts = np.repeat(g, n)
        S, n = S[pts].ravel(), n[g]
        neuf = bpy.data.meshes.new(me.name + "_vue")
        neuf.vertices.add(len(S) // 3)
        neuf.vertices.foreach_set("co", S)
        neuf.loops.add(int(n.sum()))
        neuf.loops.foreach_set("vertex_index", np.arange(int(n.sum()), dtype="i"))
        neuf.polygons.add(len(n))
        neuf.polygons.foreach_set("loop_start", (np.cumsum(n) - n).astype("i"))
        neuf.attributes.new("teinte", "FLOAT_COLOR", "FACE").data.foreach_set("color", C.reshape(-1, 4)[g].ravel())
        neuf.update(calc_edges=True)
        neuf.materials.append(me.materials[0])
        ob.data = neuf
        bpy.data.meshes.remove(me)
        print(f"  {ob.name}: {nf} -> {len(n)} faces")
        avant, apres = avant + nf, apres + len(n)
    L = [q for q in bpy.data.objects if q.type == "MESH" and q.data.users > 1]
    p = np.array([q.location[:] for q in L])
    g = _garde(o, cam, champ, *p.T, OMBRE)
    bpy.data.batch_remove([q for q, k in zip(L, g) if not k])  # d'un coup : un par un, cela prenait plus de dix minutes
    bpy.data.orphans_purge(do_recursive=True)
    print(f"allégé : {avant} -> {apres} faces, {len(L)} -> {int(g.sum())} objets répétés", flush=True)
