// Trajet de caméra : uniquement une fonction du défilement, donc réversible au point près.
import * as THREE from "three";
import { ARRETS, PLACE, REP } from "./donnees.js";

import { doux, entre, situer } from "./temps.js";

const rad = Math.PI / 180, melange = (a, b, t) => a + (b - a) * t;
export class Trajet {
  constructor(miroir) { this.s = miroir; this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 900); this.regler(1); }

  regler(aspect) {
    this.aspect = aspect;
    this.cam.aspect = aspect;
    const etroit = 2 * Math.atan(Math.tan(21 * rad) / aspect) / rad;
    this.poses = ARRETS.map((a) => {
      if (a.orbite) { const o = a.orbite; return { ...o, az: o.az * this.s, H: Math.max(o.h, o.l / aspect), cible: new THREE.Vector3(o.cible[0] * this.s, o.cible[1], o.cible[2]) }; }
      return { f: Math.min(74, Math.max(a.f, etroit)) };
    });
    ARRETS.forEach((a, i) => {
      const p = this.poses[i];
      if (a.orbite) { p.pos = this.orbite(p).pos; p.vers = p.cible; return; }
      p.pas = a.pas.map(([x, y, z]) => new THREE.Vector3(x * this.s, y, z));
      p.vers = new THREE.Vector3(a.vers[0] * this.s, a.vers[1], a.vers[2]);
      if (a.id === "terrasse") { // recule assez pour voir toute la maison
        const d = p.pas.at(-1).clone().sub(p.vers), H = Math.max(23, 24 / aspect);
        p.pas.splice(-1, 1, p.vers.clone().add(d.setLength(H / 2 / Math.tan((p.f / 2) * rad))));
      }
      if (a.id === "fin") p.pas = [this.poses[i - 1].pos.clone().add(new THREE.Vector3(-1.5 * this.s, 2.6, 4))]; // un dernier recul vers le ciel
      p.pos = p.pas.at(-1);
      const v = p.pos.clone().sub(p.vers), D = v.length();
      Object.assign(p, { cible: p.vers, az: Math.atan2(v.x, v.z) / rad, pol: Math.acos(v.y / D) / rad, H: 2 * D * Math.tan((p.f / 2) * rad) });
      p.courbe = new THREE.CatmullRomCurve3([this.poses[i - 1].pos, ...p.pas], false, "centripetal");
    });
  }

  orbite({ cible, az, pol, H, f }) {
    const d = H / 2 / Math.tan((f / 2) * rad), a = az * rad, t = pol * rad;
    const n = new THREE.Vector3(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t));
    return { pos: cible.clone().addScaledVector(n, d), haut: new THREE.Vector3(-Math.sin(a) * Math.cos(t), Math.sin(t), -Math.cos(a) * Math.cos(t)), d };
  }

  placer({ i, k }) {
    const { cam, poses } = this, A = poses[i], B = poses[i + 1] ?? A, t = doux(k), marche = B.pas;
    let near = 0.08, far = 320, decal = this.aspect > 1 ? [PLACE.dx * this.s, 0] : [0, PLACE.dy];
    if (!marche && !(k === 0 && A.pas)) {
      const m = {
        cible: A.cible.clone().lerp(B.cible, t), az: melange(A.az, B.az, t), pol: melange(A.pol, B.pol, t),
        H: Math.exp(melange(Math.log(A.H), Math.log(B.H), t)), f: Math.exp(melange(Math.log(A.f), Math.log(B.f), t)),
      };
      const o = this.orbite(m), large = this.aspect > 1;
      m.dx = large ? melange(A.dx ?? 0, B.dx ?? 0, t) * this.s : 0; m.dy = large ? 0 : melange(A.dy ?? 0, B.dy ?? 0, t);
      decal = [m.dx, m.dy];
      cam.position.copy(o.pos); cam.up.copy(o.haut); cam.lookAt(m.cible); cam.fov = m.f;
      near = Math.max(0.1, o.d - 40); far = o.d + 260;
    } else {
      const dir = (p) => { const v = p.vers.clone().sub(p.pos); return [Math.atan2(v.x, v.z), Math.atan2(v.y, Math.hypot(v.x, v.z))]; };
      cam.up.set(0, 1, 0);
      if (k === 0) { cam.position.copy(A.pos); cam.lookAt(A.vers); cam.fov = A.f; }
      else {
        const [a0, b0] = dir(A), [a1, b1] = dir(B);
        let d = a1 - a0;
        d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
        if (Math.abs(Math.abs(d) - Math.PI) < 0.02) d = Math.PI * this.s; // demi-tour : toujours par le même côté
        const montee = ARRETS[i + 1].id === "terrasse", tr = montee ? doux(entre(0.12, 0.6, k)) : t;
        B.courbe.getPointAt(t, cam.position);
        const a = a0 + d * tr;
        let b = melange(b0, b1, tr);
        if (montee) { // une fois retourné, on garde la cour au centre de l'image
          const v = B.vers.clone().sub(cam.position), but = Math.atan2(v.y, Math.hypot(v.x, v.z));
          b = melange(b0, Math.max(-1.35, but), doux(entre(0.3, 0.85, k)));
        }
        cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(b), cam.position.y + Math.sin(b), cam.position.z + Math.cos(a) * Math.cos(b));
        cam.fov = melange(A.f, B.f, t);
      }
    }
    cam.near = near; cam.far = far;
    cam.aspect = this.aspect;
    if (decal[0] || decal[1]) cam.setViewOffset(1000 * this.aspect, 1000, -decal[0] * 1000 * this.aspect, decal[1] * 1000, 1000 * this.aspect, 1000); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
}

// Contrôle : la caméra ne traverse aucun mur (point tous les 5 cm environ)
export function controlerTrajet(trajet, MURS, COTES) {
  const pb = [];
  for (let p = 0; p < 1; p += 1 / 6000) {
    const s = situer(p);
    if (!trajet.poses[s.i + 1]?.pas) continue;
    trajet.placer(s);
    const c = trajet.cam.position, x = c.x * trajet.s;
    for (const w of MURS) {
      const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz), u = ((x - w.a[0]) * dx + (c.z - w.a[1]) * dz) / L, v = Math.abs((x - w.a[0]) * dz - (c.z - w.a[1]) * dx) / L;
      if (u > 0 && u < L && v < COTES.mur / 2 + 0.12 && c.y < (w.ext ? 4.9 : 4) && !w.trous.some((t) => t.arc && Math.abs(u - t.s) < t.l / 2 - 0.1 && c.y < t.h - 0.3)) pb.push([w.id, +p.toFixed(4), x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)]);
    }
    // toit et arcades : on ne monte que par le ciel du patio ; on passe entre les colonnes
    const m = Math.max(Math.abs(x), Math.abs(c.z));
    if (c.y > 2.6 && c.y < 5 && m > REP.P - 0.3 && m < REP.bord) pb.push(["toit", +p.toFixed(4), x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)]);
    if (Math.abs(m - REP.P) < 0.25 && c.y < 3.6) { const lat = Math.min(Math.abs(x), Math.abs(c.z)), e = COTES.patio / COTES.travees, q = Math.abs(((lat + e / 2 + 50 * e) % e) - e / 2); if (q > e / 2 - 0.3) pb.push(["colonne", +p.toFixed(4), x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)]); }
    if (Math.hypot(x, c.z) < 1.45 && c.y < 1.8) pb.push(["fontaine", +p.toFixed(4), x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)]);
  }
  return pb;
}
