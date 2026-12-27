"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { I18n } from "@/invitation/engine/config";
import { detailFields, firstDate, todayInAlgiers } from "@/lib/orders/details";
import { toDetailsDraft, type DetailErrors, type DetailsDraft } from "./details";
import type { WizardDraft } from "./draft";
import { BilingualField, Choice, Disclosure, TextField, Toggle } from "./fields";

type Part = "people" | "practical";

/** « Plus d'informations (facultatif) » : seulement les champs qui conviennent à la fête. */
export function MoreInfo({
  draft,
  onChange,
  errors = {},
  parts = ["people", "practical"],
  hideReplyBy,
}: {
  draft: Pick<WizardDraft, "details" | "eventType" | "names" | "events">;
  onChange: (details: DetailsDraft) => void;
  errors?: DetailErrors;
  parts?: Part[];
  /** Espace client : la date limite a déjà son champ. */
  hideReplyBy?: boolean;
}) {
  const t = useTranslations("order");
  const d = draft.details ?? toDetailsDraft();
  const set = (patch: Partial<DetailsDraft>) => onChange({ ...d, ...patch });
  const fields = detailFields(draft.eventType);
  const people = parts.includes("people");
  const practical = parts.includes("practical");
  const labels = { fr: t("inFrench"), ar: t("inArabic") };
  const error = (key: keyof DetailErrors) => errors[key] && t(`more.${errors[key]}`);

  const filled = JSON.stringify(d) !== JSON.stringify(toDetailsDraft());
  // « Parents, côté Adel » ; le prénom manquant est remplacé par « Premier prénom ».
  const parentsLabel = (who: "first" | "second") =>
    fields.parentsSecond
      ? t("more.parentsSide", {
          name: draft.names[who].fr.trim() || draft.names[who].ar.trim() || t(who),
        })
      : t("more.parents");

  if (!practical && !fields.parentsFirst && !fields.age) return null;

  return (
    <Disclosure
      summary={t("more.title")}
      defaultOpen={filled}
      forceOpen={Object.values(errors).some(Boolean)}
    >
      {people && fields.parentsFirst && (
        <BilingualField
          label={parentsLabel("first")}
          labels={labels}
          help={t("more.parentsHelp")}
          value={d.parents.first}
          maxLength={120}
          onChange={(first) => set({ parents: { ...d.parents, first } })}
        />
      )}
      {people && fields.parentsSecond && (
        <BilingualField
          label={parentsLabel("second")}
          labels={labels}
          value={d.parents.second}
          maxLength={120}
          onChange={(second) => set({ parents: { ...d.parents, second } })}
        />
      )}
      {people && fields.age && (
        <TextField
          label={t("more.age")}
          inputMode="numeric"
          maxLength={3}
          value={d.age}
          error={error("age")}
          onChange={(age) => set({ age })}
        />
      )}
      {people && fields.studies && (
        <>
          <BilingualField
            label={t("more.diploma")}
            labels={labels}
            help={t("more.diplomaHelp")}
            value={d.diploma}
            maxLength={100}
            onChange={(diploma) => set({ diploma })}
          />
          <BilingualField
            label={t("more.institution")}
            labels={labels}
            help={t("more.institutionHelp")}
            value={d.institution}
            maxLength={100}
            onChange={(institution) => set({ institution })}
          />
        </>
      )}
      {practical && fields.endTime && (
        <TextField
          label={t("more.endTime")}
          type="time"
          value={d.endTime}
          error={error("endTime")}
          onChange={(endTime) => set({ endTime })}
        />
      )}
      {practical && !hideReplyBy && (
        <TextField
          label={t("more.replyBy")}
          help={t("more.replyByHelp")}
          type="date"
          min={todayInAlgiers()}
          max={firstDate(draft.events)}
          value={d.replyBy}
          error={error("replyBy")}
          onChange={(replyBy) => set({ replyBy })}
        />
      )}
      {practical && fields.audience && (
        <Choice
          legend={t("more.audience")}
          options={(["", "women", "men", "everyone"] as const).map((v) => ({
            value: v,
            label: t(v ? `more.audience_${v}` : "more.unset"),
          }))}
          value={d.audience ?? ""}
          onChange={(audience) => set({ audience })}
        />
      )}
      {practical && fields.children && (
        <Choice
          legend={t("more.children")}
          options={(["", "yes", "no"] as const).map((v) => ({
            value: v,
            label: t(v ? `more.children_${v}` : "more.unset"),
          }))}
          value={d.children ?? ""}
          onChange={(children) => set({ children })}
        />
      )}
      {practical && fields.noPhotos && (
        <Toggle
          label={t("more.noPhotos")}
          help={t("more.noPhotosHelp")}
          checked={d.noPhotos}
          onChange={(noPhotos) => set({ noPhotos })}
        />
      )}
    </Disclosure>
  );
}

/** Repère près du lieu (« à côté de… »), replié tant qu'il est vide. */
export function LandmarkField({
  value = { fr: "", ar: "" },
  onChange,
}: {
  value?: I18n;
  onChange: (v: I18n) => void;
}) {
  const t = useTranslations("order");
  const [startOpen] = useState(Boolean(value.fr || value.ar));
  return (
    <Disclosure summary={t("more.landmarkOpen")} defaultOpen={startOpen}>
      <BilingualField
        label={t("more.landmark")}
        labels={{ fr: t("inFrench"), ar: t("inArabic") }}
        help={t("more.landmarkHelp")}
        value={value}
        maxLength={120}
        onChange={onChange}
      />
    </Disclosure>
  );
}
