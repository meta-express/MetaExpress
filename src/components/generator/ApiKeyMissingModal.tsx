import React from 'react';
import { KeyRound, ArrowRight, X } from 'lucide-react';
import { AIProvider } from '../../types';

interface ApiKeyMissingModalProps {
  isOpen: boolean;
  provider: AIProvider;
  onClose: () => void;
  onGoToApiKeys: () => void;
}

export const ApiKeyMissingModal: React.FC<ApiKeyMissingModalProps> = ({
  isOpen,
  provider,
  onClose,
  onGoToApiKeys,
}) => {
  if (!isOpen) return null;

  const providerNames: Record<AIProvider, string> = {
    gemini: 'Google Gemini AI',
    openai: 'OpenAI (GPT-4o)',
    mistral: 'Mistral AI',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="bg-[#121215] border border-amber-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-5 relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon & Title */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 shadow-lg shadow-amber-500/10">
            <KeyRound className="w-6 h-6" />
          </div>
          <div className="pr-6">
            <h3 className="text-lg font-bold text-white tracking-tight">
              API Key Required
            </h3>
            <p className="text-xs text-amber-400 font-medium mt-0.5">
              No active key saved
            </p>
          </div>
        </div>

        {/* Description message */}
        <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-4 text-xs text-zinc-300 space-y-2 leading-relaxed">
          <p>
            মেটাডাটা জেনারেট করার জন্য প্রথমে আপনার <strong className="text-white font-semibold">API Key</strong> সেভ করতে হবে।
          </p>
          <p className="text-zinc-400">
            To generate stock metadata, please add and activate your API key in the <strong className="text-zinc-200 font-semibold">API Keys</strong> tab.
          </p>
        </div>

        {/* Current Provider Badge */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs">
          <span className="text-zinc-400 font-medium">Selected Provider:</span>
          <span className="font-bold text-blue-400 capitalize flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            {providerNames[provider]}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToApiKeys();
            }}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/25 active:scale-95 transition-all duration-200 flex items-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Add API Key Now
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
