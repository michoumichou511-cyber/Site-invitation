"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { getMusicFile, setMusicFile, type WizardDraft } from "./draft";
import { Choice, secondaryBtn, Toggle } from "./fields";
import { compressPhoto } from "./image";
import { PhotoGrid } from "./PhotoGrid";

/** Étape 5 : photos (compressées sur le téléphone) et musique. */
export function MediaStep({
  draft,
  update,
}: {
  draft: WizardDraft;
  update: (p: Partial<WizardDraft>) => void;
}) {
  const t = useTranslations("order");
  const [busy, setBusy] = useState(false);
  const [musicError, setMusicError] = useState("");
  const [musicName, setMusicName] = useState(getMusicFile()?.name ?? "");
  return (
    <>
      <h1 className="text-[28px] text-cedar">{t("s5q")}</h1>
      <Toggle
        label={t("discreet")}
        help={t("discreetHelp")}
        checked={draft.discreet}
        onChange={(discreet) => update({ discreet })}
      />
      {!draft.discreet && (
        <fieldset className="space-y-3">
          <legend className="font-bold">{t("photos")}</legend>
          <p className="text-sm text-ink-soft">{t("photosHelp")}</p>
          <PhotoGrid
            photos={draft.photos}
            onChange={(photos) => update({ photos })}
            labels={{
              remove: t("removePhoto"),
              removed: t("photoRemoved"),
              undo: t("undo"),
              drag: t("dragPhotos"),
            }}
          />
          {draft.photos.length < 3 && (
            <label
              className={`${secondaryBtn} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-3`}
              aria-busy={busy}
            >
              {t("addPhoto")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setBusy(true);
                  try {
                    const dataUrl = await compressPhoto(file);
                    update({ photos: [...draft.photos, dataUrl].slice(0, 3) });
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
          )}
        </fieldset>
      )}
      <Choice
        legend={t("music")}
        options={[
          { value: "generated", label: t("musicGenerated") },
          { value: "none", label: t("musicNone") },
          { value: "upload", label: t("musicUpload") },
        ]}
        value={draft.music}
        onChange={(music) => update({ music })}
      />
      {draft.music === "upload" && (
        <div className="space-y-1">
          <input
            type="file"
            accept="audio/mpeg,.mp3"
            aria-label={t("musicUpload")}
            className="block w-full text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              if (f && f.size > 3 * 1024 * 1024) {
                setMusicError(t("musicTooBig"));
                setMusicFile(null);
                setMusicName("");
                return;
              }
              setMusicError("");
              setMusicFile(f);
              setMusicName(f?.name ?? "");
            }}
          />
          {musicName && <p className="text-sm">{musicName}</p>}
          {musicError && <p className="text-sm text-danger">{musicError}</p>}
          <p className="text-sm text-ink-soft">{t("musicRights")}</p>
        </div>
      )}
    </>
  );
}
