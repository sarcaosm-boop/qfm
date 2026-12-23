// ============================================================================
// TAHAP PERBAIKAN 1A: UNIQUE CAREER SEED PRNG (LOG-01) &
//                     ANTI SAVE-SCUMMING MATCH SESSION LOCK (EXP-01)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/careerSeedAndMatchLockEngine.ts
// ============================================================================

import { LiveMatchMomentumState } from '../data/matchCommentary100Engine';
import { InMatchDisciplineAndMedicalState } from './matchDisciplineVarTouchlineEngine';

const MATCH_LOCK_STORAGE_KEY = 'qp_active_locked_match_v1';

export interface MatchSessionLockRecord {
  matchId: string;
  careerId: string;
  calendarWeek: number;
  userClubId: string;
  opponentClubId: string;
  opponentClubName: string;
  isHomeMatch: boolean;
  matchSeed: number;
  currentMinute: number;
  userGoals: number;
  opponentGoals: number;
  activeLineupIds: string[];
  momentumState: LiveMatchMomentumState;
  disciplineState: InMatchDisciplineAndMedicalState;
  commentaryLog: string[];
  lockedAtTimestamp: number;
}

/**
 * 1. MEMBANGKITKAN SEED UNIK PER KARIER BARU (LOG-01)
 */
export function generateUniqueCareerSeed(saltInput = ''): number {
  const timePart = Date.now() >>> 0;
  const randPart = Math.floor(Math.random() * 0xffffffff) >>> 0;
  let hash = 2166136261 ^ timePart ^ randPart;

  for (let i = 0; i < saltInput.length; i++) {
    hash ^= saltInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const normalized = hash >>> 0;
  return normalized === 0 ? 13374209 : normalized;
}

/**
 * 2. MENGHASILKAN ANGKA ACAK TERKENDALI BERBASIS CAREER SEED + KONTEKS (LOG-01)
 * Menghasilkan float [0, 1) yang unik per karier namun konsisten pada seed yang sama.
 */
export function getSeededUnitFloat(
  careerSeed: number,
  contextKey: string
): number {
  let h = (careerSeed >>> 0) ^ 2166136261;
  for (let i = 0; i < contextKey.length; i++) {
    h ^= contextKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  // Mulberry32 step
  let t = (h + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * 3. MENGUNCI PERTANDINGAN TEPAT SEBELUM SEPAK MULA (EXP-01)
 */
export function lockMatchSessionBeforeKickoff(params: {
  careerId: string;
  careerSeed: number;
  calendarWeek: number;
  userClubId: string;
  opponentClubId: string;
  opponentClubName: string;
  isHomeMatch: boolean;
  activeLineupIds: string[];
  initialMomentumState: LiveMatchMomentumState;
  initialDisciplineState: InMatchDisciplineAndMedicalState;
}): MatchSessionLockRecord {
  const matchId = `M_${params.careerId}_W${params.calendarWeek}_${params.opponentClubId}`;
  const matchSeed =
    Math.floor(
      getSeededUnitFloat(
        params.careerSeed,
        `MATCH_${params.calendarWeek}_${params.opponentClubId}`
      ) * 0xffffffff
    ) >>> 0;

  const record: MatchSessionLockRecord = {
    matchId,
    careerId: params.careerId,
    calendarWeek: params.calendarWeek,
    userClubId: params.userClubId,
    opponentClubId: params.opponentClubId,
    opponentClubName: params.opponentClubName,
    isHomeMatch: params.isHomeMatch,
    matchSeed: matchSeed || 987654321,
    currentMinute: 0,
    userGoals: 0,
    opponentGoals: 0,
    activeLineupIds: [...params.activeLineupIds],
    momentumState: {
      ...params.initialMomentumState,
      usedTemplateIds: [...params.initialMomentumState.usedTemplateIds],
    },
    disciplineState: {
      ...params.initialDisciplineState,
      userYellowCardPlayerIds: [
        ...params.initialDisciplineState.userYellowCardPlayerIds,
      ],
      userRedCardPlayerIds: [
        ...params.initialDisciplineState.userRedCardPlayerIds,
      ],
      newInjuriesInMatch: [
        ...params.initialDisciplineState.newInjuriesInMatch,
      ],
      newSuspensionsInMatch: [
        ...params.initialDisciplineState.newSuspensionsInMatch,
      ],
    },
    commentaryLog: [],
    lockedAtTimestamp: Date.now(),
  };

  persistMatchLockSafe(record);
  return record;
}

/**
 * 4. MEMPERBARUI CHECKPOINT LAGA TERKUNCI (TIAP GOL, KARTU, CEDERA, JEDA BABAK)
 */
export function updateMatchSessionCheckpoint(
  record: MatchSessionLockRecord
): void {
  const trimmedRecord: MatchSessionLockRecord = {
    ...record,
    commentaryLog: record.commentaryLog.slice(-45),
  };
  persistMatchLockSafe(trimmedRecord);
}

/**
 * 5. MEMBACA LAGA TERKUNCI SAAT APLIKASI DIMUAT ULANG (ANTI SAVE-SCUMMING)
 */
export function readActiveLockedMatchSession(
  careerId?: string
): MatchSessionLockRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MATCH_LOCK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MatchSessionLockRecord;
    if (!parsed || !parsed.matchId || !parsed.opponentClubId) return null;
    if (careerId && parsed.careerId !== careerId) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * 6. MELEPAS KUNCI LAGA HANYA SETELAH SIKLUS PASCA-LAGA TERSIMPAN PERMANEN
 */
export function clearMatchSessionLockAfterCompletion(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(MATCH_LOCK_STORAGE_KEY);
  } catch {
    // Abaikan jika storage terbatas
  }
}

function persistMatchLockSafe(record: MatchSessionLockRecord): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      MATCH_LOCK_STORAGE_KEY,
      JSON.stringify(record)
    );
  } catch {
    // Fallback ringkas tanpa log komentar jika kapasitas storage ketat
    try {
      const compact: MatchSessionLockRecord = {
        ...record,
        commentaryLog: record.commentaryLog.slice(-10),
      };
      window.localStorage.setItem(
        MATCH_LOCK_STORAGE_KEY,
        JSON.stringify(compact)
      );
    } catch {
      // Abaikan jika mode privat memblokir penyimpanan
    }
  }
}
