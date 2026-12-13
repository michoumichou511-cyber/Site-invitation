"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { submitYouyou } from "@/actions/submitYouyou";
import { createConfetti } from "../engine/confetti";
import { Turnstile } from "../engine/Turnstile";
import type { SectionProps } from "./types";

const MAX_MS = 8000;
const BARS = 24;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

type State = "idle" | "recording" | "review" | "sending" | "done" | "error" | "mic";

/**
 * La zaghrouta collective : l'invité enregistre un youyou (8 s), le réécoute et l'envoie aux
 * mariés. Des barres bougent avec sa voix ; à l'envoi, pluie de fête. Le micro n'est demandé
 * qu'au premier toucher et coupé dès la fin de l'enregistrement.
 */
export function Youyou({ vm, lang, t }: SectionProps) {
  const [state, setState] = useState<State>("idle");
  const [name, setName] = useState(vm.guest?.name ?? "");
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [demo, setDemo] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const onToken = useCallback((tk: string | null) => setToken(tk), []);
  const bars = useRef<HTMLDivElement>(null);
  const stop = useRef<() => void>(() => {});
  const sky = useRef<HTMLCanvasElement>(null);
  const party = useRef<ReturnType<typeof createConfetti>>(null);

  useEffect(
    () => () => {
      stop.current();
      party.current?.destroy();
    },
    [],
  );
  useEffect(() => () => void (clip && URL.revokeObjectURL(clip.url)), [clip]);

  if (vm.preview) return null;

  const record = async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("mic");
      return;
    }
    const type = TYPES.find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, {
      mimeType: type,
      audioBitsPerSecond: 32_000,
    });
    const parts: Blob[] = [];
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 64;
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;
    const draw = () => {
      analyser.getByteFrequencyData(data);
      const els = bars.current?.children;
      if (els) {
        for (let i = 0; i < els.length; i++) {
          const v = data[i % data.length] / 255;
          (els[i] as HTMLElement).style.transform = `scaleY(${(0.12 + v * 0.88).toFixed(2)})`;
        }
      }
      raf = requestAnimationFrame(draw);
    };
    const timer = window.setTimeout(() => stop.current(), MAX_MS);
    stop.current = () => {
      window.clearTimeout(timer);
      if (rec.state !== "inactive") rec.stop();
    };
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((tr) => tr.stop());
      void audio.close();
      const blob = new Blob(parts, { type: rec.mimeType.split(";")[0] });
      setClip({ blob, url: URL.createObjectURL(blob) });
      setState("review");
    };
    rec.start();
    setState("recording");
    draw();
  };

  const send = async () => {
    if (!clip || !name.trim()) return;
    setState("sending");
    const form = new FormData();
    form.set("slug", vm.slug);
    form.set("code", vm.guest?.code ?? "");
    form.set("name", name.trim());
    form.set("turnstile", token ?? "");
    form.set("audio", clip.blob, "youyou");
    try {
      const res = await submitYouyou(form);
      if (!res.ok) return setState("error");
      setDemo(res.demo);
      setState("done");
      if (sky.current) {
        party.current ??= createConfetti(sky.current, ["#f9dc8a", "#f4a3b4", "#d9b3ff", "#fff1c9"]);
        party.current.burst(0.7);
      }
    } catch {
      setState("error");
    }
  };

  return (
    <section className="inv-reveal inv-paper youyou" aria-labelledby="h-youyou">
      <canvas ref={sky} className="youyou-sky" aria-hidden="true" />
      <h2 id="h-youyou">{t("youyouTitle")}</h2>
      <p>{t("youyouLead")}</p>

      <div
        ref={bars}
        className={`youyou-bars ${state === "recording" ? "is-live" : ""}`}
        aria-hidden="true"
      >
        {Array.from({ length: BARS }, (_, i) => (
          <i key={i} />
        ))}
      </div>

      {(state === "idle" || state === "mic") && (
        <button type="button" className="youyou-mic" onClick={record}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
          <span>{t("youyouRecord")}</span>
        </button>
      )}
      {state === "recording" && (
        <button type="button" className="youyou-mic is-rec" onClick={() => stop.current()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="7" width="10" height="10" rx="2" />
          </svg>
          <span>{t("youyouStop")}</span>
        </button>
      )}
      {state === "mic" && (
        <p className="inv-error" role="alert">
          {t("youyouMic")}
        </p>
      )}

      {clip && (state === "review" || state === "sending" || state === "error") && (
        <div className="youyou-review">
          <audio controls src={clip.url} />
          <div className="inv-field">
            <label htmlFor="y-name">{t("yourName")}</label>
            <input
              id="y-name"
              autoComplete="name"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {vm.turnstileSiteKey && (
            <Turnstile siteKey={vm.turnstileSiteKey} lang={lang} onToken={onToken} />
          )}
          <button
            type="button"
            className="inv-btn is-solid"
            disabled={state === "sending" || !name.trim()}
            onClick={send}
          >
            {state === "sending" ? t("sending") : t("youyouSend")}
          </button>
          <button type="button" className="inv-btn" onClick={record}>
            {t("youyouRedo")}
          </button>
          {state === "error" && (
            <p className="inv-error" role="alert">
              {t("error")}
            </p>
          )}
        </div>
      )}

      {state === "done" && (
        <p className="inv-notice" role="status">
          {demo ? t("youyouDemo") : t("youyouDone")}
        </p>
      )}
    </section>
  );
}
