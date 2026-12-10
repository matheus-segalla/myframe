import Link from "next/link";
import { Camera } from "lucide-react";
import { AdminGlobalBanner } from "@/components/admin-global-banner";
import { UserAccountMenu } from "@/components/user-account-menu";

export function PhotographerHeader({
  activeRoute,
}: {
  activeRoute?: "dashboard" | "events" | "upload";
}) {
  return (
    <>
      <AdminGlobalBanner contextLabel="Visualizando área do fotógrafo" />
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <Link
            href="/painel"
            className="flex shrink-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-serif text-base font-semibold tracking-tight sm:text-lg">
              MYFRAME
            </span>
            <span className="hidden rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
              Fotógrafo
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-4 text-xs sm:text-sm">
            <Link
              href="/painel"
              className={`px-2 py-1 rounded-md transition-colors ${
                activeRoute === "dashboard"
                  ? "font-semibold text-primary bg-primary/8"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Resumo
            </Link>
            <Link
              href="/painel/eventos"
              className={`px-2 py-1 rounded-md transition-colors ${
                activeRoute === "events" || activeRoute === "upload"
                  ? "font-semibold text-primary bg-primary/8"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Eventos
            </Link>
            <Link
              href="/"
              className="hidden sm:inline-block px-2 py-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              Vitrine
            </Link>
            <UserAccountMenu variant="photographer" />
          </nav>
        </div>
      </header>
    </>
  );
}
