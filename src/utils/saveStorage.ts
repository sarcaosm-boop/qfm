// src/utils/saveStorage.ts

import {
  AllTimeHeadToHeadRecord,
  Coach,
  Player,
  getClubPhilosophyProfile,
  getClubSupporterProfile,
  validateSelectedTacticalLoadout,
} from '../engine/quantumEngine';
import {
  ClubState,
  computeLeagueStandings,
  createEmptyLeagueHistory,
  pickDefaultClubCaptains,
} from '../engine/seasonEngine';
import { ensureClubAtmosphereState } from '../engine/narrativeAdapter';
import {
  assignProportionalClubCbaContracts,
  buildClubProportionalFinances,
  enrichCoachBaselineFields,
  enrichPlayerBaselineFields,
  resolveClubMarketTier,
} from '../engine/cbaCapAndDraftEngine';
import { GameState, SaveSlotSummary } from '../types/game';
import { getClubAverageOvr } from './clubVisuals';
import {
  offlineSaveStorage,
  sanitizeLegacySaveObject,
} from './androidBridge';
import {
  createInitialSeasonCalendar,
  findCalendarWeekForLeagueMatchday,
} from '../engine/footballCalendarEngine';
import { getRealReservePlayersForClub } from '../data/reserveAcademyPoolData';

export const AUTOSAVE_KEY = 'qfm_autosave_v1';
export const ALL_TIME_H2H_KEY = 'qfm_all_time_h2h_v1';
export const MANUAL_SLOT_KEYS = [
  'qfm_manual_slot_1',
  'qfm_manual_slot_2',
  'qfm_manual_slot_3',
] as const;

const META_SUFFIX = '__meta';

export function readAllTimeHeadToHeadStorage(): Record<
  string,
  AllTimeHeadToHeadRecord
> {
  try {
    const parsed = offlineSaveStorage.loadSync<unknown>(ALL_TIME_H2H_KEY, null);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, AllTimeHeadToHeadRecord>;
  } catch {
    return {};
  }
}

export function writeAllTimeHeadToHeadStorage(
  records: Record<string, AllTimeHeadToHeadRecord>
): void {
  try {
    offlineSaveStorage.save(ALL_TIME_H2H_KEY, records);
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

export function mergeAllTimeHeadToHeadMaps(
  primary?: Record<string, AllTimeHeadToHeadRecord>,
  secondary?: Record<string, AllTimeHeadToHeadRecord>
): Record<string, AllTimeHeadToHeadRecord> {
  const merged: Record<string, AllTimeHeadToHeadRecord> = {
    ...(secondary ?? {}),
  };
  for (const [key, rec] of Object.entries(primary ?? {})) {
    const existing = merged[key];
    if (!existing || (rec.totalMatches ?? 0) >= (existing.totalMatches ?? 0)) {
      merged[key] = rec;
    }
  }
  return merged;
}

interface StoredSaveEnvelope {
  summary: SaveSlotSummary;
  state: GameState;
}

export function normalizeLoadedGameState(parsed: Partial<GameState>): GameState | null {
  if (
    !parsed ||
    !parsed.clubs ||
    !parsed.players ||
    !parsed.coaches ||
    !parsed.formations ||
    !parsed.strategies ||
    !parsed.quantumMatrix ||
    !parsed.screen ||
    typeof parsed.season !== 'number' ||
    typeof parsed.currentWeek !== 'number'
  ) {
    return null;
  }

  const normalizedCoaches: Record<string, Coach> = {};
  for (const [cid, rawCoach] of Object.entries(parsed.coaches)) {
    normalizedCoaches[cid] = enrichCoachBaselineFields(rawCoach);
  }

  const usedNumbersByClub: Record<string, Set<number>> = {};
  const normalizedPlayers: Record<string, Player> = {};
  for (const [id, rawP] of Object.entries(parsed.players)) {
    const clubKey = rawP.currentClubId || 'unassigned';
    if (!usedNumbersByClub[clubKey]) {
      usedNumbersByClub[clubKey] = new Set<number>();
    }
    const baseNormalized: Player = {
      ...rawP,
      ovrProgress: rawP.ovrProgress ?? 0,
      form: rawP.form ?? 0,
      morale: rawP.morale ?? 68,
      weeksAtClub: rawP.weeksAtClub ?? 38,
      aggression: rawP.aggression ?? 65,
      seasonMinutes: rawP.seasonMinutes ?? 0,
      seasonSubsOn: rawP.seasonSubsOn ?? 0,
      seasonApps: rawP.seasonApps ?? rawP.seasonAppearances ?? 0,
      seasonAppearances: rawP.seasonAppearances ?? rawP.seasonApps ?? 0,
      suspendedWeeks: rawP.suspendedWeeks ?? rawP.suspendedMatchesRemaining ?? 0,
      suspendedMatchesRemaining:
        rawP.suspendedMatchesRemaining ?? rawP.suspendedWeeks ?? 0,
      activeSuspensionReason: rawP.activeSuspensionReason,
      injuryWeeks: rawP.injuryWeeks ?? rawP.injuredMatchesRemaining ?? 0,
      injuredMatchesRemaining:
        rawP.injuredMatchesRemaining ?? rawP.injuryWeeks ?? 0,
      injuryMatchesRemaining:
        rawP.injuryMatchesRemaining ??
        rawP.injuredMatchesRemaining ??
        rawP.injuryWeeks ??
        0,
      yellowCardsAccumulated:
        rawP.yellowCardsAccumulated ?? rawP.yellowCards ?? 0,
      activeInjuryDiagnosis: rawP.activeInjuryDiagnosis,
      activeInjuryCause: rawP.activeInjuryCause,
      activeInjurySeverity: rawP.activeInjurySeverity,
      rhythmRecoveryMatchesRemaining: rawP.rhythmRecoveryMatchesRemaining ?? 0,
      seasonAssists: rawP.seasonAssists ?? 0,
      seasonSaves: rawP.seasonSaves ?? 0,
      seasonInterceptions: rawP.seasonInterceptions ?? 0,
      seasonClearances: rawP.seasonClearances ?? 0,
      seasonShotsBlocked: rawP.seasonShotsBlocked ?? 0,
      seasonKeyDuelsWon: rawP.seasonKeyDuelsWon ?? 0,
      seasonMotmCount: rawP.seasonMotmCount ?? 0,
      seasonYellowCards: rawP.seasonYellowCards ?? rawP.yellowCards ?? 0,
      seasonRedCards: rawP.seasonRedCards ?? 0,
      seasonBlunders: rawP.seasonBlunders ?? 0,
      seasonRatingSum: rawP.seasonRatingSum ?? (rawP.seasonApps ?? 0) * 6.0,
      seasonAvgRating:
        rawP.seasonAvgRating ??
        ((rawP.seasonApps ?? rawP.seasonAppearances ?? 0) > 0
          ? Number(
              (
                (rawP.seasonRatingSum ??
                  (rawP.seasonApps ?? rawP.seasonAppearances ?? 0) * 6.5) /
                Math.max(1, rawP.seasonApps ?? rawP.seasonAppearances ?? 1)
              ).toFixed(2)
            )
          : 6.5),
      seasonOvrDelta: rawP.seasonOvrDelta ?? 0,
      careerApps: rawP.careerApps ?? rawP.seasonApps ?? 0,
      careerGoals: rawP.careerGoals ?? rawP.seasonGoals ?? 0,
      careerAssists: rawP.careerAssists ?? rawP.seasonAssists ?? 0,
      careerCleanSheets: rawP.careerCleanSheets ?? rawP.seasonCleanSheets ?? 0,
      careerMotm: rawP.careerMotm ?? rawP.seasonMotmCount ?? 0,
      careerAwards: {
        goldenBoot: rawP.careerAwards?.goldenBoot ?? 0,
        goldenGlove: rawP.careerAwards?.goldenGlove ?? 0,
        ballonDor: rawP.careerAwards?.ballonDor ?? 0,
        playmaker: rawP.careerAwards?.playmaker ?? 0,
        defenderOfSeason:
          rawP.careerAwards?.defenderOfSeason ??
          (rawP.careerAwards as unknown as Record<string, number> | undefined)?.defenderOfYear ??
          0,
        midfielderOfSeason:
          rawP.careerAwards?.midfielderOfSeason ??
          (rawP.careerAwards as unknown as Record<string, number> | undefined)?.midfielderOfYear ??
          0,
        youngPlayerOfSeason:
          rawP.careerAwards?.youngPlayerOfSeason ??
          (rawP.careerAwards as unknown as Record<string, number> | undefined)?.youngPlayer ??
          0,
        teamOfTheSeason: rawP.careerAwards?.teamOfTheSeason ?? 0,
      },
    };
    normalizedPlayers[id] = enrichPlayerBaselineFields(
      baseNormalized,
      usedNumbersByClub[clubKey]
    ) as Player;
  }

  const allFormationsList = Object.values(parsed.formations);
  const allStrategiesList = Object.values(parsed.strategies);
  const normalizedClubs: Record<string, ClubState> = {};
  const clubEntries = Object.entries(parsed.clubs);
  for (let clubIdx = 0; clubIdx < clubEntries.length; clubIdx++) {
    const [cid, rawC] = clubEntries[clubIdx];
    const squadIds = [...(rawC.startingXI ?? []), ...(rawC.bench ?? [])];
    const fallbackCaps = pickDefaultClubCaptains(squadIds, normalizedPlayers);
    const loadout = validateSelectedTacticalLoadout({
      selectedFormationIds:
        rawC.selectedFormationIds && rawC.selectedFormationIds.length > 0
          ? rawC.selectedFormationIds
          : rawC.isGamer && (parsed.unlockedFormationIds?.length ?? 0) > 0
            ? parsed.unlockedFormationIds!
            : [rawC.formationId],
      selectedTacticIds:
        rawC.selectedTacticIds && rawC.selectedTacticIds.length > 0
          ? rawC.selectedTacticIds
          : rawC.isGamer && (parsed.unlockedStrategyIds?.length ?? 0) > 0
            ? parsed.unlockedStrategyIds!
            : [rawC.tacticId],
      allFormations: allFormationsList,
      allStrategies: allStrategiesList,
      activeFormationId: rawC.formationId,
      activeStrategyId: rawC.tacticId,
    });
    const clubPlayers = squadIds
      .map((pid) => normalizedPlayers[pid])
      .filter((p): p is Player => Boolean(p));
    const rank = rawC.initialOvrRank ?? 10;
    const anyMissingContract = clubPlayers.some((p) => !p.contract);
    let resolvedFinances = rawC.finances;
    if (clubPlayers.length > 0 && (anyMissingContract || !resolvedFinances)) {
      const allocated = assignProportionalClubCbaContracts({
        club: rawC,
        clubPlayers,
        clubOvrRank: rank,
        seasonYear: parsed.season,
      });
      for (const [pid, contract] of Object.entries(
        allocated.contractsByPlayerId
      )) {
        if (normalizedPlayers[pid] && !normalizedPlayers[pid].contract) {
          normalizedPlayers[pid] = {
            ...normalizedPlayers[pid],
            contract,
          };
        }
      }
      if (!resolvedFinances) {
        resolvedFinances = allocated.finances;
      }
    } else if (!resolvedFinances) {
      resolvedFinances = buildClubProportionalFinances(
        rawC,
        rank,
        parsed.season
      );
    }

    normalizedClubs[cid] = {
      ...rawC,
      formationId: loadout.activeFormation.id,
      tacticId: loadout.activeStrategy.id,
      selectedFormationIds: loadout.selectedFormations.map((f) => f.id),
      selectedTacticIds: loadout.selectedTactics.map((s) => s.id),
      trophyCabinet: rawC.trophyCabinet ?? [],
      recentForm: Array.isArray(rawC.recentForm) ? rawC.recentForm.slice(-5) : [],
      previousRank:
        typeof rawC.previousRank === 'number' ? rawC.previousRank : undefined,
      tacticExposureScore: rawC.tacticExposureScore ?? {},
      reserveIds: Array.isArray(rawC.reserveIds) ? [...rawC.reserveIds] : [],
      reserveAcademyRoster:
        Array.isArray(rawC.reserveAcademyRoster) &&
        rawC.reserveAcademyRoster.length > 0
          ? rawC.reserveAcademyRoster.map((rp) => ({ ...rp }))
          : getRealReservePlayersForClub(
              { id: rawC.id || cid, name: rawC.name },
              clubIdx
            ),
      captainId:
        rawC.captainId && normalizedPlayers[rawC.captainId]
          ? rawC.captainId
          : fallbackCaps.captainId,
      viceCaptainId:
        rawC.viceCaptainId && normalizedPlayers[rawC.viceCaptainId]
          ? rawC.viceCaptainId
          : fallbackCaps.viceCaptainId,
      marketTier: rawC.marketTier ?? resolveClubMarketTier(rank),
      clubDNA:
        rawC.clubDNA ?? getClubPhilosophyProfile(rawC.id, rawC.name),
      supporterFanaticism:
        typeof rawC.supporterFanaticism === 'number'
          ? rawC.supporterFanaticism
          : getClubSupporterProfile(rawC.id, rawC.name).fanaticismIndex,
      finances: resolvedFinances,
      atmosphere: ensureClubAtmosphereState(rawC.atmosphere),
    };
  }

  const baseHistory = createEmptyLeagueHistory(normalizedClubs);
  const rawHistory = parsed.leagueHistory;
  const committedKeys = Array.isArray(parsed.committedMatchweekKeys)
    ? parsed.committedMatchweekKeys
    : Array.isArray(rawHistory?.committedMatchweekKeys)
      ? rawHistory!.committedMatchweekKeys!
      : [];

  const cleanParsed = sanitizeLegacySaveObject({
    ...(parsed as GameState),
    coaches: normalizedCoaches,
    clubs: normalizedClubs,
    players: normalizedPlayers,
  });

  return {
    ...cleanParsed,
    coaches: cleanParsed.coaches,
    clubs: cleanParsed.clubs,
    players: cleanParsed.players,
    lastWeekResults: parsed.lastWeekResults ?? [],
    lastWeekMediaDigest: parsed.lastWeekMediaDigest ?? null,
    lastAiTransferLogs: parsed.lastAiTransferLogs ?? [],
    committedMatchweekKeys: committedKeys,
    calendarState:
      parsed.calendarState ??
      (() => {
        const baseCal = createInitialSeasonCalendar(
          2025 + Math.max(1, parsed.season ?? 1)
        );
        if (parsed.screen === 'OFFSEASON_DYNASTY_WIZARD') {
          return { ...baseCal, currentWeekOfYear: 25 };
        }
        const matchWeek = findCalendarWeekForLeagueMatchday(
          parsed.currentWeek ?? 1
        );
        return {
          ...baseCal,
          currentWeekOfYear: matchWeek.weekOfYear,
          seasonYear:
            matchWeek.weekOfYear <= 28
              ? baseCal.seasonYear + 1
              : baseCal.seasonYear,
        };
      })(),
    leagueHistory: rawHistory
      ? {
          seasonArchives: rawHistory.seasonArchives ?? [],
          allTimeLeagueRecords: {
            ...baseHistory.allTimeLeagueRecords,
            ...(rawHistory.allTimeLeagueRecords ?? {}),
          },
          clubSeasonHistory: {
            ...baseHistory.clubSeasonHistory,
            ...(rawHistory.clubSeasonHistory ?? {}),
          },
          clubAllTimeRecords: {
            ...baseHistory.clubAllTimeRecords,
            ...(rawHistory.clubAllTimeRecords ?? {}),
          },
          currentSeasonBiggestWin: rawHistory.currentSeasonBiggestWin ?? null,
          currentSeasonHighestScoring: rawHistory.currentSeasonHighestScoring ?? null,
          headToHeadHistory: Array.isArray(rawHistory.headToHeadHistory)
            ? rawHistory.headToHeadHistory
            : [],
          allTimeHeadToHead:
            rawHistory.allTimeHeadToHead &&
            typeof rawHistory.allTimeHeadToHead === 'object'
              ? rawHistory.allTimeHeadToHead
              : {},
          committedMatchweekKeys: committedKeys,
          triggeredQuantumEventIds: Array.isArray(
            rawHistory.triggeredQuantumEventIds
          )
            ? rawHistory.triggeredQuantumEventIds
            : [],
          seasonSyncState: rawHistory.seasonSyncState,
          allTimeHallOfFameMilestones: Array.isArray(
            rawHistory.allTimeHallOfFameMilestones
          )
            ? rawHistory.allTimeHallOfFameMilestones
            : [],
        }
      : baseHistory,
  };
}

export function buildSaveSummary(
  state: GameState,
  slotKey: string,
  slotIndex: number
): SaveSlotSummary | null {
  const gamerClub = Object.values(state.clubs).find((c) => c.isGamer);
  if (!gamerClub) return null;

  const standings = computeLeagueStandings(state.clubs);
  const standingRow = standings.find((r) => r.clubId === gamerClub.id);
  const rank =
    state.screen === 'DASHBOARD' ||
    state.screen === 'OFFSEASON' ||
    state.screen === 'OFFSEASON_DYNASTY_WIZARD'
      ? (standingRow?.rank ?? null)
      : null;

  const pool =
    gamerClub.startingXI.length > 0
      ? getClubAverageOvr(gamerClub, state.players)
      : state.draftState?.draftSlots
          ? (() => {
              const picked = state.draftState.draftSlots
                .map((s) => (s.playerId ? state.players[s.playerId] : null))
                .filter((p): p is Player => Boolean(p));
              if (picked.length === 0) return 0;
              return (
                picked.reduce((acc, p) => acc + p.baseOvr, 0) / picked.length
              );
            })()
      : 0;

  return {
    slotKey,
    slotIndex,
    clubId: gamerClub.id,
    clubName: gamerClub.name,
    shortName: gamerClub.shortName,
    season: state.season,
    currentWeek: state.currentWeek,
    screen: state.screen,
    rank,
    avgOvr: Math.round(pool),
    savedAt: new Date().toISOString(),
  };
}

export function writeSaveSlot(
  slotKey: string,
  slotIndex: number,
  state: GameState
): SaveSlotSummary | null {
  try {
    const summary = buildSaveSummary(state, slotKey, slotIndex);
    if (!summary) return null;
    const envelope: StoredSaveEnvelope = { summary, state };
    offlineSaveStorage.save(slotKey, envelope);
    offlineSaveStorage.save(`${slotKey}${META_SUFFIX}`, summary);
    return summary;
  } catch {
    return null;
  }
}

export function readSaveSlotSummary(slotKey: string): SaveSlotSummary | null {
  try {
    const metaParsed = offlineSaveStorage.loadSync<SaveSlotSummary | null>(
      `${slotKey}${META_SUFFIX}`,
      null
    );
    if (metaParsed) return metaParsed;
    const parsed = offlineSaveStorage.loadSync<StoredSaveEnvelope | null>(
      slotKey,
      null
    );
    return parsed?.summary ?? null;
  } catch {
    return null;
  }
}

export function readSaveSlotState(slotKey: string): GameState | null {
  try {
    const parsed = offlineSaveStorage.loadSync<
      StoredSaveEnvelope | Partial<GameState> | null
    >(slotKey, null);
    if (!parsed) return null;
    const candidateState =
      'state' in parsed && parsed.state
        ? parsed.state
        : (parsed as Partial<GameState>);
    return normalizeLoadedGameState(candidateState);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotKey: string): void {
  try {
    offlineSaveStorage.remove(slotKey);
    offlineSaveStorage.remove(`${slotKey}${META_SUFFIX}`);
  } catch {
    // ignore storage errors
  }
}

export function readAllSaveSlotSummaries(): {
  autoSave: SaveSlotSummary | null;
  manualSlots: Array<SaveSlotSummary | null>;
} {
  return {
    autoSave: readSaveSlotSummary(AUTOSAVE_KEY),
    manualSlots: MANUAL_SLOT_KEYS.map((key) => readSaveSlotSummary(key)),
  };
}

/**
 * Memulihkan seluruh slot simpanan dan riwayat H2H dari Android Native Preferences
 * ke localStorage saat aplikasi APK dibuka kembali.
 */
export async function hydrateAllSavesFromNative(): Promise<boolean> {
  const keysToHydrate: string[] = [
    ALL_TIME_H2H_KEY,
    AUTOSAVE_KEY,
    `${AUTOSAVE_KEY}${META_SUFFIX}`,
    ...MANUAL_SLOT_KEYS,
    ...MANUAL_SLOT_KEYS.map((k) => `${k}${META_SUFFIX}`),
  ];

  const results = await Promise.all(
    keysToHydrate.map((key) => offlineSaveStorage.hydrateFromNative(key))
  );
  return results.some((val) => val !== null);
}
