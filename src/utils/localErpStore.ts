import {
  calculateCartTotals,
  computeNewCump,
  DOCUMENT_PREFIXES,
} from './fiscal';

export const STORAGE_KEY = 'trans_stats_db_v1';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoredCompanySettings {
  id: number;
  name: string;
  tradeName: string;
  legalForm: string;
  activity: string;
  address: string;
  wilaya: string;
  phone: string;
  email: string;
  website: string;
  nif: string;
  nis: string;
  rc: string;
  ai: string;
  rib: string;
  tin: string;
  capitalSocial: number;
  defaultTvaRate: number;
  timbreEnabled: boolean;
  currency: string;
  plan: string;
  trialDaysLeft: number;
  invoiceFooter: string;
  ticketFooter: string;
}

export interface StoredCategory {
  id: number;
  name: string;
  nameAr: string;
  color: string;
}

export interface StoredUnit {
  id: number;
  name: string;
  symbol: string;
}

export interface StoredArticle {
  id: number;
  designation: string;
  designationAr: string;
  reference: string;
  barcode: string;
  categoryId: number | null;
  unitId: number | null;
  unitsPerCarton: number;
  cartonsPerPalette: number;
  purchasePrice: number;
  cump: number;
  salePrice: number;
  semiWholesalePrice: number;
  wholesalePrice: number;
  superWholesalePrice: number;
  tvaRate: number;
  stock: number;
  minStock: number;
  lotNumber: string;
  expiryDate: string;
  isFavorite: boolean;
  active: boolean;
  createdAt: string;
}

export interface StoredParty {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  wilaya: string;
  nif: string;
  nis: string;
  rc: string;
  ai: string;
  rib: string;
  tin: string;
  priceTier?: string;
  initialDebt: number;
  currentDebt: number;
  advanceBalance: number;
  isDefault?: boolean;
  createdAt: string;
}

export interface StoredSaleItem {
  id: number;
  articleId: number | null;
  designation: string;
  reference: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tvaRate: number;
  isGift: boolean;
  totalHT: number;
  totalTTC: number;
}

export interface StoredSale {
  id: number;
  reference: string;
  customerId: number | null;
  customerName: string;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  status: string;
  notes: string;
  cashier: string;
  createdAt: string;
  items: StoredSaleItem[];
}

export interface StoredPurchaseItem {
  id: number;
  articleId: number | null;
  designation: string;
  reference: string;
  quantity: number;
  unitCost: number;
  tvaRate: number;
  totalHT: number;
  totalTTC: number;
}

export interface StoredPurchase {
  id: number;
  reference: string;
  supplierId: number | null;
  supplierName: string;
  subtotalHT: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paidAmount: number;
  paymentMethod: string;
  status: string;
  notes: string;
  createdAt: string;
  items: StoredPurchaseItem[];
}

export interface StoredDocumentItem {
  id: number;
  articleId: number | null;
  designation: string;
  reference: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tvaRate: number;
  totalHT: number;
  totalTTC: number;
}

export interface StoredDocument {
  id: number;
  reference: string;
  type: string;
  customerId: number | null;
  customerName: string;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paymentMethod: string;
  status: string;
  dueDate: string;
  notes: string;
  convertedFrom: string;
  createdAt: string;
  items: StoredDocumentItem[];
}

export interface StoredStockMovement {
  id: number;
  articleId: number;
  articleDesignation: string;
  articleReference: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost: number;
  reference: string;
  reason: string;
  warehouseName: string;
  createdAt: string;
}

export interface StoredCashRegister {
  id: number;
  name: string;
  method: string;
  balance: number;
  isDefault: boolean;
}

export interface StoredCashTransaction {
  id: number;
  registerId: number;
  reference: string;
  type: string;
  category: string;
  amount: number;
  balanceAfter: number;
  paymentMethod: string;
  party: string;
  description: string;
  user: string;
  createdAt: string;
}

export interface StoredCharge {
  id: number;
  reference: string;
  category: string;
  label: string;
  amount: number;
  paymentMethod: string;
  date: string;
  notes: string;
  createdAt: string;
}

export interface StoredDriver {
  id: number;
  code: string;
  name: string;
  phone: string;
  vehicle: string;
  plateNumber: string;
  zone: string;
  status: string;
  deliveries: number;
  totalLoaded: number;
  lat: number;
  lng: number;
}

export interface StoredWarehouse {
  id: number;
  code: string;
  name: string;
  address: string;
  wilaya: string;
  manager: string;
  capacity: number;
  isPrimary: boolean;
}

export interface StoredWarehouseTransfer {
  id: number;
  reference: string;
  fromWarehouse: string;
  toWarehouse: string;
  articleName: string;
  quantity: number;
  status: string;
  createdAt: string;
}

export interface StoredDeliveryRoute {
  id: number;
  reference: string;
  driverName: string;
  zone: string;
  stopsCount: number;
  completed: number;
  totalAmount: number;
  status: string;
  date: string;
}

export interface StoredServiceItem {
  id: number;
  code: string;
  name: string;
  category: string;
  price: number;
  durationMin: number;
  tvaRate: number;
}

export interface StoredServiceSchedule {
  id: number;
  reference: string;
  serviceName: string;
  customerName: string;
  technician: string;
  date: string;
  time: string;
  status: string;
  amount: number;
}

export interface StoredProductionRecipe {
  id: number;
  code: string;
  name: string;
  outputProduct: string;
  outputQuantity: number;
  rawMaterialsJson: string;
  laborCost: number;
  estimatedCost: number;
}

export interface StoredProductionOrder {
  id: number;
  reference: string;
  recipeId: number;
  productName: string;
  quantity: number;
  totalCost: number;
  status: string;
  operator: string;
  startedAt: string;
  completedAt: string | null;
}

export interface StoredProductionLoss {
  id: number;
  reference: string;
  orderRef: string;
  material: string;
  quantity: number;
  unitCost: number;
  totalLoss: number;
  reason: string;
  createdAt: string;
}

export interface StoredProductReturn {
  id: number;
  reference: string;
  partyType: string;
  partyName: string;
  articleName: string;
  quantity: number;
  amount: number;
  reason: string;
  status: string;
  createdAt: string;
}

export interface LocalErpDatabase {
  version: number;
  createdAt: string;
  updatedAt: string;
  seq: number;
  settings: StoredCompanySettings;
  categories: StoredCategory[];
  units: StoredUnit[];
  articles: StoredArticle[];
  customers: StoredParty[];
  suppliers: StoredParty[];
  sales: StoredSale[];
  purchases: StoredPurchase[];
  documents: StoredDocument[];
  stockMovements: StoredStockMovement[];
  cashRegisters: StoredCashRegister[];
  cashTransactions: StoredCashTransaction[];
  charges: StoredCharge[];
  drivers: StoredDriver[];
  warehouses: StoredWarehouse[];
  transfers: StoredWarehouseTransfer[];
  routes: StoredDeliveryRoute[];
  serviceCatalog: StoredServiceItem[];
  serviceSchedules: StoredServiceSchedule[];
  recipes: StoredProductionRecipe[];
  productionOrders: StoredProductionOrder[];
  productionLosses: StoredProductionLoss[];
  returns: StoredProductReturn[];
}

export function createBlankDatabase(): LocalErpDatabase {
  const now = new Date().toISOString();
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    seq: 100,
    settings: {
      id: 1,
      name: 'Mon entreprise',
      tradeName: 'Trans Stats',
      legalForm: 'SARL',
      activity: '',
      address: '',
      wilaya: '16 - Alger',
      phone: '',
      email: '',
      website: '',
      nif: '',
      nis: '',
      rc: '',
      ai: '',
      rib: '',
      tin: '',
      capitalSocial: 0,
      defaultTvaRate: 19,
      timbreEnabled: true,
      currency: 'DZD',
      plan: 'FULL',
      trialDaysLeft: 14,
      invoiceFooter: 'Arrêté la présente facture à la somme de :',
      ticketFooter: 'Merci pour votre visite !',
    },
    categories: [
      { id: 1, name: 'Agroalimentaire', nameAr: 'مواد غذائية', color: '#3b82f6' },
      { id: 2, name: 'Boissons & Eaux', nameAr: 'مشروبات ومياه', color: '#0ea5e9' },
      { id: 3, name: 'Hygiène & Entretien', nameAr: 'تنظيف وعناية', color: '#16a34a' },
      { id: 4, name: 'Électronique & POS', nameAr: 'إلكترونيك', color: '#6d28d9' },
      { id: 5, name: 'Matériaux & Emballage', nameAr: 'تغليف ومواد', color: '#f97316' },
    ],
    units: [
      { id: 1, name: 'Unité', symbol: 'U' },
      { id: 2, name: 'Kilogramme', symbol: 'KG' },
      { id: 3, name: 'Litre', symbol: 'L' },
      { id: 4, name: 'Carton', symbol: 'CTN' },
    ],
    articles: [],
    customers: [],
    suppliers: [],
    sales: [],
    purchases: [],
    documents: [],
    stockMovements: [],
    cashRegisters: [
      { id: 1, name: 'Caisse Principale (Espèces)', method: 'Espèces', balance: 0, isDefault: true },
      { id: 2, name: 'TPE / Carte Bancaire', method: 'Carte bancaire', balance: 0, isDefault: false },
      { id: 3, name: 'BaridiMob / Paiement Mobile', method: 'Paiement mobile', balance: 0, isDefault: false },
      { id: 4, name: 'Portefeuille Chèques', method: 'Chèque', balance: 0, isDefault: false },
      { id: 5, name: 'Compte Bancaire (Virement)', method: 'Virement', balance: 0, isDefault: false },
    ],
    cashTransactions: [],
    charges: [],
    drivers: [],
    warehouses: [],
    transfers: [],
    routes: [],
    serviceCatalog: [],
    serviceSchedules: [],
    recipes: [],
    productionOrders: [],
    productionLosses: [],
    returns: [],
  };
}

function nextRef(prefix: string, count: number): string {
  const year = new Date().getFullYear();
  return `${prefix}${year}-${String(count + 1).padStart(4, '0')}`;
}

export class LocalErpStore {
  private storage: StorageAdapter;

  constructor(storage?: StorageAdapter) {
    if (storage) {
      this.storage = storage;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.storage = window.localStorage;
    } else {
      const mem = new Map<string, string>();
      this.storage = {
        getItem: (k) => mem.get(k) ?? null,
        setItem: (k, v) => {
          mem.set(k, v);
        },
        removeItem: (k) => {
          mem.delete(k);
        },
      };
    }
  }

  public load(): LocalErpDatabase {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        const blank = createBlankDatabase();
        this.save(blank);
        return blank;
      }
      const parsed = JSON.parse(raw) as Partial<LocalErpDatabase>;
      const base = createBlankDatabase();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        categories: Array.isArray(parsed.categories) ? parsed.categories : base.categories,
        units: Array.isArray(parsed.units) ? parsed.units : base.units,
        cashRegisters:
          Array.isArray(parsed.cashRegisters) && parsed.cashRegisters.length > 0
            ? parsed.cashRegisters
            : base.cashRegisters,
      };
    } catch {
      const blank = createBlankDatabase();
      this.save(blank);
      return blank;
    }
  }

  public save(db: LocalErpDatabase): void {
    db.updatedAt = new Date().toISOString();
    this.storage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  public resetToBlank(): LocalErpDatabase {
    const blank = createBlankDatabase();
    this.save(blank);
    return blank;
  }

  public importDatabase(jsonText: string): LocalErpDatabase {
    const parsed = JSON.parse(jsonText) as Partial<LocalErpDatabase>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      throw new Error('Fichier de sauvegarde invalide');
    }
    const base = createBlankDatabase();
    const merged: LocalErpDatabase = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...parsed.settings },
      updatedAt: new Date().toISOString(),
    };
    this.save(merged);
    return merged;
  }

  public getCacheStats() {
    const raw = this.storage.getItem(STORAGE_KEY) || '';
    const db = this.load();
    return {
      bytes: raw.length * 2,
      updatedAt: db.updatedAt,
      counts: {
        articles: db.articles.length,
        customers: db.customers.length,
        suppliers: db.suppliers.length,
        sales: db.sales.length,
        purchases: db.purchases.length,
        documents: db.documents.length,
        movements: db.stockMovements.length,
        transactions: db.cashTransactions.length,
        charges: db.charges.length,
      },
    };
  }

  private nextId(db: LocalErpDatabase): number {
    db.seq = (db.seq || 100) + 1;
    return db.seq;
  }

  private hydrateArticle(db: LocalErpDatabase, a: StoredArticle) {
    const category = db.categories.find((c) => c.id === a.categoryId) || null;
    const unit = db.units.find((u) => u.id === a.unitId) || null;
    return { ...a, category, unit };
  }

  public handleRequest(
    method: string,
    urlPath: string,
    body?: unknown
  ): { status: number; data: unknown } {
    const upperMethod = method.toUpperCase();
    const [pathname, queryStr] = urlPath.split('?');
    const params = new URLSearchParams(queryStr || '');
    const db = this.load();
    const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

    // 1. Bootstrap
    if (upperMethod === 'GET' && pathname === '/api/bootstrap') {
      const lowStockArticles = db.articles.filter((a) => a.active && a.stock <= a.minStock);
      const alerts = lowStockArticles.map((a) => ({
        id: `low-${a.id}`,
        title: `Stock faible : ${a.designation}`,
        detail: `${a.stock} restant(s) (seuil min: ${a.minStock})`,
        type: a.stock === 0 ? 'error' : 'warning',
        route: '/stock',
      }));
      return {
        status: 200,
        data: {
          settings: db.settings,
          categories: db.categories,
          units: db.units,
          registers: db.cashRegisters,
          lowStockCount: lowStockArticles.length,
          pendingOrders: db.productionOrders.filter((o) => o.status === 'En cours').length,
          alerts,
        },
      };
    }

    // 2. Dashboard
    if (upperMethod === 'GET' && pathname === '/api/dashboard') {
      const totalSales = db.sales.reduce((acc, s) => acc + s.totalTTC, 0);
      const totalPurchases = db.purchases.reduce((acc, p) => acc + p.totalTTC, 0);
      const totalCash = db.cashRegisters.reduce((acc, r) => acc + r.balance, 0);
      const totalReceivables = db.customers.reduce((acc, c) => acc + c.currentDebt, 0);
      const totalCharges = db.charges.reduce((acc, c) => acc + c.amount, 0);

      const chartData: { date: string; label: string; ventes: number; achats: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const isoDay = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
        const daySales = db.sales
          .filter((s) => s.createdAt.slice(0, 10) === isoDay)
          .reduce((sum, s) => sum + s.totalTTC, 0);
        const dayPurchases = db.purchases
          .filter((p) => p.createdAt.slice(0, 10) === isoDay)
          .reduce((sum, p) => sum + p.totalTTC, 0);
        chartData.push({
          date: isoDay,
          label,
          ventes: Math.round(daySales),
          achats: Math.round(dayPurchases),
        });
      }

      const lowStock = db.articles
        .filter((a) => a.stock <= a.minStock)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 6);

      const productStats = new Map<
        string,
        { reference: string; designation: string; qty: number; revenue: number }
      >();
      for (const s of db.sales) {
        for (const item of s.items) {
          const cur = productStats.get(item.reference) || {
            reference: item.reference,
            designation: item.designation,
            qty: 0,
            revenue: 0,
          };
          cur.qty += item.quantity;
          cur.revenue += item.totalTTC;
          productStats.set(item.reference, cur);
        }
      }
      const topProducts = Array.from(productStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      const recentActivity = [
        ...db.sales.slice(0, 4).map((s) => ({
          id: `sale-${s.id}`,
          reference: s.reference,
          title: `Vente ${s.reference}`,
          subtitle: `${s.customerName} · ${s.paymentMethod}`,
          amount: s.totalTTC,
          type: 'sale',
          createdAt: s.createdAt,
        })),
        ...db.purchases.slice(0, 3).map((p) => ({
          id: `pur-${p.id}`,
          reference: p.reference,
          title: `Achat ${p.reference}`,
          subtitle: `${p.supplierName} · ${p.paymentMethod}`,
          amount: p.totalTTC,
          type: 'purchase',
          createdAt: p.createdAt,
        })),
        ...db.stockMovements.slice(0, 3).map((m) => ({
          id: `mov-${m.id}`,
          reference: m.reference || `MVT-${m.id}`,
          title: `${m.type} stock · ${m.articleDesignation}`,
          subtitle: `${m.quantity} unités · ${m.reason}`,
          amount: m.quantity * m.unitCost,
          type: 'stock',
          createdAt: m.createdAt,
        })),
      ]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 7);

      return {
        status: 200,
        data: {
          kpis: {
            totalSales,
            totalPurchases,
            totalCash,
            totalReceivables,
            totalCharges,
            salesCount: db.sales.length,
            articlesCount: db.articles.length,
            lowStockCount: lowStock.length,
          },
          chartData,
          lowStock,
          topProducts,
          recentActivity,
        },
      };
    }

    // 3. Global Search
    if (upperMethod === 'GET' && pathname === '/api/search') {
      const q = (params.get('q') || '').trim().toLowerCase();
      if (!q) {
        return { status: 200, data: { articles: [], customers: [], suppliers: [], sales: [], documents: [] } };
      }
      return {
        status: 200,
        data: {
          articles: db.articles
            .filter(
              (a) =>
                a.designation.toLowerCase().includes(q) ||
                a.reference.toLowerCase().includes(q) ||
                a.barcode.toLowerCase().includes(q)
            )
            .slice(0, 6),
          customers: db.customers
            .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
            .slice(0, 5),
          suppliers: db.suppliers
            .filter((s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
            .slice(0, 5),
          sales: db.sales
            .filter((s) => s.reference.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q))
            .slice(0, 5),
          documents: db.documents
            .filter((d) => d.reference.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q))
            .slice(0, 5),
        },
      };
    }

    // 4. Settings & Cache Management
    if (upperMethod === 'GET' && pathname === '/api/settings') {
      return { status: 200, data: db.settings };
    }
    if (upperMethod === 'PUT' && pathname === '/api/settings') {
      db.settings = {
        ...db.settings,
        name: String(b.name ?? db.settings.name),
        tradeName: String(b.tradeName ?? db.settings.tradeName),
        legalForm: String(b.legalForm ?? db.settings.legalForm),
        activity: String(b.activity ?? db.settings.activity),
        address: String(b.address ?? db.settings.address),
        wilaya: String(b.wilaya ?? db.settings.wilaya),
        phone: String(b.phone ?? db.settings.phone),
        email: String(b.email ?? db.settings.email),
        website: String(b.website ?? db.settings.website),
        nif: String(b.nif ?? db.settings.nif),
        nis: String(b.nis ?? db.settings.nis),
        rc: String(b.rc ?? db.settings.rc),
        ai: String(b.ai ?? db.settings.ai),
        rib: String(b.rib ?? db.settings.rib),
        tin: String(b.tin ?? db.settings.tin),
        capitalSocial: Number(b.capitalSocial ?? db.settings.capitalSocial),
        defaultTvaRate: Number(b.defaultTvaRate ?? db.settings.defaultTvaRate),
        timbreEnabled: Boolean(b.timbreEnabled ?? db.settings.timbreEnabled),
        invoiceFooter: String(b.invoiceFooter ?? db.settings.invoiceFooter),
        ticketFooter: String(b.ticketFooter ?? db.settings.ticketFooter),
      };
      this.save(db);
      return { status: 200, data: db.settings };
    }

    if (upperMethod === 'GET' && pathname === '/api/cache/status') {
      return { status: 200, data: this.getCacheStats() };
    }
    if (upperMethod === 'POST' && pathname === '/api/cache/reset') {
      const blank = this.resetToBlank();
      return { status: 200, data: blank };
    }
    if (upperMethod === 'POST' && pathname === '/api/cache/import') {
      try {
        const imported = this.importDatabase(String(b.json || ''));
        return { status: 200, data: imported };
      } catch (err) {
        return { status: 400, data: { error: err instanceof Error ? err.message : 'Import invalide' } };
      }
    }

    // Categories & Units
    if (upperMethod === 'POST' && pathname === '/api/categories') {
      const name = String(b.name || '').trim();
      if (!name) return { status: 400, data: { error: 'Nom de catégorie requis' } };
      const created: StoredCategory = {
        id: this.nextId(db),
        name,
        nameAr: String(b.nameAr || name),
        color: String(b.color || '#3b82f6'),
      };
      db.categories.push(created);
      this.save(db);
      return { status: 201, data: created };
    }
    if (upperMethod === 'DELETE' && pathname.startsWith('/api/categories/')) {
      const id = Number(pathname.split('/').pop());
      db.categories = db.categories.filter((c) => c.id !== id);
      this.save(db);
      return { status: 200, data: { ok: true } };
    }
    if (upperMethod === 'POST' && pathname === '/api/units') {
      const name = String(b.name || '').trim();
      const symbol = String(b.symbol || '').trim();
      if (!name || !symbol) return { status: 400, data: { error: 'Nom et symbole requis' } };
      const created: StoredUnit = { id: this.nextId(db), name, symbol };
      db.units.push(created);
      this.save(db);
      return { status: 201, data: created };
    }

    // 5. Articles & Stock
    if (upperMethod === 'GET' && pathname === '/api/articles') {
      const list = [...db.articles]
        .sort((a, c) => c.id - a.id)
        .map((a) => this.hydrateArticle(db, a));
      return { status: 200, data: list };
    }

    if (upperMethod === 'POST' && pathname === '/api/articles') {
      const designation = String(b.designation || '').trim();
      const reference = String(b.reference || '').trim();
      if (!designation || !reference) {
        return { status: 400, data: { error: 'Désignation et référence requises' } };
      }
      if (db.articles.some((a) => a.reference.toLowerCase() === reference.toLowerCase())) {
        return { status: 400, data: { error: `La référence ${reference} existe déjà` } };
      }
      const id = this.nextId(db);
      const stock = Number(b.stock || 0);
      const purchasePrice = Number(b.purchasePrice || 0);
      const salePrice = Number(b.salePrice || 0);
      const created: StoredArticle = {
        id,
        designation,
        designationAr: String(b.designationAr || '').trim(),
        reference,
        barcode: String(b.barcode || ''),
        categoryId: b.categoryId ? Number(b.categoryId) : null,
        unitId: b.unitId ? Number(b.unitId) : null,
        unitsPerCarton: Number(b.unitsPerCarton || 1),
        cartonsPerPalette: Number(b.cartonsPerPalette || 1),
        purchasePrice,
        cump: Number(b.cump ?? purchasePrice),
        salePrice,
        semiWholesalePrice: Number(b.semiWholesalePrice || salePrice),
        wholesalePrice: Number(b.wholesalePrice || salePrice),
        superWholesalePrice: Number(b.superWholesalePrice || salePrice),
        tvaRate: Number(b.tvaRate ?? db.settings.defaultTvaRate ?? 19),
        stock,
        minStock: Number(b.minStock ?? 5),
        lotNumber: String(b.lotNumber || ''),
        expiryDate: String(b.expiryDate || ''),
        isFavorite: Boolean(b.isFavorite),
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.articles.push(created);

      if (created.stock > 0) {
        db.stockMovements.unshift({
          id: this.nextId(db),
          articleId: created.id,
          articleDesignation: created.designation,
          articleReference: created.reference,
          type: 'Entrée',
          quantity: created.stock,
          previousStock: 0,
          newStock: created.stock,
          unitCost: created.purchasePrice,
          reference: `INIT-${created.reference}`,
          reason: 'Stock initial à la création',
          warehouseName: 'Dépôt Principal',
          createdAt: new Date().toISOString(),
        });
      }

      this.save(db);
      return { status: 201, data: this.hydrateArticle(db, created) };
    }

    if (upperMethod === 'PUT' && pathname.startsWith('/api/articles/')) {
      const id = Number(pathname.split('/').pop());
      const idx = db.articles.findIndex((a) => a.id === id);
      if (idx === -1) return { status: 404, data: { error: 'Article introuvable' } };
      const cur = db.articles[idx];
      const updated: StoredArticle = {
        ...cur,
        designation: String(b.designation ?? cur.designation),
        designationAr: String(b.designationAr ?? cur.designationAr),
        reference: String(b.reference ?? cur.reference),
        barcode: String(b.barcode ?? cur.barcode),
        categoryId: b.categoryId ? Number(b.categoryId) : b.categoryId === '' ? null : cur.categoryId,
        unitId: b.unitId ? Number(b.unitId) : b.unitId === '' ? null : cur.unitId,
        unitsPerCarton: Number(b.unitsPerCarton ?? cur.unitsPerCarton),
        cartonsPerPalette: Number(b.cartonsPerPalette ?? cur.cartonsPerPalette),
        purchasePrice: Number(b.purchasePrice ?? cur.purchasePrice),
        salePrice: Number(b.salePrice ?? cur.salePrice),
        semiWholesalePrice: Number(b.semiWholesalePrice ?? cur.semiWholesalePrice),
        wholesalePrice: Number(b.wholesalePrice ?? cur.wholesalePrice),
        superWholesalePrice: Number(b.superWholesalePrice ?? cur.superWholesalePrice),
        tvaRate: Number(b.tvaRate ?? cur.tvaRate),
        minStock: Number(b.minStock ?? cur.minStock),
        lotNumber: String(b.lotNumber ?? cur.lotNumber),
        expiryDate: String(b.expiryDate ?? cur.expiryDate),
        isFavorite: b.isFavorite !== undefined ? Boolean(b.isFavorite) : cur.isFavorite,
      };
      db.articles[idx] = updated;
      this.save(db);
      return { status: 200, data: this.hydrateArticle(db, updated) };
    }

    if (upperMethod === 'DELETE' && pathname.startsWith('/api/articles/')) {
      const id = Number(pathname.split('/').pop());
      db.articles = db.articles.filter((a) => a.id !== id);
      this.save(db);
      return { status: 200, data: { ok: true } };
    }

    if (upperMethod === 'GET' && pathname === '/api/stock/movements') {
      const movements = db.stockMovements.slice(0, 100).map((m) => ({
        ...m,
        article: { designation: m.articleDesignation, reference: m.articleReference },
      }));
      return { status: 200, data: movements };
    }

    if (upperMethod === 'POST' && pathname === '/api/stock/movement') {
      const articleId = Number(b.articleId);
      const qty = Number(b.quantity);
      const type = String(b.type || 'Entrée');
      if (!articleId || !Number.isFinite(qty) || qty <= 0) {
        return { status: 400, data: { error: 'Article et quantité valide requis' } };
      }
      const article = db.articles.find((a) => a.id === articleId);
      if (!article) return { status: 404, data: { error: 'Article introuvable' } };

      const prev = article.stock;
      const delta = type === 'Sortie' ? -qty : qty;
      const next = Math.max(0, prev + delta);
      const cost = Number(b.unitCost ?? article.purchasePrice);
      const newCump = type === 'Entrée' ? computeNewCump(prev, article.cump, qty, cost) : article.cump;

      article.stock = next;
      article.cump = newCump;

      const movement: StoredStockMovement = {
        id: this.nextId(db),
        articleId: article.id,
        articleDesignation: article.designation,
        articleReference: article.reference,
        type: type === 'Sortie' ? 'Sortie' : 'Entrée',
        quantity: qty,
        previousStock: prev,
        newStock: next,
        unitCost: cost,
        reference: `MVT-${Date.now().toString().slice(-6)}`,
        reason: String(b.reason || (type === 'Sortie' ? 'Sortie manuelle' : 'Entrée manuelle')),
        warehouseName: String(b.warehouseName || 'Dépôt Principal'),
        createdAt: new Date().toISOString(),
      };
      db.stockMovements.unshift(movement);
      this.save(db);

      return {
        status: 201,
        data: {
          article: this.hydrateArticle(db, article),
          movement: {
            ...movement,
            article: { designation: article.designation, reference: article.reference },
          },
        },
      };
    }

    // 6. Customers
    if (upperMethod === 'GET' && pathname === '/api/customers') {
      return { status: 200, data: db.customers };
    }
    if (upperMethod === 'POST' && pathname === '/api/customers') {
      const name = String(b.name || '').trim();
      if (!name) return { status: 400, data: { error: 'Nom client requis' } };
      const created: StoredParty = {
        id: this.nextId(db),
        code: String(b.code || `CLI-${String(db.customers.length + 1).padStart(4, '0')}`),
        name,
        phone: String(b.phone || ''),
        email: String(b.email || ''),
        address: String(b.address || ''),
        wilaya: String(b.wilaya || '16 - Alger'),
        nif: String(b.nif || ''),
        nis: String(b.nis || ''),
        rc: String(b.rc || ''),
        ai: String(b.ai || ''),
        rib: String(b.rib || ''),
        tin: String(b.tin || ''),
        priceTier: String(b.priceTier || 'Détail'),
        initialDebt: Number(b.initialDebt || 0),
        currentDebt: Number(b.initialDebt || 0),
        advanceBalance: Number(b.advanceBalance || 0),
        isDefault: false,
        createdAt: new Date().toISOString(),
      };
      db.customers.push(created);
      this.save(db);
      return { status: 201, data: created };
    }
    if (upperMethod === 'PUT' && pathname.startsWith('/api/customers/')) {
      const id = Number(pathname.split('/').pop());
      const cust = db.customers.find((c) => c.id === id);
      if (!cust) return { status: 404, data: { error: 'Client introuvable' } };
      Object.assign(cust, {
        name: b.name ?? cust.name,
        phone: b.phone ?? cust.phone,
        email: b.email ?? cust.email,
        address: b.address ?? cust.address,
        wilaya: b.wilaya ?? cust.wilaya,
        nif: b.nif ?? cust.nif,
        nis: b.nis ?? cust.nis,
        rc: b.rc ?? cust.rc,
        ai: b.ai ?? cust.ai,
        rib: b.rib ?? cust.rib,
        tin: b.tin ?? cust.tin,
        priceTier: b.priceTier ?? cust.priceTier,
        advanceBalance: Number(b.advanceBalance ?? cust.advanceBalance),
      });
      this.save(db);
      return { status: 200, data: cust };
    }
    if (upperMethod === 'DELETE' && pathname.startsWith('/api/customers/')) {
      const id = Number(pathname.split('/').pop());
      db.customers = db.customers.filter((c) => c.id !== id);
      this.save(db);
      return { status: 200, data: { ok: true } };
    }
    if (upperMethod === 'POST' && pathname.endsWith('/pay-debt') && pathname.startsWith('/api/customers/')) {
      const parts = pathname.split('/');
      const id = Number(parts[3]);
      const amount = Number(b.amount || 0);
      const paymentMethod = String(b.paymentMethod || 'Espèces');
      if (amount <= 0) return { status: 400, data: { error: 'Montant invalide' } };
      const cust = db.customers.find((c) => c.id === id);
      if (!cust) return { status: 404, data: { error: 'Client introuvable' } };
      cust.currentDebt = Math.max(0, Number((cust.currentDebt - amount).toFixed(2)));
      const reg = db.cashRegisters.find((r) => r.method === paymentMethod);
      if (reg) {
        reg.balance = Number((reg.balance + amount).toFixed(2));
        db.cashTransactions.unshift({
          id: this.nextId(db),
          registerId: reg.id,
          reference: nextRef('CSH-', db.cashTransactions.length),
          type: 'Entrée',
          category: 'Recouvrement Dette',
          amount,
          balanceAfter: reg.balance,
          paymentMethod,
          party: cust.name,
          description: `Règlement dette client ${cust.name}`,
          user: 'Administrateur',
          createdAt: new Date().toISOString(),
        });
      }
      this.save(db);
      return { status: 200, data: cust };
    }

    // 7. Suppliers
    if (upperMethod === 'GET' && pathname === '/api/suppliers') {
      return { status: 200, data: db.suppliers };
    }
    if (upperMethod === 'POST' && pathname === '/api/suppliers') {
      const name = String(b.name || '').trim();
      if (!name) return { status: 400, data: { error: 'Nom fournisseur requis' } };
      const created: StoredParty = {
        id: this.nextId(db),
        code: String(b.code || `FRN-${String(db.suppliers.length + 1).padStart(4, '0')}`),
        name,
        phone: String(b.phone || ''),
        email: String(b.email || ''),
        address: String(b.address || ''),
        wilaya: String(b.wilaya || '16 - Alger'),
        nif: String(b.nif || ''),
        nis: String(b.nis || ''),
        rc: String(b.rc || ''),
        ai: String(b.ai || ''),
        rib: String(b.rib || ''),
        tin: String(b.tin || ''),
        initialDebt: Number(b.initialDebt || 0),
        currentDebt: Number(b.initialDebt || 0),
        advanceBalance: Number(b.advanceBalance || 0),
        createdAt: new Date().toISOString(),
      };
      db.suppliers.push(created);
      this.save(db);
      return { status: 201, data: created };
    }
    if (upperMethod === 'PUT' && pathname.startsWith('/api/suppliers/')) {
      const id = Number(pathname.split('/').pop());
      const sup = db.suppliers.find((s) => s.id === id);
      if (!sup) return { status: 404, data: { error: 'Fournisseur introuvable' } };
      Object.assign(sup, {
        name: b.name ?? sup.name,
        phone: b.phone ?? sup.phone,
        email: b.email ?? sup.email,
        address: b.address ?? sup.address,
        wilaya: b.wilaya ?? sup.wilaya,
        nif: b.nif ?? sup.nif,
        nis: b.nis ?? sup.nis,
        rc: b.rc ?? sup.rc,
        ai: b.ai ?? sup.ai,
        rib: b.rib ?? sup.rib,
        tin: b.tin ?? sup.tin,
        advanceBalance: Number(b.advanceBalance ?? sup.advanceBalance),
      });
      this.save(db);
      return { status: 200, data: sup };
    }
    if (upperMethod === 'DELETE' && pathname.startsWith('/api/suppliers/')) {
      const id = Number(pathname.split('/').pop());
      db.suppliers = db.suppliers.filter((s) => s.id !== id);
      this.save(db);
      return { status: 200, data: { ok: true } };
    }
    if (upperMethod === 'POST' && pathname.endsWith('/pay-debt') && pathname.startsWith('/api/suppliers/')) {
      const parts = pathname.split('/');
      const id = Number(parts[3]);
      const amount = Number(b.amount || 0);
      const paymentMethod = String(b.paymentMethod || 'Virement');
      if (amount <= 0) return { status: 400, data: { error: 'Montant invalide' } };
      const sup = db.suppliers.find((s) => s.id === id);
      if (!sup) return { status: 404, data: { error: 'Fournisseur introuvable' } };
      sup.currentDebt = Math.max(0, Number((sup.currentDebt - amount).toFixed(2)));
      const reg = db.cashRegisters.find((r) => r.method === paymentMethod);
      if (reg) {
        reg.balance = Number((reg.balance - amount).toFixed(2));
        db.cashTransactions.unshift({
          id: this.nextId(db),
          registerId: reg.id,
          reference: nextRef('CSH-', db.cashTransactions.length),
          type: 'Sortie',
          category: 'Règlement Fournisseur',
          amount,
          balanceAfter: reg.balance,
          paymentMethod,
          party: sup.name,
          description: `Paiement dette fournisseur ${sup.name}`,
          user: 'Administrateur',
          createdAt: new Date().toISOString(),
        });
      }
      this.save(db);
      return { status: 200, data: sup };
    }

    // 8. Sales & POS Checkout
    if (upperMethod === 'GET' && pathname === '/api/sales') {
      const sales = db.sales.map((s) => ({
        ...s,
        customer: s.customerId ? db.customers.find((c) => c.id === s.customerId) || null : null,
      }));
      return { status: 200, data: sales };
    }

    if (upperMethod === 'POST' && pathname === '/api/sales') {
      const rawItems = Array.isArray(b.items) ? (b.items as Record<string, unknown>[]) : [];
      if (rawItems.length === 0) {
        return { status: 400, data: { error: 'Le panier est vide' } };
      }

      const paymentMethod = String(b.paymentMethod || 'Espèces');
      const globalDiscountPercent = Number(b.globalDiscountPercent || 0);
      const customerId = b.customerId ? Number(b.customerId) : null;
      const customerName = String(b.customerName || 'Client Comptoir');
      const cashier = String(b.cashier || 'Administrateur');

      const totals = calculateCartTotals(
        rawItems.map((it) => ({
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
          discountPercent: Number(it.discount || 0),
          tvaRate: Number(it.tvaRate ?? db.settings.defaultTvaRate ?? 19),
          isGift: Boolean(it.isGift),
        })),
        globalDiscountPercent,
        paymentMethod,
        db.settings.timbreEnabled
      );

      const paid = b.paidAmount !== undefined ? Number(b.paidAmount) : totals.totalTTC;
      const change = Math.max(0, Number((paid - totals.totalTTC).toFixed(2)));
      const debtAdded = Math.max(0, Number((totals.totalTTC - paid).toFixed(2)));
      const status = debtAdded > 0.01 ? (paid > 0 ? 'Partielle' : 'Crédit') : 'Payée';
      const reference = nextRef(DOCUMENT_PREFIXES.Sale, db.sales.length);
      const now = new Date().toISOString();

      const saleItems: StoredSaleItem[] = rawItems.map((it) => {
        const qty = Number(it.quantity);
        const isGift = Boolean(it.isGift);
        const price = isGift ? 0 : Number(it.unitPrice);
        const disc = Number(it.discount || 0);
        const rate = Number(it.tvaRate ?? 19);
        const ht = qty * price * (1 - disc / 100);
        const ttc = ht * (1 + rate / 100);
        return {
          id: this.nextId(db),
          articleId: it.articleId ? Number(it.articleId) : null,
          designation: String(it.designation || 'Article'),
          reference: String(it.reference || ''),
          quantity: qty,
          unitPrice: Number(it.unitPrice),
          discount: disc,
          tvaRate: rate,
          isGift,
          totalHT: Number(ht.toFixed(2)),
          totalTTC: Number(ttc.toFixed(2)),
        };
      });

      const sale: StoredSale = {
        id: this.nextId(db),
        reference,
        customerId,
        customerName,
        subtotalHT: totals.subtotalHT,
        discountTotal: Number((totals.lineDiscountTotal + totals.globalDiscountAmount).toFixed(2)),
        tvaTotal: totals.tvaTotal,
        timbreFiscal: totals.timbreFiscal,
        totalTTC: totals.totalTTC,
        paidAmount: paid,
        changeAmount: change,
        paymentMethod,
        status,
        notes: String(b.notes || ''),
        cashier,
        createdAt: now,
        items: saleItems,
      };
      db.sales.unshift(sale);

      for (const it of saleItems) {
        if (!it.articleId) continue;
        const art = db.articles.find((a) => a.id === it.articleId);
        if (!art) continue;
        const prevStock = art.stock;
        const newStock = Math.max(0, prevStock - it.quantity);
        art.stock = newStock;
        db.stockMovements.unshift({
          id: this.nextId(db),
          articleId: art.id,
          articleDesignation: art.designation,
          articleReference: art.reference,
          type: 'Sortie',
          quantity: it.quantity,
          previousStock: prevStock,
          newStock,
          unitCost: art.cump || art.purchasePrice,
          reference,
          reason: `Vente POS (${customerName})`,
          warehouseName: 'Dépôt Principal',
          createdAt: now,
        });
      }

      const cashReceived = Math.min(paid, totals.totalTTC);
      if (cashReceived > 0) {
        const reg = db.cashRegisters.find((r) => r.method === paymentMethod);
        if (reg) {
          reg.balance = Number((reg.balance + cashReceived).toFixed(2));
          db.cashTransactions.unshift({
            id: this.nextId(db),
            registerId: reg.id,
            reference: nextRef('CSH-', db.cashTransactions.length),
            type: 'Entrée',
            category: 'Vente POS',
            amount: cashReceived,
            balanceAfter: reg.balance,
            paymentMethod,
            party: customerName,
            description: `Encaissement ${reference}`,
            user: cashier,
            createdAt: now,
          });
        }
      }

      if (debtAdded > 0.01 && customerId) {
        const cust = db.customers.find((c) => c.id === customerId);
        if (cust) {
          cust.currentDebt = Number((cust.currentDebt + debtAdded).toFixed(2));
        }
      }

      this.save(db);
      return {
        status: 201,
        data: {
          ...sale,
          customer: customerId ? db.customers.find((c) => c.id === customerId) || null : null,
        },
      };
    }

    // 9. Purchases
    if (upperMethod === 'GET' && pathname === '/api/purchases') {
      return {
        status: 200,
        data: db.purchases.map((p) => ({
          ...p,
          supplier: p.supplierId ? db.suppliers.find((s) => s.id === p.supplierId) || null : null,
        })),
      };
    }

    if (upperMethod === 'POST' && pathname === '/api/purchases') {
      const rawItems = Array.isArray(b.items) ? (b.items as Record<string, unknown>[]) : [];
      if (rawItems.length === 0) {
        return { status: 400, data: { error: 'Ajoutez au moins un article' } };
      }
      const supplierId = b.supplierId ? Number(b.supplierId) : null;
      const supplierName = String(b.supplierName || 'Fournisseur Divers');
      const paymentMethod = String(b.paymentMethod || 'Virement');
      const now = new Date().toISOString();

      let sub = 0;
      let tva = 0;
      const itemRows: StoredPurchaseItem[] = rawItems.map((it) => {
        const qty = Number(it.quantity);
        const cost = Number(it.unitCost);
        const rate = Number(it.tvaRate ?? 19);
        const ht = qty * cost;
        const itemTva = (ht * rate) / 100;
        sub += ht;
        tva += itemTva;
        return {
          id: this.nextId(db),
          articleId: it.articleId ? Number(it.articleId) : null,
          designation: String(it.designation || 'Article'),
          reference: String(it.reference || ''),
          quantity: qty,
          unitCost: cost,
          tvaRate: rate,
          totalHT: Number(ht.toFixed(2)),
          totalTTC: Number((ht + itemTva).toFixed(2)),
        };
      });

      const totalTTC = Number((sub + tva).toFixed(2));
      const paid = b.paidAmount !== undefined ? Number(b.paidAmount) : totalTTC;
      const debtAdded = Math.max(0, Number((totalTTC - paid).toFixed(2)));
      const reference = nextRef(DOCUMENT_PREFIXES.Purchase, db.purchases.length);

      const purchase: StoredPurchase = {
        id: this.nextId(db),
        reference,
        supplierId,
        supplierName,
        subtotalHT: Number(sub.toFixed(2)),
        tvaTotal: Number(tva.toFixed(2)),
        timbreFiscal: 0,
        totalTTC,
        paidAmount: paid,
        paymentMethod,
        status: debtAdded > 0.01 ? 'Partielle' : 'Reçue',
        notes: String(b.notes || ''),
        createdAt: now,
        items: itemRows,
      };
      db.purchases.unshift(purchase);

      for (const it of itemRows) {
        if (!it.articleId) continue;
        const art = db.articles.find((a) => a.id === it.articleId);
        if (!art) continue;
        const prev = art.stock;
        const next = prev + it.quantity;
        art.stock = next;
        art.purchasePrice = it.unitCost;
        art.cump = computeNewCump(prev, art.cump, it.quantity, it.unitCost);
        db.stockMovements.unshift({
          id: this.nextId(db),
          articleId: art.id,
          articleDesignation: art.designation,
          articleReference: art.reference,
          type: 'Entrée',
          quantity: it.quantity,
          previousStock: prev,
          newStock: next,
          unitCost: it.unitCost,
          reference,
          reason: `Achat ${supplierName}`,
          warehouseName: 'Dépôt Principal',
          createdAt: now,
        });
      }

      if (paid > 0) {
        const reg = db.cashRegisters.find((r) => r.method === paymentMethod);
        if (reg) {
          reg.balance = Number((reg.balance - paid).toFixed(2));
          db.cashTransactions.unshift({
            id: this.nextId(db),
            registerId: reg.id,
            reference: nextRef('CSH-', db.cashTransactions.length),
            type: 'Sortie',
            category: 'Achat Stock',
            amount: paid,
            balanceAfter: reg.balance,
            paymentMethod,
            party: supplierName,
            description: `Règlement achat ${reference}`,
            user: 'Administrateur',
            createdAt: now,
          });
        }
      }

      if (debtAdded > 0.01 && supplierId) {
        const sup = db.suppliers.find((s) => s.id === supplierId);
        if (sup) {
          sup.currentDebt = Number((sup.currentDebt + debtAdded).toFixed(2));
        }
      }

      this.save(db);
      return {
        status: 201,
        data: {
          ...purchase,
          supplier: supplierId ? db.suppliers.find((s) => s.id === supplierId) || null : null,
        },
      };
    }

    // 10. Commercial Documents
    if (upperMethod === 'GET' && pathname === '/api/documents') {
      return {
        status: 200,
        data: db.documents.map((d) => ({
          ...d,
          customer: d.customerId ? db.customers.find((c) => c.id === d.customerId) || null : null,
        })),
      };
    }

    if (upperMethod === 'POST' && pathname === '/api/documents') {
      const rawItems = Array.isArray(b.items) ? (b.items as Record<string, unknown>[]) : [];
      if (rawItems.length === 0) {
        return { status: 400, data: { error: 'Ajoutez au moins une ligne au document' } };
      }
      const type = String(b.type || 'Facture');
      const paymentMethod = String(b.paymentMethod || 'Virement');
      const customerId = b.customerId ? Number(b.customerId) : null;
      const customerName = String(b.customerName || 'Client Comptoir');

      const totals = calculateCartTotals(
        rawItems.map((it) => ({
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
          discountPercent: Number(it.discount || 0),
          tvaRate: Number(it.tvaRate ?? db.settings.defaultTvaRate ?? 19),
        })),
        0,
        paymentMethod,
        db.settings.timbreEnabled
      );

      const prefix = DOCUMENT_PREFIXES[type] || 'DOC-';
      const countOfType = db.documents.filter((d) => d.type === type).length;
      const reference = nextRef(prefix, countOfType);
      const now = new Date().toISOString();

      const items: StoredDocumentItem[] = rawItems.map((it) => {
        const qty = Number(it.quantity);
        const price = Number(it.unitPrice);
        const disc = Number(it.discount || 0);
        const rate = Number(it.tvaRate ?? 19);
        const ht = qty * price * (1 - disc / 100);
        const ttc = ht * (1 + rate / 100);
        return {
          id: this.nextId(db),
          articleId: it.articleId ? Number(it.articleId) : null,
          designation: String(it.designation || 'Prestation / Article'),
          reference: String(it.reference || 'DIV-001'),
          quantity: qty,
          unitPrice: price,
          discount: disc,
          tvaRate: rate,
          totalHT: Number(ht.toFixed(2)),
          totalTTC: Number(ttc.toFixed(2)),
        };
      });

      const doc: StoredDocument = {
        id: this.nextId(db),
        reference,
        type,
        customerId,
        customerName,
        subtotalHT: totals.subtotalHT,
        discountTotal: totals.lineDiscountTotal,
        tvaTotal: totals.tvaTotal,
        timbreFiscal: totals.timbreFiscal,
        totalTTC: totals.totalTTC,
        paymentMethod,
        status: String(b.status || (type === 'Devis' ? 'Envoyé' : 'Validée')),
        dueDate: String(b.dueDate || ''),
        notes: String(b.notes || ''),
        convertedFrom: '',
        createdAt: now,
        items,
      };
      db.documents.unshift(doc);
      this.save(db);
      return {
        status: 201,
        data: {
          ...doc,
          customer: customerId ? db.customers.find((c) => c.id === customerId) || null : null,
        },
      };
    }

    if (upperMethod === 'POST' && pathname.startsWith('/api/documents/') && pathname.endsWith('/convert')) {
      const parts = pathname.split('/');
      const id = Number(parts[3]);
      const targetType = String(b.targetType || 'Facture');
      const source = db.documents.find((d) => d.id === id);
      if (!source) return { status: 404, data: { error: 'Document introuvable' } };

      const prefix = DOCUMENT_PREFIXES[targetType] || 'DOC-';
      const countOfType = db.documents.filter((d) => d.type === targetType).length;
      const reference = nextRef(prefix, countOfType);

      const created: StoredDocument = {
        id: this.nextId(db),
        reference,
        type: targetType,
        customerId: source.customerId,
        customerName: source.customerName,
        subtotalHT: source.subtotalHT,
        discountTotal: source.discountTotal,
        tvaTotal: source.tvaTotal,
        timbreFiscal: source.timbreFiscal,
        totalTTC: source.totalTTC,
        paymentMethod: source.paymentMethod,
        status: targetType === 'BL' ? 'Livré' : 'Validée',
        dueDate: source.dueDate,
        notes: source.notes,
        convertedFrom: source.reference,
        createdAt: new Date().toISOString(),
        items: source.items.map((it) => ({ ...it, id: this.nextId(db) })),
      };
      source.status = 'Converti';
      db.documents.unshift(created);
      this.save(db);
      return {
        status: 201,
        data: {
          ...created,
          customer: created.customerId ? db.customers.find((c) => c.id === created.customerId) || null : null,
        },
      };
    }

    // 11. Cash & Charges
    if (upperMethod === 'GET' && pathname === '/api/cash') {
      const caHT = db.sales.reduce((sum, s) => sum + s.subtotalHT, 0);
      const cumpByRef = new Map(db.articles.map((a) => [a.reference, a.cump || a.purchasePrice]));
      let totalCump = 0;
      for (const s of db.sales) {
        for (const item of s.items) {
          totalCump += item.quantity * (cumpByRef.get(item.reference) || item.unitPrice * 0.75);
        }
      }
      const grossMargin = caHT - totalCump;
      const totalCharges = db.charges.reduce((sum, c) => sum + c.amount, 0);
      const netProfit = grossMargin - totalCharges;

      const transactions = db.cashTransactions.slice(0, 150).map((tx) => ({
        ...tx,
        register: db.cashRegisters.find((r) => r.id === tx.registerId) || undefined,
      }));

      return {
        status: 200,
        data: {
          registers: db.cashRegisters,
          transactions,
          charges: db.charges,
          summary: {
            caHT: Number(caHT.toFixed(2)),
            totalCump: Number(totalCump.toFixed(2)),
            grossMargin: Number(grossMargin.toFixed(2)),
            totalCharges: Number(totalCharges.toFixed(2)),
            netProfit: Number(netProfit.toFixed(2)),
          },
        },
      };
    }

    if (upperMethod === 'POST' && pathname === '/api/cash/transaction') {
      const type = String(b.type || 'Entrée');
      const registerId = Number(b.registerId);
      const amt = Number(b.amount);
      if (!registerId || !Number.isFinite(amt) || amt <= 0) {
        return { status: 400, data: { error: 'Caisse et montant valide requis' } };
      }
      const reg = db.cashRegisters.find((r) => r.id === registerId);
      if (!reg) return { status: 404, data: { error: 'Caisse introuvable' } };
      const now = new Date().toISOString();

      if (type === 'Transfert') {
        const target = db.cashRegisters.find((r) => r.id === Number(b.targetRegisterId));
        if (!target || target.id === reg.id) {
          return { status: 400, data: { error: 'Caisse destinataire invalide' } };
        }
        reg.balance = Number((reg.balance - amt).toFixed(2));
        target.balance = Number((target.balance + amt).toFixed(2));
        const outTx: StoredCashTransaction = {
          id: this.nextId(db),
          registerId: reg.id,
          reference: nextRef('CSH-', db.cashTransactions.length),
          type: 'Sortie',
          category: 'Transfert Interne',
          amount: amt,
          balanceAfter: reg.balance,
          paymentMethod: reg.method,
          party: target.name,
          description: String(b.description || `Transfert vers ${target.name}`),
          user: 'Administrateur',
          createdAt: now,
        };
        const inTx: StoredCashTransaction = {
          id: this.nextId(db),
          registerId: target.id,
          reference: nextRef('CSH-', db.cashTransactions.length + 1),
          type: 'Entrée',
          category: 'Transfert Interne',
          amount: amt,
          balanceAfter: target.balance,
          paymentMethod: target.method,
          party: reg.name,
          description: String(b.description || `Transfert reçu de ${reg.name}`),
          user: 'Administrateur',
          createdAt: now,
        };
        db.cashTransactions.unshift(inTx, outTx);
        this.save(db);
        return { status: 201, data: outTx };
      }

      const isOut = type === 'Sortie';
      reg.balance = Number((isOut ? reg.balance - amt : reg.balance + amt).toFixed(2));
      const tx: StoredCashTransaction = {
        id: this.nextId(db),
        registerId: reg.id,
        reference: nextRef('CSH-', db.cashTransactions.length),
        type: isOut ? 'Sortie' : 'Entrée',
        category: String(b.category || (isOut ? 'Dépense' : 'Apport')),
        amount: amt,
        balanceAfter: reg.balance,
        paymentMethod: reg.method,
        party: String(b.party || ''),
        description: String(b.description || (isOut ? 'Sortie de caisse' : 'Entrée de caisse')),
        user: 'Administrateur',
        createdAt: now,
      };
      db.cashTransactions.unshift(tx);
      this.save(db);
      return { status: 201, data: tx };
    }

    if (upperMethod === 'GET' && pathname === '/api/charges') {
      return { status: 200, data: db.charges };
    }

    if (upperMethod === 'POST' && pathname === '/api/charges') {
      const label = String(b.label || '').trim();
      const amt = Number(b.amount);
      const paymentMethod = String(b.paymentMethod || 'Espèces');
      if (!label || !Number.isFinite(amt) || amt <= 0) {
        return { status: 400, data: { error: 'Libellé et montant valide requis' } };
      }
      const reference = nextRef('CHG-', db.charges.length);
      const now = new Date().toISOString();
      const charge: StoredCharge = {
        id: this.nextId(db),
        reference,
        category: String(b.category || 'Frais Généraux'),
        label,
        amount: amt,
        paymentMethod,
        date: String(b.date || now.slice(0, 10)),
        notes: String(b.notes || ''),
        createdAt: now,
      };
      db.charges.unshift(charge);
      const reg = db.cashRegisters.find((r) => r.method === paymentMethod);
      if (reg) {
        reg.balance = Number((reg.balance - amt).toFixed(2));
        db.cashTransactions.unshift({
          id: this.nextId(db),
          registerId: reg.id,
          reference: nextRef('CSH-', db.cashTransactions.length),
          type: 'Sortie',
          category: 'Charge',
          amount: amt,
          balanceAfter: reg.balance,
          paymentMethod,
          party: charge.category,
          description: `${label} (${reference})`,
          user: 'Administrateur',
          createdAt: now,
        });
      }
      this.save(db);
      return { status: 201, data: charge };
    }

    // 12. Distribution
    if (upperMethod === 'GET' && pathname === '/api/distribution') {
      return {
        status: 200,
        data: {
          drivers: db.drivers,
          warehouses: db.warehouses,
          transfers: db.transfers,
          routes: db.routes,
        },
      };
    }
    if (upperMethod === 'POST' && pathname === '/api/distribution/drivers') {
      const driver: StoredDriver = {
        id: this.nextId(db),
        code: `LIV-${String(db.drivers.length + 1).padStart(3, '0')}`,
        name: String(b.name || 'Livreur'),
        phone: String(b.phone || ''),
        vehicle: String(b.vehicle || 'Utilitaire'),
        plateNumber: String(b.plateNumber || '00000-124-16'),
        zone: String(b.zone || 'Alger'),
        status: String(b.status || 'Disponible'),
        deliveries: 0,
        totalLoaded: 0,
        lat: Number(b.lat ?? 36.7538),
        lng: Number(b.lng ?? 3.0588),
      };
      db.drivers.push(driver);
      this.save(db);
      return { status: 201, data: driver };
    }
    if (upperMethod === 'POST' && pathname === '/api/distribution/warehouses') {
      const wh: StoredWarehouse = {
        id: this.nextId(db),
        code: `ENT-${String(db.warehouses.length + 1).padStart(2, '0')}`,
        name: String(b.name || 'Entrepôt'),
        address: String(b.address || ''),
        wilaya: String(b.wilaya || '16 - Alger'),
        manager: String(b.manager || 'Responsable'),
        capacity: Number(b.capacity || 1000),
        isPrimary: db.warehouses.length === 0,
      };
      db.warehouses.push(wh);
      this.save(db);
      return { status: 201, data: wh };
    }
    if (upperMethod === 'POST' && pathname === '/api/distribution/transfers') {
      const tr: StoredWarehouseTransfer = {
        id: this.nextId(db),
        reference: nextRef('TRF-', db.transfers.length),
        fromWarehouse: String(b.fromWarehouse || 'Source'),
        toWarehouse: String(b.toWarehouse || 'Destination'),
        articleName: String(b.articleName || 'Article'),
        quantity: Number(b.quantity || 1),
        status: String(b.status || 'Complété'),
        createdAt: new Date().toISOString(),
      };
      db.transfers.unshift(tr);
      this.save(db);
      return { status: 201, data: tr };
    }
    if (upperMethod === 'POST' && pathname === '/api/distribution/routes') {
      const rt: StoredDeliveryRoute = {
        id: this.nextId(db),
        reference: nextRef('TRN-', db.routes.length),
        driverName: String(b.driverName || 'Livreur'),
        zone: String(b.zone || 'Alger'),
        stopsCount: Number(b.stopsCount || 5),
        completed: Number(b.completed || 0),
        totalAmount: Number(b.totalAmount || 0),
        status: String(b.status || 'En cours'),
        date: String(b.date || new Date().toISOString().slice(0, 10)),
      };
      db.routes.unshift(rt);
      this.save(db);
      return { status: 201, data: rt };
    }

    // 13. Services
    if (upperMethod === 'GET' && pathname === '/api/services') {
      return {
        status: 200,
        data: { catalog: db.serviceCatalog, schedules: db.serviceSchedules },
      };
    }
    if (upperMethod === 'POST' && pathname === '/api/services/catalog') {
      const svc: StoredServiceItem = {
        id: this.nextId(db),
        code: `SRV-${String(db.serviceCatalog.length + 1).padStart(3, '0')}`,
        name: String(b.name || 'Prestation'),
        category: String(b.category || 'Prestation'),
        price: Number(b.price || 0),
        durationMin: Number(b.durationMin || 60),
        tvaRate: Number(b.tvaRate ?? 19),
      };
      db.serviceCatalog.push(svc);
      this.save(db);
      return { status: 201, data: svc };
    }
    if (upperMethod === 'POST' && pathname === '/api/services/schedules') {
      const sc: StoredServiceSchedule = {
        id: this.nextId(db),
        reference: nextRef('PLN-', db.serviceSchedules.length),
        serviceName: String(b.serviceName || 'Prestation'),
        customerName: String(b.customerName || 'Client'),
        technician: String(b.technician || 'Technicien'),
        date: String(b.date || new Date().toISOString().slice(0, 10)),
        time: String(b.time || '10:00'),
        status: String(b.status || 'Planifié'),
        amount: Number(b.amount || 0),
      };
      db.serviceSchedules.unshift(sc);
      this.save(db);
      return { status: 201, data: sc };
    }

    // 14. Production
    if (upperMethod === 'GET' && pathname === '/api/production') {
      return {
        status: 200,
        data: {
          recipes: db.recipes,
          orders: db.productionOrders,
          losses: db.productionLosses,
        },
      };
    }
    if (upperMethod === 'POST' && pathname === '/api/production/recipes') {
      const rec: StoredProductionRecipe = {
        id: this.nextId(db),
        code: `REC-${String(db.recipes.length + 1).padStart(4, '0')}`,
        name: String(b.name || 'Recette'),
        outputProduct: String(b.outputProduct || 'Produit fini'),
        outputQuantity: Number(b.outputQuantity || 1),
        rawMaterialsJson: JSON.stringify(b.rawMaterials || []),
        laborCost: Number(b.laborCost || 0),
        estimatedCost: Number(b.estimatedCost || 0),
      };
      db.recipes.push(rec);
      this.save(db);
      return { status: 201, data: rec };
    }
    if (upperMethod === 'POST' && pathname === '/api/production/orders') {
      const recipe = db.recipes.find((r) => r.id === Number(b.recipeId));
      if (!recipe) return { status: 400, data: { error: 'Recette introuvable' } };
      const qty = Number(b.quantity || 1);
      const order: StoredProductionOrder = {
        id: this.nextId(db),
        reference: nextRef('OP-', db.productionOrders.length),
        recipeId: recipe.id,
        productName: recipe.outputProduct,
        quantity: qty,
        totalCost: Number((recipe.estimatedCost * (qty / Math.max(1, recipe.outputQuantity))).toFixed(2)),
        status: 'En cours',
        operator: String(b.operator || 'Atelier Production'),
        startedAt: new Date().toISOString(),
        completedAt: null,
      };
      db.productionOrders.unshift(order);
      this.save(db);
      return { status: 201, data: order };
    }
    if (upperMethod === 'PUT' && pathname.startsWith('/api/production/orders/') && pathname.endsWith('/complete')) {
      const id = Number(pathname.split('/')[4]);
      const order = db.productionOrders.find((o) => o.id === id);
      if (!order) return { status: 404, data: { error: 'Ordre introuvable' } };
      order.status = 'Terminé';
      order.completedAt = new Date().toISOString();
      this.save(db);
      return { status: 200, data: order };
    }
    if (upperMethod === 'POST' && pathname === '/api/production/losses') {
      const qty = Number(b.quantity || 1);
      const unitCost = Number(b.unitCost || 0);
      const loss: StoredProductionLoss = {
        id: this.nextId(db),
        reference: nextRef('PRT-', db.productionLosses.length),
        orderRef: String(b.orderRef || 'OP-'),
        material: String(b.material || 'Matière'),
        quantity: qty,
        unitCost,
        totalLoss: Number((qty * unitCost).toFixed(2)),
        reason: String(b.reason || 'Rebut fabrication'),
        createdAt: new Date().toISOString(),
      };
      db.productionLosses.unshift(loss);
      this.save(db);
      return { status: 201, data: loss };
    }

    // 15. Returns
    if (upperMethod === 'GET' && pathname === '/api/returns') {
      return { status: 200, data: db.returns };
    }
    if (upperMethod === 'POST' && pathname === '/api/returns') {
      const ret: StoredProductReturn = {
        id: this.nextId(db),
        reference: nextRef('RET-', db.returns.length),
        partyType: String(b.partyType || 'Client'),
        partyName: String(b.partyName || ''),
        articleName: String(b.articleName || ''),
        quantity: Number(b.quantity || 1),
        amount: Number(b.amount || 0),
        reason: String(b.reason || 'Retour marchandise'),
        status: 'Validé',
        createdAt: new Date().toISOString(),
      };
      db.returns.unshift(ret);
      this.save(db);
      return { status: 201, data: ret };
    }

    return { status: 404, data: { error: `Endpoint non supporté: ${method} ${pathname}` } };
  }
}

export const browserErpStore = new LocalErpStore();

let nativeFetchRef: typeof fetch | null =
  typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function'
    ? globalThis.fetch.bind(globalThis)
    : null;

function resolveApiPath(input: RequestInfo | URL): string {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.pathname + input.search
        : input.url;
  if (typeof window !== 'undefined' && rawUrl.startsWith(window.location.origin)) {
    return rawUrl.slice(window.location.origin.length);
  }
  return rawUrl;
}

export async function erpFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const urlPath = resolveApiPath(input);
  if (!urlPath.startsWith('/api/')) {
    if (nativeFetchRef) {
      return nativeFetchRef(input, init);
    }
    throw new Error(`Fetch indisponible pour ${urlPath}`);
  }

  const method = (
    init?.method ||
    (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET') ||
    'GET'
  ).toUpperCase();

  let parsedBody: unknown = undefined;
  if (typeof init?.body === 'string') {
    try {
      parsedBody = JSON.parse(init.body);
    } catch {
      parsedBody = undefined;
    }
  }

  const result = browserErpStore.handleRequest(method, urlPath, parsedBody);
  return new Response(JSON.stringify(result.data), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

let fetchInstalled = false;
export function installBrowserCacheFetch(targetWindow?: Record<string, unknown>): void {
  const win =
    targetWindow ??
    (typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null);
  if (!win) return;
  if (!targetWindow && fetchInstalled) return;
  if (!targetWindow) fetchInstalled = true;

  if (!nativeFetchRef && typeof win.fetch === 'function') {
    nativeFetchRef = (win.fetch as typeof fetch).bind(win);
  }

  const descriptor = Object.getOwnPropertyDescriptor(win, 'fetch');
  if (descriptor && descriptor.configurable === false) {
    // Host environment locked window.fetch as non-configurable; erpFetch handles /api/* directly.
    return;
  }

  try {
    Object.defineProperty(win, 'fetch', {
      value: erpFetch,
      configurable: true,
      writable: true,
      enumerable: true,
    });
  } catch {
    // Ignore if global/window denies redefining fetch; erpFetch handles /api/* directly.
  }
}
