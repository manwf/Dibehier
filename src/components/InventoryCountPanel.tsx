import React, { useState } from 'react';
import { Product, StoreSettings } from '../types';
import { ClipboardList, Save, RefreshCw, Search, AlertCircle } from 'lucide-react';

interface InventoryCountPanelProps {
  products: Product[];
  settings: StoreSettings;
  onCommitSingleCount: (prodId: number, physicalQty: number, reason: string) => void;
  onCommitAllCounts: (pendingMap: Record<number, { physicalQty: number; reason: string }>) => void;
}

export const InventoryCountPanel: React.FC<InventoryCountPanelProps> = ({
  products,
  settings,
  onCommitSingleCount,
  onCommitAllCounts,
}) => {
  const activeProducts = products.filter(p => !p.scrapped);

  // Map of prodId -> { physicalQty, reason }
  const [pendingMap, setPendingMap] = useState<Record<number, { physicalQty: number; reason: string }>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'discrepancy' | 'low'>('all');

  const handlePhysicalInput = (prodId: number, valStr: string) => {
    const val = parseInt(valStr, 10);
    if (isNaN(val) || val < 0) return;

    setPendingMap(prev => ({
      ...prev,
      [prodId]: {
        physicalQty: val,
        reason: prev[prodId]?.reason || ''
      }
    }));
  };

  const handleReasonInput = (prodId: number, reasonStr: string) => {
    setPendingMap(prev => {
      const existingPhysical = prev[prodId]?.physicalQty !== undefined
        ? prev[prodId].physicalQty
        : activeProducts.find(p => p.id === prodId)?.qty || 0;

      return {
        ...prev,
        [prodId]: {
          physicalQty: existingPhysical,
          reason: reasonStr
        }
      };
    });
  };

  const filteredProducts = activeProducts.filter(p => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      p.name.toLowerCase().includes(q) ||
      (p.generic && p.generic.toLowerCase().includes(q)) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      (p.batch && p.batch.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    const currentPhysical = pendingMap[p.id]?.physicalQty !== undefined ? pendingMap[p.id].physicalQty : p.qty;

    if (filterMode === 'discrepancy') {
      return currentPhysical !== p.qty;
    } else if (filterMode === 'low') {
      return p.qty <= (settings.lowStockThreshold || 5);
    }

    return true;
  });

  let discrepanciesCount = 0;
  let netVariance = 0;

  activeProducts.forEach(p => {
    const physical = pendingMap[p.id]?.physicalQty !== undefined ? pendingMap[p.id].physicalQty : p.qty;
    const diff = physical - p.qty;
    if (diff !== 0) {
      discrepanciesCount++;
      netVariance += diff;
    }
  });

  const handleSaveSingle = (p: Product) => {
    const entry = pendingMap[p.id];
    const physicalVal = entry?.physicalQty !== undefined ? entry.physicalQty : p.qty;
    const reason = entry?.reason || '';

    onCommitSingleCount(p.id, physicalVal, reason);

    // Remove from pending
    setPendingMap(prev => {
      const copy = { ...prev };
      delete copy[p.id];
      return copy;
    });
  };

  const handleCommitAll = () => {
    onCommitAllCounts(pendingMap);
    setPendingMap({});
  };

  const handleReset = () => {
    setPendingMap({});
    setSearchQuery('');
    setFilterMode('all');
  };

  return (
    <div className="space-y-5">
      {/* HEADER & SUMMARY BAR */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-indigo-400" />
          <span>Physical Inventory Count & Audit</span>
        </h2>

        <div className="flex gap-2">
          <button
            onClick={handleCommitAll}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Save className="w-3.5 h-3.5" /> Commit All Counts
          </button>
          <button
            onClick={handleReset}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* KPI METRICS BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#0f0f13] p-3.5 rounded-xl border border-zinc-200 dark:border-white/10">
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold uppercase">Items to Audit</div>
          <div className="text-xl font-bold text-zinc-900 dark:text-white mt-1">{filteredProducts.length}</div>
        </div>
        <div className="bg-white dark:bg-[#0f0f13] p-3.5 rounded-xl border border-amber-500/20">
          <div className="text-[11px] text-amber-400 font-semibold uppercase">Discrepancies Detected</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{discrepanciesCount}</div>
        </div>
        <div className="bg-white dark:bg-[#0f0f13] p-3.5 rounded-xl border border-indigo-500/20">
          <div className="text-[11px] text-indigo-400 font-semibold uppercase">Net Qty Variance</div>
          <div className={`text-xl font-bold mt-1 ${netVariance < 0 ? 'text-rose-400' : netVariance > 0 ? 'text-emerald-400' : 'text-zinc-800 dark:text-zinc-200'}`}>
            {netVariance > 0 ? `+${netVariance}` : netVariance}
          </div>
        </div>
      </div>

      {/* FILTERS & SEARCH */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="🔍 Search product name, barcode, batch..."
            className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={filterMode}
          onChange={e => setFilterMode(e.target.value as any)}
          className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
        >
          <option value="all">All Products</option>
          <option value="discrepancy">Discrepancies Only</option>
          <option value="low">Low Stock Items</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 dark:bg-[#141419] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
            <tr>
              <th className="p-3">Product & Generic</th>
              <th className="p-3">Barcode / Batch</th>
              <th className="p-3">System Qty</th>
              <th className="p-3 w-32">Physical Count</th>
              <th className="p-3 w-28">Variance</th>
              <th className="p-3">Reason / Note</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-zinc-500 italic">
                  No items match search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredProducts.map(p => {
                const currentPhysical = pendingMap[p.id]?.physicalQty !== undefined ? pendingMap[p.id].physicalQty : p.qty;
                const diff = currentPhysical - p.qty;
                const reason = pendingMap[p.id]?.reason || '';

                return (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-semibold text-zinc-900 dark:text-white">
                      <div>{p.name}</div>
                      {p.generic && <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{p.generic}</div>}
                    </td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">
                      <div>Batch: {p.batch || '-'}</div>
                      {p.barcode && <div className="text-[11px] text-zinc-500">BC: {p.barcode}</div>}
                    </td>
                    <td className="p-3 font-bold text-zinc-800 dark:text-zinc-200">
                      {p.qty} <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-normal">{p.uom}</span>
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min="0"
                        value={currentPhysical}
                        onChange={e => handlePhysicalInput(p.id, e.target.value)}
                        className="w-20 bg-white dark:bg-[#0f0f13] border border-zinc-300 dark:border-white/15 text-zinc-900 dark:text-white font-bold text-center py-1 rounded focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="p-3">
                      {diff > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 font-bold">
                          +{diff}
                        </span>
                      ) : diff < 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                          {diff}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500 dark:text-zinc-400 font-medium">
                          0
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={reason}
                        onChange={e => handleReasonInput(p.id, e.target.value)}
                        placeholder="Reason / audit note"
                        className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs px-2 py-1 rounded focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleSaveSingle(p)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold px-2.5 py-1 rounded cursor-pointer"
                      >
                        Save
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
  );
};
