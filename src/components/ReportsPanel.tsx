import React, { useState } from 'react';
import { Product, SaleRecord, SalesFilter, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency, downloadFile, escapeCSVCell } from '../lib/storage';
import { TrendingUp, Download, Calendar, Send, Copy, Mail, ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';

interface ReportsPanelProps {
  products: Product[];
  sales: SaleRecord[];
  settings: StoreSettings;
  onShareWhatsApp: () => void;
  onShareTelegram: () => void;
  onCopyReport: () => void;
  onEmailReport: () => void;
  onOpenReceipt: (sale: SaleRecord) => void;
}

export const ReportsPanel: React.FC<ReportsPanelProps> = ({
  products,
  sales,
  settings,
  onShareWhatsApp,
  onShareTelegram,
  onCopyReport,
  onEmailReport,
  onOpenReceipt,
}) => {
  const [filter, setFilter] = useState<SalesFilter>({
    preset: 'allTime',
    startDate: '',
    endDate: ''
  });

  const currency = settings.currency || 'ETB';

  const formatDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const handleSetPreset = (preset: SalesFilter['preset']) => {
    const now = new Date();
    let start = '';
    let end = '';

    if (preset === 'today') {
      start = formatDate(now);
      end = formatDate(now);
    } else if (preset === 'yesterday') {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      start = formatDate(yest);
      end = formatDate(yest);
    } else if (preset === 'thisWeek') {
      const first = new Date(now);
      const dayOfWeek = first.getDay();
      const diff = first.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      first.setDate(diff);
      start = formatDate(first);
      end = formatDate(now);
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      start = formatDate(firstDay);
      end = formatDate(now);
    } else if (preset === 'last30Days') {
      const past30 = new Date(now);
      past30.setDate(past30.getDate() - 30);
      start = formatDate(past30);
      end = formatDate(now);
    } else if (preset === 'ytd') {
      const jan1 = new Date(now.getFullYear(), 0, 1);
      start = formatDate(jan1);
      end = formatDate(now);
    }

    setFilter({ preset, startDate: start, endDate: end });
  };

  // Filter Sales Records
  const filteredSales = sales.filter(s => {
    if (!filter.startDate && !filter.endDate) return true;

    let saleTs = s.timestamp;
    if (!saleTs && s.dateStr) {
      saleTs = Date.parse(s.dateStr);
    }
    if (!saleTs) saleTs = Date.now();

    let startTs = 0;
    let endTs = Infinity;

    if (filter.startDate) {
      const st = new Date(filter.startDate + 'T00:00:00');
      if (!isNaN(st.getTime())) startTs = st.getTime();
    }
    if (filter.endDate) {
      const et = new Date(filter.endDate + 'T23:59:59.999');
      if (!isNaN(et.getTime())) endTs = et.getTime();
    }

    return saleTs >= startTs && saleTs <= endTs;
  });

  const periodRevenue = filteredSales.reduce((sum, s) => sum + (s.total || 0), 0);
  const periodOrders = filteredSales.length;

  let periodUnits = 0;
  const productStatsMap: Record<string, { qty: number; revenue: number }> = {};

  filteredSales.forEach(s => {
    if (s.itemDetails && Array.isArray(s.itemDetails)) {
      s.itemDetails.forEach(item => {
        const q = Number(item.qty) || 0;
        const tot = Number(item.total) || (q * (Number(item.price) || 0));
        periodUnits += q;

        const pName = item.name || 'Unknown Item';
        if (!productStatsMap[pName]) productStatsMap[pName] = { qty: 0, revenue: 0 };
        productStatsMap[pName].qty += q;
        productStatsMap[pName].revenue += tot;
      });
    } else {
      periodUnits += 1;
    }
  });

  const aov = periodOrders > 0 ? periodRevenue / periodOrders : 0;

  const topProductsList = Object.keys(productStatsMap)
    .map(name => ({
      name,
      qty: productStatsMap[name].qty,
      revenue: productStatsMap[name].revenue
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  const handleExportFilteredSalesCSV = async () => {
    if (filteredSales.length === 0) {
      alert('No sales data available in selected period to export.');
      return;
    }

    const headers = ['Order ID', 'Date', 'Time', 'Purchased Items', 'Cashier', 'Total Amount (ETB)'];
    let csv = headers.map(escapeCSVCell).join(',') + '\n';

    filteredSales.forEach(s => {
      const row = [
        escapeCSVCell(s.id),
        escapeCSVCell(s.dateStr || ''),
        escapeCSVCell(s.timeStr || ''),
        escapeCSVCell(s.items || ''),
        escapeCSVCell(s.cashier || 'admin'),
        escapeCSVCell(s.total.toFixed(2))
      ];
      csv += row.join(',') + '\n';
    });

    const filename = `pharmapro_sales_analytics_${filter.startDate || 'all'}_to_${filter.endDate || 'time'}.csv`;
    const saved = await downloadFile(csv, filename, 'text/csv');
    if (saved) {
      // Export is recorded by the activity panel only after the native save succeeds.
    }
  };

  const activeProducts = products.filter(p => !p.scrapped);
  const sortedExpiryProducts = [...activeProducts].sort((a, b) => new Date(a.expiry).getTime() - new Date(b.expiry).getTime());

  const handleExportExpiryCSV = async () => {
    if (activeProducts.length === 0) {
      alert('No active products to export.');
      return;
    }

    const headers = ['Product Name', 'Manufacturer', 'Batch', 'Quantity', 'Expiry Date', 'Days Left', 'Status'];
    let csv = headers.map(escapeCSVCell).join(',') + '\n';

    activeProducts.forEach(p => {
      const days = daysUntilExpiry(p.expiry);
      let status = 'Valid';
      if (days < 0) status = 'Expired';
      else if (days <= (settings.expiryHorizonDays || 90)) status = 'Expiring Soon';

      const row = [
        escapeCSVCell(p.name),
        escapeCSVCell(p.manufacturer),
        escapeCSVCell(p.batch || ''),
        escapeCSVCell(p.qty),
        escapeCSVCell(p.expiry),
        escapeCSVCell(days === Infinity ? 'N/A' : days),
        escapeCSVCell(status)
      ];
      csv += row.join(',') + '\n';
    });

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `dibehier_expiry_report_${dateStr}.csv`;
    await downloadFile(csv, filename, 'text/csv');
  };

  return (
    <div className="space-y-6">
      {/* QUICK DAILY SHARE BANNER */}
      <div className="bg-zinc-50 dark:bg-[#141419] p-4 rounded-2xl border border-zinc-200 dark:border-white/10 flex flex-col md:flex-row justify-between md:items-center gap-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-400" />
            <span>Send Daily Report via WhatsApp & Telegram</span>
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Instantly share revenue, inventory valuation, and low stock reorder list.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onShareWhatsApp}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            💬 WhatsApp
          </button>
          <button
            onClick={onShareTelegram}
            className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            ✈️ Telegram
          </button>
          <button
            onClick={onCopyReport}
            className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
          <button
            onClick={onEmailReport}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" /> Email
          </button>
        </div>
      </div>

      {/* SALES & REVENUE ANALYTICS SECTION */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              <span>Sales & Revenue Analytics Report</span>
            </h3>
            <p className="text-xs text-indigo-400 font-medium mt-0.5">
              {filter.startDate || filter.endDate
                ? `📅 Period Filter: ${filter.startDate || 'Beginning'} ➔ ${filter.endDate || 'Today'} (${filteredSales.length} orders)`
                : `📅 Showing All-Time Sales (${filteredSales.length} orders total)`}
            </p>
          </div>

          <button
            onClick={handleExportFilteredSalesCSV}
            className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-teal-600/20"
          >
            <Download className="w-3.5 h-3.5" /> Export Sales CSV
          </button>
        </div>

        {/* PRESET FILTER BUTTONS & DATE PICKER */}
        <div className="bg-zinc-50 dark:bg-[#141419] p-3.5 rounded-xl border border-zinc-200 dark:border-white/10 space-y-3">
          <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Filter Period Preset:
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['today', 'yesterday', 'thisWeek', 'thisMonth', 'last30Days', 'ytd', 'allTime'] as const).map(p => (
              <button
                key={p}
                onClick={() => handleSetPreset(p)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filter.preset === p
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {p === 'today' ? 'Today' : p === 'yesterday' ? 'Yesterday' : p === 'thisWeek' ? 'This Week' : p === 'thisMonth' ? 'This Month' : p === 'last30Days' ? 'Last 30 Days' : p === 'ytd' ? 'Year to Date' : 'All Time'}
              </button>
            ))}
          </div>

          {/* CUSTOM RANGE INPUTS */}
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs border-t border-zinc-200 dark:border-white/5">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">From:</span>
              <input
                type="date"
                value={filter.startDate}
                onChange={e => setFilter({ ...filter, preset: 'custom', startDate: e.target.value })}
                className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded px-2.5 py-1"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">To:</span>
              <input
                type="date"
                value={filter.endDate}
                onChange={e => setFilter({ ...filter, preset: 'custom', endDate: e.target.value })}
                className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded px-2.5 py-1"
              />
            </div>
          </div>
        </div>

        {/* KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-zinc-50 dark:bg-[#141419] p-3.5 rounded-xl border border-emerald-500/20">
            <div className="text-[11px] font-semibold text-emerald-400 uppercase">Period Revenue</div>
            <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(periodRevenue, currency)}</div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#141419] p-3.5 rounded-xl border border-sky-500/20">
            <div className="text-[11px] font-semibold text-sky-400 uppercase">Completed Orders</div>
            <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{periodOrders}</div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#141419] p-3.5 rounded-xl border border-purple-500/20">
            <div className="text-[11px] font-semibold text-purple-400 uppercase">Units Sold</div>
            <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{periodUnits}</div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#141419] p-3.5 rounded-xl border border-amber-500/20">
            <div className="text-[11px] font-semibold text-amber-400 uppercase">Avg Order Value (AOV)</div>
            <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(aov, currency)}</div>
          </div>
        </div>

        {/* TOP SELLING PRODUCTS */}
        <div>
          <h4 className="text-xs font-bold text-zinc-900 dark:text-white mb-2">🏆 Top Selling Products (Selected Period)</h4>
          <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
                <tr>
                  <th className="p-2.5 w-8">#</th>
                  <th className="p-2.5">Product Name</th>
                  <th className="p-2.5">Units Sold</th>
                  <th className="p-2.5">Revenue</th>
                  <th className="p-2.5">Revenue Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
                {topProductsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-zinc-500 italic">No sales recorded in selected period.</td>
                  </tr>
                ) : (
                  topProductsList.map((p, idx) => {
                    const share = periodRevenue > 0 ? ((p.revenue / periodRevenue) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={idx} className="hover:bg-white/[0.02]">
                        <td className="p-2.5 font-bold text-zinc-500 dark:text-zinc-400">{idx + 1}</td>
                        <td className="p-2.5 font-semibold text-zinc-900 dark:text-white">{p.name}</td>
                        <td className="p-2.5"><span className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded text-[11px] font-semibold">{p.qty} units</span></td>
                        <td className="p-2.5 font-bold text-emerald-400">{formatCurrency(p.revenue, currency)}</td>
                        <td className="p-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-white/10 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-indigo-500 h-full" style={{ width: `${share}%` }} />
                            </div>
                            <span className="text-[11px] font-bold text-indigo-400 w-10 text-right">{share}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ORDER TRANSACTIONS LOG */}
        <div>
          <h4 className="text-xs font-bold text-zinc-900 dark:text-white mb-2">🧾 Order Transactions Log (Selected Period)</h4>
          <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
                <tr>
                  <th className="p-2.5">Order ID</th>
                  <th className="p-2.5">Date & Time</th>
                  <th className="p-2.5">Purchased Items</th>
                  <th className="p-2.5">Cashier</th>
                  <th className="p-2.5 text-right">Amount</th>
                  <th className="p-2.5 text-center">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-zinc-500 italic">No transactions in selected period.</td>
                  </tr>
                ) : (
                  [...filteredSales].sort((a, b) => b.timestamp - a.timestamp).map(s => (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="p-2.5 font-bold text-sky-400 font-mono">{s.id}</td>
                      <td className="p-2.5 text-zinc-500 dark:text-zinc-400">{s.dateStr} {s.timeStr}</td>
                      <td className="p-2.5 truncate max-w-[200px]">{s.items}</td>
                      <td className="p-2.5"><span className="bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2 py-0.5 rounded text-[11px]">{s.cashier}</span></td>
                      <td className="p-2.5 text-right font-bold text-emerald-400">{formatCurrency(s.total, currency)}</td>
                      <td className="p-2.5 text-center">
                        <button
                          onClick={() => onOpenReceipt(s)}
                          className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" /> Receipt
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

      {/* EXPIRY STATUS REPORT */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Expiry Status Report</span>
          </h3>
          <button
            onClick={handleExportExpiryCSV}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Expiry CSV
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
              <tr>
                <th className="p-2.5">Product</th>
                <th className="p-2.5">Manufacturer</th>
                <th className="p-2.5">Batch</th>
                <th className="p-2.5">Qty</th>
                <th className="p-2.5">Expiry Date</th>
                <th className="p-2.5">Days Left</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
              {sortedExpiryProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-zinc-500 italic">No products available.</td>
                </tr>
              ) : (
                sortedExpiryProducts.map(p => {
                  const days = daysUntilExpiry(p.expiry);
                  let statusTag = <span className="text-emerald-400 font-semibold">✅ Valid</span>;
                  if (days < 0) statusTag = <span className="text-rose-400 font-bold">🔴 Expired</span>;
                  else if (days <= (settings.expiryHorizonDays || 90)) statusTag = <span className="text-amber-400 font-semibold">🟠 Expiring Soon</span>;

                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="p-2.5 font-semibold text-zinc-900 dark:text-white">{p.name}</td>
                      <td className="p-2.5 text-zinc-500 dark:text-zinc-400">{p.manufacturer}</td>
                      <td className="p-2.5 text-zinc-500 dark:text-zinc-400">{p.batch || '-'}</td>
                      <td className="p-2.5 font-bold text-zinc-800 dark:text-zinc-200">{p.qty}</td>
                      <td className="p-2.5 font-mono">{p.expiry}</td>
                      <td className="p-2.5 font-mono">{days === Infinity ? 'N/A' : days < 0 ? `${Math.abs(days)} days ago` : `${days} days`}</td>
                      <td className="p-2.5">{statusTag}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
