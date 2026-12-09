import React, { useEffect, useState } from 'react';
import {
  Plus,
  Printer,
  ArrowRightCircle,
  X,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA, calculateCartTotals, DocumentType } from '../utils/fiscal';
import { PrintModal, PrintableDocumentData } from '../components/PrintModal';
import { erpFetch } from '../utils/localErpStore';

interface SaleRow {
  id: number;
  reference: string;
  customerName: string;
  customer?: { address?: string; nif?: string; nis?: string; rc?: string; ai?: string } | null;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  status: string;
  cashier: string;
  createdAt: string;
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

interface PurchaseRow {
  id: number;
  reference: string;
  supplierName: string;
  subtotalHT: number;
  tvaTotal: number;
  totalTTC: number;
  paidAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface DocumentRow {
  id: number;
  reference: string;
  type: DocumentType;
  customerId: number | null;
  customerName: string;
  customer?: { address?: string; nif?: string; nis?: string; rc?: string; ai?: string } | null;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paymentMethod: string;
  status: string;
  dueDate: string;
  convertedFrom: string;
  createdAt: string;
  items: {
    designation: string;
    reference: string;
    quantity: number;
    unitPrice: number;
    tvaRate: number;
    totalHT: number;
    totalTTC: number;
  }[];
}

interface ArticleLite {
  id: number;
  designation: string;
  reference: string;
  purchasePrice: number;
  salePrice: number;
  tvaRate: number;
}

interface PartyLite {
  id: number;
  name: string;
}

export function CommerceDocsPage({
  mode,
}: {
  mode: 'sales' | 'purchases' | 'documents' | 'loading-slips';
}) {
  const { navigate, showToast, triggerRefresh, settings } = useApp();
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [articles, setArticles] = useState<ArticleLite[]>([]);
  const [customers, setCustomers] = useState<PartyLite[]>([]);
  const [suppliers, setSuppliers] = useState<PartyLite[]>([]);
  const [docFilter, setDocFilter] = useState<string>('ALL');
  const [printDoc, setPrintDoc] = useState<PrintableDocumentData | null>(null);
  const [printMode, setPrintMode] = useState<'a4' | 'ticket'>('a4');

  // Create Document or Purchase Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [docType, setDocType] = useState<DocumentType>('Facture');
  const [partyId, setPartyId] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('Virement');
  const [lines, setLines] = useState<
    { articleId: number; designation: string; reference: string; quantity: number; unitPrice: number; tvaRate: number }[]
  >([]);

  const loadAll = async () => {
    const [sRes, pRes, dRes, aRes, cRes, supRes] = await Promise.all([
      erpFetch('/api/sales'),
      erpFetch('/api/purchases'),
      erpFetch('/api/documents'),
      erpFetch('/api/articles'),
      erpFetch('/api/customers'),
      erpFetch('/api/suppliers'),
    ]);
    if (sRes.ok) setSales(await sRes.json());
    if (pRes.ok) setPurchases(await pRes.json());
    if (dRes.ok) setDocuments(await dRes.json());
    if (aRes.ok) {
      const aData = await aRes.json();
      setArticles(aData);
      if (aData.length > 0 && lines.length === 0) {
        setLines([
          {
            articleId: aData[0].id,
            designation: aData[0].designation,
            reference: aData[0].reference,
            quantity: 1,
            unitPrice: mode === 'purchases' ? aData[0].purchasePrice : aData[0].salePrice,
            tvaRate: aData[0].tvaRate,
          },
        ]);
      } else if (aData.length === 0 && lines.length === 0) {
        setLines([
          {
            articleId: 0,
            designation: '',
            reference: 'DIV-001',
            quantity: 1,
            unitPrice: 0,
            tvaRate: settings?.defaultTvaRate ?? 19,
          },
        ]);
      }
    }
    if (cRes.ok) {
      const cData = await cRes.json();
      setCustomers(cData);
      if (mode !== 'purchases' && cData.length > 0) setPartyId(cData[0].id);
    }
    if (supRes.ok) {
      const supData = await supRes.json();
      setSuppliers(supData);
      if (mode === 'purchases' && supData.length > 0) setPartyId(supData[0].id);
    }
  };

  useEffect(() => {
    loadAll();
  }, [mode]);

  const addLine = () => {
    if (articles.length === 0) {
      setLines((prev) => [
        ...prev,
        {
          articleId: 0,
          designation: '',
          reference: `DIV-${String(prev.length + 1).padStart(3, '0')}`,
          quantity: 1,
          unitPrice: 0,
          tvaRate: settings?.defaultTvaRate ?? 19,
        },
      ]);
      return;
    }
    const a = articles[0];
    setLines((prev) => [
      ...prev,
      {
        articleId: a.id,
        designation: a.designation,
        reference: a.reference,
        quantity: 1,
        unitPrice: mode === 'purchases' ? a.purchasePrice : a.salePrice,
        tvaRate: a.tvaRate,
      },
    ]);
  };

  const totals = calculateCartTotals(
    lines.map((l) => ({ quantity: l.quantity, unitPrice: l.unitPrice, tvaRate: l.tvaRate })),
    0,
    paymentMethod,
    mode === 'purchases' ? false : settings?.timbreEnabled ?? true
  );

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;

    if (mode === 'purchases') {
      const sup = suppliers.find((s) => s.id === partyId) || suppliers[0];
      const res = await erpFetch('/api/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId: sup?.id,
          supplierName: sup?.name || 'Fournisseur',
          paymentMethod,
          items: lines.map((l) => ({
            articleId: l.articleId,
            designation: l.designation,
            reference: l.reference,
            quantity: l.quantity,
            unitCost: l.unitPrice,
            tvaRate: l.tvaRate,
          })),
        }),
      });
      if (res.ok) {
        setCreateOpen(false);
        await loadAll();
        triggerRefresh();
        showToast('Bon d’achat enregistré et stock mis à jour');
      }
      return;
    }

    const cust = customers.find((c) => c.id === partyId) || customers[0];
    const res = await erpFetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: docType,
        customerId: cust?.id,
        customerName: cust?.name || 'Client Comptoir',
        paymentMethod,
        items: lines,
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      await loadAll();
      triggerRefresh();
      showToast(`${docType} créé avec succès`);
    }
  };

  const handleConvertDoc = async (doc: DocumentRow, targetType: string) => {
    const res = await erpFetch(`/api/documents/${doc.id}/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetType }),
    });
    if (res.ok) {
      await loadAll();
      showToast(`${doc.reference} converti en ${targetType}`);
    }
  };

  const totalSalesVal = sales.reduce((s, x) => s + x.totalTTC, 0);
  const totalPurVal = purchases.reduce((s, x) => s + x.totalTTC, 0);
  const totalDocsVal = documents.reduce((s, x) => s + x.totalTTC, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'sales'
              ? 'Historique des Ventes'
              : mode === 'purchases'
              ? 'Achats & Approvisionnements'
              : mode === 'loading-slips'
              ? 'Bons de Charge & Expéditions'
              : 'Documents Commerciaux (Devis, BC, BL, Factures)'}
          </h1>
          <p className="text-xs text-slate-500">
            Numérotation officielle algérienne, calcul HT / TVA / Timbre 2025 et impression A4
          </p>
        </div>

        {mode === 'sales' ? (
          <button
            type="button"
            onClick={() => navigate('/pos')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Nouvelle vente POS
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            {mode === 'purchases' ? 'Nouveau bon d’achat' : 'Nouveau Document'}
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Nombre de pièces</div>
          <div className="text-xl font-bold tabular-nums mt-1">
            {mode === 'sales'
              ? sales.length
              : mode === 'purchases'
              ? purchases.length
              : documents.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Volume Total TTC</div>
          <div className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-1">
            {formatDA(
              mode === 'sales'
                ? totalSalesVal
                : mode === 'purchases'
                ? totalPurVal
                : totalDocsVal
            )}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Statut Fiscal</div>
          <div className="text-sm font-semibold text-emerald-600 mt-2">
            Conforme Loi de Finances 2025
          </div>
        </div>
      </div>

      {/* Documents Filter Bar */}
      {mode === 'documents' && (
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'Devis', 'BC', 'BL', 'Facture', 'Facture de Route', 'Avoir'].map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setDocFilter(tp)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                docFilter === tp
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tp === 'ALL' ? 'Tous' : tp}
            </button>
          ))}
        </div>
      )}

      {/* Tables */}
      {mode === 'sales' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Référence</th>
                <th className="py-3 px-3 text-start">Date</th>
                <th className="py-3 px-3 text-start">Client</th>
                <th className="py-3 px-3 text-start">Paiement</th>
                <th className="py-3 px-3 text-end">Total HT</th>
                <th className="py-3 px-3 text-end">TVA</th>
                <th className="py-3 px-3 text-end">Timbre</th>
                <th className="py-3 px-3 text-end">Total TTC</th>
                <th className="py-3 px-3 text-start">Statut</th>
                <th className="py-3 px-3 text-end">Impression</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    Aucune vente enregistrée pour le moment. Ouvrez le Point de Vente pour encaisser.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-mono-num font-semibold">{s.reference}</td>
                  <td className="py-2.5 px-3 tabular-nums">
                    {new Date(s.createdAt).toLocaleDateString('fr-DZ')}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{s.customerName}</td>
                  <td className="py-2.5 px-3">{s.paymentMethod}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(s.subtotalHT)}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(s.tvaTotal)}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(s.timbreFiscal)}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums font-bold text-blue-600">
                    {formatDA(s.totalTTC)}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-600">{s.status}</td>
                  <td className="py-2.5 px-3 text-end">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPrintMode('ticket');
                          setPrintDoc({
                            reference: s.reference,
                            type: 'Ticket de Caisse',
                            date: s.createdAt,
                            customerName: s.customerName,
                            customerAddress: s.customer?.address,
                            customerNif: s.customer?.nif,
                            customerNis: s.customer?.nis,
                            customerRc: s.customer?.rc,
                            customerAi: s.customer?.ai,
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
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                      >
                        80mm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPrintMode('a4');
                          setPrintDoc({
                            reference: s.reference,
                            type: 'Facture de Vente',
                            date: s.createdAt,
                            customerName: s.customerName,
                            customerAddress: s.customer?.address,
                            customerNif: s.customer?.nif,
                            customerNis: s.customer?.nis,
                            customerRc: s.customer?.rc,
                            customerAi: s.customer?.ai,
                            paymentMethod: s.paymentMethod,
                            subtotalHT: s.subtotalHT,
                            discountTotal: s.discountTotal,
                            tvaTotal: s.tvaTotal,
                            timbreFiscal: s.timbreFiscal,
                            totalTTC: s.totalTTC,
                            items: s.items,
                          });
                        }}
                        className="px-2 py-1 rounded bg-blue-600 text-white text-[11px]"
                      >
                        A4
                      </button>
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {mode === 'purchases' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Référence</th>
                <th className="py-3 px-3 text-start">Date</th>
                <th className="py-3 px-3 text-start">Fournisseur</th>
                <th className="py-3 px-3 text-start">Paiement</th>
                <th className="py-3 px-3 text-end">Total HT</th>
                <th className="py-3 px-3 text-end">TVA</th>
                <th className="py-3 px-3 text-end">Total TTC</th>
                <th className="py-3 px-3 text-start">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Aucun achat enregistré. Cliquez sur « Nouveau bon d’achat » pour approvisionner votre stock.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono-num font-semibold">{p.reference}</td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {new Date(p.createdAt).toLocaleDateString('fr-DZ')}
                    </td>
                    <td className="py-2.5 px-3 font-medium">{p.supplierName}</td>
                    <td className="py-2.5 px-3">{p.paymentMethod}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(p.subtotalHT)}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(p.tvaTotal)}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums font-bold text-orange-600">
                      {formatDA(p.totalTTC)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-600">{p.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {(mode === 'documents' || mode === 'loading-slips') && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Référence</th>
                <th className="py-3 px-3 text-start">Type</th>
                <th className="py-3 px-3 text-start">Client</th>
                <th className="py-3 px-3 text-start">Paiement</th>
                <th className="py-3 px-3 text-end">Total HT</th>
                <th className="py-3 px-3 text-end">Timbre</th>
                <th className="py-3 px-3 text-end">Total TTC</th>
                <th className="py-3 px-3 text-start">Statut</th>
                <th className="py-3 px-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.filter((d) =>
                mode === 'loading-slips'
                  ? d.type === 'BL' || d.type === 'Facture de Route'
                  : docFilter === 'ALL' || d.type === docFilter
              ).length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    Aucun document commercial enregistré. Cliquez sur « Nouveau Document » pour créer un devis, BC, BL ou facture.
                  </td>
                </tr>
              ) : (
                documents
                  .filter((d) =>
                    mode === 'loading-slips'
                      ? d.type === 'BL' || d.type === 'Facture de Route'
                      : docFilter === 'ALL' || d.type === docFilter
                  )
                  .map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono-num font-semibold">{d.reference}</td>
                    <td className="py-2.5 px-3 font-medium">{d.type}</td>
                    <td className="py-2.5 px-3">{d.customerName}</td>
                    <td className="py-2.5 px-3">{d.paymentMethod}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(d.subtotalHT)}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{formatDA(d.timbreFiscal)}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums font-bold text-blue-600">
                      {formatDA(d.totalTTC)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">
                      {d.status}
                      {d.convertedFrom && (
                        <span className="block text-[10px] text-slate-400">
                          depuis {d.convertedFrom}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        {d.type === 'Devis' && d.status !== 'Converti' && (
                          <button
                            type="button"
                            onClick={() => handleConvertDoc(d, 'BL')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            <ArrowRightCircle className="w-3 h-3" />
                            → BL
                          </button>
                        )}
                        {(d.type === 'Devis' || d.type === 'BL') && d.status !== 'Converti' && (
                          <button
                            type="button"
                            onClick={() => handleConvertDoc(d, 'Facture')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 text-blue-600 text-[11px]"
                          >
                            <ArrowRightCircle className="w-3 h-3" />
                            → Facture
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPrintMode('a4');
                            setPrintDoc({
                              reference: d.reference,
                              type: d.type,
                              date: d.createdAt,
                              customerName: d.customerName,
                              customerAddress: d.customer?.address,
                              customerNif: d.customer?.nif,
                              customerNis: d.customer?.nis,
                              customerRc: d.customer?.rc,
                              customerAi: d.customer?.ai,
                              paymentMethod: d.paymentMethod,
                              subtotalHT: d.subtotalHT,
                              discountTotal: d.discountTotal,
                              tvaTotal: d.tvaTotal,
                              timbreFiscal: d.timbreFiscal,
                              totalTTC: d.totalTTC,
                              items: d.items,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold"
                        >
                          <Printer className="w-3 h-3" />
                          A4
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Document / Purchase Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitCreate}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold">
                {mode === 'purchases' ? 'Nouveau bon d’achat' : 'Nouveau Document Commercial'}
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {mode !== 'purchases' && (
                <div>
                  <label className="block font-semibold mb-1">Type de document</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocumentType)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Devis">Devis (DEV-)</option>
                    <option value="BC">Bon de Commande (BC-)</option>
                    <option value="BL">Bon de Livraison (BL-)</option>
                    <option value="Facture">Facture (FAC-)</option>
                    <option value="Facture de Route">Facture de Route (FR-)</option>
                    <option value="Avoir">Avoir (AV-)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">
                  {mode === 'purchases' ? 'Fournisseur' : 'Client'}
                </label>
                <select
                  value={partyId}
                  onChange={(e) => setPartyId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {mode === 'purchases' ? (
                    suppliers.length === 0 ? (
                      <option value={0}>Fournisseur Divers</option>
                    ) : (
                      suppliers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))
                    )
                  ) : (
                    <>
                      <option value={0}>Client Comptoir</option>
                      {customers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Mode de paiement</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="Virement">Virement</option>
                  <option value="Chèque">Chèque</option>
                  <option value="Espèces">Espèces (Timbre 2025)</option>
                  <option value="Carte bancaire">Carte bancaire</option>
                  <option value="Paiement mobile">Paiement mobile</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Lignes d’articles</span>
                <button
                  type="button"
                  onClick={addLine}
                  className="text-xs text-blue-600 font-semibold hover:underline"
                >
                  + Ajouter ligne
                </button>
              </div>
              {lines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                  {articles.length === 0 ? (
                    <input
                      type="text"
                      required
                      value={line.designation}
                      placeholder="Désignation libre..."
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, designation: e.target.value } : l))
                        )
                      }
                      className="col-span-6 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  ) : (
                    <select
                      value={line.articleId}
                      onChange={(e) => {
                        const art = articles.find((a) => a.id === Number(e.target.value));
                        if (!art) return;
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === idx
                              ? {
                                  ...l,
                                  articleId: art.id,
                                  designation: art.designation,
                                  reference: art.reference,
                                  unitPrice:
                                    mode === 'purchases' ? art.purchasePrice : art.salePrice,
                                  tvaRate: art.tvaRate,
                                }
                              : l
                          )
                        );
                      }}
                      className="col-span-6 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {articles.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.designation}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, quantity: Number(e.target.value || 1) } : l
                        )
                      )
                    }
                    className="col-span-2 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    value={line.unitPrice}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, unitPrice: Number(e.target.value || 0) } : l
                        )
                      )
                    }
                    className="col-span-3 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 p-1.5 text-red-500"
                    aria-label="Supprimer ligne"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Sous-total HT</span>
                <span className="tabular-nums font-semibold">{formatDA(totals.subtotalHT)}</span>
              </div>
              <div className="flex justify-between">
                <span>TVA</span>
                <span className="tabular-nums font-semibold">{formatDA(totals.tvaTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Timbre Fiscal</span>
                <span className="tabular-nums font-semibold">{formatDA(totals.timbreFiscal)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Total TTC</span>
                <span className="tabular-nums text-blue-600">{formatDA(totals.totalTTC)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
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

      {printDoc && (
        <PrintModal data={printDoc} initialMode={printMode} onClose={() => setPrintDoc(null)} />
      )}
    </div>
  );
}
