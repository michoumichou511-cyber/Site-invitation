"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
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
 * « Quatre étapes » en 3D : un anneau d'invitations (les vrais modèles) tourne autour de
 * l'emblème Lou'lou'a (étoile khatam, anneaux, croissant, perle : modélisé avec Sculta,
 * public/models/brand.glb). Au défilement l'anneau fait un tour complet, l'emblème tourne et
 * s'incline, les cartes de devant grossissent. `progress` va de 0 à 1.
 */
const NAMES = [
  "brand_star",
  "brand_star2",
  "brand_ring",
  "brand_ring2",
  "brand_pearl",
  "brand_moon",
];
/** Donne son image à une texture et l'envoie tout de suite à la carte graphique. */
function envoie(gl: THREE.WebGLRenderer, t: THREE.Texture, im: ImageBitmap) {
  t.image = im;
  t.needsUpdate = true;
  gl.initTexture(t);
}
const COUNT = 10;

function Rig({
  progress,
  extra,
  narrow,
  rtl,
  onReady,
  onLost,
}: {
  progress: React.RefObject<number>;
  extra: { cards: string[] };
  narrow: boolean;
  rtl: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const parts = useParts("/models/brand.glb", NAMES);
  const root = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const emblem = useRef<THREE.Group>(null);
  const cards = useRef<(THREE.Mesh | null)[]>([]);
  const sm = useRef(0);
  const maps = useMemo(() => {
    return extra.cards.map(() => {
      const t = new THREE.Texture<ImageBitmap>();
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
      return t;
    });
  }, [extra.cards]);
  // Images décodées hors du fil de la page, envoyées une par une, matières compilées d'avance :
  // la scène précédente ne s'arrête pas pendant que celle-ci se prépare.
  const { gl, scene, camera } = useThree();
  const [prete, setPrete] = useState(false);
  useEffect(() => {
    if (!parts) return;
    let fini = false;
    const pause = () => new Promise((ok) => setTimeout(ok, 40));
    (async () => {
      for (const [i, u] of extra.cards.entries()) {
        try {
          const b = await (await fetch(u)).blob();
          const im = await createImageBitmap(b, {
            imageOrientation: "flipY",
            resizeWidth: 720, // largeur réelle d'une carte à l'écran : trois fois moins à envoyer
            resizeQuality: "high",
          });
          if (fini) return;
          envoie(gl, maps[i], im);
        } catch {} // carte absente : le reste de l'anneau continue
        await pause();
      }
      await gl.compileAsync(scene, camera).catch(() => {});
      if (!fini) setPrete(true);
    })();
    return () => {
      fini = true;
    };
  }, [parts, extra.cards, maps, gl, scene, camera]);
  const alpha = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 232;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, 128, 232);
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(0, 0, 128, 232, 14);
    g.fill();
    return new THREE.CanvasTexture(c);
  }, []);

  useGuard(prete, onReady, onLost);

  useFrame(({ clock }, dt) => {
    sm.current += (progress.current - sm.current) * (1 - Math.exp(-dt * 6));
    const p = sm.current;
    const dir = rtl ? -1 : 1;
    const t = clock.elapsedTime;
    if (root.current) {
      root.current.position.set(narrow ? 0 : 1.65 * dir, narrow ? 0.9 : 0, 0);
      root.current.scale.setScalar(narrow ? 0.44 : 0.74);
      root.current.rotation.x = 0.22 + Math.sin(p * 6) * 0.06;
    }
    if (ring.current) ring.current.rotation.y = -p * Math.PI * 2 * dir;
    if (emblem.current) {
      emblem.current.rotation.set(
        -0.2 + Math.sin(t * 0.6) * 0.1,
        p * Math.PI * 4 * dir + t * 0.25,
        Math.sin(t * 0.4) * 0.08,
      );
      emblem.current.position.y = Math.sin(t * 1.1) * 0.08;
      emblem.current.scale.setScalar(1 + inOut(1 - Math.abs(p * 2 - 1)) * 0.25);
    }
    cards.current.forEach((m, i) => {
      if (!m) return;
      // Les cartes qui passent devant la caméra grossissent un peu.
      const a = (i / COUNT) * Math.PI * 2 - p * Math.PI * 2 * dir;
      const front = (Math.cos(a) + 1) / 2;
      m.scale.setScalar(0.85 + front * 0.3);
    });
  });

  if (!parts) return null;
  const gold = (
    <meshStandardMaterial color="#e9c25f" metalness={1} roughness={0.2} envMapIntensity={1.8} />
  );
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 6]} intensity={1.4} />
      <directionalLight position={[-4, -2, 3]} intensity={0.6} color="#c9a8ff" />
      <group ref={root}>
        <group ref={emblem} scale={1.25}>
          <mesh geometry={parts.brand_star}>{gold}</mesh>
          <mesh geometry={parts.brand_star2}>
            <meshStandardMaterial
              color="#f09a9a"
              metalness={0.9}
              roughness={0.25}
              envMapIntensity={1.6}
            />
          </mesh>
          <mesh geometry={parts.brand_ring}>{gold}</mesh>
          <mesh geometry={parts.brand_ring2}>
            <meshStandardMaterial
              color="#cdb4e6"
              metalness={0.9}
              roughness={0.2}
              envMapIntensity={1.6}
            />
          </mesh>
          <mesh geometry={parts.brand_moon}>{gold}</mesh>
          <mesh geometry={parts.brand_pearl}>
            <meshPhysicalMaterial
              color="#fff7ee"
              roughness={0.1}
              clearcoat={1}
              envMapIntensity={1.4}
            />
          </mesh>
        </group>
        <group ref={ring}>
          {Array.from({ length: COUNT }, (_, i) => {
            const a = (i / COUNT) * Math.PI * 2;
            return (
              <mesh
                key={i}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                position={[Math.sin(a) * 3.6, Math.sin(i * 1.7) * 0.25, Math.cos(a) * 3.6]}
                rotation={[0, a, 0]}
              >
                <planeGeometry args={[1.25, 2.26]} />
                <meshBasicMaterial
                  map={maps[i % maps.length]}
                  alphaMap={alpha}
                  transparent
                  side={THREE.DoubleSide}
                  toneMapped={false}
                />
              </mesh>
            );
          })}
        </group>
      </group>
    </>
  );
}

export default function OrbitShowcase3D(props: {
  progress: React.RefObject<number>;
  extra: { cards: string[] };
  narrow: boolean;
  rtl: boolean;
  active: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const { active, ...rig } = props;
  return (
    <Canvas
      // Sans cela, la 3D ne démarre que 50 ms après la fin du défilement : jamais d'avance.
      resize={{ scroll: false, debounce: 0 }}
      dpr={[1, maxDpr()]}
      camera={{ position: [0, 0.6, 10.5], fov: 30 }}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.debug.checkShaderErrors = false; // ce contrôle arrête la page le temps de chaque compilation
      }}
    >
      <AdaptiveQuality max={maxDpr()} />
      <Rig {...rig} />
    </Canvas>
  );
}
