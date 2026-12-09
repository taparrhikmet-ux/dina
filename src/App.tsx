import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { PosPage } from './pages/PosPage';
import { ArticlesStockPage } from './pages/ArticlesStockPage';
import { PartiesPage } from './pages/PartiesPage';
import { CommerceDocsPage } from './pages/CommerceDocsPage';
import { FinancePage } from './pages/FinancePage';
import {
  DistributionModule,
  ServicesModule,
  ProductionModule,
  ReturnsPage,
  StatisticsPage,
  SupportDocsMarketPage,
  SettingsPage,
} from './pages/OperationsPages';

function RouteSwitch() {
  const { currentPath } = useApp();

  if (currentPath === '/dashboard') return <DashboardPage />;
  if (currentPath === '/pos') return <PosPage />;
  if (currentPath === '/sales') return <CommerceDocsPage mode="sales" />;
  if (currentPath === '/purchases') return <CommerceDocsPage mode="purchases" />;

  if (currentPath.startsWith('/distribution')) {
    return <DistributionModule section={currentPath} />;
  }
  if (currentPath.startsWith('/services')) {
    return <ServicesModule section={currentPath} />;
  }
  if (currentPath.startsWith('/production')) {
    return <ProductionModule section={currentPath} />;
  }

  if (currentPath === '/articles') return <ArticlesStockPage mode="articles" />;
  if (currentPath === '/stock') return <ArticlesStockPage mode="stock" />;
  if (currentPath === '/suppliers') return <PartiesPage mode="suppliers" />;

  if (currentPath === '/cash') return <FinancePage mode="cash" />;
  if (currentPath === '/cash-journal') return <FinancePage mode="journal" />;
  if (currentPath === '/debts') return <PartiesPage mode="debts" />;
  if (currentPath === '/charges') return <FinancePage mode="charges" />;

  if (currentPath === '/customers') return <PartiesPage mode="customers" />;
  if (currentPath === '/documents') return <CommerceDocsPage mode="documents" />;
  if (currentPath === '/loading-slips') return <CommerceDocsPage mode="loading-slips" />;
  if (currentPath === '/returns') return <ReturnsPage />;
  if (currentPath === '/statistics') return <StatisticsPage />;
  if (currentPath === '/documentation') return <SupportDocsMarketPage mode="documentation" />;
  if (currentPath === '/support') return <SupportDocsMarketPage mode="support" />;
  if (currentPath === '/dolimarket') return <SupportDocsMarketPage mode="dolimarket" />;
  if (currentPath === '/settings') return <SettingsPage />;

  return <DashboardPage />;
}

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <RouteSwitch />
      </AppShell>
    </AppProvider>
  );
}
