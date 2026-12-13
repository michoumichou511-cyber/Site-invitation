"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { AdaptiveQuality, maxDpr } from "../../invitation/openers/three-kit";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Étoile à huit branches (khatam) : deux carrés tournés de 45°, extrudés avec biseau. */
function starShape() {
  const s = new THREE.Shape();
  const pts = 16;
  for (let i = 0; i < pts; i++) {
    const r = i % 2 === 0 ? 1.25 : 0.78;
    const a = (i / pts) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

const GOLD = "#d7c099";
const BLUE = "#4f8dbb";
const ROSE = "#e8a0b4";

/** Objet central + anneaux + perles, qui suivent la souris et le défilement. */
function Cluster({
  pointer,
  scroll,
}: {
  pointer: React.RefObject<[number, number]>;
  scroll: React.RefObject<number>;
}) {
  const root = useRef<THREE.Group>(null);
  const star = useRef<THREE.Mesh>(null);
  const rings = useRef<THREE.Group>(null);
  const pearls = useRef<THREE.Group>(null);
  const geo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(starShape(), {
        depth: 0.35,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 5,
      }).translate(0, 0, -0.17),
    [],
  );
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

  return (
    <group ref={root}>
      <mesh ref={star} geometry={geo}>
        <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
      </mesh>
      <group ref={rings}>
        {[1.75, 2.05, 2.35].map((r, i) => (
          <mesh key={r}>
            <torusGeometry args={[r, 0.022 + i * 0.006, 12, 120]} />
            <meshStandardMaterial color={i === 1 ? BLUE : GOLD} metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <group ref={pearls}>
        {pearlData.map((p, i) => (
          <mesh key={i} position={[p.x, p.y, p.z]}>
            <sphereGeometry args={[p.s, 20, 20]} />
            <meshStandardMaterial color={p.c} metalness={0.5} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Scène 3D légère, 100 % procédurale (aucun modèle téléchargé). Chargée à la demande. */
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
      camera={{ position: [0, 0, 6.2], fov: 42 }}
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
