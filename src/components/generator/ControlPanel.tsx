import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Sliders, 
  Layers, 
  Bot, 
  Tag, 
  Type as TypeIcon, 
  Ban, 
  FileCode, 
  Download, 
  Palette, 
  Save, 
  Check, 
  Info,
  ChevronDown,
  ChevronRight,
  Settings,
  Globe,
  Wand2,
  Camera,
  Cpu,
  Copy,
  SlidersHorizontal,
  AlertTriangle,
  KeyRound
} from 'lucide-react';
import { GeneratorSettings, AIProvider, MediaType, PlatformId, PromptTemplate } from '../../types';
import { PLATFORMS } from '../../data/platforms';
import { DualRangeSlider } from './DualRangeSlider';
import { ApiKeyItem, getStoredApiKeys } from '../../utils/apiKeyManager';

interface ControlPanelProps {
  settings: GeneratorSettings;
  prompts: PromptTemplate[];
  onUpdateSettings: (newSettings: Partial<GeneratorSettings>) => void;
  onSavePreset: () => void;
  onOpenApiKeyManager?: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  prompts,
  onUpdateSettings,
  onSavePreset,
  onOpenApiKeyManager,
}) => {
  const [presetSaved, setPresetSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'metadata' | 'prompts'>(
    settings.generatorMode || 'metadata'
  );
  const [storedKeys, setStoredKeys] = useState<ApiKeyItem[]>(getStoredApiKeys());

  useEffect(() => {
    if (settings.generatorMode && settings.generatorMode !== activeTab) {
      setActiveTab(settings.generatorMode);
    }
  }, [settings.generatorMode]);

  useEffect(() => {
    const handleKeysUpdated = () => {
      setStoredKeys(getStoredApiKeys());
    };
    window.addEventListener('api-keys-updated', handleKeysUpdated);
    return () => window.removeEventListener('api-keys-updated', handleKeysUpdated);
  }, []);

  const isProviderConfigured = (prov: AIProvider) => {
    return storedKeys.some(
      (k) => k.provider === prov && k.isActive && Boolean(k.apiKey && k.apiKey.trim().length > 0)
    );
  };

  const handleProviderSelect = (prov: AIProvider) => {
    onUpdateSettings({ aiProvider: prov });
  };

  const handleSave = () => {
    onSavePreset();
    setPresetSaved(true);
    setTimeout(() => setPresetSaved(false), 2000);
  };

  const handleTabChange = (mode: 'metadata' | 'prompts') => {
    setActiveTab(mode);
    onUpdateSettings({ generatorMode: mode });
  };

  const currentPlatform = PLATFORMS[settings.platformId] || PLATFORMS.general;
  const currentProviderHasKey = isProviderConfigured(settings.aiProvider);

  return (
    <div className="bg-white dark:bg-[#18181b] border border-[#E5E7EB] dark:border-[#27272a] rounded-xl p-6 text-[#111827] dark:text-zinc-200 shadow-sm">
      {/* Compact API Key Manager Trigger & Summary (Above Metadata/Prompts Toggle) */}
      <div className="mb-4">
        <button
          type="button"
          onClick={() => onOpenApiKeyManager?.()}
          className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] hover:bg-slate-200 dark:hover:bg-[#121215] transition cursor-pointer group text-xs shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform">
              <KeyRound className="w-3.5 h-3.5" />
            </span>
            <span className="font-bold text-slate-800 dark:text-zinc-200">
              Manage API Keys
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium font-mono text-slate-600 dark:text-zinc-400">
              {settings.aiProvider.toUpperCase()}: {storedKeys.filter(k => k.provider === settings.aiProvider && k.isActive).length} Key{storedKeys.filter(k => k.provider === settings.aiProvider && k.isActive).length === 1 ? '' : 's'}
            </span>
            {storedKeys.some(k => k.provider === settings.aiProvider && k.isActive) ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Active Key Configured" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-amber-500" title="Key Required" />
            )}
          </div>
        </button>
      </div>

      {/* 1. Mode Segmented Toggle Switch */}
      <div className="bg-[#F5F7FB] dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] p-2 rounded-2xl flex items-center gap-1.5 mb-6 relative">
        <button
          type="button"
          onClick={() => handleTabChange('metadata')}
          className={`relative flex-1 py-3.5 px-5 rounded-xl text-sm font-semibold transition-colors duration-200 cursor-pointer ${
            activeTab === 'metadata'
              ? '!text-white font-bold'
              : 'text-[#6B7280] dark:text-zinc-400 hover:text-[#111827] dark:hover:text-zinc-200'
          }`}
        >
          {activeTab === 'metadata' && (
            <motion.div
              layoutId="controlPanelTabIndicator"
              className="absolute inset-0 bg-blue-600 rounded-xl shadow-sm shadow-blue-600/30"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
            />
          )}
          <span className={`relative z-10 ${activeTab === 'metadata' ? '!text-white' : ''}`}>Metadata</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('prompts')}
          className={`relative flex-1 py-3.5 px-5 rounded-xl text-sm font-semibold transition-colors duration-200 cursor-pointer ${
            activeTab === 'prompts'
              ? 'text-zinc-950 font-bold'
              : 'text-[#6B7280] dark:text-zinc-400 hover:text-[#111827] dark:hover:text-zinc-200'
          }`}
        >
          {activeTab === 'prompts' && (
            <motion.div
              layoutId="controlPanelTabIndicator"
              className="absolute inset-0 bg-[#66F4FF] rounded-xl shadow-sm shadow-[#66F4FF]/30"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
            />
          )}
          <span className={`relative z-10 ${activeTab === 'prompts' ? 'text-zinc-950 font-bold' : ''}`}>Prompts</span>
        </button>
      </div>

      <div className="overflow-hidden relative">
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'metadata' ? (
            /* METADATA GENERATOR CONTROLS */
            <motion.div
              key="metadata"
              initial={{ opacity: 0, x: -25 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
              className="space-y-6"
            >
          {/* AI Provider Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#111827] dark:text-zinc-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                AI Provider
              </span>
              {currentProviderHasKey ? (
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
                  {settings.aiProvider === 'gemini'
                    ? 'Gemini 3.6 Active'
                    : settings.aiProvider === 'openai'
                    ? 'GPT-4o Vision Active'
                    : 'Mistral Vision Active'}
                </span>
              ) : (
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  Save API First
                </span>
              )}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['gemini', 'openai', 'mistral'] as AIProvider[]).map((prov) => {
                const isActive = settings.aiProvider === prov;
                const subText =
                  prov === 'gemini'
                    ? '3.6 Flash'
                    : prov === 'openai'
                    ? 'GPT-4o'
                    : 'Mistral AI';

                return (
                  <motion.button
                    key={prov}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => handleProviderSelect(prov)}
                    className={`relative flex flex-col items-center justify-center p-2.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer select-none ${
                      isActive
                        ? 'bg-blue-600 border-2 border-blue-400 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] hover:bg-slate-100 dark:hover:bg-[#121215] shadow-none'
                    }`}
                  >
                    {/* Top Right Checkmark for Selected Card */}
                    {isActive && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center text-white"
                      >
                        <Check className="w-2 h-2 stroke-[3] text-white" />
                      </motion.div>
                    )}

                    <span
                      className={`capitalize font-bold text-xs tracking-wide ${
                        isActive ? '!text-white' : 'text-[#111827] dark:text-white'
                      }`}
                    >
                      {prov === 'gemini' ? 'Gemini AI' : prov}
                    </span>
                    <span
                      className={`text-[9px] font-mono mt-0.5 ${
                        isActive ? 'text-blue-100' : 'text-[#6B7280] dark:text-zinc-400'
                      }`}
                    >
                      {subText}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Platform & Media Type Selector Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Platform Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#111827] dark:text-zinc-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Platform
              </label>

              <select
                value={settings.platformId}
                onChange={(e) => {
                  const pId = e.target.value as PlatformId;
                  const p = PLATFORMS[pId];
                  onUpdateSettings({
                    platformId: pId,
                    keywordCount: p ? p.recommendedKeywords : settings.keywordCount,
                  });
                }}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-blue-500 outline-none cursor-pointer font-medium"
              >
                {Object.values(PLATFORMS).map((p) => (
                  <option key={p.id} value={p.id} className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200 py-1">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Media Type Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#111827] dark:text-zinc-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Media Type
              </label>
              <select
                value={settings.mediaType}
                onChange={(e) => onUpdateSettings({ mediaType: e.target.value as MediaType })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-amber-500 outline-none capitalize cursor-pointer font-medium"
              >
                {(['auto_detect', 'photo', 'illustration', 'vector', 'video', 'icon'] as MediaType[]).map((mt) => (
                  <option key={mt} value={mt} className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200 capitalize py-1">
                    {mt === 'auto_detect' ? 'Auto Detect' : mt.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sliders Grid */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-4 space-y-4">
            <DualRangeSlider
              label="Title Length Range"
              min={10}
              max={200}
              minValue={settings.titleMinLength ?? 30}
              maxValue={settings.titleMaxLength ?? (settings.titleLength || 80)}
              unit="chars"
              accentColor="blue"
              onChange={(minVal, maxVal) =>
                onUpdateSettings({
                  titleMinLength: minVal,
                  titleMaxLength: maxVal,
                  titleLength: maxVal,
                })
              }
            />

            <DualRangeSlider
              label="Keywords Count Range"
              min={5}
              max={50}
              minValue={settings.keywordMinCount ?? 20}
              maxValue={settings.keywordMaxCount ?? (settings.keywordCount || 40)}
              unit="tags"
              accentColor="blue"
              onChange={(minVal, maxVal) =>
                onUpdateSettings({
                  keywordMinCount: minVal,
                  keywordMaxCount: maxVal,
                  keywordCount: maxVal,
                })
              }
            />

            <DualRangeSlider
              label="Description Length Range"
              min={10}
              max={200}
              minValue={settings.descriptionMinLength ?? 50}
              maxValue={settings.descriptionMaxLength ?? (settings.descriptionLength || 150)}
              unit="chars"
              accentColor="blue"
              onChange={(minVal, maxVal) =>
                onUpdateSettings({
                  descriptionMinLength: minVal,
                  descriptionMaxLength: maxVal,
                  descriptionLength: maxVal,
                })
              }
            />

            {/* Allow Single Word Keywords Toggle */}
            <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
              <button
                type="button"
                role="switch"
                aria-checked={settings.singleWordKeywords}
                onClick={() => onUpdateSettings({ singleWordKeywords: !settings.singleWordKeywords })}
                className="flex items-center justify-between w-full cursor-pointer text-left group py-0.5"
              >
                <span className="text-xs font-medium text-[#111827] dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-zinc-100 transition-colors">
                  Allow Single Word Keywords
                </span>
                <div
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                    settings.singleWordKeywords ? 'bg-blue-600' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      settings.singleWordKeywords ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            </div>

            {/* Prefix / Suffix */}
            <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={settings.enablePrefixSuffix}
                onClick={() => onUpdateSettings({ enablePrefixSuffix: !settings.enablePrefixSuffix })}
                className="flex items-center justify-between w-full cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-[#111827] dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-zinc-100 transition-colors">
                  Prefix & Suffix
                </span>
                <div
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                    settings.enablePrefixSuffix ? 'bg-blue-600' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      settings.enablePrefixSuffix ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {settings.enablePrefixSuffix && (
                <div className="space-y-2.5 pt-1">
                  <div>
                    <label className="text-[11px] text-[#6B7280] dark:text-zinc-400 mb-1 block">Title Prefix</label>
                    <input
                      type="text"
                      placeholder="e.g. Concept:"
                      value={settings.prefix}
                      onChange={(e) => onUpdateSettings({ prefix: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-zinc-100 focus:border-blue-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#6B7280] dark:text-zinc-400 mb-1 block">Title Suffix</label>
                    <input
                      type="text"
                      placeholder="e.g. - Stock Asset"
                      value={settings.suffix}
                      onChange={(e) => onUpdateSettings({ suffix: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-zinc-100 focus:border-blue-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Negative Keywords */}
            <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={settings.enableNegativeKeywords}
                onClick={() => onUpdateSettings({ enableNegativeKeywords: !settings.enableNegativeKeywords })}
                className="flex items-center justify-between w-full cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-[#111827] dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-zinc-100 transition-colors">
                  Negative Keywords
                </span>
                <div
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                    settings.enableNegativeKeywords ? 'bg-rose-600' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      settings.enableNegativeKeywords ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {settings.enableNegativeKeywords && (
                <div className="pt-1">
                  <input
                    type="text"
                    placeholder="brand, logo, trademark, adult, violence"
                    value={settings.negativeKeywords}
                    onChange={(e) => onUpdateSettings({ negativeKeywords: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-zinc-100 focus:border-rose-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500"
                  />
                </div>
              )}
            </div>

            {/* Custom Prompt */}
            <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={settings.enableCustomPrompt}
                onClick={() => onUpdateSettings({ enableCustomPrompt: !settings.enableCustomPrompt })}
                className="flex items-center justify-between w-full cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-[#111827] dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-zinc-100 transition-colors">
                  Custom Prompt
                </span>
                <div
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                    settings.enableCustomPrompt ? 'bg-blue-600' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      settings.enableCustomPrompt ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {settings.enableCustomPrompt && (
                <div className="pt-1">
                  <textarea
                    rows={4}
                    value={settings.customPrompt}
                    onChange={(e) => onUpdateSettings({ customPrompt: e.target.value })}
                    placeholder="Enter your custom AI prompt instructions here..."
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-zinc-100 focus:border-blue-500 outline-none resize-y placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500 font-sans"
                  />
                </div>
              )}
            </div>

            {/* Auto Download CSV */}
            <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-3.5">
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoDownloadCsv}
                onClick={() => onUpdateSettings({ autoDownloadCsv: !settings.autoDownloadCsv })}
                className="flex items-center justify-between w-full cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-[#111827] dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-zinc-100 transition-colors flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Auto Download CSV on Complete
                </span>
                <div
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                    settings.autoDownloadCsv ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      settings.autoDownloadCsv ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            </div>
          </div>

          {/* Save Button */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
            <button
              onClick={handleSave}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold !text-white text-white transition-all shadow-md active:scale-[0.98] cursor-pointer ${
                presetSaved
                  ? 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-500/50 shadow-emerald-600/20'
                  : 'bg-blue-600 hover:bg-blue-500 border border-blue-500/50 shadow-blue-600/25'
              }`}
            >
              {presetSaved ? <Check className="w-4 h-4 !text-white text-white" /> : <Save className="w-4 h-4 !text-white text-white" />}
              <span className="!text-white text-white">{presetSaved ? 'Saved!' : 'Save'}</span>
            </button>
          </div>
        </motion.div>
      ) : (
        /* PROMPTS (IMAGE-TO-PROMPT) GENERATOR CONTROLS */
        <motion.div
          key="prompts"
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 25 }}
          transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
          className="space-y-4 text-xs"
        >
          {/* AI Provider */}
          <div className="space-y-2 pb-1">
            <label className="text-xs font-medium text-[#111827] dark:text-zinc-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                AI Provider
              </span>
              <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20 font-medium">
                Image-to-Prompt Active
              </span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['gemini', 'openai', 'mistral'] as AIProvider[]).map((prov) => {
                const isActive = settings.aiProvider === prov;
                return (
                  <button
                    key={prov}
                    type="button"
                    onClick={() => onUpdateSettings({ aiProvider: prov })}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#66F4FF] border-2 border-[#66F4FF] text-zinc-950 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] hover:bg-slate-100 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <span
                      className={`capitalize font-bold text-xs tracking-wide ${
                        isActive ? '!text-zinc-950' : 'text-[#111827] dark:text-white'
                      }`}
                    >
                      {prov === 'gemini' ? 'Gemini AI' : prov}
                    </span>
                    <span
                      className={`text-[9px] font-mono mt-0.5 ${
                        isActive ? 'text-zinc-900 font-semibold' : 'text-[#6B7280] dark:text-zinc-400'
                      }`}
                    >
                      {prov === 'gemini' ? '2.5 Flash' : prov === 'openai' ? 'GPT-4o' : 'Mistral AI'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Media Type Dropdown */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#111827] dark:text-zinc-100 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Media Type Format
            </label>
            <select
              value={settings.mediaTypeHint || 'auto_detect'}
              onChange={(e) => onUpdateSettings({ mediaTypeHint: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-blue-500 outline-none cursor-pointer font-medium"
            >
              <option value="auto_detect" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Auto Detect</option>
              <option value="photo" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Photo</option>
              <option value="illustration" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Illustration</option>
              <option value="vector" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Vector</option>
              <option value="video" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Video</option>
              <option value="icon" className="bg-white dark:bg-[#18181b] text-[#111827] dark:text-zinc-200">Icon</option>
            </select>
          </div>

          {/* 2. Prompt Detail Range Slider */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
            <DualRangeSlider
              label="Prompt Detail Range"
              min={100}
              max={1000}
              minValue={settings.promptMinLength ?? 200}
              maxValue={settings.promptMaxLength ?? 600}
              unit="chars"
              accentColor="cyan"
              onChange={(minVal, maxVal) =>
                onUpdateSettings({
                  promptMinLength: minVal,
                  promptMaxLength: maxVal,
                })
              }
            />
          </div>

          {/* 3. White Background Image */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={settings.whiteBackgroundImage ?? false}
              onClick={() => onUpdateSettings({ whiteBackgroundImage: !(settings.whiteBackgroundImage ?? false) })}
              className="flex items-center justify-between w-full cursor-pointer text-left group"
            >
              <span className="font-semibold text-[#111827] dark:text-zinc-100 text-xs">
                White Background Image
              </span>
              <div
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                  (settings.whiteBackgroundImage ?? false) ? 'bg-[#66F4FF]' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    (settings.whiteBackgroundImage ?? false) ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>
          </div>

          {/* 4. Camera Parameters */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={settings.cameraParameters ?? true}
              onClick={() => onUpdateSettings({ cameraParameters: !(settings.cameraParameters ?? true) })}
              className="flex items-center justify-between w-full cursor-pointer text-left group"
            >
              <span className="font-semibold text-[#111827] dark:text-zinc-100 text-xs">
                Camera Parameters
              </span>
              <div
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                  (settings.cameraParameters ?? true) ? 'bg-[#66F4FF]' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    (settings.cameraParameters ?? true) ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>
          </div>

          {/* 5. Prefix & Suffix */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={!!(settings.enablePromptPrefix || settings.enablePromptSuffix || settings.enablePrefixSuffix)}
              onClick={() => {
                const newState = !(settings.enablePromptPrefix || settings.enablePromptSuffix || settings.enablePrefixSuffix);
                onUpdateSettings({
                  enablePromptPrefix: newState,
                  enablePromptSuffix: newState,
                  enablePrefixSuffix: newState,
                });
              }}
              className="flex items-center justify-between w-full cursor-pointer text-left group"
            >
              <span className="font-semibold text-[#111827] dark:text-zinc-100 text-xs">
                Prefix & Suffix
              </span>
              <div
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                  (settings.enablePromptPrefix || settings.enablePromptSuffix || settings.enablePrefixSuffix) ? 'bg-[#66F4FF]' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    (settings.enablePromptPrefix || settings.enablePromptSuffix || settings.enablePrefixSuffix) ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            {(settings.enablePromptPrefix || settings.enablePromptSuffix || settings.enablePrefixSuffix) && (
              <div className="space-y-2.5 pt-1">
                <div>
                  <label className="text-[11px] text-[#6B7280] dark:text-zinc-400 mb-1 block">Prefix</label>
                  <input
                    type="text"
                    placeholder="e.g., Cinematic shot of"
                    value={settings.promptPrefixText || settings.prefix || ''}
                    onChange={(e) => onUpdateSettings({ promptPrefixText: e.target.value, prefix: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-blue-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#6B7280] dark:text-zinc-400 mb-1 block">Suffix</label>
                  <input
                    type="text"
                    placeholder="e.g., --ar 16:9"
                    value={settings.promptSuffixText || settings.suffix || ''}
                    onChange={(e) => onUpdateSettings({ promptSuffixText: e.target.value, suffix: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-blue-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 6. Negative Prompt Words */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2">
            <button
              type="button"
              role="switch"
              aria-checked={settings.enablePromptNegativeWords ?? false}
              onClick={() => onUpdateSettings({ enablePromptNegativeWords: !(settings.enablePromptNegativeWords ?? false) })}
              className="flex items-center justify-between w-full cursor-pointer text-left group"
            >
              <span className="font-semibold text-[#111827] dark:text-zinc-100 text-xs">
                Negative Prompt Words
              </span>
              <div
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                  (settings.enablePromptNegativeWords ?? false) ? 'bg-[#66F4FF]' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    (settings.enablePromptNegativeWords ?? false) ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>
            {(settings.enablePromptNegativeWords ?? false) && (
              <input
                type="text"
                placeholder="blurry, distorted, low resolution, watermark"
                value={settings.promptNegativeWordsText || ''}
                onChange={(e) => onUpdateSettings({ promptNegativeWordsText: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-white focus:border-blue-500 outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-600"
              />
            )}
          </div>

          {/* 8. Custom Prompt */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5 space-y-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={settings.enableCustomPrompt ?? false}
              onClick={() => onUpdateSettings({ enableCustomPrompt: !(settings.enableCustomPrompt ?? false) })}
              className="flex items-center justify-between w-full cursor-pointer text-left group"
            >
              <span className="font-semibold text-[#111827] dark:text-zinc-100 text-xs">
                Custom Prompt
              </span>
              <div
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                  (settings.enableCustomPrompt ?? false) ? 'bg-[#66F4FF]' : 'bg-slate-200 dark:bg-zinc-800 border border-[#E5E7EB] dark:border-[#27272a]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    (settings.enableCustomPrompt ?? false) ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            {(settings.enableCustomPrompt ?? false) && (
              <textarea
                rows={3}
                value={settings.customPromptInstruction || settings.customPrompt || ''}
                onChange={(e) =>
                  onUpdateSettings({
                    customPromptInstruction: e.target.value,
                    customPrompt: e.target.value,
                  })
                }
                placeholder="Enter your custom AI prompt instructions here..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#09090b] border border-[#E5E7EB] dark:border-[#27272a] text-xs text-[#111827] dark:text-zinc-200 focus:border-blue-500 outline-none resize-y placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500 font-sans"
              />
            )}
          </div>

          {/* Save Button */}
          <div className="border-t border-[#E5E7EB] dark:border-[#27272a] pt-3.5">
            <button
              onClick={handleSave}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-md active:scale-[0.98] cursor-pointer ${
                presetSaved
                  ? 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-500/50 shadow-emerald-600/20 text-white'
                  : 'bg-[#66F4FF] hover:bg-[#52e8f5] border border-[#66F4FF]/80 text-zinc-950 font-bold'
              }`}
            >
              {presetSaved ? (
                <Check className="w-4 h-4 text-white" />
              ) : (
                <Save className="w-4 h-4 text-zinc-950" />
              )}
              <span className={presetSaved ? 'text-white' : 'text-zinc-950'}>{presetSaved ? 'Saved!' : 'Save'}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
</div>
  );
};

