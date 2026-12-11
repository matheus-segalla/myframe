import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-2">
          <BrandLogo variant="compact" />
          <p className="text-xs text-muted-foreground">
            Cada momento merece ser encontrado. Fotografia esportiva e de
            eventos com entrega imediata via Pix.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
          <Link
            href="/eventos"
            className="rounded transition-colors duration-150 hover:text-foreground"
          >
            Explorar eventos
          </Link>
          <Link
            href="/meus-pedidos"
            className="rounded transition-colors duration-150 hover:text-foreground"
          >
            Meus pedidos
          </Link>
          <Link
            href="/cadastro-fotografo"
            className="rounded transition-colors duration-150 hover:text-foreground"
          >
            Sou fotógrafo
          </Link>
          <Link
            href="/login"
            className="rounded transition-colors duration-150 hover:text-foreground"
          >
            Entrar
          </Link>
        </div>
      </div>
    </footer>
  );
}
