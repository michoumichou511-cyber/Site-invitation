"use client";

/* eslint-disable react-hooks/immutability -- scène three.js : objets mutés hors de React */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { AdaptiveQuality, bake, maxDpr, useGuard } from "../../invitation/openers/three-kit";

/**
 * iPhone réaliste modélisé avec Sculta (scripts/iphone.sculta → public/models/iphone.glb), piloté
 * par le défilement : face inclinée, tranche, dos avec triple caméra, retour de face, puis couché.
 * Titane sombre, verre à vernis, éclairage de studio (bandes blanche, violette et chaude
 * réfléchies sur le métal). Le défilement est amorti à chaque image : aucun à-coup.
 */
type Key = { p: number; x: number; y: number; rx: number; ry: number; rz: number; s: number };
const KEYS: Key[] = [
  { p: 0.0, x: 1.35, y: 0.0, rx: 0.12, ry: -0.5, rz: -0.05, s: 1.0 },
  { p: 0.13, x: 1.2, y: 0.05, rx: 0.08, ry: -0.35, rz: 0.0, s: 1.06 },
  { p: 0.3, x: 1.1, y: 0.0, rx: 0.06, ry: -0.2, rz: 0.0, s: 1.08 },
  { p: 0.42, x: 0.3, y: 0.0, rx: 0.05, ry: -1.5708, rz: 0.0, s: 1.02 },
  { p: 0.56, x: 0.2, y: 0.0, rx: 0.28, ry: -3.35, rz: 0.12, s: 1.18 },
  { p: 0.7, x: -0.6, y: 0.0, rx: 0.12, ry: -4.5, rz: 0.05, s: 1.08 },
  { p: 0.82, x: 1.25, y: 0.0, rx: 0.1, ry: -6.65, rz: 0.0, s: 1.08 },
  { p: 1.0, x: 0.75, y: -0.05, rx: 0.0, ry: -6.2832, rz: -1.5708, s: 1.12 },
];
const NAMES = [
  "iph_frame",
  "iph_front",
  "iph_back",
  "iph_island",
  "iph_plate",
  "iph_ring",
  "iph_lens",
  "iph_flash",
  "iph_keys",
  "iph_mark",
];

const smooth = (t: number) => t * t * (3 - 2 * t);
function sample(p: number): Key {
  const c = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < KEYS.length - 2 && c > KEYS[i + 1].p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (c - a.p) / (b.p - a.p))));
  const l = (k: keyof Key) => a[k] + (b[k] - a[k]) * t;
  return { p: c, x: l("x"), y: l("y"), rx: l("rx"), ry: l("ry"), rz: l("rz"), s: l("s") };
}

/** Environnement de studio : bandes lumineuses (blanche, violette, chaude) sur fond sombre. */
function studio(gl: THREE.WebGLRenderer, hdr?: THREE.Texture) {
  const sc = new THREE.Scene();
  if (hdr) {
    // Vrai HDRI de studio (Poly Haven, CC0) : reflets d'un studio photo sur le titane et le verre.
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    sc.background = hdr;
    sc.backgroundIntensity = 0.7;
  } else sc.background = new THREE.Color("#050510");
  const strip = (w: number, h: number, color: string, k: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  strip(14, 1.6, "#ffffff", 9, [0, 8, 3]);
  strip(1.4, 12, "#8a63ff", 8, [-8, 0, 2]);
  strip(1.6, 12, "#ffb27a", 5, [8, 1, -2]);
  strip(9, 1.2, "#cfd8ff", 4, [0, -7, 4]);
  strip(10, 6, "#ffffff", 1.4, [0, 2, -9]);
  const pm = new THREE.PMREMGenerator(gl);
  const tex = pm.fromScene(sc, 0.02).texture;
  pm.dispose();
  return tex;
}

function Rig({
  progress,
  screens,
  rtl,
  narrow,
  onReady,
  onLost,
}: {
  progress: React.RefObject<number>;
  screens: string[];
  rtl: boolean;
  narrow: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const { gl, scene } = useThree();
  const root = useRef<THREE.Group>(null);
  const [p, setP] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  // Le HDRI (et son recalcul de reflets) est chargé avant de mesurer la fluidité.
  const [envReady, setEnvReady] = useState(false);
  const smoothP = useRef(0);
  const planes = useRef<(THREE.Mesh | null)[]>([]);
  const alpha = useMemo(() => {
    const m = document.createElement("canvas");
    m.width = 128;
    m.height = 270;
    const g = m.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, 128, 270);
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(0, 0, 128, 270, 20);
    g.fill();
    return new THREE.CanvasTexture(m);
  }, []);
  const maps = useMemo(() => {
    const l = new THREE.TextureLoader();
    return screens.map((u) =>
      l.load(u, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = gl.capabilities.getMaxAnisotropy();
      }),
    );
  }, [screens, gl]);
  useEffect(() => {
    let env = studio(gl);
    scene.environment = env;
    let dead = false;
    // Le HDRI se charge en arrière-plan : l'environnement procédural sert d'ici là.
    new RGBELoader().load(
      "/hdr/studio.hdr",
      (hdr) => {
        if (dead) return;
        const next = studio(gl, hdr);
        scene.environment = next;
        env.dispose();
        env = next;
        hdr.dispose();
        setEnvReady(true);
      },
      undefined,
      () => !dead && setEnvReady(true),
    );
    new GLTFLoader().load("/models/iphone.glb", (gltf) => {
      if (dead) return;
      const out: Record<string, THREE.BufferGeometry> = {};
      for (const k of NAMES) {
        const n = gltf.scene.getObjectByName(k);
        const m =
          n &&
          ((n as THREE.Mesh).isMesh
            ? (n as THREE.Mesh)
            : (n.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined));
        if (m) out[k] = bake(m);
      }
      setP(out);
    });
    return () => {
      dead = true;
      env.dispose();
    };
  }, [gl, scene]);

  useGuard(Boolean(p) && envReady, onReady, onLost);

  useFrame((_, dt) => {
    smoothP.current += (progress.current - smoothP.current) * (1 - Math.exp(-dt * 7));
    const k = sample(smoothP.current);
    const dir = rtl ? -1 : 1;
    const r = root.current;
    if (r) {
      r.position.set(
        k.x * dir * (narrow ? 0.18 : 1),
        k.y + (narrow ? 0.55 + 0.5 * Math.max(0, 1 - smoothP.current / 0.13) : 0),
        0,
      );
      r.rotation.set(k.rx, k.ry * dir, k.rz * dir, "XYZ");
      r.scale.setScalar(k.s * (narrow ? 0.78 : 1));
    }
    const idx =
      smoothP.current < 0.34 ? 0 : smoothP.current < 0.58 ? 1 : smoothP.current < 0.8 ? 2 : 3;
    planes.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity += ((i === idx ? 1 : 0) - mat.opacity) * (1 - Math.exp(-dt * 9));
    });
  });

  if (!p) return null;
  const titanium = (
    <meshStandardMaterial color="#34343b" metalness={1} roughness={0.3} envMapIntensity={1.7} />
  );
  const glass = (
    <meshPhysicalMaterial
      color="#07070b"
      metalness={0.15}
      roughness={0.14}
      clearcoat={1}
      clearcoatRoughness={0.04}
      envMapIntensity={1.8}
    />
  );
  return (
    <>
      <ambientLight intensity={0.12} />
      <directionalLight position={[3, 5, 6]} intensity={1.1} />
      <group ref={root}>
        <mesh geometry={p.iph_frame}>{titanium}</mesh>
        <mesh geometry={p.iph_keys}>{titanium}</mesh>
        <mesh geometry={p.iph_front}>{glass}</mesh>
        <mesh geometry={p.iph_back}>
          <meshPhysicalMaterial
            color="#1b1b24"
            metalness={0.35}
            roughness={0.42}
            clearcoat={0.5}
            clearcoatRoughness={0.25}
            envMapIntensity={2.2}
          />
        </mesh>
        <mesh geometry={p.iph_plate}>
          <meshPhysicalMaterial
            color="#14141a"
            metalness={0.5}
            roughness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.8}
          />
        </mesh>
        <mesh geometry={p.iph_ring}>
          <meshStandardMaterial color="#8c8c96" metalness={1} roughness={0.2} envMapIntensity={2} />
        </mesh>
        <mesh geometry={p.iph_lens}>
          <meshPhysicalMaterial
            color="#020204"
            metalness={0.5}
            roughness={0.03}
            clearcoat={1}
            clearcoatRoughness={0.02}
            envMapIntensity={2.4}
          />
        </mesh>
        <mesh geometry={p.iph_flash}>
          <meshStandardMaterial color="#d9d2b8" metalness={0.3} roughness={0.2} />
        </mesh>
        <mesh geometry={p.iph_mark}>
          <meshStandardMaterial
            color="#6e6e78"
            metalness={1}
            roughness={0.14}
            envMapIntensity={1.8}
          />
        </mesh>
        <mesh geometry={p.iph_island}>
          <meshBasicMaterial color="#000" />
        </mesh>
        {maps.map((m, i) => (
          <mesh
            key={i}
            ref={(el) => {
              planes.current[i] = el;
            }}
            position={[0, 0, 0.0752 + i * 0.0002]}
          >
            <planeGeometry args={[1.2, 2.56]} />
            <meshBasicMaterial
              map={m}
              alphaMap={alpha}
              transparent
              opacity={0}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function PhoneShowcase3D(props: {
  progress: React.RefObject<number>;
  screens: string[];
  rtl: boolean;
  narrow: boolean;
  active: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const { active, ...rig } = props;
  return (
    <Canvas
      dpr={[1, maxDpr()]}
      camera={{ position: [0, 0, 9], fov: 30 }}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <AdaptiveQuality max={maxDpr()} />
      <Rig {...rig} />
    </Canvas>
  );
}
