import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  MonitorSmartphone,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
  ArrowLeftRight,
  Route,
  MapPin,
  Gauge,
  Briefcase,
  CreditCard,
  FileText,
  Wallet,
  CalendarClock,
  FileBarChart2,
  Factory,
  BookOpen,
  ClipboardList,
  AlertTriangle,
  BarChart3,
  Package,
  Boxes,
  Building2,
  Landmark,
  BookText,
  Scale,
  Receipt,
  UserCheck,
  Files,
  ClipboardCheck,
  RotateCcw,
  PieChart,
  HelpCircle,
  LifeBuoy,
  Store,
  Settings,
} from 'lucide-react';

export interface NavItem {
  path: string;
  labelKey: string;
  icon: LucideIcon;
}

export interface NavSection {
  id: string;
  titleKey: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'commerce',
    titleKey: 'sec_commerce',
    items: [
      { path: '/dashboard', labelKey: '/dashboard', icon: LayoutDashboard },
      { path: '/pos', labelKey: '/pos', icon: MonitorSmartphone },
      { path: '/sales', labelKey: '/sales', icon: ShoppingBag },
      { path: '/purchases', labelKey: '/purchases', icon: ShoppingCart },
    ],
  },
  {
    id: 'distribution',
    titleKey: 'sec_distribution',
    items: [
      { path: '/distribution', labelKey: '/distribution', icon: Truck },
      { path: '/distribution/drivers', labelKey: '/distribution/drivers', icon: Users },
      { path: '/distribution/warehouses', labelKey: '/distribution/warehouses', icon: Warehouse },
      { path: '/distribution/transfers', labelKey: '/distribution/transfers', icon: ArrowLeftRight },
      { path: '/distribution/routes', labelKey: '/distribution/routes', icon: Route },
      { path: '/distribution/map', labelKey: '/distribution/map', icon: MapPin },
      { path: '/distribution/performance', labelKey: '/distribution/performance', icon: Gauge },
    ],
  },
  {
    id: 'services',
    titleKey: 'sec_services',
    items: [
      { path: '/services', labelKey: '/services', icon: Briefcase },
      { path: '/services/pos', labelKey: '/services/pos', icon: CreditCard },
      { path: '/services/documents', labelKey: '/services/documents', icon: FileText },
      { path: '/services/cash', labelKey: '/services/cash', icon: Wallet },
      { path: '/services/schedules', labelKey: '/services/schedules', icon: CalendarClock },
      { path: '/services/reports', labelKey: '/services/reports', icon: FileBarChart2 },
    ],
  },
  {
    id: 'production',
    titleKey: 'sec_production',
    items: [
      { path: '/production', labelKey: '/production', icon: Factory },
      { path: '/production/recipes', labelKey: '/production/recipes', icon: BookOpen },
      { path: '/production/orders', labelKey: '/production/orders', icon: ClipboardList },
      { path: '/production/losses', labelKey: '/production/losses', icon: AlertTriangle },
      { path: '/production/reports', labelKey: '/production/reports', icon: BarChart3 },
    ],
  },
  {
    id: 'inventory',
    titleKey: 'sec_inventory',
    items: [
      { path: '/articles', labelKey: '/articles', icon: Package },
      { path: '/stock', labelKey: '/stock', icon: Boxes },
      { path: '/suppliers', labelKey: '/suppliers', icon: Building2 },
    ],
  },
  {
    id: 'finance',
    titleKey: 'sec_finance',
    items: [
      { path: '/cash', labelKey: '/cash', icon: Landmark },
      { path: '/cash-journal', labelKey: '/cash-journal', icon: BookText },
      { path: '/debts', labelKey: '/debts', icon: Scale },
      { path: '/charges', labelKey: '/charges', icon: Receipt },
    ],
  },
  {
    id: 'management',
    titleKey: 'sec_management',
    items: [
      { path: '/customers', labelKey: '/customers', icon: UserCheck },
      { path: '/documents', labelKey: '/documents', icon: Files },
      { path: '/loading-slips', labelKey: '/loading-slips', icon: ClipboardCheck },
      { path: '/returns', labelKey: '/returns', icon: RotateCcw },
      { path: '/statistics', labelKey: '/statistics', icon: PieChart },
      { path: '/documentation', labelKey: '/documentation', icon: HelpCircle },
      { path: '/support', labelKey: '/support', icon: LifeBuoy },
      { path: '/dolimarket', labelKey: '/dolimarket', icon: Store },
    ],
  },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  path: '/settings',
  labelKey: '/settings',
  icon: Settings,
};

export const ALL_ROUTES = [
  ...NAV_SECTIONS.flatMap((s) => s.items),
  SETTINGS_NAV_ITEM,
];
