import { describe, expect, it } from "vitest";
import { guestCodeFrom } from "@/lib/guests/entry";

describe("QR d'entrée", () => {
  it("lit le code de l'invité dans son lien personnel", () => {
    expect(guestCodeFrom("https://site.dz/i/amine-sara-ab12/abcdefgh23")).toBe("abcdefgh23");
    expect(guestCodeFrom("https://site.dz/i/amine-sara/abcdefgh23?lang=ar#rsvp")).toBe(
      "abcdefgh23",
    );
    expect(guestCodeFrom(" abcdefgh23 ")).toBe("abcdefgh23");
  });
  it("refuse tout autre QR", () => {
    for (const text of ["", "https://site.dz/i/amine-sara", "WIFI:S:maison;;", "/i/x/ABCDEFGH23"])
      expect(guestCodeFrom(text)).toBeNull();
  });
});
