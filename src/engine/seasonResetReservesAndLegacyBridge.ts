// ============================================================================
// TAHAP PERBAIKAN 2B: INTER-SEASON CARD RESET, LEGACY TRAIT BRIDGE,
//                     DIFFERENTIATED STAMINA RECOVERY, RESERVE MATCH SIM,
//                     SAFE COPY AUDITOR, & OFFLINE STORAGE ARCHIVE PRUNER
// Resolves: BUG-04, BUG-06, BUG-07, LOG-04, LOG-05, LOG-06, HUB-03, HUB-06
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/seasonResetReservesAndLegacyBridge.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { DynamicTrait } from './dynamicTraitsAndSalaryEngine';
import {
  getTraitDefinitionById,
  TieredTraitDefinition,
} from './organicProgressionAndTraitsEngine';
import {
  DynamicRivalryRecord,
  RivalryTier,
} from './disputesAndRivalriesEngine';
import {
  ActivePressConferenceQuestion,
  applyPressConferenceAnswerSilently,
} from '../data/pressConference25Engine';

export interface ReserveMatchSimulationSummary {
  updatedReserveRoster: DynastyPlayerEntity[];
  reserveResultText: string;
  standoutYouthName?: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

// ============================================================================
// 1. JEMBATAN KOMPATIBILITAS ID TRAIT LAMA (TRT_*) KE KATALOG BERJENJANG (LOG-04)
// ============================================================================
const LEGACY_TO_TIERED_TRAIT_MAP: Record<string, string> = {
  TRT_001: 'TR_PL_RAR_METRONOME',
  TRT_002: 'TR_PL_COM_ENGINE',
  TRT_003: 'TR_PL_RAR_CLINICAL',
  TRT_004: 'TR_PL_COM_POACHER',
  TRT_005: 'TR_PL_RAR_IRON_WALL',
  TRT_006: 'TR_PL_COM_INTERCEPTOR',
  TRT_007: 'TR_PL_RAR_DEADBALL',
  TRT_008: 'TR_PL_COM_SETPIECE',
  TRT_009: 'TR_PL_RAR_CAPTAIN',
  TRT_010: 'TR_PL_COM_LEADER',
  TRT_011: 'TR_PL_RAR_GEGENPRESS_ACE',
  TRT_012: 'TR_PL_COM_PRESS_HUNTER',
  TRT_013: 'TR_PL_COM_FLAIR_DRIBBLER',
  TRT_014: 'TR_PL_COM_HARD_TACKLER',
  TRT_015: 'TR_PL_RARE_LUXURY_PLAYMAKER',
  TRT_016: 'TR_PL_COM_GLASS',
  TRT_017: 'TR_PL_COM_HOTHEAD',
  TRT_018: 'TR_PL_COM_STREAKY',
  TRT_019: 'TR_PL_COM_LOW_STAMINA',
  TRT_051: 'TR_CO_RAR_ACADEMY_ARCHITECT',
  TRT_052: 'TR_CO_COM_YOUTH_DEVELOPER',
  TRT_053: 'TR_CO_COM_TACTICAL_PRAGMATIST',
  TRT_054: 'TR_CO_COM_INTENSE_DRILL',
  TRT_055: 'TR_CO_COM_STUBBORN',
  TRT_071: 'TR_PR_RAR_GLOBAL_TYCOON',
  TRT_072: 'TR_PR_COM_COMMERCIAL_MIND',
  TRT_073: 'TR_PR_COM_STRICT_BUDGET',
  TRT_074: 'TR_PR_COM_IMPATIENT',
  TRT_086: 'TR_SU_RAR_FORTRESS_TWELFTH',
  TRT_087: 'TR_SU_COM_LOYAL_CURVA',
  TRT_088: 'TR_SU_COM_DEMANDING_PURISTS',
  TRT_089: 'TR_SU_COM_FICKLE_CROWD',
};

export function normalizeLegacyTraitIds(rawIds: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of rawIds) {
    const mapped = LEGACY_TO_TIERED_TRAIT_MAP[raw] ?? raw;
    if (!seen.has(mapped)) {
      seen.add(mapped);
      normalized.push(mapped);
    }
  }
  return normalized;
}

export function resolveUnifiedTraitDefinition(
  id: string
): TieredTraitDefinition | undefined {
  const mappedId = LEGACY_TO_TIERED_TRAIT_MAP[id] ?? id;
  return getTraitDefinitionById(mappedId);
}

function normalizeDynamicTraitList(
  traits?: DynamicTrait[]
): DynamicTrait[] | undefined {
  if (!traits) return traits;
  const seen = new Set<string>();
  const out: DynamicTrait[] = [];
  for (const t of traits) {
    const mappedId = LEGACY_TO_TIERED_TRAIT_MAP[t.id] ?? t.id;
    if (seen.has(mappedId)) continue;
    seen.add(mappedId);
    const def = getTraitDefinitionById(mappedId);
    out.push({
      ...t,
      id: mappedId,
      name: def?.name ?? t.name,
      polarity: def?.polarity ?? t.polarity,
      description: def?.description ?? t.description,
    });
  }
  return out;
}

function normalizeMixedTraitList(
  traits?: Array<string | DynamicTrait>
): Array<string | DynamicTrait> | undefined {
  if (!traits) return traits;
  const seen = new Set<string>();
  const out: Array<string | DynamicTrait> = [];
  for (const entry of traits) {
    const rawId = typeof entry === 'string' ? entry : entry.id;
    const mappedId = LEGACY_TO_TIERED_TRAIT_MAP[rawId] ?? rawId;
    if (seen.has(mappedId)) continue;
    seen.add(mappedId);
    if (typeof entry === 'string') {
      out.push(mappedId);
    } else {
      const def = getTraitDefinitionById(mappedId);
      out.push({
        ...entry,
        id: mappedId,
        name: def?.name ?? entry.name,
        polarity: def?.polarity ?? entry.polarity,
        description: def?.description ?? entry.description,
      });
    }
  }
  return out;
}

// ============================================================================
// 2. PEMULIHAN STAMINA DIFERENSIAL BERBASIS MENIT BERMAIN (LOG-06)
//    Starter 90 menit, pemain pengganti, dan pemain istirahat penuh dihitung akurat
// ============================================================================
export function applyDifferentiatedWeeklyRecovery(params: {
  club: ClubEntity;
  minutesPlayedByPlayerId: Record<string, number>;
  staminaDrainMultiplier: number;
}): ClubEntity {
  const { club, minutesPlayedByPlayerId, staminaDrainMultiplier } = params;
  const recoveryFactor = clamp(1 / staminaDrainMultiplier, 0.72, 1.35);

  const recoverPlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    const mins = minutesPlayedByPlayerId[p.id] ?? 0;
    const ageBase = p.age <= 23 ? 17 : p.age <= 29 ? 14 : 11;

    // Pemain yang bermain >= 75 menit pulih lebih lambat dibanding pemain yang istirahat penuh (0 menit)
    const workloadPenalty =
      mins >= 75 ? -5 : mins >= 35 ? -2 : mins > 0 ? 0 : 6;

    const netGain = Math.max(
      4,
      Math.round((ageBase + workloadPenalty) * recoveryFactor)
    );

    return {
      ...p,
      stamina: clamp(p.stamina + netGain, 25, 100),
      traits: normalizeDynamicTraitList(p.traits),
    };
  };

  return {
    ...club,
    coach: club.coach
      ? {
          ...club.coach,
          traits: normalizeDynamicTraitList(club.coach.traits),
        }
      : club.coach,
    presidentTraits: normalizeDynamicTraitList(club.presidentTraits),
    president: club.president
      ? {
          ...club.president,
          traits: normalizeMixedTraitList(club.president.traits),
        }
      : club.president,
    supporters: club.supporters
      ? {
          ...club.supporters,
          traits: normalizeMixedTraitList(club.supporters.traits),
        }
      : club.supporters,
    roster: club.roster.map(recoverPlayer),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(recoverPlayer),
  };
}

// ============================================================================
// 3. JAWABAN KONFERENSI PERS TERARAH + SINKRONISASI RIVALITAS (LOG-05 & HUB-03)
// ============================================================================
export function resolvePressConferenceWithTargetAndRivalry(params: {
  club: ClubEntity;
  question: ActivePressConferenceQuestion;
  optionId: 'A' | 'B' | 'C';
  featuredPlayerId?: string;
  opponentClubId?: string;
  rivalries: DynamicRivalryRecord[];
}): {
  updatedClub: ClubEntity;
  updatedRivalries: DynamicRivalryRecord[];
} {
  const {
    club,
    question,
    optionId,
    featuredPlayerId,
    opponentClubId,
    rivalries,
  } = params;

  // Simpan stamina sebelum pemanggilan agar tidak menyebar ke seluruh 40 pemain (LOG-05)
  const staminaBeforeById = new Map<string, number>();
  for (const p of club.roster) staminaBeforeById.set(p.id, p.stamina);
  for (const p of club.reserveAcademyRoster ?? []) {
    staminaBeforeById.set(p.id, p.stamina);
  }

  const baseResult = applyPressConferenceAnswerSilently({
    club,
    question,
    optionId,
  });

  // Terapkan perubahan stamina hanya pada pemain target (featuredPlayerId)
  const restoreNonTargetStamina = (
    p: DynastyPlayerEntity
  ): DynastyPlayerEntity => {
    const prevStamina = staminaBeforeById.get(p.id) ?? p.stamina;
    if (!featuredPlayerId || p.id !== featuredPlayerId) {
      return { ...p, stamina: prevStamina };
    }
    return p;
  };

  const refinedClub: ClubEntity = {
    ...baseResult.updatedClub,
    roster: baseResult.updatedClub.roster.map(restoreNonTargetStamina),
    reserveAcademyRoster: (
      baseResult.updatedClub.reserveAcademyRoster ?? []
    ).map(restoreNonTargetStamina),
  };

  // Sinkronkan kenaikan panas rivalitas apabila manajer memanaskan tensi derbi (HUB-03)
  let updatedRivalries = [...rivalries];
  if (baseResult.rivalryHeatDelta !== 0 && opponentClubId) {
    updatedRivalries = updatedRivalries.map((r) => {
      if (r.opponentClubId !== opponentClubId) return r;
      const nextHeat = clamp(r.heat + baseResult.rivalryHeatDelta, 5, 100);
      const tier: RivalryTier =
        nextHeat >= 70
          ? 'FIERCE_DERBY'
          : nextHeat >= 35
            ? 'HEATED'
            : 'SPARK';
      const tierLabel =
        nextHeat >= 70
          ? 'Rivalitas Sengit'
          : nextHeat >= 35
            ? 'Persaingan Panas'
            : 'Gesekan Awal';
      return {
        ...r,
        heat: nextHeat,
        tier,
        tierLabel,
      };
    });
  }

  return {
    updatedClub: refinedClub,
    updatedRivalries,
  };
}

// ============================================================================
// 4. SIMULASI LAGA MINGGUAN TIM CADANGAN & AKADEMI (HUB-06)
// ============================================================================
export function simulateWeeklyReserveSquadMatches(params: {
  reserveRoster: DynastyPlayerEntity[];
  calendarWeek: number;
  youthGrowthMultiplier: number;
}): ReserveMatchSimulationSummary {
  const { reserveRoster, calendarWeek, youthGrowthMultiplier } = params;

  if (reserveRoster.length === 0) {
    return {
      updatedReserveRoster: [],
      reserveResultText: 'Tidak ada jadwal laga tim cadangan pekan ini.',
    };
  }

  const fitReserves = reserveRoster.filter(
    (p) =>
      (p.injuryMatchesRemaining ?? 0) === 0 &&
      (p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0) === 0
  );

  const avgOvr =
    fitReserves.length > 0
      ? fitReserves.reduce((s, p) => s + p.overall, 0) / fitReserves.length
      : 68;

  const reserveGoalsFor = Math.max(
    0,
    Math.min(4, Math.floor(((avgOvr - 62) / 6 + (calendarWeek % 3)) * 0.85))
  );
  const reserveGoalsAgainst = Math.max(0, (calendarWeek * 7) % 3);

  let standoutYouth: DynastyPlayerEntity | undefined;
  let bestRating = 0;

  const updatedReserveRoster = reserveRoster.map((p, idx) => {
    const isFit =
      (p.injuryMatchesRemaining ?? 0) === 0 &&
      (p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0) === 0;
    if (!isFit) return p;

    const played = idx < 11;
    if (!played) return p;

    const matchRating = round2(
      clamp(
        6.3 + (p.overall - 65) * 0.05 + ((calendarWeek + idx) % 4) * 0.25,
        5.8,
        8.9
      )
    );
    const isAttackerOrMidfielder = ![
      'GK',
      'CB',
      'LB',
      'RB',
      'LWB',
      'RWB',
    ].includes(p.primaryPosition);
    const scored =
      isAttackerOrMidfielder &&
      reserveGoalsFor > 0 &&
      (calendarWeek + idx) % 4 === 0
        ? 1
        : 0;

    if (matchRating > bestRating && p.age <= 21) {
      bestRating = matchRating;
      standoutYouth = p;
    }

    // Pertumbuhan organik tambahan bila tampil gemilang (rating >= 7.8) di tim cadangan
    let nextOvr = p.overall;
    const cap = p.potential ?? Math.min(94, p.overall + 6);
    if (
      p.age <= 21 &&
      matchRating >= 7.8 &&
      calendarWeek % 6 === 0 &&
      nextOvr < cap &&
      youthGrowthMultiplier >= 1.0
    ) {
      nextOvr += 1;
    }

    const prevReserveStats = p.reserveStats ?? {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 0,
    };
    const nextApps = prevReserveStats.appearances + 1;
    const nextAvgRating =
      prevReserveStats.appearances > 0
        ? round2(
            (prevReserveStats.averageRating * prevReserveStats.appearances +
              matchRating) /
              nextApps
          )
        : matchRating;

    return {
      ...p,
      overall: nextOvr,
      reserveStats: {
        ...prevReserveStats,
        appearances: nextApps,
        goals: prevReserveStats.goals + scored,
        cleanSheets:
          prevReserveStats.cleanSheets +
          (p.primaryPosition === 'GK' && reserveGoalsAgainst === 0 ? 1 : 0),
        averageRating: nextAvgRating,
      },
    };
  });

  const reserveResultText = `Laga Tim Cadangan Pekan ${calendarWeek}: Skor ${reserveGoalsFor}-${reserveGoalsAgainst}${
    standoutYouth ? ` · Bintang muda menonjol: ${standoutYouth.name}` : ''
  }.`;

  return {
    updatedReserveRoster,
    reserveResultText,
    standoutYouthName: standoutYouth?.name,
  };
}

// ============================================================================
// 5. RESET STATISTIK KARTU & KEBERSIHAN SKUAD ANTAR-MUSIM (BUG-04)
// ============================================================================
export function executeNewSeasonTransitionReset(club: ClubEntity): ClubEntity {
  const resetPlayerForNewSeason = (
    p: DynastyPlayerEntity
  ): DynastyPlayerEntity => {
    const rawSusp =
      p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0;
    // Sanksi akumulasi kartu kuning berakhir di pergantian musim; kartu merah berat tetap berlaku jika masih tersisa
    const keptSusp = rawSusp > 1 ? rawSusp : 0;

    return {
      ...p,
      yellowCardsAccumulated: 0,
      yellowCardsSeason: 0,
      redCardsSeason: 0,
      suspendedMatchesRemaining: keptSusp,
      suspensionMatchesRemaining: keptSusp,
      stamina: 100,
      reserveStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 0,
      },
    };
  };

  return {
    ...club,
    roster: club.roster.map(resetPlayerForNewSeason),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(
      resetPlayerForNewSeason
    ),
  };
}

// ============================================================================
// 6. PEMBERSIH TEKS AMAN (BUG-06) & PEMANGKAS PENYIMPANAN OFFLINE (BUG-07)
// ============================================================================
export function sanitizeDisplayTextSafe(rawText: string): string {
  return rawText
    .replace(/\{[a-zA-Z0-9_]+\}/g, '')
    .replace(/\b(payload|state|schema|templateId|delta)\b/gi, '')
    .replace(/\bxG\b/g, 'peluang gol')
    .replace(/\bOVR\b/g, 'kemampuan')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function pruneOfflineCareerStoragePayload<
  T extends {
    newsFeed?: unknown[];
    publishedNewsTemplateIds?: string[];
    usedPressQuestionIds?: string[];
    dynamicRivalries?: unknown[];
    matchHistory?: unknown[];
  },
>(saveData: T): T {
  return {
    ...saveData,
    newsFeed: Array.isArray(saveData.newsFeed)
      ? saveData.newsFeed.slice(0, 35)
      : saveData.newsFeed,
    publishedNewsTemplateIds: Array.isArray(saveData.publishedNewsTemplateIds)
      ? saveData.publishedNewsTemplateIds.slice(-45)
      : saveData.publishedNewsTemplateIds,
    usedPressQuestionIds: Array.isArray(saveData.usedPressQuestionIds)
      ? saveData.usedPressQuestionIds.slice(-25)
      : saveData.usedPressQuestionIds,
    dynamicRivalries: Array.isArray(saveData.dynamicRivalries)
      ? saveData.dynamicRivalries.slice(0, 12)
      : saveData.dynamicRivalries,
    matchHistory: Array.isArray(saveData.matchHistory)
      ? saveData.matchHistory.slice(-38)
      : saveData.matchHistory,
  };
}
