export type BillingType = 'monthly' | 'yearly' | 'lifetime';

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export interface PaymentGateway {
  id: string;
  name: string;
  code: string;
  icon?: string;
  is_enabled: boolean;
  instructions?: string;
  badge_color?: string;
}

export interface SubscriptionRegion {
  id: string;
  name: string;
  code: string;
  currency_code: string;
  currency_symbol: string;
  is_enabled: boolean;
  display_order: number;
  gateways: PaymentGateway[];
}

export interface DynamicSubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description?: string;
  region_id: string; // 'local' | 'international' or custom ID
  currency_code: string; // 'BDT' | 'USD'
  currency_symbol: string; // '৳' | '$'
  price: number;
  billing_type: BillingType;
  validity_days: number; // e.g. 30, 90, 180, 365, or 0 for Lifetime
  validity_label: string; // e.g. '30 Days', '90 Days', '180 Days', '365 Days', 'Lifetime'
  discount_percent: number;
  features: string[];
  button_text?: string;
  button_color?: string;
  badge?: string;
  is_popular: boolean;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WebsiteSubscriptionSettings {
  id?: number | string;
  subscription_enabled: boolean;
  bd_subscription_enabled: boolean;
  international_subscription_enabled: boolean;
  default_billing_region: string;
  updated_at?: string;
}

