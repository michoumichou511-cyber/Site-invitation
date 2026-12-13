"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Photos de la commande : on les réordonne en les faisant glisser (souris ou doigt), et une
 * photo retirée peut être rétablie pendant 6 secondes (« Annuler »).
 */
export function PhotoGrid({
  photos,
  onChange,
  labels,
}: {
  photos: string[];
  onChange: (next: string[]) => void;
  labels: { remove: string; removed: string; undo: string; drag: string };
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const [removed, setRemoved] = useState<{ src: string; at: number } | null>(null);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!removed) return;
    const id = window.setTimeout(() => setRemoved(null), 6000);
    return () => window.clearTimeout(id);
  }, [removed]);

  const move = (x: number, y: number) => {
    if (drag === null) return;
    const over = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-photo]");
    if (!over || !grid.current?.contains(over)) return;
    const to = Number(over.dataset.photo);
    if (to === drag) return;
    const next = [...photos];
    next.splice(to, 0, ...next.splice(drag, 1));
    onChange(next);
    setDrag(to);
  };

  return (
    <div className="space-y-2">
      <div ref={grid} className="grid grid-cols-3 gap-3">
        {photos.map((src, i) => (
          <div
            key={src.slice(-64)}
            data-photo={i}
            className={`photo-item relative ${drag === i ? "is-dragged" : ""}`}
            onPointerDown={(e) => {
              if ((e.target as Element).closest("button")) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag(i);
            }}
            onPointerMove={(e) => move(e.clientX, e.clientY)}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local */}
            <img
              src={src}
              alt=""
              draggable={false}
              className="aspect-[3/4] w-full rounded-t-full object-cover"
            />
            <button
              type="button"
              aria-label={labels.remove}
              className="absolute end-1 top-1 grid size-12 place-items-center rounded-full bg-surface/90 text-danger"
              onClick={() => {
                setRemoved({ src, at: i });
                onChange(photos.filter((_, j) => j !== i));
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      {photos.length > 1 && <p className="text-sm text-ink-soft">{labels.drag}</p>}
      <div role="status">
        {removed && (
          <p className="undo-toast">
            <span>{labels.removed}</span>
            <button
              type="button"
              onClick={() => {
                const next = [...photos];
                next.splice(removed.at, 0, removed.src);
                onChange(next.slice(0, 3));
                setRemoved(null);
              }}
            >
              {labels.undo}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
