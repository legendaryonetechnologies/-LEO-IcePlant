import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  Snowflake,
  Truck,
  PackageCheck,
  Zap,
  AlertTriangle,
  IndianRupee,
  ArrowRight,
  Plus,
  ClipboardCheck,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import {
  computeDashboardMetrics,
  filterByBranch,
  calcInventoryAvailable,
} from '../domain/calculations';
import { Card, PageHeader, Button, StatusBadge } from '../components/ui/primitives';
import { formatCurrency, formatDate, formatNumber, todayIso } from '../utils/format';

export function DashboardPage() {
  const db = useIcePlantStore((s) => s.db);
  const setAssistantOpen = useIcePlantStore((s) => s.setAssistantOpen);
  const navigate = useNavigate();
  const today = todayIso();

  const metrics = useMemo(
    () => computeDashboardMetrics(db, db.activeBranchId, today),
    [db, today]
  );

  const branchLabel =
    db.activeBranchId === 'ALL'
      ? 'All Branches (Combined View)'
      : db.branches.find((b) => b.id === db.activeBranchId)?.name || 'Branch';

  const energyChartData = useMemo(() => {
    const logs = filterByBranch(db.meterLogs, db.activeBranchId)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8);
    return logs.map((m) => ({
      name: m.batchCode.replace('LOT-', ''),
      kwh: m.energyDeltaKwh,
      output: m.recordedOutput,
      kwhPerUnit: m.energyPerUnitKwh ?? 0,
    }));
  }, [db.meterLogs, db.activeBranchId]);

  const stockByFormat = useMemo(() => {
    const inv = filterByBranch(db.inventory, db.activeBranchId);
    const map = new Map<string, number>();
    for (const lot of inv) {
      const prod = db.products.find((p) => p.id === lot.productId);
      const label = prod?.iceFormat || 'Other';
      map.set(label, (map.get(label) || 0) + calcInventoryAvailable(lot));
    }
    return Array.from(map.entries()).map(([format, available]) => ({ format, available }));
  }, [db.inventory, db.products, db.activeBranchId]);

  const actionQueue = useMemo(() => {
    const pendingInv = filterByBranch(db.inventory, db.activeBranchId).filter(
      (i) => i.reviewResult === 'Pending' || i.reviewResult === 'Held'
    );
    const openOrders = filterByBranch(db.orders, db.activeBranchId).filter(
      (o) => !['Dispatched', 'Cancelled', 'Archived'].includes(o.status)
    );
    const exceptions = filterByBranch(db.meterLogs, db.activeBranchId).filter(
      (m) => m.status === 'Exception'
    );
    return { pendingInv, openOrders, exceptions };
  }, [db.inventory, db.orders, db.meterLogs, db.activeBranchId]);

  const kpis = [
    {
      label: 'Recorded Ice Output',
      value: formatNumber(metrics.recordedIceOutput),
      sub: 'Mixed units logged across batches',
      icon: Snowflake,
      tone: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
      to: '/meters',
    },
    {
      label: 'Orders Due / Open',
      value: String(metrics.ordersDueCount),
      sub: metrics.overdueOrdersCount > 0 ? `${metrics.overdueOrdersCount} overdue delivery` : 'No overdue deliveries',
      icon: Truck,
      tone: metrics.overdueOrdersCount > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50' : 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
      to: '/orders',
    },
    {
      label: 'Available Cold Stock',
      value: formatNumber(metrics.availableColdStock),
      sub: `${formatNumber(metrics.heldStock)} held · ${metrics.pendingReviewCount} pending review`,
      icon: PackageCheck,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
      to: '/inventory',
    },
    {
      label: 'Electricity Use (kWh)',
      value: formatNumber(metrics.enteredElectricityKwh),
      sub: metrics.avgEnergyPerUnit !== null ? `Avg ${metrics.avgEnergyPerUnit} kWh/unit (recorded)` : 'No output logged',
      icon: Zap,
      tone: metrics.meterExceptionCount > 0 ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50' : 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
      to: '/meters',
    },
    {
      label: 'Wastage & Loss',
      value: formatNumber(metrics.wastageQty),
      sub: 'Combined meter loss + waste review',
      icon: AlertTriangle,
      tone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
      to: '/inventory',
    },
    {
      label: 'Posted Revenue',
      value: formatCurrency(metrics.revenuePosted, db.settings.currencySymbol),
      sub: `Balance due: ${formatCurrency(metrics.outstandingAmount, db.settings.currencySymbol)}`,
      icon: IndianRupee,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
      to: '/billing',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Plant Operations Dashboard"
        subtitle={`${branchLabel} · Live figures derived from local browser store`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setAssistantOpen(true)}>
              <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
              Local Assistant
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/meters')}>
              <Zap className="w-3.5 h-3.5" />
              Log Meter Reading
            </Button>
            <Button size="sm" onClick={() => navigate('/orders')}>
              <Plus className="w-3.5 h-3.5" />
              New Order
            </Button>
          </>
        }
      />

      {/* End-to-End Quick Journey Bar */}
      <Card className="p-3.5 bg-gradient-to-r from-[#0B192C] to-[#0F2C4C] text-white border-[#1E3A5F]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Primary Plant Workflow
            </div>
            <div className="text-xs text-slate-200 mt-0.5">
              Product & Schedule → Batch & Meter Log → Quality Review → Reserve Order → Dispatch & Payment
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '1. Products', to: '/products' },
              { label: '2. Schedules', to: '/schedules' },
              { label: '3. Meters', to: '/meters' },
              { label: '4. Stock QA', to: '/inventory' },
              { label: '5. Orders', to: '/orders' },
              { label: '6. Billing', to: '/billing' },
            ].map((step) => (
              <button
                key={step.to}
                onClick={() => navigate(step.to)}
                className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-sky-500/30 border border-white/15 text-[11px] font-medium text-white transition-colors cursor-pointer"
              >
                {step.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={() => navigate(kpi.to)}
              className="text-left group cursor-pointer"
            >
              <Card className="p-4 h-full hover:border-[#0284C7] transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">{kpi.label}</div>
                    <div className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] mt-1">
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1 truncate">{kpi.sub}</div>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recorded Electricity Usage by Batch (kWh)</h2>
              <p className="text-[11px] text-[var(--text-muted)]">Delta computed from closing minus opening meter readings</p>
            </div>
            <button
              onClick={() => navigate('/meters')}
              className="text-xs text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Meter Logs <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="h-64 w-full">
            {energyChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No batch meter logs recorded for this branch.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={energyChartData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="kwh" name="Electricity (kWh)" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Available Cold Stock</h2>
              <p className="text-[11px] text-[var(--text-muted)]">By ice format (accepted − reserved − dispatched)</p>
            </div>
          </div>
          <div className="h-64 w-full">
            {stockByFormat.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No cold stock records in this branch.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stockByFormat} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="format" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="available" name="Available Units" stroke="#0F2744" strokeWidth={2.5} dot={{ r: 4, fill: '#0284C7' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Operational Queue & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#0284C7]" />
              Pending Reviews & Exceptions
            </h2>
            <span className="text-[11px] text-[var(--text-muted)]">
              {actionQueue.exceptions.length + actionQueue.pendingInv.length} item(s)
            </span>
          </div>
          <div className="divide-y divide-[var(--border-color)]">
            {actionQueue.exceptions.map((ex) => (
              <div key={ex.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{ex.refCode} · {ex.batchCode}</div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">{ex.downtimeNote}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status="Exception" />
                  <Button variant="ghost" size="sm" onClick={() => navigate('/meters')}>Review</Button>
                </div>
              </div>
            ))}
            {actionQueue.pendingInv.map((lot) => (
              <div key={lot.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{lot.refCode} · {lot.batchCode}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {lot.quantity} {lot.unit} · {lot.location}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={lot.reviewResult} />
                  <Button variant="ghost" size="sm" onClick={() => navigate('/inventory')}>Open</Button>
                </div>
              </div>
            ))}
            {actionQueue.exceptions.length === 0 && actionQueue.pendingInv.length === 0 && (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">No pending exceptions or held lots.</div>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0284C7]" />
              Open Dispatch Queue
            </h2>
            <button
              onClick={() => navigate('/orders')}
              className="text-xs text-[#0284C7] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-[var(--border-color)]">
            {actionQueue.openOrders.slice(0, 6).map((ord) => {
              const cust = db.customers.find((c) => c.id === ord.customerId)?.name || 'Customer';
              const isOverdue = ord.deliveryDate < today;
              return (
                <div key={ord.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {ord.refCode} · {cust}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {ord.requestedQty} {ord.unit} · Due {formatDate(ord.deliveryDate)} {ord.deliveryTime}
                      {isOverdue && <span className="ml-1.5 text-rose-600 font-semibold">OVERDUE</span>}
                    </div>
                  </div>
                  <StatusBadge status={isOverdue ? 'Overdue' : ord.status} />
                </div>
              );
            })}
            {actionQueue.openOrders.length === 0 && (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">All orders dispatched!</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
