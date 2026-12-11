/** Icônes en ligne des fonctionnalités (pas de librairie : JavaScript du site minimal). */
const PATHS: Record<string, string> = {
  open: "M3 9l9 6 9-6M3 9v10h18V9M3 9l9-6 9 6",
  lang: "M4 5h9M8.5 3v2M6 5c.8 3.2 3 6 6 8M11 5c-.8 3-3 6-7 8M14 21l4.5-11L23 21M15.8 17h5.4",
  rsvp: "M5 12.5l4.5 4.5L19 7M3 3h18v18H3z",
  guests:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  whatsapp: "M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z",
  place:
    "M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  book: "M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4zM4 16a4 4 0 0 1 4-4h12",
  image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M9 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
};

export function FeatureIcon({ name }: { name: keyof typeof PATHS | string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name] ?? PATHS.open} pathLength={1} />
    </svg>
  );
}
