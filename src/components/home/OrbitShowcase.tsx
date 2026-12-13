"use client";

import dynamic from "next/dynamic";
import { SceneShowcase, type SceneProps } from "./SceneShowcase";

const Orbit3D = dynamic(() => import("./OrbitShowcase3D"), { ssr: false });

type Extra = { cards: string[] };

function Scene(p: SceneProps<Extra>) {
  return <Orbit3D {...p} />;
}

/** « Quatre étapes » : l'anneau d'invitations autour de l'emblème Lou'lou'a, au défilement. */
export function OrbitShowcase(props: {
  title: string;
  steps: { title: string; text: string }[];
  cards: string[];
  rtl: boolean;
}) {
  return (
    <SceneShowcase
      id="etapes"
      className="orbit3d"
      hue="212"
      title={props.title}
      steps={props.steps}
      rtl={props.rtl}
      Scene={Scene}
      extra={{ cards: props.cards }}
      dir="/orbit"
      framesD={72}
      framesM={60}
    />
  );
}
