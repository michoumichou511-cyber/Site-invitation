// La maison des fêtes : on entre dans la cour en défilant, on touche une porte, on passe le seuil.
import * as THREE from "three";
import { cadreCour, courbe, couvre, etiquettes, porteSous, trajet, type Trajet } from "./cadre";
import { chambres, vider } from "./chambres";
import {
  borne,
  doux,
  imageLieu,
  lireMaison,
  type Porte,
  type Sens,
  type Vue,
  souffle,
} from "./donnees";
import { battants, communs, monteLieu, porche } from "./lieux";
import { photoLieu } from "./images";
import { nettete } from "./nettete";
import { telephone, type Tel } from "./telephone";
import { tenue } from "./tenue";
import { petales, poussiere } from "./vie";

export type Phase = "titre" | "cour" | "entre" | "chambre";
export type Options = {
  canvas: HTMLCanvasElement;
  ids: readonly string[];
  /** Étiquettes des portes : la scène les pose sur la 3D. */
  etiquettes: (HTMLElement | null)[];
  /** [enveloppe fermée, invitation ouverte] par porte. */
  ecrans: readonly (readonly [string, string])[];
  prenom: () => string;
  langue: "fr" | "ar";
  progres: () => number;
  onPorte: () => void;
  onPhase: (p: Phase) => void;
  onPret: () => void;
  onPerdu: () => void;
};

const TEINTES: Record<string, readonly string[]> = {
  mariage: ["#fff6e6", "#f3dcae"],
  fiancailles: ["#f3b9b4", "#fff1ea", "#d98f8c"],
  henne: ["#f6d489", "#fff1cf"],
  naissance: ["#ffd9dc", "#fff7f2"],
  anniversaire: ["#ef6f62", "#e8bd5f", "#fff3de", "#5a7fd0"],
  reussite: ["#e8c46e", "#fff3d6"],
};
/** Départ de la caméra, en mètres avant la vue de la cour. */
const RECUL = 2.6;

const V = () => new THREE.Vector3();

export function monterMaison(op: Options) {
  const { canvas, ids } = op;
  const gl = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  gl.debug.checkShaderErrors = false; // ce contrôle arrête la page le temps de chaque compilation
  const sc = new THREE.Scene();
  sc.background = new THREE.Color("#060a1a");
  sc.add(new THREE.HemisphereLight("#fff1da", "#6b4a34", 2.6));
  const cam = new THREE.PerspectiveCamera(50, 1, 0.012, 200);
  const c = communs();
  const px = { value: 800 };
  const cour = new THREE.Group();
  sc.add(cour);
  let L = 1;
  let H = 1;
  let mort = false;
  let actif = false;
  let pret = false;
  let sens: Sens | null = null;
  let mur: { value: number } = { value: 1 };
  let portes: ReturnType<typeof battants>[] = [];
  let arche: ReturnType<typeof porche> | undefined;
  let tel: Tel | undefined;
  let stock: ReturnType<typeof chambres> | undefined;
  let m: Awaited<ReturnType<typeof lireMaison>>;
  let chute: ReturnType<typeof petales>;
  let air: THREE.Points;
  let airCour: THREE.Points;
  const dedans = new THREE.Group();
  sc.add(dedans);

  /* Points fixes de chaque trajet, dans la cour */
  let seuils: Porte[] = [];
  let trajets: Trajet[] = [];
  const A = V();
  const Aq = V();
  const axe = V();
  const demande = { i: -1, choix: 0, suivant: -1 };
  const vueChambre = (i: number): Vue => m.chambres[ids[i]]!.vues[sens ?? "p"];

  async function decor() {
    const s: Sens = L / H > 1 ? "l" : "p";
    if (s === sens) return;
    const vue = m.cour.vues[s];
    const t = await photoLieu(gl, imageLieu("cour", s));
    if (mort) return t.dispose();
    const change = sens !== null;
    sens = s;
    vider(cour);
    const lieu = monteLieu(m.cour, vue, t, c);
    mur = lieu.k;
    cour.add(lieu.g);
    portes = ids.map((id) =>
      battants(
        m.portes.find((p) => p.id === id)!,
        vue,
        t,
        c,
        mur,
      ),
    );
    portes.forEach((p) => cour.add(p.g));
    A.set(...vue.pos);
    Aq.set(...vue.vers);
    axe.subVectors(A, Aq).setY(0).normalize();
    // le passage d'entrée laisse voir la même part de la cour sur tous les écrans
    const h = Math.tan((vue.fov * Math.PI) / 360) * 1.3;
    const demi = h * Math.min(vue.aspect * 0.82, 1.05);
    arche = porche(demi, h * 0.86 - demi * 1.4);
    arche.position.copy(A).addScaledVector(axe, RECUL - 1.3);
    arche.lookAt(A.x + axe.x * 9, arche.position.y, A.z + axe.z * 9);
    cour.add(arche);
    if (stock?.format(s) && change && but) void entre(demande.choix);
    taille();
  }

  /* Mouvement : un ressort amorti, qu'on peut retourner à tout moment sans saut */
  let but = 0;
  let e = 0;
  let vit = 0;
  let lisse = 0;
  let debout = 0;
  let part = 0;
  let phase = "";
  let ouverte = false;
  let annonce = 0;
  let dernier = 0;
  let frole = -1;
  const jour = ids.map(() => 0);
  const vise = new THREE.Vector2();
  const P = V();
  const Q = V();
  const F = V();
  const D = V();
  const X = V();
  const Y = V();
  const doigt = { x: 0, y: 0 };
  const tient = tenue();
  let fovCour = 50;
  let fovChambre = 50;

  function image(ms: number) {
    const dt = Math.min(0.05, Math.max(0.001, (ms - dernier) / 1000));
    dernier = ms;
    c.te.value += dt;
    const temps = c.te.value;
    const suit = (v: number) => 1 - Math.exp(-dt * v);
    const brut = op.progres();
    lisse += (brut - lisse) * suit(8);
    // on remonte vers l'entrée : le défilement reprend la main
    if (but && brut < 0.12) retour();
    const { choix } = demande;
    const q = stock?.pretes[choix];
    // chambre encore en route : on marche déjà vers la porte, elle s'ouvrira dès qu'elle est prête
    // chambre prête mais invitation encore en dessin : on entre, le téléphone attend sur la table
    const cible = but ? (q ? (q.ecrans ? 1 : 0.7) : 0.24) : 0;
    const w = but ? 3.4 : 4.2;
    vit += (w * w * (cible - e) - 2 * w * vit) * dt;
    e = borne(e + vit * dt);
    if (Math.abs(cible - e) < 0.0008 && Math.abs(vit) < 0.004) {
      e = cible;
      vit = 0;
    }
    if (e === 0 && vit < 0) vit = 0;
    if (!but && demande.suivant >= 0 && e < 0.035) {
      demande.choix = demande.suivant;
      demande.suivant = -1;
      but = 1;
      regleTot();
    }
    const large = L / H > 1;
    const tr = trajets[demande.choix];
    const o = q ? doux(0.14, 0.52, e) : 0;
    if (o > 0.02 !== ouverte) {
      ouverte = !ouverte;
      if (ouverte) op.onPorte();
    }

    // 1. du passage sombre vers la cour ; 2. de la cour vers la chambre
    const k = doux(0, 0.52, lisse);
    P.copy(A).addScaledVector(axe, RECUL * (1 - k));
    P.y -= 0.35 * (1 - k);
    Q.copy(Aq);
    c.sou.value.lerp(vise, suit(3));
    const s = c.sou.value;
    const v = vueChambre(demande.choix);
    D.set(...v.pos).applyMatrix4(trajets[demande.choix].M);
    F.set(...v.vers).applyMatrix4(trajets[demande.choix].M);
    if (e > 0) {
      courbe(X, P, tr.devant, D, e);
      courbe(Y, Q, tr.vise, F, doux(0, 1, e) * 0.5 + e * 0.5);
      P.copy(X);
      Q.copy(Y);
    }
    cam.position.copy(P);
    cam.lookAt(Q);
    const f = 1 - 0.86 * e;
    cam.translateX(s.x * 0.26 * f);
    cam.translateY(-s.y * 0.15 * f);
    cam.fov = fovCour + (fovChambre - fovCour) * doux(0.45, 1, e);
    cam.updateProjectionMatrix();
    px.value = (H * net.dpr()) / (2 * Math.tan((cam.fov * Math.PI) / 360));

    // la cour s'efface autour du seuil pendant qu'on le passe
    const passe = doux(0.66, 0.96, e);
    cour.visible = passe < 1;
    c.trou.value.set(
      tr.seuil.x,
      tr.seuil.y,
      tr.seuil.z,
      passe * (tr.seuil.distanceTo(P) + 6) * passe,
    );
    mur.value = (1 - 0.35 * doux(0.2, 0.7, e)) * (0.72 + 0.28 * k);
    if (arche) {
      arche.visible = k < 0.999;
      (arche.material as THREE.ShaderMaterial).uniforms.a.value = 1 - doux(0.4, 0.75, k);
    }
    const lum = Math.max(o, 0);
    c.lueur.value.set(tr.seuil.x, tr.seuil.y, tr.seuil.z, lum * (1 - 0.6 * passe));
    c.face.value.copy(tr.face);
    portes.forEach((p, i) => {
      jour[i] += ((i === frole && e < 0.02 && k > 0.6 ? 0.13 : 0) - jour[i]) * suit(9);
      const ici = i === demande.choix;
      p.ouvre(Math.max(ici ? o : 0, jour[i]), ici && o > 0);
    });
    stock?.pretes.forEach((r, i) => {
      if (!r) return;
      r.g.visible = i === demande.choix && o > 0;
      r.k.value = 0.62 + 0.38 * doux(0.15, 0.75, e);
    });
    dedans.visible = o > 0;
    airCour.visible = passe < 0.6;

    // le téléphone quitte la table et vient dans la main ; le doigt ouvre l'invitation
    const lv = q ? doux(0.7, 0.985, e) : 0;
    if (tel) {
      tel.g.visible = lv > 0 || (o > 0 && Boolean(m.chambres[ids[demande.choix]]!.table));
      if (lv > 0.96) {
        debout += dt;
        part = 0;
      } else if (debout > 0) {
        part = Math.min(1, part + dt * 4);
        debout += dt;
        if (part === 1 && lv < 0.3) debout = 0;
      }
      if (tel.g.visible) {
        const id = ids[demande.choix];
        tel.montre(q?.ecrans);
        const appui = tel.geste(debout, part, id, large, doigt);
        const yeux = { cam, fov: fovChambre, L, H, rtl: op.langue === "ar" };
        const vivant = { temps, souris: s, appui, doigt };
        tient(tel.g, lv, yeux, vivant, tr.M, m.chambres[id]!.table);
      }
    }
    gl.render(sc, cam);

    const ph: Phase =
      but || e > 0.05 ? (e > 0.94 ? "chambre" : "entre") : k > 0.62 ? "cour" : "titre";
    if (ph !== phase) {
      phase = ph;
      op.onPhase(ph);
      // Le visiteur regarde la chambre : la section d'après peut se préparer.
      if (ph === "chambre" && !annonce)
        annonce = window.setTimeout(() => dispatchEvent(new Event("patio-pret")), 900);
    }
    if (ph === "cour") etiquettes(op.etiquettes, seuils, trajets, cam, L, H);
    net.mesure(ms);
  }

  const net = nettete(taille, op.onPerdu);
  function taille() {
    const r = canvas.parentElement!.getBoundingClientRect();
    L = Math.max(1, r.width);
    H = Math.max(1, r.height);
    gl.setPixelRatio(net.dpr());
    gl.setSize(L, H, false);
    cam.aspect = L / H;
    if (!sens) return;
    fovCour = cadreCour(m.cour.vues[sens], L / H, seuils);
    fovChambre = couvre(vueChambre(demande.choix), L / H);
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
  const boucle = () => gl.setAnimationLoop(actif && pret ? image : null);

  (async () => {
    try {
      m = await lireMaison(ids);
      if (mort) return;
      seuils = ids.map((id) => m.portes.find((p) => p.id === id)!);
      trajets = seuils.map(trajet);
      stock = chambres({ ...op, gl, sc, cam, m, c, px, trajets, nettete: net.dpr() });
      taille();
      stock.format(L / H > 1 ? "l" : "p");
      await decor();
      chute = petales(34, V().set(-1.7, 0, -4.2), V().set(1.7, 3, -0.9), c);
      air = poussiere(46, V().set(-1.6, 0.2, -4), V().set(1.6, 2.8, -0.6), c, px);
      dedans.add(chute.o, air);
      Q.copy(A).lerp(Aq, 0.45);
      airCour = poussiere(70, V().set(-3.2, -3, -3).add(Q), V().set(3.2, 3.5, 3).add(Q), c, px);
      cour.parent!.add(airCour);
      tel = await telephone(gl, "/patio/main.webp", c.sou);
      if (mort) return;
      sc.add(tel.g);
      regle();
      await gl.compileAsync(sc, cam).catch(() => {});
      if (mort) return;
      // un premier dessin de tout, téléphone et main compris, avant que la maison soit visible
      tel.g.traverse((x) => (x.visible = true));
      gl.render(sc, cam);
      await souffle();
      if (mort) return;
      image(performance.now());
      pret = true;
      op.onPret();
      // la première chambre n'attend pas que la maison soit à l'écran : un visiteur rapide la trouve prête
      avance();
      observe.observe(canvas.parentElement!);
      boucle();
    } catch {
      if (!mort) op.onPerdu();
    }
  })();
  addEventListener("pointermove", pointe, { passive: true });
  canvas.addEventListener("webglcontextlost", coupe);

  /** Pétales et poussière de la chambre choisie. */
  function regle() {
    trajets[demande.choix].M.decompose(dedans.position, dedans.quaternion, dedans.scale);
    chute.teinte(TEINTES[ids[demande.choix]] ?? TEINTES.mariage);
    fovChambre = couvre(vueChambre(demande.choix), L / H);
  }
  async function entre(i: number) {
    if (!m.chambres[ids[i]]) return false; // chambre pas encore construite : la page de cette fête
    demande.i = i;
    but = 1;
    stock!.garde([i, demande.choix]);
    if (i !== demande.choix) {
      if (e > 0.035) {
        // d'une chambre à l'autre : on ressort d'abord, la suivante se prépare pendant ce temps
        demande.suivant = i;
        but = 0;
      } else demande.choix = i;
    } else demande.suivant = -1;
    regleTot();
    // une autre porte a été touchée entre-temps : la dernière gagne
    await stock!.prepare(i).catch(() => {});
    if (mort || demande.i !== i) return true;
    return Boolean(stock!.pretes[i]);
  }
  let regleSur = -1;
  /** Le décor vivant suit la porte dès qu'elle change, jamais pendant qu'on le voit encore. */
  function regleTot() {
    if (regleSur !== demande.choix) {
      regleSur = demande.choix;
      regle();
    }
  }
  function retour() {
    demande.i = -1;
    demande.suivant = -1;
    frole = -1;
    but = 0;
  }
  /** Scène prête : la première chambre est montée, les autres arrivent dans le cache. */
  function avance() {
    void stock!
      .prepare(demande.choix)
      .catch(() => {})
      .then(() => stock?.avance());
  }

  return {
    actif(v: boolean) {
      actif = v;
      boucle();
    },
    renomme: () => stock?.renomme(),
    /** Entre par cette porte. Faux : chambre introuvable (réseau coupé). */
    ouvre: entre,
    retour,
    /** Porte sous ce point de l'écran, ou -1. */
    sous(x: number, y: number) {
      if (phase !== "cour") return -1;
      const r = canvas.getBoundingClientRect();
      return porteSous(x - r.left, y - r.top, seuils, trajets, cam, L, H);
    },
    /** Le doigt se pose sur une fête : sa chambre se prépare avant même que l'appui soit fini. */
    touche(i: number) {
      if (!pret || !m.chambres[ids[i]]) return;
      stock!.garde([i, demande.choix, demande.suivant]);
      void stock!.prepare(i).catch(() => {});
    },
    /** Le doigt ou la souris approche d'une porte : elle s'entrouvre et sa chambre se prépare. */
    frole(i: number) {
      if (frole === i) return;
      frole = i;
      if (i >= 0 && pret && e < 0.02 && m.chambres[ids[i]]) {
        stock!.garde([i, demande.choix]);
        void stock!.prepare(i).catch(() => {});
      }
    },
    detruit() {
      mort = true;
      clearTimeout(annonce);
      gl.setAnimationLoop(null);
      observe.disconnect();
      removeEventListener("pointermove", pointe);
      canvas.removeEventListener("webglcontextlost", coupe);
      stock?.detruit();
      vider(sc);
      gl.dispose();
    },
  };
}
