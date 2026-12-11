"use client";

import Link from "next/link";
import { Eye, ShieldCheck } from "lucide-react";
import { useSession } from "@/lib/auth-client";

export function AdminGlobalBanner({ contextLabel }: { contextLabel?: string }) {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (role !== "admin") {
    return null;
  }

  return (
    <div className="border-b border-primary/20 bg-primary/10 text-foreground">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
            <Eye className="h-3 w-3" />
            Modo Visão Global (Admin)
          </span>
          {contextLabel && (
            <span className="text-muted-foreground">{contextLabel}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 font-medium">
          <Link
            href="/admin/visao-global"
            className="inline-flex min-h-9 items-center text-primary transition-colors duration-150 ease-out hover:underline"
          >
            Central Global
          </Link>
          <Link
            href="/admin"
            className="inline-flex min-h-9 items-center gap-1 text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Painel Admin
          </Link>
        </div>
      </div>
    </div>
  );
}
