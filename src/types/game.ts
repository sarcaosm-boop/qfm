// src/types/game.ts

import {
  Player,
  Coach,
  ClubPhilosophyProfile,
  Formation,
  Strategy,
  QuantumMatrix,
  MatchSimulationResult,
  PositionCode,
} from '../engine/quantumEngine';
import {
  ClubState,
  Fixture,
  LeagueHistoryState,
  OffseasonPreparationState,
  AiTransferLog,
  WeeklyLeagueMediaDigest,
} from '../engine/seasonEngine';
import type {
  PlayerContract,
  ClubFinancialSheet,
} from '../engine/cbaCapAndDraftEngine';
import type { ClubAtmosphereState } from '../engine/narrativeAdapter';
import type { ClubEntity, DynastyPlayerEntity } from './dynasty';
import type { OffseasonWizardState } from '../engine/offseasonDynastyEngine';
import type {
  CareerStartMode,
  InauguralDraftSession,
} from '../engine/inauguralDraftEngine';
import type { TraitEvolutionEvent } from '../engine/dynamicTraitsAndSalaryEngine';
import type { SeasonCalendarState } from '../engine/footballCalendarEngine';
import type { ReserveLeagueState } from '../engine/reserveAcademyEngine';
import type {
  ConditionalEventKind,
  ResolvedTriggeredEvent,
} from '../data/conditionalEvents100Engine';
import type { PublishedMediaNewsItem } from '../data/mediaNews100Catalog';
import type {
  ActiveInternalDispute,
  DynamicRivalryRecord,
} from '../engine/disputesAndRivalriesEngine';
import type { ActivePressConferenceQuestion } from '../data/pressConference25Engine';
import type { WeeklyFinancialLedger } from '../engine/organicProgressionAndTraitsEngine';
import type {
  CashTransferTransactionRecord,
  IncomingCashOffer,
} from '../engine/cashTransferMarketEngine';
import type {
  MatchRefereeProfile,
  MatchRefereeScrutinyReport,
} from '../engine/refereeScrutinyEngine';
import type { CoachRotationMatchReport } from '../engine/coachRotationEngine';
import type { CoachMarketEventRecord } from '../engine/coachMarketEngine';

export type {
  TacticalPosition,
  PlayerAttributes,
  DynastyPlayerEntity,
  CoachEntity,
  ClubEntity,
} from './dynasty';

export interface PlayerEntity extends Player {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  vision: number;
  heading: number;
  goalkeeping: number;
  primaryPosition: PositionCode;
  secondaryPositions: PositionCode[];
  shirtNumber: number;
  overall: number;
  potential: number;
  injuryMatchesRemaining: number;
  yellowCardsAccumulated: number;
  suspendedMatchesRemaining: number;
  contract: PlayerContract;
}

export type GameScreen =
  | 'SETUP'
  | 'INITIAL_DRAFT'
  | 'INAUGURAL_DRAFT_ROOM'
  | 'DASHBOARD'
  | 'OFFSEASON'
  | 'OFFSEASON_DYNASTY_WIZARD';
export type DashboardTab =
  | 'HOME'
  | 'SQUAD'
  | 'MATCH'
  | 'STANDINGS'
  | 'OFFICE';
export type OffseasonStage = 'AWARDS_REPORT' | 'REGEN_DRAFT' | 'TRANSFER_MARKET';

export type PreSeasonStage = 1 | 2 | 3 | 4 | 5;

export interface SaveSlotSummary {
  slotKey: string;
  slotIndex: number; // 0 = auto, 1..3 = manual
  clubId: string;
  clubName: string;
  shortName: string;
  season: number;
  currentWeek: number;
  screen: GameScreen;
  rank: number | null;
  avgOvr: number;
  savedAt: string;
}

export interface DraftSlot {
  slotIndex: number; // 0..22
  pos: PositionCode;
  isStarter: boolean; // true for 0..10, false for 11..22
  playerId: string | null;
}

export interface DraftTransactionLog {
  slotNumber: number;
  slotPos: PositionCode;
  sourceClubId: string;
  sourceClubName: string;
  isSelfClub: boolean;
  message: string;
}

export interface InitialDraftState {
  stage: PreSeasonStage;
  coachCandidateIds: string[];
  selectedCoachId: string | null;
  formationCandidateIds: string[];
  selectedFormationIds: string[];
  strategyCandidateIds: string[];
  selectedStrategyIds: string[];
  unassignedGamerOriginPool: Player[];
  draftSlots: DraftSlot[];
  activeSlotIndex: number;
  drawnClubIds: [string, string] | null;
  logs: DraftTransactionLog[];
}

export interface EnrichedAwardCard {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  primaryPos: PositionCode;
  metricLabel: string;
  metricValue: number | string;
  ovrBonus: number;
  secondaryStatText: string;
  appearances?: number;
  totalSeasonMatches?: number;
  minutesPlayed?: number;
  qualificationNote?: string;
}

export interface EnrichedBallonDorCandidate {
  playerId: string;
  playerName: string;
  clubName: string;
  primaryPos: PositionCode;
  indexScore: number;
  statLine: string;
}

export interface EnrichedSeasonAwards {
  goldenBoot: EnrichedAwardCard;
  playmaker: EnrichedAwardCard;
  goldenGlove: EnrichedAwardCard;
  ballonDor: EnrichedAwardCard;
  defenderOfSeason?: EnrichedAwardCard;
  midfielderOfSeason?: EnrichedAwardCard;
  youngPlayerOfSeason?: EnrichedAwardCard;
  managerOfSeason?: {
    coachId: string;
    coachName: string;
    clubId: string;
    clubName: string;
    rank: number;
    pts: number;
    rating: number;
    detail: string;
  };
  teamOfTheSeason?: Array<{
    roleLine: 'GK' | 'DEF' | 'MID' | 'FWD';
    playerId: string;
    playerName: string;
    clubId: string;
    clubName: string;
    shortName: string;
    primaryPos: PositionCode;
    avgRating: number;
    statSummary: string;
  }>;
  clubAwards?: {
    champion: { clubId: string; clubName: string; shortName: string; metricText: string };
    runnerUp: { clubId: string; clubName: string; shortName: string; metricText: string };
    bestAttack: { clubId: string; clubName: string; shortName: string; metricText: string };
    bestDefense: { clubId: string; clubName: string; shortName: string; metricText: string };
    fairPlay: { clubId: string; clubName: string; shortName: string; metricText: string };
    overachiever: { clubId: string; clubName: string; shortName: string; metricText: string };
  };
  ballonDorTop5: EnrichedBallonDorCandidate[];
}

export interface GameState {
  screen: GameScreen;
  season: number;
  currentWeek: number; // 0 = Pra-Musim Friendly, 1..38 = Liga
  coachRotationDelegated?: boolean;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  quantumMatrix: QuantumMatrix;
  fixtures: Fixture[];
  unlockedFormationIds: string[];
  unlockedStrategyIds: string[];
  lastWeekResults: MatchSimulationResult[];
  lastWeekMediaDigest?: WeeklyLeagueMediaDigest | null;
  draftState: InitialDraftState | null;
  offseasonState: OffseasonPreparationState | null;
  offseasonAwardsDisplay?: EnrichedSeasonAwards | null;
  offseasonStage: OffseasonStage;
  offseasonRookieCandidates: Player[];
  offseasonAiRegensDistributed: boolean;
  lastAiTransferLogs: AiTransferLog[];
  leagueHistory: LeagueHistoryState;
  committedMatchweekKeys?: string[];
  offseasonDynastyWizard?: OffseasonWizardState | null;
  offseasonDynastyClubs?: ClubEntity[];
  offseasonLeagueExpiredFA?: DynastyPlayerEntity[];
  careerStartMode?: CareerStartMode;
  inauguralDraftSession?: InauguralDraftSession | null;
  lastTraitEvolutionEvents?: TraitEvolutionEvent[];
  calendarState?: SeasonCalendarState;
  reserveLeagueState?: ReserveLeagueState;
  conditionalEventState?: WeeklyConditionalEventState;
  publishedMediaNews?: PublishedMediaNewsItem[];
  publishedMediaTemplateIds?: string[];
  activeDispute?: ActiveInternalDispute | null;
  lastDisputeWeekByTemplate?: Record<string, number>;
  dynamicRivalries?: DynamicRivalryRecord[];
  usedPressQuestionIds?: string[];
  pendingPressQuestions?: ActivePressConferenceQuestion[];
  lastFinancialLedger?: WeeklyFinancialLedger | null;
  careerSeed?: number;
  careerId?: string;
  cashTransferHistory?: CashTransferTransactionRecord[];
  activeCashOffers?: IncomingCashOffer[];
  listedForSalePlayerIds?: string[];
  recentRefereeScrutinyLog?: MatchRefereeScrutinyReport[];
  refereePool25?: MatchRefereeProfile[];
  refereeLastMatchweekById?: Record<string, number>;
  lastCoachRotationReport?: CoachRotationMatchReport | null;
  coachMarketHistory?: CoachMarketEventRecord[];
  coachLastFiredWeekByClubId?: Record<string, number>;
}

export interface ConditionalEventHistoryItem {
  eventId: string;
  kind: ConditionalEventKind;
  title: string;
  summary: string;
  calendarWeek: number;
  seasonYear: number;
}

export interface ConditionalChoiceOutcomeCard {
  eventId: string;
  title: string;
  chosenLabel: string;
  outcomeSummary: string;
}

export interface WeeklyConditionalEventState {
  activeChoiceEvent: ResolvedTriggeredEvent | null;
  resolvedChoiceOutcome: ConditionalChoiceOutcomeCard | null;
  activeInfoEvents: ResolvedTriggeredEvent[];
  lastTriggeredWeekByEventId: Record<string, number>;
  recentEventHistory: ConditionalEventHistoryItem[];
  totalCalendarWeeksElapsed: number;
}
