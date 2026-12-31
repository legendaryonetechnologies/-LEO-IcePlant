import type {
  BatchMeterLog,
  BillingRecord,
  IcePlantDatabase,
  OrderRecord,
  QualityInventoryRecord,
  ScheduleRecord,
} from './types';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calcEnergyMetrics(
  openingMeterKwh: number,
  closingMeterKwh: number,
  recordedOutput: number
): { energyDeltaKwh: number; energyPerUnitKwh: number | null; valid: boolean; error?: string } {
  if (!Number.isFinite(openingMeterKwh) || !Number.isFinite(closingMeterKwh)) {
    return { energyDeltaKwh: 0, energyPerUnitKwh: null, valid: false, error: 'Meter readings must be numeric.' };
  }
  if (closingMeterKwh < openingMeterKwh) {
    return {
      energyDeltaKwh: 0,
      energyPerUnitKwh: null,
      valid: false,
      error: 'Closing meter reading cannot be less than opening reading.',
    };
  }
  const delta = round2(closingMeterKwh - openingMeterKwh);
  const energyPerUnitKwh = recordedOutput > 0 ? round2(delta / recordedOutput) : null;
  return { energyDeltaKwh: delta, energyPerUnitKwh, valid: true };
}

export function calcInventoryAvailable(record: QualityInventoryRecord): number {
  return Math.max(0, round2(record.acceptedQty - record.reservedQty - record.dispatchedQty));
}

export function calcInventoryReconciliation(
  quantity: number,
  acceptedQty: number,
  heldQty: number,
  wasteQty: number
): { totalAccounted: number; variance: number; balanced: boolean } {
  const totalAccounted = round2(acceptedQty + heldQty + wasteQty);
  const variance = round2(quantity - totalAccounted);
  return { totalAccounted, variance, balanced: Math.abs(variance) < 0.001 };
}

export function calcInvoiceTotals(input: {
  qty: number;
  rate: number;
  discountAmount?: number;
  taxRatePercent?: number;
  deliveryFee?: number;
  paidAmount?: number;
}): {
  lineTotal: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  balanceAmount: number;
} {
  const qty = Math.max(0, input.qty || 0);
  const rate = Math.max(0, input.rate || 0);
  const discount = Math.max(0, input.discountAmount || 0);
  const taxRate = Math.max(0, input.taxRatePercent || 0);
  const deliveryFee = Math.max(0, input.deliveryFee || 0);
  const paid = Math.max(0, input.paidAmount || 0);

  const lineTotal = round2(qty * rate);
  const subtotal = round2(Math.max(0, lineTotal - discount));
  const taxAmount = round2((subtotal * taxRate) / 100);
  const grandTotal = round2(subtotal + taxAmount + deliveryFee);
  const balanceAmount = round2(Math.max(0, grandTotal - paid));
  return { lineTotal, subtotal, taxAmount, grandTotal, balanceAmount };
}

export function findScheduleConflict(
  schedules: ScheduleRecord[],
  candidate: {
    id?: string;
    branchId: string;
    planDate: string;
    shift: string;
    productionLineId: string;
    operatorId: string;
  }
): { hasConflict: boolean; reason?: string; conflictingRef?: string } {
  for (const s of schedules) {
    if (s.archived || s.status === 'Cancelled') continue;
    if (candidate.id && s.id === candidate.id) continue;
    if (s.branchId !== candidate.branchId) continue;
    if (s.planDate !== candidate.planDate || s.shift !== candidate.shift) continue;

    if (s.productionLineId === candidate.productionLineId) {
      return {
        hasConflict: true,
        reason: `Production line is already assigned on ${candidate.planDate} (${candidate.shift})`,
        conflictingRef: s.refCode,
      };
    }
    if (s.operatorId === candidate.operatorId) {
      return {
        hasConflict: true,
        reason: `Operator is already scheduled on ${candidate.planDate} (${candidate.shift})`,
        conflictingRef: s.refCode,
      };
    }
  }
  return { hasConflict: false };
}

export interface DashboardMetrics {
  recordedIceOutput: number;
  ordersDueCount: number;
  overdueOrdersCount: number;
  availableColdStock: number;
  heldStock: number;
  enteredElectricityKwh: number;
  avgEnergyPerUnit: number | null;
  wastageQty: number;
  revenuePosted: number;
  outstandingAmount: number;
  utilityCostTotal: number;
  costPerUnit: number | null;
  pendingReviewCount: number;
  meterExceptionCount: number;
}

export function filterByBranch<T extends { branchId: string; archived?: boolean }>(
  items: T[],
  branchId: string,
  includeArchived = false
): T[] {
  return items.filter((item) => {
    if (!includeArchived && item.archived) return false;
    if (branchId !== 'ALL' && item.branchId !== branchId) return false;
    return true;
  });
}

export function computeDashboardMetrics(
  db: IcePlantDatabase,
  branchId: string,
  todayStr: string
): DashboardMetrics {
  const meterLogs = filterByBranch<BatchMeterLog>(db.meterLogs, branchId);
  const inventory = filterByBranch<QualityInventoryRecord>(db.inventory, branchId);
  const orders = filterByBranch<OrderRecord>(db.orders, branchId);
  const billings = filterByBranch<BillingRecord>(db.billings, branchId);

  const recordedIceOutput = round2(
    meterLogs.reduce((sum, l) => sum + l.recordedOutput, 0)
  );
  const enteredElectricityKwh = round2(
    meterLogs.reduce((sum, l) => sum + l.energyDeltaKwh, 0)
  );
  const avgEnergyPerUnit =
    recordedIceOutput > 0 ? round2(enteredElectricityKwh / recordedIceOutput) : null;

  const availableColdStock = round2(
    inventory.reduce((sum, inv) => sum + calcInventoryAvailable(inv), 0)
  );
  const heldStock = round2(inventory.reduce((sum, inv) => sum + inv.heldQty, 0));
  const wastageQty = round2(
    inventory.reduce((sum, inv) => sum + inv.wasteQty, 0) +
      meterLogs.reduce((sum, l) => sum + l.lossQty, 0)
  );
  const pendingReviewCount = inventory.filter((inv) => inv.reviewResult === 'Pending').length;
  const meterExceptionCount = meterLogs.filter((l) => l.status === 'Exception').length;

  const openOrders = orders.filter(
    (o) => !['Dispatched', 'Cancelled', 'Archived'].includes(o.status)
  );
  const ordersDueCount = openOrders.length;
  const overdueOrdersCount = openOrders.filter((o) => o.deliveryDate < todayStr).length;

  const activeBills = billings.filter((b) => b.status !== 'Voided');
  const revenuePosted = round2(
    activeBills
      .filter((b) => b.status !== 'Draft')
      .reduce((sum, b) => sum + b.grandTotal, 0)
  );
  const outstandingAmount = round2(
    activeBills
      .filter((b) => b.status !== 'Draft')
      .reduce((sum, b) => sum + b.balanceAmount, 0)
  );
  const utilityCostTotal = round2(
    activeBills.reduce((sum, b) => sum + b.enteredUtilityCost, 0)
  );
  const billedQty = activeBills.reduce((sum, b) => sum + b.qty, 0);
  const costPerUnit = billedQty > 0 ? round2(utilityCostTotal / billedQty) : null;

  return {
    recordedIceOutput,
    ordersDueCount,
    overdueOrdersCount,
    availableColdStock,
    heldStock,
    enteredElectricityKwh,
    avgEnergyPerUnit,
    wastageQty,
    revenuePosted,
    outstandingAmount,
    utilityCostTotal,
    costPerUnit,
    pendingReviewCount,
    meterExceptionCount,
  };
}

export function generateNextRef(prefix: string, existingRefs: string[], year = new Date().getFullYear()): string {
  const matcher = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let maxNum = 0;
  for (const ref of existingRefs) {
    const m = ref.match(matcher);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}
