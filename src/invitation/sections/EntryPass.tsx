"use client";

import { useEffect, useState } from "react";
import type { SectionProps } from "./types";

/** QR d'entrée (pack Prestige) : le lien personnel de l'invité, lu à la porte par la famille. */
export function EntryPass({ vm, t }: Pick<SectionProps, "vm" | "t">) {
  const code = vm.entryPass ? vm.guest?.code : undefined;
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!code) return;
    let live = true;
    // Chargé seulement une fois la réponse donnée : rien de plus au premier affichage.
    import("qrcode")
      .then((QR) =>
        QR.toDataURL(`${location.origin}/i/${vm.slug}/${code}`, { width: 480, margin: 2 }),
      )
      .then((url) => live && setSrc(url))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [code, vm.slug]);
  if (!code) return null;
  return (
    <figure className="inv-pass">
      {/* eslint-disable-next-line @next/next/no-img-element -- image fabriquée dans le navigateur */}
      {src ? <img src={src} alt={t("passAlt")} width={190} height={190} /> : <span />}
      <figcaption>{t("passHelp")}</figcaption>
    </figure>
  );
}
