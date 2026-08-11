/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { getLicenseStatus } from './lib/licensing';
import {
  AppData,
  UserAccount,
  ActivityLog,
  Product,
  CartItem,
  SaleRecord,
  StoreSettings,
  ReplenishCartItem,
} from './types';
import {
  loadAppData,
  saveAppData,
  loadUsersList,
  saveUsersList,
  loadActivityLogs,
  addActivityLog,
  parseCSV,
  parseExpiryDate,
  verifyPassword,
  generateDailyReportText,
  downloadFile,
} from './lib/storage';

import { Header } from './components/Header';
import { StatsGrid } from './components/StatsGrid';
import { AuthScreen } from './components/AuthScreen';
import { DashboardPanel } from './components/DashboardPanel';
import { ProductsPanel } from './components/ProductsPanel';
import { SalesPanel } from './components/SalesPanel';
import { InventoryCountPanel } from './components/InventoryCountPanel';
import { ReplenishPanel } from './components/ReplenishPanel';
import { ReportsPanel } from './components/ReportsPanel';
import { BackupPanel } from './components/BackupPanel';
import { ScrapPanel } from './components/ScrapPanel';
import { UsersPanel } from './components/UsersPanel';
import { ActivityPanel } from './components/ActivityPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { ReceiptModal } from './components/ReceiptModal';
import { PasswordModal, AdminResetPasswordModal } from './components/PasswordModal';
import { AILocationModal } from './components/AILocationModal';
import { ActivationScreen } from './components/ActivationScreen';

export default function App() {
  const [appData, setAppData] = useState<AppData>(loadAppData);
  const [usersList, setUsersList] = useState<UserAccount[]>(loadUsersList);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(loadActivityLogs);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  // Offline device-bound license gate. Native Android verifies the signed license.
  const [licenseChecked, setLicenseChecked] = useState(false);
  const [licenseActive, setLicenseActive] = useState(false);

  useEffect(() => {
    getLicenseStatus().then(status => {
      setLicenseActive(status.active);
      setLicenseChecked(true);
    });
  }, []);


  // Inactivity Auto-Logout State
  const [lastActivityTime, setLastActivityTime] = useState<number>(Date.now());
  const [remainingInactivitySeconds, setRemainingInactivitySeconds] = useState<number>(0);

  // Tab State
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Modal States
  const [receiptSale, setReceiptSale] = useState<SaleRecord | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordSubtext, setPasswordSubtext] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const [isAdminResetOpen, setIsAdminResetOpen] = useState(false);
  const [resetPreselectedUser, setResetPreselectedUser] = useState<string>('');
  const [aiLocationModalOpen, setAiLocationModalOpen] = useState(false);

  // User Activity Tracker for Inactivity Auto Logout
  useEffect(() => {
    const handleUserInteraction = () => {
      setLastActivityTime(Date.now());
    };

    window.addEventListener('mousemove', handleUserInteraction);
    window.addEventListener('keydown', handleUserInteraction);
    window.addEventListener('click', handleUserInteraction);
    window.addEventListener('scroll', handleUserInteraction);
    window.addEventListener('touchstart', handleUserInteraction);

    return () => {
      window.removeEventListener('mousemove', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      window.removeEventListener('click', handleUserInteraction);
      window.removeEventListener('scroll', handleUserInteraction);
      window.removeEventListener('touchstart', handleUserInteraction);
    };
  }, []);

  // Interval timer for Inactivity Auto-Logout and Auto-Report Schedule
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentUser && appData.settings) {
        const autoMins = appData.settings.autoLogoutMinutes ?? 15;
        if (autoMins > 0) {
          const elapsedSecs = Math.floor((Date.now() - lastActivityTime) / 1000);
          const limitSecs = autoMins * 60;
          const remaining = Math.max(0, limitSecs - elapsedSecs);
          setRemainingInactivitySeconds(remaining);

          if (remaining <= 0) {
            logAndSaveActivity('Auto Logout', `Logged out user "${currentUser.username}" automatically after ${autoMins} mins of inactivity`);
            setCurrentUser(null);
            alert(`⏰ You have been automatically logged out due to ${autoMins} minutes of inactivity.`);
            return;
          }
        } else {
          setRemainingInactivitySeconds(0);
        }
      }

      checkAndTriggerAutoDailyReport();
    }, 1000);

    return () => clearInterval(interval);
  }, [currentUser, appData.settings, lastActivityTime]);

  const handleToggleTheme = () => {
    const currentTheme = appData.settings?.theme || 'dark';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    const updated = {
      ...appData,
      settings: {
        ...appData.settings,
        theme: nextTheme
      }
    };
    updateAppDataState(updated);
  };

  const handleRequestResetAll = () => {
    promptPasswordProtectedAction(() => {
      const resetData: AppData = {
        products: [],
        sales: [],
        saleCounter: 0,
        settings: appData.settings
      };
      updateAppDataState(resetData);
      logAndSaveActivity('System Reset All', 'Reset all products, sales, and test data for clean application state');
      alert('🧹 System reset complete! All testing data wiped. App is now clean for production.');
    }, 'Enter security password to authorize wiping ALL data and resetting app to a clean state.');
  };

  const checkAndTriggerAutoDailyReport = () => {
    if (!appData.settings || !appData.settings.autoReportEnabled) return;

    const s = appData.settings;
    const now = new Date();
    const currentHours = String(now.getHours()).padStart(2, '0');
    const currentMinutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${currentHours}:${currentMinutes}`;
    const todayDateStr = now.toISOString().split('T')[0];

    const scheduledTimeStr = s.autoReportTime || '18:00';

    if (currentTimeStr >= scheduledTimeStr && s.lastAutoReportDate !== todayDateStr) {
      triggerDailyReportSharing(false);
    }
  };

  const triggerDailyReportSharing = (isManualTest = false) => {
    const text = generateDailyReportText(appData, currentUser);
    const s = appData.settings;
    const platform = s.autoReportPlatform || 'both';
    let phone = s.autoReportPhone || s.managerPhone || '';

    if (phone && phone.startsWith('0')) {
      phone = '251' + phone.substring(1);
    }

    if (platform === 'whatsapp' || platform === 'both') {
      const waUrl = phone
        ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      window.open(waUrl, '_blank');
    }

    if (platform === 'telegram' || platform === 'both') {
      const tgUrl = `https://t.me/share/url?url=&text=${encodeURIComponent(text)}`;
      window.open(tgUrl, '_blank');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (!isManualTest) {
      const updated = {
        ...appData,
        settings: { ...appData.settings, lastAutoReportDate: todayStr }
      };
      setAppData(updated);
      saveAppData(updated);
    }

    logAndSaveActivity('Auto Daily Report', `Triggered daily report sharing via ${platform}`);
  };

  const logAndSaveActivity = (action: string, details: string) => {
    addActivityLog(action, details, currentUser);
    setActivityLogs(loadActivityLogs());
  };

  const updateAppDataState = (updated: AppData) => {
    setAppData(updated);
    saveAppData(updated);
  };

  // Auth Handlers
  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    logAndSaveActivity('User Login', `User "${user.username}" logged in as ${user.role}`);
  };

  const handleSignupSuccess = (newUser: UserAccount) => {
    const updatedUsers = [...usersList, newUser];
    setUsersList(updatedUsers);
    saveUsersList(updatedUsers);
    logAndSaveActivity('Account Signup', `Created user account "${newUser.username}" (${newUser.role})`);
  };

  const handleLogout = () => {
    if (currentUser) {
      logAndSaveActivity('User Logout', `User "${currentUser.username}" logged out`);
    }
    setCurrentUser(null);
  };

  // Product Actions
  const handleSaveProduct = (pData: Omit<Product, 'id' | 'scrapped'>) => {
    const newProduct: Product = {
      ...pData,
      id: Date.now(),
      scrapped: false,
      createdAt: Date.now()
    };

    const updatedData: AppData = {
      ...appData,
      products: [...appData.products, newProduct]
    };

    updateAppDataState(updatedData);
    logAndSaveActivity('Add Product', `Added product "${newProduct.name}" (Qty: ${newProduct.qty})`);
  };

  const handleImportCSV = (csvText: string, filename: string) => {
    const rows = parseCSV(csvText);
    if (rows.length < 2) return { added: 0, errors: 1, skipped: 0 };

    const headers = rows[0].map(h => h.toLowerCase().trim());

    const findCol = (candidates: string[]) => {
      for (let i = 0; i < headers.length; i++) {
        const h = headers[i];
        for (const cand of candidates) {
          if (h === cand.toLowerCase()) return i;
        }
      }
      for (let i = 0; i < headers.length; i++) {
        const h = headers[i];
        for (const cand of candidates) {
          const c = cand.toLowerCase();
          if (h.includes(c) && c.length >= 3) return i;
        }
      }
      return -1;
    };

    const nameIdx = findCol(['product name', 'product', 'item name', 'name']);
    const genericIdx = findCol(['generic name', 'generic']);
    const barcodeIdx = findCol(['barcode', 'sku', 'upc', 'code']);
    const priceIdx = findCol(['price', 'cost', 'unit price', 'selling price', 'rate']);
    const qtyIdx = findCol(['quantity', 'qty', 'stock', 'units']);
    const uomIdx = findCol(['unit of measure (uom)', 'unit of measure', 'uom', 'unit']);
    const manufacturerIdx = findCol(['manufacturer', 'brand', 'company', 'vendor', 'maker']);
    const supplierIdx = findCol(['supplier', 'distributor']);
    const expiryIdx = findCol(['expiry date (yyyy-mm-dd)', 'expiry date', 'expiry', 'exp date', 'expiration']);
    const batchIdx = findCol(['batch/lot', 'batch number', 'batch no', 'batch', 'lot']);

    if (nameIdx === -1 || priceIdx === -1) return { added: 0, errors: 1, skipped: 0 };

    let added = 0;
    let errors = 0;
    let skipped = 0;

    const newProducts = [...appData.products];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length === 0 || cols.every(c => !c)) continue;

      try {
        const name = (cols[nameIdx] || '').trim();
        const generic = genericIdx >= 0 ? (cols[genericIdx] || '').trim() : '';
        const barcode = barcodeIdx >= 0 ? (cols[barcodeIdx] || '').trim() : '';

        const rawPrice = priceIdx >= 0 ? (cols[priceIdx] || '').replace(/[^0-9.,]/g, '').replace(',', '.') : '';
        const price = parseFloat(rawPrice) || 0;

        const rawQty = qtyIdx >= 0 ? (cols[qtyIdx] || '').replace(/[^0-9]/g, '') : '';
        const qty = parseInt(rawQty, 10) || 0;

        const uom = uomIdx >= 0 && cols[uomIdx] ? (cols[uomIdx] || '').trim() : 'Tablet';
        const manufacturer = manufacturerIdx >= 0 ? (cols[manufacturerIdx] || '').trim() : '';
        const supplier = supplierIdx >= 0 ? (cols[supplierIdx] || '').trim() : '';
        const batch = batchIdx >= 0 ? (cols[batchIdx] || '').trim() : '';
        const expiryRaw = expiryIdx >= 0 ? (cols[expiryIdx] || '').trim() : '';

        if (!name || price <= 0) {
          errors++;
          continue;
        }

        let expiry = '';
        if (expiryRaw) {
          const parsedDate = parseExpiryDate(expiryRaw);
          if (parsedDate) expiry = parsedDate;
          else {
            errors++;
            continue;
          }
        }

        const isDup = newProducts.some(p =>
          p.name.toLowerCase() === name.toLowerCase() &&
          (manufacturer ? p.manufacturer.toLowerCase() === manufacturer.toLowerCase() : true) &&
          (batch ? p.batch?.toLowerCase() === batch.toLowerCase() : true) &&
          !p.scrapped
        );

        if (isDup) {
          skipped++;
          continue;
        }

        newProducts.push({
          id: Date.now() + Math.floor(Math.random() * 1000) + i,
          name,
          generic: generic || '',
          barcode: barcode || '',
          price,
          qty,
          uom: uom || 'Tablet',
          manufacturer: manufacturer || 'Standard',
          supplier: supplier || '',
          expiry: expiry || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
          batch: batch || '',
          scrapped: false,
          createdAt: Date.now()
        });
        added++;
      } catch (err) {
        errors++;
      }
    }

    if (added > 0) {
      const updatedData: AppData = { ...appData, products: newProducts };
      updateAppDataState(updatedData);
      logAndSaveActivity('CSV Import', `Imported ${added} products from ${filename}`);
    }

    return { added, errors, skipped };
  };

  // Password-Protected Scrap Actions
  const promptPasswordProtectedAction = (action: () => void, subtext: string) => {
    setPendingAction(() => action);
    setPasswordSubtext(subtext);
    setPasswordModalOpen(true);
  };

  const handleConfirmPassword = (pwd: string): boolean => {
    if (verifyPassword(pwd, currentUser, usersList)) {
      if (pendingAction) pendingAction();
      setPendingAction(null);
      return true;
    }
    return false;
  };

  const handleRequestScrap = (p: Product) => {
    promptPasswordProtectedAction(() => {
      const updatedProds = appData.products.map(prod => prod.id === p.id ? { ...prod, scrapped: true } : prod);
      updateAppDataState({ ...appData, products: updatedProds });
      logAndSaveActivity('Scrap Product', `Scrapped product "${p.name}" (Qty: ${p.qty}) with password authorization`);
    }, `Enter security password to authorize scrapping "${p.name}".`);
  };

  const handleRequestUnscrap = (p: Product) => {
    promptPasswordProtectedAction(() => {
      const updatedProds = appData.products.map(prod => prod.id === p.id ? { ...prod, scrapped: false } : prod);
      updateAppDataState({ ...appData, products: updatedProds });
      logAndSaveActivity('Restore Product', `Restored product "${p.name}" from scrap with password authorization`);
    }, `Enter security password to restore "${p.name}" to active inventory.`);
  };

  const handleRequestScrapAllExpired = () => {
    promptPasswordProtectedAction(() => {
      let count = 0;
      const updatedProds = appData.products.map(p => {
        if (!p.scrapped && new Date(p.expiry).getTime() < new Date().setHours(0, 0, 0, 0)) {
          count++;
          return { ...p, scrapped: true };
        }
        return p;
      });
      updateAppDataState({ ...appData, products: updatedProds });
      logAndSaveActivity('Scrap All Expired', `Scrapped ${count} expired items at once with password authorization`);
    }, 'Enter security password to authorize scrapping ALL expired items.');
  };

  // POS Sales Completion
  const handleCompleteSale = (cart: CartItem[], cashierName: string): SaleRecord => {
    const updatedProducts = [...appData.products];

    cart.forEach(item => {
      const prod = updatedProducts.find(p => p.id === item.productId);
      if (prod) {
        prod.qty -= item.qty;
      }
    });

    const newCounter = (appData.saleCounter || 0) + 1;
    const orderId = 'ORD-' + String(newCounter).padStart(5, '0');
    const totalAmount = cart.reduce((sum, item) => sum + item.total, 0);
    const itemsSummary = cart.map(i => `${i.name} (${i.qty} ${i.uom || 'pcs'})`).join(', ');

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    const newSale: SaleRecord = {
      id: orderId,
      items: itemsSummary,
      itemDetails: [...cart],
      total: totalAmount,
      timestamp: Date.now(),
      dateStr: `${yyyy}-${mm}-${dd}`,
      timeStr: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      cashier: cashierName
    };

    const updatedData: AppData = {
      ...appData,
      products: updatedProducts,
      sales: [...appData.sales, newSale],
      saleCounter: newCounter
    };

    updateAppDataState(updatedData);
    logAndSaveActivity('Complete Sale', `Completed order ${orderId} for ${totalAmount.toFixed(2)} ${appData.settings.currency || 'ETB'}`);

    return newSale;
  };

  // Physical Count Audit
  const handleCommitSingleCount = (prodId: number, physicalQty: number, reason: string) => {
    const updatedProducts = appData.products.map(p => {
      if (p.id === prodId) {
        return { ...p, qty: physicalQty };
      }
      return p;
    });

    const targetProduct = appData.products.find(p => p.id === prodId);
    updateAppDataState({ ...appData, products: updatedProducts });
    logAndSaveActivity('Stock Audit Adjustment', `Adjusted stock for "${targetProduct?.name}" to ${physicalQty}. Note: ${reason || 'N/A'}`);
  };

  const handleCommitAllCounts = (pendingMap: Record<number, { physicalQty: number; reason: string }>) => {
    let count = 0;
    const updatedProducts = appData.products.map(p => {
      if (pendingMap[p.id] !== undefined && pendingMap[p.id].physicalQty !== p.qty) {
        count++;
        return { ...p, qty: pendingMap[p.id].physicalQty };
      }
      return p;
    });

    updateAppDataState({ ...appData, products: updatedProducts });
    logAndSaveActivity('Bulk Stock Audit', `Committed physical count adjustments for ${count} items`);
  };

  // Stock Replenishment
  const handleSingleReplenish = (
    prodId: number,
    addQty: number,
    newPrice?: number,
    newMfg?: string,
    batch?: string,
    expiry?: string,
    supplier?: string
  ) => {
    const product = appData.products.find(p => p.id === prodId);
    if (!product) return;

    const priceVaries = newPrice !== undefined && newPrice > 0 && newPrice !== product.price;
    const mfgVaries = newMfg !== undefined && newMfg.toLowerCase() !== (product.manufacturer || '').toLowerCase();

    let updatedProducts = [...appData.products];

    if (priceVaries || mfgVaries) {
      // Register separate product variant
      const newVariant: Product = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        name: product.name,
        generic: product.generic || '',
        barcode: product.barcode || '',
        price: newPrice !== undefined && newPrice > 0 ? newPrice : product.price,
        qty: addQty,
        uom: product.uom || 'pcs',
        manufacturer: newMfg || product.manufacturer || 'Standard',
        supplier: supplier || product.supplier || '',
        expiry: expiry || product.expiry || '',
        batch: batch || product.batch || '',
        scrapped: false,
        createdAt: Date.now()
      };
      updatedProducts.push(newVariant);
      logAndSaveActivity('Replenish Variant Created', `Registered new separate variant for "${product.name}" (+${addQty} units) due to price/manufacturer difference.`);
    } else {
      updatedProducts = updatedProducts.map(p => {
        if (p.id === prodId) {
          return {
            ...p,
            qty: p.qty + addQty,
            batch: batch || p.batch,
            expiry: expiry || p.expiry,
            supplier: supplier || p.supplier
          };
        }
        return p;
      });
      logAndSaveActivity('Replenish Stock', `Replenished "${product.name}" (+${addQty} units). New stock: ${product.qty + addQty}`);
    }

    updateAppDataState({ ...appData, products: updatedProducts });
  };

  const handleBulkReplenish = (items: ReplenishCartItem[]) => {
    let updatedProducts = [...appData.products];
    let totalUnits = 0;

    items.forEach(item => {
      const prod = updatedProducts.find(p => p.id === item.prodId);
      if (prod) {
        const addQty = item.qty || 0;
        const newPrice = item.price;
        const newMfg = (item.manufacturer || '').trim();

        const priceVaries = newPrice > 0 && newPrice !== prod.price;
        const mfgVaries = newMfg && newMfg.toLowerCase() !== (prod.manufacturer || '').toLowerCase();

        if (priceVaries || mfgVaries) {
          const newVariant: Product = {
            id: Date.now() + Math.floor(Math.random() * 10000) + Math.floor(Math.random() * 100),
            name: prod.name,
            generic: prod.generic || '',
            barcode: prod.barcode || '',
            price: newPrice > 0 ? newPrice : prod.price,
            qty: addQty,
            uom: prod.uom || 'pcs',
            manufacturer: newMfg || prod.manufacturer || 'Standard',
            supplier: item.supplier || prod.supplier || '',
            expiry: item.expiry || prod.expiry || '',
            batch: item.batch || prod.batch || '',
            scrapped: false,
            createdAt: Date.now()
          };
          updatedProducts.push(newVariant);
        } else {
          updatedProducts = updatedProducts.map(p => {
            if (p.id === item.prodId) {
              return {
                ...p,
                qty: p.qty + addQty,
                batch: item.batch || p.batch,
                expiry: item.expiry || p.expiry,
                supplier: item.supplier || p.supplier
              };
            }
            return p;
          });
        }
        totalUnits += addQty;
      }
    });

    updateAppDataState({ ...appData, products: updatedProducts });
    logAndSaveActivity('Bulk Replenish', `Committed bulk replenishment for ${items.length} items (${totalUnits} total units added)`);
  };

  // User Management Handlers
  const handleSaveNewUser = (uData: Omit<UserAccount, 'id'>) => {
    const newUser: UserAccount = {
      ...uData,
      id: 'u_' + Date.now()
    };
    const updated = [...usersList, newUser];
    setUsersList(updated);
    saveUsersList(updated);
    logAndSaveActivity('Create Staff Account', `Created account "${newUser.username}" (${newUser.role})`);
  };

  const handleToggleUserStatus = (username: string) => {
    const updated = usersList.map(u => {
      if (u.username === username) {
        const newStatus = u.status === 'Active' ? 'Suspended' : 'Active';
        return { ...u, status: newStatus as any };
      }
      return u;
    });
    setUsersList(updated);
    saveUsersList(updated);
    logAndSaveActivity('User Status Change', `Toggled user status for "${username}"`);
  };

  const handleDeleteUser = (username: string) => {
    if (username === 'admin') return;
    const updated = usersList.filter(u => u.username !== username);
    setUsersList(updated);
    saveUsersList(updated);
    logAndSaveActivity('Delete User', `Deleted user account "${username}"`);
  };

  const handleResetPasswordByAdmin = (targetUsername: string, newPwd: string, adminAuthPwd: string): boolean => {
    if (!verifyPassword(adminAuthPwd, currentUser, usersList)) return false;

    const updated = usersList.map(u => {
      if (u.username === targetUsername) {
        return { ...u, password: newPwd, lastPasswordChange: new Date().toISOString() };
      }
      return u;
    });

    setUsersList(updated);
    saveUsersList(updated);
    logAndSaveActivity('Password Reset', `Admin reset password for user "${targetUsername}"`);
    return true;
  };

  // Daily Report Quick Share Handlers
  const reportText = generateDailyReportText(appData, currentUser);

  const handleShareWhatsApp = () => {
    let phone = appData.settings.autoReportPhone || appData.settings.managerPhone || '';
    if (phone && phone.startsWith('0')) phone = '251' + phone.substring(1);
    const waUrl = phone
      ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(reportText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(reportText)}`;
    window.open(waUrl, '_blank');
  };

  const handleShareTelegram = () => {
    window.open(`https://t.me/share/url?url=&text=${encodeURIComponent(reportText)}`, '_blank');
  };

  const handleCopyReport = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(reportText).then(() => alert('📋 Daily report copied to clipboard!'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = reportText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      alert('📋 Daily report copied to clipboard!');
    }
  };

  const handleEmailReport = () => {
    const subject = `PharmaPro Daily Report - ${new Date().toLocaleDateString()}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reportText)}`;
  };

  if (!licenseChecked) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-[#0a0a0b] flex items-center justify-center text-zinc-500 dark:text-zinc-400 text-sm">
        Checking application activation...
      </div>
    );
  }

  if (!licenseActive) {
    return <ActivationScreen onActivated={() => setLicenseActive(true)} />;
  }

  if (!currentUser) {
    return (
      <AuthScreen
        usersList={usersList}
        onLoginSuccess={handleLoginSuccess}
        onSignupSuccess={handleSignupSuccess}
      />
    );
  }

  const tabs = [
    { id: 'dashboard', label: '📊 Dashboard' },
    { id: 'products', label: '📦 Products & CSV' },
    { id: 'sales', label: '🛒 Sales (POS)' },
    { id: 'inventory-count', label: '📋 Stock Audit' },
    { id: 'replenish', label: '🔄 Replenish' },
    { id: 'reports', label: '📈 Reports' },
    { id: 'backup', label: '🛡️ Backup & Share' },
    { id: 'scrap', label: '🗑️ Scrap' },
    { id: 'users', label: '👥 Users' },
    { id: 'activity', label: '📋 Activity' },
    { id: 'settings', label: '⚙️ Settings' },
  ];

  const isLight = appData.settings?.theme === 'light';

  return (
    <div className={`min-h-screen transition-colors duration-200 p-3 sm:p-5 ${isLight ? 'bg-zinc-100 text-zinc-900 theme-light' : 'bg-[#0a0a0b] text-zinc-200 dark'}`}>
      <div className="max-w-7xl mx-auto space-y-4">
        {/* HEADER */}
        <Header
          currentUser={currentUser}
          settings={appData.settings}
          remainingInactivitySeconds={remainingInactivitySeconds}
          onToggleTheme={handleToggleTheme}
          onLogout={handleLogout}
          onOpenAILocation={() => setAiLocationModalOpen(true)}
        />

        {/* STATS GRID */}
        <StatsGrid
          products={appData.products}
          sales={appData.sales}
          settings={appData.settings}
        />

        {/* RESPONSIVE HORIZONTAL TAB NAVIGATION */}
        <div className="flex gap-1.5 bg-white dark:bg-[#0d0d10] p-1.5 rounded-xl border border-zinc-200 dark:border-white/10 overflow-x-auto whitespace-nowrap scrollbar-none shadow-sm">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB PANELS CONTENT */}
        <main className="min-h-[400px]">
          {activeTab === 'dashboard' && (
            <DashboardPanel
              products={appData.products}
              sales={appData.sales}
              activityLogs={activityLogs}
              settings={appData.settings}
              onSwitchTab={setActiveTab}
            />
          )}

          {activeTab === 'products' && (
            <ProductsPanel
              products={appData.products}
              settings={appData.settings}
              onSaveProduct={handleSaveProduct}
              onImportCSV={handleImportCSV}
              onRequestScrap={handleRequestScrap}
              onLogAction={logAndSaveActivity}
            />
          )}

          {activeTab === 'sales' && (
            <SalesPanel
              products={appData.products}
              sales={appData.sales}
              currentUser={currentUser}
              settings={appData.settings}
              onCompleteSale={handleCompleteSale}
              onOpenReceipt={setReceiptSale}
            />
          )}

          {activeTab === 'inventory-count' && (
            <InventoryCountPanel
              products={appData.products}
              settings={appData.settings}
              onCommitSingleCount={handleCommitSingleCount}
              onCommitAllCounts={handleCommitAllCounts}
            />
          )}

          {activeTab === 'replenish' && (
            <ReplenishPanel
              products={appData.products}
              settings={appData.settings}
              onSingleReplenish={handleSingleReplenish}
              onBulkReplenish={handleBulkReplenish}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsPanel
              products={appData.products}
              sales={appData.sales}
              settings={appData.settings}
              onShareWhatsApp={handleShareWhatsApp}
              onShareTelegram={handleShareTelegram}
              onCopyReport={handleCopyReport}
              onEmailReport={handleEmailReport}
              onOpenReceipt={setReceiptSale}
            />
          )}

          {activeTab === 'backup' && (
            <BackupPanel
              appData={appData}
              usersList={usersList}
              currentUser={currentUser}
              settings={appData.settings}
              dailyReportText={reportText}
              onRestoreData={updateAppDataState}
              onUpdateSettings={newS => updateAppDataState({ ...appData, settings: { ...appData.settings, ...newS } })}
              onTriggerAutoReport={triggerDailyReportSharing}
              onLogAction={logAndSaveActivity}
              onRequestResetAll={handleRequestResetAll}
            />
          )}

          {activeTab === 'scrap' && (
            <ScrapPanel
              products={appData.products}
              settings={appData.settings}
              onRequestScrap={handleRequestScrap}
              onRequestUnscrap={handleRequestUnscrap}
              onRequestScrapAllExpired={handleRequestScrapAllExpired}
            />
          )}

          {activeTab === 'users' && (
            <UsersPanel
              usersList={usersList}
              currentUser={currentUser}
              onSaveNewUser={handleSaveNewUser}
              onToggleUserStatus={handleToggleUserStatus}
              onDeleteUser={handleDeleteUser}
              onOpenResetPasswordModal={(uName) => {
                setResetPreselectedUser(uName || '');
                setIsAdminResetOpen(true);
              }}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityPanel logs={activityLogs} />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              settings={appData.settings}
              onSaveSettings={s => {
                updateAppDataState({ ...appData, settings: s });
                logAndSaveActivity('Update Settings', `Saved store configuration for ${s.storeName}`);
              }}
              onRequestResetAll={handleRequestResetAll}
            />
          )}
        </main>
      </div>

      {/* MODALS */}
      <ReceiptModal
        sale={receiptSale}
        settings={appData.settings}
        onClose={() => setReceiptSale(null)}
      />

      <PasswordModal
        isOpen={passwordModalOpen}
        subtext={passwordSubtext}
        onConfirm={handleConfirmPassword}
        onClose={() => setPasswordModalOpen(false)}
      />

      <AdminResetPasswordModal
        isOpen={isAdminResetOpen}
        usersList={usersList}
        preselectedUsername={resetPreselectedUser}
        onResetPassword={handleResetPasswordByAdmin}
        onClose={() => setIsAdminResetOpen(false)}
      />

      <AILocationModal
        isOpen={aiLocationModalOpen}
        onClose={() => setAiLocationModalOpen(false)}
        settings={appData.settings}
        onLogAction={(act, det) => logAndSaveActivity(act, det)}
      />
    </div>
  );
}
