export type TSubscriptionPlan = {
  id: string;
  name: string;
  price: number;
  priceId: string; // Stripe Price ID
  interval: 'month' | 'year';
  features: string[];
  popular?: boolean;
};

export type TUserSubscription = {
  id: string;
  user_id: string;
  subscription_id: string; // Stripe Subscription ID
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
};
