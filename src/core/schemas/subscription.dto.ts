export type TSubscriptionPlan = {
  id: string;
  name: string;
  price: number;
  /** Stripe Price ID — só usado no site. Assinaturas do app usam storeProductId (App Store / Play Store), sem Stripe. */
  priceId: string;
  interval: 'month' | 'year' | 'lifetime';
  features: string[];
  popular?: boolean;
  bestValue?: boolean;
  /** ID do produto na App Store e no Google Play. Assinaturas do app são independentes do Stripe. */
  storeProductId?: string;
};

export type TUserSubscription = {
  id: string;
  user_id: string;
  /** No site: Stripe Subscription ID. No app: identificador da loja (store_apple_* / store_google_*), sem relação com Stripe. */
  subscription_id: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete';
  plan_id: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
};

export type TSubscriptionStatus = {
  hasActiveSubscription: boolean;
  subscription: TUserSubscription | null;
  plan: TSubscriptionPlan | null;
  /** false quando não há sessão (auth); usado para mostrar "Faça login" na aba Assinatura */
  isLoggedIn?: boolean;
};
