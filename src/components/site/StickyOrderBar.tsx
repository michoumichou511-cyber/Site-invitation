"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SITE, waLink } from "@/config/site";
import { Link, usePathname } from "@/i18n/navigation";

/** Pages où la barre gênerait (formulaires, espace client) : on garde le seul bouton WhatsApp. */
const HIDDEN_ON = ["/commander", "/suivi", "/compte", "/connexion"];

/**
 * Barre fixée en bas sur téléphone : « Créer mon invitation · dès 2 500 DA » + WhatsApp.
 * Apparaît après le premier écran pour ne pas couvrir le héro. Remplace la bulle
 * WhatsApp flottante sur mobile (UI_UX : rien ne doit cacher un bouton).
 */
export function StickyOrderBar({ cta, from }: { cta: string; from: string }) {
  // `from` arrive déjà rédigé (« dès 2 500 DA ») : textes du serveur, pas de namespace en plus.
  const c = useTranslations("common");
  const pathname = usePathname();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    const first = requestAnimationFrame(onScroll);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("scroll", onScroll);
    };
  }, []);

  const wa = waLink(SITE.whatsapp, c("whatsappMessage"));
  // Formulaires et haut de page : seulement la petite bulle WhatsApp, comme avant.
  if (HIDDEN_ON.some((p) => pathname.startsWith(p)) || !shown)
    return (
      <a
        href={wa}
        target="_blank"
        rel="noopener"
        aria-label={c("whatsappUs")}
        className="fixed end-4 bottom-4 z-30 grid size-12 place-items-center rounded-full bg-whatsapp text-white shadow-float md:hidden"
      >
        <WaIcon />
      </a>
    );

  return (
    <div className="bar-in fixed inset-x-0 bottom-0 z-30 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="flex items-center gap-2 rounded-full bg-night p-1.5 shadow-float ring-1 ring-[var(--hairline-night)]">
        <Link
          href="/commander"
          className="sheen flex min-h-12 flex-1 items-center justify-between gap-2 rounded-full bg-sea ps-5 pe-4 text-white"
        >
          <span className="font-bold whitespace-nowrap">{cta}</span>
          <span className="text-sm whitespace-nowrap opacity-90">{from}</span>
        </Link>
        <a
          href={wa}
          target="_blank"
          rel="noopener"
          aria-label={c("whatsappUs")}
          className="grid size-12 flex-none place-items-center rounded-full bg-whatsapp text-white"
        >
          <WaIcon />
        </a>
      </div>
    </div>
  );
}

function WaIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2z" />
    </svg>
  );
}
