import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Check, 
  Sparkles, 
  Zap, 
  ShieldCheck, 
  Globe, 
  Star, 
  RefreshCw, 
  ArrowRight, 
  CheckCircle2, 
  Building2,
  Lock,
  Wallet
} from 'lucide-react';
import { UserProfile } from '../../types';
import { 
  WebsiteSubscriptionSettings, 
  SubscriptionRegion, 
  DynamicSubscriptionPlan, 
  PaymentGateway 
} from '../../types/subscription';
import { 
  getSubscriptionSettings, 
  getSubscriptionRegions, 
  getSubscriptionPlans, 
  subscribeToSubscriptionUpdates,
  calculateSubscriptionInfo,
  isFreeModeActive,
  INITIAL_SUBSCRIPTION_SETTINGS,
  INITIAL_REGIONS,
  INITIAL_PLANS
} from '../../lib/subscriptionService';
import { 
  createPaymentCheckoutSession, 
  verifyPaymentInvoice 
} from '../../lib/paymentService';

function getPlanButtonText(plan: DynamicSubscriptionPlan, user: UserProfile): string {
  const subInfo = calculateSubscriptionInfo({
    role: user.role,
    plan: user.plan,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionStartDate: user.subscriptionStartDate,
    subscriptionEndDate: user.subscriptionEndDate,
    isLifetime: user.isLifetime,
    subscriptionStatus: user.subscriptionStatus,
  });

  const isFreePlan = plan.price === 0 || plan.name.toLowerCase().includes('free') || plan.code.toLowerCase().includes('free');
  
  const userPlan = (user.subscriptionPlan || user.plan || '').toLowerCase();
  const planName = plan.name.toLowerCase();
  const planCode = plan.code.toLowerCase();

  const isCurrentMatch = 
    (subInfo.isFree && isFreePlan) ||
    (!subInfo.isFree && userPlan.length > 0 && (
      userPlan.includes(planCode) || 
      planName.includes(userPlan) || 
      userPlan.includes(planName)
    ));

  if (isCurrentMatch) {
    if (subInfo.isExpired) {
      return 'Renew Plan';
    }
    return 'Current Plan';
  }

  if (isFreePlan) {
    return 'Current Plan';
  }

  if (subInfo.isExpired) {
    return 'Renew Plan';
  }

  if (!subInfo.isFree && subInfo.status === 'active') {
    return 'Upgrade Plan';
  }

  return 'Subscribe';
}

interface SubscriptionPageProps {
  user: UserProfile;
}

export const SubscriptionPage: React.FC<SubscriptionPageProps> = ({ user }) => {
  const [settings, setSettings] = useState<WebsiteSubscriptionSettings | null>(null);
  const [regions, setRegions] = useState<SubscriptionRegion[]>([]);
  const [allPlans, setAllPlans] = useState<DynamicSubscriptionPlan[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>('local');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState<boolean>(true);

  // Payment Checkout Modal State
  const [checkoutPlan, setCheckoutPlan] = useState<DynamicSubscriptionPlan | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<string>('zinipay');
  const [paymentSuccess, setPaymentSuccess] = useState<boolean>(false);
  const [processingPayment, setProcessingPayment] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Verification Banner State (when returning from ZiniPay redirect)
  const [verificationBanner, setVerificationBanner] = useState<{
    verifying: boolean;
    status?: 'active' | 'failed' | 'pending';
    message?: string;
    plan?: string;
  } | null>(null);

  useEffect(() => {
    loadSubscriptionData();
    checkUrlPaymentCallback();

    // Subscribe to live sync events from Admin Dashboard edits
    const unsubscribe = subscribeToSubscriptionUpdates(() => {
      loadSubscriptionData();
    });

    return () => unsubscribe();
  }, []);

  const checkUrlPaymentCallback = async () => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const invoiceId = urlParams.get('invoice_id') || urlParams.get('invoiceId') || urlParams.get('invoice');
    const paymentStatusParam = urlParams.get('payment_status');

    if (paymentStatusParam === 'cancelled') {
      setVerificationBanner({
        verifying: false,
        status: 'failed',
        message: 'Payment was cancelled.',
      });
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (invoiceId) {
      setVerificationBanner({
        verifying: true,
        status: 'pending',
        message: `Verifying ZiniPay transaction invoice: ${invoiceId}...`,
      });

      const res = await verifyPaymentInvoice(invoiceId, 'zinipay');

      if (res.success && res.verified) {
        setVerificationBanner({
          verifying: false,
          status: 'active',
          plan: res.plan,
          message: `Payment successfully verified with ZiniPay! Active plan: ${res.plan || 'Pro Contributor'}`,
        });
        loadSubscriptionData();
      } else {
        setVerificationBanner({
          verifying: false,
          status: 'failed',
          message: res.error || 'ZiniPay payment verification failed. Your subscription remains unchanged.',
        });
      }

      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  const loadSubscriptionData = async () => {
    try {
      const [s, r, p] = await Promise.all([
        getSubscriptionSettings(),
        getSubscriptionRegions(),
        getSubscriptionPlans(),
      ]);

      const safeSettings = s || INITIAL_SUBSCRIPTION_SETTINGS;
      const safeRegions = Array.isArray(r) ? r : [];
      const safePlans = Array.isArray(p) ? p : [];

      setSettings(safeSettings);
      setRegions(safeRegions);
      setAllPlans(safePlans);

      // Determine enabled regions
      const enabledRegions = safeRegions.filter((reg) => {
        if (reg.id === 'local') return safeSettings.bd_subscription_enabled;
        if (reg.id === 'international') return safeSettings.international_subscription_enabled;
        return reg.is_enabled;
      });

      // Default region logic
      if (enabledRegions.length > 0) {
        const defaultExists = enabledRegions.find((reg) => reg.id === safeSettings.default_billing_region);
        if (defaultExists) {
          setSelectedRegionId(safeSettings.default_billing_region || 'local');
        } else {
          setSelectedRegionId(enabledRegions[0].id);
        }
      }
    } catch (err) {
      console.error('Error loading subscription data in SubscriptionPage:', err);
      setSettings(INITIAL_SUBSCRIPTION_SETTINGS);
      setRegions(INITIAL_REGIONS);
      setAllPlans(INITIAL_PLANS);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;

    setCheckoutError(null);
    setProcessingPayment(true);

    const result = await createPaymentCheckoutSession(checkoutPlan, selectedGateway || 'zinipay');

    if (result.success) {
      if (result.freePlanActivated) {
        setProcessingPayment(false);
        setPaymentSuccess(true);
        setTimeout(() => {
          setPaymentSuccess(false);
          setCheckoutPlan(null);
          loadSubscriptionData();
        }, 2000);
        return;
      }

      if (result.paymentUrl) {
        // Redirect user to ZiniPay hosted checkout page
        window.location.href = result.paymentUrl;
        return;
      }
    }

    setProcessingPayment(false);
    setCheckoutError(result.error || 'Failed to initialize payment session.');
  };

  if (loading || !settings) {
    return (
      <div className="py-20 text-center text-zinc-400 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium">Loading live subscription plans & regional pricing...</p>
      </div>
    );
  }

  if (isFreeModeActive(settings)) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 space-y-8 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-[#18181b] border border-emerald-500/30 shadow-2xl space-y-6 max-w-2xl mx-auto text-slate-900 dark:text-zinc-100">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            🟢 FREE MODE ENABLED
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Unlimited Access For Everyone
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed max-w-lg mx-auto">
              The administrator has temporarily disabled the subscription system.
              <br className="hidden sm:block" />
              All users currently have unlimited access to every feature.
            </p>
          </div>

          <div className="pt-2 flex justify-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              No subscription or payment required
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filter available regions based on admin master toggles
  const availableRegions = (regions || []).filter((reg) => {
    if (!settings) return true;
    if (reg.id === 'local') return settings.bd_subscription_enabled;
    if (reg.id === 'international') return settings.international_subscription_enabled;
    return reg.is_enabled;
  });

  const activeRegion = (regions || []).find((r) => r.id === selectedRegionId) || availableRegions[0] || (regions || [])[0];

  // Active plans for selected region
  const activePlans = (allPlans || []).filter(
    (p) => p.region_id === activeRegion?.id && p.is_active
  );

  // Enabled payment gateways for active region
  const activeGateways = activeRegion?.gateways?.filter((g) => g.is_enabled) || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Verification Status Banner (From ZiniPay Redirect) */}
      {verificationBanner && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 shadow-md transition-all ${
          verificationBanner.verifying 
            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-500/40 text-blue-900 dark:text-blue-300' 
            : verificationBanner.status === 'active'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-300'
        }`}>
          <div className="flex items-center gap-3">
            {verificationBanner.verifying ? (
              <RefreshCw className="w-5 h-5 animate-spin text-blue-600 dark:text-blue-400 shrink-0" />
            ) : verificationBanner.status === 'active' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-rose-200">{verificationBanner.message}</p>
              {verificationBanner.status === 'active' && (
                <p className="text-[11px] opacity-80">Your subscription status and generation limits have been updated in your profile.</p>
              )}
            </div>
          </div>
          <button 
            onClick={() => setVerificationBanner(null)}
            className="text-xs opacity-60 hover:opacity-100 p-1 font-bold text-slate-700 dark:text-rose-300"
          >
            ✕
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          Dynamic Regional Contributor Licensing
        </div>
        <h1 className="text-2xl md:text-4xl font-extrabold text-zinc-100 tracking-tight">
          Upgrade Your Stock Metadata Productivity
        </h1>
        <p className="text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
          Scale your microstock submissions with Vision AI automation. Choose your preferred billing region and localized payment options.
        </p>

        {/* Billing Region Switcher (Bangladesh BDT vs International USD) */}
        {availableRegions.length > 0 && (
          <div className="flex flex-col items-center justify-center space-y-3 pt-3">
            <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider font-mono">
              Select Billing Region
            </div>
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-[#09090b] border border-zinc-800 shadow-xl gap-2">
              {availableRegions.map((reg) => {
                const isSelected = selectedRegionId === reg.id;
                return (
                  <button
                    key={reg.id}
                    onClick={() => setSelectedRegionId(reg.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                    }`}
                  >
                    <span>{reg.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                      isSelected ? 'bg-black/30 text-white' : 'bg-zinc-800 text-zinc-300'
                    }`}>
                      {reg.currency_symbol} {reg.currency_code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Plans Cards Grid */}
      {allPlans.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-zinc-800 bg-[#09090b] space-y-3 max-w-[1140px] mx-auto">
          <Sparkles className="w-8 h-8 text-zinc-600 mx-auto" />
          <h3 className="text-sm font-bold text-zinc-200">No subscription plans found.</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            No plans have been created in the database yet. Admins can add subscription plans in the Admin Dashboard.
          </p>
        </div>
      ) : activePlans.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-zinc-800 bg-[#09090b] space-y-3 max-w-[1140px] mx-auto">
          <Sparkles className="w-8 h-8 text-zinc-600 mx-auto" />
          <h3 className="text-sm font-bold text-zinc-200">No active plans in this region</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Please check back shortly or switch billing regions. Admins can add plans for {activeRegion?.name} in the Admin Dashboard.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-6 items-stretch max-w-[1140px] mx-auto">
          {activePlans.map((plan) => {
            const buttonText = getPlanButtonText(plan, user);
            const isCurrent = buttonText === 'Current Plan';

            return (
              <div
                key={plan.id}
                className={`w-full sm:w-[360px] max-w-[360px] shrink-0 rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-200 ${
                  plan.is_popular
                    ? 'bg-[#18181b] border-2 border-blue-500 shadow-xl shadow-blue-500/10'
                    : 'bg-[#18181b] border border-[#27272a] hover:border-zinc-700 shadow-sm'
                }`}
              >
                {plan.is_popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-blue-600 text-white font-extrabold text-[10px] uppercase tracking-wider shadow-md pointer-events-none z-10">
                    Most Popular
                  </div>
                )}

                <div className="space-y-4 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-zinc-100">{plan.name}</h3>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-1.5 pt-1">
                    <span className="text-3xl font-black text-white">
                      {plan.currency_symbol}{plan.price.toLocaleString()}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">/ {plan.billing_type}</span>

                    {plan.discount_percent > 0 && (
                      <span className="ml-auto px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono border border-emerald-500/30">
                        -{plan.discount_percent}%
                      </span>
                    )}
                  </div>

                  {plan.badge ? (
                    <div className="inline-block px-3 py-1 rounded-xl bg-[#09090b] border border-[#27272a] text-xs font-mono font-semibold text-blue-400 self-start">
                      ⚡ {plan.badge}
                    </div>
                  ) : (
                    <div className="h-7" />
                  )}

                  <div className="space-y-2.5 pt-3 border-t border-[#27272a] flex-1">
                    <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider font-mono">
                      Included Capabilities
                    </div>
                    {plan.features.map((featureText, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{featureText}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#27272a] mt-auto">
                  <button
                    disabled={isCurrent}
                    onClick={() => {
                      if (isCurrent) return;
                      setCheckoutPlan(plan);
                      if (activeGateways.length > 0) {
                        setSelectedGateway(activeGateways[0].id);
                      }
                    }}
                    className={`w-full py-3 rounded-xl font-bold text-xs transition cursor-pointer shadow-md ${
                      isCurrent
                        ? 'bg-[#09090b] text-zinc-500 border border-[#27272a] cursor-default'
                        : plan.button_color || 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {buttonText}
                  </button>


                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setCheckoutPlan(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white"
            >
              ✕
            </button>

            {paymentSuccess ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
                <h3 className="text-lg font-bold text-zinc-100">Subscription Upgraded!</h3>
                <p className="text-xs text-zinc-400">
                  Thank you for upgrading to <strong className="text-white">{checkoutPlan.name}</strong> ({checkoutPlan.currency_symbol}{checkoutPlan.price}). Your account benefits are active.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-semibold mb-1">
                    <ShieldCheck className="w-3 h-3" /> Secure Checkout ({activeRegion.name})
                  </div>
                  <h3 className="text-lg font-bold text-zinc-100">Subscribe to {checkoutPlan.name}</h3>
                  <p className="text-xs text-zinc-400 font-mono">
                    Validity: {checkoutPlan.validity_label || `${checkoutPlan.validity_days || 30} Days`}
                  </p>
                </div>

                {checkoutError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium leading-relaxed">
                    <strong>Payment Initialization Notice:</strong> {checkoutError}
                  </div>
                )}

                <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-zinc-400 font-medium">Total Amount</div>
                    <div className="text-xl font-black text-white">
                      {checkoutPlan.currency_symbol}{checkoutPlan.price.toLocaleString()} <span className="text-xs font-normal text-zinc-400">/ {checkoutPlan.billing_type}</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-blue-500/20 text-blue-300 text-xs font-mono font-bold">
                    {checkoutPlan.currency_code}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={processingPayment}
                  className="w-full h-[52px] rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:bg-slate-400 disabled:text-white disabled:opacity-100 disabled:shadow-none text-white font-bold text-sm shadow-lg shadow-blue-600/20 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer mt-6"
                >
                  {processingPayment ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Initializing Payment...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to Payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
