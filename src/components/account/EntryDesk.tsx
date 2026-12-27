"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition } from "react";
import { checkInGuest, undoCheckIn } from "@/actions/client/checkin";
import { inputClass, primaryBtn, secondaryBtn } from "@/components/order/fields";
import { useRouter } from "@/i18n/navigation";
import { guestCodeFrom } from "@/lib/guests/entry";
import { QrScanner, qrReader } from "./QrScanner";

export type EntryGuest = {
  id: string;
  name: string;
  group: string | null;
  maxSeats: number;
  /** Personnes attendues : réponse de l'invité, sinon toutes ses places. */
  expected: number;
  answer: "oui" | "non" | "peut_etre" | null;
  /** Personnes entrées ; null = pas encore arrivé. */
  seatsIn: number | null;
};

type Notice = { tone: "ok" | "warn" | "bad"; text: string };
const TONES = {
  ok: "bg-zellige/15 text-zellige",
  warn: "bg-brass/25 text-cedar",
  bad: "bg-danger/10 text-danger",
};
const noChange = () => () => {};

/** Entrée de la fête : on scanne le QR de l'invité ou on cherche son nom, puis on le marque arrivé. */
export function EntryDesk({
  invitationId,
  guests,
}: {
  invitationId: string;
  guests: EntryGuest[];
}) {
  const t = useTranslations("account.entry");
  const router = useRouter();
  const [scan, setScan] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, start] = useTransition();
  const canScan = useSyncExternalStore(
    noChange,
    () => Boolean(qrReader()),
    () => true,
  );

  const arrived = guests.filter((g) => g.seatsIn !== null);
  const people = arrived.reduce((sum, g) => sum + (g.seatsIn ?? 0), 0);
  const expected = guests.reduce((sum, g) => sum + g.expected, 0);
  const wanted = query.trim().toLowerCase();
  const visible = guests
    .filter((g) => !wanted || g.name.toLowerCase().includes(wanted))
    .slice(0, 60);

  const enter = (guest: { code: string } | { id: string }, seats?: number) =>
    start(async () => {
      try {
        const r = await checkInGuest({ invitationId, guest, seats });
        setNotice(
          !r.ok
            ? { tone: "bad", text: t(r.error) }
            : r.again
              ? { tone: "warn", text: t("again", { name: r.name }) }
              : { tone: "ok", text: t("welcome", { name: r.name, seats: r.seats }) },
        );
        router.refresh();
      } catch {
        setNotice({ tone: "bad", text: t("offline") });
      }
    });

  const undo = (g: EntryGuest) =>
    start(async () => {
      try {
        await undoCheckIn(invitationId, g.id);
        setNotice({ tone: "warn", text: t("undone", { name: g.name }) });
        router.refresh();
      } catch {
        setNotice({ tone: "bad", text: t("offline") });
      }
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] text-cedar">{t("title")}</h1>
        <p className="mt-1 text-ink-soft">{t("help")}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-card bg-surface p-4">
          <dt className="text-sm text-ink-soft">{t("inside")}</dt>
          <dd className="text-3xl font-bold text-zellige" data-testid="entry-inside">
            {people}
          </dd>
        </div>
        <div className="rounded-card bg-surface p-4">
          <dt className="text-sm text-ink-soft">{t("expected")}</dt>
          <dd className="text-3xl font-bold text-sea">{expected}</dd>
        </div>
      </dl>

      {canScan ? (
        <button className={`${primaryBtn} w-full`} onClick={() => setScan((s) => !s)}>
          {t(scan ? "stopScan" : "scan")}
        </button>
      ) : (
        <p className="rounded-card bg-surface p-4 text-ink-soft">{t("noScan")}</p>
      )}
      <div aria-live="assertive">
        {notice && (
          <p
            className={`rounded-card p-4 text-lg font-bold ${TONES[notice.tone]}`}
            data-testid="entry-notice"
          >
            {notice.text}
          </p>
        )}
      </div>
      {scan && (
        <QrScanner
          onRead={(text) => {
            const code = guestCodeFrom(text);
            if (code) enter({ code });
            else setNotice({ tone: "bad", text: t("unknown") });
          }}
        />
      )}

      <input
        className={inputClass}
        type="search"
        placeholder={t("search")}
        aria-label={t("search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {guests.length === 0 && (
        <p className="rounded-card border border-dashed border-brass p-8 text-center text-ink-soft">
          {t("empty")}
        </p>
      )}
      <ul className="divide-y divide-wall rounded-card bg-surface">
        {visible.map((g) => (
          <li
            key={g.id}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
            data-testid="entry-guest"
          >
            <div className="min-w-0">
              <b className="[overflow-wrap:anywhere]">{g.name}</b>
              <span className="block text-sm text-ink-soft">
                {[
                  g.group,
                  g.seatsIn !== null
                    ? t("came", { seats: g.seatsIn })
                    : t("seats", { seats: g.expected || g.maxSeats }),
                  g.answer === "non" && t("saidNo"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            {g.seatsIn === null ? (
              <button
                className={primaryBtn}
                disabled={pending}
                onClick={() => enter({ id: g.id }, g.expected || g.maxSeats)}
              >
                {t("arrived")}
              </button>
            ) : (
              <button className={secondaryBtn} disabled={pending} onClick={() => undo(g)}>
                {t("undo")}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
