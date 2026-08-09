import React, { useState } from 'react';
import { Product, CartItem, SaleRecord, UserAccount, StoreSettings } from '../types';
import { daysUntilExpiry, formatCurrency } from '../lib/storage';
import { ShoppingCart, Plus, Trash2, CheckCircle2, FileText, History } from 'lucide-react';

interface SalesPanelProps {
  products: Product[];
  sales: SaleRecord[];
  currentUser: UserAccount;
  settings: StoreSettings;
  onCompleteSale: (cart: CartItem[], cashierName: string) => SaleRecord;
  onOpenReceipt: (sale: SaleRecord) => void;
}

export const SalesPanel: React.FC<SalesPanelProps> = ({
  products,
  sales,
  currentUser,
  settings,
  onCompleteSale,
  onOpenReceipt,
}) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProductName, setSelectedProductName] = useState('');
  const [selectedManufacturer, setSelectedManufacturer] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [saleQty, setSaleQty] = useState(1);
  const [saleError, setSaleError] = useState('');

  const currency = settings.currency || 'ETB';

  // Available non-scrapped, non-expired, in-stock products
  const availableProducts = products.filter(
    p => !p.scrapped && p.qty > 0 && daysUntilExpiry(p.expiry) >= 0
  );

  const uniqueProductNames = Array.from(new Set(availableProducts.map(p => p.name))).sort();

  const handleProductNameChange = (name: string) => {
    setSelectedProductName(name);
    setSelectedManufacturer('');
    setSelectedProductId('');
  };

  const matchingManufacturers = Array.from(
    new Set(
      availableProducts
        .filter(p => p.name === selectedProductName)
        .map(p => p.manufacturer)
    )
  ).sort();

  const handleManufacturerChange = (mfg: string) => {
    setSelectedManufacturer(mfg);
    setSelectedProductId('');
  };

  const matchingItems = availableProducts.filter(
    p => p.name === selectedProductName && p.manufacturer === selectedManufacturer
  );

  const handleAddToCart = () => {
    setSaleError('');

    if (!selectedProductName || !selectedManufacturer || !selectedProductId) {
      setSaleError('Please select Product Name, Manufacturer, and Batch/Item.');
      return;
    }

    const prodId = typeof selectedProductId === 'number' ? selectedProductId : parseInt(selectedProductId, 10);
    const product = availableProducts.find(p => p.id === prodId);

    if (!product) {
      setSaleError('Selected product is unavailable or expired.');
      return;
    }

    if (saleQty <= 0) {
      setSaleError('Quantity must be at least 1.');
      return;
    }

    const currentInCart = cart
      .filter(item => item.productId === product.id)
      .reduce((sum, item) => sum + item.qty, 0);

    if (currentInCart + saleQty > product.qty) {
      setSaleError(`Insufficient stock! Total in stock: ${product.qty}, already in cart: ${currentInCart}`);
      return;
    }

    const existingIndex = cart.findIndex(item => item.productId === product.id);
    if (existingIndex >= 0) {
      const updated = [...cart];
      updated[existingIndex].qty += saleQty;
      updated[existingIndex].total = updated[existingIndex].qty * updated[existingIndex].price;
      setCart(updated);
    } else {
      const newItem: CartItem = {
        productId: product.id,
        name: product.name,
        manufacturer: product.manufacturer,
        batch: product.batch || '-',
        qty: saleQty,
        price: product.price,
        uom: product.uom,
        total: saleQty * product.price
      };
      setCart([...cart, newItem]);
    }

    setSaleQty(1);
  };

  const handleRemoveFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      setSaleError('Cart is empty.');
      return;
    }

    const saleRecord = onCompleteSale(cart, currentUser.username);
    setCart([]);
    onOpenReceipt(saleRecord);
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);
  const recentSales = [...sales].sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* POS ENTRY FORM */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-indigo-400" />
          <span>Record New POS Sale</span>
        </h2>

        {saleError && (
          <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
            ⚠️ {saleError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Select Product *</label>
            <select
              value={selectedProductName}
              onChange={e => handleProductNameChange(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Choose Product --</option>
              {uniqueProductNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Manufacturer *</label>
            <select
              value={selectedManufacturer}
              onChange={e => handleManufacturerChange(e.target.value)}
              disabled={!selectedProductName}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Select --</option>
              {matchingManufacturers.map(mfg => (
                <option key={mfg} value={mfg}>{mfg}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Batch / Item *</label>
            <select
              value={selectedProductId}
              onChange={e => setSelectedProductId(e.target.value ? parseInt(e.target.value, 10) : '')}
              disabled={!selectedManufacturer}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Select --</option>
              {matchingItems.map(p => (
                <option key={p.id} value={p.id}>
                  Batch: {p.batch || 'Std'} ({p.qty} in stock @ {formatCurrency(p.price, currency)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Quantity *</label>
            <input
              type="number"
              min="1"
              value={saleQty}
              onChange={e => setSaleQty(parseInt(e.target.value, 10) || 1)}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500 font-bold text-center"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleAddToCart}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
          </div>
        </div>

        {/* CART TABLE */}
        <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Manufacturer</th>
                <th className="p-3">Batch</th>
                <th className="p-3">Qty</th>
                <th className="p-3">Price</th>
                <th className="p-3">Total</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
              {cart.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-zinc-500 italic">
                    Cart empty. Select product above and click Add Item.
                  </td>
                </tr>
              ) : (
                cart.map((item, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-semibold text-zinc-900 dark:text-white">{item.name}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{item.manufacturer}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{item.batch}</td>
                    <td className="p-3 font-bold text-zinc-800 dark:text-zinc-200">{item.qty} {item.uom}</td>
                    <td className="p-3">{formatCurrency(item.price, currency)}</td>
                    <td className="p-3 font-semibold text-emerald-400">{formatCurrency(item.total, currency)}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleRemoveFromCart(idx)}
                        className="p-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* CART SUMMARY FOOTER */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2">
          <div className="text-lg font-bold text-zinc-900 dark:text-white">
            Total Amount: <span className="text-emerald-400">{formatCurrency(cartTotal, currency)}</span>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={handleClearCart}
              disabled={cart.length === 0}
              className="flex-1 sm:flex-none bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              Clear Cart
            </button>
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-6 py-2.5 rounded-lg disabled:opacity-50 flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg shadow-emerald-600/20"
            >
              <CheckCircle2 className="w-4 h-4" /> Complete Sale
            </button>
          </div>
        </div>
      </div>

      {/* RECENT COMPLETED SALES LOG */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-3">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-400" />
          <span>Recent Sales Transactions</span>
        </h3>

        <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-[#0a0a0d] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
              <tr>
                <th className="p-3">Order ID</th>
                <th className="p-3">Items Purchased</th>
                <th className="p-3">Total Amount</th>
                <th className="p-3">Date & Time</th>
                <th className="p-3">Cashier</th>
                <th className="p-3 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
              {recentSales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-zinc-500 italic">
                    No recent sales recorded yet.
                  </td>
                </tr>
              ) : (
                recentSales.map(sale => (
                  <tr key={sale.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-bold text-indigo-400 font-mono">{sale.id}</td>
                    <td className="p-3 max-w-[200px] truncate" title={sale.items}>{sale.items}</td>
                    <td className="p-3 font-bold text-emerald-400">{formatCurrency(sale.total, currency)}</td>
                    <td className="p-3 text-zinc-500 dark:text-zinc-400">{sale.dateStr} {sale.timeStr}</td>
                    <td className="p-3">
                      <span className="bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded text-[11px] border border-amber-500/20 font-medium">
                        👤 {sale.cashier}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => onOpenReceipt(sale)}
                        className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold px-2.5 py-1 rounded flex items-center gap-1 mx-auto cursor-pointer"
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
  );
};
