import React, { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  CalendarClock,
  Zap,
  ClipboardCheck,
  Truck,
  ReceiptIndianRupee,
  BarChart3,
  MessageSquare,
  Settings,
  Info,
  Search,
  Bell,
  Moon,
  Sun,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Building2,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { useIcePlantStore } from '../../store/useIcePlantStore';
import { canAccessModule, ROLE_LIST, ROLES } from '../../domain/permissions';
import type { ModuleKey } from '../../domain/types';
import { BrandLogo, ToastHost } from '../ui/primitives';
import { LocalAssistantDrawer } from '../assistant/LocalAssistantDrawer';
import { filterByBranch } from '../../domain/calculations';
import { todayIso } from '../../utils/format';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  module?: ModuleKey;
  group: string;
}

const NAV_ITEMS: NavItem[] = [
  { group: 'Overview', label: 'Dashboard', to: '/', icon: LayoutDashboard, module: 'dashboard' },
  { group: 'Plant Operations', label: 'Products & Capacity', to: '/products', icon: Package, module: 'products' },
  { group: 'Plant Operations', label: 'Shift & Schedules', to: '/schedules', icon: CalendarClock, module: 'schedules' },
  { group: 'Plant Operations', label: 'Batch & Meter Logs', to: '/meters', icon: Zap, module: 'meters' },
  { group: 'Plant Operations', label: 'Quality & Inventory', to: '/inventory', icon: ClipboardCheck, module: 'inventory' },
  { group: 'Commercial', label: 'Orders & Dispatch', to: '/orders', icon: Truck, module: 'orders' },
  { group: 'Commercial', label: 'Billing & Cost Reports', to: '/billing', icon: ReceiptIndianRupee, module: 'billing' },
  { group: 'Insights & Tools', label: 'Report Centre', to: '/reports', icon: BarChart3, module: 'reports' },
  { group: 'Insights & Tools', label: 'Communications', to: '/communications', icon: MessageSquare, module: 'communications' },
  { group: 'System', label: 'Settings & Backup', to: '/settings', icon: Settings, module: 'settings' },
  { group: 'System', label: 'About & Notice', to: '/about', icon: Info },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/products': 'Products & Capacity Records',
  '/schedules': 'Shift & Production Schedules',
  '/meters': 'Batch & Meter Logs',
  '/inventory': 'Quality & Inventory',
  '/orders': 'Orders & Dispatch',
  '/billing': 'Billing & Cost Reports',
  '/reports': 'Report Centre',
  '/communications': 'Communications Demo',
  '/settings': 'Settings & Backup',
  '/about': 'About LEO IcePlant',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const db = useIcePlantStore((s) => s.db);
  const setActiveBranch = useIcePlantStore((s) => s.setActiveBranch);
  const setActiveRole = useIcePlantStore((s) => s.setActiveRole);
  const toggleTheme = useIcePlantStore((s) => s.toggleTheme);
  const sidebarCollapsed = useIcePlantStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useIcePlantStore((s) => s.setSidebarCollapsed);
  const setAssistantOpen = useIcePlantStore((s) => s.setAssistantOpen);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const currentRoleDef = ROLES[db.activeRole];
  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => !item.module || canAccessModule(db.activeRole, item.module)),
    [db.activeRole]
  );

  const groupedNav = useMemo(() => {
    const groups: { name: string; items: NavItem[] }[] = [];
    for (const item of visibleNav) {
      let grp = groups.find((g) => g.name === item.group);
      if (!grp) {
        grp = { name: item.group, items: [] };
        groups.push(grp);
      }
      grp.items.push(item);
    }
    return groups;
  }, [visibleNav]);

  const notifications = useMemo(() => {
    const today = todayIso();
    const list: { id: string; title: string; detail: string; to: string; tone: 'warn' | 'danger' | 'info' }[] = [];
    const overdueOrders = filterByBranch(db.orders, db.activeBranchId).filter(
      (o) => !['Dispatched', 'Cancelled', 'Archived'].includes(o.status) && o.deliveryDate < today
    );
    overdueOrders.forEach((o) => {
      list.push({
        id: `od-${o.id}`,
        title: `Overdue order ${o.refCode}`,
        detail: `Due ${o.deliveryDate} (${o.status})`,
        to: '/orders',
        tone: 'danger',
      });
    });
    const meterExceptions = filterByBranch(db.meterLogs, db.activeBranchId).filter((m) => m.status === 'Exception');
    meterExceptions.forEach((m) => {
      list.push({
        id: `ex-${m.id}`,
        title: `Meter exception ${m.refCode}`,
        detail: `${m.batchCode} · ${m.energyPerUnitKwh ?? 0} kWh/${m.unit}`,
        to: '/meters',
        tone: 'danger',
      });
    });
    const pendingReviews = filterByBranch(db.inventory, db.activeBranchId).filter((i) => i.reviewResult === 'Pending');
    pendingReviews.forEach((i) => {
      list.push({
        id: `pr-${i.id}`,
        title: `Pending stock review ${i.batchCode}`,
        detail: `${i.quantity} ${i.unit} at ${i.location}`,
        to: '/inventory',
        tone: 'warn',
      });
    });
    return list;
  }, [db]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: { label: string; sub: string; to: string; type: string }[] = [];
    db.products.filter((p) => !p.archived).forEach((p) => {
      if (p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.refCode.toLowerCase().includes(q)) {
        hits.push({ label: `${p.refCode} · ${p.name}`, sub: `${p.sku} · ${p.iceFormat}`, to: '/products', type: 'Product' });
      }
    });
    db.meterLogs.filter((m) => !m.archived).forEach((m) => {
      if (m.batchCode.toLowerCase().includes(q) || m.refCode.toLowerCase().includes(q)) {
        hits.push({ label: `${m.refCode} · ${m.batchCode}`, sub: `${m.recordedOutput} ${m.unit} · ${m.energyDeltaKwh} kWh`, to: '/meters', type: 'Batch' });
      }
    });
    db.orders.filter((o) => !o.archived).forEach((o) => {
      const cust = db.customers.find((c) => c.id === o.customerId)?.name || '';
      if (o.refCode.toLowerCase().includes(q) || cust.toLowerCase().includes(q)) {
        hits.push({ label: `${o.refCode} · ${cust}`, sub: `${o.requestedQty} ${o.unit} · ${o.status}`, to: '/orders', type: 'Order' });
      }
    });
    db.billings.filter((b) => !b.archived).forEach((b) => {
      if (b.refCode.toLowerCase().includes(q) || b.receiptRef.toLowerCase().includes(q)) {
        hits.push({ label: `${b.refCode}`, sub: `Status: ${b.status}`, to: '/billing', type: 'Invoice' });
      }
    });
    return hits.slice(0, 8);
  }, [searchQuery, db]);

  const currentTitle = ROUTE_TITLES[location.pathname] || 'LEO IcePlant';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[var(--bg-sidebar)] text-[var(--text-sidebar)] select-none">
      <div className={`h-14 px-3.5 flex items-center justify-between border-b border-white/10 shrink-0`}>
        <BrandLogo compact={sidebarCollapsed} onDark />
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groupedNav.map((group) => (
          <div key={group.name}>
            {!sidebarCollapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80">
                {group.name}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileNavOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-300 hover:bg-[var(--bg-sidebar-hover)] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {!sidebarCollapsed && (
        <div className="p-3 border-t border-white/10 text-[10px] text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 text-sky-300 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Demo roles — not secure auth</span>
          </div>
          <div>Local browser storage only</div>
          <a
            href="https://www.legendaryone.in"
            target="_blank"
            rel="noreferrer"
            className="block text-slate-300 hover:text-sky-300 transition-colors pt-0.5"
          >
            legendaryone.in
          </a>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 no-print ${sidebarCollapsed ? 'w-16' : 'w-60'}`}>
        <div className="fixed inset-y-0 left-0 z-30 transition-all duration-200" style={{ width: sidebarCollapsed ? '4rem' : '15rem' }}>
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileNavOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64 shadow-2xl">{SidebarContent}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-3 sm:px-5 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
              <span>LEO IcePlant</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="font-semibold text-[var(--text-primary)] truncate">{currentTitle}</span>
            </div>
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-xs hidden md:block">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search SKU, batch, order, invoice..."
              aria-label="Global record search"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--border-color)] bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30"
            />
            {searchFocused && searchQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-xl overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-[var(--text-muted)]">No matching local records found.</div>
                ) : (
                  searchResults.map((hit, idx) => (
                    <button
                      key={`${hit.to}-${idx}`}
                      onMouseDown={() => {
                        navigate(hit.to);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-2 border-b last:border-b-0 border-[var(--border-color)] cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">{hit.label}</div>
                        <div className="text-[10px] text-[var(--text-muted)] truncate">{hit.sub}</div>
                      </div>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-ink)] shrink-0">
                        {hit.type}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Branch selector */}
            <div className="hidden sm:flex items-center gap-1 bg-[var(--bg-subtle)] border border-[var(--border-color)] rounded-lg px-2 py-1">
              <Building2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <select
                value={db.activeBranchId}
                onChange={(e) => setActiveBranch(e.target.value)}
                aria-label="Active branch"
                className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer max-w-[140px]"
              >
                <option value="ALL">All Branches</option>
                {db.branches.filter((b) => b.active).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Role switcher */}
            <select
              value={db.activeRole}
              onChange={(e) => setActiveRole(e.target.value as typeof db.activeRole)}
              aria-label="Demo role switcher"
              title={`Active Demo Role: ${currentRoleDef.label} (Not secure auth)`}
              className="bg-[var(--accent-soft)] text-[var(--accent-ink)] border border-[#0284C7]/25 rounded-lg px-2 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer max-w-[125px] sm:max-w-none"
            >
              {ROLE_LIST.map((r) => (
                <option key={r.id} value={r.id} className="text-slate-900 bg-white">
                  {r.shortLabel}
                </option>
              ))}
            </select>

            <button
              onClick={() => setAssistantOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B192C] hover:bg-[#142a46] text-sky-300 text-xs font-medium cursor-pointer"
              title="Open simulated local assistant"
              aria-label="Open local assistant"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Assistant</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Toggle light/dark theme"
            >
              {db.settings.theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl z-40 overflow-hidden">
                    <div className="px-3.5 py-2.5 border-b border-[var(--border-color)] flex items-center justify-between">
                      <span className="text-xs font-semibold">Local Operational Alerts</span>
                      <span className="text-[10px] text-[var(--text-muted)]">{notifications.length} active</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-color)]">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-xs text-[var(--text-muted)] text-center">All clear! No pending exceptions.</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              navigate(n.to);
                              setNotifOpen(false);
                            }}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <div className="text-xs font-medium text-[var(--text-primary)]">{n.title}</div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{n.detail}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>

        <footer className="no-print border-t border-[var(--border-color)] px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] bg-[var(--bg-surface)]">
          <span>
            <strong>LEO IcePlant</strong> — Demo frontend with local browser persistence only.
          </span>
          <span>Powered by Legendary One · Where Innovation Meets Excellence</span>
        </footer>
      </div>

      <LocalAssistantDrawer />
      <ToastHost />
    </div>
  );
}
