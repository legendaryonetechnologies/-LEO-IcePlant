import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Truck,
  PackageCheck,
  Printer,
  XCircle,
  Download,
  MessageSquare,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { calcInventoryAvailable, filterByBranch } from '../domain/calculations';
import { orderSchema } from '../domain/validation';
import type { OrderRecord, UnitType } from '../domain/types';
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
import { downloadCsv, formatCurrency, formatDate, formatNumber, todayIso } from '../utils/format';

export function OrdersPage() {
  const db = useIcePlantStore((s) => s.db);
  const createOrder = useIcePlantStore((s) => s.createOrder);
  const reserveOrderStock = useIcePlantStore((s) => s.reserveOrderStock);
  const dispatchOrderStock = useIcePlantStore((s) => s.dispatchOrderStock);
  const cancelOrder = useIcePlantStore((s) => s.cancelOrder);
  const saveCommunication = useIcePlantStore((s) => s.saveCommunication);

  const canCreate = hasPermission(db.activeRole, 'orders', 'create');
  const canApprove = hasPermission(db.activeRole, 'orders', 'approve');
  const today = todayIso();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [reserveTarget, setReserveTarget] = useState<OrderRecord | null>(null);
  const [dispatchTarget, setDispatchTarget] = useState<OrderRecord | null>(null);
  const [manifestOrder, setManifestOrder] = useState<OrderRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    customerId: db.customers[0]?.id || '',
    productId: db.products[0]?.id || '',
    requestedQty: '50',
    unit: 'blocks' as UnitType,
    unitRateSnapshot: '140',
    deliveryDate: todayIso(),
    deliveryTime: '10:00 AM',
    assignedVehicleId: '',
    notes: '',
  });

  const [reserveInvId, setReserveInvId] = useState('');
  const [reserveQty, setReserveQty] = useState('');
  const [dispatchQty, setDispatchQty] = useState('');
  const [dispatchVehicleId, setDispatchVehicleId] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [actionError, setActionError] = useState('');

  const rows = useMemo(() => {
    return filterByBranch(db.orders, db.activeBranchId)
      .filter((o) => {
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        const cust = db.customers.find((c) => c.id === o.customerId)?.name || '';
        const prod = db.products.find((p) => p.id === o.productId)?.name || '';
        const q = search.trim().toLowerCase();
        if (q && !`${o.refCode} ${cust} ${prod} ${o.status}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate));
  }, [db, statusFilter, search]);

  const openCreate = () => {
    const branchId = db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId;
    const prod = db.products.find((p) => p.branchId === branchId && !p.archived) || db.products[0];
    const cust = db.customers.find((c) => c.branchId === branchId) || db.customers[0];
    setErrors({});
    setForm({
      branchId,
      customerId: cust?.id || '',
      productId: prod?.id || '',
      requestedQty: '50',
      unit: prod?.unit || 'blocks',
      unitRateSnapshot: String(prod?.pricePerUnit || 100),
      deliveryDate: todayIso(),
      deliveryTime: '10:00 AM',
      assignedVehicleId: '',
      notes: '',
    });
    setCreateOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = orderSchema.safeParse({
      ...form,
      assignedVehicleId: form.assignedVehicleId || undefined,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = createOrder(parsed.data);
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not create order.' });
      return;
    }
    setCreateOpen(false);
  };

  const openReserve = (order: OrderRecord) => {
    const lots = db.inventory.filter(
      (i) =>
        !i.archived &&
        i.productId === order.productId &&
        ['Accepted', 'Partial'].includes(i.reviewResult) &&
        calcInventoryAvailable(i) > 0
    );
    const remaining = order.requestedQty - order.actualDispatchQty - order.reservedQty;
    setReserveInvId(lots[0]?.id || '');
    setReserveQty(String(Math.max(0, remaining)));
    setActionError('');
    setReserveTarget(order);
  };

  const submitReserve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reserveTarget) return;
    const res = reserveOrderStock(reserveTarget.id, reserveInvId, Number(reserveQty));
    if (!res.ok) {
      setActionError(res.error || 'Reservation failed.');
      return;
    }
    setReserveTarget(null);
  };

  const openDispatch = (order: OrderRecord) => {
    const veh = db.vehicles.find((v) => v.branchId === order.branchId) || db.vehicles[0];
    setDispatchQty(String(order.reservedQty));
    setDispatchVehicleId(order.assignedVehicleId || veh?.id || '');
    setDispatchNotes('');
    setActionError('');
    setDispatchTarget(order);
  };

  const submitDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchTarget) return;
    const res = dispatchOrderStock(dispatchTarget.id, Number(dispatchQty), dispatchVehicleId, dispatchNotes);
    if (!res.ok) {
      setActionError(res.error || 'Dispatch failed.');
      return;
    }
    setDispatchTarget(null);
  };

  const draftWhatsAppNotice = (order: OrderRecord) => {
    const cust = db.customers.find((c) => c.id === order.customerId);
    const prod = db.products.find((p) => p.id === order.productId);
    const msg = db.settings.whatsappTemplateOrder
      .replace('{ref}', order.refCode)
      .replace('{customer}', cust?.name || 'Customer')
      .replace('{qty}', String(order.requestedQty))
      .replace('{unit}', order.unit)
      .replace('{product}', prod?.name || 'Ice')
      .replace('{date}', order.deliveryDate)
      .replace('{time}', order.deliveryTime);

    saveCommunication({
      branchId: order.branchId,
      eventType: 'Order Reserved',
      recipientAlias: `${cust?.name || 'Customer'} (${cust?.contactAlias || 'Alias'})`,
      channel: 'WhatsApp Demo',
      linkedRef: order.refCode,
      message: msg,
      status: 'Draft',
    });
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-orders.csv',
      ['Ref', 'Customer', 'Product', 'Requested', 'Reserved', 'Dispatched', 'Unit', 'Delivery Date', 'Time', 'Status'],
      rows.map((o) => [
        o.refCode,
        db.customers.find((c) => c.id === o.customerId)?.name || o.customerId,
        db.products.find((p) => p.id === o.productId)?.name || o.productId,
        o.requestedQty,
        o.reservedQty,
        o.actualDispatchQty,
        o.unit,
        o.deliveryDate,
        o.deliveryTime,
        o.status,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders & Dispatch"
        subtitle="Allocate accepted cold stock, handle partial dispatches, cancellations, and local printable manifests."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> New Order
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
              placeholder="Search order ref, customer, product..."
              className={`${inputCls} pl-8 py-1.5 text-xs`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            {['Confirmed', 'Reserved', 'Partially Dispatched', 'Dispatched', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Truck className="w-5 h-5" />} title="No orders found" description="Create a customer order to begin stock allocation and dispatch." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Order / Customer</th>
                  <th className="py-2.5 px-3 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Req / Res / Disp</th>
                  <th className="py-2.5 px-3 font-semibold">Delivery Slot</th>
                  <th className="py-2.5 px-3 font-semibold">Vehicle</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((o) => {
                  const cust = db.customers.find((c) => c.id === o.customerId)?.name || o.customerId;
                  const prod = db.products.find((p) => p.id === o.productId)?.sku || o.productId;
                  const veh = db.vehicles.find((v) => v.id === o.assignedVehicleId)?.label || '—';
                  const isOverdue = !['Dispatched', 'Cancelled'].includes(o.status) && o.deliveryDate < today;
                  const remainingToReserve = o.requestedQty - o.actualDispatchQty - o.reservedQty;
                  return (
                    <tr key={o.id} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[var(--text-primary)]">{o.refCode}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{cust}</div>
                      </td>
                      <td className="py-2.5 px-3">{prod}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span className="font-semibold">{formatNumber(o.requestedQty)}</span> /{' '}
                        <span className="text-sky-600">{formatNumber(o.reservedQty)}</span> /{' '}
                        <span className="text-emerald-600">{formatNumber(o.actualDispatchQty)}</span> {o.unit}
                      </td>
                      <td className="py-2.5 px-3">
                        <div>{formatDate(o.deliveryDate)} · {o.deliveryTime}</div>
                        {isOverdue && <span className="text-[10px] font-semibold text-rose-600">OVERDUE</span>}
                      </td>
                      <td className="py-2.5 px-3">{veh}</td>
                      <td className="py-2.5 px-3"><StatusBadge status={isOverdue ? 'Overdue' : o.status} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canApprove && remainingToReserve > 0 && o.status !== 'Cancelled' && (
                            <Button variant="secondary" size="sm" onClick={() => openReserve(o)}>Reserve</Button>
                          )}
                          {canApprove && o.reservedQty > 0 && o.status !== 'Cancelled' && (
                            <Button size="sm" onClick={() => openDispatch(o)}>
                              <PackageCheck className="w-3.5 h-3.5" /> Dispatch
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" title="Local Manifest" onClick={() => setManifestOrder(o)}>
                            <Printer className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Create WhatsApp Demo Draft" onClick={() => draftWhatsAppNotice(o)}>
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                          </Button>
                          {canApprove && !['Dispatched', 'Cancelled'].includes(o.status) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Cancel order"
                              onClick={() => cancelOrder(o.id, 'Cancelled from dispatch queue')}
                            >
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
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

      {/* Create Order Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Customer Order">
        <form onSubmit={handleCreate} className="space-y-4">
          {errors.form && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{errors.form}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Branch" required>
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Customer" required>
              <select className={inputCls} value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                {db.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.city})</option>)}
              </select>
            </Field>
            <Field label="Product" required>
              <select
                className={inputCls}
                value={form.productId}
                onChange={(e) => {
                  const p = db.products.find((i) => i.id === e.target.value);
                  setForm({
                    ...form,
                    productId: e.target.value,
                    unit: p?.unit || form.unit,
                    unitRateSnapshot: String(p?.pricePerUnit || 0),
                  });
                }}
              >
                {db.products.filter((p) => !p.archived && p.active).map((p) => (
                  <option key={p.id} value={p.id}>{p.sku} — {p.name} ({formatCurrency(p.pricePerUnit)})</option>
                ))}
              </select>
            </Field>
            <Field label={`Requested Quantity (${form.unit})`} required error={errors.requestedQty}>
              <input type="number" className={inputCls} value={form.requestedQty} onChange={(e) => setForm({ ...form, requestedQty: e.target.value })} />
            </Field>
            <Field label="Delivery Date" required>
              <input type="date" className={inputCls} value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} />
            </Field>
            <Field label="Delivery Time Slot" required>
              <input className={inputCls} value={form.deliveryTime} onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })} placeholder="10:00 AM" />
            </Field>
            <Field label="Rate Snapshot (₹)">
              <input type="number" step="0.01" className={inputCls} value={form.unitRateSnapshot} onChange={(e) => setForm({ ...form, unitRateSnapshot: e.target.value })} />
            </Field>
            <Field label="Preferred Vehicle">
              <select className={inputCls} value={form.assignedVehicleId} onChange={(e) => setForm({ ...form, assignedVehicleId: e.target.value })}>
                <option value="">Assign later</option>
                {db.vehicles.map((v) => <option key={v.id} value={v.id}>{v.label} ({v.plateDemo})</option>)}
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Order</Button>
          </div>
        </form>
      </Modal>

      {/* Reserve Modal */}
      <Modal
        open={!!reserveTarget}
        onClose={() => setReserveTarget(null)}
        title={`Reserve Accepted Stock (${reserveTarget?.refCode || ''})`}
        maxWidth="max-w-lg"
      >
        {reserveTarget && (
          <form onSubmit={submitReserve} className="space-y-4">
            {actionError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{actionError}</div>}
            <Field label="Accepted Inventory Lot" required>
              <select className={inputCls} value={reserveInvId} onChange={(e) => setReserveInvId(e.target.value)}>
                <option value="">Select accepted lot...</option>
                {db.inventory
                  .filter(
                    (i) =>
                      !i.archived &&
                      i.productId === reserveTarget.productId &&
                      ['Accepted', 'Partial'].includes(i.reviewResult) &&
                      calcInventoryAvailable(i) > 0
                  )
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.batchCode} ({i.location}) — Available: {calcInventoryAvailable(i)} {i.unit}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label={`Reserve Quantity (${reserveTarget.unit})`} required>
              <input type="number" className={inputCls} value={reserveQty} onChange={(e) => setReserveQty(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
              <Button type="button" variant="outline" onClick={() => setReserveTarget(null)}>Cancel</Button>
              <Button type="submit">Confirm Reservation</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Dispatch Modal */}
      <Modal
        open={!!dispatchTarget}
        onClose={() => setDispatchTarget(null)}
        title={`Record Dispatch (${dispatchTarget?.refCode || ''})`}
        subtitle="Supports partial or full dispatch against reserved quantity."
        maxWidth="max-w-lg"
      >
        {dispatchTarget && (
          <form onSubmit={submitDispatch} className="space-y-4">
            {actionError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{actionError}</div>}
            <Field label={`Dispatch Quantity (max ${dispatchTarget.reservedQty} ${dispatchTarget.unit})`} required>
              <input type="number" className={inputCls} value={dispatchQty} onChange={(e) => setDispatchQty(e.target.value)} />
            </Field>
            <Field label="Assigned Vehicle" required>
              <select className={inputCls} value={dispatchVehicleId} onChange={(e) => setDispatchVehicleId(e.target.value)}>
                {db.vehicles.map((v) => <option key={v.id} value={v.id}>{v.label} — {v.driverAlias} ({v.plateDemo})</option>)}
              </select>
            </Field>
            <Field label="Dispatch / Gate Note">
              <input className={inputCls} value={dispatchNotes} onChange={(e) => setDispatchNotes(e.target.value)} placeholder="Local manifest verified" />
            </Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
              <Button type="button" variant="outline" onClick={() => setDispatchTarget(null)}>Cancel</Button>
              <Button type="submit">Post Dispatch</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Local Manifest Drawer */}
      <Drawer
        open={!!manifestOrder}
        onClose={() => setManifestOrder(null)}
        title={`Local Dispatch Manifest — ${manifestOrder?.refCode || ''}`}
        subtitle="Synthetic demo document — printable view"
      >
        {manifestOrder && (
          <div className="space-y-4 text-xs print-sheet">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <div>
                <div className="font-bold text-sm">{db.settings.companyName}</div>
                <div className="text-[var(--text-muted)]">{db.settings.registeredAddress}</div>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="no-print">
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-subtle)]">
              <div><span className="text-[var(--text-muted)]">Order:</span> <strong>{manifestOrder.refCode}</strong></div>
              <div><span className="text-[var(--text-muted)]">Status:</span> <strong>{manifestOrder.status}</strong></div>
              <div><span className="text-[var(--text-muted)]">Customer:</span> <strong>{db.customers.find((c) => c.id === manifestOrder.customerId)?.name}</strong></div>
              <div><span className="text-[var(--text-muted)]">Delivery:</span> <strong>{formatDate(manifestOrder.deliveryDate)} {manifestOrder.deliveryTime}</strong></div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Dispatch Entries</h3>
              {manifestOrder.dispatches.length === 0 ? (
                <div className="text-[var(--text-muted)]">No dispatches posted yet.</div>
              ) : (
                <div className="space-y-2">
                  {manifestOrder.dispatches.map((d) => (
                    <div key={d.id} className="p-2.5 rounded-lg border border-[var(--border-color)] flex justify-between">
                      <div>
                        <div className="font-semibold">{d.dispatchRef} · {d.batchCode}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{formatDate(d.date)} · {db.vehicles.find((v) => v.id === d.vehicleId)?.label || d.vehicleId}</div>
                      </div>
                      <div className="font-semibold tabular-nums">{d.quantity} {manifestOrder.unit}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] pt-4 border-t border-[var(--border-color)]">
              DEMO DOCUMENT — Local manifest generated by LEO IcePlant (Powered by Legendary One).
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
