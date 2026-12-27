import type { Metadata } from "next";
import { invitationMetadata } from "@/invitation/server/metadata";
import { renderInvitation } from "@/invitation/server/page";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/i/[slug]">): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  return invitationMetadata(slug, typeof sp.lang === "string" ? sp.lang : undefined);
}

export default async function InvitationPage({ params, searchParams }: PageProps<"/i/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  return renderInvitation({
    slug,
    code: null,
    lang: typeof sp.lang === "string" ? sp.lang : undefined,
    play: sp.play === "1",
    names: [
      typeof sp.n1 === "string" ? sp.n1 : undefined,
      typeof sp.n2 === "string" ? sp.n2 : undefined,
    ],
  });
}
