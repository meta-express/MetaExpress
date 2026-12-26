import React, { useState } from 'react';
import { 
  Sparkles, 
  Copy, 
  Check, 
  Trash2, 
  RefreshCw, 
  Edit3, 
  Tag as TagIcon, 
  Plus, 
  X, 
  Eye, 
  Wand2, 
  ChevronDown, 
  BarChart2, 
  ShieldCheck,
  Zap,
  Globe
} from 'lucide-react';
import { StockMetadataResult } from '../../types';
import { PLATFORMS } from '../../data/platforms';

interface ResultCardProps {
  item: StockMetadataResult;
  onUpdateItem: (id: string, updated: Partial<StockMetadataResult>) => void;
  onRemoveItem: (id: string) => void;
  onRegenerateItem: (id: string) => void;
  onInspectVision: (item: StockMetadataResult) => void;
  onAiImprove: (id: string, action: string) => void;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  item,
  onUpdateItem,
  onRemoveItem,
  onRegenerateItem,
  onInspectVision,
  onAiImprove,
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [showImproveMenu, setShowImproveMenu] = useState(false);
  const [isImproving, setIsImproving] = useState(false);

  const platformInfo = PLATFORMS[item.platformId] || PLATFORMS.adobe;

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleAddTag = () => {
    if (newKeywordInput.trim()) {
      const newTags = newKeywordInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t && !item.keywords.includes(t));

      if (newTags.length > 0) {
        onUpdateItem(item.id, {
          keywords: [...item.keywords, ...newTags],
        });
      }
      setNewKeywordInput('');
      setShowTagInput(false);
    }
  };

  const handleRemoveTag = (index: number) => {
    const updated = item.keywords.filter((_, i) => i !== index);
    onUpdateItem(item.id, { keywords: updated });
  };

  const triggerImprove = async (action: string) => {
    setIsImproving(true);
    setShowImproveMenu(false);
    await onAiImprove(item.id, action);
    setIsImproving(false);
  };

  const isPromptMode = item.mode === 'prompts' || Boolean(item.prompt);

  return (
    <div className="bg-[#18181b] border border-[#27272a] hover:border-zinc-700/80 rounded-xl p-5 space-y-4 shadow-sm transition relative group">
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-4 border-b border-[#27272a] pb-3">
        <div className="flex items-center gap-3">
          <img
            src={item.previewUrl}
            alt={item.fileName}
            className="w-14 h-14 rounded-xl object-cover border border-[#27272a] shadow-sm shrink-0"
          />
          <div>
            <div className="text-xs font-semibold text-zinc-100 flex items-center gap-2">
              <span className="truncate max-w-xs">{item.fileName}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#09090b] text-zinc-300 border border-[#27272a] font-mono text-[10px] uppercase">
                {item.mediaType}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400 font-mono">
              {isPromptMode ? (
                <span className="flex items-center gap-1 text-[#66F4FF] font-semibold">
                  <Sparkles className="w-3 h-3 text-[#66F4FF]" />
                  AI Image-to-Prompt
                </span>
              ) : (
                <span className="flex items-center gap-1 text-blue-400">
                  <Globe className="w-3 h-3" />
                  {platformInfo.name} Format
                </span>
              )}
              <span>•</span>
              <span>{(item.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
            </div>
          </div>
        </div>

        {/* Scores & Quick Actions */}
        <div className="flex items-center gap-3">
          {/* SEO / Quality Score Gauge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#09090b] border border-[#27272a]">
            <BarChart2 className="w-4 h-4 text-emerald-400" />
            <div className="text-right">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">
                {isPromptMode ? 'Quality' : 'SEO Score'}
              </div>
              <div className="text-xs font-bold text-emerald-400 font-mono">{item.seoScore}/100</div>
            </div>
          </div>

          {/* AI Vision Inspection Button */}
          {item.visionData && (
            <button
              onClick={() => onInspectVision(item)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 text-blue-400 text-xs font-medium transition"
              title="Deep AI Vision Details"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vision AI</span>
            </button>
          )}

          {/* Delete Action */}
          <button
            onClick={() => onRemoveItem(item.id)}
            className="p-1.5 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition"
            title="Delete Item"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Prompts Mode: Dedicated Generated Prompt Box ONLY */}
      {isPromptMode ? (
        <div className="space-y-2 p-4 rounded-xl bg-[#09090b] border border-[#66F4FF]/30 shadow-inner">
          <div className="flex items-center justify-between text-sm font-medium">
            <span className="text-[#66F4FF] flex items-center gap-1.5 font-bold">
              <Sparkles className="w-4 h-4 text-[#66F4FF]" />
              Generated AI Visual Prompt
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 font-mono">
                {(item.prompt || item.description || '').length} chars
              </span>
              <button
                onClick={() => handleCopy(`/imagine prompt: ${item.prompt || item.description}${item.negativePrompt ? ` --no ${item.negativePrompt}` : ''}`, 'midjourney')}
                className="text-xs text-zinc-300 hover:text-white px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center gap-1.5 font-mono transition"
                title="Copy as Midjourney /imagine command"
              >
                {copiedType === 'midjourney' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedType === 'midjourney' ? 'Copied MJ' : '/imagine'}
              </button>
              <button
                onClick={() => handleCopy(item.prompt || item.description, 'prompt')}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#66F4FF]/10 border border-[#66F4FF]/30 text-[#66F4FF] hover:bg-[#66F4FF]/20 flex items-center gap-1.5 font-semibold transition"
              >
                {copiedType === 'prompt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedType === 'prompt' ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={item.prompt || item.description}
            onChange={(e) => onUpdateItem(item.id, { prompt: e.target.value, description: e.target.value })}
            placeholder="Generated visual prompt..."
            className="w-full p-3.5 rounded-xl bg-[#121215] border border-zinc-700/80 focus:border-[#66F4FF] text-sm text-zinc-100 font-sans outline-none resize-none transition leading-relaxed"
          />

          {item.negativePrompt && (
            <div className="mt-2 pt-2.5 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400 font-mono">
              <span className="truncate max-w-lg">
                <strong className="text-rose-400 font-semibold">Negative:</strong> {item.negativePrompt}
              </span>
              <button
                onClick={() => handleCopy(item.negativePrompt || '', 'negative')}
                className="text-zinc-400 hover:text-zinc-200 flex items-center gap-1 shrink-0 ml-2 px-2 py-0.5 rounded bg-zinc-800/60 border border-zinc-700/60"
              >
                {copiedType === 'negative' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                Copy Neg
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Metadata Mode: Title, Description, and Keywords */
        <>
          {/* Editable Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-slate-700 dark:text-zinc-300 flex items-center gap-1.5 font-semibold">
                <Edit3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Stock Title / Caption
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-zinc-500 font-mono">
                  {item.title?.length ?? 0} chars
                </span>
                <button
                  onClick={() => handleCopy(item.title, 'title')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 font-medium"
                >
                  {copiedType === 'title' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedType === 'title' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <input
              type="text"
              value={item.title}
              onChange={(e) => onUpdateItem(item.id, { title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#09090b] border border-slate-300 dark:border-[#27272a] focus:border-blue-500 text-sm text-slate-900 dark:text-white font-medium outline-none transition"
            />
          </div>

          {/* Editable Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-slate-700 dark:text-zinc-300 font-semibold">Detailed Description</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-zinc-500 font-mono">
                  {item.description?.length ?? 0} chars
                </span>
                <button
                  onClick={() => handleCopy(item.description, 'description')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 font-medium"
                >
                  {copiedType === 'description' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedType === 'description' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <textarea
              rows={2}
              value={item.description}
              onChange={(e) => onUpdateItem(item.id, { description: e.target.value })}
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#09090b] border border-slate-300 dark:border-[#27272a] focus:border-blue-500 text-sm text-slate-900 dark:text-zinc-200 outline-none resize-none transition"
            />
          </div>

          {/* Editable Keywords List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-slate-700 dark:text-zinc-300 flex items-center gap-1.5 font-semibold">
                <TagIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Keywords ({item.keywords.length} tags)
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowTagInput(!showTagInput)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Tag
                </button>

                <button
                  onClick={() => handleCopy(item.keywords.join(', '), 'keywords')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 font-medium"
                >
                  {copiedType === 'keywords' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedType === 'keywords' ? 'Copied CSV' : 'Copy CSV'}
                </button>
              </div>
            </div>

            {/* Add Tag Input */}
            {showTagInput && (
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#09090b] p-2 rounded-xl border border-blue-500/50">
                <input
                  type="text"
                  placeholder="Type comma-separated tags and press Enter..."
                  value={newKeywordInput}
                  onChange={(e) => setNewKeywordInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white outline-none px-2"
                  autoFocus
                />
                <button
                  onClick={handleAddTag}
                  className="px-3 py-1 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-500 transition"
                >
                  Add
                </button>
              </div>
            )}

            {/* Keywords Pill Cloud */}
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 bg-slate-100 dark:bg-[#09090b] rounded-xl border border-slate-300 dark:border-[#27272a]">
              {item.keywords.map((tag, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono border transition group/tag ${
                    idx < 5
                      ? 'bg-blue-100 text-blue-900 border-blue-300 font-semibold dark:bg-blue-600/20 dark:text-blue-200 dark:border-blue-500/40'
                      : 'bg-white text-slate-800 border-slate-300 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700/60 hover:border-slate-400 dark:hover:border-zinc-600'
                  }`}
                >
                  {idx < 5 && <span className="text-[10px] text-amber-500 dark:text-amber-400">★</span>}
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(idx)}
                    className="text-slate-400 hover:text-rose-600 dark:text-zinc-500 dark:hover:text-rose-400 transition ml-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Bottom Action Toolbar */}
      <div className="flex items-center justify-between pt-3 border-t border-[#27272a]">
        <div className="flex items-center gap-2">
          {/* AI 1-Click Improve Menu */}
          <div className="relative">
            <button
              onClick={() => setShowImproveMenu(!showImproveMenu)}
              disabled={isImproving}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-semibold shadow transition ${
                isPromptMode
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 border border-cyan-400/30'
                  : 'bg-blue-600 hover:bg-blue-500 border border-blue-400/30'
              }`}
            >
              {isImproving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5 text-amber-300" />
              )}
              {isPromptMode ? 'AI Enhance Prompt' : 'AI 1-Click Improve'}
              <ChevronDown className="w-3 h-3" />
            </button>

            {showImproveMenu && (
              <div className="absolute bottom-full mb-2 left-0 w-64 bg-[#09090b] border border-[#27272a] rounded-xl shadow-2xl p-1.5 z-20 space-y-1">
                {isPromptMode ? (
                  <>
                    <button
                      onClick={() => triggerImprove('enhance_realism')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition flex items-center gap-2"
                    >
                      <span>✨</span> Enhance Photorealism & Lens Detail
                    </button>
                    <button
                      onClick={() => triggerImprove('expand_lighting_composition')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition flex items-center gap-2"
                    >
                      <span>🎬</span> Expand Cinematic Lighting & Mood
                    </button>
                    <button
                      onClick={() => triggerImprove('add_cinematic_details')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition flex items-center gap-2"
                    >
                      <span>🔍</span> Inject 8K Hyper-Detail Textures
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => triggerImprove('maximize_seo')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition"
                    >
                      ⚡ Maximize SEO & Commercial Score
                    </button>
                    <button
                      onClick={() => triggerImprove('expand_keywords')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition"
                    >
                      🏷️ Expand High-Demand Buyer Keywords
                    </button>
                    <button
                      onClick={() => triggerImprove('add_trending_tags')}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 rounded-lg transition"
                    >
                      🔥 Inject 2026 Microstock Trends
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => onRegenerateItem(item.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#09090b] hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-[#27272a] transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
            Regenerate
          </button>
        </div>

        <button
          onClick={() => {
            if (isPromptMode) {
              const fullPromptText = item.negativePrompt
                ? `PROMPT:\n${item.prompt || item.description}\n\nNEGATIVE PROMPT:\n${item.negativePrompt}`
                : (item.prompt || item.description);
              handleCopy(fullPromptText, 'all');
            } else {
              handleCopy(
                `TITLE:\n${item.title}\n\nDESCRIPTION:\n${item.description}\n\nKEYWORDS:\n${item.keywords.join(
                  ', '
                )}`,
                'all'
              );
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#09090b] hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-[#27272a] transition"
        >
          {copiedType === 'all' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedType === 'all'
            ? 'Copied'
            : isPromptMode
            ? 'Copy Prompt'
            : 'Copy All Text'}
        </button>
      </div>
    </div>
  );
};
