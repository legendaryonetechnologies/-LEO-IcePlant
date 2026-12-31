import { describe, expect, it } from 'vitest';
import {
  calcEnergyMetrics,
  calcInventoryAvailable,
  calcInventoryReconciliation,
  calcInvoiceTotals,
  computeDashboardMetrics,
  findScheduleConflict,
} from '../domain/calculations';
import { canAccessModule, hasPermission } from '../domain/permissions';
import { LocalStorageAdapter } from '../repository/localStorageAdapter';
import { createSeedDatabase } from '../data/seed';

describe('LEO IcePlant domain calculations', () => {
  it('computes electricity meter delta and kWh per unit correctly', () => {
    const res = calcEnergyMetrics(42100, 42640, 180);
    expect(res.valid).toBe(true);
    expect(res.energyDeltaKwh).toBe(540);
    expect(res.energyPerUnitKwh).toBe(3);
  });

  it('rejects closing meter reading less than opening reading', () => {
    const res = calcEnergyMetrics(500, 450, 100);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('Closing meter');
  });

  it('validates quality & inventory reconciliation', () => {
    expect(calcInventoryReconciliation(180, 174, 2, 4).balanced).toBe(true);
    const bad = calcInventoryReconciliation(180, 170, 2, 4);
    expect(bad.balanced).toBe(false);
    expect(bad.variance).toBe(4);
  });

  it('computes available stock excluding reserved and dispatched quantities', () => {
    const db = createSeedDatabase();
    const lot = db.inventory[0]; // 174 accepted, 40 reserved, 80 dispatched
    expect(calcInventoryAvailable(lot)).toBe(54);
  });

  it('computes invoice totals with discount, tax, delivery fee, and balance', () => {
    const t = calcInvoiceTotals({
      qty: 100,
      rate: 100,
      discountAmount: 500,
      taxRatePercent: 5,
      deliveryFee: 250,
      paidAmount: 4000,
    });
    expect(t.subtotal).toBe(9500);
    expect(t.taxAmount).toBe(475);
    expect(t.grandTotal).toBe(10225);
    expect(t.balanceAmount).toBe(6225);
  });

  it('detects overlapping schedule assignment on same line or operator', () => {
    const db = createSeedDatabase();
    const existing = db.schedules[0];
    const conflict = findScheduleConflict(db.schedules, {
      branchId: existing.branchId,
      planDate: existing.planDate,
      shift: existing.shift,
      productionLineId: existing.productionLineId,
      operatorId: 'st-99',
    });
    expect(conflict.hasConflict).toBe(true);
    expect(conflict.conflictingRef).toBe(existing.refCode);
  });

  it('computes dashboard metrics from coherent seed fixtures', () => {
    const db = createSeedDatabase();
    const m = computeDashboardMetrics(db, 'ALL', new Date().toISOString().slice(0, 10));
    expect(m.recordedIceOutput).toBeGreaterThan(0);
    expect(m.enteredElectricityKwh).toBeGreaterThan(0);
    expect(m.revenuePosted).toBeGreaterThan(0);
    expect(m.meterExceptionCount).toBe(1);
    expect(m.overdueOrdersCount).toBeGreaterThanOrEqual(1);
  });
});

describe('LEO IcePlant permissions & backup validation', () => {
  it('enforces demo role permissions matrix', () => {
    expect(hasPermission('super_admin', 'settings', 'configure')).toBe(true);
    expect(canAccessModule('stock_clerk', 'billing')).toBe(false);
    expect(canAccessModule('shift_supervisor', 'meters')).toBe(true);
    expect(hasPermission('employee', 'orders', 'create')).toBe(false);
  });

  it('validates good JSON backups and rejects corrupted backups safely', () => {
    const adapter = new LocalStorageAdapter();
    const db = createSeedDatabase();
    const goodJson = adapter.exportJson(db);
    expect(adapter.validateBackup(goodJson).valid).toBe(true);

    const badJson = adapter.validateBackup('{"broken": true}');
    expect(badJson.valid).toBe(false);

    const brokenRef = structuredClone(db);
    brokenRef.billings[0].orderId = 'non-existent-order';
    expect(adapter.validateBackup(JSON.stringify(brokenRef)).valid).toBe(false);
  });
});
