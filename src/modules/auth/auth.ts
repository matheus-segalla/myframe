import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: Array.from(
    new Set([
      env.BETTER_AUTH_URL,
      env.NEXT_PUBLIC_APP_URL,
      ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
        : []),
    ]),
  ),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias
    updateAge: 60 * 60 * 24, // renova a cada 24h de uso
    cookieCache: {
      enabled: true,
      maxAge: 60, // 1 min cache assinado para resposta rápida
    },
  },
  advanced: {
    useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
    database: {
      generateId: "uuid",
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "buyer",
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Redefinição de senha — MyFrame",
        html: `
          <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a;">
            <h2>Redefinição de senha</h2>
            <p>Olá, ${user.name || "usuário"}.</p>
            <p>Recebemos uma solicitação para redefinir a senha da sua conta no MyFrame.</p>
            <p><a href="${url}" style="display:inline-block;padding:10px 18px;background:#0f172a;color:#fff;text-decoration:none;border-radius:6px;">Redefinir minha senha</a></p>
            <p>Ou copie este link no navegador:<br/><code>${url}</code></p>
            <p>Se você não solicitou essa alteração, ignore este e-mail.</p>
          </div>
        `,
        text: `Olá ${user.name || "usuário"}. Redefina sua senha acessando: ${url}`,
      });
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
