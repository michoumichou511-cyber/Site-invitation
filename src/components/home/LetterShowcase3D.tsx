"use client";

/* eslint-disable react-hooks/immutability -- la scène three.js vit hors de React */

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  AdaptiveQuality,
  inOut,
  maxDpr,
  useGuard,
  useParts,
} from "../../invitation/openers/three-kit";

/**
 * « Regarde ton invitation se créer » en vraie 3D (enveloppe modélisée avec Sculta) : au
 * défilement, les couches (soie, enveloppe, carte, rabat, sceau, fleurs) flottent séparées, se
 * rassemblent, le sceau de cire tombe, le rabat s'ouvre, la carte sort et s'écrit, puis des
 * pastilles « présent » jaillissent. Tout est piloté par `progress` (0 à 1).
 */
const NAMES = ["env_back", "env_card", "env_pocket", "env_flap"];
const ART = "/themes/lettre-arums";
const seg = (p: number, a: number, b: number) => inOut((p - a) / (b - a));

export type LetterCard = { kicker: string; names: string; date: string; place: string };

const W = 1024;
const H = 644;

function cardTexture(card: LetterCard, family: string) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1288;
  const x = c.getContext("2d")!;
  x.scale(2, 2); // dessiné en 1024x644, net en 2048x1288
  x.fillStyle = "#fbf6ea";
  x.fillRect(0, 0, W, H);
  x.strokeStyle = "#b08d4a";
  x.globalAlpha = 0.7;
  x.lineWidth = 3;
  x.strokeRect(28, 28, W - 56, H - 56);
  x.strokeRect(40, 40, W - 80, H - 80);
  x.globalAlpha = 1;
  x.textAlign = "center";
  x.fillStyle = "#7a5a26";
  x.font = `600 28px ${family}`;
  x.fillText(card.kicker.toUpperCase().split("").join(" "), W / 2, 140);
  x.fillStyle = "#2b140a";
  let size = 120;
  x.font = `italic ${size}px ${family}`;
  while (x.measureText(card.names).width > W - 150 && size > 50) {
    size -= 6;
    x.font = `italic ${size}px ${family}`;
  }
  x.fillText(card.names, W / 2, 320);
  x.fillStyle = "#b08d4a";
  x.fillRect(W / 2 - 70, 370, 140, 3);
  x.fillStyle = "#2b140a";
  x.font = `38px ${family}`;
  x.fillText(card.date, W / 2, 450);
  x.font = `italic 32px ${family}`;
  x.fillStyle = "#6b4f2a";
  x.fillText(card.place, W / 2, 510);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

function Rig({
  progress,
  card,
  narrow,
  rtl,
  onReady,
  onLost,
}: {
  progress: React.RefObject<number>;
  card: LetterCard;
  narrow: boolean;
  rtl: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const parts = useParts("/models/envelope.glb", NAMES);
  const [tex, setTex] = useState<{
    seal: THREE.Texture;
    flowers: THREE.Texture;
    silk: THREE.Texture;
    card: THREE.Texture;
  } | null>(null);
  const root = useRef<THREE.Group>(null);
  const silk = useRef<THREE.Mesh>(null);
  const back = useRef<THREE.Mesh>(null);
  const cardG = useRef<THREE.Group>(null);
  const pocket = useRef<THREE.Mesh>(null);
  const flap = useRef<THREE.Group>(null);
  const seal = useRef<THREE.Mesh>(null);
  const flowers = useRef<THREE.Mesh>(null);
  const cover = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Points>(null);
  const pearls = useRef<(THREE.Mesh | null)[]>([]);
  const sm = useRef(0);

  useEffect(() => {
    let dead = false;
    const l = new THREE.TextureLoader();
    const load = (u: string) =>
      new Promise<THREE.Texture>((res) =>
        l.load(u, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 16;
          res(t);
        }),
      );
    const family =
      getComputedStyle(document.documentElement).getPropertyValue("--font-display-family").trim() ||
      "serif";
    Promise.all([
      load(`${ART}/sceau.webp`),
      load(`${ART}/fleurs.webp`),
      load(`${ART}/soie-fonce.webp`),
      document.fonts.ready,
    ]).then(([seal, flowers, silkT]) => {
      if (!dead) setTex({ seal, flowers, silk: silkT, card: cardTexture(card, family) });
    });
    return () => {
      dead = true;
    };
  }, [card]);

  const spark = useMemo(() => {
    const n = 90;
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = (i * 2.399963) % (Math.PI * 2);
      const r = 0.2 + ((i * 37) % 100) / 100;
      vel[i * 3] = Math.cos(a) * r * 1.6;
      vel[i * 3 + 1] = 0.6 + (((i * 53) % 100) / 100) * 2;
      vel[i * 3 + 2] = 0.2 + (((i * 29) % 100) / 100) * 1.4;
    }
    return { pos: new Float32Array(n * 3), vel, n };
  }, []);

  // Bords fondus de la soie : un tissu qui se perd dans la nuit, pas un rectangle.
  const fade = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.55, "#bbb");
    r.addColorStop(1, "#000");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);

  useGuard(Boolean(parts && tex), onReady, onLost);

  useFrame(({ camera }, dt) => {
    sm.current += (progress.current - sm.current) * (1 - Math.exp(-dt * 7));
    const p = sm.current;
    const dir = rtl ? -1 : 1;
    const e = 1 - seg(p, 0.17, 0.34); // 1 = couches séparées, 0 = assemblées
    const open = seg(p, 0.5, 0.62);
    const rise = seg(p, 0.54, 0.7);
    const pull = seg(p, 0.7, 0.84);
    const fin = seg(p, 0.86, 1);
    const r = root.current;
    if (r) {
      r.position.set(
        narrow ? 0 : 2.05 * dir * (1 - pull * 0.25),
        (narrow ? 0.7 : 0) - pull * 0.35,
        0,
      );
      r.rotation.set(
        -1.0 * e + 0.1 * (1 - e) - pull * 0.1,
        (0.5 * e + Math.sin(p * 9) * 0.05 * (1 - e)) * dir,
        0.6 * e * dir,
      );
      r.scale.setScalar((narrow ? 0.55 : 0.8) * (1 + pull * (narrow ? -0.08 : 0.12) - fin * 0.25));
    }
    if (silk.current) silk.current.position.z = -0.25 - e * 1.9;
    if (back.current) back.current.position.z = -e * 1.0;
    if (pocket.current) pocket.current.position.z = e * 0.85;
    if (flap.current) {
      flap.current.position.z = e * 1.7;
      flap.current.rotation.x = -Math.PI * 0.97 * open;
    }
    if (seal.current) {
      const drop = 1 - seg(p, 0.34, 0.46);
      seal.current.position.z = 0.19 + drop * 3.2 + e * 0.8;
      const tremble = 1 + Math.sin(seg(p, 0.46, 0.52) * Math.PI) * 0.12;
      seal.current.scale.setScalar(tremble);
      (seal.current.material as THREE.MeshBasicMaterial).opacity = 1 - seg(p, 0.5, 0.56);
    }
    if (flowers.current) {
      flowers.current.position.z = 0.3 + e * 2.6;
      (flowers.current.material as THREE.MeshBasicMaterial).opacity = 1 - seg(p, 0.5, 0.58);
    }
    if (cardG.current) {
      cardG.current.position.set(0, rise * 0.95 + pull * 0.05, e * 0.2 + rise * 0.12 + pull * 1.3);
      cardG.current.scale.setScalar(1 + pull * 0.35);
    }
    if (cover.current) {
      // La plume : un voile couleur papier découvre le texte de gauche à droite.
      const w = 1 - seg(p, 0.72, 0.84);
      cover.current.scale.x = Math.max(0.0001, w);
      cover.current.position.x = 1.35 * (1 - w) * dir;
      cover.current.visible = w > 0.001;
    }
    const sp = spark.pos;
    const life = Math.max(0, p - 0.58) * 6;
    for (let i = 0; i < spark.n; i++) {
      sp[i * 3] = spark.vel[i * 3] * life * 0.8;
      sp[i * 3 + 1] = 0.4 + spark.vel[i * 3 + 1] * life * 0.9 - life * life * 0.5;
      sp[i * 3 + 2] = 0.3 + spark.vel[i * 3 + 2] * life;
    }
    if (sparks.current) {
      (sparks.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (sparks.current.material as THREE.PointsMaterial).opacity =
        p < 0.58 ? 0 : Math.max(0, 1 - life / 1.6);
    }
    pearls.current.forEach((m, i) => {
      if (!m) return;
      const k = seg(p, 0.88 + i * 0.02, 0.95 + i * 0.02);
      m.scale.setScalar(k * 0.2);
      m.position.set(
        (-1.9 + i * 0.95) * dir,
        -1.55 + Math.sin(i * 2 + p * 14) * 0.08,
        0.5 + Math.cos(i) * 0.2,
      );
    });
    camera.position.z = 9;
  });

  if (!parts || !tex) return null;
  const hingeY = parts.env_flap.boundingBox!.max.y;
  const flapGeo = parts.env_flap.clone().translate(0, -hingeY, 0);
  const paper = (color: string, rough = 0.8) => (
    <meshStandardMaterial color={color} roughness={rough} metalness={0} envMapIntensity={0.5} />
  );
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[2.5, 4, 6]} intensity={1.5} />
      <directionalLight position={[-4, -1, 3]} intensity={0.6} color="#e8c98a" />
      <group ref={root}>
        <mesh ref={silk} position={[0, 0, -0.25]}>
          <planeGeometry args={[7, 5.4]} />
          <meshStandardMaterial
            map={tex.silk}
            alphaMap={fade}
            transparent
            depthWrite={false}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
        <mesh ref={back} geometry={parts.env_back}>
          {paper("#41281a")}
        </mesh>
        <group ref={cardG}>
          <mesh geometry={parts.env_card}>{paper("#fbf6ea")}</mesh>
          <mesh position={[0, 0.06, 0.0905]}>
            <planeGeometry args={[2.7, 1.7]} />
            <meshStandardMaterial map={tex.card} roughness={0.8} envMapIntensity={0.4} />
          </mesh>
          <mesh ref={cover} position={[0, 0.06, 0.095]}>
            <planeGeometry args={[2.7, 1.7]} />
            <meshBasicMaterial color="#fbf6ea" />
          </mesh>
        </group>
        <mesh ref={pocket} geometry={parts.env_pocket}>
          {paper("#4a2d1d")}
        </mesh>
        <group ref={flap} position={[0, hingeY, 0]}>
          <mesh geometry={flapGeo}>{paper("#563521", 0.7)}</mesh>
          <mesh ref={seal} position={[0, -1.03, 0.19]}>
            <planeGeometry args={[0.62, 0.62]} />
            <meshBasicMaterial map={tex.seal} transparent alphaTest={0.02} />
          </mesh>
        </group>
        <mesh ref={flowers} position={[1.35, -0.95, 0.3]} rotation={[0, 0, -0.42]}>
          <planeGeometry args={[1.0, 1.32]} />
          <meshBasicMaterial map={tex.flowers} transparent alphaTest={0.02} />
        </mesh>
        <points ref={sparks} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[spark.pos, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color="#f4d58a"
            size={0.09}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              pearls.current[i] = el;
            }}
          >
            <sphereGeometry args={[1, 24, 24]} />
            <meshPhysicalMaterial
              color={["#7ee0b5", "#f9dc8a", "#f4a3b4", "#8fd5ff", "#a9b6ff"][i]}
              roughness={0.25}
              clearcoat={1}
              envMapIntensity={1.2}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function LetterShowcase3D(props: {
  progress: React.RefObject<number>;
  card: LetterCard;
  narrow: boolean;
  rtl: boolean;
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
