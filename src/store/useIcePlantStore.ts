import { create } from 'zustand';
import type {
  AppSettings,
  AuditEntry,
  BatchMeterLog,
  BillingRecord,
  Branch,
  CommunicationDraft,
  Customer,
  DemoRoleId,
  IcePlantDatabase,
  ModuleKey,
  OrderRecord,
  PaymentEntry,
  ProductRecord,
  ReviewResult,
  ScheduleRecord,
  StockMovement,
  ToastMessage,
  Vehicle,
} from '../domain/types';
import {
  calcEnergyMetrics,
  calcInventoryAvailable,
  calcInvoiceTotals,
  findScheduleConflict,
  generateNextRef,
  round2,
} from '../domain/calculations';
import { hasPermission } from '../domain/permissions';
import { ROLES } from '../domain/permissions';
import { createSeedDatabase } from '../data/seed';
import { localRepository } from '../repository/localStorageAdapter';
import { todayIso } from '../utils/format';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialDb(): IcePlantDatabase {
  const existing = localRepository.load();
  if (existing) {
    return existing;
  }
  const seed = createSeedDatabase();
  localRepository.save(seed);
  return seed;
}

function applyThemeClass(theme: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

interface ActionResult {
  ok: boolean;
  error?: string;
  refCode?: string;
  id?: string;
}

interface IcePlantStore {
  db: IcePlantDatabase;
  toasts: ToastMessage[];
  assistantOpen: boolean;
  sidebarCollapsed: boolean;

  // UI controls
  setAssistantOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Context switchers
  setActiveBranch: (branchId: string) => void;
  setActiveRole: (role: DemoRoleId) => void;
  toggleTheme: () => void;

  // Settings & master data
  updateSettings: (patch: Partial<AppSettings>) => ActionResult;
  addBranch: (branch: Omit<Branch, 'id' | 'createdAt'>) => ActionResult;
  updateBranch: (id: string, patch: Partial<Branch>) => ActionResult;
  addCustomer: (customer: Omit<Customer, 'id'>) => ActionResult;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => ActionResult;

  // Module 01: Products
  saveProduct: (input: Omit<ProductRecord, 'id' | 'refCode' | 'createdAt' | 'updatedAt' | 'archived'>, existingId?: string) => ActionResult;
  archiveProduct: (id: string, archive: boolean) => ActionResult;
  duplicateProduct: (id: string) => ActionResult;

  // Module 02: Schedules
  saveSchedule: (input: Omit<ScheduleRecord, 'id' | 'refCode' | 'createdAt' | 'updatedAt' | 'archived'>, existingId?: string) => ActionResult;
  updateScheduleStatus: (id: string, status: ScheduleRecord['status'], note?: string) => ActionResult;
  archiveSchedule: (id: string, archive: boolean) => ActionResult;

  // Module 03: Batch & Meter Logs
  saveMeterLog: (
    input: Omit<BatchMeterLog, 'id' | 'refCode' | 'energyDeltaKwh' | 'energyPerUnitKwh' | 'createdAt' | 'updatedAt' | 'archived'>,
    existingId?: string
  ) => ActionResult;
  updateMeterStatus: (id: string, status: BatchMeterLog['status']) => ActionResult;
  archiveMeterLog: (id: string, archive: boolean) => ActionResult;

  // Module 04: Quality & Inventory
  saveInventoryReview: (
    input: {
      branchId: string;
      batchLogId: string;
      quantity: number;
      reviewResult: ReviewResult;
      acceptedQty: number;
      heldQty: number;
      wasteQty: number;
      location: string;
      date: string;
      expiryReviewDate: string;
      reviewerId: string;
      notes?: string;
    },
    existingId?: string
  ) => ActionResult;
  archiveInventory: (id: string, archive: boolean) => ActionResult;

  // Module 05: Orders & Dispatch
  createOrder: (input: Omit<OrderRecord, 'id' | 'refCode' | 'reservedQty' | 'actualDispatchQty' | 'dispatches' | 'status' | 'archived' | 'createdAt' | 'updatedAt'>) => ActionResult;
  reserveOrderStock: (orderId: string, inventoryId: string, quantity: number) => ActionResult;
  dispatchOrderStock: (orderId: string, quantity: number, vehicleId: string, notes?: string) => ActionResult;
  cancelOrder: (orderId: string, reason: string) => ActionResult;
  archiveOrder: (id: string, archive: boolean) => ActionResult;

  // Module 06: Billing
  createInvoice: (input: {
    branchId: string;
    orderId: string;
    issueDate: string;
    dueDate: string;
    qty: number;
    rate: number;
    discountAmount: number;
    taxRatePercent: number;
    taxLabel: string;
    deliveryFee: number;
    depositAmount: number;
    enteredUtilityCost: number;
    notes?: string;
    postImmediately?: boolean;
  }) => ActionResult;
  postInvoice: (id: string) => ActionResult;
  recordPayment: (id: string, payment: Omit<PaymentEntry, 'id' | 'receiptRef'>) => ActionResult;
  voidInvoice: (id: string, reason: string) => ActionResult;

  // Communications
  saveCommunication: (input: Omit<CommunicationDraft, 'id' | 'refCode' | 'createdAt' | 'updatedAt'>, existingId?: string) => ActionResult;
  markCommunicationSent: (id: string) => ActionResult;

  // Backup / Restore / Reset
  restoreFromJson: (jsonText: string) => ActionResult;
  resetDemoData: () => void;
}

const initialDb = loadInitialDb();
applyThemeClass(initialDb.settings.theme);

function makeAudit(
  db: IcePlantDatabase,
  module: ModuleKey,
  action: string,
  entityRef: string,
  summary: string,
  branchId?: string
): AuditEntry {
  const actor = ROLES[db.activeRole];
  return {
    id: uid('au'),
    timestamp: new Date().toISOString(),
    actorName: `${actor.label} (Demo)`,
    actorRole: db.activeRole,
    branchId: branchId || (db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId),
    module,
    action,
    entityRef,
    summary,
  };
}

export const useIcePlantStore = create<IcePlantStore>((set, get) => {
  const commit = (updater: (draft: IcePlantDatabase) => IcePlantDatabase) => {
    const next = updater(get().db);
    localRepository.save(next);
    set({ db: next });
  };

  const guard = (module: ModuleKey, action: Parameters<typeof hasPermission>[2]): ActionResult | null => {
    if (!hasPermission(get().db.activeRole, module, action)) {
      const msg = `Current demo role (${ROLES[get().db.activeRole].label}) does not have '${action}' permission for ${module}.`;
      get().pushToast({ title: 'Permission blocked (Demo RBAC)', description: msg, tone: 'warning' });
      return { ok: false, error: msg };
    }
    return null;
  };

  return {
    db: initialDb,
    toasts: [],
    assistantOpen: false,
    sidebarCollapsed: false,

    setAssistantOpen: (open) => set({ assistantOpen: open }),
    setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

    pushToast: (toast) => {
      const id = uid('tst');
      set((s) => ({ toasts: [...s.toasts.slice(-4), { ...toast, id }] }));
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 4200);
    },

    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    setActiveBranch: (branchId) => {
      commit((db) => ({ ...db, activeBranchId: branchId }));
    },

    setActiveRole: (role) => {
      commit((db) => ({
        ...db,
        activeRole: role,
        auditLog: [
          makeAudit({ ...db, activeRole: role }, 'settings', 'ROLE_SWITCHED', role, `Switched demo session to ${ROLES[role].label}.`),
          ...db.auditLog.slice(0, 149),
        ],
      }));
      get().pushToast({
        title: `Switched to ${ROLES[role].label}`,
        description: 'Demo roles — not secure authentication.',
        tone: 'info',
      });
    },

    toggleTheme: () => {
      const nextTheme = get().db.settings.theme === 'dark' ? 'light' : 'dark';
      applyThemeClass(nextTheme);
      commit((db) => ({
        ...db,
        settings: { ...db.settings, theme: nextTheme },
      }));
    },

    updateSettings: (patch) => {
      const blocked = guard('settings', 'edit');
      if (blocked) return blocked;
      if (patch.theme) applyThemeClass(patch.theme);
      commit((db) => ({
        ...db,
        settings: { ...db.settings, ...patch },
        auditLog: [makeAudit(db, 'settings', 'SETTINGS_UPDATED', 'SETTINGS', 'Updated local workspace settings.'), ...db.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Settings saved locally', tone: 'success' });
      return { ok: true };
    },

    addBranch: (branch) => {
      const blocked = guard('settings', 'configure');
      if (blocked) return blocked;
      const id = uid('br');
      commit((db) => ({
        ...db,
        branches: [...db.branches, { ...branch, id, createdAt: new Date().toISOString() }],
        auditLog: [makeAudit(db, 'settings', 'BRANCH_CREATED', branch.code, `Created branch ${branch.name}.`, id), ...db.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Branch added', description: branch.name, tone: 'success' });
      return { ok: true, id, refCode: branch.code };
    },

    updateBranch: (id, patch) => {
      const blocked = guard('settings', 'configure');
      if (blocked) return blocked;
      commit((db) => ({
        ...db,
        branches: db.branches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }));
      get().pushToast({ title: 'Branch updated', tone: 'success' });
      return { ok: true, id };
    },

    addCustomer: (customer) => {
      const blocked = guard('orders', 'create');
      if (blocked) return blocked;
      const id = uid('cu');
      commit((db) => ({
        ...db,
        customers: [...db.customers, { ...customer, id }],
      }));
      get().pushToast({ title: 'Customer added', description: customer.name, tone: 'success' });
      return { ok: true, id };
    },

    addVehicle: (vehicle) => {
      const blocked = guard('orders', 'create');
      if (blocked) return blocked;
      const id = uid('vh');
      commit((db) => ({
        ...db,
        vehicles: [...db.vehicles, { ...vehicle, id }],
      }));
      get().pushToast({ title: 'Vehicle added', description: vehicle.label, tone: 'success' });
      return { ok: true, id };
    },

    saveProduct: (input, existingId) => {
      const blocked = guard('products', existingId ? 'edit' : 'create');
      if (blocked) return blocked;
      const db = get().db;
      const duplicateSku = db.products.find(
        (p) => p.sku.toLowerCase() === input.sku.trim().toLowerCase() && p.id !== existingId && !p.archived
      );
      if (duplicateSku) {
        return { ok: false, error: `SKU "${input.sku}" already exists (${duplicateSku.refCode}).` };
      }
      const now = new Date().toISOString();
      if (existingId) {
        const existing = db.products.find((p) => p.id === existingId);
        if (!existing) return { ok: false, error: 'Product not found.' };
        commit((cur) => ({
          ...cur,
          products: cur.products.map((p) => (p.id === existingId ? { ...p, ...input, sku: input.sku.trim(), updatedAt: now } : p)),
          auditLog: [makeAudit(cur, 'products', 'UPDATED', existing.refCode, `Updated product ${input.name} (${input.sku}).`, input.branchId), ...cur.auditLog.slice(0, 149)],
        }));
        get().pushToast({ title: 'Product updated', description: `${existing.refCode} · ${input.sku}`, tone: 'success' });
        return { ok: true, id: existingId, refCode: existing.refCode };
      }

      const id = uid('pr');
      const refCode = generateNextRef(db.settings.numberPrefixes.product, db.products.map((p) => p.refCode));
      commit((cur) => ({
        ...cur,
        products: [{ ...input, id, refCode, sku: input.sku.trim(), archived: false, createdAt: now, updatedAt: now }, ...cur.products],
        auditLog: [makeAudit(cur, 'products', 'CREATED', refCode, `Created product ${input.name} (${input.sku}).`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Product created', description: `${refCode} · ${input.sku}`, tone: 'success' });
      return { ok: true, id, refCode };
    },

    archiveProduct: (id, archive) => {
      const blocked = guard('products', 'archive');
      if (blocked) return blocked;
      const db = get().db;
      const product = db.products.find((p) => p.id === id);
      if (!product) return { ok: false, error: 'Product not found.' };
      if (archive) {
        const hasOpenOrder = db.orders.some(
          (o) => o.productId === id && !o.archived && !['Dispatched', 'Cancelled'].includes(o.status)
        );
        if (hasOpenOrder) {
          const msg = 'Cannot archive product while active orders reference it.';
          get().pushToast({ title: 'Archive blocked', description: msg, tone: 'warning' });
          return { ok: false, error: msg };
        }
      }
      commit((cur) => ({
        ...cur,
        products: cur.products.map((p) => (p.id === id ? { ...p, archived: archive, updatedAt: new Date().toISOString() } : p)),
        auditLog: [makeAudit(cur, 'products', archive ? 'ARCHIVED' : 'RESTORED', product.refCode, `${archive ? 'Archived' : 'Restored'} product ${product.sku}.`, product.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: archive ? 'Product archived' : 'Product restored', description: product.refCode, tone: 'info' });
      return { ok: true };
    },

    duplicateProduct: (id) => {
      const p = get().db.products.find((item) => item.id === id);
      if (!p) return { ok: false, error: 'Product not found.' };
      return get().saveProduct({
        sku: `${p.sku}-COPY`,
        name: `${p.name} (Copy)`,
        iceFormat: p.iceFormat,
        blockWeight: p.blockWeight,
        unit: p.unit,
        statedCapacity: p.statedCapacity,
        pricePerUnit: p.pricePerUnit,
        branchId: p.branchId,
        active: p.active,
        notes: p.notes,
      });
    },

    saveSchedule: (input, existingId) => {
      const blocked = guard('schedules', existingId ? 'edit' : 'create');
      if (blocked) return blocked;
      const db = get().db;
      const product = db.products.find((p) => p.id === input.productId);
      if (product && input.targetQty > product.statedCapacity) {
        return {
          ok: false,
          error: `Target quantity (${input.targetQty}) exceeds product stated capacity (${product.statedCapacity} ${product.unit}).`,
        };
      }
      if (input.status !== 'Cancelled') {
        const conflict = findScheduleConflict(db.schedules, {
          id: existingId,
          branchId: input.branchId,
          planDate: input.planDate,
          shift: input.shift,
          productionLineId: input.productionLineId,
          operatorId: input.operatorId,
        });
        if (conflict.hasConflict) {
          return {
            ok: false,
            error: `Overlap conflict with ${conflict.conflictingRef}: ${conflict.reason}`,
          };
        }
      }

      const now = new Date().toISOString();
      if (existingId) {
        const existing = db.schedules.find((s) => s.id === existingId);
        if (!existing) return { ok: false, error: 'Schedule not found.' };
        commit((cur) => ({
          ...cur,
          schedules: cur.schedules.map((s) => (s.id === existingId ? { ...s, ...input, updatedAt: now } : s)),
          auditLog: [makeAudit(cur, 'schedules', 'UPDATED', existing.refCode, `Updated shift schedule ${existing.refCode}.`, input.branchId), ...cur.auditLog.slice(0, 149)],
        }));
        get().pushToast({ title: 'Schedule updated', description: existing.refCode, tone: 'success' });
        return { ok: true, id: existingId, refCode: existing.refCode };
      }

      const id = uid('sc');
      const refCode = generateNextRef(db.settings.numberPrefixes.schedule, db.schedules.map((s) => s.refCode));
      commit((cur) => ({
        ...cur,
        schedules: [{ ...input, id, refCode, archived: false, createdAt: now, updatedAt: now }, ...cur.schedules],
        auditLog: [makeAudit(cur, 'schedules', 'CREATED', refCode, `Scheduled ${input.targetQty} ${input.unit} on ${input.planDate} (${input.shift}).`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Schedule created', description: refCode, tone: 'success' });
      return { ok: true, id, refCode };
    },

    updateScheduleStatus: (id, status, note) => {
      const blocked = guard('schedules', status === 'Completed' || status === 'Planned' ? 'approve' : 'edit');
      if (blocked) return blocked;
      const existing = get().db.schedules.find((s) => s.id === id);
      if (!existing) return { ok: false, error: 'Schedule not found.' };
      commit((cur) => ({
        ...cur,
        schedules: cur.schedules.map((s) =>
          s.id === id ? { ...s, status, notes: note ?? s.notes, updatedAt: new Date().toISOString() } : s
        ),
        auditLog: [makeAudit(cur, 'schedules', `STATUS_${status.toUpperCase()}`, existing.refCode, `Changed schedule status to ${status}.`, existing.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: `Schedule marked ${status}`, description: existing.refCode, tone: 'success' });
      return { ok: true };
    },

    archiveSchedule: (id, archive) => {
      const blocked = guard('schedules', 'archive');
      if (blocked) return blocked;
      const existing = get().db.schedules.find((s) => s.id === id);
      if (!existing) return { ok: false, error: 'Schedule not found.' };
      commit((cur) => ({
        ...cur,
        schedules: cur.schedules.map((s) => (s.id === id ? { ...s, archived: archive, updatedAt: new Date().toISOString() } : s)),
      }));
      get().pushToast({ title: archive ? 'Schedule archived' : 'Schedule restored', description: existing.refCode, tone: 'info' });
      return { ok: true };
    },

    saveMeterLog: (input, existingId) => {
      const blocked = guard('meters', existingId ? 'edit' : 'create');
      if (blocked) return blocked;
      const metrics = calcEnergyMetrics(input.openingMeterKwh, input.closingMeterKwh, input.recordedOutput);
      if (!metrics.valid) return { ok: false, error: metrics.error };

      const db = get().db;
      const dupBatch = db.meterLogs.find(
        (m) => m.batchCode.toLowerCase() === input.batchCode.trim().toLowerCase() && m.id !== existingId && !m.archived
      );
      if (dupBatch) {
        return { ok: false, error: `Batch code "${input.batchCode}" already exists (${dupBatch.refCode}).` };
      }

      const now = new Date().toISOString();
      if (existingId) {
        const existing = db.meterLogs.find((m) => m.id === existingId);
        if (!existing) return { ok: false, error: 'Batch log not found.' };
        commit((cur) => ({
          ...cur,
          meterLogs: cur.meterLogs.map((m) =>
            m.id === existingId
              ? {
                  ...m,
                  ...input,
                  batchCode: input.batchCode.trim(),
                  energyDeltaKwh: metrics.energyDeltaKwh,
                  energyPerUnitKwh: metrics.energyPerUnitKwh,
                  updatedAt: now,
                }
              : m
          ),
          auditLog: [makeAudit(cur, 'meters', 'UPDATED', existing.refCode, `Updated meter log ${input.batchCode} (${metrics.energyDeltaKwh} kWh).`, input.branchId), ...cur.auditLog.slice(0, 149)],
        }));
        get().pushToast({ title: 'Batch meter log updated', description: `${metrics.energyDeltaKwh} kWh recorded`, tone: 'success' });
        return { ok: true, id: existingId, refCode: existing.refCode };
      }

      const id = uid('ml');
      const refCode = generateNextRef(db.settings.numberPrefixes.batch, db.meterLogs.map((m) => m.refCode));
      commit((cur) => ({
        ...cur,
        meterLogs: [
          {
            ...input,
            id,
            refCode,
            batchCode: input.batchCode.trim(),
            energyDeltaKwh: metrics.energyDeltaKwh,
            energyPerUnitKwh: metrics.energyPerUnitKwh,
            archived: false,
            createdAt: now,
            updatedAt: now,
          },
          ...cur.meterLogs,
        ],
        auditLog: [makeAudit(cur, 'meters', 'CREATED', refCode, `Logged batch ${input.batchCode}: ${input.recordedOutput} ${input.unit}, ${metrics.energyDeltaKwh} kWh.`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Batch & meter log saved', description: `${refCode} · ${metrics.energyDeltaKwh} kWh`, tone: 'success' });
      return { ok: true, id, refCode };
    },

    updateMeterStatus: (id, status) => {
      const blocked = guard('meters', 'review');
      if (blocked) return blocked;
      const existing = get().db.meterLogs.find((m) => m.id === id);
      if (!existing) return { ok: false, error: 'Meter log not found.' };
      commit((cur) => ({
        ...cur,
        meterLogs: cur.meterLogs.map((m) => (m.id === id ? { ...m, status, updatedAt: new Date().toISOString() } : m)),
        auditLog: [makeAudit(cur, 'meters', `STATUS_${status.toUpperCase()}`, existing.refCode, `Marked meter log ${existing.batchCode} as ${status}.`, existing.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: `Meter log marked ${status}`, description: existing.refCode, tone: 'success' });
      return { ok: true };
    },

    archiveMeterLog: (id, archive) => {
      const blocked = guard('meters', 'archive');
      if (blocked) return blocked;
      const existing = get().db.meterLogs.find((m) => m.id === id);
      if (!existing) return { ok: false, error: 'Meter log not found.' };
      commit((cur) => ({
        ...cur,
        meterLogs: cur.meterLogs.map((m) => (m.id === id ? { ...m, archived: archive, updatedAt: new Date().toISOString() } : m)),
      }));
      get().pushToast({ title: archive ? 'Meter log archived' : 'Meter log restored', description: existing.refCode, tone: 'info' });
      return { ok: true };
    },

    saveInventoryReview: (input, existingId) => {
      const blocked = guard('inventory', existingId ? 'review' : 'create');
      if (blocked) return blocked;
      const db = get().db;
      const batchLog = db.meterLogs.find((m) => m.id === input.batchLogId);
      if (!batchLog) return { ok: false, error: 'Linked batch log not found.' };

      if (input.reviewResult !== 'Pending') {
        const sum = round2(input.acceptedQty + input.heldQty + input.wasteQty);
        if (Math.abs(sum - input.quantity) > 0.01) {
          return {
            ok: false,
            error: `Reconciliation error: Accepted (${input.acceptedQty}) + Held (${input.heldQty}) + Waste (${input.wasteQty}) = ${sum}, must equal ${input.quantity}.`,
          };
        }
      }

      const now = new Date().toISOString();
      const reviewer = db.staff.find((s) => s.id === input.reviewerId);
      const movements: StockMovement[] = [];

      if (existingId) {
        const existing = db.inventory.find((i) => i.id === existingId);
        if (!existing) return { ok: false, error: 'Inventory record not found.' };
        if (input.acceptedQty < existing.reservedQty + existing.dispatchedQty) {
          return {
            ok: false,
            error: `Accepted qty cannot be lower than already reserved (${existing.reservedQty}) + dispatched (${existing.dispatchedQty}).`,
          };
        }
        const deltaAccepted = round2(input.acceptedQty - existing.acceptedQty);
        if (Math.abs(deltaAccepted) > 0.001) {
          movements.push({
            id: uid('sm'),
            refCode: `MOV-${String(db.stockMovements.length + 1).padStart(3, '0')}`,
            branchId: input.branchId,
            productId: batchLog.productId,
            inventoryId: existingId,
            batchCode: batchLog.batchCode,
            type: deltaAccepted > 0 ? 'PRODUCTION_ACCEPTED' : 'ADJUSTMENT',
            quantityDelta: deltaAccepted,
            unit: batchLog.unit,
            date: input.date,
            actor: reviewer?.name || 'Reviewer (Demo)',
            note: `Review updated to ${input.reviewResult} (${existing.refCode})`,
            createdAt: now,
          });
        }
        commit((cur) => ({
          ...cur,
          inventory: cur.inventory.map((i) =>
            i.id === existingId
              ? { ...i, ...input, batchCode: batchLog.batchCode, productId: batchLog.productId, unit: batchLog.unit, updatedAt: now }
              : i
          ),
          stockMovements: [...movements, ...cur.stockMovements],
          auditLog: [makeAudit(cur, 'inventory', 'REVIEW_UPDATED', existing.refCode, `Reviewed ${batchLog.batchCode}: ${input.reviewResult} (Acc: ${input.acceptedQty}, Held: ${input.heldQty}, Waste: ${input.wasteQty}).`, input.branchId), ...cur.auditLog.slice(0, 149)],
        }));
        get().pushToast({ title: 'Inventory review updated', description: `${existing.refCode} · ${input.reviewResult}`, tone: 'success' });
        return { ok: true, id: existingId, refCode: existing.refCode };
      }

      const id = uid('iv');
      const refCode = generateNextRef(db.settings.numberPrefixes.inventory, db.inventory.map((i) => i.refCode));
      if (input.acceptedQty > 0) {
        movements.push({
          id: uid('sm'),
          refCode: `MOV-${String(db.stockMovements.length + 1).padStart(3, '0')}`,
          branchId: input.branchId,
          productId: batchLog.productId,
          inventoryId: id,
          batchCode: batchLog.batchCode,
          type: 'PRODUCTION_ACCEPTED',
          quantityDelta: input.acceptedQty,
          unit: batchLog.unit,
          date: input.date,
          actor: reviewer?.name || 'Reviewer (Demo)',
          note: `Accepted into ${input.location}`,
          createdAt: now,
        });
      }
      if (input.heldQty > 0) {
        movements.push({
          id: uid('sm'),
          refCode: `MOV-${String(db.stockMovements.length + movements.length + 1).padStart(3, '0')}`,
          branchId: input.branchId,
          productId: batchLog.productId,
          inventoryId: id,
          batchCode: batchLog.batchCode,
          type: 'HOLD',
          quantityDelta: input.heldQty,
          unit: batchLog.unit,
          date: input.date,
          actor: reviewer?.name || 'Reviewer (Demo)',
          note: `Held at ${input.location}`,
          createdAt: now,
        });
      }

      commit((cur) => ({
        ...cur,
        inventory: [
          {
            id,
            refCode,
            batchLogId: input.batchLogId,
            batchCode: batchLog.batchCode,
            productId: batchLog.productId,
            branchId: input.branchId,
            quantity: input.quantity,
            unit: batchLog.unit,
            reviewResult: input.reviewResult,
            acceptedQty: input.acceptedQty,
            heldQty: input.heldQty,
            wasteQty: input.wasteQty,
            dispatchedQty: 0,
            reservedQty: 0,
            location: input.location,
            date: input.date,
            expiryReviewDate: input.expiryReviewDate,
            reviewerId: input.reviewerId,
            notes: input.notes,
            archived: false,
            createdAt: now,
            updatedAt: now,
          },
          ...cur.inventory,
        ],
        stockMovements: [...movements, ...cur.stockMovements],
        auditLog: [makeAudit(cur, 'inventory', 'REVIEW_CREATED', refCode, `Logged stock review for ${batchLog.batchCode}: ${input.reviewResult}.`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Stock review recorded', description: `${refCode} · ${input.reviewResult}`, tone: 'success' });
      return { ok: true, id, refCode };
    },

    archiveInventory: (id, archive) => {
      const blocked = guard('inventory', 'archive');
      if (blocked) return blocked;
      const existing = get().db.inventory.find((i) => i.id === id);
      if (!existing) return { ok: false, error: 'Record not found.' };
      if (archive && existing.reservedQty > 0) {
        return { ok: false, error: 'Cannot archive stock lot with active reservations.' };
      }
      commit((cur) => ({
        ...cur,
        inventory: cur.inventory.map((i) => (i.id === id ? { ...i, archived: archive, updatedAt: new Date().toISOString() } : i)),
      }));
      get().pushToast({ title: archive ? 'Inventory lot archived' : 'Inventory lot restored', description: existing.refCode, tone: 'info' });
      return { ok: true };
    },

    createOrder: (input) => {
      const blocked = guard('orders', 'create');
      if (blocked) return blocked;
      const db = get().db;
      const id = uid('or');
      const refCode = generateNextRef(db.settings.numberPrefixes.order, db.orders.map((o) => o.refCode));
      const now = new Date().toISOString();
      commit((cur) => ({
        ...cur,
        orders: [
          {
            ...input,
            id,
            refCode,
            reservedQty: 0,
            actualDispatchQty: 0,
            dispatches: [],
            status: 'Confirmed',
            archived: false,
            createdAt: now,
            updatedAt: now,
          },
          ...cur.orders,
        ],
        auditLog: [makeAudit(cur, 'orders', 'ORDER_CREATED', refCode, `Created order ${refCode} for ${input.requestedQty} ${input.unit}.`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Order created', description: refCode, tone: 'success' });
      return { ok: true, id, refCode };
    },

    reserveOrderStock: (orderId, inventoryId, quantity) => {
      const blocked = guard('orders', 'approve');
      if (blocked) return blocked;
      const db = get().db;
      const order = db.orders.find((o) => o.id === orderId);
      const inv = db.inventory.find((i) => i.id === inventoryId);
      if (!order || !inv) return { ok: false, error: 'Order or inventory lot not found.' };
      if (inv.productId !== order.productId) {
        return { ok: false, error: 'Selected inventory lot does not match the ordered product.' };
      }
      if (inv.reviewResult === 'Held' || inv.reviewResult === 'Rejected' || inv.reviewResult === 'Pending') {
        return { ok: false, error: `Cannot reserve from ${inv.reviewResult} lot. Only accepted stock can be allocated.` };
      }
      const available = calcInventoryAvailable(inv);
      const remainingNeed = round2(order.requestedQty - order.actualDispatchQty - order.reservedQty);
      if (quantity <= 0) return { ok: false, error: 'Reservation quantity must be positive.' };
      if (quantity > available) {
        return { ok: false, error: `Insufficient available stock in ${inv.batchCode}. Available: ${available} ${inv.unit}.` };
      }
      if (quantity > remainingNeed) {
        return { ok: false, error: `Cannot reserve more than remaining unallocated order quantity (${remainingNeed} ${order.unit}).` };
      }

      const now = new Date().toISOString();
      const movement: StockMovement = {
        id: uid('sm'),
        refCode: `MOV-${String(db.stockMovements.length + 1).padStart(3, '0')}`,
        branchId: order.branchId,
        productId: order.productId,
        inventoryId: inv.id,
        batchCode: inv.batchCode,
        orderId: order.id,
        type: 'RESERVE',
        quantityDelta: -quantity,
        unit: order.unit,
        date: todayIso(),
        actor: ROLES[db.activeRole].label,
        note: `Reserved for ${order.refCode}`,
        createdAt: now,
      };
      commit((cur) => ({
        ...cur,
        inventory: cur.inventory.map((i) =>
          i.id === inv.id ? { ...i, reservedQty: round2(i.reservedQty + quantity), updatedAt: now } : i
        ),
        orders: cur.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                reservedQty: round2(o.reservedQty + quantity),
                reservedInventoryId: inv.id,
                status: o.actualDispatchQty > 0 ? 'Partially Dispatched' : 'Reserved',
                updatedAt: now,
              }
            : o
        ),
        stockMovements: [movement, ...cur.stockMovements],
        auditLog: [makeAudit(cur, 'orders', 'STOCK_RESERVED', order.refCode, `Reserved ${quantity} ${order.unit} from ${inv.batchCode}.`, order.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Stock reserved', description: `${quantity} ${order.unit} allocated from ${inv.batchCode}`, tone: 'success' });
      return { ok: true };
    },

    dispatchOrderStock: (orderId, quantity, vehicleId, notes) => {
      const blocked = guard('orders', 'approve');
      if (blocked) return blocked;
      const db = get().db;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      if (!order.reservedInventoryId || order.reservedQty <= 0) {
        return { ok: false, error: 'Reserve accepted stock before dispatching this order.' };
      }
      if (quantity <= 0 || quantity > order.reservedQty) {
        return { ok: false, error: `Dispatch quantity must be between 1 and reserved qty (${order.reservedQty} ${order.unit}).` };
      }
      const inv = db.inventory.find((i) => i.id === order.reservedInventoryId);
      if (!inv) return { ok: false, error: 'Reserved inventory lot not found.' };

      const now = new Date().toISOString();
      const dispatchRef = `DSP-${String(order.dispatches.length + 1).padStart(2, '0')}-${order.refCode.slice(-3)}`;
      const newReserved = round2(order.reservedQty - quantity);
      const newDispatched = round2(order.actualDispatchQty + quantity);
      const newStatus: OrderRecord['status'] =
        newDispatched >= order.requestedQty ? 'Dispatched' : 'Partially Dispatched';

      const movement: StockMovement = {
        id: uid('sm'),
        refCode: `MOV-${String(db.stockMovements.length + 1).padStart(3, '0')}`,
        branchId: order.branchId,
        productId: order.productId,
        inventoryId: inv.id,
        batchCode: inv.batchCode,
        orderId: order.id,
        type: 'DISPATCH',
        quantityDelta: -quantity,
        unit: order.unit,
        date: todayIso(),
        actor: ROLES[db.activeRole].label,
        note: `Dispatched ${dispatchRef} for ${order.refCode}`,
        createdAt: now,
      };

      commit((cur) => ({
        ...cur,
        inventory: cur.inventory.map((i) =>
          i.id === inv.id
            ? {
                ...i,
                reservedQty: Math.max(0, round2(i.reservedQty - quantity)),
                dispatchedQty: round2(i.dispatchedQty + quantity),
                updatedAt: now,
              }
            : i
        ),
        orders: cur.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                reservedQty: newReserved,
                actualDispatchQty: newDispatched,
                assignedVehicleId: vehicleId || o.assignedVehicleId,
                status: newStatus,
                dispatches: [
                  ...o.dispatches,
                  {
                    id: uid('dp'),
                    dispatchRef,
                    date: todayIso(),
                    quantity,
                    vehicleId,
                    inventoryId: inv.id,
                    batchCode: inv.batchCode,
                    notes,
                  },
                ],
                updatedAt: now,
              }
            : o
        ),
        stockMovements: [movement, ...cur.stockMovements],
        auditLog: [makeAudit(cur, 'orders', 'DISPATCHED', order.refCode, `Dispatched ${quantity} ${order.unit} (${dispatchRef}).`, order.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: `Order ${newStatus}`, description: `${dispatchRef} · ${quantity} ${order.unit}`, tone: 'success' });
      return { ok: true, refCode: dispatchRef };
    },

    cancelOrder: (orderId, reason) => {
      const blocked = guard('orders', 'edit');
      if (blocked) return blocked;
      const db = get().db;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      if (order.status === 'Dispatched') return { ok: false, error: 'Fully dispatched orders cannot be cancelled.' };

      const now = new Date().toISOString();
      const releaseQty = order.reservedQty;
      const movements: StockMovement[] = [];
      if (releaseQty > 0 && order.reservedInventoryId) {
        const inv = db.inventory.find((i) => i.id === order.reservedInventoryId);
        movements.push({
          id: uid('sm'),
          refCode: `MOV-${String(db.stockMovements.length + 1).padStart(3, '0')}`,
          branchId: order.branchId,
          productId: order.productId,
          inventoryId: order.reservedInventoryId,
          batchCode: inv?.batchCode || 'UNKNOWN',
          orderId: order.id,
          type: 'RELEASE_RESERVE',
          quantityDelta: releaseQty,
          unit: order.unit,
          date: todayIso(),
          actor: ROLES[db.activeRole].label,
          note: `Released reservation on cancellation of ${order.refCode}`,
          createdAt: now,
        });
      }

      commit((cur) => ({
        ...cur,
        inventory: releaseQty > 0 && order.reservedInventoryId
          ? cur.inventory.map((i) =>
              i.id === order.reservedInventoryId
                ? { ...i, reservedQty: Math.max(0, round2(i.reservedQty - releaseQty)), updatedAt: now }
                : i
            )
          : cur.inventory,
        orders: cur.orders.map((o) =>
          o.id === order.id
            ? { ...o, reservedQty: 0, status: 'Cancelled', cancellationReason: reason, updatedAt: now }
            : o
        ),
        stockMovements: [...movements, ...cur.stockMovements],
        auditLog: [makeAudit(cur, 'orders', 'CANCELLED', order.refCode, `Cancelled order ${order.refCode}: ${reason}.`, order.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Order cancelled', description: releaseQty > 0 ? `Released ${releaseQty} ${order.unit} back to stock` : order.refCode, tone: 'info' });
      return { ok: true };
    },

    archiveOrder: (id, archive) => {
      const blocked = guard('orders', 'archive');
      if (blocked) return blocked;
      const order = get().db.orders.find((o) => o.id === id);
      if (!order) return { ok: false, error: 'Order not found.' };
      commit((cur) => ({
        ...cur,
        orders: cur.orders.map((o) => (o.id === id ? { ...o, archived: archive, updatedAt: new Date().toISOString() } : o)),
      }));
      get().pushToast({ title: archive ? 'Order archived' : 'Order restored', description: order.refCode, tone: 'info' });
      return { ok: true };
    },

    createInvoice: (input) => {
      const blocked = guard('billing', 'create');
      if (blocked) return blocked;
      const db = get().db;
      const order = db.orders.find((o) => o.id === input.orderId);
      if (!order) return { ok: false, error: 'Linked order not found.' };
      const existingActive = db.billings.find((b) => b.orderId === order.id && b.status !== 'Voided' && !b.archived);
      if (existingActive) {
        return { ok: false, error: `Order ${order.refCode} already has active invoice ${existingActive.refCode}. Void it first to re-invoice.` };
      }

      const totals = calcInvoiceTotals({
        qty: input.qty,
        rate: input.rate,
        discountAmount: input.discountAmount,
        taxRatePercent: input.taxRatePercent,
        deliveryFee: input.deliveryFee,
        paidAmount: 0,
      });
      const id = uid('bi');
      const refCode = generateNextRef(db.settings.numberPrefixes.invoice, db.billings.map((b) => b.refCode));
      const now = new Date().toISOString();
      const status: BillingRecord['status'] = input.postImmediately ? 'Posted' : 'Draft';

      commit((cur) => ({
        ...cur,
        billings: [
          {
            id,
            refCode,
            branchId: input.branchId,
            orderId: order.id,
            customerId: order.customerId,
            productId: order.productId,
            issueDate: input.issueDate,
            dueDate: input.dueDate,
            qty: input.qty,
            unit: order.unit,
            rate: input.rate,
            discountAmount: input.discountAmount,
            taxRatePercent: input.taxRatePercent,
            taxLabel: input.taxLabel,
            taxAmount: totals.taxAmount,
            deliveryFee: input.deliveryFee,
            depositAmount: input.depositAmount,
            enteredUtilityCost: input.enteredUtilityCost,
            subtotal: totals.subtotal,
            grandTotal: totals.grandTotal,
            paidAmount: 0,
            balanceAmount: totals.grandTotal,
            receiptRef: status === 'Draft' ? 'DRAFT' : 'PENDING',
            payments: [],
            status,
            notes: input.notes,
            archived: false,
            createdAt: now,
            updatedAt: now,
          },
          ...cur.billings,
        ],
        auditLog: [makeAudit(cur, 'billing', 'INVOICE_CREATED', refCode, `Created ${status} invoice ${refCode} for ₹${totals.grandTotal}.`, input.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Invoice created', description: `${refCode} (${status})`, tone: 'success' });
      return { ok: true, id, refCode };
    },

    postInvoice: (id) => {
      const blocked = guard('billing', 'approve');
      if (blocked) return blocked;
      const bill = get().db.billings.find((b) => b.id === id);
      if (!bill) return { ok: false, error: 'Invoice not found.' };
      if (bill.status !== 'Draft') return { ok: false, error: 'Only draft invoices can be posted.' };
      commit((cur) => ({
        ...cur,
        billings: cur.billings.map((b) =>
          b.id === id ? { ...b, status: 'Posted', receiptRef: 'PENDING', updatedAt: new Date().toISOString() } : b
        ),
        auditLog: [makeAudit(cur, 'billing', 'INVOICE_POSTED', bill.refCode, `Posted invoice ${bill.refCode}.`, bill.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Invoice posted', description: bill.refCode, tone: 'success' });
      return { ok: true };
    },

    recordPayment: (id, payment) => {
      const blocked = guard('billing', 'approve');
      if (blocked) return blocked;
      const bill = get().db.billings.find((b) => b.id === id);
      if (!bill) return { ok: false, error: 'Invoice not found.' };
      if (bill.status === 'Voided') return { ok: false, error: 'Cannot record payment on a voided invoice.' };
      if (payment.amount <= 0) return { ok: false, error: 'Payment amount must be positive.' };
      if (payment.amount > bill.balanceAmount + 0.01) {
        return { ok: false, error: `Payment (${payment.amount}) exceeds outstanding balance (${bill.balanceAmount}).` };
      }

      const receiptRef = `RCP-${new Date().getFullYear()}-${String(get().db.billings.reduce((s, b) => s + b.payments.length, 0) + 1).padStart(3, '0')}`;
      const newPaid = round2(bill.paidAmount + payment.amount);
      const newBalance = Math.max(0, round2(bill.grandTotal - newPaid));
      const newStatus: BillingRecord['status'] = newBalance <= 0.01 ? 'Paid' : 'Partially Paid';
      const now = new Date().toISOString();

      commit((cur) => ({
        ...cur,
        billings: cur.billings.map((b) =>
          b.id === id
            ? {
                ...b,
                paidAmount: newPaid,
                balanceAmount: newBalance,
                receiptRef,
                status: newStatus,
                payments: [...b.payments, { ...payment, id: uid('py'), receiptRef }],
                updatedAt: now,
              }
            : b
        ),
        auditLog: [makeAudit(cur, 'billing', 'PAYMENT_RECORDED', bill.refCode, `Recorded demo payment ₹${payment.amount} (${receiptRef}).`, bill.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: `Payment recorded (${newStatus})`, description: receiptRef, tone: 'success' });
      return { ok: true, refCode: receiptRef };
    },

    voidInvoice: (id, reason) => {
      const blocked = guard('billing', 'archive');
      if (blocked) return blocked;
      const bill = get().db.billings.find((b) => b.id === id);
      if (!bill) return { ok: false, error: 'Invoice not found.' };
      if (bill.status === 'Voided') return { ok: false, error: 'Invoice is already voided.' };
      commit((cur) => ({
        ...cur,
        billings: cur.billings.map((b) =>
          b.id === id ? { ...b, status: 'Voided', voidReason: reason, updatedAt: new Date().toISOString() } : b
        ),
        auditLog: [makeAudit(cur, 'billing', 'INVOICE_VOIDED', bill.refCode, `Voided invoice ${bill.refCode}: ${reason}.`, bill.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Invoice voided', description: bill.refCode, tone: 'info' });
      return { ok: true };
    },

    saveCommunication: (input, existingId) => {
      const blocked = guard('communications', existingId ? 'edit' : 'create');
      if (blocked) return blocked;
      const now = new Date().toISOString();
      if (existingId) {
        commit((cur) => ({
          ...cur,
          communications: cur.communications.map((c) => (c.id === existingId ? { ...c, ...input, updatedAt: now } : c)),
        }));
        get().pushToast({ title: 'Draft updated', tone: 'success' });
        return { ok: true, id: existingId };
      }
      const id = uid('cm');
      const refCode = generateNextRef('MSG', get().db.communications.map((c) => c.refCode));
      commit((cur) => ({
        ...cur,
        communications: [{ ...input, id, refCode, createdAt: now, updatedAt: now }, ...cur.communications],
      }));
      get().pushToast({ title: 'Draft saved locally', description: `${refCode} (Demo only)`, tone: 'success' });
      return { ok: true, id, refCode };
    },

    markCommunicationSent: (id) => {
      const blocked = guard('communications', 'create');
      if (blocked) return blocked;
      const draft = get().db.communications.find((c) => c.id === id);
      if (!draft) return { ok: false, error: 'Draft not found.' };
      commit((cur) => ({
        ...cur,
        communications: cur.communications.map((c) =>
          c.id === id ? { ...c, status: 'Simulated Sent', updatedAt: new Date().toISOString() } : c
        ),
        auditLog: [makeAudit(cur, 'communications', 'SIMULATED_SEND', draft.refCode, `Marked demo message to ${draft.recipientAlias} as Simulated Sent (no external delivery).`, draft.branchId), ...cur.auditLog.slice(0, 149)],
      }));
      get().pushToast({ title: 'Marked Simulated Sent', description: 'Local record only — no external message sent.', tone: 'info' });
      return { ok: true };
    },

    restoreFromJson: (jsonText) => {
      const blocked = guard('settings', 'configure');
      if (blocked) return blocked;
      const check = localRepository.validateBackup(jsonText);
      if (!check.valid || !check.data) {
        get().pushToast({ title: 'Restore failed safely', description: check.error, tone: 'error' });
        return { ok: false, error: check.error };
      }
      const restored = check.data;
      applyThemeClass(restored.settings.theme || 'light');
      localRepository.save(restored);
      set({ db: restored });
      get().pushToast({ title: 'Backup restored', description: 'All relationships validated.', tone: 'success' });
      return { ok: true };
    },

    resetDemoData: () => {
      const seed = createSeedDatabase();
      applyThemeClass(seed.settings.theme);
      localRepository.save(seed);
      set({ db: seed });
      get().pushToast({ title: 'Demo data reset', description: 'Restored initial synthetic dataset.', tone: 'info' });
    },
  };
});
