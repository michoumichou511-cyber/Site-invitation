"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

const BOUTON =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 font-bold transition-transform duration-150 active:scale-[0.98]";

/** Invitation prête : l'acheteur l'envoie lui-même (WhatsApp, lien, QR code). Aucun envoi automatique. */
export function ShareInvitation({ path }: { path: string }) {
  const t = useTranslations("order.share");
  const locale = useLocale();
  const [etat, setEtat] = useState<"" | "copied" | "copyFailed" | "qrFailed">("");
  // Le lien complet n'existe que dans le navigateur (adresse réelle du site).
  const lien = () => new URL(path, location.origin).href;

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(lien());
      setEtat("copied");
    } catch {
      setEtat("copyFailed");
    }
  };
  const qr = async () => {
    try {
      const QR = await import("qrcode");
      const a = document.createElement("a");
      a.href = await QR.toDataURL(lien(), { width: 1200, margin: 3 });
      a.download = "invitation-qr.png";
      a.click();
      setEtat("");
    } catch {
      setEtat("qrFailed");
    }
  };

  return (
    <section className="sheet-card space-y-3" aria-labelledby="partage-titre">
      <h2 id="partage-titre" className="text-xl text-cedar">
        {t("title")}
      </h2>
      <p className="text-ink-soft">{t("lead")}</p>
      <button
        type="button"
        className={`${BOUTON} bg-zellige text-white`}
        onClick={() =>
          window.open(
            `https://wa.me/?text=${encodeURIComponent(t("message", { link: lien() }))}`,
            "_blank",
            "noopener",
          )
        }
      >
        {t("whatsapp")}
      </button>
      <button type="button" className={`${BOUTON} border border-sea text-sea`} onClick={copier}>
        {t("copy")}
      </button>
      <button type="button" className={`${BOUTON} border border-sea text-sea`} onClick={qr}>
        {t("qr")}
      </button>
      <p role="status" className="min-h-6 text-center text-sm">
        {etat && t(etat)}
        {etat === "copyFailed" && (
          <span dir="ltr" lang={locale} className="block break-all select-all">
            {lien()}
          </span>
        )}
      </p>
    </section>
  );
}
