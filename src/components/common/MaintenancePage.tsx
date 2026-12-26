import React from 'react';
import { Wrench, Shield, Mail, LogIn, ArrowRight, Layers } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useAuth } from '../../context/AuthContext';

interface MaintenancePageProps {
  onOpenAuthModal: () => void;
  onNavigateAdmin: () => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  onOpenAuthModal,
  onNavigateAdmin,
}) => {
  const { settings } = useSiteSettings();
  const { role, currentUser } = useAuth();

  const siteName = settings.site_name || 'MetaExpress';
  const isAdmin = role === 'super_admin' || role === 'admin';

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="max-w-md w-full bg-[#18181b] border border-[#27272a] rounded-3xl p-8 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex items-center justify-center gap-2.5">
          {settings.logo_url ? (
            <img src={settings.logo_url} alt={siteName} className="w-9 h-9 rounded-xl object-contain border border-zinc-700" />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Layers className="w-5 h-5 text-white" />
            </div>
          )}
          <span className="text-xl font-bold tracking-tight text-white">{siteName}</span>
        </div>

        {/* Maintenance Wrench Icon */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
          <Wrench className="w-8 h-8 animate-bounce" />
        </div>

        {/* Main Title & Description */}
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            System Under Maintenance
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            We are currently conducting scheduled upgrades and maintenance to improve system performance. We will be back online shortly.
          </p>
        </div>

        {/* Support Link */}
        {settings.support_email && (
          <div className="pt-2">
            <a
              href={`mailto:${settings.support_email}`}
              className="inline-flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 font-medium transition"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Support ({settings.support_email})</span>
            </a>
          </div>
        )}

        {/* Admin Access Controls */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-3">
          {isAdmin ? (
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-emerald-400 flex items-center justify-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                <span>You are logged in as {role.toUpperCase()}</span>
              </div>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Access Admin Console (/admin)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-500">
                Are you a site administrator? Sign in to manage site settings.
              </p>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="w-full py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-blue-400" />
                <span>Administrator Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
