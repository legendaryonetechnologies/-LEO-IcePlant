import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { useIcePlantStore } from './store/useIcePlantStore';
import { canAccessModule, ROLES } from './domain/permissions';
import type { ModuleKey } from './domain/types';
import { Card } from './components/ui/primitives';

import { DashboardPage } from './pages/DashboardPage';
import { ProductsPage } from './pages/ProductsPage';
import { SchedulesPage } from './pages/SchedulesPage';
import { MetersPage } from './pages/MetersPage';
import { InventoryPage } from './pages/InventoryPage';
import { OrdersPage } from './pages/OrdersPage';
import { BillingPage } from './pages/BillingPage';
import { ReportsPage } from './pages/ReportsPage';
import { CommunicationsPage } from './pages/CommunicationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

function RoleGuard({ module, children }: { module: ModuleKey; children: React.ReactNode }) {
  const activeRole = useIcePlantStore((s) => s.db.activeRole);
  if (!canAccessModule(activeRole, module)) {
    return (
      <Card className="p-8 text-center max-w-lg mx-auto mt-8 space-y-2">
        <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-base font-semibold">Access Restricted in Demo Role</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          The active demo role (<strong>{ROLES[activeRole].label}</strong>) does not have view permission for{' '}
          <strong className="capitalize">{module}</strong>. Switch roles from the top header bar to inspect this module.
        </p>
        <p className="text-[10px] text-[var(--text-muted)] pt-1">Demo roles — not secure authentication.</p>
      </Card>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<RoleGuard module="dashboard"><DashboardPage /></RoleGuard>} />
          <Route path="/products" element={<RoleGuard module="products"><ProductsPage /></RoleGuard>} />
          <Route path="/schedules" element={<RoleGuard module="schedules"><SchedulesPage /></RoleGuard>} />
          <Route path="/meters" element={<RoleGuard module="meters"><MetersPage /></RoleGuard>} />
          <Route path="/inventory" element={<RoleGuard module="inventory"><InventoryPage /></RoleGuard>} />
          <Route path="/orders" element={<RoleGuard module="orders"><OrdersPage /></RoleGuard>} />
          <Route path="/billing" element={<RoleGuard module="billing"><BillingPage /></RoleGuard>} />
          <Route path="/reports" element={<RoleGuard module="reports"><ReportsPage /></RoleGuard>} />
          <Route path="/communications" element={<RoleGuard module="communications"><CommunicationsPage /></RoleGuard>} />
          <Route path="/settings" element={<RoleGuard module="settings"><SettingsPage /></RoleGuard>} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
