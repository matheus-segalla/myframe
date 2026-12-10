import Link from "next/link";
import { Camera } from "lucide-react";

export function PublicHeader({
  activeRoute,
}: {
  activeRoute?: "home" | "events" | "orders";
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Camera className="h-4 w-4" />
          </span>
          <span className="font-serif text-base font-semibold tracking-tight sm:text-lg">
            MYFRAME
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-4 text-xs sm:text-sm">
          <Link
            href="/eventos"
            className={`px-2 py-1 rounded-md transition-colors ${
              activeRoute === "events"
                ? "font-semibold text-primary bg-primary/8"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Eventos
          </Link>
          <Link
            href="/meus-pedidos"
            className={`hidden sm:inline-block px-2 py-1 rounded-md transition-colors ${
              activeRoute === "orders"
                ? "font-semibold text-primary bg-primary/8"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Meus pedidos
          </Link>
          <Link
            href="/cadastro-fotografo"
            className="hidden md:inline-block px-2 py-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            Sou fotógrafo
          </Link>
          <Link
            href="/painel"
            className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary sm:h-9 sm:px-3"
          >
            Painel
          </Link>
          <Link
            href="/login"
            className="inline-flex h-8 items-center rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 sm:h-9 sm:px-3.5"
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
