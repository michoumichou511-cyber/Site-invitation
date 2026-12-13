"use client";

/* eslint-disable react-hooks/immutability -- code impératif
   canvas / three.js : les objets mutés (canvas, texture, caméra) ne sont pas de l'état React. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AdaptiveQuality, maxDpr, useGuard, useParts } from "../../invitation/openers/three-kit";
import Props3D from "./Props3D";

const PHONE_PARTS = [
  "phone_frame",
  "phone_glass",
  "phone_back",
  "phone_island",
  "phone_island_b",
  "phone_keys",
];

export type PhoneState = { ry: number; rx: number; y: number };

/** Téléphone 3D procédural (aucun modèle à télécharger) avec l'écran en texture canvas. */
function Phone({
  screen,
  video,
  state,
  version,
}: {
  screen: HTMLCanvasElement;
  video: HTMLVideoElement | null;
  state: React.RefObject<PhoneState>;
  version: number;
}) {
  const group = useRef<THREE.Group>(null);
  const parts = useParts("/models/phone.glb", PHONE_PARTS);
  const reduce = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const W = 1.25;
  const H = 2.62;
  const R = 0.2;
  const D = 0.12;

  const bodyGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2 + R, -H / 2);
    s.lineTo(W / 2 - R, -H / 2);
    s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R);
    s.lineTo(W / 2, H / 2 - R);
    s.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2);
    s.lineTo(-W / 2 + R, H / 2);
    s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R);
    s.lineTo(-W / 2, -H / 2 + R);
    s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 6,
      curveSegments: 24,
    });
    g.translate(0, 0, -D / 2);
    return g;
  }, []);

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(screen);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [screen]);

  // La vraie démo en vidéo, dès qu'elle joue ; sinon l'écran dessiné sur canvas. Chaque
  // image est recopiée dans un canvas à la taille de l'écran (plus sûr qu'une VideoTexture
  // sur les GPU mobiles), au plus 30 fois par seconde.
  const videoScreen = useMemo(() => {
    if (!video) return null;
    const canvas = document.createElement("canvas");
    canvas.width = screen.width;
    canvas.height = screen.height;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx: canvas.getContext("2d"), texture: t, last: 0 };
  }, [video, screen]);
  useEffect(() => () => videoScreen?.texture.dispose(), [videoScreen]);
  const screenMap = videoScreen?.texture ?? texture;

  const alpha = useMemo(() => {
    const m = document.createElement("canvas");
    m.width = 128;
    m.height = 268;
    const g = m.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, 128, 268);
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(0, 0, 128, 268, 18);
    g.fill();
    return new THREE.CanvasTexture(m);
  }, []);

  useEffect(() => {
    texture.needsUpdate = true;
  }, [texture, version]);

  // Une image de la vidéo n'est recopiée (et envoyée au GPU) que lorsqu'une NOUVELLE image est
  // décodée : plus de copies inutiles entre deux images de la vidéo (30 i/s → 30 copies, pas 60).
  const fresh = useRef(false);
  useEffect(() => {
    if (!video || !("requestVideoFrameCallback" in video)) return;
    let id = 0;
    const on = () => {
      fresh.current = true;
      id = video.requestVideoFrameCallback(on);
    };
    id = video.requestVideoFrameCallback(on);
    return () => video.cancelVideoFrameCallback(id);
  }, [video]);

  useFrame(({ clock }) => {
    if (videoScreen?.ctx && video && video.readyState >= 2) {
      const now = clock.elapsedTime;
      const supported = "requestVideoFrameCallback" in video;
      if (supported ? fresh.current : now - videoScreen.last > 1 / 30) {
        fresh.current = false;
        videoScreen.last = now;
        videoScreen.ctx.drawImage(video, 0, 0, videoScreen.canvas.width, videoScreen.canvas.height);
        videoScreen.texture.needsUpdate = true;
      }
    }
    const p = group.current;
    if (!p) return;
    const float = reduce ? 0 : Math.sin(clock.elapsedTime * 1.1) * 0.05;
    p.rotation.set(state.current.rx, state.current.ry, 0);
    p.position.y = state.current.y + float;
  });

  return (
    <group ref={group}>
      {parts ? (
        <>
          {/* Châssis en titane, verre avant et arrière, îlots, boutons : modèle Sculta
              (scripts/phone.sculta → public/models/phone.glb). */}
          <mesh geometry={parts.phone_frame}>
            <meshStandardMaterial
              color="#b8a98e"
              metalness={1}
              roughness={0.24}
              envMapIntensity={1.4}
            />
          </mesh>
          <mesh geometry={parts.phone_keys}>
            <meshStandardMaterial
              color="#a69884"
              metalness={1}
              roughness={0.3}
              envMapIntensity={1.2}
            />
          </mesh>
          <mesh geometry={parts.phone_glass}>
            <meshStandardMaterial
              color="#05070c"
              metalness={0.3}
              roughness={0.06}
              envMapIntensity={1.6}
            />
          </mesh>
          <mesh geometry={parts.phone_back}>
            <meshStandardMaterial
              color="#05070c"
              metalness={0.3}
              roughness={0.06}
              envMapIntensity={1.6}
            />
          </mesh>
          <mesh geometry={parts.phone_island}>
            <meshBasicMaterial color="#000" />
          </mesh>
          <mesh geometry={parts.phone_island_b}>
            <meshBasicMaterial color="#000" />
          </mesh>
        </>
      ) : (
        <mesh geometry={bodyGeo}>
          <meshStandardMaterial color="#2B140A" metalness={0.7} roughness={0.3} />
        </mesh>
      )}
      {/* Écran des deux côtés : pendant le tour complet, le dos montre le modèle suivant
          au lieu d'une plaque noire (sinon le téléphone semble disparaître). */}
      {[1, -1].map((side) => (
        <group key={side} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 0, parts ? 0.0675 : D / 2 + 0.032]}>
            <planeGeometry args={[W - 0.1, H - 0.1]} />
            <meshBasicMaterial map={screenMap} alphaMap={alpha} transparent toneMapped={false} />
          </mesh>
          {!parts && (
            <mesh position={[0, H / 2 - 0.13, D / 2 + 0.034]}>
              <planeGeometry args={[0.32, 0.07]} />
              <meshBasicMaterial color="#0b0f14" />
            </mesh>
          )}
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.62, 0]} scale={[1.1, 0.35, 1]}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color="#2B140A" transparent opacity={0.12} />
      </mesh>
    </group>
  );
}

/** Repli automatique en version plate si la 3D tient moins de 35 i/s. */
function Guard({ onLost }: { onLost: () => void }) {
  useGuard(true, () => {}, onLost);
  return null;
}

function CameraFit() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.position.z = size.width < 420 ? 8.4 : 7.2;
    camera.updateProjectionMatrix();
  }, [camera, size.width]);
  return null;
}

export default function PhoneScene({
  screen,
  video,
  state,
  version,
  onReady,
  onLost,
  onStep,
  active = true,
}: {
  /** false : le héro n'est plus à l'écran, on arrête de dessiner (économise le processeur). */
  active?: boolean;
  screen: HTMLCanvasElement;
  /** Vidéo de la démo prête à jouer (null : écran dessiné). */
  video: HTMLVideoElement | null;
  state: React.RefObject<PhoneState>;
  version: number;
  /** Premier rendu 3D fait : l'aperçu statique peut s'effacer. */
  onReady: () => void;
  /** Contexte WebGL perdu (fréquent sur Android en arrière-plan) : repli en version plate. */
  onLost: () => void;
  /** Accessoire mis en avant (0 enveloppe, 1 itinéraire, 2 RSVP) : allume la pastille HTML. */
  onStep: (i: number) => void;
}) {
  return (
    <Canvas
      camera={{ fov: 32, position: [0, 0, 7.2] }}
      dpr={[1, maxDpr()]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });
        requestAnimationFrame(() => requestAnimationFrame(onReady));
      }}
    >
      <AdaptiveQuality max={maxDpr()} />
      <Guard onLost={onLost} />
      <CameraFit />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 6]} intensity={1.6} />
      <pointLight position={[-3, -1, 2]} intensity={6} color="#D7C099" distance={12} />
      <pointLight position={[3, 2, -2]} intensity={5} color="#A8C7DE" distance={12} />
      <Props3D onStep={onStep} reduce={false} />
      <Phone screen={screen} video={video} state={state} version={version} />
    </Canvas>
  );
}
