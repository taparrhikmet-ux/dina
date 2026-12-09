import React, { useState } from 'react';
import { Printer, X, FileText, Receipt } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA, amountToFrenchWords } from '../utils/fiscal';

export interface PrintableLine {
  designation: string;
  reference: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  tvaRate: number;
  isGift?: boolean;
  totalHT: number;
  totalTTC: number;
}

export interface PrintableDocumentData {
  reference: string;
  type: string;
  date: string;
  customerName: string;
  customerAddress?: string;
  customerNif?: string;
  customerNis?: string;
  customerRc?: string;
  customerAi?: string;
  paymentMethod: string;
  cashier?: string;
  subtotalHT: number;
  discountTotal: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
  paidAmount?: number;
  changeAmount?: number;
  items: PrintableLine[];
}

export function PrintModal({
  data,
  initialMode = 'a4',
  onClose,
}: {
  data: PrintableDocumentData;
  initialMode?: 'a4' | 'ticket';
  onClose: () => void;
}) {
  const { settings } = useApp();
  const [mode, setMode] = useState<'a4' | 'ticket'>(initialMode);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Controls Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('a4')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'a4'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Facture Officielle A4
            </button>
            <button
              type="button"
              onClick={() => setMode('ticket')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'ticket'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              Ticket Thermique 80mm
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg dinatek-gradient text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Fermer aperçu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950">
          {mode === 'a4' ? (
            <div className="print-area bg-white text-slate-900 max-w-[794px] mx-auto p-8 rounded-lg border border-slate-200 shadow-sm space-y-6">
              {/* Company Legal Header */}
              <div className="flex justify-between items-start gap-6 border-b border-slate-200 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl dinatek-gradient flex items-center justify-center text-white font-bold text-sm">
                      TS
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {settings?.name || 'Trans Stats'}
                      </h2>
                      <p className="text-xs text-slate-600">{settings?.activity || 'Commerce & Distribution'}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 pt-1">
                    {settings?.address ? `${settings.address} · ` : ''}{settings?.wilaya || '16 - Alger'}
                  </p>
                  <p className="text-xs text-slate-600">
                    {settings?.phone ? `Tél: ${settings.phone}` : 'Tél: —'} {settings?.email ? `· Email: ${settings.email}` : ''}
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-2 text-[11px] font-mono-num text-slate-700">
                    <span>NIF: {settings?.nif || '—'}</span>
                    <span>NIS: {settings?.nis || '—'}</span>
                    <span>RC: {settings?.rc || '—'}</span>
                    <span>AI: {settings?.ai || '—'}</span>
                    <span>RIB: {settings?.rib || '—'}</span>
                    <span>Capital: {formatDA(settings?.capitalSocial || 0)}</span>
                  </div>
                </div>

                <div className="text-end shrink-0 space-y-1.5">
                  <div className="text-xl font-bold text-blue-600 uppercase tracking-wide">
                    {data.type === 'Ticket de Caisse' ? 'Facture de Vente' : data.type}
                  </div>
                  <div className="text-sm font-mono-num font-bold text-slate-900">
                    N° {data.reference}
                  </div>
                  <div className="text-xs text-slate-600">
                    Date: {new Date(data.date).toLocaleDateString('fr-DZ')}
                  </div>
                  <div className="text-xs text-slate-600">
                    Mode: {data.paymentMethod}
                  </div>
                </div>
              </div>

              {/* Client Fiscal Block */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">Doit à (Client)</div>
                  <div className="text-sm font-bold text-slate-900">{data.customerName}</div>
                  {data.customerAddress && <div className="text-slate-600">{data.customerAddress}</div>}
                </div>
                <div className="text-end text-[11px] font-mono-num text-slate-700 space-y-0.5">
                  {data.customerNif && <div>NIF: {data.customerNif}</div>}
                  {data.customerNis && <div>NIS: {data.customerNis}</div>}
                  {data.customerRc && <div>RC: {data.customerRc}</div>}
                  {data.customerAi && <div>AI: {data.customerAi}</div>}
                </div>
              </div>

              {/* Line Items Table */}
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-2.5 text-start">Réf</th>
                    <th className="py-2 px-2.5 text-start">Désignation</th>
                    <th className="py-2 px-2.5 text-end">Qté</th>
                    <th className="py-2 px-2.5 text-end">P.U HT</th>
                    <th className="py-2 px-2.5 text-end">TVA</th>
                    <th className="py-2 px-2.5 text-end">Montant HT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-2.5 font-mono-num text-slate-600">{item.reference}</td>
                      <td className="py-2 px-2.5 font-medium text-slate-900">
                        {item.designation}
                        {item.isGift && ' (Offert)'}
                      </td>
                      <td className="py-2 px-2.5 text-end tabular-nums">{item.quantity}</td>
                      <td className="py-2 px-2.5 text-end tabular-nums">{formatDA(item.unitPrice)}</td>
                      <td className="py-2 px-2.5 text-end tabular-nums">{item.tvaRate}%</td>
                      <td className="py-2 px-2.5 text-end tabular-nums font-semibold">
                        {formatDA(item.totalHT)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Fiscal Totals */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
                <div className="flex-1 text-xs space-y-2">
                  <div className="font-semibold text-slate-700">
                    {settings?.invoiceFooter || 'Arrêté la présente facture à la somme de :'}
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">
                    {amountToFrenchWords(data.totalTTC)}
                  </div>
                </div>

                <div className="w-full sm:w-72 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total HT</span>
                    <span className="tabular-nums font-medium">{formatDA(data.subtotalHT)}</span>
                  </div>
                  {data.discountTotal > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Remise</span>
                      <span className="tabular-nums">-{formatDA(data.discountTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">TVA</span>
                    <span className="tabular-nums font-medium">{formatDA(data.tvaTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Timbre Fiscal</span>
                    <span className="tabular-nums font-medium">{formatDA(data.timbreFiscal)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                    <span>Total TTC</span>
                    <span className="tabular-nums text-blue-700">{formatDA(data.totalTTC)}</span>
                  </div>
                </div>
              </div>

              {/* Stamp & Signature */}
              <div className="pt-8 flex justify-between items-end text-xs text-slate-600">
                <div>Fait à Alger, le {new Date(data.date).toLocaleDateString('fr-DZ')}</div>
                <div className="w-52 h-24 border border-dashed border-slate-300 rounded-lg flex items-start justify-center pt-2">
                  <span className="font-semibold text-slate-500">Cachet & Signature</span>
                </div>
              </div>
            </div>
          ) : (
            /* 80mm Thermal POS Ticket */
            <div className="print-area print-thermal-80mm bg-white text-slate-900 w-[302px] mx-auto p-4 rounded border border-slate-300 font-mono-num text-[11px] space-y-2.5">
              <div className="text-center border-b border-dashed border-slate-400 pb-2 space-y-0.5">
                <div className="font-bold text-sm">{settings?.tradeName || 'Trans Stats'}</div>
                <div className="text-[10px]">{settings?.name || 'Mon entreprise'}</div>
                {settings?.address && <div className="text-[10px]">{settings.address}</div>}
                {settings?.phone && <div className="text-[10px]">Tél: {settings.phone}</div>}
                {settings?.nif && <div className="text-[10px]">NIF: {settings.nif}</div>}
                {settings?.rc && <div className="text-[10px]">RC: {settings.rc}</div>}
              </div>

              <div className="border-b border-dashed border-slate-400 pb-2 space-y-0.5">
                <div className="flex justify-between">
                  <span>Ticket:</span>
                  <span className="font-bold">{data.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date:</span>
                  <span>{new Date(data.date).toLocaleString('fr-DZ')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span className="truncate max-w-[160px]">{data.customerName}</span>
                </div>
                {data.cashier && (
                  <div className="flex justify-between">
                    <span>Caissier:</span>
                    <span>{data.cashier}</span>
                  </div>
                )}
              </div>

              <div className="border-b border-dashed border-slate-400 pb-2 space-y-1.5">
                {data.items.map((item, idx) => (
                  <div key={idx}>
                    <div className="font-semibold truncate">{item.designation}</div>
                    <div className="flex justify-between text-[10px]">
                      <span>
                        {item.quantity} x {formatDA(item.unitPrice)}
                      </span>
                      <span className="font-semibold">{formatDA(item.totalTTC)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Sous-total HT:</span>
                  <span>{formatDA(data.subtotalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span>TVA:</span>
                  <span>{formatDA(data.tvaTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Timbre Fiscal:</span>
                  <span>{formatDA(data.timbreFiscal)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold border-t border-slate-400 pt-1">
                  <span>TOTAL TTC:</span>
                  <span>{formatDA(data.totalTTC)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Mode ({data.paymentMethod}):</span>
                  <span>{formatDA(data.paidAmount ?? data.totalTTC)}</span>
                </div>
                {(data.changeAmount ?? 0) > 0 && (
                  <div className="flex justify-between text-[10px]">
                    <span>Rendu monnaie:</span>
                    <span>{formatDA(data.changeAmount ?? 0)}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-dashed border-slate-400 text-center space-y-1.5">
                <div className="h-7 w-full bg-[repeating-linear-gradient(90deg,#0f172a_0px,#0f172a_2px,transparent_2px,transparent_4px,#0f172a_4px,#0f172a_5px,transparent_5px,transparent_8px)]" />
                <div className="text-[10px]">{data.reference}</div>
                <div className="text-[10px] font-semibold">
                  {settings?.ticketFooter || 'Merci pour votre visite !'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
