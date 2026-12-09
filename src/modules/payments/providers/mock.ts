import { randomUUID } from "node:crypto";
import type {
  CreatedPixPaymentResult,
  CreatePixPaymentInput,
  GatewayPaymentSnapshot,
  PaymentProvider,
} from "@/modules/payments/provider";

function buildMockQrSvgDataUrl(orderCode: string, totalCents: number): string {
  const amount = (totalCents / 100).toFixed(2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#ffffff"/><rect x="16" y="16" width="208" height="208" fill="none" stroke="#0f172a" stroke-width="4" rx="12"/><rect x="34" y="34" width="52" height="52" fill="#0f172a"/><rect x="44" y="44" width="32" height="32" fill="#ffffff"/><rect x="52" y="52" width="16" height="16" fill="#0f172a"/><rect x="154" y="34" width="52" height="52" fill="#0f172a"/><rect x="164" y="44" width="32" height="32" fill="#ffffff"/><rect x="172" y="52" width="16" height="16" fill="#0f172a"/><rect x="34" y="154" width="52" height="52" fill="#0f172a"/><rect x="44" y="164" width="32" height="32" fill="#ffffff"/><rect x="52" y="172" width="16" height="16" fill="#0f172a"/><text x="120" y="116" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#0f172a">PIX MOCK</text><text x="120" y="136" text-anchor="middle" font-family="monospace" font-size="11" fill="#475569">${orderCode}</text><text x="120" y="154" text-anchor="middle" font-family="monospace" font-size="11" fill="#0f172a">R$ ${amount}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

export const mockPaymentProvider: PaymentProvider = {
  name: "mock",

  async createPixPayment(
    input: CreatePixPaymentInput,
  ): Promise<CreatedPixPaymentResult> {
    const providerPaymentId = `mock_pix_${randomUUID()}`;
    const amountStr = (input.totalCents / 100).toFixed(2);
    const pixQrCode = `00020126580014BR.GOV.BCB.PIX0136myframe-mock-${input.orderCode}520400005303986540${amountStr.length}${amountStr}5802BR5913MYFRAME MOCK6009SAO PAULO62070503***6304MOCK`;

    return {
      provider: "mock",
      providerPaymentId,
      status: "pending",
      pixQrCode,
      pixQrCodeBase64: buildMockQrSvgDataUrl(input.orderCode, input.totalCents),
      rawPayload: {
        mock: true,
        orderCode: input.orderCode,
        totalCents: input.totalCents,
        platformFeeCents: input.platformFeeCents,
      },
    };
  },

  async getPaymentStatus(
    providerPaymentId: string,
  ): Promise<GatewayPaymentSnapshot> {
    return {
      providerPaymentId,
      status: "pending",
      rawPayload: { mock: true, polled: true },
    };
  },

  verifyWebhookSignature(): boolean {
    return true;
  },
};
