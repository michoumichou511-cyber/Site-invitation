"use client";

import { Link, usePathname } from "@/i18n/navigation";

/** Lien de l'en-tête : marque la page en cours et referme le menu mobile après le clic. */
export function NavLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      className={className}
      aria-current={pathname.startsWith(href) ? "page" : undefined}
      onClick={(e) => e.currentTarget.closest("details")?.removeAttribute("open")}
    >
      {children}
    </Link>
  );
}
