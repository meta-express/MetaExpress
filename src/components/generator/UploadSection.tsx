import React, { useRef, useState } from 'react';
import { 
  Upload, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  ImageIcon,
  Layers,
  Film,
  X,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { StockMetadataResult } from '../../types';

interface UploadSectionProps {
  queue: StockMetadataResult[];
  isGenerating: boolean;
  deferredCountdown?: number;
  generatorMode?: 'metadata' | 'prompts';
  onAddFiles: (files: File[]) => void;
  onRemoveItem: (id: string) => void;
  onRetryItem?: (id: string) => void;
  onGenerateBatch: () => void;
  onClearQueue: () => void;
}

export type AssetCategory = 'image' | 'vector' | 'video' | 'unknown';

export const getFileCategory = (file: File | { fileName: string; fileType: string }): AssetCategory => {
  const name = ('name' in file ? file.name : file.fileName).toLowerCase();
  const type = ('type' in file ? file.type : file.fileType).toLowerCase();

  // Vector formats
  if (
    name.endsWith('.svg') ||
    name.endsWith('.ai') ||
    name.endsWith('.eps') ||
    name.endsWith('.psd') ||
    name.endsWith('.cdr') ||
    type === 'image/svg+xml'
  ) {
    return 'vector';
  }

  // Video formats
  if (
    type.startsWith('video/') ||
    name.endsWith('.mp4') ||
    name.endsWith('.mov') ||
    name.endsWith('.webm') ||
    name.endsWith('.mkv') ||
    name.endsWith('.avi') ||
    name.endsWith('.m4v')
  ) {
    return 'video';
  }

  // Image formats
  if (
    type.startsWith('image/') ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.png') ||
    name.endsWith('.webp') ||
    name.endsWith('.gif') ||
    name.endsWith('.bmp') ||
    name.endsWith('.tiff')
  ) {
    return 'image';
  }

  return 'unknown';
};

export const UploadSection: React.FC<UploadSectionProps> = ({
  queue,
  isGenerating,
  deferredCountdown,
  generatorMode = 'metadata',
  onAddFiles,
  onRemoveItem,
  onGenerateBatch,
  onClearQueue,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeModeRef = useRef<'all' | 'image' | 'vector' | 'video'>('all');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const isPromptsMode = generatorMode === 'prompts';

  const validateAndAddFiles = (files: File[], mode: 'all' | 'image' | 'vector' | 'video') => {
    setErrorMessage(null);

    if (!files || files.length === 0) return;

    // 1. If triggered via a specific button, enforce that button's format
    if (mode !== 'all') {
      const mismatchedFiles = files.filter(f => getFileCategory(f) !== mode);
      if (mismatchedFiles.length > 0) {
        const modeLabel = mode === 'image' ? 'Image' : mode === 'vector' ? 'Vector' : 'Video';
        setErrorMessage(
          `Only ${modeLabel} files are allowed when clicking the ${modeLabel} button.`
        );
        return;
      }
    }

    // 2. Disallow mixing multiple file formats in a single batch
    const categoriesInBatch = Array.from(new Set(files.map(getFileCategory)));
    if (categoriesInBatch.includes('unknown')) {
      setErrorMessage(
        'Unsupported file format detected. Please select valid Image, Vector, or Video files.'
      );
      return;
    }

    if (categoriesInBatch.length > 1) {
      setErrorMessage(
        'Ek sathe ekadhik file format (e.g. Image and Video) upload kora jabe na. Onugraho kore shudhu ek type er file upload korun.'
      );
      return;
    }

    // 3. Disallow mixing with existing items of a different format in the queue
    if (queue.length > 0) {
      const existingCategories = Array.from(new Set(queue.map(getFileCategory))) as AssetCategory[];
      const queueCategory: AssetCategory = existingCategories[0] || 'unknown';
      const newCategory: AssetCategory = categoriesInBatch[0] || 'unknown';

      if (queueCategory !== 'unknown' && newCategory !== 'unknown' && queueCategory !== newCategory) {
        const labelMap: Record<AssetCategory, string> = { image: 'Image', vector: 'Vector', video: 'Video', unknown: 'Asset' };
        setErrorMessage(
          `Queue te ALREADY ${labelMap[queueCategory]} file ache. Ek batch e ekadhik format mix kora jabe na. Onno format upload korte age Queue Clear korun.`
        );
        return;
      }
    }

    // Validation successful!
    onAddFiles(files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileList = Array.from(e.target.files) as File[];
      validateAndAddFiles(fileList, activeModeRef.current);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const fileList = Array.from(e.dataTransfer.files) as File[];
      validateAndAddFiles(fileList, 'all');
    }
  };

  const openPicker = (e: React.MouseEvent, mode: 'all' | 'image' | 'vector' | 'video') => {
    e.stopPropagation();
    activeModeRef.current = mode;

    if (fileInputRef.current) {
      if (mode === 'image') {
        fileInputRef.current.accept = 'image/jpeg,image/png,image/webp,image/jpg,.jpg,.jpeg,.png,.webp,.gif,.bmp';
      } else if (mode === 'vector') {
        fileInputRef.current.accept = '.ai,.eps,.psd,.svg,.cdr,image/svg+xml';
      } else if (mode === 'video') {
        fileInputRef.current.accept = 'video/*,.mp4,.mov,.webm,.mkv,.avi,.m4v';
      } else {
        fileInputRef.current.accept = 'image/*,video/*,.ai,.eps,.psd,.svg,.cdr';
      }
      fileInputRef.current.click();
    }
  };

  const completedCount = queue.filter(i => i.status === 'completed').length;
  const queuedCount = queue.filter(i => i.status === 'queued').length;
  const analyzingCount = queue.filter(i => i.status === 'analyzing').length;
  const deferredCount = queue.filter(i => i.status === 'deferred').length;
  const failedCount = queue.filter(i => i.status === 'failed').length;
  const pendingActionCount = queuedCount + deferredCount + failedCount;

  return (
    <div className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-2xl p-6 space-y-5 shadow-sm transition-colors duration-200">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*,.ai,.eps,.psd,.svg,.cdr"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Error Alert Box */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start justify-between gap-3 text-rose-700 dark:text-rose-300 text-xs sm:text-sm animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-200 p-0.5 rounded-md hover:bg-rose-500/20 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Dropzone with Fluid Light & Dark Mode Animations */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={(e) => openPicker(e, 'all')}
        className={`border-2 border-dashed rounded-2xl py-20 px-8 text-center cursor-pointer transition-all duration-300 group relative overflow-hidden flex flex-col items-center justify-center min-h-[420px] ${
          isDraggingOver
            ? isPromptsMode
              ? 'border-cyan-500 dark:border-[#66F4FF] bg-cyan-500/10 dark:bg-[#66F4FF]/10 scale-[1.01] shadow-2xl shadow-cyan-500/15'
              : 'border-blue-600 dark:border-blue-400 bg-blue-500/10 dark:bg-blue-600/10 scale-[1.01] shadow-2xl shadow-blue-500/15'
            : isPromptsMode
            ? 'border-slate-300 dark:border-[#27272a] hover:border-cyan-500 dark:hover:border-[#66F4FF]/70 bg-slate-50/80 dark:bg-[#09090b] hover:bg-slate-100 dark:hover:bg-zinc-900/60 hover:shadow-lg hover:shadow-cyan-500/5'
            : 'border-slate-300 dark:border-[#27272a] hover:border-blue-500 dark:hover:border-blue-500/70 bg-slate-50/80 dark:bg-[#09090b] hover:bg-slate-100 dark:hover:bg-zinc-900/60 hover:shadow-lg hover:shadow-blue-500/5'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-4 max-w-lg mx-auto">
          {/* Animated Icon Container */}
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-300 ease-out p-4 shadow-xl ${
              isDraggingOver
                ? 'scale-105'
                : ''
            } ${
              isPromptsMode
                ? 'bg-[#66F4FF]/10 border border-[#66F4FF]/30 text-[#66F4FF] shadow-[#66F4FF]/10'
                : 'bg-blue-50 dark:bg-blue-600/10 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 shadow-blue-600/10'
            }`}
          >
            <Upload className="w-9 h-9" />
          </div>

          <div>
            <h3
              className={`text-lg sm:text-xl font-bold text-slate-800 dark:text-zinc-100 ${
                isPromptsMode
                  ? 'group-hover:text-[#66F4FF]'
                  : 'group-hover:text-blue-600 dark:group-hover:text-blue-400'
              } transition-colors duration-200 tracking-tight`}
            >
              Drag & Drop Stock Assets or{' '}
              <span
                className={`${
                  isPromptsMode
                    ? 'text-[#66F4FF] underline decoration-[#66F4FF]/50'
                    : 'text-blue-600 dark:text-blue-400 underline decoration-blue-500/50'
                } underline-offset-4 group-hover:opacity-90 font-bold`}
              >
                Browse
              </span>
            </h3>
          </div>

          {/* 3 Dedicated Filter Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={(e) => openPicker(e, 'image')}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md active:scale-95 transition-colors duration-200 cursor-pointer flex items-center gap-1.5 border ${
                isPromptsMode
                  ? 'bg-[#66F4FF] hover:bg-[#52e8f5] text-zinc-950 border-transparent shadow-[#66F4FF]/25 font-bold'
                  : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow-blue-600/25'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-white !text-white" color="#ffffff" stroke="#ffffff" style={{ color: '#ffffff', stroke: '#ffffff' }} />
              Image
            </button>
            <button
              type="button"
              onClick={(e) => openPicker(e, 'vector')}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md active:scale-95 transition-colors duration-200 cursor-pointer flex items-center gap-1.5 border ${
                isPromptsMode
                  ? 'bg-[#66F4FF] hover:bg-[#52e8f5] text-zinc-950 border-transparent shadow-[#66F4FF]/25 font-bold'
                  : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow-blue-600/25'
              }`}
            >
              <Layers className="w-4 h-4 text-white !text-white" color="#ffffff" stroke="#ffffff" style={{ color: '#ffffff', stroke: '#ffffff' }} />
              Vector
            </button>
            <button
              type="button"
              onClick={(e) => openPicker(e, 'video')}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md active:scale-95 transition-colors duration-200 cursor-pointer flex items-center gap-1.5 border ${
                isPromptsMode
                  ? 'bg-[#66F4FF] hover:bg-[#52e8f5] text-zinc-950 border-transparent shadow-[#66F4FF]/25 font-bold'
                  : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow-blue-600/25'
              }`}
            >
              <Film className="w-4 h-4 text-white !text-white" color="#ffffff" stroke="#ffffff" style={{ color: '#ffffff', stroke: '#ffffff' }} />
              Video
            </button>
          </div>
        </div>
      </div>

      {/* Batch Queue Bar */}
      {queue.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                Batch Queue ({queue.length} files)
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                  isPromptsMode
                    ? 'bg-cyan-500/10 text-cyan-600 dark:text-[#66F4FF] border border-cyan-500/20 dark:border-[#66F4FF]/20'
                    : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                }`}
              >
                {completedCount} Completed • {queuedCount} Ready {analyzingCount > 0 ? `• ${analyzingCount} Analyzing` : ''} {deferredCount > 0 ? `• ${deferredCount} Deferred` : ''} {failedCount > 0 ? `• ${failedCount} Failed` : ''}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={onClearQueue}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer shadow-sm"
              >
                <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                Clear
              </button>

              <button
                onClick={onGenerateBatch}
                disabled={isGenerating || pendingActionCount === 0}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xl hover:-translate-y-0.5 transition-all duration-200 border cursor-pointer ${
                  isGenerating || pendingActionCount === 0
                    ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed border-transparent opacity-60 shadow-none hover:translate-y-0'
                    : isPromptsMode
                    ? 'bg-cyan-600 hover:bg-cyan-500 dark:bg-[#66F4FF] dark:hover:bg-[#52e8f5] text-white dark:text-zinc-950 border-transparent active:scale-95 shadow-cyan-500/25'
                    : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent active:scale-95 shadow-blue-600/30'
                }`}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                    Analyzing Batch with Vision AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4.5 h-4.5" />
                    {isPromptsMode ? `Generate Prompts (${queuedCount})` : `Generate Metadata (${queuedCount})`}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quota Deferred Banner */}
          {deferredCount > 0 && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between text-xs text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500 shrink-0 animate-pulse" />
                <span>
                  <strong>Quota Deferred:</strong> {deferredCount} file{deferredCount > 1 ? 's' : ''} waiting for API quota reset. Retrying automatically in background... {deferredCountdown ? `(${deferredCountdown}s)` : ''}
                </span>
              </div>
              <button
                onClick={onGenerateBatch}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-800 dark:text-amber-200 font-medium transition cursor-pointer"
              >
                Retry Now
              </button>
            </div>
          )}

          {/* Failed Items Warning Banner */}
          {queue.some((i) => i.status === 'failed') && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-between text-xs text-rose-400">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  <strong>Generation Error:</strong> {queue.find((i) => i.status === 'failed' && i.errorMessage)?.errorMessage || 'Metadata generation failed for one or more files.'}
                </span>
              </div>
              <button
                onClick={onGenerateBatch}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-medium transition"
              >
                Retry Failed
              </button>
            </div>
          )}

          {/* Queue Thumbnails Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2 max-h-60 overflow-y-auto pr-1">
            {queue.map((item) => {
              const cat = getFileCategory(item);
              return (
                <div
                  key={item.id}
                  className="relative group rounded-xl bg-slate-50 dark:bg-[#09090b] border border-slate-200 dark:border-[#27272a] hover:border-blue-400 dark:hover:border-zinc-700/80 p-1 flex flex-col justify-between transition-all duration-200 shadow-sm"
                >
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-slate-200 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] flex items-center justify-center">
                    {cat === 'video' ? (
                      <video
                        src={item.previewUrl}
                        className="w-full h-full object-cover"
                        muted
                        loop
                        onMouseOver={(e) => (e.target as HTMLVideoElement).play()}
                        onMouseOut={(e) => (e.target as HTMLVideoElement).pause()}
                      />
                    ) : (
                      <img
                        src={item.previewUrl}
                        alt={item.fileName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Fallback for non-renderable vectors like PSD/AI
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}

                    {/* Centered Custom Analyzing Loader Overlay */}
                    {item.status === 'analyzing' && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-lg">
                        <div className="loader scale-[0.45] pointer-events-none" />
                      </div>
                    )}

                    {/* Format Badge Overlay */}
                    <div className="absolute bottom-1 left-1 bg-black/70 backdrop-blur-md px-1 py-0.2 rounded text-[7px] font-mono text-zinc-300 uppercase z-20">
                      {cat}
                    </div>

                    {/* Status Overlay Badge (for completed, deferred, or failed) */}
                    <div className="absolute top-1 right-1 z-20">
                      {item.status === 'completed' && (
                        <span className="p-0.5 rounded-full bg-emerald-500 text-zinc-950 shadow flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3" />
                        </span>
                      )}
                      {item.status === 'deferred' && (
                        <span className="p-0.5 rounded-full bg-amber-500 text-zinc-950 shadow flex items-center justify-center" title="Waiting for API quota retry">
                          <Clock className="w-3 h-3 animate-pulse" />
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="p-0.5 rounded-full bg-rose-500 text-white shadow flex items-center justify-center">
                          <AlertCircle className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-1 px-0.5">
                    <div className="text-[9px] font-medium text-slate-800 dark:text-zinc-300 truncate" title={item.fileName}>
                      {item.fileName}
                    </div>
                    <div className="text-[8px] text-slate-500 dark:text-zinc-500 font-mono">
                      {(item.fileSize / (1024 * 1024)).toFixed(1)} MB
                    </div>
                  </div>

                  {/* Hover Delete Action */}
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="absolute top-1 left-1 p-0.5 rounded-md bg-white/90 dark:bg-zinc-900/90 text-slate-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 opacity-0 group-hover:opacity-100 transition shadow-sm z-30"
                    title="Remove file"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

