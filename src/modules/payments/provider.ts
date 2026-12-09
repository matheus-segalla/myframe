export type NormalizedPaymentStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "refunded"
  | "disputed_med"
  | "charged_back";

export interface CreatePixPaymentInput {
  orderId: string;
  orderCode: string;
  description: string;
  totalCents: number;
  platformFeeCents: number;
  expiresAt: Date;
  buyerName: string;
  buyerEmail: string;
  buyerCpf?: string;
  sellerAccessToken?: string | null;
  notificationUrl?: string;
}

export interface CreatedPixPaymentResult {
  provider: "mock" | "mercado_pago";
  providerPaymentId: string;
  status: NormalizedPaymentStatus;
  pixQrCode: string;
  pixQrCodeBase64?: string | null;
  rawPayload: Record<string, unknown>;
}

export interface GatewayPaymentSnapshot {
  providerPaymentId: string;
  status: NormalizedPaymentStatus;
  gatewayFeeCents?: number;
  paidAt?: Date;
  refundedAt?: Date;
  refundAmountCents?: number;
  disputeType?: "pix_med" | "card_chargeback" | "operational";
  disputeStatus?: "open" | "under_review" | "won" | "lost" | "resolved";
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: "mock" | "mercado_pago";
  createPixPayment(input: CreatePixPaymentInput): Promise<CreatedPixPaymentResult>;
  getPaymentStatus(
    providerPaymentId: string,
    sellerAccessToken?: string | null,
  ): Promise<GatewayPaymentSnapshot>;
  verifyWebhookSignature(params: {
    xSignature: string | null;
    xRequestId: string | null;
    dataId: string;
  }): boolean;
}
