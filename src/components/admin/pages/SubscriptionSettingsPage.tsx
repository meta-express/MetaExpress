import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  Sparkles, 
  Globe, 
  ShieldCheck, 
  ArrowUp, 
  ArrowDown, 
  Star, 
  DollarSign, 
  RefreshCw, 
  Sliders, 
  Tag, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  Zap,
  AlertTriangle
} from 'lucide-react';
import { 
  WebsiteSubscriptionSettings, 
  SubscriptionRegion, 
  DynamicSubscriptionPlan, 
  PaymentGateway, 
  BillingType 
} from '../../../types/subscription';
import { 
  getSubscriptionSettings, 
  saveSubscriptionSettings, 
  getSubscriptionRegions, 
  saveSubscriptionRegion, 
  getSubscriptionPlans, 
  saveSubscriptionPlan, 
  deleteSubscriptionPlan, 
  reorderSubscriptionPlans,
  isFreeModeActive
} from '../../../lib/subscriptionService';

function generateSafeUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID();
    } catch {
      // fallback
    }
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const SubscriptionSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<WebsiteSubscriptionSettings | null>(null);
  const [regions, setRegions] = useState<SubscriptionRegion[]>([]);
  const [plans, setPlans] = useState<DynamicSubscriptionPlan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [activeRegionTab, setActiveRegionTab] = useState<string>('local');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State for editing or creating a plan
  const [editingPlan, setEditingPlan] = useState<Partial<DynamicSubscriptionPlan>>({
    name: '',
    code: '',
    description: '',
    region_id: 'local',
    currency_code: 'BDT',
    currency_symbol: '৳',
    price: 990,
    billing_type: 'monthly',
    discount_percent: 0,
    features: ['500 AI Generations / mo', 'Batch processing', 'All Marketplace CSVs'],
    button_text: 'Subscribe Now',
    button_color: 'bg-blue-600 hover:bg-blue-500',
    badge: '',
    is_popular: false,
    display_order: 1,
    is_active: true,
    validity_days: 30,
    validity_label: '30 Days',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [s, r, p] = await Promise.all([
      getSubscriptionSettings(),
      getSubscriptionRegions(),
      getSubscriptionPlans(),
    ]);
    console.log("regions =", r);
    setSettings(s);
    setRegions(r);
    setPlans(p);
    console.log("activeRegionTab =", activeRegionTab);
console.log(
  "plan region_ids =",
  p.map(x => x.region_id)
);
    if (s.default_billing_region) {
    const defaultRegion = r.find(
        region =>
            region.id === s.default_billing_region ||
            region.name === s.default_billing_region
    );

    setActiveRegionTab(defaultRegion?.id || "local");
}
    setLoading(false);
  };

  const notify = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSettingsUpdate = async (newSettings: WebsiteSubscriptionSettings) => {
    setSavingSettings(true);
    const result = await saveSubscriptionSettings(newSettings);
    setSavingSettings(false);

    if (!result.success) {
      notify('error', result.error || 'Failed to update subscription settings in Supabase.');
      // Re-fetch from DB to revert UI back to persistent database values
      const latest = await getSubscriptionSettings();
      setSettings(latest);
      return;
    }

    // After a successful update, reload the latest values from Supabase
    const latest = await getSubscriptionSettings();
    setSettings(latest);
    notify('success', 'Global subscription controls updated and live-synced in public.site_settings!');
  };

  const handleToggleGateway = async (regionId: string, gatewayId: string) => {
    const region = regions.find((r) => r.id === regionId);
    if (!region) return;

    const updatedGateways = (region.gateways ?? []).map((g) =>
      g.id === gatewayId ? { ...g, is_enabled: !g.is_enabled } : g
    );

    const updatedRegion: SubscriptionRegion = {
      ...region,
      gateways: updatedGateways,
    };

    const success = await saveSubscriptionRegion(updatedRegion);
    if (!success) {
      notify('error', `Failed to update payment gateway for ${region.name} in database.`);
      const updatedRegions = await getSubscriptionRegions();
      setRegions(updatedRegions);
      return;
    }

    const updatedRegions = await getSubscriptionRegions();
    setRegions(updatedRegions);
    notify('success', `Payment Gateway toggled for ${region.name}!`);
  };

  const handleOpenCreatePlan = (regionId: string) => {
    const targetRegion = regions.find((r) => r.id === regionId) || regions[0];
    const regionPlans = plans.filter((p) => p.region_id === regionId);
    const nextOrder = regionPlans.length + 1;

    setEditingPlan({
      id: '',
      name: '',
      code: '',
      description: '',
      region_id: targetRegion ? targetRegion.id : 'local',
      currency_code: targetRegion ? targetRegion.currency_code : 'BDT',
      currency_symbol: targetRegion ? targetRegion.currency_symbol : '৳',
      price: targetRegion?.currency_code === 'USD' ? 29 : 1490,
      billing_type: 'monthly',
      discount_percent: 0,
      features: ['2,000 AI Generations / mo', 'Vision AI Analysis', 'Standard Support'],
      button_text: `Upgrade Plan`,
      button_color: 'bg-emerald-600 hover:bg-emerald-500',
      badge: '',
      is_popular: false,
      display_order: nextOrder,
      is_active: true,
      validity_days: 30,
      validity_label: '30 Days',
    });
    setModalOpen(true);
  };

  const handleOpenEditPlan = (plan: DynamicSubscriptionPlan) => {
    setEditingPlan({ ...plan });
    setModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan.name || !editingPlan.region_id) return;

    const targetRegion = regions.find((r) => r.id === editingPlan.region_id);
    const currencyCode = editingPlan.currency_code || targetRegion?.currency_code || 'BDT';
    const currencySymbol = editingPlan.currency_symbol || targetRegion?.currency_symbol || '৳';

    const isUuid = Boolean(editingPlan.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(editingPlan.id));

    const planToSave: DynamicSubscriptionPlan = {
      id: isUuid ? editingPlan.id : generateSafeUUID(),
      name: editingPlan.name,
      code: editingPlan.code || editingPlan.name.toLowerCase().replace(/\s+/g, '_'),
      description: editingPlan.description || '',
      region_id: editingPlan.region_id,
      currency_code: currencyCode,
      currency_symbol: currencySymbol,
      price: Number(editingPlan.price ?? 0),
      billing_type: (editingPlan.billing_type as BillingType) || 'monthly',
      discount_percent: Number(editingPlan.discount_percent ?? 0),
      features: editingPlan.features || [],
      button_text: editingPlan.button_text || 'Subscribe Now',
      button_color: editingPlan.button_color || 'bg-blue-600 hover:bg-blue-500',
      badge: editingPlan.badge || '',
      is_popular: Boolean(editingPlan.is_popular),
      display_order: Number(editingPlan.display_order ?? 1),
      is_active: editingPlan.is_active ?? true,
      validity_days: Number(editingPlan.validity_days ?? 30),
      validity_label: editingPlan.validity_label || `${editingPlan.validity_days || 30} Days`,
      created_at: editingPlan.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const success = await saveSubscriptionPlan(planToSave);
    if (!success) {
      notify('error', `Failed to save plan "${planToSave.name}" in database.`);
      return;
    }
    await loadData();
    setModalOpen(false);
    notify('success', `Saved plan "${planToSave.name}" successfully!`);
  };

  const handleDeletePlan = async (planId: string, planName: string) => {
    if (confirm(`Are you sure you want to delete the plan "${planName}"?`)) {
      const success = await deleteSubscriptionPlan(planId);
      if (!success) {
        notify('error', `Failed to delete plan "${planName}" in database.`);
        return;
      }
      await loadData();
      notify('success', `Deleted plan "${planName}".`);
    }
  };

  const handleTogglePopular = async (plan: DynamicSubscriptionPlan) => {
    const updatedPlan: DynamicSubscriptionPlan = {
      ...plan,
      is_popular: !plan.is_popular,
    };
    const success = await saveSubscriptionPlan(updatedPlan);
    if (!success) {
      notify('error', `Failed to update popular status for "${plan.name}" in database.`);
      return;
    }
    await loadData();
    notify('success', `Updated popular status for "${plan.name}".`);
  };

  const handleToggleActive = async (plan: DynamicSubscriptionPlan) => {
    const updatedPlan: DynamicSubscriptionPlan = {
      ...plan,
      is_active: !plan.is_active,
    };
    const success = await saveSubscriptionPlan(updatedPlan);
    if (!success) {
      notify('error', `Failed to update status for "${plan.name}" in database.`);
      return;
    }
    await loadData();
    notify('success', `Toggled plan status to ${updatedPlan.is_active ? 'Active' : 'Inactive'}.`);
  };

  const handleMoveOrder = async (plan: DynamicSubscriptionPlan, direction: 'up' | 'down') => {
    const regionPlans = plans.filter((p) => p.region_id === plan.region_id);
    const currIdx = regionPlans.findIndex((p) => p.id === plan.id);
    if (currIdx < 0) return;

    const targetIdx = direction === 'up' ? currIdx - 1 : currIdx + 1;
    if (targetIdx < 0 || targetIdx >= regionPlans.length) return;

    // Swap display orders
    const tempOrder = regionPlans[currIdx].display_order;
    regionPlans[currIdx].display_order = regionPlans[targetIdx].display_order;
    regionPlans[targetIdx].display_order = tempOrder;

    const success = await reorderSubscriptionPlans(regionPlans);
    if (!success) {
      notify('error', 'Failed to reorder plans in database.');
      return;
    }
    await loadData();
    notify('success', 'Plan display order reordered!');
  };

  const currentRegionPlans = plans.filter((p) => p.region_id === activeRegionTab);
  const activeRegionData = regions.find((r) => r.id === activeRegionTab);

  if (loading || !settings) {
    return (
      <div className="p-12 text-center text-zinc-400 flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-xs">Loading subscription configuration from public.site_settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#09090b] border border-zinc-800 p-6 rounded-2xl shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-1">
            <Sliders className="w-3.5 h-3.5" /> Dynamic Admin Subscription Engine
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Subscription Settings & Regional Pricing</h1>
          <p className="text-xs text-zinc-400 max-w-2xl">
            Manage multi-region subscription systems (Local Bangladesh BDT & International USD), payment gateway availability, plan features, pricing, and live-synced frontend controls.
          </p>
        </div>

        <button
          onClick={() => handleOpenCreatePlan(activeRegionTab)}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add New Plan ({activeRegionData?.currency_code || 'BDT'})
        </button>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          )}
          <span className="flex-1">{notification.message}</span>
        </div>
      )}

      {/* Global Controls & Master Toggles */}
      {(() => {
        const isFreeMode = isFreeModeActive(settings);
        const systemEnabled = settings.subscription_enabled !== false;
        const localEnabled = settings.bd_subscription_enabled !== false;
        const intlEnabled = settings.international_subscription_enabled !== false;
        const defaultRegion = settings.default_billing_region || 'local';

        return (
          <div className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 space-y-5 shadow-sm text-slate-900 dark:text-zinc-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800/80 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Master Regional Subscription Controls
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Configure global subscription enforcement, regional pricing toggles, and default checkout settings.
                </p>
              </div>

              {/* Large Status Badge */}
              <div className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-2 border shrink-0 ${
                isFreeMode 
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' 
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              }`}>
                <span className={`w-2.5 h-2.5 rounded-full ${isFreeMode ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
                <span>{isFreeMode ? '🔴 FREE MODE ENABLED' : '🟢 Subscription System Enabled'}</span>
              </div>
            </div>

            {/* Warning Banner when FREE MODE is Active */}
            {isFreeMode && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 flex items-center gap-3 text-xs font-semibold shadow-xs">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
                <span>Subscription system is currently disabled. All registered users have unlimited access.</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Master Subscription System Toggle Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 flex items-center justify-between shadow-xs">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Subscription System</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    {systemEnabled ? '🟢 Enabled' : '🔴 Disabled (FREE MODE)'}
                  </div>
                </div>
                <button
                  disabled={savingSettings}
                  onClick={() =>
                    handleSettingsUpdate({
                      ...settings,
                      subscription_enabled: !systemEnabled,
                    })
                  }
                  className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                    systemEnabled ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-zinc-800 justify-start'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                </button>
              </div>

              {/* Toggle Local Subscription */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 flex items-center justify-between shadow-xs">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <span>🇧🇩 Local Subscription (BDT ৳)</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    Bangladesh payment options & BDT pricing.
                  </div>
                </div>
                <button
                  disabled={savingSettings}
                  onClick={() =>
                    handleSettingsUpdate({
                      ...settings,
                      bd_subscription_enabled: !localEnabled,
                    })
                  }
                  className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                    localEnabled ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-zinc-800 justify-start'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                </button>
              </div>

              {/* Toggle International Subscription */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 flex items-center justify-between shadow-xs">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <span>🌐 International Subscription (USD $)</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    International USD plans & global gateways.
                  </div>
                </div>
                <button
                  disabled={savingSettings}
                  onClick={() =>
                    handleSettingsUpdate({
                      ...settings,
                      international_subscription_enabled: !intlEnabled,
                    })
                  }
                  className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                    intlEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 dark:bg-zinc-800 justify-start'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                </button>
              </div>

              {/* Default Region Selection */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 space-y-1.5 shadow-xs">
                <label className="block text-xs font-bold text-slate-900 dark:text-zinc-100">Default Billing Region</label>
                <select
                  disabled={savingSettings}
                  value={defaultRegion}
                  onChange={(e) =>
                    handleSettingsUpdate({
                      ...settings,
                      default_billing_region: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer shadow-xs"
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.currency_code})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                  Default selection on Subscription page.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Region Tabs Header & Gateway Toggles */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            {regions.map((reg) => (
              <button
                key={reg.id}
                onClick={() => setActiveRegionTab(reg.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  activeRegionTab === reg.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <span>{reg.name}</span>
                <span className="px-2 py-0.5 rounded bg-black/30 text-[10px] font-mono">
                  {reg.currency_code} ({reg.currency_symbol})
                </span>
              </button>
            ))}
          </div>

          <div className="text-xs text-zinc-400 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Configuring Gateways & Plans for: </span>
            <strong className="text-white font-mono">{activeRegionData?.name}</strong>
          </div>
        </div>

        {/* Payment Gateways Config Box for Selected Region */}
        {activeRegionData && (
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-zinc-200 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-400" /> Supported Payment Gateways for {activeRegionData.name}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Select which payment gateways users in this region can choose from during checkout.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {(activeRegionData?.gateways ?? []).map((gw) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => handleToggleGateway(activeRegionData.id, gw.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition cursor-pointer ${
                    gw.is_enabled
                      ? `${gw.badge_color || 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'} shadow-sm`
                      : 'bg-zinc-900 text-zinc-500 border-zinc-800 line-through opacity-60'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${gw.is_enabled ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
                  <span>{gw.name}</span>
                  <span className="text-[10px] font-mono uppercase opacity-75">
                    ({gw.is_enabled ? 'Active' : 'Disabled'})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Subscription Plans List for Active Region */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Tag className="w-4 h-4 text-blue-400" /> Active Plans for {activeRegionData?.name} ({currentRegionPlans.length})
            </h2>

            <button
              onClick={() => handleOpenCreatePlan(activeRegionTab)}
              className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-xs font-semibold transition border border-blue-500/30 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create {activeRegionData?.currency_code} Plan
            </button>
          </div>

          {currentRegionPlans.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-zinc-800 bg-[#09090b] space-y-3">
              <Sparkles className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400">No subscription plans created for {activeRegionData?.name} yet.</p>
              <button
                onClick={() => handleOpenCreatePlan(activeRegionTab)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Create First Plan
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {currentRegionPlans.map((plan, index) => (
                <div
                  key={plan.id}
                  className={`bg-[#09090b] border rounded-2xl p-5 flex flex-col justify-between space-y-4 relative transition ${
                    plan.is_popular
                      ? 'border-blue-500 shadow-xl shadow-blue-500/10'
                      : plan.is_active
                      ? 'border-zinc-800 hover:border-zinc-700'
                      : 'border-rose-900/40 opacity-70 bg-zinc-950/40'
                  }`}
                >
                  {plan.is_popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-blue-600 text-white font-black text-[10px] uppercase tracking-wider shadow-md">
                      Most Popular
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <h3 className="text-base font-bold text-zinc-100">{plan.name}</h3>
                      <div className="flex items-center gap-1">
                        <button
                          title="Move Up"
                          disabled={index === 0}
                          onClick={() => handleMoveOrder(plan, 'up')}
                          className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          title="Move Down"
                          disabled={index === currentRegionPlans.length - 1}
                          onClick={() => handleMoveOrder(plan, 'down')}
                          className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1 pt-1">
                      <span className="text-2xl font-black text-white">
                        {plan.currency_symbol}{plan.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-zinc-400 font-mono">/ {plan.billing_type}</span>

                      {plan.discount_percent > 0 && (
                        <span className="ml-auto px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-mono border border-emerald-500/30">
                          -{plan.discount_percent}% OFF
                        </span>
                      )}
                    </div>

                    {plan.badge && (
                      <span className="inline-block px-2.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-semibold border border-blue-500/20">
                        🏷️ {plan.badge}
                      </span>
                    )}

                    <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                        Features List ({plan.features.length})
                      </div>
                      {plan.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-1.5 text-xs text-zinc-300">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-zinc-800/80">
                    <button
                      className={`w-full py-2 rounded-xl text-xs font-bold text-white transition ${plan.button_color || 'bg-blue-600'}`}
                    >
                      {plan.price === 0 ? 'Current Plan' : 'Subscribe / Upgrade'}
                    </button>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <button
                        onClick={() => handleToggleActive(plan)}
                        className={`flex items-center gap-1 font-semibold ${
                          plan.is_active ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {plan.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{plan.is_active ? 'Active' : 'Inactive'}</span>
                      </button>

                      <button
                        onClick={() => handleTogglePopular(plan)}
                        className={`flex items-center gap-1 font-semibold ${
                          plan.is_popular ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-400'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${plan.is_popular ? 'fill-amber-400' : ''}`} />
                        <span>{plan.is_popular ? 'Popular' : 'Mark Popular'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditPlan(plan)}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                          title="Edit Plan"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePlan(plan.id, plan.name)}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-500/20 text-zinc-300 hover:text-rose-400 transition"
                          title="Delete Plan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Plan Edit / Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-xl p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-100">
                  {editingPlan.id ? `Edit Plan: ${editingPlan.name}` : `Create New Subscription Plan`}
                </h3>
                <p className="text-xs text-zinc-400">
                  Region: <strong className="text-blue-400">{editingPlan.region_id?.toUpperCase()}</strong> ({editingPlan.currency_code})
                </p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Plan Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={editingPlan.name || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    placeholder="e.g. Pro Contributor"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Code / Unique Identifier</label>
                  <input
                    type="text"
                    value={editingPlan.code || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, code: e.target.value })}
                    placeholder="e.g. bdt_pro"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Region</label>
                  <select
                    value={editingPlan.region_id}
                    onChange={(e) => {
                      const reg = regions.find((r) => r.id === e.target.value);
                      setEditingPlan({
                        ...editingPlan,
                        region_id: e.target.value,
                        currency_code: reg ? reg.currency_code : 'BDT',
                        currency_symbol: reg ? reg.currency_symbol : '৳',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Price ({editingPlan.currency_symbol || '$'})
                  </label>
                  <input
                    type="number"
                    value={editingPlan.price ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Billing Type</label>
                  <select
                    value={editingPlan.billing_type || 'monthly'}
                    onChange={(e) => setEditingPlan({ ...editingPlan, billing_type: e.target.value as BillingType })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="lifetime">Lifetime</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Discount %</label>
                  <input
                    type="number"
                    value={editingPlan.discount_percent ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, discount_percent: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Badge Text (Optional)</label>
                  <input
                    type="text"
                    value={editingPlan.badge || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, badge: e.target.value })}
                    placeholder="e.g. Save 20%"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={editingPlan.display_order ?? 1}
                    onChange={(e) => setEditingPlan({ ...editingPlan, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Features (one feature per line)
                </label>
                <textarea
                  rows={4}
                  value={editingPlan.features?.join('\n') || ''}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      features: e.target.value.split('\n').filter((f) => f.trim() !== ''),
                    })
                  }
                  placeholder="500 AI Generations / mo&#10;Vision AI Analysis&#10;Standard Support"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Button Color Theme</label>
                <select
                  value={editingPlan.button_color || 'bg-blue-600 hover:bg-blue-500'}
                  onChange={(e) => setEditingPlan({ ...editingPlan, button_color: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                >
                  <option value="bg-blue-600 hover:bg-blue-500">Blue Primary</option>
                  <option value="bg-emerald-600 hover:bg-emerald-500">Emerald Green</option>
                  <option value="bg-violet-600 hover:bg-violet-500">Violet Purple</option>
                  <option value="bg-amber-600 hover:bg-amber-500">Amber Gold</option>
                  <option value="bg-rose-600 hover:bg-rose-500">Rose Red</option>
                  <option value="bg-[#09090b] border border-[#27272a]">Dark Neutral</option>
                </select>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPlan.is_active ?? true}
                    onChange={(e) => setEditingPlan({ ...editingPlan, is_active: e.target.checked })}
                    className="rounded border-zinc-700 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Plan Active (Visible on Subscription page)</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPlan.is_popular ?? false}
                    onChange={(e) => setEditingPlan({ ...editingPlan, is_popular: e.target.checked })}
                    className="rounded border-zinc-700 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Mark as Most Popular</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-medium hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
