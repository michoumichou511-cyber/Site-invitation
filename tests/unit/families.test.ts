import { describe, expect, it } from "vitest";
import { familiesFromHosts } from "@/invitation/engine/families";

describe("familles dans le titre arabe", () => {
  it.each([
    ["تدعوكم عائلة بلحاج إلى سهرة حنّة سارة", "عائلة بلحاج"],
    ["يسعد عائلتي بن سعيد ومسلي دعوتكم لحفل زفاف أبنائهما", "عائلتي بن سعيد ومسلي"],
    ["تدعوكم عائلتا آيت علي وبوضياف لمشاركتهم فرحة زفاف أبنائهما", "عائلتي آيت علي وبوضياف"],
    ["يتشرف آل بوضياف وآل سعدي بدعوتكم إلى زفاف ولديهما", "آل بوضياف وآل سعدي"],
  ])("%s", (hosts, expected) => expect(familiesFromHosts(hosts)).toBe(expected));

  it.each([
    undefined,
    "",
    "يسعد عائلتينا أن تشاركونا هذه المناسبة السعيدة",
    "تدعوكم العائلة لحضور ليلة حناء ابنتها",
    "لينا تحتفل بعيد ميلادها العاشر وتنتظرك!",
    "عائلة بلحاج",
  ])("tournure inconnue : %s", (hosts) => expect(familiesFromHosts(hosts)).toBeNull());
});
