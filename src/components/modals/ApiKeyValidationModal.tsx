import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Key,
  Server,
  Layers,
  ArrowRight,
  X,
} from 'lucide-react';
import { AIProvider } from '../../types';
import { PROVIDER_DISPLAY_NAMES, ValidationResponse } from '../../../server/services/validationService.js';

interface ApiKeyValidationModalProps {
  isOpen: boolean;
  rawApiKey: string;
  selectedProvider: AIProvider;
  keyName: string;
  onValidationComplete: (result: ValidationResponse) => void;
  onConfirmSave: (result: ValidationResponse) => void;
  onCancel: () => void;
}

const LOADING_STEPS = [
  'Checking API Key format...',
  'Contacting AI provider endpoint...',
  'Authenticating security credentials...',
  'Checking API scope & permissions...',
  'Querying available model index...',
  'Finalizing validation response...',
];

export const ApiKeyValidationModal: React.FC<ApiKeyValidationModalProps> = ({
  isOpen,
  rawApiKey,
  selectedProvider,
  keyName,
  onValidationComplete,
  onConfirmSave,
  onCancel,
}) => {
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResponse | null>(null);

  useEffect(() => {
    if (isOpen && rawApiKey) {
      runValidation();
    } else {
      setValidationResult(null);
      setLoadingStepIdx(0);
    }
  }, [isOpen, rawApiKey, selectedProvider]);

  const runValidation = async () => {
    setIsValidating(true);
    setValidationResult(null);
    setLoadingStepIdx(0);

    // Animate loading step progression
    const stepInterval = setInterval(() => {
      setLoadingStepIdx((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 400);

    try {
      const res = await fetch('/api/validate-key', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          apiKey: rawApiKey.trim(),
          provider: selectedProvider,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      let data: ValidationResponse;

      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const textResponse = await res.text();
        data = {
          valid: false,
          provider: selectedProvider,
          detectedProvider: 'Unknown',
          reason: 'Provider Unavailable',
          status: 'invalid',
          message: `Server returned non-JSON response (${res.status}): ${textResponse.slice(0, 100)}`,
          modelAccess: [],
          accountType: 'Unknown',
          validatedAt: new Date().toISOString(),
        };
      }

      clearInterval(stepInterval);
      setLoadingStepIdx(LOADING_STEPS.length - 1);
      
      // Give a tiny smooth buffer for final step UI
      setTimeout(() => {
        setValidationResult(data);
        setIsValidating(false);
        onValidationComplete(data);
      }, 300);
    } catch (err: any) {
      clearInterval(stepInterval);
      const fallbackFail: ValidationResponse = {
        valid: false,
        provider: selectedProvider,
        detectedProvider: 'Unknown',
        reason: 'Network Error',
        status: 'invalid',
        message: `Network failure while validating key: ${err.message || 'Server unreachable'}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: new Date().toISOString(),
      };
      setValidationResult(fallbackFail);
      setIsValidating(false);
      onValidationComplete(fallbackFail);
    }
  };

  if (!isOpen) return null;

  const providerName = PROVIDER_DISPLAY_NAMES[selectedProvider] || selectedProvider.toUpperCase();

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden text-slate-800 dark:text-zinc-100"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-zinc-800/80 bg-slate-50/80 dark:bg-zinc-900/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-blue-600 dark:text-blue-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-zinc-100">API Key Validation</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Secure server-side provider verification</p>
              </div>
            </div>

            {/* Can ONLY close when validation has finished */}
            {!isValidating && (
              <button
                onClick={onCancel}
                className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-200/80 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-5">
            {/* Loading State */}
            {isValidating && (
              <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="relative flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
                  <Key className="w-6 h-6 text-blue-600 dark:text-blue-400 absolute" />
                </div>

                <div className="space-y-1">
                  <p className="font-semibold text-sm text-slate-800 dark:text-zinc-200">{LOADING_STEPS[loadingStepIdx]}</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-500">Contacting {providerName} official API...</p>
                </div>

                <div className="w-full max-w-xs bg-slate-200 dark:bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                  <motion.div
                    className="bg-blue-600 dark:bg-blue-500 h-full rounded-full"
                    initial={{ width: '10%' }}
                    animate={{ width: `${((loadingStepIdx + 1) / LOADING_STEPS.length) * 100}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 italic">The modal cannot be closed while validation is running.</p>
              </div>
            )}

            {/* Result State: Success */}
            {!isValidating && validationResult && validationResult.valid && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-200">✅ Valid API Key</h4>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">{validationResult.message}</p>
                  </div>
                </div>

                {/* Validation Metadata Cards */}
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-500 text-[11px] block">Provider Target</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 text-sm mt-0.5 block">{providerName}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-500 text-[11px] block">Detected Provider</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400 text-sm mt-0.5 block">
                      {validationResult.detectedProvider}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-500 text-[11px] block">Status</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                      Active
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-zinc-500 flex justify-between items-center">
                  <span>Validated at: {new Date(validationResult.validatedAt).toLocaleTimeString()}</span>
                  {validationResult.latencyMs !== undefined && (
                    <span>Latency: {validationResult.latencyMs}ms</span>
                  )}
                </div>
              </div>
            )}

            {/* Result State: Failure */}
            {!isValidating && validationResult && !validationResult.valid && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-rose-900 dark:text-rose-200">❌ Invalid API Key</h4>
                    <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">{validationResult.message}</p>
                  </div>
                </div>

                {/* Mismatch / Reason Breakdown */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-600 dark:text-zinc-400">Failure Reason</span>
                    <span className="px-2.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-500/30">
                      {validationResult.reason || 'Authentication Failed'}
                    </span>
                  </div>

                  {validationResult.reason === 'Wrong Provider' && (
                    <div className="space-y-2 pt-1 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 rounded-xl text-amber-800 dark:text-amber-200">
                      <div className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Wrong Provider Detected</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-500 dark:text-zinc-400 block">Selected:</span>
                          <span className="font-semibold text-slate-800 dark:text-zinc-200">{providerName}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-zinc-400 block">Detected:</span>
                          <span className="font-bold text-amber-700 dark:text-amber-300">{validationResult.detectedProvider}</span>
                        </div>
                      </div>
                      {validationResult.suggestedProvider && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                          Suggested Provider: <strong className="underline">{validationResult.suggestedProvider}</strong>
                        </p>
                      )}
                    </div>
                  )}

                  <p className="text-slate-500 dark:text-zinc-400 text-[11px]">
                    This key will <strong>NOT</strong> be saved to your key storage because backend provider verification failed.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-zinc-800/80 bg-slate-50/80 dark:bg-zinc-900/50">
            {isValidating ? (
              <span className="text-xs text-slate-500 dark:text-zinc-500">Validating credentials...</span>
            ) : validationResult?.valid ? (
              <>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-200/80 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmSave(validationResult)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition cursor-pointer active:scale-95"
                >
                  <span>Continue & Save Key</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 font-semibold text-xs transition cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
