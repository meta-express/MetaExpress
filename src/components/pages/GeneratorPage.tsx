import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Download, 
  Sliders, 
  Trash2, 
  RefreshCw, 
  Check, 
  Layers, 
  AlertTriangle 
} from 'lucide-react';
import { 
  GeneratorSettings, 
  StockMetadataResult, 
  PromptTemplate, 
  BatchHistoryItem 
} from '../../types';
import { ControlPanel } from '../generator/ControlPanel';
import { UploadSection } from '../generator/UploadSection';
import { ResultCard } from '../generator/ResultCard';
import { BulkEditModal } from '../generator/BulkEditModal';
import { ExportModal } from '../generator/ExportModal';
import { VisionDetailModal } from '../generator/VisionDetailModal';
import { ApiKeyMissingModal } from '../generator/ApiKeyMissingModal';
import { ApiKeyManagerModal } from '../modals/ApiKeyManagerModal';
import { SAMPLE_ASSETS } from '../../data/sampleMedia';
import { getStoredApiKeys, markKeyCooldown, markKeySuccess, setLastUsedKeyId } from '../../utils/apiKeyManager';

interface GeneratorPageProps {
  settings: GeneratorSettings;
  prompts: PromptTemplate[];
  onUpdateSettings: (newSettings: Partial<GeneratorSettings>) => void;
  onSaveHistory?: (item: BatchHistoryItem) => void;
  onNavigateTab?: (tab: string) => void;
  initialOpenApiKeyModal?: boolean;
  onOpenAuthModal?: () => void;
}

export const GeneratorPage: React.FC<GeneratorPageProps> = ({
  settings,
  prompts,
  onUpdateSettings,
  onSaveHistory,
  onNavigateTab,
  initialOpenApiKeyModal = false,
  onOpenAuthModal,
}) => {
  const [queue, setQueue] = useState<StockMetadataResult[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deferredCooldownUntil, setDeferredCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState<number>(Date.now());
  const [selectedVisionItem, setSelectedVisionItem] = useState<StockMetadataResult | null>(null);
  const [isApiKeyManagerModalOpen, setIsApiKeyManagerModalOpen] = useState(initialOpenApiKeyModal);

  useEffect(() => {
    if (initialOpenApiKeyModal) {
      setIsApiKeyManagerModalOpen(true);
    }
  }, [initialOpenApiKeyModal]);

  // Derived countdown seconds from single source of truth timestamp
  const remainingDeferredSeconds =
    deferredCooldownUntil && deferredCooldownUntil > now
      ? Math.max(0, Math.ceil((deferredCooldownUntil - now) / 1000))
      : 0;

  // Single provider-level retry timer
  useEffect(() => {
    if (!deferredCooldownUntil) return;

    const timer = setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);

      if (currentNow >= deferredCooldownUntil) {
        clearInterval(timer);
        setDeferredCooldownUntil(null);
        handleGenerateBatch();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [deferredCooldownUntil]);

  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showApiKeyMissingModal, setShowApiKeyMissingModal] = useState(false);

  // Add uploaded browser files
  const handleAddFiles = (files: File[]) => {
    const newItems: StockMetadataResult[] = files.map((file) => {
      const name = file.name.toLowerCase();
      const type = file.type.toLowerCase();

      const isImg = type.startsWith('image/') || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png') || name.endsWith('.webp');
      const isVid = type.startsWith('video/') || name.endsWith('.mp4') || name.endsWith('.mov') || name.endsWith('.webm') || name.endsWith('.mkv') || name.endsWith('.avi');
      const isVec = name.endsWith('.svg') || name.endsWith('.ai') || name.endsWith('.eps') || name.endsWith('.psd') || name.endsWith('.cdr') || type === 'image/svg+xml';

      let previewUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
      if (isImg || name.endsWith('.svg')) {
        previewUrl = URL.createObjectURL(file);
      } else if (isVid) {
        previewUrl = URL.createObjectURL(file);
      }

      let inferredMediaType: 'photo' | 'vector' | 'video' | 'illustration' = 'photo';
      if (isVid) {
        inferredMediaType = 'video';
      } else if (isVec) {
        inferredMediaType = 'vector';
      }

      return {
        id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || (isVid ? 'video/mp4' : isVec ? 'image/svg+xml' : 'image/jpeg'),
        previewUrl,
        uploadTimestamp: Date.now(),
        status: 'queued',
        title: '',
        description: '',
        keywords: [],
        seoScore: 0,
        keywordQualityScore: 0,
        commercialScore: 0,
        estimatedRank: 'Standard',
        platformId: settings.platformId,
        mediaType: settings.mediaType === 'auto_detect' ? inferredMediaType : settings.mediaType,
      };
    });

    setQueue((prev) => [...prev, ...newItems]);
  };

  // Add sample asset
  const handleAddSample = (sample: typeof SAMPLE_ASSETS[0]) => {
    const newItem: StockMetadataResult = {
      id: `sample-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      fileName: sample.name,
      fileSize: sample.fileSize,
      fileType: sample.fileType,
      previewUrl: sample.previewUrl,
      uploadTimestamp: Date.now(),
      status: 'queued',
      title: '',
      description: '',
      keywords: [],
      seoScore: 0,
      keywordQualityScore: 0,
      commercialScore: 0,
      estimatedRank: 'Standard',
      platformId: settings.platformId,
      mediaType: sample.mediaType as any,
    };

    setQueue((prev) => [...prev, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateItem = (id: string, updated: Partial<StockMetadataResult>) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
    );
  };

  const convertItemToBase64 = async (item: StockMetadataResult): Promise<string | undefined> => {
    if (item.file) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(item.file!);
      });
    }
    if (item.previewUrl) {
      if (item.previewUrl.startsWith('data:image')) {
        return item.previewUrl;
      }
      if (item.previewUrl.startsWith('blob:') || item.previewUrl.startsWith('http')) {
        try {
          const res = await fetch(item.previewUrl);
          const blob = await res.blob();
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => resolve(undefined);
            reader.readAsDataURL(blob);
          });
        } catch (e) {
          console.warn('Could not convert previewUrl to base64', e);
        }
      }
    }
    return undefined;
  };

  // Process items in parallel batch with worker concurrency and key failover
  const processItemsBatch = async (
    itemsToProcess: StockMetadataResult[],
    targetMode?: 'metadata' | 'prompts'
  ) => {
    const batchMode = targetMode || settings.generatorMode || 'metadata';
    const completedIds: string[] = [];
    const deferredIds: string[] = [];
    const failedIds: string[] = [];

    const CONCURRENCY = 2;
    let index = 0;

    const worker = async () => {
      while (index < itemsToProcess.length) {
        const item = itemsToProcess[index++];
        if (!item) break;

        const itemMode = item.mode || batchMode;

        setQueue((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, status: 'analyzing', mode: itemMode, errorMessage: undefined }
              : i
          )
        );

        try {
          const storedKeys = getStoredApiKeys();

          // Storm prevention check: If all active keys for provider are currently cooling down, stop sending requests immediately
          const activeProviderKeys = storedKeys.filter(
            (k) => k.provider === settings.aiProvider && k.isActive && k.apiKey && k.apiKey.trim().length > 0 && k.status !== 'Invalid'
          );
          const availableKeys = activeProviderKeys.filter(
            (k) => !k.cooldownUntil || k.cooldownUntil <= Date.now()
          );

          if (activeProviderKeys.length > 0 && availableKeys.length === 0) {
            const minCooldownUntil = Math.min(
              ...activeProviderKeys.map((k) => k.cooldownUntil || (Date.now() + 30000))
            );

            // Defer current item and all remaining unprocessed items
            const remainingItems = itemsToProcess.slice(index - 1);
            remainingItems.forEach((rem) => {
              if (!deferredIds.includes(rem.id)) deferredIds.push(rem.id);
            });

            setQueue((prev) =>
              prev.map((i) =>
                remainingItems.some((rem) => rem.id === i.id)
                  ? {
                      ...i,
                      status: 'deferred',
                      errorMessage: 'Waiting for API quota (will retry automatically)',
                    }
                  : i
              )
            );

            setDeferredCooldownUntil((prev) => (prev && prev > Date.now() ? prev : minCooldownUntil));
            break; // Stop worker loop immediately
          }

          const base64Data = await convertItemToBase64(item);

          let response: Response;

          if (itemMode === 'prompts') {
            // PROMPT PIPELINE: Route to dedicated /api/generate-prompt endpoint
            console.log(`[Batch Worker] Processing item in PROMPT mode: ${item.fileName}`);
            response = await fetch('/api/generate-prompt', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fileName: item.fileName,
                fileType: item.fileType,
                imageBase64: base64Data,
                imageUrl: item.previewUrl,
                promptMinLength: settings.promptMinLength || 200,
                promptMaxLength: settings.promptMaxLength || 600,
                whiteBackgroundImage: settings.whiteBackgroundImage ?? false,
                cameraParameters: settings.cameraParameters ?? true,
                prefix: settings.promptPrefixText || settings.prefix || '',
                suffix: settings.promptSuffixText || settings.suffix || '',
                negativePromptWords: settings.promptNegativeWordsText || '',
                customPrompt: settings.customPromptInstruction || settings.customPrompt || '',
                mediaTypeHint: settings.mediaTypeHint || 'auto_detect',
                model: settings.modelName || 'gemini-2.5-flash',
                aiProvider: settings.aiProvider,
                userApiKeys: storedKeys,
              }),
            });
          } else {
            // METADATA PIPELINE: Route to standard /api/generate-metadata endpoint
            console.log(`[Batch Worker] Processing item in METADATA mode: ${item.fileName}`);
            response = await fetch('/api/generate-metadata', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fileName: item.fileName,
                fileType: item.fileType,
                imageBase64: base64Data,
                imageUrl: item.previewUrl,
                platformId: settings.platformId,
                mediaType: settings.mediaType,
                model: settings.modelName || 'gemini-2.5-flash',
                titleMinLength: settings.titleMinLength || 30,
                titleMaxLength: settings.titleMaxLength || settings.titleLength,
                titleLength: settings.titleMaxLength || settings.titleLength,
                descriptionMinLength: settings.descriptionMinLength || 50,
                descriptionMaxLength: settings.descriptionMaxLength || settings.descriptionLength,
                descriptionLength: settings.descriptionMaxLength || settings.descriptionLength,
                keywordMinCount: settings.keywordMinCount || 20,
                keywordMaxCount: settings.keywordMaxCount || settings.keywordCount,
                keywordCount: settings.keywordMaxCount || settings.keywordCount,
                singleWordKeywords: settings.singleWordKeywords,
                prefix: settings.enablePrefixSuffix ? settings.prefix : '',
                suffix: settings.enablePrefixSuffix ? settings.suffix : '',
                negativeKeywords: settings.enableNegativeKeywords ? settings.negativeKeywords : '',
                negativeTitleWords: settings.negativeTitleWords,
                promptTemplate: settings.enableCustomPrompt ? settings.customPrompt : '',
                aiProvider: settings.aiProvider,
                userApiKeys: storedKeys,
              }),
            });
          }

          const result = await response.json().catch(() => null);

          if (result && Array.isArray(result.cooldownKeyIds)) {
            result.cooldownKeyIds.forEach((id: string) =>
              markKeyCooldown(id, 30000, undefined, result.cooldownUntil)
            );
          }
          if (result && result.cooldownUntil) {
            setDeferredCooldownUntil((prev) => (prev && prev > Date.now() ? prev : result.cooldownUntil));
          }
          if (result && result.usedKeyId) {
            markKeySuccess(result.usedKeyId);
            setLastUsedKeyId(result.usedKeyId);
          }

          const isQuotaErr = response.status === 429 ||
            result?.isQuotaExhausted ||
            (result?.error && /429|quota|RESOURCE_EXHAUSTED|rate limit|too many requests/i.test(result.error));

          if (result && result.success && result.data) {
            const d = result.data;
            completedIds.push(item.id);

            setQueue((prev) =>
              prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      status: 'completed',
                      mode: itemMode,
                      prompt: d.prompt || (itemMode === 'prompts' ? d.description : undefined),
                      negativePrompt: d.negativePrompt,
                      title: d.title || (itemMode === 'prompts' ? item.fileName.replace(/\.[^/.]+$/, '') : 'Stock Asset Title'),
                      description: d.description || (itemMode === 'prompts' ? d.prompt : 'Stock media description'),
                      keywords: d.keywords || ['stock', 'commercial'],
                      seoScore: d.seoScore || 90,
                      keywordQualityScore: d.keywordQualityScore || 88,
                      commercialScore: d.commercialScore || 92,
                      estimatedRank: d.estimatedRank || 'Top 5%',
                      visionData: d.visionData,
                      errorMessage: undefined,
                    }
                  : i
              )
            );
          } else if (isQuotaErr) {
            deferredIds.push(item.id);
            setQueue((prev) =>
              prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      status: 'deferred',
                      errorMessage: 'Waiting for API quota (will retry automatically)',
                    }
                  : i
              )
            );
          } else {
            failedIds.push(item.id);
            const errorMsg = result?.error || (itemMode === 'prompts' ? 'Prompt generation failed.' : 'Metadata generation failed.');
            setQueue((prev) =>
              prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      status: 'failed',
                      errorMessage: errorMsg,
                    }
                  : i
              )
            );
          }
        } catch (err: any) {
          const errStr = err?.message || String(err);
          const isQuotaErr = /429|quota|RESOURCE_EXHAUSTED|rate limit/i.test(errStr);
          if (isQuotaErr) {
            deferredIds.push(item.id);
            setQueue((prev) =>
              prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      status: 'deferred',
                      errorMessage: 'Waiting for API quota (will retry automatically)',
                    }
                  : i
              )
            );
          } else {
            failedIds.push(item.id);
            setQueue((prev) =>
              prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      status: 'failed',
                      errorMessage: errStr || (itemMode === 'prompts' ? 'Prompt generation request failed.' : 'Metadata generation request failed.'),
                    }
                  : i
              )
            );
          }
        }
      }
    };

    const workers = Array.from({ length: CONCURRENCY }, () => worker());
    await Promise.all(workers);

    return { completedIds, deferredIds, failedIds };
  };

  // Generate metadata or prompt batch via server API
  const handleGenerateBatch = async () => {
    const batchMode = settings.generatorMode || 'metadata';
    const queuedItems = queue.filter((i) => i.status === 'queued' || i.status === 'failed' || i.status === 'deferred');
    if (queuedItems.length === 0) {
      setLastUsedKeyId(null);
      return;
    }

    // Check if user has saved an active API key for selected provider
    const storedKeys = getStoredApiKeys();
    const activeKeysForProvider = storedKeys.filter(
      (k) => k.provider === settings.aiProvider && k.isActive && k.apiKey && k.apiKey.trim().length > 0 && k.status !== 'Invalid'
    );

    if (activeKeysForProvider.length === 0) {
      setShowApiKeyMissingModal(true);
      setIsGenerating(false);
      setLastUsedKeyId(null);
      return;
    }

    // RETRY PRE-FLIGHT CHECK: Select only enabled/active keys whose cooldownUntil is absent or <= Date.now()
    const availableKeys = activeKeysForProvider.filter(
      (k) => !k.cooldownUntil || k.cooldownUntil <= Date.now()
    );

    if (availableKeys.length === 0) {
      // All active candidate keys for provider are still cooling down!
      const minCooldown = Math.min(
        ...activeKeysForProvider.filter((k) => k.cooldownUntil && k.cooldownUntil > Date.now()).map((k) => k.cooldownUntil!)
      );
      if (isFinite(minCooldown)) {
        setDeferredCooldownUntil((prev) => (prev && prev > Date.now() ? prev : minCooldown));
      } else {
        setDeferredCooldownUntil((prev) => (prev && prev > Date.now() ? prev : Date.now() + 30000));
      }
      setIsGenerating(false);
      setLastUsedKeyId(null);
      return;
    }

    // Healthy key exists! Clear deferred countdown before starting retry
    setDeferredCooldownUntil(null);
    setIsGenerating(true);

    // Reset status of deferred/failed items in queue and assign the locked batchMode
    setQueue((prev) =>
      prev.map((item) =>
        item.status === 'deferred' || item.status === 'failed' || item.status === 'queued'
          ? { ...item, status: 'queued', mode: batchMode, errorMessage: undefined }
          : item
      )
    );

    try {
      const itemsToRun = queuedItems.map(item => ({ ...item, mode: batchMode }));
      const { deferredIds } = await processItemsBatch(itemsToRun, batchMode);

      if (deferredIds.length > 0) {
        const latestKeys = getStoredApiKeys();
        const latestActiveKeys = latestKeys.filter(
          (k) => k.provider === settings.aiProvider && k.isActive && k.apiKey && k.apiKey.trim().length > 0 && k.status !== 'Invalid'
        );
        const minCooldown = Math.min(
          ...latestActiveKeys.filter((k) => k.cooldownUntil && k.cooldownUntil > Date.now()).map((k) => k.cooldownUntil!)
        );
        if (isFinite(minCooldown)) {
          setDeferredCooldownUntil((prev) => (prev && prev > Date.now() ? prev : minCooldown));
        }
      } else {
        setDeferredCooldownUntil(null);
      }
    } finally {
      setIsGenerating(false);
      setLastUsedKeyId(null);
    }

    // Record batch history if completed items exist
    setQueue((latestQueue) => {
      const completedItems = latestQueue.filter((i) => i.status === 'completed');
      if (completedItems.length > 0) {
        onSaveHistory?.({
          id: `batch-${Date.now()}`,
          batchName: `${batchMode === 'prompts' ? 'Prompt Batch' : 'Metadata Batch'} (${completedItems.length} items)`,
          date: new Date().toLocaleString(),
          totalItems: completedItems.length,
          completedItems: completedItems.length,
          platform: settings.platformId,
          aiProvider: settings.aiProvider,
          mediaType: settings.mediaType,
          status: 'Completed',
          avgSeoScore: Math.round(
            completedItems.reduce((acc, i) => acc + i.seoScore, 0) / completedItems.length
          ),
          results: completedItems,
        });
      }
      return latestQueue;
    });
  };

  // Regenerate single item respecting its mode
  const handleRegenerateSingleItem = async (id: string) => {
    const item = queue.find((i) => i.id === id);
    if (!item) return;
    const itemMode = item.mode || settings.generatorMode || 'metadata';
    setQueue((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'queued', mode: itemMode, errorMessage: undefined } : i))
    );
    setIsGenerating(true);
    try {
      const updatedItem = { ...item, status: 'queued' as const, mode: itemMode };
      await processItemsBatch([updatedItem], itemMode);
    } finally {
      setIsGenerating(false);
    }
  };

  // AI 1-Click Improve single item
  const handleAiImprove = async (id: string, action: string) => {
    const item = queue.find((i) => i.id === id);
    if (!item) return;

    try {
      const storedKeys = getStoredApiKeys();
      const itemMode = item.mode || settings.generatorMode || 'metadata';
      const response = await fetch('/api/ai-improve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          description: item.description,
          keywords: item.keywords,
          prompt: item.prompt,
          negativePrompt: item.negativePrompt,
          mode: itemMode,
          action,
          platformId: settings.platformId,
          userApiKeys: storedKeys,
        }),
      });

      const res = await response.json();
      if (res.success && res.data) {
        handleUpdateItem(id, {
          title: res.data.title || item.title,
          description: res.data.description || item.description,
          keywords: res.data.keywords || item.keywords,
          prompt: res.data.prompt || item.prompt,
          negativePrompt: res.data.negativePrompt || item.negativePrompt,
          seoScore: Math.min(100, item.seoScore + 5),
        });
      }
    } catch (e) {
      console.error('AI improve error:', e);
    }
  };

  // Apply Bulk Edit across all items in batch
  const handleApplyBulkEdit = (options: {
    prefix?: string;
    suffix?: string;
    capitalizeTitle?: boolean;
    addKeywords?: string;
    removeKeywords?: string;
  }) => {
    setQueue((prev) =>
      prev.map((item) => {
        let newTitle = item.title;
        if (options.prefix) newTitle = `${options.prefix} ${newTitle}`.trim();
        if (options.suffix) newTitle = `${newTitle} ${options.suffix}`.trim();
        if (options.capitalizeTitle) {
          newTitle = newTitle.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
        }

        let newKeywords = [...item.keywords];
        if (options.addKeywords) {
          const added = options.addKeywords.split(',').map((k) => k.trim()).filter(Boolean);
          newKeywords = Array.from(new Set([...newKeywords, ...added]));
        }
        if (options.removeKeywords) {
          const removed = options.removeKeywords.split(',').map((k) => k.trim().toLowerCase());
          newKeywords = newKeywords.filter((k) => !removed.includes(k.toLowerCase()));
        }

        return { ...item, title: newTitle, keywords: newKeywords };
      })
    );
  };

  const completedResults = queue.filter((i) => i.status === 'completed');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control Panel Column (3 Cols) */}
      <div className="lg:col-span-3 space-y-4">
        <ControlPanel
          settings={settings}
          prompts={prompts}
          onUpdateSettings={onUpdateSettings}
          onSavePreset={() => {}}
          onOpenApiKeyManager={() => setIsApiKeyManagerModalOpen(true)}
        />
      </div>

      {/* Right Main Results & Queue Workspace Column (9 Cols) */}
      <div className="lg:col-span-9 space-y-6">
        {/* Top Upload Dropzone */}
        <UploadSection
          queue={queue}
          isGenerating={isGenerating}
          deferredCountdown={remainingDeferredSeconds}
          generatorMode={settings.generatorMode || 'metadata'}
          onAddFiles={handleAddFiles}
          onRemoveItem={handleRemoveItem}
          onRetryItem={() => {}}
          onGenerateBatch={handleGenerateBatch}
          onClearQueue={() => setQueue([])}
        />

        {/* Results Toolbar */}
        {completedResults.length > 0 && (
          <div className="flex items-center justify-between p-4 bg-[#18181b] border border-[#27272a] rounded-xl shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-zinc-100">
                Generated Results ({completedResults.length})
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                Avg SEO: {Math.round(completedResults.reduce((acc, i) => acc + i.seoScore, 0) / completedResults.length)}/100
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBulkEdit(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#09090b] hover:bg-zinc-800 text-xs font-medium text-zinc-200 border border-[#27272a] transition"
              >
                <Sliders className="w-3.5 h-3.5 inline mr-1 text-blue-400" />
                Bulk Edit
              </button>

              <button
                onClick={() => setShowExport(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-md transition"
              >
                <Download className="w-4 h-4" />
                Export CSV / Excel
              </button>
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="space-y-4">
          {completedResults.map((item) => (
            <ResultCard
              key={item.id}
              item={item}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
              onRegenerateItem={() => handleRegenerateSingleItem(item.id)}
              onInspectVision={(item) => setSelectedVisionItem(item)}
              onAiImprove={handleAiImprove}
            />
          ))}
        </div>
      </div>

      {/* Modals */}
      <BulkEditModal
        isOpen={showBulkEdit}
        onClose={() => setShowBulkEdit(false)}
        onApplyBulkEdit={handleApplyBulkEdit}
      />

      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        results={completedResults}
        defaultPlatformId={settings.platformId}
      />

      <VisionDetailModal
        item={selectedVisionItem}
        onClose={() => setSelectedVisionItem(null)}
      />

      <ApiKeyMissingModal
        isOpen={showApiKeyMissingModal}
        provider={settings.aiProvider}
        onClose={() => setShowApiKeyMissingModal(false)}
        onGoToApiKeys={() => setIsApiKeyManagerModalOpen(true)}
      />

      <ApiKeyManagerModal
        isOpen={isApiKeyManagerModalOpen}
        onClose={() => setIsApiKeyManagerModalOpen(false)}
        currentProvider={settings.aiProvider}
        onSelectProvider={(prov) => onUpdateSettings({ aiProvider: prov })}
        currentModel={settings.modelName}
        onSelectModel={(model) => onUpdateSettings({ modelName: model })}
        isGenerating={isGenerating}
        generationProgress={{
          completed: queue.filter((i) => i.status === 'completed').length,
          total: queue.length,
        }}
        deferredCount={queue.filter((i) => i.status === 'deferred').length}
        deferredCountdown={remainingDeferredSeconds}
        onOpenAuthModal={onOpenAuthModal}
      />
    </div>
  );
};
