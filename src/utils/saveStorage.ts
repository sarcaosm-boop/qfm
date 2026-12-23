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
  toDynastyCoachEntity,
} from '../engine/cbaCapAndDraftEngine';
import { GameState, SaveSlotSummary } from '../types/game';
import {
  UNIFIED_HISTORY_LIMITS,
  compactEventCooldownMap,
  dedupeUniqueTraitCodes,
} from '../engine/quantumPitchUnifiedIntegration';
import { getClubAverageOvr } from './clubVisuals';
import {
  offlineSaveStorage,
  sanitizeLegacySaveObject,
} from './androidBridge';
import { ensureFreeAgentCoachesSeeded } from '../data/freeAgentCoaches25';
import {
  createInitialSeasonCalendar,
  findCalendarWeekForLeagueMatchday,
} from '../engine/footballCalendarEngine';
import { getRealReservePlayersForClub } from '../data/reserveAcademyPoolData';
import { createInitialReserveLeagueState } from '../engine/reserveAcademyEngine';
import {
  ensureIndexedDbReady,
  idbGetCached,
  idbGetItem,
} from './indexedDbStorage';
import { generateUniqueCareerSeed } from '../engine/careerSeedAndMatchLockEngine';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';
import {
  normalizeLegacyTraitIds,
  pruneOfflineCareerStoragePayload,
  resolveUnifiedTraitDefinition,
} from '../engine/seasonResetReservesAndLegacyBridge';

export const AUTOSAVE_KEY = 'qfm_autosave_v1';
export const ALL_TIME_H2H_KEY = 'qfm_all_time_h2h_v1';
export const MANUAL_SLOT_KEYS = [
  'qfm_manual_slot_1',
  'qfm_manual_slot_2',
  'qfm_manual_slot_3',
] as const;

const META_SUFFIX = '__meta';

export function readAllTimeHeadToHeadStorageCached(): Record<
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

export async function readAllTimeHeadToHeadStorage(): Promise<
  Record<string, AllTimeHeadToHeadRecord>
> {
  try {
    await ensureIndexedDbReady();
    const parsed = await idbGetItem<unknown>(ALL_TIME_H2H_KEY);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, AllTimeHeadToHeadRecord>;
  } catch {
    return {};
  }
}

export async function writeAllTimeHeadToHeadStorage(
  records: Record<string, AllTimeHeadToHeadRecord>
): Promise<void> {
  try {
    await offlineSaveStorage.saveAsync(ALL_TIME_H2H_KEY, records);
  } catch {
    // Abaikan error penyimpanan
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

function normalizeSavedTraitArray(
  traits?: DynamicTrait[]
): DynamicTrait[] | undefined {
  if (!Array.isArray(traits) || traits.length === 0) return traits;
  const seen = new Set<string>();
  const normalized: DynamicTrait[] = [];
  for (const trait of traits) {
    const [mappedId] = normalizeLegacyTraitIds([trait.id]);
    if (!mappedId || seen.has(mappedId)) continue;
    seen.add(mappedId);
    const def = resolveUnifiedTraitDefinition(mappedId);
    normalized.push({
      ...trait,
      id: mappedId,
      name: def?.name ?? trait.name,
      polarity: def?.polarity ?? trait.polarity,
      description: def?.description ?? trait.description,
    });
  }
  return normalized;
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
    const enriched = enrichCoachBaselineFields(rawCoach);
    normalizedCoaches[cid] = enriched.traits
      ? { ...enriched, traits: normalizeSavedTraitArray(enriched.traits) }
      : enriched;
  }
  const seededCoaches = ensureFreeAgentCoachesSeeded(
    normalizedCoaches,
    parsed.clubs as Record<string, { coachId?: string }>
  );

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
    const enrichedPlayer = enrichPlayerBaselineFields(
      baseNormalized,
      usedNumbersByClub[clubKey]
    ) as Player;
    normalizedPlayers[id] = enrichedPlayer.traits
      ? {
          ...enrichedPlayer,
          traits: normalizeSavedTraitArray(enrichedPlayer.traits),
        }
      : enrichedPlayer;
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
          ? rawC.reserveAcademyRoster.map((rp) => ({
              ...rp,
              traits: normalizeSavedTraitArray(rp.traits),
            }))
          : getRealReservePlayersForClub(
              { id: rawC.id || cid, name: rawC.name },
              clubIdx
            ),
      presidentTraits: normalizeSavedTraitArray(rawC.presidentTraits),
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
    coaches: seededCoaches,
    clubs: normalizedClubs,
    players: normalizedPlayers,
  });

  const gamerClubNormalized = Object.values(normalizedClubs).find(
    (c) => c.isGamer
  );
  const resolvedCareerSeed =
    typeof cleanParsed.careerSeed === 'number' &&
    Number.isFinite(cleanParsed.careerSeed) &&
    cleanParsed.careerSeed > 0
      ? Math.floor(cleanParsed.careerSeed)
      : generateUniqueCareerSeed(gamerClubNormalized?.id ?? 'default_club');
  const resolvedCareerId =
    typeof cleanParsed.careerId === 'string' &&
    cleanParsed.careerId.trim().length > 0
      ? cleanParsed.careerId
      : `career_${gamerClubNormalized?.id ?? 'default'}_${resolvedCareerSeed}`;

  return {
    ...cleanParsed,
    careerSeed: resolvedCareerSeed,
    careerId: resolvedCareerId,
    coaches: cleanParsed.coaches,
    clubs: cleanParsed.clubs,
    players: cleanParsed.players,
    lastWeekResults: parsed.lastWeekResults ?? [],
    lastWeekMediaDigest: parsed.lastWeekMediaDigest ?? null,
    lastAiTransferLogs: parsed.lastAiTransferLogs ?? [],
    committedMatchweekKeys: committedKeys,
    conditionalEventState: parsed.conditionalEventState
      ? {
          activeChoiceEvent:
            parsed.conditionalEventState.activeChoiceEvent ?? null,
          resolvedChoiceOutcome:
            parsed.conditionalEventState.resolvedChoiceOutcome ?? null,
          activeInfoEvents: Array.isArray(
            parsed.conditionalEventState.activeInfoEvents
          )
            ? parsed.conditionalEventState.activeInfoEvents
            : [],
          lastTriggeredWeekByEventId: compactEventCooldownMap(
            parsed.conditionalEventState.lastTriggeredWeekByEventId &&
              typeof parsed.conditionalEventState.lastTriggeredWeekByEventId ===
                'object'
              ? parsed.conditionalEventState.lastTriggeredWeekByEventId
              : {},
            typeof parsed.conditionalEventState.totalCalendarWeeksElapsed ===
              'number'
              ? parsed.conditionalEventState.totalCalendarWeeksElapsed
              : Math.max(0, ((parsed.season ?? 1) - 1) * 52 + (parsed.currentWeek ?? 1))
          ),
          recentEventHistory: Array.isArray(
            parsed.conditionalEventState.recentEventHistory
          )
            ? parsed.conditionalEventState.recentEventHistory.slice(
                0,
                UNIFIED_HISTORY_LIMITS.MAX_EVENT_HISTORY
              )
            : [],
          totalCalendarWeeksElapsed:
            typeof parsed.conditionalEventState.totalCalendarWeeksElapsed ===
            'number'
              ? parsed.conditionalEventState.totalCalendarWeeksElapsed
              : Math.max(0, ((parsed.season ?? 1) - 1) * 52 + (parsed.currentWeek ?? 1)),
        }
      : {
          activeChoiceEvent: null,
          resolvedChoiceOutcome: null,
          activeInfoEvents: [],
          lastTriggeredWeekByEventId: {},
          recentEventHistory: [],
          totalCalendarWeeksElapsed: Math.max(
            0,
            ((parsed.season ?? 1) - 1) * 52 + (parsed.currentWeek ?? 1)
          ),
        },
    publishedMediaNews: Array.isArray(parsed.publishedMediaNews)
      ? parsed.publishedMediaNews.slice(0, UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED)
      : [],
    publishedMediaTemplateIds: Array.isArray(parsed.publishedMediaTemplateIds)
      ? dedupeUniqueTraitCodes(parsed.publishedMediaTemplateIds).slice(
          -UNIFIED_HISTORY_LIMITS.MAX_PUBLISHED_TEMPLATE_IDS
        )
      : [],
    activeDispute:
      parsed.activeDispute && typeof parsed.activeDispute === 'object'
        ? parsed.activeDispute
        : null,
    lastDisputeWeekByTemplate:
      parsed.lastDisputeWeekByTemplate &&
      typeof parsed.lastDisputeWeekByTemplate === 'object' &&
      !Array.isArray(parsed.lastDisputeWeekByTemplate)
        ? { ...parsed.lastDisputeWeekByTemplate }
        : {},
    dynamicRivalries: Array.isArray(parsed.dynamicRivalries)
      ? parsed.dynamicRivalries.slice(0, 12)
      : [],
    usedPressQuestionIds: Array.isArray(parsed.usedPressQuestionIds)
      ? dedupeUniqueTraitCodes(parsed.usedPressQuestionIds).slice(-30)
      : [],
    pendingPressQuestions: Array.isArray(parsed.pendingPressQuestions)
      ? parsed.pendingPressQuestions.slice(0, 2)
      : [],
    lastFinancialLedger:
      parsed.lastFinancialLedger &&
      typeof parsed.lastFinancialLedger === 'object'
        ? parsed.lastFinancialLedger
        : null,
    cashTransferHistory: Array.isArray(parsed.cashTransferHistory)
      ? parsed.cashTransferHistory.slice(0, 40)
      : [],
    activeCashOffers: Array.isArray(parsed.activeCashOffers)
      ? parsed.activeCashOffers.slice(0, 12)
      : [],
    listedForSalePlayerIds: Array.isArray(parsed.listedForSalePlayerIds)
      ? parsed.listedForSalePlayerIds.slice(0, 25)
      : [],
    recentRefereeScrutinyLog: Array.isArray(parsed.recentRefereeScrutinyLog)
      ? parsed.recentRefereeScrutinyLog.slice(0, 15)
      : [],
    refereePool25: Array.isArray(parsed.refereePool25)
      ? parsed.refereePool25.slice(0, 25)
      : undefined,
    refereeLastMatchweekById:
      parsed.refereeLastMatchweekById &&
      typeof parsed.refereeLastMatchweekById === 'object' &&
      !Array.isArray(parsed.refereeLastMatchweekById)
        ? { ...parsed.refereeLastMatchweekById }
        : {},
    lastCoachRotationReport:
      parsed.lastCoachRotationReport &&
      typeof parsed.lastCoachRotationReport === 'object'
        ? parsed.lastCoachRotationReport
        : null,
    coachMarketHistory: Array.isArray(parsed.coachMarketHistory)
      ? parsed.coachMarketHistory.slice(0, 40)
      : [],
    coachLastFiredWeekByClubId:
      parsed.coachLastFiredWeekByClubId &&
      typeof parsed.coachLastFiredWeekByClubId === 'object' &&
      !Array.isArray(parsed.coachLastFiredWeekByClubId)
        ? { ...parsed.coachLastFiredWeekByClubId }
        : {},
    inauguralDraftSession:
      parsed.inauguralDraftSession &&
      typeof parsed.inauguralDraftSession === 'object'
        ? (() => {
            const session = parsed.inauguralDraftSession;
            const draftedIds = new Set(
              (session.clubs ?? [])
                .map((c) => c.coach?.id)
                .filter((id): id is string => Boolean(id))
            );
            const existingIds = new Set(
              (session.availableCoaches ?? []).map((c) => c.id)
            );
            const missingCoaches = Object.values(seededCoaches)
              .filter(
                (c) =>
                  !c.isInterim &&
                  !draftedIds.has(c.id) &&
                  !existingIds.has(c.id)
              )
              .map((c) => toDynastyCoachEntity(c));
            if (missingCoaches.length === 0) return session;
            return {
              ...session,
              availableCoaches: [
                ...(session.availableCoaches ?? []),
                ...missingCoaches,
              ].sort((a, b) => b.tacticalRating - a.tacticalRating),
            };
          })()
        : parsed.inauguralDraftSession ?? null,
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
    reserveLeagueState:
      parsed.reserveLeagueState ??
      createInitialReserveLeagueState(
        Object.values(normalizedClubs).map((c) => ({
          id: c.id,
          name: c.name,
          shortName: c.shortName,
          presidentName: c.presidentName ?? 'Presiden Klub',
          stadiumName: c.stadiumName ?? `${c.name} Arena`,
          stadiumCapacity: c.stadiumCapacity ?? 45000,
          marketTier: c.marketTier ?? 'MID_TABLE',
          clubDNA: c.clubDNA?.clubDnaLabel ?? 'Keseimbangan Taktis Eropa',
          preferredFormations: c.preferredFormations ?? ['4-3-3'],
          supporterFanaticism: c.supporterFanaticism ?? 75,
          coach: null,
          roster: [],
          reserveAcademyRoster: c.reserveAcademyRoster ?? [],
          finances: c.finances!,
          atmosphere: ensureClubAtmosphereState(c.atmosphere),
        })),
        2025 + Math.max(1, parsed.season ?? 1)
      ),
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

/**
 * Membersihkan, memadatkan, dan mencegah duplikasi log riwayat laga yang berlebihan
 * sebelum state ditulis ke IndexedDB atau diekspor ke JSON.
 */
export function compactGameStateForStorage(state: GameState): GameState {
  // 1. Deduplikasi hasil pekan terakhir & pangkas log siaran live/trace per laga
  const seenResultPairs = new Set<string>();
  const compactedLastWeekResults = [];
  for (const res of state.lastWeekResults ?? []) {
    const pairKey = `${res.homeClubId}_${res.awayClubId}`;
    if (seenResultPairs.has(pairKey)) continue;
    seenResultPairs.add(pairKey);
    compactedLastWeekResults.push({
      ...res,
      intervalTraces: [],
      matchLedger: [],
      tacticalShifts: [],
      threePhaseBroadcast: res.threePhaseBroadcast
        ? {
            ...res.threePhaseBroadcast,
            phase2LiveMatch: {
              ...res.threePhaseBroadcast.phase2LiveMatch,
              entries: [],
            },
          }
        : res.threePhaseBroadcast,
    });
    if (compactedLastWeekResults.length >= 10) break;
  }

  // 2. Deduplikasi riwayat head-to-head musim berjalan & kunci pekan terkunci
  const seenH2hKeys = new Set<string>();
  const dedupedH2hHistory = [];
  for (const m of state.leagueHistory.headToHeadHistory ?? []) {
    const h2hKey = `${m.matchweek}_${m.homeClubId}_${m.awayClubId}`;
    if (seenH2hKeys.has(h2hKey)) continue;
    seenH2hKeys.add(h2hKey);
    dedupedH2hHistory.push(m);
  }

  const dedupedCommittedWeeks = Array.from(
    new Set(state.committedMatchweekKeys ?? [])
  );

  // 3. Deduplikasi & batasi log transfer AI, log draft, serta log evolusi trait
  const seenTransferKeys = new Set<string>();
  const dedupedTransferLogs = [];
  for (const log of state.lastAiTransferLogs ?? []) {
    const tKey = `${log.clubAId}_${log.clubBId}_${log.playerFromA}_${log.playerFromB}`;
    if (seenTransferKeys.has(tKey)) continue;
    seenTransferKeys.add(tKey);
    dedupedTransferLogs.push(log);
  }
  const boundedTransferLogs = dedupedTransferLogs.slice(-80);

  const compactedDraftState = state.draftState
    ? {
        ...state.draftState,
        logs: state.draftState.logs.slice(-60),
      }
    : null;

  // 4. Deduplikasi hasil Liga Cadangan & pangkas buku besar keuangan klub
  const compactedReserveState = state.reserveLeagueState
    ? (() => {
        const seenResKeys = new Set<string>();
        const dedupedRes = [];
        for (const r of state.reserveLeagueState.recentResults ?? []) {
          const rKey = `${r.matchday}_${r.homeClubId}_${r.awayClubId}`;
          if (seenResKeys.has(rKey)) continue;
          seenResKeys.add(rKey);
          dedupedRes.push(r);
          if (dedupedRes.length >= 60) break;
        }
        return {
          ...state.reserveLeagueState,
          recentResults: dedupedRes,
        };
      })()
    : undefined;

  const compactedClubs: Record<string, ClubState> = {};
  for (const [cid, club] of Object.entries(state.clubs)) {
    if (club.finances?.ledgerHistory && club.finances.ledgerHistory.length > 120) {
      compactedClubs[cid] = {
        ...club,
        finances: {
          ...club.finances,
          ledgerHistory: club.finances.ledgerHistory.slice(-120),
        },
      };
    } else {
      compactedClubs[cid] = club;
    }
  }

  const prunedPayload = pruneOfflineCareerStoragePayload({
    newsFeed: Array.isArray(state.publishedMediaNews)
      ? state.publishedMediaNews
      : [],
    publishedNewsTemplateIds: Array.isArray(state.publishedMediaTemplateIds)
      ? state.publishedMediaTemplateIds
      : [],
    usedPressQuestionIds: Array.isArray(state.usedPressQuestionIds)
      ? state.usedPressQuestionIds
      : [],
    dynamicRivalries: Array.isArray(state.dynamicRivalries)
      ? state.dynamicRivalries
      : [],
    matchHistory: dedupedH2hHistory,
  });

  return {
    ...state,
    clubs: compactedClubs,
    lastWeekResults: compactedLastWeekResults,
    committedMatchweekKeys: dedupedCommittedWeeks,
    lastAiTransferLogs: boundedTransferLogs,
    draftState: compactedDraftState,
    lastTraitEvolutionEvents: state.lastTraitEvolutionEvents?.slice(-40),
    reserveLeagueState: compactedReserveState,
    conditionalEventState: state.conditionalEventState
      ? {
          ...state.conditionalEventState,
          lastTriggeredWeekByEventId: compactEventCooldownMap(
            state.conditionalEventState.lastTriggeredWeekByEventId,
            state.conditionalEventState.totalCalendarWeeksElapsed ??
              Math.max(0, (state.season - 1) * 52 + state.currentWeek)
          ),
          recentEventHistory: (
            state.conditionalEventState.recentEventHistory ?? []
          ).slice(0, UNIFIED_HISTORY_LIMITS.MAX_EVENT_HISTORY),
        }
      : undefined,
    publishedMediaNews: (
      prunedPayload.newsFeed ?? []
    ) as GameState['publishedMediaNews'],
    publishedMediaTemplateIds: (
      prunedPayload.publishedNewsTemplateIds ?? []
    ).slice(-UNIFIED_HISTORY_LIMITS.MAX_PUBLISHED_TEMPLATE_IDS),
    activeDispute: state.activeDispute ?? null,
    lastDisputeWeekByTemplate: state.lastDisputeWeekByTemplate ?? {},
    dynamicRivalries: (
      prunedPayload.dynamicRivalries ?? []
    ) as GameState['dynamicRivalries'],
    usedPressQuestionIds: prunedPayload.usedPressQuestionIds ?? [],
    pendingPressQuestions: Array.isArray(state.pendingPressQuestions)
      ? state.pendingPressQuestions.slice(0, 2)
      : [],
    lastFinancialLedger: state.lastFinancialLedger ?? null,
    cashTransferHistory: Array.isArray(state.cashTransferHistory)
      ? state.cashTransferHistory.slice(0, 40)
      : [],
    activeCashOffers: Array.isArray(state.activeCashOffers)
      ? state.activeCashOffers.slice(0, 12)
      : [],
    listedForSalePlayerIds: Array.isArray(state.listedForSalePlayerIds)
      ? state.listedForSalePlayerIds.slice(0, 25)
      : [],
    recentRefereeScrutinyLog: Array.isArray(state.recentRefereeScrutinyLog)
      ? state.recentRefereeScrutinyLog.slice(0, 15)
      : [],
    refereePool25: Array.isArray(state.refereePool25)
      ? state.refereePool25.slice(0, 25)
      : undefined,
    refereeLastMatchweekById: state.refereeLastMatchweekById ?? {},
    lastCoachRotationReport: state.lastCoachRotationReport ?? null,
    leagueHistory: {
      ...state.leagueHistory,
      headToHeadHistory: (
        prunedPayload.matchHistory ?? dedupedH2hHistory
      ) as GameState['leagueHistory']['headToHeadHistory'],
      committedMatchweekKeys: dedupedCommittedWeeks,
    },
  };
}

function extractSummaryFromRawSlot(
  raw: unknown,
  slotKey: string
): SaveSlotSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.summary && typeof obj.summary === 'object') {
    const s = obj.summary as Record<string, unknown>;
    if (typeof s.clubName === 'string' && typeof s.season === 'number') {
      return obj.summary as SaveSlotSummary;
    }
    if (typeof s.userClubName === 'string') {
      const payload = (obj.payload ?? obj.state) as
        | Partial<GameState>
        | undefined;
      const gamerClub = payload?.clubs
        ? Object.values(payload.clubs).find((c) => c?.isGamer)
        : undefined;
      return {
        slotKey,
        slotIndex:
          slotKey === AUTOSAVE_KEY
            ? 0
            : Math.max(
                1,
                MANUAL_SLOT_KEYS.indexOf(
                  slotKey as (typeof MANUAL_SLOT_KEYS)[number]
                ) + 1
              ),
        clubId: gamerClub?.id ?? '',
        clubName: String(s.userClubName),
        shortName: gamerClub?.shortName ?? String(s.userClubName).slice(0, 3).toUpperCase(),
        season: Number(s.seasonYear ?? 1),
        currentWeek: Number(s.currentWeek ?? 1),
        screen: (payload?.screen as GameState['screen']) ?? 'DASHBOARD',
        rank: null,
        avgOvr: 0,
        savedAt:
          typeof obj.savedAtIso === 'string'
            ? obj.savedAtIso
            : new Date().toISOString(),
      };
    }
  }
  return null;
}

export async function writeSaveSlot(
  slotKey: string,
  slotIndex: number,
  state: GameState
): Promise<SaveSlotSummary | null> {
  try {
    await ensureIndexedDbReady();
    const compactedState = compactGameStateForStorage(state);
    const summary = buildSaveSummary(compactedState, slotKey, slotIndex);
    if (!summary) return null;
    const envelope: StoredSaveEnvelope = { summary, state: compactedState };
    await Promise.all([
      offlineSaveStorage.saveAsync(slotKey, envelope),
      offlineSaveStorage.saveAsync(`${slotKey}${META_SUFFIX}`, summary),
    ]);
    return summary;
  } catch {
    return null;
  }
}

export function readSaveSlotSummaryCached(
  slotKey: string
): SaveSlotSummary | null {
  try {
    const metaParsed = idbGetCached<SaveSlotSummary | null>(
      `${slotKey}${META_SUFFIX}`,
      null
    );
    if (metaParsed) return metaParsed;
    const parsed = idbGetCached<unknown>(slotKey, null);
    return extractSummaryFromRawSlot(parsed, slotKey);
  } catch {
    return null;
  }
}

export async function readSaveSlotSummary(
  slotKey: string
): Promise<SaveSlotSummary | null> {
  try {
    await ensureIndexedDbReady();
    const metaParsed = await idbGetItem<SaveSlotSummary>(
      `${slotKey}${META_SUFFIX}`
    );
    if (metaParsed) return metaParsed;
    const parsed = await idbGetItem<unknown>(slotKey);
    return extractSummaryFromRawSlot(parsed, slotKey);
  } catch {
    return null;
  }
}

export async function readSaveSlotState(
  slotKey: string
): Promise<GameState | null> {
  try {
    await ensureIndexedDbReady();
    const parsed = await idbGetItem<
      | StoredSaveEnvelope
      | { payload?: Partial<GameState> }
      | Partial<GameState>
      | null
    >(slotKey);
    if (!parsed) return null;
    const candidateState =
      'state' in parsed && parsed.state
        ? parsed.state
        : 'payload' in parsed && parsed.payload
          ? parsed.payload
          : (parsed as Partial<GameState>);
    return normalizeLoadedGameState(candidateState);
  } catch {
    return null;
  }
}

export async function deleteSaveSlot(slotKey: string): Promise<void> {
  try {
    await Promise.all([
      offlineSaveStorage.removeAsync(slotKey),
      offlineSaveStorage.removeAsync(`${slotKey}${META_SUFFIX}`),
    ]);
  } catch {
    // ignore storage errors
  }
}

export function readAllSaveSlotSummariesCached(): {
  autoSave: SaveSlotSummary | null;
  manualSlots: Array<SaveSlotSummary | null>;
} {
  return {
    autoSave: readSaveSlotSummaryCached(AUTOSAVE_KEY),
    manualSlots: MANUAL_SLOT_KEYS.map((key) =>
      readSaveSlotSummaryCached(key)
    ),
  };
}

export async function readAllSaveSlotSummaries(): Promise<{
  autoSave: SaveSlotSummary | null;
  manualSlots: Array<SaveSlotSummary | null>;
}> {
  await ensureIndexedDbReady();
  const [autoSave, ...manualSlots] = await Promise.all([
    readSaveSlotSummary(AUTOSAVE_KEY),
    ...MANUAL_SLOT_KEYS.map((key) => readSaveSlotSummary(key)),
  ]);
  return {
    autoSave,
    manualSlots,
  };
}

/**
 * Memulihkan seluruh slot simpanan dan riwayat H2H dari Android Native Preferences
 * ke IndexedDB saat aplikasi APK dibuka kembali.
 */
export async function hydrateAllSavesFromNative(): Promise<boolean> {
  await ensureIndexedDbReady();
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
