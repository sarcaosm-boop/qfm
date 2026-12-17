// src/engine/seasonEngine.ts

import {
  Player,
  Coach,
  PositionCode,
  boltzmannSampleN,
} from './quantumEngine';

export interface ClubSeasonStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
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
  consecutiveStrategyWeeks?: number;
  lastStrategyId?: string;
  startingXI: string[]; // 11 ID pemain
  bench: string[]; // 12 ID pemain (Total 23 pemain)
  stats: ClubSeasonStats;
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
}

export interface AwardWinnerSummary {
  awardType: 'GOLDEN_BOOT' | 'PLAYMAKER' | 'GOLDEN_GLOVE' | 'BALLON_DOR';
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

export interface SeasonAwardsResult {
  goldenBoot: AwardWinnerSummary;
  playmaker: AwardWinnerSummary;
  goldenGlove: AwardWinnerSummary;
  ballonDor: AwardWinnerSummary;
  ballonDorTop5: Array<{
    playerId: string;
    playerName: string;
    clubName: string;
    primaryPos: PositionCode;
    statLine: string;
    indexScore: number;
  }>;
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
  clubs: Record<string, ClubState>
): LeagueStandingRow[] {
  const rows: LeagueStandingRow[] = Object.values(clubs).map((c) => ({
    rank: 0,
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
  }));

  rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubName.localeCompare(b.clubName);
  });

  rows.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  return rows;
}

export function calculateSeasonAwards(
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  standings: LeagueStandingRow[]
): SeasonAwardsResult {
  const rankMap = new Map<string, number>();
  standings.forEach((row) => rankMap.set(row.clubId, row.rank));

  const activePlayers = Object.values(players).filter(
    (p) => p.originClubId !== 'academy'
  );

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

  const scoredCandidates = activePlayers
    .filter((p) => p.seasonApps >= 10)
    .map((p) => {
      const rank = rankMap.get(p.currentClubId) ?? 20;
      const clubPts = getClubRankPoints(rank);
      const isDefOrCdm = ['CB', 'LB', 'RB', 'CDM'].includes(p.primaryPos);

      const attackPts = p.seasonGoals * 2.8 + (p.seasonAssists ?? 0) * 2.2;
      const gkPts =
        p.primaryPos === 'GK'
          ? p.seasonCleanSheets * 3.0 + (p.seasonSaves ?? 0) * 0.22
          : 0;
      const duelControlPts =
        (p.seasonKeyDuelsWon ?? 0) * (isDefOrCdm ? 1.45 : 0.85) +
        (p.seasonApps > 0 ? (p.seasonH2hDeltaSum / p.seasonApps) * 10 : 0);
      const motmPts = (p.seasonMotmCount ?? 0) * 3.2;
      const disciplinePenalty = (p.seasonRedCards ?? 0) * 3.5 + p.yellowCards * 0.3;
      const indivBonus =
        p.id === bootWinner.id ||
        p.id === gloveWinner.id ||
        p.id === playmakerWinner.id
          ? 8
          : 0;

      const indexScore =
        attackPts +
        gkPts +
        duelControlPts +
        motmPts +
        clubPts +
        indivBonus -
        disciplinePenalty;

      const statLine =
        p.primaryPos === 'GK'
          ? `${p.seasonCleanSheets} CS • ${p.seasonSaves ?? 0} Save • ${p.seasonMotmCount ?? 0} MOTM`
          : isDefOrCdm
          ? `${p.seasonKeyDuelsWon ?? 0} Duel Kunci • ${p.seasonGoals}G ${p.seasonAssists ?? 0}A • ${p.seasonMotmCount ?? 0} MOTM`
          : `${p.seasonGoals} Gol • ${p.seasonAssists ?? 0} Assist • ${p.seasonMotmCount ?? 0} MOTM`;

      return {
        player: p,
        statLine,
        indexScore: Number(Math.max(0, indexScore).toFixed(1)),
      };
    })
    .sort((a, b) => b.indexScore - a.indexScore);

  const ballonDorWinner = scoredCandidates[0]?.player ?? bootWinner;
  const ballonDorTopScore = scoredCandidates[0]?.indexScore ?? 0;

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
    form: 0,
    stamina: 100,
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
    careerAwards: { goldenBoot: 0, goldenGlove: 0, ballonDor: 0, playmaker: 0 },
  };
}

export function prepareOffseasonTransition(
  currentSeason: number,
  players: Record<string, Player>,
  clubs: Record<string, ClubState>,
  coaches: Record<string, Coach>
): OffseasonPreparationState {
  const standings = computeLeagueStandings(clubs);
  const championClubId = standings[0]?.clubId ?? '';
  const awards = calculateSeasonAwards(players, clubs, standings);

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
      startingXI: [...club.startingXI],
      bench: [...club.bench],
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    };
  }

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
        form: 0,
        stamina: 100,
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
  };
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
  };
  nextPlayers[gamerOutPlayerId] = {
    ...playerOut,
    currentClubId: targetClubId,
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
