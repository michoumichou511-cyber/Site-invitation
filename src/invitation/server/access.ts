import "server-only";
import { cookies } from "next/headers";

export const ACCESS_COOKIE = (slug: string) => `inv_access_${slug}`;

async function sha256(text: string) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Hachage du code d'accès d'une invitation (lié au slug). */
export const hashAccessCode = (slug: string, code: string) =>
  sha256(`${slug}:${code.trim().toLowerCase()}`);

/** Valeur du cookie posée après un bon code : dérivée du hachage, jamais le code lui-même. */
export const accessToken = (hash: string) => sha256(`cookie:${hash}`);

/**
 * Visiteur sans lien nominatif : a-t-il le droit de voir l'invitation et d'y écrire ?
 * Même règle partout (page, réponse, vœu, youyou, calendrier) : lien général ouvert et, si la
 * famille a mis un code d'accès, cookie posé par /acces.
 */
export async function genericAccess(inv: {
  slug: string;
  allowGenericLink: boolean;
  accessCodeHash: string | null;
}): Promise<"ok" | "closed" | "code"> {
  if (!inv.allowGenericLink) return "closed";
  if (!inv.accessCodeHash) return "ok";
  const cookie = (await cookies()).get(ACCESS_COOKIE(inv.slug))?.value;
  return cookie === (await accessToken(inv.accessCodeHash)) ? "ok" : "code";
}
