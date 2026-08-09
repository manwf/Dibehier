import React, { useState } from 'react';
import { Product, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency, downloadFile, parseCSV, parseExpiryDate, escapeCSVCell, isProductLowStock, getDisplayProducts } from '../lib/storage';
import { Package, Download, Upload, Plus, Search, Filter, Trash2, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';

interface ProductsPanelProps {
  products: Product[];
  settings: StoreSettings;
  onSaveProduct: (p: Omit<Product, 'id' | 'scrapped'>) => void;
  onImportCSV: (csvText: string, filename: string) => { added: number; errors: number; skipped: number };
  onRequestScrap: (p: Product) => void;
  onLogAction: (action: string, details: string) => void;
}

export const ProductsPanel: React.FC<ProductsPanelProps> = ({
  products,
  settings,
  onSaveProduct,
  onImportCSV,
  onRequestScrap,
  onLogAction,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [importStatus, setImportStatus] = useState<{ msg: string; type: 'success' | 'error' | 'loading' | '' }>({ msg: '', type: '' });

  // Add Product Form State
  const [prodName, setProdName] = useState('');
  const [prodGeneric, setProdGeneric] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodQty, setProdQty] = useState('');
  const [prodUOM, setProdUOM] = useState('Tablet');
  const [prodManufacturer, setProdManufacturer] = useState('');
  const [prodSupplier, setProdSupplier] = useState('');
  const [prodExpiry, setProdExpiry] = useState('');
  const [prodBatch, setProdBatch] = useState('');
  const [formError, setFormError] = useState('');

  const activeProducts = getDisplayProducts(products);
  const currency = settings.currency || 'ETB';

  const filteredProducts = activeProducts.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.generic && p.generic.toLowerCase().includes(q)) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      (p.manufacturer && p.manufacturer.toLowerCase().includes(q)) ||
      (p.batch && p.batch.toLowerCase().includes(q))
    );
  });

  const handleDownloadCSVTemplate = () => {
    const headers = 'Product Name,Generic Name,Barcode,Price,Quantity,Unit of Measure (UOM),Manufacturer,Supplier,Expiry Date (YYYY-MM-DD),Batch\n';
    const sample =
      'Paracetamol 500mg,Paracetamol,123456,25.00,100,Tablet,Pfizer,Pharma Distributors,2027-12-31,BATCH001\n' +
      'Amoxicillin 250mg,Amoxicillin,789012,45.00,50,Capsule,GSK,MediSource,2026-06-15,BATCH002\n' +
      'Vitamin C 1000mg,Vitamin C,345678,15.00,200,Tablet,Bayer,Health Distributors,2026-09-01,BATCH003\n';

    downloadFile(headers + sample, 'pharmapro_inventory_template.csv', 'text/csv');
    onLogAction('CSV Template', 'Downloaded CSV template');
  };

  const handleExportCurrentInventory = () => {
    if (activeProducts.length === 0) {
      alert('No active inventory items to export.');
      return;
    }

    const headers = ['Product Name', 'Generic Name', 'Barcode', 'Price', 'Quantity', 'Unit of Measure (UOM)', 'Manufacturer', 'Supplier', 'Expiry Date (YYYY-MM-DD)', 'Batch'];
    let csv = headers.map(escapeCSVCell).join(',') + '\n';

    activeProducts.forEach(p => {
      const row = [
        escapeCSVCell(p.name),
        escapeCSVCell(p.generic || ''),
        escapeCSVCell(p.barcode || ''),
        escapeCSVCell(p.price || 0),
        escapeCSVCell(p.qty || 0),
        escapeCSVCell(p.uom || 'Tablet'),
        escapeCSVCell(p.manufacturer || ''),
        escapeCSVCell(p.supplier || ''),
        escapeCSVCell(p.expiry || ''),
        escapeCSVCell(p.batch || '')
      ];
      csv += row.join(',') + '\n';
    });

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `pharmapro_inventory_export_${dateStr}.csv`;
    downloadFile(csv, filename, 'text/csv');
    onLogAction('Export Inventory', `Exported ${activeProducts.length} items to ${filename}`);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      setImportStatus({ msg: '⚠️ Please save Excel files as CSV (.csv) before importing.', type: 'error' });
      e.target.value = '';
      return;
    }

    setImportStatus({ msg: `⏳ Reading CSV file: ${file.name}...`, type: 'loading' });

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        const res = onImportCSV(text, file.name);

        if (res.added > 0) {
          let msg = `✅ Successfully imported ${res.added} products!`;
          if (res.skipped > 0) msg += ` (${res.skipped} duplicates skipped)`;
          setImportStatus({ msg, type: 'success' });
        } else {
          let msg = 'No products were imported.';
          if (res.errors > 0) msg += ` ${res.errors} rows had errors.`;
          if (res.skipped > 0) msg += ` ${res.skipped} duplicates skipped.`;
          setImportStatus({ msg, type: 'error' });
        }
      } catch (err: any) {
        setImportStatus({ msg: `❌ CSV Error: ${err.message}`, type: 'error' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!prodName.trim() || !prodPrice || !prodManufacturer.trim() || !prodExpiry) {
      setFormError('Please fill all required fields (*)');
      return;
    }

    const priceNum = parseFloat(prodPrice);
    const qtyNum = parseInt(prodQty) || 0;

    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError('Price must be a valid positive number');
      return;
    }

    onSaveProduct({
      name: prodName.trim(),
      generic: prodGeneric.trim(),
      barcode: prodBarcode.trim(),
      price: priceNum,
      qty: qtyNum,
      uom: prodUOM,
      manufacturer: prodManufacturer.trim(),
      supplier: prodSupplier.trim(),
      expiry: prodExpiry,
      batch: prodBatch.trim()
    });

    // Reset Form
    setProdName('');
    setProdGeneric('');
    setProdBarcode('');
    setProdPrice('');
    setProdQty('');
    setProdManufacturer('');
    setProdSupplier('');
    setProdExpiry('');
    setProdBatch('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* HEADER & ACTION BUTTONS */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-400" />
            <span>Products Catalog</span>
          </h2>
          <span className="text-xs bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-0.5 rounded-full font-semibold border border-zinc-200 dark:border-white/10">
            {searchQuery ? `${filteredProducts.length} / ${activeProducts.length}` : activeProducts.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDownloadCSVTemplate}
            className="bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Template
          </button>
          <button
            onClick={handleExportCurrentInventory}
            className="bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/30 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <label className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-600/20">
            <Upload className="w-3.5 h-3.5" /> Import CSV
            <input type="file" accept=".csv,.txt" onChange={handleFileSelect} className="hidden" />
          </label>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-3.5 h-3.5" /> {showAddForm ? 'Cancel' : 'Add Product'}
          </button>
        </div>
      </div>

      {/* IMPORT STATUS BANNER */}
      {importStatus.msg && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            importStatus.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : importStatus.type === 'error'
              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
          }`}
        >
          {importStatus.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{importStatus.msg}</span>
        </div>
      )}

      {/* DRAG & DROP CSV BOX */}
      <div
        onClick={() => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.csv,.txt';
          input.onchange = (e: any) => handleFileSelect(e);
          input.click();
        }}
        className="border-2 border-dashed border-zinc-300 dark:border-white/15 hover:border-indigo-500 bg-zinc-100 dark:bg-[#0d0d10] hover:bg-indigo-950/10 p-4 rounded-xl text-center cursor-pointer transition"
      >
        <Upload className="w-6 h-6 text-indigo-400 mx-auto mb-1" />
        <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Click or Drag & Drop CSV File</h3>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
          Columns: Product Name, Generic Name, Barcode, Price, Quantity, UOM, Manufacturer, Supplier, Expiry Date (YYYY-MM-DD), Batch
        </p>
      </div>

      {/* ADD PRODUCT FORM */}
      {showAddForm && (
        <form onSubmit={handleSaveProductSubmit} className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 p-4 rounded-xl space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-indigo-400" /> New Product Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Product Name *</label>
              <input
                type="text"
                value={prodName}
                onChange={e => setProdName(e.target.value)}
                placeholder="e.g. Paracetamol 500mg"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Generic Name</label>
              <input
                type="text"
                value={prodGeneric}
                onChange={e => setProdGeneric(e.target.value)}
                placeholder="e.g. Paracetamol"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Barcode</label>
              <input
                type="text"
                value={prodBarcode}
                onChange={e => setProdBarcode(e.target.value)}
                placeholder="Optional"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Price ({currency}) *</label>
              <input
                type="number"
                step="0.01"
                value={prodPrice}
                onChange={e => setProdPrice(e.target.value)}
                placeholder="0.00"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Quantity *</label>
              <input
                type="number"
                value={prodQty}
                onChange={e => setProdQty(e.target.value)}
                placeholder="0"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Unit of Measure</label>
              <select
                value={prodUOM}
                onChange={e => setProdUOM(e.target.value)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              >
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Strip">Strip</option>
                <option value="Bottle">Bottle</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Manufacturer *</label>
              <input
                type="text"
                value={prodManufacturer}
                onChange={e => setProdManufacturer(e.target.value)}
                placeholder="e.g. Pfizer"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Supplier</label>
              <input
                type="text"
                value={prodSupplier}
                onChange={e => setProdSupplier(e.target.value)}
                placeholder="e.g. Pharma Distributors"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Expiry Date *</label>
              <input
                type="date"
                value={prodExpiry}
                onChange={e => setProdExpiry(e.target.value)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Batch / Lot</label>
              <input
                type="text"
                value={prodBatch}
                onChange={e => setProdBatch(e.target.value)}
                placeholder="BATCH001"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs text-rose-400 font-semibold">{formError}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              💾 Save Product
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* SEARCH INPUT */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="🔍 Search products by name, generic, barcode, manufacturer, batch..."
          className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
        />
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 dark:bg-[#141419] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Generic</th>
              <th className="p-3">Barcode</th>
              <th className="p-3">Price</th>
              <th className="p-3">Qty</th>
              <th className="p-3">UOM</th>
              <th className="p-3">Manufacturer</th>
              <th className="p-3">Expiry</th>
              <th className="p-3">Batch</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-6 text-center text-zinc-500 italic">
                  {searchQuery ? `No products matching "${searchQuery}"` : 'No active products. Import CSV or click Add Product.'}
                </td>
              </tr>
            ) : (
              filteredProducts.map(p => {
                const days = daysUntilExpiry(p.expiry);
                const isLow = isProductLowStock(p, activeProducts, settings.lowStockThreshold || 5);
                const isExp = days < 0;

                return (
                  <tr key={p.id} className="hover:bg-white/[0.02] transition">
                    <td className="p-3 font-semibold text-zinc-900 dark:text-white">{p.name}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.generic || '-'}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">{p.barcode || '-'}</td>
                    <td className="p-3 font-medium text-emerald-400">{formatCurrency(p.price, currency)}</td>
                    <td className="p-3">
                      {isLow ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                          {p.qty} (Low)
                        </span>
                      ) : (
                        <span>{p.qty}</span>
                      )}
                    </td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.uom}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.manufacturer}</td>
                    <td className="p-3 font-mono text-[11px]">{p.expiry}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{p.batch || '-'}</td>
                    <td className="p-3">
                      {isExp ? (
                        <span className="text-rose-400 font-bold">🔴 Expired</span>
                      ) : days <= (settings.expiryHorizonDays || 90) ? (
                        <span className="text-amber-400 font-semibold">🟠 Expiring Soon</span>
                      ) : (
                        <span className="text-emerald-400">✅ Active</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => onRequestScrap(p)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded transition cursor-pointer"
                        title="Scrap Item"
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
    </div>
  );
};
