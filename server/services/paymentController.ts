import 'dotenv/config';
import { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { paymentGatewayManager } from './payment/gatewayManager.js';
import { PaymentPlan } from './payment/types.js';

// Get Supabase client on the server
function getSupabaseServerClient(userToken?: string) {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    console.warn('[Server] Supabase URL is missing.');
    return null;
  }

  if (serviceKey) {
    return createClient(url, serviceKey, { auth: { persistSession: false } });
  }

  if (anonKey) {
    return createClient(url, anonKey, {
      auth: { persistSession: false },
      global: {
        headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
      },
    });
  }

  return null;
}

// Extract and verify authenticated user from request Authorization header
async function verifyUserAuth(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) return null;

  const supabaseClient = getSupabaseServerClient(token);
  if (!supabaseClient) return null;

  try {
    const { data, error } = await supabaseClient.auth.getUser(token);
    if (error || !data?.user) {
      console.warn('[Server Auth] Token verification failed:', error?.message);
      return null;
    }
    return { user: data.user, token, supabaseClient };
  } catch (err) {
    console.error('[Server Auth] Exception verifying token:', err);
    return null;
  }
}

// 1. Create Payment Session Endpoint
export async function handleCreatePaymentSession(req: Request, res: Response) {
  console.log('ENTERED handleCreatePaymentSession');
  console.log('===== CREATE PAYMENT SESSION REQUEST =====');
  console.log('Step 1: Request received');
  console.log('  Body:', JSON.stringify(req.body));
  console.log('  Headers Authorization:', req.headers.authorization ? '[PRESENT]' : '[MISSING]');

  try {
    // Authenticate user
    const auth = await verifyUserAuth(req);
    console.log('Step 2: Authenticated user result:', auth ? { id: auth.user.id, email: auth.user.email } : 'UNAUTHENTICATED');

    if (!auth) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Only authenticated users can purchase plans.',
        error: 'Authentication required. Only authenticated users can purchase plans.',
      });
    }

    const { user } = auth;
    const { 
      planId, 
      customPlan, 
      gateway = 'zinipay',
      returnUrl,
      cancelUrl
    } = req.body || {};

    // Select gateway
    const selectedGateway = paymentGatewayManager.getGateway(gateway);
    console.log('Step 3: Selected gateway:', gateway, selectedGateway ? { id: selectedGateway.id, name: selectedGateway.name, isConfigured: selectedGateway.isConfigured() } : 'NOT FOUND');

    if (!selectedGateway) {
      return res.status(400).json({
        success: false,
        message: `Payment gateway '${gateway}' is not supported. Supported gateways: zinipay`,
        error: `Payment gateway '${gateway}' is not supported. Supported gateways: zinipay`,
      });
    }

    console.log("selectedGateway.isConfigured() =", selectedGateway.isConfigured());
    console.log("Gateway object =", selectedGateway);
    if (!selectedGateway.isConfigured()) {
      console.log("ENTERED NOT CONFIGURED BLOCK");
      console.warn('  Notice: Gateway isConfigured() returned false during request execution!');
      return res.status(400).json({
        success: false,
        message: `${selectedGateway.name} is not configured on the server.`,
        error: `${selectedGateway.name} is not configured on the server.`,
      });
    }

    if (!planId && !customPlan) {
      return res.status(400).json({
        success: false,
        message: 'Plan selection is required to create a payment session.',
        error: 'Plan selection is required to create a payment session.',
      });
    }

    // Resolve plan details
    console.log('Step 4: Selected plan request params:', { planId, customPlan });
    let selectedPlan: PaymentPlan | null = null;
    let supabaseQueryResult: any = null;

    if (customPlan) {
      selectedPlan = {
        id: customPlan.id || planId || 'custom_plan',
        name: customPlan.name || 'Subscription Plan',
        code: customPlan.code || 'pro',
        price: Number(customPlan.price || 0),
        currencyCode: customPlan.currency_code || customPlan.currencyCode || 'BDT',
        currencySymbol: customPlan.currency_symbol || customPlan.currencySymbol || '৳',
        validityDays: Number(customPlan.validity_days ?? customPlan.validityDays ?? 30),
        regionId: customPlan.region_id || customPlan.regionId || 'local',
      };
    } else if (planId) {
      try {
        const { data: dbPlan, error: dbErr } = await auth.supabaseClient
          .from('plans')
          .select('*')
          .eq('id', planId)
          .maybeSingle();

        supabaseQueryResult = { dbPlan, error: dbErr?.message || null };
        console.log('Step 5: Supabase query result from public.plans:', supabaseQueryResult);

        if (dbPlan) {
          selectedPlan = {
            id: dbPlan.id,
            name: dbPlan.name,
            code: dbPlan.code || dbPlan.id,
            price: Number(dbPlan.monthly_price ?? dbPlan.yearly_price ?? 0),
            currencyCode: dbPlan.currency_code || (dbPlan.region_id === 'international' ? 'USD' : 'BDT'),
            currencySymbol: dbPlan.currency_symbol || (dbPlan.region_id === 'international' ? '$' : '৳'),
            validityDays: Number(dbPlan.validity_days ?? 30),
            regionId: dbPlan.region_id || 'local',
          };
        }
      } catch (err: any) {
        supabaseQueryResult = { error: err.message };
        console.warn('Step 5: Supabase query exception:', err.message);
      }
    }

    console.log('Resolved selected plan:', selectedPlan);

    if (!selectedPlan) {
      return res.status(400).json({
        success: false,
        message: `Invalid plan specified: '${planId}'.`,
        error: `Invalid plan specified: '${planId}'.`,
      });
    }

    // Handle zero price (Free Plan)
    if (selectedPlan.price === 0) {
      const now = new Date();
      const endDate = new Date(now.getTime() + selectedPlan.validityDays * 24 * 60 * 60 * 1000);

      const subPayload = {
        user_id: user.id,
        plan: selectedPlan.name,
        status: 'active',
        start_date: now.toISOString(),
        end_date: endDate.toISOString(),
        updated_at: now.toISOString(),
      };

      await auth.supabaseClient.from('subscriptions').upsert(subPayload, { onConflict: 'user_id' });

      return res.json({
        success: true,
        freePlanActivated: true,
        message: `Successfully activated ${selectedPlan.name}!`,
        plan: selectedPlan.name,
      });
    }

    // Construct app callback URLs
    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const finalReturnUrl = returnUrl || `${origin}/subscription?payment_status=success&gateway=${gateway}`;
    const finalCancelUrl = cancelUrl || `${origin}/subscription?payment_status=cancelled&gateway=${gateway}`;
    const webhookUrl = `${origin}/api/payments/webhook/zinipay`;

    console.log('Step 6: Payload parameters prepared for gateway createPayment:');
    console.log('  UserId:', user.id);
    console.log('  UserEmail:', user.email);
    console.log('  Plan:', selectedPlan.name, selectedPlan.price, selectedPlan.currencyCode);
    console.log('  RedirectUrl:', finalReturnUrl);
    console.log('  CancelUrl:', finalCancelUrl);
    console.log('  WebhookUrl:', webhookUrl);

    const result = await selectedGateway.createPayment({
      userId: user.id,
      userEmail: user.email!,
      userName: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0],
      plan: selectedPlan,
      redirectUrl: finalReturnUrl,
      cancelUrl: finalCancelUrl,
      webhookUrl,
    });

    console.log('Step 7: Response from ZiniPay (via gateway createPayment result):', result);

    if (result.success && result.paymentUrl) {
      return res.json({
        success: true,
        paymentUrl: result.paymentUrl,
        invoiceId: result.invoiceId,
        gateway: gateway,
        plan: selectedPlan.name,
        amount: selectedPlan.price,
        currency: selectedPlan.currencyCode,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: result.error || 'Failed to create payment checkout session.',
        error: result.error || 'Failed to create payment checkout session.',
        rawResponse: result.rawResponse,
      });
    }
  } catch (error: any) {
    console.error('===== EXCEPTION IN /api/payments/create-session =====');
    console.error('error.message:', error?.message);
    console.error('error.stack:', error?.stack);
    console.error('error.cause:', error?.cause);
    console.error('error.response:', error?.response);
    console.error('Full exception object:', error);
    console.error('=====================================================');

    return res.status(500).json({
      success: false,
      message: error?.message || String(error),
      stack: error?.stack || null,
      cause: error?.cause || null,
      response: error?.response ?? null,
    });
  }
}

// 2. Verify Payment Endpoint (Server verification with ZiniPay API)
export async function handleVerifyPayment(req: Request, res: Response) {
  try {
    const auth = await verifyUserAuth(req);
    const { 
      invoiceId, 
      gateway = 'zinipay',
      planId,
      planName: requestedPlanName,
      validityDays: requestedValidityDays
    } = req.body || {};

    if (!invoiceId) {
      return res.status(400).json({
        success: false,
        error: 'Invoice ID is required for payment verification.',
      });
    }

    const selectedGateway = paymentGatewayManager.getGateway(gateway);
    if (!selectedGateway) {
      return res.status(400).json({
        success: false,
        error: `Payment gateway '${gateway}' not found.`,
      });
    }

    // Verify payment status with ZiniPay API directly on the server
    const verification = await selectedGateway.verifyPayment({
      invoiceId,
      userId: auth?.user?.id,
    });

    console.log(`[Payment Verification Result] Invoice: ${invoiceId}, Verified: ${verification.success}, Status: ${verification.status}`);

    if (verification.success && verification.status === 'active') {
      // Determine user ID
      const targetUserId = auth?.user?.id || verification.metadata?.user_id;

      if (!targetUserId) {
        return res.status(400).json({
          success: false,
          error: 'Payment verified, but user session could not be resolved.',
        });
      }

      // Determine Plan Details from metadata or fallbacks
      const meta = verification.metadata || {};
      const planName = 
        meta.plan_name || 
        requestedPlanName || 
        'Pro Contributor';

      const validityDays = Number(
        meta.validity_days ?? 
        requestedValidityDays ?? 
        30
      );

      const isLifetime = Boolean(
        meta.is_lifetime || 
        meta.plan_code === 'enterprise' || 
        validityDays === 0 || 
        planName.toLowerCase().includes('lifetime')
      );

      const now = new Date();
      const startDate = now.toISOString();
      const endDate = isLifetime 
        ? new Date(now.getTime() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString()
        : new Date(now.getTime() + (validityDays || 30) * 24 * 60 * 60 * 1000).toISOString();

      const supabaseClient = auth?.supabaseClient || getSupabaseServerClient();

      if (supabaseClient) {
        // Update public.subscriptions table for user (Requirement 7)
        const subPayload = {
          user_id: targetUserId,
          plan: planName,
          status: 'active',
          start_date: startDate,
          end_date: endDate,
          is_lifetime: isLifetime,
          updated_at: startDate,
        };

        const { error: subErr } = await supabaseClient
          .from('user_subscriptions')
          .upsert(subPayload, { onConflict: 'user_id' });

        if (subErr) {
          console.error('[Payment Verify Error] User subscriptions table update error:', subErr.message, subErr);
        } else {
          console.log(`[Payment Verify Success] Updated public.user_subscriptions for user ${targetUserId} with plan: ${planName}, status: active, is_lifetime: ${isLifetime}`);
        }

        // Also update public.profiles table
        const profilePayload = {
          id: targetUserId,
          subscription_plan: planName,
          plan_name: planName,
          subscription_status: 'active',
          subscription_start_date: startDate,
          subscription_end_date: endDate,
          is_lifetime: isLifetime,
          updated_at: startDate,
        };

        const { error: profErr } = await supabaseClient
          .from('profiles')
          .upsert(profilePayload, { onConflict: 'id' });

        if (profErr) {
          console.warn('[Payment Verify Notice] Profiles table update notice:', profErr.message);
        }
      }

      return res.json({
        success: true,
        verified: true,
        status: 'active',
        plan: planName,
        startDate,
        endDate,
        invoiceId,
        message: `Payment successfully verified with ZiniPay! Subscription activated: ${planName}`,
      });
    } else {
      // Payment verification failed or incomplete - KEEP subscription UNCHANGED
      return res.json({
        success: false,
        verified: false,
        status: verification.status || 'failed',
        invoiceId,
        error: verification.error || 'Payment verification failed. Subscription remains unchanged.',
      });
    }
  } catch (err: any) {
    console.error('[Payment API Error] handleVerifyPayment:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Internal server error while verifying payment.',
    });
  }
}

// 3. Webhook Endpoint for Async Payment Notifications
export async function handleZiniPayWebhook(req: Request, res: Response) {
  try {
    const payload = req.body || {};
    console.log('[ZiniPay Webhook Received]:', payload);

    const invoiceId = payload.invoice_id || payload.id || payload.data?.invoice_id;
    if (invoiceId) {
      const gateway = paymentGatewayManager.getGateway('zinipay');
      if (gateway) {
        const verification = await gateway.verifyPayment({ invoiceId });
        if (verification.success && verification.status === 'active') {
          const userId = verification.metadata?.user_id;
          const planName = verification.metadata?.plan_name || 'Pro Contributor';
          const validityDays = Number(verification.metadata?.validity_days || 30);

          if (userId) {
            const supabaseClient = getSupabaseServerClient();
            if (supabaseClient) {
              const now = new Date();
              const startDate = now.toISOString();
              const endDate = new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000).toISOString();

              await supabaseClient
                .from('user_subscriptions')
                .upsert({
                  user_id: userId,
                  plan: planName,
                  status: 'active',
                  start_date: startDate,
                  end_date: endDate,
                  updated_at: startDate,
                }, { onConflict: 'user_id' });

              await supabaseClient
                .from('profiles')
                .upsert({
                  id: userId,
                  subscription_plan: planName,
                  plan_name: planName,
                  subscription_status: 'active',
                  subscription_start_date: startDate,
                  subscription_end_date: endDate,
                  updated_at: startDate,
                }, { onConflict: 'id' });

              console.log(`[ZiniPay Webhook] Successfully processed subscription for user ${userId}`);
            }
          }
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err: any) {
    console.error('[ZiniPay Webhook Error]:', err);
    return res.status(200).json({ received: true, error: err.message });
  }
}

// 4. List Available Payment Gateways Endpoint
export function handleListGateways(req: Request, res: Response) {
  const gateways = paymentGatewayManager.listGateways();
  res.json({
    success: true,
    gateways,
  });
}
