"use server";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { checkins, guests } from "@/db/schema";
import { GUEST_CODE_RE } from "@/invitation/engine/codes";
import { getOwnedInvitation } from "@/lib/auth/access";

const input = z.object({
  invitationId: z.uuid(),
  /** QR scanné (code de l'invité) ou invité choisi dans la liste. */
  guest: z.union([z.object({ code: z.string().regex(GUEST_CODE_RE) }), z.object({ id: z.uuid() })]),
  /** Personnes qui entrent ; absent : toutes les places de l'invité. */
  seats: z.number().int().min(1).max(50).optional(),
});

export type CheckinResult =
  | { ok: true; name: string; seats: number; again: boolean }
  | { ok: false; error: "forbidden" | "unknown" };

/** Entrée de la fête (pack Prestige) : seul le propriétaire ou l'admin marque une arrivée. */
async function prestige(invitationId: string) {
  const owned = await getOwnedInvitation(invitationId);
  return owned?.order.pack === "prestige" ? owned : null;
}

/** Marque l'arrivée d'un invité. Un QR déjà utilisé est signalé et ne compte pas deux fois. */
export async function checkInGuest(raw: z.input<typeof input>): Promise<CheckinResult> {
  const data = input.safeParse(raw);
  if (!data.success) return { ok: false, error: "unknown" };
  const owned = await prestige(data.data.invitationId);
  if (!owned) return { ok: false, error: "forbidden" };
  const { db, invitation, viewer } = owned;
  const who = data.data.guest;
  const guest = await db.query.guests.findFirst({
    where: and(
      "code" in who ? eq(guests.code, who.code) : eq(guests.id, who.id),
      eq(guests.invitationId, invitation.id),
    ),
  });
  if (!guest) return { ok: false, error: "unknown" };
  const seats = Math.min(data.data.seats ?? guest.maxSeats, guest.maxSeats);
  // L'index unique (une entrée par invité) tranche si deux téléphones scannent en même temps.
  const added = await db
    .insert(checkins)
    .values({ guestId: guest.id, scannedBy: viewer.profileId, seatsIn: seats })
    .onConflictDoNothing()
    .returning({ id: checkins.id });
  if (added.length) return { ok: true, name: guest.name, seats, again: false };
  const before = await db.query.checkins.findFirst({
    where: and(eq(checkins.guestId, guest.id), isNull(checkins.eventId)),
  });
  return { ok: true, name: guest.name, seats: before?.seatsIn ?? seats, again: true };
}

/** Annule une arrivée marquée par erreur. */
export async function undoCheckIn(invitationId: string, guestId: string) {
  const owned = await prestige(z.uuid().parse(invitationId));
  if (!owned) return { ok: false as const };
  const guest = await owned.db.query.guests.findFirst({
    where: and(
      eq(guests.id, z.uuid().parse(guestId)),
      eq(guests.invitationId, owned.invitation.id),
    ),
  });
  if (!guest) return { ok: false as const };
  await owned.db
    .delete(checkins)
    .where(and(eq(checkins.guestId, guest.id), isNull(checkins.eventId)));
  return { ok: true as const };
}
