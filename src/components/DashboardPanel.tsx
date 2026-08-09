import React from 'react';
import { Product, SaleRecord, ActivityLog, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency, getLowStockProducts } from '../lib/storage';
import { ShoppingCart, Upload, ClipboardList, AlertTriangle, ShieldAlert, ArrowRight, Activity, TrendingUp } from 'lucide-react';

interface DashboardPanelProps {
  products: Product[];
  sales: SaleRecord[];
  activityLogs: ActivityLog[];
  settings: StoreSettings;
  onSwitchTab: (tabId: string) => void;
}

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  products,
  sales,
  activityLogs,
  settings,
  onSwitchTab,
}) => {
  const activeProducts = products.filter(p => !p.scrapped);
  const lowStock = getLowStockProducts(activeProducts, settings.lowStockThreshold || 5);
  const expired = activeProducts.filter(p => daysUntilExpiry(p.expiry) < 0);
  const expiringSoon = activeProducts.filter(p => {
    const days = daysUntilExpiry(p.expiry);
    return days >= 0 && days <= (settings.expiryHorizonDays || 90);
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter(s => s.dateStr === todayStr);
  const todayRevenue = todaySales.reduce((sum, s) => sum + (s.total || 0), 0);
  const currency = settings.currency || 'ETB';

  return (
    <div className="space-y-6">
      {/* QUICK ACTIONS BANNER */}
      <div className="bg-gradient-to-r from-indigo-950/60 via-zinc-900 to-zinc-900 p-5 rounded-2xl border border-indigo-500/20 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <span>🏪 {settings.storeName || 'PharmaPro'} Overview</span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Today's Revenue: <strong className="text-emerald-400">{formatCurrency(todayRevenue, currency)}</strong> ({todaySales.length} orders)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onSwitchTab('sales')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" /> Record Sale
            </button>
            <button
              onClick={() => onSwitchTab('products')}
              className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-4 h-4" /> Import CSV
            </button>
            <button
              onClick={() => onSwitchTab('inventory-count')}
              className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" /> Stock Audit
            </button>
          </div>
        </div>
      </div>

      {/* ALERT WIDGETS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* LOW STOCK ALERT */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-rose-500/20 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>Low Stock Alerts ({lowStock.length})</span>
            </h3>
            <button
              onClick={() => onSwitchTab('replenish')}
              className="text-xs text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Replenish <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-xs text-zinc-500 italic py-2">✅ All stock levels healthy above threshold ({settings.lowStockThreshold || 5}).</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {lowStock.slice(0, 5).map(item => (
                <div key={item.id} className="flex justify-between items-center p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs">
                  <div>
                    <strong className="text-zinc-800 dark:text-zinc-200 block">{item.name}</strong>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.manufacturer} {item.batch ? `• Batch: ${item.batch}` : ''}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                    {item.qty} {item.uom || 'pcs'} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* EXPIRING / EXPIRED ALERT */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-amber-500/20 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Expiry Warnings ({expired.length} Expired / {expiringSoon.length} Expiring)</span>
            </h3>
            <button
              onClick={() => onSwitchTab('reports')}
              className="text-xs text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              View Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {expired.length === 0 && expiringSoon.length === 0 ? (
            <p className="text-xs text-zinc-500 italic py-2">✅ No expired or near-expiry items detected.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {expired.slice(0, 3).map(item => (
                <div key={item.id} className="flex justify-between items-center p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs">
                  <div>
                    <strong className="text-rose-300 block">🔴 EXPIRED: {item.name}</strong>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Qty: {item.qty} • Expiry: {item.expiry}</span>
                  </div>
                  <button
                    onClick={() => onSwitchTab('scrap')}
                    className="text-[11px] bg-rose-600/30 hover:bg-rose-600 text-rose-200 px-2 py-1 rounded border border-rose-500/30 cursor-pointer"
                  >
                    Scrap
                  </button>
                </div>
              ))}
              {expiringSoon.slice(0, 3).map(item => {
                const days = daysUntilExpiry(item.expiry);
                return (
                  <div key={item.id} className="flex justify-between items-center p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs">
                    <div>
                      <strong className="text-amber-200 block">🟠 {item.name}</strong>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Batch: {item.batch || 'Std'} • Expiry: {item.expiry}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold text-[11px]">
                      {days} days left
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RECENT ACTIVITY LOG PREVIEW */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>Recent System Activity</span>
          </h3>
          <button
            onClick={() => onSwitchTab('activity')}
            className="text-xs text-indigo-400 hover:underline cursor-pointer"
          >
            View Full Log
          </button>
        </div>
        {activityLogs.length === 0 ? (
          <p className="text-xs text-zinc-500 italic py-2">No system activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {activityLogs.slice(0, 5).map((log, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">{log.action}</span>
                  <p className="text-zinc-500 dark:text-zinc-400 text-[11px]">{log.details}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-indigo-400 font-medium block">{log.user}</span>
                  <span className="text-zinc-500 text-[10px]">{log.time}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
