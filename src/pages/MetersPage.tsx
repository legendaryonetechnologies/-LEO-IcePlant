import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Plus, Search, Zap, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { calcEnergyMetrics, filterByBranch } from '../domain/calculations';
import { meterLogSchema } from '../domain/validation';
import type { BatchMeterLog, MeterLogStatus, UnitType } from '../domain/types';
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

const STATUSES: MeterLogStatus[] = ['Draft', 'Logged', 'Verified', 'Exception'];

export function MetersPage() {
  const db = useIcePlantStore((s) => s.db);
  const saveMeterLog = useIcePlantStore((s) => s.saveMeterLog);
  const updateMeterStatus = useIcePlantStore((s) => s.updateMeterStatus);

  const canCreate = hasPermission(db.activeRole, 'meters', 'create');
  const canReview = hasPermission(db.activeRole, 'meters', 'review');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    batchCode: '',
    scheduleId: '',
    productId: db.products[0]?.id || '',
    date: todayIso(),
    recordedOutput: '180',
    unit: 'blocks' as UnitType,
    openingMeterKwh: '44416',
    closingMeterKwh: '44920',
    lossQty: '2',
    downtimeNote: '',
    status: 'Logged' as MeterLogStatus,
  });

  const rows = useMemo(() => {
    return filterByBranch(db.meterLogs, db.activeBranchId)
      .filter((m) => {
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        const prod = db.products.find((p) => p.id === m.productId)?.name || '';
        const q = search.trim().toLowerCase();
        if (q && !`${m.refCode} ${m.batchCode} ${prod} ${m.downtimeNote}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db, statusFilter, search]);

  const chartData = useMemo(
    () =>
      rows
        .slice()
        .reverse()
        .map((m) => ({
          batch: m.batchCode.replace('LOT-', ''),
          deltaKwh: m.energyDeltaKwh,
          output: m.recordedOutput,
        })),
    [rows]
  );

  const preview = calcEnergyMetrics(
    Number(form.openingMeterKwh),
    Number(form.closingMeterKwh),
    Number(form.recordedOutput)
  );

  const openCreate = () => {
    const branchId = db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId;
    const prod = db.products.find((p) => p.branchId === branchId && !p.archived) || db.products[0];
    const lastBranchMeter = db.meterLogs
      .filter((m) => m.branchId === branchId)
      .sort((a, b) => b.closingMeterKwh - a.closingMeterKwh)[0];
    const openVal = lastBranchMeter ? lastBranchMeter.closingMeterKwh : 1000;
    setErrors({});
    setForm({
      branchId,
      batchCode: `LOT-${(branchId.slice(-3) || 'CHE').toUpperCase()}-${String(db.meterLogs.length + 101)}`,
      scheduleId: '',
      productId: prod?.id || '',
      date: todayIso(),
      recordedOutput: '180',
      unit: prod?.unit || 'blocks',
      openingMeterKwh: String(openVal),
      closingMeterKwh: String(openVal + 450),
      lossQty: '2',
      downtimeNote: '',
      status: 'Logged',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = meterLogSchema.safeParse({
      ...form,
      scheduleId: form.scheduleId || undefined,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = saveMeterLog(parsed.data as Omit<BatchMeterLog, 'id' | 'refCode' | 'energyDeltaKwh' | 'energyPerUnitKwh' | 'createdAt' | 'updatedAt' | 'archived'>);
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not save batch log.' });
      return;
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-meter-logs.csv',
      ['Ref', 'Batch', 'Date', 'Product', 'Output', 'Unit', 'Opening kWh', 'Closing kWh', 'Delta kWh', 'kWh/Unit', 'Loss', 'Status'],
      rows.map((m) => [
        m.refCode,
        m.batchCode,
        m.date,
        db.products.find((p) => p.id === m.productId)?.name || m.productId,
        m.recordedOutput,
        m.unit,
        m.openingMeterKwh,
        m.closingMeterKwh,
        m.energyDeltaKwh,
        m.energyPerUnitKwh ?? '',
        m.lossQty,
        m.status,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Batch & Meter Logs"
        subtitle="Record production output alongside opening/closing electricity meter readings (operational logging only)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Log Batch & Meter
              </Button>
            )}
          </>
        }
      />

      {/* Energy Trend Chart */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Electricity Delta Trend (kWh)</h2>
            <p className="text-[11px] text-[var(--text-muted)]">Calculated automatically from closing minus opening meter entries</p>
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#0284C7]">
            Total: {formatNumber(rows.reduce((s, r) => s + r.energyDeltaKwh, 0))} kWh
          </span>
        </div>
        <div className="h-52 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">No meter readings logged.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="glacierFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="batch" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="deltaKwh" name="Usage (kWh)" stroke="#0284C7" strokeWidth={2} fill="url(#glacierFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-3.5">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch, ref, downtime note..."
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
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Zap className="w-5 h-5" />} title="No meter logs found" description="Create your first batch output and meter reading entry." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Ref / Batch</th>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Output</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Opening → Closing</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Delta (kWh)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">kWh / Unit</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Loss</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--text-primary)]">{m.batchCode}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{m.refCode}</div>
                    </td>
                    <td className="py-2.5 px-3">{formatDate(m.date)}</td>
                    <td className="py-2.5 px-3">{db.products.find((p) => p.id === m.productId)?.sku || m.productId}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">{formatNumber(m.recordedOutput)} {m.unit}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-muted)]">
                      {formatNumber(m.openingMeterKwh)} → {formatNumber(m.closingMeterKwh)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#0284C7]">
                      {formatNumber(m.energyDeltaKwh)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {m.energyPerUnitKwh !== null ? m.energyPerUnitKwh.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{m.lossQty}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={m.status} /></td>
                    <td className="py-2.5 px-3 text-right">
                      {canReview && (
                        <div className="inline-flex gap-1">
                          {m.status !== 'Verified' && (
                            <Button variant="ghost" size="icon" title="Mark Verified" onClick={() => updateMeterStatus(m.id, 'Verified')}>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </Button>
                          )}
                          {m.status !== 'Exception' && (
                            <Button variant="ghost" size="icon" title="Flag Exception" onClick={() => updateMeterStatus(m.id, 'Exception')}>
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            </Button>
                          )}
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
        title="Log Batch Output & Electricity Meter"
        subtitle="Automatic calculation preview checks closing ≥ opening meter reading."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.form && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errors.form}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Batch Reference" required error={errors.batchCode}>
              <input className={inputCls} value={form.batchCode} onChange={(e) => setForm({ ...form, batchCode: e.target.value })} />
            </Field>
            <Field label="Date" required error={errors.date}>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Branch" required>
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Product" required>
              <select
                className={inputCls}
                value={form.productId}
                onChange={(e) => {
                  const p = db.products.find((i) => i.id === e.target.value);
                  setForm({ ...form, productId: e.target.value, unit: p?.unit || form.unit });
                }}
              >
                {db.products.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </select>
            </Field>
            <Field label={`Recorded Output (${form.unit})`} required error={errors.recordedOutput}>
              <input type="number" className={inputCls} value={form.recordedOutput} onChange={(e) => setForm({ ...form, recordedOutput: e.target.value })} />
            </Field>
            <Field label={`Recorded Loss (${form.unit})`} error={errors.lossQty}>
              <input type="number" className={inputCls} value={form.lossQty} onChange={(e) => setForm({ ...form, lossQty: e.target.value })} />
            </Field>
            <Field label="Opening Electricity Meter (kWh)" required error={errors.openingMeterKwh}>
              <input type="number" step="0.1" className={inputCls} value={form.openingMeterKwh} onChange={(e) => setForm({ ...form, openingMeterKwh: e.target.value })} />
            </Field>
            <Field label="Closing Electricity Meter (kWh)" required error={errors.closingMeterKwh}>
              <input type="number" step="0.1" className={inputCls} value={form.closingMeterKwh} onChange={(e) => setForm({ ...form, closingMeterKwh: e.target.value })} />
            </Field>
          </div>

          <div className={`p-3 rounded-xl border text-xs ${preview.valid ? 'bg-[var(--accent-soft)] border-[#0284C7]/25' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'}`}>
            {preview.valid ? (
              <div className="flex flex-wrap justify-between gap-2">
                <span>Calculated Delta: <strong className="tabular-nums">{formatNumber(preview.energyDeltaKwh)} kWh</strong></span>
                <span>Energy / Unit: <strong className="tabular-nums">{preview.energyPerUnitKwh !== null ? `${preview.energyPerUnitKwh} kWh/${form.unit}` : '—'}</strong></span>
                <span>Est. Utility Cost (@ ₹{db.settings.defaultElectricityRatePerKwh}/kWh): <strong className="tabular-nums">₹{(preview.energyDeltaKwh * db.settings.defaultElectricityRatePerKwh).toFixed(2)}</strong></span>
              </div>
            ) : (
              <span className="text-rose-700 dark:text-rose-300 font-medium">{preview.error}</span>
            )}
          </div>

          <Field label="Downtime / Operational Note">
            <textarea className={inputCls} rows={2} value={form.downtimeNote} onChange={(e) => setForm({ ...form, downtimeNote: e.target.value })} placeholder="Routine run or note any variance..." />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Meter Log</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
