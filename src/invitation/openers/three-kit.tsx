"use client";

/* eslint-disable react-hooks/immutability -- la scène three.js vit hors de React */

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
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
  const g = mesh.geometry.clone();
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
          if (s.sum / 60 > 1 / 35) onLost();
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

export const scriptFont = () =>
  getComputedStyle(
    document.querySelector(".gift-card, .doors-inside span, .letter-names, .env-card span") ??
      document.body,
  ).fontFamily || "serif";
