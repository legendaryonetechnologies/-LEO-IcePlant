import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  LayoutGrid,
  List,
  Archive,
  Copy,
  Edit3,
  Eye,
  RotateCcw,
  Package,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { hasPermission } from '../domain/permissions';
import { filterByBranch, calcInventoryAvailable } from '../domain/calculations';
import { productSchema } from '../domain/validation';
import type { IceFormatLabel, ProductRecord, UnitType } from '../domain/types';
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
import { downloadCsv, formatCurrency, formatDateTime, formatNumber } from '../utils/format';

const ICE_FORMATS: IceFormatLabel[] = ['Block Ice', 'Tube Ice', 'Cube Ice', 'Crushed Ice', 'Flake Ice'];
const UNITS: UnitType[] = ['blocks', 'bags', 'kg', 'tons', 'crates'];

interface FormState {
  sku: string;
  name: string;
  iceFormat: IceFormatLabel;
  blockWeight: string;
  unit: UnitType;
  statedCapacity: string;
  pricePerUnit: string;
  branchId: string;
  active: boolean;
  notes: string;
}

export function ProductsPage() {
  const db = useIcePlantStore((s) => s.db);
  const saveProduct = useIcePlantStore((s) => s.saveProduct);
  const archiveProduct = useIcePlantStore((s) => s.archiveProduct);
  const duplicateProduct = useIcePlantStore((s) => s.duplicateProduct);

  const canCreate = hasPermission(db.activeRole, 'products', 'create');
  const canEdit = hasPermission(db.activeRole, 'products', 'edit');
  const canArchive = hasPermission(db.activeRole, 'products', 'archive');

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [selected, setSelected] = useState<ProductRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<FormState>({
    sku: '',
    name: '',
    iceFormat: 'Block Ice',
    blockWeight: '50',
    unit: 'blocks',
    statedCapacity: '300',
    pricePerUnit: '140',
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    active: true,
    notes: '',
  });

  const rows = useMemo(() => {
    const base = filterByBranch(db.products, db.activeBranchId, showArchived);
    return base.filter((p) => {
      if (!showArchived && p.archived) return false;
      if (formatFilter !== 'ALL' && p.iceFormat !== formatFilter) return false;
      const q = search.trim().toLowerCase();
      if (q && !`${p.refCode} ${p.sku} ${p.name} ${p.iceFormat}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.products, db.activeBranchId, showArchived, formatFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setErrors({});
    setForm({
      sku: '',
      name: '',
      iceFormat: 'Block Ice',
      blockWeight: '50',
      unit: 'blocks',
      statedCapacity: '300',
      pricePerUnit: '140',
      branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
      active: true,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProductRecord) => {
    setEditing(p);
    setErrors({});
    setForm({
      sku: p.sku,
      name: p.name,
      iceFormat: p.iceFormat,
      blockWeight: String(p.blockWeight),
      unit: p.unit,
      statedCapacity: String(p.statedCapacity),
      pricePerUnit: String(p.pricePerUnit),
      branchId: p.branchId,
      active: p.active,
      notes: p.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        const key = String(i.path[0] || 'form');
        nextErr[key] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    const res = saveProduct(parsed.data, editing?.id);
    if (!res.ok) {
      setErrors({ form: res.error || 'Could not save product.' });
      return;
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      'leo-iceplant-products.csv',
      ['Ref', 'SKU', 'Name', 'Format', 'Weight', 'Unit', 'Stated Capacity', 'Price', 'Branch', 'Active'],
      rows.map((p) => [
        p.refCode,
        p.sku,
        p.name,
        p.iceFormat,
        p.blockWeight,
        p.unit,
        p.statedCapacity,
        p.pricePerUnit,
        db.branches.find((b) => b.id === p.branchId)?.name || p.branchId,
        p.active ? 'Active' : 'Inactive',
      ])
    );
  };

  const getProductStock = (productId: string) =>
    db.inventory
      .filter((i) => i.productId === productId && !i.archived)
      .reduce((sum, i) => sum + calcInventoryAvailable(i), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products & Capacity Records"
        subtitle="Commercial ice SKUs, pack weights, units, and stated daily capacity records (no manufacturing recipes)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Add Product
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
                placeholder="Search ref, SKU, product name..."
                className={`${inputCls} pl-8 py-1.5 text-xs`}
              />
            </div>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Formats</option>
              {ICE_FORMATS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer px-2">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-[var(--border-color)]"
              />
              Show archived
            </label>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-color)] p-0.5 bg-[var(--bg-subtle)] self-start">
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${viewMode === 'table' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--bg-surface)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Catalog
            </button>
          </div>
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title="No product records found"
            description="Adjust your search or format filter, or add a new ice SKU record."
            action={canCreate ? <Button size="sm" onClick={openCreate}>Add First Product</Button> : undefined}
          />
        </Card>
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Ref / Product</th>
                  <th className="py-2.5 px-3 font-semibold">SKU</th>
                  <th className="py-2.5 px-3 font-semibold">Format</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Weight</th>
                  <th className="py-2.5 px-3 font-semibold">Unit</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Capacity</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Price</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Available</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--text-primary)]">{p.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{p.refCode}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{p.sku}</td>
                    <td className="py-2.5 px-3">{p.iceFormat}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{p.blockWeight} kg</td>
                    <td className="py-2.5 px-3">{p.unit}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(p.statedCapacity)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">
                      {formatCurrency(p.pricePerUnit, db.settings.currencySymbol)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(getProductStock(p.id))}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={p.archived ? 'Archived' : p.active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" title="View details" onClick={() => setSelected(p)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        {canEdit && !p.archived && (
                          <Button variant="ghost" size="icon" title="Edit" onClick={() => openEdit(p)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {canCreate && !p.archived && (
                          <Button variant="ghost" size="icon" title="Duplicate" onClick={() => duplicateProduct(p.id)}>
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {canArchive && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title={p.archived ? 'Restore' : 'Archive'}
                            onClick={() => archiveProduct(p.id, !p.archived)}
                          >
                            {p.archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((p) => {
            const avail = getProductStock(p.id);
            const branch = db.branches.find((b) => b.id === p.branchId)?.city || p.branchId;
            return (
              <Card key={p.id} className="p-4 flex flex-col justify-between gap-3 hover:border-[#0284C7] transition-colors">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">{p.sku} · {p.refCode}</span>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{p.name}</h3>
                    </div>
                    <StatusBadge status={p.archived ? 'Archived' : p.active ? 'Active' : 'Inactive'} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                    <div className="rounded-lg bg-[var(--bg-subtle)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Format / Weight</div>
                      <div className="font-medium">{p.iceFormat} · {p.blockWeight} kg</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-subtle)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Stated Capacity</div>
                      <div className="font-medium tabular-nums">{formatNumber(p.statedCapacity)} {p.unit}</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-subtle)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Unit Rate</div>
                      <div className="font-semibold tabular-nums">{formatCurrency(p.pricePerUnit, db.settings.currencySymbol)}</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-subtle)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Available Stock</div>
                      <div className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatNumber(avail)} {p.unit}</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)]">
                  <span className="text-[11px] text-[var(--text-muted)]">{branch}</span>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" onClick={() => setSelected(p)}>Details</Button>
                    {canEdit && !p.archived && (
                      <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Product (${editing.refCode})` : 'New Product & Capacity Record'}
        subtitle="Administrative commercial specification — no manufacturing parameters."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.form && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errors.form}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="SKU" required error={errors.sku}>
              <input className={inputCls} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="ICE-BLK-50" />
            </Field>
            <Field label="Ice Format Label" required error={errors.iceFormat}>
              <select className={inputCls} value={form.iceFormat} onChange={(e) => setForm({ ...form, iceFormat: e.target.value as IceFormatLabel })}>
                {ICE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Product Name" required error={errors.name}>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Standard Block Ice 50kg" />
            </Field>
            <Field label="Branch" required error={errors.branchId}>
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Block/Pack Weight (kg)" required error={errors.blockWeight}>
              <input type="number" step="0.1" className={inputCls} value={form.blockWeight} onChange={(e) => setForm({ ...form, blockWeight: e.target.value })} />
            </Field>
            <Field label="Unit" required error={errors.unit}>
              <select className={inputCls} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as UnitType })}>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </Field>
            <Field label="Stated Daily Capacity" required error={errors.statedCapacity}>
              <input type="number" step="1" className={inputCls} value={form.statedCapacity} onChange={(e) => setForm({ ...form, statedCapacity: e.target.value })} />
            </Field>
            <Field label={`Price per Unit (${db.settings.currencySymbol})`} required error={errors.pricePerUnit}>
              <input type="number" step="0.01" className={inputCls} value={form.pricePerUnit} onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes (Administrative)">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Active for scheduling and customer orders
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Product'}</Button>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.refCode} · ${selected.sku}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.archived ? 'Archived' : selected.active ? 'Active' : 'Inactive'} />
              <span className="text-[var(--text-muted)]">Updated {formatDateTime(selected.updatedAt)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-subtle)]">
              <div><div className="text-[var(--text-muted)]">Ice Format</div><div className="font-semibold">{selected.iceFormat}</div></div>
              <div><div className="text-[var(--text-muted)]">Pack Weight</div><div className="font-semibold">{selected.blockWeight} kg</div></div>
              <div><div className="text-[var(--text-muted)]">Stated Capacity</div><div className="font-semibold">{formatNumber(selected.statedCapacity)} {selected.unit}</div></div>
              <div><div className="text-[var(--text-muted)]">Rate / Unit</div><div className="font-semibold">{formatCurrency(selected.pricePerUnit, db.settings.currencySymbol)}</div></div>
            </div>
            <div>
              <h3 className="font-semibold text-[var(--text-primary)] mb-2">Linked Batches</h3>
              <div className="space-y-1.5">
                {db.meterLogs.filter((m) => m.productId === selected.id).map((m) => (
                  <div key={m.id} className="flex justify-between p-2 rounded-lg border border-[var(--border-color)]">
                    <span>{m.batchCode} ({m.date})</span>
                    <span className="tabular-nums font-medium">{m.recordedOutput} {m.unit} · {m.energyDeltaKwh} kWh</span>
                  </div>
                ))}
                {db.meterLogs.filter((m) => m.productId === selected.id).length === 0 && (
                  <div className="text-[var(--text-muted)]">No batch logs recorded yet.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
