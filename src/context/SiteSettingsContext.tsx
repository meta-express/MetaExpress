import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  SiteSettingsData, 
  FALLBACK_SITE_SETTINGS, 
  getSiteSettings, 
  updateSiteSettings as updateDBSettings 
} from '../lib/siteSettingsService';

interface SiteSettingsContextType {
  settings: SiteSettingsData;
  loading: boolean;
  error: string | null;
  refreshSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<SiteSettingsData>) => Promise<{ success: boolean; message: string }>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: FALLBACK_SITE_SETTINGS,
  loading: true,
  error: null,
  refreshSettings: async () => {},
  updateSettings: async () => ({ success: false, message: 'Provider not initialized' }),
});

export const SiteSettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SiteSettingsData>(FALLBACK_SITE_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSiteSettings();
      setSettings(data);
    } catch (err: any) {
      console.warn('Failed to load site settings:', err);
      setError(err?.message || 'Failed to load site settings');
      setSettings(FALLBACK_SITE_SETTINGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // Sync document title and favicon dynamically whenever settings update
  useEffect(() => {
    const siteTitle = settings.site_name || 'MetaExpress';
    document.title = `${siteTitle} - AI Metadata Suite`;

    if (settings.favicon_url) {
      try {
        let faviconLink = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
        if (!faviconLink) {
          faviconLink = document.createElement('link');
          faviconLink.rel = 'shortcut icon';
          document.head.appendChild(faviconLink);
        }
        faviconLink.href = settings.favicon_url;
      } catch (e) {
        console.warn('Favicon update note:', e);
      }
    }
  }, [settings.site_name, settings.favicon_url]);

  const updateSettings = async (newSettings: Partial<SiteSettingsData>) => {
    const res = await updateDBSettings(newSettings);
    if (res.success) {
      // Update local state immediately for real-time UI consistency across all components
      setSettings((prev) => ({
        ...prev,
        ...newSettings,
        ...(res.data || {}),
      }));
    }
    return res;
  };

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        loading,
        error,
        refreshSettings: loadSettings,
        updateSettings,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
};

export const useSiteSettings = () => useContext(SiteSettingsContext);
