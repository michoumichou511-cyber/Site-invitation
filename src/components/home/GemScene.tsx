"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  AdaptiveQuality,
  maxDpr,
  useParts,
  brushedTexture,
} from "../../invitation/openers/three-kit";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const GOLD = "#e6c27a";
const BLUE = "#6aa8d8";
const ROSE = "#ee9fb6";
/** Pièces de public/models/gem.glb (scripts/decor_blender.py). */
const NAMES = [
  "gem_star",
  "gem_inlay",
  "gem_ring1",
  "gem_ring2",
  "gem_ring3",
  "gem_pearl",
  "gem_stone",
];

/** Objet central + anneaux + perles, qui suivent la souris et le défilement. */
function Cluster({
  pointer,
  scroll,
}: {
  pointer: React.RefObject<[number, number]>;
  scroll: React.RefObject<number>;
}) {
  const root = useRef<THREE.Group>(null);
  const star = useRef<THREE.Group>(null);
  const parts = useParts("/models/gem.glb", NAMES);
  const rings = useRef<THREE.Group>(null);
  const pearls = useRef<THREE.Group>(null);
  const pearlData = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r = 2.2 + (i % 3) * 0.45;
        return {
          x: Math.cos(a) * r,
          y: Math.sin(a) * r * 0.62,
          z: ((i % 5) - 2) * 0.35,
          s: 0.07 + (i % 4) * 0.035,
          c: i % 3 === 0 ? ROSE : i % 3 === 1 ? BLUE : GOLD,
        };
      }),
    [],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const [px, py] = pointer.current;
    const sc = scroll.current;
    if (root.current) {
      root.current.rotation.y +=
        (px * 0.5 + sc * 1.6 - root.current.rotation.y) * Math.min(1, dt * 3);
      root.current.rotation.x += (-py * 0.3 - root.current.rotation.x) * Math.min(1, dt * 3);
      root.current.position.y = Math.sin(t * 0.8) * 0.12;
    }
    if (star.current) star.current.rotation.z = t * 0.25;
    if (rings.current) {
      rings.current.children.forEach((m, i) => {
        m.rotation.x = t * (0.3 + i * 0.12) + i;
        m.rotation.y = t * (0.2 - i * 0.07);
      });
    }
    if (pearls.current) pearls.current.rotation.z = -t * 0.08;
  });

  if (!parts) return null;
  const metal = (color: string, rough = 0.2) => (
    <meshStandardMaterial
      color={color}
      metalness={1}
      roughness={rough * 1.7}
      roughnessMap={brushedTexture()}
      envMapIntensity={1.6}
    />
  );
  return (
    <group ref={root}>
      <group ref={star}>
        <mesh geometry={parts.gem_star}>{metal(GOLD)}</mesh>
        <mesh geometry={parts.gem_inlay}>{metal(ROSE, 0.24)}</mesh>
      </group>
      <group ref={rings}>
        <mesh geometry={parts.gem_ring1}>{metal(GOLD, 0.18)}</mesh>
        <mesh geometry={parts.gem_ring2}>{metal(BLUE, 0.2)}</mesh>
        <mesh geometry={parts.gem_ring3}>{metal(GOLD, 0.24)}</mesh>
      </group>
      <group ref={pearls}>
        {pearlData.map((p, i) => (
          // une perle nacrée et une pierre taillée en alternance
          <mesh
            key={i}
            geometry={i % 2 ? parts.gem_stone : parts.gem_pearl}
            position={[p.x, p.y, p.z]}
            rotation={[i, i * 0.7, 0]}
            scale={p.s * (i % 2 ? 1.4 : 1)}
          >
            <meshPhysicalMaterial
              color={p.c}
              metalness={i % 2 ? 0.9 : 0.25}
              roughness={i % 2 ? 0.06 : 0.14}
              clearcoat={1}
              envMapIntensity={1.8}
              flatShading={i % 2 === 1}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Scène 3D légère : bijoux modélisés avec Blender (≈ 370 Ko), chargée à la demande. */
export default function GemScene({
  pointer,
  scroll,
  active,
}: {
  pointer: React.RefObject<[number, number]>;
  scroll: React.RefObject<number>;
  active: boolean;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 8.2], fov: 42 }}
      dpr={[1, maxDpr()]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-4, -2, 3]} intensity={18} color="#e8a0b4" />
      <pointLight position={[4, 2, -2]} intensity={14} color="#4f8dbb" />
      <AdaptiveQuality max={maxDpr()} />
      <Cluster pointer={pointer} scroll={scroll} />
    </Canvas>
  );
}
