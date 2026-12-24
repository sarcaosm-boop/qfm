// src/App.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Home,
  Play,
  Swords,
  Trophy,
  Users,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { createInitialGameDatabase } from './data/database';
import {
  AllTimeHeadToHeadRecord,
  Coach,
  Formation,
  FormationSlot,
  MatchPitchAndWeather,
  MatchSimulationResult,
  Player,
  PositionCode,
  TriggeredQuantumSeasonEvent,
  computeMatchSupporterImpact,
  computeSquadPositionNeeds,
  evaluateClubPhilosophyAlignment,
  evaluateClubRivalry,
  evaluateSeasonHeadToHead,
  getCanonicalPairKey,
  getClubPhilosophyProfile,
  simulateQuantumMatch,
  validateSelectedTacticalLoadout,
} from './engine/quantumEngine';
import {
  type InMatchDisciplineAndMedicalState,
} from './engine/matchDisciplineVarTouchlineEngine';
import {
  type WeeklyFinancialLedger,
} from './engine/organicProgressionAndTraitsEngine';
import {
  getRivalryModifiersForOpponent,
  resolveInternalDisputeChoice,
  type DynamicRivalryRecord,
} from './engine/disputesAndRivalriesEngine';
import {
  buildPreMatchReadinessPacket,
  executeGrandUnifiedWeeklyCycle,
  type CleanUiConditionalEvent,
  type CleanUiNewsItem,
} from './engine/quantumPitchGrandIntegration';
import { CashTransferMarketTab } from './components/CashTransferMarketTab';
import {
  evaluateCashBuyOffer,
  generateIncomingCashOffersForUserClub,
  type CashMarketListing,
  type CashTransferTransactionRecord,
} from './engine/cashTransferMarketEngine';
import {
  assignRotatedMatchReferee,
  generateEuropeanRefereePool25,
  type MatchRefereeScrutinyReport,
} from './engine/refereeScrutinyEngine';
import {
  evaluateAutonomousCoachSquadRotation,
  evaluateCoachSquadRotation,
  type CoachRotationMatchReport,
} from './engine/coachRotationEngine';
import { CoachMarketTab } from './components/CoachMarketTab';
import {
  MAX_COACH_MARKET_HISTORY,
  buildCoachMarketNewsItems,
  fireClubCoach,
  hireCoachForClub,
  isInterimCoach,
  runWeeklyAiCoachMarket,
} from './engine/coachMarketEngine';
import {
  calculateAdjustedPlayerValuation,
  evaluateFinancialSoftLockStatus,
} from './engine/balancingAndAntiExploitEngine';
import { partitionReserveAndYouthRoster } from './engine/squadAndStatsCoreEngine';
import {
  clearMatchSessionLockAfterCompletion,
  generateUniqueCareerSeed,
  lockMatchSessionBeforeKickoff,
  readActiveLockedMatchSession,
  updateMatchSessionCheckpoint,
  type MatchSessionLockRecord,
} from './engine/careerSeedAndMatchLockEngine';
import type { LiveMatchMomentumState } from './data/matchCommentary100Engine';
import { createInitialInMatchDisciplineState } from './engine/matchDisciplineVarTouchlineEngine';
import type { ActivePressConferenceQuestion } from './data/pressConference25Engine';
import {
  executeNewSeasonTransitionReset,
  resolvePressConferenceWithTargetAndRivalry,
} from './engine/seasonResetReservesAndLegacyBridge';
import { MANAGER_AUTO_TIPS_100 } from './data/autoTips100';
import {
  ClubState,
  ClubSeasonTraitTracking,
  SeasonPlayerCareerLedger,
  WeeklyLeagueMediaDigest,
  applyAiDraftPickToClub,
  applyPlayerSeasonAwardsIncrement,
  applySeasonClubTrophies,
  arrangeBestSymmetricClubSquad,
  autoSanitizeAiMatchdaySquad,
  buildClubSetupForMatch,
  buildNewSeasonSchedule38Weeks,
  buildPlayerSeasonContextMap,
  calculateMatchTicketRevenue,
  calculateSeasonAwards,
  commitMatchweekResultsToSeason,
  computeLeagueStandings,
  createEmptyLeagueHistory,
  createPreSeasonFriendlyFixture,
  ensureLeagueClubsSquadCompliance,
  executeDirectCoachBarter,
  extractSeasonHeadToHeadFromFixtures,
  finalizeRegenDistributionToAI,
  finalizeSeasonIntoLeagueHistory,
  generate38WeekSchedule,
  getMatchweekCommitKey,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
  pickDefaultClubCaptains,
  prepareOffseasonTransition,
  runAiOffseasonBarters,
  simulateAiFreeAgencyWave,
  validateMatchdaySquadEligibility,
} from './engine/seasonEngine';
import {
  CBA_CONSTANTS,
  ClubCbaState,
  DraftProspect,
  DynastyPlayer,
  advanceRosterToNewSeason,
  buildAiClubDynastyPlayers,
  buildClubProportionalFinances,
  buildOpenFreeAgentPool,
  buildTwoRoundDraftOrder,
  checkFinancialSolvencyAndApron,
  createDefaultDraftPicks,
  draftProspectToRoster,
  enrichPlayerBaselineFields,
  ensureExtendedClubFinances,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  evaluateTradeProposal,
  executeWaivePlayer,
  exerciseRookieTeamOption,
  generateAnnualDraftPool,
  generateFreeAgentPool,
  initializeLeagueRosterContracts,
  isTwoWayPlayerMatchdayEligible,
  negotiateContractExtension,
  promoteTwoWayToMainRoster,
  proposeAndExecuteTrade,
  recordTwoWayMatchdayAppearances,
  seedClubCbaState,
  selectBestProspectForAIClub,
  signFreeAgentPlayer,
  signProspectToTwoWaySlot,
  toClubEntity,
  toDynastyCoachEntity,
  validateContractSigning,
  type ClubTradeEntity,
  type DraftOrderSlot,
  type DraftPickLogEntry,
  type FreeAgentListing,
} from './engine/cbaCapAndDraftEngine';
import { generateYouthPotentialMediaSpotlights } from './data/pressAndMediaScoutingEngine';
import {
  ConditionalEventHistoryItem,
  DashboardTab,
  DraftSlot,
  DraftTransactionLog,
  EnrichedSeasonAwards,
  GameState,
  SaveSlotSummary,
  WeeklyConditionalEventState,
} from './types/game';
import { getClubAverageOvr, getPositionLine } from './utils/clubVisuals';
import { getQualitativePotentialLabel } from './utils/scoutingLabel';
import {
  AUTOSAVE_KEY,
  MANUAL_SLOT_KEYS,
  compactGameStateForStorage,
  deleteSaveSlot,
  hydrateAllSavesFromNative,
  mergeAllTimeHeadToHeadMaps,
  normalizeLoadedGameState,
  readAllSaveSlotSummaries,
  readAllSaveSlotSummariesCached,
  readAllTimeHeadToHeadStorage,
  readAllTimeHeadToHeadStorageCached,
  readSaveSlotState,
  writeAllTimeHeadToHeadStorage,
  writeSaveSlot,
} from './utils/saveStorage';
import {
  exitAndroidApp,
  initAndroidStatusBar,
  isRunningOnAndroidApk,
  loadOrMigrateCareerDataAsync,
  offlineSaveStorage,
  registerAndroidLifecycleHandlers,
  stadiumAudioEngine,
  stopAllMatchAudio,
} from './utils/androidBridge';
import { TopHeader } from './components/TopHeader';
import { ClubSelectionScreen } from './components/ClubSelectionScreen';
import { InitialDraftScreen } from './components/InitialDraftScreen';
import { TacticsSquadTab } from './components/TacticsSquadTab';
import { CbaFinanceTab, type FrontOfficeSubTab } from './components/CbaFinanceTab';
import { ScheduleSimulationTab } from './components/ScheduleSimulationTab';
import { StandingsStatsTab } from './components/StandingsStatsTab';
import { HallOfFameTab } from './components/HallOfFameTab';
import {
  computeCalibratedSeasonAwards,
  computePreMatchReadiness,
  loadClubHonours,
  saveClubHonourRecord,
} from './engine/awardsAndReadinessEngine';
import {
  computeAutoFixStartingXI,
  computeEndOfSeasonCashProjection,
  getPlayerSeasonOvrDelta,
  runWeeklyReserveAndYouthProgression,
} from './engine/systemsAuditAndBridgeEngine';
import {
  generateDirectorBriefings,
  generateQuantumPitchPressArticles,
  getContextualTacticsTip,
} from './engine/footballBriefingEngine';
import {
  ContextualTacticsTipBar,
  DirectorBriefingPanel,
} from './components/FootballBriefingPanels';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import {
  archiveRetiredLegendsToDynastyLedger,
  autoSealSeasonIntoDynastyLedger,
  autoSealSeasonIntoDynastyLedgerAsync,
  computeAwardsSnapshotFromCalibrated,
  createEmptyDynastyLedger,
  loadDynastyLedger,
  loadDynastyLedgerAsync,
  loadPlayerCareerStatsMap,
  recordLiveMatchdayRecordsToDynastyLedger,
  saveDynastyLedgerAsync,
  toAwardSnapshot,
} from './engine/dynastyLedgerEngine';
import { HomeDashboardTab } from './components/HomeDashboardTab';
import { MatchPrepTab } from './components/MatchPrepTab';
import { AllPlayersSubTab } from './components/AllPlayersSubTab';
import {
  LineupSubSubTabView,
  TacticsSubSubTabView,
} from './components/SquadThreeTierViews';
import { TechStatsLeadersCard } from './components/TechStatsLeadersCard';
import { OffseasonScreen } from './components/OffseasonScreen';
import { getPhilosophyTierStyle } from './components/ClubPhilosophyCard';
import { MatchdayBroadcastOverlay } from './components/MatchdayBroadcastOverlay';
import {
  FlashNewsTicker,
  SystemFyiModal,
} from './components/SystemFyiGuide';
import { InteractiveTutorialCard } from './components/InteractiveTutorialCard';
import {
  getContextualBeginnerTips,
  type ActiveScreenContext,
} from './data/beginnerTipsAndFlashNews';
import {
  advanceTutorialStep,
  createInteractiveTutorialSession,
  dismissInteractiveTutorial,
  previousTutorialStep,
  restartInteractiveTutorial,
  type InteractiveTutorialSessionState,
  type TutorialPreferenceChoice,
} from './data/interactiveTutorialEngine';
import {
  ClubAtmosphereState,
  GameLifecyclePhase,
  PressConferenceOption,
  autoRepairMatchdayLineup,
  computeBoundedAtmosphereMultiplier,
  ensureClubAtmosphereState,
  validateLineupReadiness,
  type LineupSlotAssignment,
} from './engine/narrativeAdapter';
import type {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
} from './types/dynasty';
import { OffseasonDynastyWizard } from './components/OffseasonDynastyWizard';
import {
  advanceDraftUntilUserPick,
  buildReserveContractFromMain,
  createDraftRookieReserveContract,
  evaluateContractExpirationsStep,
  finalizePreseasonAuditForNewSeason,
  initializeRookieDraftNightStep,
  openFreeAgencyOffseasonStep,
  resolveSingleReserveOrYouthRollover,
  runLeagueAgingAndDevelopmentStep,
  startOffseasonSettlement,
  type ContractRolloverDecision,
  type OffseasonWizardState,
} from './engine/offseasonDynastyEngine';
import { InauguralDraftRoom } from './components/InauguralDraftRoom';
import {
  LandingMenuScreen,
  type SetupStep,
} from './components/LandingMenuScreen';
import {
  RATIONALIZED_CAP_RULES,
  deriveInitialCoachTraits,
  deriveInitialPlayerTraits,
  deriveInitialPresidentTraits,
  evaluateDynamicTraitEvolution,
  evaluatePresidentDecisionApproval,
  type DynamicTrait,
  type TraitEvolutionEvent,
} from './engine/dynamicTraitsAndSalaryEngine';
import { TraitBadgeList } from './components/TraitBadgeList';
import {
  autoCompleteFantasyDraft,
  createInauguralFantasyDraftSession,
  executeFantasyDraftSelection,
  finalizeFantasyDraftToSeason,
  simulateFantasyDraftUntilUserTurn,
  type CareerStartMode,
  type InauguralDraftSession,
} from './engine/inauguralDraftEngine';
import { MatchDualAudioEngine } from './engine/matchDualAudioEngine';
import {
  buildCareerJsonExportString,
  clearCareerSaveOffline,
  deleteSpecificSlot,
  getOfflineStorageDiagnostics,
  listAllCareerSaveSlots,
  listAllCareerSaveSlotsCached,
  loadFromSpecificSlot,
  parseCareerJsonImportString,
  purgeAllSaveDataForNewGame,
  type SaveSlotId,
} from './engine/offlineSaveStorage';
import { migrateLegacyLocalStorageToIndexedDb } from './utils/indexedDbStorage';
import {
  advanceCalendarByOneWeek,
  configurePreseasonTrainingCamp,
  createInitialSeasonCalendar,
  findCalendarWeekForLeagueMatchday,
  getCalendarWeekInfo,
  getNextTransferWindowDescription,
  type SeasonCalendarState,
  type TrainingCampLocationId,
} from './engine/footballCalendarEngine';
import {
  createInitialReserveLeagueState,
  type ReserveLeagueState,
  type ReserveTacticalDirective,
} from './engine/reserveAcademyEngine';
import {
  completeFantasyDraftWithAutoReserves,
  ensureClubsHave25FirstTeamPlayers,
  initializeOriginalCareerWithReserves,
  movePlayerBetweenFirstAndReserveTeam,
  setClubReserveTacticalDirective,
  syncReserveLeagueWithMainMatchday,
  type PostFantasyDraftSummary,
} from './engine/reserveIntegrationBridge';
import { ReserveLeagueSubTab } from './components/ReserveLeagueSubTab';
import SplashScreen from './components/SplashScreen';
import { applyClubThemeToDocument } from './data/clubIdentityAndKitTheme';
import {
  MASTER_100_CONDITIONAL_EVENTS,
  MASTER_100_MEDIA_NEWS,
  UNIFIED_HISTORY_LIMITS,
  applyEventConsequenceToClub,
  type ConditionalEventCategory,
  type EventLogicalEffect,
  type PublishedMediaNewsItem,
  type ResolvedTriggeredEvent,
} from './engine/quantumPitchUnifiedIntegration';
import type { ClubFinancialSheet } from './engine/cbaCapAndDraftEngine';

const CLUB_ATMOSPHERE_STORAGE_KEY = 'ecfm_club_atmosphere_v1';
const CBA_STATE_STORAGE_KEY = 'ecfm_cba_state_v1';

function computeTrailingResultStreak(
  recentForm: Array<{ result: 'W' | 'D' | 'L' }> | undefined,
  target: 'W' | 'L'
): number {
  if (!recentForm || recentForm.length === 0) return 0;
  let streak = 0;
  for (let i = recentForm.length - 1; i >= 0; i--) {
    if (recentForm[i]?.result === target) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function applyClubEntityChangesToGameState(params: {
  baseState: GameState;
  gamerClubId: string;
  updatedClubEntity: ClubEntity;
}): {
  nextClubs: Record<string, ClubState>;
  nextPlayers: Record<string, Player>;
  nextAtmosphere: ClubAtmosphereState;
  updatedFinances: ReturnType<typeof ensureExtendedClubFinances>;
} {
  const { baseState, gamerClubId, updatedClubEntity } = params;
  const nextPlayers: Record<string, Player> = { ...baseState.players };
  for (const dp of updatedClubEntity.roster) {
    const existing = nextPlayers[dp.id];
    if (!existing) continue;
    nextPlayers[dp.id] = {
      ...existing,
      stamina: dp.stamina,
      baseOvr: dp.overall,
      overall: dp.overall,
      marketValue: dp.marketValue ?? existing.marketValue,
      injuredMatchesRemaining: dp.injuryMatchesRemaining,
      injuryWeeks: dp.injuryMatchesRemaining,
      injuryMatchesRemaining: dp.injuryMatchesRemaining,
    };
  }
  const nextAtmosphere = ensureClubAtmosphereState(updatedClubEntity.atmosphere);
  const updatedFinances = ensureExtendedClubFinances(updatedClubEntity.finances);
  const prevClub = baseState.clubs[gamerClubId];
  const nextClubs: Record<string, ClubState> = {
    ...baseState.clubs,
    ...(prevClub
      ? {
          [gamerClubId]: {
            ...prevClub,
            finances: updatedFinances,
            atmosphere: nextAtmosphere,
            reserveAcademyRoster:
              updatedClubEntity.reserveAcademyRoster ??
              prevClub.reserveAcademyRoster,
          },
        }
      : {}),
  };

  return {
    nextClubs,
    nextPlayers,
    nextAtmosphere,
    updatedFinances,
  };
}

function mapCleanConditionalEventToResolved(
  clean: CleanUiConditionalEvent
): ResolvedTriggeredEvent {
  const tpl = MASTER_100_CONDITIONAL_EVENTS.find((t) => t.id === clean.eventId);
  return {
    eventId: clean.eventId,
    kind: clean.kind === 'MANAGER_CHOICE' ? 'CHOICE' : 'INFO',
    category:
      (clean.category as ConditionalEventCategory) ??
      tpl?.category ??
      'SQUAD_MORALE',
    title: clean.title,
    renderedDescription: clean.renderedDescription,
    options: clean.options?.map((opt) => {
      const tplOpt = tpl?.options?.find((o) => o.id === opt.id);
      return {
        id: opt.id,
        label: opt.label,
        outcomeSummary: '',
        effect: tplOpt?.effect ?? {},
      };
    }),
    targetPlayerId: clean.targetPlayerId,
  };
}

function mapResolvedEventToCleanUi(
  resolved: ResolvedTriggeredEvent,
  idx = 0
): CleanUiConditionalEvent {
  return {
    id: `${resolved.eventId}_${idx}`,
    eventId: resolved.eventId,
    kind: resolved.kind === 'CHOICE' ? 'MANAGER_CHOICE' : 'AUTO_INFO',
    category: resolved.category,
    title: resolved.title,
    renderedDescription: resolved.renderedDescription,
    options: resolved.options?.map((o) => ({ id: o.id, label: o.label })),
    targetPlayerId: resolved.targetPlayerId,
  };
}

function extractMinutesPlayedMap(
  res?: MatchSimulationResult
): Record<string, number> {
  const map: Record<string, number> = {
    ...(res?.playerMinutesPlayed ?? {}),
  };
  for (const line of [
    ...(res?.homePlayerStats ?? []),
    ...(res?.awayPlayerStats ?? []),
  ]) {
    if (line.playerId && typeof line.minutesPlayed === 'number') {
      map[line.playerId] = Math.max(
        map[line.playerId] ?? 0,
        line.minutesPlayed
      );
    }
  }
  return map;
}

function mapCleanNewsToPublishedItem(
  clean: CleanUiNewsItem
): PublishedMediaNewsItem {
  const tpl = MASTER_100_MEDIA_NEWS.find((t) => t.id === clean.templateId);
  return {
    id: clean.id,
    templateId: clean.templateId,
    week: clean.week,
    category: tpl?.category ?? 'MATCH_VICTORY',
    outlet: tpl?.outlet ?? 'KORAN_NASIONAL',
    outletLabel: clean.outletLabel,
    headline: clean.headline,
    body: clean.body,
    consequenceNote: '',
    effect: {},
  };
}

const LOCKED_BROADCAST_BUNDLE_KEY = 'qp_active_broadcast_bundle_v1';

function resolveCareerIdForState(
  s: Pick<GameState, 'careerId' | 'careerSeed'>,
  clubId = 'default'
): string {
  if (typeof s.careerId === 'string' && s.careerId.trim().length > 0) {
    return s.careerId;
  }
  const seed =
    typeof s.careerSeed === 'number' &&
    Number.isFinite(s.careerSeed) &&
    s.careerSeed > 0
      ? Math.floor(s.careerSeed)
      : generateUniqueCareerSeed(clubId);
  return `career_${clubId}_${seed}`;
}

function runGrandUnifiedCycleInApp(params: {
  gameState: GameState;
  gamerClubId: string;
  activeCalendar: SeasonCalendarState;
  activeFinances?: ClubFinancialSheet;
  activeAtmosphere?: ClubAtmosphereState;
  opponentClubId?: string;
  userGoals?: number;
  opponentGoals?: number;
  isHomeMatchWeek?: boolean;
  minutesPlayedByPlayerId?: Record<string, number>;
  matchDisciplineState?: InMatchDisciplineAndMedicalState;
  preMatchPlayers?: Record<string, Player>;
  hadVarControversyInMatch?: boolean;
  incrementTotalWeeksElapsed?: boolean;
  skipStaminaRecovery?: boolean;
  refereeScrutiny?: MatchRefereeScrutinyReport | null;
  coachRotationReport?: CoachRotationMatchReport | null;
}): {
  nextState: GameState;
  nextAtmosphere: ClubAtmosphereState;
  updatedFinances: ReturnType<typeof ensureExtendedClubFinances>;
  updatedRoster: DynastyPlayerEntity[];
  publishedNewsItems: PublishedMediaNewsItem[];
  financialLedger: WeeklyFinancialLedger | null;
  pressConferenceQuestions: ActivePressConferenceQuestion[];
} {
  const {
    gameState,
    gamerClubId,
    activeCalendar,
    activeFinances,
    activeAtmosphere,
    opponentClubId,
    userGoals,
    opponentGoals,
    isHomeMatchWeek,
    minutesPlayedByPlayerId,
    matchDisciplineState,
    preMatchPlayers,
    hadVarControversyInMatch = false,
    incrementTotalWeeksElapsed = true,
    skipStaminaRecovery = false,
    refereeScrutiny = null,
    coachRotationReport = null,
  } = params;

  const targetClub = gameState.clubs[gamerClubId];
  if (!targetClub) {
    return {
      nextState: gameState,
      nextAtmosphere: ensureClubAtmosphereState(activeAtmosphere),
      updatedFinances: ensureExtendedClubFinances(activeFinances),
      updatedRoster: [],
      publishedNewsItems: [],
      financialLedger: null,
      pressConferenceQuestions: [],
    };
  }

  // Gunakan kondisi disiplin pra-laga untuk pemain klub pengguna ketika pasca-laga diproses
  // agar advancePostMatchDisciplineAndMedical di executeGrandUnifiedWeeklyCycle tidak memotong ganda.
  const playersForCycle: Record<string, Player> = { ...gameState.players };
  if (matchDisciplineState && preMatchPlayers) {
    const userSquadIds = new Set([
      ...targetClub.startingXI,
      ...targetClub.bench,
      ...(targetClub.reserveIds ?? []),
    ]);
    for (const pid of userSquadIds) {
      const preP = preMatchPlayers[pid];
      const curP = playersForCycle[pid];
      if (!preP || !curP) continue;
      playersForCycle[pid] = {
        ...curP,
        injuredMatchesRemaining:
          preP.injuredMatchesRemaining ??
          preP.injuryMatchesRemaining ??
          preP.injuryWeeks ??
          0,
        injuryMatchesRemaining:
          preP.injuryMatchesRemaining ??
          preP.injuredMatchesRemaining ??
          preP.injuryWeeks ??
          0,
        injuryWeeks:
          preP.injuryWeeks ??
          preP.injuredMatchesRemaining ??
          preP.injuryMatchesRemaining ??
          0,
        suspendedMatchesRemaining:
          preP.suspendedMatchesRemaining ?? preP.suspendedWeeks ?? 0,
        suspendedWeeks:
          preP.suspendedWeeks ?? preP.suspendedMatchesRemaining ?? 0,
        yellowCardsAccumulated:
          preP.yellowCardsAccumulated ??
          preP.seasonYellowCards ??
          preP.yellowCards ??
          0,
        yellowCards:
          preP.yellowCards ??
          preP.seasonYellowCards ??
          preP.yellowCardsAccumulated ??
          0,
        seasonYellowCards:
          preP.seasonYellowCards ??
          preP.yellowCardsAccumulated ??
          preP.yellowCards ??
          0,
        seasonRedCards: preP.seasonRedCards ?? 0,
      };
    }
  }

  const coach =
    gameState.coaches[targetClub.coachId] ?? Object.values(gameState.coaches)[0];
  const baseEntity = toClubEntity({
    club: targetClub,
    coach,
    players: playersForCycle,
    seasonYear: gameState.season,
  });
  const workingEntity: ClubEntity = {
    ...baseEntity,
    finances: ensureExtendedClubFinances(activeFinances ?? baseEntity.finances),
    atmosphere: ensureClubAtmosphereState(
      activeAtmosphere ?? baseEntity.atmosphere
    ),
  };

  const aiClubs: ClubEntity[] = [];
  let opponentClubEntity: ClubEntity | undefined;
  for (const c of Object.values(gameState.clubs)) {
    if (c.id === gamerClubId) continue;
    const cCoach =
      gameState.coaches[c.coachId] ?? Object.values(gameState.coaches)[0];
    const ent = toClubEntity({
      club: c,
      coach: cCoach,
      players: gameState.players,
      seasonYear: gameState.season,
    });
    aiClubs.push(ent);
    if (opponentClubId && c.id === opponentClubId) {
      opponentClubEntity = ent;
    }
  }

  const calInfo = getCalendarWeekInfo(activeCalendar.currentWeekOfYear);
  const standings = computeLeagueStandings(gameState.clubs, gameState.fixtures);
  const leagueRank = standings.find((r) => r.clubId === gamerClubId)?.rank ?? 10;
  const opponentLeagueRank = opponentClubId
    ? standings.find((r) => r.clubId === opponentClubId)?.rank ?? 10
    : undefined;
  const winStreak = computeTrailingResultStreak(targetClub.recentForm, 'W');
  const lossStreak = computeTrailingResultStreak(targetClub.recentForm, 'L');

  const resolvedHomeWeek =
    typeof isHomeMatchWeek === 'boolean'
      ? isHomeMatchWeek
      : Boolean(
          gameState.fixtures.find(
            (f) =>
              f.matchweek === gameState.currentWeek &&
              (f.homeClubId === gamerClubId || f.awayClubId === gamerClubId)
          )?.homeClubId === gamerClubId
        );

  const prevEventState = gameState.conditionalEventState;
  const prevTotalWeeks =
    prevEventState?.totalCalendarWeeksElapsed ??
    Math.max(0, (gameState.season - 1) * 52);
  const nextTotalWeeks = prevTotalWeeks + (incrementTotalWeeksElapsed ? 1 : 0);

  const cycle = executeGrandUnifiedWeeklyCycle({
    userClub: workingEntity,
    aiClubs,
    opponentClub: opponentClubEntity,
    userGoals,
    opponentGoals,
    isHomeMatchWeek: resolvedHomeWeek,
    minutesPlayedByPlayerId,
    leagueRank,
    opponentLeagueRank,
    calendarWeek: activeCalendar.currentWeekOfYear,
    winStreak,
    lossStreak,
    isTransferWindowOpen: calInfo.isTransferWindowOpen,
    matchDisciplineState,
    hadVarControversyInMatch,
    activeDispute: gameState.activeDispute ?? null,
    lastDisputeWeekByTemplate: gameState.lastDisputeWeekByTemplate ?? {},
    dynamicRivalries: gameState.dynamicRivalries ?? [],
    lastTriggeredWeekByEventId:
      prevEventState?.lastTriggeredWeekByEventId ?? {},
    publishedNewsTemplateIds: gameState.publishedMediaTemplateIds ?? [],
    usedPressQuestionIds: gameState.usedPressQuestionIds ?? [],
    careerSeed: gameState.careerSeed,
    skipStaminaRecovery,
    refereeScrutiny,
    coachRotationReport,
  });

  const synced = applyClubEntityChangesToGameState({
    baseState: gameState,
    gamerClubId,
    updatedClubEntity: cycle.updatedUserClub,
  });

  const nextPlayers: Record<string, Player> = { ...synced.nextPlayers };
  const updatedUserSet = new Set(cycle.updatedUserClub.roster.map((r) => r.id));
  const matchInjuredSet = new Set(
    (matchDisciplineState?.newInjuriesInMatch ?? []).map((i) => i.playerId)
  );
  const matchSuspSet = new Set(
    (matchDisciplineState?.newSuspensionsInMatch ?? []).map((s) => s.playerId)
  );

  for (const dp of cycle.updatedUserClub.roster) {
    const existing = nextPlayers[dp.id];
    if (!existing) continue;
    const preP = preMatchPlayers?.[dp.id];
    const postCommitP = gameState.players[dp.id];
    // Pertahankan tambahan cedera/skors dari Quantum Season Event jika tidak berasal dari insiden laga
    const extraQuantumInj =
      matchDisciplineState &&
      preP &&
      (preP.injuredMatchesRemaining ?? 0) === 0 &&
      !matchInjuredSet.has(dp.id)
        ? postCommitP?.injuredMatchesRemaining ?? 0
        : 0;
    const extraQuantumSusp =
      matchDisciplineState &&
      preP &&
      (preP.suspendedMatchesRemaining ?? 0) === 0 &&
      !matchSuspSet.has(dp.id)
        ? postCommitP?.suspendedMatchesRemaining ?? 0
        : 0;
    const finalInj = Math.max(dp.injuryMatchesRemaining ?? 0, extraQuantumInj);
    const finalSusp = Math.max(
      dp.suspendedMatchesRemaining ?? dp.suspensionMatchesRemaining ?? 0,
      extraQuantumSusp
    );
    const finalYellows =
      dp.yellowCardsSeason ?? dp.yellowCardsAccumulated ?? 0;
    nextPlayers[dp.id] = {
      ...existing,
      overall: dp.overall,
      baseOvr: dp.overall,
      stamina: dp.stamina,
      marketValue: dp.marketValue ?? existing.marketValue,
      traits: dp.traits ?? existing.traits,
      injuredMatchesRemaining: finalInj,
      injuryMatchesRemaining: finalInj,
      injuryWeeks: finalInj,
      suspendedMatchesRemaining: finalSusp,
      suspendedWeeks: finalSusp,
      yellowCardsAccumulated: finalYellows,
      yellowCards: finalYellows,
      seasonYellowCards: finalYellows,
      seasonRedCards: dp.redCardsSeason ?? existing.seasonRedCards,
    };
  }

  for (const aiClub of cycle.updatedAiClubs) {
    for (const dp of aiClub.roster) {
      if (updatedUserSet.has(dp.id)) continue;
      const existing = nextPlayers[dp.id];
      if (!existing) continue;
      nextPlayers[dp.id] = {
        ...existing,
        overall: dp.overall,
        baseOvr: dp.overall,
        stamina: dp.stamina,
        marketValue: dp.marketValue ?? existing.marketValue,
        traits: dp.traits ?? existing.traits,
      };
    }
  }

  const nextCoaches: Record<string, Coach> = { ...gameState.coaches };
  if (coach && cycle.updatedUserClub.coach && nextCoaches[coach.id]) {
    nextCoaches[coach.id] = {
      ...nextCoaches[coach.id],
      touchlineBanRemaining:
        cycle.updatedUserClub.coach.touchlineBanRemaining ?? 0,
    };
  }

  const resolvedChoice = cycle.pendingChoiceEvent
    ? mapCleanConditionalEventToResolved(cycle.pendingChoiceEvent)
    : null;
  const resolvedInfoEvents = cycle.flashNewsEvents.map(
    mapCleanConditionalEventToResolved
  );
  const newHistory: ConditionalEventHistoryItem[] = resolvedInfoEvents.map(
    (infoEv) => ({
      eventId: infoEv.eventId,
      kind: 'INFO' as const,
      title: infoEv.title,
      summary: infoEv.renderedDescription,
      calendarWeek: activeCalendar.currentWeekOfYear,
      seasonYear: activeCalendar.seasonYear,
    })
  );

  const nextConditionalEventState: WeeklyConditionalEventState = {
    activeChoiceEvent: resolvedChoice,
    resolvedChoiceOutcome: null,
    activeInfoEvents: resolvedInfoEvents,
    lastTriggeredWeekByEventId: cycle.updatedEventCooldownMap,
    recentEventHistory: [
      ...newHistory,
      ...(prevEventState?.recentEventHistory ?? []),
    ].slice(0, UNIFIED_HISTORY_LIMITS.MAX_EVENT_HISTORY),
    totalCalendarWeeksElapsed: nextTotalWeeks,
  };

  const publishedNewsItems = cycle.publishedNewsItems.map(
    mapCleanNewsToPublishedItem
  );
  const nextNewsFeed = [
    ...publishedNewsItems,
    ...(gameState.publishedMediaNews ?? []),
  ].slice(0, UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED);

  const nextDigest =
    gameState.lastWeekMediaDigest && publishedNewsItems.length > 0
      ? {
          ...gameState.lastWeekMediaDigest,
          newsArticles: [
            ...publishedNewsItems.map((art) => ({
              id: art.id,
              categoryBadge: 'KABAR KLUB ANDA' as const,
              outletName: art.outletLabel,
              headline: art.headline,
              summary: art.body,
              relatedClubNames: [targetClub.name],
              isImportant: true,
            })),
            ...gameState.lastWeekMediaDigest.newsArticles,
          ],
        }
      : gameState.lastWeekMediaDigest;

  const aiCoachMarket = runWeeklyAiCoachMarket({
    clubs: synced.nextClubs,
    coaches: nextCoaches,
    players: nextPlayers,
    standings,
    userClubId: gamerClubId,
    calendarWeek: activeCalendar.currentWeekOfYear,
    season: activeCalendar.seasonYear,
    careerSeed: cycle.careerSeed,
    lastFiredWeekByClubId: gameState.coachLastFiredWeekByClubId,
  });

  const mergedNewsFeed = [
    ...aiCoachMarket.newsItems,
    ...nextNewsFeed,
  ].slice(0, UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED);

  const mergedDigest =
    nextDigest && aiCoachMarket.newsItems.length > 0
      ? {
          ...nextDigest,
          newsArticles: [
            ...aiCoachMarket.newsItems.map((art) => ({
              id: art.id,
              categoryBadge: 'DINAMIKA KLUB' as const,
              outletName: art.outletLabel,
              headline: art.headline,
              summary: art.body,
              relatedClubNames: [],
              isImportant: true,
            })),
            ...nextDigest.newsArticles,
          ],
        }
      : nextDigest;

  return {
    nextState: {
      ...gameState,
      careerSeed: cycle.careerSeed,
      careerId:
        gameState.careerId ?? `career_${gamerClubId}_${cycle.careerSeed}`,
      clubs: aiCoachMarket.updatedClubs,
      coaches: aiCoachMarket.updatedCoaches,
      players: aiCoachMarket.updatedPlayers,
      conditionalEventState: nextConditionalEventState,
      lastWeekMediaDigest: mergedDigest,
      publishedMediaNews: mergedNewsFeed,
      publishedMediaTemplateIds: cycle.updatedPublishedNewsIds,
      activeDispute: cycle.activeDispute,
      lastDisputeWeekByTemplate: cycle.updatedDisputeCooldownMap,
      dynamicRivalries: cycle.updatedDynamicRivalries,
      usedPressQuestionIds: cycle.updatedUsedPressQuestionIds,
      pendingPressQuestions: cycle.pressConferenceQuestions,
      lastFinancialLedger: cycle.financialLedger,
      coachMarketHistory: [
        ...aiCoachMarket.events,
        ...(gameState.coachMarketHistory ?? []),
      ].slice(0, MAX_COACH_MARKET_HISTORY),
      coachLastFiredWeekByClubId: aiCoachMarket.updatedLastFiredWeekByClubId,
      recentRefereeScrutinyLog: refereeScrutiny
        ? [refereeScrutiny, ...(gameState.recentRefereeScrutinyLog ?? [])].slice(
            0,
            15
          )
        : gameState.recentRefereeScrutinyLog ?? [],
      lastCoachRotationReport:
        coachRotationReport ?? gameState.lastCoachRotationReport ?? null,
      refereeLastMatchweekById: refereeScrutiny
        ? {
            ...(gameState.refereeLastMatchweekById ?? {}),
            [refereeScrutiny.referee.id]: activeCalendar.currentWeekOfYear,
          }
        : gameState.refereeLastMatchweekById ?? {},
      refereePool25: (() => {
        const pool =
          gameState.refereePool25 && gameState.refereePool25.length >= 25
            ? gameState.refereePool25
            : generateEuropeanRefereePool25(cycle.careerSeed);
        if (!refereeScrutiny) return pool;
        return pool.map((ref) =>
          ref.id === refereeScrutiny.referee.id
            ? {
                ...ref,
                matchesOfficiated: (ref.matchesOfficiated ?? 0) + 1,
                controversyCount:
                  (ref.controversyCount ?? 0) +
                  (refereeScrutiny.level !== 'NORMAL' ? 1 : 0),
                lastMatchweekAssigned: activeCalendar.currentWeekOfYear,
              }
            : ref
        );
      })(),
      activeCashOffers: (() => {
        const existingPending = (gameState.activeCashOffers ?? []).filter(
          (o) => o.status === 'PENDING' && o.expiresWeek >= activeCalendar.currentWeekOfYear
        );
        if (!calInfo.isTransferWindowOpen) return existingPending;
        const aiList = cycle.updatedAiClubs.map((c, idx) => ({
          id: c.id,
          name: c.name,
          cashBalance: c.cashBalance ?? c.finances?.treasuryCash ?? 25,
          leagueRank: Math.min(20, idx + 1),
        }));
        const userDynRoster = buildAiClubDynastyPlayers(
          aiCoachMarket.updatedClubs[gamerClubId] ?? targetClub,
          aiCoachMarket.updatedPlayers
        );
        const newBids = generateIncomingCashOffersForUserClub({
          userClubId: gamerClubId,
          userLeagueRank: leagueRank,
          userRoster: userDynRoster,
          aiClubs: aiList,
          dynamicRivalries: cycle.updatedDynamicRivalries,
          listedPlayerIds: gameState.listedForSalePlayerIds ?? [],
          calendarWeek: activeCalendar.currentWeekOfYear,
          isTransferWindowOpen: calInfo.isTransferWindowOpen,
          careerSeed: cycle.careerSeed,
        });
        const existingIds = new Set(existingPending.map((o) => o.playerId));
        const merged = [
          ...newBids.filter((b) => !existingIds.has(b.playerId)),
          ...existingPending,
        ];
        return merged.slice(0, 8);
      })(),
    },
    nextAtmosphere: synced.nextAtmosphere,
    updatedFinances: synced.updatedFinances,
    updatedRoster: cycle.updatedUserClub.roster,
    publishedNewsItems,
    financialLedger: cycle.financialLedger,
    pressConferenceQuestions: cycle.pressConferenceQuestions,
  };
}

function evaluateAndApplyWeeklyConditionalEvents(params: {
  gameState: GameState;
  gamerClubId: string;
  activeCalendar: SeasonCalendarState;
  activeFinances?: ClubFinancialSheet;
  activeAtmosphere?: ClubAtmosphereState;
  incrementTotalWeeksElapsed?: boolean;
}) {
  return runGrandUnifiedCycleInApp(params);
}

function createInitialState(options?: { fresh?: boolean }): GameState {
  const db = createInitialGameDatabase();
  const initialCareerSeed = generateUniqueCareerSeed('new_career');
  return {
    screen: 'SETUP',
    season: 1,
    currentWeek: 1,
    careerSeed: initialCareerSeed,
    careerId: `career_init_${initialCareerSeed}`,
    clubs: db.clubs,
    players: db.players,
    coaches: db.coaches,
    formations: db.formations,
    strategies: db.strategies,
    quantumMatrix: db.quantumMatrix,
    fixtures: [],
    unlockedFormationIds: [],
    unlockedStrategyIds: [],
    lastWeekResults: [],
    lastWeekMediaDigest: null,
    draftState: null,
    offseasonState: null,
    offseasonAwardsDisplay: null,
    offseasonStage: 'AWARDS_REPORT',
    offseasonRookieCandidates: [],
    offseasonAiRegensDistributed: false,
    lastAiTransferLogs: [],
    committedMatchweekKeys: [],
    calendarState: createInitialSeasonCalendar(2026),
    leagueHistory: {
      ...createEmptyLeagueHistory(db.clubs),
      allTimeHeadToHead: options?.fresh
        ? {}
        : readAllTimeHeadToHeadStorageCached(),
      committedMatchweekKeys: [],
    },
  };
}

function buildMissingPositionQueue(
  unlockedFormationIds: string[],
  formations: Record<string, Formation>,
  recruitedPlayers: Player[]
): PositionCode[] {
  const activeFormations = unlockedFormationIds
    .map((fid) => formations[fid])
    .filter((f): f is Formation => Boolean(f));

  if (activeFormations.length === 0) return ['CM'];

  const report = computeSquadPositionNeeds(activeFormations, recruitedPlayers, 23);
  const queue: PositionCode[] = [];
  for (const item of report.positions) {
    for (let i = 0; i < item.remainingNeeded; i++) {
      queue.push(item.pos);
    }
  }
  if (queue.length > 0) return queue;

  const fallbackSorted = [...report.positions].sort(
    (a, b) => b.neededTotal - a.neededTotal
  );
  return fallbackSorted.length > 0 ? [fallbackSorted[0].pos] : ['CM'];
}

function syncEmptyBenchSlotTargets(
  slots: DraftSlot[],
  unlockedFormationIds: string[],
  formations: Record<string, Formation>,
  players: Record<string, Player>
): DraftSlot[] {
  const recruited = slots
    .map((s) => (s.playerId ? players[s.playerId] : null))
    .filter((p): p is Player => Boolean(p));
  const queue = buildMissingPositionQueue(
    unlockedFormationIds,
    formations,
    recruited
  );
  let qIdx = 0;
  return slots.map((s) => {
    if (!s.isStarter && s.playerId === null) {
      const nextPos = queue[qIdx] ?? queue[queue.length - 1] ?? 'CM';
      qIdx++;
      return { ...s, pos: nextPos };
    }
    return s;
  });
}

function buildStage5DraftSlots(
  formationSlots: FormationSlot[],
  unlockedFormationIds: string[],
  formations: Record<string, Formation>
): DraftSlot[] {
  const starterSlots: DraftSlot[] = Array.from({ length: 11 }, (_, idx) => ({
    slotIndex: idx,
    pos: formationSlots[idx]?.pos ?? 'CM',
    isStarter: true,
    playerId: null,
  }));

  const remainingQueue = [...buildMissingPositionQueue(unlockedFormationIds, formations, [])];
  for (const starter of starterSlots) {
    const idx = remainingQueue.indexOf(starter.pos);
    if (idx !== -1) {
      remainingQueue.splice(idx, 1);
    }
  }

  const benchSlots: DraftSlot[] = Array.from({ length: 12 }, (_, idx) => ({
    slotIndex: 11 + idx,
    pos: remainingQueue[idx] ?? remainingQueue[0] ?? 'CM',
    isStarter: false,
    playerId: null,
  }));

  return [...starterSlots, ...benchSlots];
}

function drawTwoClubsFromAll20(
  clubs: Record<string, ClubState>,
  _players: Record<string, Player>,
  gamerClubId: string,
  _unassignedPool: Player[]
): [string, string] {
  const allClubs = Object.values(clubs);
  const first =
    allClubs.find((c) => c.id === gamerClubId) ?? allClubs[0];
  const second =
    allClubs.find((c) => c.id !== first.id) ?? allClubs[1] ?? first;
  return [first.id, second.id];
}

type ActiveMatchdayBroadcast = {
  matchweek: number;
  season: number;
  gamerClubId: string;
  gamerResult: MatchSimulationResult;
  weekResults: MatchSimulationResult[];
  preCommitClubs: Record<string, ClubState>;
  preMatchPlayers: Record<string, Player>;
  mergedAllTimeHeadToHead: Record<string, AllTimeHeadToHeadRecord>;
  allFormationIds: string[];
  allStrategyIds: string[];
  pitchAndWeather?: MatchPitchAndWeather;
  weeklyMediaDigest?: WeeklyLeagueMediaDigest;
  triggeredQuantumEvents?: TriggeredQuantumSeasonEvent[];
  committed: boolean;
};

export function App() {
  const [state, setState] = useState<GameState>(createInitialState);
  const [setupStep, setSetupStep] = useState<SetupStep>('MENU');
  const [selectedTutorialChoice, setSelectedTutorialChoice] =
    useState<TutorialPreferenceChoice>('WITH_TUTORIAL');
  const [selectedStartMode, setSelectedStartMode] =
    useState<CareerStartMode>('INAUGURAL_DRAFT');
  const [activeTab, setActiveTab] = useState<DashboardTab>('HOME');
  const [squadSubTab, setSquadSubTab] = useState<
    'LINEUP' | 'TACTICS' | 'MAIN_TEAM' | 'RESERVE_ACADEMY'
  >('LINEUP');
  const [standingsSubTab, setStandingsSubTab] = useState<
    'LEAGUE' | 'RESERVE' | 'STATS' | 'WORLD_HOF'
  >('LEAGUE');
  const [leagueSubSubTab, setLeagueSubSubTab] = useState<'TABLE' | 'SCHEDULE'>(
    'TABLE'
  );
  const [officeSubTab, setOfficeSubTab] = useState<
    'CONTRACTS' | 'TRANSFER' | 'FINANCE_DATA' | 'CLUB_HOF'
  >('CONTRACTS');
  const [lastFinancialLedger, setLastFinancialLedger] =
    useState<WeeklyFinancialLedger | null>(null);
  const [officeDisputeOpen, setOfficeDisputeOpen] = useState<boolean>(true);
  const [officeRivalryOpen, setOfficeRivalryOpen] = useState<boolean>(false);
  const [officeCashflowOpen, setOfficeCashflowOpen] = useState<boolean>(false);
  const [standingsRivalryOpen, setStandingsRivalryOpen] =
    useState<boolean>(false);
  const [officeContractSubTab, setOfficeContractSubTab] = useState<
    'MAIN' | 'RESERVE' | 'YOUTH' | 'COACH'
  >('MAIN');
  const [officeTransferSubTab, setOfficeTransferSubTab] = useState<
    'CASH_MARKET' | 'FREE_AGENT' | 'TRADE'
  >('CASH_MARKET');
  const [officeFinanceSubTab, setOfficeFinanceSubTab] = useState<
    'CAP' | 'BACKUP'
  >('CAP');
  const [officeReservePreviewId, setOfficeReservePreviewId] = useState<
    string | null
  >(null);
  const [fyiModalOpen, setFyiModalOpen] = useState(false);
  const [tutorialSession, setTutorialSession] =
    useState<InteractiveTutorialSessionState>(() =>
      createInteractiveTutorialSession('WITHOUT_TUTORIAL', 'ORIGINAL_ROSTERS')
    );
  const [showAiTransferSummary, setShowAiTransferSummary] = useState(false);
  const [activeMatchdayBroadcast, setActiveMatchdayBroadcast] =
    useState<ActiveMatchdayBroadcast | null>(null);
  const [lockedMatchSession, setLockedMatchSession] =
    useState<MatchSessionLockRecord | null>(null);
  const activeLockedRecordRef = useRef<MatchSessionLockRecord | null>(null);
  const lockedMatchCheckedOnBootRef = useRef<boolean>(false);
  const [saveSummaries, setSaveSummaries] = useState(() =>
    readAllSaveSlotSummariesCached()
  );
  const [multiSaveSlots, setMultiSaveSlots] = useState(() =>
    listAllCareerSaveSlotsCached()
  );
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [presidentRejectionModal, setPresidentRejectionModal] = useState<{
    presidentName: string;
    actionTitle: string;
    message: string;
    traits: DynamicTrait[];
  } | null>(null);
  const [postDraftSummaryModal, setPostDraftSummaryModal] =
    useState<PostFantasyDraftSummary | null>(null);
  const [broadcastPauseSignal, setBroadcastPauseSignal] = useState(0);
  const matchDualAudioRef = useRef<MatchDualAudioEngine | null>(null);
  const hasActiveBroadcast = Boolean(activeMatchdayBroadcast);
  useEffect(() => {
    if (hasActiveBroadcast) {
      if (!matchDualAudioRef.current) {
        matchDualAudioRef.current = new MatchDualAudioEngine();
      }
      return () => {
        matchDualAudioRef.current?.dispose();
        matchDualAudioRef.current = null;
      };
    }
    matchDualAudioRef.current?.dispose();
    matchDualAudioRef.current = null;
    return undefined;
  }, [hasActiveBroadcast]);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [newCareerConfirmOpen, setNewCareerConfirmOpen] = useState(false);
  const [jsonImportText, setJsonImportText] = useState('');
  const [storageDiag, setStorageDiag] = useState<{
    usedKilobytes: number;
    entryCount: number;
    hasPrimarySave: boolean;
    hasBackupSave: boolean;
  }>({
    usedKilobytes: 0,
    entryCount: 0,
    hasPrimarySave: false,
    hasBackupSave: false,
  });
  const [idbReady, setIdbReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const offlineImportFileRef = useRef<HTMLInputElement | null>(null);
  const offlineRecoveryCheckedRef = useRef(false);
  const lastAutoSavedStateRef = useRef<GameState | null>(null);
  const [clubAtmosphere, setClubAtmosphere] = useState<ClubAtmosphereState>(
    () =>
      ensureClubAtmosphereState(
        offlineSaveStorage.loadSync<Partial<ClubAtmosphereState> | null>(
          CLUB_ATMOSPHERE_STORAGE_KEY,
          null
        )
      )
  );
  const [lifecyclePhase, setLifecyclePhase] =
    useState<GameLifecyclePhase>('PERSIAPAN_LINEUP');
  const [cbaStore, setCbaStore] = useState<Record<string, ClubCbaState>>(() =>
    offlineSaveStorage.loadSync<Record<string, ClubCbaState>>(
      CBA_STATE_STORAGE_KEY,
      {}
    )
  );
  const [offseasonAuditIssues, setOffseasonAuditIssues] = useState<string[]>(
    []
  );
  const [dynastyLedgerState, setDynastyLedgerState] = useState(() =>
    loadDynastyLedger()
  );

  const broadcastBackHandlerRef = useRef<(() => boolean) | null>(null);
  const latestStateRef = useRef<GameState>(state);
  const latestGamerClubRef = useRef<ClubState | null>(null);
  const latestPressCommitRef = useRef<{
    state: GameState;
    atmosphere: ClubAtmosphereState;
  } | null>(null);
  const backButtonHandlerRef = useRef<() => void>(() => {});

  const handleSelectTab = (nextTab: DashboardTab) => {
    setActiveTab(nextTab);
  };

  const activeTutorialStep =
    tutorialSession.isEnabled && tutorialSession.isActive
      ? tutorialSession.steps[tutorialSession.currentStepIndex] ?? null
      : null;

  const activeTutorialHighlightId =
    activeTutorialStep &&
    !fyiModalOpen &&
    !postDraftSummaryModal &&
    !activeMatchdayBroadcast &&
    ((state.screen === 'SETUP' &&
      setupStep === 'SELECT_CLUB' &&
      activeTutorialStep.targetRoute === 'CLUB_SELECT') ||
      state.screen === 'INAUGURAL_DRAFT_ROOM' ||
      state.screen === 'DASHBOARD')
      ? activeTutorialStep.highlightElementId
      : null;

  useEffect(() => {
    if (!activeTutorialStep || postDraftSummaryModal || activeMatchdayBroadcast) {
      return;
    }
    if (
      state.screen !== 'SETUP' &&
      activeTutorialStep.targetRoute === 'CLUB_SELECT'
    ) {
      setTutorialSession((prev) => advanceTutorialStep(prev));
      return;
    }
    if (
      state.screen === 'DASHBOARD' &&
      activeTutorialStep.targetRoute === 'DRAFT_ROOM'
    ) {
      setTutorialSession((prev) => advanceTutorialStep(prev));
      return;
    }
    if (state.screen !== 'DASHBOARD') {
      return;
    }
    switch (activeTutorialStep.targetRoute) {
      case 'HOME_AGENDA':
        setActiveTab('HOME');
        break;
      case 'SQUAD_LINEUP':
        setActiveTab('SQUAD');
        setSquadSubTab('LINEUP');
        break;
      case 'SQUAD_TACTICS':
        setActiveTab('SQUAD');
        setSquadSubTab('TACTICS');
        break;
      case 'SQUAD_RESERVES':
        setActiveTab('SQUAD');
        setSquadSubTab('RESERVE_ACADEMY');
        break;
      case 'OFFICE_FINANCE':
        setActiveTab('OFFICE');
        setOfficeSubTab('FINANCE_DATA');
        setOfficeFinanceSubTab('CAP');
        break;
      default:
        break;
    }
  }, [
    activeTutorialStep,
    state.screen,
    postDraftSummaryModal,
    activeMatchdayBroadcast,
  ]);

  useEffect(() => {
    if (!activeTutorialHighlightId) return;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(activeTutorialHighlightId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [
    activeTutorialHighlightId,
    activeTab,
    squadSubTab,
    officeSubTab,
    officeFinanceSubTab,
  ]);

  const handleRestartInteractiveTutorial = () => {
    const includeDraft = state.screen === 'INAUGURAL_DRAFT_ROOM';
    setTutorialSession(restartInteractiveTutorial(includeDraft));
  };

  const gamerClub = useMemo(
    () => Object.values(state.clubs).find((c) => c.isGamer) ?? null,
    [state.clubs]
  );

  useEffect(() => {
    applyClubThemeToDocument(gamerClub);
  }, [gamerClub]);

  const activeCalendarState = useMemo<SeasonCalendarState>(() => {
    if (state.calendarState) return state.calendarState;
    const baseCal = createInitialSeasonCalendar(
      2025 + Math.max(1, state.season)
    );
    if (state.screen === 'OFFSEASON_DYNASTY_WIZARD') {
      return { ...baseCal, currentWeekOfYear: 25 };
    }
    const matchWeek = findCalendarWeekForLeagueMatchday(state.currentWeek);
    return {
      ...baseCal,
      currentWeekOfYear: matchWeek.weekOfYear,
      seasonYear:
        matchWeek.weekOfYear <= 28
          ? baseCal.seasonYear + 1
          : baseCal.seasonYear,
    };
  }, [
    state.calendarState,
    state.season,
    state.currentWeek,
    state.screen,
  ]);

  const activeCalendarInfo = useMemo(
    () => getCalendarWeekInfo(activeCalendarState.currentWeekOfYear),
    [activeCalendarState.currentWeekOfYear]
  );

  const activeCbaState = useMemo<ClubCbaState | null>(() => {
    if (!gamerClub) return null;
    const saved = cbaStore[gamerClub.id];
    if (saved && Array.isArray(saved.roster) && saved.finances) {
      return saved;
    }
    return seedClubCbaState(gamerClub, state.players, state.season);
  }, [gamerClub, cbaStore, state.players, state.season]);

  const gamerCapReport = useMemo(
    () =>
      activeCbaState
        ? evaluateClubCapStatus(activeCbaState.roster, activeCbaState.finances)
        : null,
    [activeCbaState]
  );

  const updateGamerCba = (updater: (prev: ClubCbaState) => ClubCbaState) => {
    if (!gamerClub) return;
    setCbaStore((prevStore) => {
      const current =
        prevStore[gamerClub.id] ??
        seedClubCbaState(gamerClub, state.players, state.season);
      const nextClubCba = updater(current);
      const nextStore = { ...prevStore, [gamerClub.id]: nextClubCba };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
      return nextStore;
    });
  };

  const gamerPhilosophyProfile = useMemo(
    () =>
      gamerClub ? getClubPhilosophyProfile(gamerClub.id, gamerClub.name) : null,
    [gamerClub]
  );

  const gamerPhilosophyEval = useMemo(() => {
    if (!gamerClub) return null;
    const formation = state.formations[gamerClub.formationId];
    const strategy = state.strategies[gamerClub.tacticId];
    const coach = state.coaches[gamerClub.coachId];
    if (!formation || !strategy || !coach) return null;
    return evaluateClubPhilosophyAlignment({
      clubId: gamerClub.id,
      clubName: gamerClub.name,
      formation,
      strategy,
      coach,
    });
  }, [gamerClub, state.formations, state.strategies, state.coaches]);

  const nextMatchPreview = useMemo(() => {
    if (!gamerClub) return null;
    const fix = state.fixtures.find(
      (f) =>
        f.matchweek === state.currentWeek &&
        !f.played &&
        (f.homeClubId === gamerClub.id || f.awayClubId === gamerClub.id)
    );
    if (!fix) return null;
    const home =
      state.clubs[fix.homeClubId] ??
      (fix.externalOpponentClub?.club.id === fix.homeClubId
        ? fix.externalOpponentClub.club
        : undefined);
    const away =
      state.clubs[fix.awayClubId] ??
      (fix.externalOpponentClub?.club.id === fix.awayClubId
        ? fix.externalOpponentClub.club
        : undefined);
    if (!home || !away) return null;
    const isFriendly = fix.matchType === 'FRIENDLY' || fix.matchweek === 0;
    const rivalry = isFriendly
      ? {
          isRivalry: false,
          rivalryName: undefined,
          intensity: 'NONE' as const,
          tensionMultiplier: 1,
          preMatchStory: 'Laga uji coba pra-musim untuk meningkatkan match sharpness dan adaptasi taktik pelatih.',
        }
      : evaluateClubRivalry(home, away);
    const recentWins = (home.recentForm ?? []).filter(
      (rf) => rf.result === 'W'
    ).length;
    const supporterImpact = computeMatchSupporterImpact({
      homeClubId: home.id,
      homeClubName: home.name,
      awayClubId: away.id,
      awayClubName: away.name,
      homeRecentWins: recentWins,
    });
    const opponentId = fix.homeClubId === gamerClub.id ? fix.awayClubId : fix.homeClubId;
    const dynamicRivalryMod = getRivalryModifiersForOpponent({
      opponentClubId: opponentId,
      rivalries: isFriendly ? [] : state.dynamicRivalries ?? [],
    });
    return {
      fixture: fix,
      home,
      away,
      isFriendly,
      rivalry,
      dynamicRivalryMod,
      supporterImpact,
    };
  }, [
    gamerClub,
    state.fixtures,
    state.currentWeek,
    state.clubs,
    state.dynamicRivalries,
  ]);

  const gamerCoachRotationPreview = useMemo(() => {
    if (!gamerClub) return null;
    const isFriendly =
      state.currentWeek === 0 || Boolean(nextMatchPreview?.isFriendly);
    const opponentClub = nextMatchPreview
      ? nextMatchPreview.home.id === gamerClub.id
        ? nextMatchPreview.away
        : nextMatchPreview.home
      : null;
    const isBigMatchOrRivalry = Boolean(
      !isFriendly &&
        (nextMatchPreview?.rivalry.isRivalry ||
          nextMatchPreview?.dynamicRivalryMod.hasRivalry)
    );
    const isNonCrucialLateSeason = !isFriendly && state.currentWeek >= 32;
    return evaluateCoachSquadRotation({
      club: gamerClub,
      opponentClub,
      coach: state.coaches[gamerClub.coachId],
      formation: state.formations[gamerClub.formationId],
      players: state.players,
      matchweek: state.currentWeek,
      matchType: isFriendly ? 'FRIENDLY' : 'LEAGUE',
      isBigMatchOrRivalry,
      isNonCrucialLateSeason,
    });
  }, [
    gamerClub,
    nextMatchPreview,
    state.coaches,
    state.formations,
    state.players,
    state.currentWeek,
  ]);

  const gamerSquadEligibility = useMemo(() => {
    if (!gamerClub) return null;
    return validateMatchdaySquadEligibility({
      club: gamerClub,
      players: state.players,
      coaches: state.coaches,
      formations: state.formations,
      strategies: state.strategies,
    });
  }, [
    gamerClub,
    state.players,
    state.coaches,
    state.formations,
    state.strategies,
  ]);

  const gamerTwoWayPlayers = useMemo(
    () =>
      activeCbaState
        ? activeCbaState.roster.filter((p) => p.contract.isTwoWay)
        : [],
    [activeCbaState]
  );

  const buildDynastyLineupContext = (
    club: ClubState,
    playersMap: Record<string, Player>,
    formationsMap: Record<string, Formation>,
    cbaStateObj: ClubCbaState | null | undefined,
    extraSuspended: string[]
  ) => {
    const cbaById = new Map<string, DynastyPlayer>();
    if (cbaStateObj?.roster) {
      for (const dp of cbaStateObj.roster) {
        cbaById.set(dp.id, dp);
      }
    }
    const orderedIds = Array.from(
      new Set([
        ...club.startingXI,
        ...club.bench,
        ...(club.reserveIds ?? []),
        ...(cbaStateObj?.roster ? cbaStateObj.roster.map((dp) => dp.id) : []),
      ])
    );

    const rosterEntities: DynastyPlayerEntity[] = [];
    orderedIds.forEach((id, idx) => {
      const sim = playersMap[id];
      const dp = cbaById.get(id);
      if (!sim && !dp) return;
      const primaryPos = (sim?.primaryPos ??
        dp?.position ??
        'CM') as TacticalPosition;
      const secondaryList: TacticalPosition[] = sim?.secondaryPositions
        ? (sim.secondaryPositions as TacticalPosition[])
        : sim?.secondaryPos
          ? [sim.secondaryPos as TacticalPosition]
          : [];
      const contract = dp?.contract ??
        sim?.contract ?? {
          annualSalary: 2.0,
          yearsRemaining: 2,
          contractType: 'STANDARD' as const,
          yearsWithClub: 1,
          hasTeamOption: false,
          isTwoWay: false,
          twoWayCallUpsUsed: 0,
        };
      const ovr = sim?.baseOvr ?? dp?.overall ?? 70;
      rosterEntities.push({
        id,
        name: sim?.name ?? dp?.name ?? id,
        age: sim?.age ?? dp?.age ?? 22,
        shirtNumber: sim?.shirtNumber ?? idx + 1,
        primaryPosition: primaryPos,
        secondaryPositions: secondaryList,
        attributes: {
          pace: ovr,
          shooting: ovr,
          passing: ovr,
          dribbling: ovr,
          defending: ovr,
          physical: ovr,
          vision: ovr,
          heading: ovr,
          goalkeeping: primaryPos === 'GK' ? ovr : 18,
        },
        overall: ovr,
        potential: sim?.potential ?? dp?.potential ?? ovr,
        stamina: sim?.stamina ?? dp?.stamina ?? 90,
        injuryMatchesRemaining: sim ? getPlayerInjuredRemaining(sim) : 0,
        yellowCardsAccumulated:
          sim?.yellowCardsAccumulated ?? sim?.yellowCards ?? 0,
        suspendedMatchesRemaining: sim
          ? getPlayerSuspendedRemaining(sim)
          : 0,
        seasonStats: {
          appearances: sim?.seasonApps ?? 0,
          goals: sim?.seasonGoals ?? 0,
          assists: sim?.seasonAssists ?? 0,
          cleanSheets: sim?.seasonCleanSheets ?? 0,
          averageRating: 6.8,
        },
        contract,
      });
    });

    const activeFormation =
      formationsMap[club.formationId] ?? Object.values(formationsMap)[0];
    const formationSlots: TacticalPosition[] = activeFormation?.slots
      ? activeFormation.slots.map((s) => s.pos as TacticalPosition)
      : ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'ST', 'RW'];

    const startingXI: LineupSlotAssignment[] = club.startingXI.map(
      (playerId, slotIndex) => ({
        slotIndex,
        assignedPosition: formationSlots[slotIndex] ?? 'CM',
        playerId,
      })
    );
    const benchPlayerIds = club.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX);
    const finances = ensureExtendedClubFinances(
      cbaStateObj?.finances ??
        club.finances ??
        buildClubProportionalFinances(
          club,
          club.initialOvrRank ?? 10,
          state.season
        )
    );

    return {
      rosterEntities,
      formationSlots,
      startingXI,
      benchPlayerIds,
      finances,
      extraSuspendedIds: extraSuspended,
    };
  };

  const activeBroadcastPitchLineups = useMemo(() => {
    if (!activeMatchdayBroadcast?.gamerResult) {
      return {
        homeRoster: undefined,
        awayRoster: undefined,
        homeStartingXI: undefined,
        awayStartingXI: undefined,
      };
    }
    const { homeClubId, awayClubId } = activeMatchdayBroadcast.gamerResult;
    const broadcastFix = state.fixtures.find(
      (f) =>
        f.matchweek === activeMatchdayBroadcast.matchweek &&
        f.homeClubId === homeClubId &&
        f.awayClubId === awayClubId
    );
    const extOpp = broadcastFix?.externalOpponentClub;
    const clubsLookup: Record<string, ClubState> = {
      ...(activeMatchdayBroadcast.preCommitClubs ?? state.clubs),
      ...(extOpp ? { [extOpp.club.id]: extOpp.club } : {}),
    };
    const playersLookup: Record<string, Player> = {
      ...(activeMatchdayBroadcast.preMatchPlayers ?? state.players),
      ...(extOpp
        ? Object.fromEntries(extOpp.players.map((p) => [p.id, p]))
        : {}),
    };
    const hClub = clubsLookup[homeClubId];
    const aClub = clubsLookup[awayClubId];

    const homeCtx = hClub
      ? buildDynastyLineupContext(
          hClub,
          playersLookup,
          state.formations,
          cbaStore[homeClubId] ?? null,
          []
        )
      : null;
    const awayCtx = aClub
      ? buildDynastyLineupContext(
          aClub,
          playersLookup,
          state.formations,
          cbaStore[awayClubId] ?? null,
          []
        )
      : null;

    return {
      homeRoster: homeCtx?.rosterEntities,
      awayRoster: awayCtx?.rosterEntities,
      homeStartingXI: homeCtx?.startingXI,
      awayStartingXI: awayCtx?.startingXI,
    };
  }, [
    activeMatchdayBroadcast,
    state.clubs,
    state.players,
    state.formations,
    state.season,
    cbaStore,
  ]);

  const preMatchReadinessPacket = useMemo(() => {
    if (!gamerClub) return null;
    const coach =
      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
    const baseEntity = toClubEntity({
      club: gamerClub,
      coach,
      players: state.players,
      seasonYear: state.season,
    });
    const entityForAudit: ClubEntity = {
      ...baseEntity,
      finances: ensureExtendedClubFinances(
        activeCbaState?.finances ?? baseEntity.finances
      ),
      atmosphere: ensureClubAtmosphereState(clubAtmosphere),
    };
    const nextFix = state.fixtures.find(
      (f) =>
        f.matchweek === state.currentWeek &&
        !f.played &&
        (f.homeClubId === gamerClub.id || f.awayClubId === gamerClub.id)
    );
    const opponentClubId = nextFix
      ? nextFix.homeClubId === gamerClub.id
        ? nextFix.awayClubId
        : nextFix.homeClubId
      : '';
    const selectedLineupIds = [
      ...gamerClub.startingXI.slice(0, 11),
      ...gamerClub.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    ];
    return buildPreMatchReadinessPacket({
      userClub: entityForAudit,
      selectedLineupIds,
      opponentClubId,
      rivalries: state.dynamicRivalries ?? [],
    });
  }, [
    gamerClub,
    state.coaches,
    state.players,
    state.season,
    state.fixtures,
    state.currentWeek,
    state.dynamicRivalries,
    activeCbaState?.finances,
    clubAtmosphere,
  ]);

  const lineupReadinessReport = useMemo(() => {
    if (!gamerClub) {
      return {
        canKickOff: true,
        hardBlockers: [] as string[],
        tacticalWarnings: [] as string[],
        averageStartingFit: 1,
        averageStartingStamina: 100,
      };
    }
    const mergedSuspended = Array.from(
      new Set([
        ...clubAtmosphere.suspendedPlayerIds.filter((pid) =>
          Boolean(state.players[pid])
        ),
        ...gamerClub.startingXI.filter((pid) => {
          const p = state.players[pid];
          return p ? getPlayerSuspendedRemaining(p) > 0 : false;
        }),
      ])
    );
    const ctx = buildDynastyLineupContext(
      gamerClub,
      state.players,
      state.formations,
      activeCbaState,
      mergedSuspended
    );
    const baseReport = validateLineupReadiness({
      roster: ctx.rosterEntities,
      finances: ctx.finances,
      startingXI: ctx.startingXI,
      benchPlayerIds: ctx.benchPlayerIds,
      extraSuspendedIds: ctx.extraSuspendedIds,
    });
    if (
      preMatchReadinessPacket &&
      !preMatchReadinessPacket.lineupAudit.isEligible &&
      baseReport.hardBlockers.length === 0
    ) {
      const extraBlockers = preMatchReadinessPacket.lineupAudit.blockedPlayers.map(
        (b) => `${b.playerName} berstatus ${b.label} dan tidak dapat dimainkan.`
      );
      return {
        ...baseReport,
        canKickOff: false,
        hardBlockers: extraBlockers,
      };
    }
    return baseReport;
  }, [
    gamerClub,
    state.players,
    state.formations,
    state.season,
    clubAtmosphere,
    activeCbaState,
    preMatchReadinessPacket,
  ]);

  const dashboardHudMetrics = useMemo(() => {
    if (!gamerClub) {
      return {
        gamerRank: null as number | null,
        avgMorale: 68,
        avgStamina: 100,
        isSeasonFinished: false,
      };
    }
    const standings = computeLeagueStandings(state.clubs, state.fixtures);
    const rankRow = standings.find((r) => r.clubId === gamerClub.id);
    const squadPlayers = Array.from(
      new Set([...gamerClub.startingXI, ...gamerClub.bench])
    )
      .map((id) => state.players[id])
      .filter((p): p is Player => Boolean(p));

    const avgMorale =
      squadPlayers.length > 0
        ? Math.round(
            squadPlayers.reduce((sum, p) => sum + (p.morale ?? 68), 0) /
              squadPlayers.length
          )
        : 68;
    const avgStamina =
      squadPlayers.length > 0
        ? Math.round(
            squadPlayers.reduce((sum, p) => sum + p.stamina, 0) /
              squadPlayers.length
          )
        : 100;

    const week38Fixtures = state.fixtures.filter((f) => f.matchweek === 38);
    const isSeasonFinished =
      state.currentWeek === 38 &&
      week38Fixtures.length > 0 &&
      week38Fixtures.every((f) => f.played);

    return {
      gamerRank: rankRow?.rank ?? null,
      avgMorale,
      avgStamina,
      isSeasonFinished,
    };
  }, [gamerClub, state.clubs, state.fixtures, state.players, state.currentWeek]);

  const continueSaveSummary = useMemo<SaveSlotSummary | null>(() => {
    const candidates = [
      saveSummaries.autoSave,
      ...saveSummaries.manualSlots,
    ].filter((s): s is SaveSlotSummary => Boolean(s));
    if (candidates.length === 0) return null;
    return [...candidates].sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    )[0];
  }, [saveSummaries]);

  const refreshSaveSummaries = async () => {
    const [summaries, slots, diag] = await Promise.all([
      readAllSaveSlotSummaries(),
      listAllCareerSaveSlots(),
      getOfflineStorageDiagnostics(),
    ]);
    setSaveSummaries(summaries);
    setMultiSaveSlots(slots);
    setStorageDiag(diag);
  };

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const persistOfflineCareerSnapshot = async (nextState: GameState) => {
    const club = Object.values(nextState.clubs).find((c) => c.isGamer);
    if (!club || nextState.screen === 'SETUP') return;
    lastAutoSavedStateRef.current = nextState;
    const saved = await writeSaveSlot(AUTOSAVE_KEY, 0, nextState);
    if (!saved) {
      setToast({
        type: 'error',
        message: 'Gagal menyimpan progres karier ke IndexedDB.',
      });
    }
    await refreshSaveSummaries();
  };

  // Hidrasi IndexedDB, migrasi otomatis data lama dari localStorage, & pemulihan saat aplikasi dibuka
  useEffect(() => {
    if (offlineRecoveryCheckedRef.current) return;
    offlineRecoveryCheckedRef.current = true;
    let cancelled = false;

    void (async () => {
      const migrationInfo = await migrateLegacyLocalStorageToIndexedDb();

      if (isRunningOnAndroidApk()) {
        await Promise.all([
          offlineSaveStorage.hydrateFromNative(AUTOSAVE_KEY),
          hydrateAllSavesFromNative(),
        ]);
      }

      const [hydratedAtm, hydratedCba, hydratedH2h, hydratedLedger] =
        await Promise.all([
          offlineSaveStorage.loadAsync<Partial<ClubAtmosphereState> | null>(
            CLUB_ATMOSPHERE_STORAGE_KEY,
            null
          ),
          offlineSaveStorage.loadAsync<Record<string, ClubCbaState>>(
            CBA_STATE_STORAGE_KEY,
            {}
          ),
          readAllTimeHeadToHeadStorage(),
          loadDynastyLedgerAsync(),
        ]);

      if (cancelled) return;
      setDynastyLedgerState(hydratedLedger);
      if (hydratedAtm) {
        setClubAtmosphere(ensureClubAtmosphereState(hydratedAtm));
      }
      if (hydratedCba && Object.keys(hydratedCba).length > 0) {
        setCbaStore((prev) =>
          Object.keys(prev).length > 0 ? prev : hydratedCba
        );
      }
      if (Object.keys(hydratedH2h).length > 0) {
        setState((prev) => ({
          ...prev,
          leagueHistory: {
            ...prev.leagueHistory,
            allTimeHeadToHead: mergeAllTimeHeadToHeadMaps(
              hydratedH2h,
              prev.leagueHistory.allTimeHeadToHead
            ),
          },
        }));
      }

      const migrated = await loadOrMigrateCareerDataAsync<
        Record<string, unknown>
      >((raw) => {
        const normalized = normalizeLoadedGameState(raw as Partial<GameState>);
        return (normalized ?? raw) as Record<string, unknown>;
      });

      if (cancelled) return;

      if (
        migrated.wasMigratedFromLegacy &&
        migrated.state &&
        (migrated.state as unknown as GameState).clubs
      ) {
        const nextGame = migrated.state as unknown as GameState;
        lastAutoSavedStateRef.current = nextGame;
        setState(nextGame);
        await writeSaveSlot(AUTOSAVE_KEY, 0, nextGame);
        notify(
          'success',
          migrated.recoveryBanner ??
            'Data karier lama berhasil dimigrasikan dari localStorage ke IndexedDB.'
        );
      } else if (
        migrated.recoveryStatus === 'RECOVERED_BACKUP' &&
        migrated.state &&
        (migrated.state as unknown as GameState).clubs
      ) {
        const nextGame = migrated.state as unknown as GameState;
        lastAutoSavedStateRef.current = nextGame;
        setState(nextGame);
        notify(
          'success',
          migrated.recoveryBanner ??
            'Progres karier dipulihkan ke penyimpanan IndexedDB.'
        );
      } else if (
        migrated.recoveryStatus === 'CORRUPTED' &&
        migrated.recoveryBanner
      ) {
        notify('error', migrated.recoveryBanner);
      } else if (migrationInfo.migratedKeys.length > 0) {
        notify(
          'success',
          'Data simpanan lama di localStorage otomatis dipindahkan ke IndexedDB.'
        );
      }

      await refreshSaveSummaries();
      if (!cancelled) {
        setIdbReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Pulihkan sesi laga terkunci setelah IndexedDB siap (EXP-01 Anti Save-Scumming)
  const tryRestoreLockedMatchSessionAsync = async (
    targetState: GameState
  ): Promise<void> => {
    const targetGamerClub = Object.values(targetState.clubs).find(
      (c) => c.isGamer
    );
    if (!targetGamerClub || targetState.screen !== 'DASHBOARD') {
      return;
    }
    const resolvedCareerId = resolveCareerIdForState(
      targetState,
      targetGamerClub.id
    );
    const locked = readActiveLockedMatchSession(resolvedCareerId);
    if (!locked) return;

    const bundle = await offlineSaveStorage.loadAsync<ActiveMatchdayBroadcast | null>(
      LOCKED_BROADCAST_BUNDLE_KEY,
      null
    );
    const committedKeys =
      targetState.committedMatchweekKeys ??
      targetState.leagueHistory.committedMatchweekKeys ??
      [];
    if (
      !bundle ||
      bundle.gamerClubId !== targetGamerClub.id ||
      locked.userClubId !== targetGamerClub.id ||
      committedKeys.includes(
        getMatchweekCommitKey(bundle.season, bundle.matchweek)
      )
    ) {
      clearMatchSessionLockAfterCompletion();
      offlineSaveStorage.remove(LOCKED_BROADCAST_BUNDLE_KEY);
      activeLockedRecordRef.current = null;
      setLockedMatchSession(null);
      return;
    }

    activeLockedRecordRef.current = locked;
    setLockedMatchSession(locked);
    setActiveMatchdayBroadcast(bundle);
    setLifecyclePhase('JALANNYA_PERTANDINGAN');
  };

  useEffect(() => {
    if (!idbReady || lockedMatchCheckedOnBootRef.current) return;
    lockedMatchCheckedOnBootRef.current = true;
    void tryRestoreLockedMatchSessionAsync(state);
  }, [idbReady, state]);

  // Auto-Save asynchronous ke IndexedDB (menimpa satu slot aktif yang sama tanpa duplikasi)
  useEffect(() => {
    if (!idbReady || state.screen === 'SETUP' || !gamerClub) return;
    if (lastAutoSavedStateRef.current === state) return;
    void persistOfflineCareerSnapshot(state);
  }, [idbReady, state, gamerClub]);

  // Sinkronkan rekor pertemuan lintas musim (All-Time H2H) ke IndexedDB
  useEffect(() => {
    if (!idbReady) return;
    const currentMap = state.leagueHistory.allTimeHeadToHead;
    if (!currentMap || Object.keys(currentMap).length === 0) return;
    void (async () => {
      const existing = await readAllTimeHeadToHeadStorage();
      const merged = mergeAllTimeHeadToHeadMaps(currentMap, existing);
      await writeAllTimeHeadToHeadStorage(merged);
    })();
  }, [idbReady, state.leagueHistory.allTimeHeadToHead]);

  // Simpan referensi terbaru untuk listener native Android tanpa stale closure
  useEffect(() => {
    latestStateRef.current = state;
    latestGamerClubRef.current = gamerClub;
  }, [state, gamerClub]);

  useEffect(() => {
    backButtonHandlerRef.current = () => {
      if (showSplash) {
        setShowSplash(false);
        return;
      }
      if (exitConfirmOpen) {
        setExitConfirmOpen(false);
        return;
      }
      if (fyiModalOpen) {
        setFyiModalOpen(false);
        return;
      }
      if (showAiTransferSummary) {
        setShowAiTransferSummary(false);
        return;
      }
      if (activeMatchdayBroadcast) {
        const handledByOverlay = broadcastBackHandlerRef.current?.() ?? false;
        if (!handledByOverlay) {
          setToast({
            type: 'error',
            message:
              lifecyclePhase === 'PEMBERITAAN_MEDIA'
                ? 'Pilih salah satu sikap pada konferensi pers sebelum kembali ke persiapan lineup.'
                : 'Selesaikan atau tutup siaran laga sebelum keluar.',
          });
        }
        return;
      }
      if (state.screen === 'SETUP' && setupStep !== 'MENU') {
        if (setupStep === 'SELECT_CLUB') {
          setSetupStep('SELECT_MODE');
        } else if (setupStep === 'SELECT_MODE') {
          setSetupStep('SELECT_TUTORIAL');
        } else {
          setSetupStep('MENU');
        }
        return;
      }
      if (state.screen === 'DASHBOARD' && activeTab !== 'HOME') {
        setActiveTab('HOME');
        return;
      }

      setExitConfirmOpen(true);
    };
  }, [
    showSplash,
    exitConfirmOpen,
    fyiModalOpen,
    showAiTransferSummary,
    activeMatchdayBroadcast,
    lifecyclePhase,
    state.screen,
    setupStep,
    activeTab,
  ]);

  // Inisialisasi Android APK Native Bridge (Status Bar, Lifecycle, Back Button)
  useEffect(() => {
    void initAndroidStatusBar('#020617');

    const cleanupLifecycle = registerAndroidLifecycleHandlers({
      onHardwareBackPressed: () => {
        backButtonHandlerRef.current();
      },
      onAppBackgrounded: () => {
        // Jeda simulasi live, hentikan suara komentator & stadion, dan simpan progres ke IndexedDB saat pindah aplikasi / tab
        stopAllMatchAudio();
        setBroadcastPauseSignal((n) => n + 1);
        const snap = latestStateRef.current;
        if (snap.screen !== 'SETUP' && latestGamerClubRef.current) {
          void persistOfflineCareerSnapshot(snap);
        }
      },
    });

    return () => {
      cleanupLifecycle();
    };
  }, []);

  // ============================================================================
  // SAVE / LOAD (INDEXEDDB QuantumPitchDB/saves & JSON BACKUP) + RESET
  // ============================================================================

  const handleSaveToManualSlot = async (slotIndex: number) => {
    const slotKey = MANUAL_SLOT_KEYS[slotIndex];
    if (!slotKey || !gamerClub) return;
    const saved = await writeSaveSlot(slotKey, slotIndex + 1, state);
    if (saved) {
      await refreshSaveSummaries();
      notify(
        'success',
        `Karier disimpan ke Slot ${slotIndex + 1} (${saved.clubName} · M${saved.season} P${saved.currentWeek}).`
      );
    } else {
      notify('error', `Gagal menyimpan ke Slot ${slotIndex + 1}.`);
    }
  };

  const applyLoadedCareerState = async (
    rawLoaded: GameState,
    label: string
  ) => {
    const loaded = normalizeLoadedGameState(rawLoaded) ?? rawLoaded;
    const storedH2h = await readAllTimeHeadToHeadStorage();
    const mergedAllTime = mergeAllTimeHeadToHeadMaps(
      storedH2h,
      loaded.leagueHistory.allTimeHeadToHead
    );
    await writeAllTimeHeadToHeadStorage(mergedAllTime);
    const hydratedState: GameState = {
      ...loaded,
      leagueHistory: {
        ...loaded.leagueHistory,
        allTimeHeadToHead: mergedAllTime,
      },
    };
    lastAutoSavedStateRef.current = hydratedState;
    setActiveMatchdayBroadcast(null);
    activeLockedRecordRef.current = null;
    setLockedMatchSession(null);
    setState(hydratedState);
    await writeSaveSlot(AUTOSAVE_KEY, 0, hydratedState);
    await tryRestoreLockedMatchSessionAsync(hydratedState);
    setActiveTab('HOME');
    await refreshSaveSummaries();
    notify(
      'success',
      `${label} berhasil dimuat: Musim ${loaded.season}, Pekan ${loaded.currentWeek}.`
    );
  };

  const handleLoadFromSlot = async (slotKey: string, label: string) => {
    const loaded = await readSaveSlotState(slotKey);
    if (!loaded) {
      notify('error', `Data pada ${label} tidak ditemukan atau rusak.`);
      return;
    }
    await applyLoadedCareerState(loaded, label);
  };

  const handleLoadFromMultiSlot = async (
    slotId: SaveSlotId,
    label: string
  ) => {
    const targetKey =
      slotId === 'AUTOSAVE'
        ? AUTOSAVE_KEY
        : slotId === 'SLOT_1'
          ? MANUAL_SLOT_KEYS[0]
          : slotId === 'SLOT_2'
            ? MANUAL_SLOT_KEYS[1]
            : MANUAL_SLOT_KEYS[2];
    const loadedFromUnified = await readSaveSlotState(targetKey);
    if (loadedFromUnified) {
      await applyLoadedCareerState(loadedFromUnified, label);
      return;
    }
    const fromMulti = await loadFromSpecificSlot<GameState>(slotId);
    if (fromMulti && fromMulti.clubs) {
      await applyLoadedCareerState(fromMulti, label);
      return;
    }
    notify('error', `Data pada ${label} tidak ditemukan atau rusak.`);
  };

  const handleDeleteManualSlot = async (slotIndex: number) => {
    const slotKey = MANUAL_SLOT_KEYS[slotIndex];
    if (!slotKey) return;
    await deleteSaveSlot(slotKey);
    const slotIdMap: SaveSlotId[] = ['SLOT_1', 'SLOT_2', 'SLOT_3'];
    const targetSlotId = slotIdMap[slotIndex];
    if (targetSlotId) {
      await deleteSpecificSlot(targetSlotId);
    }
    await refreshSaveSummaries();
    notify('success', `Slot ${slotIndex + 1} berhasil dihapus.`);
  };

  const handleContinueCareer = async () => {
    const fromAutosave = await readSaveSlotState(AUTOSAVE_KEY);
    if (fromAutosave) {
      await applyLoadedCareerState(fromAutosave, 'Karier Terakhir');
      return;
    }
    const latestFromMulti = await loadFromSpecificSlot<GameState>('AUTOSAVE');
    if (latestFromMulti && latestFromMulti.clubs) {
      await applyLoadedCareerState(latestFromMulti, 'Karier Terakhir');
      return;
    }
    if (!continueSaveSummary) return;
    await handleLoadFromSlot(
      continueSaveSummary.slotKey,
      `Karier ${continueSaveSummary.clubName}`
    );
  };

  const handleExportSave = () => {
    try {
      const compacted = compactGameStateForStorage(state);
      const json = JSON.stringify(compacted, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `quantum-pitch-musim${state.season}-pekan${state.currentWeek}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      notify('success', 'File save (.json) berhasil diekspor.');
    } catch {
      notify('error', 'Gagal mengekspor save file.');
    }
  };

  const handleImportSave = async (file: File) => {
    try {
      const text = await file.text();
      const rawParsed = JSON.parse(text) as
        | Partial<GameState>
        | { payload?: Partial<GameState>; state?: Partial<GameState> };
      const candidate =
        rawParsed && 'payload' in rawParsed && rawParsed.payload
          ? rawParsed.payload
          : rawParsed && 'state' in rawParsed && rawParsed.state
            ? rawParsed.state
            : (rawParsed as Partial<GameState>);
      const normalized = normalizeLoadedGameState(candidate);
      if (!normalized) {
        notify('error', 'Format file save (.json) tidak valid atau rusak.');
        return;
      }
      await applyLoadedCareerState(normalized, 'Berkas Cadangan');
    } catch {
      notify(
        'error',
        'Gagal membaca berkas karier. Pastikan format berkas benar.'
      );
    }
  };

  const handleResetGame = async () => {
    clearMatchSessionLockAfterCompletion();
    offlineSaveStorage.remove(LOCKED_BROADCAST_BUNDLE_KEY);
    activeLockedRecordRef.current = null;
    setLockedMatchSession(null);
    setActiveMatchdayBroadcast(null);
    await purgeAllSaveDataForNewGame();
    await deleteSaveSlot(AUTOSAVE_KEY);
    await clearCareerSaveOffline();
    setClubAtmosphere(ensureClubAtmosphereState(null));
    setCbaStore({});
    setDynastyLedgerState(createEmptyDynastyLedger());
    setLastFinancialLedger(null);
    await refreshSaveSummaries();
    setNewCareerConfirmOpen(false);
    setSetupStep('MENU');
    const fresh = createInitialState({ fresh: true });
    lastAutoSavedStateRef.current = fresh;
    setState(fresh);
    setTutorialSession(
      createInteractiveTutorialSession('WITHOUT_TUTORIAL', 'ORIGINAL_ROSTERS')
    );
    setActiveTab('HOME');
    notify('success', 'Data karier lama dibersihkan total. Pilih mode karier baru.');
  };

  const handleExportOfflineJson = () => {
    if (!gamerClub) {
      notify('error', 'Pilih klub terlebih dahulu sebelum mengekspor cadangan.');
      return;
    }
    const compacted = compactGameStateForStorage(state);
    const jsonText = buildCareerJsonExportString({
      state: compacted,
      userClubName: gamerClub.name,
      seasonYear: state.season,
      currentWeek: state.currentWeek,
    });
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeClub = gamerClub.shortName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    a.href = url;
    a.download = `cadangan_karier_${safeClub}_m${state.season}_p${state.currentWeek}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    void persistOfflineCareerSnapshot(state);
    notify('success', 'Cadangan data karier berhasil disimpan ke perangkat Anda.');
  };

  const handleApplyOfflineJsonImport = async (rawText: string) => {
    const parsed = parseCareerJsonImportString<GameState>(rawText);
    if (!parsed.ok) {
      notify('error', parsed.error);
      return;
    }
    const normalized =
      normalizeLoadedGameState(parsed.envelope.payload) ??
      parsed.envelope.payload;
    await applyLoadedCareerState(
      normalized,
      `Cadangan karier ${parsed.envelope.summary.userClubName}`
    );
    setJsonImportText('');
  };

  const handleOfflineJsonFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await handleApplyOfflineJsonImport(text);
    } catch {
      notify('error', 'Gagal membaca berkas karier dari perangkat.');
    } finally {
      event.target.value = '';
    }
  };

  // ============================================================================
  // SCREEN 1: DIRECT CLUB SELECTION -> DASHBOARD
  // ============================================================================

  const handleSelectClub = async (
    clubId: string,
    startMode: CareerStartMode = 'ORIGINAL_ROSTERS',
    tutorialChoice: TutorialPreferenceChoice = 'WITH_TUTORIAL'
  ) => {
    if (!state.clubs[clubId]) return;

    await purgeAllSaveDataForNewGame();
    activeLockedRecordRef.current = null;
    setLockedMatchSession(null);
    setActiveMatchdayBroadcast(null);
    setClubAtmosphere(ensureClubAtmosphereState(null));
    setCbaStore({});
    setDynastyLedgerState(createEmptyDynastyLedger());
    setLastFinancialLedger(null);

    const freshBase = createInitialState({ fresh: true });
    lastAutoSavedStateRef.current = freshBase;
    const selectedClub = freshBase.clubs[clubId];
    if (!selectedClub) return;

    const preparedClubs: Record<string, ClubState> = {};
    for (const c of Object.values(freshBase.clubs)) {
      preparedClubs[c.id] = {
        ...c,
        startingXI: [...c.startingXI],
        bench: [...c.bench],
        isGamer: c.id === clubId,
      };
    }

    const initialized = initializeLeagueRosterContracts({
      clubs: preparedClubs,
      players: freshBase.players,
      seasonYear: 1,
    });
    const nextClubs = initialized.clubs;
    const nextPlayers = initialized.players;

    const chosen = nextClubs[clubId];
    const allIds = Array.from(new Set([...chosen.startingXI, ...chosen.bench]));
    const caps = pickDefaultClubCaptains(allIds, nextPlayers);
    chosen.captainId = chosen.captainId ?? caps.captainId;
    chosen.viceCaptainId = chosen.viceCaptainId ?? caps.viceCaptainId;

    const unlockedFormations =
      chosen.selectedFormationIds && chosen.selectedFormationIds.length > 0
        ? [...chosen.selectedFormationIds]
        : [chosen.formationId];
    const unlockedStrategies =
      chosen.selectedTacticIds && chosen.selectedTacticIds.length > 0
        ? [...chosen.selectedTacticIds]
        : [chosen.tacticId];

    if (startMode === 'INAUGURAL_DRAFT') {
      const clubEntities: ClubEntity[] = ensureClubsHave25FirstTeamPlayers(
        Object.values(nextClubs).map((c) => {
          const coach =
            state.coaches[c.coachId] ?? Object.values(state.coaches)[0];
          return toClubEntity({
            club: c,
            coach,
            players: nextPlayers,
            seasonYear: 1,
          });
        })
      );

      const extraCoachPool = Object.values(freshBase.coaches)
        .filter((c) => !isInterimCoach(c))
        .map((c) => toDynastyCoachEntity(c));

      const createdSession = createInauguralFantasyDraftSession({
        clubs: clubEntities,
        extraCoachPool,
        seasonYear: 1,
      });
      const activeSession = simulateFantasyDraftUntilUserTurn({
        session: createdSession,
        userClubId: clubId,
      });

      const newCareerSeed = generateUniqueCareerSeed(clubId);
      const nextState: GameState = {
        ...freshBase,
        screen: 'INAUGURAL_DRAFT_ROOM',
        season: 1,
        currentWeek: 0,
        careerSeed: newCareerSeed,
        careerId: `career_${clubId}_${newCareerSeed}`,
        clubs: nextClubs,
        players: nextPlayers,
        fixtures: [],
        unlockedFormationIds: unlockedFormations,
        unlockedStrategyIds: unlockedStrategies,
        lastWeekResults: [],
        lastWeekMediaDigest: null,
        draftState: null,
        careerStartMode: 'INAUGURAL_DRAFT',
        inauguralDraftSession: activeSession,
        calendarState: createInitialSeasonCalendar(2026),
        publishedMediaNews: [],
        publishedMediaTemplateIds: [],
        leagueHistory: {
          ...createEmptyLeagueHistory(nextClubs),
          allTimeHeadToHead: {},
          committedMatchweekKeys: [],
        },
      };

      setState(nextState);
      setTutorialSession(
        createInteractiveTutorialSession(tutorialChoice, 'INAUGURAL_DRAFT')
      );
      setActiveTab('HOME');
      void persistOfflineCareerSnapshot(nextState);
      notify(
        'success',
        `Draft Awal Musim dibuka! ${createdSession.availableCoaches.length} pelatih & ${createdSession.availablePlayers.length} pemain Tim Utama masuk ke pool 26 putaran.`
      );
      return;
    }

    const originalClubEntities: ClubEntity[] = Object.values(nextClubs).map(
      (c) => {
        const coach =
          state.coaches[c.coachId] ?? Object.values(state.coaches)[0];
        return toClubEntity({
          club: c,
          coach,
          players: nextPlayers,
          seasonYear: 1,
        });
      }
    );
    const { clubsWithReserves, reserveLeague } =
      initializeOriginalCareerWithReserves({
        clubs: originalClubEntities,
        seasonYear: 2026,
      });
    for (const ent of clubsWithReserves) {
      const targetClub = nextClubs[ent.id];
      if (!targetClub) continue;
      const existingIds = new Set([
        ...targetClub.startingXI,
        ...targetClub.bench,
        ...(targetClub.reserveIds ?? []),
      ]);
      const addedReserveIds: string[] = [];
      for (const dp of ent.roster) {
        if (!nextPlayers[dp.id]) {
          const sim = toSimPlayer(
            { ...dp, position: dp.primaryPosition },
            ent.id
          );
          nextPlayers[dp.id] = {
            ...sim,
            currentClubId: ent.id,
            age: dp.age,
            shirtNumber: dp.shirtNumber,
            baseOvr: dp.overall,
            overall: dp.overall,
            potential: dp.potential,
            pace: dp.attributes.pace,
            shooting: dp.attributes.shooting,
            passing: dp.attributes.passing,
            dribbling: dp.attributes.dribbling,
            defending: dp.attributes.defending,
            physical: dp.attributes.physical,
            vision: dp.attributes.vision,
            heading: dp.attributes.heading,
            goalkeeping: dp.attributes.goalkeeping,
            contract: { ...dp.contract },
          };
        }
        if (!existingIds.has(dp.id)) {
          addedReserveIds.push(dp.id);
        }
      }
      nextClubs[ent.id] = {
        ...targetClub,
        reserveIds: [...(targetClub.reserveIds ?? []), ...addedReserveIds],
        reserveAcademyRoster: ent.reserveAcademyRoster ?? [],
      };
    }

    const newCareerSeed = generateUniqueCareerSeed(clubId);
    const leagueFixtures = generate38WeekSchedule(Object.keys(nextClubs));
    const preSeasonFriendly = createPreSeasonFriendlyFixture({
      season: 1,
      gamerClub: nextClubs[clubId],
      allFormationIds: Object.keys(freshBase.formations),
      allStrategyIds: Object.keys(freshBase.strategies),
      careerSeed: newCareerSeed,
    });
    const fixtures = [preSeasonFriendly, ...leagueFixtures];
    const freshCba = seedClubCbaState(nextClubs[clubId], nextPlayers, 1);

    setCbaStore((prevStore) => {
      const nextStore = { ...prevStore, [chosen.id]: freshCba };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
      return nextStore;
    });

    const baseNextState: GameState = {
      ...freshBase,
      screen: 'DASHBOARD',
      season: 1,
      currentWeek: 0,
      careerSeed: newCareerSeed,
      careerId: `career_${clubId}_${newCareerSeed}`,
      clubs: nextClubs,
      players: nextPlayers,
      fixtures,
      unlockedFormationIds: unlockedFormations,
      unlockedStrategyIds: unlockedStrategies,
      lastWeekResults: [],
      lastWeekMediaDigest: null,
      draftState: null,
      careerStartMode: 'ORIGINAL_ROSTERS',
      inauguralDraftSession: null,
      calendarState: createInitialSeasonCalendar(2026),
      reserveLeagueState: reserveLeague,
      conditionalEventState: undefined,
      publishedMediaNews: [],
      publishedMediaTemplateIds: [],
      leagueHistory: {
        ...createEmptyLeagueHistory(nextClubs),
        allTimeHeadToHead: {},
        committedMatchweekKeys: [],
      },
    };

    const evaluatedInitial = evaluateAndApplyWeeklyConditionalEvents({
      gameState: baseNextState,
      gamerClubId: chosen.id,
      activeCalendar: baseNextState.calendarState!,
      activeFinances: freshCba.finances,
      activeAtmosphere: ensureClubAtmosphereState(nextClubs[chosen.id]?.atmosphere),
      incrementTotalWeeksElapsed: true,
    });
    setClubAtmosphere(evaluatedInitial.nextAtmosphere);
    offlineSaveStorage.save(
      CLUB_ATMOSPHERE_STORAGE_KEY,
      evaluatedInitial.nextAtmosphere
    );
    setCbaStore((prevStore) => {
      const updated = {
        ...prevStore,
        [chosen.id]: {
          ...freshCba,
          finances: evaluatedInitial.updatedFinances,
          roster:
            evaluatedInitial.updatedRoster.length > 0
              ? evaluatedInitial.updatedRoster.map((p) => ({
                  ...p,
                  position: p.primaryPosition,
                }))
              : freshCba.roster,
        },
      };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, updated);
      return updated;
    });

    setState(evaluatedInitial.nextState);
    setTutorialSession(
      createInteractiveTutorialSession(tutorialChoice, 'ORIGINAL_ROSTERS')
    );
    setActiveTab('HOME');
    void persistOfflineCareerSnapshot(evaluatedInitial.nextState);
    notify(
      'success',
      `${chosen.name} siap memulai Musim 1 di bawah Batas Gaji Liga (€${CBA_CONSTANTS.SOFT_SALARY_CAP.toFixed(0)}M).`
    );
  };

  const persistInauguralDraftSession = (
    updatedSession: InauguralDraftSession
  ) => {
    const nextState: GameState = {
      ...state,
      screen: 'INAUGURAL_DRAFT_ROOM',
      inauguralDraftSession: updatedSession,
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
  };

  const handleInauguralPickCandidate = (
    kind: 'COACH' | 'PLAYER',
    id: string
  ) => {
    const session = state.inauguralDraftSession;
    if (!session) return;
    const res = executeFantasyDraftSelection({
      session,
      candidateKind: kind,
      candidateId: id,
    });
    if (!res.success) {
      notify('error', res.reason ?? 'Pilihan tidak dapat dilakukan.');
      return;
    }
    const latestLog = res.updatedSession.draftLogs[0];
    persistInauguralDraftSession(res.updatedSession);
    if (latestLog) {
      notify(
        'success',
        `Memilih ${latestLog.pickedName} (${latestLog.roleLabel}, Rating ${latestLog.rating}) — €${latestLog.assignedSalary.toFixed(1)}M/thn.`
      );
    }
  };

  const handleInauguralSimToUserTurn = () => {
    const session = state.inauguralDraftSession;
    if (!session || !gamerClub) return;
    const updated = simulateFantasyDraftUntilUserTurn({
      session,
      userClubId: gamerClub.id,
    });
    persistInauguralDraftSession(updated);
    if (!updated.isActive) {
      notify('success', 'Seluruh 26 putaran draft telah selesai!');
    } else {
      notify('success', 'Giliran klub Anda tiba di ruang draft.');
    }
  };

  const handleInauguralAutoDraftRemaining = () => {
    const session = state.inauguralDraftSession;
    if (!session) return;
    const updated = autoCompleteFantasyDraft(session);
    persistInauguralDraftSession(updated);
    notify(
      'success',
      'Auto-Draft selesai! Seluruh 20 klub telah memiliki pelatih & 25 pemain Tim Utama.'
    );
  };

  const handleInauguralFinalize = () => {
    const session = state.inauguralDraftSession;
    if (!session || !gamerClub) return;

    const originalClubsRef: ClubEntity[] = Object.values(state.clubs).map(
      (c) => {
        const coach =
          state.coaches[c.coachId] ?? Object.values(state.coaches)[0];
        return toClubEntity({
          club: c,
          coach,
          players: state.players,
          seasonYear: 1,
        });
      }
    );

    const { readyClubs, reserveLeague, initialFreeAgents, summary } =
      completeFantasyDraftWithAutoReserves({
        draftSession: session,
        originalClubsReference: originalClubsRef,
        userClubId: gamerClub.id,
      });

    const nextPlayers: Record<string, Player> = { ...state.players };
    const nextCoaches: Record<string, Coach> = { ...state.coaches };
    for (const fa of initialFreeAgents) {
      if (nextPlayers[fa.id]) {
        nextPlayers[fa.id] = {
          ...nextPlayers[fa.id],
          currentClubId: 'free_agent',
        };
      }
    }
    const nextClubs: Record<string, ClubState> = {};

    for (const entity of readyClubs) {
      const oldClub = state.clubs[entity.id];
      if (!oldClub) continue;

      if (entity.coach && nextCoaches[entity.coach.id]) {
        nextCoaches[entity.coach.id] = {
          ...nextCoaches[entity.coach.id],
          contractYearsRemaining: entity.coach.contractYearsRemaining,
          annualSalary: entity.coach.annualSalary,
          traits:
            entity.coach.traits ??
            nextCoaches[entity.coach.id].traits ??
            [],
        };
      }

      const squadIds: string[] = [];
      for (const dp of entity.roster) {
        const sim = toSimPlayer(
          { ...dp, position: dp.primaryPosition },
          entity.id
        );
        nextPlayers[dp.id] = {
          ...sim,
          currentClubId: entity.id,
          age: dp.age,
          shirtNumber: dp.shirtNumber,
          baseOvr: dp.overall,
          overall: dp.overall,
          potential: dp.potential,
          pace: dp.attributes.pace,
          shooting: dp.attributes.shooting,
          passing: dp.attributes.passing,
          dribbling: dp.attributes.dribbling,
          defending: dp.attributes.defending,
          physical: dp.attributes.physical,
          vision: dp.attributes.vision,
          heading: dp.attributes.heading,
          goalkeeping: dp.attributes.goalkeeping,
          stamina: 96,
          injuryWeeks: 0,
          injuredMatchesRemaining: 0,
          injuryMatchesRemaining: 0,
          yellowCards: 0,
          yellowCardsAccumulated: 0,
          suspendedWeeks: 0,
          suspendedMatchesRemaining: 0,
          seasonApps: 0,
          seasonGoals: 0,
          seasonAssists: 0,
          seasonCleanSheets: 0,
          seasonConceded: 0,
          seasonSaves: 0,
          seasonKeyDuelsWon: 0,
          seasonMotmCount: 0,
          seasonRedCards: 0,
          seasonH2hDeltaSum: 0,
          seasonRatingSum: 0,
          contract: { ...dp.contract },
          traits: dp.traits ?? sim.traits ?? [],
        };
        squadIds.push(dp.id);
      }

      const sortedPlayers = squadIds
        .map((id) => nextPlayers[id])
        .filter((p): p is Player => Boolean(p));
      const gk =
        sortedPlayers.find((p) => p.primaryPos === 'GK') ?? sortedPlayers[0];
      const outfield = sortedPlayers
        .filter((p) => p.id !== gk?.id)
        .sort((a, b) => b.baseOvr - a.baseOvr);
      const nextXI = gk
        ? [gk.id, ...outfield.slice(0, 10).map((p) => p.id)]
        : outfield.slice(0, 11).map((p) => p.id);
      const xiSet = new Set(nextXI);
      const nonStarters = squadIds.filter((id) => !xiSet.has(id));
      const nextBench = nonStarters.slice(0, 7);
      const nextReserveIds = nonStarters.slice(7);
      const caps = pickDefaultClubCaptains(squadIds, nextPlayers);

      nextClubs[entity.id] = {
        ...oldClub,
        coachId: entity.coach?.id ?? oldClub.coachId,
        presidentTraits: entity.presidentTraits ?? oldClub.presidentTraits,
        startingXI: nextXI,
        bench: nextBench,
        reserveIds: nextReserveIds,
        reserveAcademyRoster: entity.reserveAcademyRoster ?? [],
        captainId: caps.captainId,
        viceCaptainId: caps.viceCaptainId,
        finances: ensureExtendedClubFinances(entity.finances),
        atmosphere: ensureClubAtmosphereState(entity.atmosphere),
        stats: {
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          pts: 0,
        },
        consecutiveStrategyWeeks: 0,
        lastStrategyId: oldClub.tacticId,
      };
    }

    const userEntity = readyClubs.find((c) => c.id === gamerClub.id);
    if (userEntity) {
      const nextCbaEntry: ClubCbaState = {
        clubId: userEntity.id,
        seasonYear: 1,
        roster: userEntity.roster.map((p) => ({
          ...p,
          position: p.primaryPosition,
        })),
        finances: ensureExtendedClubFinances(userEntity.finances),
        freeAgentPool: initialFreeAgents,
        draftedIds: [],
        pendingFreeAgents: [],
        pendingTeamOptions: [],
        lastSeasonLog: [
          `Drafting Sejak Awal selesai: ${userEntity.roster.length} pemain utama siap untuk Pekan 1.`,
        ],
        draftPickLogs: [],
      };
      setCbaStore((prevStore) => {
        const nextStore = { ...prevStore, [userEntity.id]: nextCbaEntry };
        offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
        return nextStore;
      });
    }

    const leagueFixtures = generate38WeekSchedule(Object.keys(nextClubs));
    const preSeasonFriendly = createPreSeasonFriendlyFixture({
      season: 1,
      gamerClub: nextClubs[gamerClub.id],
      allFormationIds: Object.keys(state.formations),
      allStrategyIds: Object.keys(state.strategies),
      careerSeed: state.careerSeed,
    });
    const fixtures = [preSeasonFriendly, ...leagueFixtures];
    const baseNextState: GameState = {
      ...state,
      screen: 'DASHBOARD',
      season: 1,
      currentWeek: 0,
      clubs: nextClubs,
      players: nextPlayers,
      coaches: nextCoaches,
      fixtures,
      lastWeekResults: [],
      lastWeekMediaDigest: null,
      committedMatchweekKeys: [],
      inauguralDraftSession: null,
      careerStartMode: 'INAUGURAL_DRAFT',
      calendarState: createInitialSeasonCalendar(2026),
      reserveLeagueState: reserveLeague,
      conditionalEventState: undefined,
      publishedMediaNews: [],
      publishedMediaTemplateIds: [],
      leagueHistory: {
        ...createEmptyLeagueHistory(nextClubs),
        allTimeHeadToHead: {},
        committedMatchweekKeys: [],
      },
    };

    const evaluatedInitial = evaluateAndApplyWeeklyConditionalEvents({
      gameState: baseNextState,
      gamerClubId: gamerClub.id,
      activeCalendar: baseNextState.calendarState!,
      activeFinances: userEntity
        ? ensureExtendedClubFinances(userEntity.finances)
        : undefined,
      activeAtmosphere: ensureClubAtmosphereState(
        nextClubs[gamerClub.id]?.atmosphere
      ),
      incrementTotalWeeksElapsed: true,
    });
    setClubAtmosphere(evaluatedInitial.nextAtmosphere);
    offlineSaveStorage.save(
      CLUB_ATMOSPHERE_STORAGE_KEY,
      evaluatedInitial.nextAtmosphere
    );
    if (userEntity) {
      setCbaStore((prevStore) => {
        const curr = prevStore[userEntity.id];
        if (!curr) return prevStore;
        const nextStore = {
          ...prevStore,
          [userEntity.id]: {
            ...curr,
            finances: evaluatedInitial.updatedFinances,
            roster:
              evaluatedInitial.updatedRoster.length > 0
                ? evaluatedInitial.updatedRoster.map((p) => ({
                    ...p,
                    position: p.primaryPosition,
                  }))
                : curr.roster,
          },
        };
        offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
        return nextStore;
      });
    }

    setState(evaluatedInitial.nextState);
    setActiveTab('HOME');
    setTutorialSession((prev) => {
      if (!prev.isEnabled || !prev.isActive) return prev;
      const step = prev.steps[prev.currentStepIndex];
      return step?.targetRoute === 'DRAFT_ROOM'
        ? advanceTutorialStep(prev)
        : prev;
    });
    setPostDraftSummaryModal(summary);
    void persistOfflineCareerSnapshot(evaluatedInitial.nextState);
    notify(
      'success',
      `${gamerClub.name} siap memulai Pra-Musim dengan ${summary.firstTeamCount} pemain utama & ${summary.reserveAcademyCount} pemain Tim Cadangan & Akademi hasil auto-draft!`
    );
  };

  // ============================================================================
  // LEGACY INITIAL DRAFT HANDLERS
  // ============================================================================

  const handleDrawCoaches = () => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 2 || draft.coachCandidateIds.length > 0) {
        return prev;
      }
      const picked = Object.values(prev.coaches)
        .filter((c) => !isInterimCoach(c))
        .sort((a, b) => b.rating - a.rating);
      return {
        ...prev,
        draftState: {
          ...draft,
          coachCandidateIds: picked.map((c) => c.id),
          selectedCoachId: null,
        },
      };
    });
  };

  const handleSelectCoachCandidate = (coachId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 2) return prev;
      if (!draft.coachCandidateIds.includes(coachId)) return prev;
      return {
        ...prev,
        draftState: {
          ...draft,
          selectedCoachId: coachId,
        },
      };
    });
  };

  const handleConfirmCoachStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (!gClub || !draft || draft.stage !== 2 || !draft.selectedCoachId) {
        return prev;
      }
      const chosenCoachId = draft.selectedCoachId;
      const isOwnedByAi = Object.values(prev.clubs).some(
        (c) => c.id !== gClub.id && c.coachId === chosenCoachId
      );
      const nextClubs = isOwnedByAi
        ? executeDirectCoachBarter(prev.clubs, gClub.id, chosenCoachId)
        : {
            ...prev.clubs,
            [gClub.id]: {
              ...gClub,
              coachId: chosenCoachId,
            },
          };

      return {
        ...prev,
        clubs: nextClubs,
        draftState: {
          ...draft,
          stage: 3,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 3: PILIH LANGSUNG 3 FORMASI
  // ============================================================================

  const handleToggleFormationCandidate = (formationId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 3 || !prev.formations[formationId]) {
        return prev;
      }

      const exists = draft.selectedFormationIds.includes(formationId);
      let nextSelected = draft.selectedFormationIds;
      if (exists) {
        nextSelected = draft.selectedFormationIds.filter(
          (id) => id !== formationId
        );
      } else if (draft.selectedFormationIds.length < 3) {
        nextSelected = [...draft.selectedFormationIds, formationId];
      }

      return {
        ...prev,
        draftState: {
          ...draft,
          selectedFormationIds: nextSelected,
        },
      };
    });
  };

  const handleConfirmFormationStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 3 ||
        draft.selectedFormationIds.length !== 3
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const preferredPick =
        draft.selectedFormationIds.find((fid) =>
          coach?.preferredFormations.includes(fid)
        ) ?? draft.selectedFormationIds[0];
      const loadout = validateSelectedTacticalLoadout({
        selectedFormationIds: draft.selectedFormationIds,
        selectedTacticIds: draft.selectedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: preferredPick,
        activeStrategyId: gClub.tacticId,
      });

      const chosenFormIds = loadout.selectedFormations.map((f) => f.id);

      return {
        ...prev,
        unlockedFormationIds: chosenFormIds,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            formationId: loadout.activeFormation.id,
            selectedFormationIds: chosenFormIds,
          },
        },
        draftState: {
          ...draft,
          selectedFormationIds: chosenFormIds,
          stage: 4,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 4: PILIH LANGSUNG 2 TAKTIK
  // ============================================================================

  const handleToggleStrategyCandidate = (strategyId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 4 || !prev.strategies[strategyId]) {
        return prev;
      }

      const exists = draft.selectedStrategyIds.includes(strategyId);
      let nextSelected = draft.selectedStrategyIds;
      if (exists) {
        nextSelected = draft.selectedStrategyIds.filter(
          (id) => id !== strategyId
        );
      } else if (draft.selectedStrategyIds.length < 2) {
        nextSelected = [...draft.selectedStrategyIds, strategyId];
      }

      return {
        ...prev,
        draftState: {
          ...draft,
          selectedStrategyIds: nextSelected,
        },
      };
    });
  };

  const handleConfirmStrategyStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 4 ||
        draft.selectedStrategyIds.length !== 2
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const preferredTac =
        draft.selectedStrategyIds.find((sid) => coach?.preferredTactic === sid) ??
        draft.selectedStrategyIds[0];

      const loadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          gClub.selectedFormationIds ?? draft.selectedFormationIds,
        selectedTacticIds: draft.selectedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: gClub.formationId,
        activeStrategyId: preferredTac,
      });

      const chosenFormIds = loadout.selectedFormations.map((f) => f.id);
      const chosenTacIds = loadout.selectedTactics.map((s) => s.id);
      const activeFormation = loadout.activeFormation;
      const draftSlots = buildStage5DraftSlots(
        activeFormation.slots,
        chosenFormIds,
        prev.formations
      );

      return {
        ...prev,
        unlockedFormationIds: chosenFormIds,
        unlockedStrategyIds: chosenTacIds,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            formationId: activeFormation.id,
            tacticId: loadout.activeStrategy.id,
            selectedFormationIds: chosenFormIds,
            selectedTacticIds: chosenTacIds,
          },
        },
        draftState: {
          ...draft,
          selectedFormationIds: chosenFormIds,
          selectedStrategyIds: chosenTacIds,
          stage: 5,
          draftSlots,
          activeSlotIndex: 0,
          drawnClubIds: null,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 5: SUSUN PEMAIN 23 SLOT
  // ============================================================================

  const handleSelectActiveDraftSlot = (slotIndex: number) => {
    setState((prev) => {
      if (!prev.draftState || prev.draftState.stage !== 5) return prev;
      if (prev.draftState.drawnClubIds) return prev;
      const slot = prev.draftState.draftSlots[slotIndex];
      if (!slot || slot.playerId !== null) return prev;
      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : prev.draftState.selectedFormationIds;
      const syncedSlots = syncEmptyBenchSlotTargets(
        prev.draftState.draftSlots,
        unlockedFormIds,
        prev.formations,
        prev.players
      );
      return {
        ...prev,
        draftState: {
          ...prev.draftState,
          draftSlots: syncedSlots,
          activeSlotIndex: slotIndex,
        },
      };
    });
  };

  const handleDrawTwoClubsForActiveSlot = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (!gClub || !draft || draft.stage !== 5 || draft.drawnClubIds) {
        return prev;
      }

      const activeSlot =
        draft.draftSlots[draft.activeSlotIndex] ??
        draft.draftSlots.find((s) => s.playerId === null);
      if (!activeSlot || activeSlot.playerId !== null) return prev;

      const drawnPair = drawTwoClubsFromAll20(
        prev.clubs,
        prev.players,
        gClub.id,
        draft.unassignedGamerOriginPool
      );

      return {
        ...prev,
        draftState: {
          ...draft,
          activeSlotIndex: activeSlot.slotIndex,
          drawnClubIds: drawnPair,
        },
      };
    });
  };

  const applySelfPoolSelection = (
    players: Record<string, Player>,
    clubs: Record<string, ClubState>,
    draft: NonNullable<GameState['draftState']>,
    gamerClubId: string,
    slotIndex: number,
    pickedPlayerId: string,
    unlockedFormationIds: string[],
    formations: Record<string, Formation>
  ): {
    players: Record<string, Player>;
    clubs: Record<string, ClubState>;
    draft: NonNullable<GameState['draftState']>;
  } => {
    const slot = draft.draftSlots[slotIndex];
    const picked = draft.unassignedGamerOriginPool.find(
      (p) => p.id === pickedPlayerId
    );
    if (!slot || !picked) return { players, clubs, draft };

    const nextPool = draft.unassignedGamerOriginPool.filter(
      (p) => p.id !== pickedPlayerId
    );
    const rawNextSlots = draft.draftSlots.map((s) =>
      s.slotIndex === slotIndex ? { ...s, playerId: picked.id } : s
    );

    const gClub = clubs[gamerClubId];
    const nextClubs: Record<string, ClubState> = {
      ...clubs,
      [gamerClubId]: {
        ...gClub,
        startingXI: rawNextSlots
          .slice(0, 11)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
        bench: rawNextSlots
          .slice(11, 23)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
      },
    };

    const nextPlayers: Record<string, Player> = {
      ...players,
      [picked.id]: {
        ...picked,
        currentClubId: gamerClubId,
      },
    };

    const nextSlots = syncEmptyBenchSlotTargets(
      rawNextSlots,
      unlockedFormationIds,
      formations,
      nextPlayers
    );

    const log: DraftTransactionLog = {
      slotNumber: slot.slotIndex + 1,
      slotPos: slot.pos,
      sourceClubId: gamerClubId,
      sourceClubName: gClub.name,
      isSelfClub: true,
      message: `${picked.name} (${picked.primaryPos}) direkrut dari pool asli ${gClub.name} tanpa barter.`,
    };

    const nextEmpty = nextSlots.find((s) => s.playerId === null);

    return {
      players: nextPlayers,
      clubs: nextClubs,
      draft: {
        ...draft,
        unassignedGamerOriginPool: nextPool,
        draftSlots: nextSlots,
        activeSlotIndex: nextEmpty ? nextEmpty.slotIndex : slotIndex,
        drawnClubIds: null,
        logs: [...draft.logs, log],
      },
    };
  };

  const applyAiClubSelection = (
    players: Record<string, Player>,
    clubs: Record<string, ClubState>,
    draft: NonNullable<GameState['draftState']>,
    gamerClubId: string,
    aiClubId: string,
    slotIndex: number,
    pickedPlayerId: string,
    unlockedFormationIds: string[],
    formations: Record<string, Formation>
  ): {
    players: Record<string, Player>;
    clubs: Record<string, ClubState>;
    draft: NonNullable<GameState['draftState']>;
  } => {
    const slot = draft.draftSlots[slotIndex];
    const picked = players[pickedPlayerId];
    const aiClub = clubs[aiClubId];
    const gClub = clubs[gamerClubId];
    if (!slot || !picked || !aiClub || !gClub) {
      return { players, clubs, draft };
    }

    // Prioritaskan pengganti dari unassignedGamerOriginPool yang cocok posisi utama pemain yang diambil
    const pickedLine = getPositionLine(picked.primaryPos);
    let repIdx = draft.unassignedGamerOriginPool.findIndex(
      (p) => p.primaryPos === picked.primaryPos
    );
    if (repIdx === -1) {
      repIdx = draft.unassignedGamerOriginPool.findIndex(
        (p) =>
          p.secondaryPos === picked.primaryPos ||
          getPositionLine(p.primaryPos) === pickedLine
      );
    }
    if (repIdx === -1) repIdx = 0;

    const replacement = draft.unassignedGamerOriginPool[repIdx];
    if (!replacement) {
      return { players, clubs, draft };
    }

    const nextPool = draft.unassignedGamerOriginPool.filter(
      (p) => p.id !== replacement.id
    );
    const rawNextSlots = draft.draftSlots.map((s) =>
      s.slotIndex === slotIndex ? { ...s, playerId: picked.id } : s
    );

    const nextAiXI = [...aiClub.startingXI];
    const nextAiBench = [...aiClub.bench];
    const xiIdx = slot.isStarter ? nextAiXI.indexOf(picked.id) : -1;
    if (xiIdx !== -1) {
      nextAiXI[xiIdx] = replacement.id;
    } else {
      const bIdx = nextAiBench.indexOf(picked.id);
      if (bIdx !== -1) {
        nextAiBench[bIdx] = replacement.id;
      }
    }

    const nextClubs: Record<string, ClubState> = {
      ...clubs,
      [gamerClubId]: {
        ...gClub,
        startingXI: rawNextSlots
          .slice(0, 11)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
        bench: rawNextSlots
          .slice(11, 23)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
      },
      [aiClub.id]: {
        ...aiClub,
        startingXI: nextAiXI,
        bench: nextAiBench,
      },
    };

    const nextPlayers: Record<string, Player> = {
      ...players,
      [picked.id]: {
        ...picked,
        currentClubId: gamerClubId,
      },
      [replacement.id]: {
        ...replacement,
        currentClubId: aiClub.id,
      },
    };

    const nextSlots = syncEmptyBenchSlotTargets(
      rawNextSlots,
      unlockedFormationIds,
      formations,
      nextPlayers
    );

    const log: DraftTransactionLog = {
      slotNumber: slot.slotIndex + 1,
      slotPos: slot.pos,
      sourceClubId: aiClub.id,
      sourceClubName: aiClub.name,
      isSelfClub: false,
      message: `${picked.name} (${picked.primaryPos}) bergabung <-> ${replacement.name} (${replacement.primaryPos}) mengisi posisinya di ${aiClub.name}.`,
    };

    const nextEmpty = nextSlots.find((s) => s.playerId === null);

    return {
      players: nextPlayers,
      clubs: nextClubs,
      draft: {
        ...draft,
        unassignedGamerOriginPool: nextPool,
        draftSlots: nextSlots,
        activeSlotIndex: nextEmpty ? nextEmpty.slotIndex : slotIndex,
        drawnClubIds: null,
        logs: [...draft.logs, log],
      },
    };
  };

  const handlePickPlayerForActiveSlot = (
    sourceClubId: string,
    playerId: string
  ) => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 5 ||
        !draft.drawnClubIds ||
        !draft.drawnClubIds.includes(sourceClubId)
      ) {
        return prev;
      }

      const activeSlot = draft.draftSlots[draft.activeSlotIndex];
      if (!activeSlot || activeSlot.playerId !== null) return prev;
      if (
        !activeSlot.isStarter &&
        sourceClubId !== gClub.id &&
        !prev.clubs[sourceClubId]?.bench.includes(playerId)
      ) {
        return prev;
      }

      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : draft.selectedFormationIds;

      const updated =
        sourceClubId === gClub.id
          ? applySelfPoolSelection(
              prev.players,
              prev.clubs,
              draft,
              gClub.id,
              draft.activeSlotIndex,
              playerId,
              unlockedFormIds,
              prev.formations
            )
          : applyAiClubSelection(
              prev.players,
              prev.clubs,
              draft,
              gClub.id,
              sourceClubId,
              draft.activeSlotIndex,
              playerId,
              unlockedFormIds,
              prev.formations
            );

      return {
        ...prev,
        players: updated.players,
        clubs: updated.clubs,
        draftState: updated.draft,
      };
    });
  };

  const handleAutoFillRemainingSlots = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const initialDraft = prev.draftState;
      if (!gClub || !initialDraft || initialDraft.stage !== 5) return prev;

      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : initialDraft.selectedFormationIds;

      let curDraft: NonNullable<GameState['draftState']> = initialDraft;
      let curPlayers = { ...prev.players };
      let curClubs = { ...prev.clubs };

      for (let i = 0; i < curDraft.draftSlots.length; i++) {
        const slot = curDraft.draftSlots[i];
        if (!slot || slot.playerId !== null) continue;

        const targetPos = slot.pos;

        const pair: [string, string] =
          slot.slotIndex === curDraft.activeSlotIndex && curDraft.drawnClubIds
            ? curDraft.drawnClubIds
            : drawTwoClubsFromAll20(
                curClubs,
                curPlayers,
                gClub.id,
                curDraft.unassignedGamerOriginPool
              );

        const candidates: Array<{
          sourceClubId: string;
          player: Player;
          projectedScore: number;
        }> = [];

        for (const cid of pair) {
          const isSelf = cid === gClub.id;
          // Slot 1-11: tampilkan seluruh 23 pemain klub AI; Slot 12-23: eliminasi 11 starter klub AI (hanya 12 bench)
          const poolPlayers = isSelf
            ? curDraft.unassignedGamerOriginPool
            : (slot.isStarter
                ? [...curClubs[cid].startingXI, ...curClubs[cid].bench]
                : curClubs[cid].bench
              )
                .map((id) => curPlayers[id])
                .filter((p): p is Player => Boolean(p));

          for (const p of poolPlayers) {
            const fitMult =
              p.primaryPos === targetPos
                ? 1.0
                : p.secondaryPos === targetPos
                  ? 0.9
                  : 0.6;
            const projectedScore = p.baseOvr * fitMult + (isSelf ? 0.25 : 0);
            candidates.push({ sourceClubId: cid, player: p, projectedScore });
          }
        }

        candidates.sort((a, b) => b.projectedScore - a.projectedScore);
        const best = candidates[0];
        if (!best) break;

        const res =
          best.sourceClubId === gClub.id
            ? applySelfPoolSelection(
                curPlayers,
                curClubs,
                curDraft,
                gClub.id,
                slot.slotIndex,
                best.player.id,
                unlockedFormIds,
                prev.formations
              )
            : applyAiClubSelection(
                curPlayers,
                curClubs,
                curDraft,
                gClub.id,
                best.sourceClubId,
                slot.slotIndex,
                best.player.id,
                unlockedFormIds,
                prev.formations
              );

        curPlayers = res.players;
        curClubs = res.clubs;
        curDraft = res.draft;
      }

      return {
        ...prev,
        players: curPlayers,
        clubs: curClubs,
        draftState: curDraft,
      };
    });
    notify('success', 'Seluruh slot kosong berhasil diisi secara otomatis.');
  };

  const handleCompleteDraft = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        gClub.startingXI.length !== 11 ||
        gClub.bench.length !== 12
      ) {
        return prev;
      }
      const nextPlayers = { ...prev.players };
      for (const leftover of draft.unassignedGamerOriginPool) {
        if (
          !gClub.startingXI.includes(leftover.id) &&
          !gClub.bench.includes(leftover.id)
        ) {
          delete nextPlayers[leftover.id];
        }
      }
      const defaultCaptains = pickDefaultClubCaptains(
        [...gClub.startingXI, ...gClub.bench],
        nextPlayers
      );
      const leagueFixtures = generate38WeekSchedule(Object.keys(prev.clubs));
      const preSeasonFriendly = createPreSeasonFriendlyFixture({
        season: prev.season,
        gamerClub: {
          ...gClub,
          captainId: defaultCaptains.captainId,
          viceCaptainId: defaultCaptains.viceCaptainId,
        },
        allFormationIds: Object.keys(prev.formations),
        allStrategyIds: Object.keys(prev.strategies),
        careerSeed: prev.careerSeed,
      });
      const fixtures = [preSeasonFriendly, ...leagueFixtures];
      return {
        ...prev,
        screen: 'DASHBOARD',
        currentWeek: 0,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            captainId: defaultCaptains.captainId,
            viceCaptainId: defaultCaptains.viceCaptainId,
          },
        },
        players: nextPlayers,
        fixtures,
        lastWeekResults: [],
        lastWeekMediaDigest: null,
        draftState: null,
      };
    });
    notify(
      'success',
      'Pra-Musim dimulai! Mainkan 1 laga uji coba sebelum Pekan 1 Liga.'
    );
  };

  // ============================================================================
  // DASHBOARD TAB 1: TACTICS & SQUAD HANDLERS
  // ============================================================================

  const handleChangeFormation = (formationId: string) => {
    if (!gamerClub) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          formationId,
        },
      },
    }));
  };

  const handleChangeStrategy = (strategyId: string) => {
    if (!gamerClub) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          tacticId: strategyId,
        },
      },
    }));
  };

  const handleToggleSelectedFormation = (formationId: string) => {
    if (!gamerClub) return;
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club || !prev.formations[formationId]) return prev;
      const currentLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          club.selectedFormationIds && club.selectedFormationIds.length > 0
            ? club.selectedFormationIds
            : prev.unlockedFormationIds,
        selectedTacticIds:
          club.selectedTacticIds && club.selectedTacticIds.length > 0
            ? club.selectedTacticIds
            : prev.unlockedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: club.tacticId,
      });
      const currentIds = currentLoadout.selectedFormations.map((f) => f.id);
      if (currentIds.includes(formationId)) {
        // Jika sudah aktif dalam 3 pilihan, langsung jadikan formasi aktif
        return {
          ...prev,
          clubs: {
            ...prev.clubs,
            [club.id]: {
              ...club,
              formationId,
              selectedFormationIds: currentIds,
            },
          },
        };
      }
      // Ganti slot tertua agar selalu tepat 3 formasi terpilih
      const nextIds = [...currentIds.slice(1), formationId];
      const nextLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds: nextIds,
        selectedTacticIds: currentLoadout.selectedTactics.map((s) => s.id),
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: formationId,
        activeStrategyId: club.tacticId,
      });
      const finalFormIds = nextLoadout.selectedFormations.map((f) => f.id);
      return {
        ...prev,
        unlockedFormationIds: finalFormIds,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            formationId: nextLoadout.activeFormation.id,
            selectedFormationIds: finalFormIds,
          },
        },
      };
    });
  };

  const handleToggleSelectedStrategy = (strategyId: string) => {
    if (!gamerClub) return;
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club || !prev.strategies[strategyId]) return prev;
      const currentLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          club.selectedFormationIds && club.selectedFormationIds.length > 0
            ? club.selectedFormationIds
            : prev.unlockedFormationIds,
        selectedTacticIds:
          club.selectedTacticIds && club.selectedTacticIds.length > 0
            ? club.selectedTacticIds
            : prev.unlockedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: club.tacticId,
      });
      const currentIds = currentLoadout.selectedTactics.map((s) => s.id);
      if (currentIds.includes(strategyId)) {
        return {
          ...prev,
          clubs: {
            ...prev.clubs,
            [club.id]: {
              ...club,
              tacticId: strategyId,
              selectedTacticIds: currentIds,
            },
          },
        };
      }
      // Ganti slot tertua agar selalu tepat 2 taktik terpilih
      const nextIds = [...currentIds.slice(1), strategyId];
      const nextLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds: currentLoadout.selectedFormations.map((f) => f.id),
        selectedTacticIds: nextIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: strategyId,
      });
      const finalTacIds = nextLoadout.selectedTactics.map((s) => s.id);
      return {
        ...prev,
        unlockedStrategyIds: finalTacIds,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            tacticId: nextLoadout.activeStrategy.id,
            selectedTacticIds: finalTacIds,
          },
        },
      };
    });
  };

  const handleSetCaptain = (playerId: string) => {
    if (!gamerClub) return;
    const pName = state.players[playerId]?.name ?? 'Pemain';
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      if (club.captainId === playerId) return prev;
      const nextVice =
        club.viceCaptainId === playerId
          ? club.captainId && club.captainId !== playerId
            ? club.captainId
            : undefined
          : club.viceCaptainId;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            captainId: playerId,
            viceCaptainId: nextVice,
          },
        },
      };
    });
    notify('success', `${pName} ditunjuk sebagai Kapten (C) klub.`);
  };

  const handleSetViceCaptain = (playerId: string) => {
    if (!gamerClub) return;
    const pName = state.players[playerId]?.name ?? 'Pemain';
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      if (club.viceCaptainId === playerId) return prev;
      const nextCaptain =
        club.captainId === playerId
          ? club.viceCaptainId && club.viceCaptainId !== playerId
            ? club.viceCaptainId
            : undefined
          : club.captainId;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            captainId: nextCaptain,
            viceCaptainId: playerId,
          },
        },
      };
    });
    notify('success', `${pName} ditunjuk sebagai Wakil Kapten (VC) klub.`);
  };

  const handleSwapPlayers = (
    source: { list: 'startingXI' | 'bench'; index: number },
    target: { list: 'startingXI' | 'bench'; index: number }
  ) => {
    if (!gamerClub) return;
    const srcList =
      source.list === 'startingXI' ? gamerClub.startingXI : gamerClub.bench;
    const tgtList =
      target.list === 'startingXI' ? gamerClub.startingXI : gamerClub.bench;
    const srcId = srcList[source.index];
    const tgtId = tgtList[target.index];
    if (!srcId || !tgtId || srcId === tgtId) return;

    const playerEnteringXI =
      source.list === 'bench' && target.list === 'startingXI'
        ? state.players[srcId]
        : source.list === 'startingXI' && target.list === 'bench'
          ? state.players[tgtId]
          : null;

    // Blok penempatan GK <-> outfield pada slot GK (indeks 0 Starting XI)
    const activeForm = state.formations[gamerClub.formationId];
    const isGkSlot = (s: { list: 'startingXI' | 'bench'; index: number }) =>
      s.list === 'startingXI' &&
      (s.index === 0 || activeForm?.slots[s.index]?.pos === 'GK');
    const srcP = state.players[srcId];
    const tgtP = state.players[tgtId];
    if (srcP && tgtP && (isGkSlot(source) || isGkSlot(target))) {
      const srcIntoGk = isGkSlot(target);
      const tgtIntoGk = isGkSlot(source);
      if (srcIntoGk && srcP.primaryPos !== 'GK') {
        notify(
          'error',
          `Slot kiper wajib diisi GK (${srcP.name} adalah ${srcP.primaryPos}).`
        );
        return;
      }
      if (tgtIntoGk && tgtP.primaryPos !== 'GK') {
        notify(
          'error',
          `Slot kiper wajib diisi GK (${tgtP.name} adalah ${tgtP.primaryPos}).`
        );
        return;
      }
    }

    if (playerEnteringXI) {
      const susp = getPlayerSuspendedRemaining(playerEnteringXI);
      const inj = getPlayerInjuredRemaining(playerEnteringXI);
      if (susp > 0 || inj > 0) {
        const reason =
          susp > 0 && inj > 0
            ? `Skorsing (${susp} Laga) & Cedera (${inj} Laga)`
            : susp > 0
              ? `Skorsing (${susp} Laga)`
              : `Cedera (${inj} Laga)`;
        notify(
          'error',
          `${playerEnteringXI.name} sedang ${reason} dan tidak dapat dipindahkan ke Starting XI.`
        );
        return;
      }
    }

    const playerEnteringMatchdayBench =
      target.list === 'bench' &&
      target.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX &&
      (source.list !== 'bench' ||
        source.index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX)
        ? state.players[srcId]
        : source.list === 'bench' &&
            source.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX &&
            (target.list !== 'bench' ||
              target.index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX)
          ? state.players[tgtId]
          : null;

    if (playerEnteringMatchdayBench) {
      const susp = getPlayerSuspendedRemaining(playerEnteringMatchdayBench);
      const inj = getPlayerInjuredRemaining(playerEnteringMatchdayBench);
      if (susp > 0 || inj > 0) {
        const reason =
          susp > 0 && inj > 0
            ? `Skorsing (${susp} Laga) & Cedera (${inj} Laga)`
            : susp > 0
              ? `Skorsing (${susp} Laga)`
              : `Cedera (${inj} Laga)`;
        notify(
          'error',
          `${playerEnteringMatchdayBench.name} sedang ${reason} dan tidak dapat masuk bangku cadangan hari laga.`
        );
        return;
      }
    }

    // Validasi aturan Two-Way jika pemain masuk ke daftar 18 pemain hari laga (XI atau 7 Bench)
    const twoWayCheckPairs: Array<{ pid: string; enteringMatchday: boolean }> = [
      {
        pid: srcId,
        enteringMatchday:
          target.list === 'startingXI' ||
          (target.list === 'bench' && target.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      },
      {
        pid: tgtId,
        enteringMatchday:
          source.list === 'startingXI' ||
          (source.list === 'bench' && source.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      },
    ];
    for (const pair of twoWayCheckPairs) {
      if (!pair.enteringMatchday) continue;
      const dp = activeCbaState?.roster.find((r) => r.id === pair.pid);
      if (dp?.contract.isTwoWay) {
        const twCheck = isTwoWayPlayerMatchdayEligible(dp);
        if (!twCheck.eligible) {
          notify(
            'error',
            twCheck.reason ??
              `${dp.name} tidak memenuhi syarat panggilan Two-Way.`
          );
          return;
        }
      }
    }

    const srcName = state.players[srcId]?.name ?? 'Pemain A';
    const tgtName = state.players[tgtId]?.name ?? 'Pemain B';

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = [...club.startingXI];
      const nextBench = [...club.bench];

      const getArr = (list: 'startingXI' | 'bench') =>
        list === 'startingXI' ? nextXI : nextBench;

      const srcArr = getArr(source.list);
      const tgtArr = getArr(target.list);
      if (
        source.index < 0 ||
        source.index >= srcArr.length ||
        target.index < 0 ||
        target.index >= tgtArr.length
      ) {
        return prev;
      }

      const temp = srcArr[source.index];
      srcArr[source.index] = tgtArr[target.index];
      tgtArr[target.index] = temp;

      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify('success', `Ditukar: ${srcName} ⇄ ${tgtName}`);
  };

  const handleToggleCoachRotationDelegation = () => {
    if (!gamerClub) return;
    const nextEnabled = !gamerClub.coachRotationDelegated;
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            coachRotationDelegated: nextEnabled,
          },
        },
      };
    });
    notify(
      'success',
      nextEnabled
        ? 'Delegasi Rotasi Pelatih diaktifkan — pelatih akan otomatis merotasi pemain saat kick-off sesuai syarat stamina, kartu & kebugaran.'
        : 'Delegasi Rotasi Pelatih dinonaktifkan — susunan pemain sepenuhnya manual.'
    );
  };

  const handleApplyCoachRotation = () => {
    if (!gamerClub || !gamerCoachRotationPreview) return;
    if (gamerCoachRotationPreview.swaps.length === 0) {
      notify(
        'success',
        'Susunan sudah optimal menurut evaluasi rotasi pelatih saat ini.'
      );
      return;
    }
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: [...gamerCoachRotationPreview.rotatedClub.startingXI],
            bench: [...gamerCoachRotationPreview.rotatedClub.bench],
          },
        },
      };
    });
    const swapCount = gamerCoachRotationPreview.swaps.length;
    const previewReasons = gamerCoachRotationPreview.swaps
      .slice(0, 2)
      .map((s) => `${s.outPlayerName} → ${s.inPlayerName} (${s.reasonLabel})`)
      .join(' · ');
    notify(
      'success',
      `Rotasi pelatih diterapkan (${swapCount} perubahan): ${previewReasons}`
    );
  };

  const handleAutoReplaceUnavailableStarters = () => {
    if (!gamerClub) return;
    const activeSuspendedIds = clubAtmosphere.suspendedPlayerIds.filter(
      (pid) =>
        Boolean(state.players[pid]) &&
        getPlayerSuspendedRemaining(state.players[pid]) > 0
    );
    const ctx = buildDynastyLineupContext(
      gamerClub,
      state.players,
      state.formations,
      activeCbaState,
      activeSuspendedIds
    );
    const repaired = autoRepairMatchdayLineup({
      roster: ctx.rosterEntities,
      formationSlots: ctx.formationSlots,
      extraSuspendedIds: ctx.extraSuspendedIds,
    });

    if (repaired.startingXI.length < 11) {
      notify(
        'error',
        `Hanya ditemukan ${repaired.startingXI.length}/11 pemain yang bugar dan sah untuk dimainkan.`
      );
      return;
    }

    const nextXI = repaired.startingXI.map((s) => s.playerId);
    const matchdayUsedSet = new Set([...nextXI, ...repaired.benchPlayerIds]);
    const twoWayIds = new Set(
      (activeCbaState?.roster ?? [])
        .filter((p) => p.contract.isTwoWay)
        .map((p) => p.id)
    );
    const remainingMainSquadIds = Array.from(
      new Set([...gamerClub.startingXI, ...gamerClub.bench])
    ).filter(
      (id) =>
        !matchdayUsedSet.has(id) &&
        Boolean(state.players[id]) &&
        !twoWayIds.has(id)
    );
    const nextBench = [...repaired.benchPlayerIds, ...remainingMainSquadIds];

    const allClubIds = [...nextXI, ...nextBench];
    const caps = pickDefaultClubCaptains(allClubIds, state.players);
    const nextCaptainId =
      gamerClub.captainId && allClubIds.includes(gamerClub.captainId)
        ? gamerClub.captainId
        : caps.captainId;
    const nextViceCaptainId =
      gamerClub.viceCaptainId &&
      allClubIds.includes(gamerClub.viceCaptainId) &&
      gamerClub.viceCaptainId !== nextCaptainId
        ? gamerClub.viceCaptainId
        : caps.viceCaptainId !== nextCaptainId
          ? caps.viceCaptainId
          : undefined;

    const previewReport = validateLineupReadiness({
      roster: ctx.rosterEntities,
      finances: ctx.finances,
      startingXI: repaired.startingXI,
      benchPlayerIds: repaired.benchPlayerIds,
      extraSuspendedIds: ctx.extraSuspendedIds,
    });

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
            captainId: nextCaptainId,
            viceCaptainId: nextViceCaptainId,
          },
        },
      };
    });

    notify(
      'success',
      `Lineup 11 Inti + ${repaired.benchPlayerIds.length} Cadangan Hari Laga diperbaiki otomatis (Fit ${Math.round(previewReport.averageStartingFit * 100)}%, Stamina ${previewReport.averageStartingStamina}%).`
    );
  };

  const handleAutoArrangeBestXI = () => {
    if (!gamerClub) return;
    const formation =
      state.formations[gamerClub.formationId] ??
      Object.values(state.formations)[0];
    if (!formation) return;

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const arranged = arrangeBestSymmetricClubSquad({
        club,
        players: prev.players,
        coaches: prev.coaches,
        formations: prev.formations,
        strategies: prev.strategies,
      });
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: arranged.startingXI,
            bench: arranged.bench,
            captainId: arranged.captainId,
            viceCaptainId: arranged.viceCaptainId,
          },
        },
      };
    });

    notify(
      'success',
      `XI terbaik & kapten disusun otomatis (${formation.name}).`
    );
  };

  const handleConfigurePreseasonCamp = (
    locationId: TrainingCampLocationId,
    durationWeeks: number
  ) => {
    const res = configurePreseasonTrainingCamp({
      calendarState: activeCalendarState,
      locationId,
      durationWeeks,
    });
    const nextState: GameState = {
      ...state,
      calendarState: res.updatedCalendar,
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    notify('success', res.message);
  };

  const handleAdvanceCalendarWeek = () => {
    if (activeMatchdayBroadcast || !gamerClub || !activeCbaState) return;
    if (activeCalendarInfo.hasLeagueMatch) return;

    const coach =
      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
    const baseClubEntity = toClubEntity({
      club: gamerClub,
      coach,
      players: state.players,
      seasonYear: state.season,
    });
    const userClubEntity: ClubEntity = {
      ...baseClubEntity,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
      atmosphere: ensureClubAtmosphereState(clubAtmosphere),
    };

    const adv = advanceCalendarByOneWeek({
      calendarState: activeCalendarState,
      userClub: userClubEntity,
    });

    const nextAtmosphere = ensureClubAtmosphereState({
      ...clubAtmosphere,
      supporterMood: adv.updatedClub.atmosphere.supporterMood,
    });
    setClubAtmosphere(nextAtmosphere);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, nextAtmosphere);

    const nextPlayers: Record<string, Player> = { ...state.players };
    const updatedGamerIds = new Set<string>();
    for (const dp of adv.updatedClub.roster) {
      updatedGamerIds.add(dp.id);
      const existing = nextPlayers[dp.id];
      if (!existing) continue;
      nextPlayers[dp.id] = {
        ...existing,
        stamina: dp.stamina,
        baseOvr: dp.overall,
        overall: dp.overall,
      };
    }

    // Pemulihan kebugaran & cedera simetris untuk klub AI pada pekan non-laga
    const isBreakOrHoliday =
      activeCalendarInfo.phase === 'POST_SEASON_HOLIDAY' ||
      activeCalendarInfo.phase === 'INTERNATIONAL_BREAK' ||
      activeCalendarInfo.phase === 'MID_SEASON_BREAK' ||
      activeCalendarInfo.phase === 'PRE_SEASON_CAMP';
    if (isBreakOrHoliday) {
      const aiStaminaGain =
        activeCalendarInfo.phase === 'POST_SEASON_HOLIDAY' ? 20 : 12;
      for (const [pid, p] of Object.entries(nextPlayers)) {
        if (updatedGamerIds.has(pid) || p.originClubId === 'academy') continue;
        const nextInj = Math.max(0, getPlayerInjuredRemaining(p) - 1);
        const cap = nextInj > 0 ? 88 : 100;
        nextPlayers[pid] = {
          ...p,
          stamina: Math.min(cap, (p.stamina ?? 85) + aiStaminaGain),
          injuredMatchesRemaining: nextInj,
          injuryWeeks: nextInj,
          injuryMatchesRemaining: nextInj,
        };
      }
    }

    const updatedGamerFinances = ensureExtendedClubFinances({
      ...activeCbaState.finances,
      treasuryCash: adv.updatedClub.finances.treasuryCash,
    });

    updateGamerCba((prev) => ({
      ...prev,
      finances: updatedGamerFinances,
      roster: prev.roster.map((dp) => {
        const synced = adv.updatedClub.roster.find((r) => r.id === dp.id);
        return synced
          ? {
              ...dp,
              stamina: synced.stamina,
              overall: synced.overall,
              injuryMatchesRemaining: synced.injuryMatchesRemaining,
            }
          : dp;
      }),
    }));

    const nextClubs: Record<string, ClubState> = {
      ...state.clubs,
      [gamerClub.id]: {
        ...gamerClub,
        finances: updatedGamerFinances,
        atmosphere: nextAtmosphere,
      },
    };

    const baseNextState: GameState = {
      ...state,
      clubs: nextClubs,
      players: nextPlayers,
      calendarState: adv.updatedCalendar,
    };

    const grandCycle = runGrandUnifiedCycleInApp({
      gameState: baseNextState,
      gamerClubId: gamerClub.id,
      activeCalendar: adv.updatedCalendar,
      activeFinances: updatedGamerFinances,
      activeAtmosphere: nextAtmosphere,
      incrementTotalWeeksElapsed: true,
      skipStaminaRecovery: isBreakOrHoliday || Boolean(activeCalendarState.activeCampPlan),
    });
    if (grandCycle.financialLedger) {
      setLastFinancialLedger(grandCycle.financialLedger);
    }

    setClubAtmosphere(grandCycle.nextAtmosphere);
    offlineSaveStorage.save(
      CLUB_ATMOSPHERE_STORAGE_KEY,
      grandCycle.nextAtmosphere
    );
    updateGamerCba((prev) => ({
      ...prev,
      finances: grandCycle.updatedFinances,
      roster: prev.roster.map((dp) => {
        const synced = grandCycle.updatedRoster.find((r) => r.id === dp.id);
        return synced
          ? {
              ...dp,
              stamina: synced.stamina,
              overall: synced.overall,
              marketValue: synced.marketValue ?? dp.marketValue,
              traits: synced.traits ?? dp.traits,
              injuryMatchesRemaining: synced.injuryMatchesRemaining,
            }
          : dp;
      }),
    }));

    const nextState: GameState = grandCycle.nextState;

    if (
      adv.shouldTriggerOffseasonWizard &&
      dashboardHudMetrics.isSeasonFinished
    ) {
      if (
        launchOffseasonDynastyWizard(
          nextState,
          gamerClub.id,
          grandCycle.nextAtmosphere
        )
      ) {
        return;
      }
    }

    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    notify('success', adv.weekEventBanner);
  };

  const handleResolveConditionalChoiceEvent = (optionId: 'A' | 'B' | 'C') => {
    if (!gamerClub || !activeCbaState) return;
    const eventState = state.conditionalEventState;
    const activeEvent = eventState?.activeChoiceEvent;
    if (!activeEvent || !activeEvent.options) return;
    const chosenOption = activeEvent.options.find((o) => o.id === optionId);
    if (!chosenOption) return;

    const templateMatch = MASTER_100_CONDITIONAL_EVENTS.find(
      (t) => t.id === activeEvent.eventId
    );
    const silentEffect: EventLogicalEffect =
      chosenOption.effect && Object.keys(chosenOption.effect).length > 0
        ? chosenOption.effect
        : templateMatch?.options?.find((o) => o.id === optionId)?.effect ?? {};

    const coach =
      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
    const baseEntity = toClubEntity({
      club: gamerClub,
      coach,
      players: state.players,
      seasonYear: state.season,
    });
    const currentEntity: ClubEntity = {
      ...baseEntity,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
      atmosphere: ensureClubAtmosphereState(clubAtmosphere),
    };

    const mutatedEntity = applyEventConsequenceToClub({
      club: currentEntity,
      effect: silentEffect,
      targetPlayerId: activeEvent.targetPlayerId,
      eventTitle: activeEvent.title,
      ledgerWeek: activeCalendarState.currentWeekOfYear,
    });

    const synced = applyClubEntityChangesToGameState({
      baseState: state,
      gamerClubId: gamerClub.id,
      updatedClubEntity: mutatedEntity,
    });

    setClubAtmosphere(synced.nextAtmosphere);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, synced.nextAtmosphere);

    updateGamerCba((prev) => ({
      ...prev,
      finances: synced.updatedFinances,
      roster: prev.roster.map((dp) => {
        const updatedPlayer = mutatedEntity.roster.find((r) => r.id === dp.id);
        return updatedPlayer
          ? {
              ...dp,
              stamina: updatedPlayer.stamina,
              overall: updatedPlayer.overall,
              marketValue: updatedPlayer.marketValue ?? dp.marketValue,
              injuryMatchesRemaining: updatedPlayer.injuryMatchesRemaining,
            }
          : dp;
      }),
    }));

    const historyEntry: ConditionalEventHistoryItem = {
      eventId: activeEvent.eventId,
      kind: 'CHOICE',
      title: activeEvent.title,
      summary: chosenOption.label,
      calendarWeek: activeCalendarState.currentWeekOfYear,
      seasonYear: activeCalendarState.seasonYear,
    };

    const nextState: GameState = {
      ...state,
      clubs: synced.nextClubs,
      players: synced.nextPlayers,
      conditionalEventState: {
        activeChoiceEvent: null,
        resolvedChoiceOutcome: {
          eventId: activeEvent.eventId,
          title: activeEvent.title,
          chosenLabel: chosenOption.label,
          outcomeSummary: '',
        },
        activeInfoEvents: eventState?.activeInfoEvents ?? [],
        lastTriggeredWeekByEventId:
          eventState?.lastTriggeredWeekByEventId ?? {},
        recentEventHistory: [
          historyEntry,
          ...(eventState?.recentEventHistory ?? []),
        ].slice(0, 30),
        totalCalendarWeeksElapsed:
          eventState?.totalCalendarWeeksElapsed ??
          Math.max(0, (state.season - 1) * 52 + state.currentWeek),
      },
    };

    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    notify('success', 'Keputusan klub berhasil diterapkan.');
  };

  const handleResolveInternalDispute = (optionId: 'A' | 'B' | 'C') => {
    if (!gamerClub || !activeCbaState || !state.activeDispute) return;
    const coach =
      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
    const baseEntity = toClubEntity({
      club: gamerClub,
      coach,
      players: state.players,
      seasonYear: state.season,
    });
    const currentEntity: ClubEntity = {
      ...baseEntity,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
      atmosphere: ensureClubAtmosphereState(clubAtmosphere),
    };

    const mutatedEntity = resolveInternalDisputeChoice({
      club: currentEntity,
      dispute: state.activeDispute,
      optionId,
    });

    const synced = applyClubEntityChangesToGameState({
      baseState: state,
      gamerClubId: gamerClub.id,
      updatedClubEntity: mutatedEntity,
    });

    setClubAtmosphere(synced.nextAtmosphere);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, synced.nextAtmosphere);

    updateGamerCba((prev) => ({
      ...prev,
      finances: synced.updatedFinances,
      roster: prev.roster.map((dp) => {
        const updatedPlayer = mutatedEntity.roster.find((r) => r.id === dp.id);
        return updatedPlayer
          ? {
              ...dp,
              stamina: updatedPlayer.stamina,
            }
          : dp;
      }),
    }));

    const nextState: GameState = {
      ...state,
      clubs: synced.nextClubs,
      players: synced.nextPlayers,
      activeDispute: null,
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    notify('success', 'Keputusan telah diambil.');
  };

  const handleDismissConditionalOutcome = () => {
    const eventState = state.conditionalEventState;
    if (!eventState || !eventState.resolvedChoiceOutcome) return;
    const nextState: GameState = {
      ...state,
      conditionalEventState: {
        ...eventState,
        resolvedChoiceOutcome: null,
      },
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
  };

  // ============================================================================
  // DASHBOARD TAB 2: SIMULATE MATCHWEEK
  // ============================================================================

  const handleSimulateCurrentWeek = () => {
    stadiumAudioEngine.unlockAudioContext();
    if (activeMatchdayBroadcast) return;
    const prev = state;
    const weekFixtures = prev.fixtures.filter(
      (f) => f.matchweek === prev.currentWeek && !f.played
    );
    const isFriendlyWeek =
      prev.currentWeek === 0 ||
      (weekFixtures.length > 0 &&
        weekFixtures.every((f) => f.matchType === 'FRIENDLY'));
    if (!isFriendlyWeek && !activeCalendarInfo.hasLeagueMatch) {
      notify(
        'error',
        `${activeCalendarInfo.displayLabel} adalah ${activeCalendarInfo.phaseTitle} tanpa laga liga. Tekan Lanjut ke Pekan Berikutnya terlebih dahulu.`
      );
      return;
    }
    if (weekFixtures.length === 0) return;

    const weekKey = getMatchweekCommitKey(prev.season, prev.currentWeek);
    const existingCommitted =
      prev.committedMatchweekKeys ??
      prev.leagueHistory.committedMatchweekKeys ??
      [];
    if (existingCommitted.includes(weekKey)) {
      return;
    }

    const gamerClubEntry = Object.values(prev.clubs).find((c) => c.isGamer);
    if (gamerClubEntry) {
      const eligibility = validateMatchdaySquadEligibility({
        club: gamerClubEntry,
        players: prev.players,
        coaches: prev.coaches,
        formations: prev.formations,
        strategies: prev.strategies,
      });
      if (!eligibility.isEligible) {
        const errorWarning = eligibility.warnings.find(
          (w) => w.severity === 'error'
        );
        notify(
          'error',
          errorWarning?.message ??
            'Starting XI masih memiliki pemain yang terkena skors atau cedera. Ganti terlebih dahulu sebelum bertanding.'
        );
        setActiveTab('HOME');
        return;
      }

      const activeSuspendedIds = clubAtmosphere.suspendedPlayerIds.filter(
        (pid) =>
          Boolean(prev.players[pid]) &&
          getPlayerSuspendedRemaining(prev.players[pid]) > 0
      );
      const ctx = buildDynastyLineupContext(
        gamerClubEntry,
        prev.players,
        prev.formations,
        activeCbaState,
        activeSuspendedIds
      );
      const lineupReport = validateLineupReadiness({
        roster: ctx.rosterEntities,
        finances: ctx.finances,
        startingXI: ctx.startingXI,
        benchPlayerIds: ctx.benchPlayerIds,
        extraSuspendedIds: ctx.extraSuspendedIds,
      });
      if (!lineupReport.canKickOff) {
        notify('error', lineupReport.hardBlockers[0]);
        setActiveTab('HOME');
        return;
      }

      // Audit terpadu pra-laga (Starting XI + bangku cadangan hari laga, trait, & rivalitas)
      const gamerFix = weekFixtures.find(
        (f) => f.homeClubId === gamerClubEntry.id || f.awayClubId === gamerClubEntry.id
      );
      const gamerOpponentId = gamerFix
        ? gamerFix.homeClubId === gamerClubEntry.id
          ? gamerFix.awayClubId
          : gamerFix.homeClubId
        : '';
      const gamerCoachObj =
        prev.coaches[gamerClubEntry.coachId] ?? Object.values(prev.coaches)[0];
      const gamerEntityForAudit = toClubEntity({
        club: gamerClubEntry,
        coach: gamerCoachObj,
        players: prev.players,
        seasonYear: prev.season,
      });
      const readinessPacket = buildPreMatchReadinessPacket({
        userClub: {
          ...gamerEntityForAudit,
          finances: ctx.finances,
          atmosphere: ensureClubAtmosphereState(clubAtmosphere),
        },
        selectedLineupIds: [
          ...gamerClubEntry.startingXI.slice(0, 11),
          ...gamerClubEntry.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
        ],
        opponentClubId: gamerOpponentId,
        rivalries: prev.dynamicRivalries ?? [],
      });
      if (!readinessPacket.lineupAudit.isEligible) {
        const firstBlocked = readinessPacket.lineupAudit.blockedPlayers[0];
        notify(
          'error',
          `${firstBlocked.playerName} tidak dapat dimainkan — ${firstBlocked.label}. Ganti dari Starting XI atau bangku cadangan.`
        );
        setActiveTab('HOME');
        return;
      }
    }

    // Pastikan seluruh 19 klub AI mematuhi aturan 18–23 pemain utama + >=2 GK murni sebelum kickoff
    const leagueCompliance = ensureLeagueClubsSquadCompliance({
      clubs: prev.clubs,
      players: prev.players,
      season: prev.season,
    });
    const simPlayers: Record<string, Player> = { ...leagueCompliance.players };

    // Saat Kick-off berhasil ditekan (laga liga resmi), catat panggilan hari pertandingan pemain Two-Way U-21 (daftar 18 pemain)
    let twoWaySyncPlayers: Record<string, Player> = {};
    if (!isFriendlyWeek && gamerClubEntry && activeCbaState) {
      const gamerMatchday18Ids = [
        ...gamerClubEntry.startingXI.slice(0, 11),
        ...gamerClubEntry.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      ];
      const twAudit = recordTwoWayMatchdayAppearances({
        roster: activeCbaState.roster,
        matchdayPlayerIds: gamerMatchday18Ids,
      });
      if (twAudit.incrementedPlayerIds.length > 0) {
        updateGamerCba((curr) => ({
          ...curr,
          roster: recordTwoWayMatchdayAppearances({
            roster: curr.roster,
            matchdayPlayerIds: gamerMatchday18Ids,
          }).updatedRoster,
        }));
        for (const pid of twAudit.incrementedPlayerIds) {
          const dp = twAudit.updatedRoster.find((x) => x.id === pid);
          if (dp && simPlayers[pid]) {
            const updatedP: Player = {
              ...simPlayers[pid],
              contract: { ...dp.contract },
            };
            simPlayers[pid] = updatedP;
            twoWaySyncPlayers[pid] = updatedP;
          }
        }
      }
    }

    if (
      leagueCompliance.repairedClubIds.length > 0 ||
      Object.keys(twoWaySyncPlayers).length > 0
    ) {
      setState((curr) => ({
        ...curr,
        players: {
          ...curr.players,
          ...(leagueCompliance.repairedClubIds.length > 0 ? simPlayers : {}),
          ...twoWaySyncPlayers,
        },
      }));
    }

    const canPlayThisWeek: Record<string, boolean> = {};
    for (const [id, p] of Object.entries(simPlayers)) {
      canPlayThisWeek[id] =
        getPlayerInjuredRemaining(p) === 0 &&
        getPlayerSuspendedRemaining(p) === 0;
    }

    const nextClubs: Record<string, ClubState> = {};
    for (const c of Object.values(leagueCompliance.clubs)) {
      const cloned: ClubState = {
        ...c,
        startingXI: [...c.startingXI],
        bench: [...c.bench],
        reserveIds: c.reserveIds ? [...c.reserveIds] : [],
        tacticExposureScore: { ...(c.tacticExposureScore ?? {}) },
        stats: { ...c.stats },
        recentForm: c.recentForm ? [...c.recentForm] : [],
      };
      if (!cloned.isGamer) {
        const sanitized = autoSanitizeAiMatchdaySquad({
          club: cloned,
          players: simPlayers,
          coaches: prev.coaches,
          formations: prev.formations,
          strategies: prev.strategies,
        });
        nextClubs[c.id] = sanitized.club;
      } else {
        nextClubs[c.id] = cloned;
      }
    }

    const allFormationIds = Object.keys(prev.formations);
    const allStrategyIds = Object.keys(prev.strategies);

    const matchSimCoaches: Record<string, Coach> = { ...prev.coaches };
    for (const fix of weekFixtures) {
      const ext = fix.externalOpponentClub;
      if (!ext) continue;
      nextClubs[ext.club.id] = {
        ...ext.club,
        startingXI: [...ext.club.startingXI],
        bench: [...ext.club.bench],
      };
      matchSimCoaches[ext.coach.id] = ext.coach;
      for (const ep of ext.players) {
        simPlayers[ep.id] = ep;
        canPlayThisWeek[ep.id] =
          getPlayerInjuredRemaining(ep) === 0 &&
          getPlayerSuspendedRemaining(ep) === 0;
      }
    }

    const buildClubSetup = (
      club: ClubState,
      isHomeMatch: boolean,
      opponentClubId: string
    ) => {
      const rivalryMod = club.isGamer && !isFriendlyWeek
        ? getRivalryModifiersForOpponent({
            opponentClubId,
            rivalries: prev.dynamicRivalries ?? [],
          })
        : undefined;
      if (!club.isGamer) {
        const aiSetup = buildClubSetupForMatch({
          club,
          players: simPlayers,
          coaches: matchSimCoaches,
          formations: prev.formations,
          strategies: prev.strategies,
          canPlayThisWeek,
          preserveClubTactics: true,
        });
        return isFriendlyWeek
          ? { ...aiSetup, isFriendlyMatch: true }
          : aiSetup;
      }
      const boundedMult = computeBoundedAtmosphereMultiplier({
        atmosphere: ensureClubAtmosphereState(clubAtmosphere),
        isHomeMatch,
      });
      const moraleShift = Math.round((boundedMult - 1) * 100);
      const adjustedPlayers: Record<string, Player> = { ...simPlayers };
      if (moraleShift !== 0) {
        for (const pid of club.startingXI) {
          const p = adjustedPlayers[pid];
          if (!p) continue;
          adjustedPlayers[pid] = {
            ...p,
            morale: Math.max(10, Math.min(100, (p.morale ?? 70) + moraleShift)),
          };
        }
      }
      const setup = buildClubSetupForMatch({
        club,
        players: adjustedPlayers,
        coaches: matchSimCoaches,
        formations: prev.formations,
        strategies: prev.strategies,
        canPlayThisWeek,
        preserveClubTactics: false,
      });
      return {
        ...setup,
        campTacticalBonus: activeCalendarState.activeCampTacticalBonus,
        campInjuryReduction: activeCalendarState.activeCampInjuryReduction,
        rivalryModifiers: rivalryMod,
        ...(isFriendlyWeek ? { isFriendlyMatch: true } : {}),
      };
    };

    const weekResults: MatchSimulationResult[] = [];
    const seasonHeadToHead =
      prev.leagueHistory.headToHeadHistory &&
      prev.leagueHistory.headToHeadHistory.length > 0
        ? prev.leagueHistory.headToHeadHistory
        : extractSeasonHeadToHeadFromFixtures(prev.fixtures, leagueCompliance.clubs);
    const mergedAllTimeHeadToHead = mergeAllTimeHeadToHeadMaps(
      readAllTimeHeadToHeadStorageCached(),
      prev.leagueHistory.allTimeHeadToHead
    );
    const playerSeasonContexts = buildPlayerSeasonContextMap(
      nextClubs,
      simPlayers
    );

    const activeRefPool =
      prev.refereePool25 && prev.refereePool25.length >= 25
        ? prev.refereePool25
        : generateEuropeanRefereePool25(prev.careerSeed ?? 202607);
    const localRefLastWeek: Record<string, number> = {
      ...(prev.refereeLastMatchweekById ?? {}),
    };

    for (let fixIdx = 0; fixIdx < weekFixtures.length; fixIdx++) {
      const fix = weekFixtures[fixIdx];
      let homeClub = nextClubs[fix.homeClubId];
      let awayClub = nextClubs[fix.awayClubId];
      if (!homeClub || !awayClub) continue;

      const isDynRivalry = (prev.dynamicRivalries ?? []).some(
        (r) =>
          (homeClub.isGamer && r.opponentClubId === awayClub.id) ||
          (awayClub.isGamer && r.opponentClubId === homeClub.id)
      );

      // Rotasi pemain oleh pelatih kepala sebelum kickoff (delegasi deterministik untuk klub user bila aktif)
      const isPlayerAvailable = (p: Player) => Boolean(canPlayThisWeek[p.id]);
      const runClubRotation = (c: ClubState, opp: ClubState) => {
        const coach = matchSimCoaches[c.coachId];
        if (c.isGamer && c.coachRotationDelegated) {
          return evaluateCoachSquadRotation({
            club: c,
            opponentClub: opp,
            coach,
            formation: prev.formations[c.formationId],
            players: simPlayers,
            matchweek: prev.currentWeek,
            matchType: isFriendlyWeek ? 'FRIENDLY' : 'LEAGUE',
            isBigMatchOrRivalry: !isFriendlyWeek && isDynRivalry,
            isNonCrucialLateSeason: !isFriendlyWeek && prev.currentWeek >= 32,
            canPlayThisWeek: isPlayerAvailable,
          });
        }
        return evaluateAutonomousCoachSquadRotation({
          club: c,
          opponentClub: opp,
          coach,
          players: simPlayers,
          matchweek: prev.currentWeek,
          isRivalry: !isFriendlyWeek && isDynRivalry,
          canPlayThisWeek: isPlayerAvailable,
          careerSeed: prev.careerSeed ?? 202607,
        });
      };

      const homeRot = runClubRotation(homeClub, awayClub);
      homeClub = homeRot.rotatedClub;
      const awayRot = runClubRotation(awayClub, homeClub);
      awayClub = awayRot.rotatedClub;

      const homeSetup = buildClubSetup(homeClub, true, awayClub.id);
      const awaySetup = buildClubSetup(awayClub, false, homeClub.id);

      const assignedRef = assignRotatedMatchReferee({
        pool: activeRefPool,
        matchweek: prev.currentWeek,
        matchSlotIndex: fixIdx,
        homeClubId: homeClub.id,
        awayClubId: awayClub.id,
        lastAssignedMatchweekByRefId: localRefLastWeek,
        careerSeed: prev.careerSeed ?? 202607,
      });
      localRefLastWeek[assignedRef.id] = prev.currentWeek;

      const allTimeRecord = isFriendlyWeek
        ? undefined
        : mergedAllTimeHeadToHead[getCanonicalPairKey(homeClub.id, awayClub.id)];
      const headToHeadEval = isFriendlyWeek
        ? null
        : evaluateSeasonHeadToHead(
            homeClub.id,
            homeClub.name,
            awayClub.id,
            awayClub.name,
            seasonHeadToHead,
            allTimeRecord
          );
      const res = simulateQuantumMatch(
        homeSetup,
        awaySetup,
        prev.quantumMatrix,
        isFriendlyWeek ? [] : seasonHeadToHead,
        allTimeRecord,
        playerSeasonContexts,
        assignedRef
      );
      if (isFriendlyWeek) {
        res.isFriendlyMatch = true;
      }
      if (homeClub.isGamer && homeRot.report) {
        res.coachRotationSummary = homeRot.report;
      } else if (awayClub.isGamer && awayRot.report) {
        res.coachRotationSummary = awayRot.report;
      }
      if (headToHeadEval?.allTimeRecord && !res.headToHead.allTimeRecord) {
        res.headToHead.allTimeRecord = headToHeadEval.allTimeRecord;
      }
      weekResults.push(res);
    }

    const applyPeriodicMatchBlockTraitEvolution = (
      baseState: GameState,
      matchweek: number
    ): GameState => {
      if (matchweek <= 0 || matchweek >= 38 || matchweek % 9 !== 0) {
        return baseState;
      }
      const nextClubs: Record<string, ClubState> = { ...baseState.clubs };
      const nextCoaches: Record<string, Coach> = { ...baseState.coaches };
      const nextPlayers: Record<string, Player> = { ...baseState.players };
      let gamerEvents: TraitEvolutionEvent[] = [];

      for (const club of Object.values(baseState.clubs)) {
        const coach =
          nextCoaches[club.coachId] ?? Object.values(nextCoaches)[0];
        if (!coach) continue;
        const clubEntity = toClubEntity({
          club,
          coach,
          players: nextPlayers,
          seasonYear: baseState.season,
        });
        const presTraits =
          clubEntity.presidentTraits && clubEntity.presidentTraits.length > 0
            ? clubEntity.presidentTraits
            : deriveInitialPresidentTraits({
                clubId: club.id,
                presidentName: clubEntity.presidentName,
                marketTier: club.marketTier,
                fanaticism: club.supporterFanaticism,
              });
        const coachTraits =
          coach.traits && coach.traits.length > 0
            ? coach.traits
            : deriveInitialCoachTraits({
                coachId: coach.id,
                name: coach.name,
                tacticalRating: coach.rating,
                preferredPhilosophy: coach.preferredPhilosophy,
              });
        const tracking = club.seasonTraitTracking ?? {
          playerStats: {},
          coachStats: {
            winsVsEliteClubs: 0,
            calmPressResponsesStreak: 0,
            aggressivePressResponsesCount: 0,
          },
          presidentStats: {
            consecutiveProfitableCompliantSeasons: 0,
            seasonsAboveBoardTarget: 0,
          },
        };
        const evo = evaluateDynamicTraitEvolution({
          seasonYear: baseState.season,
          club: clubEntity,
          presidentTraits: presTraits,
          coachTraits,
          playerTrackingStats: tracking.playerStats,
          coachTrackingStats: tracking.coachStats,
          presidentTrackingStats: tracking.presidentStats,
        });
        nextClubs[club.id] = {
          ...club,
          presidentTraits: evo.updatedPresidentTraits,
        };
        if (nextCoaches[club.coachId]) {
          nextCoaches[club.coachId] = {
            ...nextCoaches[club.coachId],
            traits: evo.updatedCoachTraits,
          };
        }
        for (const [pid, updatedTraits] of Object.entries(
          evo.updatedPlayerTraitsMap
        )) {
          if (nextPlayers[pid]) {
            nextPlayers[pid] = {
              ...nextPlayers[pid],
              traits: updatedTraits,
            };
          }
        }
        if (club.isGamer && evo.evolutionEvents.length > 0) {
          gamerEvents = evo.evolutionEvents;
        }
      }

      if (gamerEvents.length > 0) {
        const gamerClubEntity = Object.values(nextClubs).find((c) => c.isGamer);
        if (gamerClubEntity) {
          setCbaStore((prevStore) => {
            const cbaClub = prevStore[gamerClubEntity.id];
            if (!cbaClub) return prevStore;
            const updatedRoster = cbaClub.roster.map((dp) => ({
              ...dp,
              traits: nextPlayers[dp.id]?.traits ?? dp.traits,
            }));
            return {
              ...prevStore,
              [gamerClubEntity.id]: {
                ...cbaClub,
                roster: updatedRoster,
              },
            };
          });
        }
      }

      let scoutingSpotlights: ReturnType<
        typeof generateYouthPotentialMediaSpotlights
      > = [];
      if (baseState.lastWeekMediaDigest) {
        const clubEntitiesForScouting = Object.values(nextClubs).map((c) => {
          const cbaClub = cbaStore[c.id];
          return {
            id: c.id,
            name: c.name,
            roster: cbaClub?.roster ?? [],
            reserveAcademyRoster: c.reserveAcademyRoster ?? [],
          } as unknown as import('./types/dynasty').ClubEntity;
        });
        scoutingSpotlights = generateYouthPotentialMediaSpotlights({
          clubs: clubEntitiesForScouting,
          weekLabel: `Pekan_${matchweek}`,
        }).slice(0, 2);
      }

      const nextDigest =
        baseState.lastWeekMediaDigest &&
        (gamerEvents.length > 0 || scoutingSpotlights.length > 0)
          ? {
              ...baseState.lastWeekMediaDigest,
              newsArticles: [
                ...gamerEvents.slice(0, 3).map((ev, idx) => ({
                  id: `trait_evo_w${matchweek}_${idx}`,
                  categoryBadge: 'DINAMIKA KLUB' as const,
                  outletName: 'Radar Ruang Ganti',
                  headline: `${
                    ev.changeType === 'GAINED'
                      ? 'Trait Baru Muncul'
                      : 'Trait Hilang'
                  }: ${ev.entityName} (${ev.trait.name})`,
                  summary: ev.reasonText,
                  relatedClubNames: [],
                  isImportant: true,
                })),
                ...scoutingSpotlights.map((sp) => ({
                  id: sp.id,
                  categoryBadge: 'HEADLINE LIGA' as const,
                  outletName: 'Radar Pemandu Bakat',
                  headline: sp.headline,
                  summary: sp.detail,
                  relatedClubNames: [sp.clubName],
                  isImportant: false,
                })),
                ...baseState.lastWeekMediaDigest.newsArticles,
              ],
            }
          : baseState.lastWeekMediaDigest;

      return {
        ...baseState,
        clubs: nextClubs,
        coaches: nextCoaches,
        players: nextPlayers,
        lastWeekMediaDigest: nextDigest,
        lastTraitEvolutionEvents:
          gamerEvents.length > 0
            ? gamerEvents
            : baseState.lastTraitEvolutionEvents,
      };
    };

    const commitBundle = (
      bundle: ActiveMatchdayBroadcast,
      baseState: GameState
    ): GameState => {
      const isFriendlyMatchweek =
        bundle.matchweek === 0 ||
        (bundle.weekResults.length > 0 &&
          bundle.weekResults.every((r) => Boolean(r.isFriendlyMatch)));

      const commitResult = commitMatchweekResultsToSeason({
        season: bundle.season,
        matchweek: bundle.matchweek,
        clubs: bundle.preCommitClubs,
        players: baseState.players,
        coaches: baseState.coaches,
        fixtures: baseState.fixtures,
        weekResults: bundle.weekResults,
        leagueHistory: {
          ...baseState.leagueHistory,
          allTimeHeadToHead: bundle.mergedAllTimeHeadToHead,
        },
        allFormationIds: bundle.allFormationIds,
        allStrategyIds: bundle.allStrategyIds,
        committedMatchweekKeys: baseState.committedMatchweekKeys,
        formations: baseState.formations,
        strategies: baseState.strategies,
        pitchAndWeather:
          bundle.pitchAndWeather ?? bundle.gamerResult?.pitchAndWeather,
      });

      const nextWeek = bundle.matchweek < 38 ? bundle.matchweek + 1 : 38;

      if (isFriendlyMatchweek) {
        const week1Cal = findCalendarWeekForLeagueMatchday(1);
        const nextCalAfterFriendly: SeasonCalendarState | undefined =
          baseState.calendarState
            ? {
                ...baseState.calendarState,
                currentWeekOfYear: week1Cal
                  ? week1Cal.weekOfYear
                  : Math.max(baseState.calendarState.currentWeekOfYear, 34),
              }
            : baseState.calendarState;
        const friendlyNextState: GameState = {
          ...baseState,
          currentWeek: 1,
          clubs: commitResult.clubs,
          coaches: commitResult.coaches,
          players: commitResult.players,
          fixtures: commitResult.fixtures,
          lastWeekResults: bundle.weekResults,
          lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
          leagueHistory: commitResult.leagueHistory,
          committedMatchweekKeys: commitResult.committedMatchweekKeys,
          calendarState: nextCalAfterFriendly,
        };
        void persistOfflineCareerSnapshot(friendlyNextState);
        return friendlyNextState;
      }

      void writeAllTimeHeadToHeadStorage(
        commitResult.leagueHistory.allTimeHeadToHead ??
          bundle.mergedAllTimeHeadToHead
      );

      const gClubForCal = Object.values(commitResult.clubs).find((c) => c.isGamer);
      const advancedCalendar =
        gClubForCal && baseState.calendarState
          ? advanceCalendarByOneWeek({
              calendarState: baseState.calendarState,
              userClub: toClubEntity({
                club: gClubForCal,
                coach:
                  commitResult.coaches[gClubForCal.coachId] ??
                  Object.values(commitResult.coaches)[0],
                players: commitResult.players,
                seasonYear: bundle.season,
              }),
            }).updatedCalendar
          : baseState.calendarState;

      const reserveEntitiesForSync: ClubEntity[] = Object.values(
        commitResult.clubs
      ).map((c) =>
        toClubEntity({
          club: c,
          coach:
            commitResult.coaches[c.coachId] ??
            Object.values(commitResult.coaches)[0],
          players: commitResult.players,
          seasonYear: bundle.season,
        })
      );
      const baseReserveLeague: ReserveLeagueState =
        baseState.reserveLeagueState ??
        createInitialReserveLeagueState(
          reserveEntitiesForSync,
          2025 + Math.max(1, bundle.season)
        );
      const weekPairings = baseState.fixtures
        .filter((f) => f.matchweek === bundle.matchweek)
        .map((f) => ({ homeClubId: f.homeClubId, awayClubId: f.awayClubId }));
      const reserveSync = syncReserveLeagueWithMainMatchday({
        matchday: bundle.matchweek,
        leagueFixturesForMatchday: weekPairings,
        clubs: reserveEntitiesForSync,
        reserveLeague: baseReserveLeague,
      });
      const clubsWithSyncedReserves: Record<string, ClubState> = {
        ...commitResult.clubs,
      };
      for (const ent of reserveSync.updatedClubs) {
        if (clubsWithSyncedReserves[ent.id] && ent.reserveAcademyRoster) {
          clubsWithSyncedReserves[ent.id] = {
            ...clubsWithSyncedReserves[ent.id],
            reserveAcademyRoster: ent.reserveAcademyRoster,
          };
        }
      }

      const rawNextState: GameState = {
        ...baseState,
        currentWeek: nextWeek,
        clubs: clubsWithSyncedReserves,
        coaches: commitResult.coaches,
        players: commitResult.players,
        fixtures: commitResult.fixtures,
        lastWeekResults: bundle.weekResults,
        lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
        leagueHistory: commitResult.leagueHistory,
        committedMatchweekKeys: commitResult.committedMatchweekKeys,
        calendarState: advancedCalendar,
        reserveLeagueState: reserveSync.updatedReserveLeague,
      };
      const traitEvolvedState = applyPeriodicMatchBlockTraitEvolution(
        rawNextState,
        bundle.matchweek
      );
      let nextState = traitEvolvedState;
      if (bundle.gamerClubId && advancedCalendar) {
        const gamerRes =
          bundle.gamerResult ??
          bundle.weekResults.find(
            (r) =>
              r.homeClubId === bundle.gamerClubId ||
              r.awayClubId === bundle.gamerClubId
          );
        const isHomeGamer = gamerRes?.homeClubId === bundle.gamerClubId;
        const opponentId = gamerRes
          ? isHomeGamer
            ? gamerRes.awayClubId
            : gamerRes.homeClubId
          : undefined;
        const grandCycle = runGrandUnifiedCycleInApp({
          gameState: traitEvolvedState,
          gamerClubId: bundle.gamerClubId,
          activeCalendar: advancedCalendar,
          activeFinances:
            traitEvolvedState.clubs[bundle.gamerClubId]?.finances,
          activeAtmosphere:
            traitEvolvedState.clubs[bundle.gamerClubId]?.atmosphere,
          opponentClubId: opponentId,
          userGoals: gamerRes
            ? isHomeGamer
              ? gamerRes.homeGoals
              : gamerRes.awayGoals
            : undefined,
          opponentGoals: gamerRes
            ? isHomeGamer
              ? gamerRes.awayGoals
              : gamerRes.homeGoals
            : undefined,
          isHomeMatchWeek: isHomeGamer,
          minutesPlayedByPlayerId: extractMinutesPlayedMap(gamerRes),
          matchDisciplineState: bundle.gamerResult?.matchDisciplineState,
          preMatchPlayers: bundle.preMatchPlayers,
          hadVarControversyInMatch: Boolean(
            bundle.gamerResult?.hadVarControversyInMatch
          ),
          incrementTotalWeeksElapsed: true,
          skipStaminaRecovery: true,
          refereeScrutiny: gamerRes?.refereeScrutiny ?? null,
          coachRotationReport: gamerRes?.coachRotationSummary ?? null,
        });
        nextState = grandCycle.nextState;
        if (grandCycle.financialLedger) {
          setLastFinancialLedger(grandCycle.financialLedger);
        }
        setClubAtmosphere(grandCycle.nextAtmosphere);
        offlineSaveStorage.save(
          CLUB_ATMOSPHERE_STORAGE_KEY,
          grandCycle.nextAtmosphere
        );
        updateGamerCba((prev) => ({
          ...prev,
          finances: grandCycle.updatedFinances,
          roster: prev.roster.map((dp) => {
            const synced = grandCycle.updatedRoster.find((r) => r.id === dp.id);
            return synced
              ? {
                  ...dp,
                  stamina: synced.stamina,
                  overall: synced.overall,
                  marketValue: synced.marketValue ?? dp.marketValue,
                  traits: synced.traits ?? dp.traits,
                  injuryMatchesRemaining: synced.injuryMatchesRemaining,
                  injuryLabel: synced.injuryLabel,
                  suspendedMatchesRemaining: synced.suspendedMatchesRemaining,
                  suspensionMatchesRemaining: synced.suspensionMatchesRemaining,
                  yellowCardsAccumulated: synced.yellowCardsAccumulated,
                  yellowCardsSeason: synced.yellowCardsSeason,
                  redCardsSeason: synced.redCardsSeason,
                }
              : dp;
          }),
        }));
      }

      const liveRecBundle = recordLiveMatchdayRecordsToDynastyLedger({
        seasonNumber: bundle.season,
        matchweek: bundle.matchweek,
        weekResults: bundle.weekResults,
        clubs: nextState.clubs,
        players: nextState.players,
      });
      if (liveRecBundle.updated) {
        setDynastyLedgerState(liveRecBundle.ledger);
      }

      const ryProgBundle = runWeeklyReserveAndYouthProgression({
        season: bundle.season,
        matchweek: bundle.matchweek,
        clubs: nextState.clubs,
        coaches: nextState.coaches,
        players: nextState.players,
      });
      nextState = {
        ...nextState,
        clubs: ryProgBundle.clubs,
        players: ryProgBundle.players,
      };

      void persistOfflineCareerSnapshot(nextState);
      return nextState;
    };

    const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
    const gamerResult =
      (gClub
        ? weekResults.find(
            (r) => r.homeClubId === gClub.id || r.awayClubId === gClub.id
          )
        : undefined) ?? weekResults[0];

    const draftBroadcast: ActiveMatchdayBroadcast = {
      matchweek: prev.currentWeek,
      season: prev.season,
      gamerClubId: gClub?.id ?? '',
      gamerResult,
      weekResults,
      preCommitClubs: nextClubs,
      preMatchPlayers: simPlayers,
      mergedAllTimeHeadToHead,
      allFormationIds,
      allStrategyIds,
      pitchAndWeather: gamerResult?.pitchAndWeather,
      committed: false,
    };

    if (gamerResult) {
      // Anti-spoiler: jangan ubah state papan skor / klasemen selama Fase 1 & 2 berlangsung
      setLifecyclePhase('JALANNYA_PERTANDINGAN');
      setActiveMatchdayBroadcast(draftBroadcast);
    } else {
      const committedState = commitBundle(draftBroadcast, prev);
      setState(committedState);
      setLifecyclePhase('PERSIAPAN_LINEUP');
    }
  };

  const commitActiveBroadcastAtomic = (): GameState | null => {
    if (!activeMatchdayBroadcast || activeMatchdayBroadcast.committed) return null;
    const bundle = activeMatchdayBroadcast;

    const preCommitWithLatestFinances: Record<string, ClubState> = {
      ...bundle.preCommitClubs,
    };
    const gamerPre = preCommitWithLatestFinances[bundle.gamerClubId];
    if (gamerPre) {
      preCommitWithLatestFinances[bundle.gamerClubId] = {
        ...gamerPre,
        finances: activeCbaState?.finances ?? gamerPre.finances,
        atmosphere: { ...clubAtmosphere },
      };
    }

    const isFriendlyMatchweek =
      bundle.matchweek === 0 ||
      (bundle.weekResults.length > 0 &&
        bundle.weekResults.every((r) => Boolean(r.isFriendlyMatch)));

    const commitResult = commitMatchweekResultsToSeason({
      season: bundle.season,
      matchweek: bundle.matchweek,
      clubs: preCommitWithLatestFinances,
      players: { ...bundle.preMatchPlayers, ...state.players },
      coaches: state.coaches,
      fixtures: state.fixtures,
      weekResults: bundle.weekResults,
      leagueHistory: {
        ...state.leagueHistory,
        allTimeHeadToHead: bundle.mergedAllTimeHeadToHead,
      },
      allFormationIds: bundle.allFormationIds,
      allStrategyIds: bundle.allStrategyIds,
      committedMatchweekKeys: state.committedMatchweekKeys,
      formations: state.formations,
      strategies: state.strategies,
      pitchAndWeather:
        bundle.pitchAndWeather ?? bundle.gamerResult?.pitchAndWeather,
    });

    if (isFriendlyMatchweek) {
      const week1Cal = findCalendarWeekForLeagueMatchday(1);
      const nextCalAfterFriendly: SeasonCalendarState | undefined =
        state.calendarState
          ? {
              ...state.calendarState,
              currentWeekOfYear: week1Cal
                ? week1Cal.weekOfYear
                : Math.max(state.calendarState.currentWeekOfYear, 34),
            }
          : state.calendarState;
      const friendlyNextState: GameState = {
        ...state,
        currentWeek: 1,
        clubs: commitResult.clubs,
        coaches: commitResult.coaches,
        players: commitResult.players,
        fixtures: commitResult.fixtures,
        lastWeekResults: bundle.weekResults,
        lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
        leagueHistory: commitResult.leagueHistory,
        committedMatchweekKeys: commitResult.committedMatchweekKeys,
        calendarState: nextCalAfterFriendly,
      };
      setState(friendlyNextState);
      void persistOfflineCareerSnapshot(friendlyNextState);
      setActiveMatchdayBroadcast((curr) =>
        curr ? { ...curr, committed: true } : null
      );
      return friendlyNextState;
    }

    void writeAllTimeHeadToHeadStorage(
      commitResult.leagueHistory.allTimeHeadToHead ??
        bundle.mergedAllTimeHeadToHead
    );

    const committedGamerFinances =
      commitResult.clubs[bundle.gamerClubId]?.finances;

    updateGamerCba((prev) => {
      const updatedFin = committedGamerFinances
        ? ensureExtendedClubFinances({
            ...prev.finances,
            treasuryCash: committedGamerFinances.treasuryCash,
            seasonTicketRevenue: committedGamerFinances.seasonTicketRevenue,
            seasonCommercialRevenue:
              committedGamerFinances.seasonCommercialRevenue,
            seasonPrizeAndTaxShare:
              committedGamerFinances.seasonPrizeAndTaxShare,
            ledgerHistory: committedGamerFinances.ledgerHistory,
          })
        : prev.finances;
      return {
        ...prev,
        finances: updatedFin,
      };
    });

    const syncedPlayers = { ...commitResult.players };

    const syncedClubs = { ...commitResult.clubs };
    const targetGamerClub = syncedClubs[bundle.gamerClubId];
    let resolvedGamerAtmosphere = { ...clubAtmosphere };
    if (targetGamerClub) {
      const postCommitMorale = targetGamerClub.atmosphere?.squadMorale;
      if (
        typeof postCommitMorale === 'number' &&
        postCommitMorale < resolvedGamerAtmosphere.squadMorale
      ) {
        resolvedGamerAtmosphere = ensureClubAtmosphereState({
          ...resolvedGamerAtmosphere,
          squadMorale: postCommitMorale,
        });
        setClubAtmosphere(resolvedGamerAtmosphere);
        offlineSaveStorage.save(
          CLUB_ATMOSPHERE_STORAGE_KEY,
          resolvedGamerAtmosphere
        );
      }
      syncedClubs[bundle.gamerClubId] = {
        ...targetGamerClub,
        atmosphere: resolvedGamerAtmosphere,
      };
    }

    const nextWeek = bundle.matchweek < 38 ? bundle.matchweek + 1 : 38;
    const calBaseClub = syncedClubs[bundle.gamerClubId];
    const nextCalendarAfterMatch =
      calBaseClub && state.calendarState
        ? advanceCalendarByOneWeek({
            calendarState: state.calendarState,
            userClub: toClubEntity({
              club: calBaseClub,
              coach:
                commitResult.coaches[calBaseClub.coachId] ??
                Object.values(commitResult.coaches)[0],
              players: syncedPlayers,
              seasonYear: bundle.season,
            }),
          }).updatedCalendar
        : state.calendarState;
    const reserveEntitiesAtomic: ClubEntity[] = Object.values(syncedClubs).map(
      (c) =>
        toClubEntity({
          club: c,
          coach:
            commitResult.coaches[c.coachId] ??
            Object.values(commitResult.coaches)[0],
          players: syncedPlayers,
          seasonYear: bundle.season,
        })
    );
    const baseReserveLeagueAtomic: ReserveLeagueState =
      state.reserveLeagueState ??
      createInitialReserveLeagueState(
        reserveEntitiesAtomic,
        2025 + Math.max(1, bundle.season)
      );
    const atomicWeekPairings = state.fixtures
      .filter((f) => f.matchweek === bundle.matchweek)
      .map((f) => ({ homeClubId: f.homeClubId, awayClubId: f.awayClubId }));
    const atomicReserveSync = syncReserveLeagueWithMainMatchday({
      matchday: bundle.matchweek,
      leagueFixturesForMatchday: atomicWeekPairings,
      clubs: reserveEntitiesAtomic,
      reserveLeague: baseReserveLeagueAtomic,
    });
    for (const ent of atomicReserveSync.updatedClubs) {
      if (syncedClubs[ent.id] && ent.reserveAcademyRoster) {
        syncedClubs[ent.id] = {
          ...syncedClubs[ent.id],
          reserveAcademyRoster: ent.reserveAcademyRoster,
        };
      }
    }

    const rawNextState: GameState = {
      ...state,
      currentWeek: nextWeek,
      clubs: syncedClubs,
      coaches: commitResult.coaches,
      players: syncedPlayers,
      fixtures: commitResult.fixtures,
      lastWeekResults: bundle.weekResults,
      lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
      leagueHistory: commitResult.leagueHistory,
      committedMatchweekKeys: commitResult.committedMatchweekKeys,
      calendarState: nextCalendarAfterMatch,
      reserveLeagueState: atomicReserveSync.updatedReserveLeague,
    };

    // Evaluasi evolusi trait periodik setiap 9 pekan (pekan 9, 18, 27, 36)
    let nextState = rawNextState;
    if (bundle.matchweek > 0 && bundle.matchweek < 38 && bundle.matchweek % 9 === 0) {
      const evoClubs: Record<string, ClubState> = { ...rawNextState.clubs };
      const evoCoaches: Record<string, Coach> = { ...rawNextState.coaches };
      const evoPlayers: Record<string, Player> = { ...rawNextState.players };
      let gamerEvoEvents: TraitEvolutionEvent[] = [];

      for (const club of Object.values(rawNextState.clubs)) {
        const coach = evoCoaches[club.coachId] ?? Object.values(evoCoaches)[0];
        if (!coach) continue;
        const clubEntity = toClubEntity({
          club,
          coach,
          players: evoPlayers,
          seasonYear: rawNextState.season,
        });
        const presTraits =
          clubEntity.presidentTraits && clubEntity.presidentTraits.length > 0
            ? clubEntity.presidentTraits
            : deriveInitialPresidentTraits({
                clubId: club.id,
                presidentName: clubEntity.presidentName,
                marketTier: club.marketTier,
                fanaticism: club.supporterFanaticism,
              });
        const coachTraits =
          coach.traits && coach.traits.length > 0
            ? coach.traits
            : deriveInitialCoachTraits({
                coachId: coach.id,
                name: coach.name,
                tacticalRating: coach.rating,
                preferredPhilosophy: coach.preferredPhilosophy,
              });
        const tracking = club.seasonTraitTracking ?? {
          playerStats: {},
          coachStats: {
            winsVsEliteClubs: 0,
            calmPressResponsesStreak: 0,
            aggressivePressResponsesCount: 0,
          },
          presidentStats: {
            consecutiveProfitableCompliantSeasons: 0,
            seasonsAboveBoardTarget: 0,
          },
        };
        const evo = evaluateDynamicTraitEvolution({
          seasonYear: rawNextState.season,
          club: clubEntity,
          presidentTraits: presTraits,
          coachTraits,
          playerTrackingStats: tracking.playerStats,
          coachTrackingStats: tracking.coachStats,
          presidentTrackingStats: tracking.presidentStats,
        });
        evoClubs[club.id] = {
          ...club,
          presidentTraits: evo.updatedPresidentTraits,
        };
        if (evoCoaches[club.coachId]) {
          evoCoaches[club.coachId] = {
            ...evoCoaches[club.coachId],
            traits: evo.updatedCoachTraits,
          };
        }
        for (const [pid, updatedTraits] of Object.entries(
          evo.updatedPlayerTraitsMap
        )) {
          if (evoPlayers[pid]) {
            evoPlayers[pid] = {
              ...evoPlayers[pid],
              traits: updatedTraits,
            };
          }
        }
        if (club.isGamer && evo.evolutionEvents.length > 0) {
          gamerEvoEvents = evo.evolutionEvents;
        }
      }

      if (gamerEvoEvents.length > 0) {
        updateGamerCba((prev) => ({
          ...prev,
          roster: prev.roster.map((dp) => ({
            ...dp,
            traits: evoPlayers[dp.id]?.traits ?? dp.traits,
          })),
        }));
      }

      const nextDigest =
        gamerEvoEvents.length > 0 && rawNextState.lastWeekMediaDigest
          ? {
              ...rawNextState.lastWeekMediaDigest,
              newsArticles: [
                ...gamerEvoEvents.slice(0, 3).map((ev, idx) => ({
                  id: `trait_evo_w${bundle.matchweek}_${idx}`,
                  categoryBadge: 'DINAMIKA KLUB' as const,
                  outletName: 'Radar Ruang Ganti',
                  headline: `${
                    ev.changeType === 'GAINED'
                      ? 'Trait Baru Muncul'
                      : 'Trait Hilang'
                  }: ${ev.entityName} (${ev.trait.name})`,
                  summary: ev.reasonText,
                  relatedClubNames: [],
                  isImportant: true,
                })),
                ...rawNextState.lastWeekMediaDigest.newsArticles,
              ],
            }
          : rawNextState.lastWeekMediaDigest;

      nextState = {
        ...rawNextState,
        clubs: evoClubs,
        coaches: evoCoaches,
        players: evoPlayers,
        lastWeekMediaDigest: nextDigest,
        lastTraitEvolutionEvents:
          gamerEvoEvents.length > 0
            ? gamerEvoEvents
            : rawNextState.lastTraitEvolutionEvents,
      };
    }

    if (bundle.gamerClubId && nextCalendarAfterMatch) {
      const baseGamerFinances = committedGamerFinances
        ? ensureExtendedClubFinances({
            ...(activeCbaState?.finances ??
              nextState.clubs[bundle.gamerClubId]?.finances),
            treasuryCash: committedGamerFinances.treasuryCash,
            seasonTicketRevenue: committedGamerFinances.seasonTicketRevenue,
            seasonCommercialRevenue:
              committedGamerFinances.seasonCommercialRevenue,
            seasonPrizeAndTaxShare:
              committedGamerFinances.seasonPrizeAndTaxShare,
            ledgerHistory: committedGamerFinances.ledgerHistory,
          })
        : activeCbaState?.finances ??
          nextState.clubs[bundle.gamerClubId]?.finances;

      const gamerRes =
        bundle.gamerResult ??
        bundle.weekResults.find(
          (r) =>
            r.homeClubId === bundle.gamerClubId ||
            r.awayClubId === bundle.gamerClubId
        );
      const isHomeGamer = gamerRes?.homeClubId === bundle.gamerClubId;
      const opponentId = gamerRes
        ? isHomeGamer
          ? gamerRes.awayClubId
          : gamerRes.homeClubId
        : undefined;

      const grandCycleMatch = runGrandUnifiedCycleInApp({
        gameState: nextState,
        gamerClubId: bundle.gamerClubId,
        activeCalendar: nextCalendarAfterMatch,
        activeFinances: baseGamerFinances,
        activeAtmosphere: resolvedGamerAtmosphere,
        opponentClubId: opponentId,
        userGoals: gamerRes
          ? isHomeGamer
            ? gamerRes.homeGoals
            : gamerRes.awayGoals
          : undefined,
        opponentGoals: gamerRes
          ? isHomeGamer
            ? gamerRes.awayGoals
            : gamerRes.homeGoals
          : undefined,
        isHomeMatchWeek: isHomeGamer,
        minutesPlayedByPlayerId: extractMinutesPlayedMap(gamerRes),
        matchDisciplineState: gamerRes?.matchDisciplineState,
        preMatchPlayers: bundle.preMatchPlayers,
        hadVarControversyInMatch: Boolean(gamerRes?.hadVarControversyInMatch),
        incrementTotalWeeksElapsed: true,
        skipStaminaRecovery: true,
      });

      nextState = grandCycleMatch.nextState;
      if (grandCycleMatch.financialLedger) {
        setLastFinancialLedger(grandCycleMatch.financialLedger);
      }
      setClubAtmosphere(grandCycleMatch.nextAtmosphere);
      offlineSaveStorage.save(
        CLUB_ATMOSPHERE_STORAGE_KEY,
        grandCycleMatch.nextAtmosphere
      );
      updateGamerCba((prev) => ({
        ...prev,
        finances: grandCycleMatch.updatedFinances,
        roster: prev.roster.map((dp) => {
          const synced = grandCycleMatch.updatedRoster.find(
            (r) => r.id === dp.id
          );
          return synced
            ? {
                ...dp,
                stamina: synced.stamina,
                overall: synced.overall,
                marketValue: synced.marketValue ?? dp.marketValue,
                traits: synced.traits ?? dp.traits,
                injuryMatchesRemaining: synced.injuryMatchesRemaining,
                injuryLabel: synced.injuryLabel,
                suspendedMatchesRemaining: synced.suspendedMatchesRemaining,
                suspensionMatchesRemaining: synced.suspensionMatchesRemaining,
                yellowCardsAccumulated: synced.yellowCardsAccumulated,
                yellowCardsSeason: synced.yellowCardsSeason,
                redCardsSeason: synced.redCardsSeason,
              }
            : dp;
        }),
      }));
    }

    const liveRecAtomic = recordLiveMatchdayRecordsToDynastyLedger({
      seasonNumber: bundle.season,
      matchweek: bundle.matchweek,
      weekResults: bundle.weekResults,
      clubs: nextState.clubs,
      players: nextState.players,
    });
    if (liveRecAtomic.updated) {
      setDynastyLedgerState(liveRecAtomic.ledger);
    }

    const ryProgAtomic = runWeeklyReserveAndYouthProgression({
      season: bundle.season,
      matchweek: bundle.matchweek,
      clubs: nextState.clubs,
      coaches: nextState.coaches,
      players: nextState.players,
    });
    nextState = {
      ...nextState,
      clubs: ryProgAtomic.clubs,
      players: ryProgAtomic.players,
    };

    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    setActiveMatchdayBroadcast((curr) =>
      curr && curr.matchweek === bundle.matchweek
        ? {
            ...curr,
            committed: true,
            weeklyMediaDigest: nextState.lastWeekMediaDigest ?? commitResult.weeklyMediaDigest,
            triggeredQuantumEvents: commitResult.triggeredQuantumEvents,
          }
        : curr
    );
    return nextState;
  };

  const handleEnterBroadcastPostMatch = () => {
    setLifecyclePhase('HASIL_DAN_KLASEMEN');
    commitActiveBroadcastAtomic();
  };

  const handleEnterBroadcastMediaPhase = () => {
    setLifecyclePhase('PEMBERITAAN_MEDIA');
  };

  const handleCommitAtmosphere = (
    nextAtmosphere: ClubAtmosphereState,
    _selectedOption: PressConferenceOption,
    nextRoster?: DynastyPlayerEntity[],
    disciplinaryNotices?: string[]
  ) => {
    const safeNext = ensureClubAtmosphereState(nextAtmosphere);
    setClubAtmosphere(safeNext);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, safeNext);

    const gId = activeMatchdayBroadcast?.gamerClubId ?? gamerClub?.id;
    let nextPlayers = state.players;
    if (nextRoster && nextRoster.length > 0) {
      nextPlayers = { ...state.players };
      for (const dp of nextRoster) {
        const existing = nextPlayers[dp.id];
        if (!existing) continue;
        nextPlayers[dp.id] = {
          ...existing,
          suspendedMatchesRemaining: dp.suspendedMatchesRemaining,
          suspendedWeeks: dp.suspendedMatchesRemaining,
          yellowCardsAccumulated: dp.yellowCardsAccumulated,
          yellowCards: dp.yellowCardsAccumulated,
        };
      }
    }
    const nextClubs = { ...state.clubs };
    if (gId && nextClubs[gId]) {
      const prevTrack = nextClubs[gId].seasonTraitTracking ?? {
        playerStats: {},
        coachStats: {
          winsVsEliteClubs: 0,
          calmPressResponsesStreak: 0,
          aggressivePressResponsesCount: 0,
        },
        presidentStats: {
          consecutiveProfitableCompliantSeasons: 0,
          seasonsAboveBoardTarget: 0,
        },
      };
      const isAggressivePress = _selectedOption.id === 'TEGAS';
      nextClubs[gId] = {
        ...nextClubs[gId],
        atmosphere: { ...safeNext },
        seasonTraitTracking: {
          ...prevTrack,
          coachStats: {
            ...prevTrack.coachStats,
            calmPressResponsesStreak: isAggressivePress
              ? 0
              : prevTrack.coachStats.calmPressResponsesStreak + 1,
            aggressivePressResponsesCount:
              prevTrack.coachStats.aggressivePressResponsesCount +
              (isAggressivePress ? 1 : 0),
          },
        },
      };
    }
    const nextDigestWithPress =
      state.lastWeekMediaDigest && _selectedOption.mediaHeadline
        ? {
            ...state.lastWeekMediaDigest,
            newsArticles: [
              {
                id: `press_headline_w${state.currentWeek}_${Date.now()}`,
                categoryBadge: 'KABAR KLUB ANDA' as const,
                outletName: 'Konferensi Pers',
                headline: _selectedOption.mediaHeadline,
                summary: _selectedOption.coachQuote,
                relatedClubNames: gId && nextClubs[gId] ? [nextClubs[gId].name] : [],
                isImportant: true,
              },
              ...state.lastWeekMediaDigest.newsArticles.filter(
                (a) => a.headline !== _selectedOption.mediaHeadline
              ),
            ],
          }
        : state.lastWeekMediaDigest;

    const nextState: GameState = {
      ...state,
      clubs: nextClubs,
      players: nextPlayers,
      lastWeekMediaDigest: nextDigestWithPress,
    };
    latestPressCommitRef.current = {
      state: nextState,
      atmosphere: safeNext,
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);

    if (disciplinaryNotices && disciplinaryNotices.length > 0) {
      notify('error', disciplinaryNotices[0]);
    }
  };

  const handleAnswerPressConferenceQuestion = (
    question: ActivePressConferenceQuestion,
    optionId: 'A' | 'B' | 'C'
  ) => {
    if (!gamerClub || !activeCbaState) return;
    const coach =
      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
    const baseEntity = toClubEntity({
      club: gamerClub,
      coach,
      players: state.players,
      seasonYear: state.season,
    });
    const currentEntity: ClubEntity = {
      ...baseEntity,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
      atmosphere: ensureClubAtmosphereState(clubAtmosphere),
    };

    const gamerRes = activeMatchdayBroadcast?.gamerResult;
    const lastOpponentId = gamerRes
      ? gamerRes.homeClubId === gamerClub.id
        ? gamerRes.awayClubId
        : gamerRes.homeClubId
      : undefined;
    const qLower = question.renderedQuestion.toLowerCase();
    const mentionedPlayer = [
      ...currentEntity.roster,
      ...(currentEntity.reserveAcademyRoster ?? []),
    ].find((p) => p.name && qLower.includes(p.name.toLowerCase()));
    const featuredPlayerId =
      mentionedPlayer?.id ??
      gamerClub.captainId ??
      currentEntity.roster[0]?.id;
    const existingRivalries = state.dynamicRivalries ?? [];
    const targetRivalryOpponentId =
      lastOpponentId &&
      existingRivalries.some((r) => r.opponentClubId === lastOpponentId)
        ? lastOpponentId
        : existingRivalries[0]?.opponentClubId;

    const { updatedClub, updatedRivalries: rawUpdatedRivalries } =
      resolvePressConferenceWithTargetAndRivalry({
        club: currentEntity,
        question,
        optionId,
        featuredPlayerId,
        opponentClubId: targetRivalryOpponentId,
        rivalries: existingRivalries,
      });

    const synced = applyClubEntityChangesToGameState({
      baseState: state,
      gamerClubId: gamerClub.id,
      updatedClubEntity: updatedClub,
    });

    setClubAtmosphere(synced.nextAtmosphere);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, synced.nextAtmosphere);

    updateGamerCba((prev) => ({
      ...prev,
      finances: synced.updatedFinances,
      roster: prev.roster.map((dp) => {
        const updatedP = updatedClub.roster.find((r) => r.id === dp.id);
        return updatedP ? { ...dp, stamina: updatedP.stamina } : dp;
      }),
    }));

    const nextRivalries = rawUpdatedRivalries.map((riv, idx) =>
      riv.heat !== existingRivalries[idx]?.heat
        ? { ...riv, lastUpdatedWeek: activeCalendarState.currentWeekOfYear }
        : riv
    );

    const nextUsedIds = Array.from(
      new Set([...(state.usedPressQuestionIds ?? []), question.templateId])
    ).slice(-30);

    const nextState: GameState = {
      ...state,
      clubs: synced.nextClubs,
      players: synced.nextPlayers,
      dynamicRivalries: nextRivalries,
      usedPressQuestionIds: nextUsedIds,
    };
    latestPressCommitRef.current = {
      state: nextState,
      atmosphere: synced.nextAtmosphere,
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
  };

  const launchOffseasonDynastyWizard = (
    baseState: GameState,
    targetClubId: string,
    latestAtmosphere?: ClubAtmosphereState
  ): boolean => {
    const standings = computeLeagueStandings(
      baseState.clubs,
      baseState.fixtures
    );
    const orderedClubEntities: ClubEntity[] = standings
      .map((row) => baseState.clubs[row.clubId])
      .filter((c): c is ClubState => Boolean(c))
      .map((club) => {
        const coach =
          baseState.coaches[club.coachId] ??
          Object.values(baseState.coaches)[0];
        const entity = toClubEntity({
          club,
          coach,
          players: baseState.players,
          seasonYear: baseState.season,
        });
        if (club.id === targetClubId) {
          return {
            ...entity,
            finances: activeCbaState?.finances ?? entity.finances,
            atmosphere: ensureClubAtmosphereState(
              latestAtmosphere ?? clubAtmosphere
            ),
          };
        }
        return entity;
      });

    if (orderedClubEntities.length === 0) return false;

    const canonicalAwards = calculateSeasonAwards(
      baseState.players,
      baseState.clubs,
      standings,
      baseState.coaches
    );

    const calibratedAwards = computeCalibratedSeasonAwards({
      season: baseState.season,
      players: baseState.players,
      clubs: baseState.clubs,
      coaches: baseState.coaches,
      standings,
      totalLeagueMatches: 38,
    });
    const recordedAtIso = new Date().toISOString();
    const championRow = standings[0];
    if (championRow) {
      saveClubHonourRecord({
        id: `s${baseState.season}_title_${championRow.clubId}`,
        clubId: championRow.clubId,
        clubName: championRow.clubName,
        season: baseState.season,
        category: 'TITLE',
        label: 'Juara Liga Quantum',
        detail: `${championRow.pts} Poin · ${championRow.won}M ${championRow.drawn}S ${championRow.lost}K · SG ${championRow.gd >= 0 ? '+' : ''}${championRow.gd}`,
        recordedAtIso,
      });
    }
    const runnerUpRow = standings[1];
    if (runnerUpRow) {
      saveClubHonourRecord({
        id: `s${baseState.season}_runnerup_${runnerUpRow.clubId}`,
        clubId: runnerUpRow.clubId,
        clubName: runnerUpRow.clubName,
        season: baseState.season,
        category: 'SEASON_RECORD',
        label: 'Runner-Up Liga Quantum',
        detail: `Peringkat #2 · ${runnerUpRow.pts} Poin · SG ${runnerUpRow.gd >= 0 ? '+' : ''}${runnerUpRow.gd}`,
        recordedAtIso,
      });
    }
    const bestAttack = [...standings].sort((a, b) => b.gf - a.gf || b.pts - a.pts)[0];
    if (bestAttack) {
      saveClubHonourRecord({
        id: `s${baseState.season}_best_attack_${bestAttack.clubId}`,
        clubId: bestAttack.clubId,
        clubName: bestAttack.clubName,
        season: baseState.season,
        category: 'SEASON_RECORD',
        label: 'Rekor Serangan Terbaik',
        detail: `${bestAttack.gf} Gol dalam ${bestAttack.played} laga liga`,
        recordedAtIso,
      });
    }
    const bestDefense = [...standings].sort((a, b) => a.ga - b.ga || b.pts - a.pts)[0];
    if (bestDefense) {
      saveClubHonourRecord({
        id: `s${baseState.season}_best_defense_${bestDefense.clubId}`,
        clubId: bestDefense.clubId,
        clubName: bestDefense.clubName,
        season: baseState.season,
        category: 'SEASON_RECORD',
        label: 'Rekor Pertahanan Terbaik',
        detail: `${bestDefense.ga} Kebobolan dalam ${bestDefense.played} laga liga`,
        recordedAtIso,
      });
    }
    const awardRecords: Array<[string, string, typeof calibratedAwards.mvp]> = [
      ['mvp', 'MVP Musim Ini', calibratedAwards.mvp],
      ['golden_boot', 'Golden Boot', calibratedAwards.goldenBoot],
      ['playmaker', 'Playmaker Award', calibratedAwards.playmaker],
      ['golden_glove', 'Golden Glove', calibratedAwards.goldenGlove],
      ['young_player', 'Young Player of the Season', calibratedAwards.youngPlayer],
      ['manager', 'Manager of the Season', calibratedAwards.managerOfTheSeason],
    ];
    for (const [key, label, winner] of awardRecords) {
      if (!winner) continue;
      saveClubHonourRecord({
        id: `s${baseState.season}_award_${key}_${winner.clubId}`,
        clubId: winner.clubId,
        clubName: winner.clubName,
        season: baseState.season,
        category: 'INDIVIDUAL_AWARD',
        label,
        detail: `${winner.name} — ${winner.statSummary}`,
        recordedAtIso,
      });
    }

    const sealedWizard = autoSealSeasonIntoDynastyLedger({
      seasonNumber: baseState.season,
      userClubId: targetClubId,
      clubs: baseState.clubs,
      players: baseState.players,
      standings,
      fixtures: baseState.fixtures,
      computedAwards: {
        mvp: toAwardSnapshot(calibratedAwards.mvp),
        goldenBoot: toAwardSnapshot(calibratedAwards.goldenBoot),
        playmaker: toAwardSnapshot(calibratedAwards.playmaker),
        goldenGlove: toAwardSnapshot(calibratedAwards.goldenGlove),
        youngPlayer: toAwardSnapshot(calibratedAwards.youngPlayer),
        managerOfSeason: calibratedAwards.managerOfTheSeason
          ? {
              managerName: calibratedAwards.managerOfTheSeason.name,
              clubName: calibratedAwards.managerOfTheSeason.clubName,
              points:
                standings.find(
                  (r) => r.clubId === calibratedAwards.managerOfTheSeason?.clubId
                )?.pts ?? 0,
            }
          : null,
      },
    });
    const effectiveClubsForWizard = sealedWizard.didSeal
      ? sealedWizard.updatedClubs
      : baseState.clubs;
    const effectivePlayersForWizard = sealedWizard.didSeal
      ? sealedWizard.updatedPlayers
      : baseState.players;
    if (sealedWizard.didSeal) {
      setDynastyLedgerState(sealedWizard.ledger);
    }

    const syncedOrderedEntities: ClubEntity[] = standings
      .map((row) => effectiveClubsForWizard[row.clubId])
      .filter((c): c is ClubState => Boolean(c))
      .map((club) => {
        const coach =
          baseState.coaches[club.coachId] ??
          Object.values(baseState.coaches)[0];
        const entity = toClubEntity({
          club,
          coach,
          players: effectivePlayersForWizard,
          seasonYear: baseState.season,
        });
        if (club.id === targetClubId) {
          const userImpact = sealedWizard.standingsImpacts.find(
            (i) => i.clubId === targetClubId
          );
          const baseFin = activeCbaState?.finances ?? entity.finances;
          const boostedFinances =
            sealedWizard.didSeal && userImpact
              ? {
                  ...baseFin,
                  treasuryCash:
                    Math.round(
                      (baseFin.treasuryCash + userImpact.prizeBonusMillions) *
                        100
                    ) / 100,
                }
              : baseFin;
          return {
            ...entity,
            finances: boostedFinances,
            atmosphere: ensureClubAtmosphereState(
              club.atmosphere ?? latestAtmosphere ?? clubAtmosphere
            ),
          };
        }
        return entity;
      });

    const standingsBonusByClubId: Record<string, number> = Object.fromEntries(
      sealedWizard.standingsImpacts.map((imp) => [imp.clubId, imp.prizeBonusMillions])
    );
    const standingsBonusAlreadyCredited =
      sealedWizard.didSeal || sealedWizard.standingsImpacts.length > 0;
    const { updatedClubs, wizardState } = startOffseasonSettlement({
      completedSeasonYear: baseState.season,
      clubsOrderedByFinalStandings:
        syncedOrderedEntities.length > 0
          ? syncedOrderedEntities
          : orderedClubEntities,
      userClubId: targetClubId,
      canonicalAwards,
      standingsBonusAlreadyCredited,
      weeklyPayrollAlreadyPaidClubIds: [targetClubId],
      standingsBonusByClubId,
    });
    const nextState: GameState = {
      ...baseState,
      clubs: effectiveClubsForWizard,
      players: effectivePlayersForWizard,
      screen: 'OFFSEASON_DYNASTY_WIZARD',
      offseasonDynastyWizard: wizardState,
      offseasonDynastyClubs: updatedClubs,
      offseasonLeagueExpiredFA: [],
    };
    setOffseasonAuditIssues([]);
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
    notify(
      'success',
      `Musim ${baseState.season} selesai! Selamat datang di Pergantian Musim ${baseState.season + 1}.`
    );
    return true;
  };

  const handleCompleteMatchdayBroadcast = async () => {
    if (!activeMatchdayBroadcast) return;
    const { matchweek, committed } = activeMatchdayBroadcast;
    const committedState = !committed ? commitActiveBroadcastAtomic() : null;
    const pressCommit = latestPressCommitRef.current;
    latestPressCommitRef.current = null;
    const baseState: GameState = committedState
      ? {
          ...committedState,
          clubs: pressCommit
            ? {
                ...committedState.clubs,
                ...(pressCommit.state.clubs[activeMatchdayBroadcast.gamerClubId]
                  ? {
                      [activeMatchdayBroadcast.gamerClubId]: {
                        ...committedState.clubs[
                          activeMatchdayBroadcast.gamerClubId
                        ],
                        atmosphere: pressCommit.atmosphere,
                      },
                    }
                  : {}),
              }
            : committedState.clubs,
          players: pressCommit
            ? {
                ...committedState.players,
                ...pressCommit.state.players,
              }
            : committedState.players,
        }
      : pressCommit?.state ?? state;
    const ticketEarned = calculateMatchTicketRevenue({
      isHomeMatch:
        activeMatchdayBroadcast.gamerResult?.homeClubId ===
        activeMatchdayBroadcast.gamerClubId,
      supporterMood: (pressCommit?.atmosphere ?? clubAtmosphere).supporterMood,
    });
    const isFinalWeek = matchweek >= 38;
    const gId = activeMatchdayBroadcast.gamerClubId;

    const cleanedBaseState: GameState = {
      ...baseState,
      pendingPressQuestions: [],
    };
    await persistOfflineCareerSnapshot(cleanedBaseState);

    // EXP-01: Lepas kunci laga secara atomik HANYA setelah state karier tersimpan permanen
    clearMatchSessionLockAfterCompletion();
    offlineSaveStorage.remove(LOCKED_BROADCAST_BUNDLE_KEY);
    activeLockedRecordRef.current = null;
    setLockedMatchSession(null);

    setActiveMatchdayBroadcast(null);
    setLifecyclePhase('PERSIAPAN_LINEUP');
    setState((curr) => ({
      ...curr,
      pendingPressQuestions: [],
    }));

    if (isFinalWeek) {
      // AUTO-SEAL SEBELUM MASUK OFFSEASON & SIMPAN PERMANEN KE INDEXEDDB
      const finalStandings = computeLeagueStandings(
        cleanedBaseState.clubs,
        cleanedBaseState.fixtures
      );
      const finalAwardsSnapshot = computeAwardsSnapshotFromCalibrated({
        seasonNumber: cleanedBaseState.season,
        players: cleanedBaseState.players,
        clubs: cleanedBaseState.clubs,
        coaches: cleanedBaseState.coaches,
        standings: finalStandings,
      });
      const sealedFinal = await autoSealSeasonIntoDynastyLedgerAsync({
        seasonNumber: cleanedBaseState.season,
        userClubId: gId,
        clubs: cleanedBaseState.clubs,
        players: cleanedBaseState.players,
        standings: finalStandings,
        fixtures: cleanedBaseState.fixtures,
        computedAwards: finalAwardsSnapshot,
      });
      let stateForOffseason = cleanedBaseState;
      if (sealedFinal.didSeal) {
        setDynastyLedgerState(sealedFinal.ledger);
        stateForOffseason = {
          ...cleanedBaseState,
          clubs: sealedFinal.updatedClubs,
          players: sealedFinal.updatedPlayers,
        };
        const sealedGamerClub = sealedFinal.updatedClubs[gId];
        if (sealedGamerClub?.atmosphere) {
          const nextAtm = ensureClubAtmosphereState(sealedGamerClub.atmosphere);
          setClubAtmosphere(nextAtm);
          offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, nextAtm);
        }
        const userImpact = sealedFinal.standingsImpacts.find(
          (i) => i.clubId === gId
        );
        if (userImpact) {
          updateGamerCba((prev) => ({
            ...prev,
            finances: {
              ...prev.finances,
              treasuryCash:
                Math.round(
                  (prev.finances.treasuryCash + userImpact.prizeBonusMillions) *
                    100
                ) / 100,
            },
            draftOrderSlots: sealedFinal.lockedDraftOrder.map((s) => ({
              pickNumber: s.pickNumber,
              round: s.round,
              clubId: s.clubId,
              clubName: s.clubName,
              originalClubName: s.originalClubName,
            })),
          }));
        }
      }
      await persistOfflineCareerSnapshot(stateForOffseason);

      if (
        launchOffseasonDynastyWizard(
          stateForOffseason,
          gId,
          sealedFinal.updatedClubs[gId]?.atmosphere ?? pressCommit?.atmosphere
        )
      ) {
        return;
      }
    }

    if (
      matchweek === 0 ||
      Boolean(activeMatchdayBroadcast.gamerResult?.isFriendlyMatch)
    ) {
      notify(
        'success',
        'Uji Coba Pra-Musim selesai! Match Sharpness & adaptasi taktik pelatih meningkat — Pekan 1 Liga segera dimulai.'
      );
      return;
    }

    notify(
      'success',
      `Pekan ${matchweek} selesai! Klasemen diperbarui & Kas Klub +€${ticketEarned.toFixed(2)}M (${
        activeMatchdayBroadcast.gamerResult?.homeClubId ===
        activeMatchdayBroadcast.gamerClubId
          ? 'tiket kandang'
          : 'bagian tandang'
      }).`
    );
  };

  // ============================================================================
  // FRONT OFFICE (CBA SALARY CAP, KONTRAK, DRAFT POOL, FREE AGENCY, TRADE)
  // ============================================================================

  const evaluatePresidentAction = (params: {
    actionType:
      | 'SIGN_STAR_PLAYER'
      | 'SIGN_VETERAN_EXPENSIVE'
      | 'SELL_KEY_PLAYER'
      | 'PROMOTE_ACADEMY_U21'
      | 'EXCEED_LUXURY_TAX';
    actionTitle?: string;
    playerAge?: number;
    playerOverall?: number;
    projectedPayrollAfter?: number;
  }) => {
    if (!gamerClub) {
      return { approved: true, boardConfidenceDelta: 0, presidentMessage: '' };
    }
    const presName = gamerClub.presidentName ?? 'Dewan Direksi Klub';
    const presTraits =
      gamerClub.presidentTraits && gamerClub.presidentTraits.length > 0
        ? gamerClub.presidentTraits
        : deriveInitialPresidentTraits({
            clubId: gamerClub.id,
            presidentName: presName,
            marketTier: gamerClub.marketTier,
            fanaticism: gamerClub.supporterFanaticism,
          });
    const res = evaluatePresidentDecisionApproval({
      presidentName: presName,
      presidentTraits: presTraits,
      actionType: params.actionType,
      playerAge: params.playerAge,
      playerOverall: params.playerOverall,
      projectedPayrollAfter: params.projectedPayrollAfter,
    });
    if (res.boardConfidenceDelta !== 0) {
      setClubAtmosphere((prev) => {
        const nextAtm = ensureClubAtmosphereState({
          ...prev,
          boardConfidence: Math.max(
            15,
            Math.min(98, prev.boardConfidence + res.boardConfidenceDelta)
          ),
        });
        offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, nextAtm);
        return nextAtm;
      });
    }
    if (!res.approved) {
      setPresidentRejectionModal({
        presidentName: presName,
        actionTitle: params.actionTitle ?? 'Kebijakan Ditolak Presiden Klub',
        message: res.presidentMessage,
        traits: presTraits,
      });
    }
    return res;
  };

  const toSimPlayer = (dp: DynastyPlayer, clubId: string): Player => {
    const existing = state.players[dp.id];
    if (existing) {
      return enrichPlayerBaselineFields({
        ...existing,
        currentClubId: clubId,
        baseOvr: dp.overall,
        overall: dp.overall,
        potential: dp.potential ?? existing.potential,
        age: dp.age,
        contract: { ...dp.contract },
        traits: dp.traits ?? existing.traits,
      }) as Player;
    }
    const pos = dp.position as PositionCode;
    return enrichPlayerBaselineFields({
      id: dp.id,
      name: dp.name,
      age: dp.age,
      nationality: 'International',
      originClubId: clubId,
      currentClubId: clubId,
      primaryPos: pos,
      primaryPosition: pos,
      secondaryPos: null,
      secondaryPositions: [],
      baseOvr: dp.overall,
      overall: dp.overall,
      potential: dp.potential,
      form: 75,
      stamina: dp.stamina,
      yellowCards: 0,
      yellowCardsAccumulated: 0,
      suspendedWeeks: 0,
      suspendedMatchesRemaining: 0,
      injuryWeeks: 0,
      injuredMatchesRemaining: 0,
      injuryMatchesRemaining: 0,
      contract: { ...dp.contract },
      traits: dp.traits,
      seasonApps: 0,
      seasonGoals: 0,
      seasonAssists: 0,
      seasonCleanSheets: 0,
      seasonConceded: 0,
      seasonSaves: 0,
      seasonKeyDuelsWon: 0,
      seasonMotmCount: 0,
      seasonRedCards: 0,
      seasonH2hDeltaSum: 0,
      seasonRatingSum: 0,
      careerAwards: {
        goldenBoot: 0,
        playmaker: 0,
        goldenGlove: 0,
        ballonDor: 0,
      },
      weeksAtClub: dp.contract.yearsWithClub * 38,
    }) as Player;
  };

  const handleExtendContract = (
    playerId: string,
    offeredSalary: number,
    years: number,
    useMLEIfOverCap = false
  ): { accepted: boolean; feedback: string } => {
    if (!activeCbaState || !gamerClub) {
      return { accepted: false, feedback: 'Data CBA klub belum siap.' };
    }
    const player = activeCbaState.roster.find((p) => p.id === playerId);
    if (!player) {
      return { accepted: false, feedback: 'Pemain tidak ditemukan.' };
    }

    const cleanSalary = Math.round(offeredSalary * 100) / 100;
    if (!Number.isFinite(cleanSalary) || cleanSalary <= 0) {
      const msg = 'Nominal gaji harus lebih besar dari €0M.';
      notify('error', msg);
      return { accepted: false, feedback: msg };
    }

    const extendedFinances = ensureExtendedClubFinances(activeCbaState.finances);
    const result = negotiateContractExtension({
      player,
      roster: activeCbaState.roster,
      finances: extendedFinances,
      squadMorale: clubAtmosphere.squadMorale,
      offer: {
        offeredSalary: cleanSalary,
        offeredYears: years,
        useMLEIfOverCap,
      },
    });

    if (!result.accepted || !result.updatedPlayer || !result.updatedFinances) {
      notify('error', result.playerFeedback);
      return { accepted: false, feedback: result.playerFeedback };
    }

    const salaryDelta = player.contract.isTwoWay
      ? cleanSalary
      : cleanSalary - player.contract.annualSalary;
    const capBefore = evaluateClubCapStatus(
      activeCbaState.roster,
      extendedFinances
    );
    const projectedPayrollAfter =
      Math.round((capBefore.totalCapPayroll + salaryDelta) * 100) / 100;
    const presCheck = evaluatePresidentAction({
      actionType:
        projectedPayrollAfter > CBA_CONSTANTS.LUXURY_TAX_LINE
          ? 'EXCEED_LUXURY_TAX'
          : player.age >= 31 && cleanSalary >= 5.0
            ? 'SIGN_VETERAN_EXPENSIVE'
            : 'SIGN_STAR_PLAYER',
      actionTitle: `Perpanjangan Kontrak ${player.name}`,
      playerAge: player.age,
      playerOverall: player.overall,
      projectedPayrollAfter,
    });
    if (!presCheck.approved) {
      return { accepted: false, feedback: presCheck.presidentMessage };
    }

    const solvencyCheck = checkFinancialSolvencyAndApron({
      roster: activeCbaState.roster,
      finances: result.updatedFinances,
      additionalAnnualSalary: salaryDelta,
    });
    if (!solvencyCheck.allowed) {
      const msg =
        solvencyCheck.warning ||
        'Kas klub tidak mencukupi untuk beban Pajak Kemewahan Gaji.';
      notify('error', msg);
      return { accepted: false, feedback: msg };
    }

    const updatedPlayer = result.updatedPlayer;
    const updatedFinances = result.updatedFinances;

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.map((p) => (p.id === playerId ? updatedPlayer : p)),
      finances: updatedFinances,
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [playerId]: toSimPlayer(updatedPlayer, gamerClub.id),
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            finances: updatedFinances,
          },
        },
      };
    });

    notify('success', result.playerFeedback);
    return { accepted: true, feedback: result.playerFeedback };
  };

  const handleWaivePlayer = (
    playerId: string,
    useStretchProvision = false
  ) => {
    if (!activeCbaState || !gamerClub) return;
    const targetToWaive = activeCbaState.roster.find((p) => p.id === playerId);
    if (targetToWaive && targetToWaive.overall >= 82) {
      const presCheck = evaluatePresidentAction({
        actionType: 'SELL_KEY_PLAYER',
        actionTitle: `Pelepasan Pemain Kunci (${targetToWaive.name})`,
        playerAge: targetToWaive.age,
        playerOverall: targetToWaive.overall,
      });
      if (!presCheck.approved) {
        return;
      }
    }
    const extendedFinances = ensureExtendedClubFinances(activeCbaState.finances);
    const result = executeWaivePlayer({
      playerId,
      roster: activeCbaState.roster,
      finances: extendedFinances,
      useStretchProvision,
    });

    if (!result.success || !result.waivedPlayer) {
      notify('error', result.message);
      return;
    }

    const waived = result.waivedPlayer;
    const fairFaSalary = estimateFairMarketSalary({
      overall: waived.overall,
      age: waived.age,
      yearsWithClub: 0,
    });
    const freeAgentEntry: DynastyPlayer = {
      ...waived,
      contract: {
        annualSalary: fairFaSalary,
        yearsRemaining: 0,
        contractType:
          fairFaSalary <= CBA_CONSTANTS.VETERAN_MINIMUM
            ? 'VETERAN_MIN'
            : 'STANDARD',
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: false,
        twoWayCallUpsUsed: 0,
      },
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: result.updatedRoster,
      finances: result.updatedFinances,
      freeAgentPool: [
        freeAgentEntry,
        ...prev.freeAgentPool.filter((p) => p.id !== waived.id),
      ].sort((a, b) => b.overall - a.overall),
    }));

    // Sinkronkan penghapusan dari skuad klub aktif & kembalikan pemain ke status Free Agent
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = club.startingXI.filter((id) => id !== playerId);
      const nextBench = club.bench.filter((id) => id !== playerId);
      const nextReserve = (club.reserveIds ?? []).filter(
        (id) => id !== playerId
      );
      if (nextXI.length < 11 && nextBench.length > 0) {
        const promoted = nextBench.shift()!;
        nextXI.push(promoted);
      }
      const remainingSquadIds = [...nextXI, ...nextBench];
      const fallbackCaps = pickDefaultClubCaptains(
        remainingSquadIds,
        prev.players
      );
      const nextCaptainId =
        club.captainId && remainingSquadIds.includes(club.captainId)
          ? club.captainId
          : fallbackCaps.captainId;
      const nextViceCaptainId =
        club.viceCaptainId &&
        remainingSquadIds.includes(club.viceCaptainId) &&
        club.viceCaptainId !== nextCaptainId
          ? club.viceCaptainId
          : fallbackCaps.viceCaptainId !== nextCaptainId
            ? fallbackCaps.viceCaptainId
            : undefined;

      const existingSimPlayer = prev.players[playerId];
      const nextPlayers = existingSimPlayer
        ? {
            ...prev.players,
            [playerId]: {
              ...existingSimPlayer,
              currentClubId: 'free_agent',
              weeksAtClub: 0,
              contract: { ...freeAgentEntry.contract },
            },
          }
        : prev.players;

      return {
        ...prev,
        players: nextPlayers,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
            reserveIds: nextReserve,
            captainId: nextCaptainId,
            viceCaptainId: nextViceCaptainId,
            finances: result.updatedFinances,
          },
        },
      };
    });

    notify('success', result.message);
  };

  const handleExerciseRookieTeamOption = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const res = exerciseRookieTeamOption({
      playerId,
      roster: activeCbaState.roster,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
    });
    if (!res.success) {
      notify('error', res.message);
      return;
    }

    const updatedPlayer = res.updatedRoster.find((p) => p.id === playerId);
    updateGamerCba((prev) => ({
      ...prev,
      roster: res.updatedRoster,
    }));

    if (updatedPlayer) {
      setState((prev) => {
        const existingSim = prev.players[playerId];
        if (!existingSim) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [playerId]: {
              ...existingSim,
              contract: { ...updatedPlayer.contract },
            },
          },
        };
      });
    }

    notify('success', res.message);
  };

  const handlePromoteTwoWay = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const res = promoteTwoWayToMainRoster({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      playerId,
    });
    if (!res.allowed || !res.promotedPlayer) {
      notify('error', res.reason ?? 'Gagal mempromosikan pemain Two-Way.');
      return;
    }

    const promoted = res.promotedPlayer;
    const presPromoCheck = evaluatePresidentAction({
      actionType: 'PROMOTE_ACADEMY_U21',
      actionTitle: `Promosi Pemain Akademi (${promoted.name})`,
      playerAge: promoted.age,
      playerOverall: promoted.overall,
    });
    if (!presPromoCheck.approved) {
      return;
    }
    updateGamerCba((prev) => {
      const next = promoteTwoWayToMainRoster({
        roster: prev.roster,
        finances: prev.finances,
        playerId,
      });
      return next.allowed
        ? { ...prev, roster: next.updatedRoster }
        : prev;
    });

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextPlayers = {
        ...prev.players,
        [playerId]: toSimPlayer(promoted, gamerClub.id),
      };
      const alreadyIn =
        club.startingXI.includes(playerId) || club.bench.includes(playerId);
      return {
        ...prev,
        players: nextPlayers,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: alreadyIn ? club.bench : [...club.bench, playerId],
          },
        },
      };
    });

    notify(
      'success',
      `${promoted.name} dipromosikan dari Akademi U-21 ke Skuad Utama (€${promoted.contract.annualSalary.toFixed(2)}M/thn)!${
        presPromoCheck.boardConfidenceDelta > 0
          ? ` ${presPromoCheck.presidentMessage}`
          : ''
      }`
    );
  };

  const handleCallUpTwoWayToMatchday = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const tw = activeCbaState.roster.find(
      (p) => p.id === playerId && p.contract.isTwoWay
    );
    if (!tw) return;
    const check = isTwoWayPlayerMatchdayEligible(tw);
    if (!check.eligible) {
      notify(
        'error',
        check.reason ?? `${tw.name} tidak dapat dipanggil ke daftar 18 pemain laga.`
      );
      return;
    }

    const simPlayer = toSimPlayer(tw, gamerClub.id);
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = club.startingXI.filter((id) => id !== playerId);
      const nextBench = club.bench.filter((id) => id !== playerId);
      const insertAt = Math.min(
        CBA_CONSTANTS.MATCHDAY_BENCH_MAX - 1,
        nextBench.length
      );
      nextBench.splice(insertAt, 0, playerId);
      return {
        ...prev,
        players: {
          ...prev.players,
          [playerId]: simPlayer,
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI.length === club.startingXI.length ? nextXI : club.startingXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `${tw.name} dipanggil ke 7 Pemain Cadangan Hari Laga (Sisa kuota: ${check.remainingCallUps}/12 laga).`
    );
  };

  const handleRecallTwoWayFromMatchday = (playerId: string) => {
    if (!gamerClub) return;
    const playerName =
      state.players[playerId]?.name ??
      activeCbaState?.roster.find((p) => p.id === playerId)?.name ??
      'Pemain Two-Way';

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = [...club.startingXI];
      const nextBench = club.bench.filter((id) => id !== playerId);

      const xiIdx = nextXI.indexOf(playerId);
      if (xiIdx !== -1) {
        const replacementIdx = nextBench.findIndex((id) => {
          const p = prev.players[id];
          return (
            p &&
            !p.contract?.isTwoWay &&
            getPlayerSuspendedRemaining(p) === 0 &&
            getPlayerInjuredRemaining(p) === 0
          );
        });
        if (replacementIdx !== -1) {
          nextXI[xiIdx] = nextBench[replacementIdx];
          nextBench.splice(replacementIdx, 1);
        } else {
          nextXI.splice(xiIdx, 1);
        }
      }

      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `${playerName} dikembalikan ke slot Akademi Two-Way (di luar 18 pemain hari laga).`
    );
  };

  const handleCallUpReserveToAcademy = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const reservePool = gamerClub.reserveAcademyRoster ?? [];
    const target = reservePool.find((r) => r.id === playerId);
    if (!target) return;

    if (target.age > 21) {
      notify(
        'error',
        `${target.name} berusia ${target.age} tahun — slot Akademi U-21 hanya untuk pemain berusia maksimal 21 tahun. Gunakan Promosikan ke Utama.`
      );
      return;
    }

    const activeTwoWayCount = activeCbaState.roster.filter(
      (p) => p.contract.isTwoWay
    ).length;
    if (activeTwoWayCount >= CBA_CONSTANTS.TWO_WAY_MAX) {
      notify(
        'error',
        `Slot Akademi U-21 sudah penuh (${CBA_CONSTANTS.TWO_WAY_MAX}/${CBA_CONSTANTS.TWO_WAY_MAX}). Kembalikan salah satu pemain ke Tim Cadangan terlebih dahulu.`
      );
      return;
    }

    const dynastyEntry: DynastyPlayer = {
      id: target.id,
      name: target.name,
      age: target.age,
      position: target.primaryPosition,
      overall: target.overall,
      potential: target.potential,
      stamina: target.stamina,
      traits: target.traits,
      contract: {
        annualSalary: RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY,
        yearsRemaining: Math.max(1, target.contract.yearsRemaining),
        contractType: 'TWO_WAY',
        yearsWithClub: target.contract.yearsWithClub,
        hasTeamOption: true,
        isTwoWay: true,
        twoWayCallUpsUsed: target.contract.twoWayCallUpsUsed ?? 0,
      },
    };

    const simEntry: Player = {
      ...toSimPlayer(dynastyEntry, gamerClub.id),
      shirtNumber: target.shirtNumber,
      pace: target.attributes.pace,
      shooting: target.attributes.shooting,
      passing: target.attributes.passing,
      dribbling: target.attributes.dribbling,
      defending: target.attributes.defending,
      physical: target.attributes.physical,
      vision: target.attributes.vision,
      heading: target.attributes.heading,
      goalkeeping: target.attributes.goalkeeping,
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: [...prev.roster, dynastyEntry],
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [target.id]: simEntry,
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            reserveAcademyRoster: (club.reserveAcademyRoster ?? []).filter(
              (r) => r.id !== playerId
            ),
          },
        },
      };
    });

    notify(
      'success',
      `${target.name} dipanggil ke slot Akademi U-21 (€0,35M/thn, maks. 12 laga di luar batas gaji).`
    );
  };

  const handlePromoteReserveToMain = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const reservePool = gamerClub.reserveAcademyRoster ?? [];
    const target = reservePool.find((r) => r.id === playerId);
    if (!target) return;

    const offeredSalary = Math.max(
      RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY,
      target.contract.annualSalary
    );
    const check = validateContractSigning({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      offeredSalary,
      isBirdRightsExtension: false,
      isTwoWaySigning: false,
      candidateAge: target.age,
    });
    if (!check.allowed) {
      notify('error', check.reason ?? 'Tidak dapat mempromosikan pemain ke skuad utama.');
      return;
    }

    const presCheck = evaluatePresidentAction({
      actionType: 'PROMOTE_ACADEMY_U21',
      actionTitle: `Promosi ${target.name} dari Tim Cadangan`,
      playerAge: target.age,
      playerOverall: target.overall,
    });
    if (!presCheck.approved) {
      return;
    }

    const promotedDynasty: DynastyPlayer = {
      id: target.id,
      name: target.name,
      age: target.age,
      position: target.primaryPosition,
      overall: target.overall,
      potential: target.potential,
      stamina: target.stamina,
      traits: target.traits,
      contract: {
        annualSalary: offeredSalary,
        yearsRemaining: Math.max(2, target.contract.yearsRemaining),
        contractType: target.age <= 21 ? 'ROOKIE_SCALE' : 'VETERAN_MIN',
        yearsWithClub: target.contract.yearsWithClub,
        hasTeamOption: target.age <= 21,
        isTwoWay: false,
      },
    };

    const simEntry: Player = {
      ...toSimPlayer(promotedDynasty, gamerClub.id),
      shirtNumber: target.shirtNumber,
      pace: target.attributes.pace,
      shooting: target.attributes.shooting,
      passing: target.attributes.passing,
      dribbling: target.attributes.dribbling,
      defending: target.attributes.defending,
      physical: target.attributes.physical,
      vision: target.attributes.vision,
      heading: target.attributes.heading,
      goalkeeping: target.attributes.goalkeeping,
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: [...prev.roster, promotedDynasty],
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const alreadyIn =
        club.startingXI.includes(target.id) || club.bench.includes(target.id);
      return {
        ...prev,
        players: {
          ...prev.players,
          [target.id]: simEntry,
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: alreadyIn ? club.bench : [...club.bench, target.id],
            reserveAcademyRoster: (club.reserveAcademyRoster ?? []).filter(
              (r) => r.id !== playerId
            ),
          },
        },
      };
    });

    notify(
      'success',
      `${target.name} resmi dipromosikan ke Skuad Utama (€${offeredSalary.toFixed(2)}M/thn)!`
    );
  };

  const handleReturnTwoWayToReserve = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const tw = activeCbaState.roster.find(
      (p) => p.id === playerId && p.contract.isTwoWay
    );
    if (!tw) return;
    if (gamerClub.startingXI.includes(playerId)) {
      notify(
        'error',
        `Keluarkan ${tw.name} dari Starting XI terlebih dahulu sebelum mengembalikannya ke Tim Cadangan.`
      );
      return;
    }

    const sim = state.players[playerId];
    const returnedEntity: DynastyPlayerEntity = {
      id: tw.id,
      name: tw.name,
      age: tw.age,
      shirtNumber: sim?.shirtNumber ?? 35,
      primaryPosition: tw.position as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: sim?.pace ?? tw.overall,
        shooting: sim?.shooting ?? tw.overall,
        passing: sim?.passing ?? tw.overall,
        dribbling: sim?.dribbling ?? tw.overall,
        defending: sim?.defending ?? tw.overall,
        physical: sim?.physical ?? tw.overall,
        vision: sim?.vision ?? tw.overall,
        heading: sim?.heading ?? tw.overall,
        goalkeeping:
          sim?.goalkeeping ?? (tw.position === 'GK' ? tw.overall : 16),
      },
      overall: tw.overall,
      potential: tw.potential,
      stamina: sim?.stamina ?? tw.stamina ?? 95,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: sim?.seasonApps ?? 0,
        goals: sim?.seasonGoals ?? 0,
        assists: sim?.seasonAssists ?? 0,
        cleanSheets: sim?.seasonCleanSheets ?? 0,
        averageRating: sim?.seasonAvgRating ?? 6.5,
      },
      contract: { ...tw.contract },
      traits: tw.traits,
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.filter((p) => p.id !== playerId),
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: club.bench.filter((id) => id !== playerId),
            reserveIds: (club.reserveIds ?? []).filter((id) => id !== playerId),
            reserveAcademyRoster: [
              returnedEntity,
              ...(club.reserveAcademyRoster ?? []).filter(
                (r) => r.id !== playerId
              ),
            ],
          },
        },
      };
    });

    notify(
      'success',
      `${tw.name} dikembalikan ke Tim Cadangan & Akademi. Slot Akademi U-21 kembali tersedia.`
    );
  };

  const handleDemoteMainToReserve = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    if (gamerClub.startingXI.includes(playerId)) {
      notify(
        'error',
        'Keluarkan pemain dari Susunan Inti terlebih dahulu sebelum mengirimnya ke Tim Cadangan.'
      );
      return;
    }

    const clubEntities: ClubEntity[] = Object.values(state.clubs).map((c) => {
      const coach =
        state.coaches[c.coachId] ?? Object.values(state.coaches)[0];
      return toClubEntity({
        club: c,
        coach,
        players: state.players,
        seasonYear: state.season,
      });
    });

    const moveResult = movePlayerBetweenFirstAndReserveTeam({
      clubs: clubEntities,
      userClubId: gamerClub.id,
      playerId,
      direction: 'DEMOTE_TO_RESERVES',
    });

    if (!moveResult.ok) {
      notify('error', moveResult.message);
      return;
    }

    const updatedUserEntity = moveResult.updatedClubs.find(
      (c) => c.id === gamerClub.id
    );
    if (!updatedUserEntity) return;

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.filter((p) => p.id !== playerId),
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextState: GameState = {
        ...prev,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: club.bench.filter((id) => id !== playerId),
            reserveIds: (club.reserveIds ?? []).filter((id) => id !== playerId),
            reserveAcademyRoster: updatedUserEntity.reserveAcademyRoster ?? [],
          },
        },
      };
      void persistOfflineCareerSnapshot(nextState);
      return nextState;
    });

    notify('success', moveResult.message);
  };

  const handleChangeReserveDirective = (directive: ReserveTacticalDirective) => {
    if (!gamerClub) return;
    setState((prev) => {
      const baseLeague =
        prev.reserveLeagueState ??
        createInitialReserveLeagueState(
          Object.values(prev.clubs).map((c) =>
            toClubEntity({
              club: c,
              coach:
                prev.coaches[c.coachId] ?? Object.values(prev.coaches)[0],
              players: prev.players,
              seasonYear: prev.season,
            })
          ),
          2025 + Math.max(1, prev.season)
        );
      const updatedLeague = setClubReserveTacticalDirective({
        reserveLeague: baseLeague,
        clubId: gamerClub.id,
        directive,
      });
      const nextState = {
        ...prev,
        reserveLeagueState: updatedLeague,
      };
      void persistOfflineCareerSnapshot(nextState);
      return nextState;
    });
    notify('success', 'Arahan taktik Tim Cadangan & Akademi diperbarui.');
  };

  const ensureDraftOrderSlots = (cba: ClubCbaState): DraftOrderSlot[] => {
    if (cba.draftOrderSlots && cba.draftOrderSlots.length > 0) {
      return cba.draftOrderSlots;
    }
    const standings = computeLeagueStandings(state.clubs, state.fixtures);
    const rankMap = new Map(standings.map((row) => [row.clubId, row.rank]));
    const clubsInput = Object.values(state.clubs).map((c, idx) => {
      const fin =
        c.id === gamerClub?.id
          ? cba.finances
          : ensureExtendedClubFinances(
              c.finances ??
                buildClubProportionalFinances(
                  c,
                  c.initialOvrRank ?? 10,
                  cba.seasonYear
                )
            );
      const roster =
        c.id === gamerClub?.id
          ? cba.roster
          : buildAiClubDynastyPlayers(c, state.players);
      const cap = evaluateClubCapStatus(roster, fin);
      return {
        clubId: c.id,
        clubName: c.name,
        finalRank: rankMap.get(c.id) ?? idx + 1,
        secondApronFrozen:
          Boolean(fin.secondApronPickFrozen) ||
          cap.totalCapPayroll >= CBA_CONSTANTS.SECOND_APRON,
        ownedPicks:
          fin.draftPicks ?? createDefaultDraftPicks(c, cba.seasonYear),
      };
    });
    return buildTwoRoundDraftOrder(clubsInput, cba.seasonYear);
  };

  const handleSimulateDraftUntilUserTurn = () => {
    if (!activeCbaState || !gamerClub) return;
    const slots = ensureDraftOrderSlots(activeCbaState);
    let cursor = activeCbaState.draftCursorIndex ?? 0;
    if (cursor >= slots.length) {
      notify('success', 'Seluruh 40 slot Rookie Draft musim ini telah selesai.');
      return;
    }
    if (slots[cursor]?.clubId === gamerClub.id) {
      notify('success', 'Sekarang sudah giliran klub Anda untuk memilih!');
      return;
    }

    const pool = generateAnnualDraftPool(activeCbaState.seasonYear, 40);
    const draftedSet = new Set(activeCbaState.draftedIds);
    let nextClubs = { ...state.clubs };
    let nextPlayers = { ...state.players };
    const newLogs: DraftPickLogEntry[] = [];

    while (cursor < slots.length && slots[cursor].clubId !== gamerClub.id) {
      const slot = slots[cursor];
      const aiClub = nextClubs[slot.clubId];
      const aiRoster = aiClub
        ? buildAiClubDynastyPlayers(aiClub, nextPlayers)
        : [];
      const aiReserveLegacy: DynastyPlayer[] = (
        aiClub?.reserveAcademyRoster ?? []
      ).map((rp) => ({
        id: rp.id,
        name: rp.name,
        age: rp.age,
        position: rp.primaryPosition,
        overall: rp.overall,
        potential: rp.potential,
        stamina: rp.stamina,
        contract: rp.contract,
        traits: rp.traits,
      }));
      const available = pool.filter((p) => !draftedSet.has(p.id));
      const chosen = selectBestProspectForAIClub(
        [...aiRoster, ...aiReserveLegacy],
        available
      );
      if (chosen) {
        draftedSet.add(chosen.id);
        const applied = applyAiDraftPickToClub({
          clubs: nextClubs,
          players: nextPlayers,
          clubId: slot.clubId,
          prospect: chosen,
        });
        nextClubs = applied.clubs;
        nextPlayers = applied.players;
        newLogs.push({
          pickNumber: slot.pickNumber,
          round: slot.round,
          clubId: slot.clubId,
          clubName: slot.clubName,
          prospectId: chosen.id,
          prospectName: chosen.name,
          position: chosen.position,
          overall: chosen.overall,
          isUser: false,
        });
      }
      cursor += 1;
    }

    updateGamerCba((prev) => ({
      ...prev,
      draftOrderSlots: slots,
      draftCursorIndex: cursor,
      draftedIds: Array.from(draftedSet),
      draftPickLogs: [...(prev.draftPickLogs ?? []), ...newLogs],
    }));

    setState((prev) => ({
      ...prev,
      clubs: nextClubs,
      players: nextPlayers,
    }));

    const nextSlot = slots[cursor];
    if (nextSlot && nextSlot.clubId === gamerClub.id) {
      notify(
        'success',
        `${newLogs.length} giliran AI disimulasikan. Sekarang giliran Anda (Pick #${nextSlot.pickNumber} • R${nextSlot.round})!`
      );
    } else {
      notify(
        'success',
        `Draft selesai (${newLogs.length} pick AI diproses). Sisa prospek Putaran 2 U-21 tersedia untuk Two-Way.`
      );
    }
  };

  const handleDraftProspect = (prospect: DraftProspect) => {
    if (!activeCbaState || !gamerClub) return;
    if (activeCbaState.draftedIds.includes(prospect.id)) {
      notify('error', `${prospect.name} sudah direkrut.`);
      return;
    }
    const currentReserves = gamerClub.reserveAcademyRoster ?? [];
    if (currentReserves.length >= 25) {
      notify('error', 'Tim Cadangan sudah penuh (25/25 pemain).');
      return;
    }
    const slots = ensureDraftOrderSlots(activeCbaState);
    const cursor = activeCbaState.draftCursorIndex ?? 0;
    const currentSlot = slots[cursor];
    const pickIdx = activeCbaState.finances.draftPicks.findIndex(
      (pick) => pick.round === (currentSlot?.round ?? prospect.projectedRound)
    );
    const chosenIdx =
      pickIdx >= 0
        ? pickIdx
        : activeCbaState.finances.draftPicks.length > 0
          ? 0
          : -1;
    if (chosenIdx < 0) {
      notify('error', 'Draft Pick klub musim ini sudah habis.');
      return;
    }

    const { draftedPlayer } = draftProspectToRoster({
      prospect,
      roster: [],
    });
    const rookieReserveContract = createDraftRookieReserveContract(
      prospect.overall,
      draftedPlayer.contract.annualSalary
    );
    const newReserveEntity: DynastyPlayerEntity = {
      id: draftedPlayer.id,
      name: draftedPlayer.name,
      age: draftedPlayer.age,
      clubId: gamerClub.id,
      squadTier: 'RESERVE',
      shirtNumber: 30 + currentReserves.length + 1,
      primaryPosition: prospect.position as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: prospect.position === 'GK' ? 56 : prospect.overall,
        shooting: prospect.position === 'GK' ? 40 : prospect.overall,
        passing: prospect.overall,
        dribbling: prospect.position === 'GK' ? 45 : prospect.overall,
        defending: prospect.position === 'GK' ? 48 : prospect.overall,
        physical: prospect.overall,
        vision: prospect.overall,
        heading: prospect.overall,
        goalkeeping: prospect.position === 'GK' ? prospect.overall : 18,
      },
      overall: prospect.overall,
      potential: prospect.potential,
      stamina: 96,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      reserveStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract: rookieReserveContract,
      traits:
        draftedPlayer.traits ??
        deriveInitialPlayerTraits({
          id: draftedPlayer.id,
          name: draftedPlayer.name,
          age: draftedPlayer.age,
          overall: prospect.overall,
          potential: prospect.potential,
          primaryPosition: prospect.position,
          yearsWithClub: 0,
        }),
    };

    const userPickLog: DraftPickLogEntry | null =
      currentSlot && currentSlot.clubId === gamerClub.id
        ? {
            pickNumber: currentSlot.pickNumber,
            round: currentSlot.round,
            clubId: gamerClub.id,
            clubName: gamerClub.name,
            prospectId: prospect.id,
            prospectName: prospect.name,
            position: prospect.position,
            overall: prospect.overall,
            isUser: true,
          }
        : null;

    updateGamerCba((prev) => ({
      ...prev,
      draftedIds: [...prev.draftedIds, prospect.id],
      draftOrderSlots: slots,
      draftCursorIndex:
        currentSlot && currentSlot.clubId === gamerClub.id
          ? cursor + 1
          : cursor,
      draftPickLogs: userPickLog
        ? [...(prev.draftPickLogs ?? []), userPickLog]
        : prev.draftPickLogs,
      finances: {
        ...prev.finances,
        draftPicks: prev.finances.draftPicks.filter((_, i) => i !== chosenIdx),
      },
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const simDrafted: Player = toSimPlayer(
        { ...draftedPlayer, contract: rookieReserveContract },
        gamerClub.id
      );
      return {
        ...prev,
        players: {
          ...prev.players,
          [draftedPlayer.id]: simDrafted,
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            reserveAcademyRoster: [
              ...(club.reserveAcademyRoster ?? []),
              newReserveEntity,
            ],
          },
        },
      };
    });

    notify(
      'success',
      `${draftedPlayer.name} (${draftedPlayer.position}, OVR ${draftedPlayer.overall}) masuk Tim Cadangan dengan kontrak rookie 2 tahun (€${rookieReserveContract.annualSalary.toFixed(2)}M/thn, Cap-Exempt)!`
    );
  };

  const handleSignProspectTwoWay = (prospect: DraftProspect) => {
    if (!activeCbaState || !gamerClub) return;
    if (activeCbaState.draftedIds.includes(prospect.id)) {
      notify('error', `${prospect.name} sudah direkrut.`);
      return;
    }
    const res = signProspectToTwoWaySlot({
      prospect,
      roster: activeCbaState.roster,
    });
    if (!res.success) {
      notify('error', res.message);
      return;
    }
    updateGamerCba((prev) => ({
      ...prev,
      roster: res.updatedRoster,
      draftedIds: [...prev.draftedIds, prospect.id],
    }));
    notify('success', res.message);
  };

  const handleFireUserCoach = () => {
    if (!gamerClub) return;
    const calWeek = state.calendarState?.currentWeekOfYear ?? state.currentWeek;
    const clubWithLiveFinances: ClubState = activeCbaState
      ? {
          ...gamerClub,
          finances: ensureExtendedClubFinances(activeCbaState.finances),
          atmosphere: ensureClubAtmosphereState(clubAtmosphere),
        }
      : gamerClub;
    const res = fireClubCoach({
      club: clubWithLiveFinances,
      coach: state.coaches[gamerClub.coachId],
      coaches: state.coaches,
      players: state.players,
      calendarWeek: calWeek,
      season: state.season,
      isUserClub: true,
    });
    if (!res.ok) {
      notify('error', res.error ?? 'Tidak dapat memberhentikan pelatih.');
      return;
    }
    const newsItems = buildCoachMarketNewsItems(
      res.events,
      calWeek,
      state.season
    );
    const nextCoachEntity = res.updatedCoaches[res.updatedClub.coachId]
      ? toDynastyCoachEntity(res.updatedCoaches[res.updatedClub.coachId])
      : null;
    const nextOffseasonClubs = state.offseasonDynastyClubs
      ? state.offseasonDynastyClubs.map((ent) =>
          ent.id === gamerClub.id
            ? {
                ...ent,
                coach: nextCoachEntity,
                finances: res.updatedClub.finances
                  ? ensureExtendedClubFinances(res.updatedClub.finances)
                  : ent.finances,
              }
            : ent
        )
      : state.offseasonDynastyClubs;
    const nextState: GameState = {
      ...state,
      clubs: { ...state.clubs, [gamerClub.id]: res.updatedClub },
      coaches: res.updatedCoaches,
      players: res.updatedPlayers,
      offseasonDynastyClubs: nextOffseasonClubs,
      coachMarketHistory: [
        ...res.events,
        ...(state.coachMarketHistory ?? []),
      ].slice(0, MAX_COACH_MARKET_HISTORY),
      coachLastFiredWeekByClubId: {
        ...(state.coachLastFiredWeekByClubId ?? {}),
        [gamerClub.id]: calWeek,
      },
      publishedMediaNews: [
        ...newsItems,
        ...(state.publishedMediaNews ?? []),
      ].slice(0, UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED),
    };
    setState(nextState);
    if (res.updatedClub.finances) {
      updateGamerCba((prev) => ({
        ...prev,
        finances: res.updatedClub.finances!,
      }));
    }
    if (res.updatedClub.atmosphere) {
      setClubAtmosphere(res.updatedClub.atmosphere);
      offlineSaveStorage.save(
        CLUB_ATMOSPHERE_STORAGE_KEY,
        res.updatedClub.atmosphere
      );
    }
    void persistOfflineCareerSnapshot(nextState);
    notify(
      'success',
      `Klub resmi berpisah dengan pelatih lama. Kompensasi €${res.severanceFee.toFixed(1)}M dibayarkan.`
    );
  };

  const handleHireUserCoach = (
    coachId: string,
    contractYears: number,
    allowPoachBuyout = false
  ) => {
    if (!gamerClub) return;
    const candidate = state.coaches[coachId];
    if (!candidate) {
      notify('error', 'Data pelatih tidak ditemukan.');
      return;
    }
    const calWeek = state.calendarState?.currentWeekOfYear ?? state.currentWeek;
    const gamerLeagueRank = Math.max(
      1,
      computeLeagueStandings(state.clubs).findIndex(
        (r) => r.clubId === gamerClub.id
      ) + 1
    );
    const clubWithLiveFinances: ClubState = activeCbaState
      ? {
          ...gamerClub,
          finances: ensureExtendedClubFinances(activeCbaState.finances),
          atmosphere: ensureClubAtmosphereState(clubAtmosphere),
        }
      : gamerClub;
    const res = hireCoachForClub({
      club: clubWithLiveFinances,
      newCoach: candidate,
      coaches: state.coaches,
      clubs: state.clubs,
      players: state.players,
      contractYears,
      calendarWeek: calWeek,
      season: state.season,
      isUserClub: true,
      allowPoachBuyout,
      clubLeagueRank: gamerLeagueRank,
    });
    if (!res.ok) {
      notify('error', res.error ?? 'Gagal merekrut pelatih.');
      return;
    }
    const newsItems = buildCoachMarketNewsItems(
      res.events,
      calWeek,
      state.season
    );
    const updatedClubsMap = res.updatedClubsMap ?? {
      ...state.clubs,
      [gamerClub.id]: res.updatedClub,
    };
    const nextOffseasonClubs = state.offseasonDynastyClubs
      ? state.offseasonDynastyClubs.map((ent) => {
          const updatedC = updatedClubsMap[ent.id];
          if (!updatedC) return ent;
          const cObj = res.updatedCoaches[updatedC.coachId];
          return {
            ...ent,
            coach: cObj ? toDynastyCoachEntity(cObj) : ent.coach,
            finances: updatedC.finances
              ? ensureExtendedClubFinances(updatedC.finances)
              : ent.finances,
          };
        })
      : state.offseasonDynastyClubs;
    const nextState: GameState = {
      ...state,
      clubs: updatedClubsMap,
      coaches: res.updatedCoaches,
      players: res.updatedPlayers,
      offseasonDynastyClubs: nextOffseasonClubs,
      coachMarketHistory: [
        ...res.events,
        ...(state.coachMarketHistory ?? []),
      ].slice(0, MAX_COACH_MARKET_HISTORY),
      publishedMediaNews: [
        ...newsItems,
        ...(state.publishedMediaNews ?? []),
      ].slice(0, UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED),
    };
    setState(nextState);
    if (res.updatedClub.finances) {
      updateGamerCba((prev) => ({
        ...prev,
        finances: res.updatedClub.finances!,
      }));
    }
    if (res.updatedClub.atmosphere) {
      setClubAtmosphere(res.updatedClub.atmosphere);
      offlineSaveStorage.save(
        CLUB_ATMOSPHERE_STORAGE_KEY,
        res.updatedClub.atmosphere
      );
    }
    void persistOfflineCareerSnapshot(nextState);
    notify(
      'success',
      res.buyoutFee > 0
        ? `${candidate.name} resmi ditebus (buyout €${res.buyoutFee.toFixed(1)}M) selama ${contractYears} tahun (total €${res.totalCost.toFixed(1)}M).`
        : `${candidate.name} resmi dikontrak selama ${contractYears} tahun (€${res.totalCost.toFixed(1)}M).`
    );
  };

  const handleToggleListPlayerForSale = (playerId: string) => {
    setState((prev) => {
      const current = prev.listedForSalePlayerIds ?? [];
      const exists = current.includes(playerId);
      const next = exists
        ? current.filter((id) => id !== playerId)
        : [...current, playerId];
      return { ...prev, listedForSalePlayerIds: next };
    });
  };

  const handleBuyPlayerCash = (params: {
    listing: CashMarketListing;
    offeredFeeMillions: number;
    offeredSalaryMillions?: number;
  }): { accepted: boolean; counterOfferMillions?: number; message: string } => {
    if (!activeCbaState || !gamerClub) {
      return { accepted: false, message: 'Data klub belum siap.' };
    }
    const sellerClub = state.clubs[params.listing.sellerClubId];
    if (!sellerClub) {
      return { accepted: false, message: 'Klub penjual tidak ditemukan.' };
    }
    const isOffseasonStage5 =
      state.screen === 'OFFSEASON_DYNASTY_WIZARD' &&
      Boolean(state.offseasonDynastyClubs);
    const offseasonBuyerEntity = isOffseasonStage5
      ? state.offseasonDynastyClubs?.find((c) => c.id === gamerClub.id)
      : undefined;
    const offseasonSellerEntity = isOffseasonStage5
      ? state.offseasonDynastyClubs?.find((c) => c.id === sellerClub.id)
      : undefined;
    const buyerRosterForEval: DynastyPlayer[] = offseasonBuyerEntity
      ? offseasonBuyerEntity.roster.map((rp) => ({
          id: rp.id,
          name: rp.name,
          age: rp.age,
          position: rp.primaryPosition,
          overall: rp.overall,
          potential: rp.potential,
          stamina: rp.stamina,
          contract: rp.contract,
          traits: rp.traits,
        }))
      : activeCbaState.roster;
    const buyerTreasuryForEval =
      offseasonBuyerEntity?.finances?.treasuryCash ??
      activeCbaState.finances.treasuryCash;
    const sellerRosterForEval: DynastyPlayer[] = offseasonSellerEntity
      ? offseasonSellerEntity.roster.map((rp) => ({
          id: rp.id,
          name: rp.name,
          age: rp.age,
          position: rp.primaryPosition,
          overall: rp.overall,
          potential: rp.potential,
          stamina: rp.stamina,
          contract: rp.contract,
          traits: rp.traits,
        }))
      : buildAiClubDynastyPlayers(sellerClub, state.players);

    const buyerLeagueRank = Math.max(
      1,
      computeLeagueStandings(state.clubs).findIndex(
        (r) => r.clubId === gamerClub.id
      ) + 1
    );
    const negotiation = evaluateCashBuyOffer({
      listing: params.listing,
      offeredFeeMillions: params.offeredFeeMillions,
      offeredSalaryMillions: params.offeredSalaryMillions,
      buyerTreasuryCash: buyerTreasuryForEval,
      buyerRosterCount: buyerRosterForEval.length,
      buyerGkCount: buyerRosterForEval.filter((p) => p.position === 'GK').length,
      buyerLeagueRank,
      buyerPopularity: clubAtmosphere.supporterMood,
      sellerPopularity: sellerClub.atmosphere?.supporterMood ?? 65,
      buyerRoster: buyerRosterForEval,
      sellerRosterCount: sellerRosterForEval.length,
      sellerGkCount: sellerRosterForEval.filter((p) => p.position === 'GK').length,
      isTransferWindowOpen:
        activeCalendarInfo.isTransferWindowOpen || isOffseasonStage5,
      activeFfpSanction:
        offseasonBuyerEntity?.finances?.activeFfpSanction ??
        activeCbaState.finances.activeFfpSanction,
      seasonTransferSpendMillions:
        offseasonBuyerEntity?.finances?.seasonTransferSpendMillions ??
        activeCbaState.finances.seasonTransferSpendMillions,
      seasonTransferSalesMillions:
        offseasonBuyerEntity?.finances?.seasonTransferSalesMillions ??
        activeCbaState.finances.seasonTransferSalesMillions,
      seedKey: `${state.season}_${state.currentWeek}_${params.listing.id}_${params.offeredFeeMillions}_${params.offeredSalaryMillions ?? ''}`,
    });

    if (negotiation.decision !== 'ACCEPTED') {
      return {
        accepted: false,
        counterOfferMillions: negotiation.counterOfferMillions,
        message: negotiation.message,
      };
    }

    const fee = Math.round(params.offeredFeeMillions * 100) / 100;
    const boughtPlayer = params.listing.player;
    const agreedSalary =
      negotiation.agreedSalaryMillions ?? params.listing.valuation.annualSalaryEstimate;
    const agreedYears = negotiation.agreedYears ?? 3;

    const newDynPlayer: DynastyPlayer = {
      ...boughtPlayer,
      contract: {
        ...boughtPlayer.contract,
        annualSalary: agreedSalary,
        yearsRemaining: agreedYears,
        isTwoWay: false,
      },
    };

    const nextTreasury = Math.max(
      -150,
      Math.round((buyerTreasuryForEval - fee) * 100) / 100
    );

    const txRecord: CashTransferTransactionRecord = {
      id: `TX_BUY_${Date.now()}_${boughtPlayer.id}`,
      direction: 'BUY',
      playerId: boughtPlayer.id,
      playerName: boughtPlayer.name,
      position: boughtPlayer.position,
      overall: boughtPlayer.overall,
      age: boughtPlayer.age,
      counterpartyClubId: sellerClub.id,
      counterpartyClubName: sellerClub.name,
      feeMillions: fee,
      annualSalaryMillions: agreedSalary,
      contractYears: agreedYears,
      season: state.season,
      week: state.currentWeek,
      summary: `Membeli ${boughtPlayer.name} dari ${sellerClub.name} seharga €${fee.toFixed(2)}M.`,
    };

    setState((prev) => {
      const prevSeller = prev.clubs[sellerClub.id];
      const prevBuyer = prev.clubs[gamerClub.id];
      if (!prevSeller || !prevBuyer) return prev;
      const updatedSeller: ClubState = {
        ...prevSeller,
        startingXI: prevSeller.startingXI.filter((id) => id !== boughtPlayer.id),
        bench: prevSeller.bench.filter((id) => id !== boughtPlayer.id),
        reserveIds: (prevSeller.reserveIds ?? []).filter((id) => id !== boughtPlayer.id),
        finances: ensureExtendedClubFinances({
          ...ensureExtendedClubFinances(prevSeller.finances),
          treasuryCash: Math.round(
            ((prevSeller.finances?.treasuryCash ?? 25) + fee) * 100
          ) / 100,
          seasonTransferSalesMillions: Math.round(
            ((prevSeller.finances?.seasonTransferSalesMillions ?? 0) + fee) * 100
          ) / 100,
        }),
      };
      const updatedBuyer: ClubState = {
        ...prevBuyer,
        reserveIds: [...(prevBuyer.reserveIds ?? []), boughtPlayer.id],
        finances: ensureExtendedClubFinances({
          ...ensureExtendedClubFinances(prevBuyer.finances),
          treasuryCash: nextTreasury,
          seasonTransferSpendMillions: Math.round(
            ((prevBuyer.finances?.seasonTransferSpendMillions ?? 0) + fee) * 100
          ) / 100,
        }),
      };
      const prevP = prev.players[boughtPlayer.id];
      const nextOffseasonClubs = prev.offseasonDynastyClubs
        ? (() => {
            const sellerEnt = prev.offseasonDynastyClubs.find(
              (c) => c.id === sellerClub.id
            );
            const movedFromSeller =
              sellerEnt?.roster.find((r) => r.id === boughtPlayer.id) ??
              sellerEnt?.reserveAcademyRoster?.find(
                (r) => r.id === boughtPlayer.id
              );
            const newEntityForBuyer: DynastyPlayerEntity = movedFromSeller
              ? {
                  ...movedFromSeller,
                  clubId: gamerClub.id,
                  squadTier: 'MAIN',
                  contract: newDynPlayer.contract,
                }
              : {
                  id: boughtPlayer.id,
                  name: boughtPlayer.name,
                  age: boughtPlayer.age,
                  clubId: gamerClub.id,
                  squadTier: 'MAIN',
                  shirtNumber: prevP?.shirtNumber ?? 29,
                  primaryPosition: boughtPlayer.position as TacticalPosition,
                  secondaryPositions: [],
                  attributes: {
                    pace: prevP?.pace ?? boughtPlayer.overall,
                    shooting: prevP?.shooting ?? boughtPlayer.overall,
                    passing: prevP?.passing ?? boughtPlayer.overall,
                    dribbling: prevP?.dribbling ?? boughtPlayer.overall,
                    defending: prevP?.defending ?? boughtPlayer.overall,
                    physical: prevP?.physical ?? boughtPlayer.overall,
                    vision: prevP?.vision ?? boughtPlayer.overall,
                    heading: prevP?.heading ?? boughtPlayer.overall,
                    goalkeeping:
                      prevP?.goalkeeping ??
                      (boughtPlayer.position === 'GK' ? boughtPlayer.overall : 18),
                  },
                  overall: boughtPlayer.overall,
                  potential: boughtPlayer.potential,
                  stamina: boughtPlayer.stamina,
                  injuryMatchesRemaining: 0,
                  yellowCardsAccumulated: 0,
                  suspendedMatchesRemaining: 0,
                  seasonStats: {
                    appearances: 0,
                    goals: 0,
                    assists: 0,
                    cleanSheets: 0,
                    averageRating: 6.5,
                  },
                  contract: newDynPlayer.contract,
                  traits: boughtPlayer.traits,
                };

            return prev.offseasonDynastyClubs.map((ent) => {
              if (ent.id === sellerClub.id) {
                return {
                  ...ent,
                  roster: ent.roster.filter((r) => r.id !== boughtPlayer.id),
                  reserveAcademyRoster: (ent.reserveAcademyRoster ?? []).filter(
                    (r) => r.id !== boughtPlayer.id
                  ),
                  finances: ensureExtendedClubFinances({
                    ...ent.finances,
                    treasuryCash: Math.round(
                      ((ent.finances?.treasuryCash ?? 25) + fee) * 100
                    ) / 100,
                    seasonTransferSalesMillions: Math.round(
                      ((ent.finances?.seasonTransferSalesMillions ?? 0) + fee) * 100
                    ) / 100,
                  }),
                };
              }
              if (ent.id === gamerClub.id) {
                return {
                  ...ent,
                  roster: [...ent.roster, newEntityForBuyer],
                  finances: ensureExtendedClubFinances({
                    ...ent.finances,
                    treasuryCash: nextTreasury,
                    seasonTransferSpendMillions: Math.round(
                      ((ent.finances?.seasonTransferSpendMillions ?? 0) + fee) * 100
                    ) / 100,
                  }),
                };
              }
              return ent;
            });
          })()
        : prev.offseasonDynastyClubs;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [sellerClub.id]: autoSanitizeAiMatchdaySquad({
            club: updatedSeller,
            players: prev.players,
            coaches: prev.coaches,
            formations: prev.formations,
            strategies: prev.strategies,
          }).club,
          [gamerClub.id]: updatedBuyer,
        },
        players: prevP
          ? {
              ...prev.players,
              [boughtPlayer.id]: {
                ...prevP,
                currentClubId: gamerClub.id,
                contract: newDynPlayer.contract,
              },
            }
          : prev.players,
        offseasonDynastyClubs: nextOffseasonClubs,
        cashTransferHistory: [txRecord, ...(prev.cashTransferHistory ?? [])].slice(0, 40),
      };
    });

    updateGamerCba((prev) => ({
      ...prev,
      roster: [...prev.roster, newDynPlayer],
      finances: {
        ...prev.finances,
        treasuryCash: nextTreasury,
        seasonTransferSpendMillions: Math.round(
          ((prev.finances.seasonTransferSpendMillions ?? 0) + fee) * 100
        ) / 100,
      },
    }));

    notify('success', negotiation.message);
    return { accepted: true, message: negotiation.message };
  };

  const executeCashSaleInternal = (params: {
    player: DynastyPlayer;
    buyerClubId: string;
    buyerClubName: string;
    feeMillions: number;
    offerId?: string;
  }): { success: boolean; message: string } => {
    if (!activeCbaState || !gamerClub) {
      return { success: false, message: 'Data klub belum siap.' };
    }
    const isOffseasonStage5 =
      state.screen === 'OFFSEASON_DYNASTY_WIZARD' &&
      Boolean(state.offseasonDynastyClubs);
    if (!activeCalendarInfo.isTransferWindowOpen && !isOffseasonStage5) {
      return {
        success: false,
        message: 'Jendela transfer sedang tertutup. Penjualan hanya dapat dilakukan saat bursa terbuka.',
      };
    }
    const offseasonSellerEntity = isOffseasonStage5
      ? state.offseasonDynastyClubs?.find((c) => c.id === gamerClub.id)
      : undefined;
    const sellerRosterCount = offseasonSellerEntity
      ? offseasonSellerEntity.roster.length
      : activeCbaState.roster.length;
    if (sellerRosterCount <= 18) {
      return {
        success: false,
        message: 'Skuad utama berada pada batas minimum (18 pemain).',
      };
    }
    const fee = Math.round(params.feeMillions * 100) / 100;
    const baseTreasury =
      offseasonSellerEntity?.finances?.treasuryCash ??
      activeCbaState.finances.treasuryCash;
    const nextTreasury = Math.round((baseTreasury + fee) * 100) / 100;
    const sold = params.player;

    const txRecord: CashTransferTransactionRecord = {
      id: `TX_SELL_${Date.now()}_${sold.id}`,
      direction: 'SELL',
      playerId: sold.id,
      playerName: sold.name,
      position: sold.position,
      overall: sold.overall,
      age: sold.age,
      counterpartyClubId: params.buyerClubId,
      counterpartyClubName: params.buyerClubName,
      feeMillions: fee,
      annualSalaryMillions: sold.contract.annualSalary,
      contractYears: sold.contract.yearsRemaining,
      season: state.season,
      week: state.currentWeek,
      summary: `Menjual ${sold.name} ke ${params.buyerClubName} seharga €${fee.toFixed(2)}M.`,
    };

    setState((prev) => {
      const prevSeller = prev.clubs[gamerClub.id];
      const prevBuyer = prev.clubs[params.buyerClubId];
      if (!prevSeller) return prev;
      const updatedSeller: ClubState = {
        ...prevSeller,
        startingXI: prevSeller.startingXI.filter((id) => id !== sold.id),
        bench: prevSeller.bench.filter((id) => id !== sold.id),
        reserveIds: (prevSeller.reserveIds ?? []).filter((id) => id !== sold.id),
        finances: ensureExtendedClubFinances({
          ...ensureExtendedClubFinances(prevSeller.finances),
          treasuryCash: nextTreasury,
          seasonTransferSalesMillions: Math.round(
            ((prevSeller.finances?.seasonTransferSalesMillions ?? 0) + fee) * 100
          ) / 100,
        }),
      };
      const nextClubs: Record<string, ClubState> = {
        ...prev.clubs,
        [gamerClub.id]: updatedSeller,
      };
      if (prevBuyer) {
        const buyerTreasury = Math.max(
          0,
          Math.round(((prevBuyer.finances?.treasuryCash ?? 25) - fee) * 100) / 100
        );
        nextClubs[params.buyerClubId] = autoSanitizeAiMatchdaySquad({
          club: {
            ...prevBuyer,
            reserveIds: [...(prevBuyer.reserveIds ?? []), sold.id],
            finances: ensureExtendedClubFinances({
              ...ensureExtendedClubFinances(prevBuyer.finances),
              treasuryCash: buyerTreasury,
              seasonTransferSpendMillions: Math.round(
                ((prevBuyer.finances?.seasonTransferSpendMillions ?? 0) + fee) * 100
              ) / 100,
            }),
          },
          players: prev.players,
          coaches: prev.coaches,
          formations: prev.formations,
          strategies: prev.strategies,
        }).club;
      }
      const prevP = prev.players[sold.id];
      const nextOffseasonClubs = prev.offseasonDynastyClubs
        ? (() => {
            const sellerEnt = prev.offseasonDynastyClubs.find(
              (c) => c.id === gamerClub.id
            );
            const movedEntity = sellerEnt?.roster.find((r) => r.id === sold.id);
            return prev.offseasonDynastyClubs.map((ent) => {
              if (ent.id === gamerClub.id) {
                return {
                  ...ent,
                  roster: ent.roster.filter((r) => r.id !== sold.id),
                  finances: ensureExtendedClubFinances({
                    ...ent.finances,
                    treasuryCash: nextTreasury,
                    seasonTransferSalesMillions: Math.round(
                      ((ent.finances?.seasonTransferSalesMillions ?? 0) + fee) * 100
                    ) / 100,
                  }),
                };
              }
              if (ent.id === params.buyerClubId && movedEntity) {
                return {
                  ...ent,
                  roster: [
                    ...ent.roster,
                    { ...movedEntity, clubId: params.buyerClubId },
                  ],
                  finances: ensureExtendedClubFinances({
                    ...ent.finances,
                    treasuryCash: Math.max(
                      0,
                      Math.round(((ent.finances?.treasuryCash ?? 25) - fee) * 100) /
                        100
                    ),
                    seasonTransferSpendMillions: Math.round(
                      ((ent.finances?.seasonTransferSpendMillions ?? 0) + fee) * 100
                    ) / 100,
                  }),
                };
              }
              return ent;
            });
          })()
        : prev.offseasonDynastyClubs;
      return {
        ...prev,
        clubs: nextClubs,
        players: prevP
          ? {
              ...prev.players,
              [sold.id]: { ...prevP, clubId: params.buyerClubId },
            }
          : prev.players,
        offseasonDynastyClubs: nextOffseasonClubs,
        listedForSalePlayerIds: (prev.listedForSalePlayerIds ?? []).filter(
          (id) => id !== sold.id
        ),
        activeCashOffers: (prev.activeCashOffers ?? []).map((o) =>
          o.id === params.offerId || o.playerId === sold.id
            ? { ...o, status: o.id === params.offerId ? 'ACCEPTED' : 'REJECTED' }
            : o
        ),
        cashTransferHistory: [txRecord, ...(prev.cashTransferHistory ?? [])].slice(0, 40),
      };
    });

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.filter((p) => p.id !== sold.id),
      finances: {
        ...prev.finances,
        treasuryCash: nextTreasury,
        seasonTransferSalesMillions: Math.round(
          ((prev.finances.seasonTransferSalesMillions ?? 0) + fee) * 100
        ) / 100,
      },
    }));

    const msg = `${sold.name} resmi dilepas ke ${params.buyerClubName} senilai €${fee.toFixed(2)}M.`;
    notify('success', msg);
    return { success: true, message: msg };
  };

  const handleQuickSellPlayer = (params: {
    player: DynastyPlayer;
    feeMillions: number;
  }): { success: boolean; message: string } => {
    const aiClubs = Object.values(state.clubs).filter((c) => c.id !== gamerClub?.id);
    const buyer = aiClubs[0];
    if (!buyer) {
      return { success: false, message: 'Tidak ada klub pembeli tersedia.' };
    }
    return executeCashSaleInternal({
      player: params.player,
      buyerClubId: buyer.id,
      buyerClubName: buyer.name,
      feeMillions: params.feeMillions,
    });
  };

  const handleRespondIncomingCashOffer = (
    offerId: string,
    accept: boolean
  ): { success: boolean; message: string } => {
    const offer = (state.activeCashOffers ?? []).find((o) => o.id === offerId);
    if (!offer || !activeCbaState) {
      return { success: false, message: 'Tawaran sudah tidak aktif.' };
    }
    if (!accept) {
      setState((prev) => ({
        ...prev,
        activeCashOffers: (prev.activeCashOffers ?? []).map((o) =>
          o.id === offerId ? { ...o, status: 'REJECTED' } : o
        ),
      }));
      return {
        success: true,
        message: `Tawaran ${offer.buyerClubName} untuk ${offer.playerName} telah ditolak.`,
      };
    }
    const targetPlayer = activeCbaState.roster.find((p) => p.id === offer.playerId);
    if (!targetPlayer) {
      return { success: false, message: 'Pemain tidak lagi berada di skuad utama.' };
    }
    return executeCashSaleInternal({
      player: targetPlayer,
      buyerClubId: offer.buyerClubId,
      buyerClubName: offer.buyerClubName,
      feeMillions: offer.offerAmountMillions,
      offerId,
    });
  };

  const handleSignFreeAgent = (
    fa: DynastyPlayer,
    offeredSalary: number,
    years: number,
    asTwoWay = false
  ) => {
    if (!activeCbaState || !gamerClub) return;
    const softLockStatus = evaluateFinancialSoftLockStatus(
      activeCbaState.finances.treasuryCash
    );
    if (
      softLockStatus.isTransferEmbargoActive &&
      !asTwoWay &&
      offeredSalary > softLockStatus.maxAllowedFaSalaryMillions
    ) {
      notify(
        'error',
        softLockStatus.embargoReason ||
          'Embargo Kas Aktif: hanya Free Agent ≤ €1,00M/thn yang diizinkan saat kas negatif.'
      );
      return;
    }
    const validation = validateContractSigning({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      offeredSalary,
      isBirdRightsExtension: false,
      isTwoWaySigning: asTwoWay,
      candidateAge: fa.age,
    });
    if (!validation.allowed || !validation.methodUsed) {
      notify('error', validation.reason || 'Perekrutan Free Agent ditolak CBA.');
      return;
    }

    if (!asTwoWay) {
      const capBefore = evaluateClubCapStatus(
        activeCbaState.roster,
        activeCbaState.finances
      );
      const projectedPayrollAfter =
        Math.round((capBefore.totalCapPayroll + offeredSalary) * 100) / 100;
      const presCheck = evaluatePresidentAction({
        actionType:
          projectedPayrollAfter > CBA_CONSTANTS.LUXURY_TAX_LINE
            ? 'EXCEED_LUXURY_TAX'
            : fa.age >= 31 && offeredSalary >= 5.0
              ? 'SIGN_VETERAN_EXPENSIVE'
              : 'SIGN_STAR_PLAYER',
        actionTitle: `Perekrutan ${fa.name}`,
        playerAge: fa.age,
        playerOverall: fa.overall,
        projectedPayrollAfter,
      });
      if (!presCheck.approved) {
        return;
      }

      const solvencyCheck = checkFinancialSolvencyAndApron({
        roster: activeCbaState.roster,
        finances: activeCbaState.finances,
        additionalAnnualSalary: offeredSalary,
      });
      if (!solvencyCheck.allowed) {
        notify(
          'error',
          solvencyCheck.warning ||
            'Kas klub terlalu tipis untuk menanggung Pajak Kemewahan Gaji.'
        );
        return;
      }
    }

    const signed: DynastyPlayer = {
      ...fa,
      contract: {
        annualSalary: asTwoWay ? CBA_CONSTANTS.TWO_WAY_SALARY : offeredSalary,
        yearsRemaining: years,
        contractType: validation.methodUsed,
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: asTwoWay,
        twoWayCallUpsUsed: 0,
      },
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: [...prev.roster, signed],
      freeAgentPool: prev.freeAgentPool.filter((p) => p.id !== fa.id),
      finances: {
        ...prev.finances,
        mleRemaining:
          validation.methodUsed === 'MID_LEVEL_EXCEPTION'
            ? Math.max(
                0,
                Math.round(
                  (prev.finances.mleRemaining - offeredSalary) * 100
                ) / 100
              )
            : prev.finances.mleRemaining,
        isHardCappedAtFirstApron: Boolean(
          prev.finances.isHardCappedAtFirstApron ||
            validation.triggersFirstApronHardCap
        ),
      },
    }));

    if (!asTwoWay) {
      setState((prev) => {
        const club = prev.clubs[gamerClub.id];
        if (!club) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [signed.id]: toSimPlayer(signed, gamerClub.id),
          },
          clubs: {
            ...prev.clubs,
            [gamerClub.id]: {
              ...club,
              bench: [...club.bench, signed.id],
            },
          },
        };
      });
    }

    notify(
      'success',
      `${signed.name} resmi bergabung (${validation.methodUsed.replace(/_/g, ' ')}, €${signed.contract.annualSalary.toFixed(2)}M/thn)!`
    );
  };

  const handleOfferFreeAgent = (
    fa: FreeAgentListing,
    offeredSalary: number,
    offeredYears: number,
    useMLE: boolean
  ): { accepted: boolean; feedback: string } => {
    if (!activeCbaState || !gamerClub) {
      return { accepted: false, feedback: 'Data CBA klub belum siap.' };
    }
    const mainRosterCountNow = activeCbaState.roster.filter(
      (p) => !p.contract.isTwoWay
    ).length;
    if (
      state.screen === 'DASHBOARD' &&
      !activeCalendarInfo.isTransferWindowOpen &&
      mainRosterCountNow >= CBA_CONSTANTS.ROSTER_MIN
    ) {
      const msg = `Bursa transfer sedang tutup. ${getNextTransferWindowDescription(activeCalendarState.currentWeekOfYear)}`;
      notify('error', msg);
      return { accepted: false, feedback: msg };
    }
    const capBeforeOffer = evaluateClubCapStatus(
      activeCbaState.roster,
      activeCbaState.finances
    );
    const projectedOfferPayroll =
      Math.round((capBeforeOffer.totalCapPayroll + offeredSalary) * 100) / 100;
    const presOfferCheck = evaluatePresidentAction({
      actionType:
        projectedOfferPayroll > CBA_CONSTANTS.LUXURY_TAX_LINE
          ? 'EXCEED_LUXURY_TAX'
          : fa.age >= 31 && offeredSalary >= 5.0
            ? 'SIGN_VETERAN_EXPENSIVE'
            : 'SIGN_STAR_PLAYER',
      actionTitle: `Tawaran Kontrak ${fa.name}`,
      playerAge: fa.age,
      playerOverall: fa.overall,
      projectedPayrollAfter: projectedOfferPayroll,
    });
    if (!presOfferCheck.approved) {
      return { accepted: false, feedback: presOfferCheck.presidentMessage };
    }

    const result = signFreeAgentPlayer({
      freeAgent: fa,
      roster: activeCbaState.roster,
      finances: ensureExtendedClubFinances(activeCbaState.finances),
      squadMorale: clubAtmosphere.squadMorale,
      offeredSalary,
      offeredYears,
      useMLE,
    });
    if (!result.accepted) {
      notify('error', result.feedback);
      return { accepted: false, feedback: result.feedback };
    }

    const signed = result.updatedRoster[result.updatedRoster.length - 1];
    updateGamerCba((prev) => ({
      ...prev,
      roster: result.updatedRoster,
      finances: result.updatedFinances,
      freeAgentPool: prev.freeAgentPool.filter((p) => p.id !== fa.id),
    }));

    if (signed) {
      setState((prev) => {
        const club = prev.clubs[gamerClub.id];
        if (!club) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [signed.id]: toSimPlayer(signed, gamerClub.id),
          },
          clubs: {
            ...prev.clubs,
            [gamerClub.id]: {
              ...club,
              finances: result.updatedFinances,
              bench: [...club.bench, signed.id],
            },
          },
        };
      });
    }

    notify('success', result.feedback);
    return { accepted: true, feedback: result.feedback };
  };

  const handleAdvanceFreeAgencyWave = () => {
    if (!activeCbaState || !gamerClub) return;
    const currentWave: 1 | 2 | 3 = activeCbaState.openFaWave ?? 1;
    const normalizedPool: FreeAgentListing[] = activeCbaState.freeAgentPool.map(
      (p) => {
        const existing = p as Partial<FreeAgentListing>;
        return {
          ...p,
          askingSalary:
            typeof existing.askingSalary === 'number' &&
            existing.askingSalary > 0
              ? existing.askingSalary
              : estimateFairMarketSalary({
                  overall: p.overall,
                  age: p.age,
                  yearsWithClub: 0,
                }),
          preferredYears:
            existing.preferredYears ??
            (p.age <= 27 ? 3 : p.age <= 31 ? 2 : 1),
          waveTier:
            existing.waveTier ??
            (p.overall >= 78 ? 1 : p.overall >= 70 ? 2 : 3),
        };
      }
    );

    const aiRes = simulateAiFreeAgencyWave({
      clubs: state.clubs,
      players: state.players,
      gamerClubId: gamerClub.id,
      freeAgentPool: normalizedPool,
      wave: currentWave,
      seasonYear: activeCbaState.seasonYear,
    });

    const nextWave: 1 | 2 | 3 =
      currentWave < 3 ? ((currentWave + 1) as 1 | 2 | 3) : 3;

    updateGamerCba((prev) => ({
      ...prev,
      freeAgentPool: aiRes.remainingFreeAgents,
      openFaWave: nextWave,
      lastAiFaLogs: aiRes.logs,
    }));

    setState((prev) => ({
      ...prev,
      clubs: aiRes.updatedClubs,
      players: aiRes.updatedPlayers,
    }));

    notify(
      'success',
      currentWave < 3
        ? `Gelombang ${currentWave} selesai (${aiRes.logs.length} perekrutan AI). Memasuki Gelombang ${nextWave}!`
        : `Simulasi pasar AI selesai (${aiRes.logs.length} perekrutan baru).`
    );
  };

  const handleExecuteCbaTrade = (params: {
    partnerClubId: string;
    outgoingPlayers: DynastyPlayer[];
    incomingPlayers: DynastyPlayer[];
    outgoingPickIds: string[];
    incomingPickIds?: string[];
  }): { accepted: boolean; reason: string } => {
    if (!activeCbaState || !gamerClub) {
      return { accepted: false, reason: 'Data klub belum siap.' };
    }
    if (
      state.screen === 'DASHBOARD' &&
      !activeCalendarInfo.isTransferWindowOpen
    ) {
      const msg = `Bursa transfer sedang tutup. ${getNextTransferWindowDescription(activeCalendarState.currentWeekOfYear)}`;
      notify('error', msg);
      return { accepted: false, reason: msg };
    }
    if (activeCbaState.finances.activeFfpSanction === 'TRANSFER_EMBARGO') {
      const msg =
        'Embargo Transfer FFP Aktif (1 Musim): Pertukaran pemain antar-klub dibekukan. Hanya Free Agent, Rookie Draft, & promosi Reserve/Youth yang diperbolehkan.';
      notify('error', msg);
      return { accepted: false, reason: msg };
    }
    const partnerStateClub = state.clubs[params.partnerClubId];
    if (!partnerStateClub) {
      return { accepted: false, reason: 'Klub partner tidak ditemukan.' };
    }
    for (const outPlayer of params.outgoingPlayers) {
      const simOut = state.players[outPlayer.id];
      const inj =
        simOut?.injuredMatchesRemaining ??
        simOut?.injuryMatchesRemaining ??
        simOut?.injuryWeeks ??
        0;
      const susp =
        simOut?.suspendedMatchesRemaining ?? simOut?.suspendedWeeks ?? 0;
      const baseOvr = outPlayer.overall;
      const valuation = calculateAdjustedPlayerValuation({
        id: outPlayer.id,
        name: outPlayer.name,
        age: outPlayer.age,
        shirtNumber: simOut?.shirtNumber ?? 0,
        overall: baseOvr,
        potential: outPlayer.potential,
        primaryPosition: (simOut?.primaryPos ?? outPlayer.position) as TacticalPosition,
        secondaryPositions: (simOut?.secondaryPositions ?? []) as TacticalPosition[],
        attributes: {
          pace: simOut?.pace ?? baseOvr,
          shooting: simOut?.shooting ?? baseOvr,
          passing: simOut?.passing ?? baseOvr,
          dribbling: simOut?.dribbling ?? baseOvr,
          defending: simOut?.defending ?? baseOvr,
          physical: simOut?.physical ?? baseOvr,
          vision: simOut?.vision ?? baseOvr,
          heading: simOut?.heading ?? baseOvr,
          goalkeeping: simOut?.goalkeeping ?? 20,
        },
        stamina: simOut?.stamina ?? outPlayer.stamina,
        marketValue:
          simOut?.marketValue ??
          Math.max(0.5, outPlayer.contract.annualSalary * 3.5),
        injuryMatchesRemaining: inj,
        suspendedMatchesRemaining: susp,
        suspensionMatchesRemaining: susp,
        yellowCardsAccumulated:
          simOut?.yellowCardsAccumulated ?? simOut?.yellowCards ?? 0,
        yellowCardsSeason:
          simOut?.seasonYellowCards ?? simOut?.yellowCards ?? 0,
        redCardsSeason: simOut?.seasonRedCards ?? 0,
        seasonStats: {
          appearances: simOut?.seasonApps ?? 0,
          goals: simOut?.seasonGoals ?? 0,
          assists: simOut?.seasonAssists ?? 0,
          cleanSheets: simOut?.seasonCleanSheets ?? 0,
          averageRating: simOut?.seasonAvgRating ?? 6.5,
        },
        traits: outPlayer.traits,
        contract: outPlayer.contract,
      });
      if (valuation.transferBlockedReason) {
        const msg = `${outPlayer.name}: ${valuation.transferBlockedReason}`;
        notify('error', msg);
        return { accepted: false, reason: msg };
      }
    }

    const userFinances = ensureExtendedClubFinances(activeCbaState.finances);
    const partnerFinances = ensureExtendedClubFinances(
      partnerStateClub.finances ??
        buildClubProportionalFinances(
          partnerStateClub,
          partnerStateClub.initialOvrRank ?? 10,
          activeCbaState.seasonYear
        )
    );
    const partnerPicks =
      partnerFinances.draftPicks.length > 0
        ? partnerFinances.draftPicks
        : createDefaultDraftPicks(partnerStateClub, activeCbaState.seasonYear);

    const userTradeEntity: ClubTradeEntity = {
      id: gamerClub.id,
      name: gamerClub.name,
      marketTier: gamerClub.marketTier ?? 'MID_TABLE',
      roster: activeCbaState.roster,
      finances: userFinances,
    };
    const partnerTradeEntity: ClubTradeEntity = {
      id: partnerStateClub.id,
      name: partnerStateClub.name,
      marketTier: partnerStateClub.marketTier ?? 'MID_TABLE',
      roster: buildAiClubDynastyPlayers(partnerStateClub, state.players),
      finances: {
        ...partnerFinances,
        draftPicks: partnerPicks,
      },
    };

    const userOutgoingPicks = userFinances.draftPicks.filter((pk) =>
      params.outgoingPickIds.includes(pk.id)
    );
    const partnerOutgoingPicks = partnerPicks.filter((pk) =>
      (params.incomingPickIds ?? []).includes(pk.id)
    );

    const capBeforeTrade = evaluateClubCapStatus(
      activeCbaState.roster,
      userFinances
    );
    const outSalarySum = params.outgoingPlayers.reduce(
      (s, p) => s + (p.contract.isTwoWay ? 0 : p.contract.annualSalary),
      0
    );
    const inSalarySum = params.incomingPlayers.reduce(
      (s, p) => s + (p.contract.isTwoWay ? 0 : p.contract.annualSalary),
      0
    );
    const projectedTradePayroll =
      Math.round((capBeforeTrade.totalCapPayroll - outSalarySum + inSalarySum) * 100) / 100;
    const keyOutgoing = [...params.outgoingPlayers].sort(
      (a, b) => b.overall - a.overall
    )[0];
    if (keyOutgoing && keyOutgoing.overall >= 82) {
      const presOutCheck = evaluatePresidentAction({
        actionType: 'SELL_KEY_PLAYER',
        actionTitle: `Pertukaran Pemain Kunci (${keyOutgoing.name})`,
        playerAge: keyOutgoing.age,
        playerOverall: keyOutgoing.overall,
        projectedPayrollAfter: projectedTradePayroll,
      });
      if (!presOutCheck.approved) {
        return { accepted: false, reason: presOutCheck.presidentMessage };
      }
    }
    const keyIncoming = [...params.incomingPlayers].sort(
      (a, b) => b.overall - a.overall
    )[0];
    if (
      keyIncoming &&
      (projectedTradePayroll > CBA_CONSTANTS.LUXURY_TAX_LINE ||
        keyIncoming.overall >= 84 ||
        (keyIncoming.age >= 31 && keyIncoming.contract.annualSalary >= 5.0))
    ) {
      const presInCheck = evaluatePresidentAction({
        actionType:
          projectedTradePayroll > CBA_CONSTANTS.LUXURY_TAX_LINE
            ? 'EXCEED_LUXURY_TAX'
            : keyIncoming.age >= 31 && keyIncoming.contract.annualSalary >= 5.0
              ? 'SIGN_VETERAN_EXPENSIVE'
              : 'SIGN_STAR_PLAYER',
        actionTitle: `Pertukaran Masuk (${keyIncoming.name})`,
        playerAge: keyIncoming.age,
        playerOverall: keyIncoming.overall,
        projectedPayrollAfter: projectedTradePayroll,
      });
      if (!presInCheck.approved) {
        return { accepted: false, reason: presInCheck.presidentMessage };
      }
    }

    const outcome = proposeAndExecuteTrade({
      userClub: userTradeEntity,
      partnerClub: partnerTradeEntity,
      userOutgoingPlayers: params.outgoingPlayers,
      userOutgoingPicks,
      partnerOutgoingPlayers: params.incomingPlayers,
      partnerOutgoingPicks,
      currentWeek: state.currentWeek,
      isOffseason:
        state.screen === 'OFFSEASON' ||
        state.screen === 'OFFSEASON_DYNASTY_WIZARD',
    });

    if (
      !outcome.accepted ||
      !outcome.updatedUserClub ||
      !outcome.updatedPartnerClub
    ) {
      notify('error', outcome.reason);
      return { accepted: false, reason: outcome.reason };
    }

    const updatedUserClub = outcome.updatedUserClub;
    const updatedPartnerClub = outcome.updatedPartnerClub;
    const outIds = new Set(params.outgoingPlayers.map((p) => p.id));
    const inIds = new Set(params.incomingPlayers.map((p) => p.id));

    updateGamerCba((prev) => ({
      ...prev,
      roster: updatedUserClub.roster,
      finances: updatedUserClub.finances,
    }));

    setState((prev) => {
      const gClub = prev.clubs[gamerClub.id];
      const pClub = prev.clubs[params.partnerClubId];
      if (!gClub || !pClub) return prev;
      const nextPlayers = { ...prev.players };
      for (const id of outIds) {
        const existing = nextPlayers[id];
        if (existing) {
          nextPlayers[id] = {
            ...existing,
            currentClubId: params.partnerClubId,
            weeksAtClub: 0,
            contract: existing.contract
              ? { ...existing.contract, yearsWithClub: 0 }
              : undefined,
          };
        }
      }
      for (const id of inIds) {
        const existing = nextPlayers[id];
        if (existing) {
          nextPlayers[id] = {
            ...existing,
            currentClubId: gamerClub.id,
            weeksAtClub: 0,
            contract: existing.contract
              ? { ...existing.contract, yearsWithClub: 0 }
              : undefined,
          };
        }
      }

      const gAll = [
        ...gClub.startingXI.filter((id) => !outIds.has(id)),
        ...gClub.bench.filter((id) => !outIds.has(id)),
        ...Array.from(inIds),
      ];
      const pAll = [
        ...pClub.startingXI.filter((id) => !inIds.has(id)),
        ...pClub.bench.filter((id) => !inIds.has(id)),
        ...Array.from(outIds),
      ];

      return {
        ...prev,
        players: nextPlayers,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...gClub,
            startingXI: gAll.slice(0, 11),
            bench: gAll.slice(11),
            finances: updatedUserClub.finances,
          },
          [params.partnerClubId]: {
            ...pClub,
            startingXI: pAll.slice(0, 11),
            bench: pAll.slice(11),
            finances: updatedPartnerClub.finances,
          },
        },
      };
    });

    notify(
      'success',
      `Trade selesai bersama ${partnerStateClub.name}! (${outcome.userPackageScore} vs ${outcome.partnerPackageScore} pts)`
    );
    return { accepted: true, reason: outcome.reason };
  };

  const handleResolveTeamOption = (playerId: string, exercise: boolean) => {
    if (!activeCbaState) return;
    const target = activeCbaState.pendingTeamOptions.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    updateGamerCba((prev) => ({
      ...prev,
      pendingTeamOptions: prev.pendingTeamOptions.filter(
        (p) => p.id !== playerId
      ),
      roster: exercise
        ? [
            ...prev.roster,
            {
              ...target,
              contract: {
                ...target.contract,
                yearsRemaining: 1,
                hasTeamOption: false,
              },
            },
          ]
        : prev.roster,
    }));
    notify(
      'success',
      exercise
        ? `Opsi tim ${target.name} diaktifkan (+1 musim).`
        : `Opsi tim ${target.name} dilepas.`
    );
  };

  const handleResignExpiredFa = (playerId: string) => {
    if (!activeCbaState) return;
    const target = activeCbaState.pendingFreeAgents.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    const fair = estimateFairMarketSalary({
      overall: target.overall,
      age: target.age,
      yearsWithClub: target.contract.yearsWithClub,
    });
    const isBird = target.contract.yearsWithClub >= 2;
    const check = validateContractSigning({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      offeredSalary: fair,
      isBirdRightsExtension: isBird,
    });
    if (!check.allowed) {
      notify('error', check.reason || 'Kontrak baru ditolak CBA.');
      return;
    }
    updateGamerCba((prev) => ({
      ...prev,
      pendingFreeAgents: prev.pendingFreeAgents.filter(
        (p) => p.id !== playerId
      ),
      roster: [
        ...prev.roster,
        {
          ...target,
          contract: {
            ...target.contract,
            annualSalary: fair,
            yearsRemaining: 2,
            contractType: check.methodUsed || 'STANDARD',
            hasTeamOption: false,
          },
        },
      ],
    }));
    notify(
      'success',
      `${target.name} memperpanjang kontrak 2 musim (€${fair.toFixed(2)}M/thn${isBird ? ', Hak Loyalitas Klub' : ''}).`
    );
  };

  const handleDismissExpiredFa = (playerId: string) => {
    updateGamerCba((prev) => ({
      ...prev,
      pendingFreeAgents: prev.pendingFreeAgents.filter(
        (p) => p.id !== playerId
      ),
    }));
  };

  const handleResetCbaFromSquad = () => {
    if (!gamerClub) return;
    const fresh = seedClubCbaState(gamerClub, state.players, state.season);
    setCbaStore((prev) => {
      const next = { ...prev, [gamerClub.id]: fresh };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, next);
      return next;
    });
    notify('success', 'Kontrak & Salary Cap disinkronkan ulang dari skuad.');
  };

  // ============================================================================
  // SCREEN 4: OFFSEASON HANDLERS (SIKLUS CBA AKHIR PEKAN 38)
  // ============================================================================

  const handleEnterOffseason = () => {
    if (gamerClub && launchOffseasonDynastyWizard(state, gamerClub.id)) {
      return;
    }

    const prep = prepareOffseasonTransition(
      state.season,
      state.players,
      state.clubs,
      state.coaches,
      state.leagueHistory,
      state.fixtures,
      activeCbaState
        ? {
            roster: activeCbaState.roster,
            finances: activeCbaState.finances,
          }
        : undefined
    );

    if (gamerClub && activeCbaState) {
      const cbaResult = advanceRosterToNewSeason({
        roster: activeCbaState.roster,
        finances: activeCbaState.finances,
        seasonPrizeAndTicketRevenue: prep.seasonRevenueEstimate,
      });
      const nextYear = prep.newSeasonNumber;
      const freezeNewRound1 = Boolean(cbaResult.nextFinances.secondApronPickFrozen);
      const nextSeasonPicks = createDefaultDraftPicks(gamerClub, nextYear).map(
        (pk) =>
          freezeNewRound1 && pk.round === 1
            ? { ...pk, frozenToEndOfRound: true }
            : pk
      );
      const nextFinancesForClub = {
        ...cbaResult.nextFinances,
        draftPicks: nextSeasonPicks,
        secondApronPickFrozen: false,
      };
      const gamerSettlement = prep.leagueTaxSettlements?.[gamerClub.id];
      const settlementNote = gamerSettlement
        ? `Pool Pajak Liga: Hak Siar TV €${gamerSettlement.tvPrize.toFixed(2)}M + Rebate Non-Taxpayer €${gamerSettlement.taxRebateReceived.toFixed(2)}M - Pajak Mewah €${gamerSettlement.taxPaid.toFixed(2)}M.`
        : null;
      const nextCbaState: ClubCbaState = {
        clubId: gamerClub.id,
        seasonYear: nextYear,
        roster: cbaResult.nextRoster,
        finances: nextFinancesForClub,
        freeAgentPool: buildOpenFreeAgentPool(
          cbaResult.expiredFreeAgents,
          nextYear
        ),
        draftedIds: [],
        pendingFreeAgents: cbaResult.expiredFreeAgents,
        pendingTeamOptions: cbaResult.teamOptionDecisions,
        openFaWave: 1,
        draftOrderSlots: undefined,
        draftCursorIndex: 0,
        draftPickLogs: [],
        lastAiFaLogs: [],
        lastSeasonLog: [
          `Finis peringkat #${prep.gamerFinalRank} • Transisi ke Musim #${nextYear}.`,
          ...(settlementNote ? [settlementNote] : []),
          ...cbaResult.summaryLog,
          `${cbaResult.expiredFreeAgents.length} kontrak habis, ${cbaResult.teamOptionDecisions.length} Team Option menunggu keputusan.`,
        ],
      };
      if (prep.updatedClubs[gamerClub.id]) {
        prep.updatedClubs[gamerClub.id] = {
          ...prep.updatedClubs[gamerClub.id],
          finances: nextFinancesForClub,
        };
      }
      setCbaStore((prev) => {
        const next = { ...prev, [gamerClub.id]: nextCbaState };
        offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, next);
        return next;
      });
    }

    const offseasonAwardsDisplay: EnrichedSeasonAwards = {
      goldenBoot: { ...prep.awards.goldenBoot },
      playmaker: { ...prep.awards.playmaker },
      goldenGlove: { ...prep.awards.goldenGlove },
      ballonDor: { ...prep.awards.ballonDor },
      defenderOfSeason: { ...prep.awards.defenderOfSeason },
      midfielderOfSeason: { ...prep.awards.midfielderOfSeason },
      youngPlayerOfSeason: { ...prep.awards.youngPlayerOfSeason },
      managerOfSeason: { ...prep.awards.managerOfSeason },
      teamOfTheSeason: prep.awards.teamOfTheSeason.map((s) => ({ ...s })),
      clubAwards: {
        champion: { ...prep.awards.clubAwards.champion },
        runnerUp: { ...prep.awards.clubAwards.runnerUp },
        bestAttack: { ...prep.awards.clubAwards.bestAttack },
        bestDefense: { ...prep.awards.clubAwards.bestDefense },
        fairPlay: { ...prep.awards.clubAwards.fairPlay },
        overachiever: { ...prep.awards.clubAwards.overachiever },
      },
      ballonDorTop5: prep.awards.ballonDorTop5.map((cand) => ({
        playerId: cand.playerId,
        playerName: cand.playerName,
        clubName: cand.clubName,
        primaryPos: cand.primaryPos,
        indexScore: cand.indexScore,
        statLine: cand.statLine,
      })),
    };

    setState((prev) => ({
      ...prev,
      screen: 'OFFSEASON',
      players: prep.updatedPlayers,
      coaches: prep.updatedCoaches,
      clubs: prep.updatedClubs,
      offseasonState: prep,
      offseasonAwardsDisplay,
      offseasonStage: 'AWARDS_REPORT',
      offseasonRookieCandidates: [],
      offseasonAiRegensDistributed: false,
      leagueHistory: prep.updatedLeagueHistory ?? prev.leagueHistory,
    }));
  };

  const handleSelectReplacementCoach = (coachId: string) => {
    if (!gamerClub) return;
    const chosen = state.coaches[coachId];
    if (!chosen) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          coachId,
        },
      },
    }));
    notify('success', `Pelatih baru ${chosen.name} resmi ditunjuk.`);
  };

  const handleProceedToRegenDraft = () => {
    setState((prev) => ({
      ...prev,
      offseasonStage: 'REGEN_DRAFT',
    }));
  };

  const handleProceedToMarket = () => {
    setState((prev) => {
      if (!prev.offseasonState || !gamerClub) return prev;
      const dist = !prev.offseasonAiRegensDistributed
        ? finalizeRegenDistributionToAI(
            prev.players,
            prev.clubs,
            prev.offseasonState.regenPool,
            gamerClub.id
          )
        : { players: prev.players, clubs: prev.clubs };

      return {
        ...prev,
        players: dist.players,
        clubs: dist.clubs,
        offseasonState: {
          ...prev.offseasonState,
          regenPool: [],
        },
        offseasonAiRegensDistributed: true,
        offseasonStage: 'TRANSFER_MARKET',
      };
    });
  };

  const handleStartNextSeason = () => {
    setState((prev) => {
      const off = prev.offseasonState;
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      if (!off || !gClub) return prev;

      const dist = !prev.offseasonAiRegensDistributed
        ? finalizeRegenDistributionToAI(
            prev.players,
            prev.clubs,
            off.regenPool,
            gClub.id
          )
        : { players: prev.players, clubs: prev.clubs };

      const aiRes = runAiOffseasonBarters(
        dist.players,
        dist.clubs,
        off.standings,
        gClub.id
      );

      // Reset kartu, stamina, dan statistik cadangan antar-musim (BUG-04), mempertahankan sanksi kartu merah berat (>1 laga)
      const resetPlayersMap: Record<string, Player> = {};
      for (const [pid, p] of Object.entries(aiRes.players)) {
        const rawSusp =
          p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0;
        const keptSusp = rawSusp > 1 ? rawSusp : 0;
        resetPlayersMap[pid] = {
          ...p,
          yellowCards: 0,
          yellowCardsAccumulated: 0,
          seasonYellowCards: 0,
          seasonRedCards: 0,
          suspendedWeeks: keptSusp,
          suspendedMatchesRemaining: keptSusp,
          stamina: 100,
        };
      }

      // Pastikan setiap klub AI tetap memiliki 11 Starting XI (mengambil dari cadangan jika ada starter pensiun)
      const balancedClubs: Record<string, ClubState> = {};
      for (const c of Object.values(aiRes.clubs)) {
        const coachForReset =
          prev.coaches[c.coachId] ?? Object.values(prev.coaches)[0];
        const resetClubEntity = coachForReset
          ? executeNewSeasonTransitionReset(
              toClubEntity({
                club: c,
                coach: coachForReset,
                players: resetPlayersMap,
                seasonYear: off.newSeasonNumber,
              })
            )
          : null;
        const nextReserveRoster =
          resetClubEntity?.reserveAcademyRoster ?? c.reserveAcademyRoster;

        if (c.id === gClub.id || c.isGamer) {
          const gSquadIds = [...c.startingXI, ...c.bench].filter((id) =>
            Boolean(resetPlayersMap[id])
          );
          const gCaps = pickDefaultClubCaptains(gSquadIds, resetPlayersMap);
          const validCap =
            c.captainId && gSquadIds.includes(c.captainId)
              ? c.captainId
              : gCaps.captainId;
          const validVice =
            c.viceCaptainId &&
            gSquadIds.includes(c.viceCaptainId) &&
            c.viceCaptainId !== validCap
              ? c.viceCaptainId
              : gCaps.viceCaptainId !== validCap
                ? gCaps.viceCaptainId
                : gCaps.captainId !== validCap
                  ? gCaps.captainId
                  : undefined;

          balancedClubs[c.id] = {
            ...c,
            reserveAcademyRoster: nextReserveRoster,
            captainId: validCap,
            viceCaptainId: validVice,
            consecutiveStrategyWeeks: 0,
            lastStrategyId: c.tacticId,
          };
          continue;
        }
        const allIds = Array.from(new Set([...c.startingXI, ...c.bench])).filter(
          (id) => Boolean(resetPlayersMap[id])
        );
        const squadPlayers = allIds.map((id) => resetPlayersMap[id]);
        const gk =
          squadPlayers.find((p) => p.primaryPos === 'GK') ?? squadPlayers[0];
        const outfield = squadPlayers
          .filter((p) => p.id !== gk?.id)
          .sort((a, b) => b.baseOvr - a.baseOvr);
        const nextXI = gk
          ? [gk.id, ...outfield.slice(0, 10).map((p) => p.id)]
          : outfield.slice(0, 11).map((p) => p.id);
        const xiSet = new Set(nextXI);
        const nextBench = allIds.filter((id) => !xiSet.has(id));
        const aiCaps = pickDefaultClubCaptains(allIds, resetPlayersMap);

        balancedClubs[c.id] = {
          ...c,
          reserveAcademyRoster: nextReserveRoster,
          captainId: aiCaps.captainId,
          viceCaptainId: aiCaps.viceCaptainId,
          startingXI: nextXI,
          bench: nextBench,
          consecutiveStrategyWeeks: 0,
          lastStrategyId: c.tacticId,
        };
      }

      const leagueFixtures = generate38WeekSchedule(Object.keys(balancedClubs));
      const gClubForFriendly = Object.values(balancedClubs).find((c) => c.isGamer);
      const newFixtures = gClubForFriendly
        ? [
            createPreSeasonFriendlyFixture({
              season: off.newSeasonNumber,
              gamerClub: gClubForFriendly,
              allFormationIds: Object.keys(prev.formations),
              allStrategyIds: Object.keys(prev.strategies),
              careerSeed: prev.careerSeed,
            }),
            ...leagueFixtures,
          ]
        : leagueFixtures;

      return {
        ...prev,
        screen: 'DASHBOARD',
        season: off.newSeasonNumber,
        currentWeek: gClubForFriendly ? 0 : 1,
        players: resetPlayersMap,
        clubs: balancedClubs,
        fixtures: newFixtures,
        lastWeekResults: [],
        lastWeekMediaDigest: null,
        offseasonState: null,
        offseasonAwardsDisplay: null,
        offseasonStage: 'AWARDS_REPORT',
        offseasonRookieCandidates: [],
        offseasonAiRegensDistributed: false,
        lastAiTransferLogs: aiRes.transferLogs,
      };
    });
    setActiveTab('HOME');
    setShowAiTransferSummary(true);
    notify(
      'success',
      'Musim baru dimulai! Mainkan 1 laga uji coba pra-musim sebelum Pekan 1 Liga.'
    );
  };

  // ============================================================================
  // SCREEN 5: 6-STAGE OFFSEASON DYNASTY WIZARD HANDLERS
  // ============================================================================

  const persistDynastyWizardStep = (
    nextClubs: ClubEntity[],
    nextWizard: OffseasonWizardState,
    nextExpiredFA?: DynastyPlayerEntity[]
  ) => {
    const nextState: GameState = {
      ...state,
      screen: 'OFFSEASON_DYNASTY_WIZARD',
      offseasonDynastyClubs: nextClubs,
      offseasonDynastyWizard: nextWizard,
      offseasonLeagueExpiredFA:
        nextExpiredFA ?? state.offseasonLeagueExpiredFA ?? [],
    };
    setState(nextState);
    void persistOfflineCareerSnapshot(nextState);
  };

  const pickDynastyShirtNumber = (
    roster: DynastyPlayerEntity[],
    preferred: number
  ): number => {
    const used = new Set(roster.map((p) => p.shirtNumber));
    const pref = Math.max(1, Math.min(99, preferred));
    if (!used.has(pref)) return pref;
    for (let n = 1; n <= 99; n += 1) {
      if (!used.has(n)) return n;
    }
    return pref;
  };

  const handleOffseasonAdvanceToAging = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const seasonTraitTrackingByClubId: Record<string, ClubSeasonTraitTracking> = {};
    for (const c of Object.values(state.clubs)) {
      if (c.seasonTraitTracking) {
        seasonTraitTrackingByClubId[c.id] = c.seasonTraitTracking;
      }
    }
    const res = runLeagueAgingAndDevelopmentStep({
      clubs,
      userClubId: gamerClub.id,
      wizardState: wizard,
      seasonTraitTrackingByClubId,
    });
    persistDynastyWizardStep(res.updatedClubs, res.updatedWizard);
  };

  const handleOffseasonAdvanceToOptions = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const res = evaluateContractExpirationsStep({
      clubs,
      userClubId: gamerClub.id,
      wizardState: wizard,
    });
    persistDynastyWizardStep(
      res.updatedClubs,
      res.updatedWizard,
      res.leagueExpiredFreeAgents
    );
  };

  const handleOffseasonExerciseTeamOption = (playerId: string) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const target = wizard.pendingTeamOptionPlayers.find(
      (p) => p.id === playerId
    );
    if (!target) return;

    const optionRes = exerciseRookieTeamOption({
      playerId: target.id,
      roster: [{ ...target, position: target.primaryPosition }],
    });
    const exercised = optionRes.updatedRoster[0];
    const retainedPlayer: DynastyPlayerEntity = {
      ...target,
      contract: exercised.contract,
    };

    const nextClubs = clubs.map((c) =>
      c.id === gamerClub.id
        ? { ...c, roster: [...c.roster, retainedPlayer] }
        : c
    );
    const nextWizard: OffseasonWizardState = {
      ...wizard,
      pendingTeamOptionPlayers: wizard.pendingTeamOptionPlayers.filter(
        (p) => p.id !== playerId
      ),
    };
    persistDynastyWizardStep(nextClubs, nextWizard);
    notify('success', optionRes.message);
  };

  const handleOffseasonDeclineTeamOption = (playerId: string) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs) return;
    const target = wizard.pendingTeamOptionPlayers.find(
      (p) => p.id === playerId
    );
    if (!target) return;

    const nextWizard: OffseasonWizardState = {
      ...wizard,
      pendingTeamOptionPlayers: wizard.pendingTeamOptionPlayers.filter(
        (p) => p.id !== playerId
      ),
      userExpiringBirdPlayers: [...wizard.userExpiringBirdPlayers, target],
    };
    persistDynastyWizardStep(clubs, nextWizard);
    notify(
      'success',
      `Opsi tahun ke-4 ${target.name} ditolak. Ia masuk daftar Hak Loyalitas / Bursa Pemain.`
    );
  };

  const handleOffseasonResolveReserveContract = (
    playerId: string,
    decision: ContractRolloverDecision
  ) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const pendingList = wizard.pendingReserveRolloverPlayers ?? [];
    const target = pendingList.find((p) => p.id === playerId);
    if (!target) return;

    const userClubEntity = clubs.find((c) => c.id === gamerClub.id);
    if (!userClubEntity) return;

    const resolved = resolveSingleReserveOrYouthRollover(
      target,
      gamerClub.id,
      decision
    );
    if (resolved.destination === 'MAIN') {
      const mainRosterLegacy: DynastyPlayer[] = userClubEntity.roster.map((rp) => ({
        id: rp.id,
        name: rp.name,
        age: rp.age,
        position: rp.primaryPosition,
        overall: rp.overall,
        potential: rp.potential,
        stamina: rp.stamina,
        contract: rp.contract,
        traits: rp.traits,
      }));
      const capCheck = validateContractSigning({
        roster: mainRosterLegacy,
        finances: userClubEntity.finances,
        offeredSalary: resolved.player.contract.annualSalary,
        isBirdRightsExtension: false,
        isTwoWaySigning: false,
        candidateAge: resolved.player.age,
      });
      if (!capCheck.allowed) {
        notify(
          'error',
          capCheck.reason ??
            'Slot Tim Utama penuh (25/25) atau ruang CBA Salary Cap tidak mencukupi.'
        );
        return;
      }
    }
    const nextClubs = clubs.map((c) => {
      if (c.id !== gamerClub.id) return c;
      if (resolved.destination === 'MAIN') {
        return { ...c, roster: [...c.roster, resolved.player] };
      }
      if (resolved.destination === 'RESERVE') {
        return {
          ...c,
          reserveAcademyRoster: [
            ...(c.reserveAcademyRoster ?? []),
            resolved.player,
          ],
        };
      }
      return c;
    });
    const nextWizard: OffseasonWizardState = {
      ...wizard,
      pendingReserveRolloverPlayers: pendingList.filter(
        (p) => p.id !== playerId
      ),
    };
    persistDynastyWizardStep(
      nextClubs,
      nextWizard,
      resolved.destination === 'FREE_AGENT' ? [resolved.player] : undefined
    );
    if (resolved.destination === 'MAIN') {
      notify(
        'success',
        `${target.name} dipromosikan ke Tim Utama (${resolved.player.contract.yearsRemaining} thn • €${resolved.player.contract.annualSalary.toFixed(2)}M).`
      );
    } else if (resolved.destination === 'RESERVE') {
      notify(
        'success',
        `Kontrak cadangan ${target.name} diperpanjang (${resolved.player.contract.yearsRemaining} thn • €${resolved.player.contract.annualSalary.toFixed(2)}M).`
      );
    } else {
      notify(
        'success',
        `${target.name} dilepas dan otomatis berstatus Free Agent.`
      );
    }
  };

  const handleOffseasonSwapMainForPromotion = (
    promotePlayerId: string,
    outgoingMainPlayerId: string,
    outgoingAction: 'DEMOTE_RESERVE' | 'RELEASE'
  ) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const pendingList = wizard.pendingReserveRolloverPlayers ?? [];
    const promoteTarget = pendingList.find((p) => p.id === promotePlayerId);
    if (!promoteTarget) return;

    const userClubEntity = clubs.find((c) => c.id === gamerClub.id);
    if (!userClubEntity) return;
    const outgoingMain = userClubEntity.roster.find(
      (p) => p.id === outgoingMainPlayerId
    );
    if (!outgoingMain) return;

    const promoted = resolveSingleReserveOrYouthRollover(
      promoteTarget,
      gamerClub.id,
      'PROMOTE_MAIN'
    );
    if (promoted.destination !== 'MAIN') return;

    const postSwapLegacy: DynastyPlayer[] = userClubEntity.roster
      .filter((p) => p.id !== outgoingMainPlayerId)
      .map((rp) => ({
        id: rp.id,
        name: rp.name,
        age: rp.age,
        position: rp.primaryPosition,
        overall: rp.overall,
        potential: rp.potential,
        stamina: rp.stamina,
        contract: rp.contract,
        traits: rp.traits,
      }));
    const capCheck = validateContractSigning({
      roster: postSwapLegacy,
      finances: userClubEntity.finances,
      offeredSalary: promoted.player.contract.annualSalary,
      isBirdRightsExtension: false,
      isTwoWaySigning: false,
      candidateAge: promoted.player.age,
    });
    if (!capCheck.allowed) {
      notify(
        'error',
        capCheck.reason ??
          'Ruang CBA Salary Cap setelah pertukaran belum mencukupi untuk promosi ini.'
      );
      return;
    }

    const releasedOutgoing: DynastyPlayerEntity | undefined =
      outgoingAction === 'RELEASE'
        ? {
            ...outgoingMain,
            clubId: null,
            squadTier: 'FREE_AGENT',
            contract: {
              ...outgoingMain.contract,
              yearsRemaining: 0,
              isTwoWay: false,
            },
          }
        : undefined;

    const nextClubs = clubs.map((c) => {
      if (c.id !== gamerClub.id) return c;
      const filteredMain = c.roster.filter((p) => p.id !== outgoingMainPlayerId);
      const nextReserve =
        outgoingAction === 'DEMOTE_RESERVE'
          ? [
              ...(c.reserveAcademyRoster ?? []),
              buildReserveContractFromMain(outgoingMain, c.id),
            ]
          : c.reserveAcademyRoster ?? [];
      return {
        ...c,
        roster: [...filteredMain, promoted.player],
        reserveAcademyRoster: nextReserve,
      };
    });

    const nextWizard: OffseasonWizardState = {
      ...wizard,
      pendingReserveRolloverPlayers: pendingList.filter(
        (p) => p.id !== promotePlayerId
      ),
    };
    persistDynastyWizardStep(
      nextClubs,
      nextWizard,
      releasedOutgoing ? [releasedOutgoing] : undefined
    );
    notify(
      'success',
      `${promoteTarget.name} dipromosikan ke Tim Utama (${outgoingMain.name} ${
        outgoingAction === 'DEMOTE_RESERVE'
          ? 'didemosi ke Tim Cadangan'
          : 'dilepas ke Free Agent'
      }).`
    );
  };

  const handleOffseasonAdvanceToDraft = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs) return;
    // Pertahankan pendingReserveRolloverPlayers & pendingTeamOptionPlayers untuk End-of-Season Contract Review Gate di Tahap 6
    const draftWizard = initializeRookieDraftNightStep({
      clubsOrderedByFinalStandings: clubs,
      wizardState: wizard,
    });
    persistDynastyWizardStep(clubs, draftWizard);
  };

  const handleOffseasonSimDraftUntilUserPick = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const res = advanceDraftUntilUserPick({
      clubs,
      userClubId: gamerClub.id,
      wizardState: wizard,
    });
    persistDynastyWizardStep(res.updatedClubs, res.updatedWizard);
    if (res.isDraftCompleted) {
      notify('success', 'Seluruh putaran Rookie Draft telah selesai.');
    }
  };

  const handleOffseasonDraftProspect = (prospect: DraftProspect) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const currentSlot =
      wizard.draftOrderSlots[wizard.currentDraftPickIndex] ?? null;
    if (!currentSlot || currentSlot.clubId !== gamerClub.id) return;

    const userClubIdx = clubs.findIndex((c) => c.id === gamerClub.id);
    if (userClubIdx === -1) return;
    const userClubEntity = clubs[userClubIdx];
    const currentReserves = userClubEntity.reserveAcademyRoster ?? [];
    const { reserve: currentReserveOnly } = partitionReserveAndYouthRoster(
      currentReserves
    );
    if (currentReserveOnly.length >= 20) {
      notify('error', 'Tim Reserve sudah penuh (20/20 pemain).');
      return;
    }

    const { draftedPlayer } = draftProspectToRoster({ prospect, roster: [] });
    const rookieReserveContract = createDraftRookieReserveContract(
      prospect.overall,
      draftedPlayer.contract.annualSalary
    );
    const newEntity: DynastyPlayerEntity = {
      id: draftedPlayer.id,
      name: draftedPlayer.name,
      age: draftedPlayer.age,
      clubId: userClubEntity.id,
      squadTier: 'RESERVE',
      shirtNumber: pickDynastyShirtNumber(
        [...userClubEntity.roster, ...currentReserves],
        30
      ),
      primaryPosition: prospect.position as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: prospect.overall,
        shooting: prospect.overall,
        passing: prospect.overall,
        dribbling: prospect.overall,
        defending: prospect.overall,
        physical: prospect.overall,
        vision: prospect.overall,
        heading: prospect.overall,
        goalkeeping: prospect.position === 'GK' ? prospect.overall : 18,
      },
      overall: prospect.overall,
      potential: prospect.potential,
      stamina: 96,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      reserveStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract: rookieReserveContract,
      traits:
        draftedPlayer.traits ??
        deriveInitialPlayerTraits({
          id: draftedPlayer.id,
          name: draftedPlayer.name,
          age: draftedPlayer.age,
          overall: prospect.overall,
          potential: prospect.potential,
          primaryPosition: prospect.position,
          yearsWithClub: 0,
        }),
    };

    const nextClubs = [...clubs];
    nextClubs[userClubIdx] = {
      ...userClubEntity,
      reserveAcademyRoster: [...currentReserves, newEntity],
    };

    const nextWizard: OffseasonWizardState = {
      ...wizard,
      currentDraftPickIndex: wizard.currentDraftPickIndex + 1,
      availableDraftProspects: wizard.availableDraftProspects.filter(
        (pr) => pr.id !== prospect.id
      ),
      draftHistoryLog: [
        ...wizard.draftHistoryLog,
        {
          pickNumber: currentSlot.pickNumber,
          round: currentSlot.round,
          clubName: userClubEntity.name,
          prospectName: prospect.name,
          position: prospect.position,
          overall: prospect.overall,
          potential: prospect.potential,
        },
      ],
    };
    persistDynastyWizardStep(nextClubs, nextWizard);
    notify(
      'success',
      `${prospect.name} (${prospect.position}, OVR ${prospect.overall}) masuk Tim Cadangan dengan kontrak rookie 2 tahun (€${rookieReserveContract.annualSalary.toFixed(2)}M/thn)!`
    );
  };

  const handleOffseasonAdvanceToFreeAgency = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs) return;
    const prevPoolListings: FreeAgentListing[] = (
      activeCbaState?.freeAgentPool ?? []
    ).map((fa) => ({
      ...fa,
      askingSalary: estimateFairMarketSalary({
        overall: fa.overall,
        age: fa.age,
        yearsWithClub: 0,
        traits: fa.traits,
      }),
      preferredYears: fa.age <= 27 ? 3 : fa.age <= 31 ? 2 : 1,
      waveTier: (fa.overall >= 78 ? 1 : fa.overall >= 70 ? 2 : 3) as 1 | 2 | 3,
      unattachedSeasons: (fa as FreeAgentListing).unattachedSeasons ?? 0,
    }));
    const faWizard = openFreeAgencyOffseasonStep({
      wizardState: wizard,
      unclaimedExpiringPlayers: state.offseasonLeagueExpiredFA ?? [],
      previousFreeAgentPool: prevPoolListings,
    });
    persistDynastyWizardStep(clubs, faWizard);
  };

  const handleOffseasonResignBirdPlayer = (
    playerId: string,
    salary: number
  ) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const target = wizard.userExpiringBirdPlayers.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    const userClubIdx = clubs.findIndex((c) => c.id === gamerClub.id);
    if (userClubIdx === -1) return;
    const userClubEntity = clubs[userClubIdx];
    const mainCount = userClubEntity.roster.filter(
      (p) => !p.contract.isTwoWay
    ).length;
    if (mainCount >= CBA_CONSTANTS.ROSTER_MAX) {
      notify(
        'error',
        `Skuad utama sudah penuh (${CBA_CONSTANTS.ROSTER_MAX}/${CBA_CONSTANTS.ROSTER_MAX} pemain).`
      );
      return;
    }

    const resigned: DynastyPlayerEntity = {
      ...target,
      contract: {
        ...target.contract,
        annualSalary: Math.round(salary * 100) / 100,
        yearsRemaining: 2,
        contractType: 'STANDARD',
        hasTeamOption: false,
        isTwoWay: false,
      },
    };
    const nextClubs = [...clubs];
    nextClubs[userClubIdx] = {
      ...userClubEntity,
      roster: [...userClubEntity.roster, resigned],
    };
    const nextWizard: OffseasonWizardState = {
      ...wizard,
      userExpiringBirdPlayers: wizard.userExpiringBirdPlayers.filter(
        (p) => p.id !== playerId
      ),
    };
    persistDynastyWizardStep(nextClubs, nextWizard);
    notify(
      'success',
      `${target.name} diperpanjang via Hak Loyalitas Klub (€${salary.toFixed(2)}M/musim, 2 tahun).`
    );
  };

  const handleOffseasonReleaseBirdPlayer = (playerId: string) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs) return;
    const target = wizard.userExpiringBirdPlayers.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    const faListing: FreeAgentListing = {
      ...target,
      position: target.primaryPosition,
      askingSalary: estimateFairMarketSalary({
        overall: target.overall,
        age: target.age,
        yearsWithClub: 0,
      }),
      preferredYears: target.age <= 27 ? 3 : target.age <= 31 ? 2 : 1,
      waveTier: target.overall >= 78 ? 1 : target.overall >= 70 ? 2 : 3,
    };
    const nextWizard: OffseasonWizardState = {
      ...wizard,
      userExpiringBirdPlayers: wizard.userExpiringBirdPlayers.filter(
        (p) => p.id !== playerId
      ),
      openFreeAgentPool: [faListing, ...wizard.openFreeAgentPool],
    };
    persistDynastyWizardStep(clubs, nextWizard);
    notify('success', `${target.name} dilepas ke pasar Free Agent.`);
  };

  const handleOffseasonSignFreeAgent = (listing: FreeAgentListing) => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const userClubIdx = clubs.findIndex((c) => c.id === gamerClub.id);
    if (userClubIdx === -1) return;
    const userClubEntity = clubs[userClubIdx];
    const softLockStatus = evaluateFinancialSoftLockStatus(
      userClubEntity.finances.treasuryCash
    );
    if (
      softLockStatus.isTransferEmbargoActive &&
      listing.askingSalary > softLockStatus.maxAllowedFaSalaryMillions
    ) {
      notify(
        'error',
        softLockStatus.embargoReason ||
          'Embargo Kas Aktif: saat kas negatif hanya Free Agent ≤ €1,00M/thn yang diizinkan.'
      );
      return;
    }
    const mainRosterLegacy: DynastyPlayer[] = userClubEntity.roster.map((rp) => ({
      id: rp.id,
      name: rp.name,
      age: rp.age,
      position: rp.primaryPosition,
      overall: rp.overall,
      potential: rp.potential,
      stamina: rp.stamina,
      contract: rp.contract,
      traits: rp.traits,
    }));
    const faValidation = validateContractSigning({
      roster: mainRosterLegacy,
      finances: userClubEntity.finances,
      offeredSalary: listing.askingSalary,
      isBirdRightsExtension: false,
      isTwoWaySigning: false,
      candidateAge: listing.age,
    });
    if (!faValidation.allowed) {
      notify(
        'error',
        faValidation.reason ??
          `Perekrutan Free Agent ditolak aturan CBA Salary Cap.`
      );
      return;
    }

    const signedEntity: DynastyPlayerEntity = {
      id: listing.id,
      name: listing.name,
      age: listing.age,
      shirtNumber: pickDynastyShirtNumber(userClubEntity.roster, 20),
      primaryPosition: listing.position as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: listing.position === 'GK' ? 55 : listing.overall,
        shooting: listing.position === 'GK' ? 40 : listing.overall,
        passing: listing.overall,
        dribbling: listing.position === 'GK' ? 45 : listing.overall,
        defending: listing.position === 'GK' ? 48 : listing.overall,
        physical: listing.overall,
        vision: listing.overall,
        heading: listing.overall,
        goalkeeping: listing.position === 'GK' ? listing.overall : 18,
      },
      overall: listing.overall,
      potential: listing.potential,
      stamina: 95,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract: {
        annualSalary: listing.askingSalary,
        yearsRemaining: listing.preferredYears,
        contractType: 'STANDARD',
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: false,
      },
    };
    const nextClubs = [...clubs];
    nextClubs[userClubIdx] = {
      ...userClubEntity,
      roster: [...userClubEntity.roster, signedEntity],
    };
    const nextWizard: OffseasonWizardState = {
      ...wizard,
      openFreeAgentPool: wizard.openFreeAgentPool.filter(
        (fa) => fa.id !== listing.id
      ),
    };
    persistDynastyWizardStep(nextClubs, nextWizard);
    notify(
      'success',
      `${listing.name} resmi direkrut (€${listing.askingSalary.toFixed(2)}M/musim).`
    );
  };

  const handleOffseasonAdvanceToAudit = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const audit = finalizePreseasonAuditForNewSeason({
      clubs,
      userClubId: gamerClub.id,
      availableFreeAgents: wizard.openFreeAgentPool,
    });
    setOffseasonAuditIssues(audit.userComplianceIssues);
    persistDynastyWizardStep(audit.updatedClubs, {
      ...wizard,
      currentStep: 'PRESEASON_AUDIT_AND_KICKOFF',
    });
  };

  const handleOffseasonQuickSignVeteranMinimum = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;
    const userClubIdx = clubs.findIndex((c) => c.id === gamerClub.id);
    if (userClubIdx === -1) return;
    const userClubEntity = clubs[userClubIdx];
    const mainRoster = userClubEntity.roster.filter((p) => !p.contract.isTwoWay);
    const gkCount = mainRoster.filter((p) => p.primaryPosition === 'GK').length;
    const needGk = gkCount < CBA_CONSTANTS.MIN_PURE_GK;

    const pickedPoolIdx = wizard.openFreeAgentPool.findIndex((f) =>
      needGk ? f.position === 'GK' : f.position !== 'GK'
    );
    const pos: TacticalPosition = needGk
      ? 'GK'
      : pickedPoolIdx >= 0
        ? (wizard.openFreeAgentPool[pickedPoolIdx]
            .position as TacticalPosition)
        : 'CM';
    const baseName =
      pickedPoolIdx >= 0
        ? wizard.openFreeAgentPool[pickedPoolIdx].name
        : needGk
          ? `Kiper Veteran ${mainRoster.length + 1}`
          : `Pemain Veteran ${mainRoster.length + 1}`;
    const baseOvr =
      pickedPoolIdx >= 0 ? wizard.openFreeAgentPool[pickedPoolIdx].overall : 67;
    const baseAge =
      pickedPoolIdx >= 0 ? wizard.openFreeAgentPool[pickedPoolIdx].age : 29;
    const baseId =
      pickedPoolIdx >= 0
        ? wizard.openFreeAgentPool[pickedPoolIdx].id
        : `vet_min_${wizard.nextSeasonYear}_${Date.now()}_${mainRoster.length}`;

    const vetEntity: DynastyPlayerEntity = {
      id: baseId,
      name: baseName,
      age: baseAge,
      shirtNumber: pickDynastyShirtNumber(
        userClubEntity.roster,
        needGk ? 13 : 28
      ),
      primaryPosition: pos,
      secondaryPositions: [],
      attributes: {
        pace: pos === 'GK' ? 54 : baseOvr,
        shooting: pos === 'GK' ? 40 : baseOvr,
        passing: baseOvr,
        dribbling: pos === 'GK' ? 45 : baseOvr,
        defending: pos === 'GK' ? 48 : baseOvr,
        physical: baseOvr,
        vision: baseOvr,
        heading: baseOvr,
        goalkeeping: pos === 'GK' ? baseOvr : 18,
      },
      overall: baseOvr,
      potential: baseOvr,
      stamina: 95,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract: {
        annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
        yearsRemaining: 1,
        contractType: 'VETERAN_MIN',
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: false,
      },
    };

    const nextClubs = [...clubs];
    nextClubs[userClubIdx] = {
      ...userClubEntity,
      roster: [...userClubEntity.roster, vetEntity],
    };
    const nextPool =
      pickedPoolIdx >= 0
        ? wizard.openFreeAgentPool.filter((_, idx) => idx !== pickedPoolIdx)
        : wizard.openFreeAgentPool;
    const audit = finalizePreseasonAuditForNewSeason({
      clubs: nextClubs,
      userClubId: gamerClub.id,
      availableFreeAgents: nextPool,
    });
    setOffseasonAuditIssues(audit.userComplianceIssues);
    persistDynastyWizardStep(audit.updatedClubs, {
      ...wizard,
      openFreeAgentPool: nextPool,
    });
    notify(
      'success',
      `${vetEntity.name} direkrut dengan kontrak Minimum Liga (€${CBA_CONSTANTS.VETERAN_MINIMUM.toFixed(2).replace('.', ',')}M).`
    );
  };

  const handleOffseasonLaunchNewSeason = () => {
    const wizard = state.offseasonDynastyWizard;
    const clubs = state.offseasonDynastyClubs;
    if (!wizard || !clubs || !gamerClub) return;

    const audit = finalizePreseasonAuditForNewSeason({
      clubs,
      userClubId: gamerClub.id,
      availableFreeAgents: wizard.openFreeAgentPool,
    });
    if (!audit.canLaunchNewSeason) {
      setOffseasonAuditIssues(audit.userComplianceIssues);
      notify(
        'error',
        audit.userComplianceIssues[0] ?? 'Skuad belum memenuhi syarat audit.'
      );
      return;
    }

    const completedStandings = computeLeagueStandings(
      state.clubs,
      state.fixtures
    );
    const completedAwards =
      wizard.awardsSummary.fullAwards ??
      calculateSeasonAwards(
        state.players,
        state.clubs,
        completedStandings,
        state.coaches
      );
    const alreadyArchivedSeason = Boolean(
      state.leagueHistory?.seasonArchives.some(
        (s) => s.season === wizard.completedSeasonYear
      )
    );

    // Pengaman cadangan: pastikan musim telah tersegel ke DynastyLedger sebelum reset musiman
    const rolloverAwardsSnap = computeAwardsSnapshotFromCalibrated({
      seasonNumber: wizard.completedSeasonYear,
      players: state.players,
      clubs: state.clubs,
      coaches: state.coaches,
      standings: completedStandings,
    });
    const backupSeal = autoSealSeasonIntoDynastyLedger({
      seasonNumber: wizard.completedSeasonYear,
      userClubId: gamerClub.id,
      clubs: state.clubs,
      players: state.players,
      standings: completedStandings,
      fixtures: state.fixtures,
      computedAwards: rolloverAwardsSnap,
    });
    const persistedCareerMap =
      backupSeal.careerStatsByPlayerId ?? loadPlayerCareerStatsMap();

    // League Aging: arsipkan pemain pensiun yang memenuhi syarat legenda SEBELUM dihapus
    const activeAfterRolloverIds = new Set<string>();
    for (const ent of audit.updatedClubs) {
      for (const rp of ent.roster) activeAfterRolloverIds.add(rp.id);
      for (const rp of ent.reserveAcademyRoster ?? []) activeAfterRolloverIds.add(rp.id);
    }
    for (const fa of wizard.openFreeAgentPool) activeAfterRolloverIds.add(fa.id);
    const retiredCandidates = Object.values(state.players).filter(
      (p) => !activeAfterRolloverIds.has(p.id) && p.age >= 31
    );
    const archivedRet = archiveRetiredLegendsToDynastyLedger({
      retiredPlayers: retiredCandidates,
      clubs: state.clubs,
      seasonNumber: wizard.completedSeasonYear,
      championClubId: completedStandings[0]?.clubId ?? null,
    });
    setDynastyLedgerState(archivedRet.ledger);
    if (archivedRet.addedCount > 0) {
      void saveDynastyLedgerAsync(archivedRet.ledger);
    }

    const nextPlayers: Record<string, Player> = { ...state.players };
    const nextCoaches: Record<string, Coach> = { ...state.coaches };
    const nextClubs: Record<string, ClubState> = {};

    // Catat penghargaan individu permanen pada pemain yang masih berada di database (termasuk yang tidak lagi di skuad aktif)
    for (const [pid, oldP] of Object.entries(state.players)) {
      if (oldP.originClubId === 'academy') continue;
      const { updatedAwards, awardBonus } = applyPlayerSeasonAwardsIncrement(
        oldP,
        completedAwards,
        alreadyArchivedSeason
      );
      nextPlayers[pid] = {
        ...oldP,
        baseOvr: Math.max(60, Math.min(98, oldP.baseOvr + awardBonus)),
        overall: Math.max(60, Math.min(98, (oldP.overall ?? oldP.baseOvr) + awardBonus)),
        careerAwards: updatedAwards,
      };
    }

    for (const entity of audit.updatedClubs) {
      const oldClub = state.clubs[entity.id];
      if (!oldClub) continue;

      const mergedEntityForReset: ClubEntity = {
        ...entity,
        roster: entity.roster.map((dp) => {
          const liveSusp =
            state.players[dp.id]?.suspendedMatchesRemaining ??
            state.players[dp.id]?.suspendedWeeks ??
            0;
          const entitySusp =
            dp.suspensionMatchesRemaining ?? dp.suspendedMatchesRemaining ?? 0;
          const maxSusp = Math.max(liveSusp, entitySusp);
          return {
            ...dp,
            suspendedMatchesRemaining: maxSusp,
            suspensionMatchesRemaining: maxSusp,
          };
        }),
      };
      const resetEntity = executeNewSeasonTransitionReset(mergedEntityForReset);

      if (resetEntity.coach && nextCoaches[resetEntity.coach.id]) {
        nextCoaches[resetEntity.coach.id] = {
          ...nextCoaches[resetEntity.coach.id],
          traits:
            resetEntity.coach.traits ??
            nextCoaches[resetEntity.coach.id].traits ??
            [],
        };
      }

      const squadIds: string[] = [];
      for (const dp of resetEntity.roster) {
        const prevAwarded = nextPlayers[dp.id];
        const prevOld = state.players[dp.id];
        const sim = toSimPlayer(
          { ...dp, position: dp.primaryPosition },
          resetEntity.id
        );
        const keptSusp =
          dp.suspensionMatchesRemaining ?? dp.suspendedMatchesRemaining ?? 0;
        const awardedBonusDelta = prevAwarded && prevOld
          ? prevAwarded.baseOvr - prevOld.baseOvr
          : 0;
        const adjustedOvr = Math.max(
          60,
          Math.min(98, dp.overall + awardedBonusDelta)
        );
        nextPlayers[dp.id] = {
          ...sim,
          age: dp.age,
          shirtNumber: dp.shirtNumber,
          baseOvr: adjustedOvr,
          overall: adjustedOvr,
          potential: dp.potential,
          pace: dp.attributes.pace,
          shooting: dp.attributes.shooting,
          passing: dp.attributes.passing,
          dribbling: dp.attributes.dribbling,
          defending: dp.attributes.defending,
          physical: dp.attributes.physical,
          vision: dp.attributes.vision,
          heading: dp.attributes.heading,
          goalkeeping: dp.attributes.goalkeeping,
          stamina: dp.stamina,
          injuryWeeks: 0,
          injuredMatchesRemaining: 0,
          injuryMatchesRemaining: 0,
          yellowCards: 0,
          yellowCardsAccumulated: 0,
          seasonYellowCards: 0,
          suspendedWeeks: keptSusp,
          suspendedMatchesRemaining: keptSusp,
          seasonApps: 0,
          seasonAppearances: 0,
          seasonMinutes: 0,
          seasonSubsOn: 0,
          seasonGoals: 0,
          seasonAssists: 0,
          seasonCleanSheets: 0,
          seasonConceded: 0,
          seasonSaves: 0,
          seasonInterceptions: 0,
          seasonClearances: 0,
          seasonShotsBlocked: 0,
          seasonKeyDuelsWon: 0,
          seasonMotmCount: 0,
          seasonRedCards: 0,
          seasonBlunders: 0,
          seasonH2hDeltaSum: 0,
          seasonRatingSum: 0,
          seasonAvgRating: 6.5,
          careerApps: prevOld?.careerApps ?? sim.careerApps ?? 0,
          careerGoals: prevOld?.careerGoals ?? sim.careerGoals ?? 0,
          careerAssists: prevOld?.careerAssists ?? sim.careerAssists ?? 0,
          careerCleanSheets:
            prevOld?.careerCleanSheets ?? sim.careerCleanSheets ?? 0,
          careerMotm: prevOld?.careerMotm ?? sim.careerMotm ?? 0,
          careerStats: persistedCareerMap[dp.id] ?? prevOld?.careerStats,
          careerAwards: prevAwarded?.careerAwards ?? sim.careerAwards,
          contract: { ...dp.contract },
          traits: dp.traits ?? sim.traits ?? [],
        };
        squadIds.push(dp.id);
      }

      const sortedPlayers = squadIds
        .map((id) => nextPlayers[id])
        .filter((p): p is Player => Boolean(p));
      const mainRosterPlayers = sortedPlayers.filter(
        (p) => !p.contract?.isTwoWay
      );
      const selectionPool =
        mainRosterPlayers.length >= 11 ? mainRosterPlayers : sortedPlayers;
      const gk =
        selectionPool.find((p) => p.primaryPos === 'GK') ?? selectionPool[0];
      const outfield = selectionPool
        .filter((p) => p.id !== gk?.id)
        .sort((a, b) => b.baseOvr - a.baseOvr);
      const nextXI = gk
        ? [gk.id, ...outfield.slice(0, 10).map((p) => p.id)]
        : outfield.slice(0, 11).map((p) => p.id);
      const xiSet = new Set(nextXI);
      const nextBench = squadIds.filter((id) => !xiSet.has(id));
      const caps = pickDefaultClubCaptains(squadIds, nextPlayers);

      const oldPresStats = oldClub.seasonTraitTracking?.presidentStats;
      const capSnap = evaluateClubCapStatus(
        resetEntity.roster.map((dp) => ({ ...dp, position: dp.primaryPosition })),
        resetEntity.finances
      );
      const wasCompliantSeason =
        capSnap.totalCapPayroll <= CBA_CONSTANTS.LUXURY_TAX_LINE &&
        resetEntity.finances.treasuryCash >= 20;
      const wasAboveBoardTarget = resetEntity.atmosphere.boardConfidence >= 78;

      nextClubs[resetEntity.id] = {
        ...oldClub,
        presidentTraits: resetEntity.presidentTraits ?? oldClub.presidentTraits,
        startingXI: nextXI,
        bench: nextBench,
        reserveAcademyRoster:
          resetEntity.reserveAcademyRoster ?? oldClub.reserveAcademyRoster ?? [],
        captainId: caps.captainId,
        viceCaptainId: caps.viceCaptainId,
        trophyCabinet: [...(oldClub.trophyCabinet ?? [])],
        finances: ensureExtendedClubFinances(resetEntity.finances),
        atmosphere: ensureClubAtmosphereState(resetEntity.atmosphere),
        seasonTraitTracking: {
          playerStats: {},
          coachStats: {
            winsVsEliteClubs: 0,
            calmPressResponsesStreak: 0,
            aggressivePressResponsesCount: 0,
          },
          presidentStats: {
            consecutiveProfitableCompliantSeasons: wasCompliantSeason
              ? (oldPresStats?.consecutiveProfitableCompliantSeasons ?? 0) + 1
              : 0,
            seasonsAboveBoardTarget: wasAboveBoardTarget
              ? (oldPresStats?.seasonsAboveBoardTarget ?? 0) + 1
              : 0,
          },
        },
        stats: {
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          pts: 0,
        },
        consecutiveStrategyWeeks: 0,
        lastStrategyId: oldClub.tacticId,
      };
    }

    // Simpan trofi klub permanen (Juara, Runner-Up, Serangan, Pertahanan, Fair Play, Overachiever)
    applySeasonClubTrophies(
      nextClubs,
      wizard.completedSeasonYear,
      completedAwards
    );

    // Arsipkan musim ke Hall of Fame, Rekor All-Time, Riwayat Klub & Milestone
    const updatedLeagueHistory = finalizeSeasonIntoLeagueHistory({
      history: state.leagueHistory ?? createEmptyLeagueHistory(state.clubs),
      season: wizard.completedSeasonYear,
      standings: completedStandings,
      awards: completedAwards,
      clubs: nextClubs,
      oldPlayers: state.players,
      updatedPlayers: nextPlayers,
      retiredPlayers: [],
    });

    const userEntity = audit.updatedClubs.find((c) => c.id === gamerClub.id);
    if (userEntity) {
      updateGamerCba(() => ({
        clubId: userEntity.id,
        seasonYear: wizard.nextSeasonYear,
        roster: userEntity.roster.map((p) => ({
          ...p,
          position: p.primaryPosition,
        })),
        finances: ensureExtendedClubFinances(userEntity.finances),
        freeAgentPool: wizard.openFreeAgentPool,
        draftedIds: [],
        pendingFreeAgents: [],
        pendingTeamOptions: [],
        lastSeasonLog: [
          `Musim ${wizard.completedSeasonYear} selesai. Juara: ${wizard.awardsSummary.championClubName}.`,
        ],
        draftPickLogs: wizard.draftHistoryLog.map((d) => ({
          pickNumber: d.pickNumber,
          round: d.round,
          clubId: d.clubName === userEntity.name ? userEntity.id : '',
          clubName: d.clubName,
          prospectId: `draft_${wizard.nextSeasonYear}_${d.pickNumber}`,
          prospectName: d.prospectName,
          position: d.position,
          overall: d.overall,
          isUser: d.clubName === userEntity.name,
        })),
      }));
    }

    const leagueFixtures = buildNewSeasonSchedule38Weeks(
      Object.keys(nextClubs),
      wizard.nextSeasonYear
    );
    const preSeasonFriendly = createPreSeasonFriendlyFixture({
      season: wizard.nextSeasonYear,
      gamerClub: nextClubs[gamerClub.id],
      allFormationIds: Object.keys(state.formations),
      allStrategyIds: Object.keys(state.strategies),
      careerSeed: state.careerSeed,
    });
    const newFixtures = [preSeasonFriendly, ...leagueFixtures];

    const baseNewSeasonState: GameState = {
      ...state,
      screen: 'DASHBOARD',
      season: wizard.nextSeasonYear,
      currentWeek: 0,
      clubs: nextClubs,
      coaches: nextCoaches,
      players: nextPlayers,
      fixtures: newFixtures,
      lastWeekResults: [],
      lastWeekMediaDigest: null,
      committedMatchweekKeys: [],
      leagueHistory: updatedLeagueHistory,
      offseasonDynastyWizard: null,
      offseasonDynastyClubs: undefined,
      offseasonLeagueExpiredFA: undefined,
      calendarState: createInitialSeasonCalendar(
        2025 + Math.max(1, wizard.nextSeasonYear)
      ),
      reserveLeagueState: createInitialReserveLeagueState(
        Object.values(nextClubs).map((c) =>
          toClubEntity({
            club: c,
            coach: nextCoaches[c.coachId] ?? Object.values(nextCoaches)[0],
            players: nextPlayers,
            seasonYear: wizard.nextSeasonYear,
          })
        ),
        2025 + Math.max(1, wizard.nextSeasonYear)
      ),
    };

    const evaluatedNewSeason = evaluateAndApplyWeeklyConditionalEvents({
      gameState: baseNewSeasonState,
      gamerClubId: gamerClub.id,
      activeCalendar: baseNewSeasonState.calendarState!,
      activeFinances: userEntity
        ? ensureExtendedClubFinances(userEntity.finances)
        : undefined,
      activeAtmosphere: ensureClubAtmosphereState(
        nextClubs[gamerClub.id]?.atmosphere
      ),
      incrementTotalWeeksElapsed: true,
    });
    setClubAtmosphere(evaluatedNewSeason.nextAtmosphere);
    offlineSaveStorage.save(
      CLUB_ATMOSPHERE_STORAGE_KEY,
      evaluatedNewSeason.nextAtmosphere
    );
    if (userEntity) {
      updateGamerCba((prev) => ({
        ...prev,
        finances: evaluatedNewSeason.updatedFinances,
        roster:
          evaluatedNewSeason.updatedRoster.length > 0
            ? evaluatedNewSeason.updatedRoster.map((p) => ({
                ...p,
                position: p.primaryPosition,
              }))
            : prev.roster,
      }));
    }

    setOffseasonAuditIssues([]);
    setState(evaluatedNewSeason.nextState);
    setActiveTab('HOME');
    void persistOfflineCareerSnapshot(evaluatedNewSeason.nextState);
    notify(
      'success',
      `Musim ${wizard.nextSeasonYear} resmi dimulai! Jadwal 38 pekan baru telah dirilis.`
    );
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return showSplash ? (
    <main className="min-h-screen bg-black text-white">
      <SplashScreen
        jargon="CODE BEYOND THE GRAVE"
        onComplete={() => setShowSplash(false)}
      />
    </main>
  ) : (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Unified Sticky Top Shell: sembunyikan di menu pembuka agar tetap ringkas dengan 3 tombol */}
      {!(state.screen === 'SETUP' && setupStep !== 'SELECT_CLUB') && (
        <div className="shrink-0 z-30">
          <TopHeader
            state={state}
            autoSaveSummary={saveSummaries.autoSave}
            manualSlotSummaries={saveSummaries.manualSlots}
            gamerRank={dashboardHudMetrics.gamerRank}
            payrollUsed={gamerCapReport?.totalCapPayroll}
            liveBroadcastWeek={
              activeMatchdayBroadcast ? activeMatchdayBroadcast.matchweek : null
            }
            onOpenFyiModal={() => setFyiModalOpen(true)}
            onSaveToManualSlot={handleSaveToManualSlot}
            onLoadFromSlot={handleLoadFromSlot}
            onDeleteManualSlot={handleDeleteManualSlot}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onResetGame={handleResetGame}
          />
        </div>
      )}

      {/* Flash News Auto-Tips Bar (Normal document flow, non-intrusive) */}
      {state.screen === 'DASHBOARD' && !activeMatchdayBroadcast && (() => {
        const screenContext: ActiveScreenContext =
          activeTab === 'SQUAD'
            ? 'SQUAD'
            : activeTab === 'MATCH'
              ? 'MATCH'
              : activeTab === 'STANDINGS'
                ? 'COMPETITION'
                : activeTab === 'OFFICE'
                  ? 'CLUB_OFFICE'
                  : 'HOME';
        const lowStaminaStarterCount = gamerClub
          ? gamerClub.startingXI.filter(
              (pid) => (state.players[pid]?.stamina ?? 100) < 75
            ).length
          : 0;
        const isOverCap =
          (gamerCapReport?.totalCapPayroll ?? 0) > CBA_CONSTANTS.SOFT_SALARY_CAP;
        const contextualTips = getContextualBeginnerTips({
          context: screenContext,
          lowStaminaCount: lowStaminaStarterCount,
          isOverSalaryCap: isOverCap,
          isTransferWindowOpen: Boolean(activeCalendarInfo.isTransferWindowOpen),
        });
        return (
          <FlashNewsTicker
            onOpenAllTipsModal={() => setFyiModalOpen(true)}
            extraFlashItems={[
              ...(state.conditionalEventState?.activeInfoEvents ?? [])
                .slice(0, 2)
                .map((infoEv) => ({
                  id: `info_ev_${infoEv.eventId}_${state.currentWeek}`,
                  badge: 'AGENDA KLUB',
                  text: `${infoEv.title} — ${infoEv.renderedDescription}`,
                })),
              ...(clubAtmosphere.lastCoachTipNote
                ? [
                    {
                      id: `coach_tip_note_${state.currentWeek}`,
                      badge: 'TIPS ASISTEN',
                      text: clubAtmosphere.lastCoachTipNote,
                    },
                  ]
                : []),
              ...(state.lastWeekMediaDigest?.newsArticles
                .filter((a) => a.outletName === 'Radar Pemandu Bakat')
                .slice(0, 3)
                .map((a) => ({
                  id: a.id,
                  badge: 'SOROTAN BAKAT',
                  text: `${a.headline} — ${a.summary}`,
                })) ?? []),
              ...contextualTips.slice(0, 5).map((t) => ({
                id: t.id,
                badge: t.badge.toUpperCase(),
                text: t.text,
              })),
            ]}
          />
        );
      })()}

      {/* Notification Banner */}
      {toast && (
        <div className="mx-auto mt-3 w-full max-w-[1200px] px-4 sm:px-6">
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/60 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto overscroll-contain pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {state.screen === 'SETUP' && setupStep !== 'SELECT_CLUB' && (
          <LandingMenuScreen
            step={setupStep}
            saveSlots={multiSaveSlots}
            continueSlot={
              multiSaveSlots.find((s) => s.slotId === 'AUTOSAVE') ?? null
            }
            fallbackContinueSummary={
              continueSaveSummary
                ? {
                    clubName: continueSaveSummary.clubName,
                    season: continueSaveSummary.season,
                    currentWeek: continueSaveSummary.currentWeek,
                  }
                : null
            }
            onOpenModeSelect={() => setSetupStep('SELECT_TUTORIAL')}
            onContinueGame={handleContinueCareer}
            onOpenLoadSlots={() => {
              void listAllCareerSaveSlots().then(setMultiSaveSlots);
              setSetupStep('LOAD_SLOTS');
            }}
            onLoadSlot={handleLoadFromMultiSlot}
            onImportBackupFile={handleImportSave}
            onChooseTutorialChoice={(choice) => {
              setSelectedTutorialChoice(choice);
              setTutorialSession(
                createInteractiveTutorialSession(choice, selectedStartMode, true)
              );
              setSetupStep('SELECT_MODE');
            }}
            onBackToTutorialSelect={() => setSetupStep('SELECT_TUTORIAL')}
            onChooseStartMode={(mode) => {
              setSelectedStartMode(mode);
              setTutorialSession(
                createInteractiveTutorialSession(
                  selectedTutorialChoice,
                  mode,
                  true
                )
              );
              setSetupStep('SELECT_CLUB');
            }}
            onBackToMenu={() => setSetupStep('MENU')}
            onOpenBeginnerGuide={() => setFyiModalOpen(true)}
          />
        )}

        {state.screen === 'SETUP' && setupStep === 'SELECT_CLUB' && (
          <ClubSelectionScreen
            clubs={state.clubs}
            players={state.players}
            coaches={state.coaches}
            formations={state.formations}
            strategies={state.strategies}
            forcedStartMode={selectedStartMode}
            selectedTutorialChoice={selectedTutorialChoice}
            activeHighlightId={activeTutorialHighlightId}
            continueSaveSummary={continueSaveSummary}
            onContinueCareer={handleContinueCareer}
            onBackToModeSelect={() => setSetupStep('SELECT_MODE')}
            onSelectClub={handleSelectClub}
          />
        )}

        {state.screen === 'INAUGURAL_DRAFT_ROOM' &&
          gamerClub &&
          state.inauguralDraftSession && (
            <InauguralDraftRoom
              session={state.inauguralDraftSession}
              userClubId={gamerClub.id}
              activeHighlightId={activeTutorialHighlightId}
              onPickCandidate={handleInauguralPickCandidate}
              onSimToUserTurn={handleInauguralSimToUserTurn}
              onAutoDraftRemaining={handleInauguralAutoDraftRemaining}
              onFinalizeDraft={handleInauguralFinalize}
            />
          )}

        {state.screen === 'INITIAL_DRAFT' && gamerClub && state.draftState && (
          <InitialDraftScreen
            gamerClub={gamerClub}
            clubs={state.clubs}
            players={state.players}
            coaches={state.coaches}
            formations={state.formations}
            strategies={state.strategies}
            draftState={state.draftState}
            onDrawCoaches={handleDrawCoaches}
            onSelectCoachCandidate={handleSelectCoachCandidate}
            onConfirmCoachStage={handleConfirmCoachStage}
            onToggleFormationCandidate={handleToggleFormationCandidate}
            onConfirmFormationStage={handleConfirmFormationStage}
            onToggleStrategyCandidate={handleToggleStrategyCandidate}
            onConfirmStrategyStage={handleConfirmStrategyStage}
            onSelectActiveSlot={handleSelectActiveDraftSlot}
            onDrawTwoClubsForActiveSlot={handleDrawTwoClubsForActiveSlot}
            onPickPlayerForActiveSlot={handlePickPlayerForActiveSlot}
            onAutoFillRemainingSlots={handleAutoFillRemainingSlots}
            onCompleteDraft={handleCompleteDraft}
          />
        )}

        {state.screen === 'DASHBOARD' && gamerClub && (() => {
          const isKickoffReady =
            Boolean(
              (!gamerSquadEligibility || gamerSquadEligibility.isEligible) &&
                lineupReadinessReport.canKickOff
            );
          const officeMappedSubTab: FrontOfficeSubTab =
            officeSubTab === 'CONTRACTS'
              ? 'SKUAD_KONTRAK'
              : officeSubTab === 'TRANSFER'
                ? officeTransferSubTab === 'TRADE'
                  ? 'TRADE'
                  : 'FREE_AGENT'
                : 'NERACA_KAS';

          const homeMatchCard = nextMatchPreview
            ? {
                home: nextMatchPreview.home,
                away: nextMatchPreview.away,
                isRivalry: nextMatchPreview.rivalry.isRivalry,
                rivalryName: nextMatchPreview.rivalry.rivalryName,
                dynamicRivalryTierLabel: nextMatchPreview.dynamicRivalryMod
                  .hasRivalry
                  ? nextMatchPreview.dynamicRivalryMod.highestTierLabel
                  : undefined,
                stadiumName:
                  nextMatchPreview.supporterImpact.homeProfile.stadiumName,
                effectiveAtmosphere: Math.min(
                  100,
                  nextMatchPreview.supporterImpact.effectiveMatchdayAtmosphere +
                    nextMatchPreview.dynamicRivalryMod.stadiumEnergyBoost
                ),
                isFriendly: nextMatchPreview.isFriendly,
              }
            : null;

          const diag = storageDiag;
          const backupDataPanel = (
            <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-4">
              <div className="space-y-1">
                <h3 className="font-display text-base font-extrabold text-white">
                  Cadangan Berkas Karier (IndexedDB)
                </h3>
                <p className="text-xs leading-relaxed text-slate-400">
                  Seluruh progres karier tersimpan otomatis secara asynchronous
                  di IndexedDB perangkat Anda. Simpan atau muat cadangan berkas
                  JSON kapan saja tanpa internet.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Ruang Terpakai
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-extrabold text-emerald-300 tabular-nums">
                    {diag.usedKilobytes.toFixed(1)} KB
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Data Utama
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-slate-100">
                    {diag.hasPrimarySave ? 'Tersimpan' : 'Kosong'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Cadangan
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-slate-100">
                    {diag.hasBackupSave ? 'Siap' : 'Belum Ada'}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleExportOfflineJson}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  Simpan Cadangan ke Perangkat
                </button>
                <button
                  type="button"
                  onClick={() => offlineImportFileRef.current?.click()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 text-xs font-extrabold text-sky-200 transition-colors hover:bg-sky-500/25"
                >
                  Muat Berkas Cadangan
                </button>
                <input
                  ref={offlineImportFileRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    void handleOfflineJsonFileSelected(e);
                  }}
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <label
                  htmlFor="career-backup-text"
                  className="block text-xs font-bold text-slate-200"
                >
                  Atau Tempel Teks Cadangan Data Karier
                </label>
                <textarea
                  id="career-backup-text"
                  rows={3}
                  value={jsonImportText}
                  onChange={(e) => setJsonImportText(e.target.value)}
                  placeholder="Tempel teks cadangan berkas karier di sini..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    void handleApplyOfflineJsonImport(jsonImportText);
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 text-xs font-extrabold text-emerald-200 transition-colors hover:bg-emerald-500/25 sm:w-auto"
                >
                  Pulihkan Data Karier
                </button>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setNewCareerConfirmOpen(true)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 text-xs font-extrabold text-rose-200 transition-colors hover:bg-rose-900/60 sm:w-auto"
                >
                  Mulai Karier Baru
                </button>
              </div>
            </section>
          );

          return (
            <div
              className={`mx-auto max-w-[1200px] space-y-4 px-3 py-4 sm:px-6 sm:py-5 ${
                activeTutorialHighlightId ? 'pb-48' : 'pb-6'
              }`}
            >
              <ContextualTacticsTipBar
                tip={getContextualTacticsTip({
                  screen: 'DASHBOARD',
                  activeTab,
                  squadSubTab,
                  officeSubTab,
                })}
              />
              {/* TAB 1: BERANDA (Tanpa Sub-Tab — 3 Elemen Utama) */}
              {activeTab === 'HOME' && (
                <HomeDashboardTab
                  currentWeek={state.currentWeek}
                  season={state.season}
                  isSeasonFinished={dashboardHudMetrics.isSeasonFinished}
                  gamerClub={gamerClub}
                  nextMatch={homeMatchCard}
                  atmosphere={clubAtmosphere}
                  latestDigest={state.lastWeekMediaDigest ?? null}
                  publishedMediaNews={state.publishedMediaNews ?? []}
                  traitEvolutionEvents={state.lastTraitEvolutionEvents}
                  calendarState={activeCalendarState}
                  conditionalEventState={state.conditionalEventState}
                  avgStamina={dashboardHudMetrics.avgStamina}
                  treasuryCash={activeCbaState?.finances.treasuryCash}
                  rosterQuotaLabel={(() => {
                    const { reserve, youth } = partitionReserveAndYouthRoster(
                      gamerClub.reserveAcademyRoster ?? []
                    );
                    return `${gamerCapReport?.activeRosterCount ?? 25}/25 · R${reserve.length}/20 · Y${youth.length}/18`;
                  })()}
                  activeHighlightId={activeTutorialHighlightId}
                  onConfigureCamp={handleConfigurePreseasonCamp}
                  onAdvanceCalendarWeek={handleAdvanceCalendarWeek}
                  onResolveConditionalChoice={
                    handleResolveConditionalChoiceEvent
                  }
                  onDismissConditionalOutcome={
                    handleDismissConditionalOutcome
                  }
                  onGoToMatchPrep={() => {
                    setActiveTab('SQUAD');
                    setSquadSubTab('LINEUP');
                  }}
                  onEnterOffseason={handleEnterOffseason}
                  onOpenBeginnerGuide={() => setFyiModalOpen(true)}
                  onStartInteractiveTutorial={handleRestartInteractiveTutorial}
                  readinessSummary={computePreMatchReadiness({
                    startingXI: gamerClub.startingXI,
                    players: state.players,
                  })}
                  onAutoFixXI={() => {
                    const fix = computeAutoFixStartingXI({
                      club: gamerClub,
                      players: state.players,
                    });
                    if (fix.swaps.length === 0) {
                      notify('error', 'Tidak ada pengganti bugar yang tersedia di bangku cadangan.');
                      return;
                    }
                    const nextClubs = {
                      ...state.clubs,
                      [gamerClub.id]: {
                        ...gamerClub,
                        startingXI: fix.nextStartingXI,
                        bench: fix.nextBench,
                      },
                    };
                    const nextState = { ...state, clubs: nextClubs };
                    setState(nextState);
                    void persistOfflineCareerSnapshot(nextState);
                    notify(
                      'success',
                      `Auto-Fix XI: ${fix.swaps.map((s) => `${s.outName} (${s.reason}) → ${s.inName}`).join(', ')}`
                    );
                  }}
                  pressArticles={generateQuantumPitchPressArticles({
                    season: state.season,
                    currentWeek: state.currentWeek,
                    matchweek: Math.max(1, Math.min(38, state.currentWeek)),
                    isTransferWindowOpen: Boolean(activeCalendarInfo.isTransferWindowOpen),
                    transferWindowLabel: activeCalendarInfo.transferWindowLabel,
                    isOffseason: false,
                    standings: computeLeagueStandings(state.clubs),
                    clubs: state.clubs,
                    gamerClubId: gamerClub.id,
                    lastWeekResults: state.lastWeekResults,
                    dynastyLedger: dynastyLedgerState,
                    gamerFfpSanction: activeCbaState?.finances.activeFfpSanction,
                  })}
                />
              )}

              {/* TAB 2: SKUAD (4 Sub-Tab) */}
              {activeTab === 'SQUAD' && (
                <div className="space-y-4">
                  <div
                    id="squad-reserve-switch-tabs"
                    className={`grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 transition-all sm:grid-cols-4 ${
                      activeTutorialHighlightId === 'squad-reserve-switch-tabs'
                        ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
                        : ''
                    }`}
                  >
                    {(
                      [
                        { id: 'LINEUP', label: 'Susunan Laga' },
                        { id: 'TACTICS', label: 'Taktik' },
                        { id: 'MAIN_TEAM', label: 'Skuad Utama (25)' },
                        {
                          id: 'RESERVE_ACADEMY',
                          label: 'Tim Cadangan (25)',
                        },
                      ] as const
                    ).map((st) => {
                      const active = squadSubTab === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setSquadSubTab(st.id)}
                          className={`min-h-[48px] rounded-xl px-2 text-[11px] leading-tight transition-all sm:text-xs ${
                            active
                              ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                              : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>

                  {squadSubTab === 'LINEUP' && (
                    <LineupSubSubTabView
                      gamerClub={gamerClub}
                      players={state.players}
                      formations={state.formations}
                      suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
                      activeHighlightId={activeTutorialHighlightId}
                      isReadyToKickoff={isKickoffReady}
                      blockReason={
                        lineupReadinessReport.hardBlockers[0] ?? null
                      }
                      hasLeagueMatch={
                        !dashboardHudMetrics.isSeasonFinished &&
                        (state.currentWeek === 0 ||
                          Boolean(nextMatchPreview?.isFriendly) ||
                          activeCalendarInfo.hasLeagueMatch) &&
                        Boolean(nextMatchPreview)
                      }
                      isFriendlyMatch={
                        state.currentWeek === 0 ||
                        Boolean(nextMatchPreview?.isFriendly)
                      }
                      coachRotationDelegated={Boolean(
                        gamerClub.coachRotationDelegated
                      )}
                      coachRotationEvaluation={gamerCoachRotationPreview}
                      onToggleCoachRotationDelegation={
                        handleToggleCoachRotationDelegation
                      }
                      onApplyCoachRotation={handleApplyCoachRotation}
                      calendarPhaseLabel={`${activeCalendarInfo.displayLabel} · ${activeCalendarInfo.phaseTitle}`}
                      matchLabel={
                        nextMatchPreview
                          ? nextMatchPreview.isFriendly
                            ? `Pra-Musim: ${nextMatchPreview.home.shortName} vs ${nextMatchPreview.away.shortName}`
                            : `Laga ${state.currentWeek}: ${nextMatchPreview.home.shortName} vs ${nextMatchPreview.away.shortName}`
                          : activeCalendarInfo.displayLabel
                      }
                      onStartMatch={handleSimulateCurrentWeek}
                      onAdvanceCalendarWeek={handleAdvanceCalendarWeek}
                      onAutoArrangeBestXI={handleAutoArrangeBestXI}
                      onAutoRepairLineup={handleAutoReplaceUnavailableStarters}
                      onChangeFormation={handleChangeFormation}
                      onSwapPlayers={(
                        playerAId,
                        zoneA,
                        playerBId,
                        zoneB
                      ) => {
                        const xiIdxA = gamerClub.startingXI.indexOf(playerAId);
                        const xiIdxB = gamerClub.startingXI.indexOf(playerBId);
                        const benchIdxA = gamerClub.bench.indexOf(playerAId);
                        const benchIdxB = gamerClub.bench.indexOf(playerBId);
                        if (zoneA === 'XI' && zoneB === 'BENCH' && xiIdxA >= 0 && benchIdxB >= 0) {
                          handleSwapPlayers(
                            { list: 'startingXI', index: xiIdxA },
                            { list: 'bench', index: benchIdxB }
                          );
                          return;
                        }
                        if (zoneA === 'BENCH' && zoneB === 'XI' && benchIdxA >= 0 && xiIdxB >= 0) {
                          handleSwapPlayers(
                            { list: 'bench', index: benchIdxA },
                            { list: 'startingXI', index: xiIdxB }
                          );
                          return;
                        }
                        if (zoneA === 'XI' && zoneB === 'XI' && xiIdxA >= 0 && xiIdxB >= 0) {
                          handleSwapPlayers(
                            { list: 'startingXI', index: xiIdxA },
                            { list: 'startingXI', index: xiIdxB }
                          );
                          return;
                        }
                        if (zoneA === 'BENCH' && zoneB === 'BENCH' && benchIdxA >= 0 && benchIdxB >= 0) {
                          handleSwapPlayers(
                            { list: 'bench', index: benchIdxA },
                            { list: 'bench', index: benchIdxB }
                          );
                          return;
                        }
                        if (zoneA === 'XI' && zoneB === 'RESERVE' && xiIdxA >= 0) {
                          const reserveList = gamerClub.reserveIds ?? [];
                          const resIdxB = reserveList.indexOf(playerBId);
                          if (resIdxB < 0) return;
                          const incoming = state.players[playerBId];
                          if (incoming) {
                            const susp = getPlayerSuspendedRemaining(incoming);
                            const inj = getPlayerInjuredRemaining(incoming);
                            if (susp > 0 || inj > 0) {
                              notify(
                                'error',
                                `${incoming.name} sedang tidak bisa bermain dan tidak dapat dimasukkan ke pemain inti.`
                              );
                              return;
                            }
                          }
                          setState((prev) => {
                            const club = prev.clubs[gamerClub.id];
                            if (!club) return prev;
                            const nextXI = [...club.startingXI];
                            const nextRes = [...(club.reserveIds ?? [])];
                            const outId = nextXI[xiIdxA];
                            const inId = nextRes[resIdxB];
                            if (!outId || !inId) return prev;
                            nextXI[xiIdxA] = inId;
                            nextRes[resIdxB] = outId;
                            return {
                              ...prev,
                              clubs: {
                                ...prev.clubs,
                                [gamerClub.id]: {
                                  ...club,
                                  startingXI: nextXI,
                                  reserveIds: nextRes,
                                },
                              },
                            };
                          });
                          notify(
                            'success',
                            'Susunan pemain inti berhasil diperbarui.'
                          );
                        }
                      }}
                    />
                  )}

                  {squadSubTab === 'TACTICS' && (
                    <TacticsSubSubTabView
                      gamerClub={gamerClub}
                      coach={state.coaches[gamerClub.coachId]}
                      formations={state.formations}
                      strategies={state.strategies}
                      unlockedFormationIds={state.unlockedFormationIds}
                      unlockedStrategyIds={state.unlockedStrategyIds}
                      reserveLeague={state.reserveLeagueState ?? null}
                      activeHighlightId={activeTutorialHighlightId}
                      onChangeFormation={handleChangeFormation}
                      onChangeStrategy={handleChangeStrategy}
                      onChangeReserveDirective={handleChangeReserveDirective}
                    />
                  )}

                  {squadSubTab === 'MAIN_TEAM' && (
                    <AllPlayersSubTab
                      sectionMode="MAIN"
                      gamerClub={gamerClub}
                      players={state.players}
                      cbaRoster={activeCbaState?.roster ?? []}
                      twoWayPlayers={gamerTwoWayPlayers}
                      reserveAcademyRoster={gamerClub.reserveAcademyRoster ?? []}
                      suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
                      onAutoArrangeBestXI={handleAutoArrangeBestXI}
                      onPromoteTwoWay={handlePromoteTwoWay}
                      onDemoteMainToReserve={handleDemoteMainToReserve}
                    />
                  )}

                  {squadSubTab === 'RESERVE_ACADEMY' && (
                    <AllPlayersSubTab
                      sectionMode="RESERVE"
                      gamerClub={gamerClub}
                      players={state.players}
                      cbaRoster={activeCbaState?.roster ?? []}
                      twoWayPlayers={gamerTwoWayPlayers}
                      reserveAcademyRoster={gamerClub.reserveAcademyRoster ?? []}
                      reserveLeague={state.reserveLeagueState ?? null}
                      suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
                      onAutoArrangeBestXI={handleAutoArrangeBestXI}
                      onPromoteTwoWay={handlePromoteTwoWay}
                      onCallUpReserveToAcademy={handleCallUpReserveToAcademy}
                      onPromoteReserveToMain={handlePromoteReserveToMain}
                      onReturnTwoWayToReserve={handleReturnTwoWayToReserve}
                      onChangeReserveDirective={handleChangeReserveDirective}
                    />
                  )}
                </div>
              )}

              {/* TAB 3: LAGA */}
              {activeTab === 'MATCH' && (
                <MatchPrepTab
                  currentWeek={state.currentWeek}
                  season={state.season}
                  isSeasonFinished={dashboardHudMetrics.isSeasonFinished}
                  isLiveBroadcastActive={Boolean(activeMatchdayBroadcast)}
                  isReadyToKickoff={isKickoffReady}
                  blockReason={lineupReadinessReport.hardBlockers[0] ?? null}
                  lowStaminaCount={
                    gamerSquadEligibility?.lowStaminaStarterIds.length ?? 0
                  }
                  nextMatch={homeMatchCard}
                  calendarInfo={activeCalendarInfo}
                  onAdvanceCalendarWeek={handleAdvanceCalendarWeek}
                  onStartMatch={handleSimulateCurrentWeek}
                  onAutoRepairLineup={handleAutoReplaceUnavailableStarters}
                  onOpenLineup={() => {
                    setActiveTab('SQUAD');
                    setSquadSubTab('LINEUP');
                  }}
                  onOpenTactics={() => {
                    setActiveTab('SQUAD');
                    setSquadSubTab('TACTICS');
                  }}
                  onEnterOffseason={handleEnterOffseason}
                />
              )}

              {/* TAB 4: KOMPETISI (3 Sub-Tab -> Sub-Sub-Tab) */}
              {activeTab === 'STANDINGS' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 sm:grid-cols-4">
                    {(
                      [
                        { id: 'LEAGUE', label: 'Liga Utama' },
                        { id: 'RESERVE', label: 'Liga Cadangan' },
                        { id: 'STATS', label: 'Statistik' },
                        { id: 'WORLD_HOF', label: 'World Hall of Fame' },
                      ] as const
                    ).map((st) => {
                      const active = standingsSubTab === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStandingsSubTab(st.id)}
                          className={`min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                            active
                              ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                              : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>

                  {standingsSubTab === 'LEAGUE' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
                        <button
                          type="button"
                          onClick={() => setLeagueSubSubTab('TABLE')}
                          className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                            leagueSubSubTab === 'TABLE'
                              ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                              : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                          }`}
                        >
                          Klasemen
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeagueSubSubTab('SCHEDULE')}
                          className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                            leagueSubSubTab === 'SCHEDULE'
                              ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                              : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                          }`}
                        >
                          Jadwal &amp; Hasil
                        </button>
                      </div>

                      {leagueSubSubTab === 'TABLE' ? (
                        <div className="space-y-3">
                          <StandingsStatsTab
                            clubs={state.clubs}
                            players={state.players}
                            coaches={state.coaches}
                            formations={state.formations}
                            strategies={state.strategies}
                            fixtures={state.fixtures}
                            currentWeek={state.currentWeek}
                            gamerClubId={gamerClub.id}
                            showStandings
                            showLeaders={false}
                          />
                          {(state.dynamicRivalries ?? []).length > 0 && (
                            <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3 text-[11px] sm:p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  setStandingsRivalryOpen((prev) => !prev)
                                }
                                aria-expanded={standingsRivalryOpen}
                                className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
                              >
                                <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold text-white">
                                  <Flame className="h-3.5 w-3.5 text-rose-400" />
                                  <span>Rivalitas Aktif</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-400">
                                  <span>
                                    {(state.dynamicRivalries ?? []).length} catatan
                                  </span>
                                  {standingsRivalryOpen ? (
                                    <ChevronUp className="h-4 w-4 text-slate-400" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4 text-slate-400" />
                                  )}
                                </span>
                              </button>
                              {standingsRivalryOpen && (
                                <div className="mt-2 space-y-1.5 border-t border-slate-800 pt-2">
                                  {(state.dynamicRivalries ?? [])
                                    .slice(0, 6)
                                    .map((riv) => (
                                      <div
                                        key={riv.id}
                                        className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-2.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                                          <span className="text-[10px] font-bold text-slate-300">
                                            {riv.categoryLabel}
                                          </span>
                                          <span
                                            className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                                              riv.tier === 'FIERCE_DERBY'
                                                ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                                                : riv.tier === 'HEATED'
                                                  ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                                  : 'border-slate-600 bg-slate-800 text-slate-200'
                                            }`}
                                          >
                                            {riv.tierLabel}
                                          </span>
                                        </div>
                                        <div className="mt-1 text-xs font-bold text-white">
                                          {riv.subjectName}
                                        </div>
                                        <div className="mt-0.5 text-[10px] text-slate-400">
                                          {riv.triggerOriginLabel}
                                        </div>
                                        {riv.lastRefereeName && (
                                          <div className="mt-1 text-[10px] font-semibold text-amber-300/90">
                                            Wasit Terakhir: {riv.lastRefereeName}
                                            {riv.lastRefereeCountry
                                              ? ` (${riv.lastRefereeCountry})`
                                              : ''}
                                            {(riv.refereeControversyCount ?? 0) > 0
                                              ? ` · ${riv.refereeControversyCount} insiden disorot`
                                              : ''}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                </div>
                              )}
                            </section>
                          )}
                        </div>
                      ) : (
                        <ScheduleSimulationTab
                          currentWeek={state.currentWeek}
                          gamerClubId={gamerClub.id}
                          clubs={state.clubs}
                          players={state.players}
                          coaches={state.coaches}
                          formations={state.formations}
                          strategies={state.strategies}
                          quantumMatrix={state.quantumMatrix}
                          fixtures={state.fixtures}
                          lastWeekResults={state.lastWeekResults}
                          viewMode="SCHEDULE"
                        />
                      )}
                    </div>
                  )}

                  {standingsSubTab === 'RESERVE' && (() => {
                    const reserveClubEntities = Object.values(state.clubs).map(
                      (c) =>
                        toClubEntity({
                          club: c,
                          coach:
                            state.coaches[c.coachId] ??
                            Object.values(state.coaches)[0],
                          players: state.players,
                          seasonYear: state.season,
                        })
                    );
                    return (
                      <ReserveLeagueSubTab
                        reserveLeague={
                          state.reserveLeagueState ??
                          createInitialReserveLeagueState(
                            reserveClubEntities,
                            2025 + Math.max(1, state.season)
                          )
                        }
                        gamerClubId={gamerClub.id}
                        clubEntities={reserveClubEntities}
                        canPromoteToMain={Boolean(
                          activeCbaState &&
                            activeCbaState.roster.filter(
                              (p) => !p.contract.isTwoWay
                            ).length < CBA_CONSTANTS.ROSTER_MAX &&
                            validateContractSigning({
                              roster: activeCbaState.roster,
                              finances: activeCbaState.finances,
                              offeredSalary:
                                RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY,
                              isBirdRightsExtension: false,
                              isTwoWaySigning: false,
                            }).allowed
                        )}
                        onChangeDirective={handleChangeReserveDirective}
                        onPromoteReserveToMain={handlePromoteReserveToMain}
                      />
                    );
                  })()}

                  {standingsSubTab === 'STATS' && (
                    <div className="space-y-4">
                      <TechStatsLeadersCard
                        clubs={state.clubs}
                        players={state.players}
                        gamerClubId={gamerClub.id}
                      />
                      <HallOfFameTab
                        mode="STATS_ARCHIVE_ONLY"
                        currentSeason={state.season}
                        gamerClubId={gamerClub.id}
                        clubs={state.clubs}
                        leagueHistory={state.leagueHistory}
                        dynastyLedger={dynastyLedgerState}
                      />
                    </div>
                  )}

                  {standingsSubTab === 'WORLD_HOF' && (() => {
                    const liveAwards = computeCalibratedSeasonAwards({
                      season: state.season,
                      players: state.players,
                      clubs: state.clubs,
                      coaches: state.coaches,
                      standings: computeLeagueStandings(state.clubs),
                    });
                    const awardCards = [
                      { title: 'MVP (Player of the Season)', entry: liveAwards.mvp },
                      { title: 'Golden Boot', entry: liveAwards.goldenBoot },
                      { title: 'Playmaker Award', entry: liveAwards.playmaker },
                      { title: 'Golden Glove', entry: liveAwards.goldenGlove },
                      { title: 'Young Player (≤21)', entry: liveAwards.youngPlayer },
                      { title: 'Manager of the Season', entry: liveAwards.managerOfTheSeason },
                    ];
                    return (
                      <div className="space-y-4">
                        <section className="rounded-2xl border border-amber-500/35 bg-slate-900/95 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h2 className="text-sm font-extrabold text-amber-300">
                                Kandidat Penghargaan Musim #{state.season} (Terkalibrasi)
                              </h2>
                              <p className="text-[11px] text-slate-400">
                                Syarat reguler ≥60% laga ({liveAwards.regularMinApps}/{liveAwards.totalLeagueMatches}) · Young Player usia ≤21 &amp; ≥50% laga ({liveAwards.youngMinApps}/{liveAwards.totalLeagueMatches}).
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {awardCards.map(({ title, entry }) => (
                              <div
                                key={title}
                                className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
                                    {title}
                                  </span>
                                  {entry && (
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                        entry.eligible
                                          ? 'bg-emerald-500/15 text-emerald-300'
                                          : 'bg-slate-800 text-slate-400'
                                      }`}
                                    >
                                      {entry.eligible ? 'Memenuhi Syarat' : 'Sementara'}
                                    </span>
                                  )}
                                </div>
                                {entry ? (
                                  <>
                                    <div className="mt-1 truncate text-sm font-extrabold text-white">
                                      {entry.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      {entry.clubName}
                                      {entry.position ? ` · ${entry.position}` : ''}
                                    </div>
                                    <div className="mt-1 font-mono text-[10px] text-emerald-300">
                                      {entry.statSummary}
                                    </div>
                                  </>
                                ) : (
                                  <div className="mt-1 text-[11px] text-slate-500">
                                    Belum ada kandidat memenuhi syarat.
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </section>

                        <HallOfFameTab
                          mode="WORLD_HOF"
                          currentSeason={state.season}
                          gamerClubId={gamerClub.id}
                          clubs={state.clubs}
                          leagueHistory={state.leagueHistory}
                          dynastyLedger={dynastyLedgerState}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 5: KANTOR KLUB (3 Sub-Tab -> Sub-Sub-Tab) */}
              {activeTab === 'OFFICE' && activeCbaState && (
                <div className="space-y-3">
                  {(() => {
                    const coachObj =
                      state.coaches[gamerClub.coachId] ?? Object.values(state.coaches)[0];
                    const sortedTable = computeLeagueStandings(state.clubs);
                    const gamerRankIdx = sortedTable.findIndex(
                      (r) => r.clubId === gamerClub.id
                    );
                    const clubEntityForBrief = coachObj
                      ? toClubEntity({
                          club: gamerClub,
                          coach: coachObj,
                          players: state.players,
                          seasonYear: state.season,
                        })
                      : null;
                    if (!clubEntityForBrief) return null;
                    const clubPlayerIds = new Set([
                      ...gamerClub.startingXI,
                      ...gamerClub.bench,
                      ...(gamerClub.reserveIds ?? []),
                    ]);
                    const clubPlayers = Array.from(clubPlayerIds)
                      .map((id) => state.players[id])
                      .filter((p): p is Player => Boolean(p));
                    return (
                      <DirectorBriefingPanel
                        items={generateDirectorBriefings({
                          club: {
                            ...clubEntityForBrief,
                            finances: activeCbaState.finances,
                          },
                          currentMatchweek: Math.max(1, Math.min(38, state.currentWeek)),
                          currentLeagueRank: gamerRankIdx >= 0 ? gamerRankIdx + 1 : 10,
                          isOffseason: false,
                          seasonPlayers: clubPlayers,
                        })}
                      />
                    );
                  })()}
                  {state.activeDispute && (
                    <section className="rounded-2xl border border-amber-500/45 bg-amber-950/25 p-3.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setOfficeDisputeOpen((prev) => !prev)}
                        aria-expanded={officeDisputeOpen}
                        className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                            <AlertTriangle className="h-3 w-3" />
                            <span>
                              Perselisihan Internal · {state.activeDispute.pairLabel}
                            </span>
                          </span>
                          <div className="mt-1 truncate font-display text-sm font-extrabold text-white">
                            {state.activeDispute.title}
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold text-amber-200/80">
                          <span>Pekan {state.activeDispute.startedWeek}</span>
                          {officeDisputeOpen ? (
                            <ChevronUp className="h-4 w-4 text-amber-300" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-amber-300" />
                          )}
                        </span>
                      </button>
                      {officeDisputeOpen && (
                        <div className="mt-2 border-t border-amber-500/25 pt-2.5">
                          <p className="text-xs leading-relaxed text-slate-200">
                            {state.activeDispute.renderedDescription}
                          </p>
                          <div className="mt-3 space-y-2">
                            {state.activeDispute.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  handleResolveInternalDispute(opt.id)
                                }
                                className="flex min-h-[48px] w-full items-center rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 text-left text-xs font-semibold leading-snug text-slate-100 transition-colors hover:border-amber-400/60 hover:bg-slate-800 active:scale-[0.99]"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}
                  {(state.dynamicRivalries ?? []).length > 0 && (
                    <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3 text-[11px] sm:p-4">
                      <button
                        type="button"
                        onClick={() => setOfficeRivalryOpen((prev) => !prev)}
                        aria-expanded={officeRivalryOpen}
                        className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold text-white">
                          <Flame className="h-3.5 w-3.5 text-rose-400" />
                          <span>Rivalitas Aktif</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-400">
                          <span>
                            {(state.dynamicRivalries ?? []).length} catatan
                          </span>
                          {officeRivalryOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </span>
                      </button>
                      {officeRivalryOpen && (
                        <div className="mt-2 space-y-1.5 border-t border-slate-800 pt-2">
                          {(state.dynamicRivalries ?? [])
                            .slice(0, 6)
                            .map((riv) => (
                              <div
                                key={riv.id}
                                className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="text-[10px] font-bold text-slate-300">
                                    {riv.categoryLabel}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                                      riv.tier === 'FIERCE_DERBY'
                                        ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                                        : riv.tier === 'HEATED'
                                          ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                          : 'border-slate-600 bg-slate-800 text-slate-200'
                                    }`}
                                  >
                                    {riv.tierLabel}
                                  </span>
                                </div>
                                <div className="mt-1 text-xs font-bold text-white">
                                  {riv.subjectName}
                                </div>
                                <div className="mt-0.5 text-[10px] text-slate-400">
                                  {riv.triggerOriginLabel}
                                </div>
                                {riv.lastRefereeName && (
                                  <div className="mt-1 text-[10px] font-semibold text-amber-300/90">
                                    Wasit Terakhir: {riv.lastRefereeName}
                                    {riv.lastRefereeCountry
                                      ? ` (${riv.lastRefereeCountry})`
                                      : ''}
                                    {(riv.refereeControversyCount ?? 0) > 0
                                      ? ` · ${riv.refereeControversyCount} insiden disorot`
                                      : ''}
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </section>
                  )}
                  {(lastFinancialLedger ?? state.lastFinancialLedger) && (() => {
                    const activeLedger = lastFinancialLedger ?? state.lastFinancialLedger!;
                    return (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3 text-[11px] sm:p-4">
                      <button
                        type="button"
                        onClick={() => setOfficeCashflowOpen((prev) => !prev)}
                        aria-expanded={officeCashflowOpen}
                        className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="font-display text-xs font-extrabold text-white">
                          Arus Kas Mingguan
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums ${
                              activeLedger.netWeeklyCashDelta >= 0
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {activeLedger.netWeeklyCashDelta >= 0 ? '+' : ''}
                            €{activeLedger.netWeeklyCashDelta.toFixed(2)} Jt
                          </span>
                          {officeCashflowOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </span>
                      </button>
                      {officeCashflowOpen && (
                        <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-800 pt-2 text-[10px]">
                          <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5">
                            <div className="text-slate-400">Tiket Kandang</div>
                            <div className="font-mono font-bold text-emerald-300 tabular-nums">
                              +€{activeLedger.matchdayGateIncome.toFixed(2)} Jt
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5">
                            <div className="text-slate-400">Hak Siar &amp; Sponsor</div>
                            <div className="font-mono font-bold text-emerald-300 tabular-nums">
                              +€{activeLedger.broadcastAndSolidarityIncome.toFixed(2)} Jt
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5">
                            <div className="text-slate-400">Beban Gaji Mingguan</div>
                            <div className="font-mono font-bold text-rose-300 tabular-nums">
                              -€{activeLedger.weeklyWageExpense.toFixed(2)} Jt
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5">
                            <div className="text-slate-400">Fasilitas &amp; Tandang</div>
                            <div className="font-mono font-bold text-rose-300 tabular-nums">
                              -€{activeLedger.facilityAndTravelExpense.toFixed(2)} Jt
                            </div>
                          </div>
                          {activeLedger.luxuryTaxPenalty > 0 && (
                            <div className="col-span-2 flex items-center justify-between rounded-lg border border-amber-500/35 bg-amber-950/25 px-2.5 py-1.5">
                              <span className="font-semibold text-amber-200">
                                Pajak Kemewahan
                              </span>
                              <span className="font-mono font-bold text-amber-300 tabular-nums">
                                -€{activeLedger.luxuryTaxPenalty.toFixed(2)} Jt
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      {(() => {
                        const proj = computeEndOfSeasonCashProjection({
                          treasuryCash: activeCbaState.finances.treasuryCash,
                          currentWeek: state.currentWeek,
                          annualMainWagePayroll: gamerCapReport?.totalCapPayroll ?? 0,
                        });
                        return (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-[11px]">
                            <div>
                              <span className="text-slate-400">
                                Proyeksi Saldo Kas Akhir Musim ({proj.remainingWeeks} pekan):{' '}
                              </span>
                              <span
                                className={`font-mono font-extrabold ${
                                  proj.isHealthy ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                €{proj.projectedEndCash.toFixed(2)}M
                              </span>
                            </div>
                            <span className="rounded border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[9px] font-bold text-sky-200">
                              CBA Cap: Khusus MAIN · Reserve &amp; Youth Cap-Exempt
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                    );
                  })()}
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 sm:grid-cols-4">
                    {(
                      [
                        { id: 'CONTRACTS', label: 'Kontrak', locked: false, hint: '' },
                        {
                          id: 'TRANSFER',
                          label: 'Transfer',
                          locked: !activeCalendarInfo.isTransferWindowOpen,
                          hint: 'Bursa tutup',
                        },
                        {
                          id: 'FINANCE_DATA',
                          label: 'Keuangan & Cap',
                          locked: false,
                          hint: '',
                        },
                        {
                          id: 'CLUB_HOF',
                          label: 'Club Hall of Fame',
                          locked: false,
                          hint: '',
                        },
                      ] as const
                    ).map((st) => {
                      const active = officeSubTab === st.id && !st.locked;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          disabled={st.locked}
                          title={st.locked ? `Terkunci: ${st.hint}` : undefined}
                          onClick={() => {
                            if (!st.locked) setOfficeSubTab(st.id);
                          }}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                            st.locked
                              ? 'cursor-not-allowed border border-dashed border-slate-800 bg-slate-900/40 font-semibold text-slate-500 opacity-50'
                              : active
                                ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                                : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1">
                            {st.locked && <span aria-hidden="true">🔒</span>}
                            <span>{st.label}</span>
                          </span>
                          {st.locked && st.hint && (
                            <span className="text-[9px] font-normal text-slate-500">
                              {st.hint}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {officeSubTab === 'CONTRACTS' && (
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => setOfficeContractSubTab('MAIN')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeContractSubTab === 'MAIN'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Tim Utama
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeContractSubTab('RESERVE')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeContractSubTab === 'RESERVE'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Reserve Team
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeContractSubTab('YOUTH')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeContractSubTab === 'YOUTH'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Evaluasi Youth
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeContractSubTab('COACH')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeContractSubTab === 'COACH'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Pelatih
                      </button>
                    </div>
                  )}

                  {officeSubTab === 'TRANSFER' && activeCalendarInfo.isTransferWindowOpen && (
                    <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
                      <button
                        type="button"
                        onClick={() => setOfficeTransferSubTab('CASH_MARKET')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeTransferSubTab === 'CASH_MARKET'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Beli / Jual
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeTransferSubTab('FREE_AGENT')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeTransferSubTab === 'FREE_AGENT'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Pemain Bebas
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeTransferSubTab('TRADE')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeTransferSubTab === 'TRADE'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Tukar Pemain
                      </button>
                    </div>
                  )}

                  {officeSubTab === 'FINANCE_DATA' && (
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
                      <button
                        type="button"
                        onClick={() => setOfficeFinanceSubTab('CAP')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeFinanceSubTab === 'CAP'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Anggaran Gaji
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficeFinanceSubTab('BACKUP')}
                        className={`min-h-[48px] rounded-xl border px-2 text-xs transition-all ${
                          officeFinanceSubTab === 'BACKUP'
                            ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                            : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                        }`}
                      >
                        Simpan &amp; Muat
                      </button>
                    </div>
                  )}

                  {officeSubTab === 'TRANSFER' &&
                  !activeCalendarInfo.isTransferWindowOpen ? (
                    <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
                      🔒 Bursa transfer sedang tutup. Buka kembali pada periode
                      Pra-Musim (Juli–Agustus) atau Tengah Musim (Januari).
                    </div>
                  ) : officeSubTab === 'TRANSFER' &&
                    officeTransferSubTab === 'CASH_MARKET' ? (
                    <CashTransferMarketTab
                      gamerClubId={gamerClub.id}
                      gamerLeagueRank={
                        Math.max(
                          1,
                          computeLeagueStandings(state.clubs).findIndex(
                            (r) => r.clubId === gamerClub.id
                          ) + 1
                        )
                      }
                      aiClubs={(() => {
                        const rows = computeLeagueStandings(state.clubs);
                        const rankMap = new Map(
                          rows.map((r, i) => [r.clubId, i + 1])
                        );
                        return Object.values(state.clubs)
                          .filter((c) => c.id !== gamerClub.id)
                          .map((c) => ({
                            id: c.id,
                            name: c.name,
                            leagueRank: rankMap.get(c.id) ?? 10,
                            cashBalance: c.finances?.treasuryCash ?? 25,
                            roster: buildAiClubDynastyPlayers(c, state.players),
                          }));
                      })()}
                      cbaState={activeCbaState}
                      dynamicRivalries={state.dynamicRivalries ?? []}
                      isTransferWindowOpen={activeCalendarInfo.isTransferWindowOpen}
                      listedPlayerIds={state.listedForSalePlayerIds ?? []}
                      incomingOffers={state.activeCashOffers ?? []}
                      transferHistory={state.cashTransferHistory ?? []}
                      onBuyPlayerCash={handleBuyPlayerCash}
                      onToggleListForSale={handleToggleListPlayerForSale}
                      onQuickSellPlayer={handleQuickSellPlayer}
                      onRespondIncomingOffer={handleRespondIncomingCashOffer}
                    />
                  ) : officeSubTab === 'CONTRACTS' &&
                  officeContractSubTab === 'COACH' ? (
                    <CoachMarketTab
                      gamerClub={gamerClub}
                      clubs={state.clubs}
                      coaches={state.coaches}
                      players={state.players}
                      gamerLeagueRank={Math.max(
                        1,
                        computeLeagueStandings(state.clubs).findIndex(
                          (r) => r.clubId === gamerClub.id
                        ) + 1
                      )}
                      treasuryCash={
                        activeCbaState?.finances?.treasuryCash ??
                        gamerClub.finances?.treasuryCash ??
                        25
                      }
                      history={state.coachMarketHistory ?? []}
                      onFireCoach={handleFireUserCoach}
                      onHireCoach={handleHireUserCoach}
                    />
                  ) : officeSubTab === 'CONTRACTS' &&
                  officeContractSubTab === 'RESERVE' ? (
                    <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-amber-300">
                          {(() => {
                            const { reserve, youth } = partitionReserveAndYouthRoster(
                              gamerClub.reserveAcademyRoster ?? []
                            );
                            return `Kontrak Reserve & Youth (R ${reserve.length}/20 · Y ${youth.length}/18)`;
                          })()}
                        </div>
                        <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          Cap-Exempt (Di luar batas CBA)
                        </span>
                      </div>
                      {(gamerClub.reserveAcademyRoster ?? []).length === 0 ? (
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                          Belum ada pemain di Tim Cadangan.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {(gamerClub.reserveAcademyRoster ?? []).map((rp) => {
                            const ovrDelta = getPlayerSeasonOvrDelta(
                              rp.id,
                              rp.overall
                            );
                            return (
                              <button
                                key={rp.id}
                                type="button"
                                onClick={() => setOfficeReservePreviewId(rp.id)}
                                className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-left transition-colors hover:border-amber-500/40"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="truncate text-xs font-bold text-slate-100">
                                      {rp.name}
                                    </span>
                                    {ovrDelta !== 0 && (
                                      <span
                                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                                          ovrDelta > 0
                                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                            : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                        }`}
                                      >
                                        {ovrDelta > 0
                                          ? `+${ovrDelta}`
                                          : ovrDelta}{' '}
                                        musim ini
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {rp.primaryPosition} · Usia {rp.age} · OVR{' '}
                                    {rp.overall}
                                  </div>
                                </div>
                                <div className="shrink-0 text-right font-mono tabular-nums">
                                  <div className="text-xs font-extrabold text-amber-300">
                                    €{rp.contract.annualSalary.toFixed(2)}M
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {rp.contract.yearsRemaining} thn · Tap profil
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {(() => {
                        const rpPreview = officeReservePreviewId
                          ? (gamerClub.reserveAcademyRoster ?? []).find(
                              (r) => r.id === officeReservePreviewId
                            ) ?? null
                          : null;
                        if (!rpPreview) return null;
                        const simPreview: Player =
                          state.players[rpPreview.id] ??
                          ({
                            id: rpPreview.id,
                            name: rpPreview.name,
                            age: rpPreview.age,
                            nationality: rpPreview.nationality ?? 'Eropa',
                            originClubId: gamerClub.id,
                            currentClubId: gamerClub.id,
                            primaryPos: rpPreview.primaryPosition as PositionCode,
                            secondaryPos: null,
                            baseOvr: rpPreview.overall,
                            overall: rpPreview.overall,
                            potential: rpPreview.potential,
                            shirtNumber: rpPreview.shirtNumber,
                            pace: rpPreview.attributes.pace,
                            shooting: rpPreview.attributes.shooting,
                            passing: rpPreview.attributes.passing,
                            dribbling: rpPreview.attributes.dribbling,
                            defending: rpPreview.attributes.defending,
                            physical: rpPreview.attributes.physical,
                            vision: rpPreview.attributes.vision,
                            heading: rpPreview.attributes.heading,
                            goalkeeping: rpPreview.attributes.goalkeeping,
                            form: 75,
                            stamina: rpPreview.stamina,
                            yellowCards: rpPreview.yellowCardsAccumulated,
                            suspendedWeeks: rpPreview.suspendedMatchesRemaining,
                            injuryWeeks: rpPreview.injuryMatchesRemaining,
                            seasonApps: rpPreview.reserveStats?.appearances ?? 0,
                            seasonGoals: rpPreview.reserveStats?.goals ?? 0,
                            seasonAssists: rpPreview.reserveStats?.assists ?? 0,
                            seasonCleanSheets:
                              rpPreview.reserveStats?.cleanSheets ?? 0,
                            seasonConceded: 0,
                            seasonSaves: 0,
                            seasonKeyDuelsWon: 0,
                            seasonMotmCount: 0,
                            seasonRedCards: 0,
                            seasonH2hDeltaSum: 0,
                            seasonRatingSum: 0,
                            careerAwards: {
                              goldenBoot: 0,
                              playmaker: 0,
                              goldenGlove: 0,
                              ballonDor: 0,
                            },
                            weeksAtClub:
                              (rpPreview.contract.yearsWithClub ?? 0) * 38,
                            traits: rpPreview.traits,
                          } as Player);
                        return (
                          <PlayerProfileModal
                            player={simPreview}
                            roleLabel="Tim Cadangan (Cap-Exempt)"
                            contractInfo={rpPreview.contract}
                            onClose={() => setOfficeReservePreviewId(null)}
                          />
                        );
                      })()}
                    </div>
                  ) : officeSubTab === 'CLUB_HOF' ? (
                    <HallOfFameTab
                      mode="CLUB_HOF"
                      currentSeason={state.season}
                      gamerClubId={gamerClub.id}
                      clubs={state.clubs}
                      leagueHistory={state.leagueHistory}
                      clubHonours={loadClubHonours(gamerClub.id)}
                      dynastyLedger={dynastyLedgerState}
                    />
                  ) : officeSubTab === 'CONTRACTS' &&
                    officeContractSubTab === 'YOUTH' ? (
                    <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-sky-300">
                          Evaluasi Pemain Akademi (Youth) · Cap-Exempt
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Kontrak Youth tidak bisa diperpanjang sebagai Youth (promosi ke Utama atau lepas)
                        </span>
                      </div>
                      {(() => {
                        const youthCandidates = [
                          ...activeCbaState.roster.filter((p) => p.contract.isTwoWay),
                          ...(gamerClub.reserveAcademyRoster ?? [])
                            .filter((rp) => rp.contract.isTwoWay || rp.age <= 20)
                            .map((rp) => ({
                              id: rp.id,
                              name: rp.name,
                              position: rp.primaryPosition,
                              age: rp.age,
                              overall: rp.overall,
                              potential: rp.potential,
                              contract: rp.contract,
                              reserveRef: rp,
                            })),
                        ];
                        if (youthCandidates.length === 0) {
                          return (
                            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                              Belum ada pemain berstatus Youth untuk dievaluasi musim ini.
                            </div>
                          );
                        }
                        const previewYouth = officeReservePreviewId
                          ? youthCandidates.find(
                              (c) => c.id === officeReservePreviewId
                            ) ?? null
                          : null;
                        const previewYouthSim: Player | null = previewYouth
                          ? state.players[previewYouth.id] ??
                            ('reserveRef' in previewYouth && previewYouth.reserveRef
                              ? ({
                                  id: previewYouth.reserveRef.id,
                                  name: previewYouth.reserveRef.name,
                                  age: previewYouth.reserveRef.age,
                                  nationality:
                                    previewYouth.reserveRef.nationality ?? 'Eropa',
                                  originClubId: gamerClub.id,
                                  currentClubId: gamerClub.id,
                                  primaryPos: previewYouth.reserveRef
                                    .primaryPosition as PositionCode,
                                  secondaryPos: null,
                                  baseOvr: previewYouth.reserveRef.overall,
                                  overall: previewYouth.reserveRef.overall,
                                  potential: previewYouth.reserveRef.potential,
                                  shirtNumber: previewYouth.reserveRef.shirtNumber,
                                  pace: previewYouth.reserveRef.attributes.pace,
                                  shooting:
                                    previewYouth.reserveRef.attributes.shooting,
                                  passing:
                                    previewYouth.reserveRef.attributes.passing,
                                  dribbling:
                                    previewYouth.reserveRef.attributes.dribbling,
                                  defending:
                                    previewYouth.reserveRef.attributes.defending,
                                  physical:
                                    previewYouth.reserveRef.attributes.physical,
                                  vision: previewYouth.reserveRef.attributes.vision,
                                  heading:
                                    previewYouth.reserveRef.attributes.heading,
                                  goalkeeping:
                                    previewYouth.reserveRef.attributes.goalkeeping,
                                  form: 75,
                                  stamina: previewYouth.reserveRef.stamina,
                                  yellowCards: 0,
                                  suspendedWeeks: 0,
                                  injuryWeeks: 0,
                                  seasonApps: 0,
                                  seasonGoals: 0,
                                  seasonAssists: 0,
                                  seasonCleanSheets: 0,
                                  seasonConceded: 0,
                                  seasonSaves: 0,
                                  seasonKeyDuelsWon: 0,
                                  seasonMotmCount: 0,
                                  seasonRedCards: 0,
                                  seasonH2hDeltaSum: 0,
                                  seasonRatingSum: 0,
                                  careerAwards: {
                                    goldenBoot: 0,
                                    playmaker: 0,
                                    goldenGlove: 0,
                                    ballonDor: 0,
                                  },
                                  weeksAtClub: 0,
                                  traits: previewYouth.reserveRef.traits,
                                } as Player)
                              : null)
                          : null;
                        return (
                          <>
                            <div className="space-y-1.5">
                              {youthCandidates.map((yp) => {
                                const ovrDelta = getPlayerSeasonOvrDelta(
                                  yp.id,
                                  yp.overall
                                );
                                return (
                                  <button
                                    key={yp.id}
                                    type="button"
                                    onClick={() =>
                                      setOfficeReservePreviewId(yp.id)
                                    }
                                    className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-left transition-colors hover:border-sky-500/40"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5 truncate text-xs font-bold text-slate-100">
                                        <span>{yp.name}</span>
                                        <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[9px] font-bold text-sky-300">
                                          YOUTH
                                        </span>
                                        {ovrDelta !== 0 && (
                                          <span
                                            className={`rounded border px-1 py-0.5 font-mono text-[9px] font-extrabold ${
                                              ovrDelta > 0
                                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                                : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                            }`}
                                          >
                                            {ovrDelta > 0
                                              ? `+${ovrDelta}`
                                              : ovrDelta}{' '}
                                            musim ini
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-slate-400">
                                        {yp.position} · Usia {yp.age} · OVR{' '}
                                        {yp.overall} · Potensi {yp.potential}
                                      </div>
                                    </div>
                                    <div className="shrink-0 text-right font-mono tabular-nums">
                                      <div className="text-xs font-extrabold text-sky-300">
                                        €{yp.contract.annualSalary.toFixed(2)}M
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        Sisa {yp.contract.yearsRemaining} thn · Tap
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            {previewYouth && previewYouthSim && (
                              <PlayerProfileModal
                                player={previewYouthSim}
                                roleLabel="Akademi Muda (Youth · Cap-Exempt)"
                                contractInfo={previewYouth.contract}
                                onClose={() => setOfficeReservePreviewId(null)}
                              />
                            )}
                          </>
                        );
                      })()}
                    </div>
                  ) : officeSubTab === 'FINANCE_DATA' &&
                    officeFinanceSubTab === 'BACKUP' ? (
                    backupDataPanel
                  ) : (
                    <CbaFinanceTab
                      gamerClub={gamerClub}
                      clubs={state.clubs}
                      players={state.players}
                      coach={state.coaches[gamerClub.coachId]}
                      season={state.season}
                      currentWeek={state.currentWeek}
                      isOffseason={false}
                      calendarInfo={activeCalendarInfo}
                      cbaState={activeCbaState}
                      squadMorale={clubAtmosphere.squadMorale}
                      controlledSubTab={officeMappedSubTab}
                      hideInternalSubNav
                      activeHighlightId={activeTutorialHighlightId}
                      onExtendContract={handleExtendContract}
                      onWaivePlayer={handleWaivePlayer}
                      onExerciseTeamOption={handleExerciseRookieTeamOption}
                      onPromoteTwoWay={handlePromoteTwoWay}
                      onDraftProspect={handleDraftProspect}
                      onSimulateDraftUntilUserTurn={
                        handleSimulateDraftUntilUserTurn
                      }
                      onSignProspectTwoWay={handleSignProspectTwoWay}
                      onSignFreeAgent={handleSignFreeAgent}
                      onOfferFreeAgent={handleOfferFreeAgent}
                      onAdvanceFreeAgencyWave={handleAdvanceFreeAgencyWave}
                      onExecuteTrade={handleExecuteCbaTrade}
                      onResolveTeamOption={handleResolveTeamOption}
                      onResignExpiredFa={handleResignExpiredFa}
                      onDismissExpiredFa={handleDismissExpiredFa}
                      onResetCbaFromSquad={handleResetCbaFromSquad}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {state.screen === 'OFFSEASON' &&
          gamerClub &&
          state.offseasonState &&
          activeCbaState && (
            <OffseasonScreen
              gamerClub={gamerClub}
              clubs={state.clubs}
              players={state.players}
              coaches={state.coaches}
              offseasonState={state.offseasonState}
              awardsDisplay={state.offseasonAwardsDisplay}
              offseasonStage={state.offseasonStage}
              cbaState={activeCbaState}
              onProceedToRegenDraft={handleProceedToRegenDraft}
              onSelectReplacementCoach={handleSelectReplacementCoach}
              onDraftProspect={handleDraftProspect}
              onProceedToMarket={handleProceedToMarket}
              onResolveTeamOption={handleResolveTeamOption}
              onResignExpiredFa={handleResignExpiredFa}
              onDismissExpiredFa={handleDismissExpiredFa}
              onSignFreeAgent={handleSignFreeAgent}
              onStartNextSeason={handleStartNextSeason}
            />
          )}

        {state.screen === 'OFFSEASON_DYNASTY_WIZARD' &&
          gamerClub &&
          state.offseasonDynastyWizard &&
          state.offseasonDynastyClubs && (() => {
            const userEntity = state.offseasonDynastyClubs.find(
              (c) => c.id === gamerClub.id
            );
            if (!userEntity) return null;
            const standingsRows = computeLeagueStandings(state.clubs);
            const rankMap = new Map(
              standingsRows.map((r, idx) => [r.clubId, idx + 1])
            );
            const gamerLeagueRank = rankMap.get(gamerClub.id) ?? 10;
            const stage5CbaState = activeCbaState
              ? {
                  ...activeCbaState,
                  roster: userEntity.roster.map((rp) => ({
                    id: rp.id,
                    name: rp.name,
                    age: rp.age,
                    position: rp.primaryPosition,
                    overall: rp.overall,
                    potential: rp.potential,
                    stamina: rp.stamina,
                    contract: rp.contract,
                    traits: rp.traits,
                  })),
                  finances: userEntity.finances,
                }
              : null;
            const stage5CashPanel = stage5CbaState ? (
              <CashTransferMarketTab
                gamerClubId={gamerClub.id}
                gamerLeagueRank={gamerLeagueRank}
                aiClubs={state.offseasonDynastyClubs
                  .filter((c) => c.id !== gamerClub.id)
                  .map((c) => ({
                    id: c.id,
                    name: c.name,
                    leagueRank: rankMap.get(c.id) ?? 10,
                    cashBalance: c.finances?.treasuryCash ?? 25,
                    roster: c.roster.map((rp) => ({
                      id: rp.id,
                      name: rp.name,
                      age: rp.age,
                      position: rp.primaryPosition,
                      overall: rp.overall,
                      potential: rp.potential,
                      stamina: rp.stamina,
                      contract: rp.contract,
                      traits: rp.traits,
                    })),
                  }))}
                cbaState={stage5CbaState}
                dynamicRivalries={state.dynamicRivalries ?? []}
                isTransferWindowOpen
                listedPlayerIds={state.listedForSalePlayerIds ?? []}
                incomingOffers={state.activeCashOffers ?? []}
                transferHistory={state.cashTransferHistory ?? []}
                onBuyPlayerCash={handleBuyPlayerCash}
                onToggleListForSale={handleToggleListPlayerForSale}
                onQuickSellPlayer={handleQuickSellPlayer}
                onRespondIncomingOffer={handleRespondIncomingCashOffer}
              />
            ) : null;
            const stage5CoachPanel = (
              <CoachMarketTab
                gamerClub={{
                  ...gamerClub,
                  coachId: userEntity.coach?.id ?? gamerClub.coachId,
                  finances: userEntity.finances,
                }}
                clubs={state.clubs}
                coaches={state.coaches}
                players={state.players}
                gamerLeagueRank={gamerLeagueRank}
                treasuryCash={userEntity.finances?.treasuryCash ?? 25}
                history={state.coachMarketHistory ?? []}
                onFireCoach={handleFireUserCoach}
                onHireCoach={handleHireUserCoach}
              />
            );
            return (
              <OffseasonDynastyWizard
                wizardState={state.offseasonDynastyWizard}
                userClub={userEntity}
                auditIssues={offseasonAuditIssues}
                cashTransferPanel={stage5CashPanel}
                coachMarketPanel={stage5CoachPanel}
                onAdvanceToAging={handleOffseasonAdvanceToAging}
                onAdvanceToOptions={handleOffseasonAdvanceToOptions}
                onExerciseTeamOption={handleOffseasonExerciseTeamOption}
                onDeclineTeamOption={handleOffseasonDeclineTeamOption}
                onResolveReserveContract={handleOffseasonResolveReserveContract}
                onSwapMainForPromotion={handleOffseasonSwapMainForPromotion}
                onAdvanceToDraft={handleOffseasonAdvanceToDraft}
                onSimDraftUntilUserPick={handleOffseasonSimDraftUntilUserPick}
                onDraftProspect={handleOffseasonDraftProspect}
                onAdvanceToFreeAgency={handleOffseasonAdvanceToFreeAgency}
                onResignBirdPlayer={handleOffseasonResignBirdPlayer}
                onReleaseBirdPlayer={handleOffseasonReleaseBirdPlayer}
                onSignFreeAgent={handleOffseasonSignFreeAgent}
                onAdvanceToAudit={handleOffseasonAdvanceToAudit}
                onQuickSignVeteranMinimum={
                  handleOffseasonQuickSignVeteranMinimum
                }
                onLaunchNewSeason={handleOffseasonLaunchNewSeason}
              />
            );
          })()}
      </main>

      {/* Fixed 5-Tab Mobile Bottom Navigation */}
      {state.screen === 'DASHBOARD' && gamerClub && !activeMatchdayBroadcast && (
        <nav
          aria-label="Navigasi Utama"
          className="shrink-0 z-30 border-t border-slate-800 bg-slate-950/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-[1200px] grid-cols-5 gap-1 px-1.5 py-1">
            {(
              [
                { id: 'HOME', label: 'Beranda', icon: Home },
                { id: 'SQUAD', label: 'Skuad', icon: Users },
                { id: 'MATCH', label: 'Laga', icon: Play },
                { id: 'STANDINGS', label: 'Kompetisi', icon: Trophy },
                { id: 'OFFICE', label: 'Kantor Klub', icon: Briefcase },
              ] as Array<{
                id: DashboardTab;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }>
            ).map((item) => {
              const Icon = item.icon;
              const isMatchLocked =
                item.id === 'MATCH' &&
                !dashboardHudMetrics.isSeasonFinished &&
                !activeCalendarInfo.hasLeagueMatch;
              const active = activeTab === item.id && !isMatchLocked;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isMatchLocked}
                  title={isMatchLocked ? 'Terkunci: Bukan hari laga liga' : undefined}
                  onClick={() => {
                    if (!isMatchLocked) handleSelectTab(item.id);
                  }}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] transition-all ${
                    isMatchLocked
                      ? 'cursor-not-allowed border border-dashed border-slate-800 bg-slate-900/40 font-semibold text-slate-500 opacity-50'
                      : active
                        ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                        : 'border border-slate-700 bg-slate-800/80 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                  }`}
                >
                  <span className="inline-flex items-center gap-0.5">
                    {isMatchLocked ? (
                      <span aria-hidden="true" className="text-[11px]">
                        🔒
                      </span>
                    ) : (
                      <Icon
                        className={`h-4 w-4 ${
                          active ? 'text-white' : 'text-slate-200'
                        }`}
                      />
                    )}
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isMatchLocked && (
                    <span className="text-[8px] font-normal leading-none text-slate-500">
                      Bukan laga
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Siaran & Berita Hari Pertandingan 4 Fase */}
      {activeMatchdayBroadcast && (() => {
        const broadcastFix = state.fixtures.find(
          (f) =>
            f.matchweek === activeMatchdayBroadcast.matchweek &&
            f.homeClubId === activeMatchdayBroadcast.gamerResult.homeClubId &&
            f.awayClubId === activeMatchdayBroadcast.gamerResult.awayClubId
        );
        const extOpp = broadcastFix?.externalOpponentClub;
        const overlayClubs = extOpp
          ? { ...state.clubs, [extOpp.club.id]: extOpp.club }
          : state.clubs;
        const overlayPlayers = extOpp
          ? {
              ...state.players,
              ...Object.fromEntries(extOpp.players.map((p) => [p.id, p])),
            }
          : state.players;
        const overlayCoaches = extOpp
          ? { ...state.coaches, [extOpp.coach.id]: extOpp.coach }
          : state.coaches;
        return (
        <MatchdayBroadcastOverlay
          matchResult={activeMatchdayBroadcast.gamerResult}
          matchweek={activeMatchdayBroadcast.matchweek}
          clubs={overlayClubs}
          players={overlayPlayers}
          preMatchPlayers={activeMatchdayBroadcast.preMatchPlayers}
          gamerClubId={activeMatchdayBroadcast.gamerClubId}
          weeklyMediaDigest={activeMatchdayBroadcast.weeklyMediaDigest}
          publishedMediaNews={state.publishedMediaNews ?? []}
          triggeredQuantumEvents={activeMatchdayBroadcast.triggeredQuantumEvents}
          fixtures={state.fixtures}
          pauseSignal={broadcastPauseSignal}
          onRegisterBackHandler={(fn) => {
            broadcastBackHandlerRef.current = fn;
          }}
          onEnterPostMatch={handleEnterBroadcastPostMatch}
          onEnterMediaPhase={handleEnterBroadcastMediaPhase}
          clubAtmosphere={clubAtmosphere}
          totalCapPayroll={gamerCapReport?.totalCapPayroll}
          onCommitAtmosphere={handleCommitAtmosphere}
          isCoachTouchlineBanned={
            preMatchReadinessPacket?.isCoachTouchlineBanned ??
            ((gamerClub?.coachId
              ? state.coaches[gamerClub.coachId]?.touchlineBanRemaining ?? 0
              : 0) > 0)
          }
          pressConferenceQuestions={state.pendingPressQuestions ?? []}
          flashEvents={(state.conditionalEventState?.activeInfoEvents ?? []).map(
            (ev, idx) => mapResolvedEventToCleanUi(ev, idx)
          )}
          choiceEvent={
            state.conditionalEventState?.activeChoiceEvent
              ? mapResolvedEventToCleanUi(
                  state.conditionalEventState.activeChoiceEvent,
                  0
                )
              : null
          }
          onAnswerPressQuestion={handleAnswerPressConferenceQuestion}
          formations={state.formations}
          strategies={state.strategies}
          coaches={overlayCoaches}
          homeRoster={activeBroadcastPitchLineups.homeRoster}
          awayRoster={activeBroadcastPitchLineups.awayRoster}
          homeStartingXI={activeBroadcastPitchLineups.homeStartingXI}
          awayStartingXI={activeBroadcastPitchLineups.awayStartingXI}
          dualAudioEngineRef={matchDualAudioRef}
          lockedMatchSession={lockedMatchSession}
          onKickoffLockMatch={({
            initialMomentumState,
            initialDisciplineState,
          }) => {
            const gRes = activeMatchdayBroadcast.gamerResult;
            const gClubId = activeMatchdayBroadcast.gamerClubId;
            const isHome = gRes.homeClubId === gClubId;
            const oppId = isHome ? gRes.awayClubId : gRes.homeClubId;
            const oppName = state.clubs[oppId]?.name ?? oppId;
            const resolvedCId = resolveCareerIdForState(state, gClubId);
            const resolvedSeed =
              typeof state.careerSeed === 'number' && state.careerSeed > 0
                ? state.careerSeed
                : generateUniqueCareerSeed(gClubId);
            const gClubObj = state.clubs[gClubId];
            const lineupIds = gClubObj
              ? [
                  ...gClubObj.startingXI.slice(0, 11),
                  ...gClubObj.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
                ]
              : [];
            const lockedRec = lockMatchSessionBeforeKickoff({
              careerId: resolvedCId,
              careerSeed: resolvedSeed,
              calendarWeek: activeCalendarState.currentWeekOfYear,
              userClubId: gClubId,
              opponentClubId: oppId,
              opponentClubName: oppName,
              isHomeMatch: isHome,
              activeLineupIds: lineupIds,
              initialMomentumState,
              initialDisciplineState:
                initialDisciplineState ?? createInitialInMatchDisciplineState(),
            });
            activeLockedRecordRef.current = lockedRec;
            setLockedMatchSession(lockedRec);
            offlineSaveStorage.save(
              LOCKED_BROADCAST_BUNDLE_KEY,
              activeMatchdayBroadcast
            );
            return lockedRec;
          }}
          onCheckpointLockedMatch={(patch) => {
            const currentLock = activeLockedRecordRef.current;
            if (!currentLock) return;
            const nextRec: MatchSessionLockRecord = {
              ...currentLock,
              currentMinute: patch.currentMinute,
              userGoals: patch.userGoals,
              opponentGoals: patch.opponentGoals,
              momentumState: patch.momentumState,
              disciplineState: patch.disciplineState,
              commentaryLog: patch.commentaryLog,
            };
            activeLockedRecordRef.current = nextRec;
            updateMatchSessionCheckpoint(nextRec);
          }}
          onApplyMidMatchIntervention={(updatedResult) => {
            setActiveMatchdayBroadcast((curr) => {
              if (!curr) return curr;
              const nextWeekResults = curr.weekResults.map((r) =>
                r.homeClubId === updatedResult.homeClubId &&
                r.awayClubId === updatedResult.awayClubId
                  ? updatedResult
                  : r
              );
              const nextBundle: ActiveMatchdayBroadcast = {
                ...curr,
                gamerResult: updatedResult,
                weekResults: nextWeekResults,
              };
              if (activeLockedRecordRef.current) {
                offlineSaveStorage.save(LOCKED_BROADCAST_BUNDLE_KEY, nextBundle);
              }
              return nextBundle;
            });
          }}
          onComplete={handleCompleteMatchdayBroadcast}
        />
        );
      })()}

      {/* Panduan Pemula Interaktif Mengambang */}
      {activeTutorialHighlightId && (
        <InteractiveTutorialCard
          session={tutorialSession}
          hasBottomNav={state.screen === 'DASHBOARD'}
          onNext={() => {
            if (activeTutorialStep?.targetRoute === 'CLUB_SELECT') {
              setTutorialSession((prev) => dismissInteractiveTutorial(prev));
              return;
            }
            setTutorialSession((prev) => advanceTutorialStep(prev));
          }}
          onPrev={() => setTutorialSession((prev) => previousTutorialStep(prev))}
          onDismiss={() =>
            setTutorialSession((prev) => dismissInteractiveTutorial(prev))
          }
        />
      )}

      {/* Modal Panduan Lengkap 100 Auto-Tips Manajer */}
      <SystemFyiModal
        open={fyiModalOpen && MANAGER_AUTO_TIPS_100.length > 0}
        onClose={() => setFyiModalOpen(false)}
        onStartInteractiveTutorial={
          state.screen === 'DASHBOARD' ||
          state.screen === 'INAUGURAL_DRAFT_ROOM'
            ? handleRestartInteractiveTutorial
            : undefined
        }
      />

      {/* Modal Konfirmasi Keluar (Tombol Back Fisik Android) */}
      {exitConfirmOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setExitConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Keluar"
            className="safe-bottom w-full max-w-sm space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5 text-center">
              <h2 className="font-display text-lg font-extrabold text-white">
                Keluar dari Permainan?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Keluar dari permainan? Progres karier telah tersimpan otomatis.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitConfirmOpen(false);
                  void exitAndroidApp();
                }}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-500"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Mulai Karier Baru */}
      {newCareerConfirmOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setNewCareerConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Mulai Karier Baru"
            className="safe-bottom w-full max-w-sm space-y-5 rounded-2xl border border-rose-500/40 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5 text-center">
              <h2 className="font-display text-lg font-extrabold text-white">
                Mulai Karier Baru?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Data karier utama dan cadangan otomatis di perangkat ini akan
                dihapus. Pastikan Anda sudah menyimpan cadangan data karier jika
                masih ingin menyimpannya.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNewCareerConfirmOpen(false)}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-500"
              >
                Hapus &amp; Mulai Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Penolakan Kebijakan oleh Presiden Klub */}
      {presidentRejectionModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPresidentRejectionModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keputusan Presiden Klub"
            className="safe-bottom w-full max-w-md space-y-4 rounded-2xl border border-rose-500/45 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-wide text-rose-300">
                  Ditolak Presiden Klub
                </div>
                <h2 className="mt-0.5 font-display text-base font-extrabold text-white">
                  {presidentRejectionModal.actionTitle}
                </h2>
                <div className="mt-1 text-xs font-semibold text-slate-300">
                  Presiden {presidentRejectionModal.presidentName}
                </div>
              </div>
            </div>

            <TraitBadgeList
              traits={presidentRejectionModal.traits}
              variant="compact"
            />

            <p className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs leading-relaxed text-slate-200">
              {presidentRejectionModal.message}
            </p>

            <button
              type="button"
              onClick={() => setPresidentRejectionModal(null)}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
      {/* Modal Ringkasan Tim Cadangan Setelah Fantasy Draft */}
      {postDraftSummaryModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPostDraftSummaryModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Ringkasan Skuad & Tim Cadangan"
            className="safe-bottom w-full max-w-md space-y-4 rounded-2xl border border-emerald-500/45 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                Ringkasan Skuad Lengkap ({postDraftSummaryModal.firstTeamCount}{' '}
                Tim Utama + {postDraftSummaryModal.reserveAcademyCount} Cadangan
                &amp; Akademi)
              </div>
              <h2 className="font-display text-lg font-extrabold text-white">
                {postDraftSummaryModal.userClubName}
              </h2>
              <p className="text-xs text-slate-300">
                Pelatih Kepala: <strong>{postDraftSummaryModal.coachName}</strong>{' '}
                · Seluruh 20 klub telah siap memasuki{' '}
                <strong>Juli Pekan 3 (Pra-Musim)</strong>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center">
                <div className="text-[11px] text-slate-400">Tim Utama</div>
                <div className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300">
                  {postDraftSummaryModal.firstTeamCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center">
                <div className="text-[11px] text-slate-400">
                  Cadangan &amp; Akademi
                </div>
                <div className="mt-0.5 font-mono text-xl font-extrabold text-amber-300">
                  {postDraftSummaryModal.reserveAcademyCount}
                </div>
              </div>
            </div>

            {postDraftSummaryModal.highlightedReserveProspects.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                  Talenta Unggulan Hasil Auto-Draft
                </div>
                <div className="space-y-1.5">
                  {postDraftSummaryModal.highlightedReserveProspects.map(
                    (p, idx) => (
                      <div
                        key={`${p.name}_${idx}`}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {p.position} · Usia {p.age}
                          </div>
                        </div>
                        <div className="shrink-0 font-mono text-xs font-extrabold">
                          <span className="text-amber-300">OVR {p.overall}</span>
                          <span className="mx-1.5 text-slate-600">·</span>
                          <span className="font-sans text-[11px] font-bold text-emerald-300">
                            {getQualitativePotentialLabel(
                              p.overall,
                              p.potential,
                              p.age
                            )}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPostDraftSummaryModal(null)}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              Masuk ke Juli Pekan 3 (Pra-Musim)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
