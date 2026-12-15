"use client";

import { Link, usePathname } from "@/i18n/navigation";

/** Entrée du menu d'administration, avec la section en cours mise en évidence. */
export function AdminNavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
  return (
    <Link href={href} className="tab" aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}
