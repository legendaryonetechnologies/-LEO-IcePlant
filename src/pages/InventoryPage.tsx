import React, { useMemo, useState } from 'react';
import { Plus, Search, ClipboardCheck, BookOpen, Download, Edit3 } from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { calcInventoryAvailable, calcInventoryReconciliation, filterByBranch } from '../domain/calculations';
import { inventorySchema } from '../domain/validation';
import type { QualityInventoryRecord, ReviewResult } from '../domain/types';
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

const RESULTS: ReviewResult[] = ['Pending', 'Accepted', 'Held', 'Partial', 'Rejected'];

export function InventoryPage() {
  const db = useIcePlantStore((s) => s.db);
  const saveInventoryReview = useIcePlantStore((s) => s.saveInventoryReview);

  const canCreate = hasPermission(db.activeRole, 'inventory', 'create');
  const canReview = hasPermission(db.activeRole, 'inventory', 'review');

  const [tab, setTab] = useState<'lots' | 'ledger'>('lots');
  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QualityInventoryRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    batchLogId: db.meterLogs[0]?.id || '',
    quantity: '180',
    reviewResult: 'Accepted' as ReviewResult,
    acceptedQty: '176',
    heldQty: '2',
    wasteQty: '2',
    location: 'Cold Room A-1',
    date: todayIso(),
    expiryReviewDate: todayIso(),
    reviewerId: db.staff[0]?.id || '',
    notes: '',
  });

  const lots = useMemo(() => {
    return filterByBranch(db.inventory, db.activeBranchId)
      .filter((i) => {
        if (resultFilter !== 'ALL' && i.reviewResult !== resultFilter) return false;
        const q = search.trim().toLowerCase();
        if (q && !`${i.refCode} ${i.batchCode} ${i.location}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.inventory, db.activeBranchId, resultFilter, search]);

  const movements = useMemo(() => {
    return db.stockMovements
      .filter((m) => db.activeBranchId === 'ALL' || m.branchId === db.activeBranchId)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.stockMovements, db.activeBranchId]);

  const recon = calcInventoryReconciliation(
    Number(form.quantity),
    Number(form.acceptedQty),
    Number(form.heldQty),
    Number(form.wasteQty)
  );

  const openCreate = () => {
    const branchId = db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId;
    const ml = db.meterLogs.find((m) => m.branchId === branchId && !m.archived) || db.meterLogs[0];
    setEditing(null);
    setErrors({});
    setForm({
      branchId: ml?.branchId || branchId,
      batchLogId: ml?.id || '',
      quantity: String(ml?.recordedOutput || 100),
      reviewResult: 'Accepted',
      acceptedQty: String(ml?.recordedOutput || 100),
      heldQty: '0',
      wasteQty: '0',
      location: 'Cold Room A-1',
      date: todayIso(),
      expiryReviewDate: todayIso(),
      reviewerId: db.staff[0]?.id || '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (lot: QualityInventoryRecord) => {
    setEditing(lot);
    setErrors({});
    setForm({
      branchId: lot.branchId,
      batchLogId: lot.batchLogId,
      quantity: String(lot.quantity),
      reviewResult: lot.reviewResult === 'Pending' ? 'Accepted' : lot.reviewResult,
      acceptedQty: String(lot.acceptedQty || lot.quantity),
      heldQty: String(lot.heldQty),
      wasteQty: String(lot.wasteQty),
      location: lot.location,
      date: lot.date,
      expiryReviewDate: lot.expiryReviewDate,
      reviewerId: lot.reviewerId,
      notes: lot.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inventorySchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = saveInventoryReview(parsed.data, editing?.id);
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not save review.' });
      return;
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-inventory.csv',
      ['Ref', 'Batch', 'Date', 'Location', 'Quantity', 'Accepted', 'Held', 'Waste', 'Reserved', 'Dispatched', 'Available', 'Review'],
      lots.map((i) => [
        i.refCode,
        i.batchCode,
        i.date,
        i.location,
        i.quantity,
        i.acceptedQty,
        i.heldQty,
        i.wasteQty,
        i.reservedQty,
        i.dispatchedQty,
        calcInventoryAvailable(i),
        i.reviewResult,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quality & Inventory"
        subtitle="Manual batch count review, cold room holds, expiry review dates, and stock movement journal (no food/water safety claims)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> New Stock Review
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="inline-flex rounded-lg border border-[var(--border-color)] p-0.5 bg-[var(--bg-subtle)] self-start">
          <button
            onClick={() => setTab('lots')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${tab === 'lots' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" /> Cold Stock Lots ({lots.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${tab === 'ledger' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Movement Ledger ({movements.length})
          </button>
        </div>

        {tab === 'lots' && (
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search batch, room..."
                className={`${inputCls} pl-8 py-1.5 text-xs`}
              />
            </div>
            <select
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value)}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Reviews</option>
              {RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        )}
      </div>

      {tab === 'lots' ? (
        lots.length === 0 ? (
          <Card>
            <EmptyState icon={<ClipboardCheck className="w-5 h-5" />} title="No stock lots found" description="Create a manual review from a recorded batch log." />
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                    <th className="py-2.5 px-3 font-semibold">Ref / Batch</th>
                    <th className="py-2.5 px-3 font-semibold">Cold Room</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Acc / Held / Waste</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Res / Disp</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Available</th>
                    <th className="py-2.5 px-3 font-semibold">Expiry Review</th>
                    <th className="py-2.5 px-3 font-semibold">Result</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {lots.map((i) => {
                    const avail = calcInventoryAvailable(i);
                    return (
                      <tr key={i.id} className="hover:bg-[var(--bg-subtle)]/50">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[var(--text-primary)]">{i.batchCode}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">{i.refCode} · {formatDate(i.date)}</div>
                        </td>
                        <td className="py-2.5 px-3">{i.location}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium">{formatNumber(i.quantity)} {i.unit}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-secondary)]">
                          {i.acceptedQty} / {i.heldQty} / {i.wasteQty}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-muted)]">
                          {i.reservedQty} / {i.dispatchedQty}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatNumber(avail)}
                        </td>
                        <td className="py-2.5 px-3">{formatDate(i.expiryReviewDate)}</td>
                        <td className="py-2.5 px-3"><StatusBadge status={i.reviewResult} /></td>
                        <td className="py-2.5 px-3 text-right">
                          {canReview && (
                            <Button variant="ghost" size="sm" onClick={() => openEdit(i)}>
                              <Edit3 className="w-3.5 h-3.5" /> Review
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Movement Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Batch</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Delta</th>
                  <th className="py-2.5 px-3 font-semibold">Actor</th>
                  <th className="py-2.5 px-3 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-2.5 px-3 font-mono text-[11px]">{m.refCode}</td>
                    <td className="py-2.5 px-3">{formatDate(m.date)}</td>
                    <td className="py-2.5 px-3 font-medium">{m.batchCode}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={m.type.replace(/_/g, ' ')} /></td>
                    <td className={`py-2.5 px-3 text-right tabular-nums font-semibold ${m.quantityDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta} {m.unit}
                    </td>
                    <td className="py-2.5 px-3">{m.actor}</td>
                    <td className="py-2.5 px-3 text-[var(--text-muted)]">{m.note}</td>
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
        title={editing ? `Manual Stock Review (${editing.batchCode})` : 'New Quality & Inventory Review'}
        subtitle="Accepted + Held + Waste must reconcile exactly to reviewed quantity."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.form && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errors.form}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Linked Batch Log" required error={errors.batchLogId}>
              <select
                className={inputCls}
                disabled={!!editing}
                value={form.batchLogId}
                onChange={(e) => {
                  const ml = db.meterLogs.find((m) => m.id === e.target.value);
                  setForm({
                    ...form,
                    batchLogId: e.target.value,
                    branchId: ml?.branchId || form.branchId,
                    quantity: String(ml?.recordedOutput || form.quantity),
                    acceptedQty: String(ml?.recordedOutput || form.quantity),
                    heldQty: '0',
                    wasteQty: '0',
                  });
                }}
              >
                {db.meterLogs.filter((m) => !m.archived).map((m) => (
                  <option key={m.id} value={m.id}>{m.batchCode} ({m.recordedOutput} {m.unit})</option>
                ))}
              </select>
            </Field>
            <Field label="Review Result" required>
              <select className={inputCls} value={form.reviewResult} onChange={(e) => setForm({ ...form, reviewResult: e.target.value as ReviewResult })}>
                {RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Batch Quantity" required error={errors.quantity}>
              <input type="number" className={inputCls} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
            <Field label="Cold Room / Location" required error={errors.location}>
              <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Accepted Qty" required error={errors.acceptedQty}>
              <input type="number" className={inputCls} value={form.acceptedQty} onChange={(e) => setForm({ ...form, acceptedQty: e.target.value })} />
            </Field>
            <Field label="Held Qty" required>
              <input type="number" className={inputCls} value={form.heldQty} onChange={(e) => setForm({ ...form, heldQty: e.target.value })} />
            </Field>
            <Field label="Waste Qty" required>
              <input type="number" className={inputCls} value={form.wasteQty} onChange={(e) => setForm({ ...form, wasteQty: e.target.value })} />
            </Field>
            <Field label="Reviewer" required>
              <select className={inputCls} value={form.reviewerId} onChange={(e) => setForm({ ...form, reviewerId: e.target.value })}>
                {db.staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.roleTitle})</option>)}
              </select>
            </Field>
            <Field label="Review Date" required error={errors.date}>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Expiry Review Date" required error={errors.expiryReviewDate}>
              <input type="date" className={inputCls} value={form.expiryReviewDate} onChange={(e) => setForm({ ...form, expiryReviewDate: e.target.value })} />
            </Field>
          </div>

          <div className={`p-2.5 rounded-lg border text-xs ${recon.balanced || form.reviewResult === 'Pending' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'}`}>
            Reconciliation: {recon.totalAccounted} / {form.quantity} {recon.balanced ? '✓ Balanced' : `Variance: ${recon.variance}`}
          </div>

          <Field label="Manual Review Notes">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Review</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
