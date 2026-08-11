import React from 'react';
import { SaleRecord, StoreSettings } from '../types';
import { generateReceiptText, downloadFile, formatCurrency } from '../lib/storage';
import { Printer, Download, Copy, X, FileText } from 'lucide-react';

interface ReceiptModalProps {
  sale: SaleRecord | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, settings, onClose }) => {
  if (!sale) return null;

  const receiptText = generateReceiptText(sale, settings);
  const currency = settings.currency || 'ETB';

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt ${sale.id}</title>
            <style>
              body { font-family: monospace; font-size: 12px; padding: 20px; white-space: pre-wrap; }
            </style>
          </head>
          <body>${receiptText}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    } else {
      window.print();
    }
  };

  const handleDownload = async () => {
    const filename = `receipt_${sale.dateStr}_${sale.id}.txt`;
    await downloadFile(receiptText, filename, 'text/plain');
  };

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(receiptText).then(() => {
        alert('📋 Receipt copied to clipboard!');
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = receiptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      alert('📋 Receipt copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl space-y-4 p-5">
        <div className="flex justify-between items-center pb-3 border-b border-zinc-200 dark:border-white/10">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>Sales Receipt #{sale.id}</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-900 dark:text-white rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RECEIPT PREVIEW CARD */}
        <div className="bg-black/60 p-4 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-800 dark:text-zinc-200 font-mono text-xs max-h-80 overflow-y-auto whitespace-pre-wrap leading-relaxed select-all">
          {receiptText}
        </div>

        {/* MODAL ACTIONS */}
        <div className="flex flex-wrap gap-2 justify-end pt-2">
          <button
            onClick={handleCopy}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" /> Copy
          </button>
          <button
            onClick={handleDownload}
            className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Save File
          </button>
          <button
            onClick={handlePrint}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            <Printer className="w-4 h-4" /> Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
