import { supabase } from './supabaseClient';
import { DynamicSubscriptionPlan } from '../types/subscription';

export interface CreateCheckoutResult {
  success: boolean;
  paymentUrl?: string;
  invoiceId?: string;
  freePlanActivated?: boolean;
  message?: string;
  error?: string;
}

export interface VerifyCheckoutResult {
  success: boolean;
  verified?: boolean;
  status?: 'active' | 'pending' | 'failed' | 'cancelled';
  plan?: string;
  startDate?: string;
  endDate?: string;
  invoiceId?: string;
  error?: string;
}

export async function createPaymentCheckoutSession(
  plan: DynamicSubscriptionPlan,
  gateway: string = 'zinipay'
): Promise<CreateCheckoutResult> {
  if (!supabase) {
    return {
      success: false,
      error: 'Supabase client is not initialized. Please connect Supabase.',
    };
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !session.access_token) {
      return {
        success: false,
        error: 'Authentication required. Only authenticated users can purchase subscription plans.',
      };
    }

    const payload = {
      planId: plan.id,
      gateway,
      customPlan: {
        id: plan.id,
        name: plan.name,
        code: plan.code,
        price: plan.price,
        currency_code: plan.currency_code,
        currency_symbol: plan.currency_symbol,
        validity_days: plan.validity_days || 30,
        region_id: plan.region_id,
      },
      returnUrl: `${window.location.origin}/subscription?payment_status=success&gateway=${gateway}`,
      cancelUrl: `${window.location.origin}/subscription?payment_status=cancelled&gateway=${gateway}`,
    };

    const response = await fetch('/api/payments/create-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
    });

    let data: any = {};
    try {
      data = await response.json();
    } catch (parseErr: any) {
      data = { parseError: parseErr.message };
    }

    if (response.ok && data.success) {
      return {
        success: true,
        paymentUrl: data.paymentUrl,
        invoiceId: data.invoiceId,
        freePlanActivated: data.freePlanActivated,
        message: data.message,
      };
    } else {
      const stack = new Error().stack;
      console.error('[POST /api/payments/create-session Error Log]:');
      console.log('HTTP status:', response.status);
      console.log('response body:', data);
      console.log('stack trace:', stack);
      console.log('server error:', data.error || data.message || data.details || 'Unknown server error');

      const serverErrorMessage = data.error || data.message || `HTTP ${response.status} Error: ${JSON.stringify(data)}`;

      return {
        success: false,
        error: serverErrorMessage,
      };
    }
  } catch (err: any) {
    const stack = err.stack || new Error().stack;
    console.error('[POST /api/payments/create-session Exception]:');
    console.log('HTTP status: Exception');
    console.log('response body:', err.message || err);
    console.log('stack trace:', stack);
    console.log('server error:', err.message || String(err));

    return {
      success: false,
      error: err.message || 'Network exception while connecting to payment service.',
    };
  }
}

export async function verifyPaymentInvoice(
  invoiceId: string,
  gateway: string = 'zinipay',
  planName?: string
): Promise<VerifyCheckoutResult> {
  try {
    let accessToken = '';
    if (supabase) {
      const { data: { session } } = await supabase.auth.getSession();
      accessToken = session?.access_token || '';
    }

    const response = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        invoiceId,
        gateway,
        planName,
      }),
    });

    const data = await response.json();

    if (response.ok && data.success && data.verified) {
      return {
        success: true,
        verified: true,
        status: data.status || 'active',
        plan: data.plan,
        startDate: data.startDate,
        endDate: data.endDate,
        invoiceId: data.invoiceId,
        error: undefined,
      };
    } else {
      return {
        success: false,
        verified: false,
        status: data.status || 'failed',
        invoiceId,
        error: data.error || 'Payment verification failed. Your subscription remains unchanged.',
      };
    }
  } catch (err: any) {
    console.error('Error verifying payment invoice:', err);
    return {
      success: false,
      verified: false,
      status: 'failed',
      invoiceId,
      error: err.message || 'Network exception verifying payment invoice.',
    };
  }
}
