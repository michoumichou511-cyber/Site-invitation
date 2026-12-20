"use client";

/* eslint-disable react-hooks/immutability -- la scène three.js vit hors de React */

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Outils communs des ouvertures 3D (modèles Sculta chargés dans le repère x droite, y haut, z caméra). */
export const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
export const inOut = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.querySelector(".inv") ?? document.documentElement)
    .getPropertyValue(name)
    .trim();
  return v || fallback;
}

/** Géométrie cuite dans le repère Sculta (x droite, y haut, z vers la caméra). */
export function bake(mesh: THREE.Mesh) {
  // Normales lissées sous 40° : les courbes ne montrent plus leurs facettes, les arêtes vives restent.
  const g = toCreasedNormals(mesh.geometry, (40 * Math.PI) / 180);
  mesh.updateWorldMatrix(true, false);
  g.applyMatrix4(mesh.matrixWorld);
  g.rotateX(Math.PI / 2);
  g.computeBoundingBox();
  return g;
}

/** Charge un .glb Sculta et pose l'environnement de reflets ; renvoie les pièces par nom. */
export function useParts(url: string, names: string[]) {
  const { gl, scene } = useThree();
  const [parts, setParts] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  const key = names.join(",");
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    // Environnement de l'objet three.js (hors React) : modification voulue.
    scene.environment = env;
    let dead = false;
    new GLTFLoader().load(url, (gltf) => {
      if (dead) return;
      const out: Record<string, THREE.BufferGeometry> = {};
      for (const k of key.split(",")) {
        const n = gltf.scene.getObjectByName(k);
        const m =
          n &&
          ((n as THREE.Mesh).isMesh
            ? (n as THREE.Mesh)
            : (n.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined));
        if (m) out[k] = bake(m);
      }
      setParts(out);
    });
    return () => {
      dead = true;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, url, key]);
  return parts;
}

/** Plafond de résolution : écran réel (netteté « 4K »), borné pour rester dans le budget de pixels. */
export const maxDpr = (cap = 3) => {
  if (typeof window === "undefined") return 1;
  // Téléphone et tablette : 2x (équivalent 2K), au-delà le gain ne se voit plus.
  if (matchMedia("(pointer: coarse)").matches) cap = Math.min(cap, 2);
  // Sur un écran 1x on suréchantillonne (jusqu'à 2x) : bords et reflets nets ; la qualité
  // adaptative redescend si la machine ne suit pas.
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), cap);
  // Budget ≈ 8,3 millions de pixels (une image 4K) : on ne dépasse pas, quel que soit l'écran.
  const budget = Math.sqrt(8_300_000 / Math.max(1, innerWidth * innerHeight));
  return Math.max(1, Math.min(dpr, budget));
};

/**
 * Qualité adaptative : on part de la résolution maximale de l'écran ; si la moyenne passe sous
 * ~50 i/s on baisse la résolution par pas, et on la remonte dès que 60 i/s sont tenus. Le
 * défilement reste fluide sur n'importe quel appareil, et net dès que le matériel le permet.
 */
export function AdaptiveQuality({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  // Jamais sous la résolution de l'écran : en dessous, la 3D paraît pixelisée.
  const floor = Math.min(max, Math.max(1, window.devicePixelRatio || 1));
  const f = useRef({ dpr: max, acc: 0, n: 0, good: 0 });
  // Niveau trouvé lors d'une visite précédente sur cet appareil : on repart de là au lieu de
  // repasser par les saccades du début. La mesure continue : si ça ne suit plus, le niveau rebaisse.
  useEffect(() => {
    if ("__cap3d" in window) return;
    const saved = readSavedDpr();
    if (saved === null) return;
    f.current.dpr = Math.min(max, Math.max(floor, saved));
    setDpr(f.current.dpr);
  }, [max, floor, setDpr]);
  useFrame((_, dt) => {
    const s = f.current;
    if ("__cap3d" in window) return; // capture des séquences : pleine résolution
    if (dt > 0.12) return; // reprise après une pause : pas une saccade
    s.acc += dt;
    if (++s.n < 20) return;
    const avg = s.acc / s.n;
    s.acc = 0;
    s.n = 0;
    if (avg > 1 / 50 && s.dpr > floor) {
      s.good = 0;
      s.dpr = Math.max(floor, s.dpr - 0.3);
      setDpr(s.dpr);
      saveDpr(s.dpr);
    } else if (avg < 1 / 57 && s.dpr < max && ++s.good >= 4) {
      s.good = 0;
      s.dpr = Math.min(max, s.dpr + 0.2);
      setDpr(s.dpr);
      saveDpr(s.dpr);
    } else if (avg >= 1 / 57) s.good = 0;
  });
  return null;
}

const DPR_KEY = "louloua-3d-dpr";
function readSavedDpr(): number | null {
  try {
    const v = Number(localStorage.getItem(DPR_KEY));
    return v >= 0.5 && v <= 4 ? v : null;
  } catch {
    return null;
  }
}
function saveDpr(v: number) {
  try {
    localStorage.setItem(DPR_KEY, v.toFixed(2));
  } catch {}
}

/** Signale « prêt » au premier rendu, puis « perdu » si la moyenne passe sous 35 i/s (30 images de chauffe, 60 mesurées). */
export function useGuard(ready: boolean, onReady: () => void, onLost: () => void) {
  const f = useRef({ n: 0, sum: 0, done: false, ready: false });
  useFrame((_, dt) => {
    const s = f.current;
    if (ready && !s.ready) {
      s.ready = true;
      onReady();
    }
    if (s.ready && !s.done) {
      // Une grosse image après une pause (rendu arrêté hors écran, onglet masqué) n'est pas une saccade.
      if (dt > 0.12) return;
      s.n++;
      if (s.n > 30) {
        s.sum += dt;
        if (s.n >= 90) {
          s.done = true;
          if (s.sum / 60 > 1 / 20) if (!("__cap3d" in window)) onLost();
        }
      }
    }
  });
}

export function textTexture(
  text: string,
  bg: string | null,
  ink: string,
  font: string,
  w = 1024,
  h = 512,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  if (bg) {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
  }
  x.fillStyle = ink;
  x.textAlign = "center";
  x.textBaseline = "middle";
  let size = 150;
  x.font = `${size}px ${font}`;
  while (x.measureText(text).width > w - 120 && size > 40) {
    size -= 6;
    x.font = `${size}px ${font}`;
  }
  x.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let brushed: THREE.CanvasTexture | null = null;

/** Métal brossé : fines stries de rugosité, calculées une fois (aucun fichier à télécharger). */
export function brushedTexture() {
  if (brushed) return brushed;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b4b4b4";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 120 + ((i * 97) % 135);
    g.strokeStyle = `rgb(${v},${v},${v})`;
    g.globalAlpha = 0.35;
    g.lineWidth = 0.6 + ((i * 13) % 10) / 10;
    const y = (i * 37.77) % 512;
    const x = (i * 211.3) % 512;
    g.beginPath();
    g.moveTo(x - 180, y);
    g.lineTo(x + 180, y);
    g.stroke();
  }
  brushed = new THREE.CanvasTexture(c);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  brushed.anisotropy = 16;
  return brushed;
}

export const scriptFont = () =>
  getComputedStyle(
    document.querySelector(".gift-card, .doors-inside span, .letter-names, .env-card span") ??
      document.body,
  ).fontFamily || "serif";
