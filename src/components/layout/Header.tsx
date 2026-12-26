import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  CreditCard, 
  Layers, 
  Sun, 
  Moon, 
  ShieldCheck,
  LogOut,
  ChevronDown,
  LogIn,
  LayoutDashboard
} from 'lucide-react';
import { AppSettingsState, UserProfile } from '../../types';
import { WebsiteSubscriptionSettings } from '../../types/subscription';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useAuth } from '../../context/AuthContext';
import { 
  calculateSubscriptionInfo, 
  getSubscriptionSettings, 
  subscribeToSubscriptionUpdates, 
  isFreeModeActive 
} from '../../lib/subscriptionService';

interface HeaderProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  user: UserProfile;
  settings: AppSettingsState;
  onUpdateSettings: (newSettings: Partial<AppSettingsState>) => void;
  onOpenAuthModal?: () => void;
  onSignOut?: () => void;
  isAuthenticated?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  user,
  settings,
  onUpdateSettings,
  onOpenAuthModal,
  onSignOut,
  isAuthenticated = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { currentUser, role, isLoading: authLoading, isAuthenticated: authContextIsAuthenticated } = useAuth();
  
  // Strict Admin Authorization Check:
  // Must be authenticated, profile loaded, status active, and role is admin or super_admin
  const isStrictAdmin = 
    !authLoading && 
    authContextIsAuthenticated && 
    currentUser !== null && 
    currentUser.status === 'active' && 
    (currentUser.role === 'admin' || currentUser.role === 'super_admin');

  const handleNavClick = (tabId: string) => {
    if (tabId === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (tabId === 'dashboard') {
      window.history.pushState({}, '', '/dashboard');
    } else if (tabId === 'subscription') {
      window.history.pushState({}, '', '/subscription');
    } else if (tabId === 'generator') {
      window.history.pushState({}, '', '/');
    }
    onSelectTab(tabId);
  };

  const navItems = [
    { id: 'generator', label: 'Generator', icon: Sparkles },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleMenuClick = (tabId?: string) => {
    if (tabId) {
      if (tabId === 'admin') {
        window.history.pushState({}, '', '/admin');
      } else if (tabId === 'dashboard') {
        window.history.pushState({}, '', '/dashboard');
      } else if (tabId === 'subscription') {
        window.history.pushState({}, '', '/subscription');
      } else if (tabId === 'generator') {
        window.history.pushState({}, '', '/');
      }
      onSelectTab(tabId);
    }
    setIsDropdownOpen(false);
  };

  const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';
  const displayAvatar = user.avatarUrl || defaultAvatar;

  const { settings: siteSettings } = useSiteSettings();
  const siteName = siteSettings.site_name || 'MetaExpress';
  const siteTagline = siteSettings.site_tagline || 'Vision to Metadata in Seconds';

  const [subSettings, setSubSettings] = useState<WebsiteSubscriptionSettings | null>(null);

  useEffect(() => {
    getSubscriptionSettings().then(setSubSettings);
    return subscribeToSubscriptionUpdates(() => {
      getSubscriptionSettings().then(setSubSettings);
    });
  }, []);

  const isFreeMode = isFreeModeActive(subSettings);

  const effectiveRole = (currentUser?.role || user.role || role || '').toLowerCase();
  const subInfo = calculateSubscriptionInfo({
    role: effectiveRole,
    plan: user.plan,
    subscriptionPlan: currentUser?.subscription_plan || user.subscriptionPlan,
    subscriptionStartDate: currentUser?.subscription_start_date || user.subscriptionStartDate,
    subscriptionEndDate: currentUser?.subscription_end_date || user.subscriptionEndDate,
    isLifetime: currentUser?.is_lifetime || user.isLifetime,
    subscriptionStatus: currentUser?.subscription_status || user.subscriptionStatus,
    created_at: currentUser?.created_at,
  });

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8 py-3 bg-slate-100/90 dark:bg-[#09090b]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 transition-colors">
      {/* Left Side: Brand Logo */}
      <div className="flex items-center gap-4 sm:gap-6">
        <div 
          className="flex items-center gap-3 cursor-pointer hover:opacity-90 transition" 
          onClick={() => handleNavClick('generator')}
        >
          {siteSettings.logo_url ? (
            <img src={siteSettings.logo_url} alt={siteName} className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-contain border border-slate-200 dark:border-zinc-800 shrink-0" />
          ) : (
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20 shrink-0">
              <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
          )}
          <div className="flex flex-col">
            <div className="text-base font-bold text-slate-900 dark:text-zinc-100 tracking-wide flex items-center gap-1 leading-none">
              {siteName}
            </div>
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium tracking-normal mt-0.5 line-clamp-1">
              {siteTagline}
            </span>
          </div>
        </div>
      </div>

      {/* Right Side Actions: Nav Buttons + Subscription Card + Theme Toggle + User Avatar Dropdown */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Navigation Buttons (Generator, API Keys, Subscription) */}
        <nav className="flex items-center gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`px-3.5 sm:px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md active:scale-95 transition-all duration-200 cursor-pointer flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow-blue-600/25'
                    : 'bg-slate-100 dark:bg-[#18181b] hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-[#27272a]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Subscription Status Card in Top Navbar */}
        {subInfo.showCard && !isFreeMode && (
          <div
            onClick={() => handleNavClick('subscription')}
            className="hidden md:flex flex-col justify-center px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] hover:border-blue-500/50 transition cursor-pointer group shadow-sm min-w-[160px]"
            title="Click to Manage Subscription"
          >
            {subInfo.isFree ? (
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-zinc-400 group-hover:text-blue-400 transition" />
                <span className="text-[11px] font-bold text-slate-800 dark:text-zinc-200 group-hover:text-blue-400 transition">
                  Free Contributor
                </span>
              </div>
            ) : subInfo.isLifetime ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-purple-400 font-bold">♾</span>
                <div className="flex flex-col text-left leading-none">
                  <span className="text-[11px] font-bold text-purple-400 group-hover:text-purple-300 transition">
                    Lifetime Plan
                  </span>
                  <span className="text-[9px] text-purple-300/70 font-medium mt-0.5">
                    Premium Access
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold gap-2 leading-none">
                  <span className="text-slate-800 dark:text-zinc-100 group-hover:text-blue-400 transition truncate max-w-[100px]">
                    {subInfo.planName}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold ${subInfo.textColor}`}>
                    {subInfo.displayDays}
                  </span>
                </div>

                {/* Modern Animated Subscription Progress Bar */}
                <div className="w-full bg-slate-200 dark:bg-zinc-800/80 rounded-full h-1.5 overflow-hidden relative">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${subInfo.barGradient} transition-all duration-700 ease-out ${subInfo.glowColor} shadow-sm`}
                    style={{ width: `${subInfo.percentRemaining}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 dark:text-zinc-400 leading-none">
                  <span>{subInfo.percentRemaining}% Remaining</span>
                  {subInfo.isExpired && (
                    <span className="text-rose-400 font-bold">Renew</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Theme Toggle Button */}
        <motion.button
          type="button"
          onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
          className="relative w-[124px] h-[34px] rounded-full p-1 border border-slate-300 dark:border-zinc-800 bg-slate-100 dark:bg-[#18181b] flex items-center justify-between cursor-pointer overflow-hidden shadow-inner"
          whileTap={{ scale: 0.96 }}
        >
          <AnimatePresence mode="wait">
            {settings.darkMode ? (
              <motion.span
                key="night-label"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="absolute right-2.5 text-[10px] font-black tracking-wider text-slate-600 dark:text-zinc-300 font-sans pointer-events-none"
              >
                NIGHT MODE
              </motion.span>
            ) : (
              <motion.span
                key="day-label"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="absolute left-2.5 text-[10px] font-black tracking-wider text-slate-800 dark:text-zinc-200 font-sans pointer-events-none"
              >
                DAY MODE
              </motion.span>
            )}
          </AnimatePresence>

          <motion.div
            className="w-[26px] h-[26px] rounded-full bg-white dark:bg-zinc-800 shadow-md flex items-center justify-center shrink-0 z-10 border border-slate-200 dark:border-zinc-700"
            animate={{ x: settings.darkMode ? 0 : 90 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22, mass: 0.8 }}
          >
            <AnimatePresence mode="wait">
              {settings.darkMode ? (
                <motion.div
                  key="moon"
                  initial={{ scale: 0.3, rotate: -90, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.3, rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeInOut' }}
                >
                  <Moon className="w-3.5 h-3.5 text-zinc-200 stroke-[2.2]" />
                </motion.div>
              ) : (
                <motion.div
                  key="sun"
                  initial={{ scale: 0.3, rotate: 90, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.3, rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeInOut' }}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500 stroke-[2.2]" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.button>

        {/* User Profile Clickable Section & Dropdown Menu */}
        <div className="relative pl-2 border-l border-slate-200 dark:border-[#27272a]" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className={`flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl border transition-all cursor-pointer ${
              isDropdownOpen || activeTab === 'admin'
                ? 'bg-slate-100 dark:bg-[#18181b] border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                : 'bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-[#18181b] hover:border-slate-200 dark:hover:border-[#27272a] text-slate-700 dark:text-zinc-300'
            }`}
            aria-expanded={isDropdownOpen}
            aria-haspopup="true"
          >
            <div className="relative shrink-0">
              <img
                src={displayAvatar}
                alt={user.fullName}
                className="w-8 h-8 rounded-full border border-blue-500/40 object-cover bg-slate-200 dark:bg-zinc-800"
              />
              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#09090b] ${
                isAuthenticated ? 'bg-emerald-500' : 'bg-amber-400'
              }`} />
            </div>
            <div className="hidden xl:block text-left">
              <div className="text-xs font-medium text-slate-900 dark:text-zinc-100 flex items-center gap-1">
                {user.fullName}
                {user.plan !== 'Free Contributor' && (
                  <span title="Subscribed & Verified">
                    <ShieldCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono leading-none">
                {user.plan}
              </div>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''}`} />
          </button>

          {/* Account Dropdown */}
          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] shadow-xl shadow-slate-300/40 dark:shadow-black/90 p-2 z-50 text-slate-900 dark:text-zinc-100 overflow-hidden space-y-2"
              >
                {/* Profile Header */}
                <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#09090b]/60 border border-slate-200/80 dark:border-[#27272a] flex items-center gap-3">
                  <img
                    src={displayAvatar}
                    alt={user.fullName}
                    className="w-10 h-10 rounded-xl border border-blue-500/40 object-cover shrink-0 bg-slate-200 dark:bg-zinc-800"
                  />
                  <div className="overflow-hidden space-y-0.5 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {user.fullName}
                      </span>
                      <span className="text-[9px] font-bold uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-md shrink-0">
                        {effectiveRole === 'super_admin' ? 'Super Admin' : effectiveRole === 'admin' ? 'Admin' : 'Member'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate font-mono">
                      {user.email}
                    </div>
                  </div>
                </div>

                {/* Dropdown Items */}
                <div className="space-y-1 text-xs">
                  {isStrictAdmin && (
                    <button
                      type="button"
                      onClick={() => handleMenuClick('admin')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-blue-500/10 dark:bg-blue-600/15 hover:bg-blue-500/20 dark:hover:bg-blue-600/25 text-blue-700 dark:text-blue-300 border border-blue-500/30 transition cursor-pointer font-semibold shadow-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <LayoutDashboard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Admin Dashboard</span>
                      </div>
                    </button>
                  )}

                  {isAuthenticated && onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  )}

                  {!isAuthenticated && onOpenAuthModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onOpenAuthModal();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition cursor-pointer font-medium"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Sign In with Google</span>
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

