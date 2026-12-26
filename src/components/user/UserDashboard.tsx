import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { calculateSubscriptionInfo, getSubscriptionSettings, isFreeModeActive } from '../../lib/subscriptionService';
import { WebsiteSubscriptionSettings } from '../../types/subscription';
import { 
  Zap, 
  Crown, 
  Key, 
  Sparkles, 
  Megaphone, 
  ShieldCheck, 
  LogOut, 
  Cpu, 
  ArrowRight,
  TrendingUp,
  LayoutDashboard,
  Calendar,
  Clock
} from 'lucide-react';

export const UserDashboard: React.FC = () => {
  const { currentUser, role, logout, isAuthenticated, isLoading } = useAuth();
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [subSettings, setSubSettings] = useState<WebsiteSubscriptionSettings | null>(null);

  useEffect(() => {
    getSubscriptionSettings().then(setSubSettings);
  }, []);

  const isFreeMode = isFreeModeActive(subSettings);
  const subInfo = calculateSubscriptionInfo(currentUser);

  const isStrictAdmin = 
    !isLoading && 
    isAuthenticated && 
    currentUser !== null && 
    currentUser.status === 'active' && 
    (currentUser.role === 'admin' || currentUser.role === 'super_admin');

  const mockApiKey = 'vm_live_sk_94827103984719028473';

  const handleCopyKey = () => {
    navigator.clipboard.writeText(mockApiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans">
      {/* User Header Navigation */}
      <header className="h-16 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
            M
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-tight text-white flex items-center gap-2">
              MetaExpress
              <span className="text-[10px] font-bold uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full">
                User Portal
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">Generative AI Studio</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isStrictAdmin && (
            <a
              href="/admin"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/30 flex items-center gap-1.5 transition"
            >
              <LayoutDashboard className="w-3.5 h-3.5" /> Go to Admin Console
            </a>
          )}

          <div className="flex items-center gap-2 border-l border-zinc-800 pl-3">
            <img
              src={currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
              alt="Avatar"
              className="w-8 h-8 rounded-full border border-zinc-700 object-cover"
            />
            <button
              onClick={() => logout()}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-zinc-800 transition"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Announcement Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/30 via-purple-900/20 to-zinc-900 border border-blue-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-blue-300">🚀 MetaExpress V2.5 Live Announcement</div>
              <div className="text-xs text-zinc-300">
                Gemini 2.5 Flash models are now active! Unlimited high-speed AI inference for active subscribers.
              </div>
            </div>
          </div>

          <button className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shrink-0">
            Explore Features
          </button>
        </div>

        {/* User Account Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Welcome Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                alt="Avatar"
                className="w-12 h-12 rounded-full border-2 border-blue-500 object-cover shadow-md"
              />
              <div>
                <h1 className="text-base font-bold text-white">{currentUser?.full_name || 'MetaExpress User'}</h1>
                <div className="text-xs text-zinc-400 font-mono">{currentUser?.email}</div>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                {subInfo.planName}
              </span>
              <span className="text-[11px] text-zinc-400 font-mono">Role: {role}</span>
            </div>
          </div>

          {/* Time-Based Subscription Status Card - Hidden for Administrators */}
          {subInfo.showCard && (
            <div 
              onClick={() => window.location.href = '/subscription'}
              className="bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-5 space-y-3 flex flex-col justify-between cursor-pointer transition shadow-lg group"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-400 font-medium flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  Subscription Plan
                </span>
                {isFreeMode ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                    FREE MODE
                  </span>
                ) : !subInfo.isFree && !subInfo.isLifetime && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${subInfo.badgeColor}`}>
                    {subInfo.displayStatus}
                  </span>
                )}
              </div>

              {/* Free Mode Body */}
              {isFreeMode ? (
                <div className="py-2">
                  <div className="text-xl font-bold text-emerald-400 group-hover:text-emerald-300 transition flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                    Unlimited Access
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">
                    System Free Mode Enabled • All limits bypassed
                  </div>
                </div>
              ) : subInfo.isFree ? (
                /* Free Plan Body */
                <div className="py-2">
                  <div className="text-xl font-bold text-white group-hover:text-blue-400 transition">
                    Free Contributor
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">
                    Permanent access with standard generation limits
                  </div>
                </div>
              ) : subInfo.isLifetime ? (
                /* Lifetime Plan Body */
                <div className="py-2">
                  <div className="text-xl font-bold text-purple-300 flex items-center gap-2 group-hover:text-purple-200 transition">
                    <span className="text-2xl">♾</span> Lifetime Plan
                  </div>
                  <div className="text-xs text-purple-400/80 mt-1 font-medium">
                    Premium Access • No Expiration
                  </div>
                </div>
              ) : (
                /* Paid Subscription Body with Animated Progress Bar */
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <div className="text-lg font-extrabold text-white group-hover:text-blue-400 transition">
                      {subInfo.planName}
                    </div>
                    <div className={`text-sm font-bold font-mono ${subInfo.textColor}`}>
                      {subInfo.displayDays}
                    </div>
                  </div>

                  {/* Animated Progress Bar */}
                  <div className="space-y-1">
                    <div className="w-full bg-zinc-900 border border-zinc-800 rounded-full h-2.5 overflow-hidden p-0.5 relative">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${subInfo.barGradient} transition-all duration-1000 ease-out ${subInfo.glowColor} shadow-md`}
                        style={{ width: `${subInfo.percentRemaining}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span>{subInfo.percentRemaining}% Remaining</span>
                      <span>
                        {subInfo.isExpired
                          ? 'Expired'
                          : `Expires ${new Date(subInfo.subscriptionEndDate || Date.now()).toLocaleDateString()}`}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer CTA */}
              <div
                className={`w-full py-2 px-3 rounded-xl font-semibold text-xs transition flex items-center justify-center gap-1.5 ${
                  subInfo.isExpired
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20'
                    : 'bg-zinc-900 group-hover:bg-blue-600/20 text-zinc-300 group-hover:text-blue-300 border border-zinc-800 group-hover:border-blue-500/30'
                }`}
              >
                {subInfo.isExpired ? 'Renew Subscription Now' : 'Manage Subscription'} <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          )}

          {/* API Key Access Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-2 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-medium">Personal Secret API Key</span>
              <Key className="w-4 h-4 text-cyan-400" />
            </div>

            <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl font-mono text-xs text-cyan-300 flex items-center justify-between">
              <span className="truncate">vm_live_sk_9482...28473</span>
              <button
                onClick={handleCopyKey}
                className="px-2 py-1 rounded-md bg-cyan-600 text-white text-[10px] font-bold"
              >
                {copiedKey ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="text-[11px] text-zinc-400">Use this key in REST API or SDK headers</div>
          </div>
        </div>

        {/* AI Suite Quick Tools */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-400" /> MetaExpress Generator Suite
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: 'Text & Code Generation',
                desc: 'Generate high-performance React code, blog posts, or marketing copy with Gemini 2.5 Flash.',
                access: 'Unlimited Access',
                badge: 'Gemini 2.5',
              },
              {
                title: 'Multi-Modal Vision Studio',
                desc: 'Analyze images, extract UI mockups, and convert design screenshots to Tailwind code.',
                access: 'Unlimited Access',
                badge: 'Vision Ultra',
              },
              {
                title: 'Realtime Audio & Speech',
                desc: 'Text-to-speech synthesis and Live API audio streaming with realistic voice personas.',
                access: 'Unlimited Access',
                badge: 'Live Audio',
              },
            ].map((tool, idx) => (
              <div
                key={idx}
                className="bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-5 space-y-4 transition flex flex-col justify-between group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md">
                      {tool.badge}
                    </span>
                    <span className="text-xs font-mono font-semibold text-emerald-400">{tool.access}</span>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition">{tool.title}</h3>
                  <p className="text-xs text-zinc-400">{tool.desc}</p>
                </div>

                <button className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-blue-600 text-zinc-200 hover:text-white font-semibold text-xs transition flex items-center justify-center gap-1.5">
                  Launch Studio Tool <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
