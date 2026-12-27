import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  detailErrors,
  editedConfig,
  retitle,
  toDetailsDraft,
  withLandmark,
  type DetailsDraft,
} from "@/components/order/details";
import {
  emptyDraft,
  toOrderDraft,
  type EventType,
  type WizardDraft,
} from "@/components/order/draft";
import { previewViewModel } from "@/components/order/preview";
import { baseConfigSchema, type BaseConfig } from "@/invitation/engine/config";
import { translator } from "@/invitation/engine/i18n";
import { hasInfos, Infos } from "@/invitation/sections/Infos";
import { Rsvp } from "@/invitation/sections/Rsvp";
import { Venue } from "@/invitation/sections/Venue";
import { orderDraftSchema } from "@/lib/orders/draft";
import { PROGRAM_TITLES } from "@/lib/orders/programTitles";
import fr from "../../messages/fr.json";
import ar from "../../messages/ar.json";

// « Aujourd'hui » est fixé : les dates de ces tests ne se périment pas.
beforeAll(() => void vi.useFakeTimers({ now: Date.UTC(2027, 0, 1, 12), toFake: ["Date"] }));
afterAll(() => void vi.useRealTimers());

const both = (s: string) => ({ fr: s, ar: s });

function draftFor(eventType: EventType, details: Partial<DetailsDraft> = {}): WizardDraft {
  const d = emptyDraft("karakou", eventType);
  return {
    ...d,
    names: { first: both("Adel"), second: both("Feriel") },
    events: [
      {
        ...d.events[0],
        date: "2027-03-10",
        venueName: "Salle A",
        landmark: { fr: "la poste", ar: "" },
      },
    ],
    details: { ...toDetailsDraft(), ...details },
  };
}

const full: Partial<DetailsDraft> = {
  parents: { first: { fr: "M. et Mme Ali", ar: "" }, second: both("Famille Omar") },
  replyBy: "2027-03-01",
  audience: "women",
  children: "no",
  noPhotos: true,
  age: "12",
  endTime: "23:00",
  diploma: both("Licence"),
  institution: both("Université"),
};

const detailsOf = (d: WizardDraft) => baseConfigSchema.parse(toOrderDraft(d).config).details;

describe("précisions : schéma", () => {
  it("une ancienne config reste valide et sans précisions", () => {
    const c = baseConfigSchema.parse({ names: { first: both("Adel") }, initials: "A" });
    expect(c.details).toBeUndefined();
  });

  it.each([
    { replyBy: "2027-02-31" },
    { audience: "vip" },
    { age: 0 },
    { endTime: "25:00" },
    { parents: { first: both("x".repeat(121)) } },
  ])("refuse %j", (details) => {
    const r = baseConfigSchema.safeParse({
      names: { first: both("Adel") },
      initials: "A",
      details,
    });
    expect(r.success).toBe(false);
  });
});

describe("précisions : commande", () => {
  it("un brouillon gardé avant l'ajout des champs passe toujours", () => {
    const old = draftFor("mariage");
    delete old.details;
    delete old.events[0].landmark;
    expect(orderDraftSchema.safeParse(toOrderDraft(old)).success).toBe(true);
    expect(previewViewModel(old, "fr", null)).not.toBeNull();
  });

  it("n'envoie que les champs qui conviennent à la fête", () => {
    const wedding = detailsOf(draftFor("mariage", full));
    expect(wedding).toMatchObject({
      parents: { first: both("M. et Mme Ali"), second: both("Famille Omar") },
      landmarks: [{ venue: "Salle A", text: both("la poste") }],
      replyBy: "2027-03-01",
      audience: "women",
      children: "no",
      noPhotos: true,
    });
    expect(wedding?.age).toBeUndefined();
    expect(wedding?.diploma).toBeUndefined();

    const birthday = detailsOf(draftFor("anniversaire", full));
    expect(birthday).toMatchObject({ age: 12, endTime: "23:00" });
    expect(birthday?.parents).toBeUndefined();

    const graduation = detailsOf(draftFor("reussite", full));
    expect(graduation).toMatchObject({ diploma: both("Licence"), institution: both("Université") });
    expect(graduation?.parents?.second).toBeUndefined();

    const company = detailsOf(draftFor("entreprise", full));
    expect(company?.audience).toBeUndefined();
    expect(company?.replyBy).toBe("2027-03-01");
  });

  it("signale les valeurs impossibles", () => {
    const check = (d: Partial<DetailsDraft>) => {
      const w = draftFor("anniversaire", d);
      return detailErrors(w.details, w.events, w.eventType, "2027-01-01");
    };
    expect(check({ age: "abc" }).age).toBe("ageError");
    expect(check({ endTime: "18:00" }).endTime).toBe("endTimeError");
    expect(check({ endTime: "00:30" })).toEqual({});
    expect(check({ replyBy: "2027-03-11" }).replyBy).toBe("replyByError");
    expect(check({ replyBy: "2026-12-31" }).replyBy).toBe("replyByError");
    expect(check({ replyBy: "2027-03-10" })).toEqual({});
  });

  it("deux moments au même endroit partagent le repère", () => {
    const [e] = draftFor("mariage").events;
    const events = withLandmark([e, { ...e }, { ...e, venueName: "Salle B" }], 0, both("le stade"));
    expect(events.map((x) => x.landmark?.fr)).toEqual(["le stade", "le stade", "la poste"]);
  });
});

describe("commande : dates", () => {
  const accepts = (d: WizardDraft) => orderDraftSchema.safeParse(toOrderDraft(d)).success;
  const on = (date: string, replyBy = "") => {
    const d = draftFor("mariage", { replyBy });
    d.events[0].date = date;
    return d;
  };
  it("refuse une fête passée, accepte aujourd'hui", () => {
    expect(accepts(on("2026-12-31"))).toBe(false);
    expect(accepts(on("2027-01-01"))).toBe(true);
  });
  it("refuse une date limite de réponse après la fête", () => {
    expect(accepts(on("2027-03-10", "2027-03-11"))).toBe(false);
    expect(accepts(on("2027-03-10", "2027-03-10"))).toBe(true);
  });
});

describe("nom d'un moment", () => {
  it("suit le type dans les deux langues", () => {
    expect(retitle({ fr: "La fête", ar: "الحفل" }, "henne", PROGRAM_TITLES)).toEqual({
      fr: "Henné",
      ar: "الحنّة",
    });
    // Ancien défaut : nom arabe rangé dans le champ français.
    expect(retitle({ fr: "الحنّة", ar: "" }, "diner", PROGRAM_TITLES)).toEqual({
      fr: "Dîner",
      ar: "العشاء",
    });
  });
  it("garde le nom écrit par le client", () => {
    expect(retitle({ fr: "Soirée chez Mamie", ar: "الحفل" }, "diner", PROGRAM_TITLES)).toEqual({
      fr: "Soirée chez Mamie",
      ar: "العشاء",
    });
  });
});

describe("précisions : modification dans l'espace client", () => {
  const stored = baseConfigSchema.parse({
    ...toOrderDraft(draftFor("mariage", full)).config,
    sections: { gallery: false },
  }) as BaseConfig;
  stored.details = { ...stored.details, age: 30 };

  it("garde les précisions et tout ce que l'éditeur ne montre pas", () => {
    const d = draftFor("mariage");
    d.details = toDetailsDraft(stored.details);
    d.names.first = both("Adlane");
    const saved = baseConfigSchema.parse(editedConfig(stored, toOrderDraft(d).config));
    expect(saved.names.first.fr).toBe("Adlane");
    expect(saved.details).toEqual(stored.details);
    expect(saved.sections.gallery).toBe(false);
  });

  it("un champ vidé est bien effacé", () => {
    const d = draftFor("mariage");
    d.details = {
      ...toDetailsDraft(stored.details),
      audience: "",
      parents: toDetailsDraft().parents,
    };
    const saved = baseConfigSchema.parse(editedConfig(stored, toOrderDraft(d).config));
    expect(saved.details?.audience).toBeUndefined();
    expect(saved.details?.parents?.first).toBeUndefined();
    expect(saved.details?.age).toBe(30);
  });
});

describe("précisions : côté invité", () => {
  const dicts = { fr: fr.invitation, ar: ar.invitation } as never;
  const props = (d: WizardDraft, lang: "fr" | "ar" = "fr") => ({
    vm: previewViewModel(d, lang, null)!,
    lang,
    t: translator(dicts, lang),
  });

  it("rien ne s'affiche quand tout est vide", () => {
    const p = props(draftFor("mariage"));
    expect(hasInfos(p.vm)).toBe(false);
    expect(renderToStaticMarkup(createElement(Infos, p))).toBe("");
  });

  it.each(["fr", "ar"] as const)("parents, repère et date limite en %s", (lang) => {
    const p = props(draftFor("mariage", full), lang);
    const infos = renderToStaticMarkup(createElement(Infos, p));
    expect(infos).toContain("M. et Mme Ali");
    expect(infos).toContain(p.t("parentsSide", { name: "Feriel" }));
    expect(infos).toContain(p.t("audience_women"));
    expect(renderToStaticMarkup(createElement(Venue, p))).toContain("la poste");
    expect(renderToStaticMarkup(createElement(Rsvp, { ...p, onAnswered: () => {} }))).toContain(
      "inv-reply-by",
    );
  });
});
