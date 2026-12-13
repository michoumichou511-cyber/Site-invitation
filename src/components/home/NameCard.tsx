"use client";

import { useState } from "react";
import { Emblem } from "@/components/site/Emblem";
import { Link } from "@/i18n/navigation";

export type NameCardLabels = {
  title: string;
  lead: string;
  first: string;
  second: string;
  sample1: string;
  sample2: string;
  kicker: string;
  order: string;
  wa: string;
  /** Message WhatsApp : {names} = prénoms saisis. */
  waMessage: string;
};

/**
 * « Essayez avec vos prénoms » : le visiteur tape, la carte en relief les écrit aussitôt ; il
 * peut ensuite créer son invitation ou envoyer un message WhatsApp pré-rempli (envoyé par lui).
 */
export function NameCard({ labels, waHref }: { labels: NameCardLabels; waHref: string }) {
  const [n1, setN1] = useState("");
  const [n2, setN2] = useState("");
  const names = [n1.trim(), n2.trim()].filter(Boolean).join(" & ");
  const input = (value: string, set: (v: string) => void, label: string) => (
    <label className="min-w-[9rem] flex-1">
      <span className="sr-only">{label}</span>
      <input
        value={value}
        onChange={(e) => set(e.target.value)}
        maxLength={20}
        placeholder={label}
        autoComplete="off"
        className="tpl-input"
      />
    </label>
  );
  return (
    <section data-hue="40" className="mx-auto max-w-site px-4 py-20 md:py-28">
      <div className="namecard">
        <div className="space-y-5">
          <h2 className="h-section">{labels.title}</h2>
          <p className="max-w-[40ch] text-ink-soft">{labels.lead}</p>
          <div className="flex flex-wrap gap-3">
            {input(n1, setN1, labels.first)}
            {input(n2, setN2, labels.second)}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/commander" className="btn btn-gold sheen px-7">
              {labels.order}
            </Link>
            <a
              href={`${waHref}?text=${encodeURIComponent(
                labels.waMessage.replace("{names}", names ? ` (${names})` : ""),
              )}`}
              target="_blank"
              rel="noopener"
              className="btn btn-ghost px-6"
            >
              {labels.wa}
            </a>
          </div>
        </div>
        <div className="namecard-stage">
          <div className="namecard-card" data-tilt="">
            <Emblem className="namecard-emblem" />
            <p className="namecard-kicker">{labels.kicker}</p>
            <p className="namecard-names" aria-live="polite">
              <span>{n1.trim() || labels.sample1}</span>
              <i>&amp;</i>
              <span>{n2.trim() || labels.sample2}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
