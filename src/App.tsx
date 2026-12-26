import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from './components/layout/Header';
import { GeneratorPage } from './components/pages/GeneratorPage';
import { SubscriptionPage } from './components/pages/SubscriptionPage';
import { AuthModal } from './components/common/AuthModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteSettingsProvider, useSiteSettings } from './context/SiteSettingsContext';
import { MaintenancePage } from './components/common/MaintenancePage';
import { Footer } from './components/layout/Footer';
import { AdminLayout } from './components/admin/AdminLayout';
import { UserDashboard } from './components/user/UserDashboard';

import { 
  GeneratorSettings, 
  UserProfile, 
  BatchHistoryItem, 
  AppSettingsState, 
  PromptTemplate 
} from './types';
import { INITIAL_PROMPTS } from './data/prompts';
import { subscribeToAuthChanges, signOutUser } from './lib/supabaseAuth';
import { clearMemoryApiKeys } from './utils/apiKeyManager';

function MainAppContent() {

  const { currentUser, role, isLoading: authLoading, isAuthenticated: authContextIsAuthenticated } = useAuth();
  const { settings: siteSettings } = useSiteSettings();

  const isStrictAdmin = 
    !authLoading && 
    authContextIsAuthenticated && 
    currentUser !== null && 
    currentUser.status === 'active' && 
    (currentUser.role === 'admin' || currentUser.role === 'super_admin');

  // Location pathname & tab router for all routes including /admin, /dashboard, etc.
  const [pathname, setPathname] = useState<string>(window.location.pathname);
  const [activeTab, setActiveTab] = useState<string>(() => {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (path === 'subscription') return 'subscription';
    if (path === 'admin') return 'admin';
    if (path === 'dashboard') return 'dashboard';
    return 'generator';
  });
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    const handlePopState = () => {
      const currentPath = window.location.pathname;
      setPathname(currentPath);
      const path = currentPath.replace(/^\/+|\/+$/g, '');
      if (path === 'subscription') setActiveTab('subscription');
      else if (path === 'admin') setActiveTab('admin');
      else if (path === 'dashboard') setActiveTab('dashboard');
      else setActiveTab('generator');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const defaultGuestUser: UserProfile = {
    id: 'guest',
    email: 'guest@metaexpress.ai',
    fullName: 'Guest Contributor',
    displayName: 'Guest',
    username: 'guest_user',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    plan: 'Free Contributor',
    subscriptionPlan: 'Free Contributor',
    subscriptionStatus: 'active',
    subscriptionStartDate: new Date().toISOString(),
    subscriptionEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    remainingDays: 30,
    isLifetime: false,
    contributorRole: 'Contributor',
    contributorType: 'AI Content Creator',
    country: 'Global',
    bio: 'Sign in to sync your metadata presets to Supabase Cloud.',
    isEmailVerified: false,
    marketplaces: ['Adobe Stock', 'Shutterstock', 'Freepik'],
    accountType: 'Individual Contributor',
    monthlyGenerationsUsed: 0,
    monthlyGenerationsLimit: 2500,
    aiTokensUsed: 0,
    savedPresetsCount: 0,
    joinedDate: new Date().toISOString().split('T')[0],
    totalMetadataGenerated: 0,
  };

  const [user, setUser] = useState<UserProfile>(defaultGuestUser);

  useEffect(() => {
    // Clean up any legacy role/user cache keys
    localStorage.removeItem('vm_active_auth_user');
    localStorage.removeItem('metaexpress_user_profile');

    const { unsubscribe } = subscribeToAuthChanges((sbUser, session) => {
      if (sbUser && session) {
        setUser(sbUser);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
        setUser(defaultGuestUser);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    clearMemoryApiKeys();
    setIsAuthenticated(false);
    setUser(defaultGuestUser);
    setBatchHistory([]);
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {}
    window.history.pushState({}, '', '/');
    setPathname('/');
    setActiveTab('generator');
    window.location.href = '/';
  };

  const handleOpenAuthModal = () => {
    setAuthModalOpen(true);
  };

  // Generator Settings State
  const [generatorSettings, setGeneratorSettings] = useState<GeneratorSettings>({
    aiProvider: 'gemini',
    modelName: 'gemini-2.5-flash',
    batchSize: 20,
    titleMinLength: 30,
    titleMaxLength: 80,
    titleLength: 80,
    descriptionMinLength: 50,
    descriptionMaxLength: 150,
    descriptionLength: 150,
    keywordMinCount: 20,
    keywordMaxCount: 40,
    keywordCount: 40,
    singleWordKeywords: true,
    enablePrefixSuffix: false,
    prefix: '',
    suffix: '',
    enableNegativeKeywords: false,
    negativeKeywords: 'brand, logo, trademark, adult, violence',
    negativeTitleWords: 'logo, trademark',
    mediaType: 'auto_detect',
    platformId: 'general',
    selectedPromptId: 'p-1',
    enableCustomPrompt: false,
    customPrompt: '',
    autoDownloadCsv: false,
    themeColor: 'violet',
    language: 'English',
  });

  const [prompts] = useState<PromptTemplate[]>(INITIAL_PROMPTS);
  const [batchHistory, setBatchHistory] = useState<BatchHistoryItem[]>([]);

  const [appSettings, setAppSettings] = useState<AppSettingsState>(() => {
    const saved = localStorage.getItem('metaexpress_app_settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      darkMode: true,
      accentColor: 'blue',
      language: 'English',
      defaultAiProvider: 'gemini',
      defaultPlatform: 'general',
      defaultPromptId: 'p-1',
      defaultKeywordCount: 40,
      autoSaveHistory: true,
      enableDuplicateDetection: true,
      soundEffects: true,
    };
  });

  useEffect(() => {
    const root = document.documentElement;
    if (appSettings.darkMode) {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [appSettings.darkMode]);

  const handleUpdateGeneratorSettings = (newSettings: Partial<GeneratorSettings>) => {
    setGeneratorSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleUpdateAppSettings = (newSettings: Partial<AppSettingsState>) => {
    setAppSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem('metaexpress_app_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSaveBatchHistory = (newBatch: BatchHistoryItem) => {
    setBatchHistory((prev) => [newBatch, ...prev]);
  };

  // Route 1: Admin Console Authorization Check (/admin or activeTab === 'admin')
  useEffect(() => {
    if (pathname === '/admin' || activeTab === 'admin') {
      if (!authLoading && !isStrictAdmin) {
        if (!isAuthenticated) {
          if (pathname === '/admin') {
            window.history.replaceState({}, '', '/');
            setPathname('/');
          }
          if (activeTab === 'admin') {
            setActiveTab('generator');
          }
          setAuthModalOpen(true);
        } else {
          if (pathname === '/admin') {
            window.history.replaceState({}, '', '/dashboard');
            setPathname('/dashboard');
          }
          if (activeTab === 'admin') {
            setActiveTab('dashboard');
          }
        }
      }
    }
  }, [pathname, activeTab, authLoading, isStrictAdmin, isAuthenticated]);

  if ((pathname === '/admin' || activeTab === 'admin') && (!authLoading && !isStrictAdmin)) {
    if (!isAuthenticated) {
      return (
        <div className={`min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200 ${appSettings.darkMode ? 'dark' : 'light'}`}>
          <Header
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            user={user}
            settings={appSettings}
            onUpdateSettings={handleUpdateAppSettings}
            onOpenAuthModal={handleOpenAuthModal}
            onSignOut={handleSignOut}
            isAuthenticated={isAuthenticated}
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full space-y-6 overflow-hidden flex items-center justify-center">
             <div className="animate-pulse flex space-x-2"><div className="w-2 h-2 bg-blue-500 rounded-full"></div><div className="w-2 h-2 bg-blue-500 rounded-full"></div><div className="w-2 h-2 bg-blue-500 rounded-full"></div></div>
          </main>
          <Footer />
        </div>
      );
    }
    return <UserDashboard />;
  }

  // Maintenance Mode Check (blocks non-admin users from public routes when maintenance_mode is enabled)
  const isMaintenanceMode = siteSettings.maintenance_mode === true;

  if (isMaintenanceMode && !isStrictAdmin) {
    return (
      <>
        <MaintenancePage
          onOpenAuthModal={() => setAuthModalOpen(true)}
          onNavigateAdmin={() => setActiveTab('admin')}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
      </>
    );
  }

  // Route 2: User Dashboard (/dashboard or activeTab === 'dashboard')
  if (pathname === '/dashboard' || activeTab === 'dashboard') {
    return <UserDashboard />;
  }

  // Route 3: Standard App
  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200 ${appSettings.darkMode ? 'dark' : 'light'}`}>
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        settings={appSettings}
        onUpdateSettings={handleUpdateAppSettings}
        onOpenAuthModal={handleOpenAuthModal}
        onSignOut={handleSignOut}
        isAuthenticated={isAuthenticated}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full space-y-6 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'generator' && (
            <motion.div
              key="generator"
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <GeneratorPage
                settings={generatorSettings}
                prompts={prompts}
                onUpdateSettings={handleUpdateGeneratorSettings}
                onSaveHistory={handleSaveBatchHistory}
                onNavigateTab={setActiveTab}
                initialOpenApiKeyModal={false}
                onOpenAuthModal={handleOpenAuthModal}
              />
            </motion.div>
          )}

          {activeTab === 'subscription' && (
            <motion.div
              key="subscription"
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <SubscriptionPage user={user} />
            </motion.div>
          )}

          {activeTab === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <AdminLayout onNavigateTab={setActiveTab} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SiteSettingsProvider>
        <MainAppContent />
      </SiteSettingsProvider>
    </AuthProvider>
  );
}
