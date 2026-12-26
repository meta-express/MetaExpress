import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  AlertCircle, 
  RefreshCw, 
  ShieldCheck, 
  Layers,
  UserX
} from 'lucide-react';
import { signInWithGoogle } from '../../lib/supabaseAuth';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { useSiteSettings } from '../../context/SiteSettingsContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { settings } = useSiteSettings();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; message: string } | null>(null);

  if (!isOpen) return null;

  const siteName = settings.site_name || 'MetaExpress';
  const registrationDisabled = settings.registration_enabled === false;

  const handleGoogleSignIn = async () => {
    setFeedback(null);

    if (!isSupabaseConfigured) {
      setFeedback({
        type: 'error',
        message: 'Supabase is not configured yet. Please check project environment variables.',
      });
      return;
    }

    setLoading(true);

    try {
      const res = await signInWithGoogle();
      if (!res.success) {
        setFeedback({ type: 'error', message: res.message });
        setLoading(false);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to initialize Google Sign In.' });
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative w-full max-w-sm bg-[#18181b] border border-[#27272a] rounded-2xl shadow-2xl p-6 sm:p-7 text-zinc-100 overflow-hidden text-center"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-800/60 hover:bg-zinc-800 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Brand Logo */}
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25 mx-auto mb-4 border border-blue-400/30 overflow-hidden">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt={siteName} className="w-full h-full object-contain p-1" />
            ) : (
              <Layers className="w-7 h-7 text-white" />
            )}
          </div>

          {/* Heading */}
          <h2 className="text-xl font-bold text-white tracking-tight mb-1">
            Welcome to {siteName}
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto mb-5">
            Sign in to continue generating AI stock metadata.
          </p>

          {/* Registration Disabled Notice */}
          {registrationDisabled && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] mb-5 flex items-start gap-2 text-left">
              <UserX className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <span className="font-semibold block text-amber-200">New Registration Disabled</span>
                <span>Account registration is temporarily paused. Existing users can sign in below.</span>
              </div>
            </div>
          )}

          {/* Feedback Alert */}
          {feedback && (
            <div className={`p-3 rounded-xl border mb-5 text-xs flex items-start gap-2.5 text-left ${
              feedback.type === 'error'
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                : 'bg-blue-950/40 border-blue-500/40 text-blue-300'
            }`}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="flex-1 text-[11px] font-medium leading-relaxed">
                {feedback.message}
              </div>
            </div>
          )}

          {/* Primary Authentication Button: Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-300 dark:border-zinc-700/80 font-bold text-xs sm:text-sm transition disabled:opacity-60 cursor-pointer shadow-md active:scale-[0.99] group"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-zinc-700" />
                <span className="!text-zinc-900 font-bold">Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="!text-zinc-900 font-bold">Continue with Google</span>
              </>
            )}
          </button>

          {/* Footer Note */}
          <div className="mt-6 pt-4 border-t border-[#27272a] text-center text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secured with Supabase Auth & Google OAuth</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
