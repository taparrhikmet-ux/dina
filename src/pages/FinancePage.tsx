import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  X,
  Banknote,
  CreditCard,
  Smartphone,
  FileCheck,
  Landmark,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA } from '../utils/fiscal';
import { erpFetch } from '../utils/localErpStore';

interface CashRegister {
  id: number;
  name: string;
  method: string;
  balance: number;
  isDefault: boolean;
}

interface CashTransaction {
  id: number;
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
  register?: { name: string };
}

interface Charge {
  id: number;
  reference: string;
  category: string;
  label: string;
  amount: number;
  paymentMethod: string;
  date: string;
  notes: string;
}

interface CashResponse {
  registers: CashRegister[];
  transactions: CashTransaction[];
  charges: Charge[];
  summary: {
    caHT: number;
    totalCump: number;
    grossMargin: number;
    totalCharges: number;
    netProfit: number;
  };
}

export function FinancePage({ mode }: { mode: 'cash' | 'journal' | 'charges' }) {
  const { showToast, triggerRefresh } = useApp();
  const [data, setData] = useState<CashResponse | null>(null);
  const [opModal, setOpModal] = useState<'Entrée' | 'Sortie' | 'Transfert' | null>(null);
  const [registerId, setRegisterId] = useState<number>(1);
  const [targetRegisterId, setTargetRegisterId] = useState<number>(2);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [party, setParty] = useState('');

  // Charge modal
  const [chargeModal, setChargeModal] = useState(false);
  const [chargeCat, setChargeCat] = useState('Loyer & Locaux');
  const [chargeLabel, setChargeLabel] = useState('');
  const [chargeAmount, setChargeAmount] = useState('');
  const [chargeMethod, setChargeMethod] = useState('Espèces');

  const loadAll = async () => {
    const res = await erpFetch('/api/cash');
    if (res.ok) {
      const json: CashResponse = await res.json();
      setData(json);
      if (json.registers.length > 0) {
        setRegisterId(json.registers[0].id);
        if (json.registers.length > 1) setTargetRegisterId(json.registers[1].id);
      }
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const methodIcon = (method: string) => {
    if (method === 'Espèces') return Banknote;
    if (method === 'Carte bancaire') return CreditCard;
    if (method === 'Paiement mobile') return Smartphone;
    if (method === 'Chèque') return FileCheck;
    return Landmark;
  };

  const handleCashOp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opModal) return;
    const res = await erpFetch('/api/cash/transaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: opModal,
        registerId,
        targetRegisterId,
        amount: Number(amount),
        description,
        party,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || 'Erreur opération');
      return;
    }
    setOpModal(null);
    setAmount('');
    setDescription('');
    setParty('');
    await loadAll();
    triggerRefresh();
    showToast(`${opModal} enregistrée`);
  };

  const handleCreateCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await erpFetch('/api/charges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: chargeCat,
        label: chargeLabel,
        amount: Number(chargeAmount),
        paymentMethod: chargeMethod,
      }),
    });
    if (!res.ok) {
      showToast('Erreur enregistrement charge');
      return;
    }
    setChargeModal(false);
    setChargeLabel('');
    setChargeAmount('');
    await loadAll();
    triggerRefresh();
    showToast('Charge enregistrée et déduite de la caisse');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'cash'
              ? 'Trésorerie & Caisses'
              : mode === 'journal'
              ? 'Journal de Caisse (10 colonnes)'
              : 'Charges & Frais Généraux'}
          </h1>
          <p className="text-xs text-slate-500">
            5 caisses par mode de paiement, rentabilité (CA HT / CUMP / Marge / Bénéfice) et journal détaillé
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOpModal('Entrée')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Entrée
          </button>
          <button
            type="button"
            onClick={() => setOpModal('Sortie')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            Sortie
          </button>
          <button
            type="button"
            onClick={() => setOpModal('Transfert')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Transfert
          </button>
          <button
            type="button"
            onClick={() => setChargeModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Nouvelle charge
          </button>
        </div>
      </div>

      {/* 5 Payment-Method Registers */}
      {mode !== 'charges' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(data?.registers || []).map((reg) => {
            const Icon = methodIcon(reg.method);
            return (
              <div
                key={reg.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500">{reg.method}</span>
                  <Icon className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatDA(reg.balance)}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{reg.name}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Profit Summary */}
      {mode === 'cash' && data?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Chiffre d’affaires HT', data.summary.caHT, 'text-blue-600'],
            ['Coût des ventes (CUMP)', data.summary.totalCump, 'text-slate-700 dark:text-slate-300'],
            ['Marge brute', data.summary.grossMargin, 'text-emerald-600'],
            ['Total charges', data.summary.totalCharges, 'text-orange-600'],
            ['Bénéfice net estimé', data.summary.netProfit, 'text-violet-600 dark:text-violet-400'],
          ].map(([lbl, val, cls]) => (
            <div
              key={String(lbl)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4"
            >
              <div className="text-[11px] text-slate-500">{lbl}</div>
              <div className={`text-base font-bold tabular-nums mt-1 ${cls}`}>
                {formatDA(Number(val))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charges Table or 10-Column Cash Journal */}
      {mode === 'charges' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Référence</th>
                <th className="py-3 px-3 text-start">Date</th>
                <th className="py-3 px-3 text-start">Catégorie</th>
                <th className="py-3 px-3 text-start">Libellé</th>
                <th className="py-3 px-3 text-start">Mode paiement</th>
                <th className="py-3 px-3 text-end">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.charges || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Aucune charge enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                (data?.charges || []).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono-num">{c.reference}</td>
                    <td className="py-2.5 px-3 tabular-nums">{c.date}</td>
                    <td className="py-2.5 px-3 font-medium">{c.category}</td>
                    <td className="py-2.5 px-3 font-semibold">{c.label}</td>
                    <td className="py-2.5 px-3">{c.paymentMethod}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums font-bold text-red-600">
                      {formatDA(c.amount)}
                    </td>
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
                <th className="py-3 px-3 text-start">Réf</th>
                <th className="py-3 px-3 text-start">Date & Heure</th>
                <th className="py-3 px-3 text-start">Caisse</th>
                <th className="py-3 px-3 text-start">Type</th>
                <th className="py-3 px-3 text-start">Catégorie</th>
                <th className="py-3 px-3 text-start">Mode</th>
                <th className="py-3 px-3 text-start">Tiers</th>
                <th className="py-3 px-3 text-start">Libellé</th>
                <th className="py-3 px-3 text-end">Montant</th>
                <th className="py-3 px-3 text-end">Solde après</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.transactions || []).length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    Aucune écriture de caisse pour le moment. Les ventes, achats, charges et mouvements apparaîtront ici.
                  </td>
                </tr>
              ) : (
                (data?.transactions || []).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono-num">{tx.reference}</td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {new Date(tx.createdAt).toLocaleString('fr-DZ')}
                    </td>
                    <td className="py-2.5 px-3">{tx.register?.name || tx.paymentMethod}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold ${
                          tx.type === 'Entrée' ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">{tx.category}</td>
                    <td className="py-2.5 px-3">{tx.paymentMethod}</td>
                    <td className="py-2.5 px-3">{tx.party || '—'}</td>
                    <td className="py-2.5 px-3 max-w-[220px] truncate">{tx.description}</td>
                    <td
                      className={`py-2.5 px-3 text-end tabular-nums font-bold ${
                        tx.type === 'Entrée' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {tx.type === 'Entrée' ? '+' : '-'}
                      {formatDA(tx.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-end tabular-nums font-semibold">
                      {formatDA(tx.balanceAfter)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Cash Operation Modal */}
      {opModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCashOp}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{opModal} de caisse</h3>
              <button type="button" onClick={() => setOpModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">
                  {opModal === 'Transfert' ? 'Caisse source' : 'Caisse concernée'}
                </label>
                <select
                  value={registerId}
                  onChange={(e) => setRegisterId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {(data?.registers || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({formatDA(r.balance)})
                    </option>
                  ))}
                </select>
              </div>
              {opModal === 'Transfert' && (
                <div>
                  <label className="block font-semibold mb-1">Caisse destinataire</label>
                  <select
                    value={targetRegisterId}
                    onChange={(e) => setTargetRegisterId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {(data?.registers || []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({formatDA(r.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Montant (DA)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tiers / Motif</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Observation..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Valider
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Charge Modal */}
      {chargeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCharge}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Nouvelle Charge</h3>
              <button type="button" onClick={() => setChargeModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Catégorie</label>
                <select
                  value={chargeCat}
                  onChange={(e) => setChargeCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option>Loyer & Locaux</option>
                  <option>Salaires & CNAS</option>
                  <option>Carburant & Transport</option>
                  <option>Électricité & Télécom</option>
                  <option>Impôts & Taxes (G50)</option>
                  <option>Frais Généraux</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Libellé *</label>
                <input
                  required
                  value={chargeLabel}
                  onChange={(e) => setChargeLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Montant (DA) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={chargeAmount}
                    onChange={(e) => setChargeAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Paiement</label>
                  <select
                    value={chargeMethod}
                    onChange={(e) => setChargeMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Espèces">Espèces</option>
                    <option value="Virement">Virement</option>
                    <option value="Chèque">Chèque</option>
                    <option value="Paiement mobile">Paiement mobile</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChargeModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Enregistrer charge
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
