"use client";

import { useLocale, useTranslations } from "next-intl";
import { PROGRAM_TYPES } from "@/db/schema";
import { formatHijri } from "@/invitation/engine/dates";
import { todayInAlgiers } from "@/lib/orders/details";
import { algiersToUtc } from "@/lib/orders/draft";
import { retitle, withLandmark, type MomentDraft, type ProgramTitles } from "./details";
import { BilingualField, Field, ghostBtn, inputClass, secondaryBtn, TextField } from "./fields";
import { LandmarkField } from "./MoreInfo";
import { PlacePicker } from "./PlacePicker";

/** Étape 3 : date, heure et lieu de chaque moment. */
export function MomentsStep({
  events,
  errors,
  programTitles,
  onChange,
}: {
  events: MomentDraft[];
  errors: Record<string, string>;
  programTitles: ProgramTitles;
  onChange: (events: MomentDraft[]) => void;
}) {
  const t = useTranslations("order");
  const locale = useLocale() as "fr" | "ar";
  const labels = { fr: t("inFrench"), ar: t("inArabic") };
  return (
    <>
      <h1 className="text-[28px] text-cedar">{t("s3q")}</h1>
      {events.map((m, i) => {
        const set = (patch: Partial<typeof m>) =>
          onChange(events.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        const err = (f: string) => errors[`ev${i}.${f}`];
        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(m.date) && /^\d{2}:\d{2}$/.test(m.time);
        const hijri = validDate ? formatHijri(algiersToUtc(m.date, m.time), locale) : "";
        return (
          <fieldset key={i} className="space-y-4 rounded-card border border-wall bg-surface p-4">
            <legend className="px-1 font-bold text-cedar">{t("moment", { n: i + 1 })}</legend>
            <Field label={t("momentType")}>
              {(p) => (
                <select
                  {...p}
                  className={inputClass}
                  value={m.type}
                  onChange={(e) => {
                    const type = e.target.value as (typeof PROGRAM_TYPES)[number];
                    set({ type, title: retitle(m.title, type, programTitles) });
                  }}
                >
                  {PROGRAM_TYPES.map((p) => (
                    <option key={p} value={p}>
                      {t(`programTypes.${p}`)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <BilingualField
              label={t("momentTitle")}
              labels={labels}
              value={m.title}
              maxLength={60}
              error={err("title")}
              onChange={(title) => set({ title })}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t("date")}
                type="date"
                min={todayInAlgiers()}
                value={m.date}
                error={err("date")}
                onChange={(date) => set({ date })}
              />
              <TextField
                label={t("time")}
                type="time"
                value={m.time}
                error={err("time")}
                onChange={(time) => set({ time })}
              />
            </div>
            {hijri && <p className="text-sm text-ink-soft">{t("hijriPreview", { date: hijri })}</p>}
            <PlacePicker value={m} onPick={set} />
            <TextField
              label={t("venue")}
              value={m.venueName}
              maxLength={120}
              error={err("venueName")}
              onChange={(venueName) => set({ venueName })}
            />
            <TextField
              label={t("address")}
              value={m.address}
              maxLength={200}
              onChange={(address) => set({ address })}
            />
            <LandmarkField
              value={m.landmark}
              onChange={(landmark) => onChange(withLandmark(events, i, landmark))}
            />
            <TextField
              label={t("mapsUrl")}
              help={m.mapsUrl ? undefined : t("mapsHelp")}
              type="url"
              inputMode="url"
              dir="ltr"
              value={m.mapsUrl}
              error={err("mapsUrl")}
              onChange={(mapsUrl) => set({ mapsUrl })}
            />
            {events.length > 1 && (
              <button
                type="button"
                className={ghostBtn}
                onClick={() => onChange(events.filter((_, j) => j !== i))}
              >
                {t("removeMoment")}
              </button>
            )}
          </fieldset>
        );
      })}
      {events.length < 6 && (
        <button
          type="button"
          className={secondaryBtn}
          onClick={() =>
            onChange([
              ...events,
              {
                ...events[events.length - 1],
                type: "henne",
                title: { ...programTitles.henne },
              },
            ])
          }
        >
          {t("addMoment")}
        </button>
      )}
    </>
  );
}
