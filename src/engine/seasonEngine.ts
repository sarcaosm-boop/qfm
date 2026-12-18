// src/engine/seasonEngine.ts

import {
  ClubSetup,
  Coach,
  EvaluatedPlayerSlot,
  Formation,
  GoalEvent,
  MatchSimulationResult,
  Player,
  PositionCode,
  QuantumMatrix,
  Strategy,
  evaluateTacticalTriangle,
  prepareSymmetricClubMatchSetup,
  updateCoachMasteryAfterMatch,
  validateSelectedTacticalLoadout,
} from './quantumEngine';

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
  captainId?: string;
  viceCaptainId?: string;
  startingXI: string[]; // 11 ID pemain
  bench: string[]; // 12 ID pemain (Total 23 pemain)
  stats: ClubSeasonStats;
  trophyCabinet?: ClubTrophyRecord[];
  initialOvrRank?: number;
  recentForm?: RecentFormEntry[];
  previousRank?: number;
}

export interface Fixture {
  id: string;
  matchweek: number;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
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
  gamerAllocatedCP: number;
  gachaTemperature: number;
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
}

export interface BarterApprovalEvaluation {
  probability: number; // 0.05 - 0.98
  label: 'Sangat Tinggi' | 'Cukup Tinggi' | 'Sedang' | 'Sulit';
  reasonHint: string;
}

export interface PlayerBarterAttemptResult {
  accepted: boolean;
  probability: number;
  message: string;
  cpSpent: number;
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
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

export function computeLeagueStandings(
  clubs: Record<string, ClubState>,
  fixtures: Fixture[] = []
): LeagueStandingRow[] {
  const rows: LeagueStandingRow[] = Object.values(clubs).map((c) => ({
    rank: 0,
    previousRank: c.previousRank ?? 0,
    clubId: c.id,
    clubName: c.name,
    shortName: c.shortName,
    isGamer: c.isGamer,
    played: c.stats.played,
    won: c.stats.won,
    drawn: c.stats.drawn,
    lost: c.stats.lost,
    gf: c.stats.gf,
    ga: c.stats.ga,
    gd: c.stats.gf - c.stats.ga,
    pts: c.stats.pts,
    recentForm: c.recentForm ?? [],
  }));

  // Kumpulkan kelompok klub dengan Pts, GD, dan GF sama untuk perhitungan mini-klasemen Head-to-Head
  const playedFixtures = fixtures.filter(
    (f) => f.played && typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number'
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
  const youngWinner = u23Candidates[0]?.p ?? ballonDorWinner;

  // Team of the Season (Best XI: 1 GK, 4 DEF, 3 MID, 3 FWD)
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
    shortName: clubs[p.currentClubId]?.shortName ?? p.currentClubId.slice(0, 3).toUpperCase(),
    primaryPos: p.primaryPos,
    avgRating: Number(avgRatingOf(p).toFixed(2)),
    statSummary:
      roleLine === 'GK'
        ? `${p.seasonCleanSheets} CS · ${p.seasonSaves ?? 0} Sv`
        : `${p.seasonGoals}G · ${p.seasonAssists ?? 0}A`,
  });

  const bestGk = sortedGKs[0] ? [sortedGKs[0]] : byRatingAndScore(['GK'], 1);
  const bestDef = byRatingAndScore(['CB', 'LB', 'RB'], 4);
  const bestMid = byRatingAndScore(['CDM', 'CM', 'CAM'], 3);
  const bestFwd = byRatingAndScore(['LW', 'RW', 'CF', 'ST'], 3);

  const teamOfTheSeason: BestXISlotEntry[] = [
    ...bestGk.map((p) => toBestXIEntry(p, 'GK')),
    ...bestDef.map((p) => toBestXIEntry(p, 'DEF')),
    ...bestMid.map((p) => toBestXIEntry(p, 'MID')),
    ...bestFwd.map((p) => toBestXIEntry(p, 'FWD')),
  ];

  // Club OVR ranking baseline (for Overachiever)
  const clubAvgOvrEntries = Object.values(clubs)
    .map((c) => {
      const ids = [...c.startingXI, ...c.bench];
      const list = ids.map((id) => players[id]).filter(Boolean);
      const avg =
        list.length > 0
          ? list.reduce((acc, p) => acc + p.baseOvr, 0) / list.length
          : 75;
      return { clubId: c.id, avg };
    })
    .sort((a, b) => b.avg - a.avg);
  const ovrRankMap = new Map<string, number>();
  clubAvgOvrEntries.forEach((entry, idx) => {
    ovrRankMap.set(entry.clubId, clubs[entry.clubId]?.initialOvrRank ?? idx + 1);
  });

  // Club Fair Play & Overachiever & Attack & Defense
  const championRow = standings[0];
  const runnerUpRow = standings[1] ?? standings[0];
  const topFourRows = standings.slice(0, 4);

  const bestAttackRow = [...standings].sort(
    (a, b) => b.gf - a.gf || b.gd - a.gd || b.pts - a.pts
  )[0];
  const bestDefenseRow = [...standings].sort(
    (a, b) => a.ga - b.ga || b.gd - a.gd || b.pts - a.pts
  )[0];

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
  )[0];

  const overachieverScored = standings
    .map((row) => {
      const expectedRank = ovrRankMap.get(row.clubId) ?? row.rank;
      const gain = expectedRank - row.rank;
      return { row, expectedRank, gain };
    })
    .sort((a, b) => b.gain - a.gain || a.row.rank - b.row.rank);
  const overachieverBest = overachieverScored[0];

  // Manager of the Season
  const managerScored = standings
    .map((row) => {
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
      };
    })
    .sort((a, b) => b.mgrScore - a.mgrScore);
  const bestMgr = managerScored[0];

  return {
    goldenBoot: {
      awardType: 'GOLDEN_BOOT',
      playerId: bootWinner.id,
      playerName: bootWinner.name,
      clubId: bootWinner.currentClubId,
      clubName: clubs[bootWinner.currentClubId]?.name ?? bootWinner.currentClubId,
      primaryPos: bootWinner.primaryPos,
      metricLabel: 'Gol',
      metricValue: bootWinner.seasonGoals,
      secondaryStatText: `${bootWinner.seasonGoals} Gol • ${bootWinner.seasonAssists ?? 0} Assist (${bootWinner.seasonApps} Laga)`,
      ovrBonus: 1,
    },
    playmaker: {
      awardType: 'PLAYMAKER',
      playerId: playmakerWinner.id,
      playerName: playmakerWinner.name,
      clubId: playmakerWinner.currentClubId,
      clubName: clubs[playmakerWinner.currentClubId]?.name ?? playmakerWinner.currentClubId,
      primaryPos: playmakerWinner.primaryPos,
      metricLabel: 'Assist',
      metricValue: playmakerWinner.seasonAssists ?? 0,
      secondaryStatText: `${playmakerWinner.seasonAssists ?? 0} Assist • ${playmakerWinner.seasonKeyDuelsWon ?? 0} Duel Kunci`,
      ovrBonus: 1,
    },
    goldenGlove: {
      awardType: 'GOLDEN_GLOVE',
      playerId: gloveWinner.id,
      playerName: gloveWinner.name,
      clubId: gloveWinner.currentClubId,
      clubName: clubs[gloveWinner.currentClubId]?.name ?? gloveWinner.currentClubId,
      primaryPos: gloveWinner.primaryPos,
      metricLabel: 'Clean Sheets',
      metricValue: gloveWinner.seasonCleanSheets,
      secondaryStatText: `${gloveWinner.seasonCleanSheets} CS • ${gloveWinner.seasonSaves ?? 0} Penyelamatan (${gloveWinner.seasonConceded} Kebobolan)`,
      ovrBonus: 1,
    },
    ballonDor: {
      awardType: 'BALLON_DOR',
      playerId: ballonDorWinner.id,
      playerName: ballonDorWinner.name,
      clubId: ballonDorWinner.currentClubId,
      clubName: clubs[ballonDorWinner.currentClubId]?.name ?? ballonDorWinner.currentClubId,
      primaryPos: ballonDorWinner.primaryPos,
      metricLabel: 'Skor Performa',
      metricValue: ballonDorTopScore,
      secondaryStatText: scoredCandidates[0]?.statLine ?? '',
      ovrBonus: 2,
    },
    defenderOfSeason: {
      awardType: 'DEFENDER_OF_SEASON',
      playerId: defWinner.id,
      playerName: defWinner.name,
      clubId: defWinner.currentClubId,
      clubName: clubs[defWinner.currentClubId]?.name ?? defWinner.currentClubId,
      primaryPos: defWinner.primaryPos,
      metricLabel: 'Rating / Duel',
      metricValue: Number(avgRatingOf(defWinner).toFixed(2)),
      secondaryStatText: `${defWinner.seasonKeyDuelsWon ?? 0} Duel Kunci • Rtg ${avgRatingOf(defWinner).toFixed(2)}`,
      ovrBonus: 1,
    },
    midfielderOfSeason: {
      awardType: 'MIDFIELDER_OF_SEASON',
      playerId: midWinner.id,
      playerName: midWinner.name,
      clubId: midWinner.currentClubId,
      clubName: clubs[midWinner.currentClubId]?.name ?? midWinner.currentClubId,
      primaryPos: midWinner.primaryPos,
      metricLabel: 'Kontribusi',
      metricValue: midWinner.seasonGoals + (midWinner.seasonAssists ?? 0),
      secondaryStatText: `${midWinner.seasonGoals}G ${midWinner.seasonAssists ?? 0}A • Rtg ${avgRatingOf(midWinner).toFixed(2)}`,
      ovrBonus: 1,
    },
    youngPlayerOfSeason: {
      awardType: 'YOUNG_PLAYER',
      playerId: youngWinner.id,
      playerName: youngWinner.name,
      clubId: youngWinner.currentClubId,
      clubName: clubs[youngWinner.currentClubId]?.name ?? youngWinner.currentClubId,
      primaryPos: youngWinner.primaryPos,
      metricLabel: 'Skor U-23',
      metricValue: u23Candidates[0]?.score ?? 0,
      secondaryStatText: `Usia ${youngWinner.age} thn • ${youngWinner.seasonGoals}G ${youngWinner.seasonAssists ?? 0}A • Rtg ${avgRatingOf(youngWinner).toFixed(2)}`,
      ovrBonus: 1,
    },
    managerOfSeason: {
      coachId: bestMgr?.coach?.id ?? bestMgr?.club?.coachId ?? 'coach',
      coachName: bestMgr?.coach?.name ?? 'Pelatih Terbaik',
      clubId: bestMgr?.row.clubId ?? championRow.clubId,
      clubName: bestMgr?.row.clubName ?? championRow.clubName,
      rank: bestMgr?.row.rank ?? 1,
      pts: bestMgr?.row.pts ?? championRow.pts,
      rating: bestMgr?.coach?.rating ?? 82,
      detail: `Finis #${bestMgr?.row.rank ?? 1} (${bestMgr?.row.pts ?? 0} Poin)${
        (bestMgr?.overGain ?? 0) > 0 ? ` · Naik +${bestMgr.overGain} peringkat` : ''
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
    ballonDorTop5: scoredCandidates.slice(0, 5).map((c) => ({
      playerId: c.player.id,
      playerName: c.player.name,
      clubName: clubs[c.player.currentClubId]?.name ?? c.player.currentClubId,
      primaryPos: c.player.primaryPos,
      statLine: c.statLine,
      indexScore: c.indexScore,
    })),
  };
}

export function getAllocatedCPByRank(rank: number): number {
  if (rank === 1) return 75;
  if (rank <= 4) return 85;
  if (rank <= 10) return 100;
  if (rank <= 16) return 115;
  return 130;
}

export function getGachaTempByRank(rank: number): number {
  if (rank === 1) return 8;
  if (rank <= 4) return 10;
  if (rank <= 10) return 13;
  if (rank <= 16) return 17;
  return 22;
}

export function getPlayerBarterCPCost(targetPlayerOvr: number): number {
  if (targetPlayerOvr >= 88) return 50;
  if (targetPlayerOvr >= 82) return 35;
  return 20;
}

export const TRANSFER_CP_COSTS = {
  COACH_BARTER: 30,
  FORMATION_GACHA: 20,
  STRATEGY_GACHA: 20,
  NEGOTIATION_REJECT_FEE: 5,
} as const;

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

  return {
    id: `regen_s${seasonNumber}_${index + 1}_${Date.now().toString(36).slice(-3)}`,
    name: fullName,
    age: randomInt(17, 19),
    nationality: nationPool.nationality,
    originClubId: 'regen_academy',
    currentClubId: 'unassigned_regen',
    primaryPos: mirroredPos,
    secondaryPos,
    baseOvr: randomInt(68, 78),
    ovrProgress: 0,
    form: 0,
    morale: 72,
    weeksAtClub: 0,
    stamina: 100,
    yellowCards: 0,
    suspendedWeeks: 0,
    injuryWeeks: 0,
    seasonApps: 0,
    seasonMinutes: 0,
    seasonSubsOn: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonCleanSheets: 0,
    seasonConceded: 0,
    seasonSaves: 0,
    seasonKeyDuelsWon: 0,
    seasonMotmCount: 0,
    seasonYellowCards: 0,
    seasonRedCards: 0,
    seasonH2hDeltaSum: 0,
    seasonRatingSum: 0,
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
  };
}

export function prepareOffseasonTransition(
  currentSeason: number,
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  coaches: Record<string, Coach>,
  currentHistory?: LeagueHistoryState,
  fixtures?: Fixture[]
): OffseasonPreparationState {
  const standings = computeLeagueStandings(clubs, fixtures);
  const championClubId = standings[0]?.clubId ?? '';
  const awards = calculateSeasonAwards(players, clubs, standings, coaches);

  const gamerClub = Object.values(clubs).find((c) => c.isGamer);
  const gamerStanding = standings.find((s) => s.clubId === gamerClub?.id);
  const gamerFinalRank = gamerStanding?.rank ?? 10;
  const gamerAllocatedCP = getAllocatedCPByRank(gamerFinalRank);
  const gachaTemperature = getGachaTempByRank(gamerFinalRank);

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
    nextClubs[club.id] = {
      ...club,
      consecutiveStrategyWeeks: 0,
      recentForm: [],
      previousRank: undefined,
      startingXI: [...club.startingXI],
      bench: [...club.bench],
      trophyCabinet: [...(club.trophyCabinet ?? [])],
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    };
  }

  // Tambahkan trofi klub permanen ke lemari trofi masing-masing klub
  const addClubTrophy = (clubId: string, entry: ClubTrophyRecord) => {
    const c = nextClubs[clubId];
    if (!c) return;
    c.trophyCabinet = [...(c.trophyCabinet ?? []), entry];
  };

  addClubTrophy(awards.clubAwards.champion.clubId, {
    season: currentSeason,
    type: 'LEAGUE_CHAMPION',
    label: 'Juara Liga',
    detail: awards.clubAwards.champion.metricText,
  });
  if (awards.clubAwards.runnerUp.clubId !== awards.clubAwards.champion.clubId) {
    addClubTrophy(awards.clubAwards.runnerUp.clubId, {
      season: currentSeason,
      type: 'RUNNER_UP',
      label: 'Runner-Up Liga',
      detail: awards.clubAwards.runnerUp.metricText,
    });
  }
  addClubTrophy(awards.clubAwards.bestAttack.clubId, {
    season: currentSeason,
    type: 'BEST_ATTACK',
    label: 'Serangan Terbaik',
    detail: awards.clubAwards.bestAttack.metricText,
  });
  addClubTrophy(awards.clubAwards.bestDefense.clubId, {
    season: currentSeason,
    type: 'BEST_DEFENSE',
    label: 'Pertahanan Terbaik',
    detail: awards.clubAwards.bestDefense.metricText,
  });
  addClubTrophy(awards.clubAwards.fairPlay.clubId, {
    season: currentSeason,
    type: 'FAIR_PLAY',
    label: 'Fair Play Award',
    detail: awards.clubAwards.fairPlay.metricText,
  });
  addClubTrophy(awards.clubAwards.overachiever.clubId, {
    season: currentSeason,
    type: 'OVERACHIEVER',
    label: 'Kejutan Musim Ini',
    detail: awards.clubAwards.overachiever.metricText,
  });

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

    const totsIds = new Set(awards.teamOfTheSeason.map((slot) => slot.playerId));
    let awardBonus = 0;
    const updatedAwards = { ...p.careerAwards };
    if (p.id === awards.goldenBoot.playerId) {
      awardBonus += 1;
      updatedAwards.goldenBoot += 1;
    }
    if (p.id === awards.playmaker.playerId) {
      awardBonus += 1;
      updatedAwards.playmaker = (updatedAwards.playmaker ?? 0) + 1;
    }
    if (p.id === awards.goldenGlove.playerId) {
      awardBonus += 1;
      updatedAwards.goldenGlove += 1;
    }
    if (p.id === awards.ballonDor.playerId) {
      awardBonus += 2;
      updatedAwards.ballonDor += 1;
    }
    if (p.id === awards.defenderOfSeason.playerId) {
      updatedAwards.defenderOfSeason = (updatedAwards.defenderOfSeason ?? 0) + 1;
    }
    if (p.id === awards.midfielderOfSeason.playerId) {
      updatedAwards.midfielderOfSeason = (updatedAwards.midfielderOfSeason ?? 0) + 1;
    }
    if (p.id === awards.youngPlayerOfSeason.playerId) {
      updatedAwards.youngPlayerOfSeason = (updatedAwards.youngPlayerOfSeason ?? 0) + 1;
    }
    if (totsIds.has(p.id)) {
      updatedAwards.teamOfTheSeason = (updatedAwards.teamOfTheSeason ?? 0) + 1;
    }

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
        injuryWeeks: 0,
        seasonApps: 0,
        seasonMinutes: 0,
        seasonSubsOn: 0,
        seasonGoals: 0,
        seasonAssists: 0,
        seasonCleanSheets: 0,
        seasonConceded: 0,
        seasonSaves: 0,
        seasonKeyDuelsWon: 0,
        seasonMotmCount: 0,
        seasonYellowCards: 0,
        seasonRedCards: 0,
        seasonH2hDeltaSum: 0,
        seasonRatingSum: 0,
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
    gamerAllocatedCP,
    gachaTemperature,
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
  };
}

export function boltzmannSampleN<T>(
  items: T[],
  count: number,
  getScore: (item: T) => number,
  gachaTemp = 12
): T[] {
  const pool = [...items];
  const chosen: T[] = [];
  const k = Math.min(count, pool.length);

  for (let pick = 0; pick < k; pick++) {
    const scores = pool.map(getScore);
    const maxScore = Math.max(...scores);
    const weights = scores.map((s) =>
      Math.exp(
        Math.max(-50, Math.min(50, (s - maxScore) / Math.max(0.5, gachaTemp)))
      )
    );
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    chosen.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }

  return chosen;
}

export function drawRookieDraftCandidates(
  regenPool: Player[],
  gachaTemp: number
): Player[] {
  return boltzmannSampleN(regenPool, 3, (p) => p.baseOvr, gachaTemp);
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
  };
  nextPlayers[gamerOutPlayerId] = {
    ...playerOut,
    currentClubId: targetClubId,
    weeksAtClub: 0,
  };

  return { players: nextPlayers, clubs: nextClubs };
}

export function attemptPlayerBarterWithProbability(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  gamerClubId: string,
  gamerOutPlayerId: string,
  targetInPlayerId: string,
  availableCP: number
): PlayerBarterAttemptResult {
  const playerOut = players[gamerOutPlayerId];
  const playerIn = players[targetInPlayerId];
  const targetClub = playerIn ? clubs[playerIn.currentClubId] : undefined;

  if (!playerOut || !playerIn || !targetClub) {
    return {
      accepted: false,
      probability: 0,
      message: 'Data pemain atau klub target tidak valid.',
      cpSpent: 0,
      players,
      clubs,
    };
  }

  const fullCost = getPlayerBarterCPCost(playerIn.baseOvr);
  const evalResult = evaluatePlayerBarterApproval(
    playerOut,
    playerIn,
    targetClub,
    players
  );

  const accepted = Math.random() < evalResult.probability;

  if (accepted) {
    const swapped = executeDirectPlayerBarter(
      players,
      clubs,
      gamerClubId,
      gamerOutPlayerId,
      targetInPlayerId
    );
    return {
      accepted: true,
      probability: evalResult.probability,
      message: `✅ Disetujui! ${targetClub.name} menerima pertukaran ${playerIn.name} ⇄ ${playerOut.name}.`,
      cpSpent: fullCost,
      players: swapped.players,
      clubs: swapped.clubs,
    };
  }

  const rejectFee = Math.min(availableCP, TRANSFER_CP_COSTS.NEGOTIATION_REJECT_FEE);
  return {
    accepted: false,
    probability: evalResult.probability,
    message: `❌ Ditolak oleh ${targetClub.name}: "${evalResult.reasonHint}" (Biaya negosiasi ${rejectFee} CP).`,
    cpSpent: rejectFee,
    players,
    clubs,
  };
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

/**
 * Membangun ClubSetup untuk simulasi pertandingan menggunakan prepareSymmetricClubMatchSetup
 * agar seluruh 19 klub AI dan klub gamer diproses secara simetris tanpa bias.
 */
export function buildClubSetupForMatch(params: {
  club: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  canPlayThisWeek: Record<string, boolean>;
}): ClubSetup {
  const { club, players, coaches, formations, strategies, canPlayThisWeek } =
    params;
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

  const uniqueSquadIds = Array.from(
    new Set([...club.startingXI, ...club.bench])
  );
  const fullEligibleRoster = uniqueSquadIds
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p) && Boolean(canPlayThisWeek[p.id]));

  const rawXI = club.startingXI
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p) && Boolean(canPlayThisWeek[p.id]));
  const rawBench = club.bench
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p) && Boolean(canPlayThisWeek[p.id]));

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
  };

  return prepareSymmetricClubMatchSetup({
    club: baseSetup,
    fullRoster: fullEligibleRoster,
    allFormations: allFormationsList,
    allStrategies: allStrategiesList,
    isAiControlled: !club.isGamer,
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

  const allClubIds = Array.from(new Set([...club.startingXI, ...club.bench])).filter(
    (id) => Boolean(players[id])
  );
  const fullRoster = allClubIds.map((id) => players[id]);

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

  // Jika jumlah pemain bugar < 11, isi sisa slot XI dengan pemain tersisa agar tetap 11 slot valid
  const unavailableIds = allClubIds.filter((id) => !usedSet.has(id));
  while (xiIds.length < 11 && unavailableIds.length > 0) {
    const nextId = unavailableIds.shift()!;
    xiIds.push(nextId);
    usedSet.add(nextId);
  }

  const benchIds: string[] = [];
  for (const p of prepared.bench ?? []) {
    if (!usedSet.has(p.id)) {
      benchIds.push(p.id);
      usedSet.add(p.id);
    }
  }
  for (const id of allClubIds) {
    if (!usedSet.has(id)) {
      benchIds.push(id);
      usedSet.add(id);
    }
  }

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
    p.careerApps = (p.careerApps ?? 0) + 1;
    p.seasonMinutes = (p.seasonMinutes ?? 0) + statLine.minutesPlayed;
    if (!statLine.isStarter) {
      p.seasonSubsOn = (p.seasonSubsOn ?? 0) + 1;
    }
    p.seasonRatingSum = (p.seasonRatingSum ?? 0) + statLine.matchRating;
    if (statLine.yellowCard) {
      p.seasonYellowCards = (p.seasonYellowCards ?? 0) + 1;
    }

    p.seasonKeyDuelsWon += statLine.keyDuelsWon;
    p.seasonH2hDeltaSum += h2hMap.get(pid) ?? 0;

    const loss = result.playerStaminaLoss[pid] ?? 0;
    p.stamina = Math.min(100, Math.max(0, p.stamina - loss));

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
    const squadIds = [...club.startingXI, ...club.bench];
    for (const pid of squadIds) {
      const p = players[pid];
      if (!p || p.originClubId === 'academy' || processedIds.has(pid)) {
        continue;
      }
      processedIds.add(pid);

      // Tambah lama bergabung di klub (+1 pekan per pekan liga)
      p.weeksAtClub = (p.weeksAtClub ?? 0) + 1;

      if (!participatingPlayerIds.has(pid)) {
        if (p.injuryWeeks === 0) {
          const recovery = randomInt(20, 25);
          p.stamina = Math.min(100, p.stamina + recovery);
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

  for (const res of weekResults) {
    const home = clubs[res.homeClubId];
    const away = clubs[res.awayClubId];
    if (home && away) {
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
  };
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

    nextClubAllTime[row.clubId] = {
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
    const newCount = (ballonWinnerOld.careerAwards.ballonDor ?? 0) + 1;
    topBallonDor = mergeAllTimeLeaderboard(topBallonDor, [
      toEntry(
        ballonWinnerOld,
        newCount,
        ballonWinnerOld.careerGoals ?? ballonWinnerOld.seasonGoals
      ),
    ]);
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
    | 'HARD_TACKLE';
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
    const short = clubs[g.teamId]?.shortName ?? g.teamId;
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
      text: `[${short}] ${g.scorerName}${g.assistName ? ` (assist ${g.assistName})` : ''} — ${tag} (${g.scoreAfterGoal})`,
    });
  }

  for (const sub of result.substitutions ?? []) {
    const short = clubs[sub.teamId]?.shortName ?? sub.teamId;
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
      text: `[${short}] ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (${reasonLabel})`,
    });
  }

  for (const ev of result.events) {
    const short = clubs[ev.teamId]?.shortName ?? ev.teamId;
    if (ev.type === 'INJURY') {
      items.push({
        minute: ev.minute,
        category: 'INJURY',
        icon: '🚑',
        teamId: ev.teamId,
        text: `[${short}] ${ev.playerName} mengalami cedera (${ev.injuryWeeks ?? 1} pekan)`,
      });
    } else if (ev.type === 'RED_CARD') {
      items.push({
        minute: ev.minute,
        category: 'CARD',
        icon: '🟥',
        teamId: ev.teamId,
        text: `[${short}] Kartu merah langsung untuk ${ev.playerName}!`,
      });
    } else {
      items.push({
        minute: ev.minute,
        category: 'CARD',
        icon: '🟨',
        teamId: ev.teamId,
        text: `[${short}] Kartu kuning untuk ${ev.playerName}${ev.suspendedNextWeek ? ' (akumulasi skors 1 pekan)' : ''}`,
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
      text: `[${clubs[result.homeClubId]?.shortName ?? 'HOM'}] ${homeGk.playerName} menggagalkan peluang krusial (${homeGk.saves} penyelamatan)`,
    });
  }
  const awayGk = (result.awayPlayerStats ?? []).find((s) => s.assignedPos === 'GK');
  if (awayGk && awayGk.saves >= 4) {
    items.push({
      minute: 74,
      category: 'SAVE',
      icon: '🧤',
      teamId: result.awayClubId,
      text: `[${clubs[result.awayClubId]?.shortName ?? 'AWY'}] ${awayGk.playerName} tampil tangguh di bawah mistar (${awayGk.saves} penyelamatan)`,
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



