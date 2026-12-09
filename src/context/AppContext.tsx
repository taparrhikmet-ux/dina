import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Lang, TRANSLATIONS } from '../utils/i18n';
import { erpFetch } from '../utils/localErpStore';

export interface CompanySettings {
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

export interface Category {
  id: number;
  name: string;
  nameAr: string;
  color: string;
}

export interface Unit {
  id: number;
  name: string;
  symbol: string;
}

export interface AlertItem {
  id: string;
  title: string;
  detail: string;
  type: string;
  route: string;
}

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  dark: boolean;
  toggleDark: () => void;
  currentPath: string;
  navigate: (path: string) => void;
  settings: CompanySettings | null;
  categories: Category[];
  units: Unit[];
  alerts: AlertItem[];
  refreshBootstrap: () => Promise<void>;
  refreshTick: number;
  triggerRefresh: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (v: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function normalizePath(p: string): string {
  if (!p || p === '/') return '/dashboard';
  return p.endsWith('/') && p.length > 1 ? p.slice(0, -1) : p;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    return (localStorage.getItem('trans_stats_lang') as Lang) || (localStorage.getItem('dinatek_lang') as Lang) || 'fr';
  });
  const [dark, setDark] = useState<boolean>(() => {
    const val = localStorage.getItem('trans_stats_dark') ?? localStorage.getItem('dinatek_dark');
    return val === '1';
  });
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('trans_stats_lang', l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('trans_stats_dark', dark ? '1' : '0');
  }, [dark]);

  const toggleDark = useCallback(() => setDark((d) => !d), []);

  const navigate = useCallback((path: string) => {
    const clean = normalizePath(path);
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setCurrentPath(clean);
    setMobileSidebarOpen(false);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await erpFetch('/api/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      setSettings(data.settings);
      setCategories(data.categories || []);
      setUnits(data.units || []);
      setAlerts(data.alerts || []);
    } catch {
      // ignore transient startup
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap, refreshTick]);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.fr[key] || key;
    },
    [lang]
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        dark,
        toggleDark,
        currentPath,
        navigate,
        settings,
        categories,
        units,
        alerts,
        refreshBootstrap,
        refreshTick,
        triggerRefresh,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
