import { headers } from "next/headers";
import { redirect } from "next/navigation";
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
