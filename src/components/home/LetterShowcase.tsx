"use client";

import dynamic from "next/dynamic";
import type { LetterCard } from "./LetterShowcase3D";
import { SceneShowcase, type SceneProps } from "./SceneShowcase";

const Letter3D = dynamic(() => import("./LetterShowcase3D"), { ssr: false });

function Scene({ extra, ...p }: SceneProps<LetterCard>) {
  return <Letter3D {...p} card={extra} />;
}

/** « Regarde ton invitation se créer » : la lettre 3D qui se décompose, se scelle, s'ouvre. */
export function LetterShowcase(props: {
  title: string;
  steps: { title: string; text: string }[];
  card: LetterCard;
  rtl: boolean;
}) {
  return (
    <SceneShowcase
      id="creation"
      className="letter3d"
      hue="285"
      title={props.title}
      steps={props.steps}
      rtl={props.rtl}
      Scene={Scene}
      extra={props.card}
      dir="/letter"
      framesD={84}
      framesM={72}
    />
  );
}
