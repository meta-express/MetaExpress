import { SubscriptionStatus } from './subscription';

export type UserRole = 'super_admin' | 'admin' | 'user';

export type UserStatus = 'active' | 'suspended' | 'deleted' | 'pending';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  display_name?: string;
  username?: string;
  avatar_url?: string;
  role: UserRole;
  status: UserStatus;
  
  // Time-based Subscription fields
  subscription_plan: string;
  subscription_status: SubscriptionStatus;
  subscription_start_date: string;
  subscription_end_date: string;
  remaining_days: number;
  is_lifetime: boolean;
  last_renewed_at?: string;
  next_billing_date?: string;

  plan_id: string;
  plan_name: string;
  created_at: string;
  last_login_at?: string;
  login_count: number;
  ip_address?: string;
  country?: string;
  region?: string;
  notes?: string;
}

export interface WebsiteSettings {
  id?: string;
  site_name: string;
  logo_url: string;
  favicon_url: string;
  hero_title: string;
  hero_subtitle: string;
  footer_text: string;
  contact_email: string;
  support_email: string;
  facebook_url: string;
  youtube_url: string;
  discord_url: string;
  linkedin_url: string;
  privacy_policy: string;
  terms_of_service: string;
  theme_color: string;
  maintenance_mode: boolean;
  updated_at?: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description: string;
  monthly_price: number;
  yearly_price: number;
  validity_days: number;
  validity_label: string;
  features: string[];
  is_active: boolean;
  is_popular?: boolean;
  created_at?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  expiry_date: string;
  usage_limit: number;
  usage_count: number;
  is_active: boolean;
  created_at?: string;
}

export interface CreditTransaction {
  id: string;
  user_id: string;
  user_email: string;
  type: 'add' | 'remove' | 'usage' | 'bonus' | 'refund';
  amount: number;
  balance_after: number;
  reason: string;
  created_by: string;
  created_at: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  masked_key: string;
  user_id: string;
  user_email: string;
  calls_count: number;
  tokens_used: number;
  last_used_at?: string;
  status: 'active' | 'revoked';
  created_at: string;
}

export interface AiModelConfig {
  id: string;
  provider: 'gemini' | 'openai' | 'claude' | 'mistral' | 'flux' | 'google';
  model_id: string;
  name: string;
  description: string;
  is_enabled: boolean;
  price_per_1k_tokens?: number;
  credit_cost?: number;
  context_window?: string;
  category?: string;
  input_price_per_1k?: number;
  output_price_per_1k?: number;
  credit_cost_per_req?: number;
  max_tokens?: number;
  updated_at?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'banner' | 'popup' | 'maintenance';
  is_active: boolean;
  target_audience?: 'all' | 'free' | 'pro' | 'admin';
  target?: string;
  start_date?: string;
  end_date?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_email: string;
  user_role: UserRole;
  action: string;
  category: 'auth' | 'user_management' | 'settings' | 'credits' | 'subscription' | 'storage' | 'security';
  details: string;
  ip_address: string;
  status: 'success' | 'failed' | 'warning';
  created_at: string;
}

export interface StorageFile {
  id: string;
  bucket: 'logo' | 'favicon' | 'banners' | 'marketing' | 'avatars';
  file_name: string;
  file_path: string;
  public_url: string;
  size_bytes: number;
  content_type: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface OverviewMetrics {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalRevenue: number;
  creditsUsed: number;
  apiUsageCount: number;
  aiUsageStats: {
    totalTokens: number;
    generationsCount: number;
    activeModelsCount: number;
  };
}
