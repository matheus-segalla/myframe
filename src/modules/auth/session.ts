import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { PhotographerProfile } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { auth, type AuthSession } from "@/modules/auth/auth";

export async function getServerSession(): Promise<AuthSession | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session ?? null;
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireSession();
  if (session.user.role !== "admin") {
    redirect("/login");
  }
  return session;
}

export async function getSessionPhotographer() {
  const session = await requireSession();
  if (session.user.role !== "photographer") {
    redirect("/login");
  }

  const profile = await prisma.photographerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    redirect("/cadastro-fotografo");
  }

  return { session, profile };
}

export async function getSessionPhotographerOrAdmin(
  targetPhotographerId?: string,
): Promise<{
  session: AuthSession;
  profile: PhotographerProfile | null;
  isAdminGlobalView: boolean;
}> {
  const session = await requireSession();

  if (session.user.role === "admin") {
    const profile = targetPhotographerId
      ? await prisma.photographerProfile.findUnique({
          where: { id: targetPhotographerId },
        })
      : await prisma.photographerProfile.findFirst({
          orderBy: { createdAt: "asc" },
        });
    return { session, profile, isAdminGlobalView: true };
  }

  if (session.user.role !== "photographer") {
    redirect("/login");
  }

  const profile = await prisma.photographerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    redirect("/cadastro-fotografo");
  }

  return { session, profile, isAdminGlobalView: false };
}

export async function getApiPhotographer(): Promise<{
  session: AuthSession;
  profile: PhotographerProfile;
} | null> {
  const session = await getServerSession();
  if (!session || session.user.role !== "photographer") {
    return null;
  }

  const profile = await prisma.photographerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    return null;
  }

  return { session, profile };
}

export type ActiveApiPhotographerResult =
  | { ok: true; session: AuthSession; profile: PhotographerProfile }
  | { ok: false; status: 401 | 403; error: string };

export async function requireActiveApiPhotographer(): Promise<ActiveApiPhotographerResult> {
  const session = await getServerSession();
  if (!session) {
    return { ok: false, status: 401, error: "Não autenticado." };
  }

  if (session.user.role !== "photographer") {
    return { ok: false, status: 403, error: "Acesso restrito a fotógrafos." };
  }

  const profile = await prisma.photographerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    return {
      ok: false,
      status: 403,
      error: "Perfil de fotógrafo não encontrado.",
    };
  }

  if (profile.status !== "active") {
    return {
      ok: false,
      status: 403,
      error: "Sua conta de fotógrafo ainda aguarda aprovação ou está suspensa.",
    };
  }

  return { ok: true, session, profile };
}
