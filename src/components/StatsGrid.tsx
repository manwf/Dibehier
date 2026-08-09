import React from 'react';
import { Product, SaleRecord, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency, getLowStockProducts } from '../lib/storage';
import { DollarSign, Package, AlertTriangle, Clock, Trash2, ShoppingBag, ShieldAlert } from 'lucide-react';

interface StatsGridProps {
  products: Product[];
  sales: SaleRecord[];
  settings: StoreSettings;
}

export const StatsGrid: React.FC<StatsGridProps> = ({ products, sales, settings }) => {
  const activeProducts = products.filter(p => !p.scrapped);
  const totalSalesVal = sales.reduce((sum, s) => sum + (s.total || 0), 0);
  const totalInvValue = activeProducts.reduce((sum, p) => sum + (p.price * p.qty), 0);

  const lowStockCount = getLowStockProducts(activeProducts, settings.lowStockThreshold || 5).length;
  const expiredCount = activeProducts.filter(p => daysUntilExpiry(p.expiry) < 0).length;
  const expiringSoonCount = activeProducts.filter(p => {
    const days = daysUntilExpiry(p.expiry);
    return days >= 0 && days <= (settings.expiryHorizonDays || 90);
  }).length;
  const scrappedCount = products.filter(p => p.scrapped).length;
  const currency = settings.currency || 'ETB';

  return (
    <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-5">
      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-indigo-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Sales</span>
          <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1 truncate">
          {formatCurrency(totalSalesVal, currency)}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-emerald-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Products</span>
          <Package className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="text-lg font-bold text-emerald-400 mt-1">
          {activeProducts.length}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-indigo-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Valuation</span>
          <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1 truncate">
          {formatCurrency(totalInvValue, currency)}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-rose-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Low Stock</span>
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
        </div>
        <div className="text-lg font-bold text-rose-300 mt-1">
          {lowStockCount}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-amber-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Expired</span>
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
        </div>
        <div className="text-lg font-bold text-amber-300 mt-1">
          {expiredCount}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-orange-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Expiring</span>
          <Clock className="w-3.5 h-3.5 text-orange-400" />
        </div>
        <div className="text-lg font-bold text-orange-300 mt-1">
          {expiringSoonCount}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-zinc-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Scrapped</span>
          <Trash2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
        </div>
        <div className="text-lg font-bold text-zinc-700 dark:text-zinc-300 mt-1">
          {scrappedCount}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0f0f13] p-3 rounded-xl border border-zinc-200 dark:border-white/10 border-l-4 border-l-teal-500 shadow-lg">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
          <span>Orders</span>
          <ShoppingBag className="w-3.5 h-3.5 text-teal-400" />
        </div>
        <div className="text-lg font-bold text-teal-300 mt-1">
          {sales.length}
        </div>
      </div>
    </section>
  );
};
