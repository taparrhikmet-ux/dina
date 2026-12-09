import React, { useEffect, useState, useMemo } from 'react';
import { Plus, Search, X, Trash2, Banknote } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA } from '../utils/fiscal';
import { erpFetch } from '../utils/localErpStore';

interface Party {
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
}

const EMPTY_PARTY = {
  name: '',
  phone: '',
  email: '',
  address: '',
  wilaya: '16 - Alger',
  nif: '',
  nis: '',
  rc: '',
  ai: '',
  rib: '',
  tin: '',
  priceTier: 'Détail',
  initialDebt: 0,
  advanceBalance: 0,
};

export function PartiesPage({ mode }: { mode: 'customers' | 'suppliers' | 'debts' }) {
  const { showToast, triggerRefresh } = useApp();
  const [customers, setCustomers] = useState<Party[]>([]);
  const [suppliers, setSuppliers] = useState<Party[]>([]);
  const [tab, setTab] = useState<'customers' | 'suppliers'>(
    mode === 'suppliers' ? 'suppliers' : 'customers'
  );
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PARTY);

  // Debt settlement modal
  const [payTarget, setPayTarget] = useState<{ party: Party; kind: 'customers' | 'suppliers' } | null>(
    null
  );
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Espèces');

  const loadAll = async () => {
    const [cRes, sRes] = await Promise.all([erpFetch('/api/customers'), erpFetch('/api/suppliers')]);
    if (cRes.ok) setCustomers(await cRes.json());
    if (sRes.ok) setSuppliers(await sRes.json());
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (mode === 'customers') setTab('customers');
    if (mode === 'suppliers') setTab('suppliers');
  }, [mode]);

  const activeList = tab === 'customers' ? customers : suppliers;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = mode === 'debts' ? activeList.filter((p) => p.currentDebt > 0) : activeList;
    if (!q) return base;
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.nif.includes(q) ||
        p.rc.toLowerCase().includes(q)
    );
  }, [activeList, search, mode]);

  const totalDebt = activeList.reduce((s, p) => s + p.currentDebt, 0);
  const totalAdvances = activeList.reduce((s, p) => s + p.advanceBalance, 0);
  const indebtedCount = activeList.filter((p) => p.currentDebt > 0).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = tab === 'customers' ? '/api/customers' : '/api/suppliers';
    const res = await erpFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      showToast('Erreur création fiche');
      return;
    }
    setModalOpen(false);
    setForm(EMPTY_PARTY);
    await loadAll();
    triggerRefresh();
    showToast(tab === 'customers' ? 'Nouveau client ajouté' : 'Nouveau fournisseur ajouté');
  };

  const handleDelete = async (id: number) => {
    const endpoint = tab === 'customers' ? `/api/customers/${id}` : `/api/suppliers/${id}`;
    const res = await erpFetch(endpoint, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
      showToast('Fiche supprimée');
    }
  };

  const handlePayDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const endpoint = `/api/${payTarget.kind}/${payTarget.party.id}/pay-debt`;
    const res = await erpFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: Number(payAmount), paymentMethod: payMethod }),
    });
    if (!res.ok) {
      showToast('Erreur règlement dette');
      return;
    }
    setPayTarget(null);
    await loadAll();
    triggerRefresh();
    showToast('Règlement enregistré en caisse');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'debts'
              ? 'Gestion des Dettes & Créances'
              : tab === 'customers'
              ? 'Portefeuille Clients'
              : 'Répertoire Fournisseurs'}
          </h1>
          <p className="text-xs text-slate-500">
            Identifiants fiscaux algériens (NIF, NIS, RC, AI, RIB, TIN), tarifs et suivi des soldes
          </p>
        </div>

        {mode !== 'debts' && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {tab === 'customers' ? 'Nouveau client' : 'Nouveau fournisseur'}
          </button>
        )}
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">
            {tab === 'customers' ? 'Total Clients' : 'Total Fournisseurs'}
          </div>
          <div className="text-xl font-bold tabular-nums mt-1">{activeList.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">
            {tab === 'customers' ? 'Créances Clients' : 'Dettes Fournisseurs'}
          </div>
          <div className="text-xl font-bold tabular-nums text-red-600 mt-1">
            {formatDA(totalDebt)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Avances & Acomptes</div>
          <div className="text-xl font-bold tabular-nums text-emerald-600 mt-1">
            {formatDA(totalAdvances)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Comptes avec solde dû</div>
          <div className="text-xl font-bold tabular-nums mt-1">{indebtedCount}</div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              tab === 'customers'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Clients ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              tab === 'suppliers'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Fournisseurs ({suppliers.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, NIF, RC..."
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="py-3 px-3 text-start">Code</th>
              <th className="py-3 px-3 text-start">Raison Sociale / Nom</th>
              <th className="py-3 px-3 text-start">Téléphone</th>
              <th className="py-3 px-3 text-start">NIF / RC</th>
              {tab === 'customers' && <th className="py-3 px-3 text-start">Tarif</th>}
              <th className="py-3 px-3 text-end">Avances</th>
              <th className="py-3 px-3 text-end">Solde Dette</th>
              <th className="py-3 px-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={tab === 'customers' ? 8 : 7} className="py-12 text-center text-slate-500">
                  {mode === 'debts'
                    ? 'Aucune dette ou créance en cours.'
                    : tab === 'customers'
                    ? 'Aucun client enregistré. Cliquez sur « Nouveau client » pour commencer.'
                    : 'Aucun fournisseur enregistré. Cliquez sur « Nouveau fournisseur » pour commencer.'}
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-mono-num text-slate-500">{p.code}</td>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                  <div className="text-[11px] text-slate-500">{p.wilaya}</div>
                </td>
                <td className="py-2.5 px-3 tabular-nums">{p.phone || '—'}</td>
                <td className="py-2.5 px-3 font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                  <div>{p.nif ? `NIF: ${p.nif}` : '—'}</div>
                  {p.rc && <div>RC: {p.rc}</div>}
                </td>
                {tab === 'customers' && (
                  <td className="py-2.5 px-3 font-medium text-blue-600 dark:text-blue-400">
                    {p.priceTier}
                  </td>
                )}
                <td className="py-2.5 px-3 text-end tabular-nums text-emerald-600">
                  {formatDA(p.advanceBalance)}
                </td>
                <td className="py-2.5 px-3 text-end tabular-nums font-bold text-red-600">
                  {formatDA(p.currentDebt)}
                </td>
                <td className="py-2.5 px-3 text-end">
                  <div className="inline-flex items-center gap-1.5">
                    {p.currentDebt > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayTarget({ party: p, kind: tab });
                          setPayAmount(String(p.currentDebt));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                      >
                        <Banknote className="w-3 h-3" />
                        Régler
                      </button>
                    )}
                    {!p.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600"
                        aria-label={`Supprimer ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      {/* Nouveau Client / Fournisseur Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold">
                {tab === 'customers' ? 'Nouveau client' : 'Nouveau fournisseur'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Nom / Raison Sociale *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Téléphone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Adresse</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Wilaya</label>
                <input
                  value={form.wilaya}
                  onChange={(e) => setForm({ ...form, wilaya: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">NIF</label>
                <input
                  value={form.nif}
                  onChange={(e) => setForm({ ...form, nif: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">NIS</label>
                <input
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">RC (Registre Commerce)</label>
                <input
                  value={form.rc}
                  onChange={(e) => setForm({ ...form, rc: e.target.value })}
                  placeholder="16/00-1234567B19"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Article d’Imposition (AI)</label>
                <input
                  value={form.ai}
                  onChange={(e) => setForm({ ...form, ai: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">RIB</label>
                <input
                  value={form.rib}
                  onChange={(e) => setForm({ ...form, rib: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">TIN</label>
                <input
                  value={form.tin}
                  onChange={(e) => setForm({ ...form, tin: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                />
              </div>
              {tab === 'customers' && (
                <div>
                  <label className="block font-semibold mb-1">Tarif appliqué</label>
                  <select
                    value={form.priceTier}
                    onChange={(e) => setForm({ ...form, priceTier: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Détail">Détail</option>
                    <option value="Semi-Gros">Semi-Gros</option>
                    <option value="Gros">Gros</option>
                    <option value="Super Gros">Super Gros</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Dette initiale (DA)</label>
                <input
                  type="number"
                  value={form.initialDebt}
                  onChange={(e) => setForm({ ...form, initialDebt: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Avances (DA)</label>
                <input
                  type="number"
                  value={form.advanceBalance}
                  onChange={(e) => setForm({ ...form, advanceBalance: Number(e.target.value) })}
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
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pay Debt Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handlePayDebt}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Règlement — {payTarget.party.name}</h3>
              <button type="button" onClick={() => setPayTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Montant réglé (DA)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mode de règlement</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="Espèces">Espèces</option>
                  <option value="Virement">Virement</option>
                  <option value="Chèque">Chèque</option>
                  <option value="Carte bancaire">Carte bancaire</option>
                  <option value="Paiement mobile">Paiement mobile</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Valider règlement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
