// Rendu guide : décor en couleurs simples, vu par la caméra des photos (image 1 de la méthode).
import * as THREE from "three";
import { battants, camera, CAM_PATIO, CAM_SALLE, patio, salle } from "../../../src/components/home/patio/decor";
(window as any).guide = (quoi: "patio" | "salle", w: number, h: number) => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false);
  r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), pieces = quoi === "patio" ? patio() : salle(); s.background = new THREE.Color("#22305e");
  const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide });
  const met = (g: THREE.BufferGeometry, c: string) => { const m = new THREE.Mesh(g, mat(c)); m.castShadow = m.receiveShadow = true; s.add(m); return m; };
  pieces.forEach((p) => met(p.g, p.c));
  if (quoi === "patio") battants().forEach((b) => { const m = met(b.g, "#7a4522"); m.position.set(b.x, b.y, b.z); });
  s.add(new THREE.HemisphereLight("#dfe6ff", "#8a6a48", 3.2));
  const l = new THREE.DirectionalLight("#ffe2b5", 2.2); l.position.set(-1, 6, 12); l.castShadow = false; l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8 }); s.add(l);
  r.render(s, camera(quoi === "patio" ? CAM_PATIO : CAM_SALLE, w / h)); return r.domElement.toDataURL("image/jpeg", 0.93);
};
