import React from 'react';
import { X, Eye, Sparkles, Layers, ShieldCheck, Palette, Camera, Sun, Briefcase, Smile, MapPin } from 'lucide-react';
import { StockMetadataResult } from '../../types';

interface VisionDetailModalProps {
  item: StockMetadataResult | null;
  onClose: () => void;
}

export const VisionDetailModal: React.FC<VisionDetailModalProps> = ({ item, onClose }) => {
  if (!item || !item.visionData) return null;

  const v = item.visionData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#18181b] border border-[#27272a] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272a] bg-[#09090b]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                Vision AI Deep Analysis
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  {v.commercialUsabilityScore}% Commercial Score
                </span>
              </h3>
              <p className="text-xs text-zinc-400 truncate max-w-sm">{item.fileName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 bg-[#18181b]">
          {/* Main Visual Preview Banner */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-[#09090b] border border-[#27272a]">
            <img
              src={item.previewUrl}
              alt={item.fileName}
              className="w-20 h-20 rounded-xl object-cover border border-[#27272a] shadow-sm"
            />
            <div className="space-y-1">
              <div className="text-sm font-bold text-zinc-100">{item.title}</div>
              <div className="text-xs text-zinc-400">{item.description}</div>
              <div className="flex items-center gap-2 pt-1 font-mono text-[10px] text-blue-400">
                <span>Category: {v.category}</span>
                <span>•</span>
                <span>Objects Detected: {v.objects.length}</span>
              </div>
            </div>
          </div>

          {/* Grid of Vision Features */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-blue-400" />
                Category
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.category}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-400" />
                Lighting
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.lightingStyle}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <Camera className="w-3 h-3 text-blue-400" />
                Composition
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.composition}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <Smile className="w-3 h-3 text-emerald-400" />
                Mood / Emotion
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.emotionMood}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <Layers className="w-3 h-3 text-indigo-400" />
                Business Concept
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.businessConcept}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                <MapPin className="w-3 h-3 text-rose-400" />
                Copy Space
              </div>
              <div className="text-xs font-semibold text-zinc-100">{v.copySpaceLocation}</div>
            </div>
          </div>

          {/* Color Palette Swatches */}
          {v.dominantColors && v.dominantColors.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-blue-400" />
                Extracted Dominant Color Palette
              </div>
              <div className="flex items-center gap-2">
                {v.dominantColors.map((hex, i) => (
                  <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#09090b] border border-[#27272a]">
                    <span className="w-4 h-4 rounded-full border border-zinc-700" style={{ backgroundColor: hex }} />
                    <span className="text-xs font-mono text-zinc-300">{hex}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detected Objects Cloud */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-300">Objects & Elements Identified</div>
            <div className="flex flex-wrap gap-1.5">
              {v.objects.map((obj, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-zinc-900 text-xs text-zinc-300 font-mono border border-[#27272a]">
                  {obj}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
