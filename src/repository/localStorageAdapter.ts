import type { IcePlantDatabase } from '../domain/types';
import { backupEnvelopeSchema } from '../domain/validation';
import type { IcePlantRepository } from './interface';

const STORAGE_KEY = 'leo_iceplant_db_v1';

export const SCHEMA_VERSION = 1;

export class LocalStorageAdapter implements IcePlantRepository {
  readonly adapterName = 'LocalStorageAdapter (Browser Demo Persistence)';

  load(): IcePlantDatabase | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as IcePlantDatabase;
      if (!parsed || typeof parsed !== 'object' || !parsed.schemaVersion) return null;
      if (!Array.isArray(parsed.branches) || !Array.isArray(parsed.products)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  save(db: IcePlantDatabase): void {
    try {
      const payload: IcePlantDatabase = {
        ...db,
        schemaVersion: SCHEMA_VERSION,
        lastSavedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error('Failed to persist LEO IcePlant state:', err);
    }
  }

  clear(): void {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  exportJson(db: IcePlantDatabase): string {
    return JSON.stringify(
      {
        ...db,
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        product: 'LEO IcePlant',
        vendor: 'Legendary One',
      },
      null,
      2
    );
  }

  validateBackup(jsonText: string): { valid: boolean; data?: IcePlantDatabase; error?: string } {
    try {
      const parsed: unknown = JSON.parse(jsonText);
      const result = backupEnvelopeSchema.safeParse(parsed);
      if (!result.success) {
        const first = result.error.issues[0];
        return {
          valid: false,
          error: `Backup schema invalid: ${first?.path.join('.')} — ${first?.message}`,
        };
      }

      const db = parsed as IcePlantDatabase;

      // Relationship integrity checks
      const branchIds = new Set(db.branches.map((b) => b.id));
      const productIds = new Set(db.products.map((p) => p.id));
      const customerIds = new Set((db.customers || []).map((c) => c.id));
      const batchLogIds = new Set(db.meterLogs.map((m) => m.id));
      const orderIds = new Set(db.orders.map((o) => o.id));

      for (const p of db.products) {
        if (!branchIds.has(p.branchId)) {
          return { valid: false, error: `Product ${p.sku} references missing branch ${p.branchId}` };
        }
      }
      for (const inv of db.inventory) {
        if (!productIds.has(inv.productId)) {
          return { valid: false, error: `Inventory ${inv.id} references missing product ${inv.productId}` };
        }
        if (!batchLogIds.has(inv.batchLogId)) {
          return { valid: false, error: `Inventory ${inv.id} references missing batch log ${inv.batchLogId}` };
        }
      }
      for (const o of db.orders) {
        if (!productIds.has(o.productId)) {
          return { valid: false, error: `Order ${o.id} references missing product ${o.productId}` };
        }
        if (customerIds.size > 0 && !customerIds.has(o.customerId)) {
          return { valid: false, error: `Order ${o.id} references missing customer ${o.customerId}` };
        }
      }
      for (const b of db.billings) {
        if (!orderIds.has(b.orderId)) {
          return { valid: false, error: `Billing ${b.id} references missing order ${b.orderId}` };
        }
      }

      return { valid: true, data: db };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Could not parse backup JSON.',
      };
    }
  }
}

export const localRepository = new LocalStorageAdapter();
