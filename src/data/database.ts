// src/data/database.ts

import {
  Player,
  Coach,
  Formation,
  Strategy,
  QuantumMatrix,
  PositionCode,
} from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';

import clubsPart1Raw from './clubsPart1.json';
import clubsPart2Raw from './clubsPart2.json';
import tacticsAndQuantumRaw from './tacticsAndQuantum.json';

export interface GameDatabase {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  quantumMatrix: QuantumMatrix;
}

function toArray(val: any): any[] {
  if (Array.isArray(val)) return [...val];
  if (val && typeof val === 'object') return Object.values(val);
  return [];
}

function normalizePlayer(raw: any, fallbackClubId: string): Player {
  const clubId = raw.currentClubId || raw.clubId || fallbackClubId;
  return {
    id: String(raw.id),
    name: String(raw.name),
    age: Number(raw.age ?? 24),
    nationality: String(raw.nationality ?? 'Unknown'),
    originClubId: String(raw.originClubId || clubId),
    currentClubId: String(clubId),
    primaryPos: (raw.primaryPos || raw.position || 'CM') as PositionCode,
    secondaryPos: (raw.secondaryPos ?? null) as PositionCode | null,
    baseOvr: Number(raw.baseOvr ?? raw.ovr ?? 75),
    form: Number(raw.form ?? 0),
    stamina: Number(raw.stamina ?? 100),
    yellowCards: Number(raw.yellowCards ?? 0),
    suspendedWeeks: Number(raw.suspendedWeeks ?? 0),
    injuryWeeks: Number(raw.injuryWeeks ?? 0),
    seasonApps: Number(raw.seasonApps ?? 0),
    seasonGoals: Number(raw.seasonGoals ?? 0),
    seasonAssists: Number(raw.seasonAssists ?? 0),
    seasonCleanSheets: Number(raw.seasonCleanSheets ?? 0),
    seasonConceded: Number(raw.seasonConceded ?? 0),
    seasonSaves: Number(raw.seasonSaves ?? 0),
    seasonKeyDuelsWon: Number(raw.seasonKeyDuelsWon ?? 0),
    seasonMotmCount: Number(raw.seasonMotmCount ?? 0),
    seasonRedCards: Number(raw.seasonRedCards ?? 0),
    seasonH2hDeltaSum: Number(raw.seasonH2hDeltaSum ?? 0),
    careerAwards: {
      goldenBoot: Number(raw.careerAwards?.goldenBoot ?? 0),
      goldenGlove: Number(raw.careerAwards?.goldenGlove ?? 0),
      ballonDor: Number(raw.careerAwards?.ballonDor ?? 0),
      playmaker: Number(raw.careerAwards?.playmaker ?? 0),
    },
  };
}

function normalizeCoach(raw: any): Coach {
  return {
    id: String(raw.id),
    name: String(raw.name),
    nationality: String(raw.nationality ?? 'Unknown'),
    age: Number(raw.age ?? 48),
    rating: Number(raw.rating ?? 80),
    preferredFormations: Array.isArray(raw.preferredFormations)
      ? raw.preferredFormations.map(String)
      : ['4-3-3-attack'],
    preferredTactic: String(
      raw.preferredTactic ?? raw.preferredStrategy ?? 'gegenpressing'
    ),
  };
}

function extractPartData(part: any): {
  clubs: any[];
  coaches: any[];
  players: any[];
} {
  const clubs: any[] = [];
  const coaches: any[] = toArray(part?.coaches);
  const players: any[] = toArray(part?.players);

  const rawClubList = Array.isArray(part) ? part : toArray(part?.clubs);

  for (const c of rawClubList) {
    clubs.push(c);
    if (c.coach && typeof c.coach === 'object') {
      coaches.push(c.coach);
    }
    if (c.players) {
      for (const p of toArray(c.players)) {
        players.push({ ...p, currentClubId: p.currentClubId || p.clubId || c.id });
      }
    }
  }

  return { clubs, coaches, players };
}

export function createInitialGameDatabase(): GameDatabase {
  const formations: Record<string, Formation> = {};
  for (const f of toArray((tacticsAndQuantumRaw as any).formations)) {
    formations[f.id] = f as Formation;
  }

  const strategies: Record<string, Strategy> = {};
  for (const s of toArray((tacticsAndQuantumRaw as any).strategies)) {
    strategies[s.id] = s as Strategy;
  }

  const quantumMatrix = (tacticsAndQuantumRaw as any)
    .quantumMatrix as QuantumMatrix;

  const p1 = extractPartData(clubsPart1Raw);
  const p2 = extractPartData(clubsPart2Raw);

  const coaches: Record<string, Coach> = {};
  for (const rawCoach of [...p1.coaches, ...p2.coaches]) {
    const normalized = normalizeCoach(rawCoach);
    coaches[normalized.id] = normalized;
  }

  const players: Record<string, Player> = {};
  for (const rawPlayer of [...p1.players, ...p2.players]) {
    const normalized = normalizePlayer(
      rawPlayer,
      rawPlayer.currentClubId || rawPlayer.clubId || ''
    );
    players[normalized.id] = normalized;
  }

  const clubs: Record<string, ClubState> = {};
  for (const rawClub of [...p1.clubs, ...p2.clubs]) {
    const clubId = String(rawClub.id);
    let clubPlayers = Object.values(players).filter(
      (p) => p.currentClubId === clubId
    );

    if (clubPlayers.length === 0 && Array.isArray(rawClub.playerIds)) {
      clubPlayers = rawClub.playerIds
        .map((id: string) => players[String(id)])
        .filter(Boolean);
    }

    const gk =
      clubPlayers.find((p) => p.primaryPos === 'GK') ?? clubPlayers[0];
    const outfield = clubPlayers
      .filter((p) => p.id !== gk?.id)
      .sort((a, b) => b.baseOvr - a.baseOvr);

    // 11 Starting XI + 12 Cadangan = 23 Pemain
    const startingXI = gk
      ? [gk.id, ...outfield.slice(0, 10).map((p) => p.id)]
      : outfield.slice(0, 11).map((p) => p.id);
    const bench = outfield.slice(10, 22).map((p) => p.id);

    const coachId = String(
      rawClub.coachId ||
        rawClub.defaultCoachId ||
        rawClub.coach?.id ||
        Object.keys(coaches)[0] ||
        ''
    );
    const rawFormationId = String(
      rawClub.defaultFormationId || rawClub.formationId || '4-3-3-attack'
    );
    const rawTacticId = String(
      rawClub.defaultTacticId || rawClub.tacticId || 'gegenpressing'
    );

    clubs[clubId] = {
      id: clubId,
      name: String(rawClub.name),
      shortName: String(
        rawClub.shortName || rawClub.name.slice(0, 3).toUpperCase()
      ),
      league: String(rawClub.league || 'Quantum Premier League'),
      isGamer: false,
      coachId,
      formationId: formations[rawFormationId] ? rawFormationId : '4-3-3-attack',
      tacticId: strategies[rawTacticId] ? rawTacticId : 'gegenpressing',
      consecutiveStrategyWeeks: 0,
      lastStrategyId: strategies[rawTacticId] ? rawTacticId : 'gegenpressing',
      startingXI,
      bench,
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    };
  }

  return {
    clubs,
    players,
    coaches,
    formations,
    strategies,
    quantumMatrix,
  };
}
