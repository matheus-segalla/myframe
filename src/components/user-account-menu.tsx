"use client";

import Link from "next/link";
import { Eye, LayoutDashboard, ShieldCheck, User } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { useSession } from "@/lib/auth-client";

export function UserAccountMenu({
  variant = "public",
}: {
  variant?: "public" | "photographer";
}) {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <div className="flex items-center gap-2">
        <span className="h-8 w-20 animate-pulse rounded-lg bg-secondary sm:h-9" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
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
      </div>
    );
  }

  const user = session.user as {
    name?: string | null;
    email: string;
    role?: string;
  };
  const role = user.role || "buyer";
  const displayName = user.name?.trim() || user.email.split("@")[0];
  const isAdmin = role === "admin";
  const isPhotographer = role === "photographer";

  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5">
      {isAdmin && (
        <>
          <Link
            href="/admin/visao-global"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 sm:h-9 sm:px-3"
            title="Modo Visão Global exclusivo do Administrador"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Visão Global</span>
          </Link>
          <Link
            href="/admin"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary sm:h-9 sm:px-3"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        </>
      )}

      {isPhotographer && variant === "public" && (
        <Link
          href="/painel"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary sm:h-9 sm:px-3"
        >
          <LayoutDashboard className="h-3.5 w-3.5 text-primary" />
          <span className="hidden sm:inline">Painel</span>
        </Link>
      )}

      <div
        className="hidden md:flex items-center gap-2 rounded-lg border border-border/80 bg-secondary/70 px-2.5 py-1.5 text-xs"
        title={user.email}
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary">
          {isAdmin ? (
            <ShieldCheck className="h-3 w-3" />
          ) : (
            <User className="h-3 w-3" />
          )}
        </span>
        <span className="max-w-[130px] truncate font-medium text-foreground">
          {displayName}
        </span>
        <span className="rounded-full border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {isAdmin ? "Admin" : isPhotographer ? "Fotógrafo" : "Conta"}
        </span>
      </div>

      <SignOutButton />
    </div>
  );
}
