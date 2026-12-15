"use client";

import { Link, usePathname } from "@/i18n/navigation";

export type BottomNavLabels = {
  home: string;
  models: string;
  create: string;
  pricing: string;
  whatsapp: string;
  menu: string;
};

/** Pages qui ont déjà leur propre barre d'action en bas. */
const OWN_BAR = /^\/(commander|modeles\/(?!c\/)[^/]+)/;

const ICONS = {
  home: "M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5",
  models: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  create: "M12 5v14M5 12h14",
  pricing: "M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01",
  whatsapp:
    "M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3zm-3 5.2c.3-.6 1-.5 1.3-.3l1 2.3-.8 1c.8 1.6 1.9 2.6 3.5 3.4l.8-1 2.3 1.1c.2 1.3-1.1 2-2.1 1.9-3.3-.4-6.3-3.6-6.4-5.9 0-1 .1-1.900.4-2.500z",
};

/**
 * Navigation principale sur téléphone : cinq destinations au plus, icône et libellé,
 * page en cours mise en évidence. Remplace la bulle WhatsApp posée sur le contenu.
 */
export function BottomNav({ labels, waHref }: { labels: BottomNavLabels; waHref: string }) {
  const pathname = usePathname();
  if (OWN_BAR.test(pathname)) return null;

  const item = (key: "home" | "models" | "pricing", href: string) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link href={href} className="bnav-item" aria-current={active ? "page" : undefined}>
        <Icon d={ICONS[key]} />
        <span>{labels[key]}</span>
      </Link>
    );
  };

  return (
    <nav className="bnav md:hidden print:hidden" aria-label={labels.menu}>
      {item("home", "/")}
      {item("models", "/modeles")}
      <Link href="/commander" className="bnav-item bnav-main">
        <span className="bnav-plus">
          <Icon d={ICONS.create} />
        </span>
        <span>{labels.create}</span>
      </Link>
      {item("pricing", "/tarifs")}
      <a href={waHref} target="_blank" rel="noopener" className="bnav-item">
        <Icon d={ICONS.whatsapp} />
        <span>{labels.whatsapp}</span>
      </a>
    </nav>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
