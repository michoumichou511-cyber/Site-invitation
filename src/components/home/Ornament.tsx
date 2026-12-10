/** Étoile à 8 branches entre deux filets : séparateur décoratif, masqué aux lecteurs d'écran. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 16"
      className={`h-4 w-[120px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <path d="M0 8h44M76 8h44" opacity=".55" />
      <g transform="translate(60 8)">
        <rect x="-4.5" y="-4.5" width="9" height="9" />
        <rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(45)" />
      </g>
    </svg>
  );
}
