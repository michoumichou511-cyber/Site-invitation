"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

/** Lecteur de QR du navigateur (Chrome sur Android) ; ailleurs, on cherche l'invité par son nom. */
export const qrReader = () =>
  (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;

/** Caméra arrière : chaque QR lu est transmis une fois, puis la lecture continue. */
export function QrScanner({ onRead }: { onRead: (text: string) => void }) {
  const t = useTranslations("account.entry");
  const video = useRef<HTMLVideoElement>(null);
  const read = useRef(onRead);
  const [error, setError] = useState(false);
  useEffect(() => {
    read.current = onRead;
  });

  useEffect(() => {
    const Reader = qrReader();
    let stream: MediaStream | undefined;
    let timer = 0;
    let stopped = false;
    let last = "";
    (async () => {
      try {
        if (!Reader) throw new Error("no reader");
        const reader = new Reader({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        const el = video.current;
        if (stopped || !el) return stream.getTracks().forEach((track) => track.stop());
        el.srcObject = stream;
        await el.play();
        const look = async () => {
          if (stopped) return;
          const [code] = await reader.detect(el).catch(() => []);
          if (code && code.rawValue !== last) {
            last = code.rawValue;
            read.current(last);
          }
          timer = window.setTimeout(look, 250);
        };
        void look();
      } catch {
        if (!stopped) setError(true);
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (error)
    return (
      <p role="alert" className="rounded-card bg-danger/10 p-4 text-danger">
        {t("cameraError")}
      </p>
    );
  return (
    <video
      ref={video}
      muted
      playsInline
      aria-label={t("scanning")}
      className="mx-auto aspect-square w-full max-w-sm rounded-card bg-black object-cover"
    />
  );
}
