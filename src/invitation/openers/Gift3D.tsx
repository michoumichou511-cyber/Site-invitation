"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { cssColor, ease, inOut, scriptFont, textTexture, useGuard, useParts } from "./three-kit";

/**
 * Cadeau 3D (ouverture « Cadeau »), modélisé avec Sculta (scripts/gift.sculta → gift.glb) : le
 * couvercle saute avec son nœud, des ballons brillants montent, des confettis jaillissent et la
 * carte surgit. Repli CSS si la fluidité passe sous 45 i/s (onLost).
 */
type Props = { open: boolean; cardText: string; onReady: () => void; onLost: () => void };
const BALLOONS = ["#DB7456", "#045588", "#A8C7DE", "#F2B8A8", "#4F8DBB"];
const NAMES = ["gift_body", "gift_lid", "gift_rib", "gift_bow", "balloon"];

function Scene({ open, cardText, onReady, onLost }: Props) {
  const parts = useParts("/models/gift.glb", NAMES);
  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const card = useRef<THREE.Mesh>(null);
  const balloons = useRef<(THREE.Mesh | null)[]>([]);
  const conf = useRef<THREE.Points>(null);
  const openedAt = useRef<number | null>(null);
  useGuard(Boolean(parts), onReady, onLost);

  const look = useMemo(() => {
    if (typeof document === "undefined") return null;
    return {
      body: new THREE.Color(cssColor("--inv-action", "#045588")),
      lid: new THREE.Color(cssColor("--inv-accent", "#DB7456")),
      rib: new THREE.Color(cssColor("--inv-gold", "#f2c46b")),
      card: textTexture(cardText, null, cssColor("--inv-bright", "#2b140a"), scriptFont()),
    };
  }, [cardText]);

  const confData = useMemo(() => {
    const n = 90;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963;
      vel[i * 3] = Math.cos(a) * (0.6 + ((i * 31) % 100) / 60);
      vel[i * 3 + 1] = 1.6 + ((i * 47) % 100) / 40;
      vel[i * 3 + 2] = Math.sin(a) * 0.9;
      new THREE.Color(BALLOONS[i % 5]).toArray(col, i * 3);
    }
    return { n, pos, col, vel };
  }, []);

  useFrame(({ clock }) => {
    if (openedAt.current === null && open) openedAt.current = performance.now();
    const s = openedAt.current === null ? -1 : (performance.now() - openedAt.current) / 1000;
    const t = clock.elapsedTime;
    if (root.current) {
      root.current.rotation.y = Math.sin(t * 0.8) * 0.35 * (1 - ease(s / 0.6));
      root.current.rotation.x = 0.18;
      root.current.position.y = -0.2 + Math.sin(t * 1.3) * 0.05 * (1 - ease(s / 0.5));
    }
    if (lid.current) {
      const shake = s > 0 && s < 0.45 ? Math.sin(s * 70) * 0.05 * (1 - s / 0.45) : 0;
      const jump = inOut((s - 0.4) / 0.9);
      lid.current.position.set(jump * 0.6, jump * 3.4 + ease((s - 1.3) / 1.0) * 3, jump * 0.9);
      lid.current.rotation.set(jump * 0.5, jump * 0.4, shake + jump * 0.9);
    }
    if (card.current) {
      const up = inOut((s - 0.9) / 0.8);
      card.current.position.set(0, -0.3 + up * 2.1, 0.5 + up * 0.5);
      card.current.scale.setScalar(0.2 + up * 0.8);
      (card.current.material as THREE.MeshBasicMaterial).opacity = up;
    }
    balloons.current.forEach((b, i) => {
      if (!b) return;
      const k = ease((s - 0.55 - i * 0.12) / 2.2);
      b.position.set(
        (i - 2) * 0.85 + Math.sin(t * 1.2 + i) * 0.15,
        -0.2 + k * 5.6,
        -0.5 + (i % 2) * 0.6,
      );
      b.scale.setScalar(0.1 + k * 0.62);
    });
    const c = conf.current;
    if (c) {
      const a = c.geometry.attributes.position as THREE.BufferAttribute;
      const l = Math.max(0, s - 0.45);
      for (let i = 0; i < confData.n; i++) {
        a.setXYZ(
          i,
          confData.vel[i * 3] * l,
          0.2 + confData.vel[i * 3 + 1] * l - l * l * 1.9,
          0.3 + confData.vel[i * 3 + 2] * l,
        );
      }
      a.needsUpdate = true;
      (c.material as THREE.PointsMaterial).opacity = s < 0.45 ? 0 : Math.max(0, 1 - l / 2.2);
    }
  });

  if (!parts || !look) return null;
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 6]} intensity={1.8} />
      <group ref={root}>
        <mesh geometry={parts.gift_body}>
          <meshStandardMaterial color={look.body} roughness={0.45} envMapIntensity={0.6} />
        </mesh>
        <mesh geometry={parts.gift_rib}>
          <meshStandardMaterial
            color={look.rib}
            roughness={0.28}
            metalness={0.55}
            envMapIntensity={0.9}
          />
        </mesh>
        <group ref={lid}>
          <mesh geometry={parts.gift_lid}>
            <meshStandardMaterial color={look.lid} roughness={0.4} envMapIntensity={0.6} />
          </mesh>
          <mesh geometry={parts.gift_bow}>
            <meshStandardMaterial
              color={look.rib}
              roughness={0.28}
              metalness={0.55}
              envMapIntensity={0.9}
            />
          </mesh>
        </group>
        <mesh ref={card} position={[0, -0.3, 0.5]}>
          <planeGeometry args={[3.2, 1.6]} />
          <meshBasicMaterial map={look.card} transparent opacity={0} />
        </mesh>
        {BALLOONS.map((c, i) => (
          <mesh
            key={c}
            ref={(el) => {
              balloons.current[i] = el;
            }}
            geometry={parts.balloon}
            position={[0, -0.2, 0]}
            scale={0.1}
          >
            <meshStandardMaterial
              color={c}
              roughness={0.15}
              metalness={0.1}
              envMapIntensity={1.1}
            />
          </mesh>
        ))}
        <points ref={conf} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[confData.pos, 3]} />
            <bufferAttribute attach="attributes-color" args={[confData.col, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.14} vertexColors transparent opacity={0} depthWrite={false} />
        </points>
      </group>
    </>
  );
}

export default function Gift3D(props: Props) {
  return (
    <div className="env3d-canvas gift3d-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [0, 0.8, 9.5], fov: 34 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
