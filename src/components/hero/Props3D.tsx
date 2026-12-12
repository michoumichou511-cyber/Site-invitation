"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Accessoires 3D du héro, modélisés avec Sculta (scripts/props.sculta → public/models/props.glb) :
 * enveloppe (invitation rapide), épingle + pointillés (itinéraire GPS), pastille verte avec coche
 * (RSVP). Un cycle de 9 s met chaque accessoire en avant à tour de rôle ; onStep prévient la page
 * pour allumer la pastille HTML correspondante. Tout est en transformations : aucune géométrie
 * n'est recréée à chaque image.
 */
const STEP_MS = 3000;

type Rig = { group: THREE.Group; mats: THREE.MeshStandardMaterial[] };

function rigOf(names: string[], root: THREE.Object3D): Rig | null {
  const inner = new THREE.Group();
  const mats: THREE.MeshStandardMaterial[] = [];
  for (const n of names) {
    const src = root.getObjectByName(n);
    if (!src) continue;
    const mesh = src.clone(true);
    mesh.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && "emissiveIntensity" in m && !mats.includes(m)) mats.push(m);
    });
    inner.add(mesh);
  }
  if (!inner.children.length) return null;
  const c = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());
  inner.children.forEach((ch) => ch.position.sub(c));
  const group = new THREE.Group();
  group.add(inner);
  return { group, mats };
}

export default function Props3D({
  onStep,
  reduce,
}: {
  onStep: (i: number) => void;
  reduce: boolean;
}) {
  const [rigs, setRigs] = useState<{ env: Rig; pin: Rig; badge: Rig; route: Rig } | null>(null);
  const last = useRef(-2);
  const { viewport } = useThree();

  useEffect(() => {
    let dead = false;
    new GLTFLoader().load("/models/props.glb", (gltf) => {
      if (dead) return;
      const env = rigOf(["env", "flap", "seal"], gltf.scene);
      const pin = rigOf(["pin", "pin_dot"], gltf.scene);
      const badge = rigOf(["badge", "check"], gltf.scene);
      const route = rigOf(["route"], gltf.scene);
      if (env && pin && badge && route) setRigs({ env, pin, badge, route });
    });
    return () => {
      dead = true;
    };
  }, []);

  useFrame(({ clock }) => {
    if (!rigs) return;
    const t = clock.elapsedTime;
    const step = reduce ? -1 : Math.floor((t * 1000) / STEP_MS) % 3;
    if (step !== last.current) {
      last.current = step;
      onStep(step);
    }
    const k = reduce ? 0 : ((t * 1000) % STEP_MS) / STEP_MS; // 0 → 1 dans l'étape
    // Le sujet de l'étape grossit, rebondit puis se calme.
    const pulse = (own: number) =>
      step === own ? Math.sin(Math.min(1, k * 1.6) * Math.PI) * Math.exp(-k * 1.2) : 0;
    const x = Math.min(1.75, viewport.width * 0.29);
    const place = (
      r: Rig,
      px: number,
      py: number,
      pz: number,
      phase: number,
      own: number,
      base: number,
    ) => {
      const p = pulse(own);
      const bob = reduce ? 0 : Math.sin(t * 1.3 + phase) * 0.07;
      r.group.position.set(px, py + bob + p * 0.18, pz);
      r.group.scale.setScalar(base * (1 + p * 0.22));
      r.group.rotation.y = reduce ? 0 : Math.sin(t * 0.7 + phase) * 0.35 + p * 0.5;
      r.mats.forEach((m) => (m.emissiveIntensity = 0.5 + p * 1.6));
    };
    place(rigs.env, x, -1.1, 0.5, 0, 0, 0.62);
    place(rigs.pin, x, 1.05, 0.4, 1.7, 1, 0.58);
    place(rigs.badge, -x, 0.15, 0.5, 3.1, 2, 0.62);
    // Pointillés de l'itinéraire : verticaux, entre l'enveloppe et l'épingle ; plus lumineux
    // pendant l'étape GPS.
    const r = rigs.route.group;
    r.position.set(x, -0.03, 0.4);
    r.rotation.set(0, 0, Math.PI / 2);
    r.scale.setScalar(0.42 * (1 + pulse(1) * 0.15));
    rigs.route.mats.forEach((m) => (m.emissiveIntensity = 0.5 + pulse(1) * 2));
  });

  if (!rigs) return null;
  return (
    <group>
      <primitive object={rigs.env.group} />
      <primitive object={rigs.pin.group} />
      <primitive object={rigs.badge.group} />
      <primitive object={rigs.route.group} />
    </group>
  );
}
