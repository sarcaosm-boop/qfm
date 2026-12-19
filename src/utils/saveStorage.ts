// src/utils/saveStorage.ts

import {
  AllTimeHeadToHeadRecord,
  Player,
  validateSelectedTacticalLoadout,
} from '../engine/quantumEngine';
import {
  ClubState,
  computeLeagueStandings,
  createEmptyLeagueHistory,
  pickDefaultClubCaptains,
} from '../engine/seasonEngine';
import { GameState, SaveSlotSummary } from '../types/game';
import { getClubAverageOvr } from './clubVisuals';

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
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(ALL_TIME_H2H_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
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
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ALL_TIME_H2H_KEY, JSON.stringify(records));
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

  const normalizedPlayers: Record<string, Player> = {};
  for (const [id, rawP] of Object.entries(parsed.players)) {
    normalizedPlayers[id] = {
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
  }

  const allFormationsList = Object.values(parsed.formations);
  const allStrategiesList = Object.values(parsed.strategies);
  const normalizedClubs: Record<string, ClubState> = {};
  for (const [cid, rawC] of Object.entries(parsed.clubs)) {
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
      captainId:
        rawC.captainId && normalizedPlayers[rawC.captainId]
          ? rawC.captainId
          : fallbackCaps.captainId,
      viceCaptainId:
        rawC.viceCaptainId && normalizedPlayers[rawC.viceCaptainId]
          ? rawC.viceCaptainId
          : fallbackCaps.viceCaptainId,
    };
  }

  const baseHistory = createEmptyLeagueHistory(normalizedClubs);
  const rawHistory = parsed.leagueHistory;
  const committedKeys = Array.isArray(parsed.committedMatchweekKeys)
    ? parsed.committedMatchweekKeys
    : Array.isArray(rawHistory?.committedMatchweekKeys)
      ? rawHistory!.committedMatchweekKeys!
      : [];

  return {
    ...(parsed as GameState),
    clubs: normalizedClubs,
    players: normalizedPlayers,
    gachaClubCandidateIds: parsed.gachaClubCandidateIds ?? [],
    lastWeekResults: parsed.lastWeekResults ?? [],
    lastAiTransferLogs: parsed.lastAiTransferLogs ?? [],
    committedMatchweekKeys: committedKeys,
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
    state.screen === 'DASHBOARD' || state.screen === 'OFFSEASON'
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
    window.localStorage.setItem(slotKey, JSON.stringify(envelope));
    window.localStorage.setItem(`${slotKey}${META_SUFFIX}`, JSON.stringify(summary));
    return summary;
  } catch {
    return null;
  }
}

export function readSaveSlotSummary(slotKey: string): SaveSlotSummary | null {
  try {
    const metaRaw = window.localStorage.getItem(`${slotKey}${META_SUFFIX}`);
    if (metaRaw) {
      return JSON.parse(metaRaw) as SaveSlotSummary;
    }
    const raw = window.localStorage.getItem(slotKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSaveEnvelope;
    return parsed.summary ?? null;
  } catch {
    return null;
  }
}

export function readSaveSlotState(slotKey: string): GameState | null {
  try {
    const raw = window.localStorage.getItem(slotKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSaveEnvelope | Partial<GameState>;
    const candidateState =
      'state' in parsed && parsed.state ? parsed.state : (parsed as Partial<GameState>);
    return normalizeLoadedGameState(candidateState);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotKey: string): void {
  try {
    window.localStorage.removeItem(slotKey);
    window.localStorage.removeItem(`${slotKey}${META_SUFFIX}`);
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
