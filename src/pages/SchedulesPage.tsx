import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CalendarClock,
  Grid3X3,
  List,
  Download,
  CheckCircle2,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { filterByBranch } from '../domain/calculations';
import { scheduleSchema } from '../domain/validation';
import type { ScheduleRecord, ScheduleStatus, ShiftCode } from '../domain/types';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusBadge,
  inputCls,
} from '../components/ui/primitives';
import { downloadCsv, formatDate, formatNumber, todayIso } from '../utils/format';

const SHIFTS: ShiftCode[] = [
  'Morning (06:00–14:00)',
  'Afternoon (14:00–22:00)',
  'Night (22:00–06:00)',
];

const STATUSES: ScheduleStatus[] = ['Planned', 'In Progress', 'Completed', 'Held', 'Cancelled'];

export function SchedulesPage() {
  const db = useIcePlantStore((s) => s.db);
  const saveSchedule = useIcePlantStore((s) => s.saveSchedule);
  const updateScheduleStatus = useIcePlantStore((s) => s.updateScheduleStatus);

  const canCreate = hasPermission(db.activeRole, 'schedules', 'create');
  const canApprove = hasPermission(db.activeRole, 'schedules', 'approve');

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const defaultBranch = db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId;
  const [form, setForm] = useState({
    branchId: defaultBranch,
    shift: SHIFTS[0],
    planDate: todayIso(),
    productionLineId: db.productionLines[0]?.id || '',
    productId: db.products[0]?.id || '',
    operatorId: db.staff[0]?.id || '',
    targetQty: '150',
    unit: 'blocks' as ScheduleRecord['unit'],
    orderId: '',
    status: 'Planned' as ScheduleStatus,
    notes: '',
  });

  const rows = useMemo(() => {
    return filterByBranch(db.schedules, db.activeBranchId)
      .filter((s) => {
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        const prod = db.products.find((p) => p.id === s.productId)?.name || '';
        const op = db.staff.find((st) => st.id === s.operatorId)?.name || '';
        const q = search.trim().toLowerCase();
        if (q && !`${s.refCode} ${s.planDate} ${prod} ${op} ${s.shift}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.planDate.localeCompare(a.planDate));
  }, [db, statusFilter, search]);

  const gridDates = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.planDate))).sort();
    return unique.slice(-7);
  }, [rows]);

  const openCreate = () => {
    const branchId = db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId;
    const prod = db.products.find((p) => p.branchId === branchId && !p.archived) || db.products[0];
    const line = db.productionLines.find((l) => l.branchId === branchId) || db.productionLines[0];
    const staff = db.staff.find((st) => st.branchId === branchId) || db.staff[0];
    setEditing(null);
    setErrors({});
    setForm({
      branchId,
      shift: SHIFTS[0],
      planDate: todayIso(),
      productionLineId: line?.id || '',
      productId: prod?.id || '',
      operatorId: staff?.id || '',
      targetQty: '100',
      unit: prod?.unit || 'blocks',
      orderId: '',
      status: 'Planned',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = scheduleSchema.safeParse({
      ...form,
      orderId: form.orderId || undefined,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = saveSchedule(parsed.data, editing?.id);
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not save schedule.' });
      return;
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-schedules.csv',
      ['Ref', 'Date', 'Shift', 'Line', 'Operator', 'Product', 'Target Qty', 'Unit', 'Status'],
      rows.map((s) => [
        s.refCode,
        s.planDate,
        s.shift,
        db.productionLines.find((l) => l.id === s.productionLineId)?.name || s.productionLineId,
        db.staff.find((st) => st.id === s.operatorId)?.name || s.operatorId,
        db.products.find((p) => p.id === s.productId)?.name || s.productId,
        s.targetQty,
        s.unit,
        s.status,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shift & Production Schedules"
        subtitle="Workforce and line allocation grid with automatic overlap conflict detection."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> New Schedule
              </Button>
            )}
          </>
        }
      />

      <Card className="p-3.5">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ref, operator, product..."
                className={`${inputCls} pl-8 py-1.5 text-xs`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-color)] p-0.5 bg-[var(--bg-subtle)] self-start">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <Grid3X3 className="w-3.5 h-3.5" /> Shift Grid
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${viewMode === 'table' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
          </div>
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="w-5 h-5" />}
            title="No shift schedules found"
            description="Plan a production shift and assign a line and operator."
          />
        </Card>
      ) : viewMode === 'grid' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs min-w-[780px]">
              <thead>
                <tr className="bg-[#0B192C] text-white">
                  <th className="py-2.5 px-3 text-left font-semibold w-44">Shift Slot</th>
                  {gridDates.map((d) => (
                    <th key={d} className="py-2.5 px-2.5 text-left font-semibold border-l border-white/10">
                      {formatDate(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {SHIFTS.map((shift) => (
                  <tr key={shift} className="align-top">
                    <td className="py-3 px-3 font-semibold bg-[var(--bg-subtle)] text-[var(--text-primary)] border-r border-[var(--border-color)]">
                      {shift}
                    </td>
                    {gridDates.map((d) => {
                      const cell = rows.filter((r) => r.planDate === d && r.shift === shift);
                      return (
                        <td key={d} className="p-2 border-r border-[var(--border-color)] last:border-r-0 min-w-[140px]">
                          {cell.length === 0 ? (
                            <div className="text-[10px] text-[var(--text-muted)] py-3 text-center">—</div>
                          ) : (
                            <div className="space-y-1.5">
                              {cell.map((s) => {
                                const line = db.productionLines.find((l) => l.id === s.productionLineId)?.code || 'Line';
                                const op = db.staff.find((st) => st.id === s.operatorId)?.name.split(' ')[0] || 'Op';
                                const prod = db.products.find((p) => p.id === s.productId)?.sku || 'SKU';
                                return (
                                  <div
                                    key={s.id}
                                    className="p-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-canvas)] space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-semibold text-[10px] text-[#0284C7]">{line}</span>
                                      <StatusBadge status={s.status} />
                                    </div>
                                    <div className="font-medium text-[11px] truncate">{prod}</div>
                                    <div className="text-[10px] text-[var(--text-muted)] flex justify-between">
                                      <span>{op}</span>
                                      <span className="tabular-nums font-medium">{s.targetQty} {s.unit}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Plan Date</th>
                  <th className="py-2.5 px-3 font-semibold">Shift</th>
                  <th className="py-2.5 px-3 font-semibold">Production Line</th>
                  <th className="py-2.5 px-3 font-semibold">Operator</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Target Qty</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-2.5 px-3 font-semibold">{s.refCode}</td>
                    <td className="py-2.5 px-3">{formatDate(s.planDate)}</td>
                    <td className="py-2.5 px-3">{s.shift}</td>
                    <td className="py-2.5 px-3">{db.productionLines.find((l) => l.id === s.productionLineId)?.name || s.productionLineId}</td>
                    <td className="py-2.5 px-3">{db.staff.find((st) => st.id === s.operatorId)?.name || s.operatorId}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(s.targetQty)} {s.unit}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={s.status} /></td>
                    <td className="py-2.5 px-3 text-right">
                      {canApprove && s.status !== 'Completed' && s.status !== 'Cancelled' && (
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="icon" title="Mark Completed" onClick={() => updateScheduleStatus(s.id, 'Completed')}>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Hold" onClick={() => updateScheduleStatus(s.id, 'Held')}>
                            <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Cancel" onClick={() => updateScheduleStatus(s.id, 'Cancelled')}>
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Production Shift"
        subtitle="Automatically checks line and operator overlaps plus product stated capacity."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.form && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errors.form}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Branch" required>
              <select
                className={inputCls}
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              >
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Plan Date" required error={errors.planDate}>
              <input type="date" className={inputCls} value={form.planDate} onChange={(e) => setForm({ ...form, planDate: e.target.value })} />
            </Field>
            <Field label="Shift" required>
              <select className={inputCls} value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value as ShiftCode })}>
                {SHIFTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Production Line" required>
              <select className={inputCls} value={form.productionLineId} onChange={(e) => setForm({ ...form, productionLineId: e.target.value })}>
                {db.productionLines.filter((l) => l.branchId === form.branchId).map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Product" required>
              <select
                className={inputCls}
                value={form.productId}
                onChange={(e) => {
                  const p = db.products.find((item) => item.id === e.target.value);
                  setForm({ ...form, productId: e.target.value, unit: p?.unit || form.unit });
                }}
              >
                {db.products.filter((p) => !p.archived).map((p) => (
                  <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Operator" required>
              <select className={inputCls} value={form.operatorId} onChange={(e) => setForm({ ...form, operatorId: e.target.value })}>
                {db.staff.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.roleTitle})</option>)}
              </select>
            </Field>
            <Field label={`Target Quantity (${form.unit})`} required error={errors.targetQty}>
              <input type="number" className={inputCls} value={form.targetQty} onChange={(e) => setForm({ ...form, targetQty: e.target.value })} />
            </Field>
            <Field label="Linked Order (Optional)">
              <select className={inputCls} value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })}>
                <option value="">None</option>
                {db.orders.filter((o) => !o.archived).map((o) => <option key={o.id} value={o.id}>{o.refCode}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
