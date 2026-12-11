import Link from "next/link";
import { AdminGlobalBanner } from "@/components/admin-global-banner";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAccountMenu } from "@/components/user-account-menu";

export function PhotographerHeader({
  activeRoute,
}: {
  activeRoute?: "dashboard" | "events" | "upload";
}) {
  return (
    <>
      <AdminGlobalBanner contextLabel="Visualizando área do fotógrafo" />
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <Link
            href="/painel"
            className="flex shrink-0 items-center gap-2.5 rounded-md text-foreground transition-opacity duration-150 hover:opacity-85"
          >
            <BrandLogo variant="compact" />
            <span className="hidden rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
              Fotógrafo
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 text-xs sm:gap-3 sm:text-sm">
            <Link
              href="/painel"
              className={`inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 transition-colors duration-150 ease-out ${
                activeRoute === "dashboard"
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              Resumo
            </Link>
            <Link
              href="/painel/eventos"
              className={`inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 transition-colors duration-150 ease-out ${
                activeRoute === "events" || activeRoute === "upload"
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              Eventos
            </Link>
            <Link
              href="/"
              className="hidden min-h-[36px] items-center rounded-lg px-2.5 py-1.5 text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground sm:inline-flex"
            >
              Vitrine
            </Link>
            <ThemeToggle />
            <UserAccountMenu variant="photographer" />
          </nav>
        </div>
      </header>
    </>
  );
}
