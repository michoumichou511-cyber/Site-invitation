import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * En-têtes de sécurité pour toutes les pages. Volontairement sans règle sur les scripts et les
 * styles (Turnstile, Web Analytics, scripts de Next) : on bloque l'intégration du site dans la
 * page d'un autre (clickjacking), les <base> et <form> détournés, les plugins, le changement de
 * type de fichier, et on coupe les capteurs dont personne n'a besoin (le micro reste permis pour le youyou).
 */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // Micro (youyou des invités) et position (choix du lieu) : seulement sur notre propre site.
    value:
      "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Content-Security-Policy",
    value:
      "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; upgrade-insecure-requests",
  },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  // Nos fichiers ne peuvent pas être intégrés par un autre site (vol de bande passante, fuite).
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

const nextConfig: NextConfig = {
  // Ne pas annoncer la technologie du serveur.
  poweredByHeader: false,
  // Images déjà compressées en WebP à l'envoi : pas d'optimisation payante.
  images: { unoptimized: true },
  // Commande : jusqu'à 3 photos (WebP compressées) + une musique MP3 (3 Mo).
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  async redirects() {
    return [
      { source: "/", destination: "/fr", permanent: false },
      // Démo plein écran d'un modèle du catalogue.
      { source: "/demo/:slug", destination: "/i/demo-:slug", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Invitations privées : jamais indexées.
        source: "/i/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);

// Donne accès aux bindings Cloudflare (D1, KV) pendant `next dev`.
if (process.env.NODE_ENV === "development") {
  void initOpenNextCloudflareForDev();
}
