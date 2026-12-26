import React, { useState } from 'react';
import { 
  Sliders, 
  Users, 
  CreditCard, 
  Megaphone, 
  Home, 
  ArrowLeft, 
  ArrowRight, 
  LayoutDashboard,
  ShieldAlert
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { WebsiteSettingsPage } from './pages/WebsiteSettingsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { ErrorBoundary } from '../common/ErrorBoundary';

interface AdminLayoutProps {
  onNavigateTab?: (tab: string) => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ onNavigateTab }) => {
  const { currentUser, role, isAuthenticated, isLoading } = useAuth();
  const [activeModule, setActiveModule] = useState<string | null>(null);

  // Strict Authorization check: Must be logged in, active status, and role is super_admin or admin
  const isAuthorizedAdmin = 
    !isLoading && 
    isAuthenticated && 
    currentUser !== null && 
    currentUser.status === 'active' && 
    (currentUser.role === 'super_admin' || currentUser.role === 'admin');

  const handleGoToHomepage = () => {
    window.history.pushState({}, '', '/');
    if (onNavigateTab) {
      onNavigateTab('generator');
    }
  };

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500">
          <ShieldAlert className="w-12 h-12" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">403 Access Denied</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            You do not have administrative permissions to access <span className="font-mono text-slate-800 dark:text-zinc-200">/admin</span>. Required role: <span className="font-semibold text-amber-500">super_admin</span> or <span className="font-semibold text-blue-500">admin</span>.
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-500 pt-1">Your active role is: <span className="font-bold text-slate-900 dark:text-white uppercase">{role}</span></p>
        </div>

        <button
          type="button"
          onClick={handleGoToHomepage}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition cursor-pointer flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </button>
      </div>
    );
  }

  const ADMIN_MODULES = [
    {
      id: 'settings',
      title: 'Website Settings',
      description: 'Configure site title, logo, maintenance mode, global branding, and AI engine defaults.',
      icon: Sliders,
      badge: 'Site Config',
      iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    },
    {
      id: 'users',
      title: 'User Management',
      description: 'View user directory, update permissions, assign admin roles, and manage user accounts.',
      icon: Users,
      badge: 'Users & Roles',
      iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
    },
    {
      id: 'subscriptions',
      title: 'Subscription Management',
      description: 'Manage pricing tiers, subscriber plans, billing status, and subscription revenue.',
      icon: CreditCard,
      badge: 'Plans & Billing',
      iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'announcements',
      title: 'Announcements',
      description: 'Publish platform alerts, release updates, and notification banners for all users.',
      icon: Megaphone,
      badge: 'Broadcasting',
      iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    },
  ];

  const activeModuleData = ADMIN_MODULES.find((m) => m.id === activeModule);

  const renderModuleContent = () => {
    switch (activeModule) {
      case 'settings':
        return (
          <ErrorBoundary fallbackTitle="Website Settings Error">
            <WebsiteSettingsPage />
          </ErrorBoundary>
        );
      case 'users':
        return (
          <ErrorBoundary fallbackTitle="User Management Error">
            <UserManagementPage />
          </ErrorBoundary>
        );
      case 'subscriptions':
        return (
          <ErrorBoundary fallbackTitle="Subscriptions Error">
            <SubscriptionsPage />
          </ErrorBoundary>
        );
      case 'announcements':
        return (
          <ErrorBoundary fallbackTitle="Announcements Error">
            <AnnouncementsPage />
          </ErrorBoundary>
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Module View Active Sub-Header */}
      {activeModule !== null ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#27272a]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveModule(null)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#18181b] dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-[#27272a] text-xs font-semibold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>All Admin Modules</span>
              </button>
              <span className="text-slate-300 dark:text-zinc-700 font-bold">/</span>
              <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {activeModuleData && <activeModuleData.icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                {activeModuleData?.title}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoToHomepage}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Back to Homepage</span>
            </button>
          </div>

          {renderModuleContent()}
        </div>
      ) : (
        /* Main Dashboard Overview - 2x2 Responsive Module Grid */
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] shadow-sm">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Admin Dashboard
                </span>
                <span className="text-xs text-slate-400 dark:text-zinc-500">•</span>
                <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 capitalize">
                  Logged as {role}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Admin Management Modules
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-2xl leading-relaxed">
                Select a management module below to configure website settings, manage registered users, update subscriptions, or broadcast announcements.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoToHomepage}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition cursor-pointer flex items-center justify-center gap-2 shrink-0"
            >
              <Home className="w-4 h-4" />
              <span>Back to Homepage</span>
            </button>
          </div>

          {/* 4 Responsive Module Grid Cards - 1 Row on Desktop/Laptop (4 cols), 2 cols on Tablet, 1 col on Mobile */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {ADMIN_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.id}
                  onClick={() => setActiveModule(mod.id)}
                  className="group relative p-4 rounded-2xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] hover:border-blue-500/50 dark:hover:border-blue-500/50 transition-all duration-200 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 cursor-pointer flex flex-col justify-between space-y-2.5 min-h-[170px]"
                >
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-xl ${mod.iconBg} transition-transform duration-200 group-hover:scale-110`}>
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#27272a] text-slate-600 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-wider border border-slate-200 dark:border-zinc-700/50">
                      {mod.badge}
                    </span>
                  </div>

                  <div className="space-y-1 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {mod.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-[#27272a]/60 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <span>Manage Module</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
