"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import {
  AdaptiveQuality,
  bake,
  maxDpr,
  useGuard,
  brushedTexture,
} from "../../invitation/openers/three-kit";

import { lireCarte, suivreCarte } from "./casbah/cartePartagee";
import { refletsTelephone } from "./refletsTelephone";

const rien = () => null;
/** Texture d'une image du visiteur (déjà retournée par le fil de la ville). */
function textureDe(im: ImageBitmap) {
  const t = new THREE.Texture(im);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/**
 * iPhone réaliste modélisé avec Sculta (scripts/iphone.sculta → public/models/iphone.glb), piloté
 * par le défilement : face inclinée, tranche, dos avec triple caméra, retour de face, puis couché.
 * Titane sombre, verre à vernis, éclairage de studio (bandes blanche, violette et chaude
 * réfléchies sur le métal). Le défilement est amorti à chaque image : aucun à-coup.
 */
type Key = { p: number; x: number; y: number; rx: number; ry: number; rz: number; s: number };
/** Ordinateur : le téléphone traverse l'écran à chaque étape (droite ↔ gauche) en faisant un
 * tour complet, reste de face pendant qu'on lit, puis sort par la gauche. */
const TURN = Math.PI * 2;
const KEYS: Key[] = [
  { p: 0.0, x: 2.4, y: 0.0, rx: 0.1, ry: -0.45, rz: -0.04, s: 1.05 },
  { p: 0.09, x: 2.4, y: 0.0, rx: 0.08, ry: -0.35, rz: 0.0, s: 1.08 },
  { p: 0.17, x: 2.3, y: 0.0, rx: 0.04, ry: -0.24, rz: 0.0, s: 1.14 },
  { p: 0.29, x: 2.3, y: 0.0, rx: 0.04, ry: -0.14, rz: 0.0, s: 1.14 },
  { p: 0.345, x: 0.0, y: 1.15, rx: 0.14, ry: -TURN / 2, rz: 0.12, s: 0.72 },
  { p: 0.4, x: -2.3, y: 0.0, rx: 0.04, ry: 0.24 - TURN, rz: 0.06, s: 1.14 },
  { p: 0.52, x: -2.3, y: 0.0, rx: 0.04, ry: 0.14 - TURN, rz: 0.0, s: 1.14 },
  { p: 0.575, x: 0.0, y: 1.15, rx: 0.14, ry: -TURN * 1.5, rz: -0.12, s: 0.72 },
  { p: 0.63, x: 2.3, y: 0.0, rx: 0.04, ry: -0.24 - TURN * 2, rz: -0.06, s: 1.14 },
  { p: 0.74, x: 2.3, y: 0.0, rx: 0.04, ry: -0.14 - TURN * 2, rz: 0.0, s: 1.14 },
  { p: 0.795, x: 0.0, y: 1.15, rx: 0.14, ry: -TURN * 2.5, rz: 0.12, s: 0.72 },
  { p: 0.85, x: -2.3, y: 0.0, rx: 0.04, ry: 0.22 - TURN * 3, rz: 0.06, s: 1.14 },
  { p: 0.93, x: -2.3, y: 0.0, rx: 0.04, ry: 0.14 - TURN * 3, rz: 0.0, s: 1.14 },
  { p: 1.0, x: -8.5, y: 0.2, rx: 0.1, ry: -TURN * 3.6, rz: 0.45, s: 0.9 },
];
/** Téléphone (écran étroit) : il reste au centre, tourne sur lui-même à chaque étape, puis
 * disparaît vers la gauche. */
const KEYS_M: Key[] = [
  { p: 0.0, x: 0, y: 0.95, rx: 0.08, ry: -0.3, rz: -0.03, s: 0.74 },
  { p: 0.09, x: 0, y: 0.95, rx: 0.06, ry: -0.2, rz: 0.0, s: 0.76 },
  { p: 0.17, x: 0, y: 0.55, rx: 0.04, ry: -TURN + 0.18, rz: 0.0, s: 0.82 },
  { p: 0.29, x: 0, y: 0.55, rx: 0.04, ry: -TURN - 0.14, rz: 0.0, s: 0.82 },
  { p: 0.4, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 2 + 0.18, rz: 0.0, s: 0.82 },
  { p: 0.52, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 2 - 0.14, rz: 0.0, s: 0.82 },
  { p: 0.63, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 3 + 0.18, rz: 0.0, s: 0.82 },
  { p: 0.74, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 3 - 0.14, rz: 0.0, s: 0.82 },
  { p: 0.85, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 4 + 0.18, rz: 0.0, s: 0.82 },
  { p: 0.92, x: 0, y: 0.55, rx: 0.04, ry: -TURN * 4 - 0.14, rz: 0.0, s: 0.82 },
  { p: 1.0, x: -4.4, y: 0.7, rx: 0.12, ry: -TURN * 4.8, rz: 0.6, s: 0.68 },
];
/** Bornes des étapes (mêmes que le texte, PhoneShowcase). */
const BOUNDS = [0, 0.13, 0.34, 0.58, 0.8, 1];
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
function sample(KEYS: Key[], p: number): Key {
  const c = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < KEYS.length - 2 && c > KEYS[i + 1].p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (c - a.p) / (b.p - a.p))));
  const l = (k: keyof Key) => a[k] + (b[k] - a[k]) * t;
  return { p: c, x: l("x"), y: l("y"), rx: l("rx"), ry: l("ry"), rz: l("rz"), s: l("s") };
}

/**
 * Environnement de studio : bandes lumineuses (blanche, violette, chaude) sur fond sombre.
 * Son résultat est enregistré (refletsTelephone) ; ce calcul, lourd, ne sert plus que de secours.
 */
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
  chute,
  screens,
  rtl,
  narrow,
  onReady,
  onLost,
}: {
  progress: React.RefObject<number>;
  chute: React.RefObject<number>;
  screens: string[];
  rtl: boolean;
  narrow: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const root = useRef<THREE.Group>(null);
  const [p, setP] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  // Le HDRI (et son recalcul de reflets) est chargé avant de mesurer la fluidité.
  const [envReady, setEnvReady] = useState(false);
  const [compile, setCompile] = useState(false);
  const smoothP = useRef(0);
  const born = useRef(0);
  const viewport = useThree((st) => st.viewport);
  const planes = useRef<(THREE.Mesh | null)[]>([]);
  const volante = useRef<THREE.Mesh>(null);
  const lisse = useRef(0);
  // La carte au prénom du visiteur, si la ville 3D l'a envoyée ; sinon la démo habituelle.
  const partagee = useSyncExternalStore(suivreCarte, lireCarte, rien);
  const sienne = useMemo(
    () => partagee && { carte: textureDe(partagee.carte), ecran: textureDe(partagee.ecran) },
    [partagee],
  );
  useEffect(() => {
    if (!sienne) return;
    gl.initTexture(sienne.carte);
    gl.initTexture(sienne.ecran);
    return () => {
      sienne.carte.dispose();
      sienne.ecran.dispose();
    };
  }, [sienne, gl]);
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
  // Décodage hors du fil de la page (createImageBitmap) : 0,3 s d'arrêt en moins à l'arrivée du téléphone.
  const maps = useMemo(
    () =>
      screens.map((u) => {
        const t = new THREE.Texture<ImageBitmap>();
        t.flipY = false;
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = gl.capabilities.getMaxAnisotropy();
        fetch(u)
          .then((r) => r.blob())
          .then((b) => createImageBitmap(b, { imageOrientation: "flipY" }))
          .then((im) => {
            t.image = im;
            t.needsUpdate = true;
          })
          .catch(() => {}); // l'écran reste noir, le reste de la scène continue
        return t;
      }),
    [screens, gl],
  );
  useEffect(() => {
    let env: THREE.Texture | null = null;
    let dead = false;
    const pose = (t: THREE.Texture) => {
      env = t;
      scene.environment = t;
      setEnvReady(true);
    };
    // Reflets lus tout prêts ; sinon calculés sur place, avec le HDRI, ou sans lui s'il ne vient pas.
    const eclairer = (hdr?: THREE.DataTexture) => {
      if (dead) return;
      pose(studio(gl, hdr));
      hdr?.dispose();
    };
    refletsTelephone().then(
      (t) => (dead ? t.dispose() : pose(t)),
      () => {
        if (!dead) new RGBELoader().load("/hdr/studio.hdr", eclairer, undefined, () => eclairer());
      },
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
      env?.dispose();
    };
  }, [gl, scene]);

  // Avant de montrer le téléphone : images d'écran envoyées une par une, matériaux compilés sans
  // bloquer la page. Sans cela, tout tombait sur une seule image (1 à 2 s d'arrêt).
  useEffect(() => {
    if (!p || !envReady) return;
    let dead = false;
    const pause = () => new Promise((ok) => setTimeout(ok, 30));
    (async () => {
      await gl.compileAsync(scene, camera).catch(() => {});
      for (const m of maps) {
        for (let i = 0; i < 100 && !dead && !m.image?.width; i++) await pause();
        if (dead) return;
        if (!m.image?.width) continue;
        gl.initTexture(m);
        await pause();
      }
      if (dead) return;
      // Un premier dessin d'avance, avant que la section soit visible : la carte graphique est prête.
      if (root.current) {
        root.current.visible = true;
        gl.render(scene, camera);
        root.current.visible = false;
      }
      await pause();
      if (!dead) setCompile(true);
    })();
    return () => {
      dead = true;
    };
  }, [p, envReady, maps, gl, scene, camera]);

  useGuard(compile, onReady, onLost);

  useFrame((_, dt) => {
    smoothP.current += (progress.current - smoothP.current) * (1 - Math.exp(-dt * 6));
    const pr = smoothP.current;
    const k = sample(narrow ? KEYS_M : KEYS, pr);
    const dir = rtl ? -1 : 1;
    // Arrivée : à l'ouverture, le téléphone entre par la droite en tournant sur lui-même.
    if (compile) born.current = Math.min(1, born.current + Math.min(dt, 0.05) / 1.6);
    const away = Math.pow(1 - born.current, 3) * Math.max(0, 1 - pr / 0.1);
    // Fenêtre étroite (tablette) : la traversée se resserre pour rester à l'écran.
    const reach = narrow ? 1 : Math.min(1, viewport.width / 10);
    const r = root.current;
    if (r) {
      r.visible = born.current > 0;
      r.position.set((k.x * reach + away * (narrow ? 4 : 7)) * dir, k.y, 0);
      r.rotation.set(k.rx, (k.ry + away * Math.PI * 2) * dir, k.rz * dir, "XYZ");
      r.scale.setScalar(k.s);
    }
    // La carte du visiteur descend de la cour, se retourne et se pose dans l'écran, qui s'allume.
    lisse.current += (chute.current - lisse.current) * (1 - Math.exp(-dt * 7));
    const q = lisse.current;
    const pose = sienne ? smooth(Math.min(1, Math.max(0, (q - 0.82) / 0.16))) : 1;
    const v = volante.current;
    if (v) {
      const e = 1 - Math.pow(1 - Math.min(1, q / 0.86), 2.2);
      const f = 1 - e;
      v.visible = q > 0.01 && pose < 1;
      v.position.set(Math.sin(e * Math.PI) * 0.7 * dir, f * 3.9, 0.09 + f * 1.5);
      v.rotation.set(-f * 1.1, Math.sin(e * Math.PI) * 0.5 * dir, f * 0.45 * dir);
      v.scale.setScalar(1 + f * 0.9);
      (v.material as THREE.MeshBasicMaterial).opacity = 1 - pose;
    }
    // Écran : une invitation par étape, qu'on voit défiler comme si on la lisait.
    let idx = 0;
    while (idx < BOUNDS.length - 2 && pr >= BOUNDS[idx + 1]) idx++;
    const local = (pr - BOUNDS[idx]) / (BOUNDS[idx + 1] - BOUNDS[idx]);
    // Elle ne défile que téléphone de face : on ne lit rien pendant qu'il tourne.
    const read = Math.min(1, Math.max(0, (local - 0.24) / 0.52));
    planes.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      const but = i === idx ? (i ? 1 : pose) : 0;
      mat.opacity += (but - mat.opacity) * (1 - Math.exp(-dt * 9));
      const t = mat.map;
      const img = t?.image as ImageBitmap | undefined;
      if (!t || !img?.height || i !== idx) return;
      const frac = Math.min(1, (img.width * (2.56 / 1.2)) / img.height);
      t.repeat.set(1, frac);
      t.offset.y = (1 - frac) * (1 - read);
    });
  });

  if (!p) return null;
  const titanium = (
    <meshStandardMaterial
      color="#45454e"
      metalness={1}
      roughness={0.48}
      roughnessMap={brushedTexture()}
      envMapIntensity={1.8}
    />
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
      <group ref={root} visible={false}>
        <mesh geometry={p.iph_frame}>{titanium}</mesh>
        <mesh geometry={p.iph_keys}>{titanium}</mesh>
        <mesh geometry={p.iph_front}>{glass}</mesh>
        <mesh geometry={p.iph_back}>
          <meshPhysicalMaterial
            color="#3c3b42"
            metalness={0.35}
            roughness={0.42}
            clearcoat={0.5}
            clearcoatRoughness={0.25}
            envMapIntensity={1.9}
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
            color="#e3bd6a"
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
              map={i === 0 && sienne ? sienne.ecran : m}
              alphaMap={alpha}
              transparent
              opacity={0}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        ))}
        {sienne && (
          <mesh ref={volante} visible={false} renderOrder={2}>
            <planeGeometry args={[1.128, 1.558]} />
            <meshBasicMaterial
              map={sienne.carte}
              side={THREE.DoubleSide}
              transparent
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    </>
  );
}

export default function PhoneShowcase3D(props: {
  progress: React.RefObject<number>;
  chute: React.RefObject<number>;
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
      // Sans cela, la 3D ne démarre que 50 ms après la fin du défilement : jamais d'avance.
      resize={{ scroll: false, debounce: 0 }}
      dpr={[1, maxDpr()]}
      camera={{ position: [0, 0, 9], fov: 30 }}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.debug.checkShaderErrors = false;
      }}
    >
      <AdaptiveQuality max={maxDpr()} />
      <Rig {...rig} />
    </Canvas>
  );
}
