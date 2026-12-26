export interface PaymentPlan {
  id: string;
  name: string;
  code: string;
  price: number;
  currencyCode: string;
  currencySymbol: string;
  validityDays: number;
  regionId: string; // 'local' | 'international'
}

export interface CreatePaymentParams {
  userId: string;
  userEmail: string;
  userName?: string;
  plan: PaymentPlan;
  redirectUrl: string;
  cancelUrl: string;
  webhookUrl?: string;
  gatewayOptions?: Record<string, any>;
}

export interface CreatePaymentResult {
  success: boolean;
  paymentUrl?: string;
  invoiceId?: string;
  gatewayTransactionId?: string;
  error?: string;
  rawResponse?: any;
}

export interface VerifyPaymentParams {
  invoiceId: string;
  userId?: string;
  gatewayOptions?: Record<string, any>;
}

export interface VerifyPaymentResult {
  success: boolean;
  status: 'active' | 'pending' | 'failed' | 'cancelled';
  invoiceId: string;
  amount?: number;
  currency?: string;
  metadata?: any;
  error?: string;
  rawResponse?: any;
}

export interface IPaymentGateway {
  id: string;
  name: string;
  isConfigured(): boolean;
  createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult>;
  verifyPayment(params: VerifyPaymentParams): Promise<VerifyPaymentResult>;
}
