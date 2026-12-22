"use client";

import { useEffect, useRef, useState } from "react";
import { couvreFond } from "@/lib/couvreFond";
import { lancerEcrin, type EcrinDistant } from "./ecrin3d-fil";
import { makeRoom, PATIO, PORTE, SALON, SEUIL, type RoomDef, type RoomRenderer } from "./room";

/**
 * « Le Voyage » : la caméra entre dans la fête en faisant défiler. Sept photos (public/voyage/NN.webp)
 * et leur carte de profondeur (NN-d.webp, Depth Anything V2) sont dessinées par un seul canevas WebGL :
 * la scène courante avance vers un point de fuite (les objets proches grossissent plus vite que le fond),
 * pendant que la suivante apparaît dans l'ouverture (porte, arche, table) à l'échelle qui prolonge le mouvement.
 * Le texte est du HTML (lisible, traduisible, droite à gauche en arabe), lié à la position du défilement.
 *
 * Replis : sans WebGL, avec « moins de mouvement » ou si le chargement échoue, les photos s'empilent
 * simplement avec leur texte. Rien n'est piloté hors écran (le rendu s'arrête).
 */
export type VoyageSlot = "names" | "date" | "place" | "dinner" | "welcome" | "card";
/** Contenu de chaque chapitre (nœuds React venus du serveur) et textes de l'interface. */
export type VoyageUi = { hint: string; skip: string; loading: string; step: string };

type Scene = {
  id: string;
  focus: [number, number];
  chapter: "names" | "date" | "place" | "dinner" | "welcome" | "card" | null;
};

/** Point de fuite (x, y en % de l'image, y vers le bas) et texte affiché pendant que la scène domine. */
const SCENES: Scene[] = [
  { id: "01", focus: [0.5, 0.56], chapter: "names" },
  { id: "02", focus: [0.5, 0.5], chapter: null },
  { id: "03", focus: [0.5, 0.46], chapter: "date" },
  { id: "04", focus: [0.5, 0.6], chapter: "place" },
  { id: "06", focus: [0.5, 0.72], chapter: "dinner" },
  { id: "07", focus: [0.46, 0.66], chapter: "welcome" },
  { id: "08", focus: [0.5, 0.5], chapter: "card" },
];
/** Grossissement de la scène qui part, à la fin de chaque transition (de la scène i vers i+1). */
const A_END = [1.25, 1.9, 2.1, 1.8, 2.0, 1.6];
const N = SCENES.length;
const IMG_RATIO = 3 / 4;

/** Scènes dessinées en vraie 3D (photo projetée sur une pièce simple) : id → géométrie. */
const ROOMS: Record<string, RoomDef> = {
  "01": PORTE,
  "02": PORTE,
  "03": SEUIL,
  "04": PATIO,
  "06": SALON,
};

/** Scène de l'écrin : modèle 3D en direct (ecrin3d.ts) posé sur un second canevas, image 07.webp en repli. */
const ECRIN = SCENES.findIndex((s) => s.id === "07");

const VERT = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;
uniform sampler2D imgA,depA,imgB,depB;
uniform vec2 fA,fB,tilt,cvA,cvB;
uniform float sA,sB,kA,kB,mixB,eclat;uniform vec2 px;
vec3 view(sampler2D im,sampler2D dp,vec2 f,float s,float k,vec2 cover,out float edge){
  vec2 base=(uv-.5)*cover+.5;
  float d=texture2D(dp,uv).r;
  float sc=s*(1.+k*(d-.5));
  vec2 q=f+(base-f)/sc+tilt*(d-.5);
  edge=smoothstep(0.,.05,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
  // image presque plein cadre : plus de bord à fondre
  edge=mix(edge,1.,smoothstep(.93,1.,s));
  q=clamp(q,0.,1.);
  // Netteté : renforce les détails d'un pixel d'écran, sans dépasser les voisins (pas de liseré blanc).
  vec2 e=px*cover/sc;
  vec3 c=texture2D(im,q).rgb;
  vec3 n=texture2D(im,q+vec2(0.,e.y)).rgb,s2=texture2D(im,q-vec2(0.,e.y)).rgb;
  vec3 o=texture2D(im,q+vec2(e.x,0.)).rgb,w=texture2D(im,q-vec2(e.x,0.)).rgb;
  vec3 lo=min(c,min(min(n,s2),min(o,w))),hi=max(c,max(max(n,s2),max(o,w)));
  return clamp(c+(c-(n+s2+o+w)*.25)*.75,lo-.03,hi+.03);
}
void main(){
  float ea,eb;
  vec3 a=view(imgA,depA,fA,sA,kA,cvA,ea);
  vec3 b=view(imgB,depB,fB,sB,kB,cvB,eb);
  float m=mixB*eb;
  float fl=max(eclat,sin(3.14159*clamp(mixB,0.,1.)));
  vec3 c=mix(a,b,m);
  c+=vec3(.11,.075,.03)*fl;
  c*=1.+.2*fl;
  gl_FragColor=vec4(c,1.);
}`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Image décodée hors du fil de la page et déjà retournée pour WebGL : l'envoi ne bloque pas le défilement. */
async function load(src: string): Promise<ImageBitmap> {
  const r = await fetch(src);
  if (!r.ok) throw new Error(src);
  return createImageBitmap(await r.blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
  });
}

export function VoyageJourney({
  chapters,
  ui,
  site = false,
}: {
  chapters: Partial<Record<VoyageSlot, React.ReactNode>>;
  ui: VoyageUi;
  /** Dans le site : réserve la place de l'en-tête et de la barre du bas. */
  site?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layers = useRef<(HTMLElement | null)[]>([]);
  const dots = useRef<(HTMLElement | null)[]>([]);
  const hint = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"pending" | "gl" | "plain">("pending");

  useEffect(() => {
    if (site && mode === "gl" && track.current) return couvreFond(track.current);
  }, [site, mode]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = reduce
      ? null
      : canvas.current?.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl || !canvas.current || !track.current) {
      setMode("plain");
      return;
    }
    setMode("gl");
    const cv = canvas.current;
    const box = track.current;

    let raf = 0;
    let dead = false;
    let visible = true;
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setMode("plain");
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      fA: U("fA"),
      fB: U("fB"),
      tilt: U("tilt"),
      cvA: U("cvA"),
      cvB: U("cvB"),
      sA: U("sA"),
      sB: U("sB"),
      kA: U("kA"),
      kB: U("kB"),
      mixB: U("mixB"),
      eclat: U("eclat"),
      px: U("px"),
    };
    [
      ["imgA", 0],
      ["depA", 1],
      ["imgB", 2],
      ["depB", 3],
    ].forEach(([n, i]) => gl.uniform1i(U(n as string), i as number));

    const tex: { img: WebGLTexture; dep: WebGLTexture; room?: RoomRenderer }[] = [];
    const aChauffer: RoomRenderer[] = [];
    let ready = 0; // nombre de scènes consécutives prêtes depuis le début
    const upload = (im: ImageBitmap, mip = false) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      im.close();
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const setBar = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${ready / N})`;
      if (bar.current?.parentElement)
        bar.current.parentElement.style.opacity = ready >= N ? "0" : "1";
    };
    // Les deux premières scènes d'abord, puis les suivantes pendant que le visiteur regarde.
    (async () => {
      try {
        for (let i = 0; i < N && !dead; i++) {
          const def = ROOMS[SCENES[i].id];
          // Scène 3D : la photo carrée suffit (elle sert aussi de repli plat), on ne télécharge pas la version 2D en double.
          const big = def ? await load(`/voyage/${SCENES[i].id}-3d.webp`).catch(() => null) : null;
          const [img, dep] = await Promise.all([
            big ? Promise.resolve(null) : load(`/voyage/${SCENES[i].id}.webp`),
            load(`/voyage/${SCENES[i].id}-d.webp`),
          ]);
          if (dead) return;
          const bigTex = def && big ? upload(big, true) : null;
          // La première photo s'affiche tout de suite ; sa version 3D, identique au repos, la remplace ensuite.
          const piece =
            def && bigTex ? makeRoom(gl, def, bigTex, i === 1 ? tex[0].img : undefined) : null;
          const room = i > 0 ? await piece : null;
          if (dead) return;
          tex[i] = {
            img: bigTex ?? upload(img as ImageBitmap),
            dep: upload(dep),
            room: room ?? undefined,
          };
          if (i === 0) void piece?.then((r) => (tex[0].room = r ?? undefined));
          if (room) aChauffer.push(room);
          ready = i + 1;
          setBar();
          if (i === 0) start();
        }
      } catch {
        if (!dead && ready < 1) setMode("plain");
      }
    })();

    // Écrin en direct : préparé dès que toutes les images sont prêtes, pour ne rien figer plus tard.
    let ecrin: EcrinDistant | null = null;
    let demande = false;
    let enDirect = false;

    const cur = { p: 0, px: 0, py: 0, tx: 0, ty: 0 };
    // Qualité adaptative : la définition du canevas baisse si l'appareil ne tient pas 60 i/s, et remonte s'il a de la marge.
    const QKEY = "louloua-voyage-q";
    let quality = 1;
    try {
      const saved = Number(localStorage.getItem(QKEY));
      if (saved >= 0.55 && saved <= 1) quality = saved;
    } catch {}
    const perf = { n: 0, sum: 0, good: 0, last: 0 };
    let lastActive = performance.now();
    let skip = false;
    const progress = () => {
      const r = box.getBoundingClientRect();
      const total = r.height - innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };
    let target = progress();
    cur.p = target;

    // Deux cibles hors écran : la pièce 3D qui part (A) et celle qui arrive (B).
    const mkFbo = () => {
      const t = gl.createTexture()!;
      const rb = gl.createRenderbuffer()!;
      const fb = gl.createFramebuffer()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fb, t, rb };
    };
    const fbos = [mkFbo(), mkFbo()];
    const flat = gl.createTexture()!; // profondeur « à plat » pour les scènes 3D
    gl.bindTexture(gl.TEXTURE_2D, flat);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGB,
      1,
      1,
      0,
      gl.RGB,
      gl.UNSIGNED_BYTE,
      new Uint8Array([128, 128, 128]),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 3);
      const w = Math.min(1080, Math.round(cv.clientWidth * dpr * quality));
      const h = Math.round((cv.clientHeight / Math.max(1, cv.clientWidth)) * w);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
        for (const f of fbos) {
          gl.bindTexture(gl.TEXTURE_2D, f.t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindRenderbuffer(gl.RENDERBUFFER, f.rb);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        }
      }
    };
    const drawRoom = (slot: number, room: RoomRenderer, o: Parameters<RoomRenderer["draw"]>[0]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbos[slot].fb);
      gl.viewport(0, 0, cv.width, cv.height);
      room.draw(o);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    };

    const bind = (unit: number, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };

    const frame = (now: number) => {
      raf = 0;
      if (dead || !visible || document.hidden) return;
      const dt = perf.last ? now - perf.last : 16;
      perf.last = now;
      if (Math.abs(target - cur.p) > 0.0004 || Math.abs(cur.px - cur.tx) > 0.01) lastActive = now;
      // Au repos (rien ne bouge depuis 2,5 s) : une image sur deux suffit pour la respiration lente.
      if (now - lastActive > 2500) {
        skip = !skip;
        if (skip) {
          raf = requestAnimationFrame(frame);
          return;
        }
      }
      // Mesurée une fois tout chargé : une saccade de chargement ne doit pas rendre l'image floue.
      if (dt < 100 && now - lastActive < 2500 && ready >= N && (!demande || !ecrin || ecrin.pret)) {
        perf.n++;
        perf.sum += dt;
        if (perf.n >= 24) {
          const avg = perf.sum / perf.n;
          perf.n = 0;
          perf.sum = 0;
          if (avg > 18.5 && quality > 0.56) {
            quality = Math.max(0.55, quality - 0.15);
            perf.good = 0;
            try {
              localStorage.setItem(QKEY, quality.toFixed(2));
            } catch {}
          } else if (avg < 15 && quality < 1 && ++perf.good >= 4) {
            quality = Math.min(1, quality + 0.15);
            perf.good = 0;
            try {
              localStorage.setItem(QKEY, quality.toFixed(2));
            } catch {}
          } else if (avg >= 15) perf.good = 0;
        }
      }
      cur.p += (target - cur.p) * 0.09; // glisse amortie, sans rebond
      const t = cur.p * (N - 1);
      const i = Math.min(N - 2, Math.floor(t + 1e-6));
      const k = Math.min(1, t - i);
      // Scène suivante pas encore chargée : on reste sur la scène courante.
      const haveB = !!tex[i + 1];
      const aEnd = A_END[i];
      const e = smooth(0.08, 1, k);
      // La porte (scènes 1 et 2) est un seul mouvement : elle s'ouvre, puis la caméra entre.
      const porte = i < 2 ? tex[1]?.room : undefined;
      const sA = !porte ? 1 + (aEnd - 1) * e : i === 0 ? 1 + 0.15 * e : 1.15 * (aEnd / 1.15) ** e;
      const avance = !porte ? e : i === 0 ? 0.3 * e : 0.3 + 0.7 * e;
      const sB = sA / aEnd;
      const fondu = haveB && !(porte && i === 0) ? smooth(0.58, 0.92, k) : 0;
      if (!demande && ready >= N) {
        demande = true;
        ecrin = lancerEcrin(cv, () => {
          lastActive = performance.now();
          start();
        });
      }
      // On passe de la photo à la 3D (ou l'inverse) seulement quand cette scène est hors de vue.
      if (!ecrin?.pret) enDirect = false;
      else if (t < ECRIN - 0.45 || t > ECRIN + 0.95) enDirect = true;
      // Avec l'écrin en direct, c'est lui qui se fond sur le salon puis sur la carte (pas la photo 07).
      const live = enDirect && (i === ECRIN - 1 || i === ECRIN);
      // Passage plus court, porté par un éclat doré : on ne voit pas deux images superposées longtemps.
      const vu = !live ? 0 : i === ECRIN ? 1 - fondu : smooth(0.66, 0.86, k);
      const mixB = !live ? fondu : i === ECRIN ? 1 : 0;
      const dolly = 0.3;
      cur.tx += (cur.px - cur.tx) * 0.06;
      cur.ty += (cur.py - cur.ty) * 0.06;
      const sec = now / 1000;
      const tilt0 = cur.tx + Math.sin(sec * 0.5) * 0.3;
      const tilt1 = cur.ty + Math.cos(sec * 0.4) * 0.2;
      const ca = cv.width / cv.height;
      const sx = ca < IMG_RATIO ? ca / IMG_RATIO : 1;
      const sy = ca < IMG_RATIO ? 1 : IMG_RATIO / ca;
      size();
      // Pièce dessinée une fois d'avance, hors écran : son premier affichage ne fige plus la page.
      const neuve = aChauffer.shift();
      if (neuve)
        drawRoom(1, neuve, {
          aspect: ca,
          zoom: 1,
          focus: [0.5, 0.5],
          dolly: 0,
          sway: [0, 0],
          t: 0,
        });
      if (ecrin?.pret) {
        const d = t - ECRIN; // -0,42 (arrive) → 0,92 (part)
        ecrin.montrer(vu, cv.width, cv.height, [
          smooth(-0.22, 0.4, d),
          0.24 - 0.42 * smooth(-0.4, 0.8, d) + tilt0 * 0.1,
          0.12 - 0.35 * smooth(-0.3, 0.7, d) + tilt1 * 0.08,
          sec,
          i === ECRIN ? 1 : vu,
        ]);
      }
      if (vu > 0.998) {
        // l'écrin couvre tout : inutile de dessiner la photo dessous
      } else {
        const A = tex[i];
        const B = tex[Math.min(N - 1, i + 1)] ?? A;
        if (A) {
          const fa = SCENES[porte ? 1 : i].focus,
            fb = SCENES[Math.min(N - 1, i + 1)].focus;
          // Scène 3D : la caméra avance vraiment (parallaxe) et agrandit autour du point de fuite ;
          // l'image obtenue passe ensuite telle quelle dans le mélange (sans grossissement ni relief en plus).
          const aspect = cv.width / cv.height;
          const sway: [number, number] = [tilt0 * 0.01, -tilt1 * 0.006];
          const roomA = porte ?? A.room;
          const roomB = B !== A ? B.room : undefined;
          if (roomA)
            drawRoom(0, roomA, {
              aspect,
              zoom: sA,
              focus: [fa[0], 1 - fa[1]],
              dolly: avance,
              sway,
              t: sec,
              ouvre: i === 0 ? smooth(0.1, 0.94, k) : 1,
            });
          if (roomB && mixB > 0)
            drawRoom(1, roomB, {
              aspect,
              zoom: 1,
              focus: [fb[0], 1 - fb[1]],
              dolly: 0,
              sway,
              t: sec,
            });
          bind(0, roomA ? fbos[0].t : A.img);
          bind(1, roomA ? flat : A.dep);
          bind(2, roomB && mixB > 0 ? fbos[1].t : B.img);
          bind(3, roomB && mixB > 0 ? flat : B.dep);
          gl.uniform2f(u.fA, fa[0], 1 - fa[1]);
          gl.uniform2f(u.fB, fb[0], 1 - fb[1]);
          gl.uniform2f(u.tilt, roomA ? 0 : tilt0 * 0.012, roomA ? 0 : -tilt1 * 0.009);
          gl.uniform2f(u.cvA, roomA ? 1 : sx, roomA ? 1 : sy);
          gl.uniform2f(u.cvB, roomB && mixB > 0 ? 1 : sx, roomB && mixB > 0 ? 1 : sy);
          gl.uniform1f(u.sA, roomA ? 1 : sA);
          gl.uniform1f(u.sB, sB);
          gl.uniform1f(u.kA, roomA ? 0 : dolly * e);
          gl.uniform1f(u.kB, roomB && mixB > 0 ? 0 : dolly * (1 - e));
          gl.uniform1f(u.mixB, mixB);
          gl.uniform1f(u.eclat, live ? Math.sin(Math.PI * vu) * 0.9 : 0);
          gl.uniform2f(u.px, 1 / cv.width, 1 / cv.height);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      // Textes : un bloc visible à la fois, qui monte en entrant et s'efface plus vite qu'il n'est venu.
      layers.current.forEach((el, c) => {
        if (!el) return;
        const d = t - c;
        const o = 1 - smooth(0.22, d > 0 ? 0.5 : 0.6, Math.abs(d));
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0,${(d > 0 ? -d : -d) * 26}px,0)`;
        el.style.pointerEvents = o > 0.6 ? "auto" : "none";
        el.setAttribute("aria-hidden", o > 0.3 ? "false" : "true");
      });
      dots.current.forEach((el, c) => {
        if (el) el.dataset.on = String(Math.round(t) === c);
      });
      if (hint.current) hint.current.style.opacity = String(1 - smooth(0.01, 0.06, cur.p));
      raf = requestAnimationFrame(frame);
    };
    function start() {
      if (!raf && !dead) raf = requestAnimationFrame(frame);
    }

    const onScroll = () => {
      target = progress();
      start();
    };
    const onMove = (e: PointerEvent) => {
      cur.px = (e.clientX / innerWidth - 0.5) * 2;
      cur.py = (e.clientY / innerHeight - 0.5) * 2;
    };
    const onVis = () => (document.hidden ? undefined : start());
    const onLost = (e: Event) => {
      e.preventDefault();
      dead = true;
      setMode("plain");
    };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
    });
    io.observe(box);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    cv.addEventListener("webglcontextlost", onLost);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      cv.removeEventListener("webglcontextlost", onLost);
      ecrin?.arreter();
    };
  }, []);

  const goTo = (c: number) => {
    const box = track.current;
    if (!box) return;
    const total = box.offsetHeight - innerHeight;
    const top = box.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (c / (N - 1)) * total, behavior: "smooth" });
  };

  const chapterText = (c: Scene["chapter"]) => (c ? (chapters[c] ?? null) : null);

  if (mode === "plain") {
    return (
      <div className="vy-plain">
        {SCENES.filter((s) => s.chapter).map((s) => (
          <figure key={s.id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
            <img src={`/voyage/${s.id}.webp`} alt="" width={1080} height={1440} loading="lazy" />
            <figcaption>{chapterText(s.chapter)}</figcaption>
          </figure>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={track}
      className={`vy-track ${site ? "vy-site" : ""}`}
      style={{ ["--vy-n" as string]: N }}
    >
      <div className="vy-stage">
        <canvas ref={canvas} className="vy-canvas" aria-hidden="true" />
        <div className="vy-scrim vy-scrim-top" aria-hidden="true" />
        <div className="vy-scrim vy-scrim-bottom" aria-hidden="true" />
        <div className="vy-load" role="status" aria-label={ui.loading}>
          <div ref={bar} />
        </div>
        {SCENES.map((s, c) => (
          <section
            key={s.id}
            ref={(el) => {
              layers.current[c] = el;
            }}
            className={`vy-text vy-${s.chapter ?? "none"}`}
            style={{ opacity: c === 0 ? 1 : 0 }}
          >
            {chapterText(s.chapter)}
          </section>
        ))}
        <button type="button" className="vy-skip" onClick={() => goTo(N - 1)}>
          {ui.skip}
        </button>
        <nav
          className="vy-dots"
          aria-label={ui.step.replace("{n}", "").replace("{total}", String(N))}
        >
          {SCENES.map((s, c) => (
            <button
              key={s.id}
              type="button"
              ref={(el) => {
                dots.current[c] = el;
              }}
              aria-label={ui.step.replace("{n}", String(c + 1)).replace("{total}", String(N))}
              onClick={() => goTo(c)}
            />
          ))}
        </nav>
        <div ref={hint} className="vy-hint" aria-hidden="true">
          <span>{ui.hint}</span>
          <i />
        </div>
      </div>
    </div>
  );
}
