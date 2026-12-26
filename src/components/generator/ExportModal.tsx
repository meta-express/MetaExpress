import React, { useState } from 'react';
import { Download, Copy, Check, X, FileSpreadsheet } from 'lucide-react';
import { StockMetadataResult, PlatformId } from '../../types';
import { 
  generateStandardCsv, 
  downloadFile 
} from '../../utils/exporter';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  results: StockMetadataResult[];
  defaultPlatformId?: PlatformId;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  results,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const csvContent = generateStandardCsv(results);

  const handleDownload = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    const baseName = `stock_metadata_${dateStr}`;
    // Add UTF-8 BOM for Excel/CSV compatibility
    const bomContent = '\uFEFF' + csvContent;
    downloadFile(bomContent, `${baseName}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleCopyClipboard = () => {
    navigator.clipboard.writeText(csvContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div 
        id="export-metadata-modal"
        className="bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden text-slate-800 dark:text-zinc-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-zinc-800/80 bg-slate-50/80 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-zinc-100">
                Export Metadata ({results.length} Items)
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Download formatted CSV for instant stock marketplace submission
              </p>
            </div>
          </div>
          <button 
            id="close-export-modal-btn"
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-200/80 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Output Preview */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-600 dark:text-zinc-400">
              File Output Preview:
            </div>
            <pre 
              id="csv-output-preview"
              className="p-3.5 rounded-xl bg-slate-900 dark:bg-zinc-950 border border-slate-800 dark:border-zinc-800 text-xs font-mono text-emerald-400 max-h-64 overflow-auto whitespace-pre leading-relaxed shadow-inner"
            >
              {csvContent}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50/80 dark:bg-zinc-900/50 border-t border-slate-200 dark:border-zinc-800/80">
          <button
            id="copy-export-csv-btn"
            onClick={handleCopyClipboard}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-800 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied Content' : 'Copy Raw Text'}
          </button>

          <button
            id="download-export-csv-btn"
            onClick={handleDownload}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV File
          </button>
        </div>
      </div>
    </div>
  );
};

