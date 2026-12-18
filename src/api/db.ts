import { createSeedDb, type DbState } from './seed';

export type { DbState };

const DB_KEY = 'block_pages_db_v1';
const ERROR_FLAG_KEY = 'block_pages_sim_error';

export function readDb(): DbState {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as DbState;
  } catch {
    // Fall back to fresh seed when storage is corrupted
  }
  const seed = createSeedDb();
  writeDb(seed);
  return seed;
}

export function writeDb(db: DbState): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function resetDb(): DbState {
  const seed = createSeedDb();
  writeDb(seed);
  return seed;
}

export function getSimulateErrorRate(): number {
  const raw = localStorage.getItem(ERROR_FLAG_KEY);
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) && parsed >= 0 ? Math.min(1, parsed) : 0;
}

export function setSimulateErrorRate(rate: number): void {
  localStorage.setItem(ERROR_FLAG_KEY, String(Math.max(0, Math.min(1, rate))));
}

export function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
