// « Le patio des fêtes » : la caméra suit le défilement, une porte s'ouvre, une main ouvre l'invitation.
import * as THREE from "three";
import { battants, CAM_PATIO, CAM_SALLE, patio, PORTES, salle } from "./decor";
import { halo, photo, projete, texture, type Commun } from "./matiere";
import { petales, poussieres, telephone, type Tel } from "./objets";
import { ecranAuNom } from "./prenom";

export type Phase = "titre" | "choix" | "entre" | "salle";
export type Options = {
  canvas: HTMLCanvasElement;
  /** Étiquettes des portes, dans l'ordre de PORTES : la scène les pose sur la 3D. */
  etiquettes: (HTMLElement | null)[];
  /** Images d'écran : [enveloppe fermée, invitation ouverte] par porte. */
  ecrans: readonly (readonly [string, string])[];
  /** Prénom écrit par le visiteur, ou rien : celui de la démonstration reste. */
  prenom: () => string;
  langue: "fr" | "ar";
  progres: () => number;
  /** Une porte commence à s'ouvrir. */
  onPorte: () => void;
  onPhase: (p: Phase, choix: number) => void;
  /** Salle en cours de téléchargement après un appui (-1 : plus rien n'attend). */
  onCharge: (porte: number) => void;
  onPret: () => void;
  onPerdu: () => void;
};

const TEINTES = [
  ["#fff6e6", "#f3dcae"],
  ["#f3b9b4", "#fff1ea", "#d98f8c"],
  ["#f6d489", "#fff1cf"],
  ["#ffd9dc", "#fff7f2"],
  ["#ef6f62", "#e8bd5f", "#fff3de", "#5a7fd0"],
];
const PATIO_TEINTE = ["#fffaf0", "#fdf1df"];
const doux = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Le visiteur regarde l'invitation s'ouvrir et commencer à défiler avant que les boutons arrivent. */
const REGARD = 7;
/** Écran en hauteur : place gardée en bas pour les boutons (patio.css, --barre) et en haut, en pixels. */
const BARRE = 132;
const HAUT = 14;
/** Téléphone 3D à l'échelle 1 : largeur et hauteur. */
const BOITIER = [1.34, 2.72] as const;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Position sur un trajet en étapes, chaque étape adoucie. */
function trajet(pts: [number, THREE.Vector3][], k: number, o: THREE.Vector3) {
  let i = 0;
  while (i < pts.length - 2 && k > pts[i + 1][0]) i++;
  const [a, A] = pts[i];
  const [b, B] = pts[i + 1];
  return o.lerpVectors(A, B, doux(a, b, k));
}

export function monterPatio(op: Options) {
  const { canvas } = op;
  const gl = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  gl.debug.checkShaderErrors = false; // ce contrôle arrête la page le temps de chaque compilation
  const sc = new THREE.Scene();
  sc.background = new THREE.Color("#0b1024");
  sc.add(new THREE.HemisphereLight("#fff1da", "#6b4a34", 2.6));
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 80);
  const commun: Commun = { te: { value: 0 }, sou: { value: new THREE.Vector2() } };
  let L = 1;
  let H = 1;
  let mort = false;
  let actif = false;
  let pret = false;
  const large = () => L / H > 1;

  /* Façade et battants */
  const facade = new THREE.Group();
  sc.add(facade);
  const portes: { o: THREE.Mesh; cote: number; porte: number }[] = [];
  let format: boolean | null = null;
  async function decor() {
    const w = large();
    if (format === w) return;
    format = w;
    const t = await photo(gl, `/patio/patio-${w ? "pc" : "tel"}.webp`);
    if (mort || format !== w) return t.dispose();
    const a = w ? 16 / 9 : 9 / 16;
    vider(facade);
    portes.length = 0;
    const m = projete(t, CAM_PATIO, a, commun);
    const eau = projete(t, CAM_PATIO, a, commun, { eau: 1, relief: 0 });
    patio().forEach((p) => facade.add(new THREE.Mesh(p.g, p.nom === "eau" ? eau : m)));
    battants().forEach((b) => {
      // la photo reste collée au bois quand le battant tourne
      const place = new THREE.Matrix4().makeTranslation(b.x, b.y, b.z);
      const o = new THREE.Mesh(b.g, projete(t, CAM_PATIO, a, commun, { place, relief: 1.7 }));
      o.position.set(b.x, b.y, b.z);
      facade.add(o);
      portes.push({ o, cote: b.cote, porte: b.porte });
    });
  }

  /* Salles en 2K : deux en mémoire au plus, la porte choisie d'abord */
  type Salle = { g: THREE.Group; m: THREE.ShaderMaterial; t: THREE.Texture };
  const salles: (Salle | undefined)[] = [];
  const petit = Math.min(innerWidth, innerHeight) < 768;
  const urlSalle = (i: number) => `/patio/salle-${PORTES[i].id}${petit ? "-tel" : ""}.webp`;
  const oublie = (garde: number[]) =>
    salles.forEach((q, j) => {
      if (!q || garde.includes(j)) return;
      sc.remove(q.g);
      vider(q.g);
      q.t.dispose();
      ecrans[j]?.forEach((t) => t.dispose());
      salles[j] = ecrans[j] = undefined;
      enCours.delete(j);
    });
  /** Une image par temps mort : la page ne s'arrête jamais plus que l'envoi d'une seule. */
  const souffle = () => new Promise((ok) => setTimeout(ok, 34));
  const deuxEcrans = async (i: number) => {
    // l'écran du téléphone 3D ne dépasse jamais la hauteur de la fenêtre
    const L = innerHeight * net > 1400 ? 1440 : 1080;
    const cle = `${PORTES[i].id}.${op.langue}`;
    const nom = op.prenom();
    const r: THREE.Texture[] = [];
    for (const [k, face] of (["ferme", "ouvert"] as const).entries()) {
      r.push(texture(gl, await ecranAuNom(op.ecrans[i][k], cle, face, nom, L)));
      await souffle();
    }
    return r as [THREE.Texture, THREE.Texture];
  };
  const ecrans: (readonly [THREE.Texture, THREE.Texture] | undefined)[] = [];
  const enCours = new Map<number, Promise<void>>();
  const uneSalle = (i: number) => {
    const deja = enCours.get(i);
    if (deja) return deja;
    const p = (async () => {
      const t = await photo(gl, urlSalle(i));
      await souffle();
      const e = await deuxEcrans(i);
      if (mort) return;
      const g = new THREE.Group();
      const m = projete(t, CAM_SALLE, 1, commun, { relief: 0.8 });
      salle().forEach((x) => g.add(new THREE.Mesh(x.g, m)));
      g.position.set(PORTES[i].x, PORTES[i].y, 0);
      g.visible = false;
      sc.add(g);
      ecrans[i] = e;
      // préparée d'avance par la carte graphique : aucun arrêt quand la porte s'ouvre
      await gl.compileAsync(g, cam, sc).catch(() => {});
      if (!mort) salles[i] = { g, m, t };
    })();
    p.catch(() => enCours.delete(i)); // réseau coupé : on réessaiera au prochain choix
    enCours.set(i, p);
    return p;
  };

  /* Lumière qui sort de la porte quand elle s'ouvre */
  const rai = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: halo(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: "#ffcf8f",
    }),
  );
  const flaque = new THREE.Mesh(rai.geometry, rai.material);
  flaque.rotation.x = -Math.PI / 2;
  sc.add(rai, flaque);
  const chute = petales(46);
  const air = poussieres(60, 34);
  sc.add(chute.o, air.lueurs, air.jet);
  let tel: Tel | undefined;

  /* Mouvement */
  let choix = 0;
  let suivant = -1;
  let demande = -1;
  let ouverte = false;
  let manuel = false;
  let but = 0;
  let entre = 0;
  let lisse = 0;
  let debout = 0;
  let phase = "";
  let annonce = 0;
  let dernier = 0;
  let temps = 0;
  const vise = new THREE.Vector2();
  const P = V(0, 0, 0);
  const Q = V(0, 0, 0);
  const A = V(0, 0, 0);
  const B = V(0, 0, 0);

  function image(ms: number) {
    const dt = Math.min(0.05, Math.max(0.001, (ms - dernier) / 1000));
    dernier = ms;
    temps += dt;
    commun.te.value = temps;
    const suit = (v: number) => 1 - Math.exp(-dt * v);
    const brut = op.progres();
    lisse += (brut - lisse) * suit(7);
    // on remonte vers la façade : le défilement reprend la main
    if (manuel && brut < 0.34) but = 0;
    if (manuel) {
      entre += (but - entre) * suit(2.7);
      if (Math.abs(but - entre) < 0.004) entre = but;
      if (!but && entre < 0.02) {
        if (suivant >= 0 && salles[suivant]) {
          choix = suivant;
          suivant = -1;
          but = 1;
        } else if (brut < 0.34) manuel = false;
      }
    } else entre = salles[choix] ? doux(0.52, 0.82, lisse) : 0;
    const e = entre;
    const p = PORTES[choix];
    const w = large();
    // téléphone tenu en main : l'invitation 3D tient entière entre le haut et les boutons
    const pan = Math.tan((56 * Math.PI) / 360);
    const place = Math.max(120, H - BARRE - HAUT);
    const vu = Math.min(place, ((L - 130) * BOITIER[1]) / BOITIER[0]);
    const recul = (BOITIER[1] * 0.52 * H) / (2 * pan * vu);
    const pente = Math.atan((1 - (2 * (HAUT + place / 2)) / H) * pan);
    const o = doux(0.05, 0.42, e);
    if (o > 0.02 !== ouverte) {
      ouverte = !ouverte;
      if (ouverte) op.onPorte();
    }

    // 1. d'en haut vers la façade ; 2. on avance ; 3. on passe la porte
    const d = doux(0, 0.3, lisse);
    const av = doux(0.3, 0.48, lisse);
    const y0 = w ? 4.7 : 5.9;
    P.set(0, y0 + (3.7 - y0) * d, CAM_PATIO.p[2] - (w ? 1.5 : 0) * (1 - d) - av * (w ? 1.6 : 0.5));
    Q.set(0, 2.9 + d, 0);
    if (e > 0) {
      A.copy(P);
      B.copy(Q);
      trajet(
        [
          [0, A],
          [0.45, V(p.x * 0.96, p.y + 1.75, 4.4)],
          [0.78, V(p.x, p.y + 1.6, 1)],
          [1, V(p.x, p.y + 1.56, w ? -0.15 : 0.1)],
        ],
        e,
        P,
      );
      trajet(
        [
          [0, B],
          [0.45, V(p.x, p.y + 1.7, 0)],
          [1, V(p.x, p.y + (w ? 1.4 : 1.56 - Math.tan(pente + 0.14 / recul) * 3.1), -3)],
        ],
        e,
        Q,
      );
    }
    commun.sou.value.lerp(vise, suit(3));
    const s = commun.sou.value;
    const f = 1 - 0.8 * e;
    cam.position.set(P.x + s.x * 0.35 * f, P.y - s.y * 0.2 * f, P.z);
    cam.lookAt(Q);
    const demi = Math.tan((52 * Math.PI) / 360) * Math.max(1, 9 / 16 / (L / H)) * 0.97;
    const vf = w ? 52 : (2 * Math.atan(demi) * 180) / Math.PI;
    cam.fov = vf + (56 - vf) * (w ? 0 : doux(0.6, 1, e));
    cam.updateProjectionMatrix();

    const nuit = 1 - 0.8 * doux(0.5, 0.78, e);
    facade.visible = e < 0.999;
    facade.children.forEach((q) => {
      ((q as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.k.value = nuit;
    });
    portes.forEach((q) => (q.o.rotation.y = q.porte === choix ? q.cote * o * 1.75 : 0));
    salles.forEach((q, i) => {
      if (!q) return;
      q.g.visible = i === choix && o > 0;
      q.m.uniforms.k.value = 0.55 + 0.45 * doux(0.1, 0.7, e);
    });
    const jour = o * (1 - doux(0.5, 0.74, e));
    rai.visible = jour > 0.01;
    flaque.visible = rai.visible && p.y === 0;
    rai.position.set(p.x, p.y + 1.35, 0.12);
    rai.scale.set(3.4, 4.6, 1);
    flaque.position.set(p.x, 0.03, 1.5);
    flaque.scale.set(2.6, 4.4, 1);
    rai.material.opacity = jour * 0.5;

    const dedans = e > 0.6;
    chute.teinte(dedans ? TEINTES[choix] : PATIO_TEINTE);
    chute.bouge(temps, dedans ? p : null);
    air.bouge(temps);
    air.jet.visible = !dedans;

    // le téléphone se lève de la table, la main ouvre l'invitation
    const lv = doux(0.74, 0.98, e);
    debout = lv > 0.97 ? debout + dt : 0;
    if (tel) {
      const ec = ecrans[choix];
      tel.montre(ec?.[0], ec?.[1]);
      const presse = tel.geste(debout, w);
      tel.g.visible = e > 0.3;
      tel.g.scale.setScalar(0.5 + 0.02 * lv);
      tel.g.position.set(
        p.x,
        p.y + 0.76 + (1 - lv) * 0.03 + lv * 0.66 + Math.sin(temps * 0.9) * 0.012 * lv,
        (w ? -2.7 + lv * 0.55 : -2.7 + lv * (2.8 - recul)) - presse * 0.03,
      );
      tel.g.rotation.set(
        (-Math.PI / 2) * (1 - lv) - presse * 0.035,
        Math.sin(temps * 0.53) * 0.07 * lv + s.x * 0.12 * lv,
        0,
      );
    }
    gl.render(sc, cam);

    const ph: Phase =
      e > 0.02 ? (debout > REGARD ? "salle" : "entre") : lisse > 0.32 ? "choix" : "titre";
    if (ph + choix !== phase) {
      phase = ph + choix;
      op.onPhase(ph, choix);
      // Le visiteur regarde la salle, presque rien ne bouge : la section d'après peut se préparer.
      if (ph === "salle" && !annonce)
        annonce = window.setTimeout(() => dispatchEvent(new Event("patio-pret")), 900);
    }
    if (ph === "choix")
      PORTES.forEach((q, i) => {
        const b = op.etiquettes[i];
        if (!b) return;
        const v = V(q.x, q.y + 0.62, 0.1).project(cam);
        b.style.transform = `translate(${((v.x + 1) / 2) * L}px, ${((1 - v.y) / 2) * H}px) translate(-50%, -50%)`;
      });
    mesure(ms);
  }

  /* Netteté adaptée : on part de l'écran réel, on baisse par pas si la machine ne suit pas. */
  const net = Math.min(2, window.devicePixelRatio || 1);
  let dpr = net;
  let n = 0;
  let cumul = 0;
  let avant = 0;
  let lent = 0;
  let bon = 0;
  function mesure(ms: number) {
    const dt = ms - avant;
    avant = ms;
    if (dt > 120) return;
    cumul += dt;
    if (++n < 30) return;
    const moy = cumul / n;
    n = cumul = 0;
    if (moy <= 20) {
      lent = 0;
      // tout va bien depuis un moment : on regagne en netteté
      if (moy < 17.6 && dpr < net && ++bon >= 5) {
        bon = 0;
        dpr = Math.min(net, dpr + 0.25);
        taille();
      }
      return;
    }
    bon = 0;
    if (dpr > 0.8) {
      dpr = Math.max(0.8, dpr - 0.25);
      taille();
    } else if (moy > 50 && ++lent >= 3) op.onPerdu();
  }
  function taille() {
    const r = canvas.parentElement!.getBoundingClientRect();
    L = Math.max(1, r.width);
    H = Math.max(1, r.height);
    gl.setPixelRatio(dpr);
    gl.setSize(L, H, false);
    cam.aspect = L / H;
  }
  const observe = new ResizeObserver(() => {
    taille();
    void decor().catch(() => {});
  });
  const pointe = (ev: PointerEvent) =>
    vise.set((ev.clientX / innerWidth - 0.5) * 2, (ev.clientY / innerHeight - 0.5) * 2);
  const coupe = (ev: Event) => {
    ev.preventDefault();
    op.onPerdu();
  };
  /** Les autres salles arrivent dans le cache du navigateur, sans toucher à la carte graphique. */
  let avancees = false;
  const avance = async () => {
    if (avancees) return;
    avancees = true;
    for (let i = 1; i < PORTES.length && !mort; i++)
      for (const u of [urlSalle(i), ...op.ecrans[i]])
        await fetch(u, { priority: "low" })
          .then((r) => r.blob())
          .catch(() => {});
  };
  const boucle = () => gl.setAnimationLoop(actif && pret ? image : null);

  (async () => {
    try {
      taille();
      await decor();
      tel = await telephone(gl, "/patio/main.webp");
      if (mort) return;
      sc.add(tel.g);
      await gl.compileAsync(sc, cam).catch(() => {});
      if (mort) return;
      // un premier dessin de tout, téléphone compris, avant que le patio soit visible
      tel.g.traverse((x) => (x.visible = true));
      gl.render(sc, cam);
      image(performance.now());
      pret = true;
      op.onPret();
      observe.observe(canvas.parentElement!);
      boucle();
      await uneSalle(0).catch(() => {});
    } catch {
      if (!mort) op.onPerdu();
    }
  })();
  addEventListener("pointermove", pointe, { passive: true });
  canvas.addEventListener("webglcontextlost", coupe);

  return {
    actif(v: boolean) {
      actif = v;
      boucle();
      if (v) void avance();
    },
    /** Le visiteur a changé de prénom : les invitations déjà prêtes sont refaites. */
    async renomme() {
      for (let i = 0; i < PORTES.length; i++) {
        if (!ecrans[i]) continue;
        const e = await deuxEcrans(i).catch(() => null);
        if (!e || mort || !ecrans[i]) return e?.forEach((t) => t.dispose());
        ecrans[i]!.forEach((t) => t.dispose());
        ecrans[i] = e;
      }
    },
    /** Entre par cette porte ; depuis une autre salle, on ressort d'abord. Faux : salle introuvable. */
    async ouvre(i: number) {
      demande = i;
      oublie([i, choix]);
      if (!salles[i]) op.onCharge(i);
      await uneSalle(i).catch(() => {});
      // une autre porte a été touchée entre-temps : la dernière gagne
      if (mort || demande !== i) return true;
      op.onCharge(-1);
      if (!salles[i]) return false;
      manuel = true;
      if (entre > 0.02 && i !== choix) {
        suivant = i;
        but = 0;
      } else {
        choix = i;
        suivant = -1;
        but = 1;
      }
      return true;
    },
    retour() {
      demande = -1;
      op.onCharge(-1);
      manuel = true;
      suivant = -1;
      but = 0;
    },
    detruit() {
      mort = true;
      clearTimeout(annonce);
      gl.setAnimationLoop(null);
      observe.disconnect();
      removeEventListener("pointermove", pointe);
      canvas.removeEventListener("webglcontextlost", coupe);
      vider(sc);
      ecrans.forEach((q) => q?.forEach((t) => t.dispose()));
      gl.dispose();
    },
  };
}

/** Libère formes, matières et images d'un groupe (la mémoire d'un téléphone est comptée). */
function vider(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material].flat()) {
      const u = x as (THREE.ShaderMaterial & { map?: THREE.Texture }) | undefined;
      (u?.uniforms?.t?.value as THREE.Texture | undefined)?.dispose();
      u?.map?.dispose();
      u?.dispose();
    }
  });
  g.clear();
}
