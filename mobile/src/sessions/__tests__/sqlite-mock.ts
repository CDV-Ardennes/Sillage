/// <reference types="node" />
/**
 * Fakes of `expo-sqlite` and `expo-sqlite/kv-store` for tests. The database is a real SQLite, the one of Node.js, so
 * the tests run the SQL of the app. Usage:
 *
 *   jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
 *   jest.mock('expo-sqlite/kv-store', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore);
 */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

/** The file on the phone: it stays when the app is launched again. */
let file = new DatabaseSync(':memory:');
let failing: string | null = null;
const keyValues = new Map<string, string>();

function check(source: string): void {
  if (failing !== null && source.includes(failing)) {
    throw new Error('disk full');
  }
}

const connection = {
  execSync(source: string): void {
    check(source);
    file.exec(source);
  },
  runSync(source: string, params: SQLInputValue[] = []) {
    check(source);
    return file.prepare(source).run(...params);
  },
  getFirstSync(source: string, params: SQLInputValue[] = []) {
    check(source);
    return file.prepare(source).get(...params) ?? null;
  },
  getAllSync(source: string, params: SQLInputValue[] = []) {
    check(source);
    return file.prepare(source).all(...params);
  },
  withTransactionSync(task: () => void): void {
    file.exec('BEGIN');
    try {
      task();
      file.exec('COMMIT');
    } catch (error) {
      file.exec('ROLLBACK');
      throw error;
    }
  },
  closeSync(): void {},
};

export const mockSqlite = { openDatabaseSync: () => connection };

export const mockKeyValueStore = {
  __esModule: true,
  default: {
    getItemSync: (key: string) => keyValues.get(key) ?? null,
    setItemSync: (key: string, value: string) => void keyValues.set(key, value),
    removeItemSync: (key: string) => keyValues.delete(key),
  },
};

/** A new phone. The modules of the app must be loaded again after it: they keep their connection. */
export function resetSqlite(): void {
  file = new DatabaseSync(':memory:');
  failing = null;
  keyValues.clear();
}

/** The statements that contain `text` fail, until null. */
export function failSqlite(text: string | null): void {
  failing = text;
}

/** Reads the database without the app. */
export function query(source: string): Record<string, unknown>[] {
  return file
    .prepare(source)
    .all()
    .map((row) => ({ ...row }));
}

/** Changes the database without the app. */
export function execute(source: string): void {
  file.exec(source);
}

/** Null deletes it. */
export function setKeyValue(key: string, value: string | null): void {
  if (value === null) {
    keyValues.delete(key);
  } else {
    keyValues.set(key, value);
  }
}
