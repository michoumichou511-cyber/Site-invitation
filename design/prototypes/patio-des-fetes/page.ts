// Essai « Le patio des fêtes » : les photos sont reprojetées sur la 3D, la caméra suit le défilement,
// chaque porte s'ouvre sur une salle où le téléphone montre la vraie invitation.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { battants, camera, CAM_PATIO, CAM_SALLE, patio, PORTES, salle, type Pose } from "./decor";

const F = (window as any).FICHIERS as Record<string, string>;
const doux = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const cv = $("#scene") as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
r.toneMapping = THREE.NoToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color("#0b1024");
const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 80);
const large = () => innerWidth / innerHeight > 1;
const tl = new THREE.TextureLoader();
const photo = async (k: string) => { const t = await tl.loadAsync(F[k]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; return t; };

/** Matière : chaque point prend la couleur que la photo montre à cet endroit, vue de sa caméra. */
function projete(t: THREE.Texture, q: Pose, aspect: number, pose = new THREE.Matrix4()) {
  const c = camera(q, aspect), m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).multiply(pose);
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { t: { value: t }, m: { value: m }, k: { value: 1 } },
    vertexShader: "uniform mat4 m; varying vec4 q; void main(){ q = m * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform sampler2D t; uniform float k; varying vec4 q; void main(){ vec2 u = q.xy / q.w * .5 + .5; vec2 h = max(-u, u - 1.); float o = 1. - .82 * smoothstep(0., .12, max(h.x, h.y)); gl_FragColor = vec4(texture2D(t, u).rgb * k * o, 1.);\n#include <colorspace_fragment>\n}",
  });
}
const GPatio = new THREE.Group(), salles: { g: THREE.Group; m: THREE.ShaderMaterial }[] = [], portes: { o: THREE.Mesh; cote: number; porte: number }[] = [];
sc.add(GPatio);
async function decor() {
  const w = large(), a = w ? 16 / 9 : 9 / 16, t = await photo(w ? "patio-pc" : "patio-tel"), m = projete(t, CAM_PATIO, a);
  GPatio.clear(); portes.length = 0;
  patio().forEach((p) => GPatio.add(new THREE.Mesh(p.g, m)));
  battants().forEach((b) => { // la photo reste collée au bois quand le battant tourne
    const pose = new THREE.Matrix4().makeTranslation(b.x, b.y, b.z), o = new THREE.Mesh(b.g, projete(t, CAM_PATIO, a, pose)); o.position.set(b.x, b.y, b.z); GPatio.add(o); portes.push({ o, cote: b.cote, porte: b.porte });
  });
}
async function lesSalles() {
  for (const p of PORTES) {
    const g = new THREE.Group(), m = projete(await photo("salle-" + p.id), CAM_SALLE, 1);
    salle().forEach((x) => g.add(new THREE.Mesh(x.g, m))); g.position.set(p.x, p.y, 0); g.visible = false; sc.add(g); salles.push({ g, m });
  }
}
/* Téléphone 3D (celui du site) posé sur la table */
const tel = new THREE.Group(), ecran = new THREE.MeshBasicMaterial({ transparent: true });
const ecrans: THREE.Texture[] = [];
async function telephone() {
  const gl = await new GLTFLoader().loadAsync(F["iphone"]); gl.scene.updateWorldMatrix(true, true);
  const env = new THREE.Scene(); env.background = new THREE.Color("#1a120c");
  for (const [x, y, z, c, k] of [[0, 6, 3, "#fff1dd", 9], [-6, 0, 2, "#ffb060", 7], [6, 1, 1, "#ffe0b0", 5]] as const) { const b = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); b.position.set(x, y, z); b.lookAt(0, 0, 0); env.add(b); }
  const pm = new THREE.PMREMGenerator(r), e = pm.fromScene(env, 0.03).texture;
  const M = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ envMap: e, metalness: 0.9, roughness: 0.35, ...o });
  const mats: Record<string, THREE.Material> = { frame: M({ color: "#8a7a66" }), keys: M({ color: "#8a7a66" }), front: M({ color: "#07070b", metalness: 0.2, roughness: 0.12 }), back: M({ color: "#3c3b42", metalness: 0.3 }), island: new THREE.MeshBasicMaterial({ color: "#000" }) };
  for (const n of Object.keys(mats)) { const o: any = gl.scene.getObjectByName("iph_" + n), m = o?.isMesh ? o : o?.children.find((q: any) => q.isMesh); if (!m) continue; const g = toCreasedNormals(m.geometry, 0.698); g.applyMatrix4(m.matrixWorld); g.rotateX(Math.PI / 2); tel.add(new THREE.Mesh(g, mats[n])); }
  const a = document.createElement("canvas"); a.width = 256; a.height = 546; const x = a.getContext("2d")!; x.fillStyle = "#000"; x.fillRect(0, 0, 256, 546); x.fillStyle = "#fff"; x.beginPath(); x.roundRect(0, 0, 256, 546, 40); x.fill(); ecran.alphaMap = new THREE.CanvasTexture(a);
  for (const p of PORTES) { const t = await photo("ecran-" + p.id), i = t.image; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.y = Math.min(1, (i.width * (2.56 / 1.2)) / i.height); ecrans.push(t); }
  ecran.map = ecrans[0]; const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.56), ecran); pl.position.z = 0.0752; tel.add(pl); tel.visible = false; sc.add(tel);
}
/* Lueurs qui flottent */
const N = 70, pos = new Float32Array(N * 3), h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };
const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
{ const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,226,170,1)"); g.addColorStop(0.3, "rgba(255,190,110,.5)"); g.addColorStop(1, "rgba(255,170,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  sc.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }))); }

/* Mouvement */
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches; // pas de vol de caméra : on change de vue d'un coup
let choix = 0, entre = 0, but = 0, lisse = 0, vu = -1, actif = true; const sx = { x: 0, y: 0, bx: 0, by: 0 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), P = V(0, 0, 0), L = V(0, 0, 0);
const melange = (pts: [number, THREE.Vector3][], k: number, o: THREE.Vector3) => { let i = 0; while (i < pts.length - 2 && k > pts[i + 1][0]) i++; const [a, A] = pts[i], [b, B] = pts[i + 1]; return o.lerpVectors(A, B, doux(a, b, k)); };
function image(t: number) {
  const piste = $("#piste"), max = piste.offsetHeight - innerHeight, s = Math.min(1, Math.max(0, scrollY / max));
  lisse = calme ? 0.6 : lisse + (s - lisse) * 0.12; if (calme) entre = but; entre += (but - entre) * 0.045; if (Math.abs(but - entre) < 5e-4) entre = but;
  const p = PORTES[choix], w = large(), d = doux(0, 0.42, lisse), av = doux(0.42, 0.62, lisse), e = Math.max(entre, doux(0.68, 0.97, lisse)), o = doux(0.05, 0.4, e);
  // 1. d'en haut vers la façade ; 2. on avance ; 3. on passe la porte
  const z0 = CAM_PATIO.p[2]; const y0 = w ? 5.3 : 5.9; P.set(0, y0 + (3.7 - y0) * d, z0 - (w ? 1.5 : 0) * (1 - d)); L.set(0, 2.9 + (3.9 - 2.9) * d, 0);
  P.z -= av * (w ? 1.6 : 0.5);
  if (e > 0) { const A = P.clone(), Q = L.clone();
    melange([[0, A], [0.45, V(p.x * 0.96, p.y + 1.75, 4.4)], [0.78, V(p.x, p.y + 1.6, 1.0)], [1, V(p.x, p.y + 1.56, w ? -0.15 : 0.1)]], e, P);
    melange([[0, Q], [0.45, V(p.x, p.y + 1.7, 0)], [1, V(p.x, p.y + 1.4, -3)]], e, L); }
  if (calme) sx.bx = sx.by = 0; sx.x += (sx.bx - sx.x) * 0.05; sx.y += (sx.by - sx.y) * 0.05; const f = 1 - 0.75 * e; cam.position.copy(P).add(V(sx.x * 0.35 * f, -sx.y * 0.2 * f, 0));
  cam.lookAt(L); const vf = w ? 52 : 2 * Math.atan(Math.tan((52 * Math.PI) / 360) * Math.max(1, 9 / 16 / (innerWidth / innerHeight)) * 0.97) * 180 / Math.PI; cam.fov = vf + (56 - vf) * (w ? 0 : doux(0.6, 1, e)); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  const nuit = 1 - 0.8 * doux(0.5, 0.78, e); GPatio.children.forEach((q: any) => (q.material.uniforms.k.value = nuit));
  portes.forEach((q) => (q.o.rotation.y = q.cote * (q.porte === choix ? o * 1.75 : 0)));
  salles.forEach((q, i) => { q.g.visible = i === choix && o > 0; q.m.uniforms.k.value = 0.55 + 0.45 * doux(0.1, 0.7, e); });
  // le téléphone se lève de la table
  const lv = doux(0.72, 1, e); tel.visible = e > 0.3; tel.scale.setScalar(0.5 + 0.02 * lv); tel.position.set(p.x, p.y + 0.76 + (1 - lv) * 0.03 + lv * 0.66 + Math.sin(t / 1100) * 0.012 * lv, -2.7 + lv * (w ? 0.55 : 0.25)); tel.rotation.set(-Math.PI / 2 * (1 - lv), Math.sin(t / 1900) * 0.07 * lv + sx.x * 0.12 * lv, 0);
  if (vu !== choix && ecrans[choix]) { ecran.map = ecrans[choix]; vu = choix; } if (ecran.map) { const m = ecran.map; m.offset.y = (1 - m.repeat.y) * (1 - (lv === 1 ? 0.5 - 0.5 * Math.cos(Math.max(0, t - debut - 900) / 3200) : 0)); if (lv < 1) debut = t; }
  for (let i = 0; i < N; i++) { const y = (h(i, 2) * 8 + t * 0.00012 * (0.5 + h(i, 4))) % 8; pos.set([(h(i, 1) - 0.5) * 5.6 + Math.sin(t / 2400 + i) * 0.15, y, 0.4 + h(i, 3) * 8], i * 3); } pg.attributes.position.needsUpdate = true;
  r.render(sc, cam); textes(e, lisse, lv);
}
let debut = 0;
function textes(e: number, s: number, lv: number) {
  $("#titre").style.opacity = String(1 - doux(0.12, 0.26, s)); $("#choisir").style.opacity = String(doux(0.4, 0.52, s) * (1 - doux(0.02, 0.2, e)));
  document.body.dataset.salle = e > 0.02 ? "1" : ""; document.body.dataset.choix = s > 0.42 && e < 0.02 ? "1" : "";
  const c = $("#carte"); c.style.opacity = String(doux(0.7, 1, lv)); c.style.transform = `translateY(${(1 - doux(0.7, 1, lv)) * 24}px)`; c.dataset.on = lv > 0.8 ? "1" : "";
  PORTES.forEach((p, i) => { const b = $("#p-" + p.id), v = V(p.x, p.y + 0.62, 0.1).project(cam); b.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`; b.style.opacity = String(doux(0.4, 0.52, s) * (1 - doux(0, 0.12, e))); void i; });
}
function remplir() { const T = (window as any).TEXTES[PORTES[choix].id]; $("#c-titre").textContent = T[0]; $("#c-texte").textContent = T[1]; ($("#c-lien") as HTMLAnchorElement).href = T[2]; }
const taille = () => { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false); };
(async () => {
  taille(); await Promise.all([decor(), telephone()]); let l = large(); remplir();
  addEventListener("resize", () => { taille(); if (large() !== l) { l = large(); decor(); } });
  addEventListener("pointermove", (ev) => { sx.bx = (ev.clientX / innerWidth - 0.5) * 2; sx.by = (ev.clientY / innerHeight - 0.5) * 2; });
  PORTES.forEach((p, i) => $("#p-" + p.id).addEventListener("click", () => { choix = i; but = 1; remplir(); }));
  $("#retour").addEventListener("click", () => { but = 0; const m = $("#piste").offsetHeight - innerHeight; if (scrollY / m > 0.66) scrollTo({ top: m * 0.6, behavior: "smooth" }); });
  new IntersectionObserver(([v]) => (actif = v.isIntersecting)).observe($("#piste"));
  r.setAnimationLoop((t) => actif && image(t)); document.body.dataset.pret = "1"; await lesSalles(); document.body.dataset.salles = "1";
})();
