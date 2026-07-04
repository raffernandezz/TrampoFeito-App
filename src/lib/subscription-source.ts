/**
 * Assinaturas do app são distintas do Stripe:
 * - Stripe: usadas no site/web; cobrança e cancelamento via API Stripe.
 * - Loja (store): App Store (iOS) e Play Store (Android); cobrança e cancelamento
 *   são feitos na própria loja. O backend grava na mesma tabela `subscriptions`
 *   com identificador que começa por "store_" (store_apple_* ou store_google_*).
 */

const STORE_SUBSCRIPTION_ID_PREFIX = 'store_';

export type SubscriptionSource = 'stripe' | 'store';

/**
 * Indica se a assinatura foi feita na loja (iOS/Android).
 * Assinaturas da loja não têm relação com Stripe.
 */
export function isStoreSubscription(sub: { stripe_subscription_id?: string } | null): boolean {
  return !!sub?.stripe_subscription_id?.startsWith(STORE_SUBSCRIPTION_ID_PREFIX);
}

export function getSubscriptionSource(
  sub: { stripe_subscription_id?: string } | null
): SubscriptionSource {
  return isStoreSubscription(sub) ? 'store' : 'stripe';
}
