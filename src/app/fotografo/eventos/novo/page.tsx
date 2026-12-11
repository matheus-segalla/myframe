import { redirect } from "next/navigation";

export default function LegacyNewEventRedirectPage() {
  redirect("/painel/eventos/novo");
}
