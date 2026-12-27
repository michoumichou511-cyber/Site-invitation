import type { z } from "zod";
import type { BaseConfig } from "../engine/config";
import type { ThemeDefinition } from "../engine/theme";
import { schema as baieSchema } from "./baie-alger/schema";
import { baieTheme } from "./baie-alger/theme";
import { schema as kabyleSchema } from "./bijoux-kabyles/schema";
import { kabyleTheme } from "./bijoux-kabyles/theme";
import { schema as casbahSchema } from "./casbah/schema";
import { casbahTheme } from "./casbah/theme";
import { schema as cielSchema } from "./ciel/schema";
import { cielTheme } from "./ciel/theme";
import { karakouSchema } from "./karakou/schema";
import { schema as nuitLanternesSchema } from "./nuit-lanternes/schema";
import { nuitLanternesTheme } from "./nuit-lanternes/theme";
import { schema as berceauNuagesSchema } from "./berceau-nuages/schema";
import { berceauNuagesTheme } from "./berceau-nuages/theme";
import { schema as livreEmeraudeSchema } from "./livre-emeraude/schema";
import { livreEmeraudeTheme } from "./livre-emeraude/theme";
import { schema as universFeteSchema } from "./univers-fete/schema";
import { universFeteTheme } from "./univers-fete/theme";
import { schema as tulipesBeurreSchema } from "./tulipes-beurre/schema";
import { tulipesBeurreTheme } from "./tulipes-beurre/theme";
import { schema as saugeOrchideeSchema } from "./sauge-orchidee/schema";
import { saugeOrchideeTheme } from "./sauge-orchidee/theme";
import { schema as cielHortensiaSchema } from "./ciel-hortensia/schema";
import { cielHortensiaTheme } from "./ciel-hortensia/theme";
import { schema as rosePivoinesSchema } from "./rose-pivoines/schema";
import { rosePivoinesTheme } from "./rose-pivoines/theme";
import { schema as noirIvoireSchema } from "./noir-ivoire/schema";
import { noirIvoireTheme } from "./noir-ivoire/theme";
import { schema as arumsSchema } from "./lettre-arums/schema";
import { lettreArumsTheme } from "./lettre-arums/theme";
import { karakouTheme } from "./karakou/theme";
import { schema as zelligeSchema } from "./zellige-tlemcen/schema";
import { zelligeTheme } from "./zellige-tlemcen/theme";
import { schema as henneSchema } from "./henne-safran/schema";
import { henneSafranTheme } from "./henne-safran/theme";
import { schema as marbreSchema } from "./marbre-or/schema";
import { marbreOrTheme } from "./marbre-or/theme";
import { schema as jardinSchema } from "./jardin-andalou/schema";
import { jardinAndalouTheme } from "./jardin-andalou/theme";
import { schema as rosePoudreeSchema } from "./rose-poudree/schema";
import { rosePoudreeTheme } from "./rose-poudree/theme";
import { schema as noirGalaSchema } from "./noir-gala/schema";
import { noirGalaTheme } from "./noir-gala/theme";
import { schema as mentheEucalyptusSchema } from "./menthe-eucalyptus/schema";
import { mentheEucalyptusTheme } from "./menthe-eucalyptus/theme";
import { schema as safranMarigoldSchema } from "./safran-marigold/schema";
import { safranMarigoldTheme } from "./safran-marigold/theme";
import { schema as popSchema } from "./pop-diplome/schema";
import { popDiplomeTheme } from "./pop-diplome/theme";

import { schema as bordeauxSoieSchema } from "./bordeaux-soie/schema";
import { bordeauxSoieTheme } from "./bordeaux-soie/theme";
import { schema as emeraudeArcheSchema } from "./emeraude-arche/schema";
import { emeraudeArcheTheme } from "./emeraude-arche/theme";
import { schema as linChampetreSchema } from "./lin-champetre/schema";
import { linChampetreTheme } from "./lin-champetre/theme";
import { schema as nuitCelesteSchema } from "./nuit-celeste/schema";
import { nuitCelesteTheme } from "./nuit-celeste/theme";

import { schema as ecrinVeloursSchema } from "./ecrin-velours/schema";
import { ecrinVeloursTheme } from "./ecrin-velours/theme";
import { schema as costumeBrodeSchema } from "./costume-brode/schema";
import { costumeBrodeTheme } from "./costume-brode/theme";
import { schema as parcheminSableSchema } from "./parchemin-sable/schema";
import { parcheminSableTheme } from "./parchemin-sable/theme";
import { schema as fanousHenneSchema } from "./fanous-henne/schema";
import { fanousHenneTheme } from "./fanous-henne/theme";
import { schema as jardinVerreSchema } from "./jardin-verre/schema";
import { jardinVerreTheme } from "./jardin-verre/theme";

type ThemeEntry = { theme: ThemeDefinition; schema: z.ZodType<BaseConfig, unknown> };

/** Registre des thèmes : slug du modèle (templates.slug) → thème + schéma zod. */
export const THEMES: Record<string, ThemeEntry> = {
  "ecrin-velours": { theme: ecrinVeloursTheme, schema: ecrinVeloursSchema },
  "costume-brode": { theme: costumeBrodeTheme, schema: costumeBrodeSchema },
  "parchemin-sable": { theme: parcheminSableTheme, schema: parcheminSableSchema },
  "fanous-henne": { theme: fanousHenneTheme, schema: fanousHenneSchema },
  "jardin-verre": { theme: jardinVerreTheme, schema: jardinVerreSchema },
  karakou: { theme: karakouTheme, schema: karakouSchema },
  "lettre-arums": { theme: lettreArumsTheme, schema: arumsSchema },
  "nuit-lanternes": { theme: nuitLanternesTheme, schema: nuitLanternesSchema },
  "berceau-nuages": { theme: berceauNuagesTheme, schema: berceauNuagesSchema },
  "livre-emeraude": { theme: livreEmeraudeTheme, schema: livreEmeraudeSchema },
  "univers-fete": { theme: universFeteTheme, schema: universFeteSchema },
  "tulipes-beurre": { theme: tulipesBeurreTheme, schema: tulipesBeurreSchema },
  "sauge-orchidee": { theme: saugeOrchideeTheme, schema: saugeOrchideeSchema },
  "ciel-hortensia": { theme: cielHortensiaTheme, schema: cielHortensiaSchema },
  "rose-pivoines": { theme: rosePivoinesTheme, schema: rosePivoinesSchema },
  "noir-ivoire": { theme: noirIvoireTheme, schema: noirIvoireSchema },
  "zellige-tlemcen": { theme: zelligeTheme, schema: zelligeSchema },
  casbah: { theme: casbahTheme, schema: casbahSchema },
  "bijoux-kabyles": { theme: kabyleTheme, schema: kabyleSchema },
  ciel: { theme: cielTheme, schema: cielSchema },
  "baie-alger": { theme: baieTheme, schema: baieSchema },
  "henne-safran": { theme: henneSafranTheme, schema: henneSchema },
  "marbre-or": { theme: marbreOrTheme, schema: marbreSchema },
  "jardin-andalou": { theme: jardinAndalouTheme, schema: jardinSchema },
  "pop-diplome": { theme: popDiplomeTheme, schema: popSchema },
  "bordeaux-soie": { theme: bordeauxSoieTheme, schema: bordeauxSoieSchema },
  "emeraude-arche": { theme: emeraudeArcheTheme, schema: emeraudeArcheSchema },
  "lin-champetre": { theme: linChampetreTheme, schema: linChampetreSchema },
  "nuit-celeste": { theme: nuitCelesteTheme, schema: nuitCelesteSchema },
  "rose-poudree": { theme: rosePoudreeTheme, schema: rosePoudreeSchema },
  "noir-gala": { theme: noirGalaTheme, schema: noirGalaSchema },
  "menthe-eucalyptus": { theme: mentheEucalyptusTheme, schema: mentheEucalyptusSchema },
  "safran-marigold": { theme: safranMarigoldTheme, schema: safranMarigoldSchema },
};

export function getThemeEntry(slug: string): ThemeEntry | null {
  return THEMES[slug] ?? null;
}
