"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { cssColor, ease, inOut, scriptFont, textTexture, useGuard, useParts } from "./three-kit";

/**
 * Quatre ouvertures 3D modélisées avec Sculta : livre (book.sculta), disque (disc.sculta),
 * lanterne (lantern.sculta) et nuages avec mobile de berceau (cloud.sculta). Repli CSS sous
 * 40 i/s (onLost). Le bouton de l'ouverture reste dans le DOM : accessibilité et clic.
 */
export type StageKind = "book" | "disc" | "lantern" | "cloud";
type Props = {
  kind: StageKind;
  open: boolean;
  cardText: string;
  art?: string;
  onReady: () => void;
  onLost: () => void;
};
type SceneProps = Omit<Props, "kind">;

const useOpenTime = (open: boolean) => {
  const at = useRef<number | null>(null);
  return () => {
    if (at.current === null && open) at.current = performance.now();
    return at.current === null ? -1 : (performance.now() - at.current) / 1000;
  };
};

function Book({ open, cardText, art, onReady, onLost }: SceneProps) {
  const parts = useParts("/models/book.glb", [
    "book_back",
    "book_pages",
    "book_spine",
    "book_front",
    "book_gold",
  ]);
  const { pointer } = useThree();
  const root = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Group>(null);
  const time = useOpenTime(open);
  useGuard(Boolean(parts), onReady, onLost);
  const look = useMemo(() => {
    if (typeof document === "undefined") return null;
    const font = scriptFont();
    const gold = cssColor("--inv-gold", "#e0b95a");
    return {
      cover: new THREE.Color(cssColor("--inv-dark", "#0f4a39")),
      paper: new THREE.Color(cssColor("--inv-paper", "#f6efe0")),
      gold: new THREE.Color(gold),
      names: textTexture(cardText, null, gold, font, 1024, 512),
      page: textTexture(cardText, null, cssColor("--inv-ink", "#2b140a"), font, 1024, 512),
      frame: new THREE.TextureLoader().load(
        `/themes/${art ?? "livre-emeraude"}/cadre-or.webp`,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
        },
      ),
    };
  }, [cardText, art]);

  useFrame(({ clock }) => {
    const s = time();
    const t = clock.elapsedTime;
    if (cover.current) cover.current.rotation.y = -ease(s / 1.5) * Math.PI * 0.9;
    if (root.current) {
      const calm = 1 - ease(s / 1);
      root.current.rotation.y =
        -0.45 + (Math.sin(t * 0.7) * 0.08 + pointer.x * 0.3) * calm + ease(s / 1.5) * 0.45;
      root.current.rotation.x = 0.1 - pointer.y * 0.1 * calm;
      root.current.position.x = ease(s / 1.5) * 1.0;
      root.current.scale.setScalar(1 + ease((s - 0.8) / 1.2) * 0.22);
    }
  });
  if (!parts || !look) return null;
  const hinge = 1.1;
  const m = (c: THREE.Color, r = 0.55) => (
    <meshStandardMaterial color={c} roughness={r} envMapIntensity={0.5} />
  );
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 7]} intensity={1.6} />
      <group ref={root} scale={0.92}>
        <mesh geometry={parts.book_back}>{m(look.cover)}</mesh>
        <mesh geometry={parts.book_spine}>{m(look.cover.clone().multiplyScalar(0.8))}</mesh>
        <mesh geometry={parts.book_pages}>{m(look.paper, 0.85)}</mesh>
        <mesh position={[0.02, 0, 0.1955]}>
          <planeGeometry args={[1.9, 2.7]} />
          <meshBasicMaterial map={look.page} transparent />
        </mesh>
        <group ref={cover} position={[-hinge, 0, 0]}>
          <mesh geometry={parts.book_front.clone().translate(hinge, 0, 0)}>{m(look.cover)}</mesh>
          <mesh geometry={parts.book_gold.clone().translate(hinge, 0, 0)}>
            <meshStandardMaterial
              color={look.gold}
              metalness={0.95}
              roughness={0.22}
              envMapIntensity={1.2}
            />
          </mesh>
          <mesh position={[hinge, 0, 0.3412]}>
            <planeGeometry args={[1.9, 2.53]} />
            <meshBasicMaterial map={look.frame} transparent alphaTest={0.02} />
          </mesh>
          <mesh position={[hinge, 0, 0.3425]}>
            <planeGeometry args={[1.6, 0.8]} />
            <meshBasicMaterial map={look.names} transparent />
          </mesh>
        </group>
      </group>
    </>
  );
}

function Disc({ open, onReady, onLost }: SceneProps) {
  const parts = useParts("/models/disc.glb", ["disc_vinyl", "disc_label", "disc_pin"]);
  const { pointer } = useThree();
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const l1 = useRef<THREE.PointLight>(null);
  const l2 = useRef<THREE.PointLight>(null);
  const time = useOpenTime(open);
  useGuard(Boolean(parts), onReady, onLost);
  const label = useMemo(
    () =>
      typeof document === "undefined" ? null : new THREE.Color(cssColor("--inv-accent", "#e9a3c1")),
    [],
  );

  useFrame(({ clock }, dt) => {
    const s = time();
    const t = clock.elapsedTime;
    const speed = 1.1 + ease(s / 0.9) * 13;
    if (spin.current) spin.current.rotation.z -= dt * speed;
    if (root.current) {
      const up = inOut((s - 0.2) / 1.1);
      root.current.rotation.x = -1.0 + up * 0.95 + pointer.y * -0.15;
      root.current.rotation.y = pointer.x * 0.25 + Math.sin(t * 0.6) * 0.06;
      root.current.position.y = up * 0.4;
      root.current.scale.setScalar(1 + up * 0.55);
    }
    if (l1.current) l1.current.position.set(Math.cos(t * 1.5) * 3, 1.5, 2 + Math.sin(t * 1.5) * 2);
    if (l2.current)
      l2.current.position.set(Math.cos(t * 1.5 + 3) * 3, -1, 2 + Math.sin(t * 1.5 + 3) * 2);
  });
  if (!parts || !label) return null;
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 4, 6]} intensity={1.6} />
      <pointLight ref={l1} intensity={14} color="#ff8fcf" distance={9} />
      <pointLight ref={l2} intensity={14} color="#8fb4ff" distance={9} />
      <group ref={root}>
        <group ref={spin}>
          <mesh geometry={parts.disc_vinyl}>
            <meshStandardMaterial
              color="#080809"
              metalness={0.55}
              roughness={0.2}
              envMapIntensity={1.1}
            />
          </mesh>
          <mesh geometry={parts.disc_label}>
            <meshStandardMaterial color={label} roughness={0.5} envMapIntensity={0.5} />
          </mesh>
          <mesh geometry={parts.disc_pin}>
            <meshStandardMaterial color="#dddddf" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </>
  );
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, "rgba(255,220,150,1)");
  g.addColorStop(0.4, "rgba(255,170,70,0.45)");
  g.addColorStop(1, "rgba(255,140,40,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function Lantern({ open, onReady, onLost }: SceneProps) {
  const parts = useParts("/models/lantern.glb", ["lantern_glass", "lantern_frame"]);
  const swing = useRef<THREE.Group>(null);
  const glass = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.Mesh>(null);
  const time = useOpenTime(open);
  useGuard(Boolean(parts), onReady, onLost);
  const tex = useMemo(() => (typeof document === "undefined" ? null : glowTexture()), []);

  useFrame(({ clock }) => {
    const s = time();
    const t = clock.elapsedTime;
    if (swing.current)
      swing.current.rotation.z = Math.sin(t * 1.25) * 0.13 * (1 - ease(s / 1.4) * 0.7);
    const lit = ease(s / 0.7);
    if (glass.current) glass.current.emissiveIntensity = 0.8 + lit * 2 + Math.sin(t * 9) * 0.08;
    if (light.current) light.current.intensity = 2 + lit * 14;
    if (glow.current) {
      glow.current.scale.setScalar(2.6 + ease((s - 0.3) / 1.4) * 14);
      (glow.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + lit * 0.45;
    }
  });
  if (!parts || !tex) return null;
  return (
    <>
      <ambientLight intensity={0.18} />
      <directionalLight position={[2, 3, 6]} intensity={0.8} />
      <pointLight ref={light} position={[0, -1, 1.5]} intensity={2} color="#ffb85c" distance={12} />
      <mesh ref={glow} position={[0, -0.9, -1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={tex}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group position={[0, 3.2, 0]} scale={0.78}>
        <group ref={swing}>
          <group position={[0, -4.2, 0]}>
            <mesh geometry={parts.lantern_glass}>
              <meshStandardMaterial
                ref={glass}
                color="#ffb84d"
                roughness={0.3}
                emissive="#ff9a2e"
                emissiveIntensity={0.8}
              />
            </mesh>
            <mesh geometry={parts.lantern_frame}>
              <meshStandardMaterial
                color="#f2c75a"
                metalness={0.95}
                roughness={0.25}
                envMapIntensity={1.3}
              />
            </mesh>
          </group>
        </group>
      </group>
    </>
  );
}

function Cloud({ open, onReady, onLost }: SceneProps) {
  const parts = useParts("/models/cloud.glb", [
    "cloud_a",
    "mobile_rod",
    "mobile_star",
    "mobile_moon",
  ]);
  const { pointer } = useThree();
  const mobile = useRef<THREE.Group>(null);
  const cl = useRef<THREE.Mesh>(null);
  const cr = useRef<THREE.Mesh>(null);
  const hang = useRef<(THREE.Group | null)[]>([]);
  const time = useOpenTime(open);
  useGuard(Boolean(parts), onReady, onLost);

  useFrame(({ clock }) => {
    const s = time();
    const t = clock.elapsedTime;
    if (mobile.current) mobile.current.rotation.y = Math.sin(t * 0.7) * 0.6 + pointer.x * 0.4;
    hang.current.forEach(
      (g, i) => g && (g.rotation.y = -Math.sin(t * 0.7) * 0.6 + t * (0.4 + i * 0.15)),
    );
    const o = ease(s / 1.5);
    if (cl.current) cl.current.position.set(-1.6 - o * 5.5, -2.1 + o * 0.6, 1.2);
    if (cr.current) cr.current.position.set(0.5 + o * 5.5, -2.5 + o * 0.4, 1.6);
  });
  if (!parts) return null;
  const h = (
    i: number,
    x: number,
    y: number,
    k: number,
    geo: THREE.BufferGeometry,
    col: string,
  ) => (
    <group
      key={i}
      ref={(el) => {
        hang.current[i] = el;
      }}
      position={[x, y, 0]}
      scale={k}
    >
      <mesh geometry={geo}>
        <meshStandardMaterial color={col} metalness={0.6} roughness={0.3} envMapIntensity={1} />
      </mesh>
    </group>
  );
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[2, 4, 6]} intensity={1.7} />
      <group position={[0, 2.5, 0]} scale={0.8}>
        <group ref={mobile}>
          <group position={[0, -4.4, 0]}>
            <mesh geometry={parts.mobile_rod}>
              <meshStandardMaterial
                color="#f2c75a"
                metalness={0.9}
                roughness={0.3}
                envMapIntensity={1.2}
              />
            </mesh>
            {h(0, -1.3, 1.55, 0.38, parts.mobile_star, "#ffe08a")}
            {h(1, 0, 0.8, 0.5, parts.mobile_moon, "#fff1c9")}
            {h(2, 1.3, 1.9, 0.3, parts.mobile_star, "#ffd0e6")}
          </group>
        </group>
      </group>
      <mesh ref={cl} geometry={parts.cloud_a} scale={1.15}>
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </mesh>
      <mesh ref={cr} geometry={parts.cloud_a} scale={[-1.0, 1.0, 1.0]}>
        <meshStandardMaterial color="#f4f8ff" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

export default function Stage3D({ kind, ...p }: Props) {
  const cam =
    kind === "book"
      ? { position: [0, 0, 9.6] as const, fov: 34 }
      : kind === "disc"
        ? { position: [0, 0, 8.5] as const, fov: 34 }
        : kind === "lantern"
          ? { position: [0, 0.2, 9.5] as const, fov: 36 }
          : { position: [0, 0.5, 9.5] as const, fov: 38 };
  return (
    <div className={`s3d-canvas s3d-${kind}`} aria-hidden="true">
      <Canvas
        dpr={[1, 1.4]}
        camera={{ position: [...cam.position], fov: cam.fov }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        {kind === "book" && <Book {...p} />}
        {kind === "disc" && <Disc {...p} />}
        {kind === "lantern" && <Lantern {...p} />}
        {kind === "cloud" && <Cloud {...p} />}
      </Canvas>
    </div>
  );
}
