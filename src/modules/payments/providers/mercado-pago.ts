import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import type {
  CreatedPixPaymentResult,
  CreatePixPaymentInput,
  GatewayPaymentSnapshot,
  NormalizedPaymentStatus,
  PaymentProvider,
} from "@/modules/payments/provider";

interface MpPaymentResponse {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  date_approved?: string | null;
  fee_details?: Array<{ type?: string; amount?: number }>;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
    };
  };
}

function mapMpStatus(status: string, statusDetail?: string): NormalizedPaymentStatus {
  switch (status) {
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "cancelled":
      return "cancelled";
    case "refunded":
      return "refunded";
    case "charged_back":
      return statusDetail?.toLowerCase().includes("med")
        ? "disputed_med"
        : "charged_back";
    case "in_mediation":
      return "disputed_med";
    default:
      return "pending";
  }
}

export const mercadoPagoPaymentProvider: PaymentProvider = {
  name: "mercado_pago",

  async createPixPayment(
    input: CreatePixPaymentInput,
  ): Promise<CreatedPixPaymentResult> {
    const token = input.sellerAccessToken || env.MP_ACCESS_TOKEN;
    if (!token) {
      throw new Error(
        "Token do Mercado Pago ausente (conecte a conta OAuth do fotógrafo ou configure MP_ACCESS_TOKEN).",
      );
    }

    const nameParts = input.buyerName.trim().split(/\s+/);
    const firstName = nameParts[0] || "Comprador";
    const lastName = nameParts.slice(1).join(" ") || "MyFrame";
    const cleanCpf = input.buyerCpf?.replace(/\D/g, "");

    const payload: Record<string, unknown> = {
      transaction_amount: Number((input.totalCents / 100).toFixed(2)),
      description: input.description,
      payment_method_id: "pix",
      external_reference: input.orderId,
      date_of_expiration: input.expiresAt.toISOString(),
      payer: {
        email: input.buyerEmail,
        first_name: firstName,
        last_name: lastName,
        ...(cleanCpf
          ? {
              identification: {
                type: "CPF",
                number: cleanCpf,
              },
            }
          : {}),
      },
      ...(input.platformFeeCents > 0 && input.sellerAccessToken
        ? {
            application_fee: Number((input.platformFeeCents / 100).toFixed(2)),
          }
        : {}),
      ...(input.notificationUrl
        ? { notification_url: input.notificationUrl }
        : {}),
    };

    const res = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `myframe-order-${input.orderId}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as MpPaymentResponse & {
      message?: string;
    };

    if (!res.ok) {
      throw new Error(
        `Mercado Pago erro (${res.status}): ${data.message || "Falha ao criar Pix"}`,
      );
    }

    const qrCode = data.point_of_interaction?.transaction_data?.qr_code;
    const qrBase64 = data.point_of_interaction?.transaction_data?.qr_code_base64;

    if (!qrCode) {
      throw new Error("Mercado Pago não retornou código Pix (qr_code).");
    }

    return {
      provider: "mercado_pago",
      providerPaymentId: String(data.id),
      status: mapMpStatus(data.status, data.status_detail),
      pixQrCode: qrCode,
      pixQrCodeBase64: qrBase64 ? `data:image/png;base64,${qrBase64}` : null,
      rawPayload: data as unknown as Record<string, unknown>,
    };
  },

  async getPaymentStatus(
    providerPaymentId: string,
    sellerAccessToken?: string | null,
  ): Promise<GatewayPaymentSnapshot> {
    const token = sellerAccessToken || env.MP_ACCESS_TOKEN;
    if (!token) {
      throw new Error("Token do Mercado Pago ausente para consulta.");
    }

    const res = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(providerPaymentId)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = (await res.json()) as MpPaymentResponse & { message?: string };
    if (!res.ok) {
      throw new Error(
        `Mercado Pago consulta erro (${res.status}): ${data.message || "Falha"}`,
      );
    }

    const mpFee = (data.fee_details ?? []).find(
      (f) => f.type === "mercadopago_fee",
    );
    const normalized = mapMpStatus(data.status, data.status_detail);

    return {
      providerPaymentId: String(data.id),
      status: normalized,
      gatewayFeeCents:
        typeof mpFee?.amount === "number"
          ? Math.round(mpFee.amount * 100)
          : undefined,
      paidAt: data.date_approved ? new Date(data.date_approved) : undefined,
      ...(normalized === "disputed_med"
        ? { disputeType: "pix_med", disputeStatus: "open" }
        : {}),
      rawPayload: data as unknown as Record<string, unknown>,
    };
  },

  verifyWebhookSignature({ xSignature, xRequestId, dataId }): boolean {
    const secret = env.MP_WEBHOOK_SECRET;
    if (!secret) {
      return env.APP_ENV !== "production";
    }
    if (!xSignature || !xRequestId || !dataId) {
      return false;
    }

    const parts = Object.fromEntries(
      xSignature.split(",").map((kv) => {
        const [k, v] = kv.trim().split("=");
        return [k, v];
      }),
    );

    const ts = parts.ts;
    const v1 = parts.v1;
    if (!ts || !v1) {
      return false;
    }

    const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
    const expected = createHmac("sha256", secret).update(manifest).digest("hex");

    const bufA = Buffer.from(v1, "utf8");
    const bufB = Buffer.from(expected, "utf8");
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  },
};
