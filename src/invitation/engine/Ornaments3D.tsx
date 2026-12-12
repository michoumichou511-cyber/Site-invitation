"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Objets 3D de l'invitation, modélisés avec Sculta (scripts/ornaments.sculta →
 * public/models/ornaments.glb) : étoile khatam, croissant, perle, cœur, pétale, gemme, lanterne.
 * Ils tombent en tournant, éclairés par un environnement (reflets sur l'or). Un seul appel de
 * dessin par type d'objet (InstancedMesh). Qualité adaptative : si la moyenne passe sous 50 i/s,
 * on prévient la page (onLost) qui revient aux formes CSS, sans à-coup.
 */
const KINDS = ["khatam", "crescent", "pearl", "heart", "petal", "gem", "lantern"] as const;
type Kind = (typeof KINDS)[number];
const TINTED: Kind[] = ["pearl", "heart", "petal", "gem"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Part = { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };

/** Géométrie centrée, ramenée à 1 unité, face tournée vers la caméra (axe le plus fin sur Z). */
function normalize(mesh: THREE.Mesh): Part {
  const geometry = mesh.geometry.clone();
  mesh.updateWorldMatrix(true, false);
  geometry.applyMatrix4(mesh.matrixWorld);
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, -center.y, -center.z);
  const min = Math.min(size.x, size.y, size.z);
  if (min === size.y && size.y < size.z) geometry.rotateX(Math.PI / 2);
  else if (min === size.x && size.x < size.z) geometry.rotateY(Math.PI / 2);
  geometry.scale(
    1 / Math.max(size.x, size.y, size.z),
    1 / Math.max(size.x, size.y, size.z),
    1 / Math.max(size.x, size.y, size.z),
  );
  const material = (mesh.material as THREE.MeshStandardMaterial).clone();
  material.envMapIntensity = 1.3;
  return { geometry, material };
}

function Rain({ slug, colors, onLost }: { slug: string; colors: string[]; onLost: () => void }) {
  const { gl, scene, viewport } = useThree();
  const [parts, setParts] = useState<Record<string, Part> | null>(null);
  const refs = useRef<Record<string, THREE.InstancedMesh | null>>({});
  const frames = useRef({ n: 0, sum: 0, done: false });

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    // Environnement de l'objet three.js (hors React) : modification voulue.
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = env;
    let dead = false;
    new GLTFLoader().load("/models/ornaments.glb", (gltf) => {
      if (dead) return;
      const out: Record<string, Part> = {};
      for (const k of KINDS) {
        const node = gltf.scene.getObjectByName(k);
        const mesh =
          node &&
          ((node as THREE.Mesh).isMesh
            ? (node as THREE.Mesh)
            : (node.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined));
        if (mesh) out[k] = normalize(mesh);
      }
      setParts(out);
    });
    return () => {
      dead = true;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  // Trois types d'objets par modèle, choisis d'après son nom ; 5 exemplaires de chacun.
  const plan = useMemo(() => {
    const h = hash(slug);
    const kinds: Kind[] = [KINDS[h % 7], KINDS[(h >>> 3) % 7], KINDS[(h >>> 6) % 7]];
    const uniq = [...new Set(kinds)];
    if (!uniq.includes("pearl") && !uniq.includes("petal")) uniq.push(h % 2 ? "pearl" : "petal");
    return uniq.map((kind, ki) => ({
      kind,
      items: Array.from({ length: 5 }, (_, i) => {
        const r = hash(`${slug}-${kind}-${i}`);
        return {
          x: ((r % 1000) / 1000 - 0.5) * 2,
          y0: ((r >>> 5) % 1000) / 1000,
          z: -1.6 + (((r >>> 9) % 1000) / 1000) * 2.6,
          speed: 0.35 + (((r >>> 13) % 100) / 100) * 0.45,
          size: 0.2 + (((r >>> 17) % 100) / 100) * 0.24,
          spin: 0.6 + (((r >>> 21) % 100) / 100) * 1.4,
          phase: ((r >>> 25) % 100) / 15,
          color: new THREE.Color(colors[(i + ki) % colors.length] ?? "#d9b27c"),
        };
      }),
    }));
  }, [slug, colors]);

  useEffect(() => {
    if (!parts) return;
    plan.forEach(({ kind, items }) => {
      const m = refs.current[kind];
      if (m && TINTED.includes(kind)) items.forEach((it, i) => m.setColorAt(i, it.color));
      if (m?.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }, [parts, plan]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, dt) => {
    // Qualité adaptative : 12 images de chauffe (compilation des shaders), puis 24 mesurées.
    const f = frames.current;
    if (!f.done) {
      f.n++;
      if (f.n > 30) {
        f.sum += dt;
        if (f.n >= 70) {
          f.done = true;
          if (f.sum / 40 > 1 / 40) onLost();
        }
      }
    }
    const t = clock.elapsedTime;
    const halfW = viewport.width / 2;
    const h = viewport.height;
    plan.forEach(({ kind, items }) => {
      const m = refs.current[kind];
      if (!m) return;
      items.forEach((it, i) => {
        const y = (((it.y0 - t * it.speed * 0.12) % 1) + 1) % 1;
        dummy.position.set(
          it.x * halfW * 0.95 + Math.sin(t * 0.6 + it.phase) * 0.25,
          (y - 0.5) * (h + 1.4),
          it.z,
        );
        dummy.rotation.set(
          t * it.spin * 0.7 + it.phase,
          t * it.spin,
          Math.sin(t * 0.4 + it.phase) * 0.6,
        );
        dummy.scale.setScalar(it.size);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  });

  if (!parts) return null;
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 6]} intensity={2.2} />
      {plan.map(({ kind, items }) =>
        parts[kind] ? (
          <instancedMesh
            key={kind}
            ref={(el) => {
              refs.current[kind] = el;
            }}
            args={[parts[kind].geometry, parts[kind].material, items.length]}
            frustumCulled={false}
          />
        ) : null,
      )}
    </>
  );
}

export default function Ornaments3D({
  slug,
  colors,
  onLost,
}: {
  slug: string;
  colors: string[];
  onLost: () => void;
}) {
  return (
    <div className="inv-ornaments" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <Rain slug={slug} colors={colors} onLost={onLost} />
      </Canvas>
    </div>
  );
}
