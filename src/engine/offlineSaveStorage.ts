// ============================================================================
// ASYNCHRONOUS INDEXEDDB OFFLINE SAVE STORAGE & LOCAL JSON BACKUP
// Database: QuantumPitchDB | ObjectStore: saves
// File: src/engine/offlineSaveStorage.ts
// ============================================================================

import {
  ensureIndexedDbReady,
  idbClearAllEntries,
  idbGetCached,
  idbGetItem,
  idbGetStorageDiagnostics,
  idbRemoveItem,
  idbSetItem,
} from '../utils/indexedDbStorage';

export const PRIMARY_AUTOSAVE_KEY = 'qfm_autosave_v1';
export const MANUAL_SLOT_KEY_MAP = {
  SLOT_1: 'qfm_manual_slot_1',
  SLOT_2: 'qfm_manual_slot_2',
  SLOT_3: 'qfm_manual_slot_3',
} as const;

const META_SUFFIX = '__meta';
const CURRENT_SCHEMA_VERSION = 2;

export interface OfflineSaveEnvelope<TState> {
  schemaVersion: number;
  savedAtIso: string;
  summary: {
    userClubName: string;
    gameModeLabel?: string;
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

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return Boolean(raw) && typeof raw === 'object' && !Array.isArray(raw);
}

/**
 * Mengekstrak state & ringkasan baik dari format OfflineSaveEnvelope maupun StoredSaveEnvelope
 */
function extractEnvelopeFromStored<TState>(
  raw: unknown
): OfflineSaveEnvelope<TState> | null {
  if (!isPlainObject(raw)) return null;

  if (
    typeof raw.schemaVersion === 'number' &&
    isPlainObject(raw.payload) &&
    isPlainObject(raw.summary)
  ) {
    return raw as unknown as OfflineSaveEnvelope<TState>;
  }

  if (isPlainObject(raw.state) && isPlainObject(raw.summary)) {
    const s = raw.summary;
    const stateObj = raw.state;
    const modeLabel =
      stateObj.careerStartMode === 'INAUGURAL_DRAFT'
        ? 'Draft (Fantasy Game)'
        : 'Original Bawaan Game';
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      savedAtIso:
        typeof s.savedAt === 'string' ? s.savedAt : new Date().toISOString(),
      summary: {
        userClubName: String(s.clubName ?? 'Klub Liga'),
        gameModeLabel: modeLabel,
        seasonYear: Number(s.season ?? 1),
        currentWeek: Number(s.currentWeek ?? 1),
      },
      payload: raw.state as TState,
    };
  }

  return null;
}

function isValidImportEnvelope<TState>(
  raw: unknown
): raw is OfflineSaveEnvelope<TState> {
  return extractEnvelopeFromStored<TState>(raw) !== null;
}

/**
 * 1. PENYIMPANAN OTOMATIS ASYNCHRONOUS KE INDEXEDDB (MENIMPA SLOT AKTIF YANG SAMA)
 */
export async function saveCareerStateOffline<TState>(params: {
  state: TState;
  userClubName: string;
  gameModeLabel?: string;
  seasonYear: number;
  currentWeek: number;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureIndexedDbReady();
    const envelope: OfflineSaveEnvelope<TState> = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      savedAtIso: new Date().toISOString(),
      summary: {
        userClubName: params.userClubName,
        gameModeLabel: params.gameModeLabel,
        seasonYear: params.seasonYear,
        currentWeek: params.currentWeek,
      },
      payload: params.state,
    };
    const ok = await idbSetItem(PRIMARY_AUTOSAVE_KEY, envelope);
    return ok
      ? { ok: true }
      : { ok: false, error: 'Gagal menyimpan progres karier ke IndexedDB.' };
  } catch {
    return {
      ok: false,
      error: 'Gagal menyimpan progres karier ke IndexedDB.',
    };
  }
}

/**
 * 2. MEMUAT PROGRES KARIER DARI INDEXEDDB SECARA ASYNCHRONOUS
 */
export async function loadCareerStateOffline<TState>(): Promise<
  SaveLoadResult<TState>
> {
  try {
    await ensureIndexedDbReady();
    const primaryRaw = await idbGetItem<unknown>(PRIMARY_AUTOSAVE_KEY);
    if (primaryRaw) {
      const parsedPrimary = extractEnvelopeFromStored<TState>(primaryRaw);
      if (parsedPrimary) {
        return {
          status: 'LOADED_PRIMARY',
          envelope: parsedPrimary,
        };
      }
      return {
        status: 'CORRUPTED',
        envelope: null,
        message: 'Berkas simpanan lokal rusak dan tidak dapat dibaca.',
      };
    }

    // Fallback jika ada key legacy qfm_dynasty_career_primary_v1 di IndexedDB
    const legacyPrimary = await idbGetItem<unknown>(
      'qfm_dynasty_career_primary_v1'
    );
    if (legacyPrimary) {
      const parsedLegacy = extractEnvelopeFromStored<TState>(legacyPrimary);
      if (parsedLegacy) {
        await idbSetItem(PRIMARY_AUTOSAVE_KEY, parsedLegacy);
        await idbRemoveItem('qfm_dynasty_career_primary_v1');
        return {
          status: 'RECOVERED_BACKUP',
          envelope: parsedLegacy,
          message:
            'Progres karier dipulihkan dan dimigrasikan ke penyimpanan IndexedDB.',
        };
      }
    }

    return { status: 'EMPTY', envelope: null };
  } catch {
    return {
      status: 'CORRUPTED',
      envelope: null,
      message: 'Berkas simpanan lokal rusak dan tidak dapat dibaca.',
    };
  }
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
):
  | { ok: true; envelope: OfflineSaveEnvelope<TState> }
  | { ok: false; error: string } {
  try {
    const trimmed = rawJsonText.trim();
    if (!trimmed) {
      return { ok: false, error: 'Teks atau berkas JSON kosong.' };
    }
    const parsed = JSON.parse(trimmed);
    const extracted = extractEnvelopeFromStored<TState>(parsed);
    if (extracted && isValidImportEnvelope<TState>(parsed)) {
      return { ok: true, envelope: extracted };
    }
    if (
      isPlainObject(parsed) &&
      isPlainObject(parsed.clubs) &&
      isPlainObject(parsed.players)
    ) {
      const gamerClub = Object.values(parsed.clubs).find(
        (c) => isPlainObject(c) && Boolean(c.isGamer)
      ) as Record<string, unknown> | undefined;
      return {
        ok: true,
        envelope: {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          savedAtIso: new Date().toISOString(),
          summary: {
            userClubName: String(gamerClub?.name ?? 'Klub Liga'),
            seasonYear: Number(parsed.season ?? 1),
            currentWeek: Number(parsed.currentWeek ?? 1),
          },
          payload: parsed as unknown as TState,
        },
      };
    }
    return {
      ok: false,
      error:
        'Format berkas JSON tidak sesuai dengan struktur simpanan karier.',
    };
  } catch {
    return {
      ok: false,
      error:
        'Berkas JSON tidak valid (periksa tanda kurung atau koma yang terpotong).',
    };
  }
}

/**
 * 5. MENGHAPUS DATA AUTO-SAVE SAAT MEMULAI SIMULASI BARU
 */
export async function clearCareerSaveOffline(): Promise<void> {
  await idbRemoveItem(PRIMARY_AUTOSAVE_KEY);
  await idbRemoveItem(`${PRIMARY_AUTOSAVE_KEY}${META_SUFFIX}`);
  await idbRemoveItem('qfm_dynasty_career_primary_v1');
  await idbRemoveItem('qfm_dynasty_career_backup_v1');
}

const KNOWN_NEW_GAME_PURGE_KEYS = [
  'qfm_autosave_v1',
  'qfm_manual_slot_1',
  'qfm_manual_slot_2',
  'qfm_manual_slot_3',
  'qfm_all_time_h2h_v1',
  'qfm_save_v1',
  'qfm_career_save',
  'quantum_football_manager_save',
  'football_manager_offline_save',
  'qfm_dynasty_career_primary_v1',
  'qfm_dynasty_career_backup_v1',
  'ecfm_club_atmosphere_v1',
  'ecfm_cba_state_v1',
  'qp_club_honours_v1',
  'qp_dynasty_ledger_v1',
  'qp_player_career_stats_v1',
  'qp_season_ovr_delta_v1',
  'qp_tactical_adaptation_v1',
  'qp_active_locked_match_v1',
  'qp_active_broadcast_bundle_v1',
] as const;

const NEW_GAME_PURGE_PREFIXES = [
  'qfm_',
  'ecfm_',
  'qp_',
  'quantum_',
  'football_manager_',
  '__legacy_pending:',
] as const;

/**
 * 5B. HAPUS TOTAL SELURUH DATA LAMA SAAT NEW GAME
 * Membersihkan IndexedDB (seluruh slot, arsip musim, H2H all-time, hall of fame, penghargaan),
 * cache memoryMirror, dan seluruh kunci karier di localStorage agar karier baru 100% bersih.
 */
export async function purgeAllSaveDataForNewGame(): Promise<void> {
  try {
    await idbClearAllEntries();
  } catch {
    // ignore IDB errors
  }

  for (const key of KNOWN_NEW_GAME_PURGE_KEYS) {
    try {
      await idbRemoveItem(key);
      await idbRemoveItem(`${key}${META_SUFFIX}`);
    } catch {
      // ignore
    }
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const keysToDelete = new Set<string>(KNOWN_NEW_GAME_PURGE_KEYS);
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (!k) continue;
        if (
          NEW_GAME_PURGE_PREFIXES.some((prefix) => k.startsWith(prefix)) &&
          !k.startsWith('ecfm_match_audio') &&
          !k.startsWith('ecfm_commentary_audio') &&
          !k.startsWith('ecfm_match_display') &&
          !k.startsWith('ecfm_pitch_show')
        ) {
          keysToDelete.add(k);
        }
      }
      for (const k of keysToDelete) {
        window.localStorage.removeItem(k);
      }
    } catch {
      // ignore restricted storage errors
    }
  }

  // Hapus juga dari Capacitor Preferences (jika berjalan di Android APK)
  if (typeof window !== 'undefined') {
    try {
      const capPrefs = (
        window as unknown as {
          Capacitor?: {
            Plugins?: {
              Preferences?: { remove?: (opts: { key: string }) => Promise<void> };
            };
          };
        }
      ).Capacitor?.Plugins?.Preferences;
      if (capPrefs?.remove) {
        for (const k of KNOWN_NEW_GAME_PURGE_KEYS) {
          await capPrefs.remove({ key: k }).catch(() => {});
          await capPrefs.remove({ key: `${k}${META_SUFFIX}` }).catch(() => {});
        }
      }
    } catch {
      // ignore native storage errors
    }
  }
}

/**
 * 6. PEMERIKSAAN KESEHATAN PENYIMPANAN INDEXEDDB
 */
export async function getOfflineStorageDiagnostics(): Promise<{
  usedKilobytes: number;
  entryCount: number;
  hasPrimarySave: boolean;
  hasBackupSave: boolean;
}> {
  return idbGetStorageDiagnostics({
    autosaveKey: PRIMARY_AUTOSAVE_KEY,
    slotKeys: Object.values(MANUAL_SLOT_KEY_MAP),
  });
}

// ============================================================================
// MULTI-SLOT SAVE MANAGER FOR "CONTINUE GAME" & "LOAD GAME" (INDEXEDDB)
// ============================================================================

export type SaveSlotId = 'AUTOSAVE' | 'SLOT_1' | 'SLOT_2' | 'SLOT_3';

export interface SaveSlotMetadata {
  slotId: SaveSlotId;
  slotLabel: string;
  isEmpty: boolean;
  userClubName?: string;
  gameModeLabel?: string; // 'Draft (Fantasy Game)' atau 'Original Bawaan Game'
  seasonYear?: number;
  currentWeek?: number;
  savedAtFormatted?: string;
}

const SLOT_KEY_MAP: Record<SaveSlotId, string> = {
  AUTOSAVE: PRIMARY_AUTOSAVE_KEY,
  SLOT_1: MANUAL_SLOT_KEY_MAP.SLOT_1,
  SLOT_2: MANUAL_SLOT_KEY_MAP.SLOT_2,
  SLOT_3: MANUAL_SLOT_KEY_MAP.SLOT_3,
};

const SLOT_TITLE_MAP: Record<SaveSlotId, string> = {
  AUTOSAVE: 'Simpan Otomatis Terakhir',
  SLOT_1: 'Slot Karier 1',
  SLOT_2: 'Slot Karier 2',
  SLOT_3: 'Slot Karier 3',
};

function buildSaveSlotMetadataFromCache(slotId: SaveSlotId): SaveSlotMetadata {
  const key = SLOT_KEY_MAP[slotId];
  const metaRaw = idbGetCached<Record<string, unknown> | null>(
    `${key}${META_SUFFIX}`,
    null
  );
  const slotRaw = idbGetCached<unknown>(key, null);

  if (!metaRaw && !slotRaw) {
    return {
      slotId,
      slotLabel: SLOT_TITLE_MAP[slotId],
      isEmpty: true,
    };
  }

  const envelope = extractEnvelopeFromStored<Record<string, unknown>>(slotRaw);
  const clubName =
    (typeof metaRaw?.clubName === 'string' ? metaRaw.clubName : undefined) ??
    envelope?.summary.userClubName ??
    'Klub Liga';
  const seasonYear =
    (typeof metaRaw?.season === 'number' ? metaRaw.season : undefined) ??
    envelope?.summary.seasonYear ??
    1;
  const currentWeek =
    (typeof metaRaw?.currentWeek === 'number'
      ? metaRaw.currentWeek
      : undefined) ??
    envelope?.summary.currentWeek ??
    1;
  const gameModeLabel =
    (typeof metaRaw?.gameModeLabel === 'string'
      ? metaRaw.gameModeLabel
      : undefined) ??
    envelope?.summary.gameModeLabel ??
    (envelope?.payload?.careerStartMode === 'INAUGURAL_DRAFT'
      ? 'Draft (Fantasy Game)'
      : 'Original Bawaan Game');
  const savedAtIso =
    (typeof metaRaw?.savedAt === 'string' ? metaRaw.savedAt : undefined) ??
    envelope?.savedAtIso;

  let dateStr = '';
  if (savedAtIso) {
    try {
      dateStr = new Date(savedAtIso).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      dateStr = '';
    }
  }

  return {
    slotId,
    slotLabel: SLOT_TITLE_MAP[slotId],
    isEmpty: false,
    userClubName: clubName,
    gameModeLabel,
    seasonYear,
    currentWeek,
    savedAtFormatted: dateStr,
  };
}

export async function listAllCareerSaveSlots(): Promise<SaveSlotMetadata[]> {
  await ensureIndexedDbReady();
  const slots: SaveSlotId[] = ['AUTOSAVE', 'SLOT_1', 'SLOT_2', 'SLOT_3'];
  return slots.map((slotId) => buildSaveSlotMetadataFromCache(slotId));
}

export function listAllCareerSaveSlotsCached(): SaveSlotMetadata[] {
  const slots: SaveSlotId[] = ['AUTOSAVE', 'SLOT_1', 'SLOT_2', 'SLOT_3'];
  return slots.map((slotId) => buildSaveSlotMetadataFromCache(slotId));
}

export async function saveToSpecificSlot<TState>(params: {
  slotId: SaveSlotId;
  state: TState;
  userClubName: string;
  gameModeLabel: string;
  seasonYear: number;
  currentWeek: number;
}): Promise<{ ok: boolean }> {
  try {
    await ensureIndexedDbReady();
    const envelope: OfflineSaveEnvelope<TState> = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      savedAtIso: new Date().toISOString(),
      summary: {
        userClubName: params.userClubName,
        gameModeLabel: params.gameModeLabel,
        seasonYear: params.seasonYear,
        currentWeek: params.currentWeek,
      },
      payload: params.state,
    };
    const ok = await idbSetItem(SLOT_KEY_MAP[params.slotId], envelope);
    if (params.slotId !== 'AUTOSAVE') {
      await idbSetItem(SLOT_KEY_MAP.AUTOSAVE, envelope);
    }
    return { ok };
  } catch {
    return { ok: false };
  }
}

export async function loadFromSpecificSlot<TState>(
  slotId: SaveSlotId
): Promise<TState | null> {
  try {
    await ensureIndexedDbReady();
    const raw = await idbGetItem<unknown>(SLOT_KEY_MAP[slotId]);
    if (!raw) return null;
    const envelope = extractEnvelopeFromStored<TState>(raw);
    if (!envelope?.payload) return null;
    if (slotId !== 'AUTOSAVE') {
      // Sinkronkan AUTOSAVE aktif dengan slot yang dimuat
      await idbSetItem(SLOT_KEY_MAP.AUTOSAVE, raw);
    }
    return envelope.payload;
  } catch {
    return null;
  }
}

export async function deleteSpecificSlot(slotId: SaveSlotId): Promise<void> {
  const key = SLOT_KEY_MAP[slotId];
  await idbRemoveItem(key);
  await idbRemoveItem(`${key}${META_SUFFIX}`);
}
