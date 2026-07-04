import { supabase, supabaseUrl } from '@/utils/supabase';

/** IDs padrão iOS (App Store Connect): trampofeito_mensal, trampofeito_anual, trampofeito_vitalicio_ */
const DEFAULT_PRODUCT_IDS_APPLE = {
  month: 'trampofeito_mensal',
  year: 'trampofeito_anual',
  lifetime: 'trampofeito_vitalicio_',
} as const;

/** IDs padrão Android (Play Console): definir quando criar os produtos. Por ora placeholders. */
const DEFAULT_PRODUCT_IDS_GOOGLE = {
  month: 'trampofeito_plan_monthly',
  year: 'trampofeito_plan_yearly',
  lifetime: 'trampofeito_vitalicio',
} as const;

/**
 * IDs por loja. Use EXPO_PUBLIC_APPLE_* e EXPO_PUBLIC_GOOGLE_* para sobrescrever.
 * iOS (App Store Connect): trampofeito_mensal, trampofeito_anual, trampofeito_vitalicio_
 * Android: a definir no Play Console (por ora placeholders acima).
 */
export const STORE_PRODUCT_IDS_APPLE = {
  month:
    (process.env.EXPO_PUBLIC_APPLE_PRODUCT_ID_MONTHLY || '').trim() ||
    DEFAULT_PRODUCT_IDS_APPLE.month,
  year:
    (process.env.EXPO_PUBLIC_APPLE_PRODUCT_ID_YEARLY || '').trim() ||
    DEFAULT_PRODUCT_IDS_APPLE.year,
  lifetime:
    (process.env.EXPO_PUBLIC_APPLE_PRODUCT_ID_LIFETIME || '').trim() ||
    DEFAULT_PRODUCT_IDS_APPLE.lifetime,
} as const;

export const STORE_PRODUCT_IDS_GOOGLE = {
  month:
    (process.env.EXPO_PUBLIC_GOOGLE_PRODUCT_ID_MONTHLY || '').trim() ||
    DEFAULT_PRODUCT_IDS_GOOGLE.month,
  year:
    (process.env.EXPO_PUBLIC_GOOGLE_PRODUCT_ID_YEARLY || '').trim() ||
    DEFAULT_PRODUCT_IDS_GOOGLE.year,
  lifetime:
    (process.env.EXPO_PUBLIC_GOOGLE_PRODUCT_ID_LIFETIME || '').trim() ||
    DEFAULT_PRODUCT_IDS_GOOGLE.lifetime,
} as const;

/** Compatibilidade: retorna IDs Apple (use getStoreProductId com platform para o ID correto por loja). */
export const STORE_PRODUCT_IDS = STORE_PRODUCT_IDS_APPLE;

export type SubscriptionInterval = 'month' | 'year' | 'lifetime';

export type StorePlatform = 'ios' | 'android';

/**
 * Retorna o product ID / SKU da loja para o intervalo e a plataforma.
 * iOS → App Store; Android → Play Store. Se storeProductIdFromPlan for passado, usa esse valor.
 */
export function getStoreProductId(
  interval: SubscriptionInterval,
  platform: StorePlatform,
  storeProductIdFromPlan?: string | null
): string {
  if (storeProductIdFromPlan?.trim()) {
    return storeProductIdFromPlan.trim();
  }
  const ids = platform === 'ios' ? STORE_PRODUCT_IDS_APPLE : STORE_PRODUCT_IDS_GOOGLE;
  return ids[interval];
}

/**
 * Envia a compra para o backend validar com Apple/Google e ativar a assinatura.
 * Assinaturas do app (loja) são independentes do Stripe; a Edge Function grava na tabela
 * de assinaturas com identificador store_apple_* / store_google_*.
 */
export async function validateStorePurchase(params: {
  platform: 'ios' | 'android';
  productId: string;
  purchaseToken: string;
  transactionId?: string;
  receipt?: string;
  /** Quando há um único productId (ex.: trampofeito-ios), informa o plano escolhido pelo usuário */
  planType?: 'monthly' | 'yearly' | 'lifetime';
}): Promise<{ ok: boolean; error?: string }> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;

  const response = await fetch(`${supabaseUrl}/functions/v1/validate-store-purchase`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      platform: params.platform,
      productId: params.productId,
      purchaseToken: params.purchaseToken,
      transactionId: params.transactionId,
      receipt: params.receipt,
      planType: params.planType,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return { ok: false, error: data?.error || data?.message || `Erro ${response.status}` };
  }

  return { ok: data?.ok !== false };
}
