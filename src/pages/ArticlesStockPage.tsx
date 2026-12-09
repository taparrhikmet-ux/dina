import React, { useEffect, useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Package,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Trash2,
  Edit3,
  X,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA } from '../utils/fiscal';
import { erpFetch } from '../utils/localErpStore';

interface Article {
  id: number;
  designation: string;
  designationAr: string;
  reference: string;
  barcode: string;
  categoryId: number | null;
  category?: { id: number; name: string } | null;
  unitId: number | null;
  unit?: { id: number; name: string; symbol: string } | null;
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
}

interface StockMovement {
  id: number;
  articleId: number;
  article: { designation: string; reference: string };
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

const EMPTY_FORM = {
  designation: '',
  designationAr: '',
  reference: '',
  barcode: '',
  categoryId: '',
  unitId: '',
  unitsPerCarton: 1,
  cartonsPerPalette: 1,
  purchasePrice: 0,
  salePrice: 0,
  semiWholesalePrice: 0,
  wholesalePrice: 0,
  superWholesalePrice: 0,
  tvaRate: 19,
  stock: 0,
  minStock: 5,
  lotNumber: '',
  expiryDate: '',
};

export function ArticlesStockPage({ mode }: { mode: 'articles' | 'stock' }) {
  const { categories, units, showToast, triggerRefresh } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [search, setSearch] = useState('');
  const [stockTab, setStockTab] = useState<
    'list' | 'state' | 'lots' | 'movements' | 'alerts' | 'inventory'
  >(mode === 'stock' ? 'state' : 'list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Stock Movement Modal
  const [moveModal, setMoveModal] = useState<'Entrée' | 'Sortie' | null>(null);
  const [moveArticleId, setMoveArticleId] = useState<number>(0);
  const [moveQty, setMoveQty] = useState<string>('10');
  const [moveCost, setMoveCost] = useState<string>('0');
  const [moveReason, setMoveReason] = useState<string>('');

  const loadAll = async () => {
    const [aRes, mRes] = await Promise.all([
      erpFetch('/api/articles'),
      erpFetch('/api/stock/movements'),
    ]);
    if (aRes.ok) {
      const data: Article[] = await aRes.json();
      setArticles(data);
      if (data.length > 0 && !moveArticleId) {
        setMoveArticleId(data[0].id);
        setMoveCost(String(data[0].purchasePrice));
      }
    }
    if (mRes.ok) setMovements(await mRes.json());
  };

  useEffect(() => {
    loadAll();
  }, []);

  const kpis = useMemo(() => {
    const totalArticles = articles.length;
    const totalUnits = articles.reduce((s, a) => s + a.stock, 0);
    const totalValue = articles.reduce((s, a) => s + a.stock * (a.cump || a.purchasePrice), 0);
    const lowCount = articles.filter((a) => a.stock <= a.minStock).length;
    return { totalArticles, totalUnits, totalValue, lowCount };
  }, [articles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.designation.toLowerCase().includes(q) ||
        a.reference.toLowerCase().includes(q) ||
        a.barcode.includes(q)
    );
  }, [articles, search]);

  const openNewArticle = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      reference: `ART-${String(articles.length + 1).padStart(4, '0')}`,
      barcode: `613${Math.floor(1000000000 + Math.random() * 8999999999)}`.slice(0, 13),
      categoryId: categories[0] ? String(categories[0].id) : '',
      unitId: units[0] ? String(units[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEditArticle = (a: Article) => {
    setEditingId(a.id);
    setForm({
      designation: a.designation,
      designationAr: a.designationAr || '',
      reference: a.reference,
      barcode: a.barcode || '',
      categoryId: a.categoryId ? String(a.categoryId) : '',
      unitId: a.unitId ? String(a.unitId) : '',
      unitsPerCarton: a.unitsPerCarton,
      cartonsPerPalette: a.cartonsPerPalette,
      purchasePrice: a.purchasePrice,
      salePrice: a.salePrice,
      semiWholesalePrice: a.semiWholesalePrice,
      wholesalePrice: a.wholesalePrice,
      superWholesalePrice: a.superWholesalePrice,
      tvaRate: a.tvaRate,
      stock: a.stock,
      minStock: a.minStock,
      lotNumber: a.lotNumber || '',
      expiryDate: a.expiryDate || '',
    });
    setModalOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.designation.trim() || !form.reference.trim()) {
      showToast('Désignation et référence obligatoires');
      return;
    }
    const url = editingId ? `/api/articles/${editingId}` : '/api/articles';
    const method = editingId ? 'PUT' : 'POST';
    const res = await erpFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || 'Erreur enregistrement');
      return;
    }
    setModalOpen(false);
    await loadAll();
    triggerRefresh();
    showToast(editingId ? 'Article mis à jour' : 'Nouvel article ajouté');
  };

  const handleDeleteArticle = async (a: Article) => {
    const res = await erpFetch(`/api/articles/${a.id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
      triggerRefresh();
      showToast(`Article ${a.reference} supprimé`);
    }
  };

  const handleStockMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveModal || !moveArticleId) return;
    const res = await erpFetch('/api/stock/movement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        articleId: moveArticleId,
        type: moveModal,
        quantity: Number(moveQty),
        unitCost: Number(moveCost),
        reason: moveReason,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || 'Erreur mouvement');
      return;
    }
    setMoveModal(null);
    setMoveReason('');
    await loadAll();
    triggerRefresh();
    showToast(`${moveModal} stock enregistrée`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'articles' ? 'Catalogue Articles' : 'Gestion des Stocks & Mouvements'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Valorisation CUMP, multi-tarifs (Détail / Gros), lots et seuils d’alerte
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (articles.length === 0) {
                showToast('Créez d’abord un article dans le catalogue');
                return;
              }
              setMoveModal('Entrée');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            Entrée stock
          </button>
          <button
            type="button"
            onClick={() => {
              if (articles.length === 0) {
                showToast('Créez d’abord un article dans le catalogue');
                return;
              }
              setMoveModal('Sortie');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 text-xs font-semibold"
          >
            <ArrowUpFromLine className="w-3.5 h-3.5" />
            Sortie stock
          </button>
          <button
            type="button"
            onClick={openNewArticle}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nouvel article
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Total Articles</div>
          <div className="text-xl font-bold tabular-nums mt-1">{kpis.totalArticles}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Unités en stock</div>
          <div className="text-xl font-bold tabular-nums mt-1">{kpis.totalUnits}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Stock valorisé (CUMP)</div>
          <div className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-1">
            {formatDA(kpis.totalValue)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Articles en alerte / rupture</div>
          <div className="text-xl font-bold tabular-nums text-amber-600 mt-1">{kpis.lowCount}</div>
        </div>
      </div>

      {/* Tabs (especially for /stock) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {[
            ['list', 'Liste des articles'],
            ['state', 'État du stock'],
            ['lots', 'Lots & Péremption'],
            ['movements', 'Mouvements'],
            ['alerts', `Alertes (${kpis.lowCount})`],
            ['inventory', 'Inventaire'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStockTab(key as typeof stockTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                stockTab === key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par désignation ou réf..."
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-xs"
          />
        </div>
      </div>

      {/* Main Table View */}
      {stockTab === 'movements' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-4 text-start">Date</th>
                <th className="py-3 px-4 text-start">Référence</th>
                <th className="py-3 px-4 text-start">Article</th>
                <th className="py-3 px-4 text-start">Type</th>
                <th className="py-3 px-4 text-end">Quantité</th>
                <th className="py-3 px-4 text-end">Avant</th>
                <th className="py-3 px-4 text-end">Après</th>
                <th className="py-3 px-4 text-start">Motif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Aucun mouvement de stock enregistré pour le moment.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 tabular-nums">
                      {new Date(m.createdAt).toLocaleString('fr-DZ')}
                    </td>
                    <td className="py-2.5 px-4 font-mono-num">{m.reference}</td>
                    <td className="py-2.5 px-4 font-medium">{m.article?.designation}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`font-semibold ${
                          m.type === 'Entrée' ? 'text-emerald-600' : 'text-orange-600'
                        }`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-end tabular-nums font-bold">{m.quantity}</td>
                    <td className="py-2.5 px-4 text-end tabular-nums">{m.previousStock}</td>
                    <td className="py-2.5 px-4 text-end tabular-nums font-semibold">{m.newStock}</td>
                    <td className="py-2.5 px-4 text-slate-500">{m.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Désignation</th>
                <th className="py-3 px-3 text-start">Référence</th>
                <th className="py-3 px-3 text-start">Catégorie</th>
                {stockTab === 'lots' ? (
                  <>
                    <th className="py-3 px-3 text-start">N° Lot</th>
                    <th className="py-3 px-3 text-start">Date Péremption</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-3 text-end">Prix d’achat</th>
                    <th className="py-3 px-3 text-end">CUMP</th>
                    <th className="py-3 px-3 text-end">Prix de vente</th>
                  </>
                )}
                <th className="py-3 px-3 text-end">Stock</th>
                <th className="py-3 px-3 text-end">Stock valorisé</th>
                <th className="py-3 px-3 text-start">Statut</th>
                <th className="py-3 px-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(stockTab === 'alerts'
                ? filtered.filter((a) => a.stock <= a.minStock)
                : filtered
              ).length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    {articles.length === 0
                      ? 'Aucun article dans le catalogue. Cliquez sur « Nouvel article » pour commencer.'
                      : 'Aucun article trouvé pour ce filtre.'}
                  </td>
                </tr>
              ) : (
                (stockTab === 'alerts'
                  ? filtered.filter((a) => a.stock <= a.minStock)
                  : filtered
                ).map((a) => {
                const val = a.stock * (a.cump || a.purchasePrice);
                const statusText =
                  a.stock <= 0 ? 'Rupture' : a.stock <= a.minStock ? 'Stock faible' : 'En stock';
                const statusColor =
                  a.stock <= 0
                    ? 'text-red-600'
                    : a.stock <= a.minStock
                    ? 'text-amber-600'
                    : 'text-emerald-600';

                return (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {a.designation}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-500">{a.reference}</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      {a.category?.name || '—'}
                    </td>
                    {stockTab === 'lots' ? (
                      <>
                        <td className="py-2.5 px-3 font-mono-num">{a.lotNumber || '—'}</td>
                        <td className="py-2.5 px-3 tabular-nums">{a.expiryDate || 'Sans date'}</td>
                      </>
                    ) : (
                      <>
                        <td className="py-2.5 px-3 text-end tabular-nums">
                          {formatDA(a.purchasePrice)}
                        </td>
                        <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(a.cump)}</td>
                        <td className="py-2.5 px-3 text-end tabular-nums font-semibold">
                          {formatDA(a.salePrice)}
                        </td>
                      </>
                    )}
                    <td className="py-2.5 px-3 text-end tabular-nums font-bold">
                      {a.stock} {a.unit?.symbol || 'U'}
                    </td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(val)}</td>
                    <td className={`py-2.5 px-3 font-semibold ${statusColor}`}>
                      {a.stock <= a.minStock && <AlertTriangle className="w-3 h-3 inline me-1" />}
                      {statusText}
                    </td>
                    <td className="py-2.5 px-3 text-end">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditArticle(a)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                          aria-label={`Modifier ${a.designation}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteArticle(a)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          aria-label={`Supprimer ${a.designation}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Nouvel Article Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveArticle}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold">
                  {editingId ? 'Modifier Article' : 'Nouvel article'}
                </h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1" htmlFor="art-designation">
                  Désignation *
                </label>
                <input
                  id="art-designation"
                  required
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" htmlFor="art-ref">
                  Référence *
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="art-ref"
                    required
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        reference: `ART-${Math.floor(1000 + Math.random() * 8999)}`,
                      })
                    }
                    className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700"
                    title="Auto-générer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1" htmlFor="art-barcode">
                  Code-barres EAN13
                </label>
                <input
                  id="art-barcode"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" htmlFor="art-cat">
                  Catégorie
                </label>
                <select
                  id="art-cat"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1" htmlFor="art-unit">
                  Unité
                </label>
                <select
                  id="art-unit"
                  value={form.unitId}
                  onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Unités / Carton</label>
                <input
                  type="number"
                  value={form.unitsPerCarton}
                  onChange={(e) => setForm({ ...form, unitsPerCarton: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Cartons / Palette</label>
                <input
                  type="number"
                  value={form.cartonsPerPalette}
                  onChange={(e) => setForm({ ...form, cartonsPerPalette: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" htmlFor="art-buy">
                  Prix d’achat HT (DA)
                </label>
                <input
                  id="art-buy"
                  type="number"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="art-sale">
                  Prix de vente Détail HT (DA)
                </label>
                <input
                  id="art-sale"
                  type="number"
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Prix Semi-Gros (DA)</label>
                <input
                  type="number"
                  value={form.semiWholesalePrice}
                  onChange={(e) => setForm({ ...form, semiWholesalePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Prix Gros (DA)</label>
                <input
                  type="number"
                  value={form.wholesalePrice}
                  onChange={(e) => setForm({ ...form, wholesalePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Prix Super Gros (DA)</label>
                <input
                  type="number"
                  value={form.superWholesalePrice}
                  onChange={(e) => setForm({ ...form, superWholesalePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="art-tva">
                  TVA %
                </label>
                <select
                  id="art-tva"
                  value={form.tvaRate}
                  onChange={(e) => setForm({ ...form, tvaRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value={0}>0% (Exonéré)</option>
                  <option value={9}>9% (Taux réduit)</option>
                  <option value={19}>19% (Taux normal)</option>
                </select>
              </div>

              {!editingId && (
                <div>
                  <label className="block font-semibold mb-1" htmlFor="art-stock">
                    Stock initial
                  </label>
                  <input
                    id="art-stock"
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1" htmlFor="art-min">
                  Stock minimum (alerte)
                </label>
                <input
                  id="art-min"
                  type="number"
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Enregistrer l’article
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Entrée / Sortie Stock Modal */}
      {moveModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleStockMovement}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{moveModal} de stock</h3>
              <button type="button" onClick={() => setMoveModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Article</label>
                <select
                  value={moveArticleId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setMoveArticleId(id);
                    const art = articles.find((x) => x.id === id);
                    if (art) setMoveCost(String(art.purchasePrice));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {articles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.designation} (Stock actuel: {a.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Quantité</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={moveQty}
                    onChange={(e) => setMoveQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Coût unitaire (DA)</label>
                  <input
                    type="number"
                    min={0}
                    value={moveCost}
                    onChange={(e) => setMoveCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Motif / Observation</label>
                <input
                  type="text"
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  placeholder="Ex: Réception fournisseur, casse, inventaire..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Valider {moveModal}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
