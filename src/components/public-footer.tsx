import Link from "next/link";
import { Camera } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Camera className="h-3.5 w-3.5" />
            </span>
            <span className="font-serif text-base font-semibold tracking-tight text-foreground">
              MYFRAME
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Cada momento merece ser encontrado. Fotografia esportiva e de
            eventos com entrega imediata via Pix.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
          <Link href="/eventos" className="hover:text-foreground transition-colors">
            Explorar eventos
          </Link>
          <Link href="/meus-pedidos" className="hover:text-foreground transition-colors">
            Meus pedidos
          </Link>
          <Link href="/cadastro-fotografo" className="hover:text-foreground transition-colors">
            Sou fotógrafo
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors">
            Entrar
          </Link>
        </div>
      </div>
    </footer>
  );
}
