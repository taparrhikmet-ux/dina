import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Barcode,
  LayoutGrid,
  List,
  Rows3,
  Star,
  Maximize2,
  Minimize2,
  CheckSquare,
  Plus,
  Minus,
  Trash2,
  Gift,
  PauseCircle,
  PlayCircle,
  History,
  HelpCircle,
  CreditCard,
  Banknote,
  Smartphone,
  FileCheck,
  Landmark,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDA,
  calculateCartTotals,
  PaymentMethod,
} from '../utils/fiscal';
import { PrintModal, PrintableDocumentData } from '../components/PrintModal';
import { erpFetch } from '../utils/localErpStore';

interface Article {
  id: number;
  designation: string;
  designationAr: string;
  reference: string;
  barcode: string;
  categoryId: number | null;
  category?: { id: number; name: string; color: string } | null;
  salePrice: number;
  semiWholesalePrice: number;
  wholesalePrice: number;
  superWholesalePrice: number;
  tvaRate: number;
  stock: number;
  isFavorite: boolean;
}

interface Customer {
  id: number;
  code: string;
  name: string;
  priceTier: string;
  currentDebt: number;
  address?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
}

interface CartLine {
  articleId: number;
  designation: string;
  reference: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  tvaRate: number;
  isGift: boolean;
}

interface HeldCart {
  id: string;
  customerName: string;
  customerId: number;
  items: CartLine[];
  globalDiscount: number;
  createdAt: string;
}

interface SaleRecord {
  id: number;
  reference: string;
  customerName: string;
  totalTTC: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  paidAmount: number;
  changeAmount: number;
  cashier: string;
  items: {
    designation: string;
    reference: string;
    quantity: number;
    unitPrice: number;
    tvaRate: number;
    isGift: boolean;
    totalHT: number;
    totalTTC: number;
  }[];
}

const PAYMENT_METHODS: { label: PaymentMethod; short: string; icon: React.FC<{ className?: string }> }[] = [
  { label: 'Espèces', short: 'Espèces', icon: Banknote },
  { label: 'Carte bancaire', short: 'Carte', icon: CreditCard },
  { label: 'Paiement mobile', short: 'Mobile', icon: Smartphone },
  { label: 'Chèque', short: 'Chèque', icon: FileCheck },
  { label: 'Virement', short: 'Virement', icon: Landmark },
];

export function PosPage() {
  const { t, categories, settings, triggerRefresh, showToast, navigate } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'compact'>('grid');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Cart state
  const [cart, setCart] = useState<CartLine[]>([]);
  const [globalDiscount, setGlobalDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Espèces');
  const [heldCarts, setHeldCarts] = useState<HeldCart[]>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('trans_stats_held_carts') ||
          localStorage.getItem('dinatek_held_carts') ||
          '[]'
      );
    } catch {
      return [];
    }
  });

  // Modals
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [salesHistory, setSalesHistory] = useState<SaleRecord[]>([]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocumentData | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    const [aRes, cRes] = await Promise.all([erpFetch('/api/articles'), erpFetch('/api/customers')]);
    if (aRes.ok) setArticles(await aRes.json());
    if (cRes.ok) {
      const cData: Customer[] = await cRes.json();
      setCustomers(cData);
      const def = cData.find((c) => c.name === 'Client Comptoir');
      if (def) setSelectedCustomerId(def.id);
      else if (selectedCustomerId && !cData.some((c) => c.id === selectedCustomerId)) {
        setSelectedCustomerId(0);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    localStorage.setItem('trans_stats_held_carts', JSON.stringify(heldCarts));
  }, [heldCarts]);

  const currentCustomer = useMemo(
    () => (selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) || null : null),
    [customers, selectedCustomerId]
  );

  const getPriceForTier = (art: Article, tier?: string): number => {
    if (tier === 'Semi-Gros') return art.semiWholesalePrice || art.salePrice;
    if (tier === 'Gros') return art.wholesalePrice || art.salePrice;
    if (tier === 'Super Gros') return art.superWholesalePrice || art.salePrice;
    return art.salePrice;
  };

  const addToCart = (art: Article) => {
    if (multiSelectMode) {
      setSelectedIds((prev) =>
        prev.includes(art.id) ? prev.filter((id) => id !== art.id) : [...prev, art.id]
      );
      return;
    }
    const unitPrice = getPriceForTier(art, currentCustomer?.priceTier);
    setCart((prev) => {
      const existing = prev.find((l) => l.articleId === art.id && !l.isGift);
      if (existing) {
        return prev.map((l) =>
          l.articleId === art.id && !l.isGift ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          articleId: art.id,
          designation: art.designation,
          reference: art.reference,
          quantity: 1,
          unitPrice,
          discountPercent: 0,
          tvaRate: art.tvaRate,
          isGift: false,
        },
      ];
    });
  };

  const addSelectedMulti = () => {
    const picked = articles.filter((a) => selectedIds.includes(a.id));
    picked.forEach((art) => {
      const unitPrice = getPriceForTier(art, currentCustomer?.priceTier);
      setCart((prev) => {
        const ex = prev.find((l) => l.articleId === art.id && !l.isGift);
        if (ex) {
          return prev.map((l) =>
            l.articleId === art.id && !l.isGift ? { ...l, quantity: l.quantity + 1 } : l
          );
        }
        return [
          ...prev,
          {
            articleId: art.id,
            designation: art.designation,
            reference: art.reference,
            quantity: 1,
            unitPrice,
            discountPercent: 0,
            tvaRate: art.tvaRate,
            isGift: false,
          },
        ];
      });
    });
    setSelectedIds([]);
    setMultiSelectMode(false);
  };

  const totals = useMemo(
    () =>
      calculateCartTotals(
        cart,
        globalDiscount,
        paymentMethod,
        settings?.timbreEnabled ?? true
      ),
    [cart, globalDiscount, paymentMethod, settings?.timbreEnabled]
  );

  // POS Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (e.shiftKey) {
          setIsFullscreen((v) => !v);
        } else {
          searchRef.current?.focus();
        }
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setOnlyFavorites((v) => !v);
      } else if (e.ctrlKey && e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) holdCurrentCart();
        else setHoldModalOpen(true);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (cart.length > 0) {
          setPaidAmountInput(String(totals.totalTTC));
          setCheckoutOpen(true);
        }
      } else if (e.key === 'F8') {
        e.preventDefault();
        openHistory();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const holdCurrentCart = () => {
    if (cart.length === 0) return;
    const held: HeldCart = {
      id: `ATT-${Date.now().toString().slice(-4)}`,
      customerName: currentCustomer?.name || 'Client Comptoir',
      customerId: selectedCustomerId,
      items: cart,
      globalDiscount,
      createdAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    setHeldCarts((prev) => [held, ...prev]);
    setCart([]);
    setGlobalDiscount(0);
    showToast('Vente mise en attente');
  };

  const resumeHeldCart = (h: HeldCart) => {
    setCart(h.items);
    setSelectedCustomerId(h.customerId);
    setGlobalDiscount(h.globalDiscount);
    setHeldCarts((prev) => prev.filter((item) => item.id !== h.id));
    setHoldModalOpen(false);
    showToast(`Ticket ${h.id} repris`);
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    const res = await erpFetch('/api/sales');
    if (res.ok) setSalesHistory(await res.json());
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = barcodeInput.trim();
    if (!q) return;
    const match = articles.find(
      (a) => a.barcode === q || a.reference.toLowerCase() === q.toLowerCase()
    );
    if (match) {
      addToCart(match);
      setBarcodeInput('');
      showToast(`Ajouté : ${match.designation}`);
    } else {
      showToast('Code-barres introuvable');
    }
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const paid = Number(paidAmountInput || totals.totalTTC);
      const res = await erpFetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: currentCustomer?.id,
          customerName: currentCustomer?.name || 'Client Comptoir',
          items: cart.map((c) => ({
            articleId: c.articleId,
            designation: c.designation,
            reference: c.reference,
            quantity: c.quantity,
            unitPrice: c.unitPrice,
            discount: c.discountPercent,
            tvaRate: c.tvaRate,
            isGift: c.isGift,
          })),
          globalDiscountPercent: globalDiscount,
          paymentMethod,
          paidAmount: paid,
          cashier: 'Administrateur',
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast(err.error || 'Erreur encaissement');
        setSubmitting(false);
        return;
      }
      const created: SaleRecord = await res.json();
      setCheckoutOpen(false);
      setCart([]);
      setGlobalDiscount(0);
      await loadData();
      triggerRefresh();
      showToast(`Vente ${created.reference} encaissée`);
      setPrintDoc({
        reference: created.reference,
        type: 'Ticket de Caisse',
        date: created.createdAt,
        customerName: created.customerName,
        customerAddress: currentCustomer?.address,
        customerNif: currentCustomer?.nif,
        customerNis: currentCustomer?.nis,
        customerRc: currentCustomer?.rc,
        customerAi: currentCustomer?.ai,
        paymentMethod: created.paymentMethod,
        cashier: created.cashier,
        subtotalHT: created.subtotalHT,
        discountTotal: created.discountTotal,
        tvaTotal: created.tvaTotal,
        timbreFiscal: created.timbreFiscal,
        totalTTC: created.totalTTC,
        paidAmount: created.paidAmount,
        changeAmount: created.changeAmount,
        items: created.items,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (onlyFavorites && !a.isFavorite) return false;
      if (selectedCat !== 'all' && a.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        a.designation.toLowerCase().includes(q) ||
        a.reference.toLowerCase().includes(q) ||
        a.barcode.includes(q)
      );
    });
  }, [articles, search, selectedCat, onlyFavorites]);

  const paidNum = Number(paidAmountInput || 0);
  const changeDue = Math.max(0, paidNum - totals.totalTTC);

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-40 bg-[#f9fafb] dark:bg-[#080d17] p-4'
          : 'min-h-[calc(100vh-112px)]'
      } grid grid-cols-1 lg:grid-cols-12 gap-4`}
    >
      {/* Left Panel: Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3 min-w-0">
        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-2.5 flex items-center gap-1.5 overflow-x-auto">
          <div className="relative flex-1 min-w-[140px]">
            <Search className="w-4 h-4 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher article, réf... (Ctrl+F)"
              className="w-full ps-8 pe-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setMultiSelectMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
              multiSelectMode
                ? 'bg-blue-600 text-white border-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{t('multiSelect')}</span>
          </button>

          <button
            type="button"
            onClick={() => setScannerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
              scannerOpen
                ? 'bg-orange-500 text-white border-orange-500'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Barcode className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('scanner')}</span>
          </button>

          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Vue grille"
              className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-slate-200 dark:bg-slate-700' : ''}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Vue liste"
              className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-slate-200 dark:bg-slate-700' : ''}`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              aria-label="Vue compacte"
              className={`p-1.5 rounded ${viewMode === 'compact' ? 'bg-slate-200 dark:bg-slate-700' : ''}`}
            >
              <Rows3 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium border ${
              onlyFavorites
                ? 'bg-amber-500 text-white border-amber-500'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
            title="Ctrl+S"
          >
            <Star className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{t('favorites')}</span>
          </button>

          <button
            type="button"
            onClick={openHistory}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            aria-label={t('salesHistory')}
            title="Historique (F8)"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            aria-label="Raccourcis clavier"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            aria-label="Plein écran"
            title="Ctrl+Shift+F"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Barcode Scanner Input Bar */}
        {scannerOpen && (
          <form
            onSubmit={handleBarcodeSubmit}
            className="rounded-xl border border-orange-200 dark:border-orange-900 bg-orange-50/70 dark:bg-orange-950/30 p-2.5 flex items-center gap-2"
          >
            <Barcode className="w-4 h-4 text-orange-600 shrink-0" />
            <input
              type="text"
              autoFocus
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scannez ou saisissez un code-barres (ex: 6130001000012) puis Entrée"
              className="flex-1 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-orange-500 text-white text-xs font-semibold"
            >
              Ajouter
            </button>
          </form>
        )}

        {/* Multi-select action bar */}
        {multiSelectMode && selectedIds.length > 0 && (
          <div className="rounded-xl bg-blue-600 text-white px-4 py-2 flex items-center justify-between text-xs">
            <span>{selectedIds.length} article(s) sélectionné(s)</span>
            <button
              type="button"
              onClick={addSelectedMulti}
              className="px-3 py-1 rounded-lg bg-white text-blue-700 font-semibold"
            >
              Ajouter la sélection au panier
            </button>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCat === 'all'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Toutes catégories ({articles.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedCat === cat.id
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Product Grid / List / Compact */}
        <div className="flex-1 overflow-y-auto pr-0.5">
          {filteredArticles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0f172a] p-10 text-center space-y-3">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {articles.length === 0
                  ? 'Votre catalogue est encore vide'
                  : 'Aucun article ne correspond à votre recherche'}
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {articles.length === 0
                  ? 'Ajoutez votre premier article avec prix d’achat, prix de vente et stock initial pour commencer à encaisser.'
                  : 'Modifiez votre recherche ou réinitialisez les filtres de catégorie.'}
              </p>
              {articles.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/articles')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Créer mon premier article
                </button>
              )}
            </div>
          ) : viewMode === 'grid' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredArticles.map((art) => {
                const price = getPriceForTier(art, currentCustomer?.priceTier);
                const isSelected = selectedIds.includes(art.id);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => addToCart(art)}
                    className={`text-start rounded-xl border p-3.5 bg-white dark:bg-[#0f172a] hover:border-blue-500 transition-all flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono-num">{art.reference}</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            art.stock <= 0
                              ? 'text-red-500'
                              : art.stock <= 15
                              ? 'text-amber-500'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          Stock: {art.stock}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {art.designation}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-sm font-bold tabular-nums text-blue-600 dark:text-blue-400">
                        {formatDA(price)}
                      </span>
                      <span className="text-[10px] text-slate-400">TVA {art.tvaRate}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode !== 'grid' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] divide-y divide-slate-100 dark:divide-slate-800">
              {filteredArticles.map((art) => {
                const price = getPriceForTier(art, currentCustomer?.priceTier);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => addToCart(art)}
                    className={`w-full text-start px-4 ${
                      viewMode === 'compact' ? 'py-2' : 'py-3'
                    } hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {art.designation}
                      </div>
                      {viewMode === 'list' && (
                        <div className="text-[11px] text-slate-500">
                          {art.reference} · {art.category?.name || 'Général'} · TVA {art.tvaRate}%
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-xs text-slate-500 tabular-nums">Stock: {art.stock}</span>
                      <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                        {formatDA(price)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Panier */}
      <div className="lg:col-span-5 xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] flex flex-col overflow-hidden h-[calc(100vh-120px)] sticky top-20">
        {/* Cart Header + Customer Selector */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('cartTitle')} ({cart.reduce((s, c) => s + c.quantity, 0)})
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => (cart.length > 0 ? holdCurrentCart() : setHoldModalOpen(true))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="Mettre en attente / Reprendre (Ctrl+F9)"
              >
                <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('holdSale')}</span>
                {heldCarts.length > 0 && (
                  <span className="font-bold text-amber-600">({heldCarts.length})</span>
                )}
              </button>
              {heldCarts.length > 0 && cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHoldModalOpen(true)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-blue-600"
                  aria-label="Reprendre un ticket en attente"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                </button>
              )}
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label="Vider le panier"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="pos-customer" className="sr-only">
              Client
            </label>
            <select
              id="pos-customer"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium focus:outline-none focus:border-blue-500"
            >
              <option value={0}>Client Comptoir (Détail)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.priceTier}) {c.currentDebt > 0 ? `— Dette: ${formatDA(c.currentDebt)}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Lines */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 px-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 text-xs text-slate-400">
              {t('emptyCart')}
            </div>
          ) : (
            cart.map((line, index) => (
              <div key={`${line.articleId}-${index}`} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {line.designation}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {line.isGift ? 'Offert (0,00 DA)' : formatDA(line.unitPrice)} · TVA {line.tvaRate}%
                    </div>
                  </div>
                  <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                    {line.isGift
                      ? '0,00 DA'
                      : formatDA(
                          line.quantity *
                            line.unitPrice *
                            (1 - line.discountPercent / 100) *
                            (1 + line.tvaRate / 100)
                        )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((item, i) =>
                              i === index ? { ...item, quantity: item.quantity - 1 } : item
                            )
                            .filter((item) => item.quantity > 0)
                        )
                      }
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Diminuer ${line.designation}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, quantity: item.quantity + 1 } : item
                          )
                        )
                      }
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Augmenter ${line.designation}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={line.discountPercent || ''}
                      placeholder="% rem"
                      onChange={(e) => {
                        const val = Math.min(100, Math.max(0, Number(e.target.value || 0)));
                        setCart((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, discountPercent: val } : item
                          )
                        );
                      }}
                      className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] tabular-nums"
                      aria-label={`Remise % pour ${line.designation}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, isGift: !item.isGift } : item
                          )
                        )
                      }
                      className={`p-1.5 rounded-lg border text-xs ${
                        line.isGift
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                      title="Marquer offert"
                      aria-label={`Offert ${line.designation}`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== index))}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label={`Supprimer ${line.designation}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Summary & Checkout */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5 text-xs">
          {/* Quick Payment Selector */}
          <div className="grid grid-cols-5 gap-1">
            {PAYMENT_METHODS.map((pm) => {
              const Icon = pm.icon;
              const active = paymentMethod === pm.label;
              return (
                <button
                  key={pm.label}
                  type="button"
                  onClick={() => setPaymentMethod(pm.label)}
                  title={pm.label}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[10px] font-medium transition-colors ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mb-0.5" />
                  <span className="truncate w-full text-center">{pm.short}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t('subtotalHT')}</span>
              <span className="tabular-nums font-medium">{formatDA(totals.subtotalHT)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>{t('globalDiscount')} (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={globalDiscount || ''}
                placeholder="0"
                onChange={(e) =>
                  setGlobalDiscount(Math.min(100, Math.max(0, Number(e.target.value || 0))))
                }
                className="w-16 px-2 py-0.5 text-end rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t('tva')}</span>
              <span className="tabular-nums font-medium">{formatDA(totals.tvaTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>
                {t('timbreFiscal')}{' '}
                <span className="text-[10px]">
                  ({paymentMethod === 'Espèces' ? 'Barème 2025' : 'Exonéré'})
                </span>
              </span>
              <span className="tabular-nums font-medium">{formatDA(totals.timbreFiscal)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {t('totalTTC')}
              </span>
              <span className="text-xl font-bold tabular-nums text-[#0ea5e9]">
                {formatDA(totals.totalTTC)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => {
              setPaidAmountInput(String(totals.totalTTC));
              setCheckoutOpen(true);
            }}
            className="w-full py-3 rounded-xl dinatek-gradient text-white font-bold text-sm shadow-sm disabled:opacity-40 hover:opacity-95 transition-opacity"
          >
            {t('checkout')} (Ctrl+P)
          </button>
        </div>
      </div>

      {/* Checkout Payment Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                Encaissement — {currentCustomer?.name || 'Client Comptoir'}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 p-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-900 dark:text-sky-200">
                Total TTC à payer
              </span>
              <span className="text-2xl font-bold tabular-nums text-[#0ea5e9]">
                {formatDA(totals.totalTTC)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mode de paiement
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm.label}
                    type="button"
                    onClick={() => setPaymentMethod(pm.label)}
                    className={`py-2 px-2 rounded-lg border text-xs font-medium ${
                      paymentMethod === pm.label
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="paid-amount" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Montant reçu (DA)
              </label>
              <input
                id="paid-amount"
                type="number"
                value={paidAmountInput}
                onChange={(e) => setPaidAmountInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-bold tabular-nums"
              />
              <div className="flex flex-wrap gap-1.5">
                {[500, 1000, 2000, 5000, 10000].map((billet) => (
                  <button
                    key={billet}
                    type="button"
                    onClick={() => setPaidAmountInput(String(billet))}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium tabular-nums hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    {billet} DA
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPaidAmountInput(String(totals.totalTTC))}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 text-xs font-semibold"
                >
                  Exact
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-slate-500">Monnaie à rendre :</span>
              <span className="text-base font-bold tabular-nums text-emerald-600">
                {formatDA(changeDue)}
              </span>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCompleteSale}
                className="flex-1 py-2.5 rounded-xl dinatek-gradient text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Validation...' : 'Valider & Imprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hold / Resume Modal */}
      {holdModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Tickets en attente</h3>
              <button type="button" onClick={() => setHoldModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {heldCarts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Aucun ticket en attente.</p>
            ) : (
              <div className="space-y-2">
                {heldCarts.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold">
                        {h.id} · {h.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {h.items.length} article(s) · {h.createdAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => resumeHeldCart(h)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Reprendre
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sales History (F8) Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t('salesHistory')} (F8)</h3>
              <button type="button" onClick={() => setHistoryOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {salesHistory.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">
                      {s.reference} · {s.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(s.createdAt).toLocaleString('fr-DZ')} · {s.paymentMethod}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold tabular-nums">{formatDA(s.totalTTC)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryOpen(false);
                        setPrintDoc({
                          reference: s.reference,
                          type: 'Ticket de Caisse',
                          date: s.createdAt,
                          customerName: s.customerName,
                          paymentMethod: s.paymentMethod,
                          cashier: s.cashier,
                          subtotalHT: s.subtotalHT,
                          discountTotal: s.discountTotal,
                          tvaTotal: s.tvaTotal,
                          timbreFiscal: s.timbreFiscal,
                          totalTTC: s.totalTTC,
                          paidAmount: s.paidAmount,
                          changeAmount: s.changeAmount,
                          items: s.items,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      Ticket
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts Modal */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-sm w-full p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Raccourcis Clavier POS</h3>
              <button type="button" onClick={() => setShortcutsOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Ctrl + F', 'Rechercher un article'],
                ['Ctrl + S', 'Filtrer les favoris'],
                ['Ctrl + Shift + F', 'Mode plein écran'],
                ['Ctrl + F9', 'Mettre en attente / Reprendre'],
                ['Ctrl + P', 'Encaisser la vente'],
                ['F8', 'Historique des ventes'],
              ].map(([k, desc]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">{desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px]">
                    {k}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      {printDoc && (
        <PrintModal data={printDoc} initialMode="ticket" onClose={() => setPrintDoc(null)} />
      )}
    </div>
  );
}
