// ============================================================================
// ATOMIC OFFLINE SAVE STORAGE, CORRUPTION RECOVERY & LOCAL JSON BACKUP
// File: src/engine/offlineSaveStorage.ts
// ============================================================================

const PRIMARY_SAVE_KEY = 'qfm_dynasty_career_primary_v1';
const BACKUP_SAVE_KEY = 'qfm_dynasty_career_backup_v1';
const CURRENT_SCHEMA_VERSION = 1;

export interface OfflineSaveEnvelope<TState> {
  schemaVersion: number;
  savedAtIso: string;
  summary: {
    userClubName: string;
    seasonYear: number;
    currentWeek: number;
  };
  payload: TState;
}

export interface SaveLoadResult<TState> {
  status: 'LOADED_PRIMARY' | 'RECOVERED_BACKUP' | 'EMPTY' | 'CORRUPTED';
  envelope: OfflineSaveEnvelope<TState> | null;
  message?: string;
}

/**
 * Memvalidasi keutuhan struktur data sebelum disimpan atau dimuat
 */
function isValidEnvelope<TState>(raw: unknown): raw is OfflineSaveEnvelope<TState> {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.schemaVersion !== 'number') return false;
  if (!candidate.payload || typeof candidate.payload !== 'object') return false;
  if (!candidate.summary || typeof candidate.summary !== 'object') return false;
  return true;
}

/**
 * 1. PENYIMPANAN OTOMATIS ATOMIK (MENYALIN SLOT LAMA KE BACKUP SEBELUM MENIMPA)
 */
export function saveCareerStateOffline<TState>(params: {
  state: TState;
  userClubName: string;
  seasonYear: number;
  currentWeek: number;
}): { ok: boolean; error?: string } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, error: 'Penyimpanan lokal peramban tidak tersedia.' };
  }

  try {
    const existingPrimary = window.localStorage.getItem(PRIMARY_SAVE_KEY);
    if (existingPrimary) {
      // Amankan simpanan sah sebelumnya ke slot cadangan sebelum menulis data baru
      window.localStorage.setItem(BACKUP_SAVE_KEY, existingPrimary);
    }

    const envelope: OfflineSaveEnvelope<TState> = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      savedAtIso: new Date().toISOString(),
      summary: {
        userClubName: params.userClubName,
        seasonYear: params.seasonYear,
        currentWeek: params.currentWeek,
      },
      payload: params.state,
    };

    const serialized = JSON.stringify(envelope);
    window.localStorage.setItem(PRIMARY_SAVE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const isQuotaError =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuotaError
        ? 'Memori penyimpanan offline penuh. Hapus data lama atau ekspor cadangan JSON.'
        : 'Gagal menyimpan progres karier ke memori perangkat.',
    };
  }
}

/**
 * 2. MEMUAT PROGRES KARIER DENGAN PEMULIHAN OTOMATIS DARI SLOT CADANGAN
 */
export function loadCareerStateOffline<TState>(): SaveLoadResult<TState> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { status: 'EMPTY', envelope: null };
  }

  // Coba muat dari slot utama terlebih dahulu
  try {
    const primaryRaw = window.localStorage.getItem(PRIMARY_SAVE_KEY);
    if (primaryRaw) {
      const parsedPrimary = JSON.parse(primaryRaw);
      if (isValidEnvelope<TState>(parsedPrimary)) {
        return {
          status: 'LOADED_PRIMARY',
          envelope: parsedPrimary,
        };
      }
    }
  } catch {
    // Lanjut ke pemulihan cadangan jika slot utama rusak
  }

  // Coba pulihkan dari slot cadangan otomatis
  try {
    const backupRaw = window.localStorage.getItem(BACKUP_SAVE_KEY);
    if (backupRaw) {
      const parsedBackup = JSON.parse(backupRaw);
      if (isValidEnvelope<TState>(parsedBackup)) {
        window.localStorage.setItem(PRIMARY_SAVE_KEY, backupRaw);
        return {
          status: 'RECOVERED_BACKUP',
          envelope: parsedBackup,
          message:
            'Progres karier dipulihkan otomatis dari titik simpan cadangan terakhir.',
        };
      }
    }
  } catch {
    return {
      status: 'CORRUPTED',
      envelope: null,
      message: 'Berkas simpanan lokal rusak dan tidak dapat dibaca.',
    };
  }

  return { status: 'EMPTY', envelope: null };
}

/**
 * 3. EKSPOR BERKAS CADANGAN JSON LOKAL (UNTUK PINDAH PERANGKAT / BACKUP MANUAL)
 */
export function buildCareerJsonExportString<TState>(params: {
  state: TState;
  userClubName: string;
  seasonYear: number;
  currentWeek: number;
}): string {
  const envelope: OfflineSaveEnvelope<TState> = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
    summary: {
      userClubName: params.userClubName,
      seasonYear: params.seasonYear,
      currentWeek: params.currentWeek,
    },
    payload: params.state,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * 4. IMPOR & VALIDASI BERKAS CADANGAN JSON LOKAL
 */
export function parseCareerJsonImportString<TState>(
  rawJsonText: string
): { ok: true; envelope: OfflineSaveEnvelope<TState> } | { ok: false; error: string } {
  try {
    const trimmed = rawJsonText.trim();
    if (!trimmed) {
      return { ok: false, error: 'Teks atau berkas JSON kosong.' };
    }
    const parsed = JSON.parse(trimmed);
    if (!isValidEnvelope<TState>(parsed)) {
      return {
        ok: false,
        error: 'Format berkas JSON tidak sesuai dengan struktur simpanan karier.',
      };
    }
    return { ok: true, envelope: parsed };
  } catch {
    return {
      ok: false,
      error: 'Berkas JSON tidak valid (periksa tanda kurung atau koma yang terpotong).',
    };
  }
}

/**
 * 5. MENGHAPUS DATA KARIER SAAT MEMULAI SIMULASI BARU
 */
export function clearCareerSaveOffline(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.removeItem(PRIMARY_SAVE_KEY);
  window.localStorage.removeItem(BACKUP_SAVE_KEY);
}

/**
 * 6. PEMERIKSAAN KESEHATAN PENYIMPANAN & KESIAPAN OFFLINE
 */
export function getOfflineStorageDiagnostics(): {
  usedKilobytes: number;
  hasPrimarySave: boolean;
  hasBackupSave: boolean;
} {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { usedKilobytes: 0, hasPrimarySave: false, hasBackupSave: false };
  }
  const p = window.localStorage.getItem(PRIMARY_SAVE_KEY) || '';
  const b = window.localStorage.getItem(BACKUP_SAVE_KEY) || '';
  const totalBytes = (p.length + b.length) * 2;
  return {
    usedKilobytes: Math.round((totalBytes / 1024) * 10) / 10,
    hasPrimarySave: p.length > 0,
    hasBackupSave: b.length > 0,
  };
}
