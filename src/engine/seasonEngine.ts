// src/engine/seasonEngine.ts

import {
  AllTimeHeadToHeadRecord,
  ClubPhilosophyEvaluation,
  ClubPhilosophyProfile,
  ClubSetup,
  Coach,
  EvaluatedPlayerSlot,
  Formation,
  GoalEvent,
  InjuryCauseType,
  InjurySeverityTier,
  MatchPitchAndWeather,
  MatchSimulationResult,
  MatchSimulationResultV3,
  Player,
  PlayerSeasonAwardCandidate,
  PlayerSeasonContext,
  PositionCode,
  PostMatchPlayerConsequence,
  QuantumMatrix,
  QuantumSeasonEventClubInput,
  SeasonAwardKey,
  SeasonAwardResult,
  SeasonHeadToHeadMeeting,
  Strategy,
  TriggeredQuantumSeasonEvent,
  buildBalancedMatchdayBench7,
  computeBalancedSeasonAwards,
  evaluateClubPhilosophyAlignment,
  evaluateClubRivalry,
  evaluateStrictPositionFit,
  evaluateTacticalTriangle,
  getClubPhilosophyProfile,
  getClubSupporterProfile,
  getCoachFormationMastery,
  getCoachTacticMastery,
  getIndonesianPositionLabel,
  isMainSquadTierPlayer,
  prepareSymmetricClubMatchSetup,
  rollQuantumSeasonEvents,
  rollRealisticMatchWeather,
  toMatchSimulationResultV3,
  updateAllTimeHeadToHeadMap,
  updateCoachMasteryAfterMatch,
  validateSelectedTacticalLoadout,
} from './quantumEngine';
import {
  FITNESS_THRESHOLDS,
  computeWeeklyStaminaRecovery,
} from './fitnessSystem';
import {
  CBA_CONSTANTS,
  advanceRosterToNewSeason,
  buildAiClubDynastyPlayers,
  buildClubProportionalFinances,
  enrichPlayerBaselineFields,
  ensureExtendedClubFinances,
  evaluateClubCapStatus,
  processWeeklyClubCashflow,
  resolveClubMarketTier,
  settleLeagueWideLuxuryTaxPool,
  validateContractSigning,
  validateSquadSizeCompliance,
  type ClubFinancialSheet,
  type DraftProspect,
  type DynastyPlayer,
  type FreeAgentListing,
} from './cbaCapAndDraftEngine';
import type { ClubAtmosphereState } from './narrativeAdapter';
import type { DynastyPlayerEntity } from '../types/dynasty';
import {
  computePlayerTraitModifiers,
  type DynamicTrait,
} from './dynamicTraitsAndSalaryEngine';
import { createDraftRookieReserveContract } from './contractRolloverEngine';
import { evaluateSquadPositionNeed } from './cashTransferMarketEngine';
import {
  aggregateCatalogEffectsForIds,
  collectClubActiveCatalogTraitIds,
} from '../data/masterTraits100Catalog';

export interface ClubSeasonTraitTracking {
  playerStats: Record<
    string,
    {
      bigMatchGoals: number;
      seasonRedCards: number;
      seasonYellowCards: number;
      seasonInjuries: number;
      cleanCardStreakMatches: number;
      injuryFreeStreakMatches: number;
      consecutiveStartsWithHighMorale: number;
      consecutiveBenchWeeks?: number;
    }
  >;
  coachStats: {
    winsVsEliteClubs: number;
    calmPressResponsesStreak: number;
    aggressivePressResponsesCount: number;
  };
  presidentStats: {
    consecutiveProfitableCompliantSeasons: number;
    seasonsAboveBoardTarget: number;
  };
}

export interface RecentFormEntry {
  result: 'W' | 'D' | 'L';
  opponentShort: string;
  score: string;
}

export interface ClubSeasonStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface ClubTrophyRecord {
  season: number;
  type:
    | 'LEAGUE_CHAMPION'
    | 'RUNNER_UP'
    | 'BEST_ATTACK'
    | 'BEST_DEFENSE'
    | 'FAIR_PLAY'
    | 'OVERACHIEVER';
  label: string;
  detail: string;
}

export interface ClubState {
  id: string;
  name: string;
  shortName: string;
  league: string;
  isGamer: boolean;
  coachId: string;
  formationId: string;
  tacticId: string;
  selectedFormationIds?: string[];
  selectedTacticIds?: string[];
  consecutiveStrategyWeeks?: number;
  lastStrategyId?: string;
  previousStarterIds?: string[];
  tacticExposureScore?: Record<string, number>;
  reserveIds?: string[];
  reserveAcademyRoster?: DynastyPlayerEntity[];
  captainId?: string;
  viceCaptainId?: string;
  startingXI: string[]; // 11 ID pemain
  bench: string[]; // 12 ID pemain (Total 23 pemain)
  stats: ClubSeasonStats;
  trophyCabinet?: ClubTrophyRecord[];
  initialOvrRank?: number;
  recentForm?: RecentFormEntry[];
  previousRank?: number;
  nextMatchHarmonyBonus?: number;
  nextMatchOvrTempBonus?: number;
  weeksSinceLastEvent?: number;
  marketTier?: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  presidentName?: string;
  presidentTraits?: DynamicTrait[];
  stadiumName?: string;
  stadiumCapacity?: number;
  preferredFormations?: string[];
  clubDNA?: ClubPhilosophyProfile;
  supporterFanaticism?: number;
  finances?: ClubFinancialSheet;
  atmosphere?: ClubAtmosphereState;
  seasonTraitTracking?: ClubSeasonTraitTracking;
  coachRotationDelegated?: boolean;
}

export type MatchType = 'LEAGUE' | 'FRIENDLY';

export interface ExternalFriendlyOpponentBundle {
  club: ClubState;
  coach: Coach;
  players: Player[];
  divisionLabel: string;
}

export interface Fixture {
  id: string;
  matchweek: number;
  matchType?: MatchType;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
  externalOpponentClub?: ExternalFriendlyOpponentBundle;
}

export interface LeagueStandingRow {
  rank: number;
  previousRank: number;
  clubId: string;
  clubName: string;
  shortName: string;
  isGamer: boolean;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  recentForm: RecentFormEntry[];
}

export interface AwardWinnerSummary {
  awardType:
    | 'GOLDEN_BOOT'
    | 'PLAYMAKER'
    | 'GOLDEN_GLOVE'
    | 'BALLON_DOR'
    | 'DEFENDER_OF_SEASON'
    | 'MIDFIELDER_OF_SEASON'
    | 'YOUNG_PLAYER';
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  primaryPos: PositionCode;
  metricLabel: string;
  metricValue: number;
  secondaryStatText: string;
  ovrBonus: number;
  appearances?: number;
  totalSeasonMatches?: number;
  minutesPlayed?: number;
  qualificationNote?: string;
}

export interface ManagerAwardSummary {
  coachId: string;
  coachName: string;
  clubId: string;
  clubName: string;
  rank: number;
  pts: number;
  rating: number;
  detail: string;
}

export interface ClubAwardSummary {
  clubId: string;
  clubName: string;
  shortName: string;
  metricText: string;
}

export interface SeasonClubAwardsSummary {
  champion: ClubAwardSummary;
  runnerUp: ClubAwardSummary;
  topFour: ClubAwardSummary[];
  bestAttack: ClubAwardSummary;
  bestDefense: ClubAwardSummary;
  fairPlay: ClubAwardSummary;
  overachiever: ClubAwardSummary;
}

export interface BestXISlotEntry {
  roleLine: 'GK' | 'DEF' | 'MID' | 'FWD';
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryPos: PositionCode;
  avgRating: number;
  statSummary: string;
}

export interface SeasonAwardsResult {
  goldenBoot: AwardWinnerSummary;
  playmaker: AwardWinnerSummary;
  goldenGlove: AwardWinnerSummary;
  ballonDor: AwardWinnerSummary;
  defenderOfSeason: AwardWinnerSummary;
  midfielderOfSeason: AwardWinnerSummary;
  youngPlayerOfSeason: AwardWinnerSummary;
  managerOfSeason: ManagerAwardSummary;
  teamOfTheSeason: BestXISlotEntry[];
  clubAwards: SeasonClubAwardsSummary;
  ballonDorTop5: Array<{
    playerId: string;
    playerName: string;
    clubName: string;
    primaryPos: PositionCode;
    statLine: string;
    indexScore: number;
  }>;
}

export type SeasonAwardsSummary = SeasonAwardsResult;

export interface MatchHighlightRecord {
  season: number;
  week: number;
  homeClubId: string;
  homeClubName: string;
  homeShortName: string;
  awayClubId: string;
  awayClubName: string;
  awayShortName: string;
  homeGoals: number;
  awayGoals: number;
  margin: number;
  totalGoals: number;
}

export interface SeasonArchiveEntry {
  season: number;
  champion: {
    clubId: string;
    clubName: string;
    shortName: string;
    pts: number;
    won: number;
    drawn: number;
    lost: number;
    gf: number;
    ga: number;
  };
  runnerUp: { clubId: string; clubName: string; shortName: string; pts: number };
  thirdPlace: { clubId: string; clubName: string; shortName: string; pts: number };
  fourthPlace: { clubId: string; clubName: string; shortName: string; pts: number };
  awards: SeasonAwardsResult;
  highestScoringMatch: MatchHighlightRecord | null;
  biggestWinMatch: MatchHighlightRecord | null;
}

export interface AllTimePlayerLeaderboardEntry {
  playerId: string;
  playerName: string;
  primaryPos: PositionCode;
  lastClubId: string;
  lastClubName: string;
  value: number;
  secondaryValue?: number;
}

export interface AllTimeLeagueRecords {
  mostPointsInSeason: {
    value: number;
    clubId: string;
    clubName: string;
    season: number;
  } | null;
  mostWinsInSeason: {
    value: number;
    clubId: string;
    clubName: string;
    season: number;
  } | null;
  mostGoalsInSeason: {
    value: number;
    clubId: string;
    clubName: string;
    season: number;
  } | null;
  fewestConcededInSeason: {
    value: number;
    clubId: string;
    clubName: string;
    season: number;
  } | null;
  biggestWin: MatchHighlightRecord | null;
  highestScoringMatch: MatchHighlightRecord | null;
  topScorers: AllTimePlayerLeaderboardEntry[];
  topAssisters: AllTimePlayerLeaderboardEntry[];
  topCleanSheets: AllTimePlayerLeaderboardEntry[];
  topBallonDor: AllTimePlayerLeaderboardEntry[];
}

export interface ClubSeasonArchiveEntry {
  season: number;
  rank: number;
  pts: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  topScorer: { playerId: string; name: string; goals: number } | null;
  bestPlayer: { playerId: string; name: string; avgRating: number } | null;
  trophies: string[];
}

export interface ClubLegendEntry {
  playerId: string;
  playerName: string;
  primaryPos: PositionCode;
  apps: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  motm: number;
  contributionScore: number;
}

export interface ClubAllTimeRecord {
  clubId: string;
  clubName: string;
  shortName: string;
  titles: number;
  top4Finishes: number;
  seasonsPlayed: number;
  totalPts: number;
  totalWins: number;
  totalDraws: number;
  totalLosses: number;
  totalGf: number;
  totalGa: number;
  bestSeasonPts: { pts: number; season: number } | null;
  bestRank: { rank: number; season: number } | null;
  legendsByPlayerId: Record<string, ClubLegendEntry>;
}

export interface LeagueHistoryState {
  seasonArchives: SeasonArchiveEntry[];
  allTimeLeagueRecords: AllTimeLeagueRecords;
  clubSeasonHistory: Record<string, ClubSeasonArchiveEntry[]>;
  clubAllTimeRecords: Record<string, ClubAllTimeRecord>;
  currentSeasonBiggestWin: MatchHighlightRecord | null;
  currentSeasonHighestScoring: MatchHighlightRecord | null;
  headToHeadHistory?: SeasonHeadToHeadMeeting[];
  allTimeHeadToHead?: Record<string, AllTimeHeadToHeadRecord>;
  committedMatchweekKeys?: string[];
  triggeredQuantumEventIds?: string[];
  seasonSyncState?: SeasonLeagueSyncState;
  allTimeHallOfFameMilestones?: HallOfFameMilestone[];
}

export interface RetiredPlayerRecord {
  player: Player;
  clubId: string;
  clubName: string;
}

export interface RetiredCoachRecord {
  oldCoach: Coach;
  newCoach: Coach;
  clubId: string;
  clubName: string;
  isGamerClub: boolean;
}

export interface AgeProgressionRecord {
  playerId: string;
  playerName: string;
  clubId: string;
  oldAge: number;
  newAge: number;
  oldOvr: number;
  newOvr: number;
  deltaOvr: number;
  awardBonusApplied: number;
}

export interface AiTransferLog {
  clubAId: string;
  clubAName: string;
  clubBId: string;
  clubBName: string;
  playerFromA: string;
  playerFromB: string;
  position: PositionCode;
}

export interface OffseasonPreparationState {
  newSeasonNumber: number;
  awards: SeasonAwardsResult;
  standings: LeagueStandingRow[];
  gamerFinalRank: number;
  seasonRevenueEstimate: number;
  ageProgressions: AgeProgressionRecord[];
  retiredPlayers: RetiredPlayerRecord[];
  retiredCoaches: RetiredCoachRecord[];
  gamerCoachRetired: boolean;
  gamerCoachCandidates: Coach[];
  regenPool: Player[];
  gamerRetiredCount: number;
  gamerRookieDraftRoundsRemaining: number;
  isOptionalRookieDraft: boolean;
  updatedPlayers: Record<string, Player>;
  updatedCoaches: Record<string, Coach>;
  updatedClubs: Record<string, ClubState>;
  updatedLeagueHistory?: LeagueHistoryState;
  leagueTaxSettlements?: Record<
    string,
    {
      taxPaid: number;
      taxRebateReceived: number;
      tvPrize: number;
      netEndOfSeasonSettlement: number;
    }
  >;
}

export interface BarterApprovalEvaluation {
  probability: number; // 0.05 - 0.98
  label: 'Sangat Tinggi' | 'Cukup Tinggi' | 'Sedang' | 'Sulit';
  reasonHint: string;
}

const REGEN_POOLS_BY_NATION: Array<{
  nationality: string;
  firstNames: string[];
  lastNames: string[];
}> = [
  {
    nationality: 'Spain',
    firstNames: ['Mateo', 'Hugo', 'Lucas', 'Diego', 'Alvaro', 'Iker', 'Unai', 'Gorka'],
    lastNames: ['Navarro', 'Mendoza', 'Vargas', 'Soler', 'Rios', 'Zubimendi', 'Castillo', 'Paredes'],
  },
  {
    nationality: 'Brazil',
    firstNames: ['Caio', 'Kauã', 'Enzo', 'Vitor', 'Rayan', 'Breno', 'Matheus', 'Joao'],
    lastNames: ['Teixeira', 'Nascimento', 'Oliveira', 'Barbosa', 'Ferreira', 'Cardoso', 'Ribeiro', 'Cunha'],
  },
  {
    nationality: 'France',
    firstNames: ['Lenny', 'Malo', 'Tiago', 'Nolan', 'Sacha', 'Rayan', 'Kylian', 'Enzo'],
    lastNames: ['Laurent', 'Moreau', 'Lefevre', 'Mercier', 'Gautier', 'Badiashile', 'Cherki', 'Diaby'],
  },
  {
    nationality: 'Germany',
    firstNames: ['Lukas', 'Finn', 'Noah', 'Paul', 'Leon', 'Julian', 'Ben', 'Tom'],
    lastNames: ['Bauer', 'Richter', 'Vogt', 'Kramer', 'Brandt', 'Hoffmann', 'Zimmermann', 'Keller'],
  },
  {
    nationality: 'England',
    firstNames: ['Jude', 'Leo', 'Archie', 'Finley', 'Toby', 'Alfie', 'Harvey', 'Myles'],
    lastNames: ['Bellingham', 'Wharton', 'Gray', 'Lewis-Skelly', 'Mainoo', 'Palmer', 'Bynoe', 'Delap'],
  },
  {
    nationality: 'Italy',
    firstNames: ['Lorenzo', 'Mattia', 'Tommaso', 'Alessandro', 'Gabriele', 'Riccardo', 'Edoardo', 'Davide'],
    lastNames: ['Ricci', 'Scalvini', 'Udogie', 'Rovella', 'Baldanzi', 'Casadei', 'Kayode', 'Liberali'],
  },
  {
    nationality: 'Argentina',
    firstNames: ['Thiago', 'Franco', 'Valentin', 'Claudio', 'Facundo', 'Exequiel', 'Luciano', 'Mateo'],
    lastNames: ['Mastantuono', 'Echeverri', 'Carboni', 'Barco', 'Paz', 'Buonanotte', 'Redondo', 'Prestianni'],
  },
  {
    nationality: 'Portugal',
    firstNames: ['Rodrigo', 'Martim', 'Goncalo', 'Afonso', 'Diogo', 'Tomas', 'Joao', 'Tiago'],
    lastNames: ['Quenda', 'Veloso', 'Fernandes', 'Santos', 'Pinheiro', 'Cardoso', 'Simoes', 'Almeida'],
  },
];

const ALL_FORMATION_IDS = [
  '4-3-3-attack',
  '4-3-3-holding',
  '4-2-3-1',
  '4-4-2-flat',
  '4-4-2-diamond',
  '3-5-2',
  '3-4-3',
  '5-3-2',
  '4-1-4-1',
  '4-3-2-1',
  '4-2-2-2',
  '3-4-2-1',
  '3-4-1-2',
  '5-4-1',
  '4-5-1',
];

const ALL_STRATEGY_IDS = [
  'gegenpressing',
  'tiki_taka',
  'counter_attack',
  'wing_play',
  'park_the_bus',
  'total_football',
  'long_ball',
  'catenaccio',
  'overload_midfield',
  'high_line_offside',
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generate38WeekSchedule(clubIds: string[]): Fixture[] {
  const teams = [...clubIds];
  if (teams.length % 2 !== 0) {
    teams.push('BYE');
  }

  const n = teams.length;
  const half = n / 2;
  const firstHalfFixtures: Fixture[] = [];

  for (let round = 0; round < n - 1; round++) {
    const matchweek = round + 1;
    for (let i = 0; i < half; i++) {
      const t1 = teams[i];
      const t2 = teams[n - 1 - i];
      if (t1 === 'BYE' || t2 === 'BYE') continue;

      const isEvenRound = round % 2 === 0;
      const homeClubId = isEvenRound ? t1 : t2;
      const awayClubId = isEvenRound ? t2 : t1;

      firstHalfFixtures.push({
        id: `mw_${matchweek}_${homeClubId}_vs_${awayClubId}`,
        matchweek,
        homeClubId,
        awayClubId,
        played: false,
      });
    }

    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  const secondHalfFixtures: Fixture[] = firstHalfFixtures.map((f) => {
    const mw2 = f.matchweek + (n - 1);
    return {
      id: `mw_${mw2}_${f.awayClubId}_vs_${f.homeClubId}`,
      matchweek: mw2,
      homeClubId: f.awayClubId,
      awayClubId: f.homeClubId,
      played: false,
    };
  });

  return [...firstHalfFixtures, ...secondHalfFixtures];
}

/**
 * Membangun jadwal liga 38 pekan baru secara deterministik berdasarkan tahun musim
 * agar pasangan laga & urutan kandang/tandang berganti segar setiap pergantian musim.
 */
export function buildNewSeasonSchedule38Weeks(
  clubIds: string[],
  seasonYear: number
): Fixture[] {
  const uniqueIds = Array.from(new Set(clubIds));
  if (uniqueIds.length === 0) return [];
  const shift = Math.abs(Math.floor(seasonYear * 3)) % uniqueIds.length;
  const rotated = [
    ...uniqueIds.slice(shift),
    ...uniqueIds.slice(0, shift),
  ];
  const baseFixtures = generate38WeekSchedule(rotated);
  if (seasonYear % 2 === 0) {
    return baseFixtures.map((f) => ({
      ...f,
      id: `s${seasonYear}_mw_${f.matchweek}_${f.awayClubId}_vs_${f.homeClubId}`,
      homeClubId: f.awayClubId,
      awayClubId: f.homeClubId,
      played: false,
    }));
  }
  return baseFixtures.map((f) => ({
    ...f,
    matchType: 'LEAGUE',
    id: `s${seasonYear}_${f.id}`,
    played: false,
  }));
}

const PRESEASON_GUEST_OPPONENTS = [
  { id: 'ext_div2_bristol', name: 'Bristol Harbor FC', shortName: 'BRH', division: 'Divisi II · Championship', nationality: 'England' },
  { id: 'ext_div2_strasbourg', name: 'RC Strasbourg Alsace', shortName: 'STR', division: 'Divisi II · Ligue Challenge', nationality: 'France' },
  { id: 'ext_div2_palermo', name: 'Palermo Sicilia FC', shortName: 'PAL', division: 'Divisi II · Serie Cadetta', nationality: 'Italy' },
  { id: 'ext_div2_stuttgart_ii', name: 'Karlsruhe Athletik', shortName: 'KAR', division: 'Divisi II · 2. Liga', nationality: 'Germany' },
  { id: 'ext_div2_malaga', name: 'Malaga Costa CF', shortName: 'MLG', division: 'Divisi II · Segunda', nationality: 'Spain' },
] as const;

const PRESEASON_GUEST_ROSTER_BLUEPRINT: Array<{ pos: PositionCode; ovrOffset: number; age: number }> = [
  { pos: 'GK', ovrOffset: 1, age: 27 },
  { pos: 'LB', ovrOffset: 0, age: 24 },
  { pos: 'CB', ovrOffset: 2, age: 28 },
  { pos: 'CB', ovrOffset: 1, age: 26 },
  { pos: 'RB', ovrOffset: 0, age: 25 },
  { pos: 'CDM', ovrOffset: 1, age: 27 },
  { pos: 'CM', ovrOffset: 1, age: 25 },
  { pos: 'CAM', ovrOffset: 2, age: 24 },
  { pos: 'LW', ovrOffset: 1, age: 23 },
  { pos: 'RW', ovrOffset: 0, age: 24 },
  { pos: 'ST', ovrOffset: 2, age: 26 },
  { pos: 'GK', ovrOffset: -3, age: 22 },
  { pos: 'CB', ovrOffset: -2, age: 23 },
  { pos: 'LB', ovrOffset: -3, age: 21 },
  { pos: 'CDM', ovrOffset: -2, age: 24 },
  { pos: 'CM', ovrOffset: -2, age: 20 },
  { pos: 'LW', ovrOffset: -3, age: 21 },
  { pos: 'ST', ovrOffset: -2, age: 22 },
];

const GUEST_FIRST_NAMES = [
  'Lucas', 'Mateo', 'Liam', 'Noah', 'Hugo', 'Julian', 'Enzo', 'Marco', 'Oliver',
  'Tobias', 'Jonas', 'David', 'Felix', 'Rayan', 'Theo', 'Bastian', 'Sander', 'Elias',
];
const GUEST_LAST_NAMES = [
  'Mercer', 'Riviere', 'Conti', 'Hoffmann', 'Navarro', 'Vance', 'Morel', 'Sorensen',
  'Lombardi', 'Keller', 'Vidal', 'Pellegrini', 'Bauer', 'Costa', 'Lindholm', 'Alonso',
  'Fontaine', 'Nyman',
];

/**
 * Membangun 1 laga uji coba Pra-Musim (Pekan 0) melawan klub undangan dari divisi lain.
 * Tidak masuk ke tabel 20 klub liga resmi maupun klasemen/statistik penghargaan.
 */
export function createPreSeasonFriendlyFixture(params: {
  season: number;
  gamerClub: ClubState;
  allFormationIds: string[];
  allStrategyIds: string[];
  careerSeed?: number;
}): Fixture {
  const { season, gamerClub, allFormationIds, allStrategyIds } = params;
  const guestMeta =
    PRESEASON_GUEST_OPPONENTS[
      Math.max(0, (season - 1) % PRESEASON_GUEST_OPPONENTS.length)
    ];
  const guestClubId = `${guestMeta.id}_s${season}`;
  const guestCoachId = `coach_${guestClubId}`;
  const formationId =
    allFormationIds.find((id) => id === '4-2-3-1') ?? allFormationIds[0] ?? '4-3-3-attack';
  const tacticId =
    allStrategyIds.find((id) => id === 'counter_attack') ??
    allStrategyIds[0] ??
    'gegenpressing';

  const baseTargetOvr = 72;
  const guestPlayers: Player[] = PRESEASON_GUEST_ROSTER_BLUEPRINT.map((bp, idx) => {
    const pid = `${guestClubId}_p${idx + 1}`;
    const ovr = clamp(baseTargetOvr + bp.ovrOffset, 64, 79);
    const fn = GUEST_FIRST_NAMES[(idx + season * 3) % GUEST_FIRST_NAMES.length];
    const ln = GUEST_LAST_NAMES[(idx * 2 + season) % GUEST_LAST_NAMES.length];
    return enrichPlayerBaselineFields({
      id: pid,
      name: `${fn} ${ln}`,
      age: bp.age,
      nationality: guestMeta.nationality,
      originClubId: guestClubId,
      currentClubId: guestClubId,
      clubId: guestClubId,
      squadTier: 'MAIN',
      matchSharpness: 80,
      primaryPos: bp.pos,
      primaryPosition: bp.pos,
      secondaryPos: null,
      secondaryPositions: [],
      baseOvr: ovr,
      overall: ovr,
      potential: Math.min(84, ovr + 4),
      form: 0,
      morale: 72,
      stamina: 95,
      yellowCards: 0,
      yellowCardsAccumulated: 0,
      suspendedWeeks: 0,
      suspendedMatchesRemaining: 0,
      injuryWeeks: 0,
      injuredMatchesRemaining: 0,
      injuryMatchesRemaining: 0,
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
      weeksAtClub: 52,
    }) as Player;
  });

  const guestCoach: Coach = {
    id: guestCoachId,
    name: `A. Bellucci`,
    nationality: guestMeta.nationality,
    age: 46,
    rating: 73,
    tacticalRating: 72,
    playerDevelopment: 72,
    preferredFormations: [formationId],
    preferredTactic: tacticId,
    aggressionRating: 58,
  };

  const guestClub: ClubState = {
    id: guestClubId,
    name: guestMeta.name,
    shortName: guestMeta.shortName,
    league: guestMeta.division,
    isGamer: false,
    coachId: guestCoachId,
    formationId,
    tacticId,
    selectedFormationIds: [formationId],
    selectedTacticIds: [tacticId],
    consecutiveStrategyWeeks: 2,
    lastStrategyId: tacticId,
    startingXI: guestPlayers.slice(0, 11).map((p) => p.id),
    bench: guestPlayers.slice(11, 18).map((p) => p.id),
    reserveIds: [],
    captainId: guestPlayers[2].id,
    viceCaptainId: guestPlayers[6].id,
    stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    marketTier: 'CHALLENGER',
    supporterFanaticism: 62,
    atmosphere: {
      squadMorale: 72,
      boardConfidence: 70,
      supporterMood: 72,
      suspendedPlayerIds: [],
      recentFormStreak: [],
    },
  };

  return {
    id: `s${season}_mw0_friendly_${gamerClub.id}_vs_${guestClubId}`,
    matchweek: 0,
    matchType: 'FRIENDLY',
    homeClubId: gamerClub.id,
    awayClubId: guestClubId,
    played: false,
    externalOpponentClub: {
      club: guestClub,
      coach: guestCoach,
      players: guestPlayers,
      divisionLabel: guestMeta.division,
    },
  };
}

export function validateStandingsIntegrity(
  stats: ClubState['stats']
): ClubState['stats'] {
  const won = Math.max(0, Math.round(stats.won));
  const drawn = Math.max(0, Math.round(stats.drawn));
  const lost = Math.max(0, Math.round(stats.lost));
  const gf = Math.max(0, Math.round(stats.gf));
  const ga = Math.max(0, Math.round(stats.ga));
  const played = won + drawn + lost;
  const pts = won * 3 + drawn;
  return { played, won, drawn, lost, gf, ga, pts };
}

export function computeLeagueStandings(
  clubs: Record<string, ClubState>,
  fixtures: Fixture[] = []
): LeagueStandingRow[] {
  const rows: LeagueStandingRow[] = Object.values(clubs).map((c) => {
    const clean = validateStandingsIntegrity(c.stats);
    return {
      rank: 0,
      previousRank: c.previousRank ?? 0,
      clubId: c.id,
      clubName: c.name,
      shortName: c.shortName,
      isGamer: c.isGamer,
      played: clean.played,
      won: clean.won,
      drawn: clean.drawn,
      lost: clean.lost,
      gf: clean.gf,
      ga: clean.ga,
      gd: clean.gf - clean.ga,
      pts: clean.pts,
      recentForm: c.recentForm ?? [],
    };
  });

  // Kumpulkan kelompok klub dengan Pts, GD, dan GF sama untuk perhitungan mini-klasemen Head-to-Head
  const playedFixtures = fixtures.filter(
    (f) =>
      f.played &&
      f.matchType !== 'FRIENDLY' &&
      f.matchweek > 0 &&
      typeof f.homeGoals === 'number' &&
      typeof f.awayGoals === 'number'
  );

  const computeHeadToHeadStats = (clubIds: Set<string>) => {
    const map = new Map<string, { pts: number; gd: number; gf: number }>();
    for (const id of clubIds) {
      map.set(id, { pts: 0, gd: 0, gf: 0 });
    }
    for (const f of playedFixtures) {
      if (!clubIds.has(f.homeClubId) || !clubIds.has(f.awayClubId)) continue;
      const hg = f.homeGoals ?? 0;
      const ag = f.awayGoals ?? 0;
      const homeEntry = map.get(f.homeClubId)!;
      const awayEntry = map.get(f.awayClubId)!;

      homeEntry.gf += hg;
      homeEntry.gd += hg - ag;
      awayEntry.gf += ag;
      awayEntry.gd += ag - hg;

      if (hg > ag) {
        homeEntry.pts += 3;
      } else if (ag > hg) {
        awayEntry.pts += 3;
      } else {
        homeEntry.pts += 1;
        awayEntry.pts += 1;
      }
    }
    return map;
  };

  const tieBucketCache = new Map<
    string,
    Map<string, { pts: number; gd: number; gf: number }>
  >();
  if (playedFixtures.length > 0) {
    const groups = new Map<string, Set<string>>();
    for (const r of rows) {
      const key = `${r.pts}|${r.gd}|${r.gf}`;
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(r.clubId);
    }
    for (const [key, idSet] of groups.entries()) {
      if (idSet.size > 1) {
        tieBucketCache.set(key, computeHeadToHeadStats(idSet));
      }
    }
  }

  rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;

    const bucketKey = `${a.pts}|${a.gd}|${a.gf}`;
    const h2hMap = tieBucketCache.get(bucketKey);
    if (h2hMap) {
      const hA = h2hMap.get(a.clubId);
      const hB = h2hMap.get(b.clubId);
      if (hA && hB) {
        if (hB.pts !== hA.pts) return hB.pts - hA.pts;
        if (hB.gd !== hA.gd) return hB.gd - hA.gd;
        if (hB.gf !== hA.gf) return hB.gf - hA.gf;
      }
    }

    return a.clubName.localeCompare(b.clubName);
  });

  rows.forEach((row, idx) => {
    row.rank = idx + 1;
    if (row.previousRank <= 0) {
      row.previousRank = row.rank;
    }
  });

  return rows;
}

export function getInjuryCauseCategoryLabel(
  cause?: InjuryCauseType | string
): string {
  switch (cause) {
    case 'MUSCLE_OVEREXERTION':
      return 'Cedera Otot';
    case 'TACKLE_IMPACT':
      return 'Benturan Tekel';
    case 'PITCH_SLIP_TWIST':
      return 'Lapangan Licin';
    case 'AERIAL_COLLISION':
      return 'Duel Udara';
    default:
      return 'Medis Laga';
  }
}

export function getShortInjuryLabel(
  diagnosis?: string,
  cause?: InjuryCauseType | string
): string {
  if (diagnosis) {
    const lower = diagnosis.toLowerCase();
    if (lower.includes('hamstring')) return 'Hamstring';
    if (lower.includes('engkel') || lower.includes('pergelangan kaki')) return 'Engkel';
    if (lower.includes('lutut') || lower.includes('acl') || lower.includes('meniskus')) return 'Lutut';
    if (lower.includes('betis')) return 'Betis';
    if (lower.includes('paha')) return 'Otot Paha';
    if (lower.includes('selangkangan')) return 'Selangkangan';
    if (lower.includes('bahu')) return 'Bahu';
    if (lower.includes('kepala') || lower.includes('gegar')) return 'Kepala';
    if (lower.includes('punggung')) return 'Punggung';
    if (lower.includes('memar')) return 'Memar';
  }
  switch (cause) {
    case 'MUSCLE_OVEREXERTION':
      return 'Otot';
    case 'TACKLE_IMPACT':
      return 'Tekel';
    case 'PITCH_SLIP_TWIST':
      return 'Tumpuan';
    case 'AERIAL_COLLISION':
      return 'Benturan';
    default:
      return 'Cedera';
  }
}

export function buildSeasonAwardQualificationNote(
  awardKey: SeasonAwardKey,
  thresholdApps: number,
  effectiveMatches: number,
  reliabilityMultiplier?: number,
  eligibilityFallbackLabel?: string
): string {
  const safeMatches = Math.max(1, effectiveMatches);
  const displayThreshold = Math.min(thresholdApps, safeMatches);
  const pct = Math.round((displayThreshold / safeMatches) * 100);
  switch (awardKey) {
    case 'PLAYER_OF_THE_SEASON':
      return `Syarat min. ${displayThreshold}/${safeMatches} laga (${pct}% musim) & pembobotan konsistensi penampilan (×${(reliabilityMultiplier ?? 1).toFixed(2)}).`;
    case 'GOLDEN_BOOT': {
      const tieApps = Math.min(15, safeMatches);
      return `Total gol terbanyak; jika seri, dipecah efisiensi per-90 menit (min. ${tieApps} laga).`;
    }
    case 'PLAYMAKER_AWARD': {
      const tieApps = Math.min(15, safeMatches);
      return `Total assist terbanyak; jika seri, dipecah efisiensi per-90 menit (min. ${tieApps} laga).`;
    }
    case 'BEST_DEFENDER':
      return `Bek dengan syarat min. ${displayThreshold}/${safeMatches} laga (${pct}%), kontribusi intersep/sapuan/blok & bobot konsistensi.`;
    case 'BEST_MIDFIELDER':
      return `Gelandang dengan syarat min. ${displayThreshold}/${safeMatches} laga (${pct}%), kontribusi gol/assist, duel kunci & bobot konsistensi.`;
    case 'GOLDEN_GLOVE':
      return `Kiper dengan syarat min. ${displayThreshold}/${safeMatches} laga (${pct}%), clean sheet, penyelamatan & rasio kebobolan rendah.`;
    case 'YOUNG_PLAYER_OF_THE_SEASON': {
      const ageLabel = eligibilityFallbackLabel ?? 'U-21';
      const fallbackNote =
        eligibilityFallbackLabel === 'U-23'
          ? ' (tidak ada kandidat U-21 yang memenuhi syarat)'
          : '';
      return `Talenta muda (${ageLabel})${fallbackNote} dengan syarat min. ${displayThreshold}/${safeMatches} laga (${pct}%) & bobot konsistensi.`;
    }
    default:
      return `Syarat min. ${displayThreshold}/${safeMatches} laga dengan pembobotan konsistensi.`;
  }
}

export interface LiveSeasonAwardCardItem {
  awardKey: SeasonAwardKey;
  title: string;
  accentCls: string;
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  primaryPos: PositionCode;
  isGamerClub: boolean;
  appearances: number;
  totalSeasonMatches: number;
  minutesPlayed: number;
  summaryStatLine: string;
  qualificationNote: string;
  hasMatchesPlayed: boolean;
}

export function computeLiveSeasonAwardCards(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  standings: LeagueStandingRow[]
): LiveSeasonAwardCardItem[] {
  const rankMap = new Map<string, number>();
  standings.forEach((row) => rankMap.set(row.clubId, row.rank));

  const activePlayers = Object.values(players).filter(
    (p) => p.originClubId !== 'academy' && clubs[p.currentClubId]
  );
  const maxClubPlayed = Math.max(
    0,
    ...Object.values(clubs).map((c) => c.stats.played)
  );
  const effectiveMatches = Math.max(1, maxClubPlayed);

  const candidates: PlayerSeasonAwardCandidate[] = activePlayers.map((p) => {
    const apps = p.seasonApps ?? p.seasonAppearances ?? 0;
    const avgRtg =
      apps > 0 ? (p.seasonRatingSum ?? apps * 6.0) / apps : 6.0;
    return {
      playerId: p.id,
      playerName: p.name,
      clubId: p.currentClubId,
      clubName: clubs[p.currentClubId]?.name ?? p.currentClubId,
      position: p.primaryPos,
      age: p.age,
      appearances: apps,
      minutesPlayed: p.seasonMinutes ?? apps * 80,
      goals: p.seasonGoals ?? 0,
      assists: p.seasonAssists ?? 0,
      cleanSheets: p.seasonCleanSheets ?? 0,
      saves: p.seasonSaves ?? 0,
      interceptions: p.seasonInterceptions ?? 0,
      clearances: p.seasonClearances ?? 0,
      shotsBlocked: p.seasonShotsBlocked ?? 0,
      tacticalHighlights: p.seasonKeyDuelsWon ?? 0,
      avgRating: Number(avgRtg.toFixed(2)),
      motmCount: p.seasonMotmCount ?? 0,
      yellowCards: p.seasonYellowCards ?? p.yellowCards ?? 0,
      redCards: p.seasonRedCards ?? 0,
      blunders: p.seasonBlunders ?? 0,
      goalsConceded: p.seasonConceded ?? 0,
      clubRank: rankMap.get(p.currentClubId) ?? 20,
    };
  });

  const balanced = computeBalancedSeasonAwards(candidates, effectiveMatches);

  const metaByKey: Record<
    SeasonAwardKey,
    { title: string; accentCls: string }
  > = {
    PLAYER_OF_THE_SEASON: {
      title: 'Player of the Season',
      accentCls: 'text-amber-300',
    },
    GOLDEN_BOOT: {
      title: 'Golden Boot',
      accentCls: 'text-emerald-300',
    },
    PLAYMAKER_AWARD: {
      title: 'Playmaker',
      accentCls: 'text-sky-300',
    },
    BEST_DEFENDER: {
      title: 'Best Defender',
      accentCls: 'text-indigo-300',
    },
    BEST_MIDFIELDER: {
      title: 'Best Midfielder',
      accentCls: 'text-violet-300',
    },
    GOLDEN_GLOVE: {
      title: 'Golden Glove',
      accentCls: 'text-teal-300',
    },
    YOUNG_PLAYER_OF_THE_SEASON: {
      title: 'Young Player',
      accentCls: 'text-lime-300',
    },
  };

  return balanced.map((res) => {
    const meta = metaByKey[res.awardKey];
    const winnerPlayer = res.winner ? players[res.winner.playerId] : undefined;
    const club = res.winner ? clubs[res.winner.clubId] : undefined;
    return {
      awardKey: res.awardKey,
      title: meta.title,
      accentCls: meta.accentCls,
      playerId: res.winner?.playerId ?? '',
      playerName:
        maxClubPlayed === 0
          ? 'Menunggu Pekan 1'
          : res.winner?.playerName ?? 'Belum Ada Kandidat',
      clubId: res.winner?.clubId ?? '',
      clubName:
        maxClubPlayed === 0
          ? 'Kompetisi Belum Dimulai'
          : club?.name ?? res.winner?.clubName ?? '-',
      primaryPos: winnerPlayer?.primaryPos ?? 'CM',
      isGamerClub: Boolean(club?.isGamer),
      appearances: res.winner?.appearances ?? 0,
      totalSeasonMatches: 38,
      minutesPlayed: res.winner?.minutesPlayed ?? 0,
      summaryStatLine:
        maxClubPlayed === 0
          ? 'Statistik akan terisi otomatis setelah laga pertama'
          : res.summaryStatLine,
      qualificationNote: buildSeasonAwardQualificationNote(
        res.awardKey,
        res.qualificationThresholdUsed,
        effectiveMatches,
        res.reliabilityMultiplierApplied,
        res.eligibilityFallbackLabel
      ),
      hasMatchesPlayed: maxClubPlayed > 0 && Boolean(res.winner),
    };
  });
}

export function calculateSeasonAwards(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  standings: LeagueStandingRow[],
  coaches: Record<string, Coach> = {}
): SeasonAwardsResult {
  const rankMap = new Map<string, number>();
  standings.forEach((row) => rankMap.set(row.clubId, row.rank));

  const activePlayers = Object.values(players).filter(
    (p) => p.originClubId !== 'academy'
  );

  const avgRatingOf = (p: Player) =>
    p.seasonApps > 0 ? (p.seasonRatingSum ?? p.seasonApps * 6.0) / p.seasonApps : 6.0;

  const sortedScorers = [...activePlayers].sort((a, b) => {
    if (b.seasonGoals !== a.seasonGoals) return b.seasonGoals - a.seasonGoals;
    if ((b.seasonAssists ?? 0) !== (a.seasonAssists ?? 0)) {
      return (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0);
    }
    const ratioA = a.seasonApps > 0 ? a.seasonGoals / a.seasonApps : 0;
    const ratioB = b.seasonApps > 0 ? b.seasonGoals / b.seasonApps : 0;
    if (Math.abs(ratioB - ratioA) > 0.0001) return ratioB - ratioA;
    return (rankMap.get(a.currentClubId) ?? 20) - (rankMap.get(b.currentClubId) ?? 20);
  });
  const bootWinner = sortedScorers[0];

  const sortedPlaymakers = [...activePlayers].sort((a, b) => {
    const assA = a.seasonAssists ?? 0;
    const assB = b.seasonAssists ?? 0;
    if (assB !== assA) return assB - assA;
    const createScoreA =
      (a.seasonKeyDuelsWon ?? 0) * 0.5 + (a.seasonMotmCount ?? 0) * 2 + a.seasonGoals;
    const createScoreB =
      (b.seasonKeyDuelsWon ?? 0) * 0.5 + (b.seasonMotmCount ?? 0) * 2 + b.seasonGoals;
    if (Math.abs(createScoreB - createScoreA) > 0.01) return createScoreB - createScoreA;
    return (rankMap.get(a.currentClubId) ?? 20) - (rankMap.get(b.currentClubId) ?? 20);
  });
  const playmakerWinner = sortedPlaymakers[0];

  const allGKs = activePlayers.filter((p) => p.primaryPos === 'GK');
  const eligibleGKs = allGKs.filter((gk) => gk.seasonApps >= 18);
  const gkPool = eligibleGKs.length > 0 ? eligibleGKs : allGKs;

  const sortedGKs = [...gkPool].sort((a, b) => {
    const gaRateA = a.seasonApps > 0 ? a.seasonConceded / a.seasonApps : 3;
    const gaRateB = b.seasonApps > 0 ? b.seasonConceded / b.seasonApps : 3;
    const gkIndexA =
      a.seasonCleanSheets * 4.0 +
      (a.seasonSaves ?? 0) * 0.25 -
      gaRateA * 6.0 +
      (a.seasonMotmCount ?? 0) * 2.0;
    const gkIndexB =
      b.seasonCleanSheets * 4.0 +
      (b.seasonSaves ?? 0) * 0.25 -
      gaRateB * 6.0 +
      (b.seasonMotmCount ?? 0) * 2.0;
    if (Math.abs(gkIndexB - gkIndexA) > 0.01) return gkIndexB - gkIndexA;
    return (rankMap.get(a.currentClubId) ?? 20) - (rankMap.get(b.currentClubId) ?? 20);
  });
  const gloveWinner = sortedGKs[0];

  const getClubRankPoints = (rank: number): number => {
    if (rank === 1) return 24;
    if (rank === 2) return 17;
    if (rank <= 4) return 11;
    if (rank <= 8) return 5;
    return 0;
  };

  const scorePlayerForSeason = (p: Player): number => {
    const rank = rankMap.get(p.currentClubId) ?? 20;
    const clubPts = getClubRankPoints(rank);
    const isDefOrCdm = ['CB', 'LB', 'RB', 'CDM'].includes(p.primaryPos);

    const attackPts = p.seasonGoals * 2.8 + (p.seasonAssists ?? 0) * 2.2;
    const gkPts =
      p.primaryPos === 'GK'
        ? p.seasonCleanSheets * 3.0 + (p.seasonSaves ?? 0) * 0.22
        : 0;
    const duelControlPts =
      (p.seasonKeyDuelsWon ?? 0) * (isDefOrCdm ? 0.35 : 0.18) +
      (p.seasonApps > 0 ? (p.seasonH2hDeltaSum / p.seasonApps) * 10 : 0);
    const motmPts = (p.seasonMotmCount ?? 0) * 3.2;
    const ratingBonus = Math.max(0, (avgRatingOf(p) - 6.0) * 9.0);
    const disciplinePenalty =
      (p.seasonRedCards ?? 0) * 3.5 + (p.seasonYellowCards ?? p.yellowCards) * 0.3;
    const indivBonus =
      p.id === bootWinner?.id ||
      p.id === gloveWinner?.id ||
      p.id === playmakerWinner?.id
        ? 8
        : 0;

    return Number(
      Math.max(
        0,
        attackPts +
          gkPts +
          duelControlPts +
          motmPts +
          ratingBonus +
          clubPts +
          indivBonus -
          disciplinePenalty
      ).toFixed(1)
    );
  };

  const eligiblePlayers = activePlayers.filter((p) => p.seasonApps >= 10);
  const scoredPool = eligiblePlayers.length > 0 ? eligiblePlayers : activePlayers;

  const scoredCandidates = scoredPool
    .map((p) => {
      const isDefOrCdm = ['CB', 'LB', 'RB', 'CDM'].includes(p.primaryPos);
      const indexScore = scorePlayerForSeason(p);
      const statLine =
        p.primaryPos === 'GK'
          ? `${p.seasonCleanSheets} CS • ${p.seasonSaves ?? 0} Save • Rtg ${avgRatingOf(p).toFixed(2)}`
          : isDefOrCdm
          ? `${p.seasonKeyDuelsWon ?? 0} Duel • ${p.seasonGoals}G ${p.seasonAssists ?? 0}A • Rtg ${avgRatingOf(p).toFixed(2)}`
          : `${p.seasonGoals} Gol • ${p.seasonAssists ?? 0} Assist • Rtg ${avgRatingOf(p).toFixed(2)}`;

      return { player: p, statLine, indexScore };
    })
    .sort((a, b) => b.indexScore - a.indexScore);

  const ballonDorWinner = scoredCandidates[0]?.player ?? bootWinner;
  const ballonDorTopScore = scoredCandidates[0]?.indexScore ?? 0;

  // Defender of the Season (CB, LB, RB)
  const defenders = scoredPool
    .filter((p) => ['CB', 'LB', 'RB'].includes(p.primaryPos))
    .map((p) => {
      const teamGa = clubs[p.currentClubId]?.stats.ga ?? 50;
      const defScore =
        (p.seasonKeyDuelsWon ?? 0) * 0.45 +
        (avgRatingOf(p) - 6.0) * 14 +
        (p.seasonMotmCount ?? 0) * 3.5 +
        p.seasonGoals * 2.5 +
        (p.seasonAssists ?? 0) * 2.0 +
        Math.max(0, 50 - teamGa) * 0.5 -
        (p.seasonRedCards ?? 0) * 4;
      return { p, defScore: Number(defScore.toFixed(1)) };
    })
    .sort((a, b) => b.defScore - a.defScore);
  const defWinner = defenders[0]?.p ?? ballonDorWinner;

  // Midfielder of the Season (CDM, CM, CAM)
  const midfielders = scoredPool
    .filter((p) => ['CDM', 'CM', 'CAM'].includes(p.primaryPos))
    .map((p) => {
      const midScore =
        (p.seasonAssists ?? 0) * 2.8 +
        p.seasonGoals * 2.5 +
        (p.seasonKeyDuelsWon ?? 0) * 0.3 +
        (avgRatingOf(p) - 6.0) * 14 +
        (p.seasonMotmCount ?? 0) * 3.5 +
        getClubRankPoints(rankMap.get(p.currentClubId) ?? 20) * 0.5;
      return { p, midScore: Number(midScore.toFixed(1)) };
    })
    .sort((a, b) => b.midScore - a.midScore);
  const midWinner = midfielders[0]?.p ?? ballonDorWinner;

  // Young Player of the Season (U-23)
  const u23Pool = scoredPool.filter((p) => p.age <= 23);
  const u23Candidates = (u23Pool.length > 0 ? u23Pool : scoredPool)
    .map((p) => ({ p, score: scorePlayerForSeason(p) }))
    .sort((a, b) => b.score - a.score);
  const youngFallbackWinner = u23Candidates[0]?.p ?? ballonDorWinner;

  // Club OVR ranking baseline (live squad average OVR so Season 2+ & Draft stay accurate)
  const clubAvgOvrEntries = Object.values(clubs)
    .map((c) => {
      const ids = Array.from(new Set([...c.startingXI, ...c.bench]));
      const list = ids.map((id) => players[id]).filter(Boolean);
      const top16 = [...list].sort((a, b) => b.baseOvr - a.baseOvr).slice(0, 16);
      const avg =
        top16.length > 0
          ? top16.reduce((acc, p) => acc + p.baseOvr, 0) / top16.length
          : 75;
      return { clubId: c.id, avg };
    })
    .sort((a, b) => b.avg - a.avg);
  const ovrRankMap = new Map<string, number>();
  clubAvgOvrEntries.forEach((entry, idx) => {
    ovrRankMap.set(entry.clubId, idx + 1);
  });

  // Safe empty standings fallback
  const fallbackStanding: LeagueStandingRow = {
    rank: 1,
    previousRank: 1,
    clubId: '',
    clubName: '-',
    shortName: '-',
    isGamer: false,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
    recentForm: [],
  };

  // Club Fair Play & Overachiever & Attack & Defense
  const championRow = standings[0] ?? fallbackStanding;
  const runnerUpRow = standings[1] ?? championRow;
  const topFourRows = standings.length > 0 ? standings.slice(0, 4) : [championRow];

  const bestAttackRow =
    [...standings].sort(
      (a, b) => b.gf - a.gf || b.gd - a.gd || b.pts - a.pts
    )[0] ?? championRow;
  const bestDefenseRow =
    [...standings].sort(
      (a, b) => a.ga - b.ga || b.gd - a.gd || b.pts - a.pts
    )[0] ?? championRow;

  const clubCardPoints = standings.map((row) => {
    const clubPlayers = activePlayers.filter((p) => p.currentClubId === row.clubId);
    const yellows = clubPlayers.reduce(
      (sum, p) => sum + (p.seasonYellowCards ?? p.yellowCards ?? 0),
      0
    );
    const reds = clubPlayers.reduce((sum, p) => sum + (p.seasonRedCards ?? 0), 0);
    return {
      row,
      yellows,
      reds,
      cardPoints: yellows + reds * 3,
    };
  });
  const fairPlayBest = [...clubCardPoints].sort(
    (a, b) => a.cardPoints - b.cardPoints || a.row.rank - b.row.rank
  )[0] ?? { row: championRow, yellows: 0, reds: 0, cardPoints: 0 };

  const overachieverScored = standings
    .map((row) => {
      const expectedRank = ovrRankMap.get(row.clubId) ?? row.rank;
      const gain = expectedRank - row.rank;
      return { row, expectedRank, gain };
    })
    .sort((a, b) => b.gain - a.gain || a.row.rank - b.row.rank);
  const overachieverBest = overachieverScored[0] ?? {
    row: championRow,
    expectedRank: championRow.rank,
    gain: 0,
  };

  // Manager of the Season (prioritize permanent coaches, excluding interim caretakers)
  const managerPool = standings.map((row) => {
    const club = clubs[row.clubId];
    const coach = club ? coaches[club.coachId] : undefined;
    const expectedRank = ovrRankMap.get(row.clubId) ?? row.rank;
    const overGain = Math.max(0, expectedRank - row.rank);
    const mgrScore =
      row.pts * 1.1 +
      (row.rank === 1 ? 18 : row.rank <= 4 ? 8 : 0) +
      overGain * 2.4;
    return {
      club,
      coach,
      row,
      overGain,
      mgrScore,
      isInterim: Boolean(coach?.isInterim),
    };
  });
  const permanentManagers = managerPool.filter((m) => m.coach && !m.isInterim);
  const managerScored = (
    permanentManagers.length > 0 ? permanentManagers : managerPool
  ).sort((a, b) => b.mgrScore - a.mgrScore || a.row.rank - b.row.rank);
  const bestMgr = managerScored[0];

  // Sinkronkan seluruh 7 penghargaan individu dengan mesin pembobotan & syarat kelayakan
  const totalSeasonMatchesForAwards = Math.max(
    1,
    ...standings.map((s) => s.played),
    38
  );
  const balancedCandidates: PlayerSeasonAwardCandidate[] = activePlayers.map(
    (p) => {
      const apps = p.seasonApps ?? p.seasonAppearances ?? 0;
      const avg = avgRatingOf(p);
      return {
        playerId: p.id,
        playerName: p.name,
        clubId: p.currentClubId,
        clubName: clubs[p.currentClubId]?.name ?? p.currentClubId,
        position: p.primaryPos,
        age: p.age,
        appearances: apps,
        minutesPlayed: p.seasonMinutes ?? apps * 80,
        goals: p.seasonGoals ?? 0,
        assists: p.seasonAssists ?? 0,
        cleanSheets: p.seasonCleanSheets ?? 0,
        saves: p.seasonSaves ?? 0,
        interceptions: p.seasonInterceptions ?? 0,
        clearances: p.seasonClearances ?? 0,
        shotsBlocked: p.seasonShotsBlocked ?? 0,
        tacticalHighlights: p.seasonKeyDuelsWon ?? 0,
        avgRating: Number(avg.toFixed(2)),
        motmCount: p.seasonMotmCount ?? 0,
        yellowCards: p.seasonYellowCards ?? p.yellowCards ?? 0,
        redCards: p.seasonRedCards ?? 0,
        blunders: p.seasonBlunders ?? 0,
        goalsConceded: p.seasonConceded ?? 0,
        clubRank: rankMap.get(p.currentClubId) ?? 20,
      };
    }
  );
  const balancedResults = computeBalancedSeasonAwards(
    balancedCandidates,
    totalSeasonMatchesForAwards
  );
  const balancedByKey = new Map<SeasonAwardKey, SeasonAwardResult>();
  for (const r of balancedResults) {
    balancedByKey.set(r.awardKey, r);
  }

  const resolvedPots = balancedByKey.get('PLAYER_OF_THE_SEASON');
  const resolvedBoot = balancedByKey.get('GOLDEN_BOOT');
  const resolvedPlaymaker = balancedByKey.get('PLAYMAKER_AWARD');
  const resolvedDef = balancedByKey.get('BEST_DEFENDER');
  const resolvedMid = balancedByKey.get('BEST_MIDFIELDER');
  const resolvedGlove = balancedByKey.get('GOLDEN_GLOVE');
  const resolvedYoung = balancedByKey.get('YOUNG_PLAYER_OF_THE_SEASON');

  const finalBallonWinner =
    (resolvedPots?.winner ? players[resolvedPots.winner.playerId] : undefined) ??
    ballonDorWinner;
  const finalBootWinner =
    (resolvedBoot?.winner ? players[resolvedBoot.winner.playerId] : undefined) ??
    bootWinner;
  const finalPlaymakerWinner =
    (resolvedPlaymaker?.winner
      ? players[resolvedPlaymaker.winner.playerId]
      : undefined) ?? playmakerWinner;
  const finalDefWinner =
    (resolvedDef?.winner ? players[resolvedDef.winner.playerId] : undefined) ??
    defWinner;
  const finalMidWinner =
    (resolvedMid?.winner ? players[resolvedMid.winner.playerId] : undefined) ??
    midWinner;
  const finalGloveWinner =
    (resolvedGlove?.winner
      ? players[resolvedGlove.winner.playerId]
      : undefined) ?? gloveWinner;
  const finalYoungWinner =
    (resolvedYoung?.winner
      ? players[resolvedYoung.winner.playerId]
      : undefined) ?? youngFallbackWinner;

  // Team of the Season (Best XI: 1 GK, 4 DEF, 3 MID, 3 FWD) — synced with Golden Glove GK
  const byRatingAndScore = (posList: PositionCode[], count: number) => {
    const picked = scoredPool
      .filter((p) => posList.includes(p.primaryPos))
      .sort((a, b) => {
        const diff =
          avgRatingOf(b) * 10 +
          scorePlayerForSeason(b) * 0.35 -
          (avgRatingOf(a) * 10 + scorePlayerForSeason(a) * 0.35);
        return diff;
      })
      .slice(0, count);
    if (picked.length < count) {
      const used = new Set(picked.map((x) => x.id));
      const extras = activePlayers
        .filter((p) => posList.includes(p.primaryPos) && !used.has(p.id))
        .sort((a, b) => b.baseOvr - a.baseOvr)
        .slice(0, count - picked.length);
      picked.push(...extras);
    }
    return picked;
  };

  const toBestXIEntry = (
    p: Player,
    roleLine: BestXISlotEntry['roleLine']
  ): BestXISlotEntry => ({
    roleLine,
    playerId: p.id,
    playerName: p.name,
    clubId: p.currentClubId,
    clubName: clubs[p.currentClubId]?.name ?? p.currentClubId,
    shortName:
      clubs[p.currentClubId]?.shortName ??
      p.currentClubId.slice(0, 3).toUpperCase(),
    primaryPos: p.primaryPos,
    avgRating: Number(avgRatingOf(p).toFixed(2)),
    statSummary:
      roleLine === 'GK'
        ? `${p.seasonCleanSheets} CS · ${p.seasonSaves ?? 0} Sv`
        : `${p.seasonGoals}G · ${p.seasonAssists ?? 0}A`,
  });

  const bestGk = finalGloveWinner
    ? [finalGloveWinner]
    : byRatingAndScore(['GK'], 1);
  const bestDef = byRatingAndScore(['CB', 'LB', 'RB'], 4);
  const bestMid = byRatingAndScore(['CDM', 'CM', 'CAM'], 3);
  const bestFwd = byRatingAndScore(['LW', 'RW', 'CF', 'ST'], 3);

  const teamOfTheSeason: BestXISlotEntry[] = [
    ...bestGk.map((p) => toBestXIEntry(p, 'GK')),
    ...bestDef.map((p) => toBestXIEntry(p, 'DEF')),
    ...bestMid.map((p) => toBestXIEntry(p, 'MID')),
    ...bestFwd.map((p) => toBestXIEntry(p, 'FWD')),
  ];

  const appsOf = (p?: Player) => p?.seasonApps ?? p?.seasonAppearances ?? 0;
  const minsOf = (p?: Player) => p?.seasonMinutes ?? appsOf(p) * 80;

  const emptyAward = (
    awardType: AwardWinnerSummary['awardType'],
    metricLabel: string,
    ovrBonus: number
  ): AwardWinnerSummary => ({
    awardType,
    playerId: '',
    playerName: 'Belum Ada Kandidat',
    clubId: '',
    clubName: '-',
    primaryPos: 'CM',
    metricLabel,
    metricValue: 0,
    secondaryStatText: 'Belum ada statistik musim ini',
    ovrBonus,
    appearances: 0,
    totalSeasonMatches: totalSeasonMatchesForAwards,
    minutesPlayed: 0,
  });

  const syncedBallonDorTop5 =
    resolvedPots?.topRankedCandidates && resolvedPots.topRankedCandidates.length > 0
      ? resolvedPots.topRankedCandidates.map((entry) => ({
          playerId: entry.candidate.playerId,
          playerName: entry.candidate.playerName,
          clubName:
            clubs[entry.candidate.clubId]?.name ?? entry.candidate.clubName,
          primaryPos: (players[entry.candidate.playerId]?.primaryPos ??
            entry.candidate.position) as PositionCode,
          statLine: entry.summaryStatLine,
          indexScore: entry.score,
        }))
      : scoredCandidates.slice(0, 5).map((c) => ({
          playerId: c.player.id,
          playerName: c.player.name,
          clubName: clubs[c.player.currentClubId]?.name ?? c.player.currentClubId,
          primaryPos: c.player.primaryPos,
          statLine: c.statLine,
          indexScore: c.indexScore,
        }));

  const youngAgeLabel = resolvedYoung?.eligibilityFallbackLabel ?? 'U-21';

  return {
    goldenBoot: finalBootWinner
      ? {
          awardType: 'GOLDEN_BOOT',
          playerId: finalBootWinner.id,
          playerName: finalBootWinner.name,
          clubId: finalBootWinner.currentClubId,
          clubName:
            clubs[finalBootWinner.currentClubId]?.name ??
            finalBootWinner.currentClubId,
          primaryPos: finalBootWinner.primaryPos,
          metricLabel: 'Gol',
          metricValue: finalBootWinner.seasonGoals,
          secondaryStatText:
            resolvedBoot?.summaryStatLine ??
            `${finalBootWinner.seasonGoals} Gol • ${finalBootWinner.seasonAssists ?? 0} Assist (${appsOf(finalBootWinner)} Laga)`,
          ovrBonus: 1,
          appearances: appsOf(finalBootWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalBootWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'GOLDEN_BOOT',
            resolvedBoot?.qualificationThresholdUsed ?? 15,
            totalSeasonMatchesForAwards,
            resolvedBoot?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('GOLDEN_BOOT', 'Gol', 1),
    playmaker: finalPlaymakerWinner
      ? {
          awardType: 'PLAYMAKER',
          playerId: finalPlaymakerWinner.id,
          playerName: finalPlaymakerWinner.name,
          clubId: finalPlaymakerWinner.currentClubId,
          clubName:
            clubs[finalPlaymakerWinner.currentClubId]?.name ??
            finalPlaymakerWinner.currentClubId,
          primaryPos: finalPlaymakerWinner.primaryPos,
          metricLabel: 'Assist',
          metricValue: finalPlaymakerWinner.seasonAssists ?? 0,
          secondaryStatText:
            resolvedPlaymaker?.summaryStatLine ??
            `${finalPlaymakerWinner.seasonAssists ?? 0} Assist • ${finalPlaymakerWinner.seasonKeyDuelsWon ?? 0} Duel Kunci`,
          ovrBonus: 1,
          appearances: appsOf(finalPlaymakerWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalPlaymakerWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'PLAYMAKER_AWARD',
            resolvedPlaymaker?.qualificationThresholdUsed ?? 15,
            totalSeasonMatchesForAwards,
            resolvedPlaymaker?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('PLAYMAKER', 'Assist', 1),
    goldenGlove: finalGloveWinner
      ? {
          awardType: 'GOLDEN_GLOVE',
          playerId: finalGloveWinner.id,
          playerName: finalGloveWinner.name,
          clubId: finalGloveWinner.currentClubId,
          clubName:
            clubs[finalGloveWinner.currentClubId]?.name ??
            finalGloveWinner.currentClubId,
          primaryPos: finalGloveWinner.primaryPos,
          metricLabel: 'Clean Sheets',
          metricValue: finalGloveWinner.seasonCleanSheets,
          secondaryStatText:
            resolvedGlove?.summaryStatLine ??
            `${finalGloveWinner.seasonCleanSheets} CS • ${finalGloveWinner.seasonSaves ?? 0} Penyelamatan (${finalGloveWinner.seasonConceded} Kebobolan)`,
          ovrBonus: 1,
          appearances: appsOf(finalGloveWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalGloveWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'GOLDEN_GLOVE',
            resolvedGlove?.qualificationThresholdUsed ?? 23,
            totalSeasonMatchesForAwards,
            resolvedGlove?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('GOLDEN_GLOVE', 'Clean Sheets', 1),
    ballonDor: finalBallonWinner
      ? {
          awardType: 'BALLON_DOR',
          playerId: finalBallonWinner.id,
          playerName: finalBallonWinner.name,
          clubId: finalBallonWinner.currentClubId,
          clubName:
            clubs[finalBallonWinner.currentClubId]?.name ??
            finalBallonWinner.currentClubId,
          primaryPos: finalBallonWinner.primaryPos,
          metricLabel: 'Skor Performa',
          metricValue: resolvedPots?.score ?? ballonDorTopScore,
          secondaryStatText:
            resolvedPots?.summaryStatLine ?? scoredCandidates[0]?.statLine ?? '',
          ovrBonus: 2,
          appearances: appsOf(finalBallonWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalBallonWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'PLAYER_OF_THE_SEASON',
            resolvedPots?.qualificationThresholdUsed ?? 23,
            totalSeasonMatchesForAwards,
            resolvedPots?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('BALLON_DOR', 'Skor Performa', 2),
    defenderOfSeason: finalDefWinner
      ? {
          awardType: 'DEFENDER_OF_SEASON',
          playerId: finalDefWinner.id,
          playerName: finalDefWinner.name,
          clubId: finalDefWinner.currentClubId,
          clubName:
            clubs[finalDefWinner.currentClubId]?.name ??
            finalDefWinner.currentClubId,
          primaryPos: finalDefWinner.primaryPos,
          metricLabel: 'Rating / Duel',
          metricValue: Number(avgRatingOf(finalDefWinner).toFixed(2)),
          secondaryStatText:
            resolvedDef?.summaryStatLine ??
            `${finalDefWinner.seasonKeyDuelsWon ?? 0} Duel Kunci • Rtg ${avgRatingOf(finalDefWinner).toFixed(2)}`,
          ovrBonus: 1,
          appearances: appsOf(finalDefWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalDefWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'BEST_DEFENDER',
            resolvedDef?.qualificationThresholdUsed ?? 23,
            totalSeasonMatchesForAwards,
            resolvedDef?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('DEFENDER_OF_SEASON', 'Rating / Duel', 1),
    midfielderOfSeason: finalMidWinner
      ? {
          awardType: 'MIDFIELDER_OF_SEASON',
          playerId: finalMidWinner.id,
          playerName: finalMidWinner.name,
          clubId: finalMidWinner.currentClubId,
          clubName:
            clubs[finalMidWinner.currentClubId]?.name ??
            finalMidWinner.currentClubId,
          primaryPos: finalMidWinner.primaryPos,
          metricLabel: 'Skor Gelandang',
          metricValue:
            resolvedMid?.score ??
            finalMidWinner.seasonGoals + (finalMidWinner.seasonAssists ?? 0),
          secondaryStatText:
            resolvedMid?.summaryStatLine ??
            `${finalMidWinner.seasonGoals}G ${finalMidWinner.seasonAssists ?? 0}A • Rtg ${avgRatingOf(finalMidWinner).toFixed(2)}`,
          ovrBonus: 1,
          appearances: appsOf(finalMidWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalMidWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'BEST_MIDFIELDER',
            resolvedMid?.qualificationThresholdUsed ?? 23,
            totalSeasonMatchesForAwards,
            resolvedMid?.reliabilityMultiplierApplied
          ),
        }
      : emptyAward('MIDFIELDER_OF_SEASON', 'Skor Gelandang', 1),
    youngPlayerOfSeason: finalYoungWinner
      ? {
          awardType: 'YOUNG_PLAYER',
          playerId: finalYoungWinner.id,
          playerName: finalYoungWinner.name,
          clubId: finalYoungWinner.currentClubId,
          clubName:
            clubs[finalYoungWinner.currentClubId]?.name ??
            finalYoungWinner.currentClubId,
          primaryPos: finalYoungWinner.primaryPos,
          metricLabel: `Skor ${youngAgeLabel}`,
          metricValue: resolvedYoung?.score ?? u23Candidates[0]?.score ?? 0,
          secondaryStatText:
            resolvedYoung?.summaryStatLine ??
            `Usia ${finalYoungWinner.age} thn • ${finalYoungWinner.seasonGoals}G ${finalYoungWinner.seasonAssists ?? 0}A • Rtg ${avgRatingOf(finalYoungWinner).toFixed(2)}`,
          ovrBonus: 1,
          appearances: appsOf(finalYoungWinner),
          totalSeasonMatches: totalSeasonMatchesForAwards,
          minutesPlayed: minsOf(finalYoungWinner),
          qualificationNote: buildSeasonAwardQualificationNote(
            'YOUNG_PLAYER_OF_THE_SEASON',
            resolvedYoung?.qualificationThresholdUsed ?? 19,
            totalSeasonMatchesForAwards,
            resolvedYoung?.reliabilityMultiplierApplied,
            resolvedYoung?.eligibilityFallbackLabel
          ),
        }
      : emptyAward('YOUNG_PLAYER', `Skor ${youngAgeLabel}`, 1),
    managerOfSeason: {
      coachId: bestMgr?.coach?.id ?? bestMgr?.club?.coachId ?? 'coach',
      coachName: bestMgr?.coach?.name ?? 'Pelatih Terbaik',
      clubId: bestMgr?.row.clubId ?? championRow.clubId,
      clubName: bestMgr?.row.clubName ?? championRow.clubName,
      rank: bestMgr?.row.rank ?? 1,
      pts: bestMgr?.row.pts ?? championRow.pts,
      rating: bestMgr?.coach?.rating ?? 82,
      detail: `Finis #${bestMgr?.row.rank ?? 1} (${bestMgr?.row.pts ?? 0} Poin)${
        (bestMgr?.overGain ?? 0) > 0
          ? ` · Naik +${bestMgr.overGain} peringkat`
          : ''
      }`,
    },
    teamOfTheSeason,
    clubAwards: {
      champion: {
        clubId: championRow.clubId,
        clubName: championRow.clubName,
        shortName: championRow.shortName,
        metricText: `${championRow.pts} Poin (${championRow.won}M ${championRow.drawn}S ${championRow.lost}K)`,
      },
      runnerUp: {
        clubId: runnerUpRow.clubId,
        clubName: runnerUpRow.clubName,
        shortName: runnerUpRow.shortName,
        metricText: `${runnerUpRow.pts} Poin · SG ${runnerUpRow.gd >= 0 ? '+' : ''}${runnerUpRow.gd}`,
      },
      topFour: topFourRows.map((r) => ({
        clubId: r.clubId,
        clubName: r.clubName,
        shortName: r.shortName,
        metricText: `#${r.rank} · ${r.pts} Poin`,
      })),
      bestAttack: {
        clubId: bestAttackRow.clubId,
        clubName: bestAttackRow.clubName,
        shortName: bestAttackRow.shortName,
        metricText: `${bestAttackRow.gf} Gol Dicetak`,
      },
      bestDefense: {
        clubId: bestDefenseRow.clubId,
        clubName: bestDefenseRow.clubName,
        shortName: bestDefenseRow.shortName,
        metricText: `${bestDefenseRow.ga} Kebobolan`,
      },
      fairPlay: {
        clubId: fairPlayBest.row.clubId,
        clubName: fairPlayBest.row.clubName,
        shortName: fairPlayBest.row.shortName,
        metricText: `${fairPlayBest.cardPoints} Poin Kartu (${fairPlayBest.yellows}K / ${fairPlayBest.reds}M)`,
      },
      overachiever: {
        clubId: overachieverBest.row.clubId,
        clubName: overachieverBest.row.clubName,
        shortName: overachieverBest.row.shortName,
        metricText:
          overachieverBest.gain > 0
            ? `Prediksi #${overachieverBest.expectedRank} → Finis #${overachieverBest.row.rank} (+${overachieverBest.gain})`
            : `Finis #${overachieverBest.row.rank} (${overachieverBest.row.pts} Poin)`,
      },
    },
    ballonDorTop5: syncedBallonDorTop5,
  };
}

export function calculateMatchTicketRevenue(params: {
  isHomeMatch: boolean;
  supporterMood?: number;
}): number {
  if (!params.isHomeMatch) return 0.15;
  const mood = Math.max(0, Math.min(100, params.supporterMood ?? 75));
  return Math.round((0.65 + (mood / 100) * 0.7) * 100) / 100;
}

export function calculateSeasonPrizeAndTvRevenue(rank: number): number {
  const clampedRank = Math.max(1, Math.min(20, rank));
  // Peringkat #20 = €22.0M, Peringkat #1 = €68.0M
  const revenue = 22.0 + ((20 - clampedRank) / 19) * 46.0;
  return Math.round(revenue * 100) / 100;
}

function estimateSeasonRevenueByRank(rank: number): number {
  return calculateSeasonPrizeAndTvRevenue(rank);
}

function getRetirementProbability(age: number): number {
  if (age < 32) return 0;
  if (age <= 33) return 0.15;
  if (age <= 35) return 0.4;
  if (age <= 37) return 0.75;
  return 1.0;
}

function getCoachRetirementProbability(age: number): number {
  if (age < 62) return 0;
  if (age <= 64) return 0.18;
  if (age <= 67) return 0.45;
  if (age <= 70) return 0.78;
  return 1.0;
}

function generateSingleRegenCoach(
  seasonNumber: number,
  index: number,
  existingCoachNames: Set<string>
): Coach {
  const nationPool =
    REGEN_POOLS_BY_NATION[randomInt(0, REGEN_POOLS_BY_NATION.length - 1)];

  let fullName = '';
  for (let attempt = 0; attempt < 15; attempt++) {
    const fName =
      nationPool.firstNames[randomInt(0, nationPool.firstNames.length - 1)];
    const lName =
      nationPool.lastNames[randomInt(0, nationPool.lastNames.length - 1)];
    const candidate = `${fName} ${lName}`;
    if (!existingCoachNames.has(candidate)) {
      fullName = candidate;
      existingCoachNames.add(candidate);
      break;
    }
  }
  if (!fullName) {
    fullName = `Manager Regen S${seasonNumber}-${index + 1}`;
  }

  const f1 = ALL_FORMATION_IDS[randomInt(0, ALL_FORMATION_IDS.length - 1)];
  let f2 = ALL_FORMATION_IDS[randomInt(0, ALL_FORMATION_IDS.length - 1)];
  if (f2 === f1) {
    f2 = ALL_FORMATION_IDS[(ALL_FORMATION_IDS.indexOf(f1) + 1) % ALL_FORMATION_IDS.length];
  }

  const preferredTactic =
    ALL_STRATEGY_IDS[randomInt(0, ALL_STRATEGY_IDS.length - 1)];

  return {
    id: `regen_coach_s${seasonNumber}_${index + 1}_${Date.now().toString(36).slice(-3)}`,
    name: fullName,
    nationality: nationPool.nationality,
    age: randomInt(38, 49),
    rating: randomInt(75, 86),
    preferredFormations: [f1, f2],
    preferredTactic,
  };
}

function generateSingleRegen(
  seasonNumber: number,
  index: number,
  mirroredPos: PositionCode,
  existingNames: Set<string>
): Player {
  const nationPool =
    REGEN_POOLS_BY_NATION[randomInt(0, REGEN_POOLS_BY_NATION.length - 1)];

  let fullName = '';
  for (let attempt = 0; attempt < 15; attempt++) {
    const fName =
      nationPool.firstNames[randomInt(0, nationPool.firstNames.length - 1)];
    const lName =
      nationPool.lastNames[randomInt(0, nationPool.lastNames.length - 1)];
    const candidate = `${fName} ${lName}`;
    if (!existingNames.has(candidate)) {
      fullName = candidate;
      existingNames.add(candidate);
      break;
    }
  }
  if (!fullName) {
    fullName = `Regen Prospect S${seasonNumber}-${index + 1}`;
  }

  const secondaryMap: Partial<Record<PositionCode, PositionCode[]>> = {
    CB: ['RB', 'LB', 'CDM'],
    LB: ['CB', 'LW'],
    RB: ['CB', 'RW'],
    CDM: ['CM', 'CB'],
    CM: ['CDM', 'CAM'],
    CAM: ['CM', 'RW', 'LW'],
    LW: ['RW', 'ST', 'CAM'],
    RW: ['LW', 'ST', 'CAM'],
    CF: ['ST', 'CAM'],
    ST: ['CF', 'LW', 'RW'],
  };

  let secondaryPos: PositionCode | null = null;
  const options = secondaryMap[mirroredPos];
  if (options && options.length > 0 && Math.random() < 0.4) {
    secondaryPos = options[randomInt(0, options.length - 1)];
  }

  const baseOvr = randomInt(68, 78);
  const age = randomInt(17, 19);
  const rawRegen: Player = {
    id: `regen_s${seasonNumber}_${index + 1}_${Date.now().toString(36).slice(-3)}`,
    name: fullName,
    age,
    nationality: nationPool.nationality,
    originClubId: 'regen_academy',
    currentClubId: 'unassigned_regen',
    primaryPos: mirroredPos,
    primaryPosition: mirroredPos,
    secondaryPos,
    secondaryPositions: secondaryPos ? [secondaryPos] : [],
    baseOvr,
    overall: baseOvr,
    ovrProgress: 0,
    form: 0,
    morale: 72,
    weeksAtClub: 0,
    stamina: 100,
    yellowCards: 0,
    yellowCardsAccumulated: 0,
    suspendedWeeks: 0,
    suspendedMatchesRemaining: 0,
    injuryWeeks: 0,
    injuredMatchesRemaining: 0,
    injuryMatchesRemaining: 0,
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
    seasonYellowCards: 0,
    seasonRedCards: 0,
    seasonBlunders: 0,
    seasonH2hDeltaSum: 0,
    seasonRatingSum: 0,
    seasonAvgRating: 6.5,
    seasonOvrDelta: 0,
    careerApps: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerCleanSheets: 0,
    careerMotm: 0,
    careerAwards: {
      goldenBoot: 0,
      goldenGlove: 0,
      ballonDor: 0,
      playmaker: 0,
      defenderOfSeason: 0,
      midfielderOfSeason: 0,
      youngPlayerOfSeason: 0,
      teamOfTheSeason: 0,
    },
  };
  return enrichPlayerBaselineFields(rawRegen) as Player;
}

export function createEmptyLeagueHistory(
  clubs: Record<string, ClubState>
): LeagueHistoryState {
  const clubSeasonHistory: Record<string, ClubSeasonArchiveEntry[]> = {};
  const clubAllTimeRecords: Record<string, ClubAllTimeRecord> = {};

  for (const c of Object.values(clubs)) {
    clubSeasonHistory[c.id] = [];
    clubAllTimeRecords[c.id] = {
      clubId: c.id,
      clubName: c.name,
      shortName: c.shortName,
      titles: 0,
      top4Finishes: 0,
      seasonsPlayed: 0,
      totalPts: 0,
      totalWins: 0,
      totalDraws: 0,
      totalLosses: 0,
      totalGf: 0,
      totalGa: 0,
      bestSeasonPts: null,
      bestRank: null,
      legendsByPlayerId: {},
    };
  }

  return {
    seasonArchives: [],
    allTimeLeagueRecords: {
      mostPointsInSeason: null,
      mostWinsInSeason: null,
      mostGoalsInSeason: null,
      fewestConcededInSeason: null,
      biggestWin: null,
      highestScoringMatch: null,
      topScorers: [],
      topAssisters: [],
      topCleanSheets: [],
      topBallonDor: [],
    },
    clubSeasonHistory,
    clubAllTimeRecords,
    currentSeasonBiggestWin: null,
    currentSeasonHighestScoring: null,
    headToHeadHistory: [],
    allTimeHeadToHead: {},
    committedMatchweekKeys: [],
    triggeredQuantumEventIds: [],
    seasonSyncState: createInitialSeasonLeagueSyncState(1, clubs),
    allTimeHallOfFameMilestones: [],
  };
}

export function prepareOffseasonTransition(
  currentSeason: number,
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  coaches: Record<string, Coach>,
  currentHistory?: LeagueHistoryState,
  fixtures?: Fixture[],
  gamerCbaOverride?: { roster: DynastyPlayer[]; finances: ClubFinancialSheet }
): OffseasonPreparationState {
  const standings = computeLeagueStandings(clubs, fixtures);
  const championClubId = standings[0]?.clubId ?? '';
  const awards = calculateSeasonAwards(players, clubs, standings, coaches);

  const gamerClub = Object.values(clubs).find((c) => c.isGamer);
  const gamerStanding = standings.find((s) => s.clubId === gamerClub?.id);
  const gamerFinalRank = gamerStanding?.rank ?? 10;

  // Hitung pool pajak mewah progresif & distribusi hak siar TV seluruh 20 klub sebelum advanceRosterToNewSeason
  const allClubsFinancialSnapshots = standings.map((row) => {
    const c = clubs[row.clubId];
    const baseFin = ensureExtendedClubFinances(
      (c?.isGamer && gamerCbaOverride?.finances) ||
        c?.finances ||
        buildClubProportionalFinances(
          c ?? { id: row.clubId, name: row.clubName },
          row.rank,
          currentSeason
        )
    );
    const rosterForCap =
      c?.isGamer && gamerCbaOverride?.roster
        ? gamerCbaOverride.roster
        : c
          ? buildAiClubDynastyPlayers(c, players)
          : [];
    const capReport = evaluateClubCapStatus(rosterForCap, baseFin);
    return {
      clubId: row.clubId,
      finalRank: row.rank,
      totalCapPayroll: capReport.totalCapPayroll,
    };
  });
  const leagueTaxSettlements = settleLeagueWideLuxuryTaxPool(
    allClubsFinancialSnapshots
  );
  const gamerSettlement = gamerClub
    ? leagueTaxSettlements[gamerClub.id]
    : undefined;
  const seasonRevenueEstimate = gamerSettlement
    ? Math.round(
        (gamerSettlement.tvPrize + gamerSettlement.taxRebateReceived) * 100
      ) / 100
    : estimateSeasonRevenueByRank(gamerFinalRank);

  const top5ScorerIds = new Set(
    Object.values(players)
      .sort((a, b) => b.seasonGoals - a.seasonGoals)
      .slice(0, 5)
      .map((p) => p.id)
  );

  const nextPlayers: Record<string, Player> = {};
  const nextClubs: Record<string, ClubState> = {};
  const nextCoaches: Record<string, Coach> = {};

  for (const club of Object.values(clubs)) {
    const mergedBench = Array.from(
      new Set([...club.bench, ...(club.reserveIds ?? [])])
    ).filter((id) => !club.startingXI.includes(id));

    const clubSettlement = leagueTaxSettlements[club.id];
    const clubRank =
      standings.find((s) => s.clubId === club.id)?.rank ??
      club.initialOvrRank ??
      10;
    const baseClubFin = ensureExtendedClubFinances(
      club.finances ??
        buildClubProportionalFinances(club, clubRank, currentSeason)
    );
    const settledClubFinances =
      !club.isGamer && clubSettlement
        ? advanceRosterToNewSeason({
            roster: buildAiClubDynastyPlayers(club, players),
            finances: baseClubFin,
            seasonPrizeAndTicketRevenue:
              Math.round(
                (clubSettlement.tvPrize + clubSettlement.taxRebateReceived) * 100
              ) / 100,
          }).nextFinances
        : {
            ...baseClubFin,
            draftPicks: [...baseClubFin.draftPicks],
            ledgerHistory: [...baseClubFin.ledgerHistory],
          };

    nextClubs[club.id] = {
      ...club,
      consecutiveStrategyWeeks: 0,
      tacticExposureScore: {},
      reserveIds: [],
      recentForm: [],
      previousRank: undefined,
      nextMatchHarmonyBonus: 0,
      nextMatchOvrTempBonus: 0,
      weeksSinceLastEvent: 2,
      startingXI: [...club.startingXI],
      bench: mergedBench,
      trophyCabinet: [...(club.trophyCabinet ?? [])],
      finances: settledClubFinances,
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    };
  }

  // Tambahkan trofi klub permanen ke lemari trofi masing-masing klub (tanpa duplikat per musim & jenis)
  applySeasonClubTrophies(nextClubs, currentSeason, awards);

  // 1. Evaluasi Usia & Pensiun Pelatih
  const newSeasonNumber = currentSeason + 1;
  const retiredCoaches: RetiredCoachRecord[] = [];
  const existingCoachNames = new Set(Object.values(coaches).map((c) => c.name));
  let regenCoachIdx = 0;

  for (const coach of Object.values(coaches)) {
    const newCoachAge = coach.age + 1;
    const assignedClub = Object.values(nextClubs).find(
      (c) => c.coachId === coach.id
    );

    if (assignedClub && Math.random() < getCoachRetirementProbability(newCoachAge)) {
      const replacementCoach = generateSingleRegenCoach(
        newSeasonNumber,
        regenCoachIdx++,
        existingCoachNames
      );
      nextCoaches[replacementCoach.id] = replacementCoach;
      assignedClub.coachId = replacementCoach.id;

      retiredCoaches.push({
        oldCoach: { ...coach, age: newCoachAge },
        newCoach: replacementCoach,
        clubId: assignedClub.id,
        clubName: assignedClub.name,
        isGamerClub: assignedClub.isGamer,
      });
    } else {
      nextCoaches[coach.id] = {
        ...coach,
        age: newCoachAge,
      };
    }
  }

  const gamerCoachRetired = retiredCoaches.some((rc) => rc.isGamerClub);
  const gamerCoachCandidates: Coach[] = [];
  if (gamerCoachRetired && gamerClub) {
    const defaultAssigned = nextCoaches[nextClubs[gamerClub.id].coachId];
    if (defaultAssigned) gamerCoachCandidates.push(defaultAssigned);
    while (gamerCoachCandidates.length < 3) {
      const extraCoach = generateSingleRegenCoach(
        newSeasonNumber,
        regenCoachIdx++,
        existingCoachNames
      );
      nextCoaches[extraCoach.id] = extraCoach;
      gamerCoachCandidates.push(extraCoach);
    }
  }

  // 2. Evaluasi Usia, Rating & Pensiun Pemain
  const ageProgressions: AgeProgressionRecord[] = [];
  const retiredPlayers: RetiredPlayerRecord[] = [];
  const existingNames = new Set(Object.values(players).map((p) => p.name));

  for (const p of Object.values(players)) {
    if (p.originClubId === 'academy') continue;

    const oldAge = p.age;
    const newAge = oldAge + 1;
    const oldOvr = p.baseOvr;

    let deltaOvr = 0;
    if (newAge <= 21) {
      deltaOvr = p.seasonApps >= 20 ? 4 : 2;
    } else if (newAge <= 24) {
      deltaOvr = p.seasonApps >= 25 ? 2 : 1;
    } else if (newAge <= 29) {
      if (p.currentClubId === championClubId || top5ScorerIds.has(p.id)) {
        deltaOvr = 1;
      } else if (p.seasonApps < 10) {
        deltaOvr = -1;
      } else {
        deltaOvr = 0;
      }
    } else if (newAge <= 32) {
      deltaOvr = p.seasonApps >= 20 ? -1 : -2;
    } else {
      if (p.seasonApps >= 25) deltaOvr = -2;
      else if (p.seasonApps >= 12) deltaOvr = -3;
      else deltaOvr = -4;
    }

    const alreadyArchived = Boolean(
      currentHistory?.seasonArchives.some((s) => s.season === currentSeason)
    );
    const { updatedAwards, awardBonus } = applyPlayerSeasonAwardsIncrement(
      p,
      awards,
      alreadyArchived
    );

    const newOvr = clamp(oldOvr + deltaOvr + awardBonus, 60, 98);

    const retireProb = getRetirementProbability(newAge);
    const isRetiring = Math.random() < retireProb;

    if (isRetiring) {
      retiredPlayers.push({
        player: { ...p, age: newAge, baseOvr: newOvr, careerAwards: updatedAwards },
        clubId: p.currentClubId,
        clubName: clubs[p.currentClubId]?.name ?? p.currentClubId,
      });

      const club = nextClubs[p.currentClubId];
      if (club) {
        club.startingXI = club.startingXI.filter((id) => id !== p.id);
        club.bench = club.bench.filter((id) => id !== p.id);
      }
    } else {
      nextPlayers[p.id] = {
        ...p,
        age: newAge,
        baseOvr: newOvr,
        ovrProgress: p.ovrProgress ?? 0,
        form: 0,
        morale: p.morale ?? 68,
        weeksAtClub: p.weeksAtClub ?? 0,
        stamina: 100,
        yellowCards: 0,
        suspendedWeeks: 0,
        suspendedMatchesRemaining: 0,
        activeSuspensionReason: undefined,
        injuryWeeks: 0,
        injuredMatchesRemaining: 0,
        activeInjuryDiagnosis: undefined,
        activeInjuryCause: undefined,
        activeInjurySeverity: undefined,
        rhythmRecoveryMatchesRemaining: 0,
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
        seasonYellowCards: 0,
        seasonRedCards: 0,
        seasonBlunders: 0,
        seasonH2hDeltaSum: 0,
        seasonRatingSum: 0,
        seasonAvgRating: 6.5,
        seasonOvrDelta: 0,
        careerApps: p.careerApps ?? 0,
        careerGoals: p.careerGoals ?? 0,
        careerAssists: p.careerAssists ?? 0,
        careerCleanSheets: p.careerCleanSheets ?? 0,
        careerMotm: p.careerMotm ?? 0,
        careerAwards: updatedAwards,
      };

      ageProgressions.push({
        playerId: p.id,
        playerName: p.name,
        clubId: p.currentClubId,
        oldAge,
        newAge,
        oldOvr,
        newOvr,
        deltaOvr: newOvr - oldOvr,
        awardBonusApplied: awardBonus,
      });
    }
  }

  // Perbarui Hall of Fame & Rekor All-Time (4 Tingkatan Permanen)
  const updatedLeagueHistory = finalizeSeasonIntoLeagueHistory({
    history: currentHistory ?? createEmptyLeagueHistory(clubs),
    season: currentSeason,
    standings,
    awards,
    clubs: nextClubs,
    oldPlayers: players,
    updatedPlayers: nextPlayers,
    retiredPlayers,
  });

  const regenPool: Player[] = retiredPlayers.map((ret, idx) =>
    generateSingleRegen(
      newSeasonNumber,
      idx,
      ret.player.primaryPos,
      existingNames
    )
  );

  const gamerRetiredCount = retiredPlayers.filter(
    (r) => r.clubId === gamerClub?.id
  ).length;

  return {
    newSeasonNumber,
    awards,
    standings,
    gamerFinalRank,
    seasonRevenueEstimate,
    ageProgressions,
    retiredPlayers,
    retiredCoaches,
    gamerCoachRetired,
    gamerCoachCandidates,
    regenPool,
    gamerRetiredCount,
    gamerRookieDraftRoundsRemaining:
      gamerRetiredCount > 0 ? gamerRetiredCount : regenPool.length > 0 ? 1 : 0,
    isOptionalRookieDraft: gamerRetiredCount === 0 && regenPool.length > 0,
    updatedPlayers: nextPlayers,
    updatedCoaches: nextCoaches,
    updatedClubs: nextClubs,
    updatedLeagueHistory,
    leagueTaxSettlements,
  };
}



export function finalizeRegenDistributionToAI(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  remainingRegens: Player[],
  gamerClubId: string
): {
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
} {
  const nextPlayers: Record<string, Player> = { ...players };
  const nextClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    nextClubs[c.id] = {
      ...c,
      startingXI: [...c.startingXI],
      bench: [...c.bench],
    };
  }

  const unassigned = [...remainingRegens];

  // Pastikan skuad gamer terjaga 11 + 12 = 23 pemain
  const gClub = nextClubs[gamerClubId];
  if (gClub) {
    const allGamerIds = [...gClub.startingXI, ...gClub.bench];
    gClub.startingXI = allGamerIds.slice(0, 11);
    gClub.bench = allGamerIds.slice(11, 23);
  }

  // Distribusi regen ke klub AI hingga tiap klub kembali memiliki 23 pemain
  for (const club of Object.values(nextClubs)) {
    if (club.id === gamerClubId) continue;

    const currentIds = [...club.startingXI, ...club.bench];
    const needed = 23 - currentIds.length;
    if (needed <= 0) continue;

    const hasGK = currentIds.some(
      (id) => nextPlayers[id]?.primaryPos === 'GK'
    );

    for (let k = 0; k < needed && unassigned.length > 0; k++) {
      let pickIdx = 0;
      if (!hasGK && k === 0) {
        const gkIdx = unassigned.findIndex((r) => r.primaryPos === 'GK');
        if (gkIdx !== -1) pickIdx = gkIdx;
      }

      const [assignedRegen] = unassigned.splice(pickIdx, 1);
      const finalizedRegen: Player = {
        ...assignedRegen,
        originClubId: club.id,
        currentClubId: club.id,
      };

      nextPlayers[finalizedRegen.id] = finalizedRegen;
      currentIds.push(finalizedRegen.id);
    }

    const clubPlayers = currentIds
      .map((id) => nextPlayers[id])
      .filter(Boolean);
    const gk =
      clubPlayers.find((p) => p.primaryPos === 'GK') ?? clubPlayers[0];
    const outfield = clubPlayers
      .filter((p) => p.id !== gk.id)
      .sort((a, b) => b.baseOvr - a.baseOvr);

    club.startingXI = [gk.id, ...outfield.slice(0, 10).map((p) => p.id)];
    club.bench = outfield.slice(10, 22).map((p) => p.id);
  }

  return { players: nextPlayers, clubs: nextClubs };
}

// ============================================================================
// BURSA TRANSFER BARTER DENGAN PROBABILITAS PERSETUJUAN KLUB TARGET
// ============================================================================

export function evaluatePlayerBarterApproval(
  offeredPlayer: Player,
  targetPlayer: Player,
  targetClub: ClubState,
  allPlayers: Record<string, Player>
): BarterApprovalEvaluation {
  const ovrDiff = offeredPlayer.baseOvr - targetPlayer.baseOvr;
  const isTargetStarter = targetClub.startingXI.includes(targetPlayer.id);

  // Hitung apakah klub target membutuhkan posisi pemain yang ditawarkan
  const targetClubPlayers = [...targetClub.startingXI, ...targetClub.bench]
    .map((id) => allPlayers[id])
    .filter(Boolean);
  const samePosCount = targetClubPlayers.filter(
    (p) => p.primaryPos === offeredPlayer.primaryPos
  ).length;

  let prob = 0.56 + ovrDiff * 0.065;

  if (offeredPlayer.primaryPos === targetPlayer.primaryPos) {
    prob += 0.14; // Pengganti posisi langsung sangat disukai
  } else if (samePosCount <= 2) {
    prob += 0.10; // Klub target memang kekurangan stok di posisi tersebut
  } else if (samePosCount >= 5) {
    prob -= 0.12; // Klub target sudah menumpuk pemain di posisi tersebut
  }

  if (offeredPlayer.age <= 22 && ovrDiff >= -4) {
    prob += 0.09; // Daya tarik talenta muda
  }

  if (isTargetStarter && ovrDiff < -2) {
    prob -= 0.16; // Klub enggan melepas pemain inti jika penggantinya jauh di bawah
  }

  const finalProb = clamp(Number(prob.toFixed(2)), 0.08, 0.96);

  let label: BarterApprovalEvaluation['label'] = 'Sedang';
  let reasonHint = 'Klub target mempertimbangkan keseimbangan skuad.';

  if (finalProb >= 0.78) {
    label = 'Sangat Tinggi';
    reasonHint = 'Tawaran sangat menarik & sesuai kebutuhan posisi klub target.';
  } else if (finalProb >= 0.58) {
    label = 'Cukup Tinggi';
    reasonHint = 'Kualitas pemain pengganti cukup sepadan bagi klub target.';
  } else if (finalProb >= 0.35) {
    label = 'Sedang';
    reasonHint = 'Klub target masih ragu melepas pemain ini dengan penawaran saat ini.';
  } else {
    label = 'Sulit';
    reasonHint = 'Rating atau posisi pemain pengganti dinilai kurang sepadan.';
  }

  return {
    probability: finalProb,
    label,
    reasonHint,
  };
}

export function executeDirectPlayerBarter(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  gamerClubId: string,
  gamerOutPlayerId: string,
  targetInPlayerId: string
): {
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
} {
  const nextPlayers = { ...players };
  const nextClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    nextClubs[c.id] = {
      ...c,
      startingXI: [...c.startingXI],
      bench: [...c.bench],
    };
  }

  const playerOut = nextPlayers[gamerOutPlayerId];
  const playerIn = nextPlayers[targetInPlayerId];
  if (!playerOut || !playerIn) return { players: nextPlayers, clubs: nextClubs };

  const targetClubId = playerIn.currentClubId;
  const gamerClub = nextClubs[gamerClubId];
  const targetClub = nextClubs[targetClubId];
  if (!gamerClub || !targetClub || gamerClubId === targetClubId) {
    return { players: nextPlayers, clubs: nextClubs };
  }

  const gStartIdx = gamerClub.startingXI.indexOf(gamerOutPlayerId);
  if (gStartIdx !== -1) {
    gamerClub.startingXI[gStartIdx] = targetInPlayerId;
  } else {
    const gBenchIdx = gamerClub.bench.indexOf(gamerOutPlayerId);
    if (gBenchIdx !== -1) gamerClub.bench[gBenchIdx] = targetInPlayerId;
  }

  const tStartIdx = targetClub.startingXI.indexOf(targetInPlayerId);
  if (tStartIdx !== -1) {
    targetClub.startingXI[tStartIdx] = gamerOutPlayerId;
  } else {
    const tBenchIdx = targetClub.bench.indexOf(targetInPlayerId);
    if (tBenchIdx !== -1) targetClub.bench[tBenchIdx] = gamerOutPlayerId;
  }

  nextPlayers[targetInPlayerId] = {
    ...playerIn,
    currentClubId: gamerClubId,
    weeksAtClub: 0,
    contract: playerIn.contract
      ? { ...playerIn.contract, yearsWithClub: 0 }
      : undefined,
  };
  nextPlayers[gamerOutPlayerId] = {
    ...playerOut,
    currentClubId: targetClubId,
    weeksAtClub: 0,
    contract: playerOut.contract
      ? { ...playerOut.contract, yearsWithClub: 0 }
      : undefined,
  };

  return { players: nextPlayers, clubs: nextClubs };
}



export function executeDirectCoachBarter(
  clubs: Record<string, ClubState>,
  gamerClubId: string,
  targetCoachId: string
): Record<string, ClubState> {
  const nextClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    nextClubs[c.id] = { ...c };
  }

  const gamerClub = nextClubs[gamerClubId];
  const targetClub = Object.values(nextClubs).find(
    (c) => c.id !== gamerClubId && c.coachId === targetCoachId
  );

  if (!gamerClub || !targetClub) return nextClubs;

  const oldGamerCoachId = gamerClub.coachId;
  gamerClub.coachId = targetCoachId;
  targetClub.coachId = oldGamerCoachId;

  return nextClubs;
}

export function runAiOffseasonBarters(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  standings: LeagueStandingRow[],
  gamerClubId: string
): {
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
  transferLogs: AiTransferLog[];
} {
  let currentPlayers = { ...players };
  let currentClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    currentClubs[c.id] = {
      ...c,
      startingXI: [...c.startingXI],
      bench: [...c.bench],
    };
  }

  const rankMap = new Map<string, number>();
  standings.forEach((row) => rankMap.set(row.clubId, row.rank));

  const aiClubs = Object.values(currentClubs).filter(
    (c) => c.id !== gamerClubId && !c.isGamer
  );
  const transferLogs: AiTransferLog[] = [];

  for (const club of aiClubs) {
    const rank = rankMap.get(club.id) ?? 10;
    const maxSwaps = rank <= 4 ? 1 : 2;

    for (let s = 0; s < maxSwaps; s++) {
      const xiPlayers = club.startingXI
        .map((id) => currentPlayers[id])
        .filter(Boolean)
        .sort((a, b) => a.baseOvr - b.baseOvr);

      const weakest = xiPlayers[0];
      if (!weakest) break;

      const candidates = Object.values(currentPlayers).filter(
        (p) =>
          p.currentClubId !== club.id &&
          p.currentClubId !== gamerClubId &&
          p.primaryPos === weakest.primaryPos &&
          p.baseOvr > weakest.baseOvr &&
          p.baseOvr - weakest.baseOvr <= 7
      );

      if (candidates.length === 0) continue;

      const target = candidates[randomInt(0, candidates.length - 1)];
      const partnerClub = currentClubs[target.currentClubId];
      if (!partnerClub) continue;

      const result = executeDirectPlayerBarter(
        currentPlayers,
        currentClubs,
        club.id,
        weakest.id,
        target.id
      );

      currentPlayers = result.players;
      currentClubs = result.clubs;

      transferLogs.push({
        clubAId: club.id,
        clubAName: club.name,
        clubBId: partnerClub.id,
        clubBName: partnerClub.name,
        playerFromA: weakest.name,
        playerFromB: target.name,
        position: weakest.primaryPos,
      });
    }
  }

  return {
    players: currentPlayers,
    clubs: currentClubs,
    transferLogs,
  };
}

/**
 * Memilih default Kapten & Wakil Kapten dari 2 pemain paling senior / ber-OVR tertinggi.
 */
export function pickDefaultClubCaptains(
  playerIds: string[],
  players: Record<string, Player>
): { captainId?: string; viceCaptainId?: string } {
  const candidates = Array.from(new Set(playerIds))
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p) && p.originClubId !== 'academy')
    .sort((a, b) => {
      const scoreA = a.baseOvr * 1.15 + a.age * 0.65 + (a.primaryPos === 'GK' ? -2.0 : 0);
      const scoreB = b.baseOvr * 1.15 + b.age * 0.65 + (b.primaryPos === 'GK' ? -2.0 : 0);
      if (Math.abs(scoreB - scoreA) > 0.01) return scoreB - scoreA;
      return b.age - a.age || b.baseOvr - a.baseOvr;
    });

  return {
    captainId: candidates[0]?.id,
    viceCaptainId: candidates[1]?.id,
  };
}

export function getPlayerSuspendedRemaining(player?: Player | null): number {
  if (!player) return 0;
  return Math.max(0, player.suspendedMatchesRemaining ?? player.suspendedWeeks ?? 0);
}

export function getPlayerInjuredRemaining(player?: Player | null): number {
  if (!player) return 0;
  return Math.max(0, player.injuredMatchesRemaining ?? player.injuryWeeks ?? 0);
}

export interface MatchdaySquadWarning {
  code:
    | 'SUSPENDED_STARTER'
    | 'INJURED_STARTER'
    | 'LOW_STAMINA_STARTER'
    | 'PHILOSOPHY_CLASH'
    | 'INELIGIBLE_BENCH';
  severity: 'error' | 'warning';
  message: string;
  playerIds?: string[];
}

export interface MatchdaySquadEligibilityReport {
  clubId: string;
  isEligible: boolean;
  ineligibleStarterIds: string[];
  suspendedStarterIds: string[];
  injuredStarterIds: string[];
  ineligibleBenchIds: string[];
  lowStaminaStarterIds: string[];
  philosophyEvaluation: ClubPhilosophyEvaluation | null;
  hasPhilosophyClash: boolean;
  warnings: MatchdaySquadWarning[];
  summaryText: string;
}

export interface AutoSanitizeAiSquadResult {
  club: ClubState;
  matchdayStartingXI: string[];
  matchdayBench: string[];
  excludedUnavailableIds: string[];
  rotatedOutLowStaminaIds: string[];
  chosenFormationId: string;
  chosenTacticId: string;
}

const AI_POSITION_COMPATIBILITY: Record<PositionCode, PositionCode[]> = {
  GK: ['GK'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  LB: ['LB', 'CB', 'LW', 'CDM'],
  RB: ['RB', 'CB', 'RW', 'CDM'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'CF', 'LW', 'RW'],
  LW: ['LW', 'CF', 'CAM', 'ST', 'RW'],
  RW: ['RW', 'CF', 'CAM', 'ST', 'LW'],
  CF: ['CF', 'ST', 'CAM', 'LW', 'RW'],
  ST: ['ST', 'CF', 'LW', 'RW'],
};

/**
 * Validasi kelayakan skuad pra-laga untuk Starting XI & Bangku Cadangan:
 * - Mendeteksi starter dengan suspendedMatchesRemaining > 0 atau injuredMatchesRemaining > 0
 * - Mendeteksi starter dengan stamina < 65 (risiko pergantian babak pertama)
 * - Mendeteksi benturan filosofi klub (BENTURAN_FILOSOFI)
 */
export function validateMatchdaySquadEligibility(params: {
  club: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
}): MatchdaySquadEligibilityReport {
  const { club, players, coaches, formations, strategies } = params;

  const suspendedStarterIds: string[] = [];
  const injuredStarterIds: string[] = [];
  const lowStaminaStarterIds: string[] = [];
  const ineligibleBenchIds: string[] = [];

  for (const pid of club.startingXI) {
    const p = players[pid];
    if (!p) continue;
    const susp = getPlayerSuspendedRemaining(p);
    const inj = getPlayerInjuredRemaining(p);
    if (susp > 0) suspendedStarterIds.push(pid);
    if (inj > 0) injuredStarterIds.push(pid);
    if (p.stamina < 65) lowStaminaStarterIds.push(pid);
  }

  for (const pid of club.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX)) {
    const p = players[pid];
    if (!p) continue;
    if (getPlayerSuspendedRemaining(p) > 0 || getPlayerInjuredRemaining(p) > 0) {
      ineligibleBenchIds.push(pid);
    }
  }

  const ineligibleStarterIds = Array.from(
    new Set([...suspendedStarterIds, ...injuredStarterIds])
  );

  const formation =
    formations[club.formationId] ?? Object.values(formations)[0];
  const strategy =
    strategies[club.tacticId] ?? Object.values(strategies)[0];
  const coach = coaches[club.coachId] ?? Object.values(coaches)[0];

  const philosophyEvaluation =
    formation && strategy && coach
      ? evaluateClubPhilosophyAlignment({
          clubId: club.id,
          clubName: club.name,
          formation,
          strategy,
          coach,
        })
      : null;

  const hasPhilosophyClash =
    philosophyEvaluation?.tier === 'BENTURAN_FILOSOFI';

  const warnings: MatchdaySquadWarning[] = [];

  if (suspendedStarterIds.length > 0) {
    const names = suspendedStarterIds
      .map((id) => players[id]?.name ?? id)
      .join(', ');
    warnings.push({
      code: 'SUSPENDED_STARTER',
      severity: 'error',
      message: `${suspendedStarterIds.length} starter terkena skors (${names}) dan tidak sah dimainkan.`,
      playerIds: suspendedStarterIds,
    });
  }

  if (injuredStarterIds.length > 0) {
    const names = injuredStarterIds
      .map((id) => players[id]?.name ?? id)
      .join(', ');
    warnings.push({
      code: 'INJURED_STARTER',
      severity: 'error',
      message: `${injuredStarterIds.length} starter masih cedera (${names}) dan tidak boleh turun bertanding.`,
      playerIds: injuredStarterIds,
    });
  }

  if (lowStaminaStarterIds.length > 0) {
    const names = lowStaminaStarterIds
      .map((id) => `${players[id]?.name ?? id} (${Math.round(players[id]?.stamina ?? 0)}%)`)
      .join(', ');
    warnings.push({
      code: 'LOW_STAMINA_STARTER',
      severity: 'warning',
      message: `Risiko pergantian babak pertama: ${names} memiliki stamina < 65%.`,
      playerIds: lowStaminaStarterIds,
    });
  }

  if (hasPhilosophyClash && philosophyEvaluation) {
    warnings.push({
      code: 'PHILOSOPHY_CLASH',
      severity: 'warning',
      message: `Benturan Filosofi (${philosophyEvaluation.profile.philosophyName}): ${philosophyEvaluation.clashWarnings[0] ?? philosophyEvaluation.tierLabel}`,
    });
  }

  if (ineligibleBenchIds.length > 0) {
    const names = ineligibleBenchIds
      .map((id) => players[id]?.name ?? id)
      .join(', ');
    warnings.push({
      code: 'INELIGIBLE_BENCH',
      severity: 'error',
      message: `${ineligibleBenchIds.length} pemain bangku cadangan hari laga sedang cedera/skors (${names}) dan harus diganti sebelum kickoff.`,
      playerIds: ineligibleBenchIds,
    });
  }

  const isEligible =
    ineligibleStarterIds.length === 0 && ineligibleBenchIds.length === 0;
  const summaryText =
    warnings.length === 0
      ? 'Skuad hari pertandingan 100% layak dan selaras untuk kickoff.'
      : warnings.map((w) => w.message).join(' ');

  return {
    clubId: club.id,
    isEligible,
    ineligibleStarterIds,
    suspendedStarterIds,
    injuredStarterIds,
    ineligibleBenchIds,
    lowStaminaStarterIds,
    philosophyEvaluation,
    hasPhilosophyClash,
    warnings,
    summaryText,
  };
}

/**
 * Pembersihan otomatis skuad hari pertandingan untuk 19 klub AI sebelum setiap pekan:
 * - Mengeluarkan pemain yang diskors/cedera dari startingXI & bench ke reserveIds
 * - Merotasikan starter dengan stamina < 68% ke bangku cadangan
 * - Memilih formasi & taktik dengan mempertimbangkan ClubPhilosophyProfile dan tacticExposureScore
 */
export function autoSanitizeAiMatchdaySquad(params: {
  club: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
}): AutoSanitizeAiSquadResult {
  const { club, players, coaches, formations, strategies } = params;
  const allFormations = Object.values(formations);
  const allStrategies = Object.values(strategies);
  const coach = coaches[club.coachId] ?? Object.values(coaches)[0];
  const philProfile = getClubPhilosophyProfile(club.id, club.name);
  const exposureMap = club.tacticExposureScore ?? {};

  const rosterIds = Array.from(
    new Set([
      ...club.startingXI,
      ...club.bench,
      ...(club.reserveIds ?? []),
      ...Object.values(players)
        .filter((p) => p.currentClubId === club.id && isMainSquadTierPlayer(p))
        .map((p) => p.id),
    ])
  ).filter((id) => isMainSquadTierPlayer(players[id]));

  const excludedUnavailableIds: string[] = [];
  const eligibleRoster: Player[] = [];

  for (const id of rosterIds) {
    const p = players[id];
    if (!p) continue;
    if (getPlayerSuspendedRemaining(p) > 0 || getPlayerInjuredRemaining(p) > 0) {
      excludedUnavailableIds.push(id);
    } else {
      eligibleRoster.push(p);
    }
  }

  const chosenFormation =
    [...allFormations].sort((a, b) => {
      const aScore =
        (coach ? getCoachFormationMastery(coach, a.id) : 65) +
        (philProfile.preferredFormations.includes(a.id) ? 11 : 0) -
        (philProfile.antiFormations.includes(a.id) ? 18 : 0);
      const bScore =
        (coach ? getCoachFormationMastery(coach, b.id) : 65) +
        (philProfile.preferredFormations.includes(b.id) ? 11 : 0) -
        (philProfile.antiFormations.includes(b.id) ? 18 : 0);
      return bScore - aScore;
    })[0] ?? formations[club.formationId] ?? allFormations[0];

  const chosenStrategy =
    [...allStrategies].sort((a, b) => {
      const aExp = exposureMap[a.id] ?? 0;
      const bExp = exposureMap[b.id] ?? 0;
      const aScore =
        (coach ? getCoachTacticMastery(coach, a.id) : 65) +
        (a.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (a.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(a.id) ? 11 : 0) -
        (philProfile.tabooTactics.includes(a.id) ? 18 : 0) -
        aExp * 5.8;
      const bScore =
        (coach ? getCoachTacticMastery(coach, b.id) : 65) +
        (b.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (b.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(b.id) ? 11 : 0) -
        (philProfile.tabooTactics.includes(b.id) ? 18 : 0) -
        bExp * 5.8;
      return bScore - aScore;
    })[0] ?? strategies[club.tacticId] ?? allStrategies[0];

  const prevXiSet = new Set(club.startingXI);
  const usedIds = new Set<string>();
  const selectedXI: string[] = new Array(chosenFormation.slots.length);

  const slotOrder = chosenFormation.slots
    .map((slot, idx) => ({ slot, idx }))
    .sort((a, b) =>
      a.slot.pos === 'GK' ? -1 : b.slot.pos === 'GK' ? 1 : a.idx - b.idx
    );

  const scoreSlotCandidate = (p: Player, slotPos: PositionCode) => {
    const strictFit = evaluateStrictPositionFit(p, slotPos);
    const lowStaminaPenalty =
      p.stamina < 68 ? 45 + (68 - p.stamina) * 1.25 : 0;
    const score =
      (p.overall ?? p.baseOvr) * strictFit.fitMultiplier +
      (p.stamina - 75) * 0.24 +
      ((p.matchSharpness ?? 84) - 82) * 0.08 -
      lowStaminaPenalty +
      (p.form ?? 0) * 1.4 +
      ((p.morale ?? 68) - 68) * 0.08;
    return { strictFit, score };
  };

  // Pass 1: Strict positional compatibility (tidak boleh lintas lini terlarang)
  for (const { slot, idx } of slotOrder) {
    const candidates = eligibleRoster.filter((p) => !usedIds.has(p.id));
    if (candidates.length === 0) continue;

    let bestPlayer: Player | null = null;
    let bestScore = -99999;

    for (const p of candidates) {
      const { strictFit, score } = scoreSlotCandidate(p, slot.pos);
      if (strictFit.isForbiddenCrossLine) continue;
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }

    if (bestPlayer) {
      selectedXI[idx] = bestPlayer.id;
      usedIds.add(bestPlayer.id);
    }
  }

  // Pass 2: Fallback darurat ekstrem jika ada slot yang masih kosong
  for (const { slot, idx } of slotOrder) {
    if (selectedXI[idx]) continue;
    const candidates = eligibleRoster.filter((p) => !usedIds.has(p.id));
    if (candidates.length === 0) continue;

    let bestPlayer = candidates[0];
    let bestScore = -99999;
    for (const p of candidates) {
      const { score } = scoreSlotCandidate(p, slot.pos);
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }
    selectedXI[idx] = bestPlayer.id;
    usedIds.add(bestPlayer.id);
  }

  const matchdayStartingXI = selectedXI.filter(Boolean);
  const matchdayStartingSet = new Set(matchdayStartingXI);

  const rotatedOutLowStaminaIds = eligibleRoster
    .filter(
      (p) =>
        prevXiSet.has(p.id) &&
        !matchdayStartingSet.has(p.id) &&
        p.stamina < 68
    )
    .map((p) => p.id);

  // Susun tepat 7-man Matchday Bench seimbang (1 GK + 2 DEF + 2 MID + 2 FWD)
  const healthyBenchPool = eligibleRoster.filter(
    (p) => !matchdayStartingSet.has(p.id)
  );
  const matchdaySevenPool = buildBalancedMatchdayBench7(
    healthyBenchPool,
    CBA_CONSTANTS.MATCHDAY_BENCH_MAX
  );
  const matchdayBench = matchdaySevenPool.map((p) => p.id);

  const remainingHealthyIds = healthyBenchPool
    .filter((p) => !matchdayBench.includes(p.id))
    .map((p) => p.id);

  const captainPool = matchdayStartingXI
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p))
    .sort(
      (a, b) =>
        (b.leadership ?? b.baseOvr) +
        b.baseOvr +
        b.age * 0.45 -
        ((a.leadership ?? a.baseOvr) + a.baseOvr + a.age * 0.45)
    );
  const validCaptain =
    matchdayStartingXI.find((id) => id === club.captainId) ??
    captainPool[0]?.id;
  const validViceCaptain =
    matchdayStartingXI.find(
      (id) => id === club.viceCaptainId && id !== validCaptain
    ) ?? captainPool.find((p) => p.id !== validCaptain)?.id;

  const updatedClub: ClubState = {
    ...club,
    formationId: chosenFormation.id,
    tacticId: chosenStrategy.id,
    startingXI: matchdayStartingXI,
    bench: [...matchdayBench, ...remainingHealthyIds],
    reserveIds: Array.from(new Set([...excludedUnavailableIds])),
    captainId: validCaptain,
    viceCaptainId: validViceCaptain,
  };

  return {
    club: updatedClub,
    matchdayStartingXI,
    matchdayBench,
    excludedUnavailableIds,
    rotatedOutLowStaminaIds,
    chosenFormationId: chosenFormation.id,
    chosenTacticId: chosenStrategy.id,
  };
}

/**
 * Memastikan seluruh klub AI mematuhi aturan skuad 18–23 pemain utama + minimal 2 kiper murni (GK)
 * serta maksimal 2 slot Akademi Two-Way sebelum simulasi pekan laga dijalankan.
 */
export function ensureLeagueClubsSquadCompliance(params: {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  season: number;
}): {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  repairedClubIds: string[];
} {
  const { clubs, players, season } = params;
  const nextClubs: Record<string, ClubState> = {};
  const nextPlayers: Record<string, Player> = { ...players };
  const repairedClubIds: string[] = [];

  for (const club of Object.values(clubs)) {
    const clonedClub: ClubState = {
      ...club,
      startingXI: [...club.startingXI],
      bench: [...club.bench],
      reserveIds: club.reserveIds ? [...club.reserveIds] : [],
    };
    nextClubs[club.id] = clonedClub;

    if (clonedClub.isGamer) continue;

    const clubMainIds = Array.from(
      new Set([
        ...clonedClub.startingXI,
        ...clonedClub.bench,
        ...(clonedClub.reserveIds ?? []),
        ...Object.values(nextPlayers)
          .filter(
            (p) =>
              p.currentClubId === clonedClub.id &&
              p.originClubId !== 'academy' &&
              !p.contract?.isTwoWay
          )
          .map((p) => p.id),
      ])
    ).filter((id) => Boolean(nextPlayers[id]) && !nextPlayers[id].contract?.isTwoWay);

    const clubTwoWayPlayers = Object.values(nextPlayers).filter(
      (p) => p.currentClubId === clonedClub.id && Boolean(p.contract?.isTwoWay)
    );

    const compliance = validateSquadSizeCompliance([
      ...clubMainIds.map((id) => nextPlayers[id]),
      ...clubTwoWayPlayers,
    ]);

    if (compliance.isCompliant) {
      continue;
    }

    repairedClubIds.push(clonedClub.id);
    const workingMainIds = [...clubMainIds];
    let gkCount = workingMainIds.filter(
      (id) => (nextPlayers[id]?.primaryPos ?? '').toUpperCase() === 'GK'
    ).length;

    const EMERGENCY_GK_NAMES = [
      'Kasper Lindqvist',
      'Matteo Bellini',
      'Tomasz Zielinski',
      'Henrik Solberg',
      'Rafał Nowak',
      'David Hradecky',
    ];
    const EMERGENCY_OUTFIELD_NAMES = [
      'Diego Morales',
      'Lucas Ferreira',
      'Jonas Berg',
      'Niko Kovacic',
      'Samuel Mensah',
      'Marco Esposito',
      'Hugo Lambert',
      'Tariq Benali',
    ];
    const createEmergencyAiPlayer = (
      pos: PositionCode,
      idxSeed: number
    ): Player => {
      const id = `ai_comp_${clonedClub.id}_s${season}_${pos}_${idxSeed}_${Math.floor(Math.random() * 10000)}`;
      const baseOvr = pos === 'GK' ? 67 : 66;
      const age = 19 + (idxSeed % 5);
      const namePool = pos === 'GK' ? EMERGENCY_GK_NAMES : EMERGENCY_OUTFIELD_NAMES;
      const clubHash = clonedClub.id
        .split('')
        .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
      const generatedName = namePool[(clubHash + idxSeed) % namePool.length];
      const created = enrichPlayerBaselineFields({
        id,
        name: generatedName,
        age,
        nationality: 'International',
        originClubId: clonedClub.id,
        currentClubId: clonedClub.id,
        primaryPos: pos,
        primaryPosition: pos,
        secondaryPos: null,
        secondaryPositions: [],
        baseOvr,
        overall: baseOvr,
        form: 0,
        stamina: 92,
        morale: 70,
        yellowCards: 0,
        yellowCardsAccumulated: 0,
        suspendedWeeks: 0,
        suspendedMatchesRemaining: 0,
        injuryWeeks: 0,
        injuredMatchesRemaining: 0,
        injuryMatchesRemaining: 0,
        contract: {
          annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
          yearsRemaining: 2,
          contractType: 'VETERAN_MIN',
          yearsWithClub: 1,
          hasTeamOption: false,
          isTwoWay: false,
          twoWayCallUpsUsed: 0,
        },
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
        weeksAtClub: 1,
      }) as Player;
      nextPlayers[id] = created;
      return created;
    };

    // 1. Pastikan minimal 2 GK murni
    let emergencyIdx = 1;
    while (gkCount < CBA_CONSTANTS.MIN_PURE_GK) {
      const twoWayGk = clubTwoWayPlayers.find(
        (tw) =>
          tw.primaryPos === 'GK' &&
          nextPlayers[tw.id]?.contract?.isTwoWay === true
      );
      if (twoWayGk) {
        nextPlayers[twoWayGk.id] = {
          ...nextPlayers[twoWayGk.id],
          contract: {
            ...nextPlayers[twoWayGk.id].contract!,
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            contractType: 'VETERAN_MIN',
            isTwoWay: false,
            twoWayCallUpsUsed: 0,
          },
        };
        if (!workingMainIds.includes(twoWayGk.id)) {
          workingMainIds.push(twoWayGk.id);
        }
      } else {
        const addedGk = createEmergencyAiPlayer('GK', emergencyIdx++);
        workingMainIds.push(addedGk.id);
      }
      gkCount += 1;
    }

    // 2. Pastikan minimal 18 pemain utama
    const depthPositions: PositionCode[] = ['CB', 'CM', 'ST', 'LB', 'RB', 'CDM'];
    while (workingMainIds.length < CBA_CONSTANTS.ROSTER_MIN) {
      const twoWayCandidate = clubTwoWayPlayers.find(
        (tw) =>
          nextPlayers[tw.id]?.contract?.isTwoWay === true &&
          !workingMainIds.includes(tw.id)
      );
      if (twoWayCandidate) {
        nextPlayers[twoWayCandidate.id] = {
          ...nextPlayers[twoWayCandidate.id],
          contract: {
            ...nextPlayers[twoWayCandidate.id].contract!,
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            contractType: 'VETERAN_MIN',
            isTwoWay: false,
            twoWayCallUpsUsed: 0,
          },
        };
        workingMainIds.push(twoWayCandidate.id);
      } else {
        const pos = depthPositions[(emergencyIdx - 1) % depthPositions.length];
        const added = createEmergencyAiPlayer(pos, emergencyIdx++);
        workingMainIds.push(added.id);
      }
    }

    // 3. Jika melebihi 23 pemain utama, pangkas pemain non-GK ber-OVR terendah (jaga min 2 GK)
    while (workingMainIds.length > CBA_CONSTANTS.ROSTER_MAX) {
      const removable = workingMainIds
        .map((id) => nextPlayers[id])
        .filter((p): p is Player => Boolean(p))
        .filter((p) => p.primaryPos !== 'GK' || gkCount > CBA_CONSTANTS.MIN_PURE_GK)
        .sort((a, b) => a.baseOvr - b.baseOvr);
      if (removable.length === 0) break;
      const drop = removable[0];
      if (drop.primaryPos === 'GK') gkCount -= 1;
      const idx = workingMainIds.indexOf(drop.id);
      if (idx !== -1) workingMainIds.splice(idx, 1);
      nextPlayers[drop.id] = {
        ...drop,
        currentClubId: 'free_agent',
      };
    }

    // 4. Pastikan slot Two-Way AI tidak melebihi batas 2 pemain
    const remainingTwoWay = clubTwoWayPlayers.filter(
      (tw) => nextPlayers[tw.id]?.contract?.isTwoWay === true
    );
    if (remainingTwoWay.length > CBA_CONSTANTS.TWO_WAY_MAX) {
      const sortedTw = [...remainingTwoWay].sort((a, b) => b.baseOvr - a.baseOvr);
      for (const dropTw of sortedTw.slice(CBA_CONSTANTS.TWO_WAY_MAX)) {
        nextPlayers[dropTw.id] = {
          ...nextPlayers[dropTw.id],
          currentClubId: 'free_agent',
        };
      }
    }

    // Sinkronkan kembali daftar startingXI + bench + reserveIds klub AI
    const allowedSet = new Set(workingMainIds);
    const nextXI = clonedClub.startingXI
      .filter((id) => allowedSet.has(id))
      .slice(0, 11);
    const usedSet = new Set(nextXI);
    const remainingIds = workingMainIds.filter((id) => !usedSet.has(id));
    while (nextXI.length < 11 && remainingIds.length > 0) {
      const promoted = remainingIds.shift()!;
      nextXI.push(promoted);
      usedSet.add(promoted);
    }
    clonedClub.startingXI = nextXI;
    clonedClub.bench = remainingIds;
    clonedClub.reserveIds = [];
  }

  return {
    clubs: nextClubs,
    players: nextPlayers,
    repairedClubIds,
  };
}

/**
 * Membangun ClubSetup untuk simulasi pertandingan menggunakan prepareSymmetricClubMatchSetup
 * agar seluruh 19 klub AI dan klub gamer diproses secara simetris tanpa bias.
 * Hanya menggunakan maksimal 18 pemain hari laga (11 Starting XI + 7 Matchday Bench).
 */
export function buildClubSetupForMatch(params: {
  club: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  canPlayThisWeek: Record<string, boolean>;
  preserveClubTactics?: boolean;
}): ClubSetup {
  const {
    club,
    players,
    coaches,
    formations,
    strategies,
    canPlayThisWeek,
    preserveClubTactics,
  } = params;
  const allFormationsList = Object.values(formations);
  const allStrategiesList = Object.values(strategies);
  const loadout = validateSelectedTacticalLoadout({
    selectedFormationIds: club.selectedFormationIds ?? [club.formationId],
    selectedTacticIds: club.selectedTacticIds ?? [club.tacticId],
    allFormations: allFormationsList,
    allStrategies: allStrategiesList,
    activeFormationId: club.formationId,
    activeStrategyId: club.tacticId,
  });
  const formation = loadout.activeFormation;
  const strategy = loadout.activeStrategy;
  const coach = coaches[club.coachId] ?? Object.values(coaches)[0];

  const isPlayerEligible = (p: Player | undefined): p is Player =>
    Boolean(p) &&
    Boolean(canPlayThisWeek[p!.id]) &&
    getPlayerSuspendedRemaining(p) === 0 &&
    getPlayerInjuredRemaining(p) === 0;

  const matchdayBenchIds = club.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX);
  const matchday18Ids = Array.from(
    new Set([...club.startingXI.slice(0, 11), ...matchdayBenchIds])
  );
  const matchdayEligibleRoster = matchday18Ids
    .map((id) => players[id])
    .filter(isPlayerEligible);

  // Fallback darurat hanya jika daftar 18 pemain laga kurang dari 11 pemain sehat
  const reserveFallbackIds = Array.from(
    new Set([
      ...club.bench.slice(CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      ...(club.reserveIds ?? []),
    ])
  ).filter((id) => !matchday18Ids.includes(id));

  const fullEligibleRoster =
    matchdayEligibleRoster.length >= 11
      ? matchdayEligibleRoster
      : [
          ...matchdayEligibleRoster,
          ...reserveFallbackIds
            .map((id) => players[id])
            .filter(isPlayerEligible),
        ];

  const rawXI = club.startingXI
    .slice(0, 11)
    .map((id) => players[id])
    .filter(isPlayerEligible);
  const rawBench = matchdayBenchIds
    .map((id) => players[id])
    .filter(isPlayerEligible);

  const strategyStreak =
    club.lastStrategyId === strategy.id
      ? club.consecutiveStrategyWeeks ?? 0
      : 0;

  const baseSetup: ClubSetup = {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    coach,
    formation,
    strategy,
    selectedFormationIds: loadout.selectedFormations.map((f) => f.id),
    selectedTacticIds: loadout.selectedTactics.map((s) => s.id),
    startingXI: rawXI,
    bench: rawBench,
    consecutiveStrategyWeeks: strategyStreak,
    captainId: club.captainId,
    viceCaptainId: club.viceCaptainId,
    isGamer: club.isGamer,
    previousStarterIds: club.previousStarterIds,
    lastStrategyId: club.lastStrategyId,
    tacticChangedThisWeek: Boolean(
      club.lastStrategyId && club.lastStrategyId !== strategy.id
    ),
    nextMatchHarmonyBonus: club.nextMatchHarmonyBonus ?? 0,
    nextMatchOvrTempBonus: club.nextMatchOvrTempBonus ?? 0,
    presidentTraits: club.presidentTraits,
    supporterFanaticism: club.supporterFanaticism,
    supporterMood: club.atmosphere?.supporterMood,
    marketTier: club.marketTier,
  };

  return prepareSymmetricClubMatchSetup({
    club: baseSetup,
    fullRoster: fullEligibleRoster,
    allFormations: allFormationsList,
    allStrategies: allStrategiesList,
    isAiControlled: !club.isGamer,
    tacticExposureScore: club.tacticExposureScore,
    preserveClubTactics,
  });
}

/**
 * Menyusun XI terbaik otomatis bagi klub gamer memakai mesin simetris
 * (prepareSymmetricClubMatchSetup) dengan tetap menjaga pemain cedera/skors di bangku cadangan.
 */
export function arrangeBestSymmetricClubSquad(params: {
  club: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
}): {
  startingXI: string[];
  bench: string[];
  captainId?: string;
  viceCaptainId?: string;
} {
  const { club, players, coaches, formations, strategies } = params;
  const allFormationsList = Object.values(formations);
  const allStrategiesList = Object.values(strategies);
  const formation = formations[club.formationId] ?? allFormationsList[0];
  const strategy = strategies[club.tacticId] ?? allStrategiesList[0];
  const coach = coaches[club.coachId] ?? Object.values(coaches)[0];

  const allClubIds = Array.from(
    new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
  ).filter((id) => Boolean(players[id]));

  // Susunan Kilat hanya memakai pemain Tim Utama ('MAIN'), bebas cedera, dan bebas skorsing
  const fullRoster = allClubIds
    .map((id) => players[id])
    .filter((p) => {
      if (!isMainSquadTierPlayer(p)) return false;
      if (getPlayerInjuredRemaining(p) > 0) return false;
      if (getPlayerSuspendedRemaining(p) > 0) return false;
      if (p.contract?.isTwoWay) {
        return (
          p.age <= 21 &&
          (p.contract.twoWayCallUpsUsed ?? 0) < CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS
        );
      }
      return true;
    });

  const prepared = prepareSymmetricClubMatchSetup({
    club: {
      id: club.id,
      name: club.name,
      shortName: club.shortName,
      coach,
      formation,
      strategy,
      startingXI: [],
      bench: [],
      consecutiveStrategyWeeks: club.consecutiveStrategyWeeks ?? 0,
      captainId: club.captainId,
      viceCaptainId: club.viceCaptainId,
    },
    fullRoster,
    allFormations: allFormationsList,
    allStrategies: allStrategiesList,
    isAiControlled: false,
  });

  const xiIds = prepared.startingXI.map((p) => p.id);
  const usedSet = new Set(xiIds);

  // Jika jumlah pemain MAIN bugar < 11, isi darurat dari pemain MAIN lainnya (tetap kecualikan Reserve/Youth)
  const fallbackMainIds = allClubIds.filter(
    (id) => !usedSet.has(id) && isMainSquadTierPlayer(players[id])
  );
  while (xiIds.length < 11 && fallbackMainIds.length > 0) {
    const nextId = fallbackMainIds.shift()!;
    xiIds.push(nextId);
    usedSet.add(nextId);
  }

  // 7 Bangku Cadangan Matchday (1 GK + 2 DEF + 2 MID + 2 FWD) sudah terurut di prepared.bench
  const matchdayBenchIds: string[] = [];
  for (const p of prepared.bench ?? []) {
    if (matchdayBenchIds.length >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX) break;
    if (!usedSet.has(p.id)) {
      matchdayBenchIds.push(p.id);
      usedSet.add(p.id);
    }
  }

  // Sisa pemain MAIN (#19+) disimpan di bench.slice(7) agar tidak hilang dari skuad utama
  const extraMainIds = allClubIds.filter(
    (id) => !usedSet.has(id) && isMainSquadTierPlayer(players[id])
  );
  const benchIds = [...matchdayBenchIds, ...extraMainIds];

  return {
    startingXI: xiIds,
    bench: benchIds,
    captainId: prepared.captainId,
    viceCaptainId: prepared.viceCaptainId,
  };
}

/**
 * Mengakumulasikan statistik gol & assist dari hasil pertandingan.
 * Gol bunuh diri (goal.isOwnGoal === true) TIDAK ditambahkan ke seasonGoals
 * pemain yang melakukannya agar klasemen Top Skor / Golden Boot tetap murni.
 */
export function applyMatchGoalStatsToPlayers(
  players: Record<string, Player>,
  goals: GoalEvent[]
): void {
  for (const goal of goals) {
    if (!goal.isOwnGoal && players[goal.scorerId]) {
      players[goal.scorerId].seasonGoals += 1;
      players[goal.scorerId].careerGoals =
        (players[goal.scorerId].careerGoals ?? 0) + 1;
    }
    if (!goal.isOwnGoal && goal.assistId && players[goal.assistId]) {
      players[goal.assistId].seasonAssists += 1;
      players[goal.assistId].careerAssists =
        (players[goal.assistId].careerAssists ?? 0) + 1;
    }
  }
}

function computeOrganicPlayerMorale(params: {
  currentMorale: number;
  teamWon: boolean;
  teamDrew: boolean;
  matchRating: number;
  goals: number;
  assists: number;
  isMotm: boolean;
  redCard: boolean;
}): number {
  let delta = params.teamWon ? 3.5 : params.teamDrew ? 0.5 : -3.0;
  if (params.matchRating >= 8.0) delta += 3.5;
  else if (params.matchRating >= 7.2) delta += 1.5;
  else if (params.matchRating < 5.7) delta -= 2.5;
  if (params.goals > 0) delta += Math.min(3, params.goals * 1.5);
  if (params.assists > 0) delta += Math.min(2, params.assists * 1.0);
  if (params.isMotm) delta += 3;
  if (params.redCard) delta -= 4;
  // Mean reversion lembut menuju 68
  const reversion = (68 - params.currentMorale) * 0.08;
  return Math.round(clamp(params.currentMorale + delta + reversion, 25, 99));
}

/**
 * Mengakumulasikan seluruh statistik pemain dari homePlayerStats & awayPlayerStats
 * (berlaku simetris untuk klub gamer & klub AI), termasuk moral, statistik karier all-time,
 * evolusi OVR anti-inflasi, menit bermain, penampilan pengganti, rating musim, stamina, form, dan disiplin.
 */
export function applyMatchResultToPlayers(params: {
  players: Record<string, Player>;
  result: MatchSimulationResult;
  participatingPlayerIds: Set<string>;
}): void {
  const { players, result, participatingPlayerIds } = params;

  const h2hMap = new Map<string, number>();
  for (const slot of [...result.homeEvaluatedXI, ...result.awayEvaluatedXI]) {
    h2hMap.set(slot.player.id, slot.h2hDelta);
  }

  const allStatLines = [...result.homePlayerStats, ...result.awayPlayerStats];
  for (const statLine of allStatLines) {
    const pid = statLine.playerId;
    const p = players[pid];
    if (!p || p.originClubId === 'academy') {
      continue;
    }

    participatingPlayerIds.add(pid);

    p.seasonApps += 1;
    p.seasonAppearances = p.seasonApps;
    p.careerApps = (p.careerApps ?? 0) + 1;
    p.seasonMinutes = (p.seasonMinutes ?? 0) + statLine.minutesPlayed;
    if (!statLine.isStarter) {
      p.seasonSubsOn = (p.seasonSubsOn ?? 0) + 1;
    }
    p.seasonRatingSum = (p.seasonRatingSum ?? 0) + statLine.matchRating;
    p.seasonAvgRating = Number((p.seasonRatingSum / p.seasonApps).toFixed(2));
    if (statLine.yellowCard) {
      p.seasonYellowCards = (p.seasonYellowCards ?? 0) + 1;
    }

    p.seasonKeyDuelsWon += statLine.keyDuelsWon;
    p.seasonH2hDeltaSum += h2hMap.get(pid) ?? 0;
    p.seasonPassesCompleted =
      (p.seasonPassesCompleted ?? 0) + (statLine.passesCompleted ?? 0);
    p.seasonPassesAttempted =
      (p.seasonPassesAttempted ?? 0) + (statLine.passesAttempted ?? 0);
    p.seasonDribblesCompleted =
      (p.seasonDribblesCompleted ?? 0) + (statLine.dribblesCompleted ?? 0);
    p.seasonDribblesAttempted =
      (p.seasonDribblesAttempted ?? 0) + (statLine.dribblesAttempted ?? 0);
    p.seasonTacklesAndInterceptions =
      (p.seasonTacklesAndInterceptions ?? 0) +
      (statLine.tacklesAndInterceptions ?? 0);
    p.seasonTechnicalTotals = {
      appearances: p.seasonApps,
      minutesPlayed: p.seasonMinutes ?? 0,
      goals: p.seasonGoals,
      assists: p.seasonAssists,
      passesCompleted: p.seasonPassesCompleted,
      passesAttempted: p.seasonPassesAttempted,
      dribblesCompleted: p.seasonDribblesCompleted,
      dribblesAttempted: p.seasonDribblesAttempted,
      tacklesAndInterceptions: p.seasonTacklesAndInterceptions,
      saves: p.seasonSaves + (statLine.assignedPos === 'GK' ? statLine.saves : 0),
      cleanSheets:
        p.seasonCleanSheets +
        (statLine.assignedPos === 'GK' && statLine.goalsConceded === 0 ? 1 : 0),
      averageRating: p.seasonAvgRating ?? 6.5,
    };

    const loss = result.playerStaminaLoss[pid] ?? 0;
    const afterExertion = clamp(p.stamina - loss, 15, 100);
    p.stamina = computeWeeklyStaminaRecovery({
      currentStamina: afterExertion,
      age: p.age,
      minutesPlayed: statLine.minutesPlayed,
      isInjured: getPlayerInjuredRemaining(p) > 0,
    });

    if (typeof result.playerNextForm[pid] === 'number') {
      p.form = result.playerNextForm[pid];
    }

    const isHomeTeam = statLine.teamId === result.homeClubId;
    const teamWon = isHomeTeam
      ? result.outcome === 'HOME_WIN'
      : result.outcome === 'AWAY_WIN';
    const teamDrew = result.outcome === 'DRAW';

    const engineMorale = result.playerNextMorale?.[pid];
    p.morale =
      typeof engineMorale === 'number'
        ? Math.round(clamp(engineMorale, 25, 99))
        : computeOrganicPlayerMorale({
            currentMorale: p.morale ?? 68,
            teamWon,
            teamDrew,
            matchRating: statLine.matchRating,
            goals: statLine.goals,
            assists: statLine.assists,
            isMotm: pid === result.motmPlayerId,
            redCard: statLine.redCard,
          });

    if (statLine.assignedPos === 'GK') {
      p.seasonConceded += statLine.goalsConceded;
      p.seasonSaves += statLine.saves;
      if (statLine.goalsConceded === 0) {
        p.seasonCleanSheets += 1;
        p.careerCleanSheets = (p.careerCleanSheets ?? 0) + 1;
      }
    }

    // Evolusi Rating (baseOvr) Anti-Inflasi
    const delta = result.playerOvrDelta[pid] ?? statLine.ovrDelta ?? 0;
    let nextProgress = Number(((p.ovrProgress ?? 0) + delta).toFixed(4));

    if (nextProgress >= 1.0) {
      p.baseOvr = Math.min(95, p.baseOvr + 1);
      p.seasonOvrDelta = (p.seasonOvrDelta ?? 0) + 1;
      nextProgress = Number((nextProgress - 1.0).toFixed(4));
    } else if (nextProgress <= -1.0) {
      p.baseOvr = Math.max(50, p.baseOvr - 1);
      p.seasonOvrDelta = (p.seasonOvrDelta ?? 0) - 1;
      nextProgress = Number((nextProgress + 1.0).toFixed(4));
    }
    p.ovrProgress = nextProgress;
  }

  // Pastikan gol bunuh diri tidak pernah masuk ke seasonGoals/careerGoals
  applyMatchGoalStatsToPlayers(players, result.goals);

  if (result.motmPlayerId && players[result.motmPlayerId]) {
    players[result.motmPlayerId].seasonMotmCount += 1;
    players[result.motmPlayerId].careerMotm =
      (players[result.motmPlayerId].careerMotm ?? 0) + 1;
  }

  for (const ev of result.events) {
    const p = players[ev.playerId];
    if (!p) continue;
    if (ev.type === 'INJURY') {
      p.injuryWeeks = Math.max(p.injuryWeeks, ev.injuryWeeks ?? 1);
      p.morale = Math.round(clamp((p.morale ?? 68) - 4, 25, 99));
    } else if (ev.type === 'RED_CARD') {
      p.seasonRedCards += 1;
      p.suspendedWeeks += 1;
    } else if (ev.type === 'YELLOW_CARD') {
      p.yellowCards += 1;
      if (ev.suspendedNextWeek) {
        p.suspendedWeeks += 1;
      }
    }
  }
}

/**
 * Pemulihan pemain cadangan yang tidak bermain + penambahan weeksAtClub setiap pekan
 * untuk seluruh pemain di ke-20 klub (Gamer & AI).
 */
export function applyRestedBenchStaminaRecovery(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  participatingPlayerIds: Set<string>
): void {
  const processedIds = new Set<string>();

  for (const club of Object.values(clubs)) {
    const matchday18Set = new Set([
      ...club.startingXI.slice(0, 11),
      ...club.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    ]);
    const squadIds = Array.from(
      new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
    );
    for (const pid of squadIds) {
      const p = players[pid];
      if (!p || p.originClubId === 'academy' || processedIds.has(pid)) {
        continue;
      }
      processedIds.add(pid);

      // Tambah lama bergabung di klub (+1 pekan per pekan liga)
      p.weeksAtClub = (p.weeksAtClub ?? 0) + 1;

      if (!participatingPlayerIds.has(pid)) {
        const isReservePlayer = !matchday18Set.has(pid);
        const reserveExtraBonus = isReservePlayer ? 6 : 0;
        if (p.injuryWeeks === 0) {
          const recovery = randomInt(20, 25);
          p.stamina = Math.min(100, p.stamina + recovery + reserveExtraBonus);
        } else if (reserveExtraBonus > 0) {
          p.stamina = Math.min(100, p.stamina + reserveExtraBonus);
        }
        // Drift moral tipis untuk cadangan yang tidak turun bermain
        const curMorale = p.morale ?? 68;
        if (p.injuryWeeks === 0 && p.suspendedWeeks === 0) {
          p.morale = Math.round(clamp(curMorale - 0.5 + (68 - curMorale) * 0.04, 25, 99));
        }
      }
    }
  }
}

/**
 * Mencatat sorotan skor laga & kontribusi legenda klub setiap pekan ke dalam LeagueHistoryState
 * untuk seluruh 20 klub secara permanen.
 */
export function recordMatchdayIntoLeagueHistory(params: {
  history: LeagueHistoryState;
  season: number;
  week: number;
  weekResults: MatchSimulationResult[];
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
}): LeagueHistoryState {
  const { history, season, week, weekResults, clubs, players } = params;

  const nextClubAllTime: Record<string, ClubAllTimeRecord> = {};
  for (const [cid, rec] of Object.entries(history.clubAllTimeRecords)) {
    nextClubAllTime[cid] = {
      ...rec,
      legendsByPlayerId: { ...rec.legendsByPlayerId },
    };
  }

  for (const club of Object.values(clubs)) {
    if (!nextClubAllTime[club.id]) {
      nextClubAllTime[club.id] = {
        clubId: club.id,
        clubName: club.name,
        shortName: club.shortName,
        titles: 0,
        top4Finishes: 0,
        seasonsPlayed: 0,
        totalPts: 0,
        totalWins: 0,
        totalDraws: 0,
        totalLosses: 0,
        totalGf: 0,
        totalGa: 0,
        bestSeasonPts: null,
        bestRank: null,
        legendsByPlayerId: {},
      };
    }
  }

  let currentSeasonBiggestWin = history.currentSeasonBiggestWin;
  let currentSeasonHighestScoring = history.currentSeasonHighestScoring;
  let allTimeBiggestWin = history.allTimeLeagueRecords.biggestWin;
  let allTimeHighestScoring = history.allTimeLeagueRecords.highestScoringMatch;
  const nextHeadToHeadHistory: SeasonHeadToHeadMeeting[] = [
    ...(history.headToHeadHistory ?? []),
  ];
  let nextAllTimeHeadToHead: Record<string, AllTimeHeadToHeadRecord> = {
    ...(history.allTimeHeadToHead ?? {}),
  };

  for (const res of weekResults) {
    const home = clubs[res.homeClubId];
    const away = clubs[res.awayClubId];
    if (home && away) {
      nextHeadToHeadHistory.push({
        matchweek: week,
        homeClubId: home.id,
        homeClubName: home.name,
        awayClubId: away.id,
        awayClubName: away.name,
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
      });
      nextAllTimeHeadToHead = updateAllTimeHeadToHeadMap(nextAllTimeHeadToHead, {
        season,
        homeClubId: home.id,
        homeClubName: home.name,
        awayClubId: away.id,
        awayClubName: away.name,
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
      });
      const margin = Math.abs(res.homeGoals - res.awayGoals);
      const totalGoals = res.homeGoals + res.awayGoals;
      const highlight: MatchHighlightRecord = {
        season,
        week,
        homeClubId: home.id,
        homeClubName: home.name,
        homeShortName: home.shortName,
        awayClubId: away.id,
        awayClubName: away.name,
        awayShortName: away.shortName,
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
        margin,
        totalGoals,
      };

      if (
        !currentSeasonBiggestWin ||
        margin > currentSeasonBiggestWin.margin ||
        (margin === currentSeasonBiggestWin.margin &&
          totalGoals > currentSeasonBiggestWin.totalGoals)
      ) {
        currentSeasonBiggestWin = highlight;
      }
      if (
        !currentSeasonHighestScoring ||
        totalGoals > currentSeasonHighestScoring.totalGoals ||
        (totalGoals === currentSeasonHighestScoring.totalGoals &&
          margin > currentSeasonHighestScoring.margin)
      ) {
        currentSeasonHighestScoring = highlight;
      }
      if (
        !allTimeBiggestWin ||
        margin > allTimeBiggestWin.margin ||
        (margin === allTimeBiggestWin.margin &&
          totalGoals > allTimeBiggestWin.totalGoals)
      ) {
        allTimeBiggestWin = highlight;
      }
      if (
        !allTimeHighestScoring ||
        totalGoals > allTimeHighestScoring.totalGoals ||
        (totalGoals === allTimeHighestScoring.totalGoals &&
          margin > allTimeHighestScoring.margin)
      ) {
        allTimeHighestScoring = highlight;
      }
    }

    // Catat kontribusi setiap pemain pada klub tempat ia bermain pada pekan ini
    for (const statLine of [...res.homePlayerStats, ...res.awayPlayerStats]) {
      const clubRec = nextClubAllTime[statLine.teamId];
      const p = players[statLine.playerId];
      if (!clubRec || !p || p.originClubId === 'academy') continue;

      const prevLegend = clubRec.legendsByPlayerId[p.id] ?? {
        playerId: p.id,
        playerName: p.name,
        primaryPos: p.primaryPos,
        apps: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        motm: 0,
        contributionScore: 0,
      };

      const nextApps = prevLegend.apps + 1;
      const nextGoals = prevLegend.goals + statLine.goals;
      const nextAssists = prevLegend.assists + statLine.assists;
      const nextCs =
        prevLegend.cleanSheets +
        (statLine.assignedPos === 'GK' && statLine.goalsConceded === 0 ? 1 : 0);
      const nextMotm =
        prevLegend.motm + (statLine.playerId === res.motmPlayerId ? 1 : 0);

      clubRec.legendsByPlayerId[p.id] = {
        ...prevLegend,
        playerName: p.name,
        primaryPos: p.primaryPos,
        apps: nextApps,
        goals: nextGoals,
        assists: nextAssists,
        cleanSheets: nextCs,
        motm: nextMotm,
        contributionScore: Number(
          (
            nextGoals * 3 +
            nextAssists * 2 +
            nextCs * 2 +
            nextMotm * 2 +
            nextApps * 0.4
          ).toFixed(1)
        ),
      };
    }
  }

  return {
    ...history,
    allTimeLeagueRecords: {
      ...history.allTimeLeagueRecords,
      biggestWin: allTimeBiggestWin,
      highestScoringMatch: allTimeHighestScoring,
    },
    clubAllTimeRecords: nextClubAllTime,
    currentSeasonBiggestWin,
    currentSeasonHighestScoring,
    headToHeadHistory: nextHeadToHeadHistory,
    allTimeHeadToHead: nextAllTimeHeadToHead,
  };
}

export function extractSeasonHeadToHeadFromFixtures(
  fixtures: Fixture[],
  clubs: Record<string, ClubState>
): SeasonHeadToHeadMeeting[] {
  const meetings: SeasonHeadToHeadMeeting[] = [];
  for (const fix of fixtures) {
    if (
      !fix.played ||
      fix.homeGoals === undefined ||
      fix.awayGoals === undefined
    ) {
      continue;
    }
    const home = clubs[fix.homeClubId];
    const away = clubs[fix.awayClubId];
    if (!home || !away) continue;
    meetings.push({
      matchweek: fix.matchweek,
      homeClubId: home.id,
      homeClubName: home.name,
      awayClubId: away.id,
      awayClubName: away.name,
      homeGoals: fix.homeGoals,
      awayGoals: fix.awayGoals,
    });
  }
  return meetings;
}

function mergeAllTimeLeaderboard(
  existing: AllTimePlayerLeaderboardEntry[],
  candidates: AllTimePlayerLeaderboardEntry[],
  limit = 15
): AllTimePlayerLeaderboardEntry[] {
  const byId = new Map<string, AllTimePlayerLeaderboardEntry>();
  for (const item of existing) {
    byId.set(item.playerId, item);
  }
  for (const item of candidates) {
    const prev = byId.get(item.playerId);
    if (!prev || item.value >= prev.value) {
      byId.set(item.playerId, item);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return (b.secondaryValue ?? 0) - (a.secondaryValue ?? 0);
    })
    .slice(0, limit);
}

/**
 * Mengarsipkan klasemen, penghargaan, trofi, rekor klub, dan rekor all-time liga
 * di akhir Pekan 38 secara permanen.
 */
export function appendUniqueClubTrophy(
  club: ClubState,
  entry: ClubTrophyRecord
): void {
  const existing = club.trophyCabinet ?? [];
  const dupIdx = existing.findIndex(
    (t) => t.season === entry.season && t.type === entry.type
  );
  if (dupIdx >= 0) {
    club.trophyCabinet = existing.map((t, i) => (i === dupIdx ? entry : t));
  } else {
    club.trophyCabinet = [...existing, entry];
  }
}

export function applySeasonClubTrophies(
  clubsMap: Record<string, ClubState>,
  season: number,
  awards: SeasonAwardsResult
): void {
  const add = (clubId: string, entry: ClubTrophyRecord) => {
    const c = clubsMap[clubId];
    if (!c) return;
    appendUniqueClubTrophy(c, entry);
  };

  add(awards.clubAwards.champion.clubId, {
    season,
    type: 'LEAGUE_CHAMPION',
    label: 'Juara Liga',
    detail: awards.clubAwards.champion.metricText,
  });
  if (awards.clubAwards.runnerUp.clubId !== awards.clubAwards.champion.clubId) {
    add(awards.clubAwards.runnerUp.clubId, {
      season,
      type: 'RUNNER_UP',
      label: 'Runner-Up Liga',
      detail: awards.clubAwards.runnerUp.metricText,
    });
  }
  add(awards.clubAwards.bestAttack.clubId, {
    season,
    type: 'BEST_ATTACK',
    label: 'Serangan Terbaik',
    detail: awards.clubAwards.bestAttack.metricText,
  });
  add(awards.clubAwards.bestDefense.clubId, {
    season,
    type: 'BEST_DEFENSE',
    label: 'Pertahanan Terbaik',
    detail: awards.clubAwards.bestDefense.metricText,
  });
  add(awards.clubAwards.fairPlay.clubId, {
    season,
    type: 'FAIR_PLAY',
    label: 'Fair Play Award',
    detail: awards.clubAwards.fairPlay.metricText,
  });
  add(awards.clubAwards.overachiever.clubId, {
    season,
    type: 'OVERACHIEVER',
    label: 'Kejutan Musim Ini',
    detail: awards.clubAwards.overachiever.metricText,
  });
}

export function applyPlayerSeasonAwardsIncrement(
  player: Player,
  awards: SeasonAwardsResult,
  skipIncrement = false
): { updatedAwards: Player['careerAwards']; awardBonus: number } {
  const baseAwards = {
    goldenBoot: player.careerAwards?.goldenBoot ?? 0,
    goldenGlove: player.careerAwards?.goldenGlove ?? 0,
    ballonDor: player.careerAwards?.ballonDor ?? 0,
    playmaker: player.careerAwards?.playmaker ?? 0,
    defenderOfSeason: player.careerAwards?.defenderOfSeason ?? 0,
    midfielderOfSeason: player.careerAwards?.midfielderOfSeason ?? 0,
    youngPlayerOfSeason: player.careerAwards?.youngPlayerOfSeason ?? 0,
    teamOfTheSeason: player.careerAwards?.teamOfTheSeason ?? 0,
  };
  if (skipIncrement) {
    return { updatedAwards: baseAwards, awardBonus: 0 };
  }
  const totsIds = new Set(awards.teamOfTheSeason.map((slot) => slot.playerId));
  let awardBonus = 0;
  if (player.id && player.id === awards.goldenBoot.playerId) {
    awardBonus += 1;
    baseAwards.goldenBoot += 1;
  }
  if (player.id && player.id === awards.playmaker.playerId) {
    awardBonus += 1;
    baseAwards.playmaker += 1;
  }
  if (player.id && player.id === awards.goldenGlove.playerId) {
    awardBonus += 1;
    baseAwards.goldenGlove += 1;
  }
  if (player.id && player.id === awards.ballonDor.playerId) {
    awardBonus += 2;
    baseAwards.ballonDor += 1;
  }
  if (player.id && player.id === awards.defenderOfSeason.playerId) {
    baseAwards.defenderOfSeason += 1;
  }
  if (player.id && player.id === awards.midfielderOfSeason.playerId) {
    baseAwards.midfielderOfSeason += 1;
  }
  if (player.id && player.id === awards.youngPlayerOfSeason.playerId) {
    baseAwards.youngPlayerOfSeason += 1;
  }
  if (player.id && totsIds.has(player.id)) {
    baseAwards.teamOfTheSeason += 1;
  }
  return { updatedAwards: baseAwards, awardBonus };
}

export function finalizeSeasonIntoLeagueHistory(params: {
  history: LeagueHistoryState;
  season: number;
  standings: LeagueStandingRow[];
  awards: SeasonAwardsResult;
  clubs: Record<string, ClubState>;
  oldPlayers: Record<string, Player>;
  updatedPlayers: Record<string, Player>;
  retiredPlayers: RetiredPlayerRecord[];
}): LeagueHistoryState {
  const { history, season, standings, awards, clubs, oldPlayers } = params;
  const alreadyArchived = history.seasonArchives.some((s) => s.season === season);

  const champ = standings[0];
  const runner = standings[1] ?? standings[0];
  const third = standings[2] ?? standings[0];
  const fourth = standings[3] ?? standings[0];

  const seasonArchive: SeasonArchiveEntry = {
    season,
    champion: {
      clubId: champ.clubId,
      clubName: champ.clubName,
      shortName: champ.shortName,
      pts: champ.pts,
      won: champ.won,
      drawn: champ.drawn,
      lost: champ.lost,
      gf: champ.gf,
      ga: champ.ga,
    },
    runnerUp: {
      clubId: runner.clubId,
      clubName: runner.clubName,
      shortName: runner.shortName,
      pts: runner.pts,
    },
    thirdPlace: {
      clubId: third.clubId,
      clubName: third.clubName,
      shortName: third.shortName,
      pts: third.pts,
    },
    fourthPlace: {
      clubId: fourth.clubId,
      clubName: fourth.clubName,
      shortName: fourth.shortName,
      pts: fourth.pts,
    },
    awards,
    highestScoringMatch: history.currentSeasonHighestScoring,
    biggestWinMatch: history.currentSeasonBiggestWin,
  };

  // Update 20 Club Season History & All-Time Records
  const nextClubSeasonHistory: Record<string, ClubSeasonArchiveEntry[]> = {
    ...history.clubSeasonHistory,
  };
  const nextClubAllTime: Record<string, ClubAllTimeRecord> = {};
  for (const [cid, rec] of Object.entries(history.clubAllTimeRecords)) {
    nextClubAllTime[cid] = {
      ...rec,
      legendsByPlayerId: { ...rec.legendsByPlayerId },
    };
  }

  let {
    mostPointsInSeason,
    mostWinsInSeason,
    mostGoalsInSeason,
    fewestConcededInSeason,
    biggestWin,
    highestScoringMatch,
    topScorers,
    topAssisters,
    topCleanSheets,
    topBallonDor,
  } = history.allTimeLeagueRecords;

  const oldPlayersList = Object.values(oldPlayers).filter(
    (p) => p.originClubId !== 'academy'
  );

  for (const row of standings) {
    const club = clubs[row.clubId];
    const clubPlayers = oldPlayersList.filter((p) => p.currentClubId === row.clubId);
    const topScorerP = [...clubPlayers].sort(
      (a, b) => b.seasonGoals - a.seasonGoals || (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0)
    )[0];
    const bestRatedP = [...clubPlayers]
      .filter((p) => p.seasonApps >= 5)
      .sort((a, b) => {
        const rA = (a.seasonRatingSum ?? a.seasonApps * 6.0) / Math.max(1, a.seasonApps);
        const rB = (b.seasonRatingSum ?? b.seasonApps * 6.0) / Math.max(1, b.seasonApps);
        return rB - rA;
      })[0];

    const seasonTrophies = (club?.trophyCabinet ?? [])
      .filter((t) => t.season === season)
      .map((t) => t.label);

    const clubEntry: ClubSeasonArchiveEntry = {
      season,
      rank: row.rank,
      pts: row.pts,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
      gf: row.gf,
      ga: row.ga,
      topScorer: topScorerP
        ? { playerId: topScorerP.id, name: topScorerP.name, goals: topScorerP.seasonGoals }
        : null,
      bestPlayer: bestRatedP
        ? {
            playerId: bestRatedP.id,
            name: bestRatedP.name,
            avgRating: Number(
              (
                (bestRatedP.seasonRatingSum ?? bestRatedP.seasonApps * 6.0) /
                Math.max(1, bestRatedP.seasonApps)
              ).toFixed(2)
            ),
          }
        : null,
      trophies: seasonTrophies,
    };

    nextClubSeasonHistory[row.clubId] = [
      ...(nextClubSeasonHistory[row.clubId] ?? []).filter((e) => e.season !== season),
      clubEntry,
    ];

    const prevRec = nextClubAllTime[row.clubId] ?? {
      clubId: row.clubId,
      clubName: row.clubName,
      shortName: row.shortName,
      titles: 0,
      top4Finishes: 0,
      seasonsPlayed: 0,
      totalPts: 0,
      totalWins: 0,
      totalDraws: 0,
      totalLosses: 0,
      totalGf: 0,
      totalGa: 0,
      bestSeasonPts: null,
      bestRank: null,
      legendsByPlayerId: {},
    };

    nextClubAllTime[row.clubId] = alreadyArchived
      ? {
          ...prevRec,
          clubName: row.clubName,
          shortName: row.shortName,
        }
      : {
          ...prevRec,
          clubName: row.clubName,
          shortName: row.shortName,
          titles: prevRec.titles + (row.rank === 1 ? 1 : 0),
          top4Finishes: prevRec.top4Finishes + (row.rank <= 4 ? 1 : 0),
          seasonsPlayed: prevRec.seasonsPlayed + 1,
          totalPts: prevRec.totalPts + row.pts,
          totalWins: prevRec.totalWins + row.won,
          totalDraws: prevRec.totalDraws + row.drawn,
          totalLosses: prevRec.totalLosses + row.lost,
          totalGf: prevRec.totalGf + row.gf,
          totalGa: prevRec.totalGa + row.ga,
          bestSeasonPts:
            !prevRec.bestSeasonPts || row.pts > prevRec.bestSeasonPts.pts
              ? { pts: row.pts, season }
              : prevRec.bestSeasonPts,
          bestRank:
            !prevRec.bestRank || row.rank < prevRec.bestRank.rank
              ? { rank: row.rank, season }
              : prevRec.bestRank,
        };

    if (!mostPointsInSeason || row.pts > mostPointsInSeason.value) {
      mostPointsInSeason = {
        value: row.pts,
        clubId: row.clubId,
        clubName: row.clubName,
        season,
      };
    }
    if (!mostWinsInSeason || row.won > mostWinsInSeason.value) {
      mostWinsInSeason = {
        value: row.won,
        clubId: row.clubId,
        clubName: row.clubName,
        season,
      };
    }
    if (!mostGoalsInSeason || row.gf > mostGoalsInSeason.value) {
      mostGoalsInSeason = {
        value: row.gf,
        clubId: row.clubId,
        clubName: row.clubName,
        season,
      };
    }
    if (!fewestConcededInSeason || row.ga < fewestConcededInSeason.value) {
      fewestConcededInSeason = {
        value: row.ga,
        clubId: row.clubId,
        clubName: row.clubName,
        season,
      };
    }
  }

  // Update All-Time Player Leaderboards (termasuk pemain yang baru saja pensiun!)
  const toEntry = (
    p: Player,
    value: number,
    secondaryValue?: number
  ): AllTimePlayerLeaderboardEntry => ({
    playerId: p.id,
    playerName: p.name,
    primaryPos: p.primaryPos,
    lastClubId: p.currentClubId,
    lastClubName: clubs[p.currentClubId]?.name ?? p.currentClubId,
    value,
    secondaryValue,
  });

  topScorers = mergeAllTimeLeaderboard(
    topScorers,
    oldPlayersList
      .filter((p) => (p.careerGoals ?? p.seasonGoals) > 0)
      .map((p) =>
        toEntry(
          p,
          p.careerGoals ?? p.seasonGoals,
          p.careerApps ?? p.seasonApps
        )
      )
  );
  topAssisters = mergeAllTimeLeaderboard(
    topAssisters,
    oldPlayersList
      .filter((p) => (p.careerAssists ?? p.seasonAssists) > 0)
      .map((p) =>
        toEntry(
          p,
          p.careerAssists ?? p.seasonAssists,
          p.careerApps ?? p.seasonApps
        )
      )
  );
  topCleanSheets = mergeAllTimeLeaderboard(
    topCleanSheets,
    oldPlayersList
      .filter((p) => p.primaryPos === 'GK' && (p.careerCleanSheets ?? p.seasonCleanSheets) > 0)
      .map((p) =>
        toEntry(
          p,
          p.careerCleanSheets ?? p.seasonCleanSheets,
          p.careerApps ?? p.seasonApps
        )
      )
  );

  const ballonWinnerOld = oldPlayers[awards.ballonDor.playerId];
  if (ballonWinnerOld) {
    const updatedBallonPlayer = params.updatedPlayers[awards.ballonDor.playerId];
    const baseOldCount = ballonWinnerOld.careerAwards?.ballonDor ?? 0;
    const syncedCount = alreadyArchived
      ? Math.max(baseOldCount, updatedBallonPlayer?.careerAwards?.ballonDor ?? baseOldCount)
      : Math.max(
          updatedBallonPlayer?.careerAwards?.ballonDor ?? 0,
          baseOldCount + 1
        );
    topBallonDor = mergeAllTimeLeaderboard(topBallonDor, [
      toEntry(
        ballonWinnerOld,
        syncedCount,
        ballonWinnerOld.careerGoals ?? ballonWinnerOld.seasonGoals
      ),
    ]);
  }

  const prevAllTimeMilestones = history.allTimeHallOfFameMilestones ?? [];
  const endSeasonMilestones: HallOfFameMilestone[] = [];
  if (champ?.clubId) {
    endSeasonMilestones.push({
      id: `HOF-CHAMP-S${season}-${champ.clubId}`,
      season,
      matchweek: 38,
      category: 'CHAMPION_DNA',
      title: `Juara Liga Musim ${season}`,
      holderName: champ.clubName,
      clubName: champ.clubName,
      valueLabel: `${champ.pts} Poin • ${champ.won}M-${champ.drawn}S-${champ.lost}K`,
    });
  }
  if (awards.ballonDor.playerId) {
    endSeasonMilestones.push({
      id: `HOF-POTY-S${season}-${awards.ballonDor.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Ballon d'Or Musim ${season}`,
      holderName: awards.ballonDor.playerName,
      clubName: awards.ballonDor.clubName,
      valueLabel: `${awards.ballonDor.metricValue} ${awards.ballonDor.metricLabel}`,
    });
  }
  if (awards.goldenBoot.playerId) {
    endSeasonMilestones.push({
      id: `HOF-BOOT-S${season}-${awards.goldenBoot.playerId}`,
      season,
      matchweek: 38,
      category: 'GOLDEN_BOOT',
      title: `Sepatu Emas Musim ${season}`,
      holderName: awards.goldenBoot.playerName,
      clubName: awards.goldenBoot.clubName,
      valueLabel: `${awards.goldenBoot.metricValue} Gol`,
    });
  }
  if (awards.playmaker.playerId) {
    endSeasonMilestones.push({
      id: `HOF-PLAYMAKER-S${season}-${awards.playmaker.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Playmaker Terbaik Musim ${season}`,
      holderName: awards.playmaker.playerName,
      clubName: awards.playmaker.clubName,
      valueLabel: `${awards.playmaker.metricValue} Assist`,
    });
  }
  if (awards.goldenGlove.playerId) {
    endSeasonMilestones.push({
      id: `HOF-GLOVE-S${season}-${awards.goldenGlove.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Sarung Tangan Emas Musim ${season}`,
      holderName: awards.goldenGlove.playerName,
      clubName: awards.goldenGlove.clubName,
      valueLabel: `${awards.goldenGlove.metricValue} Clean Sheet`,
    });
  }
  if (awards.defenderOfSeason.playerId) {
    endSeasonMilestones.push({
      id: `HOF-DEF-S${season}-${awards.defenderOfSeason.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Bek Terbaik Musim ${season}`,
      holderName: awards.defenderOfSeason.playerName,
      clubName: awards.defenderOfSeason.clubName,
      valueLabel: `Rtg ${awards.defenderOfSeason.metricValue}`,
    });
  }
  if (awards.midfielderOfSeason.playerId) {
    endSeasonMilestones.push({
      id: `HOF-MID-S${season}-${awards.midfielderOfSeason.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Gelandang Terbaik Musim ${season}`,
      holderName: awards.midfielderOfSeason.playerName,
      clubName: awards.midfielderOfSeason.clubName,
      valueLabel: `Skor ${awards.midfielderOfSeason.metricValue}`,
    });
  }
  if (awards.youngPlayerOfSeason.playerId) {
    endSeasonMilestones.push({
      id: `HOF-YNG-S${season}-${awards.youngPlayerOfSeason.playerId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Pemain Muda Terbaik Musim ${season}`,
      holderName: awards.youngPlayerOfSeason.playerName,
      clubName: awards.youngPlayerOfSeason.clubName,
      valueLabel: `${awards.youngPlayerOfSeason.metricValue} ${awards.youngPlayerOfSeason.metricLabel}`,
    });
  }
  if (awards.managerOfSeason.coachId) {
    endSeasonMilestones.push({
      id: `HOF-MGR-S${season}-${awards.managerOfSeason.coachId}`,
      season,
      matchweek: 38,
      category: 'INDIVIDUAL_AWARD',
      title: `Pelatih Terbaik Musim ${season}`,
      holderName: awards.managerOfSeason.coachName,
      clubName: awards.managerOfSeason.clubName,
      valueLabel: `Finis #${awards.managerOfSeason.rank} • ${awards.managerOfSeason.pts} Poin`,
    });
  }
  const mergedMilestonesMap = new Map<string, HallOfFameMilestone>();
  for (const m of [
    ...prevAllTimeMilestones,
    ...(history.seasonSyncState?.hallOfFame ?? []),
    ...endSeasonMilestones,
  ]) {
    mergedMilestonesMap.set(m.id, m);
  }

  return {
    seasonArchives: [
      ...history.seasonArchives.filter((s) => s.season !== season),
      seasonArchive,
    ],
    allTimeLeagueRecords: {
      mostPointsInSeason,
      mostWinsInSeason,
      mostGoalsInSeason,
      fewestConcededInSeason,
      biggestWin,
      highestScoringMatch,
      topScorers,
      topAssisters,
      topCleanSheets,
      topBallonDor,
    },
    clubSeasonHistory: nextClubSeasonHistory,
    clubAllTimeRecords: nextClubAllTime,
    currentSeasonBiggestWin: null,
    currentSeasonHighestScoring: null,
    headToHeadHistory: [],
    allTimeHeadToHead: history.allTimeHeadToHead ?? {},
    triggeredQuantumEventIds: [],
    allTimeHallOfFameMilestones: Array.from(mergedMilestonesMap.values()),
    seasonSyncState: {
      seasonNumber: season + 1,
      playerLedger: {},
      clubFanaticism: { ...(history.seasonSyncState?.clubFanaticism ?? {}) },
      hallOfFame: [],
      committedMatchKeys: [],
    },
  };
}

/**
 * Menghitung skor Harmoni Tim (0 - 100) dari kecocokan segitiga taktik & sinergi pemain di XI.
 */
export function computeOrganicTeamHarmony(params: {
  coach?: Coach;
  formation?: Formation;
  strategy?: Strategy;
  quantumMatrix: QuantumMatrix;
  evaluatedXI: EvaluatedPlayerSlot[];
}): { score: number; label: string } {
  const { coach, formation, strategy, quantumMatrix, evaluatedXI } = params;
  if (!coach || !formation || !strategy) {
    return { score: 70, label: 'Harmonis' };
  }

  const triangle = evaluateTacticalTriangle(coach, formation, strategy, quantumMatrix);
  const formationFitMult =
    strategy.id === 'wing_play' && !formation.hasWingPresence
      ? 0.82
      : coach.preferredFormations.includes(formation.id)
        ? 1.0
        : 0.92;
  const avgSynergy =
    evaluatedXI.length > 0
      ? evaluatedXI.reduce((acc, s) => acc + s.synergyBonus, 0) / evaluatedXI.length
      : 0;
  const avgFit =
    evaluatedXI.length > 0
      ? evaluatedXI.reduce((acc, s) => acc + s.positionMultiplier, 0) / evaluatedXI.length
      : 0.9;
  const avgMorale =
    evaluatedXI.length > 0
      ? evaluatedXI.reduce((acc, s) => acc + (s.player.morale ?? 68), 0) / evaluatedXI.length
      : 68;

  const rawScore =
    triangle.coachMultiplier * 52 +
    formationFitMult * 20 +
    avgFit * 16 +
    avgSynergy * 3.5 +
    (avgMorale - 60) * 0.22;

  const score = Math.round(clamp(rawScore, 35, 99));
  const label =
    score >= 86
      ? 'Sangat Harmonis'
      : score >= 74
        ? 'Harmonis'
        : score >= 62
          ? 'Cukup Selaras'
          : 'Kurang Selaras';

  return { score, label };
}

export interface ChronologicalHighlightItem {
  minute: number;
  category:
    | 'GOAL'
    | 'SUB'
    | 'CARD'
    | 'INJURY'
    | 'SAVE'
    | 'BIG_CHANCE_MISSED'
    | 'WOODWORK'
    | 'GREAT_SAVE'
    | 'HARD_TACKLE'
    | 'BLUNDER'
    | 'INTERCEPT'
    | 'CLEARANCE'
    | 'SHOT_BLOCKED'
    | 'GK_SWEEPER_RUSH'
    | 'PITCH_BRAWL';
  icon: string;
  title?: string;
  text: string;
  teamId?: string;
}

/**
 * Mengembalikan daftar sorotan momen kunci berurutan (1' - 90') dari hasil simulasi laga.
 * Menggunakan result.narrative.chronologicalHighlights bila tersedia, atau merangkai kronologi
 * lengkap dari gol, pergantian pemain, kartu, cedera, dan aksi kiper.
 */
export function buildChronologicalMatchHighlights(
  result: MatchSimulationResult,
  clubs: Record<string, ClubState>
): ChronologicalHighlightItem[] {
  if (
    result.narrative?.chronologicalHighlights &&
    result.narrative.chronologicalHighlights.length > 0
  ) {
    return [...result.narrative.chronologicalHighlights]
      .map((ev) => ({
        minute: ev.minute,
        category: ev.category,
        icon: ev.icon,
        title: ev.title,
        text: ev.narrative,
        teamId: ev.teamId,
      }))
      .sort((a, b) => a.minute - b.minute);
  }

  const items: ChronologicalHighlightItem[] = [];

  for (const g of result.goals) {
    const clubLabel = clubs[g.teamId]?.name ?? g.teamId;
    const tag = g.isOwnGoal
      ? 'Gol Bunuh Diri'
      : g.isPenalty
        ? 'Penalti'
        : g.isQuantumTunneling
          ? 'Gol Kejutan'
          : g.goalTypeLabel || 'Gol';
    items.push({
      minute: g.minute,
      category: 'GOAL',
      icon: '⚽',
      teamId: g.teamId,
      text: `[${clubLabel}] ${g.scorerName}${g.assistName ? ` (assist ${g.assistName})` : ''} — ${tag} (${g.scoreAfterGoal})`,
    });
  }

  for (const sub of result.substitutions ?? []) {
    const clubLabel = clubs[sub.teamId]?.name ?? sub.teamId;
    const reasonLabel =
      sub.reason === 'EARLY_FATIGUE'
        ? 'Kelelahan Awal'
        : sub.reason === 'INJURY'
          ? 'Cedera'
          : sub.reason === 'FATIGUE'
            ? 'Kelelahan'
            : 'Taktik';
    items.push({
      minute: sub.minute,
      category: 'SUB',
      icon: '🔄',
      teamId: sub.teamId,
      text: `[${clubLabel}] ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (${reasonLabel})`,
    });
  }

  for (const ev of result.events) {
    const clubLabel = clubs[ev.teamId]?.name ?? ev.teamId;
    if (ev.type === 'INJURY') {
      items.push({
        minute: ev.minute,
        category: 'INJURY',
        icon: '🚑',
        teamId: ev.teamId,
        text: `[${clubLabel}] ${ev.playerName} mengalami cedera (${ev.injuryWeeks ?? 1} pekan)`,
      });
    } else if (ev.type === 'RED_CARD') {
      items.push({
        minute: ev.minute,
        category: 'CARD',
        icon: '🟥',
        teamId: ev.teamId,
        text: ev.isSecondYellow
          ? `[${clubLabel}] Kartu kuning kedua (kartu merah) untuk ${ev.playerName}!`
          : `[${clubLabel}] Kartu merah langsung untuk ${ev.playerName}!`,
      });
    } else {
      items.push({
        minute: ev.minute,
        category: 'CARD',
        icon: '🟨',
        teamId: ev.teamId,
        text: `[${clubLabel}] Kartu kuning untuk ${ev.playerName}${ev.suspendedNextWeek ? ' (akumulasi skors 1 pekan)' : ''}`,
      });
    }
  }

  // Sorotan aksi penyelamatan kiper bila cukup sibuk
  const homeGk = (result.homePlayerStats ?? []).find((s) => s.assignedPos === 'GK');
  if (homeGk && homeGk.saves >= 4) {
    items.push({
      minute: 68,
      category: 'SAVE',
      icon: '🧤',
      teamId: result.homeClubId,
      text: `[${clubs[result.homeClubId]?.name ?? 'Tuan Rumah'}] ${homeGk.playerName} menggagalkan peluang krusial (${homeGk.saves} penyelamatan)`,
    });
  }
  const awayGk = (result.awayPlayerStats ?? []).find((s) => s.assignedPos === 'GK');
  if (awayGk && awayGk.saves >= 4) {
    items.push({
      minute: 74,
      category: 'SAVE',
      icon: '🧤',
      teamId: result.awayClubId,
      text: `[${clubs[result.awayClubId]?.name ?? 'Tamu'}] ${awayGk.playerName} tampil tangguh di bawah mistar (${awayGk.saves} penyelamatan)`,
    });
  }

  items.sort((a, b) => a.minute - b.minute);
  return items;
}

/**
 * Memperbarui penguasaan formasi & taktik pelatih kedua klub (Gamer & seluruh 19 klub AI)
 * setelah pertandingan liga menggunakan updateCoachMasteryAfterMatch dari quantumEngine.
 */
export function applyCoachMasteryEvolutionForMatch(params: {
  coaches: Record<string, Coach>;
  homeClub: ClubState;
  awayClub: ClubState;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  allFormationIds: string[];
  allStrategyIds: string[];
}): void {
  const {
    coaches,
    homeClub,
    awayClub,
    outcome,
    allFormationIds,
    allStrategyIds,
  } = params;

  const homeOutcome: 'WIN' | 'DRAW' | 'LOSS' =
    outcome === 'HOME_WIN' ? 'WIN' : outcome === 'AWAY_WIN' ? 'LOSS' : 'DRAW';
  const awayOutcome: 'WIN' | 'DRAW' | 'LOSS' =
    outcome === 'AWAY_WIN' ? 'WIN' : outcome === 'HOME_WIN' ? 'LOSS' : 'DRAW';

  if (coaches[homeClub.coachId]) {
    coaches[homeClub.coachId] = updateCoachMasteryAfterMatch({
      coach: coaches[homeClub.coachId],
      usedFormationId: homeClub.formationId,
      usedStrategyId: homeClub.tacticId,
      allFormationIds,
      allStrategyIds,
      matchOutcome: homeOutcome,
    });
  }

  if (coaches[awayClub.coachId]) {
    coaches[awayClub.coachId] = updateCoachMasteryAfterMatch({
      coach: coaches[awayClub.coachId],
      usedFormationId: awayClub.formationId,
      usedStrategyId: awayClub.tacticId,
      allFormationIds,
      allStrategyIds,
      matchOutcome: awayOutcome,
    });
  }
}

/**
 * Menyimpan riwayat 5 pertandingan terakhir untuk kedua klub (simetris Gamer & AI).
 */
export function recordMatchRecentFormForClubs(params: {
  homeClub: ClubState;
  awayClub: ClubState;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
}): void {
  const { homeClub, awayClub, homeGoals, awayGoals, outcome } = params;

  const homeResult: 'W' | 'D' | 'L' =
    outcome === 'HOME_WIN' ? 'W' : outcome === 'AWAY_WIN' ? 'L' : 'D';
  const awayResult: 'W' | 'D' | 'L' =
    outcome === 'AWAY_WIN' ? 'W' : outcome === 'HOME_WIN' ? 'L' : 'D';

  homeClub.recentForm = [
    ...(homeClub.recentForm ?? []),
    {
      result: homeResult,
      opponentShort: awayClub.shortName,
      score: `${homeGoals}-${awayGoals}`,
    },
  ].slice(-5);

  awayClub.recentForm = [
    ...(awayClub.recentForm ?? []),
    {
      result: awayResult,
      opponentShort: homeClub.shortName,
      score: `${awayGoals}-${homeGoals}`,
    },
  ].slice(-5);
}

export interface CommitMatchweekParams {
  season: number;
  matchweek: number;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  fixtures: Fixture[];
  weekResults: MatchSimulationResult[];
  leagueHistory: LeagueHistoryState;
  allFormationIds: string[];
  allStrategyIds: string[];
  committedMatchweekKeys?: string[];
  formations?: Record<string, Formation>;
  strategies?: Record<string, Strategy>;
  pitchAndWeather?: MatchPitchAndWeather;
  triggeredQuantumEventIds?: string[];
  totalMatchweeks?: number;
  skipQuantumEvents?: boolean;
  rng?: () => number;
}

export interface CommitMatchweekResult {
  committed: boolean;
  matchweekKey: string;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  fixtures: Fixture[];
  leagueHistory: LeagueHistoryState;
  committedMatchweekKeys: string[];
  triggeredQuantumEvents?: TriggeredQuantumSeasonEvent[];
  triggeredQuantumEventIds?: string[];
  weeklyMediaDigest?: WeeklyLeagueMediaDigest;
}

export function getMatchweekCommitKey(season: number, matchweek: number): string {
  return `S${season}-W${matchweek}`;
}

/**
 * Komitmen hasil pertandingan Pekan N -> Pekan N+1 secara atomik dan idempoten.
 * Dilindungi oleh `committedMatchweekKeys` agar pekan yang sama tidak pernah diproses dua kali.
 *
 * Langkah 1: Hitung mundur hukuman & cedera lama (-1) hanya untuk pemain yang absen di Pekan N.
 * Langkah 2: Terapkan konsekuensi Pekan N (`postMatchConsequences`), staminaDelta + pemulihan
 *            terpusat (+9..+12 sesuai usia, +6 bonus istirahat penuh 0 menit), akumulasi 5 kartu
 *            kuning, kartu merah/perkelahian, dan cedera baru agar aktif mulai Pekan N+1.
 * Langkah 3: Perbarui `tacticExposureScore` (+1.0 dimainkan, -0.35 lainnya min 0), statistik
 *            musim lengkap (`seasonAppearances`, `seasonAvgRating`, defensif, disiplin), dan
 *            riwayat pertemuan (`headToHeadHistory` & `allTimeHeadToHead`).
 * Langkah 4: Reset modifier sementara pekan sebelumnya (`nextMatchHarmonyBonus`/`nextMatchOvrTempBonus`),
 *            jalankan `applyQuantumSeasonEventsToLeague`, dan bangun `WeeklyLeagueMediaDigest`.
 */
export function commitMatchweekResultsToSeason(
  params: CommitMatchweekParams
): CommitMatchweekResult {
  const {
    season,
    matchweek,
    clubs,
    players,
    coaches,
    fixtures,
    weekResults,
    leagueHistory,
    allFormationIds,
    allStrategyIds,
    committedMatchweekKeys,
    formations,
    strategies,
    pitchAndWeather,
    triggeredQuantumEventIds,
    totalMatchweeks = 38,
    skipQuantumEvents = false,
    rng = Math.random,
  } = params;

  const matchweekKey = getMatchweekCommitKey(season, matchweek);
  const existingKeys = Array.from(
    new Set([
      ...(committedMatchweekKeys ?? []),
      ...(leagueHistory.committedMatchweekKeys ?? []),
    ])
  );
  const existingTriggeredEventIds = Array.from(
    new Set([
      ...(triggeredQuantumEventIds ?? []),
      ...(leagueHistory.triggeredQuantumEventIds ?? []),
    ])
  );

  if (existingKeys.includes(matchweekKey)) {
    return {
      committed: false,
      matchweekKey,
      clubs,
      players,
      coaches,
      fixtures,
      leagueHistory,
      committedMatchweekKeys: existingKeys,
      triggeredQuantumEvents: [],
      triggeredQuantumEventIds: existingTriggeredEventIds,
    };
  }

  // Deep-clone state agar transaksi bersifat atomik
  const nextPlayers: Record<string, Player> = {};
  for (const [id, p] of Object.entries(players)) {
    nextPlayers[id] = {
      ...p,
      careerAwards: { ...p.careerAwards },
    };
  }

  const nextClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    nextClubs[c.id] = {
      ...c,
      startingXI: [...c.startingXI],
      bench: [...c.bench],
      reserveIds: c.reserveIds ? [...c.reserveIds] : [],
      tacticExposureScore: { ...(c.tacticExposureScore ?? {}) },
      stats: { ...c.stats },
      recentForm: c.recentForm ? [...c.recentForm] : [],
      seasonTraitTracking: c.seasonTraitTracking
        ? {
            playerStats: { ...c.seasonTraitTracking.playerStats },
            coachStats: { ...c.seasonTraitTracking.coachStats },
            presidentStats: { ...c.seasonTraitTracking.presidentStats },
          }
        : {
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
          },
      // Modifier sementara dari pekan sebelumnya telah dipakai pada laga Pekan N -> reset ke 0
      nextMatchHarmonyBonus: 0,
      nextMatchOvrTempBonus: 0,
    };
  }

  const nextCoaches: Record<string, Coach> = {};
  for (const [id, coach] of Object.entries(coaches)) {
    nextCoaches[id] = {
      ...coach,
      preferredFormations: [...coach.preferredFormations],
      formationMastery: coach.formationMastery
        ? { ...coach.formationMastery }
        : undefined,
      tacticMastery: coach.tacticMastery ? { ...coach.tacticMastery } : undefined,
      formationUsageCount: coach.formationUsageCount
        ? { ...coach.formationUsageCount }
        : undefined,
      tacticUsageCount: coach.tacticUsageCount
        ? { ...coach.tacticUsageCount }
        : undefined,
    };
  }

  // CABANG KHUSUS PEKAN 0: LAGA UJI COBA PRA-MUSIM (FRIENDLY MATCH)
  // Tidak memengaruhi klasemen liga, penghargaan resmi, atau skorsing kartu kuning/merah,
  // namun meningkatkan matchSharpness, mempercepat adaptasi taktik pelatih, dan menandai Pekan 0 selesai.
  const isFriendlyWeek =
    matchweek === 0 ||
    (weekResults.length > 0 && weekResults.every((r) => Boolean(r.isFriendlyMatch)));

  if (isFriendlyWeek) {
    const friendlyFixtureResults = new Map<
      string,
      { homeGoals: number; awayGoals: number }
    >();
    const participantIds = new Set<string>();
    const starterIds = new Set<string>();

    for (const res of weekResults) {
      friendlyFixtureResults.set(`${res.homeClubId}__${res.awayClubId}`, {
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
      });

      const homeClub = nextClubs[res.homeClubId];
      const awayClub = nextClubs[res.awayClubId];

      for (const line of [...res.homePlayerStats, ...res.awayPlayerStats]) {
        if (line.minutesPlayed > 0) {
          participantIds.add(line.playerId);
        }
        if (line.isStarter) {
          starterIds.add(line.playerId);
        }
      }

      // Percepat adaptasi taktik formasi & strategi pelatih kepala dari laga uji coba
      for (const [clubItem, outcomeCode] of [
        [
          homeClub,
          res.outcome === 'HOME_WIN'
            ? ('WIN' as const)
            : res.outcome === 'AWAY_WIN'
              ? ('LOSS' as const)
              : ('DRAW' as const),
        ],
        [
          awayClub,
          res.outcome === 'AWAY_WIN'
            ? ('WIN' as const)
            : res.outcome === 'HOME_WIN'
              ? ('LOSS' as const)
              : ('DRAW' as const),
        ],
      ] as const) {
        if (!clubItem) continue;
        clubItem.consecutiveStrategyWeeks =
          (clubItem.consecutiveStrategyWeeks ?? 0) + 1;
        clubItem.lastStrategyId = clubItem.tacticId;
        clubItem.nextMatchHarmonyBonus = Math.min(
          6,
          (clubItem.nextMatchHarmonyBonus ?? 0) + 2
        );
        if (nextCoaches[clubItem.coachId]) {
          // Simulasikan 2 sesi adaptasi agar uji coba mempercepat kecocokan formasi-pelatih
          let evolved = updateCoachMasteryAfterMatch({
            coach: nextCoaches[clubItem.coachId],
            usedFormationId: clubItem.formationId,
            usedStrategyId: clubItem.tacticId,
            allFormationIds,
            allStrategyIds,
            matchOutcome: outcomeCode,
          });
          evolved = updateCoachMasteryAfterMatch({
            coach: evolved,
            usedFormationId: clubItem.formationId,
            usedStrategyId: clubItem.tacticId,
            allFormationIds,
            allStrategyIds,
            matchOutcome: outcomeCode,
          });
          nextCoaches[clubItem.coachId] = evolved;
        }
      }
    }

    // Tingkatkan matchSharpness pemain yang tampil di uji coba + pulihkan stamina jelang Pekan 1
    for (const p of Object.values(nextPlayers)) {
      if (p.originClubId === 'academy') continue;
      if (participantIds.has(p.id)) {
        const gain = starterIds.has(p.id) ? 10 : 6;
        p.matchSharpness = clamp((p.matchSharpness ?? 80) + gain, 50, 100);
        p.stamina = clamp(Math.max(p.stamina, 90) + 4, 85, 100);
        p.form = clamp((p.form ?? 0) + 0.5, -2, 4);
      } else {
        p.matchSharpness = clamp((p.matchSharpness ?? 80) + 2, 50, 100);
        p.stamina = 100;
      }
    }

    const nextFixtures = fixtures.map((f) => {
      if (f.matchweek !== matchweek) return f;
      const res = friendlyFixtureResults.get(`${f.homeClubId}__${f.awayClubId}`);
      if (!res) return f;
      return {
        ...f,
        played: true,
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
      };
    });

    const nextCommittedKeys = [...existingKeys, matchweekKey];
    const nextHistory: LeagueHistoryState = {
      ...leagueHistory,
      committedMatchweekKeys: nextCommittedKeys,
    };

    return {
      committed: true,
      matchweekKey,
      clubs: nextClubs,
      players: nextPlayers,
      coaches: nextCoaches,
      fixtures: nextFixtures,
      leagueHistory: nextHistory,
      committedMatchweekKeys: nextCommittedKeys,
      triggeredQuantumEvents: [],
      triggeredQuantumEventIds: existingTriggeredEventIds,
    };
  }

  // Snapshot peringkat sebelum hasil pekan ini ditambahkan
  const preMatchStandings = computeLeagueStandings(nextClubs, fixtures);
  for (const row of preMatchStandings) {
    if (nextClubs[row.clubId]) {
      nextClubs[row.clubId].previousRank = row.rank;
    }
  }

  // Kumpulkan seluruh partisipan & konsekuensi Pekan N
  const playedPlayerIds = new Set<string>();
  const consequenceByPlayerId = new Map<string, PostMatchPlayerConsequence>();

  for (const res of weekResults) {
    const allLines = [...res.homePlayerStats, ...res.awayPlayerStats];
    for (const line of allLines) {
      if (line.minutesPlayed > 0) {
        playedPlayerIds.add(line.playerId);
      }
      const existingConseq = res.postMatchConsequences?.[line.playerId];
      if (existingConseq) {
        consequenceByPlayerId.set(line.playerId, existingConseq);
      } else {
        const suspAdded = res.pitchBrawl?.redCardPlayerIds.includes(line.playerId)
          ? 2
          : line.redCard
            ? 1
            : 0;
        const injEv = res.events.find(
          (e) => e.playerId === line.playerId && e.type === 'INJURY'
        );
        consequenceByPlayerId.set(line.playerId, {
          playerId: line.playerId,
          playerName: line.playerName,
          minutesPlayed: line.minutesPlayed,
          finalRating: line.matchRating,
          staminaDelta: -Math.round(res.playerStaminaLoss[line.playerId] ?? 0),
          moraleDelta: 0,
          ovrDelta: res.playerOvrDelta[line.playerId] ?? line.ovrDelta ?? 0,
          yellowCardsEarned: line.yellowCard ? 1 : 0,
          redCardEarned: line.redCard,
          suspendedMatchesAdded: suspAdded,
          injuredMatchesAdded: injEv ? clamp(injEv.injuryWeeks ?? 1, 1, 10) : 0,
        });
      }
    }

    if (res.postMatchConsequences) {
      for (const [pid, cons] of Object.entries(res.postMatchConsequences)) {
        if (cons.minutesPlayed > 0) {
          playedPlayerIds.add(pid);
        }
        consequenceByPlayerId.set(pid, cons);
      }
    }
  }

  // LANGKAH 1: Hitung mundur hukuman & cedera lama (-1) hanya bagi pemain yang tidak tampil di Pekan N
  for (const p of Object.values(nextPlayers)) {
    if (p.originClubId === 'academy') continue;
    if (!playedPlayerIds.has(p.id)) {
      const prevSusp = getPlayerSuspendedRemaining(p);
      const prevInj = getPlayerInjuredRemaining(p);
      const nextSusp = prevSusp > 0 ? prevSusp - 1 : 0;
      const nextInj = prevInj > 0 ? prevInj - 1 : 0;
      p.suspendedMatchesRemaining = nextSusp;
      p.suspendedWeeks = nextSusp;
      if (nextSusp === 0) {
        p.activeSuspensionReason = undefined;
      }
      p.injuredMatchesRemaining = nextInj;
      p.injuryWeeks = nextInj;
      if (prevInj > 0 && nextInj === 0) {
        p.justRecoveredFromInjury = true;
        if (p.activeInjurySeverity === 'SEVERE_5_10') {
          p.rhythmRecoveryMatchesRemaining = 2;
        }
        p.activeInjuryDiagnosis = undefined;
        p.activeInjuryCause = undefined;
        p.activeInjurySeverity = undefined;
      } else if (nextInj === 0 && (p.rhythmRecoveryMatchesRemaining ?? 0) === 0 && p.stamina >= 80) {
        p.justRecoveredFromInjury = false;
      }
    }
  }

  // Helper pembaruan tacticExposureScore per klub
  const updateClubTacticExposure = (club: ClubState, playedTacticId: string) => {
    const prevMap = club.tacticExposureScore ?? {};
    const nextMap: Record<string, number> = {};
    const allIds = Array.from(
      new Set([...allStrategyIds, ...Object.keys(prevMap), playedTacticId])
    );
    for (const sid of allIds) {
      const cur = prevMap[sid] ?? 0;
      if (sid === playedTacticId) {
        nextMap[sid] = Number((cur + 1.0).toFixed(2));
      } else {
        nextMap[sid] = Number(Math.max(0, cur - 0.35).toFixed(2));
      }
    }
    club.tacticExposureScore = nextMap;
  };

  // LANGKAH 2 & 3 (Per Pertandingan): Klasemen, Taktik, Pelatih, Statistik & Konsekuensi Pemain
  const fixtureResultMap = new Map<
    string,
    { homeGoals: number; awayGoals: number }
  >();

  for (const res of weekResults) {
    const homeClub = nextClubs[res.homeClubId];
    const awayClub = nextClubs[res.awayClubId];
    fixtureResultMap.set(`${res.homeClubId}__${res.awayClubId}`, {
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
    });

    if (homeClub && awayClub) {
      const homeMatchStarterIds = res.homeEvaluatedXI
        .map((s) => s.player.id)
        .filter((pid) => !pid.startsWith('academy_'));
      const awayMatchStarterIds = res.awayEvaluatedXI
        .map((s) => s.player.id)
        .filter((pid) => !pid.startsWith('academy_'));

      homeClub.consecutiveStrategyWeeks =
        homeClub.lastStrategyId === homeClub.tacticId
          ? (homeClub.consecutiveStrategyWeeks ?? 0) + 1
          : 0;
      homeClub.lastStrategyId = homeClub.tacticId;
      homeClub.previousStarterIds =
        homeMatchStarterIds.length > 0 ? homeMatchStarterIds : [...homeClub.startingXI];
      updateClubTacticExposure(homeClub, homeClub.tacticId);

      awayClub.consecutiveStrategyWeeks =
        awayClub.lastStrategyId === awayClub.tacticId
          ? (awayClub.consecutiveStrategyWeeks ?? 0) + 1
          : 0;
      awayClub.lastStrategyId = awayClub.tacticId;
      awayClub.previousStarterIds =
        awayMatchStarterIds.length > 0 ? awayMatchStarterIds : [...awayClub.startingXI];
      updateClubTacticExposure(awayClub, awayClub.tacticId);

      for (const pid of homeMatchStarterIds) {
        if (nextPlayers[pid]) {
          nextPlayers[pid].consecutiveStarterWeeks =
            (nextPlayers[pid].consecutiveStarterWeeks ?? 0) + 1;
        }
      }
      for (const pid of awayMatchStarterIds) {
        if (nextPlayers[pid]) {
          nextPlayers[pid].consecutiveStarterWeeks =
            (nextPlayers[pid].consecutiveStarterWeeks ?? 0) + 1;
        }
      }
      const matchStarterSet = new Set([
        ...homeMatchStarterIds,
        ...awayMatchStarterIds,
      ]);
      for (const club of [homeClub, awayClub]) {
        for (const sid of [...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])]) {
          if (!matchStarterSet.has(sid) && nextPlayers[sid]) {
            nextPlayers[sid].consecutiveStarterWeeks = 0;
          }
        }
      }

      applyCoachMasteryEvolutionForMatch({
        coaches: nextCoaches,
        homeClub,
        awayClub,
        outcome: res.outcome,
        allFormationIds,
        allStrategyIds,
      });

      homeClub.stats.played += 1;
      homeClub.stats.gf += res.homeGoals;
      homeClub.stats.ga += res.awayGoals;
      awayClub.stats.played += 1;
      awayClub.stats.gf += res.awayGoals;
      awayClub.stats.ga += res.homeGoals;

      if (res.outcome === 'HOME_WIN') {
        homeClub.stats.won += 1;
        homeClub.stats.pts += 3;
        awayClub.stats.lost += 1;
      } else if (res.outcome === 'AWAY_WIN') {
        awayClub.stats.won += 1;
        awayClub.stats.pts += 3;
        homeClub.stats.lost += 1;
      } else {
        homeClub.stats.drawn += 1;
        awayClub.stats.drawn += 1;
        homeClub.stats.pts += 1;
        awayClub.stats.pts += 1;
      }

      homeClub.stats = validateStandingsIntegrity(homeClub.stats);
      awayClub.stats = validateStandingsIntegrity(awayClub.stats);

      recordMatchRecentFormForClubs({
        homeClub,
        awayClub,
        homeGoals: res.homeGoals,
        awayGoals: res.awayGoals,
        outcome: res.outcome,
      });

      // Arus Kas Mingguan CBA (Tiket Kandang/Tandang + Sponsor Komersial - Gaji Pelatih)
      const homeCoach = nextCoaches[homeClub.coachId];
      const awayCoach = nextCoaches[awayClub.coachId];
      const homeBaseFin = ensureExtendedClubFinances(
        homeClub.finances ??
          buildClubProportionalFinances(
            homeClub,
            homeClub.initialOvrRank ?? 10,
            season
          )
      );
      const awayBaseFin = ensureExtendedClubFinances(
        awayClub.finances ??
          buildClubProportionalFinances(
            awayClub,
            awayClub.initialOvrRank ?? 10,
            season
          )
      );

      const homeTraitEffects = aggregateCatalogEffectsForIds(
        collectClubActiveCatalogTraitIds({
          clubId: homeClub.id,
          clubName: homeClub.name,
          supporterFanaticism: homeClub.supporterFanaticism,
          marketTier: homeClub.marketTier,
          presidentTraitIds: (homeClub.presidentTraits ?? []).map((t) => t.id),
          coachTraitIds: (homeCoach?.traits ?? []).map((t) => t.id),
          startingElevenTraitIds: homeClub.startingXI.flatMap((pid) =>
            (nextPlayers[pid]?.traits ?? []).map((t) => t.id)
          ),
        })
      );
      const awayTraitEffects = aggregateCatalogEffectsForIds(
        collectClubActiveCatalogTraitIds({
          clubId: awayClub.id,
          clubName: awayClub.name,
          supporterFanaticism: awayClub.supporterFanaticism,
          marketTier: awayClub.marketTier,
          presidentTraitIds: (awayClub.presidentTraits ?? []).map((t) => t.id),
          coachTraitIds: (awayCoach?.traits ?? []).map((t) => t.id),
          startingElevenTraitIds: awayClub.startingXI.flatMap((pid) =>
            (nextPlayers[pid]?.traits ?? []).map((t) => t.id)
          ),
        })
      );

      homeClub.finances = processWeeklyClubCashflow({
        finances: homeBaseFin,
        week: matchweek,
        isHomeMatch: true,
        fanSupportIndex:
          homeClub.atmosphere?.supporterMood ??
          homeClub.supporterFanaticism ??
          65,
        marketTier:
          homeClub.marketTier ??
          resolveClubMarketTier(homeClub.initialOvrRank ?? 10),
        coachAnnualSalary: homeCoach?.annualSalary ?? 2.4,
        opponentName: awayClub.shortName ?? awayClub.name,
        traitCommercialBonus: homeTraitEffects.commercialIncomeWeekly,
      });

      awayClub.finances = processWeeklyClubCashflow({
        finances: awayBaseFin,
        week: matchweek,
        isHomeMatch: false,
        fanSupportIndex:
          awayClub.atmosphere?.supporterMood ??
          awayClub.supporterFanaticism ??
          65,
        marketTier:
          awayClub.marketTier ??
          resolveClubMarketTier(awayClub.initialOvrRank ?? 10),
        coachAnnualSalary: awayCoach?.annualSalary ?? 2.4,
        opponentName: homeClub.shortName ?? homeClub.name,
        traitCommercialBonus: awayTraitEffects.commercialIncomeWeekly,
      });

      // Terapkan dampak mingguan karakter klub pada atmosfer non-gamer (klub gamer diproses via wawancara pasca-laga)
      for (const [clubItem, eff] of [
        [homeClub, homeTraitEffects],
        [awayClub, awayTraitEffects],
      ] as const) {
        if (!clubItem.isGamer && clubItem.atmosphere) {
          clubItem.atmosphere = {
            ...clubItem.atmosphere,
            squadMorale: Math.round(
              clamp(
                clubItem.atmosphere.squadMorale +
                  Math.max(-2, Math.min(2, Math.round(eff.moraleWeeklyDelta))),
                15,
                98
              )
            ),
            boardConfidence: Math.round(
              clamp(
                clubItem.atmosphere.boardConfidence +
                  Math.max(-2, Math.min(2, Math.round(eff.boardTrustWeeklyDelta))),
                15,
                98
              )
            ),
            supporterMood: Math.round(
              clamp(
                clubItem.atmosphere.supporterMood +
                  Math.max(-2, Math.min(2, Math.round(eff.supporterMoodWeeklyDelta))),
                20,
                98
              )
            ),
          };
        }
      }
    }

    // Pembaruan H2H & OVR/Statistik/Disiplin Pemain dari hasil laga
    const h2hMap = new Map<string, number>();
    for (const slot of [...res.homeEvaluatedXI, ...res.awayEvaluatedXI]) {
      h2hMap.set(slot.player.id, slot.h2hDelta);
    }

    const allStatLines = [...res.homePlayerStats, ...res.awayPlayerStats];
    for (const statLine of allStatLines) {
      const pid = statLine.playerId;
      const p = nextPlayers[pid];
      if (!p || p.originClubId === 'academy') continue;

      const perf = res.playerPerformanceStats?.[pid];
      const consequence = consequenceByPlayerId.get(pid);
      const finalRating =
        consequence?.finalRating ?? perf?.finalRating ?? statLine.matchRating;
      const minsPlayed = consequence?.minutesPlayed ?? statLine.minutesPlayed;

      const nextApps = (p.seasonApps ?? 0) + 1;
      p.seasonApps = nextApps;
      p.seasonAppearances = nextApps;
      p.careerApps = (p.careerApps ?? 0) + 1;
      p.seasonMinutes = (p.seasonMinutes ?? 0) + minsPlayed;
      if (!statLine.isStarter) {
        p.seasonSubsOn = (p.seasonSubsOn ?? 0) + 1;
      }

      p.seasonRatingSum = Number(
        ((p.seasonRatingSum ?? 0) + finalRating).toFixed(2)
      );
      p.seasonAvgRating = Number((p.seasonRatingSum / nextApps).toFixed(2));

      p.seasonInterceptions =
        (p.seasonInterceptions ?? 0) + (perf?.interceptions ?? 0);
      p.seasonClearances = (p.seasonClearances ?? 0) + (perf?.clearances ?? 0);
      p.seasonShotsBlocked =
        (p.seasonShotsBlocked ?? 0) + (perf?.shotsBlocked ?? 0);
      p.seasonPassesCompleted =
        (p.seasonPassesCompleted ?? 0) + (statLine.passesCompleted ?? 0);
      p.seasonPassesAttempted =
        (p.seasonPassesAttempted ?? 0) + (statLine.passesAttempted ?? 0);
      p.seasonDribblesCompleted =
        (p.seasonDribblesCompleted ?? 0) + (statLine.dribblesCompleted ?? 0);
      p.seasonDribblesAttempted =
        (p.seasonDribblesAttempted ?? 0) + (statLine.dribblesAttempted ?? 0);
      p.seasonTacklesAndInterceptions =
        (p.seasonTacklesAndInterceptions ?? 0) +
        (statLine.tacklesAndInterceptions ?? 0);
      p.seasonTechnicalTotals = {
        appearances: nextApps,
        minutesPlayed: p.seasonMinutes ?? 0,
        goals: p.seasonGoals,
        assists: p.seasonAssists,
        passesCompleted: p.seasonPassesCompleted,
        passesAttempted: p.seasonPassesAttempted,
        dribblesCompleted: p.seasonDribblesCompleted,
        dribblesAttempted: p.seasonDribblesAttempted,
        tacklesAndInterceptions: p.seasonTacklesAndInterceptions,
        saves: p.seasonSaves + (perf?.saves ?? statLine.saves ?? 0),
        cleanSheets:
          p.seasonCleanSheets +
          (statLine.assignedPos === 'GK' && statLine.goalsConceded === 0 ? 1 : 0),
        averageRating: p.seasonAvgRating ?? 6.5,
      };
      p.seasonKeyDuelsWon += statLine.keyDuelsWon;
      p.seasonH2hDeltaSum += h2hMap.get(pid) ?? 0;
      const blundersInMatch =
        perf?.blunders ?? (res.blunder?.playerId === pid ? 1 : 0);
      p.seasonBlunders = (p.seasonBlunders ?? 0) + blundersInMatch;

      if (statLine.assignedPos === 'GK') {
        p.seasonConceded += statLine.goalsConceded;
        p.seasonSaves += perf?.saves ?? statLine.saves;
        if (statLine.goalsConceded === 0) {
          p.seasonCleanSheets += 1;
          p.careerCleanSheets = (p.careerCleanSheets ?? 0) + 1;
        }
      } else if ((perf?.saves ?? 0) > 0) {
        p.seasonSaves += perf!.saves;
      }

      // Stamina hasil pertandingan (exertion negatif); pemulihan terpusat dijalankan setelah loop
      const staminaMatchDelta =
        consequence?.staminaDelta ??
        -Math.round(res.playerStaminaLoss[pid] ?? 0);
      p.stamina = Math.max(0, Math.min(100, p.stamina + staminaMatchDelta));

      // Form & Morale
      if (typeof res.playerNextForm[pid] === 'number') {
        p.form = res.playerNextForm[pid];
      }
      const engineMorale = res.playerNextMorale?.[pid];
      if (typeof engineMorale === 'number') {
        p.morale = Math.round(clamp(engineMorale, 25, 99));
      } else if (consequence) {
        p.morale = Math.round(
          clamp((p.morale ?? 68) + consequence.moraleDelta, 25, 99)
        );
      }

      // Evolusi OVR Anti-Inflasi
      const ovrDelta =
        consequence?.ovrDelta ??
        res.playerOvrDelta[pid] ??
        statLine.ovrDelta ??
        0;
      let nextProgress = Number(((p.ovrProgress ?? 0) + ovrDelta).toFixed(4));
      if (nextProgress >= 1.0) {
        p.baseOvr = Math.min(95, p.baseOvr + 1);
        p.seasonOvrDelta = (p.seasonOvrDelta ?? 0) + 1;
        nextProgress = Number((nextProgress - 1.0).toFixed(4));
      } else if (nextProgress <= -1.0) {
        p.baseOvr = Math.max(50, p.baseOvr - 1);
        p.seasonOvrDelta = (p.seasonOvrDelta ?? 0) - 1;
        nextProgress = Number((nextProgress + 1.0).toFixed(4));
      }
      p.ovrProgress = nextProgress;

      // Disiplin & Cedera Baru untuk Pekan N+1
      const prevSeasonYellows = p.seasonYellowCards ?? p.yellowCards ?? 0;
      const yellowsEarned =
        consequence?.yellowCardsEarned ?? (statLine.yellowCard ? 1 : 0);
      const nextSeasonYellows = prevSeasonYellows + yellowsEarned;
      p.seasonYellowCards = nextSeasonYellows;
      p.yellowCards = nextSeasonYellows;

      let yellowAccumulationBan = 0;
      if (prevSeasonYellows < 5 && nextSeasonYellows >= 5) {
        yellowAccumulationBan += 1;
      }
      if (prevSeasonYellows < 10 && nextSeasonYellows >= 10) {
        yellowAccumulationBan += 2;
      } else if (nextSeasonYellows > 10) {
        yellowAccumulationBan +=
          Math.floor(nextSeasonYellows / 5) - Math.floor(Math.max(10, prevSeasonYellows) / 5);
      }

      if (consequence?.redCardEarned || statLine.redCard) {
        p.seasonRedCards = (p.seasonRedCards ?? 0) + 1;
      }

      if ((p.rhythmRecoveryMatchesRemaining ?? 0) > 0) {
        p.rhythmRecoveryMatchesRemaining = Math.max(
          0,
          (p.rhythmRecoveryMatchesRemaining ?? 0) - 1
        );
      }

      const suspAdded =
        (consequence?.suspendedMatchesAdded ?? (statLine.redCard ? 1 : 0)) +
        Math.max(0, yellowAccumulationBan);
      if (suspAdded > 0) {
        const nextSusp = getPlayerSuspendedRemaining(p) + suspAdded;
        p.suspendedMatchesRemaining = nextSusp;
        p.suspendedWeeks = nextSusp;
        const cardEv = [...res.events]
          .reverse()
          .find(
            (e) =>
              e.playerId === pid &&
              (e.type === 'RED_CARD' || (e.type === 'YELLOW_CARD' && e.suspendedNextWeek))
          );
        const rawDisciplineLabel =
          consequence?.cardIncident?.disciplineLabel ??
          cardEv?.cardIncident?.disciplineLabel;
        if (yellowAccumulationBan > 0 && !(consequence?.redCardEarned || statLine.redCard)) {
          p.activeSuspensionReason =
            nextSeasonYellows >= 10
              ? `Akumulasi ${nextSeasonYellows} Kartu Kuning (Absen ${yellowAccumulationBan} laga)`
              : 'Akumulasi 5 Kartu Kuning';
        } else if (cardEv?.isSecondYellow) {
          p.activeSuspensionReason = rawDisciplineLabel
            ? `Kartu Kuning Kedua: ${rawDisciplineLabel}`
            : 'Kartu Kuning Kedua';
        } else if (consequence?.redCardEarned || statLine.redCard) {
          p.activeSuspensionReason = rawDisciplineLabel
            ? `Kartu Merah Langsung: ${rawDisciplineLabel}`
            : 'Kartu Merah Langsung';
        } else {
          p.activeSuspensionReason = rawDisciplineLabel ?? 'Skorsing Disiplin';
        }
      }

      const injAdded = consequence?.injuredMatchesAdded ?? 0;
      if (injAdded > 0) {
        const boundedInj = clamp(injAdded, 1, 10);
        const nextInj = Math.max(getPlayerInjuredRemaining(p), boundedInj);
        p.injuredMatchesRemaining = nextInj;
        p.injuryWeeks = nextInj;
        const injEv = res.events.find(
          (e) => e.playerId === pid && e.type === 'INJURY'
        );
        const rep = consequence?.injuryReport ?? injEv?.injuryReport;
        p.activeInjuryDiagnosis =
          rep?.diagnosisLabel ?? consequence?.injuryReason ?? 'Cedera Laga';
        p.activeInjuryCause = rep?.cause;
        p.activeInjurySeverity =
          rep?.severity ??
          (boundedInj >= 5
            ? 'SEVERE_5_10'
            : boundedInj >= 2
              ? 'MODERATE_2_4'
              : 'MINOR_1');
        p.rhythmRecoveryMatchesRemaining = 0;
        p.morale = Math.round(clamp((p.morale ?? 68) - 4, 25, 99));
      }
    }

    // Gol & Assist (non-own-goal) dan MOTM
    applyMatchGoalStatsToPlayers(nextPlayers, res.goals);
    if (res.motmPlayerId && nextPlayers[res.motmPlayerId]) {
      nextPlayers[res.motmPlayerId].seasonMotmCount += 1;
      nextPlayers[res.motmPlayerId].careerMotm =
        (nextPlayers[res.motmPlayerId].careerMotm ?? 0) + 1;
    }

    // Pembaruan pelacak sifat dinamis (gol laga besar, kartu, cedera, kemenangan lawan klub elite)
    const isBigMatchForTracking = Boolean(
      res.rivalry?.isRivalry ||
        homeClub?.marketTier === 'ELITE' ||
        awayClub?.marketTier === 'ELITE' ||
        (homeClub?.initialOvrRank ?? 20) <= 4 ||
        (awayClub?.initialOvrRank ?? 20) <= 4
    );
    const ensureClubTracking = (clubObj: ClubState): ClubSeasonTraitTracking => {
      if (!clubObj.seasonTraitTracking) {
        clubObj.seasonTraitTracking = {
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
      }
      return clubObj.seasonTraitTracking;
    };

    if (homeClub && awayClub) {
      const hTrack = ensureClubTracking(homeClub);
      const aTrack = ensureClubTracking(awayClub);
      const isAwayElite =
        awayClub.marketTier === 'ELITE' || (awayClub.initialOvrRank ?? 20) <= 4;
      const isHomeElite =
        homeClub.marketTier === 'ELITE' || (homeClub.initialOvrRank ?? 20) <= 4;
      if (res.outcome === 'HOME_WIN' && isAwayElite) {
        hTrack.coachStats.winsVsEliteClubs += 1;
      } else if (res.outcome === 'AWAY_WIN' && isHomeElite) {
        aTrack.coachStats.winsVsEliteClubs += 1;
      }

      const scorerCounts = new Map<string, number>();
      if (isBigMatchForTracking) {
        for (const g of res.goals) {
          if (!g.isOwnGoal && g.scorerId) {
            scorerCounts.set(g.scorerId, (scorerCounts.get(g.scorerId) ?? 0) + 1);
          }
        }
      }

      for (const statLine of allStatLines) {
        const pid = statLine.playerId;
        const p = nextPlayers[pid];
        if (!p || p.originClubId === 'academy') continue;
        const targetClub =
          statLine.teamId === homeClub.id
            ? homeClub
            : statLine.teamId === awayClub.id
              ? awayClub
              : null;
        if (!targetClub) continue;
        const tr = ensureClubTracking(targetClub);
        const prevP = tr.playerStats[pid] ?? {
          bigMatchGoals: 0,
          seasonRedCards: 0,
          seasonYellowCards: 0,
          seasonInjuries: 0,
          cleanCardStreakMatches: 0,
          injuryFreeStreakMatches: 0,
          consecutiveStartsWithHighMorale: 0,
        };
        const conseq = consequenceByPlayerId.get(pid);
        const gotYellow = (conseq?.yellowCardsEarned ?? (statLine.yellowCard ? 1 : 0)) > 0;
        const gotRed = Boolean(conseq?.redCardEarned || statLine.redCard);
        const gotInjured = (conseq?.injuredMatchesAdded ?? 0) > 0;
        const currentMorale = p.morale ?? 70;

        tr.playerStats[pid] = {
          bigMatchGoals: prevP.bigMatchGoals + (scorerCounts.get(pid) ?? 0),
          seasonRedCards: prevP.seasonRedCards + (gotRed ? 1 : 0),
          seasonYellowCards:
            prevP.seasonYellowCards +
            (conseq?.yellowCardsEarned ?? (statLine.yellowCard ? 1 : 0)),
          seasonInjuries: prevP.seasonInjuries + (gotInjured ? 1 : 0),
          cleanCardStreakMatches:
            gotYellow || gotRed ? 0 : prevP.cleanCardStreakMatches + 1,
          injuryFreeStreakMatches: gotInjured
            ? 0
            : prevP.injuryFreeStreakMatches + 1,
          consecutiveStartsWithHighMorale:
            statLine.isStarter && currentMorale >= 70
              ? prevP.consecutiveStartsWithHighMorale + 1
              : statLine.isStarter
                ? 0
                : prevP.consecutiveStartsWithHighMorale,
          consecutiveBenchWeeks: statLine.isStarter
            ? 0
            : (prevP.consecutiveBenchWeeks ?? 0) + 1,
        };
      }

      // Pantau pemain yang dicadangkan/di luar starting XI selama 3 pekan beruntun (dampak moral HIGH_EGO)
      const starterIdsInMatch = new Set(
        allStatLines.filter((s) => s.isStarter).map((s) => s.playerId)
      );
      for (const club of [homeClub, awayClub]) {
        const tr = ensureClubTracking(club);
        const squadIds = Array.from(
          new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
        );
        for (const pid of squadIds) {
          const p = nextPlayers[pid];
          if (!p || p.originClubId === 'academy') continue;
          const prevP = tr.playerStats[pid] ?? {
            bigMatchGoals: 0,
            seasonRedCards: 0,
            seasonYellowCards: 0,
            seasonInjuries: 0,
            cleanCardStreakMatches: 0,
            injuryFreeStreakMatches: 0,
            consecutiveStartsWithHighMorale: 0,
            consecutiveBenchWeeks: 0,
          };
          const wasStarter = starterIdsInMatch.has(pid);
          const nextBenchWeeks = wasStarter
            ? 0
            : (prevP.consecutiveBenchWeeks ?? 0) + 1;
          // Catat jika belum diperbarui melalui allStatLines (misal cadangan yang tidak masuk bermain)
          if (!allStatLines.some((s) => s.playerId === pid)) {
            tr.playerStats[pid] = {
              ...prevP,
              consecutiveBenchWeeks: nextBenchWeeks,
            };
          } else if (tr.playerStats[pid]) {
            tr.playerStats[pid].consecutiveBenchWeeks = wasStarter
              ? 0
              : (prevP.consecutiveBenchWeeks ?? 0) + 1;
          }

          const effectiveBenchWeeks =
            tr.playerStats[pid]?.consecutiveBenchWeeks ?? nextBenchWeeks;
          if (effectiveBenchWeeks >= 3 && effectiveBenchWeeks % 3 === 0) {
            const pTraitMods = computePlayerTraitModifiers({
              playerTraits: p.traits ?? [],
              currentStamina: p.stamina ?? 80,
              isBigMatchOrDerby: false,
            });
            if (pTraitMods.benchedMoralePenalty !== 0) {
              p.morale = Math.round(
                clamp((p.morale ?? 70) + pTraitMods.benchedMoralePenalty, 20, 99)
              );
              if (club.atmosphere) {
                club.atmosphere = {
                  ...club.atmosphere,
                  squadMorale: Math.round(
                    clamp(
                      (club.atmosphere.squadMorale ?? 72) +
                        pTraitMods.benchedMoralePenalty,
                      20,
                      99
                    )
                  ),
                };
              }
            }
          }
        }
      }
    }

    // Morale pemain cadangan tak terpakai dari hasil pertandingan jika tersedia
    if (res.playerNextMorale) {
      for (const club of [homeClub, awayClub]) {
        if (!club) continue;
        for (const benchId of club.bench) {
          if (playedPlayerIds.has(benchId)) continue;
          const benchMorale = res.playerNextMorale[benchId];
          if (typeof benchMorale === 'number' && nextPlayers[benchId]) {
            nextPlayers[benchId].morale = Math.round(
              clamp(benchMorale, 25, 99)
            );
          }
        }
      }
    }
  }

  // Pemulihan Stamina Mingguan Terpusat (+9..+12 sesuai usia, +6 bonus istirahat penuh 0 menit,
  // serta +6% ekstra khusus pemain Reserves di luar 18 pemain hari laga), clamped [15, 100]
  // Sekaligus memulihkan reserveIds yang telah bebas skors/cedera kembali ke bangku cadangan klub
  const processedRecoveryIds = new Set<string>();
  for (const club of Object.values(nextClubs)) {
    const matchday18Set = new Set([
      ...club.startingXI.slice(0, 11),
      ...club.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    ]);
    const clubSquadIds = Array.from(
      new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
    );

    for (const pid of clubSquadIds) {
      const p = nextPlayers[pid];
      if (!p || p.originClubId === 'academy' || processedRecoveryIds.has(pid)) {
        continue;
      }
      processedRecoveryIds.add(pid);

      p.weeksAtClub = (p.weeksAtClub ?? 0) + 1;

      const minsPlayed = playedPlayerIds.has(pid)
        ? consequenceByPlayerId.get(pid)?.minutesPlayed ?? 90
        : 0;
      p.stamina = computeWeeklyStaminaRecovery({
        currentStamina: p.stamina,
        age: p.age,
        minutesPlayed: minsPlayed,
        isOutsideMatchday18: !matchday18Set.has(pid),
        isInjured: getPlayerInjuredRemaining(p) > 0,
      });
    }

    // Kembalikan pemain di reserveIds yang sudah pulih & bebas skors ke daftar rotasi klub
    if (club.reserveIds && club.reserveIds.length > 0) {
      const stillUnavailable: string[] = [];
      const activeIds = new Set([...club.startingXI, ...club.bench]);
      for (const rid of club.reserveIds) {
        const rp = nextPlayers[rid];
        if (!rp) continue;
        if (
          getPlayerSuspendedRemaining(rp) === 0 &&
          getPlayerInjuredRemaining(rp) === 0
        ) {
          if (!activeIds.has(rid)) {
            club.bench.push(rid);
            activeIds.add(rid);
          }
        } else {
          stillUnavailable.push(rid);
        }
      }
      club.reserveIds = stillUnavailable;
    }
  }

  // Pastikan pemain di nextPlayers yang mungkin tidak terdaftar di array klub juga mendapat recovery terpusat
  for (const p of Object.values(nextPlayers)) {
    if (p.originClubId === 'academy' || processedRecoveryIds.has(p.id)) {
      continue;
    }
    processedRecoveryIds.add(p.id);
    p.weeksAtClub = (p.weeksAtClub ?? 0) + 1;
    const minsPlayed = playedPlayerIds.has(p.id)
      ? consequenceByPlayerId.get(p.id)?.minutesPlayed ?? 90
      : 0;
    p.stamina = computeWeeklyStaminaRecovery({
      currentStamina: p.stamina,
      age: p.age,
      minutesPlayed: minsPlayed,
      isInjured: getPlayerInjuredRemaining(p) > 0,
    });
  }

  const nextFixtures = fixtures.map((f) => {
    if (f.matchweek !== matchweek) return f;
    const res = fixtureResultMap.get(`${f.homeClubId}__${f.awayClubId}`);
    if (!res) return f;
    return {
      ...f,
      played: true,
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
    };
  });

  const postMatchStandings = computeLeagueStandings(nextClubs, nextFixtures);
  const resolvedWeekWeather =
    pitchAndWeather ??
    weekResults.find((r) => r.pitchAndWeather)?.pitchAndWeather ??
    rollRealisticMatchWeather(rng);

  let triggeredQuantumEvents: TriggeredQuantumSeasonEvent[] = [];
  let nextTriggeredQuantumEventIds = existingTriggeredEventIds;

  if (!skipQuantumEvents) {
    const eventOutcome = applyQuantumSeasonEventsToLeague({
      matchweek,
      totalMatchweeks,
      clubs: nextClubs,
      players: nextPlayers,
      coaches: nextCoaches,
      formations,
      strategies,
      fixtures: nextFixtures,
      standings: postMatchStandings,
      triggeredQuantumEventIds: existingTriggeredEventIds,
      pitchAndWeather: resolvedWeekWeather,
      rng,
    });
    triggeredQuantumEvents = eventOutcome.triggeredEvents;
    nextTriggeredQuantumEventIds = eventOutcome.nextTriggeredQuantumEventIds;
  }

  const nextCommittedKeys = [...existingKeys, matchweekKey];

  // Sinkronisasi Season Engine v3.0 (Player Ledger, Fanatisme Klub, & Hall of Fame Milestones)
  const playerAgeLookup: Record<string, number> = {};
  for (const p of Object.values(nextPlayers)) {
    playerAgeLookup[p.id] = p.age;
  }
  let nextSyncState: SeasonLeagueSyncState =
    leagueHistory.seasonSyncState &&
    leagueHistory.seasonSyncState.seasonNumber === season
      ? leagueHistory.seasonSyncState
      : createInitialSeasonLeagueSyncState(season, nextClubs);
  for (const res of weekResults) {
    const v3Result = toMatchSimulationResultV3(res, {
      matchweek,
      homeClubName: nextClubs[res.homeClubId]?.name ?? res.homeClubId,
      awayClubName: nextClubs[res.awayClubId]?.name ?? res.awayClubId,
    });
    nextSyncState = applyMatchResultToSeasonEngine(
      nextSyncState,
      v3Result,
      playerAgeLookup
    );
  }
  const mergedHofMap = new Map<string, HallOfFameMilestone>();
  for (const m of [
    ...(leagueHistory.allTimeHallOfFameMilestones ?? []),
    ...nextSyncState.hallOfFame,
  ]) {
    mergedHofMap.set(m.id, m);
  }
  const nextAllTimeMilestones = Array.from(mergedHofMap.values());

  const updatedLeagueHistory = recordMatchdayIntoLeagueHistory({
    history: {
      ...leagueHistory,
      committedMatchweekKeys: nextCommittedKeys,
      triggeredQuantumEventIds: nextTriggeredQuantumEventIds,
      seasonSyncState: nextSyncState,
      allTimeHallOfFameMilestones: nextAllTimeMilestones,
    },
    season,
    week: matchweek,
    weekResults,
    clubs: nextClubs,
    players: nextPlayers,
  });
  updatedLeagueHistory.committedMatchweekKeys = nextCommittedKeys;
  updatedLeagueHistory.triggeredQuantumEventIds = nextTriggeredQuantumEventIds;
  updatedLeagueHistory.seasonSyncState = nextSyncState;
  updatedLeagueHistory.allTimeHallOfFameMilestones = nextAllTimeMilestones;

  const weeklyMediaDigest = buildWeeklyLeagueMediaDigest({
    season,
    matchweek,
    clubs: nextClubs,
    players: nextPlayers,
    weekResults,
    fixtures: nextFixtures,
    triggeredEvents: triggeredQuantumEvents,
    preMatchStandings,
    postMatchStandings,
    pitchAndWeather: resolvedWeekWeather,
  });

  return {
    committed: true,
    matchweekKey,
    clubs: nextClubs,
    players: nextPlayers,
    coaches: nextCoaches,
    fixtures: nextFixtures,
    leagueHistory: updatedLeagueHistory,
    committedMatchweekKeys: nextCommittedKeys,
    triggeredQuantumEvents,
    triggeredQuantumEventIds: nextTriggeredQuantumEventIds,
    weeklyMediaDigest,
  };
}

/**
 * Menghitung konteks performa musim berjalan seluruh pemain (penampilan, gol, assist,
 * rata-rata rating, pemain terbaik klub, tren produktivitas, atau penurunan performa).
 */
export function buildPlayerSeasonContextMap(
  clubs: Record<string, ClubState>,
  players: Record<string, Player>
): Record<string, PlayerSeasonContext> {
  const result: Record<string, PlayerSeasonContext> = {};

  for (const club of Object.values(clubs)) {
    const squadIds = Array.from(
      new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
    );
    const squadPlayers = squadIds
      .map((id) => players[id])
      .filter((p): p is Player => Boolean(p) && p.originClubId !== 'academy');

    let topPlayerId: string | null = null;
    let topAvgRating = -1;

    for (const p of squadPlayers) {
      const apps = p.seasonAppearances ?? p.seasonApps ?? 0;
      if (apps >= 2) {
        const avg =
          p.seasonAvgRating ??
          (p.seasonRatingSum ?? apps * 6.5) / apps;
        if (avg > topAvgRating) {
          topAvgRating = avg;
          topPlayerId = p.id;
        }
      }
    }

    for (const p of squadPlayers) {
      const apps = p.seasonAppearances ?? p.seasonApps ?? 0;
      const goals = p.seasonGoals ?? 0;
      const assists = p.seasonAssists ?? 0;
      const avg =
        apps > 0
          ? Number(
              (
                p.seasonAvgRating ??
                (p.seasonRatingSum ?? apps * 6.5) / apps
              ).toFixed(2)
            )
          : 6.5;

      result[p.id] = {
        playerId: p.id,
        seasonAppearances: apps,
        seasonGoals: goals,
        seasonAssists: assists,
        seasonAvgRating: avg,
        isTopClubPerformer: p.id === topPlayerId,
        isInGoalOrAssistStreak:
          apps >= 2 && goals + assists >= Math.max(3, Math.ceil(apps * 0.7)),
        isInFormSlump: apps >= 3 && avg < 6.35,
      };
    }
  }

  return result;
}

// ============================================================================
// EKSEKUSI DAMPAK EVENT KUANTUM & GENERATOR FASE 4: SOROTAN MEDIA LIGA
// ============================================================================

export interface LeagueNewsArticle {
  id: string;
  categoryBadge:
    | 'HEADLINE LIGA'
    | 'KABAR KLUB ANDA'
    | 'SOROTAN RIVAL AI'
    | 'DINAMIKA KLUB'
    | 'MOMEN LANGKA'
    | 'KEJADIAN KUANTUM'
    | 'DISIPLIN & MEDIS'
    | 'BURSA STATISTIK';
  outletName: string; // contoh: "Koran Olahraga Eropa", "Gazetta Taktik", "Radar Liga"
  headline: string;
  summary: string;
  relatedClubNames: string[];
  isImportant: boolean;
}

export interface LeagueSocialMediaPost {
  id: string;
  authorName: string;
  handle: string;
  roleBadge: 'Jurnalis' | 'Analis Taktik' | 'Akun Statistik' | 'Suporter' | 'Akun Klub';
  content: string;
  hashtags: string[];
  likes: number;
  reposts: number;
  timestampLabel: string;
}

export interface WeeklyLeagueMediaDigest {
  matchweek: number;
  editionTitle: string;
  allMatchResultsSummary: Array<{
    homeClubName: string;
    awayClubName: string;
    homeGoals: number;
    awayGoals: number;
    isGamerMatch: boolean;
    isDerby: boolean;
    highlightNote: string;
  }>;
  newsArticles: LeagueNewsArticle[]; // 6 - 10 artikel komprehensif lintas klub gamer & AI
  socialFeed: LeagueSocialMediaPost[]; // 8 - 12 postingan medsos hidup & variatif
}

export interface ApplyQuantumEventsToLeagueParams {
  matchweek: number;
  totalMatchweeks?: number;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations?: Record<string, Formation>;
  strategies?: Record<string, Strategy>;
  fixtures: Fixture[];
  standings?: LeagueStandingRow[];
  triggeredQuantumEventIds?: string[];
  pitchAndWeather?: MatchPitchAndWeather;
  rng?: () => number;
}

export interface ApplyQuantumEventsToLeagueResult {
  triggeredEvents: TriggeredQuantumSeasonEvent[];
  nextTriggeredQuantumEventIds: string[];
}

function buildFallbackFormation(formationId: string): Formation {
  return {
    id: formationId,
    name: formationId,
    category: 'Balanced',
    hasWingPresence: !['4-1-2-1-2', '3-5-2', '5-3-2'].includes(formationId),
    slots: [],
  };
}

function buildFallbackStrategy(strategyId: string): Strategy {
  return {
    id: strategyId,
    name: strategyId.replace(/_/g, ' '),
    description: '',
    staminaDrain: 8,
    wingZoneBonus: 0,
    strongAgainst: [],
    weakAgainst: [],
    idealFormations: [],
    quantumParams: {
      basePhaseRad: 0,
      tunnelKappa: 1,
      fermiTemp: 1,
    },
  };
}

/**
 * Menjalankan `rollQuantumSeasonEvents` lintas seluruh 20 klub (1 gamer + 19 AI) dan
 * menerapkan seluruh dampak event secara nyata ke state klub & pemain untuk pekan berikutnya.
 */
export function applyQuantumSeasonEventsToLeague(
  params: ApplyQuantumEventsToLeagueParams
): ApplyQuantumEventsToLeagueResult {
  const {
    matchweek,
    totalMatchweeks = 38,
    clubs,
    players,
    coaches,
    formations,
    strategies,
    fixtures,
    standings,
    triggeredQuantumEventIds = [],
    pitchAndWeather,
    rng = Math.random,
  } = params;

  const currentStandings = standings ?? computeLeagueStandings(clubs, fixtures);
  const rankByClubId = new Map<string, number>();
  for (const row of currentStandings) {
    rankByClubId.set(row.clubId, row.rank);
  }

  // Petakan calon lawan pekan berikutnya (atau pekan berjalan di pekan terakhir) untuk deteksi DERBY_WEEK
  const targetWeek = matchweek < totalMatchweeks ? matchweek + 1 : matchweek;
  const opponentByClubId = new Map<string, { id: string; name: string }>();
  for (const f of fixtures) {
    if (f.matchweek !== targetWeek) continue;
    const h = clubs[f.homeClubId];
    const a = clubs[f.awayClubId];
    if (h && a) {
      opponentByClubId.set(h.id, { id: a.id, name: a.name });
      opponentByClubId.set(a.id, { id: h.id, name: h.name });
    }
  }

  const clubInputs: QuantumSeasonEventClubInput[] = Object.values(clubs).map((club) => {
    const coach = coaches[club.coachId] ?? Object.values(coaches)[0];
    const formation =
      formations?.[club.formationId] ?? buildFallbackFormation(club.formationId);
    const strategy =
      strategies?.[club.tacticId] ?? buildFallbackStrategy(club.tacticId);

    const uniqueIds = Array.from(
      new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
    );
    const squad = uniqueIds.map((id) => players[id]).filter(Boolean);
    const startingXI = club.startingXI.map((id) => players[id]).filter(Boolean);
    const bench = club.bench.map((id) => players[id]).filter(Boolean);

    return {
      id: club.id,
      name: club.name,
      shortName: club.shortName,
      isGamer: club.isGamer,
      coach,
      formation,
      strategy,
      squad,
      startingXI,
      bench,
      captainId: club.captainId,
      viceCaptainId: club.viceCaptainId,
      recentForm: club.recentForm,
      tacticExposureScore: club.tacticExposureScore,
      leagueRank: rankByClubId.get(club.id) ?? 10,
      weeksSinceLastClubEvent: club.weeksSinceLastEvent ?? 2,
      opponentClub: opponentByClubId.get(club.id),
    };
  });

  const rollResult = rollQuantumSeasonEvents({
    clubs: clubInputs,
    matchweek,
    totalMatchweeks,
    triggeredEventIds: triggeredQuantumEventIds,
    pitchAndWeather,
    rng,
  });

  const triggeredClubIds = new Set<string>();

  for (const ev of rollResult.allEvents) {
    const club = clubs[ev.clubId];
    if (!club) continue;
    triggeredClubIds.add(club.id);

    const squadIds = Array.from(
      new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
    );

    if (typeof ev.moraleDelta === 'number' && ev.moraleDelta !== 0) {
      for (const pid of squadIds) {
        const p = players[pid];
        if (!p || p.originClubId === 'academy') continue;
        p.morale = Math.round(clamp((p.morale ?? 68) + ev.moraleDelta, 20, 100));
      }
    }

    if (typeof ev.staminaDelta === 'number' && ev.staminaDelta !== 0) {
      for (const pid of squadIds) {
        const p = players[pid];
        if (!p || p.originClubId === 'academy') continue;
        p.stamina = Math.round(clamp((p.stamina ?? 100) + ev.staminaDelta, 20, 100));
      }
    }

    if (typeof ev.harmonyDelta === 'number' && ev.harmonyDelta !== 0) {
      club.nextMatchHarmonyBonus = Number(
        clamp((club.nextMatchHarmonyBonus ?? 0) + ev.harmonyDelta, -12, 12).toFixed(2)
      );
    }

    if (typeof ev.ovrTempDelta === 'number' && ev.ovrTempDelta !== 0) {
      club.nextMatchOvrTempBonus = Number(
        clamp((club.nextMatchOvrTempBonus ?? 0) + ev.ovrTempDelta, -4, 4).toFixed(2)
      );
    }

    if (typeof ev.exposureDelta === 'number' && ev.exposureDelta !== 0) {
      const prevMap = club.tacticExposureScore ?? {};
      const curVal = prevMap[club.tacticId] ?? 0;
      club.tacticExposureScore = {
        ...prevMap,
        [club.tacticId]: Number(Math.max(0, curVal + ev.exposureDelta).toFixed(2)),
      };
    }

    if (ev.suspendTarget && ev.targetPlayerId && players[ev.targetPlayerId]) {
      const target = players[ev.targetPlayerId];
      const nextSusp = getPlayerSuspendedRemaining(target) + 1;
      target.suspendedMatchesRemaining = nextSusp;
      target.suspendedWeeks = nextSusp;
      if (!target.activeSuspensionReason) {
        target.activeSuspensionReason = `Sanksi Liga: ${ev.title}`;
      }
    }

    if (
      typeof ev.injureTargetDays === 'number' &&
      ev.injureTargetDays > 0 &&
      ev.targetPlayerId &&
      players[ev.targetPlayerId]
    ) {
      const target = players[ev.targetPlayerId];
      const addedDays = clamp(Math.round(ev.injureTargetDays), 1, 10);
      const nextInj = getPlayerInjuredRemaining(target) + addedDays;
      target.injuredMatchesRemaining = nextInj;
      target.injuryWeeks = nextInj;
      if (!target.activeInjuryDiagnosis) {
        target.activeInjuryDiagnosis = ev.title;
        target.activeInjuryCause = 'MUSCLE_OVEREXERTION';
        target.activeInjurySeverity =
          addedDays >= 5 ? 'SEVERE_5_10' : addedDays >= 2 ? 'MODERATE_2_4' : 'MINOR_1';
      }
    }
  }

  for (const club of Object.values(clubs)) {
    if (triggeredClubIds.has(club.id)) {
      club.weeksSinceLastEvent = 0;
    } else {
      club.weeksSinceLastEvent = (club.weeksSinceLastEvent ?? 1) + 1;
    }
  }

  return {
    triggeredEvents: rollResult.allEvents,
    nextTriggeredQuantumEventIds: rollResult.nextTriggeredEventIds,
  };
}

export interface BuildWeeklyLeagueMediaDigestParams {
  season?: number;
  matchweek: number;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  weekResults: MatchSimulationResult[];
  fixtures: Fixture[];
  triggeredEvents?: TriggeredQuantumSeasonEvent[];
  preMatchStandings?: LeagueStandingRow[];
  postMatchStandings?: LeagueStandingRow[];
  pitchAndWeather?: MatchPitchAndWeather;
}

/**
 * Generator Fase 4: Sorotan Media & Medsos Liga (`buildWeeklyLeagueMediaDigest`).
 * Merangkum seluruh 10 laga pekan ini, seluruh Quantum Random Events (gamer + AI),
 * laporan disiplin/cedera, statistik pemimpin liga, serta linimasa medsos dari berbagai sudut pandang.
 */
export function buildWeeklyLeagueMediaDigest(
  params: BuildWeeklyLeagueMediaDigestParams
): WeeklyLeagueMediaDigest {
  const {
    season,
    matchweek,
    clubs,
    players,
    weekResults,
    fixtures,
    triggeredEvents = [],
    preMatchStandings,
    postMatchStandings,
    pitchAndWeather,
  } = params;

  const standingsAfter =
    postMatchStandings ?? computeLeagueStandings(clubs, fixtures);
  const standingsBefore = preMatchStandings ?? standingsAfter;

  const rankAfterMap = new Map<string, LeagueStandingRow>();
  const rankBeforeMap = new Map<string, LeagueStandingRow>();
  for (const row of standingsAfter) rankAfterMap.set(row.clubId, row);
  for (const row of standingsBefore) rankBeforeMap.set(row.clubId, row);

  const gamerClub = Object.values(clubs).find((c) => c.isGamer);

  // 1. Ringkasan seluruh 10 hasil pertandingan pekan ini
  const allMatchResultsSummary = weekResults.map((res) => {
    const homeClub = clubs[res.homeClubId];
    const awayClub = clubs[res.awayClubId];
    const homeName = homeClub?.name ?? res.homeClubId;
    const awayName = awayClub?.name ?? res.awayClubId;
    const isGamerMatch = Boolean(
      homeClub?.isGamer || awayClub?.isGamer || res.homeClubId === gamerClub?.id || res.awayClubId === gamerClub?.id
    );
    const rivalry =
      res.rivalry ??
      evaluateClubRivalry(
        { id: res.homeClubId, name: homeName },
        { id: res.awayClubId, name: awayName }
      );
    const isDerby = Boolean(rivalry.isRivalry);

    const homePreRank = rankBeforeMap.get(res.homeClubId)?.rank ?? 10;
    const awayPreRank = rankBeforeMap.get(res.awayClubId)?.rank ?? 10;
    const totalGoals = res.homeGoals + res.awayGoals;
    const margin = Math.abs(res.homeGoals - res.awayGoals);
    const totalReds = (res.homeRedCards ?? 0) + (res.awayRedCards ?? 0);

    const isGiantKilling =
      (res.outcome === 'HOME_WIN' && homePreRank - awayPreRank >= 6) ||
      (res.outcome === 'AWAY_WIN' && awayPreRank - homePreRank >= 6);

    let highlightNote = '';
    if (isGiantKilling) {
      const underdog = res.outcome === 'HOME_WIN' ? homeName : awayName;
      const giant = res.outcome === 'HOME_WIN' ? awayName : homeName;
      highlightNote = `Kejutan Giant-Killing! ${underdog} tumbangkan ${giant} (MOTM: ${res.motmPlayerName} ${res.motmRating.toFixed(1)}).`;
    } else if (res.pitchBrawl) {
      highlightNote = `${isDerby ? rivalry.rivalryName : 'Laga Memanas'} diwarnai insiden kericuhan (${totalReds} kartu merah).`;
    } else if (isDerby) {
      highlightNote = `${rivalry.rivalryName} berlangsung sengit; ${res.motmPlayerName} tampil paling menonjol.`;
    } else if (margin >= 3) {
      const winner = res.outcome === 'HOME_WIN' ? homeName : awayName;
      highlightNote = `Dominasi mutlak ${winner} dengan kemenangan selisih ${margin} gol.`;
    } else if (totalGoals >= 5) {
      highlightNote = `Hujan ${totalGoals} gol terbuka; duel penuh drama hingga peluit akhir.`;
    } else if (totalReds > 0) {
      highlightNote = `Laga keras berbuah ${totalReds} kartu merah; ${res.motmPlayerName} kunci poin penting.`;
    } else if (res.blunder) {
      highlightNote = `Kesalahan fatal ${res.blunder.playerName} menjadi titik balik pertandingan.`;
    } else if (homePreRank <= 4 && awayPreRank <= 4) {
      highlightNote = `Bentrokan langsung zona empat besar dengan tensi taktis tinggi.`;
    } else if (homePreRank >= 16 && awayPreRank >= 16) {
      highlightNote = `Duel enam poin krusial di zona papan bawah klasemen.`;
    } else {
      highlightNote = `${res.motmPlayerName} jadi pembeda dengan rating ${res.motmRating.toFixed(1)}.`;
    }

    return {
      homeClubName: homeName,
      awayClubName: awayName,
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
      isGamerMatch,
      isDerby,
      highlightNote,
    };
  });

  // 2. Artikel Berita Liga (6 - 10 artikel komprehensif lintas klub gamer & AI)
  const newsArticles: LeagueNewsArticle[] = [];
  const gamerResult = weekResults.find(
    (r) => clubs[r.homeClubId]?.isGamer || clubs[r.awayClubId]?.isGamer
  );

  if (gamerResult && gamerClub) {
    const isGamerHome = gamerResult.homeClubId === gamerClub.id;
    const oppId = isGamerHome ? gamerResult.awayClubId : gamerResult.homeClubId;
    const oppName = clubs[oppId]?.name ?? oppId;
    const gamerGoals = isGamerHome ? gamerResult.homeGoals : gamerResult.awayGoals;
    const oppGoals = isGamerHome ? gamerResult.awayGoals : gamerResult.homeGoals;
    const gamerOutcomeLabel =
      gamerGoals > oppGoals
        ? 'Raih Kemenangan Penting'
        : gamerGoals === oppGoals
          ? 'Berbagi Poin Sengit'
          : 'Telan Kekalahan Pahit';
    const gamerRankNow = rankAfterMap.get(gamerClub.id)?.rank ?? 10;
    const gamerRankPrev = rankBeforeMap.get(gamerClub.id)?.rank ?? gamerRankNow;
    const rankShiftText =
      gamerRankNow < gamerRankPrev
        ? `naik ke posisi #${gamerRankNow}`
        : gamerRankNow > gamerRankPrev
          ? `turun ke peringkat #${gamerRankNow}`
          : `bertahan di peringkat #${gamerRankNow}`;
    const goalNames = gamerResult.goals
      .filter((g) => !g.isOwnGoal && g.teamId === gamerClub.id)
      .map((g) => `${g.scorerName} (${g.minute}')`)
      .slice(0, 3);
    const weatherText = pitchAndWeather
      ? ` di atas kondisi ${pitchAndWeather.pitchConditionLabel.toLowerCase()} (${pitchAndWeather.weatherLabel})`
      : '';

    newsArticles.push({
      id: `news_w${matchweek}_gamer`,
      categoryBadge: 'KABAR KLUB ANDA',
      outletName: 'Koran Olahraga Eropa',
      headline: `${gamerClub.name} ${gamerOutcomeLabel} ${gamerGoals}-${oppGoals} Kontra ${oppName}`,
      summary: `Bertanding${weatherText}, ${gamerClub.name} kini ${rankShiftText} klasemen sementara. ${
        goalNames.length > 0
          ? `Pencetak gol kubu Anda: ${goalNames.join(', ')}. `
          : ''
      }Pemain terbaik laga disematkan kepada ${gamerResult.motmPlayerName} (rating ${gamerResult.motmRating.toFixed(1)}).`,
      relatedClubNames: [gamerClub.name, oppName],
      isImportant: true,
    });
  }

  // Headline Liga: Pergeseran puncak / giant-killing / rivalitas terbesar
  const topLeaderAfter = standingsAfter[0];
  const topLeaderBefore = standingsBefore[0];
  const runnerUpAfter = standingsAfter[1];
  const giantKillSummary = allMatchResultsSummary.find((m) =>
    m.highlightNote.startsWith('Kejutan Giant-Killing!')
  );
  const biggestAiMatch = weekResults
    .filter((r) => !clubs[r.homeClubId]?.isGamer && !clubs[r.awayClubId]?.isGamer)
    .sort(
      (a, b) =>
        Math.abs(b.homeGoals - b.awayGoals) * 2 +
        (b.homeGoals + b.awayGoals) -
        (Math.abs(a.homeGoals - a.awayGoals) * 2 + (a.homeGoals + a.awayGoals))
    )[0];

  if (topLeaderAfter) {
    const leadChanged = topLeaderBefore && topLeaderBefore.clubId !== topLeaderAfter.clubId;
    const ptsGap = runnerUpAfter ? topLeaderAfter.pts - runnerUpAfter.pts : 0;
    const relZoneClubs = standingsAfter.slice(-3).map((r) => r.shortName);
    newsArticles.push({
      id: `news_w${matchweek}_headline`,
      categoryBadge: 'HEADLINE LIGA',
      outletName: 'Radar Liga',
      headline: leadChanged
        ? `Kudeta Puncak! ${topLeaderAfter.clubName} Ambil Alih Takhta Pekan ${matchweek}`
        : `${topLeaderAfter.clubName} Kokoh di Puncak Usai Pekan ${matchweek} (${topLeaderAfter.pts} Poin)`,
      summary: `${
        leadChanged && topLeaderBefore
          ? `${topLeaderAfter.clubName} menggeser ${topLeaderBefore.clubName} ke luar posisi teratas dengan koleksi ${topLeaderAfter.pts} poin. `
          : `${topLeaderAfter.clubName} memimpin klasemen dengan keunggulan ${ptsGap} poin atas ${runnerUpAfter?.clubName ?? 'pesaing terdekat'}. `
      }${
        giantKillSummary
          ? `Di laga lain, ${giantKillSummary.homeClubName} vs ${giantKillSummary.awayClubName} (${giantKillSummary.homeGoals}-${giantKillSummary.awayGoals}) mencuri perhatian. `
          : ''
      }Sementara papan bawah (prioritas Pick Draft teratas) dihuni ${relZoneClubs.join(', ')}.`,
      relatedClubNames: [
        topLeaderAfter.clubName,
        ...(runnerUpAfter ? [runnerUpAfter.clubName] : []),
      ],
      isImportant: true,
    });
  }

  // Artikel Kejadian Kuantum Pekan Ini (gamer + AI)
  for (let i = 0; i < triggeredEvents.length; i++) {
    const ev = triggeredEvents[i];
    newsArticles.push({
      id: `news_w${matchweek}_qev_${ev.eventId}_${i}`,
      categoryBadge: ev.isGamer
        ? 'KABAR KLUB ANDA'
        : ev.category === 'QUANTUM_ANOMALY'
          ? 'MOMEN LANGKA'
          : 'DINAMIKA KLUB',
      outletName: ev.category === 'TACTICAL_LEAK' ? 'Gazetta Taktik' : 'Inside Liga Eropa',
      headline: ev.newsHeadline,
      summary: ev.newsBody,
      relatedClubNames: [ev.clubName],
      isImportant:
        ev.isGamer ||
        Boolean(ev.suspendTarget || ev.injureTargetDays) ||
        Math.abs(ev.moraleDelta ?? 0) >= 5,
    });
  }

  // Artikel Disiplin & Medis lintas 10 pertandingan
  const redCardNotes: string[] = [];
  const severeInjuryNotes: string[] = [];
  const disciplineClubNames = new Set<string>();

  for (const res of weekResults) {
    for (const ev of res.events) {
      const pClub = clubs[ev.teamId]?.name ?? '';
      if (ev.type === 'RED_CARD') {
        const reason = ev.cardIncident?.disciplineLabel ?? 'Pelanggaran Keras';
        redCardNotes.push(`${ev.playerName} (${pClub} — ${reason})`);
        if (pClub) disciplineClubNames.add(pClub);
      } else if (
        ev.type === 'INJURY' &&
        ((ev.injuryWeeks ?? 1) >= 2 || ev.injuryReport?.severity !== 'MINOR_1')
      ) {
        const diag = ev.injuryReport?.diagnosisLabel ?? 'Cedera Otot';
        const out = ev.injuryReport?.matchesOut ?? ev.injuryWeeks ?? 2;
        severeInjuryNotes.push(`${ev.playerName} (${pClub}: ${diag}, absen ${out} laga)`);
        if (pClub) disciplineClubNames.add(pClub);
      }
    }
  }

  newsArticles.push({
    id: `news_w${matchweek}_discipline_med`,
    categoryBadge: 'DISIPLIN & MEDIS',
    outletName: 'Komite Medis & Disiplin',
    headline:
      redCardNotes.length > 0 || severeInjuryNotes.length > 0
        ? `Laporan Medis & Komdis Pekan ${matchweek}: ${redCardNotes.length} Kartu Merah, ${severeInjuryNotes.length} Cedera Serius`
        : `Pekan ${matchweek} Berjalan Bersih dan Sportif di Seluruh Stadion`,
    summary:
      redCardNotes.length > 0 || severeInjuryNotes.length > 0
        ? `${
            redCardNotes.length > 0
              ? `Catatan kartu merah pekan ini menimpa ${redCardNotes.slice(0, 3).join('; ')}. `
              : ''
          }${
            severeInjuryNotes.length > 0
              ? `Ruang perawatan liga mencatat absennya ${severeInjuryNotes.slice(0, 3).join('; ')}.`
              : ''
          }`.trim()
        : `Tidak ada insiden kartu merah maupun cedera parah sepanjang 10 pertandingan Pekan ${matchweek}, menjaga kedalaman skuad seluruh kontestan jelang pekan depan.`,
    relatedClubNames: Array.from(disciplineClubNames).slice(0, 4),
    isImportant: redCardNotes.length > 0 || severeInjuryNotes.length > 0,
  });

  // Artikel Bursa Statistik: Top Skor, Playmaker & Kiper Clean Sheet
  const allRealPlayers = Object.values(players).filter(
    (p) => p.originClubId !== 'academy'
  );
  const topScorer = [...allRealPlayers].sort(
    (a, b) => b.seasonGoals - a.seasonGoals || b.seasonAssists - a.seasonAssists
  )[0];
  const topPlaymaker = [...allRealPlayers].sort(
    (a, b) => b.seasonAssists - a.seasonAssists || b.seasonGoals - a.seasonGoals
  )[0];
  const topGk = [...allRealPlayers]
    .filter((p) => p.primaryPos === 'GK')
    .sort((a, b) => b.seasonCleanSheets - a.seasonCleanSheets || b.seasonSaves - a.seasonSaves)[0];

  if (topScorer && topGk) {
    const scorerClub = clubs[topScorer.currentClubId]?.shortName ?? topScorer.currentClubId;
    const playClub = topPlaymaker
      ? clubs[topPlaymaker.currentClubId]?.shortName ?? topPlaymaker.currentClubId
      : '';
    const gkClub = clubs[topGk.currentClubId]?.shortName ?? topGk.currentClubId;

    newsArticles.push({
      id: `news_w${matchweek}_stats`,
      categoryBadge: 'BURSA STATISTIK',
      outletName: 'Opta Nusantara',
      headline: `Peta Statistik Pekan ${matchweek}: ${topScorer.name} Memimpin Perburuan Sepatu Emas`,
      summary: `${topScorer.name} (${scorerClub}) memuncaki daftar top skor sementara dengan ${topScorer.seasonGoals} gol${
        topPlaymaker
          ? `, disokong bursa assist yang dipimpin ${topPlaymaker.name} (${playClub}, ${topPlaymaker.seasonAssists} assist)`
          : ''
      }. Di bawah mistar, ${topGk.name} (${gkClub}) membukukan ${topGk.seasonCleanSheets} clean sheet terbanyak di liga.`,
      relatedClubNames: [
        clubs[topScorer.currentClubId]?.name ?? scorerClub,
        clubs[topGk.currentClubId]?.name ?? gkClub,
      ],
      isImportant: false,
    });
  }

  // Sorotan Rival AI (pastikan artikel minimal 6 dan maksimal 10)
  const aiFeaturedMatches = weekResults
    .filter((r) => !clubs[r.homeClubId]?.isGamer && !clubs[r.awayClubId]?.isGamer)
    .sort((a, b) => {
      const scoreA =
        Math.abs(a.homeGoals - a.awayGoals) * 2 +
        (a.homeGoals + a.awayGoals) +
        (a.rivalry?.isRivalry ? 4 : 0) +
        (a.pitchBrawl ? 3 : 0);
      const scoreB =
        Math.abs(b.homeGoals - b.awayGoals) * 2 +
        (b.homeGoals + b.awayGoals) +
        (b.rivalry?.isRivalry ? 4 : 0) +
        (b.pitchBrawl ? 3 : 0);
      return scoreB - scoreA;
    });

  for (const aiRes of aiFeaturedMatches) {
    if (newsArticles.length >= 9) break;
    const hName = clubs[aiRes.homeClubId]?.name ?? aiRes.homeClubId;
    const aName = clubs[aiRes.awayClubId]?.name ?? aiRes.awayClubId;
    const summaryObj = allMatchResultsSummary.find(
      (s) => s.homeClubName === hName && s.awayClubName === aName
    );
    const alreadyCovered = newsArticles.some(
      (a) =>
        a.categoryBadge === 'SOROTAN RIVAL AI' &&
        a.relatedClubNames.includes(hName) &&
        a.relatedClubNames.includes(aName)
    );
    if (alreadyCovered) continue;

    newsArticles.push({
      id: `news_w${matchweek}_ai_${aiRes.homeClubId}_${aiRes.awayClubId}`,
      categoryBadge: 'SOROTAN RIVAL AI',
      outletName: 'Gazetta Taktik',
      headline: summaryObj?.isDerby
        ? `Drama Derbi AI: ${hName} ${aiRes.homeGoals}-${aiRes.awayGoals} ${aName}`
        : `Sorotan Rival: ${hName} ${aiRes.homeGoals}-${aiRes.awayGoals} ${aName}`,
      summary: `${summaryObj?.highlightNote ?? `${aiRes.motmPlayerName} memimpin jalannya laga.`} ${hName} kini berada di posisi #${
        rankAfterMap.get(aiRes.homeClubId)?.rank ?? '-'
      }, sementara ${aName} menempati peringkat #${
        rankAfterMap.get(aiRes.awayClubId)?.rank ?? '-'
      }.`,
      relatedClubNames: [hName, aName],
      isImportant: Boolean(summaryObj?.isDerby || aiRes.pitchBrawl),
    });
  }

  // Fallback jika masih < 6 artikel
  if (newsArticles.length < 6 && biggestAiMatch) {
    const hName = clubs[biggestAiMatch.homeClubId]?.name ?? biggestAiMatch.homeClubId;
    const aName = clubs[biggestAiMatch.awayClubId]?.name ?? biggestAiMatch.awayClubId;
    newsArticles.push({
      id: `news_w${matchweek}_roundup`,
      categoryBadge: 'HEADLINE LIGA',
      outletName: 'Koran Olahraga Eropa',
      headline: `Rangkuman Klasemen Pekan ${matchweek}: Persaingan Empat Besar Kian Ketat`,
      summary: `Sepuluh laga pekan ${matchweek} menghasilkan ${weekResults.reduce(
        (acc, r) => acc + r.homeGoals + r.awayGoals,
        0
      )} gol total, termasuk bentrokan ${hName} vs ${aName} (${biggestAiMatch.homeGoals}-${biggestAiMatch.awayGoals}).`,
      relatedClubNames: [hName, aName],
      isImportant: false,
    });
  }

  const finalNewsArticles = newsArticles.slice(0, 10);

  // 3. Linimasa Media Sosial Dinamis (8 - 12 postingan hidup & variatif)
  const socialFeed: LeagueSocialMediaPost[] = [];
  const timeLabels = [
    'Baru saja',
    '6 mnt lalu',
    '14 mnt lalu',
    '23 mnt lalu',
    '37 mnt lalu',
    '49 mnt lalu',
    '1 jam lalu',
    '2 jam lalu',
    '3 jam lalu',
    '4 jam lalu',
    '5 jam lalu',
    '6 jam lalu',
  ];

  const pushSocial = (
    post: Omit<LeagueSocialMediaPost, 'id' | 'timestampLabel'>
  ) => {
    if (socialFeed.length >= 12) return;
    const idx = socialFeed.length;
    socialFeed.push({
      ...post,
      id: `soc_w${matchweek}_${idx + 1}`,
      timestampLabel: timeLabels[idx % timeLabels.length],
    });
  };

  // A. Postingan dari Quantum Events pekan ini (gamer + AI)
  for (const ev of triggeredEvents) {
    const roleBadge: LeagueSocialMediaPost['roleBadge'] = ev.socialHandle
      .toLowerCase()
      .includes('taktik') || ev.socialHandle.toLowerCase().includes('coach')
      ? 'Analis Taktik'
      : ev.socialHandle.toLowerCase().includes('opta') ||
          ev.socialHandle.toLowerCase().includes('stat') ||
          ev.socialHandle.toLowerCase().includes('data')
        ? 'Akun Statistik'
        : ev.socialHandle.toLowerCase().includes('ultra') ||
            ev.socialHandle.toLowerCase().includes('fans') ||
            ev.socialHandle.toLowerCase().includes('tribun')
          ? 'Suporter'
          : 'Jurnalis';

    pushSocial({
      authorName: ev.socialHandle.replace('@', '').replace(/([A-Z])/g, ' $1').trim(),
      handle: ev.socialHandle.replace(/\s+/g, ''),
      roleBadge,
      content: ev.socialPost,
      hashtags: [
        `#Pekan${matchweek}`,
        `#${clubs[ev.clubId]?.shortName ?? 'Liga'}`,
      ],
      likes: ev.isGamer ? 4280 : 1850 + Math.round(ev.baseAmplitude * 2400),
      reposts: ev.isGamer ? 910 : 340 + Math.round(ev.baseAmplitude * 520),
    });
  }

  // B. Suporter Klub Gamer bereaksi atas hasil laga
  if (gamerResult && gamerClub) {
    const isGamerHome = gamerResult.homeClubId === gamerClub.id;
    const gGoals = isGamerHome ? gamerResult.homeGoals : gamerResult.awayGoals;
    const oGoals = isGamerHome ? gamerResult.awayGoals : gamerResult.homeGoals;
    const oppId = isGamerHome ? gamerResult.awayClubId : gamerResult.homeClubId;
    const oppShort = clubs[oppId]?.shortName ?? oppId;
    const gHomeName = clubs[gamerResult.homeClubId]?.name ?? gamerResult.homeClubId;
    const gAwayName = clubs[gamerResult.awayClubId]?.name ?? gamerResult.awayClubId;

    pushSocial({
      authorName: `Tribun ${gamerClub.shortName}`,
      handle: `@Tribun${gamerClub.shortName.replace(/[^A-Za-z0-9]/g, '')}`,
      roleBadge: 'Suporter',
      content:
        gGoals > oGoals
          ? `Tiga poin penuh dari laga kontra ${oppShort}! ${gamerResult.motmPlayerName} tampil menggila sepanjang 90 menit. Jalan terus, ${gamerClub.name}!`
          : gGoals === oGoals
            ? `Skor ${gGoals}-${oGoals} lawan ${oppShort} terasa menegangkan sampai akhir. Apresiasi kerja keras skuad ${gamerClub.name}, pekan depan wajib menang!`
            : `Kecewa berat kalah ${gGoals}-${oGoals} dari ${oppShort}. Lini tengah dan penyelesaian akhir ${gamerClub.name} harus segera dievaluasi sebelum pekan berikutnya!`,
      hashtags: [`#${gamerClub.shortName}`, `#Pekan${matchweek}`],
      likes: gGoals > oGoals ? 6420 : gGoals === oGoals ? 3190 : 4870,
      reposts: gGoals > oGoals ? 1420 : 680,
    });

    // Analis Taktik membahas laga gamer (termasuk prinsip kuantum/cuaca jika muncul)
    const qSum = gamerResult.quantumPrinciplesSummary;
    const tacticalAngle = qSum?.homeTunnelBreakthrough || qSum?.awayTunnelBreakthrough
      ? 'Terobosan sudut sempit lewat celah pertahanan sukses membongkar barikade rapat lawan.'
      : qSum?.homeSuperpositionActive || qSum?.awaySuperpositionActive
        ? 'Pemain serbabisa di Starting XI memberi keluwesan transisi bentuk yang menyulitkan pressing lawan.'
        : pitchAndWeather
          ? `Faktor ${pitchAndWeather.weatherLabel.toLowerCase()} sangat memengaruhi tempo aliran bola di babak kedua.`
          : 'Kedisiplinan jarak antar-lini menentukan kontrol ruang di sektor tengah.';

    pushSocial({
      authorName: 'Papan Taktik ID',
      handle: '@PapanTaktikID',
      roleBadge: 'Analis Taktik',
      content: `Bedah laga ${gHomeName} ${gamerResult.homeGoals}-${gamerResult.awayGoals} ${gAwayName}: ${tacticalAngle} Rating ${gamerResult.motmRating.toFixed(1)} milik ${gamerResult.motmPlayerName} pantas jadi sorotan utama.`,
      hashtags: ['#BedahTaktik', `#Pekan${matchweek}`],
      likes: 2740,
      reposts: 615,
    });
  }

  // C. Akun Statistik Liga
  if (topScorer && topLeaderAfter) {
    pushSocial({
      authorName: 'Opta Liga Eropa',
      handle: '@OptaLigaID',
      roleBadge: 'Akun Statistik',
      content: `Pekan ${matchweek} dalam angka: ${topLeaderAfter.clubName} puncaki klasemen (${topLeaderAfter.pts} pts, GD ${topLeaderAfter.gd >= 0 ? '+' : ''}${topLeaderAfter.gd}). Top Skor: ${topScorer.name} (${topScorer.seasonGoals} gol). Clean Sheet terbanyak: ${topGk?.name ?? '-'} (${topGk?.seasonCleanSheets ?? 0}).`,
      hashtags: ['#StatistikLiga', '#DataPertandingan'],
      likes: 5120,
      reposts: 1640,
    });
  }

  // D. Jurnalis Liga menyoroti kejutan / rivalitas pekan ini
  const highlightedMatch =
    weekResults.find((r) => {
      const sum = allMatchResultsSummary.find(
        (m) =>
          m.homeClubName === (clubs[r.homeClubId]?.name ?? r.homeClubId) &&
          m.awayClubName === (clubs[r.awayClubId]?.name ?? r.awayClubId)
      );
      return Boolean(sum && !sum.isGamerMatch && (sum.isDerby || sum.highlightNote.includes('Giant-Killing')));
    }) ?? biggestAiMatch;

  if (highlightedMatch) {
    const hName = clubs[highlightedMatch.homeClubId]?.name ?? highlightedMatch.homeClubId;
    const aName = clubs[highlightedMatch.awayClubId]?.name ?? highlightedMatch.awayClubId;
    pushSocial({
      authorName: 'Koridor Liga Eropa',
      handle: '@KoridorLigaID',
      roleBadge: 'Jurnalis',
      content: `Tensi luar biasa di laga ${hName} ${highlightedMatch.homeGoals}-${highlightedMatch.awayGoals} ${aName}! ${
        highlightedMatch.pitchBrawl
          ? 'Komite Disiplin dipastikan turun tangan meninjau keributan di lapangan.'
          : `${highlightedMatch.motmPlayerName} mencuri panggung utama pekan ini.`
      }`,
      hashtags: [`#Pekan${matchweek}`, '#LigaEropa'],
      likes: 3490,
      reposts: 830,
    });
  }

  // E. Suporter Klub AI yang menang & yang kalah/terpukul
  const aiWinResults = weekResults.filter(
    (r) =>
      !clubs[r.homeClubId]?.isGamer &&
      !clubs[r.awayClubId]?.isGamer &&
      r.outcome !== 'DRAW'
  );
  if (aiWinResults[0]) {
    const r = aiWinResults[0];
    const winner = r.outcome === 'HOME_WIN' ? clubs[r.homeClubId] : clubs[r.awayClubId];
    const loser = r.outcome === 'HOME_WIN' ? clubs[r.awayClubId] : clubs[r.homeClubId];
    if (winner && loser) {
      pushSocial({
        authorName: `Curva ${winner.shortName}`,
        handle: `@Curva${winner.shortName.replace(/[^A-Za-z0-9]/g, '')}`,
        roleBadge: 'Suporter',
        content: `Malam sempurna! Menumbangkan ${loser.name} (${r.homeGoals}-${r.awayGoals}) membuktikan mentalitas ${winner.name} sedang berada di jalur yang tepat!`,
        hashtags: [`#${winner.shortName}`, '#Matchday'],
        likes: 2890,
        reposts: 590,
      });

      pushSocial({
        authorName: `Suara Fans ${loser.shortName}`,
        handle: `@Fans${loser.shortName.replace(/[^A-Za-z0-9]/g, '')}`,
        roleBadge: 'Suporter',
        content: `Penampilan mengecewakan kontra ${winner.name}. Kalau permainan tidak segera diperbaiki, ${loser.name} bakal makin tertinggal di klasemen!`,
        hashtags: [`#${loser.shortName}`, '#Evaluasi'],
        likes: 1940,
        reposts: 410,
      });
    }
  }

  // F. Akun Resmi Klub Pemuncak Klasemen & Akun Resmi Klub Gamer
  if (topLeaderAfter) {
    pushSocial({
      authorName: `${topLeaderAfter.clubName} Official`,
      handle: `@${topLeaderAfter.shortName.replace(/[^A-Za-z0-9]/g, '')}Official`,
      roleBadge: 'Akun Klub',
      content: `Terima kasih atas dukungan luar biasa hingga Pekan ${matchweek}. Posisi #1 dengan ${topLeaderAfter.pts} poin adalah hasil kerja keras seluruh elemen klub. Tetap rendah hati dan fokus ke laga berikutnya!`,
      hashtags: [`#${topLeaderAfter.shortName}`, `#MW${matchweek}`],
      likes: 8450,
      reposts: 2110,
    });
  }

  if (gamerClub && (!topLeaderAfter || topLeaderAfter.clubId !== gamerClub.id)) {
    const gRank = rankAfterMap.get(gamerClub.id)?.rank ?? 10;
    pushSocial({
      authorName: `${gamerClub.name} Official`,
      handle: `@${gamerClub.shortName.replace(/[^A-Za-z0-9]/g, '')}Official`,
      roleBadge: 'Akun Klub',
      content: `Pekan ${matchweek} tuntas. Kami kini duduk di peringkat #${gRank}. Terima kasih kepada seluruh pendukung yang selalu mengawal ${gamerClub.name} di dalam maupun luar kandang!`,
      hashtags: [`#${gamerClub.shortName}`, `#Pekan${matchweek}`],
      likes: 5890,
      reposts: 1290,
    });
  }

  // G. Tambahan pengisi agar linimasa selalu minimal 8 postingan hidup & variatif
  const extraAiFixtures = weekResults.filter(
    (r) => !clubs[r.homeClubId]?.isGamer && !clubs[r.awayClubId]?.isGamer
  );
  for (let idx = 1; idx < extraAiFixtures.length && socialFeed.length < 9; idx++) {
    const r = extraAiFixtures[idx];
    const hClub = clubs[r.homeClubId];
    const aClub = clubs[r.awayClubId];
    if (!hClub || !aClub) continue;
    pushSocial({
      authorName: idx % 2 === 0 ? 'Jurnalis Tribun' : 'Radar Taktik',
      handle: idx % 2 === 0 ? '@JurnalisTribun' : '@RadarTaktik',
      roleBadge: idx % 2 === 0 ? 'Jurnalis' : 'Analis Taktik',
      content: `Catatan Pekan ${matchweek}: ${hClub.name} bermain ${r.homeGoals}-${r.awayGoals} melawan ${aClub.name}. ${r.motmPlayerName} mencatat rating ${r.motmRating.toFixed(1)} dan menjaga ritme permainan timnya.`,
      hashtags: [`#${hClub.shortName}vs${aClub.shortName}`, `#Pekan${matchweek}`],
      likes: 1320 + idx * 175,
      reposts: 210 + idx * 35,
    });
  }

  return {
    matchweek,
    editionTitle: `Edisi Pekan ${matchweek}${season ? ` • Musim ${season}` : ''} — Sorotan Media & Linimasa Liga`,
    allMatchResultsSummary,
    newsArticles: finalNewsArticles,
    socialFeed: socialFeed.slice(0, 12),
  };
}

// ============================================================================
// INTEGRASI SEASON ENGINE v3.0: AWARDS, TOP SCORER/ASSIST, FANATICISM & HOF
// ============================================================================

export interface SeasonPlayerCareerLedger {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  position: string;
  age: number;
  appearances: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  tackles: number;
  saves: number;
  yellowCards: number;
  redCards: number;
  motmCount: number;
  ratingSum: number;
  avgRating: number;
}

export interface HallOfFameMilestone {
  id: string;
  season: number;
  matchweek: number;
  category:
    | 'RECORD_WIN'
    | 'INDIVIDUAL_MASTERCLASS'
    | 'GOLDEN_BOOT'
    | 'CHAMPION_DNA'
    | 'INDIVIDUAL_AWARD';
  title: string;
  holderName: string;
  clubName: string;
  valueLabel: string;
}

export interface EndOfSeasonAwardsBundle {
  goldenBoot: SeasonPlayerCareerLedger | null;
  playmakerAward: SeasonPlayerCareerLedger | null;
  goldenGlove: SeasonPlayerCareerLedger | null;
  bestDefender: SeasonPlayerCareerLedger | null;
  playerOfTheSeason: SeasonPlayerCareerLedger | null;
  youngPlayerOfTheSeason: SeasonPlayerCareerLedger | null;
}

export interface SeasonLeagueSyncState {
  seasonNumber: number;
  playerLedger: Record<string, SeasonPlayerCareerLedger>;
  clubFanaticism: Record<string, number>; // 0 - 100
  hallOfFame: HallOfFameMilestone[];
  committedMatchKeys: string[];
}

export function createInitialSeasonLeagueSyncState(
  seasonNumber: number,
  clubs: Record<string, ClubState>
): SeasonLeagueSyncState {
  const clubFanaticism: Record<string, number> = {};
  for (const club of Object.values(clubs)) {
    const profile = getClubSupporterProfile(club.id, club.name);
    clubFanaticism[club.id] = profile?.fanaticismIndex ?? 70;
  }
  return {
    seasonNumber,
    playerLedger: {},
    clubFanaticism,
    hallOfFame: [],
    committedMatchKeys: [],
  };
}

export function applyMatchResultToSeasonEngine(
  state: SeasonLeagueSyncState,
  result: MatchSimulationResultV3,
  playerAgeLookup: Record<string, number>
): SeasonLeagueSyncState {
  const matchKey = `S${state.seasonNumber}-W${result.matchweek}-${result.homeClubId}-vs-${result.awayClubId}`;
  if (state.committedMatchKeys.includes(matchKey)) {
    return state; // Proteksi idempoten agar tidak terhitung ganda
  }

  const nextPlayerLedger: Record<string, SeasonPlayerCareerLedger> = { ...state.playerLedger };
  const nextClubFanaticism: Record<string, number> = { ...state.clubFanaticism };
  const nextHallOfFame: HallOfFameMilestone[] = [...state.hallOfFame];

  // 1. Perbarui Fanatisme Suporter kedua klub (clamped 10 - 100)
  const prevHomeFan = nextClubFanaticism[result.homeClubId] ?? 70;
  const prevAwayFan = nextClubFanaticism[result.awayClubId] ?? 70;
  nextClubFanaticism[result.homeClubId] = Math.max(
    10,
    Math.min(100, prevHomeFan + result.homeFanaticismDelta)
  );
  nextClubFanaticism[result.awayClubId] = Math.max(
    10,
    Math.min(100, prevAwayFan + result.awayFanaticismDelta)
  );

  // 2. Sinkronisasi statistik & rating setiap pemain yang tampil
  for (const pr of result.playerRatings) {
    const isHome = pr.clubId === result.homeClubId;
    const clubName = isHome ? result.homeClubName : result.awayClubName;
    const conceded = isHome ? result.awayGoals : result.homeGoals;
    const earnedCleanSheet =
      conceded === 0 &&
      pr.minutesPlayed >= 60 &&
      (pr.position === 'GK' || ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pr.position))
        ? 1
        : 0;

    const existing = nextPlayerLedger[pr.playerId];
    const appearances = (existing?.appearances ?? 0) + 1;
    const ratingSum = (existing?.ratingSum ?? 0) + pr.rating;

    nextPlayerLedger[pr.playerId] = {
      playerId: pr.playerId,
      playerName: pr.playerName,
      clubId: pr.clubId,
      clubName,
      position: pr.position,
      age: playerAgeLookup[pr.playerId] ?? existing?.age ?? 25,
      appearances,
      minutesPlayed: (existing?.minutesPlayed ?? 0) + pr.minutesPlayed,
      goals: (existing?.goals ?? 0) + pr.goals,
      assists: (existing?.assists ?? 0) + pr.assists,
      cleanSheets: (existing?.cleanSheets ?? 0) + earnedCleanSheet,
      tackles: (existing?.tackles ?? 0) + pr.tackles,
      saves: (existing?.saves ?? 0) + pr.saves,
      yellowCards: (existing?.yellowCards ?? 0) + pr.yellowCards,
      redCards: (existing?.redCards ?? 0) + pr.redCards,
      motmCount: (existing?.motmCount ?? 0) + (pr.isManOfTheMatch ? 1 : 0),
      ratingSum,
      avgRating: Math.round((ratingSum / appearances) * 100) / 100,
    };

    // Catat Hall of Fame jika terjadi hat-trick atau rating masterclass >= 9.6
    if (pr.goals >= 3 || pr.rating >= 9.6) {
      nextHallOfFame.push({
        id: `HOF-${matchKey}-${pr.playerId}`,
        season: state.seasonNumber,
        matchweek: result.matchweek,
        category: 'INDIVIDUAL_MASTERCLASS',
        title: pr.goals >= 3 ? 'Hat-Trick Bersejarah' : 'Performa Sempurna Laga',
        holderName: pr.playerName,
        clubName,
        valueLabel: `${pr.goals} Gol • ${pr.assists} Assist • Rating ${pr.rating.toFixed(1)}`,
      });
    }
  }

  // 3. Catat kemenangan besar (>= 4 selisih gol) ke Hall of Fame
  const goalDiff = Math.abs(result.homeGoals - result.awayGoals);
  if (goalDiff >= 4) {
    const winnerName =
      result.homeGoals > result.awayGoals ? result.homeClubName : result.awayClubName;
    nextHallOfFame.push({
      id: `HOF-WIN-${matchKey}`,
      season: state.seasonNumber,
      matchweek: result.matchweek,
      category: 'RECORD_WIN',
      title: 'Kemenangan Telak Liga',
      holderName: winnerName,
      clubName: winnerName,
      valueLabel: `${result.homeClubName} ${result.homeGoals} - ${result.awayGoals} ${result.awayClubName}`,
    });
  }

  return {
    ...state,
    playerLedger: nextPlayerLedger,
    clubFanaticism: nextClubFanaticism,
    hallOfFame: nextHallOfFame,
    committedMatchKeys: [...state.committedMatchKeys, matchKey],
  };
}

export function computeEndOfSeasonAwardsV3(
  playerLedger: Record<string, SeasonPlayerCareerLedger>,
  totalMatchweeks = 38
): EndOfSeasonAwardsBundle {
  const allPlayers = Object.values(playerLedger);
  const minAppsGeneral = Math.max(10, Math.ceil(totalMatchweeks * 0.6)); // minimal 60% laga (23/38)
  const minAppsYouth = Math.max(8, Math.ceil(totalMatchweeks * 0.5)); // minimal 50% laga (19/38)

  const reliabilityScore = (p: SeasonPlayerCareerLedger): number => {
    const ratio = Math.min(1, p.appearances / (totalMatchweeks * 0.85));
    return 0.82 + 0.18 * ratio;
  };

  const qualifiedGeneral = allPlayers.filter((p) => p.appearances >= minAppsGeneral);
  const poolGeneral = qualifiedGeneral.length > 0 ? qualifiedGeneral : allPlayers;

  const goldenBoot =
    [...allPlayers].sort(
      (a, b) => b.goals - a.goals || b.assists - a.assists || a.minutesPlayed - b.minutesPlayed
    )[0] ?? null;

  const playmakerAward =
    [...allPlayers].sort(
      (a, b) => b.assists - a.assists || b.goals - a.goals || a.minutesPlayed - b.minutesPlayed
    )[0] ?? null;

  const gkPool = poolGeneral.filter((p) => p.position === 'GK');
  const goldenGlove =
    [...gkPool].sort(
      (a, b) =>
        b.cleanSheets * reliabilityScore(b) - a.cleanSheets * reliabilityScore(a) ||
        b.saves - a.saves
    )[0] ?? null;

  const defPool = poolGeneral.filter((p) =>
    ['CB', 'LB', 'RB', 'LWB', 'RWB', 'CDM'].includes(p.position)
  );
  const bestDefender =
    [...defPool].sort(
      (a, b) =>
        b.avgRating * reliabilityScore(b) +
        b.cleanSheets * 0.04 -
        (a.avgRating * reliabilityScore(a) + a.cleanSheets * 0.04)
    )[0] ?? null;

  const playerOfTheSeason =
    [...poolGeneral].sort(
      (a, b) =>
        b.avgRating * reliabilityScore(b) +
        b.motmCount * 0.05 -
        (a.avgRating * reliabilityScore(a) + a.motmCount * 0.05)
    )[0] ?? null;

  const youthPool = allPlayers.filter((p) => p.age <= 21 && p.appearances >= minAppsYouth);
  const youngPlayerOfTheSeason =
    [...(youthPool.length > 0 ? youthPool : allPlayers.filter((p) => p.age <= 21))].sort(
      (a, b) => b.avgRating * reliabilityScore(b) - a.avgRating * reliabilityScore(a)
    )[0] ?? null;

  return {
    goldenBoot,
    playmakerAward,
    goldenGlove,
    bestDefender,
    playerOfTheSeason,
    youngPlayerOfTheSeason,
  };
}

export function simulateAiFreeAgencyWave(params: {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  gamerClubId: string;
  freeAgentPool: FreeAgentListing[];
  wave: 1 | 2 | 3;
  seasonYear: number;
}): {
  updatedClubs: Record<string, ClubState>;
  updatedPlayers: Record<string, Player>;
  remainingFreeAgents: FreeAgentListing[];
  logs: string[];
} {
  const { clubs, players, gamerClubId, freeAgentPool, wave, seasonYear } = params;
  const updatedClubs: Record<string, ClubState> = {};
  for (const c of Object.values(clubs)) {
    updatedClubs[c.id] = {
      ...c,
      startingXI: [...c.startingXI],
      bench: [...c.bench],
    };
  }
  const updatedPlayers: Record<string, Player> = { ...players };
  let remaining = [...freeAgentPool];
  const logs: string[] = [];

  const aiClubs = Object.values(updatedClubs)
    .filter((c) => c.id !== gamerClubId && !c.isGamer)
    .sort((a, b) => (a.initialOvrRank ?? 10) - (b.initialOvrRank ?? 10));

  for (const club of aiClubs) {
    let aiRoster = buildAiClubDynastyPlayers(club, updatedPlayers);
    let finances = ensureExtendedClubFinances(
      club.finances ??
        buildClubProportionalFinances(
          club,
          club.initialOvrRank ?? 10,
          seasonYear
        )
    );

    const maxSigningsPerWave = wave === 1 ? 1 : 2;
    let signedCount = 0;

    while (
      signedCount < maxSigningsPerWave &&
      aiRoster.filter((p) => !p.contract.isTwoWay).length <
        CBA_CONSTANTS.ROSTER_MAX
    ) {
      const capStatus = evaluateClubCapStatus(aiRoster, finances);
      const gkCount = aiRoster.filter(
        (p) => !p.contract.isTwoWay && p.position.toUpperCase() === 'GK'
      ).length;
      const needsGk = gkCount < 2;

      const eligible = remaining
        .filter((fa) => fa.waveTier <= wave)
        .filter((fa) => {
          const need = evaluateSquadPositionNeed(aiRoster, fa.position);
          // AI tidak menumpuk posisi yang sudah padat kecuali pemain jauh lebih baik dari terbaik yang ada
          if (need.tag === 'PADAT' && fa.overall <= need.bestOverall + 3) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const aNeed = evaluateSquadPositionNeed(aiRoster, a.position);
          const bNeed = evaluateSquadPositionNeed(aiRoster, b.position);
          const aNeedBoost =
            aNeed.tag === 'KRITIS' ? 18 : aNeed.tag === 'DIBUTUHKAN' ? 8 : 0;
          const bNeedBoost =
            bNeed.tag === 'KRITIS' ? 18 : bNeed.tag === 'DIBUTUHKAN' ? 8 : 0;
          return b.overall + bNeedBoost - (a.overall + aNeedBoost);
        });

      let chosen: FreeAgentListing | null = null;
      let chosenSalary = 0;
      let chosenMethod:
        | 'STANDARD'
        | 'MID_LEVEL_EXCEPTION'
        | 'VETERAN_MIN' = 'STANDARD';
      let triggerHardCap = false;

      for (const candidate of eligible.slice(0, 12)) {
        const ask = candidate.askingSalary;
        const capProj = capStatus.totalCapPayroll + ask;
        if (finances.isHardCappedAtFirstApron && capProj > CBA_CONSTANTS.FIRST_APRON) {
          continue;
        }
        if (capStatus.capTier === 'SECOND_APRON' && ask > CBA_CONSTANTS.VETERAN_MINIMUM) {
          continue;
        }
        const check = validateContractSigning({
          roster: aiRoster,
          finances,
          offeredSalary: ask,
          isBirdRightsExtension: false,
          isTwoWaySigning: false,
        });
        if (check.allowed && check.methodUsed) {
          chosen = candidate;
          chosenSalary = ask;
          chosenMethod =
            check.methodUsed === 'MID_LEVEL_EXCEPTION'
              ? 'MID_LEVEL_EXCEPTION'
              : check.methodUsed === 'VETERAN_MIN'
                ? 'VETERAN_MIN'
                : 'STANDARD';
          triggerHardCap = Boolean(check.triggersFirstApronHardCap);
          break;
        }
        if (wave >= 2 && ask <= 2.2) {
          const vetCheck = validateContractSigning({
            roster: aiRoster,
            finances,
            offeredSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            isBirdRightsExtension: false,
            isTwoWaySigning: false,
          });
          if (vetCheck.allowed) {
            chosen = candidate;
            chosenSalary = CBA_CONSTANTS.VETERAN_MINIMUM;
            chosenMethod = 'VETERAN_MIN';
            break;
          }
        }
      }

      if (!chosen) break;

      const signedDynasty: DynastyPlayer = {
        ...chosen,
        contract: {
          annualSalary: chosenSalary,
          yearsRemaining: Math.max(1, Math.min(4, chosen.preferredYears)),
          contractType: chosenMethod,
          yearsWithClub: 0,
          hasTeamOption: false,
          isTwoWay: false,
          twoWayCallUpsUsed: 0,
        },
      };

      const pos = chosen.position as PositionCode;
      updatedPlayers[chosen.id] = enrichPlayerBaselineFields({
        id: chosen.id,
        name: chosen.name,
        age: chosen.age,
        nationality: 'International',
        originClubId: club.id,
        currentClubId: club.id,
        primaryPos: pos,
        primaryPosition: pos,
        secondaryPos: null,
        secondaryPositions: [],
        baseOvr: chosen.overall,
        overall: chosen.overall,
        potential: chosen.potential,
        form: 75,
        stamina: chosen.stamina ?? 92,
        yellowCards: 0,
        yellowCardsAccumulated: 0,
        suspendedWeeks: 0,
        suspendedMatchesRemaining: 0,
        injuryWeeks: 0,
        injuredMatchesRemaining: 0,
        injuryMatchesRemaining: 0,
        contract: { ...signedDynasty.contract },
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
      }) as Player;

      club.bench.push(chosen.id);
      finances = {
        ...finances,
        mleRemaining:
          chosenMethod === 'MID_LEVEL_EXCEPTION'
            ? Math.max(0, Math.round((finances.mleRemaining - chosenSalary) * 100) / 100)
            : finances.mleRemaining,
        isHardCappedAtFirstApron: Boolean(
          finances.isHardCappedAtFirstApron || triggerHardCap
        ),
      };
      club.finances = finances;

      aiRoster = [...aiRoster, signedDynasty];
      remaining = remaining.filter((fa) => fa.id !== chosen!.id);
      signedCount += 1;
      logs.push(
        `${club.name} merekrut ${chosen.name} (${getIndonesianPositionLabel(chosen.position)}, OVR ${chosen.overall}) — €${chosenSalary.toFixed(2)}M/thn (${chosenMethod === 'MID_LEVEL_EXCEPTION' ? 'MLE' : chosenMethod === 'VETERAN_MIN' ? 'Vet Min' : 'Cap Space'}).`
      );
    }
  }

  return {
    updatedClubs,
    updatedPlayers,
    remainingFreeAgents: remaining,
    logs,
  };
}

export function applyAiDraftPickToClub(params: {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  clubId: string;
  prospect: DraftProspect;
}): {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
} {
  const { clubs, players, clubId, prospect } = params;
  const targetClub = clubs[clubId];
  if (!targetClub) return { clubs, players };

  const currentReserveRoster = targetClub.reserveAcademyRoster ?? [];
  const reserveOnlyCount = currentReserveRoster.filter(
    (p) =>
      p.squadTier !== 'YOUTH' &&
      p.contract?.tier !== 'YOUTH' &&
      !p.contract?.isTwoWay
  ).length;
  if (reserveOnlyCount >= 20) {
    return { clubs, players };
  }

  const rookieContract = createDraftRookieReserveContract(
    prospect.overall,
    prospect.rookieScaleSalary
  );
  const pos = prospect.position as PositionCode;
  const simProspect = enrichPlayerBaselineFields({
    id: prospect.id,
    name: prospect.name,
    age: prospect.age,
    nationality: 'International',
    originClubId: clubId,
    currentClubId: clubId,
    squadTier: 'RESERVE',
    primaryPos: pos,
    primaryPosition: pos,
    secondaryPos: null,
    secondaryPositions: [],
    baseOvr: prospect.overall,
    overall: prospect.overall,
    potential: prospect.potential,
    form: 76,
    stamina: 95,
    yellowCards: 0,
    yellowCardsAccumulated: 0,
    suspendedWeeks: 0,
    suspendedMatchesRemaining: 0,
    injuryWeeks: 0,
    injuredMatchesRemaining: 0,
    injuryMatchesRemaining: 0,
    contract: {
      tier: 'RESERVE',
      annualSalary: rookieContract.annualSalary,
      yearsRemaining: rookieContract.yearsRemaining,
      contractType: rookieContract.contractType,
      yearsWithClub: 0,
      hasTeamOption: false,
      isTwoWay: false,
      twoWayCallUpsUsed: 0,
    },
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
  }) as Player;

  const newReserveEntity: DynastyPlayerEntity = {
    id: prospect.id,
    name: prospect.name,
    age: prospect.age,
    clubId,
    squadTier: 'RESERVE',
    shirtNumber: 30 + currentReserveRoster.length,
    primaryPosition: pos as DynastyPlayerEntity['primaryPosition'],
    secondaryPositions: [],
    attributes: {
      pace: simProspect.pace ?? prospect.overall,
      shooting: simProspect.shooting ?? prospect.overall,
      passing: simProspect.passing ?? prospect.overall,
      dribbling: simProspect.dribbling ?? prospect.overall,
      defending: simProspect.defending ?? prospect.overall,
      physical: simProspect.physical ?? prospect.overall,
      vision: simProspect.vision ?? prospect.overall,
      heading: simProspect.heading ?? prospect.overall,
      goalkeeping: pos === 'GK' ? prospect.overall : 18,
    },
    overall: prospect.overall,
    potential: prospect.potential,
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
    reserveStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
    contract: rookieContract,
  };

  return {
    players: {
      ...players,
      [prospect.id]: simProspect,
    },
    clubs: {
      ...clubs,
      [clubId]: {
        ...targetClub,
        reserveAcademyRoster: [...currentReserveRoster, newReserveEntity],
      },
    },
  };
}

// ============================================================================
// RE-EXPORT: 6-STAGE OFFSEASON DYNASTY ENGINE (PEMBENAHAN #14)
// ============================================================================

export {
  startOffseasonSettlement,
  runLeagueAgingAndDevelopmentStep,
  evaluateContractExpirationsStep,
  initializeRookieDraftNightStep,
  advanceDraftUntilUserPick,
  openFreeAgencyOffseasonStep,
  finalizePreseasonAuditForNewSeason,
  type OffseasonPhaseStep,
  type OffseasonWizardState,
  type SeasonAwardsSummary as DynastySeasonAwardsSummary,
  type PlayerProgressionReportItem,
} from './offseasonDynastyEngine';







