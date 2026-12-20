// src/types/game.ts

import {
  Player,
  Coach,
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

export type GameScreen = 'SETUP' | 'INITIAL_DRAFT' | 'DASHBOARD' | 'OFFSEASON';
export type DashboardTab =
  | 'LINEUP'
  | 'TACTICS'
  | 'SQUAD'
  | 'STADIUM'
  | 'SCHEDULE'
  | 'STANDINGS'
  | 'REPORTS'
  | 'AWARDS';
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
  stage: PreSeasonStage; // 2..5 inside INITIAL_DRAFT
  // Stage 2: Coach Gacha (3 drawn, pick 1)
  coachCandidateIds: string[];
  selectedCoachId: string | null;
  // Stage 3: Formation Gacha (5 drawn, pick 3)
  formationCandidateIds: string[];
  selectedFormationIds: string[];
  // Stage 4: Strategy Gacha (4 drawn, pick 2)
  strategyCandidateIds: string[];
  selectedStrategyIds: string[];
  // Stage 5: 23-slot Player Gacha (2 clubs drawn per slot)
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
  ballonDorTop5: EnrichedBallonDorCandidate[];
}

export interface GameState {
  screen: GameScreen;
  season: number;
  currentWeek: number; // 1..38
  cp: number;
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
  gachaClubCandidateIds: string[];
  draftState: InitialDraftState | null;
  offseasonState: OffseasonPreparationState | null;
  offseasonAwardsDisplay?: EnrichedSeasonAwards | null;
  offseasonStage: OffseasonStage;
  offseasonRookieCandidates: Player[];
  offseasonAiRegensDistributed: boolean;
  lastAiTransferLogs: AiTransferLog[];
  leagueHistory: LeagueHistoryState;
  committedMatchweekKeys?: string[];
}
