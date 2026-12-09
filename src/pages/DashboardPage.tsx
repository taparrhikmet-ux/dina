import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Landmark,
  Users,
  AlertTriangle,
  ArrowUpRight,
  Package,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatDA } from '../utils/fiscal';
import { erpFetch } from '../utils/localErpStore';

interface DashboardData {
  kpis: {
    totalSales: number;
    totalPurchases: number;
    totalCash: number;
    totalReceivables: number;
    totalCharges: number;
    salesCount: number;
    articlesCount: number;
    lowStockCount: number;
  };
  chartData: { date: string; label: string; ventes: number; achats: number }[];
  lowStock: { id: number; designation: string; reference: string; stock: number; minStock: number }[];
  topProducts: { reference: string; designation: string; qty: number; revenue: number }[];
  recentActivity: {
    id: string;
    reference: string;
    title: string;
    subtitle: string;
    amount: number;
    type: string;
    createdAt: string;
  }[];
}

export function DashboardPage() {
  const { t, navigate, refreshTick, settings } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    erpFetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => {
        if (active) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const kpiCards = [
    {
      label: t('kpiSales'),
      value: data ? formatDA(data.kpis.totalSales) : '—',
      sub: `${data?.kpis.salesCount ?? 0} ${t('salesValidatedSub')}`,
      icon: TrendingUp,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-950/40',
      route: '/sales',
    },
    {
      label: t('kpiPurchases'),
      value: data ? formatDA(data.kpis.totalPurchases) : '—',
      sub: t('purchasesSub'),
      icon: ShoppingCart,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-950/40',
      route: '/purchases',
    },
    {
      label: t('kpiCash'),
      value: data ? formatDA(data.kpis.totalCash) : '—',
      sub: t('cashSub'),
      icon: Landmark,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      route: '/cash',
    },
    {
      label: t('kpiReceivables'),
      value: data ? formatDA(data.kpis.totalReceivables) : '—',
      sub: t('receivablesSub'),
      icon: Users,
      color: 'text-violet-600 dark:text-violet-400',
      bg: 'bg-violet-50 dark:bg-violet-950/40',
      route: '/debts',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Trial / Plan Banner */}
      <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-blue-900 dark:text-blue-200">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>
            {settings?.plan || 'FULL'} — {t('trialRemaining')} {settings?.trialDaysLeft ?? 14} {t('daysLabel')} ·{' '}
            {settings?.name || 'Mon entreprise'} ({settings?.wilaya || '16 - Alger'})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/pos')}
            className="px-3 py-1.5 rounded-lg dinatek-gradient text-white text-xs font-semibold"
          >
            {t('openPosBtn')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 text-xs font-medium text-blue-700 dark:text-blue-300"
          >
            {t('fiscalSettingsBtn')}
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.route)}
              className="text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <span className={`p-2 rounded-lg ${card.bg} ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {loading ? '...' : card.value}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
                  <span>{card.sub}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Chart + Low Stock Alert */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('salesVsPurchases')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('dailyAmountsSub')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3b82f6]" />
                {t('salesLegend')}
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f97316]" />
                {t('purchasesLegend')}
              </span>
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.chartData || []} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradVentes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradAchats" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatDA(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ventes"
                  name="Ventes"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#gradVentes)"
                />
                <Area
                  type="monotone"
                  dataKey="achats"
                  name="Achats"
                  stroke="#f97316"
                  strokeWidth={2.5}
                  fill="url(#gradAchats)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('lowStockAlert')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/stock')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t('viewStockBtn')}
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.lowStock || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                {data?.kpis.articlesCount === 0
                  ? 'Aucun article enregistré. Ajoutez vos premiers articles pour suivre les alertes.'
                  : 'Tous les niveaux de stock sont conformes.'}
              </div>
            ) : (
              (data?.lowStock || []).map((art) => (
                <div key={art.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {art.designation}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {art.reference} · Seuil min: {art.minStock}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      art.stock === 0 ? 'text-red-600' : 'text-amber-600'
                    }`}
                  >
                    {art.stock} u
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Top Products + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold">{t('topProducts')}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/statistics')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t('statisticsBtn')}
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.topProducts || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 space-y-2">
                <p>Aucune vente enregistrée pour le moment.</p>
                <button
                  type="button"
                  onClick={() => navigate('/articles')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 font-semibold"
                >
                  Ajouter des articles
                </button>
              </div>
            ) : (
              (data?.topProducts || []).map((prod, idx) => (
                <div key={prod.reference} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {prod.designation}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {prod.reference} · {prod.qty}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                    {formatDA(prod.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              <h2 className="text-base font-bold">{t('recentActivity')}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/sales')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t('historyBtn')}
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.recentActivity || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Aucune opération récente. Vos données de test sont enregistrées localement dans votre navigateur.
              </div>
            ) : (
              (data?.recentActivity || []).map((act) => (
                <div key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {act.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {act.subtitle}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      act.type === 'sale'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : act.type === 'purchase'
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {formatDA(act.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
