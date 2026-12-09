import { env } from "@/lib/env";
import type { PaymentProvider } from "@/modules/payments/provider";
import { mercadoPagoPaymentProvider } from "@/modules/payments/providers/mercado-pago";
import { mockPaymentProvider } from "@/modules/payments/providers/mock";

export function getActivePaymentProvider(): PaymentProvider {
  if (env.PAYMENT_PROVIDER === "mercado_pago") {
    return mercadoPagoPaymentProvider;
  }
  return mockPaymentProvider;
}

export function getPaymentProviderByName(name: string): PaymentProvider {
  if (name === "mercado_pago") {
    return mercadoPagoPaymentProvider;
  }
  return mockPaymentProvider;
}

export {
  buildMercadoPagoConnectUrl,
  ensureValidSellerAccessToken,
  exchangeMercadoPagoCode,
  refreshExpiringMercadoPagoTokens,
  refreshSellerToken,
} from "./oauth";
export { applyPaymentStateTransition } from "./settlement";
export type {
  CreatedPixPaymentResult,
  CreatePixPaymentInput,
  GatewayPaymentSnapshot,
  NormalizedPaymentStatus,
  PaymentProvider,
} from "./provider";
