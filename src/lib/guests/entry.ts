import { GUEST_CODE_RE } from "@/invitation/engine/codes";

/** Texte d'un QR d'entrée (lien personnel /i/<slug>/<code>) → code de l'invité, sinon null. */
export function guestCodeFrom(text: string): string | null {
  const code = text.trim().split(/[?#]/)[0].split("/").pop() ?? "";
  return GUEST_CODE_RE.test(code) ? code : null;
}
