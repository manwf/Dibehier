import React from 'react';
import { Product, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency } from '../lib/storage';
import { Trash2, ShieldAlert, RotateCcw, AlertOctagon } from 'lucide-react';

interface ScrapPanelProps {
  products: Product[];
  settings: StoreSettings;
  onRequestScrap: (p: Product) => void;
  onRequestUnscrap: (p: Product) => void;
  onRequestScrapAllExpired: () => void;
}

export const ScrapPanel: React.FC<ScrapPanelProps> = ({
  products,
  settings,
  onRequestScrap,
  onRequestUnscrap,
  onRequestScrapAllExpired,
}) => {
  const expiredPending = products.filter(p => !p.scrapped && daysUntilExpiry(p.expiry) < 0);
  const scrappedList = products.filter(p => p.scrapped);
  const currency = settings.currency || 'ETB';

  return (
    <div className="space-y-6">
      {/* SECTION 1: EXPIRED ITEMS PENDING SCRAP */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-rose-500/30 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-rose-300 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              <span>Expired Items Pending Scrap ({expiredPending.length})</span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Items expired in active inventory. Requires password authorization to scrap.
            </p>
          </div>

          <button
            onClick={onRequestScrapAllExpired}
            disabled={expiredPending.length === 0}
            className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2 rounded-lg disabled:opacity-50 flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-rose-600/20"
          >
            <AlertOctagon className="w-4 h-4" /> Scrap All Expired Items
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
              <tr>
                <th className="p-3">Product Name</th>
                <th className="p-3">Manufacturer</th>
                <th className="p-3">Batch</th>
                <th className="p-3">Stock Qty</th>
                <th className="p-3">Expiry Date</th>
                <th className="p-3">Days Expired</th>
                <th className="p-3">Loss Value</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
              {expiredPending.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-zinc-500 italic">
                    ✅ No expired products in active inventory. All active products are valid.
                  </td>
                </tr>
              ) : (
                expiredPending.map(p => {
                  const daysAgo = Math.abs(daysUntilExpiry(p.expiry));
                  const totalLoss = (p.price || 0) * (p.qty || 0);

                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-semibold text-rose-300">{p.name}</td>
                      <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.manufacturer}</td>
                      <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.batch || '-'}</td>
                      <td className="p-3 font-bold text-rose-300">{p.qty} {p.uom}</td>
                      <td className="p-3 font-mono">{p.expiry}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[11px]">
                          Expired {daysAgo} day(s) ago
                        </span>
                      </td>
                      <td className="p-3 font-bold text-rose-400">{formatCurrency(totalLoss, currency)}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => onRequestScrap(p)}
                          className="bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold px-3 py-1 rounded cursor-pointer"
                        >
                          Scrap
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: SCRAPPED / ARCHIVED HISTORY */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-3">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
          <Trash2 className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
          <span>Scrapped / Archived Inventory History ({scrappedList.length})</span>
        </h3>

        <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
              <tr>
                <th className="p-3">Product Name</th>
                <th className="p-3">Manufacturer</th>
                <th className="p-3">Batch</th>
                <th className="p-3">Qty</th>
                <th className="p-3">Expiry</th>
                <th className="p-3">Price</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-500 dark:text-zinc-400">
              {scrappedList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-zinc-500 italic">
                    No scrapped items in archived history.
                  </td>
                </tr>
              ) : (
                scrappedList.map(p => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-semibold text-zinc-700 dark:text-zinc-300 line-through">{p.name}</td>
                    <td className="p-3">{p.manufacturer}</td>
                    <td className="p-3">{p.batch || '-'}</td>
                    <td className="p-3">{p.qty} {p.uom}</td>
                    <td className="p-3 font-mono">{p.expiry}</td>
                    <td className="p-3">{formatCurrency(p.price, currency)}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => onRequestUnscrap(p)}
                        className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold px-2.5 py-1 rounded inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
