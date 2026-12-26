import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  KeyRound, 
  ShieldCheck, 
  Plus, 
  Minus,
  Trash2, 
  CheckCircle2, 
  RefreshCw, 
  Clock, 
  AlertTriangle, 
  Eye, 
  EyeOff, 
  X, 
  ExternalLink, 
  Activity, 
  RotateCcw,
  AlertCircle,
  Sparkles,
  MoreVertical,
  ChevronDown,
  Cpu,
  Bot,
  Power,
  Globe,
  Zap,
  Check
} from 'lucide-react';
import { AIProvider } from '../../types';
import { 
  ApiKeyItem, 
  getStoredApiKeys, 
  addValidatedApiKey, 
  updateApiKeyValidation, 
  toggleApiKey, 
  deleteApiKey,
  getLastUsedKeyId 
} from '../../utils/apiKeyManager';
import { useAuth } from '../../context/AuthContext';
import { ApiKeyValidationModal } from './ApiKeyValidationModal';
import { ValidationResponse } from '../../../server/services/validationService.js';

export interface ProviderDetail {
  name: string;
  url: string;
  badge: string;
  description: string;
  icon: React.ElementType;
  models: { id: string; name: string }[];
}

export const PROVIDER_INFO: Record<AIProvider, ProviderDetail> = {
  gemini: { 
    name: 'Google Gemini', 
    url: 'https://aistudio.google.com/app/apikey',
    badge: 'Free & Paid Plans',
    description: "Google's high-speed Gemini 2.5 & 3.6 Flash models with vision, OCR, and stock metadata extraction.",
    icon: Sparkles,
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Recommended)' },
      { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash (Fastest)' },
    ]
  },
  openai: { 
    name: 'OpenAI', 
    url: 'https://platform.openai.com/api-keys',
    badge: 'Pay-as-you-go',
    description: 'GPT-4o Vision and mini models for stock photo and video metadata extraction.',
    icon: Zap,
    models: [
      { id: 'gpt-4o', name: 'GPT-4o Vision' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
    ]
  },
  mistral: { 
    name: 'Mistral AI', 
    url: 'https://console.mistral.ai/api-keys/',
    badge: 'Pay-as-you-go',
    description: 'Mistral Large & Pixtral models for fast visual analysis and metadata generation.',
    icon: Bot,
    models: [
      { id: 'mistral-large-latest', name: 'Mistral Large' },
      { id: 'pixtral-12b', name: 'Pixtral 12B (Vision)' },
    ]
  }
};

const ALL_PROVIDERS: AIProvider[] = ['gemini', 'openai', 'mistral'];

interface ApiKeyManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProvider: AIProvider;
  onSelectProvider?: (provider: AIProvider) => void;
  currentModel?: string;
  onSelectModel?: (model: string) => void;
  isGenerating?: boolean;
  generationProgress?: { completed: number; total: number };
  deferredCount?: number;
  deferredCountdown?: number;
  onOpenAuthModal?: () => void;
}

export const ApiKeyManagerModal: React.FC<ApiKeyManagerModalProps> = ({
  isOpen,
  onClose,
  currentProvider,
  onSelectProvider,
  currentModel,
  onSelectModel,
  isGenerating = false,
  generationProgress,
  deferredCount = 0,
  deferredCountdown = 0,
  onOpenAuthModal,
}) => {
  const { isAuthenticated } = useAuth();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<AIProvider>(currentProvider);
  const [lastUsedKeyIdState, setLastUsedKeyIdState] = useState<string | null>(getLastUsedKeyId());
  
  // Add key form state
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [rawApiKey, setRawApiKey] = useState('');
  const [keyName, setKeyName] = useState('');
  const [showRawKey, setShowRawKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [rotationNotice, setRotationNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  const [keyToDelete, setKeyToDelete] = useState<ApiKeyItem | null>(null);
  
  // Validation modal state
  const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
  const [revalidatingId, setRevalidatingId] = useState<string | null>(null);

  // Action menu state (three-dot menu)
  const [openMenuKeyId, setOpenMenuKeyId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Sync selected provider when currentProvider prop changes
  useEffect(() => {
    if (isOpen) {
      setSelectedProvider(currentProvider);
    }
  }, [isOpen, currentProvider]);

  // Subscription to key updates & rotation events
  useEffect(() => {
    const loadKeys = () => {
      setKeys(getStoredApiKeys());
      setLastUsedKeyIdState(getLastUsedKeyId());
    };
    loadKeys();

    const handleRotation = (e: any) => {
      if (e.detail?.notice) {
        setRotationNotice(e.detail.notice);
        setTimeout(() => setRotationNotice(''), 8000);
      }
      loadKeys();
    };

    window.addEventListener('api-keys-updated', loadKeys);
    window.addEventListener('api-key-rotated', handleRotation as EventListener);
    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      window.removeEventListener('api-keys-updated', loadKeys);
      window.removeEventListener('api-key-rotated', handleRotation as EventListener);
      clearInterval(interval);
    };
  }, []);

  // Close three-dot menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuKeyId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard escape listener to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !keyToDelete && !isValidationModalOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, keyToDelete, isValidationModalOpen, onClose]);

  if (!isOpen) return null;

  const currentProviderInfo = PROVIDER_INFO[selectedProvider] || PROVIDER_INFO.gemini;

  const handleProviderTabChange = (prov: AIProvider) => {
    setSelectedProvider(prov);
    setOpenMenuKeyId(null);
    setIsAddFormOpen(false);
    setErrorMsg('');
    setSuccessMsg('');
    if (onSelectProvider) {
      onSelectProvider(prov);
    }
  };

  const handleStartAddKey = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setErrorMsg('Sign in required to save API keys.');
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }

    if (!rawApiKey.trim()) {
      setErrorMsg('Please enter a valid API key string.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setIsValidationModalOpen(true);
  };

  const handleConfirmSaveKey = (valResult: ValidationResponse) => {
    if (!valResult.valid) {
      setErrorMsg('Cannot save invalid key.');
      setIsValidationModalOpen(false);
      return;
    }

    const nameToSave = keyName.trim() || `${valResult.detectedProvider || selectedProvider.toUpperCase()} Key`;
    const saved = addValidatedApiKey(selectedProvider, nameToSave, rawApiKey.trim(), valResult);

    setRawApiKey('');
    setKeyName('');
    setIsAddFormOpen(false);
    setIsValidationModalOpen(false);
    setSuccessMsg(`✅ Verified & added ${saved.name} (${saved.masked_key})!`);
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  const handleRevalidateKey = async (keyItem: ApiKeyItem) => {
    setRevalidatingId(keyItem.id);
    setOpenMenuKeyId(null);
    try {
      const res = await fetch('/api/validate-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: keyItem.apiKey,
          provider: keyItem.provider,
        }),
      });

      const data: ValidationResponse = await res.json();
      updateApiKeyValidation(keyItem.id, {
        valid: data.valid,
        status: data.valid ? 'Valid' : 'Invalid',
        detectedProvider: data.detectedProvider,
        accountType: data.accountType,
        modelAccess: data.modelAccess,
        validatedAt: data.validatedAt,
        lastError: data.valid ? undefined : data.message,
        latencyMs: data.latencyMs,
      });

      if (data.valid) {
        setSuccessMsg(`Re-validation Passed for ${keyItem.name}: Key is healthy`);
      } else {
        setErrorMsg(`Re-validation Failed for ${keyItem.name}: ${data.message}`);
      }
      setTimeout(() => {
        setSuccessMsg('');
        setErrorMsg('');
      }, 5000);
    } catch (err: any) {
      setErrorMsg(`Re-validation error: ${err.message}`);
    } finally {
      setRevalidatingId(null);
    }
  };

  const handleToggleActive = (id: string) => {
    setOpenMenuKeyId(null);
    if (!isAuthenticated) {
      setErrorMsg('Sign in required to toggle API key state.');
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    toggleApiKey(id);
  };

  const handleDeleteConfirm = () => {
    if (!keyToDelete) return;
    setOpenMenuKeyId(null);
    if (!isAuthenticated) {
      setErrorMsg('Sign in required to delete API keys.');
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    deleteApiKey(keyToDelete.id);
    setKeyToDelete(null);
    setSuccessMsg(`Removed API key "${keyToDelete.name}".`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const providerKeys = keys.filter((k) => k.provider === selectedProvider);
  const activeKeys = providerKeys.filter((k) => k.is_active);
  const healthyActiveKeys = activeKeys.filter(
    (k) => k.validated && k.status !== 'Invalid' && (!k.cooldownUntil || k.cooldownUntil < now)
  );

  // Find currently used key for selected provider (ONLY during active generation)
  const currentlyUsedKey = isGenerating && lastUsedKeyIdState
    ? providerKeys.find((k) => k.id === lastUsedKeyIdState) || null
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 12 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="relative w-full max-w-4xl h-[90vh] max-h-[720px] bg-white dark:bg-[#121215] border border-slate-200 dark:border-[#27272a] rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden text-slate-800 dark:text-zinc-100"
      >
        {/* LEFT SIDEBAR: Providers List */}
        <div className="w-full md:w-64 shrink-0 bg-slate-50 dark:bg-[#09090b] border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#27272a] p-3 sm:p-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 px-2 py-1">
              <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">API Providers</h3>
                <p className="text-[10px] text-slate-500 dark:text-zinc-500">Select AI Provider</p>
              </div>
            </div>

            <nav className="space-y-1">
              {ALL_PROVIDERS.map((prov) => {
                const info = PROVIDER_INFO[prov];
                const IconComponent = info.icon;
                const pKeys = keys.filter((k) => k.provider === prov);
                const pActive = pKeys.filter((k) => k.is_active);
                const pHealthy = pActive.filter(
                  (k) => k.validated && k.status !== 'Invalid' && (!k.cooldownUntil || k.cooldownUntil < now)
                );
                const isSelected = selectedProvider === prov;

                // Status indicator
                let statusColor = 'bg-slate-400 dark:bg-zinc-600';
                if (pHealthy.length > 0) {
                  statusColor = 'bg-emerald-500 dark:bg-emerald-400';
                } else if (pActive.length > 0) {
                  statusColor = 'bg-amber-500 dark:bg-amber-400';
                } else if (pKeys.length > 0) {
                  statusColor = 'bg-rose-500 dark:bg-rose-400';
                }

                return (
                  <button
                    key={prov}
                    onClick={() => handleProviderTabChange(prov)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer select-none text-left ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-600/15 border border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800/40 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`p-1.5 rounded-lg shrink-0 ${isSelected ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-slate-200/80 dark:bg-zinc-800/80 text-slate-500 dark:text-zinc-400'}`}>
                        <IconComponent className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-semibold truncate">{info.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-1">
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300' : 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-500'}`}>
                        {pActive.length}/{pKeys.length}
                      </span>
                      <span className={`w-2 h-2 rounded-full ${statusColor}`} title={`${pHealthy.length} healthy keys`} />
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:block pt-3 border-t border-slate-200 dark:border-[#27272a] text-[10px] text-slate-500 dark:text-zinc-500 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Multi-Key Failover</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-zinc-500 leading-tight">
              Automatic round-robin & 429 quota rotation active for all saved keys.
            </p>
          </div>
        </div>

        {/* RIGHT MAIN AREA */}
        <div className="flex-1 flex flex-col justify-between overflow-hidden bg-white dark:bg-[#121215]">
          
          {/* RIGHT SIDE HEADER */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#27272a] bg-slate-50/50 dark:bg-[#121215] flex items-start justify-between gap-4 shrink-0">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {currentProviderInfo.name}
                </h2>
                <span className="px-2.5 py-0.5 text-[10px] font-semibold bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20 rounded-full">
                  {currentProviderInfo.badge}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-xl">
                {currentProviderInfo.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-zinc-800/80 transition cursor-pointer"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* RIGHT SCROLLABLE CONTENT */}
          <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 bg-white dark:bg-[#121215]">

            {/* MODEL SECTION */}
            {currentProviderInfo.models && currentProviderInfo.models.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#09090b] border border-slate-200 dark:border-[#27272a] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Model Selection
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Default Provider Model</span>
                </div>

                <div className="relative">
                  <select
                    value={currentModel || currentProviderInfo.models[0].id}
                    onChange={(e) => onSelectModel && onSelectModel(e.target.value)}
                    className="w-full appearance-none px-3.5 py-2 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-xs font-semibold text-slate-900 dark:text-white focus:border-blue-500 outline-none cursor-pointer pr-8 shadow-2xs"
                  >
                    {currentProviderInfo.models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.id})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}

            {/* Rotation Toast */}
            {rotationNotice && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin shrink-0" />
                  <span className="font-semibold">{rotationNotice}</span>
                </div>
                <button onClick={() => setRotationNotice('')} className="p-1 hover:text-slate-900 dark:hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quota Exhausted & Deferred Warning */}
            {deferredCount > 0 && healthyActiveKeys.length === 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    Quota Deferred Queue Active
                  </span>
                  <span className="font-mono text-[11px] bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300">
                    {deferredCount} file{deferredCount > 1 ? 's' : ''} deferred
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300">
                  All active keys for {selectedProvider.toUpperCase()} temporarily hit rate limits. Retrying automatically in {deferredCountdown > 0 ? `${deferredCountdown}s` : 'shortly'}.
                </p>
              </div>
            )}

            {/* API KEYS SECTION HEADER */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  API Keys
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal lowercase">
                    ({providerKeys.length} saved, {activeKeys.length} active)
                  </span>
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={currentProviderInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs font-semibold border border-slate-200 dark:border-zinc-700 transition cursor-pointer shrink-0"
                >
                  <span>Get API Key</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <motion.button
                  layout
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setSuccessMsg('');
                    setIsAddFormOpen(!isAddFormOpen);
                  }}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer min-w-[115px] shrink-0 ${
                    isAddFormOpen
                      ? 'bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isAddFormOpen ? (
                      <motion.span
                        key="cancel"
                        initial={{ opacity: 0, scale: 0.85, y: -3 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.85, y: 3 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-1.5"
                      >
                        <Minus className="w-3.5 h-3.5" />
                        Cancel
                      </motion.span>
                    ) : (
                      <motion.span
                        key="add"
                        initial={{ opacity: 0, scale: 0.85, y: 3 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.85, y: -3 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add API Key
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>

            {/* ADD API KEY INLINE FORM */}
            <AnimatePresence>
              {isAddFormOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <form onSubmit={handleStartAddKey} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#09090b] border border-slate-200 dark:border-[#27272a] space-y-3.5">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#27272a] pb-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        Add {currentProviderInfo.name} Secret Key
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Server-Side Validation</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 block mb-1">Key Label (Optional)</label>
                        <input
                          type="text"
                          placeholder={`e.g. ${selectedProvider.toUpperCase()} Key #${providerKeys.length + 1}`}
                          value={keyName}
                          onChange={(e) => setKeyName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-blue-500 outline-none shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 block mb-1">API Key String</label>
                        <div className="relative">
                          <input
                            type={showRawKey ? 'text' : 'password'}
                            placeholder={selectedProvider === 'gemini' ? 'AIzaSy...' : selectedProvider === 'mistral' ? 'mis_...' : 'sk-...'}
                            value={rawApiKey}
                            onChange={(e) => setRawApiKey(e.target.value)}
                            className="w-full pl-3 pr-9 py-1.5 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-blue-500 outline-none font-mono shadow-2xs"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRawKey(!showRawKey)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200"
                          >
                            {showRawKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>}
                    {successMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{successMsg}</p>}

                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="submit"
                        disabled={!rawApiKey.trim()}
                        className={`px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 text-xs font-bold cursor-pointer transition shadow-sm ${
                          !rawApiKey.trim() ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        Validate & Save Key
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* API KEYS LIST */}
            {providerKeys.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-[#09090b] border border-dashed border-slate-200 dark:border-[#27272a] text-center space-y-3">
                <KeyRound className="w-8 h-8 text-slate-400 dark:text-zinc-600 mx-auto" />
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-zinc-300">No API Keys Saved for {currentProviderInfo.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-1 max-w-md mx-auto">
                    Add an API key above to enable high-speed metadata generation with automatic round-robin rotation and 429 quota failover.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddFormOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First {selectedProvider.toUpperCase()} Key
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 relative" ref={menuRef}>
                {providerKeys.map((keyItem, idx) => {
                  const isInUse = keyItem.id === currentlyUsedKey?.id && keyItem.is_active;
                  const isCooldown = Boolean(keyItem.cooldownUntil && keyItem.cooldownUntil > now);
                  const cooldownSecs = isCooldown ? Math.max(0, Math.ceil((keyItem.cooldownUntil! - now) / 1000)) : 0;

                  // Date formatting
                  const addedDate = keyItem.created_at ? new Date(keyItem.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  }) : null;

                  return (
                    <div
                      key={keyItem.id}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 relative ${
                        isInUse
                          ? 'bg-blue-50/80 dark:bg-blue-950/20 border-blue-300 dark:border-blue-500/40 shadow-2xs'
                          : !keyItem.is_active
                          ? 'bg-slate-100/60 dark:bg-[#09090b]/60 border-slate-200 dark:border-[#27272a] opacity-60'
                          : 'bg-slate-50 dark:bg-[#09090b] border-slate-200 dark:border-[#27272a] hover:border-slate-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* Key Info */}
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                              <KeyRound className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                              {keyItem.name || `${selectedProvider.toUpperCase()} Key #${idx + 1}`}
                            </span>

                            {/* CURRENTLY IN USE Badge */}
                            {isInUse && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-2 py-0.5 rounded-full shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                                ✓ CURRENTLY IN USE
                              </span>
                            )}

                            {/* Status Badge */}
                            {!keyItem.is_active ? (
                              <span className="text-[10px] font-semibold text-slate-600 dark:text-zinc-400 bg-slate-200/80 dark:bg-zinc-800/80 px-2 py-0.5 rounded-md border border-slate-300/80 dark:border-zinc-700/80 shrink-0">
                                ⚪ Disabled
                              </span>
                            ) : keyItem.status === 'Invalid' || !keyItem.validated || keyItem.health === 'Failed' ? (
                              <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 px-2 py-0.5 rounded-md shrink-0">
                                🔴 Invalid
                              </span>
                            ) : isCooldown ? (
                              <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0">
                                <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                Cooldown ({cooldownSecs}s)
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                🟢 Healthy
                              </span>
                            )}
                          </div>

                          {/* Key String & Metadata */}
                          <div className="flex items-center gap-2.5 text-[10px] text-slate-500 dark:text-zinc-400 flex-wrap">
                            <code className="font-mono text-slate-800 dark:text-zinc-300 bg-white dark:bg-[#18181b] px-2 py-0.5 rounded border border-slate-200 dark:border-[#27272a]">
                              {keyItem.masked_key || keyItem.maskedKey}
                            </code>

                            {addedDate && (
                              <span>Added {addedDate}</span>
                            )}

                            <span>
                              Calls: <strong className="text-slate-800 dark:text-zinc-200">{keyItem.usage_count || keyItem.usageCount || 0}</strong>
                            </span>

                            {keyItem.account_type && (
                              <span className="hidden sm:inline text-slate-400 dark:text-zinc-500">• {keyItem.account_type}</span>
                            )}
                          </div>

                          {keyItem.last_error && (
                            <p className="text-[10px] text-rose-600 dark:text-rose-400 font-mono truncate max-w-lg">
                              Error: {keyItem.last_error}
                            </p>
                          )}
                        </div>

                        {/* Three-Dot Action Menu Button */}
                        <div className="relative shrink-0">
                          <button
                            onClick={() => setOpenMenuKeyId(openMenuKeyId === keyItem.id ? null : keyItem.id)}
                            className="p-1.5 rounded-xl text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-zinc-800 transition cursor-pointer"
                            title="Key actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Action Dropdown Menu */}
                          {openMenuKeyId === keyItem.id && (
                            <div className="absolute right-0 top-8 z-30 w-44 bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl shadow-xl py-1 text-xs text-slate-800 dark:text-zinc-200 animate-in fade-in zoom-in-95">
                              {/* Enable / Disable */}
                              <button
                                onClick={() => handleToggleActive(keyItem.id)}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 dark:hover:bg-zinc-800 text-left transition cursor-pointer"
                              >
                                <Power className={`w-3.5 h-3.5 ${keyItem.is_active ? 'text-slate-400 dark:text-zinc-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
                                <span>{keyItem.is_active ? 'Disable Key' : 'Enable Key'}</span>
                              </button>

                              {/* Validate Again */}
                              <button
                                onClick={() => handleRevalidateKey(keyItem)}
                                disabled={revalidatingId === keyItem.id}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 dark:hover:bg-zinc-800 text-left transition cursor-pointer"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${revalidatingId === keyItem.id ? 'animate-spin' : ''}`} />
                                <span>Validate Again</span>
                              </button>

                              <div className="my-1 border-t border-slate-200 dark:border-[#27272a]" />

                              {/* Delete Specific Key */}
                              <button
                                onClick={() => {
                                  setOpenMenuKeyId(null);
                                  setKeyToDelete(keyItem);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left transition cursor-pointer font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                <span>Delete Key</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>

          {/* BOTTOM LIVE GENERATION STATUS AREA */}
          <div className="p-3.5 border-t border-slate-200 dark:border-[#27272a] bg-slate-50 dark:bg-[#09090b] flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-600 dark:text-zinc-400 shrink-0">
            {isGenerating ? (
              <div className="flex items-center justify-between w-full gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Generating with {currentProviderInfo.name}...
                  </span>
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[11px]">
                  {generationProgress && (
                    <span className="bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-500/30">
                      Progress: {generationProgress.completed} / {generationProgress.total}
                    </span>
                  )}
                  {currentlyUsedKey && (
                    <span className="bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30 hidden sm:inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                      In Use: {currentlyUsedKey.name}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[11px] text-slate-600 dark:text-zinc-400">
                    Round-robin & failover active across {activeKeys.length} active {selectedProvider.toUpperCase()} key{activeKeys.length === 1 ? '' : 's'}
                  </span>
                </div>

                <button
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-bold text-xs transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>

        </div>
      </motion.div>

      {/* Delete Specific Key Modal */}
      <AnimatePresence>
        {keyToDelete && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm animate-in fade-in">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] p-5 rounded-2xl max-w-md w-full space-y-4 shadow-2xl text-slate-800 dark:text-zinc-100"
            >
              <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Delete API Key?</h3>
              </div>

              <p className="text-xs text-slate-600 dark:text-zinc-300">
                Are you sure you want to remove <strong>{keyToDelete.name}</strong> ({keyToDelete.masked_key})?
              </p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                This will delete only this specific key row (ID: {keyToDelete.id}). All other saved keys will remain untouched.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setKeyToDelete(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition shadow-sm"
                >
                  Delete Key
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Validation Modal */}
      <ApiKeyValidationModal
        isOpen={isValidationModalOpen}
        rawApiKey={rawApiKey}
        selectedProvider={selectedProvider}
        keyName={keyName}
        onValidationComplete={() => {}}
        onConfirmSave={handleConfirmSaveKey}
        onCancel={() => setIsValidationModalOpen(false)}
      />
    </div>
  );
};
