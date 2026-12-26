import React from 'react';
import { Facebook, Youtube, Instagram, Mail, Layers } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';

export const Footer: React.FC = () => {
  const { settings } = useSiteSettings();

  const siteName = settings.site_name || 'MetaExpress';
  const copyrightText = settings.footer_text || `© 2026 ${siteName}. All rights reserved.`;

  const supportEmail = settings.support_email?.trim() || 'mdatikuzzaman147@gmail.com';
  const hasFacebook = settings.facebook_url && settings.facebook_url.trim() !== '';
  const hasYoutube = settings.youtube_url && settings.youtube_url.trim() !== '';
  const hasInstagram = settings.instagram_url && settings.instagram_url.trim() !== '';

  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-[#27272a] bg-slate-100/90 dark:bg-[#09090b]/90 backdrop-blur-md py-3 px-4 sm:px-8 text-slate-600 dark:text-zinc-400 text-xs">
      <div className="max-w-7xl mx-auto flex flex-col items-center justify-center text-center gap-2.5">
        {/* Branding & Copyright */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-center">
          <div className="flex items-center justify-center gap-1.5">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt={siteName} className="w-5 h-5 rounded object-contain" />
            ) : (
              <div className="w-5 h-5 rounded bg-blue-600 flex items-center justify-center text-white">
                <Layers className="w-3 h-3" />
              </div>
            )}
            <span className="font-bold text-slate-900 dark:text-zinc-200">{siteName}</span>
          </div>
          <span className="hidden sm:inline text-slate-400 dark:text-zinc-600">•</span>
          <span>{copyrightText}</span>
        </div>

        {/* Footer Icons (Email, Facebook, YouTube, Instagram) */}
        <div className="flex items-center justify-center gap-3">
          {/* Email Icon */}
          <a
            href={`mailto:${supportEmail}`}
            aria-label="Email"
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-blue-500/50 text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <Mail className="w-3.5 h-3.5" />
          </a>

          {/* Facebook Icon */}
          {hasFacebook && (
            <a
              href={settings.facebook_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-blue-500/50 text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              <Facebook className="w-3.5 h-3.5" />
            </a>
          )}

          {/* YouTube Icon */}
          {hasYoutube && (
            <a
              href={settings.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-rose-500/50 text-slate-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
            >
              <Youtube className="w-3.5 h-3.5" />
            </a>
          )}

          {/* Instagram Icon */}
          {hasInstagram && (
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-pink-500/50 text-slate-600 dark:text-zinc-400 hover:text-pink-600 dark:hover:text-pink-400 transition"
            >
              <Instagram className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </footer>
  );
};
