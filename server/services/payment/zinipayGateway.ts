import 'dotenv/config';
import { 
  IPaymentGateway, 
  CreatePaymentParams, 
  CreatePaymentResult, 
  VerifyPaymentParams, 
  VerifyPaymentResult 
} from './types.js';

export class ZiniPayGateway implements IPaymentGateway {
  id = 'zinipay';
  name = 'ZiniPay';

  private getApiKey(): string {
    const key = (
      process.env.ZINIPAY_API_KEY || 
      process.env.ZINI_API_KEY || 
      process.env.VITE_ZINIPAY_API_KEY || 
      ''
    ).trim();
    return key;
  }

  private getBaseUrl(): string {
    return (process.env.ZINIPAY_BASE_URL || 'https://api.zinipay.com').replace(/\/+$/, '');
  }

  isConfigured(): boolean {
    const hasKey = Boolean(this.getApiKey());
    console.log('[ZiniPay Gateway] isConfigured check -> key present:', hasKey);
    return hasKey;
  }

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      console.warn('[ZiniPay] API key is missing from environment variables.');
      return {
        success: false,
        error: 'ZiniPay API Key is not loaded on server.',
      };
    }

    const baseUrl = this.getBaseUrl();
    const endpoint = `${baseUrl}/v1/payment/create`;

    const metadata = {
      user_id: params.userId,
      user_email: params.userEmail,
      plan_id: params.plan.id,
      plan_code: params.plan.code,
      plan_name: params.plan.name,
      validity_days: params.plan.validityDays,
      amount: params.plan.price,
      currency: params.plan.currencyCode,
      region_id: params.plan.regionId,
    };

    const payload = {
      amount: Number(params.plan.price),
      cus_name: params.userName || params.userEmail.split('@')[0] || 'MetaExpress Contributor',
      cus_email: params.userEmail,
      redirect_url: params.redirectUrl,
      cancel_url: params.cancelUrl,
      success_redirect_url: params.redirectUrl,
      cancel_redirect_url: params.cancelUrl,
      webhook_url: params.webhookUrl,
      metadata,
    };

    console.log('===== CREATE PAYMENT =====');
    console.log('Incoming request:', { userId: params.userId, userEmail: params.userEmail });
    console.log('Gateway selected:', this.name);
    console.log('Plan:', params.plan);
    console.log('API URL:', endpoint);
    console.log('Request payload (without API key):', JSON.stringify(payload, null, 2));

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'zini-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      console.log('Response status:', response.status);

      const resText = await response.text();
      let resJson: any = {};
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        console.error('[ZiniPay] Received non-JSON response from create endpoint:', resText);
        console.log('Response body:', resText);
        console.log('==========================');
        return {
          success: false,
          error: `ZiniPay API returned non-JSON response (${response.status}): ${resText.slice(0, 150)}`,
        };
      }

      console.log('Response body:', JSON.stringify(resJson, null, 2));
      console.log('==========================');

      const paymentUrl =
        resJson.data?.payment_url ||
        resJson.payment_url ||
        resJson.data?.checkout_url ||
        resJson.checkout_url ||
        resJson.data?.url ||
        resJson.url;

      const invoiceId =
        resJson.data?.invoice_id ||
        resJson.invoice_id ||
        resJson.data?.id ||
        resJson.id ||
        resJson.data?.transaction_id ||
        resJson.transaction_id;

      const isSuccess =
        response.ok &&
        (resJson.status === true ||
          resJson.status === 'success' ||
          resJson.status === 200 ||
          resJson.code === 200 ||
          Boolean(paymentUrl));

      if (isSuccess && paymentUrl) {
        return {
          success: true,
          paymentUrl,
          invoiceId: invoiceId ? String(invoiceId) : undefined,
          rawResponse: resJson,
        };
      } else {
        const rawErr =
          resJson.message ||
          resJson.error ||
          resJson.msg ||
          resJson.data?.message ||
          resJson.details ||
          (typeof resJson === 'object' ? JSON.stringify(resJson) : String(resJson));
          
        return {
          success: false,
          error: rawErr || `ZiniPay API error (Status ${response.status})`,
          rawResponse: resJson,
        };
      }
    } catch (err: any) {
      console.error('[ZiniPay] Exception in createPayment:', err);
      console.log('Response status: Exception');
      console.log('Response body:', err.message || String(err));
      console.log('==========================');
      return {
        success: false,
        error: err.message || 'Network exception connecting to ZiniPay API.',
      };
    }
  }

  async verifyPayment(params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        success: false,
        status: 'failed',
        invoiceId: params.invoiceId,
        error: 'ZiniPay API Key is not configured on the server.',
      };
    }

    const baseUrl = this.getBaseUrl();
    const endpoint = `${baseUrl}/v1/payment/verify`;

    const payload = {
      invoice_id: params.invoiceId,
      id: params.invoiceId,
    };

    try {
      console.log(`[ZiniPay] Verifying payment for invoice_id: ${params.invoiceId}`);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'zini-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      const resText = await response.text();
      let resJson: any = {};
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        console.error('[ZiniPay] Non-JSON response from verify endpoint:', resText);
        return {
          success: false,
          status: 'failed',
          invoiceId: params.invoiceId,
          error: 'ZiniPay API returned invalid response during verification.',
        };
      }

      console.log('[ZiniPay] Verify response payload:', resJson);

      const statusVal = (
        resJson.status ||
        resJson.data?.status ||
        resJson.payment_status ||
        resJson.data?.payment_status ||
        ''
      ).toString().toUpperCase();

      const isCompleted =
        statusVal === 'COMPLETED' ||
        statusVal === 'SUCCESS' ||
        statusVal === 'PAID' ||
        resJson.status === true ||
        resJson.data?.status === true;

      const metadata = resJson.data?.metadata || resJson.metadata || {};
      const amount = resJson.data?.amount || resJson.amount;
      const currency = resJson.data?.currency || resJson.currency;

      if (isCompleted) {
        return {
          success: true,
          status: 'active',
          invoiceId: params.invoiceId,
          amount: amount ? Number(amount) : undefined,
          currency,
          metadata,
          rawResponse: resJson,
        };
      } else {
        const isPending = statusVal === 'PENDING' || statusVal === 'PROCESSING';
        return {
          success: false,
          status: isPending ? 'pending' : 'failed',
          invoiceId: params.invoiceId,
          error: resJson.message || `Payment verification returned status: ${statusVal || 'INCOMPLETE'}.`,
          rawResponse: resJson,
        };
      }
    } catch (err: any) {
      console.error('[ZiniPay] Exception in verifyPayment:', err);
      return {
        success: false,
        status: 'failed',
        invoiceId: params.invoiceId,
        error: err.message || 'Network error verifying ZiniPay payment.',
      };
    }
  }
}
