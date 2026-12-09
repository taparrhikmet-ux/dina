import React, { useState, useEffect } from 'react';
import {
  Building2,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  RefreshCw,
  Bell,
  LogOut,
  Plus,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NAV_SECTIONS, SETTINGS_NAV_ITEM } from '../utils/routes';
import { formatDA } from '../utils/fiscal';
import { erpFetch } from '../utils/localErpStore';

interface SearchResults {
  articles: { id: number; designation: string; reference: string; salePrice: number; stock: number }[];
  customers: { id: number; name: string; code: string }[];
  suppliers: { id: number; name: string; code: string }[];
  sales: { id: number; reference: string; customerName: string; totalTTC: number }[];
  documents: { id: number; reference: string; type: string; customerName: string; totalTTC: number }[];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    lang,
    setLang,
    t,
    dark,
    toggleDark,
    currentPath,
    navigate,
    settings,
    alerts,
    triggerRefresh,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    toast,
    showToast,
  } = useApp();

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<'alerts' | 'announcements'>('alerts');
  const [readIds, setReadIds] = useState<string[]>([]);
  const [logoutModal, setLogoutModal] = useState(false);

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!cmdOpen || !cmdQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      const res = await erpFetch(`/api/search?q=${encodeURIComponent(cmdQuery.trim())}`);
      if (res.ok) {
        setSearchResults(await res.json());
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [cmdOpen, cmdQuery]);

  const unreadCount = alerts.filter((a) => !readIds.includes(a.id)).length + (readIds.includes('ann-1') ? 0 : 1);
  const isRtl = lang === 'ar';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0c1322] border-e border-slate-200 dark:border-slate-800 select-none">
      {/* Top 64px brand bar */}
      <div className="h-16 px-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none min-w-0"
          aria-label="Trans Stats Dashboard"
        >
          <div className="w-9 h-9 rounded-xl dinatek-gradient flex items-center justify-center text-white shrink-0 shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
                Trans Stats
              </span>
              <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                {settings?.plan || 'FULL'}
              </span>
            </div>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleDark}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t('themeToggle')}
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={sidebarCollapsed ? 'Développer le menu' : 'Réduire le menu'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Fermer le menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Workspace Card */}
      {!sidebarCollapsed && (
        <div className="px-3 pt-3 pb-2 shrink-0">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2.5 flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t('workspaceName')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {settings?.name || 'Trans Stats'}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" aria-hidden="true" />
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                FULL
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4" aria-label="Navigation principale">
        {NAV_SECTIONS.map((section) => (
          <div key={section.id}>
            {!sidebarCollapsed && (
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {t(section.titleKey)}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    title={sidebarCollapsed ? t(item.labelKey) : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'sidebar-active-item font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{t(item.labelKey)}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Standalone Paramètres */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate(SETTINGS_NAV_ITEM.path)}
            title={sidebarCollapsed ? t('/settings') : undefined}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
              currentPath === '/settings'
                ? 'sidebar-active-item font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
            } ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <SETTINGS_NAV_ITEM.icon className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">{t('/settings')}</span>}
          </button>
        </div>
      </nav>

      {/* Footer User Card */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <div
          className={`flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          } rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 px-2.5 py-2`}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                KB
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  Administrateur
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate">
                  {t('connected')}
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setLogoutModal(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
            aria-label={t('logout')}
            title={t('logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f9fafb] dark:bg-[#080d17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[256px]'
        } sticky top-0 h-screen z-30`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className={`relative w-[264px] max-w-[85vw] h-full z-10 ${isRtl ? 'mr-0' : 'ml-0'}`}>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar (64px) */}
        <header className="h-16 bg-white/95 dark:bg-[#0c1322]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Ouvrir la navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center justify-between gap-3 w-full max-w-sm px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm text-slate-500 dark:text-slate-400 hover:border-blue-400 transition-colors"
              aria-label={t('searchPlaceholder')}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0" />
                <span className="truncate">{t('searchPlaceholder')}</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-500">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher FR / AR */}
            <div className="flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'fr'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                🇫🇷 Français
              </button>
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'ar'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                🇩🇿 العربية
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerRefresh();
                showToast('Données actualisées');
              }}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label={t('refresh')}
              title={t('refresh')}
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleDark}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label={t('themeToggle')}
              title={t('themeToggle')}
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                aria-label={t('notifications')}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-semibold text-sm">{t('notifications')}</span>
                    <button
                      type="button"
                      onClick={() => setReadIds([...alerts.map((a) => a.id), 'ann-1'])}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {t('markAllRead')}
                    </button>
                  </div>
                  <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setNotifTab('alerts')}
                      className={`flex-1 py-2.5 text-center border-b-2 ${
                        notifTab === 'alerts'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-slate-500'
                      }`}
                    >
                      {t('alerts')} ({alerts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab('announcements')}
                      className={`flex-1 py-2.5 text-center border-b-2 ${
                        notifTab === 'announcements'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-slate-500'
                      }`}
                    >
                      {t('announcements')} (1)
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifTab === 'alerts' ? (
                      alerts.length === 0 ? (
                        <div className="p-4 text-xs text-slate-500 text-center">
                          Aucune alerte en cours.
                        </div>
                      ) : (
                        alerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => {
                              setReadIds((p) => [...p, al.id]);
                              setNotifOpen(false);
                              navigate(al.route);
                            }}
                            className="w-full text-start px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-start gap-3"
                          >
                            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {al.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {al.detail}
                              </div>
                            </div>
                          </button>
                        ))
                      )
                    ) : (
                      <div className="px-4 py-3 flex items-start gap-3">
                        <Megaphone className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            Barème Timbre Fiscal 2025 activé
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Calcul automatique sur les paiements en espèces selon les tranches 1 DA / 1,5 DA / 2 DA par 100 DA.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/pos')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl dinatek-gradient text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t('newSale')}</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Search Cmd+K Modal */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Rechercher un article, code-barres, client, facture, vente..."
                className="flex-1 bg-transparent text-sm focus:outline-none text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3 space-y-3">
              {!cmdQuery.trim() && (
                <div>
                  <div className="text-[11px] font-semibold text-slate-400 px-2 mb-1.5">
                    Accès rapides
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['/pos', '/articles', '/sales', '/documents', '/cash', '/customers'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          navigate(p);
                          setCmdOpen(false);
                        }}
                        className="text-start px-3 py-2 rounded-lg text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        {t(p)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults && (
                <>
                  {searchResults.articles.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Articles</div>
                      {searchResults.articles.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            navigate('/articles');
                            setCmdOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <span className="font-medium text-slate-900 dark:text-white">
                            {a.designation} <span className="text-slate-400">({a.reference})</span>
                          </span>
                          <span className="tabular-nums font-semibold text-blue-600">
                            {formatDA(a.salePrice)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.customers.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Clients</div>
                      {searchResults.customers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            navigate('/customers');
                            setCmdOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <span className="font-medium">{c.name}</span>
                          <span className="text-slate-400">{c.code}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.documents.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Documents</div>
                      {searchResults.documents.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            navigate('/documents');
                            setCmdOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <span className="font-medium">
                            {d.reference} · {d.customerName}
                          </span>
                          <span className="tabular-nums font-semibold">{formatDA(d.totalTTC)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Logout Modal */}
      {logoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold">Session Trans Stats</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Session locale enregistrée dans le navigateur ({settings?.name || 'Mon entreprise'}).
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutModal(false);
                  showToast('Session locale vérifiée');
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Verrouiller session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 end-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium shadow-lg border border-slate-700 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
