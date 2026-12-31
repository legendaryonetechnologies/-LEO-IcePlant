import type { IcePlantDatabase } from '../domain/types';

/**
 * Central Repository Interface for LEO IcePlant.
 *
 * The current demo ships with `localStorageAdapter`, persisting everything in the browser.
 * To connect a production REST/GraphQL/SQL backend later, implement this interface
 * with an HTTP client adapter without rewriting UI pages or domain logic.
 *
 * NOTE: This frontend demo does NOT implement production authentication, encryption,
 * or live backend sync.
 */
export interface IcePlantRepository {
  readonly adapterName: string;
  load(): IcePlantDatabase | null;
  save(db: IcePlantDatabase): void;
  clear(): void;
  exportJson(db: IcePlantDatabase): string;
  validateBackup(jsonText: string): { valid: boolean; data?: IcePlantDatabase; error?: string };
}
