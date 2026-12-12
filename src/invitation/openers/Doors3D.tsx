"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { cssColor, ease, scriptFont, textTexture, useGuard, useParts } from "./three-kit";

/**
 * Porte de la Casbah en 3D (ouverture « Portes »), modélisée avec Sculta (scripts/doors.sculta →
 * doors.glb) : deux battants à panneaux, clous et heurtoirs en laiton qui pivotent sur leurs
 * gonds, révélant une lumière chaude et les prénoms. Repli CSS sous 45 i/s (onLost).
 */
type Props = { open: boolean; cardText: string; onReady: () => void; onLost: () => void };
const NAMES = [
  "door_l",
  "door_r",
  "panels_l",
  "panels_r",
  "studs_l",
  "studs_r",
  "knocker_l",
  "knocker_r",
];

function lightTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, "rgba(255,214,150,1)");
  g.addColorStop(0.5, "rgba(240,170,90,0.6)");
  g.addColorStop(1, "rgba(255,160,60,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function Scene({ open, cardText, onReady, onLost }: Props) {
  const parts = useParts("/models/doors.glb", NAMES);
  const { pointer } = useThree();
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const openedAt = useRef<number | null>(null);
  useGuard(Boolean(parts), onReady, onLost);

  const look = useMemo(() => {
    if (typeof document === "undefined") return null;
    return {
      wood: new THREE.Color(cssColor("--inv-dark", "#5b3a22")),
      text: textTexture(
        cardText,
        null,
        cssColor("--inv-bright", "#4a1f0e"),
        scriptFont(),
        1024,
        512,
      ),
      light: lightTexture(),
    };
  }, [cardText]);

  useFrame(({ clock }) => {
    if (openedAt.current === null && open) openedAt.current = performance.now();
    const s = openedAt.current === null ? -1 : (performance.now() - openedAt.current) / 1000;
    const t = clock.elapsedTime;
    const swing = ease((s - 0.1) / 1.3) * Math.PI * 0.52;
    if (left.current) left.current.rotation.y = swing;
    if (right.current) right.current.rotation.y = -swing;
    if (root.current) {
      root.current.rotation.y = (pointer.x * 0.12 + Math.sin(t * 0.6) * 0.04) * (1 - ease(s / 0.8));
      root.current.rotation.x = -pointer.y * 0.05;
    }
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.3 + ease(s / 1.2) * 0.5;
      glow.current.scale.setScalar(1 + ease(s / 1.5) * 1.4);
    }
  });

  if (!parts || !look) return null;
  const leaf = (side: "l" | "r") => {
    const hinge = side === "l" ? -1.5 : 1.5;
    const shift = -hinge;
    const g = (k: string) => parts[k].clone().translate(shift, 0, 0);
    return (
      <group ref={side === "l" ? left : right} position={[hinge, 0, 0]}>
        <mesh geometry={g(`door_${side}`)}>
          <meshStandardMaterial color={look.wood} roughness={0.62} envMapIntensity={0.5} />
        </mesh>
        <mesh geometry={g(`panels_${side}`)}>
          <meshStandardMaterial
            color={look.wood.clone().multiplyScalar(0.7)}
            roughness={0.5}
            envMapIntensity={0.4}
          />
        </mesh>
        <mesh geometry={g(`studs_${side}`)}>
          <meshStandardMaterial
            color="#f2c75a"
            metalness={0.95}
            roughness={0.25}
            envMapIntensity={1.2}
          />
        </mesh>
        <mesh geometry={g(`knocker_${side}`)}>
          <meshStandardMaterial
            color="#f2c75a"
            metalness={0.95}
            roughness={0.22}
            envMapIntensity={1.2}
          />
        </mesh>
      </group>
    );
  };
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[2, 4, 7]} intensity={1.5} />
      <pointLight position={[0, 0.6, 0.6]} intensity={2} color="#ffd9a0" distance={6} />
      <group ref={root} position={[0, -0.45, 0]}>
        <mesh ref={glow} position={[0, 0.6, -0.8]}>
          <planeGeometry args={[4.2, 5.2]} />
          <meshBasicMaterial map={look.light} transparent opacity={0.35} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.6, -0.6]}>
          <planeGeometry args={[3, 1.5]} />
          <meshBasicMaterial map={look.text} transparent />
        </mesh>
        {leaf("l")}
        {leaf("r")}
      </group>
    </>
  );
}

export default function Doors3D(props: Props) {
  return (
    <div className="env3d-canvas doors3d-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 9.4], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
