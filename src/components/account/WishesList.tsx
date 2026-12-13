"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { moderateWish } from "@/actions/client/answers";
import { secondaryBtn } from "@/components/order/fields";
import { useRouter } from "@/i18n/navigation";

export function WishesList({
  invitationId,
  wishes,
}: {
  invitationId: string;
  wishes: { id: string; name: string; message: string; approved: boolean; voice: boolean }[];
}) {
  const t = useTranslations("account.wishes");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <h1 className="text-[28px] text-cedar">{t("title")}</h1>
      {wishes.length === 0 && (
        <p className="rounded-card bg-surface p-6 text-ink-soft">{t("empty")}</p>
      )}
      <Chorus ids={wishes.filter((w) => w.voice && w.approved).map((w) => w.id)} />
      <ul className="space-y-2">
        {wishes.map((w) => (
          <li
            key={w.id}
            className={`flex flex-wrap items-start justify-between gap-3 rounded-card bg-surface p-4 ${w.approved ? "" : "opacity-60"}`}
          >
            <span>
              <b>{w.name}</b>
              {!w.approved && <span className="ms-2 text-sm text-danger">{t("hidden")}</span>}
              <span className="block whitespace-pre-line">{w.message}</span>
              {w.voice && <audio controls preload="none" src={`/api/youyou/${w.id}`} />}
            </span>
            <button
              className={secondaryBtn}
              disabled={pending}
              onClick={() =>
                start(
                  async () =>
                    void (await moderateWish(invitationId, w.id, !w.approved), router.refresh()),
                )
              }
            >
              {w.approved ? t("hide") : t("show")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tous les youyous gardés, joués ensemble avec un léger décalage : une vraie zaghrouta. */
function Chorus({ ids }: { ids: string[] }) {
  const t = useTranslations("account.wishes");
  const [playing, setPlaying] = useState(false);
  const context = useRef<AudioContext | null>(null);
  if (ids.length === 0) return null;

  const stop = () => {
    void context.current?.close();
    context.current = null;
    setPlaying(false);
  };
  const play = async () => {
    const ctx = new AudioContext();
    context.current = ctx;
    setPlaying(true);
    const clips = await Promise.all(
      ids.slice(0, 40).map(async (id) => {
        try {
          const res = await fetch(`/api/youyou/${id}`);
          return await ctx.decodeAudioData(await res.arrayBuffer());
        } catch {
          return null; // format non lu par ce navigateur : on passe au suivant
        }
      }),
    );
    if (context.current !== ctx) return;
    let end = 0;
    clips.forEach((clip, i) => {
      if (!clip) return;
      const node = ctx.createBufferSource();
      node.buffer = clip;
      node.connect(ctx.destination);
      const at = i * 0.35;
      node.start(ctx.currentTime + at);
      end = Math.max(end, at + clip.duration);
    });
    window.setTimeout(() => context.current === ctx && stop(), end * 1000 + 200);
  };

  return (
    <button type="button" className={secondaryBtn} onClick={playing ? stop : play}>
      {playing ? t("stopAll") : t("listenAll", { count: ids.length })}
    </button>
  );
}
