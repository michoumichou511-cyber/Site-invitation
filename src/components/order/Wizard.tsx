"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SITE, waLink } from "@/config/site";
import { EVENT_TYPES } from "@/db/schema";
import { useRouter } from "@/i18n/navigation";
import { THEMES } from "@/invitation/themes";
import { lirePrenom } from "@/components/home/casbah/cartePartagee";
import { COUPLE_EVENTS, todayInAlgiers } from "@/lib/orders/details";
import { draftEventSchema } from "@/lib/orders/draft";
import type { Pack } from "@/lib/orders/pricing";
import { detailErrors, type DetailErrors, type ProgramTitles } from "./details";
import {
  autoInitials,
  emptyDraft,
  saveDraft,
  setMusicFile,
  useDraft,
  type EventType,
} from "./draft";
import {
  BilingualField,
  Choice,
  primaryBtn,
  secondaryBtn,
  ghostBtn,
  TextField,
  Toggle,
} from "./fields";
import { MediaStep } from "./MediaStep";
import { MomentsStep } from "./MomentsStep";
import { MoreInfo } from "./MoreInfo";

export type WizardTemplate = {
  slug: string;
  name: { fr: string; ar: string };
  eventTypes: EventType[];
  previewImage: string;
};

export function Wizard({
  templates,
  initialModel,
  initialPack,
  programTitles,
}: {
  templates: WizardTemplate[];
  initialModel?: string;
  initialPack?: Pack;
  programTitles: ProgramTitles;
}) {
  const t = useTranslations("order");
  const ev = useTranslations("events");
  const locale = useLocale() as "fr" | "ar";
  const router = useRouter();
  const { draft, update } = useDraft();
  const [step, setStep] = useState(0);
  // Sens du dernier changement d'étape : la nouvelle arrive du bon côté.
  const [dir, setDir] = useState<"next" | "back">("next");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const top = useRef<HTMLDivElement>(null);

  // Premier passage (ou modèle choisi depuis une fiche) : brouillon initialisé.
  useEffect(() => {
    if (draft === undefined) return;
    const model = templates.find((m) => m.slug === initialModel);
    if (!draft) {
      const d = emptyDraft(model?.slug ?? "", model?.eventTypes[0] ?? "mariage");
      // Le prénom écrit sur l'enveloppe de l'accueil est déjà rempli.
      const prenom = lirePrenom();
      if (prenom) d.names.first[/[\u0600-\u06ff]/.test(prenom) ? "ar" : "fr"] = prenom;
      if (initialPack) d.pack = initialPack;
      saveDraft(d);
      return;
    }
    if (initialPack && draft.pack !== initialPack) update({ pack: initialPack });
    if (model && draft.templateSlug !== model.slug) {
      update({
        templateSlug: model.slug,
        eventType: model.eventTypes.includes(draft.eventType)
          ? draft.eventType
          : model.eventTypes[0],
      });
    }
  }, [draft, initialModel, initialPack, templates, update]);

  if (!draft) return <div className="min-h-[60vh]" aria-busy="true" />;

  // Seulement les événements connus : une valeur en base non prévue s'afficherait en code brut.
  const eventTypes = [...new Set(templates.flatMap((m) => m.eventTypes))].filter((e) =>
    EVENT_TYPES.includes(e),
  );
  const models = templates.filter((m) => m.eventTypes.includes(draft.eventType));
  const theme = THEMES[draft.templateSlug]?.theme;
  const req = t("required");
  const moreErrors = (keys: (keyof DetailErrors)[], from: Record<string, string> = errors) =>
    Object.fromEntries(keys.filter((k) => from[k]).map((k) => [k, from[k]])) as DetailErrors;

  const validate = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0 && !models.some((m) => m.slug === draft.templateSlug)) e.model = req;
    if (s === 1) {
      if (!draft.names.first.fr.trim() && !draft.names.first.ar.trim()) e.first = req;
      if (
        COUPLE_EVENTS.includes(draft.eventType) &&
        !draft.names.second.fr.trim() &&
        !draft.names.second.ar.trim()
      )
        e.second = req;
    }
    if (s === 2) {
      draft.events.forEach((m, i) => {
        const r = draftEventSchema.safeParse(m);
        if (!r.success) {
          for (const issue of r.error.issues) {
            const field = String(issue.path[0]);
            e[`ev${i}.${field}`] = field === "mapsUrl" ? t("mapsError") : req;
          }
        }
        if (m.date && m.date < todayInAlgiers()) e[`ev${i}.date`] = t("pastDate");
        if (!m.venueName.trim()) e[`ev${i}.venueName`] = req;
      });
    }
    if (s === 1 || s === 3) {
      const found = detailErrors(draft.details, draft.events, draft.eventType, todayInAlgiers());
      Object.assign(e, moreErrors(s === 1 ? ["age"] : ["endTime", "replyBy"], found));
    }
    if (s === 5 && draft.languages.length === 0) e.languages = req;
    return e;
  };

  const go = (to: number) => {
    if (to > step) {
      const e = validate(step);
      setErrors(e);
      if (Object.keys(e).length) {
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
        );
        return;
      }
    }
    setErrors({});
    if (to === 6) {
      router.push("/commander/apercu");
      return;
    }
    setDir(to > step ? "next" : "back");
    setStep(to);
    top.current?.scrollIntoView({ block: "start" });
  };

  const labels = { fr: t("inFrench"), ar: t("inArabic") };
  const steps = t.raw("steps") as string[];

  return (
    <div ref={top} className="mx-auto max-w-2xl scroll-mt-20 px-4 pt-6 pb-40">
      {/* Progression : numéro, nom de l'étape en cours, étapes faites cliquables. */}
      <nav aria-label={t("step", { n: step + 1 })}>
        <p className="flex items-baseline justify-between gap-3">
          <b className="text-cedar">{steps[step]}</b>
          <span className="text-sm text-ink-soft">{t("step", { n: step + 1 })}</span>
        </p>
        <ol className="flex gap-1.5">
          {steps.map((label, i) => (
            <li key={label} className="flex-1">
              <button
                type="button"
                disabled={i > step}
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                aria-label={`${i + 1}. ${label}`}
                className="flex h-12 w-full items-center"
              >
                <span
                  className={`block h-2 w-full rounded-full ${i <= step ? "bg-sea" : "bg-wall"}`}
                />
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div key={step} className="wiz-step mt-6 space-y-6" data-dir={dir}>
        {step === 0 && (
          <>
            <h1 className="text-[28px] text-cedar">{t("s1q")}</h1>
            <Choice
              legend={t("s1q")}
              hideLegend
              options={eventTypes.map((e) => ({ value: e, label: ev(e) }))}
              value={draft.eventType}
              onChange={(eventType) => {
                const first = templates.find((m) => m.eventTypes.includes(eventType));
                update({
                  eventType,
                  templateSlug: models.some(
                    (m) => m.slug === draft.templateSlug && m.eventTypes.includes(eventType),
                  )
                    ? draft.templateSlug
                    : (first?.slug ?? ""),
                });
              }}
            />
            <fieldset>
              <legend className="mb-2 font-bold">{t("s1model")}</legend>
              {models.length === 0 && <p className="text-ink-soft">{t("s1none")}</p>}
              <div className="grid grid-cols-2 gap-3">
                {models.map((m) => (
                  <label key={m.slug} className="pick">
                    <input
                      type="radio"
                      name="model"
                      className="sr-only"
                      checked={draft.templateSlug === m.slug}
                      onChange={() => update({ templateSlug: m.slug, variant: "" })}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element -- aperçus SVG/WebP */}
                    <img
                      src={m.previewImage}
                      alt=""
                      loading="lazy"
                      className="aspect-[3/4] w-full rounded-xl object-cover object-top"
                    />
                    <span className="mt-2 block text-center font-bold">{m.name[locale]}</span>
                  </label>
                ))}
              </div>
              {errors.model && <p className="mt-2 text-sm text-danger">{errors.model}</p>}
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="text-[28px] text-cedar">{t("s2q")}</h1>
            <BilingualField
              label={t("first")}
              labels={labels}
              value={draft.names.first}
              maxLength={40}
              required
              error={errors.first}
              onChange={(first) => update({ names: { ...draft.names, first } })}
            />
            <BilingualField
              label={t("second")}
              labels={labels}
              help={COUPLE_EVENTS.includes(draft.eventType) ? undefined : t("secondHelp")}
              value={draft.names.second}
              maxLength={40}
              error={errors.second}
              onChange={(second) => update({ names: { ...draft.names, second } })}
            />
            <TextField
              label={t("initials")}
              help={t("initialsHelp")}
              value={draft.initials}
              maxLength={5}
              dir="ltr"
              placeholder={autoInitials(draft)}
              onChange={(initials) => update({ initials })}
            />
            <BilingualField
              label={t("hosts")}
              labels={labels}
              help={t("hostsHelp")}
              value={draft.hosts}
              maxLength={240}
              onChange={(hosts) => update({ hosts })}
            />
            <MoreInfo
              draft={draft}
              parts={["people"]}
              errors={moreErrors(["age"])}
              onChange={(details) => update({ details })}
            />
          </>
        )}

        {step === 2 && (
          <MomentsStep
            events={draft.events}
            errors={errors}
            programTitles={programTitles}
            onChange={(events) => update({ events })}
          />
        )}

        {step === 3 && (
          <>
            <h1 className="text-[28px] text-cedar">{t("s4q")}</h1>
            <Toggle
              label={t("basmala")}
              checked={draft.basmala}
              onChange={(basmala) => update({ basmala })}
            />
            <Choice
              legend={t("verse")}
              options={[
                { value: "none", label: t("verseNone") },
                { value: "ar-rum-30-21", label: t("verseRum") },
              ]}
              value={draft.verse ?? "none"}
              onChange={(v) => update({ verse: v === "none" ? null : "ar-rum-30-21" })}
            />
            <fieldset className="space-y-3">
              <legend className="font-bold">{t("program")}</legend>
              {draft.program.map((p, i) => {
                const set = (patch: Partial<typeof p>) =>
                  update({
                    program: draft.program.map((x, j) => (j === i ? { ...x, ...patch } : x)),
                  });
                return (
                  <div key={i} className="space-y-3 rounded-card border border-wall bg-surface p-4">
                    <TextField
                      label={t("programTime")}
                      type="time"
                      value={p.time}
                      onChange={(time) => set({ time })}
                    />
                    <BilingualField
                      label={t("programTitle")}
                      labels={labels}
                      value={p.title}
                      maxLength={60}
                      onChange={(title) => set({ title })}
                    />
                    <button
                      type="button"
                      className={ghostBtn}
                      onClick={() => update({ program: draft.program.filter((_, j) => j !== i) })}
                    >
                      {t("removeProgram")}
                    </button>
                  </div>
                );
              })}
              {draft.program.length < 12 && (
                <button
                  type="button"
                  className={secondaryBtn}
                  onClick={() =>
                    update({
                      program: [...draft.program, { time: "20:00", title: { fr: "", ar: "" } }],
                    })
                  }
                >
                  {t("addProgram")}
                </button>
              )}
            </fieldset>
            <TextField
              label={t("contactPhone")}
              help={t("contactPhoneHelp")}
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={draft.contactPhone}
              maxLength={20}
              onChange={(contactPhone) => update({ contactPhone })}
            />
            <MoreInfo
              draft={draft}
              parts={["practical"]}
              errors={moreErrors(["endTime", "replyBy"])}
              onChange={(details) => update({ details })}
            />
          </>
        )}

        {step === 4 && <MediaStep draft={draft} update={update} />}

        {step === 5 && (
          <>
            <h1 className="text-[28px] text-cedar">{t("s6q")}</h1>
            <fieldset className="space-y-2">
              <legend className="font-bold">{t("languages")}</legend>
              {(["fr", "ar"] as const).map((l) => (
                <Toggle
                  key={l}
                  label={t(l === "fr" ? "langFr" : "langAr")}
                  checked={draft.languages.includes(l)}
                  onChange={(on) =>
                    update({
                      languages: on
                        ? [...new Set([...draft.languages, l])]
                        : draft.languages.filter((x) => x !== l),
                    })
                  }
                />
              ))}
              {errors.languages && <p className="text-sm text-danger">{errors.languages}</p>}
            </fieldset>
            {theme && Object.keys(theme.palettes).length > 1 && (
              <Choice
                legend={t("palette")}
                options={Object.keys(theme.palettes).map((p) => ({
                  value: p,
                  label: t.has(`palettes.${p}`) ? t(`palettes.${p}`) : p,
                }))}
                value={draft.variant || theme.defaultPalette}
                onChange={(variant) => update({ variant })}
              />
            )}
            <TextField
              label={t("accessCode")}
              help={t("accessCodeHelp")}
              value={draft.accessCode}
              maxLength={40}
              autoComplete="off"
              onChange={(accessCode) => update({ accessCode })}
            />
            <TextField
              label={t("seats")}
              help={t("seatsHelp")}
              type="number"
              min={1}
              max={20}
              inputMode="numeric"
              value={String(draft.genericMaxSeats)}
              onChange={(v) =>
                update({ genericMaxSeats: Math.min(20, Math.max(1, Number(v) || 1)) })
              }
            />
          </>
        )}
      </div>

      <p className="mt-8 text-sm text-ink-soft">
        {t("draftSaved")}{" "}
        <button
          type="button"
          className="inline-flex min-h-12 items-center font-bold text-sea underline"
          onClick={() => {
            saveDraft(emptyDraft());
            setMusicFile(null);
            setStep(0);
          }}
        >
          {t("reset")}
        </button>
      </p>

      {Object.keys(errors).length > 0 && (
        <p role="alert" className="mt-4 rounded-field bg-danger/10 p-3 text-danger">
          {t("fixErrors")}
        </p>
      )}

      {/* Retour / Suivant fixés en bas, lien WhatsApp */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-wall bg-bg/95 px-4 pt-3 pb-[calc(4px+env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-2xl flex-col pe-16 md:pe-0">
          <div className="flex gap-3">
            {step > 0 && (
              <button
                type="button"
                className={`${secondaryBtn} flex-1`}
                onClick={() => go(step - 1)}
              >
                {t("prev")}
              </button>
            )}
            <button type="button" className={`${primaryBtn} flex-[2]`} onClick={() => go(step + 1)}>
              {step === 5 ? t("preview") : t("next")}
            </button>
          </div>
          <a
            href={waLink(SITE.whatsapp, t("whatsappHelp"))}
            target="_blank"
            rel="noopener"
            className="flex min-h-12 items-center justify-center text-base font-bold text-zellige"
          >
            {t("preferWhatsapp")}
          </a>
        </div>
      </div>
    </div>
  );
}
