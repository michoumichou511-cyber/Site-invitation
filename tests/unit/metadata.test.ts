import { beforeEach, describe, expect, it, vi } from "vitest";

const loadInvitation = vi.hoisted(() => vi.fn());
vi.mock("@/invitation/server/load", () => ({ loadInvitation }));
vi.mock("@/lib/url", () => ({ publicBaseUrl: async () => "https://exemple.test" }));

import { invitationMetadata } from "@/invitation/server/metadata";

const inv = {
  slug: "essai",
  theme: "emeraude-arche",
  eventType: "mariage",
  languages: ["ar", "fr"],
  config: {
    names: { first: { fr: "Anis", ar: "أنيس" }, second: { fr: "Selma", ar: "سلمى" } },
    hosts: {
      fr: "Les familles Cherifi et Touati vous invitent",
      ar: "تتشرف عائلتا شريفي وتواتي بدعوتكم لحضور الحفل",
    },
  },
  allowGenericLink: true,
  accessCodeHash: null as string | null,
  expired: false,
};
const noindex = { index: false, follow: false };

describe("titre et aperçu du lien", () => {
  beforeEach(() => loadInvitation.mockReset());

  it("invitation ouverte en arabe : les familles invitent", async () => {
    loadInvitation.mockResolvedValue(inv);
    const meta = await invitationMetadata("essai");
    expect(meta.title).toBe("دعوة من عائلتي شريفي وتواتي");
    expect(meta.openGraph?.title).toBe(meta.title);
    expect(meta.robots).toEqual(noindex);
  });

  it("invitation ouverte en français : titre avec élision", async () => {
    loadInvitation.mockResolvedValue(inv);
    expect((await invitationMetadata("essai", "fr")).title).toBe("Mariage d'Anis & Selma");
  });

  it.each([
    ["code d'accès", { accessCodeHash: "abc" }],
    ["lien général fermé", { allowGenericLink: false }],
    ["invitation expirée", { expired: true }],
  ])("%s : rien de plus que l'ancien titre", async (_, over) => {
    loadInvitation.mockResolvedValue({ ...inv, ...over });
    for (const lang of [undefined, "ar", "fr"]) {
      const meta = await invitationMetadata("essai", lang);
      expect(meta.title).toBe("Mariage d'Anis & Selma");
      expect(meta.description).toBe("Je confirme ma présence");
      expect(meta.robots).toEqual(noindex);
      expect(JSON.stringify(meta)).not.toMatch(/Cherifi|Touati|شريفي|تواتي|أنيس|سلمى/);
    }
  });

  it("pas d'élision devant une consonne", async () => {
    const names = { first: { fr: "Yasmine", ar: "ياسمين" } };
    loadInvitation.mockResolvedValue({ ...inv, config: { ...inv.config, names } });
    expect((await invitationMetadata("essai", "fr")).title).toBe("Mariage de Yasmine");
  });

  it("invitation introuvable ou non publiée : aucun titre", async () => {
    loadInvitation.mockResolvedValue(null);
    expect(await invitationMetadata("essai", "ar")).toEqual({ robots: noindex });
  });
});
