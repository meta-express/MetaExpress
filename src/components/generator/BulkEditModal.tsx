import React, { useState } from 'react';
import { X, Check, Sliders, Type, Ban, Replace, Sparkles } from 'lucide-react';

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyBulkEdit: (options: {
    prefix?: string;
    suffix?: string;
    capitalizeTitle?: boolean;
    addKeywords?: string;
    removeKeywords?: string;
  }) => void;
}

export const BulkEditModal: React.FC<BulkEditModalProps> = ({
  isOpen,
  onClose,
  onApplyBulkEdit,
}) => {
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [capitalizeTitle, setCapitalizeTitle] = useState(false);
  const [addKeywords, setAddKeywords] = useState('');
  const [removeKeywords, setRemoveKeywords] = useState('');

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyBulkEdit({
      prefix: prefix.trim() || undefined,
      suffix: suffix.trim() || undefined,
      capitalizeTitle,
      addKeywords: addKeywords.trim() || undefined,
      removeKeywords: removeKeywords.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#18181b] border border-[#27272a] rounded-xl w-full max-w-lg p-6 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-semibold text-zinc-100">Batch Bulk Edit Manager</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-300 block mb-1">Append Title Prefix</label>
              <input
                type="text"
                placeholder="e.g. Premium:"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-white focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-300 block mb-1">Append Title Suffix</label>
              <input
                type="text"
                placeholder="e.g. - Stock Art"
                value={suffix}
                onChange={(e) => setSuffix(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-white focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={capitalizeTitle}
              onChange={(e) => setCapitalizeTitle(e.target.checked)}
              className="w-4 h-4 rounded bg-[#09090b] border-[#27272a] text-blue-600 focus:ring-0"
            />
            <span className="text-xs text-zinc-300 font-medium">
              Convert All Titles to Proper Title Case
            </span>
          </label>

          <div>
            <label className="text-xs text-zinc-300 block mb-1">Add Keywords to All Items</label>
            <input
              type="text"
              placeholder="comma separated e.g. 2026 stock, commercial license"
              value={addKeywords}
              onChange={(e) => setAddKeywords(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-white focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-300 block mb-1">Strip Keywords Across All Items</label>
            <input
              type="text"
              placeholder="comma separated terms to remove"
              value={removeKeywords}
              onChange={(e) => setRemoveKeywords(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-white focus:border-rose-500 outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#27272a]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-md transition"
          >
            <Check className="w-4 h-4" />
            Apply to Batch Results
          </button>
        </div>
      </div>
    </div>
  );
};
