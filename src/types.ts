export type UserRole = 'Administrator' | 'Pharmacist' | 'Cashier' | 'Inventory Manager' | 'Viewer';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: 'Active' | 'Suspended';
  lastLogin: string;
  password?: string;
  createdAt?: string;
  lastPasswordChange?: string;
}

export interface Product {
  id: number;
  name: string;
  generic?: string;
  barcode?: string;
  price: number;
  qty: number;
  uom: string; // e.g. Tablet, Capsule, Strip, Bottle, Other
  manufacturer: string;
  supplier?: string;
  expiry: string; // YYYY-MM-DD
  batch?: string;
  scrapped: boolean;
  scrappedAt?: string | null;
  scrappedReason?: string | null;
  createdAt?: number;
}

export interface CartItem {
  productId: number;
  name: string;
  manufacturer: string;
  batch: string;
  qty: number;
  price: number;
  uom: string;
  total: number;
}

export interface SaleRecord {
  id: string; // e.g. ORD-00001
  items: string;
  itemDetails: CartItem[];
  total: number;
  timestamp: number;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM:SS
  cashier: string;
}

export interface StoreSettings {
  storeName: string;
  branch: string;
  phone: string;
  email: string;
  currency: string;
  lowStockThreshold: number;
  expiryHorizonDays: number;
  managerPhone: string;
  receiptFooter: string;
  address?: string;
  googleMapsUrl?: string;
  autoReportEnabled: boolean;
  autoReportTime: string;
  autoReportPlatform: 'both' | 'whatsapp' | 'telegram';
  autoReportPhone: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  lastAutoReportDate?: string;
  theme?: 'dark' | 'light';
  autoLogoutMinutes?: number;
}

export interface ActivityLog {
  time: string;
  date: string;
  user: string;
  role: string;
  action: string;
  details: string;
}

export interface AppData {
  products: Product[];
  sales: SaleRecord[];
  saleCounter: number;
  settings: StoreSettings;
}

export interface SalesFilter {
  preset: 'today' | 'yesterday' | 'thisWeek' | 'thisMonth' | 'last30Days' | 'ytd' | 'custom' | 'allTime';
  startDate: string;
  endDate: string;
}

export interface ReplenishCartItem {
  prodId: number;
  qty: number;
  price: number;
  manufacturer: string;
  batch: string;
  expiry: string;
  supplier: string;
}
