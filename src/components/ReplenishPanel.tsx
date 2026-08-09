import React, { useState } from 'react';
import { Product, ReplenishCartItem, StoreSettings } from '../types';
import { formatCurrency, getLowStockProducts, getOutOfStockProducts } from '../lib/storage';
import { RefreshCw, Plus, Zap, Package, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';

interface ReplenishPanelProps {
  products: Product[];
  settings: StoreSettings;
  onSingleReplenish: (prodId: number, addQty: number, newPrice?: number, newMfg?: string, batch?: string, expiry?: string, supplier?: string) => void;
  onBulkReplenish: (items: ReplenishCartItem[]) => void;
}

export const ReplenishPanel: React.FC<ReplenishPanelProps> = ({
  products,
  settings,
  onSingleReplenish,
  onBulkReplenish,
}) => {
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const activeProducts = products.filter(p => !p.scrapped);
  const currency = settings.currency || 'ETB';

  // Single replenish state
  const [singleProdId, setSingleProdId] = useState<number | ''>('');
  const [singleQty, setSingleQty] = useState('');
  const [singlePrice, setSinglePrice] = useState('');
  const [singleMfg, setSingleMfg] = useState('');
  const [singleBatch, setSingleBatch] = useState('');
  const [singleExpiry, setSingleExpiry] = useState('');
  const [singleSupplier, setSingleSupplier] = useState('');
  const [singleMsg, setSingleMsg] = useState('');

  // Bulk replenish state
  const [bulkCart, setBulkCart] = useState<ReplenishCartItem[]>([]);
  const [bulkSelectedProdId, setBulkSelectedProdId] = useState<number | ''>('');
  const [bulkAddQty, setBulkAddQty] = useState(20);

  const selectedSingleProduct = activeProducts.find(p => p.id === singleProdId);

  const handleSingleSelectChange = (idVal: string) => {
    if (!idVal) {
      setSingleProdId('');
      return;
    }
    const id = parseInt(idVal, 10);
    setSingleProdId(id);

    const p = activeProducts.find(prod => prod.id === id);
    if (p) {
      setSinglePrice(String(p.price));
      setSingleMfg(p.manufacturer || '');
      setSingleBatch(p.batch || '');
      setSingleSupplier(p.supplier || '');
    }
  };

  const handleExecuteSingle = (e: React.FormEvent) => {
    e.preventDefault();
    setSingleMsg('');

    if (!singleProdId) {
      setSingleMsg('⚠️ Please select a product to replenish.');
      return;
    }

    const qtyNum = parseInt(singleQty, 10);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setSingleMsg('⚠️ Please enter a valid quantity greater than zero.');
      return;
    }

    const priceNum = parseFloat(singlePrice);

    onSingleReplenish(
      singleProdId as number,
      qtyNum,
      !isNaN(priceNum) && priceNum > 0 ? priceNum : undefined,
      singleMfg.trim() || undefined,
      singleBatch.trim() || undefined,
      singleExpiry || undefined,
      singleSupplier.trim() || undefined
    );

    setSingleMsg(`✅ Replenished ${qtyNum} units successfully!`);
    setSingleQty('');
    setSingleProdId('');
    setSinglePrice('');
    setSingleMfg('');
    setSingleBatch('');
    setSingleExpiry('');
    setSingleSupplier('');
  };

  const handleAddBulkItem = () => {
    if (!bulkSelectedProdId) return;
    const prodId = typeof bulkSelectedProdId === 'number' ? bulkSelectedProdId : parseInt(bulkSelectedProdId, 10);
    const product = activeProducts.find(p => p.id === prodId);
    if (!product) return;

    if (bulkAddQty <= 0) return;

    const existingIndex = bulkCart.findIndex(i => i.prodId === prodId);
    if (existingIndex >= 0) {
      const updated = [...bulkCart];
      updated[existingIndex].qty += bulkAddQty;
      setBulkCart(updated);
    } else {
      setBulkCart([
        ...bulkCart,
        {
          prodId: prodId,
          qty: bulkAddQty,
          price: product.price || 0,
          manufacturer: product.manufacturer || '',
          batch: product.batch || '',
          expiry: product.expiry || '',
          supplier: product.supplier || ''
        }
      ]);
    }

    setBulkSelectedProdId('');
    setBulkAddQty(20);
  };

  const handleAddAllLowStock = () => {
    const itemsToAdd = [...getOutOfStockProducts(activeProducts), ...getLowStockProducts(activeProducts, settings.lowStockThreshold || 5)];
    if (itemsToAdd.length === 0) {
      alert('No low stock or out-of-stock products currently require replenishment.');
      return;
    }

    const updated = [...bulkCart];
    itemsToAdd.forEach(p => {
      const existing = updated.find(i => i.prodId === p.id);
      if (!existing) {
        updated.push({
          prodId: p.id,
          qty: 50,
          price: p.price || 0,
          manufacturer: p.manufacturer || '',
          batch: p.batch || '',
          expiry: p.expiry || '',
          supplier: p.supplier || ''
        });
      }
    });

    setBulkCart(updated);
  };

  const handleUpdateBulkCartField = (index: number, field: keyof ReplenishCartItem, val: any) => {
    const updated = [...bulkCart];
    if (field === 'qty') {
      const num = parseInt(val, 10);
      updated[index].qty = !isNaN(num) && num > 0 ? num : 1;
    } else if (field === 'price') {
      const num = parseFloat(val);
      updated[index].price = !isNaN(num) && num >= 0 ? num : 0;
    } else {
      (updated[index] as any)[field] = val;
    }
    setBulkCart(updated);
  };

  const handleRemoveBulkItem = (index: number) => {
    setBulkCart(bulkCart.filter((_, i) => i !== index));
  };

  const handleCommitBulk = () => {
    if (bulkCart.length === 0) return;
    onBulkReplenish(bulkCart);
    setBulkCart([]);
  };

  const outOfStockProducts = getOutOfStockProducts(activeProducts);
  const lowStockProducts = getLowStockProducts(activeProducts, settings.lowStockThreshold || 5);
  const recommendedProducts = [...outOfStockProducts, ...lowStockProducts];

  const handleQuickSingleSelect = (prodId: number) => {
    setMode('single');
    handleSingleSelectChange(String(prodId));
  };

  return (
    <div className="space-y-5">
      {/* HEADER & TOGGLE */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-indigo-400" />
          <span>Replenish Stock / Inflow Manager</span>
        </h2>

        <div className="flex bg-white dark:bg-[#0f0f13] p-1 rounded-xl border border-zinc-200 dark:border-white/10 gap-1">
          <button
            onClick={() => setMode('single')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              mode === 'single'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Single Item
          </button>
          <button
            onClick={() => setMode('bulk')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              mode === 'bulk'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Bulk Order
          </button>
        </div>
      </div>

      {/* RECOMMENDED LOW STOCK REPLENISHMENT SECTION */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-amber-500/30 shadow-lg space-y-3">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Recommended Items for Replenishment</h3>
            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs px-2 py-0.5 rounded-full font-bold">
              {recommendedProducts.length} Item(s)
            </span>
          </div>

          {recommendedProducts.length > 0 && (
            <button
              onClick={() => {
                setMode('bulk');
                handleAddAllLowStock();
              }}
              className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <Package className="w-3.5 h-3.5" /> Replenish All Low Stock ({recommendedProducts.length}) in Bulk
            </button>
          )}
        </div>

        {recommendedProducts.length === 0 ? (
          <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> All stock levels are sufficient! No replenishment recommended right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {recommendedProducts.map(prod => {
              const isOut = prod.qty === 0;
              return (
                <div key={prod.id} className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 p-3 rounded-xl flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex justify-between items-start gap-1">
                      <span className="font-bold text-zinc-900 dark:text-white text-xs">{prod.name}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${isOut ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}`}>
                        {isOut ? 'OUT OF STOCK' : `LOW STOCK (${prod.qty})`}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 space-y-0.5">
                      <div>Current: <strong className="text-amber-400">{prod.qty} {prod.uom}</strong> (Threshold: {settings.lowStockThreshold || 5})</div>
                      <div>Selling Price: <span className="text-emerald-400">{formatCurrency(prod.price, currency)}</span></div>
                      {prod.supplier && <div>Supplier: <span className="text-zinc-700 dark:text-zinc-300">{prod.supplier}</span></div>}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleQuickSingleSelect(prod.id)}
                      className="flex-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 text-[11px] font-semibold py-1 rounded-lg text-center cursor-pointer transition"
                    >
                      ⚡ Replenish Single
                    </button>
                    <button
                      onClick={() => {
                        setMode('bulk');
                        const existing = bulkCart.find(i => i.prodId === prod.id);
                        if (!existing) {
                          setBulkCart([
                            ...bulkCart,
                            {
                              prodId: prod.id,
                              qty: 50,
                              price: prod.price || 0,
                              manufacturer: prod.manufacturer || '',
                              batch: prod.batch || '',
                              expiry: prod.expiry || '',
                              supplier: prod.supplier || ''
                            }
                          ]);
                        }
                      }}
                      className="flex-1 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold py-1 rounded-lg text-center cursor-pointer transition"
                    >
                      + Add to Bulk Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODE 1: SINGLE ITEM QUICK REPLENISH */}
      {mode === 'single' && (
        <form onSubmit={handleExecuteSingle} className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span>Single Product Stock Replenishment</span>
          </h3>

          {singleMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              {singleMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Select Product *</label>
            <select
              value={singleProdId}
              onChange={e => handleSingleSelectChange(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2.5 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Choose Product to Replenish --</option>
              {activeProducts.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.batch ? `(Batch: ${p.batch})` : ''} - Current: {p.qty} {p.uom}
                </option>
              ))}
            </select>
          </div>

          {selectedSingleProduct && (
            <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 p-3 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div><span className="text-zinc-500 dark:text-zinc-400">Current Stock:</span> <strong className="text-emerald-400 block font-bold">{selectedSingleProduct.qty} {selectedSingleProduct.uom}</strong></div>
              <div><span className="text-zinc-500 dark:text-zinc-400">Current Batch:</span> <strong className="text-zinc-800 dark:text-zinc-200 block">{selectedSingleProduct.batch || '-'}</strong></div>
              <div><span className="text-zinc-500 dark:text-zinc-400">Current Expiry:</span> <strong className="text-zinc-800 dark:text-zinc-200 block">{selectedSingleProduct.expiry || '-'}</strong></div>
              <div><span className="text-zinc-500 dark:text-zinc-400">Selling Price:</span> <strong className="text-indigo-400 block font-bold">{formatCurrency(selectedSingleProduct.price, currency)}</strong></div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Quantity to Add *</label>
              <input
                type="number"
                min="1"
                value={singleQty}
                onChange={e => setSingleQty(e.target.value)}
                placeholder="e.g. 50"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white font-bold"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Selling Price ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={singlePrice}
                onChange={e => setSinglePrice(e.target.value)}
                placeholder="Update price"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Manufacturer</label>
              <input
                type="text"
                value={singleMfg}
                onChange={e => setSingleMfg(e.target.value)}
                placeholder="Update manufacturer"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Batch / Lot No</label>
              <input
                type="text"
                value={singleBatch}
                onChange={e => setSingleBatch(e.target.value)}
                placeholder="Optional BATCH001"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">New Expiry Date</label>
              <input
                type="date"
                value={singleExpiry}
                onChange={e => setSingleExpiry(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Supplier / Distributor</label>
              <input
                type="text"
                value={singleSupplier}
                onChange={e => setSingleSupplier(e.target.value)}
                placeholder="e.g. MediSource"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-5 py-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4" /> Replenish Item Now
            </button>
          </div>
        </form>
      )}

      {/* MODE 2: BULK MULTI-ITEM REPLENISHMENT */}
      {mode === 'bulk' && (
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-400" />
              <span>Bulk Multi-Item Replenishment Order</span>
            </h3>

            <div className="flex gap-2">
              <button
                onClick={handleAddAllLowStock}
                className="bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/30 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" /> Add All Low Stock Items
              </button>
              <button
                onClick={() => setBulkCart([])}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* BULK ADD BAR */}
          <div className="bg-zinc-50 dark:bg-[#141419] p-3 rounded-xl border border-zinc-200 dark:border-white/10 flex flex-col sm:flex-row gap-3 items-end text-xs">
            <div className="flex-1">
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Add Product to Replenishment Order:</label>
              <select
                value={bulkSelectedProdId}
                onChange={e => setBulkSelectedProdId(e.target.value ? parseInt(e.target.value, 10) : '')}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- Choose Product --</option>
                {activeProducts.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} - Current: {p.qty} {p.uom}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-28">
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Qty to Add:</label>
              <input
                type="number"
                min="1"
                value={bulkAddQty}
                onChange={e => setBulkAddQty(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white font-bold text-center"
              />
            </div>

            <button
              onClick={handleAddBulkItem}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
          </div>

          {/* BULK TABLE */}
          <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Current</th>
                  <th className="p-3 w-24">Add Qty</th>
                  <th className="p-3">New Total</th>
                  <th className="p-3">Price ({currency})</th>
                  <th className="p-3">Manufacturer</th>
                  <th className="p-3">Batch</th>
                  <th className="p-3">Expiry</th>
                  <th className="p-3">Supplier</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
                {bulkCart.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-6 text-center text-zinc-500 italic">
                      No items in order list. Select product above or click "Add All Low Stock Items".
                    </td>
                  </tr>
                ) : (
                  bulkCart.map((item, idx) => {
                    const product = activeProducts.find(p => p.id === item.prodId);
                    if (!product) return null;

                    const newTotal = product.qty + item.qty;
                    const priceVaries = item.price > 0 && item.price !== product.price;
                    const mfgVaries = item.manufacturer && item.manufacturer.trim().toLowerCase() !== (product.manufacturer || '').toLowerCase();
                    const isVariant = priceVaries || mfgVaries;

                    return (
                      <tr key={idx} className="hover:bg-white/[0.02]">
                        <td className="p-3 font-semibold text-zinc-900 dark:text-white">
                          {product.name}
                          {isVariant && (
                            <span className="ml-1 text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded">
                              ✨ Variant
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-zinc-500 dark:text-zinc-400">{product.qty} {product.uom}</td>
                        <td className="p-3">
                          <input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={e => handleUpdateBulkCartField(idx, 'qty', e.target.value)}
                            className="w-16 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded text-center p-1 font-bold text-zinc-900 dark:text-white"
                          />
                        </td>
                        <td className="p-3 font-bold text-emerald-400">{newTotal}</td>
                        <td className="p-3">
                          <input
                            type="number"
                            step="0.01"
                            value={item.price}
                            onChange={e => handleUpdateBulkCartField(idx, 'price', e.target.value)}
                            className="w-20 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded p-1 text-zinc-900 dark:text-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={item.manufacturer}
                            onChange={e => handleUpdateBulkCartField(idx, 'manufacturer', e.target.value)}
                            className="w-24 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded p-1 text-zinc-900 dark:text-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={item.batch}
                            onChange={e => handleUpdateBulkCartField(idx, 'batch', e.target.value)}
                            className="w-20 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded p-1 text-zinc-900 dark:text-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="date"
                            value={item.expiry}
                            onChange={e => handleUpdateBulkCartField(idx, 'expiry', e.target.value)}
                            className="w-28 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded p-1 text-zinc-900 dark:text-white text-[11px]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={item.supplier || ''}
                            onChange={e => handleUpdateBulkCartField(idx, 'supplier', e.target.value)}
                            placeholder="Supplier"
                            className="w-24 bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded p-1 text-zinc-900 dark:text-white text-[11px]"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleRemoveBulkItem(idx)}
                            className="p-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center pt-2">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Total Items: <strong className="text-zinc-900 dark:text-white">{bulkCart.length}</strong> • Total Units: <strong className="text-emerald-400">{bulkCart.reduce((sum, i) => sum + i.qty, 0)}</strong>
            </div>

            <button
              onClick={handleCommitBulk}
              disabled={bulkCart.length === 0}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-2.5 rounded-lg disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/20"
            >
              <CheckCircle2 className="w-4 h-4" /> Commit Bulk Replenishment
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
