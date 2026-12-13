import { eq } from "drizzle-orm";
import { getDb, getEnv } from "@/db";
import { wishes } from "@/db/schema";
import { getOwnedInvitation } from "@/lib/auth/access";
import type { FileMeta } from "@/lib/media";

/** Écoute d'un youyou : réservée au propriétaire de l'invitation (et à l'admin). */
export async function GET(_req: Request, ctx: RouteContext<"/api/youyou/[id]">) {
  const { id } = await ctx.params;
  const denied = () => new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return denied();
  const db = await getDb();
  const wish = await db.query.wishes.findFirst({ where: eq(wishes.id, id) });
  if (!wish?.audioKey || !(await getOwnedInvitation(wish.invitationId))) return denied();
  const env = await getEnv();
  const { value, metadata } = await env.FILES.getWithMetadata<FileMeta>(
    wish.audioKey,
    "arrayBuffer",
  );
  if (!value) return denied();
  return new Response(value, {
    headers: {
      "Content-Type": metadata?.contentType ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
