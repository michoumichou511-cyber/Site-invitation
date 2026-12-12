"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Enveloppe 3D de l'ouverture « Lettre », modélisée avec Sculta (scripts/envelope.sculta →
 * public/models/envelope.glb) : fond, carte, pochette et rabat. Le rabat pivote sur sa charnière,
 * la carte monte, des étincelles dorées jaillissent ; l'enveloppe s'incline vers le doigt ou la
 * souris. Couleurs lues sur les variables CSS du thème. Si la fluidité passe sous 45 i/s, on
 * prévient la page (onLost) qui remet l'enveloppe en CSS.
 */
type Props = {
  open: boolean;
  cardText: string;
  /** Dossier des décors (sceau + fleurs) ; absent : sceau doré aux initiales, sans fleurs. */
  art?: string;
  initials?: string;
  /** « letter » : couleurs enveloppe/rabat du thème ; « paper » : enveloppe de papier. */
  scheme?: "letter" | "paper";
  onReady: () => void;
  onLost: () => void;
};

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const inOut = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.querySelector(".inv") ?? document.documentElement)
    .getPropertyValue(name)
    .trim();
  return v || fallback;
}

/** Géométrie cuite dans le repère Sculta (x droite, y haut, z vers la caméra). */
function bake(mesh: THREE.Mesh) {
  const g = mesh.geometry.clone();
  mesh.updateWorldMatrix(true, false);
  g.applyMatrix4(mesh.matrixWorld);
  g.rotateX(Math.PI / 2);
  g.computeBoundingBox();
  return g;
}

function cardTexture(text: string, paper: string, ink: string, accent: string, font: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 644;
  const x = c.getContext("2d")!;
  x.fillStyle = paper;
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = accent;
  x.globalAlpha = 0.55;
  x.lineWidth = 3;
  x.strokeRect(26, 26, c.width - 52, c.height - 52);
  x.globalAlpha = 1;
  x.fillStyle = ink;
  x.textAlign = "center";
  x.textBaseline = "middle";
  let size = 120;
  x.font = `${size}px ${font}`;
  while (x.measureText(text).width > c.width - 140 && size > 40) {
    size -= 6;
    x.font = `${size}px ${font}`;
  }
  x.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sceau de cire doré aux initiales, dessiné à la volée quand le thème n'a pas d'image de sceau. */
function sealTexture(initials: string, gold: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 120);
  g.addColorStop(0, "#fff3c4");
  g.addColorStop(0.35, gold);
  g.addColorStop(1, "#6b5016");
  x.fillStyle = g;
  x.beginPath();
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = 112 + (i % 2) * 6;
    x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
  }
  x.fill();
  x.strokeStyle = "rgba(60,40,5,0.45)";
  x.lineWidth = 4;
  x.beginPath();
  x.arc(128, 128, 82, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = "rgba(60,40,5,0.85)";
  x.font = "bold 74px serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(initials.slice(0, 5), 128, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Scene({ open, cardText, art, initials = "", scheme = "letter", onReady, onLost }: Props) {
  const { gl, scene, pointer } = useThree();
  const [model, setModel] = useState<Record<string, THREE.BufferGeometry> | null>(null);
  const [tex, setTex] = useState<{ seal: THREE.Texture; flowers: THREE.Texture | null } | null>(
    null,
  );
  const flapRef = useRef<THREE.Group>(null);
  const cardRef = useRef<THREE.Group>(null);
  const rootRef = useRef<THREE.Group>(null);
  const flowersRef = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Points>(null);
  const openedAt = useRef<number | null>(null);
  const frames = useRef({ n: 0, sum: 0, done: false, ready: false });

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    // Environnement de l'objet three.js (hors React) : modification voulue.
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = env;
    let dead = false;
    new GLTFLoader().load("/models/envelope.glb", (gltf) => {
      if (dead) return;
      const out: Record<string, THREE.BufferGeometry> = {};
      for (const k of ["env_back", "env_card", "env_pocket", "env_flap"]) {
        const n = gltf.scene.getObjectByName(k);
        const m =
          n &&
          ((n as THREE.Mesh).isMesh
            ? (n as THREE.Mesh)
            : (n.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined));
        if (m) out[k] = bake(m);
      }
      setModel(out);
    });
    const loader = new THREE.TextureLoader();
    const load = (u: string) =>
      new Promise<THREE.Texture>((res) =>
        loader.load(u, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          res(t);
        }),
      );
    if (art) {
      Promise.all([load(`/themes/${art}/sceau.webp`), load(`/themes/${art}/fleurs.webp`)]).then(
        ([seal, flowers]) => !dead && setTex({ seal, flowers }),
      );
    } else {
      Promise.resolve().then(
        () =>
          !dead &&
          setTex({ seal: sealTexture(initials, cssColor("--inv-gold", "#d4af5a")), flowers: null }),
      );
    }
    return () => {
      dead = true;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, art, initials]);

  const look = useMemo(() => {
    if (typeof document === "undefined") return null;
    const font =
      getComputedStyle(document.querySelector(".letter-names") ?? document.body).fontFamily ||
      "serif";
    const paper = cssColor("--inv-paper", "#ffffff");
    const ink = cssColor("--inv-ink", "#2b140a");
    const accent = cssColor("--inv-accent", "#a88a52");
    return {
      env: new THREE.Color(
        scheme === "paper" ? cssColor("--inv-paper", "#f4ecdc") : cssColor("--inv-env", "#4a2d1d"),
      ),
      flap: new THREE.Color(
        scheme === "paper"
          ? new THREE.Color(cssColor("--inv-paper", "#f4ecdc")).multiplyScalar(0.94)
          : cssColor("--inv-flap", "#563521"),
      ),
      paper: new THREE.Color(paper),
      gold: new THREE.Color(cssColor("--inv-gold", "#d4af5a")),
      card: cardTexture(cardText, paper, ink, accent, font),
    };
  }, [cardText, scheme]);

  const sparkData = useMemo(() => {
    const n = 70;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = (i * 2.399963) % (Math.PI * 2);
      const r = 0.2 + ((i * 37) % 100) / 100;
      vel[i * 3] = Math.cos(a) * r * 1.4;
      vel[i * 3 + 1] = 0.6 + (((i * 53) % 100) / 100) * 1.8;
      vel[i * 3 + 2] = 0.2 + (((i * 29) % 100) / 100) * 1.2;
    }
    return { pos, vel, n };
  }, []);

  useEffect(() => {
    if (open && openedAt.current === null) openedAt.current = performance.now();
  }, [open]);

  useFrame(({ clock, camera }, dt) => {
    const f = frames.current;
    if (!f.ready && model && tex && look) {
      f.ready = true;
      onReady();
    }
    if (f.ready && !f.done) {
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
    const s = openedAt.current === null ? -1 : (performance.now() - openedAt.current) / 1000;
    const root = rootRef.current;
    if (root) {
      const calm = 1 - ease(s / 0.8);
      root.rotation.y = (Math.sin(t * 0.7) * 0.14 + pointer.x * 0.35) * calm;
      root.rotation.x = 0.12 + (-pointer.y * 0.2 + Math.sin(t * 0.5) * 0.04) * calm;
      root.position.y = Math.sin(t * 1.1) * 0.06 * calm - ease((s - 1.5) / 0.8) * 0.15;
      const k = 1 + ease((s - 1.5) / 0.9) * 0.06;
      root.scale.setScalar(k);
    }
    if (flapRef.current) flapRef.current.rotation.x = -Math.PI * 0.97 * ease(s / 0.85);
    if (cardRef.current) {
      const up = inOut((s - 0.45) / 1.05);
      const out = inOut((s - 1.5) / 0.6);
      cardRef.current.position.set(0, up * 1.35, up * 0.12 + out * 0.25);
      cardRef.current.scale.setScalar(1 + out * 0.04);
    }
    if (flowersRef.current) {
      (flowersRef.current.material as THREE.MeshBasicMaterial).opacity = 1 - ease(s / 0.35);
    }
    camera.position.z = 7.6 - ease((s - 1.2) / 1.0) * 0.5;
    // Étincelles : jaillissent à l'ouverture de la carte.
    const sp = sparks.current;
    if (sp) {
      const a = sp.geometry.attributes.position as THREE.BufferAttribute;
      const life = s - 0.55;
      for (let i = 0; i < sparkData.n; i++) {
        const l = Math.max(0, life);
        a.setXYZ(
          i,
          sparkData.vel[i * 3] * l * 0.8,
          0.4 + sparkData.vel[i * 3 + 1] * l * 0.9 - l * l * 0.5,
          0.3 + sparkData.vel[i * 3 + 2] * l,
        );
      }
      a.needsUpdate = true;
      (sp.material as THREE.PointsMaterial).opacity = life < 0 ? 0 : Math.max(0, 1 - life / 1.5);
    }
  });

  if (!model || !tex || !look) return null;
  const hingeY = model.env_flap.boundingBox!.max.y;
  const flapGeo = model.env_flap.clone().translate(0, -hingeY, 0);
  const mat = (color: THREE.Color, rough = 0.78) => (
    <meshStandardMaterial color={color} roughness={rough} metalness={0} envMapIntensity={0.45} />
  );
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[2.5, 4, 6]} intensity={1.3} />
      <directionalLight position={[-4, -1, 3]} intensity={0.5} color={look.gold} />
      <group ref={rootRef}>
        <mesh geometry={model.env_back}>{mat(look.env.clone().multiplyScalar(0.88))}</mesh>
        <group ref={cardRef}>
          <mesh geometry={model.env_card}>{mat(look.paper)}</mesh>
          <mesh position={[0, 0.06, 0.0905]}>
            <planeGeometry args={[2.7, 1.7]} />
            <meshStandardMaterial map={look.card} roughness={0.8} envMapIntensity={0.4} />
          </mesh>
        </group>
        <mesh geometry={model.env_pocket}>{mat(look.env)}</mesh>
        <group ref={flapRef} position={[0, hingeY, 0]}>
          <mesh geometry={flapGeo}>{mat(look.flap, 0.7)}</mesh>
          <mesh position={[0, -1.03, 0.19]}>
            <planeGeometry args={[0.62, 0.62]} />
            <meshBasicMaterial map={tex.seal} transparent alphaTest={0.02} />
          </mesh>
        </group>
        {tex.flowers && (
          <mesh ref={flowersRef} position={[1.35, -0.95, 0.3]} rotation={[0, 0, -0.42]}>
            <planeGeometry args={[1.0, 1.32]} />
            <meshBasicMaterial map={tex.flowers} transparent alphaTest={0.02} />
          </mesh>
        )}
        <points ref={sparks} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[sparkData.pos, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color={look.gold}
            size={0.09}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </>
  );
}

export default function Envelope3D(props: Props) {
  return (
    <div className="env3d-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [0, 0, 7.6], fov: 32 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
