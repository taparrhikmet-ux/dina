import React, { useEffect, useState } from 'react';
import {
  Truck,
  Warehouse,
  Route,
  MapPin,
  Briefcase,
  Factory,
  RotateCcw,
  PieChart,
  BookOpen,
  LifeBuoy,
  Store,
  Settings,
  Plus,
  CheckCircle2,
  Download,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Database,
  Upload,
  Trash2,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDA } from '../utils/fiscal';
import { browserErpStore, erpFetch } from '../utils/localErpStore';

export function DistributionModule({ section }: { section: string }) {
  const { showToast, navigate } = useApp();
  const [data, setData] = useState<{
    drivers: { id: number; code: string; name: string; phone: string; vehicle: string; plateNumber: string; zone: string; status: string; deliveries: number; totalLoaded: number; lat: number; lng: number }[];
    warehouses: { id: number; code: string; name: string; address: string; wilaya: string; manager: string; capacity: number; isPrimary: boolean }[];
    transfers: { id: number; reference: string; fromWarehouse: string; toWarehouse: string; articleName: string; quantity: number; status: string; createdAt: string }[];
    routes: { id: number; reference: string; driverName: string; zone: string; stopsCount: number; completed: number; totalAmount: number; status: string; date: string }[];
  } | null>(null);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverZone, setNewDriverZone] = useState('Alger Centre');

  const load = async () => {
    const res = await erpFetch('/api/distribution');
    if (res.ok) setData(await res.json());
  };
  useEffect(() => {
    load();
  }, [section]);

  const addDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverName.trim()) return;
    await erpFetch('/api/distribution/drivers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newDriverName, zone: newDriverZone }),
    });
    setNewDriverName('');
    load();
    showToast('Livreur ajouté');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            Distribution & Logistique ({section.replace('/distribution', '') || 'Vue globale'})
          </h1>
          <p className="text-xs text-slate-500">
            Flotte de camions, dépôts multi-wilayas, transferts, tournées et suivi GPS
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['/distribution', 'Aperçu'],
            ['/distribution/drivers', 'Livreurs'],
            ['/distribution/warehouses', 'Entrepôts'],
            ['/distribution/transfers', 'Transferts'],
            ['/distribution/routes', 'Tournées'],
            ['/distribution/map', 'Carte GPS'],
            ['/distribution/performance', 'Performances'],
          ].map(([p, lbl]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigate(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                section === p
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Livreurs actifs</div>
          <div className="text-xl font-bold tabular-nums mt-1">{data?.drivers.length || 0}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Entrepôts</div>
          <div className="text-xl font-bold tabular-nums mt-1">{data?.warehouses.length || 0}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Tournées du jour</div>
          <div className="text-xl font-bold tabular-nums mt-1">{data?.routes.length || 0}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="text-xs text-slate-500">Valeur chargée</div>
          <div className="text-xl font-bold tabular-nums text-blue-600 mt-1">
            {formatDA((data?.drivers || []).reduce((s, d) => s + d.totalLoaded, 0))}
          </div>
        </div>
      </div>

      {section === '/distribution/map' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm">
            <MapPin className="w-4 h-4 text-blue-600" />
            Position GPS Flotte Grand Alger & Blida
          </div>
          {(data?.drivers || []).length === 0 ? (
            <div className="h-56 rounded-xl bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500">
              Aucun livreur enregistré. Ajoutez un livreur pour suivre les positions GPS.
            </div>
          ) : (
            <div className="h-72 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 relative overflow-hidden p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              {(data?.drivers || []).map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{d.name}</span>
                      <span className="text-[11px] font-semibold text-blue-600">{d.status}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {d.vehicle} · {d.plateNumber}
                    </div>
                    <div className="text-[11px] text-slate-500">{d.zone}</div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700 font-mono-num text-[11px] text-emerald-600">
                    GPS: {d.lat.toFixed(4)}° N, {d.lng.toFixed(4)}° E
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === '/distribution/performance' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <h3 className="text-sm font-bold mb-4">Livraisons réussies par chauffeur</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.drivers || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="deliveries" name="Livraisons" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {(section === '/distribution' || section === '/distribution/drivers') && (
        <div className="space-y-4">
          <form onSubmit={addDriver} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newDriverName}
              onChange={(e) => setNewDriverName(e.target.value)}
              placeholder="Nom nouveau livreur..."
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
            />
            <input
              type="text"
              value={newDriverZone}
              onChange={(e) => setNewDriverZone(e.target.value)}
              placeholder="Zone"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
            >
              + Ajouter livreur
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-3 px-3 text-start">Code</th>
                  <th className="py-3 px-3 text-start">Livreur</th>
                  <th className="py-3 px-3 text-start">Véhicule / Matricule</th>
                  <th className="py-3 px-3 text-start">Zone</th>
                  <th className="py-3 px-3 text-end">Livraisons</th>
                  <th className="py-3 px-3 text-end">Charge</th>
                  <th className="py-3 px-3 text-start">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.drivers || []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Aucun livreur enregistré. Utilisez le formulaire ci-dessus pour ajouter votre premier livreur.
                    </td>
                  </tr>
                ) : (
                  (data?.drivers || []).map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 font-mono-num">{d.code}</td>
                      <td className="py-2.5 px-3 font-semibold">{d.name}</td>
                      <td className="py-2.5 px-3">
                        {d.vehicle} ({d.plateNumber})
                      </td>
                      <td className="py-2.5 px-3">{d.zone}</td>
                      <td className="py-2.5 px-3 text-end tabular-nums">{d.deliveries}</td>
                      <td className="py-2.5 px-3 text-end tabular-nums font-bold">
                        {formatDA(d.totalLoaded)}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-blue-600">{d.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === '/distribution/warehouses' && (
        (data?.warehouses || []).length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 text-center text-xs text-slate-500">
            Aucun entrepôt secondaire configuré pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(data?.warehouses || []).map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs text-slate-500">{w.code}</span>
                  <Warehouse className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-sm font-bold">{w.name}</div>
                <div className="text-xs text-slate-500">
                  {w.address} · {w.wilaya}
                </div>
                <div className="text-xs pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                  <span>Responsable: {w.manager}</span>
                  <span className="font-semibold tabular-nums">{w.capacity} pal.</span>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {section === '/distribution/transfers' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Réf</th>
                <th className="py-3 px-3 text-start">Source</th>
                <th className="py-3 px-3 text-start">Destination</th>
                <th className="py-3 px-3 text-start">Article</th>
                <th className="py-3 px-3 text-end">Quantité</th>
                <th className="py-3 px-3 text-start">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.transfers || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Aucun transfert inter-dépôts enregistré.
                  </td>
                </tr>
              ) : (
                (data?.transfers || []).map((tr) => (
                  <tr key={tr.id}>
                    <td className="py-2.5 px-3 font-mono-num">{tr.reference}</td>
                    <td className="py-2.5 px-3">{tr.fromWarehouse}</td>
                    <td className="py-2.5 px-3">{tr.toWarehouse}</td>
                    <td className="py-2.5 px-3 font-semibold">{tr.articleName}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">{tr.quantity}</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-600">{tr.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {section === '/distribution/routes' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-3 text-start">Tournée</th>
                <th className="py-3 px-3 text-start">Chauffeur</th>
                <th className="py-3 px-3 text-start">Zone</th>
                <th className="py-3 px-3 text-end">Arrêts</th>
                <th className="py-3 px-3 text-end">Montant</th>
                <th className="py-3 px-3 text-start">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.routes || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Aucune tournée de livraison enregistrée.
                  </td>
                </tr>
              ) : (
                (data?.routes || []).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-mono-num">{r.reference}</td>
                    <td className="py-2.5 px-3 font-semibold">{r.driverName}</td>
                    <td className="py-2.5 px-3">{r.zone}</td>
                    <td className="py-2.5 px-3 text-end tabular-nums">
                      {r.completed} / {r.stopsCount}
                    </td>
                    <td className="py-2.5 px-3 text-end tabular-nums font-bold">
                      {formatDA(r.totalAmount)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-blue-600">{r.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ServicesModule({ section }: { section: string }) {
  const { navigate, showToast } = useApp();
  const [data, setData] = useState<{
    catalog: { id: number; code: string; name: string; category: string; price: number; durationMin: number; tvaRate: number }[];
    schedules: { id: number; reference: string; serviceName: string; customerName: string; technician: string; date: string; time: string; status: string; amount: number }[];
  } | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('5000');
  const [cartSvc, setCartSvc] = useState<{ name: string; price: number; qty: number }[]>([]);

  const load = async () => {
    const res = await erpFetch('/api/services');
    if (res.ok) setData(await res.json());
  };
  useEffect(() => {
    load();
  }, [section]);

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    await erpFetch('/api/services/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: svcName, price: Number(svcPrice) }),
    });
    setSvcName('');
    load();
    showToast('Service ajouté au catalogue');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Pôle Services & Prestations</h1>
          <p className="text-xs text-slate-500">
            Catalogue de services, facturation rapide, caisse prestations et planning techniciens
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['/services', 'Catalogue'],
            ['/services/pos', 'POS Services'],
            ['/services/documents', 'Documents'],
            ['/services/cash', 'Caisse Services'],
            ['/services/schedules', 'Planning'],
            ['/services/reports', 'Rapports'],
          ].map(([p, lbl]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigate(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                section === p
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {section === '/services/pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(data?.catalog || []).length === 0 ? (
              <div className="sm:col-span-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 text-center text-xs text-slate-500">
                Aucune prestation dans le catalogue. Ajoutez d’abord un service depuis l’onglet Catalogue.
              </div>
            ) : (
              (data?.catalog || []).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setCartSvc((prev) => {
                      const ex = prev.find((i) => i.name === s.name);
                      if (ex) return prev.map((i) => (i.name === s.name ? { ...i, qty: i.qty + 1 } : i));
                      return [...prev, { name: s.name, price: s.price, qty: 1 }];
                    })
                  }
                  className="text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 hover:border-blue-500"
                >
                  <div className="text-xs font-mono-num text-slate-500">{s.code}</div>
                  <div className="text-sm font-bold mt-1">{s.name}</div>
                  <div className="text-xs text-blue-600 font-bold tabular-nums mt-2">
                    {formatDA(s.price)} · {s.durationMin} min
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-3">
            <h3 className="text-sm font-bold">Facturation Service</h3>
            {cartSvc.length === 0 && (
              <div className="text-xs text-slate-400 py-4 text-center">
                Sélectionnez une prestation pour facturer
              </div>
            )}
            {cartSvc.map((c) => (
              <div key={c.name} className="flex justify-between text-xs">
                <span>
                  {c.name} x{c.qty}
                </span>
                <span className="tabular-nums font-semibold">{formatDA(c.price * c.qty)}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm">
              <span>Total HT</span>
              <span className="tabular-nums text-blue-600">
                {formatDA(cartSvc.reduce((s, c) => s + c.price * c.qty, 0))}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartSvc([]);
                showToast('Prestation facturée');
              }}
              className="w-full py-2.5 rounded-xl dinatek-gradient text-white text-xs font-bold"
            >
              Encaisser Prestation
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form onSubmit={addService} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={svcName}
              onChange={(e) => setSvcName(e.target.value)}
              placeholder="Nom nouvelle prestation..."
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
            />
            <input
              type="number"
              value={svcPrice}
              onChange={(e) => setSvcPrice(e.target.value)}
              placeholder="Tarif HT (DA)"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs tabular-nums"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
            >
              + Ajouter service
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-blue-600" />
                Catalogue des Services
              </h3>
              {(data?.catalog || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Aucun service enregistré pour le moment.
                </div>
              ) : (
                (data?.catalog || []).map((s) => (
                  <div
                    key={s.id}
                    className="py-2 border-b border-slate-100 dark:border-slate-800 flex justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold">{s.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {s.code} · {s.category} · {s.durationMin} min
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-blue-600">{formatDA(s.price)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-2">
              <h3 className="text-sm font-bold">Planning des Interventions</h3>
              {(data?.schedules || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Aucune intervention planifiée.
                </div>
              ) : (
                (data?.schedules || []).map((sc) => (
                  <div
                    key={sc.id}
                    className="py-2 border-b border-slate-100 dark:border-slate-800 flex justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold">
                        {sc.reference} · {sc.serviceName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {sc.customerName} · {sc.date} {sc.time} ({sc.technician})
                      </div>
                    </div>
                    <span className="font-bold tabular-nums">{formatDA(sc.amount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductionModule({ section }: { section: string }) {
  const { navigate, showToast } = useApp();
  const [data, setData] = useState<{
    recipes: { id: number; code: string; name: string; outputProduct: string; outputQuantity: number; rawMaterialsJson: string; laborCost: number; estimatedCost: number }[];
    orders: { id: number; reference: string; productName: string; quantity: number; totalCost: number; status: string; operator: string }[];
    losses: { id: number; reference: string; orderRef: string; material: string; quantity: number; totalLoss: number; reason: string }[];
  } | null>(null);
  const [qty, setQty] = useState('10');
  const [recName, setRecName] = useState('');
  const [recProduct, setRecProduct] = useState('');
  const [recCost, setRecCost] = useState('1000');

  const load = async () => {
    const res = await erpFetch('/api/production');
    if (res.ok) setData(await res.json());
  };
  useEffect(() => {
    load();
  }, [section]);

  const createRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recName.trim() || !recProduct.trim()) return;
    const res = await erpFetch('/api/production/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: recName.trim(),
        outputProduct: recProduct.trim(),
        outputQuantity: 1,
        estimatedCost: Number(recCost || 0),
        rawMaterials: [],
      }),
    });
    if (res.ok) {
      setRecName('');
      setRecProduct('');
      load();
      showToast('Recette créée (REC-)');
    }
  };

  const launchOrder = async (recipeId: number) => {
    const res = await erpFetch('/api/production/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId, quantity: Number(qty) }),
    });
    if (res.ok) {
      load();
      showToast('Ordre de production lancé (OP-)');
    }
  };

  const completeOrder = async (id: number) => {
    const res = await erpFetch(`/api/production/orders/${id}/complete`, { method: 'PUT' });
    if (res.ok) {
      load();
      showToast('Ordre de production clôturé');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Factory className="w-5 h-5 text-blue-600" />
            Gestion de Production & Fabrication
          </h1>
          <p className="text-xs text-slate-500">
            Nomenclatures / Recettes (REC-), Ordres de fabrication (OP-), Pertes & Rebuts
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['/production', 'Aperçu'],
            ['/production/recipes', 'Recettes'],
            ['/production/orders', 'Ordres'],
            ['/production/losses', 'Pertes'],
            ['/production/reports', 'Rapports'],
          ].map(([p, lbl]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigate(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                section === p
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={createRecipe} className="flex flex-wrap gap-2">
        <input
          value={recName}
          onChange={(e) => setRecName(e.target.value)}
          placeholder="Nom de la recette..."
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
        />
        <input
          value={recProduct}
          onChange={(e) => setRecProduct(e.target.value)}
          placeholder="Produit fini..."
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
        />
        <input
          type="number"
          value={recCost}
          onChange={(e) => setRecCost(e.target.value)}
          placeholder="Coût estimé (DA)"
          className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs tabular-nums"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
        >
          + Nouvelle recette
        </button>
      </form>

      {/* Recipes */}
      {(data?.recipes || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 text-center text-xs text-slate-500">
          Aucune recette de fabrication enregistrée. Créez votre première nomenclature ci-dessus.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.recipes || []).map((rec) => {
            const mats = JSON.parse(rec.rawMaterialsJson || '[]') as {
              name: string;
              qty: number;
              unit: string;
              cost: number;
            }[];
            return (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono-num text-xs text-blue-600">{rec.code}</span>
                    <h3 className="text-sm font-bold">{rec.name}</h3>
                    <div className="text-xs text-slate-500">Produit fini : {rec.outputProduct}</div>
                  </div>
                  <span className="text-xs font-bold tabular-nums">
                    Coût est.: {formatDA(rec.estimatedCost)}
                  </span>
                </div>
                {mats.length > 0 && (
                  <div className="space-y-1 text-xs bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                    {mats.map((m, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{m.name}</span>
                        <span className="tabular-nums">
                          {m.qty} {m.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => launchOrder(rec.id)}
                    className="px-3.5 py-1.5 rounded-lg dinatek-gradient text-white text-xs font-semibold"
                  >
                    Lancer Ordre (OP)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Orders & Losses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-3">
          <h3 className="text-sm font-bold">Ordres de Production</h3>
          {(data?.orders || []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Aucun ordre de production en cours ou terminé.
            </div>
          ) : (
            (data?.orders || []).map((o) => (
              <div
                key={o.id}
                className="py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold">
                    {o.reference} · {o.productName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Qté: {o.quantity} · {o.operator} · Coût: {formatDA(o.totalCost)}
                  </div>
                </div>
                {o.status === 'En cours' ? (
                  <button
                    type="button"
                    onClick={() => completeOrder(o.id)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                  >
                    Clôturer
                  </button>
                ) : (
                  <span className="font-semibold text-emerald-600">{o.status}</span>
                )}
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-3">
          <h3 className="text-sm font-bold">Pertes & Rebuts</h3>
          {(data?.losses || []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Aucune perte ou rebut déclaré.
            </div>
          ) : (
            (data?.losses || []).map((l) => (
              <div
                key={l.id}
                className="py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold">
                    {l.reference} · {l.material}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Ordre {l.orderRef} · {l.reason}
                  </div>
                </div>
                <span className="font-bold tabular-nums text-red-600">
                  -{formatDA(l.totalLoss)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ReturnsPage() {
  const { showToast } = useApp();
  const [returns, setReturns] = useState<
    { id: number; reference: string; partyType: string; partyName: string; articleName: string; quantity: number; amount: number; reason: string; status: string }[]
  >([]);
  const [partyName, setPartyName] = useState('');
  const [articleName, setArticleName] = useState('');
  const [amount, setAmount] = useState('1500');

  const load = async () => {
    const res = await erpFetch('/api/returns');
    if (res.ok) setReturns(await res.json());
  };
  useEffect(() => {
    load();
  }, []);

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName || !articleName) return;
    await erpFetch('/api/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partyName, articleName, amount: Number(amount), quantity: 1 }),
    });
    setPartyName('');
    setArticleName('');
    load();
    showToast('Retour enregistré');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <RotateCcw className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold">Gestion des Retours & Avoirs</h1>
      </div>

      <form onSubmit={submitReturn} className="flex flex-wrap gap-2">
        <input
          value={partyName}
          onChange={(e) => setPartyName(e.target.value)}
          placeholder="Client ou Fournisseur..."
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
        />
        <input
          value={articleName}
          onChange={(e) => setArticleName(e.target.value)}
          placeholder="Article retourné..."
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
        />
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs tabular-nums"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold"
        >
          + Enregistrer retour
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="py-3 px-3 text-start">Réf</th>
              <th className="py-3 px-3 text-start">Tiers</th>
              <th className="py-3 px-3 text-start">Article</th>
              <th className="py-3 px-3 text-end">Quantité</th>
              <th className="py-3 px-3 text-end">Montant</th>
              <th className="py-3 px-3 text-start">Motif</th>
              <th className="py-3 px-3 text-start">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {returns.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  Aucun retour ou avoir enregistré.
                </td>
              </tr>
            ) : (
              returns.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 font-mono-num">{r.reference}</td>
                  <td className="py-2.5 px-3 font-semibold">{r.partyName}</td>
                  <td className="py-2.5 px-3">{r.articleName}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{r.quantity}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums font-bold text-orange-600">
                    {formatDA(r.amount)}
                  </td>
                  <td className="py-2.5 px-3">{r.reason}</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-600">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatisticsPage() {
  const [dash, setDash] = useState<{
    kpis: { totalSales: number; totalPurchases: number; totalCash: number; totalReceivables: number; totalCharges: number };
    topProducts: { designation: string; qty: number; revenue: number }[];
  } | null>(null);

  useEffect(() => {
    erpFetch('/api/dashboard')
      .then((r) => r.json())
      .then(setDash);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <PieChart className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold">Statistiques & Analytique Commerciale</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <div className="text-xs text-slate-500">Ratio Ventes / Achats</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-blue-600">
            {dash && dash.kpis.totalPurchases > 0
              ? `${((dash.kpis.totalSales / dash.kpis.totalPurchases) * 100).toFixed(1)}%`
              : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <div className="text-xs text-slate-500">Trésorerie Globale</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">
            {dash ? formatDA(dash.kpis.totalCash) : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <div className="text-xs text-slate-500">Total Charges</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-orange-600">
            {dash ? formatDA(dash.kpis.totalCharges) : '—'}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
        <h3 className="text-sm font-bold mb-4">Revenus par Top Article (DA)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dash?.topProducts || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
              <XAxis dataKey="designation" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatDA(Number(v ?? 0))} />
              <Bar dataKey="revenue" name="Chiffre d'affaires" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function SupportDocsMarketPage({ mode }: { mode: 'documentation' | 'support' | 'dolimarket' }) {
  const { showToast } = useApp();
  const [ticketMsg, setTicketMsg] = useState('');

  if (mode === 'dolimarket') {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Store className="w-5 h-5 text-orange-500" />
          <h1 className="text-xl font-bold">DoliMarket — Extensions & Connecteurs</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            ['DoliPrint Bridge', 'Impression silencieuse directe vers imprimantes thermiques 80mm ESC/POS.', 'Installé'],
            ['Connecteur BaridiMob / CIB', 'Réconciliation automatique des paiements électroniques algériens.', 'Actif'],
            ['Export G50 Comptable', 'Génération mensuelle des déclarations TVA 9% / 19% et Timbre Fiscal.', 'Inclus'],
          ].map(([title, desc, status]) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold">{title}</h3>
                <span className="text-[11px] font-semibold text-emerald-600">{status}</span>
              </div>
              <p className="text-xs text-slate-500">{desc}</p>
              <button
                type="button"
                onClick={() => showToast(`Module ${title} vérifié`)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Configurer
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'documentation') {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          <h1 className="text-xl font-bold">Documentation Trans Stats</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ['Barème Timbre Fiscal 2025', '0–30 000 DA: 1 DA/100 DA · 30 001–100 000 DA: 1,5 DA/100 DA · >100 000 DA: 2 DA/100 DA sur paiements Espèces.'],
            ['Raccourcis Point de Vente', 'Ctrl+F recherche, Ctrl+S favoris, Ctrl+F9 attente, Ctrl+P encaissement, F8 historique.'],
            ['Valorisation Stock CUMP', 'Chaque entrée en stock recalcule automatiquement le Coût Unitaire Moyen Pondéré.'],
            ['Chaîne Documentaire', 'Convertissez en 1 clic un Devis (DEV-) vers Bon de Livraison (BL-) puis Facture officielle (FAC-).'],
          ].map(([t, d]) => (
            <div
              key={t}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-1.5"
            >
              <h3 className="text-sm font-bold">{t}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center gap-2">
        <LifeBuoy className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold">Support Technique Trans Stats</h1>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTicketMsg('');
          showToast('Ticket support envoyé à l’équipe Alger');
        }}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3"
      >
        <div className="text-xs font-semibold">Ouvrir un ticket d’assistance</div>
        <textarea
          required
          rows={4}
          value={ticketMsg}
          onChange={(e) => setTicketMsg(e.target.value)}
          placeholder="Décrivez votre demande (matériel POS, DoliPrint, fiscalité)..."
          className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
        >
          Envoyer la demande
        </button>
      </form>
    </div>
  );
}

const SETTINGS_TABS = [
  'Entreprise',
  'Utilisateurs',
  'Rôles',
  'TVA',
  'Documents',
  'Paiements',
  'Préférences',
  'Téléchargement DoliPrint',
  'Catégories',
  'Unités',
  'Caisses',
  'Entrepôts',
  'Notifications',
  'Sauvegarde & Cache Navigateur',
  'API & Webhooks',
  'Abonnement FULL',
];

export function SettingsPage() {
  const { settings, triggerRefresh, showToast, lang, setLang, dark, toggleDark } = useApp();
  const [activeTab, setActiveTab] = useState('Entreprise');
  const [confirmReset, setConfirmReset] = useState(false);
  const [cacheStats, setCacheStats] = useState(() => browserErpStore.getCacheStats());
  const [form, setForm] = useState({
    name: '',
    tradeName: '',
    legalForm: 'SARL',
    activity: '',
    address: '',
    wilaya: '',
    phone: '',
    email: '',
    nif: '',
    nis: '',
    rc: '',
    ai: '',
    rib: '',
    tin: '',
    capitalSocial: 15000000,
    defaultTvaRate: 19,
    timbreEnabled: true,
    invoiceFooter: '',
    ticketFooter: '',
  });

  useEffect(() => {
    if (settings) {
      setForm({
        name: settings.name,
        tradeName: settings.tradeName,
        legalForm: settings.legalForm,
        activity: settings.activity,
        address: settings.address,
        wilaya: settings.wilaya,
        phone: settings.phone,
        email: settings.email,
        nif: settings.nif,
        nis: settings.nis,
        rc: settings.rc,
        ai: settings.ai,
        rib: settings.rib,
        tin: settings.tin,
        capitalSocial: settings.capitalSocial,
        defaultTvaRate: settings.defaultTvaRate,
        timbreEnabled: settings.timbreEnabled,
        invoiceFooter: settings.invoiceFooter,
        ticketFooter: settings.ticketFooter,
      });
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await erpFetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      triggerRefresh();
      setCacheStats(browserErpStore.getCacheStats());
      showToast('Paramètres entreprise enregistrés');
    }
  };

  const handleExportJson = () => {
    const db = browserErpStore.load();
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trans-stats-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sauvegarde JSON téléchargée');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await erpFetch('/api/cache/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json: text }),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast(err.error || 'Fichier JSON invalide');
        return;
      }
      setCacheStats(browserErpStore.getCacheStats());
      triggerRefresh();
      showToast('Sauvegarde importée dans le navigateur');
    } catch {
      showToast('Erreur de lecture du fichier');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetBlank = async () => {
    await erpFetch('/api/cache/reset', { method: 'POST' });
    localStorage.removeItem('trans_stats_held_carts');
    localStorage.removeItem('dinatek_held_carts');
    setConfirmReset(false);
    setCacheStats(browserErpStore.getCacheStats());
    triggerRefresh();
    showToast('Session réinitialisée à zéro (départ vierge)');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold">Paramètres Trans Stats (16 sections)</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 16 Tabs Sidebar */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-2 space-y-0.5 h-fit">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab
                  ? 'sidebar-active-item font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Active Tab Content */}
        <div className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6">
          {activeTab === 'Entreprise' && (
            <form onSubmit={handleSave} className="space-y-4">
              <h2 className="text-base font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
                Identité & Coordonnées Fiscales Algériennes
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Raison Sociale</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nom Commercial</label>
                  <input
                    value={form.tradeName}
                    onChange={(e) => setForm({ ...form, tradeName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Activité</label>
                  <input
                    value={form.activity}
                    onChange={(e) => setForm({ ...form, activity: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Adresse</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Wilaya</label>
                  <input
                    value={form.wilaya}
                    onChange={(e) => setForm({ ...form, wilaya: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">NIF</label>
                  <input
                    value={form.nif}
                    onChange={(e) => setForm({ ...form, nif: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">NIS</label>
                  <input
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">RC (Registre Commerce)</label>
                  <input
                    value={form.rc}
                    onChange={(e) => setForm({ ...form, rc: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Article d’Imposition (AI)</label>
                  <input
                    value={form.ai}
                    onChange={(e) => setForm({ ...form, ai: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">RIB Bancaire</label>
                  <input
                    value={form.rib}
                    onChange={(e) => setForm({ ...form, rib: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Capital Social (DA)</label>
                  <input
                    type="number"
                    value={form.capitalSocial}
                    onChange={(e) => setForm({ ...form, capitalSocial: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Enregistrer les informations légales
              </button>
            </form>
          )}

          {activeTab === 'TVA' && (
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <h2 className="text-base font-bold">TVA & Timbre Fiscal 2025</h2>
              <div className="space-y-3 max-w-md">
                <div>
                  <label className="block font-semibold mb-1">Taux TVA par défaut</label>
                  <select
                    value={form.defaultTvaRate}
                    onChange={(e) => setForm({ ...form, defaultTvaRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <option value={0}>0% (Exonéré)</option>
                    <option value={9}>9% (Taux réduit)</option>
                    <option value={19}>19% (Taux normal)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.timbreEnabled}
                    onChange={(e) => setForm({ ...form, timbreEnabled: e.target.checked })}
                  />
                  Appliquer automatiquement le Timbre Fiscal (Barème 2025 sur Espèces)
                </label>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="font-bold">Barème 2025 actif :</div>
                  <div>· 0 – 30 000 DA : 1 DA par tranche de 100 DA</div>
                  <div>· 30 001 – 100 000 DA : 1,5 DA par tranche de 100 DA</div>
                  <div>· &gt; 100 000 DA : 2 DA par tranche de 100 DA</div>
                  <div>· Carte bancaire, Mobile, Chèque, Virement : Exonéré (0 DA)</div>
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                Mettre à jour la fiscalité
              </button>
            </form>
          )}

          {activeTab === 'Téléchargement DoliPrint' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold">DoliPrint — Agent d’Impression Thermique 80mm & A4</h2>
              </div>
              <p className="text-xs text-slate-500">
                Téléchargez le pont local DoliPrint pour imprimer directement vos tickets 80mm sur imprimantes Xprinter, Epson TM-T20 ou Bixolon sans boîte de dialogue navigateur.
              </p>
              <button
                type="button"
                onClick={() => showToast('Téléchargement de DoliPrint-Setup-v2.4.exe démarré')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl dinatek-gradient text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Télécharger DoliPrint (Windows / Linux)
              </button>
            </div>
          )}

          {activeTab === 'Préférences' && (
            <div className="space-y-4 text-xs">
              <h2 className="text-base font-bold">Langue, Direction RTL & Apparence</h2>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setLang('fr')}
                  className={`px-4 py-2 rounded-xl border font-semibold ${
                    lang === 'fr' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  🇫🇷 Français (LTR)
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ar')}
                  className={`px-4 py-2 rounded-xl border font-semibold ${
                    lang === 'ar' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  🇩🇿 العربية (RTL Cairo)
                </button>
                <button
                  type="button"
                  onClick={toggleDark}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  Mode actuel : {dark ? 'Sombre (.dark)' : 'Clair'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'Sauvegarde & Cache Navigateur' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-blue-600" />
                  <h2 className="text-base font-bold">Stockage Local & Cache Navigateur</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCacheStats(browserErpStore.getCacheStats())}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-medium"
                >
                  Actualiser
                </button>
              </div>
              <p className="text-slate-500">
                Toutes vos données (articles, ventes POS, caisse, clients, factures, production) sont enregistrées automatiquement dans votre navigateur (<span className="font-mono-num">localStorage</span>). Vous pouvez fermer l’onglet et reprendre votre test à tout moment.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">Taille du cache</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">
                    {(cacheStats.bytes / 1024).toFixed(1)} Ko
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">Articles / Tiers</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">
                    {cacheStats.counts.articles} art. · {cacheStats.counts.customers + cacheStats.counts.suppliers} tiers
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">Ventes / Achats</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">
                    {cacheStats.counts.sales} vte · {cacheStats.counts.purchases} ach
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">Opérations Caisse</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">
                    {cacheStats.counts.transactions} op. · {cacheStats.counts.documents} doc.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl dinatek-gradient text-white font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Exporter JSON
                </button>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-4 h-4" />
                  Importer JSON
                  <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
                </label>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                    Réinitialiser à zéro (Départ à vide)
                  </button>
                ) : (
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60">
                    <span className="text-red-700 dark:text-red-300 font-semibold">
                      Confirmer l’effacement total du cache ?
                    </span>
                    <button
                      type="button"
                      onClick={handleResetBlank}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white font-semibold"
                    >
                      Oui, tout effacer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab !== 'Entreprise' &&
            activeTab !== 'TVA' &&
            activeTab !== 'Téléchargement DoliPrint' &&
            activeTab !== 'Préférences' &&
            activeTab !== 'Sauvegarde & Cache Navigateur' && (
              <div className="space-y-3">
                <h2 className="text-base font-bold">{activeTab}</h2>
                <p className="text-xs text-slate-500">
                  Configuration active pour {settings?.name || 'Mon entreprise'}.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-semibold">Préfixes documentaires actifs</div>
                      <div className="text-slate-500 font-mono-num">
                        VTE-, ACH-, DEV-, BC-, BL-, FAC-, FR-, AV-, REC-, OP-
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                    <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-semibold">Stockage local navigateur</div>
                      <div className="text-slate-500">Persistance hors-ligne active (Trans Stats)</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
