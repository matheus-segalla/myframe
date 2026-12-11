import { redirect } from "next/navigation";

export default async function LegacyEventDetailRedirectPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  redirect(`/painel/eventos/${eventId}`);
}
