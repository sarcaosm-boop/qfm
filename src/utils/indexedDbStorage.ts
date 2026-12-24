// ============================================================================
// ASYNCHRONOUS INDEXEDDB STORAGE ENGINE & LEGACY LOCALSTORAGE MIGRATOR
// Database: QuantumPitchDB | ObjectStore: saves
// File: src/utils/indexedDbStorage.ts
// ============================================================================

export const QUANTUM_PITCH_DB_NAME = 'QuantumPitchDB';
export const QUANTUM_PITCH_DB_VERSION = 1;
export const QUANTUM_PITCH_SAVES_STORE = 'saves';

export const LEGACY_CAREER_STORAGE_KEYS = [
  'qfm_save_v1',
  'qfm_career_save',
  'quantum_football_manager_save',
  'football_manager_offline_save',
] as const;

const LEGACY_DYNASTY_SLOT_ALIASES: Record<string, string> = {
  qfm_dynasty_career_primary_v1: 'qfm_autosave_v1',
  qfm_dynasty_slot_1_v1: 'qfm_manual_slot_1',
  qfm_dynasty_slot_2_v1: 'qfm_manual_slot_2',
  qfm_dynasty_slot_3_v1: 'qfm_manual_slot_3',
};

const OBSOLETE_LOCALSTORAGE_KEYS = new Set<string>([
  'qfm_dynasty_career_backup_v1',
  'qfm_dynasty_career_primary_v1',
  'qfm_dynasty_slot_1_v1',
  'qfm_dynasty_slot_2_v1',
  'qfm_dynasty_slot_3_v1',
]);

const MIGRATABLE_KEY_PREFIXES = ['qfm_', 'ecfm_'];

// In-memory mirror hydrated asynchronously from IndexedDB
const memoryMirror = new Map<string, unknown>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
let readyPromise: Promise<{
  migratedKeys: string[];
  hasLegacyPending: boolean;
}> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

export function isIndexedDbAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.indexedDB !== 'undefined' &&
    window.indexedDB !== null
  );
}

function isMigratableLocalStorageKey(key: string): boolean {
  if (OBSOLETE_LOCALSTORAGE_KEYS.has(key)) return true;
  if (
    (LEGACY_CAREER_STORAGE_KEYS as readonly string[]).includes(key)
  ) {
    return true;
  }
  return MIGRATABLE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function cloneSafeForCache<T>(value: T): T {
  return value;
}

export function idbGetCached<T>(key: string, fallback: T): T {
  if (memoryMirror.has(key)) {
    return cloneSafeForCache(memoryMirror.get(key) as T);
  }
  return fallback;
}

export function idbHasCached(key: string): boolean {
  return memoryMirror.has(key);
}

export function idbSetCached(key: string, value: unknown): void {
  memoryMirror.set(key, value);
}

export function idbRemoveCached(key: string): void {
  memoryMirror.delete(key);
}

export function openQuantumPitchDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(
        QUANTUM_PITCH_DB_NAME,
        QUANTUM_PITCH_DB_VERSION
      );

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(QUANTUM_PITCH_SAVES_STORE)) {
          db.createObjectStore(QUANTUM_PITCH_SAVES_STORE);
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function enqueueDbTask<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function rawIdbReadAll(): Promise<Array<{ key: string; value: unknown }>> {
  const db = await openQuantumPitchDb();
  if (!db) {
    return Array.from(memoryMirror.entries()).map(([key, value]) => ({
      key,
      value,
    }));
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUANTUM_PITCH_SAVES_STORE, 'readonly');
      const store = tx.objectStore(QUANTUM_PITCH_SAVES_STORE);
      const entries: Array<{ key: string; value: unknown }> = [];
      const cursorReq = store.openCursor();

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          entries.push({
            key: String(cursor.key),
            value: cursor.value,
          });
          cursor.continue();
        }
      };

      tx.oncomplete = () => resolve(entries);
      tx.onerror = () => resolve(entries);
      tx.onabort = () => resolve(entries);
    } catch {
      resolve([]);
    }
  });
}

async function rawIdbPut(key: string, value: unknown): Promise<boolean> {
  memoryMirror.set(key, value);
  const db = await openQuantumPitchDb();
  if (!db) return true;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUANTUM_PITCH_SAVES_STORE, 'readwrite');
      const store = tx.objectStore(QUANTUM_PITCH_SAVES_STORE);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function rawIdbGet<T>(key: string): Promise<T | null> {
  const db = await openQuantumPitchDb();
  if (!db) {
    return memoryMirror.has(key) ? (memoryMirror.get(key) as T) : null;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUANTUM_PITCH_SAVES_STORE, 'readonly');
      const store = tx.objectStore(QUANTUM_PITCH_SAVES_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = req.result;
        if (val !== undefined) {
          memoryMirror.set(key, val);
          resolve(val as T);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function rawIdbDelete(key: string): Promise<boolean> {
  memoryMirror.delete(key);
  const db = await openQuantumPitchDb();
  if (!db) return true;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUANTUM_PITCH_SAVES_STORE, 'readwrite');
      const store = tx.objectStore(QUANTUM_PITCH_SAVES_STORE);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetItem<T>(key: string): Promise<T | null> {
  await ensureIndexedDbReady();
  if (memoryMirror.has(key)) {
    return memoryMirror.get(key) as T;
  }
  return rawIdbGet<T>(key);
}

export async function idbSetItem<T>(key: string, value: T): Promise<boolean> {
  memoryMirror.set(key, value);
  return enqueueDbTask(() => rawIdbPut(key, value));
}

export async function idbRemoveItem(key: string): Promise<boolean> {
  memoryMirror.delete(key);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  return enqueueDbTask(() => rawIdbDelete(key));
}

export async function idbGetAllEntries(): Promise<
  Array<{ key: string; value: unknown }>
> {
  await ensureIndexedDbReady();
  return Array.from(memoryMirror.entries()).map(([key, value]) => ({
    key,
    value,
  }));
}

/**
 * Menghapus TOTAL seluruh cache in-memory & store IndexedDB (digunakan saat New Game).
 */
export async function idbClearAllEntries(): Promise<void> {
  memoryMirror.clear();
  readyPromise = null;
  await enqueueDbTask(async () => {
    const db = await openQuantumPitchDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(QUANTUM_PITCH_SAVES_STORE, 'readwrite');
        const store = tx.objectStore(QUANTUM_PITCH_SAVES_STORE);
        store.clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  });
}

function parseLegacyJsonSafe(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/**
 * Memigrasikan seluruh data lama dari localStorage ke IndexedDB (QuantumPitchDB/saves),
 * lalu menghapus kunci lama di localStorage agar kuota 5MB benar-benar bersih.
 */
export async function migrateLegacyLocalStorageToIndexedDb(): Promise<{
  migratedKeys: string[];
  hasLegacyPending: boolean;
}> {
  if (readyPromise) {
    return readyPromise;
  }

  readyPromise = (async () => {
    const existingEntries = await rawIdbReadAll();
    for (const entry of existingEntries) {
      memoryMirror.set(entry.key, entry.value);
    }

    const migratedKeys: string[] = [];
    let hasLegacyPending = false;

    if (typeof window !== 'undefined' && window.localStorage) {
      const candidateKeys: string[] = [];
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && isMigratableLocalStorageKey(k)) {
            candidateKeys.push(k);
          }
        }
      } catch {
        // Ignore restricted localStorage enumeration errors
      }

      // 1. Migrasikan kunci-kunci standar & slot modern terlebih dahulu
      for (const key of candidateKeys) {
        try {
          const raw = window.localStorage.getItem(key);
          if (raw === null) {
            window.localStorage.removeItem(key);
            continue;
          }

          if ((LEGACY_CAREER_STORAGE_KEYS as readonly string[]).includes(key)) {
            const parsedLegacy = parseLegacyJsonSafe(raw);
            if (parsedLegacy && typeof parsedLegacy === 'object') {
              await enqueueDbTask(() =>
                rawIdbPut(`__legacy_pending:${key}`, parsedLegacy)
              );
              hasLegacyPending = true;
              migratedKeys.push(key);
            }
            window.localStorage.removeItem(key);
            continue;
          }

          const mappedTargetKey = LEGACY_DYNASTY_SLOT_ALIASES[key] ?? key;

          if (key === 'qfm_dynasty_career_backup_v1') {
            if (
              !memoryMirror.has('qfm_autosave_v1') &&
              !memoryMirror.has('qfm_dynasty_career_primary_v1')
            ) {
              const parsedBackup = parseLegacyJsonSafe(raw);
              if (parsedBackup && typeof parsedBackup === 'object') {
                await enqueueDbTask(() =>
                  rawIdbPut('qfm_autosave_v1', parsedBackup)
                );
                migratedKeys.push('qfm_autosave_v1');
              }
            }
            window.localStorage.removeItem(key);
            continue;
          }

          const parsedVal = parseLegacyJsonSafe(raw);
          if (!memoryMirror.has(mappedTargetKey)) {
            await enqueueDbTask(() => rawIdbPut(mappedTargetKey, parsedVal));
            migratedKeys.push(mappedTargetKey);
          }

          window.localStorage.removeItem(key);
        } catch {
          try {
            window.localStorage.removeItem(key);
          } catch {
            // ignore
          }
        }
      }
    }

    for (const key of memoryMirror.keys()) {
      if (key.startsWith('__legacy_pending:')) {
        hasLegacyPending = true;
        break;
      }
    }

    return { migratedKeys, hasLegacyPending };
  })();

  return readyPromise;
}

export const ensureIndexedDbReady = migrateLegacyLocalStorageToIndexedDb;

export async function idbGetStorageDiagnostics(primaryKeys: {
  autosaveKey: string;
  slotKeys: readonly string[];
}): Promise<{
  usedKilobytes: number;
  entryCount: number;
  hasPrimarySave: boolean;
  hasBackupSave: boolean;
}> {
  await ensureIndexedDbReady();
  let totalBytes = 0;
  for (const [key, value] of memoryMirror.entries()) {
    try {
      const len =
        typeof value === 'string'
          ? value.length
          : JSON.stringify(value).length;
      totalBytes += (key.length + len) * 2;
    } catch {
      // ignore non-serializable fallback
    }
  }

  const hasPrimarySave = memoryMirror.has(primaryKeys.autosaveKey);
  const hasManualSlotSave = primaryKeys.slotKeys.some((k) =>
    memoryMirror.has(k)
  );

  return {
    usedKilobytes: Math.round((totalBytes / 1024) * 10) / 10,
    entryCount: memoryMirror.size,
    hasPrimarySave,
    hasBackupSave: hasManualSlotSave,
  };
}
