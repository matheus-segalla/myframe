import Link from "next/link";
import { AdminGlobalBanner } from "@/components/admin-global-banner";
import { BrandLogo } from "@/components/brand-logo";
import { PublicMobileMenu } from "@/components/public-mobile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAccountMenu } from "@/components/user-account-menu";

export function PublicHeader({
  activeRoute,
}: {
  activeRoute?: "home" | "events" | "orders";
}) {
  return (
    <>
      <AdminGlobalBanner />
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[60px] max-w-[1360px] items-center justify-between gap-2 px-3 sm:h-[64px] sm:gap-4 sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center rounded-md text-foreground transition-opacity duration-150 hover:opacity-85"
          >
            <BrandLogo variant="compact" />
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 text-xs sm:gap-3 sm:text-sm">
            <Link
              href="/eventos"
              className={`inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 transition-colors duration-150 ease-out ${
                activeRoute === "events"
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              Eventos
            </Link>
            <Link
              href="/meus-pedidos"
              className={`hidden min-h-[36px] items-center rounded-lg px-2.5 py-1.5 transition-colors duration-150 ease-out sm:inline-flex ${
                activeRoute === "orders"
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              Meus pedidos
            </Link>
            <Link
              href="/cadastro-fotografo"
              className="hidden min-h-[36px] items-center rounded-lg px-2.5 py-1.5 text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground md:inline-flex"
            >
              Sou fotógrafo
            </Link>
            <ThemeToggle />
            <UserAccountMenu variant="public" />
            <PublicMobileMenu activeRoute={activeRoute} />
          </nav>
        </div>
      </header>
    </>
  );
}
