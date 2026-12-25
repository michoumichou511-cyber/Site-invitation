"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { guests, wishes } from "@/db/schema";
import { GUEST_CODE_RE } from "@/invitation/engine/codes";
import { genericAccess } from "@/invitation/server/access";
import { loadInvitation } from "@/invitation/server/load";
import { deleteFiles, MediaError, storeFile } from "@/lib/media";
import { rateLimit, verifyTurnstile } from "@/lib/security";

/** Nombre de youyous gardés par invitation (chaque envoi est une écriture dans le stockage). */
const MAX_PER_INVITATION = 300;

const input = z.object({
  slug: z.string().min(3).max(80),
  code: z.string().regex(GUEST_CODE_RE).nullable(),
  name: z.string().trim().min(1).max(80),
});

export type YouyouResult =
  | { ok: true; demo: boolean }
  | { ok: false; error: "invalid" | "rate" | "captcha" | "closed" | "full" };

/**
 * Invité : envoie un youyou enregistré (8 s au plus). Le son est rangé en privé : seuls la
 * famille (propriétaire de l'invitation) et l'admin peuvent l'écouter. Sur une invitation de
 * démonstration, rien n'est enregistré.
 */
export async function submitYouyou(form: FormData): Promise<YouyouResult> {
  const parsed = input.safeParse({
    slug: form.get("slug"),
    code: form.get("code") || null,
    name: form.get("name"),
  });
  const audio = form.get("audio");
  if (!parsed.success || !(audio instanceof File)) return { ok: false, error: "invalid" };
  const data = parsed.data;

  if (!(await rateLimit("FORM_LIMITER", "youyou"))) return { ok: false, error: "rate" };
  if (!(await verifyTurnstile(form.get("turnstile") as string | null)))
    return { ok: false, error: "captcha" };

  const inv = await loadInvitation(data.slug);
  if (!inv || inv.expired || !inv.isPublished) return { ok: false, error: "closed" };
  if (inv.slug.startsWith("demo-")) return { ok: true, demo: true };

  const db = await getDb();
  const count = await db.$count(
    wishes,
    and(eq(wishes.invitationId, inv.id), isNotNull(wishes.audioKey)),
  );
  if (count >= MAX_PER_INVITATION) return { ok: false, error: "full" };

  let guestId: string | null = null;
  if (data.code) {
    const guest = await db.query.guests.findFirst({
      where: and(eq(guests.code, data.code), eq(guests.invitationId, inv.id)),
      columns: { id: true },
    });
    guestId = guest?.id ?? null;
  }
  if (!guestId && (await genericAccess(inv)) !== "ok") return { ok: false, error: "closed" };

  let key: string;
  try {
    ({ key } = await storeFile(audio, "youyou", `youyou/${inv.id}`));
  } catch (e) {
    if (e instanceof MediaError) return { ok: false, error: "invalid" };
    throw e;
  }
  try {
    await db
      .insert(wishes)
      .values({ invitationId: inv.id, guestId, name: data.name, audioKey: key });
  } catch (e) {
    await deleteFiles([key]);
    throw e;
  }
  return { ok: true, demo: false };
}
