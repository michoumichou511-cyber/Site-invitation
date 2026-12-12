"use client";

import { useEffect, useState } from "react";
import { PhoneDemo } from "./PhoneDemo";

export type PersonalDemoLabels = {
  title: string;
  first: string;
  second: string;
  hint: string;
  fullscreen: string;
  orderWa: string;
  /** Message WhatsApp : {name} = modèle, {names} = prénoms saisis (peut être vide). */
  waMessage: string;
};

/**
 * Aperçu personnalisable : le visiteur tape ses prénoms et la vraie invitation de démo les
 * affiche (le serveur ne les accepte que sur les démos). Le bouton WhatsApp reprend le modèle
 * et les prénoms dans un message pré-rempli, que le visiteur envoie lui-même.
 */
export function PersonalDemo({
  src,
  title,
  waHref,
  labels,
  twoNames,
}: {
  src: string;
  title: string;
  /** Lien wa.me sans texte ; le message est ajouté ici selon les prénoms. */
  waHref: string;
  labels: PersonalDemoLabels;
  twoNames: boolean;
}) {
  const [n1, setN1] = useState("");
  const [n2, setN2] = useState("");
  const [live, setLive] = useState({ n1: "", n2: "" });

  // On attend la fin de la frappe : l'iframe ne se recharge pas à chaque lettre.
  useEffect(() => {
    const id = window.setTimeout(() => setLive({ n1: n1.trim(), n2: n2.trim() }), 700);
    return () => window.clearTimeout(id);
  }, [n1, n2]);

  const q = new URLSearchParams();
  if (live.n1) q.set("n1", live.n1);
  if (live.n2 && twoNames) q.set("n2", live.n2);
  const frameSrc = q.size ? `${src}${src.includes("?") ? "&" : "?"}${q}` : src;
  const names = [n1.trim(), twoNames ? n2.trim() : ""].filter(Boolean).join(" & ");
  const text = labels.waMessage.replace("{names}", names ? ` (${names})` : "");

  return (
    <div className="space-y-4">
      <fieldset className="tpl-try">
        <legend className="font-bold">{labels.title}</legend>
        <div className="flex flex-wrap gap-3">
          <label className="min-w-[8rem] flex-1">
            <span className="sr-only">{labels.first}</span>
            <input
              value={n1}
              onChange={(e) => setN1(e.target.value)}
              maxLength={20}
              placeholder={labels.first}
              autoComplete="off"
              className="tpl-input"
            />
          </label>
          {twoNames && (
            <label className="min-w-[8rem] flex-1">
              <span className="sr-only">{labels.second}</span>
              <input
                value={n2}
                onChange={(e) => setN2(e.target.value)}
                maxLength={20}
                placeholder={labels.second}
                autoComplete="off"
                className="tpl-input"
              />
            </label>
          )}
        </div>
        <p className="text-sm text-ink-soft">{labels.hint}</p>
      </fieldset>
      <PhoneDemo src={frameSrc} title={title} fullscreenLabel={labels.fullscreen} />
      <a
        href={`${waHref}?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener"
        className="btn btn-wa mx-auto flex w-full max-w-[340px]"
      >
        {labels.orderWa}
      </a>
    </div>
  );
}
