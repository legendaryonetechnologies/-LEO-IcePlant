import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ReceiptIndianRupee,
  Printer,
  CheckCircle2,
  Ban,
  Download,
  IndianRupee,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { calcInvoiceTotals, filterByBranch } from '../domain/calculations';
import { billingSchema } from '../domain/validation';
import type { BillingRecord, PaymentEntry } from '../domain/types';
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusBadge,
  inputCls,
} from '../components/ui/primitives';
import { downloadCsv, formatCurrency, formatDate, todayIso } from '../utils/format';

export function BillingPage() {
  const db = useIcePlantStore((s) => s.db);
  const createInvoice = useIcePlantStore((s) => s.createInvoice);
  const postInvoice = useIcePlantStore((s) => s.postInvoice);
  const recordPayment = useIcePlantStore((s) => s.recordPayment);
  const voidInvoice = useIcePlantStore((s) => s.voidInvoice);

  const canCreate = hasPermission(db.activeRole, 'billing', 'create');
  const canApprove = hasPermission(db.activeRole, 'billing', 'approve');
  const canArchive = hasPermission(db.activeRole, 'billing', 'archive');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<BillingRecord | null>(null);
  const [printBill, setPrintBill] = useState<BillingRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    orderId: '',
    issueDate: todayIso(),
    dueDate: todayIso(),
    qty: '80',
    rate: '140',
    discountAmount: '0',
    taxRatePercent: String(db.settings.defaultTaxRatePercent),
    taxLabel: db.settings.defaultTaxLabel,
    deliveryFee: '300',
    depositAmount: '0',
    enteredUtilityCost: '1500',
    notes: '',
    postImmediately: true,
  });

  const [payForm, setPayForm] = useState<{
    amount: string;
    date: string;
    mode: PaymentEntry['mode'];
    referenceNote: string;
  }>({
    amount: '',
    date: todayIso(),
    mode: 'UPI (Demo)',
    referenceNote: 'Demo receipt',
  });
  const [payError, setPayError] = useState('');

  const rows = useMemo(() => {
    return filterByBranch(db.billings, db.activeBranchId)
      .filter((b) => {
        if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
        const cust = db.customers.find((c) => c.id === b.customerId)?.name || '';
        const q = search.trim().toLowerCase();
        if (q && !`${b.refCode} ${b.receiptRef} ${cust} ${b.status}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [db, statusFilter, search]);

  const preview = calcInvoiceTotals({
    qty: Number(form.qty),
    rate: Number(form.rate),
    discountAmount: Number(form.discountAmount),
    taxRatePercent: Number(form.taxRatePercent),
    deliveryFee: Number(form.deliveryFee),
  });

  const openCreate = () => {
    const order = db.orders.find((o) => !o.archived && o.status !== 'Cancelled' && !db.billings.some((b) => b.orderId === o.id && b.status !== 'Voided')) || db.orders[0];
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setErrors({});
    setForm({
      branchId: order?.branchId || db.branches[0]?.id || 'br-che',
      orderId: order?.id || '',
      issueDate: todayIso(),
      dueDate: d.toISOString().slice(0, 10),
      qty: String(order?.actualDispatchQty || order?.requestedQty || 50),
      rate: String(order?.unitRateSnapshot || 100),
      discountAmount: '0',
      taxRatePercent: String(db.settings.defaultTaxRatePercent),
      taxLabel: db.settings.defaultTaxLabel,
      deliveryFee: '300',
      depositAmount: '0',
      enteredUtilityCost: '1000',
      notes: '',
      postImmediately: true,
    });
    setCreateOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = billingSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = createInvoice({ ...parsed.data, postImmediately: form.postImmediately });
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not create invoice.' });
      return;
    }
    setCreateOpen(false);
  };

  const openPayment = (bill: BillingRecord) => {
    setPayTarget(bill);
    setPayError('');
    setPayForm({
      amount: String(bill.balanceAmount),
      date: todayIso(),
      mode: 'UPI (Demo)',
      referenceNote: `Demo settlement for ${bill.refCode}`,
    });
  };

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const res = recordPayment(payTarget.id, {
      amount: Number(payForm.amount),
      date: payForm.date,
      mode: payForm.mode,
      referenceNote: payForm.referenceNote,
    });
    if (!res.ok) {
      setPayError(res.error || 'Could not record payment.');
      return;
    }
    setPayTarget(null);
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-billing.csv',
      ['Invoice Ref', 'Order', 'Customer', 'Qty', 'Unit', 'Rate', 'Tax', 'Delivery Fee', 'Utility Cost', 'Grand Total', 'Paid', 'Balance', 'Receipt', 'Status'],
      rows.map((b) => [
        b.refCode,
        db.orders.find((o) => o.id === b.orderId)?.refCode || b.orderId,
        db.customers.find((c) => c.id === b.customerId)?.name || b.customerId,
        b.qty,
        b.unit,
        b.rate,
        b.taxAmount,
        b.deliveryFee,
        b.enteredUtilityCost,
        b.grandTotal,
        b.paidAmount,
        b.balanceAmount,
        b.receiptRef,
        b.status,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Billing & Cost Reports"
        subtitle="Demo invoices, local payment receipts, configurable GST-style tax breakdown, and entered utility cost tracking."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Create Invoice
              </Button>
            )}
          </>
        }
      />

      <Card className="p-3.5">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, receipt, customer..."
              className={`${inputCls} pl-8 py-1.5 text-xs`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            {['Draft', 'Posted', 'Partially Paid', 'Paid', 'Voided'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<ReceiptIndianRupee className="w-5 h-5" />} title="No billing records found" description="Create an invoice linked to a confirmed or dispatched order." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Invoice / Order</th>
                  <th className="py-2.5 px-3 font-semibold">Customer</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qty × Rate</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Utility Cost</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Paid / Balance</th>
                  <th className="py-2.5 px-3 font-semibold">Receipt</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((b) => {
                  const cust = db.customers.find((c) => c.id === b.customerId)?.name || b.customerId;
                  const ordRef = db.orders.find((o) => o.id === b.orderId)?.refCode || b.orderId;
                  return (
                    <tr key={b.id} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[var(--text-primary)]">{b.refCode}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{ordRef} · {formatDate(b.issueDate)}</div>
                      </td>
                      <td className="py-2.5 px-3">{cust}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{b.qty} × {formatCurrency(b.rate)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-muted)]">{formatCurrency(b.enteredUtilityCost)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{formatCurrency(b.grandTotal)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <div className="text-emerald-600">{formatCurrency(b.paidAmount)}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">Due: {formatCurrency(b.balanceAmount)}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{b.receiptRef}</td>
                      <td className="py-2.5 px-3"><StatusBadge status={b.status} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex gap-1">
                          {canApprove && b.status === 'Draft' && (
                            <Button variant="ghost" size="icon" title="Post Invoice" onClick={() => postInvoice(b.id)}>
                              <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                            </Button>
                          )}
                          {canApprove && ['Posted', 'Partially Paid'].includes(b.status) && (
                            <Button variant="secondary" size="sm" onClick={() => openPayment(b)}>
                              <IndianRupee className="w-3 h-3" /> Pay
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" title="Print Demo Invoice" onClick={() => setPrintBill(b)}>
                            <Printer className="w-3.5 h-3.5" />
                          </Button>
                          {canArchive && b.status !== 'Voided' && (
                            <Button variant="ghost" size="icon" title="Void Invoice" onClick={() => voidInvoice(b.id, 'Voided manually')}>
                              <Ban className="w-3.5 h-3.5 text-rose-600" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Invoice Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Demo Invoice" subtitle="Preserves price and tax snapshot; marked as demo document.">
        <form onSubmit={handleCreate} className="space-y-4">
          {errors.form && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{errors.form}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Linked Order" required>
              <select
                className={inputCls}
                value={form.orderId}
                onChange={(e) => {
                  const o = db.orders.find((item) => item.id === e.target.value);
                  setForm({
                    ...form,
                    orderId: e.target.value,
                    branchId: o?.branchId || form.branchId,
                    qty: String(o?.actualDispatchQty || o?.requestedQty || form.qty),
                    rate: String(o?.unitRateSnapshot || form.rate),
                  });
                }}
              >
                {db.orders.filter((o) => !o.archived).map((o) => (
                  <option key={o.id} value={o.id}>{o.refCode} ({o.status})</option>
                ))}
              </select>
            </Field>
            <Field label="Issue Date" required>
              <input type="date" className={inputCls} value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} />
            </Field>
            <Field label="Due Date" required error={errors.dueDate}>
              <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label="Quantity" required>
              <input type="number" className={inputCls} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
            </Field>
            <Field label="Rate (₹)" required>
              <input type="number" step="0.01" className={inputCls} value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
            </Field>
            <Field label="Discount (₹)">
              <input type="number" step="0.01" className={inputCls} value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} />
            </Field>
            <Field label="Tax Label">
              <input className={inputCls} value={form.taxLabel} onChange={(e) => setForm({ ...form, taxLabel: e.target.value })} />
            </Field>
            <Field label="Tax Rate (%)">
              <input type="number" step="0.5" className={inputCls} value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })} />
            </Field>
            <Field label="Delivery Fee (₹)">
              <input type="number" step="0.01" className={inputCls} value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })} />
            </Field>
            <Field label="Entered Utility Cost (₹)">
              <input type="number" step="0.01" className={inputCls} value={form.enteredUtilityCost} onChange={(e) => setForm({ ...form, enteredUtilityCost: e.target.value })} />
            </Field>
          </div>

          <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[#0284C7]/25 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div><span className="text-[var(--text-muted)] block">Subtotal</span><strong>{formatCurrency(preview.subtotal)}</strong></div>
            <div><span className="text-[var(--text-muted)] block">{form.taxLabel} ({form.taxRatePercent}%)</span><strong>{formatCurrency(preview.taxAmount)}</strong></div>
            <div><span className="text-[var(--text-muted)] block">Delivery Fee</span><strong>{formatCurrency(Number(form.deliveryFee || 0))}</strong></div>
            <div><span className="text-[var(--text-muted)] block">Grand Total</span><strong className="text-[#0284C7]">{formatCurrency(preview.grandTotal)}</strong></div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={form.postImmediately} onChange={(e) => setForm({ ...form, postImmediately: e.target.checked })} />
            Post invoice immediately (otherwise save as Draft)
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Save Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={!!payTarget} onClose={() => setPayTarget(null)} title={`Record Local Payment (${payTarget?.refCode || ''})`} maxWidth="max-w-md">
        {payTarget && (
          <form onSubmit={submitPayment} className="space-y-4">
            {payError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{payError}</div>}
            <div className="text-xs text-[var(--text-secondary)]">
              Outstanding Balance: <strong className="tabular-nums">{formatCurrency(payTarget.balanceAmount)}</strong>
            </div>
            <Field label="Payment Amount (₹)" required>
              <input type="number" step="0.01" className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
            </Field>
            <Field label="Payment Date" required>
              <input type="date" className={inputCls} value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
            </Field>
            <Field label="Mode (Simulated)" required>
              <select className={inputCls} value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value as PaymentEntry['mode'] })}>
                <option value="Cash">Cash</option>
                <option value="UPI (Demo)">UPI (Demo)</option>
                <option value="Bank Transfer (Demo)">Bank Transfer (Demo)</option>
                <option value="Cheque (Demo)">Cheque (Demo)</option>
              </select>
            </Field>
            <Field label="Reference Note">
              <input className={inputCls} value={payForm.referenceNote} onChange={(e) => setPayForm({ ...payForm, referenceNote: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
              <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
              <Button type="submit">Post Receipt</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Demo Invoice Drawer */}
      <Drawer
        open={!!printBill}
        onClose={() => setPrintBill(null)}
        title={`Demo Invoice — ${printBill?.refCode || ''}`}
        subtitle="Synthetic document for commercial demonstration only"
      >
        {printBill && (
          <div className="space-y-4 text-xs print-sheet">
            <div className="flex items-start justify-between border-b border-[var(--border-color)] pb-3">
              <div>
                <div className="text-sm font-bold">{db.settings.companyName}</div>
                <div className="text-[var(--text-muted)]">{db.settings.registeredAddress}</div>
                <div className="text-[var(--text-muted)] mt-0.5">GSTIN: {db.settings.gstinDemo}</div>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="no-print">
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[var(--bg-subtle)]">
              <div><span className="text-[var(--text-muted)]">Invoice Ref:</span> <strong>{printBill.refCode}</strong></div>
              <div><span className="text-[var(--text-muted)]">Status:</span> <strong>{printBill.status}</strong></div>
              <div><span className="text-[var(--text-muted)]">Customer:</span> <strong>{db.customers.find((c) => c.id === printBill.customerId)?.name}</strong></div>
              <div><span className="text-[var(--text-muted)]">Issue / Due:</span> <strong>{formatDate(printBill.issueDate)} / {formatDate(printBill.dueDate)}</strong></div>
            </div>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)]">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[var(--border-color)]">
                  <td className="py-2">{db.products.find((p) => p.id === printBill.productId)?.name}</td>
                  <td className="py-2 text-right tabular-nums">{printBill.qty} {printBill.unit}</td>
                  <td className="py-2 text-right tabular-nums">{formatCurrency(printBill.rate)}</td>
                  <td className="py-2 text-right tabular-nums">{formatCurrency(printBill.qty * printBill.rate)}</td>
                </tr>
              </tbody>
            </table>
            <div className="space-y-1 text-right tabular-nums pt-2">
              <div>Discount: -{formatCurrency(printBill.discountAmount)}</div>
              <div>{printBill.taxLabel} ({printBill.taxRatePercent}%): {formatCurrency(printBill.taxAmount)}</div>
              <div>Delivery Fee: {formatCurrency(printBill.deliveryFee)}</div>
              <div className="text-sm font-bold pt-1 border-t border-[var(--border-color)]">
                Grand Total: {formatCurrency(printBill.grandTotal)}
              </div>
              <div className="text-emerald-600">Paid: {formatCurrency(printBill.paidAmount)}</div>
              <div className="font-semibold">Balance Due: {formatCurrency(printBill.balanceAmount)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-800 dark:text-amber-300">
              {db.settings.invoiceFooterNote}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
