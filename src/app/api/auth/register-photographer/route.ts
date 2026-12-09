import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/modules/auth";
import { getPlatformSettings } from "@/modules/settings";

const registerPhotographerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo").max(160),
  displayName: z
    .string()
    .trim()
    .min(2, "Informe o nome profissional ou do estúdio")
    .max(160),
  city: z.string().trim().min(2, "Informe a cidade").max(100),
  state: z.string().trim().length(2, "Informe a UF com 2 letras").toUpperCase(),
  email: z.string().trim().email("E-mail inválido").toLowerCase(),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres").max(128),
  acceptedTerms: z.literal(true, {
    error: "É obrigatório aceitar os termos de uso do fotógrafo",
  }),
});

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 90);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerPhotographerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { name, displayName, city, state, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Já existe uma conta cadastrada com este e-mail." },
        { status: 409 },
      );
    }

    const signUpResult = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name,
      },
    });

    const userId = signUpResult.user.id;
    const baseSlug = slugify(displayName) || "fotografo";
    const uniqueSlug = `${baseSlug}-${userId.slice(0, 6)}`;

    const settings = await getPlatformSettings();
    const termsVersion = settings.active_terms_versions.photographer_terms;
    const documentHash = createHash("sha256")
      .update(`photographer_terms:${termsVersion}`)
      .digest("hex");

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || null;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { role: "photographer" },
      });

      const profile = await tx.photographerProfile.create({
        data: {
          userId,
          displayName,
          slug: uniqueSlug,
          city,
          state,
          commissionRateBps: 1000,
          status: "pending_approval",
        },
      });

      await tx.consentRecord.create({
        data: {
          userId,
          subjectEmail: email,
          consentType: "photographer_terms",
          documentVersion: termsVersion,
          documentHash,
          referenceEntityType: "photographer_profile",
          referenceEntityId: profile.id,
          ipAddress,
          userAgent,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Cadastro realizado. Sua conta aguarda aprovação do administrador.",
        slug: uniqueSlug,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[register-photographer] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível concluir o cadastro no momento." },
      { status: 500 },
    );
  }
}
