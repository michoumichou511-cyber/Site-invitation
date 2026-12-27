import { and, asc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { EntryDesk } from "@/components/account/EntryDesk";
import { checkins, guests, rsvps } from "@/db/schema";
import { requireOwnedInvitation } from "@/lib/auth/client-guard";

export const dynamic = "force-dynamic";

/** Entrée de la fête (pack Prestige) : QR des invités et liste des arrivées. */
export default async function EntryPage({
  params,
}: PageProps<"/[locale]/compte/invitations/[id]/entree">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { db, invitation, order } = await requireOwnedInvitation(locale, id);
  if (order.pack !== "prestige") notFound();
  const rows = await db
    .select({
      id: guests.id,
      name: guests.name,
      group: guests.groupLabel,
      maxSeats: guests.maxSeats,
      answer: rsvps.answer,
      seats: rsvps.seats,
      seatsIn: checkins.seatsIn,
    })
    .from(guests)
    .leftJoin(rsvps, and(eq(rsvps.guestId, guests.id), isNull(rsvps.eventId)))
    .leftJoin(checkins, and(eq(checkins.guestId, guests.id), isNull(checkins.eventId)))
    .where(eq(guests.invitationId, invitation.id))
    .orderBy(asc(guests.name));
  return (
    <EntryDesk
      invitationId={invitation.id}
      guests={rows.map(({ answer, seats, maxSeats, ...g }) => ({
        ...g,
        maxSeats,
        expected: answer === "non" ? 0 : answer === "oui" ? (seats ?? maxSeats) : maxSeats,
        answer,
      }))}
    />
  );
}
