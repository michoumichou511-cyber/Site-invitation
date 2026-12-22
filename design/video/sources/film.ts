// @ts-nocheck : outil de rendu, compilé à part (voir script.md)
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { creerCasbah } from "../../../src/components/home/casbah/scene";
const W = 1080, H = 1920, Q = new URLSearchParams(location.search), AR = Q.get("l") === "ar", W_ = window as any;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sortie = (x: number) => 1 - Math.pow(1 - cl(x), 4);
const J = (u: string) => fetch(u).then((r) => r.json()), im = async (u: string, o?: any) => createImageBitmap(await (await fetch(u)).blob(), o);
const police = async (n: string, u: string, d?: any) => (document.fonts as any).add(await new FontFace(n, `url(${u})`, d).load());

/* 1. La ville : temps du film -> avancée du voyage */
const CLES = [[0, 0.115], [3.3, 0.315], [5.4, 0.445], [9.21, 0.715], [12.42, 0.8615], [12.43, 0.872], [15.6, 0.992], [16.6, 1]];
const avance = (t: number) => { let i = 0; while (i < CLES.length - 2 && t > CLES[i + 1][0]) i++;
  // Hermite monotone : la vitesse reste continue d'une clé à l'autre
  const p = (k: number) => k < 0 || k >= CLES.length - 1 ? 0 : (CLES[k + 1][1] - CLES[k][1]) / (CLES[k + 1][0] - CLES[k][0]);
  const saut = (k: number) => k === 4 || k === 5; const m = (k: number) => k === 0 ? 0.03 : saut(k) ? p(k === 4 ? 3 : 5) : k >= CLES.length - 1 ? 0 : 2 * p(k - 1) * p(k) / (p(k - 1) + p(k) || 1);
  const [a, b] = [CLES[i], CLES[i + 1]], h = b[0] - a[0], s = cl((t - a[0]) / h), s2 = s * s, s3 = s2 * s; if (i === 4) return t < 12.425 ? a[1] : b[1];
  return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * h * m(i) + (-2 * s3 + 3 * s2) * b[1] + (s3 - s2) * h * m(i + 1); };

async function casbah() {
  const F: any = { plan: await J("/casbah/ville.json"), lanternes: await J("/casbah/lanternes.json"), l1: await im("/casbah/l1.webp"), l2: await im("/casbah/l2.webp"), cour: await im("/casbah/cour-p.webp", { imageOrientation: "flipY" }), matieres: await Promise.all([0, 1, 2, 3, 4, 5].map((i) => im(`/casbah/m${i}.webp`))) };
  const h = (await J("/messages/" + (AR ? "ar" : "fr") + ".json")).home, k = h.casCard, x = { pour: k.pour, ligne1: k.ligne1, ligne2: k.ligne2, maries: k.maries, exemple: k.exemple, lieux: k.lieux };
  const c = new OffscreenCanvas(W, H), v = creerCasbah(c, F, { telephone: false, paysage: false, textes: { fr: x, ar: x } as any });
  v.taille(W, H, 1); v.carte(h.casSample, "alger"); return { c, v };
}

/* 2. Le téléphone 3D devant la cour en fête */
const MODELES = ["ecrin-velours", "fanous-henne", "jardin-verre"], T0 = 16.48, FIN = 890 / 30, D = 218 / 30, TB = [16.48, 19.78, 23.08, 26.37, FIN], ECRANS = ["prenoms", "lieu", "construit", "resultat"];
async function telephone() {
  const c = new OffscreenCanvas(W, H), r = new THREE.WebGLRenderer({ canvas: c as any, antialias: true }); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50); cam.position.z = 9;
  const hdr = await new RGBELoader().loadAsync("/hdr/studio.hdr"); hdr.mapping = THREE.EquirectangularReflectionMapping;
  const st = new THREE.Scene(); st.background = hdr; st.backgroundIntensity = 0.6; const bande = (w: number, h: number, col: string, k: number, p: [number, number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); st.add(m); };
  bande(14, 1.6, "#fff1dd", 8, [0, 8, 3]); bande(1.4, 12, "#ffb060", 8, [-8, 0, 2]); bande(1.6, 12, "#ffd9a8", 5, [8, 1, -2]); bande(10, 6, "#ffffff", 1.2, [0, 2, -9]);
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(st, 0.02).texture;
  // fond : la cour en fête, floue comme derrière un objectif
  const cour = await im("/casbah/cour-p.webp"), f = document.createElement("canvas"); f.width = 540; f.height = 960; const g = f.getContext("2d")!; g.filter = "blur(9px) brightness(.62) saturate(1.1)"; const e = Math.max(600 / cour.width, 1040 / cour.height); g.drawImage(cour, 270 - cour.width * e / 2, 480 - cour.height * e / 2, cour.width * e, cour.height * e);
  const ft = new THREE.CanvasTexture(f); ft.colorSpace = THREE.SRGBColorSpace; const fond = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ft, toneMapped: false })); const hf = 2 * 15 * Math.tan(Math.PI / 12) * 1.12; fond.scale.set(hf * W / H, hf, 1); fond.position.z = -6; sc.add(fond);
  const gl = await new GLTFLoader().loadAsync("/models/iphone.glb"), P: any = {}; gl.scene.updateWorldMatrix(true, true);
  for (const n of ["frame", "front", "back", "island", "plate", "ring", "lens", "flash", "keys", "mark"]) { const o: any = gl.scene.getObjectByName("iph_" + n), m = o && (o.isMesh ? o : o.children.find((q: any) => q.isMesh)); if (!m) continue; const q = toCreasedNormals(m.geometry, 0.698); q.applyMatrix4(m.matrixWorld); q.rotateX(Math.PI / 2); P[n] = q; }
  const S = (o: any) => new THREE.MeshStandardMaterial(o), Y = (o: any) => new THREE.MeshPhysicalMaterial(o), ti = S({ color: "#6b625a", metalness: 1, roughness: 0.36, envMapIntensity: 1.7 });
  const M: any = { frame: ti, keys: ti, front: Y({ color: "#07070b", metalness: 0.15, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2 }), back: Y({ color: "#3c3b42", metalness: 0.35, roughness: 0.42, clearcoat: 0.5, envMapIntensity: 1.7 }), plate: Y({ color: "#14141a", metalness: 0.5, roughness: 0.12, clearcoat: 1 }), ring: S({ color: "#8c8c96", metalness: 1, roughness: 0.2 }), lens: Y({ color: "#020204", metalness: 0.5, roughness: 0.03, clearcoat: 1 }), flash: S({ color: "#d9d2b8", metalness: 0.3, roughness: 0.2 }), mark: S({ color: "#e3bd6a", metalness: 1, roughness: 0.14 }), island: new THREE.MeshBasicMaterial({ color: "#000" }) };
  const G = new THREE.Group(); for (const n in P) G.add(new THREE.Mesh(P[n], M[n])); sc.add(G, new THREE.AmbientLight("#ffe6c8", 0.15)); const d = new THREE.DirectionalLight("#fff0dc", 1.2); d.position.set(3, 5, 6); sc.add(d);
  const al = document.createElement("canvas"); al.width = 512; al.height = 1092; const ag = al.getContext("2d")!; ag.fillStyle = "#000"; ag.fillRect(0, 0, 512, 1092); ag.fillStyle = "#fff"; ag.beginPath(); ag.roundRect(0, 0, 512, 1092, 80); ag.fill(); const at = new THREE.CanvasTexture(al);
  const ec = document.createElement("canvas"); ec.width = 720; ec.height = 1560; const eg = ec.getContext("2d")!, et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace; et.anisotropy = 16; const em = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.56), new THREE.MeshBasicMaterial({ map: et, alphaMap: at, transparent: true, toneMapped: false })); em.position.z = 0.0752; G.add(em); let vu0 = "";
  // lueurs flottantes hors foyer
  const rond = document.createElement("canvas"); rond.width = rond.height = 128; const rg = rond.getContext("2d")!, gr = rg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,214,150,.9)"); gr.addColorStop(0.72, "rgba(255,190,110,.55)"); gr.addColorStop(1, "rgba(255,170,80,0)"); rg.fillStyle = gr; rg.fillRect(0, 0, 128, 128); const rt = new THREE.CanvasTexture(rond);
  const L = Array.from({ length: 26 }, (_, i) => { const h = (k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: rt, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.1 + h(4) * 0.22 })); s.scale.setScalar(0.1 + h(3) * 0.42); (s as any).h = h; sc.add(s); return s; });
  return { c, async dessine(t: number, t0 = t) { // t0 : l'écran affiche une seule image par image du film (sinon texte dédoublé)
    // Le téléphone monte puis reste immobile, de face : c'est l'écran qui raconte (création, construction, résultat).
    const u = t - T0, a = sortie(u / 1.1), sg = AR ? -1 : 1; let k = 0; while (k < 3 && t0 >= TB[k + 1]) k++;
    G.rotation.set(0.02, -0.07 * sg, 0); G.position.set(0, -0.56 - (1 - a) * 4.2 + ss(FIN - T0 - 0.5, FIN - T0, u) * 0.2, 0); G.scale.setScalar(1.25 + 0.03 * (u / (FIN - T0)));
    const image = (q: number, v: number) => `/porte-ecran/${AR ? "ar" : "fr"}-${ECRANS[q]}/${String(Math.max(0, Math.min(98, Math.floor(v * 30 + 1e-3)))).padStart(3, "0")}.jpg`;
    // bande d'état : la couleur du thème, sous la caméra du téléphone
    const page = (m: any, x0: number, q: number) => { eg.fillStyle = q < 2 ? "#080b1e" : "#3c0a15"; eg.fillRect(x0, 0, 720, 97); eg.drawImage(m, x0, 96, 720, 1464); };
    const v0 = t0 - TB[k], u0 = image(k, v0), p = k ? ss(0, 0.4, v0) : 1, cle = u0 + p;
    if (cle !== vu0) { const nouv = await im(u0); eg.globalAlpha = 1;
      if (p < 1) { const anc = await im(image(k - 1, 9)); if (k === 1) { page(anc, -720 * p * sg, k - 1); page(nouv, 720 * (1 - p) * sg, k); } else { page(anc, 0, k - 1); eg.globalAlpha = p; page(nouv, 0, k); eg.globalAlpha = 1; } }
      else page(nouv, 0, k); et.needsUpdate = true; vu0 = cle; }
    L.forEach((s: any) => { const h = s.h; s.position.set((h(1) - 0.5) * 5.4 + Math.sin(t * 0.4 + h(5) * 9) * 0.2, ((h(2) + t * 0.018 * (0.5 + h(6))) % 1 - 0.5) * 7, -3 + h(7) * 5.4); });
    fond.position.x = Math.sin(t * 0.25) * 0.12; r.render(sc, cam); } };
}

/* 3. Textes */
const TXT = AR ? { a: "تخيّلوا دعوتكم…", b: "…تعبر مدينة كاملة", c: "من أجل شخص واحد.", d: "اسمه. وفرحتكم.", p: ["اكتبوا الأسماء", "اختاروا المكان", "دعوتكم تتشكّل", "وهذا ما يصل ضيوفكم"], m: "لؤلؤة", f1: "معاينة مجانية قبل الدفع", f2: "ابتداءً من 2 500 دج · خلال 24 ساعة", f3: "أنشئوا دعوتكم" }
  : { a: "Imaginez votre invitation…", b: "…qui traverse toute une ville", c: "pour une seule personne.", d: "Son prénom. Votre fête.", p: ["Écrivez vos prénoms", "Choisissez le lieu", "Votre invitation se construit", "Voici ce que reçoivent vos invités"], m: "Lou'lou'a", f1: "Aperçu gratuit avant de payer", f2: "Dès 2 500 DA · livrée en 24 h", f3: "Créez la vôtre" };
const X = document.createElement("canvas"); X.width = W; X.height = H; const x = X.getContext("2d", { willReadFrequently: true })!;
const fam = AR ? '"Kufi"' : '"Marcellus"';
function lignes(s: string, max: number) { const L: string[] = []; let l = ""; for (const m of s.split(" ")) { const n = l ? l + " " + m : m; if (x.measureText(n).width > max && l) { L.push(l); l = m; } else l = n; } L.push(l); return L; }
/** Chaque ligne monte derrière un masque, reste, puis s'efface vers le haut. */
function texte(s: string, t: number, a: number, b: number, y: number, px: number, max = 760, coul = "#fff6e6") {
  if (t < a || t > b) return; x.save(); x.font = `${px}px ${fam}`; x.textAlign = "center"; x.direction = AR ? "rtl" : "ltr"; const L = lignes(s, max), ih = px * 1.22;
  L.forEach((l, i) => { const e = sortie((t - a - i * 0.09) / 0.75), z = ss(b - 0.3, b, t); x.save(); x.beginPath(); x.rect(0, y + (i - 0.95) * ih, W, ih * 1.32); x.clip(); x.globalAlpha = Math.min(1, e * 1.6) * (1 - z); x.shadowColor = "rgba(6,8,20,.75)"; x.shadowBlur = 26; x.fillStyle = coul; x.fillText(l, W / 2, y + i * ih + (1 - e) * ih * 0.95 - z * 18); x.restore(); }); x.restore(); }
const voile = (y0: number, y1: number, k: number) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(6,8,22,${k})`); g.addColorStop(1, "rgba(6,8,22,0)"); x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
let porte: (HTMLImageElement | null)[] = [];

(async () => {
  await Promise.all([police("Marcellus", "/casbah/marcellus.woff2"), police("Pinyon Script", "/casbah/pinyon.woff2"), police("Aref Ruqaa", "/casbah/aref.woff2", { weight: "400 700" }), police("Kufi", "/kufi.woff2", { unicodeRange: "U+600-6FF, U+FB50-FEFC" }), police("Kufi", "/kufi-l.woff2", { unicodeRange: "U+0-FF, U+2000-206F" })]);
  const a = +Q.get("a")!, b = +Q.get("b")!, sub = +(Q.get("s") || 4), fps = +(Q.get("f") || 30); const v = a < 16.6 ? await casbah() : null, tel = b > 16.4 && a < FIN ? await telephone() : null;
  const N = +(Q.get("n") || 0); const acc = new Float32Array(W * H * 3), tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; const tx = tmp.getContext("2d", { willReadFrequently: true })!;
  const LN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)), inv = new Uint8ClampedArray(4097).map((_, i) => Math.round(255 * Math.pow(i / 4096, 1 / 2.2)));
  const source = async (t: number, t0 = t) => { if (t < T0) { v!.v.dessine(cl(avance(t)), t); return v!.c; } if (t < FIN) { await tel!.dessine(t, t0); return tel!.c; }
    const i = Math.min(N, 1 + Math.floor((N - 1) * (1 - Math.pow(1 - cl((t - FIN) / 6.6), 2.4)) + 1e-4)); if (!porte[i]) { const m = new Image(); m.src = `/porte/${String(i).padStart(4, "0")}.jpg`; await m.decode(); porte = []; porte[i] = m; } return porte[i]!; };
  if (v) { // la ville est rejouée jusqu'au premier instant (ombres à jour)
    const x0 = avance(Math.min(a, 12.4)); for (let i = 0; i < 6; i++) v.v.dessine(x0 * (0.9 + i * 0.02), a); }
  let nb = 0; const t00 = performance.now();
  for (let n = Math.round(a * fps); n < Math.round(b * fps); n++) {
    const t = n / fps, s = t >= FIN || sub === 1 ? 1 : t >= T0 ? (t < T0 + 1.1 ? 12 : 1) : (t > 3 && t < 6) || (t > 9 && t < 12.5) ? sub * 2 : sub;
    if (s === 1) x.drawImage(await source(t) as any, 0, 0, W, H);
    else { acc.fill(0); for (let j = 0; j < s; j++) { const tj = t + (j / s) * 0.4 / fps; if (j && (tj >= T0) !== (t >= T0)) { tx.drawImage(await source(t) as any, 0, 0); } else tx.drawImage(await source(tj, t) as any, 0, 0); const d = tx.getImageData(0, 0, W, H).data; for (let i = 0, k = 0; i < d.length; i += 4) { acc[k++] += LN[d[i]]; acc[k++] += LN[d[i + 1]]; acc[k++] += LN[d[i + 2]]; } }
      const o = x.createImageData(W, H), d = o.data, m = (4096 / s) * (1 + 0.55 * (1 - ss(3.4, 4.6, t))); for (let i = 0, k = 0; i < d.length; i += 4) { d[i] = inv[Math.min(4096, (acc[k++] * m + 0.5) | 0)]; d[i + 1] = inv[Math.min(4096, (acc[k++] * m + 0.5) | 0)]; d[i + 2] = inv[Math.min(4096, (acc[k++] * m + 0.5) | 0)]; d[i + 3] = 255; } x.putImageData(o, 0, 0); }
    // transitions : éclat doré (arrivée dans la cour, puis téléphone, puis portes)
    const eclat = (c: number, av: number, ap: number, k: number) => { const e = t < c ? ss(c - av, c, t) : 1 - ss(c, c + ap, t); if (e <= 0) return; const g = x.createRadialGradient(W / 2, H * 0.46, 0, W / 2, H * 0.46, H * 0.75); g.addColorStop(0, `rgba(255,244,214,${e * k})`); g.addColorStop(0.55, `rgba(255,206,128,${e * k * 0.92})`); g.addColorStop(1, `rgba(214,140,60,${e * k * 0.8})`); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    eclat(12.43, 0.6, 0.85, 1); eclat(16.48, 0.2, 0.5, 0.9); eclat(FIN, 0.2, 0.55, 0.9);
    if (t < 4.4) { const k = 0.55 * (1 - ss(3.6, 4.1, t)); voile(1130, 700, k * 1.25); voile(1130, 1600, k * 1.25); } if (t > 3.8 && t < 9.4) voile(0, 900, 0.62 * ss(3.8, 4.3, t) * (1 - ss(8.9, 9.4, t))); if (t > 12.8 && t < 16.5) voile(0, 760, 0.7 * ss(12.8, 13.3, t)); if (t > 16.4 && t < FIN + 0.1) voile(0, 700, 0.6);
    const px = AR ? 84 : 80; texte(TXT.a, t, -0.9, 3.75, 1130, px); texte(TXT.b, t, 3.94, 6.5, 400, px); texte(TXT.c, t, 6.59, 9.15, 400, px); texte(TXT.d, t, 13.2, 16.3, 322, 68, 1000);
    TXT.p.forEach((p, i) => texte(p, t, TB[i] + 0.1, TB[i + 1] - 0.04, 380, px * 0.94, AR ? 960 : 760));
    if (t >= FIN) ((t: number) => { const k = ss(23.9, 24.9, t); x.fillStyle = `rgba(6,8,22,${0.52 * k})`; x.fillRect(0, 0, W, H); texte(TXT.m, t, 24.05, 99, 640, AR ? 150 : 168, 900, "#f2cf84");
      const l = sortie((t - 24.6) / 0.8) * 150; x.strokeStyle = "#d7c099"; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - l, 720); x.lineTo(W / 2 + l, 720); x.stroke();
      texte(TXT.f1, t, 24.9, 99, 810, 52, 860); texte(TXT.f2, t, 25.25, 99, 890, 52, 900);
      const e = sortie((t - 25.7) / 0.6); if (e > 0) { x.save(); x.globalAlpha = Math.min(1, e * 1.5); x.font = `54px ${fam}`; const w = x.measureText(TXT.f3).width + 130, y = 1010 + (1 - e) * 50; const g = x.createLinearGradient(0, y, 0, y + 124); g.addColorStop(0, "#f7dc9c"); g.addColorStop(1, "#dcae5a"); x.shadowColor = "rgba(242,190,100,.45)"; x.shadowBlur = 50; x.fillStyle = g; x.beginPath(); x.roundRect(W / 2 - w / 2, y, w, 124, 62); x.fill(); x.shadowBlur = 0; x.fillStyle = "#2b140a"; x.textAlign = "center"; x.textBaseline = "middle"; x.direction = AR ? "rtl" : "ltr"; x.fillText(TXT.f3, W / 2, y + 64);
        const q = (t - 26.5) / 0.9; if (q > 0 && q < 1) { x.save(); x.beginPath(); x.roundRect(W / 2 - w / 2, y, w, 124, 62); x.clip(); const cx = W / 2 - w / 2 + q * (w + 200) - 100, h = x.createLinearGradient(cx - 70, 0, cx + 70, 0); h.addColorStop(0, "rgba(255,255,255,0)"); h.addColorStop(0.5, "rgba(255,255,255,.6)"); h.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = h; x.fillRect(cx - 70, y, 140, 124); x.restore(); } x.restore(); }
      x.save(); x.globalAlpha = 0.75 * ss(25.6, 26.2, t); x.font = '24px "Marcellus"'; x.textAlign = "center"; x.fillStyle = "#fff6e6"; x.fillText("Plan de la Casbah : © OpenStreetMap", W / 2, 1225); x.restore(); })(t - D);
    // vignette légère et grain, comme une vraie caméra
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.72); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.34)"); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    const bl: Blob = await new Promise((ok) => X.toBlob((q) => ok(q!), "image/jpeg", 0.95)); await fetch("/f/" + String(n).padStart(5, "0"), { method: "POST", body: bl }); W_.nb = ++nb;
  }
  W_.fini = { nb, ms: Math.round((performance.now() - t00) / nb) };
})().catch((e) => (W_.fini = String(e.stack)));
