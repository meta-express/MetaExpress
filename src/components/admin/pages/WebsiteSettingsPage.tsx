import React, { useState, useEffect } from 'react';
import { 
  Save, 
  Globe, 
  Image as ImageIcon, 
  Mail, 
  Share2, 
  ShieldCheck, 
  Palette, 
  AlertTriangle,
  CheckCircle2,
  Upload,
  RefreshCw,
  UserPlus,
  XCircle,
  Sliders
} from 'lucide-react';
import { useSiteSettings } from '../../../context/SiteSettingsContext';
import { uploadSiteAsset, SiteSettingsData } from '../../../lib/siteSettingsService';
import { SubscriptionSettingsPage } from './SubscriptionSettingsPage';

export const WebsiteSettingsPage: React.FC = () => {
  const { settings: globalSettings, loading: globalLoading, updateSettings } = useSiteSettings();
  const [formData, setFormData] = useState<SiteSettingsData>(globalSettings);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingLogo, setUploadingLogo] = useState<boolean>(false);
  const [uploadingFavicon, setUploadingFavicon] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'subscription' | 'social' | 'legal'>('general');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (globalSettings) {
      setFormData(globalSettings);
    }
  }, [globalSettings]);

  const handleChange = (key: keyof SiteSettingsData, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileUpload = async (key: 'logo_url' | 'favicon_url', file: File) => {
    const assetType = key === 'logo_url' ? 'logo' : 'favicon';
    
    if (assetType === 'logo') setUploadingLogo(true);
    else setUploadingFavicon(true);

    setNotification(null);

    try {
      const res = await uploadSiteAsset(assetType, file);
      if (res.success && res.url) {
        handleChange(key, res.url);
        setNotification({
          type: 'success',
          message: `${assetType === 'logo' ? 'Logo' : 'Favicon'} asset uploaded to 'site-assets' successfully! Save settings to persist.`,
        });
      } else {
        setNotification({
          type: 'error',
          message: res.message || `Failed to upload ${assetType}.`,
        });
      }
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.message || `Storage bucket error while uploading ${assetType}.`,
      });
    } finally {
      if (assetType === 'logo') setUploadingLogo(false);
      else setUploadingFavicon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotification(null);

    const res = await updateSettings(formData);
    setSaving(false);

    if (res.success) {
      setNotification({ type: 'success', message: res.message });
      setTimeout(() => setNotification(null), 5000);
    } else {
      setNotification({ type: 'error', message: res.message || 'Failed to save settings to database.' });
    }
  };

  if (globalLoading && !formData) {
    return (
      <div className="p-12 text-center text-zinc-400 flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm">Loading site settings from Supabase (public.site_settings)...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#09090b] border border-zinc-800 p-6 rounded-2xl shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-1">
            <Globe className="w-3.5 h-3.5" /> Supabase DB Table: public.site_settings (id = 1)
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Website Configuration Settings</h1>
          <p className="text-xs text-zinc-400">
            Configure site name, tagline, logo, favicon, support email, social links, registration, and maintenance mode.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 transition flex items-center gap-2 cursor-pointer"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving to Supabase...' : 'Save Changes'}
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
            <XCircle className="w-4 h-4 shrink-0 text-rose-400" />
          )}
          <span className="flex-1">{notification.message}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-1 overflow-x-auto">
        {[
          { id: 'general', label: 'General & Controls', icon: Globe },
          { id: 'branding', label: 'Logo & Favicon Branding', icon: Palette },
          { id: 'subscription', label: 'Subscription Settings', icon: Sliders },
          { id: 'social', label: 'Emails & Social Links', icon: Share2 },
          { id: 'legal', label: 'Legal & Policies', icon: ShieldCheck },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Subscription Settings */}
      {activeTab === 'subscription' && <SubscriptionSettingsPage />}

      {/* Tab 1: General & Controls */}
      {activeTab === 'general' && (
        <div className="bg-[#09090b] border border-zinc-800 rounded-2xl p-6 space-y-6">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-400" /> General Site Identity
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Site Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={formData.site_name || ''}
                onChange={(e) => handleChange('site_name', e.target.value)}
                placeholder="MetaExpress"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                required
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Used in header, navbar, footer, auth modal, and browser page title. (Fallback: MetaExpress)
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Site Tagline</label>
              <input
                type="text"
                value={formData.site_tagline || ''}
                onChange={(e) => handleChange('site_tagline', e.target.value)}
                placeholder="Next-Gen Enterprise AI Metadata & Content Suite"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Support Email</label>
              <input
                type="email"
                value={formData.support_email || ''}
                onChange={(e) => handleChange('support_email', e.target.value)}
                placeholder="support@metaexpress.ai"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Footer Copyright Text</label>
              <input
                type="text"
                value={formData.footer_text || ''}
                onChange={(e) => handleChange('footer_text', e.target.value)}
                placeholder="© 2026 MetaExpress. All rights reserved."
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Hero Section Copy */}
          <div className="space-y-4 pt-2 border-t border-zinc-800/80">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Hero Headline Title</label>
              <input
                type="text"
                value={formData.hero_title || ''}
                onChange={(e) => handleChange('hero_title', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Hero Subtitle</label>
              <textarea
                rows={2}
                value={formData.hero_subtitle || ''}
                onChange={(e) => handleChange('hero_subtitle', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Controls: Maintenance Mode & Registration Control */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-800/80">
            {/* Maintenance Mode Toggle */}
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 flex items-center justify-between">
              <div className="flex items-center gap-3 pr-2">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-300">Maintenance Mode</div>
                  <div className="text-[11px] text-zinc-400">
                    When enabled, public visitors see a maintenance page. Admins can still access /admin.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleChange('maintenance_mode', !formData.maintenance_mode)}
                className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                  formData.maintenance_mode ? 'bg-amber-500 justify-end' : 'bg-zinc-800 justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* Registration Control Toggle */}
            <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/5 flex items-center justify-between">
              <div className="flex items-center gap-3 pr-2">
                <UserPlus className="w-5 h-5 text-blue-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-blue-300">New User Registration</div>
                  <div className="text-[11px] text-zinc-400">
                    When disabled, new signups are blocked. Existing account holders can still log in.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleChange('registration_enabled', !formData.registration_enabled)}
                className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                  formData.registration_enabled ? 'bg-blue-600 justify-end' : 'bg-zinc-800 justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Logo & Favicon Branding */}
      {activeTab === 'branding' && (
        <div className="bg-[#09090b] border border-zinc-800 rounded-2xl p-6 space-y-6">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Palette className="w-4 h-4 text-violet-400" /> Logo, Favicon & Accent Branding
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Website Logo */}
            <div className="space-y-3">
              <label className="block text-xs font-medium text-zinc-300">Website Logo Asset</label>
              <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-3">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl border border-zinc-700 bg-zinc-950 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    {formData.logo_url ? (
                      <img src={formData.logo_url} alt="Logo Preview" className="w-full h-full object-contain" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="text-xs font-semibold text-zinc-200">Current Logo</div>
                    <p className="text-[10px] text-zinc-500">
                      Uploaded to Supabase Storage bucket: <code className="text-blue-400">site-assets</code> (path: branding/logo/)
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={formData.logo_url || ''}
                    onChange={(e) => handleChange('logo_url', e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-xs font-semibold transition border border-blue-500/30">
                    {uploadingLogo ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingLogo ? 'Uploading to site-assets...' : 'Upload Logo to Supabase Storage'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={(e) => e.target.files?.[0] && handleFileUpload('logo_url', e.target.files[0])}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Website Favicon */}
            <div className="space-y-3">
              <label className="block text-xs font-medium text-zinc-300">Website Favicon Icon</label>
              <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-3">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg border border-zinc-700 bg-zinc-950 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    {formData.favicon_url ? (
                      <img src={formData.favicon_url} alt="Favicon Preview" className="w-full h-full object-contain" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="text-xs font-semibold text-zinc-200">Current Favicon</div>
                    <p className="text-[10px] text-zinc-500">
                      Uploaded to Supabase Storage bucket: <code className="text-blue-400">site-assets</code> (path: branding/favicon/)
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={formData.favicon_url || ''}
                    onChange={(e) => handleChange('favicon_url', e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-xs font-semibold transition border border-blue-500/30">
                    {uploadingFavicon ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingFavicon ? 'Uploading to site-assets...' : 'Upload Favicon to Supabase Storage'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon"
                      className="hidden"
                      disabled={uploadingFavicon}
                      onChange={(e) => e.target.files?.[0] && handleFileUpload('favicon_url', e.target.files[0])}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Theme Color Selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-2">Accent Theme Color</label>
            <div className="flex items-center gap-3">
              {[
                { name: 'blue', bg: 'bg-blue-600' },
                { name: 'emerald', bg: 'bg-emerald-600' },
                { name: 'violet', bg: 'bg-violet-600' },
                { name: 'amber', bg: 'bg-amber-600' },
                { name: 'rose', bg: 'bg-rose-600' },
              ].map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleChange('theme_color', c.name)}
                  className={`w-9 h-9 rounded-full ${c.bg} flex items-center justify-center transition border-2 cursor-pointer ${
                    formData.theme_color === c.name ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-70'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Social Links & Contact */}
      {activeTab === 'social' && (
        <div className="bg-[#09090b] border border-zinc-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-400" /> Support Emails & Social Links
          </h2>
          <p className="text-xs text-zinc-400">
            Social icons are displayed on the public website footer only if their database URL is not empty.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-300 mb-1">Support & Contact Email</label>
              <input
                type="email"
                value={formData.support_email || ''}
                onChange={(e) => handleChange('support_email', e.target.value)}
                placeholder="support@metaexpress.ai"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Primary contact email address displayed on website footers and maintenance pages.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Facebook URL</label>
              <input
                type="url"
                value={formData.facebook_url || ''}
                onChange={(e) => handleChange('facebook_url', e.target.value)}
                placeholder="https://facebook.com/metaexpress"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">YouTube URL</label>
              <input
                type="url"
                value={formData.youtube_url || ''}
                onChange={(e) => handleChange('youtube_url', e.target.value)}
                placeholder="https://youtube.com/@metaexpress"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Instagram URL</label>
              <input
                type="url"
                value={formData.instagram_url || ''}
                onChange={(e) => handleChange('instagram_url', e.target.value)}
                placeholder="https://instagram.com/metaexpress.ai"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Discord Community URL</label>
              <input
                type="url"
                value={formData.discord_url || ''}
                onChange={(e) => handleChange('discord_url', e.target.value)}
                placeholder="https://discord.gg/metaexpress"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">LinkedIn Page URL</label>
              <input
                type="url"
                value={formData.linkedin_url || ''}
                onChange={(e) => handleChange('linkedin_url', e.target.value)}
                placeholder="https://linkedin.com/company/metaexpress"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Legal & Policies */}
      {activeTab === 'legal' && (
        <div className="bg-[#09090b] border border-zinc-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" /> Privacy Policy & Terms of Service
          </h2>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Privacy Policy Document</label>
            <textarea
              rows={6}
              value={formData.privacy_policy || ''}
              onChange={(e) => handleChange('privacy_policy', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Terms of Service Document</label>
            <textarea
              rows={6}
              value={formData.terms_of_service || ''}
              onChange={(e) => handleChange('terms_of_service', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      )}
    </form>
  );
};
