import nodemailer from "nodemailer";
import { Resend } from "resend";
import { env } from "@/lib/env";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput): Promise<void> {
  if (env.EMAIL_PROVIDER === "console") {
    console.log("\n==================== [EMAIL CONSOLE (LOCAL)] ====================");
    console.log(`De:      ${env.EMAIL_FROM}`);
    console.log(`Para:    ${to}`);
    console.log(`Assunto: ${subject}`);
    console.log("-----------------------------------------------------------------");
    console.log(text || html);
    console.log("=================================================================\n");
    return;
  }

  if (env.EMAIL_PROVIDER === "resend") {
    if (!env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY não configurada para EMAIL_PROVIDER=resend.");
    }
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });
    if (error) {
      throw new Error(`Falha ao enviar e-mail via Resend: ${error.message}`);
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: false,
  });

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });
}
