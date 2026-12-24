// src/data/database.ts

import {
  Player,
  Coach,
  Formation,
  Strategy,
  QuantumMatrix,
  PositionCode,
  getClubPhilosophyProfile,
  getClubSupporterProfile,
} from '../engine/quantumEngine';
import { ClubState, pickDefaultClubCaptains } from '../engine/seasonEngine';
import { ensureClubAtmosphereState } from '../engine/narrativeAdapter';
import {
  enrichCoachBaselineFields,
  enrichPlayerBaselineFields,
  initializeLeagueRosterContracts,
  resolveClubIdentityProfile,
} from '../engine/cbaCapAndDraftEngine';
import { deriveInitialPresidentTraits } from '../engine/dynamicTraitsAndSalaryEngine';
import { ensureFreeAgentCoachesSeeded } from './freeAgentCoaches25';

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

interface TransfermarktDisciplineProfile {
  aggression: number; // 1 - 99
  tmYellowCards: number;
  tmRedCards: number;
  tmMatchesPlayed: number;
}

const TRANSFERMARKT_DISCIPLINE_PROFILES: Record<string, TransfermarktDisciplineProfile> = {
  // Bek & gelandang bertahan agresif (82 - 94)
  'cristian romero': { aggression: 93, tmYellowCards: 11, tmRedCards: 1, tmMatchesPlayed: 33 },
  'antonio rudiger': { aggression: 90, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 36 },
  'dani carvajal': { aggression: 88, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 35 },
  'ronald araujo': { aggression: 89, tmYellowCards: 8, tmRedCards: 2, tmMatchesPlayed: 32 },
  'gavi': { aggression: 92, tmYellowCards: 12, tmRedCards: 1, tmMatchesPlayed: 34 },
  'casemiro': { aggression: 90, tmYellowCards: 11, tmRedCards: 2, tmMatchesPlayed: 32 },
  'granit xhaka': { aggression: 86, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 35 },
  'lisandro martinez': { aggression: 91, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 31 },
  'manuel ugarte': { aggression: 89, tmYellowCards: 11, tmRedCards: 1, tmMatchesPlayed: 33 },
  'nicolas otamendi': { aggression: 88, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 34 },
  'gianluca mancini': { aggression: 92, tmYellowCards: 12, tmRedCards: 1, tmMatchesPlayed: 35 },
  'leandro paredes': { aggression: 89, tmYellowCards: 11, tmRedCards: 1, tmMatchesPlayed: 33 },
  'denzel dumfries': { aggression: 84, tmYellowCards: 8, tmRedCards: 1, tmMatchesPlayed: 34 },
  'theo hernandez': { aggression: 85, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 35 },
  'moises caicedo': { aggression: 87, tmYellowCards: 11, tmRedCards: 0, tmMatchesPlayed: 36 },
  'enzo fernandez': { aggression: 83, tmYellowCards: 9, tmRedCards: 0, tmMatchesPlayed: 35 },
  'emre can': { aggression: 86, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 32 },
  'ramy bensebaini': { aggression: 84, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 30 },
  'gabriel magalhaes': { aggression: 84, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 36 },
  'rodrigo de paul': { aggression: 87, tmYellowCards: 10, tmRedCards: 0, tmMatchesPlayed: 35 },
  'jose maria gimenez': { aggression: 88, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 30 },
  'nahuel molina': { aggression: 82, tmYellowCards: 8, tmRedCards: 1, tmMatchesPlayed: 33 },
  'federico gatti': { aggression: 88, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 32 },
  'strahinja pavlovic': { aggression: 87, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 31 },
  'joao palhinha': { aggression: 91, tmYellowCards: 13, tmRedCards: 0, tmMatchesPlayed: 34 },
  'robert andrich': { aggression: 87, tmYellowCards: 10, tmRedCards: 1, tmMatchesPlayed: 32 },
  'marc cucurella': { aggression: 84, tmYellowCards: 10, tmRedCards: 0, tmMatchesPlayed: 34 },
  'bryan cristante': { aggression: 83, tmYellowCards: 9, tmRedCards: 0, tmMatchesPlayed: 35 },
  'wataru endo': { aggression: 82, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 33 },
  'nicolas jackson': { aggression: 82, tmYellowCards: 10, tmRedCards: 0, tmMatchesPlayed: 35 },
  'vinicius junior': { aggression: 82, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 36 },
  'aurelien tchouameni': { aggression: 80, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 35 },
  'eduardo camavinga': { aggression: 81, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 34 },
  'rodri': { aggression: 80, tmYellowCards: 8, tmRedCards: 1, tmMatchesPlayed: 36 },
  'dayot upamecano': { aggression: 83, tmYellowCards: 7, tmRedCards: 1, tmMatchesPlayed: 33 },
  'konrad laimer': { aggression: 83, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 34 },
  'piero hincapie': { aggression: 84, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 33 },
  'julian ryerson': { aggression: 82, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 33 },
  'ibrahima konate': { aggression: 81, tmYellowCards: 7, tmRedCards: 1, tmMatchesPlayed: 32 },
  'lautaro martinez': { aggression: 79, tmYellowCards: 7, tmRedCards: 0, tmMatchesPlayed: 36 },
  'nicolo barella': { aggression: 79, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 35 },
  'hakan calhanoglu': { aggression: 76, tmYellowCards: 7, tmRedCards: 0, tmMatchesPlayed: 35 },
  'jude bellingham': { aggression: 78, tmYellowCards: 8, tmRedCards: 1, tmMatchesPlayed: 35 },
  'bruno fernandes': { aggression: 78, tmYellowCards: 9, tmRedCards: 1, tmMatchesPlayed: 36 },
  'ruben dias': { aggression: 77, tmYellowCards: 6, tmRedCards: 0, tmMatchesPlayed: 35 },
  'achraf hakimi': { aggression: 76, tmYellowCards: 7, tmRedCards: 1, tmMatchesPlayed: 34 },
  'nuno mendes': { aggression: 74, tmYellowCards: 6, tmRedCards: 0, tmMatchesPlayed: 32 },
  'alexis mac allister': { aggression: 76, tmYellowCards: 8, tmRedCards: 0, tmMatchesPlayed: 35 },
  'declan rice': { aggression: 75, tmYellowCards: 6, tmRedCards: 1, tmMatchesPlayed: 36 },
  'ben white': { aggression: 75, tmYellowCards: 7, tmRedCards: 0, tmMatchesPlayed: 34 },
  'joshua kimmich': { aggression: 74, tmYellowCards: 6, tmRedCards: 0, tmMatchesPlayed: 35 },
  'dusan vlahovic': { aggression: 76, tmYellowCards: 7, tmRedCards: 0, tmMatchesPlayed: 34 },

  // Pemain disiplin & sangat bersih di lapangan (40 - 54)
  'bukayo saka': { aggression: 46, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 36 },
  'jamal musiala': { aggression: 42, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 34 },
  'pedri': { aggression: 44, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 34 },
  'toni kroos': { aggression: 45, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'martin odegaard': { aggression: 47, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'phil foden': { aggression: 43, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 35 },
  'bernardo silva': { aggression: 49, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 36 },
  'florian wirtz': { aggression: 45, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'lamine yamal': { aggression: 40, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 35 },
  'mohamed salah': { aggression: 43, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 36 },
  'harry kane': { aggression: 48, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 36 },
  'cole palmer': { aggression: 47, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 35 },
  'jadon sancho': { aggression: 42, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 32 },
  'ousmane dembele': { aggression: 46, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 34 },
  'vitinha': { aggression: 51, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 35 },
  'frenkie de jong': { aggression: 50, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 32 },
  'julian brandt': { aggression: 44, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 34 },
  'paulo dybala': { aggression: 45, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 32 },
  'mats hummels': { aggression: 52, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 31 },
  'virgil van dijk': { aggression: 54, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 36 },
  'william saliba': { aggression: 53, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 36 },
  'pau cubarsi': { aggression: 50, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 34 },
  'alessandro bastoni': { aggression: 54, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 35 },
  'ilkay gundogan': { aggression: 46, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 34 },
  'arda guler': { aggression: 42, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 28 },
  'rodrygo': { aggression: 45, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 35 },
  'kylian mbappe': { aggression: 50, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 35 },
  'erling haaland': { aggression: 53, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'christian eriksen': { aggression: 41, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 31 },
  'christian pulisic': { aggression: 46, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'rafael leao': { aggression: 48, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 34 },
  'tijjani reijnders': { aggression: 49, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'antoine griezmann': { aggression: 48, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'julian alvarez': { aggression: 51, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 35 },
  'robert lewandowski': { aggression: 52, tmYellowCards: 4, tmRedCards: 0, tmMatchesPlayed: 35 },
  'kevin de bruyne': { aggression: 48, tmYellowCards: 3, tmRedCards: 0, tmMatchesPlayed: 32 },
  'thibaut courtois': { aggression: 34, tmYellowCards: 1, tmRedCards: 0, tmMatchesPlayed: 34 },
  'alisson becker': { aggression: 35, tmYellowCards: 1, tmRedCards: 0, tmMatchesPlayed: 34 },
  'manuel neuer': { aggression: 38, tmYellowCards: 1, tmRedCards: 0, tmMatchesPlayed: 33 },
  'yann sommer': { aggression: 34, tmYellowCards: 1, tmRedCards: 0, tmMatchesPlayed: 35 },
  'jan oblak': { aggression: 35, tmYellowCards: 1, tmRedCards: 0, tmMatchesPlayed: 36 },
  'gianluigi donnarumma': { aggression: 41, tmYellowCards: 2, tmRedCards: 0, tmMatchesPlayed: 35 },
};

function resolveTransfermarktDiscipline(
  name: string,
  primaryPos: PositionCode,
  age: number
): TransfermarktDisciplineProfile {
  const key = name.trim().toLowerCase();
  const explicit = TRANSFERMARKT_DISCIPLINE_PROFILES[key];
  if (explicit) return explicit;

  // Deterministic hash agar tiap pemain punya profil disiplin unik namun realistis sesuai posisi
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }

  const posDefault: Record<PositionCode, { minAg: number; maxAg: number; maxY: number }> = {
    GK: { minAg: 30, maxAg: 44, maxY: 2 },
    CB: { minAg: 62, maxAg: 80, maxY: 7 },
    LB: { minAg: 58, maxAg: 76, maxY: 7 },
    RB: { minAg: 58, maxAg: 76, maxY: 7 },
    CDM: { minAg: 64, maxAg: 82, maxY: 8 },
    CM: { minAg: 52, maxAg: 72, maxY: 6 },
    CAM: { minAg: 42, maxAg: 60, maxY: 4 },
    LW: { minAg: 42, maxAg: 62, maxY: 4 },
    RW: { minAg: 42, maxAg: 62, maxY: 4 },
    CF: { minAg: 45, maxAg: 64, maxY: 4 },
    ST: { minAg: 46, maxAg: 68, maxY: 5 },
  };

  const cfg = posDefault[primaryPos] ?? { minAg: 48, maxAg: 68, maxY: 5 };
  const span = cfg.maxAg - cfg.minAg + 1;
  const aggression = cfg.minAg + (hash % span);
  const tmMatchesPlayed = 28 + (hash % 9);
  const normRatio = (aggression - 30) / 65;
  const tmYellowCards = Math.max(
    1,
    Math.round(normRatio * cfg.maxY + (age >= 28 ? 1 : 0))
  );
  const tmRedCards = aggression >= 78 && hash % 5 === 0 ? 1 : 0;

  return {
    aggression,
    tmYellowCards,
    tmRedCards,
    tmMatchesPlayed,
  };
}

function normalizePlayer(
  raw: any,
  fallbackClubId: string,
  usedShirtNumbers?: Set<number>
): Player {
  const clubId = raw.currentClubId || raw.clubId || fallbackClubId;
  const name = String(raw.name);
  const age = Number(raw.age ?? 24);
  const primaryPos = (raw.primaryPos || raw.position || 'CM') as PositionCode;
  const tm = resolveTransfermarktDiscipline(name, primaryPos, age);

  const basePlayer: Player = {
    id: String(raw.id),
    name,
    age,
    nationality: String(raw.nationality ?? 'Unknown'),
    originClubId: String(raw.originClubId || clubId),
    currentClubId: String(clubId),
    clubId: String(clubId) === 'free_agent' ? null : String(raw.clubId || clubId),
    squadTier:
      raw.squadTier ??
      (String(clubId) === 'free_agent'
        ? 'FREE_AGENT'
        : String(raw.originClubId || '') === 'academy'
          ? 'YOUTH'
          : (raw.contract?.tier as 'MAIN' | 'RESERVE' | 'YOUTH' | undefined) ?? 'MAIN'),
    matchSharpness: Number(raw.matchSharpness ?? 82),
    justRecoveredFromInjury: Boolean(raw.justRecoveredFromInjury ?? false),
    primaryPos,
    primaryPosition: (raw.primaryPosition || primaryPos) as PositionCode,
    secondaryPos: (raw.secondaryPos ?? null) as PositionCode | null,
    secondaryPositions: Array.isArray(raw.secondaryPositions)
      ? raw.secondaryPositions.map(String)
      : raw.secondaryPos
        ? [String(raw.secondaryPos) as PositionCode]
        : [],
    shirtNumber:
      typeof raw.shirtNumber === 'number' ? Number(raw.shirtNumber) : undefined,
    baseOvr: Number(raw.baseOvr ?? raw.ovr ?? 75),
    overall:
      typeof raw.overall === 'number'
        ? Number(raw.overall)
        : Number(raw.baseOvr ?? raw.ovr ?? 75),
    potential:
      typeof raw.potential === 'number' ? Number(raw.potential) : undefined,
    pace: typeof raw.pace === 'number' ? Number(raw.pace) : undefined,
    shooting:
      typeof raw.shooting === 'number' ? Number(raw.shooting) : undefined,
    passing: typeof raw.passing === 'number' ? Number(raw.passing) : undefined,
    dribbling:
      typeof raw.dribbling === 'number' ? Number(raw.dribbling) : undefined,
    defending:
      typeof raw.defending === 'number' ? Number(raw.defending) : undefined,
    physical:
      typeof raw.physical === 'number' ? Number(raw.physical) : undefined,
    vision: typeof raw.vision === 'number' ? Number(raw.vision) : undefined,
    heading: typeof raw.heading === 'number' ? Number(raw.heading) : undefined,
    goalkeeping:
      typeof raw.goalkeeping === 'number' ? Number(raw.goalkeeping) : undefined,
    ovrProgress: Number(raw.ovrProgress ?? 0),
    form: Number(raw.form ?? 0),
    morale: Number(raw.morale ?? 68),
    weeksAtClub: Number(raw.weeksAtClub ?? 38),
    stamina: Number(raw.stamina ?? 100),
    aggression: Number(raw.aggression ?? tm.aggression),
    tmYellowCards: Number(raw.tmYellowCards ?? tm.tmYellowCards),
    tmRedCards: Number(raw.tmRedCards ?? tm.tmRedCards),
    tmMatchesPlayed: Number(raw.tmMatchesPlayed ?? tm.tmMatchesPlayed),
    yellowCards: Number(raw.yellowCards ?? 0),
    yellowCardsAccumulated: Number(
      raw.yellowCardsAccumulated ?? raw.yellowCards ?? 0
    ),
    suspendedWeeks: Number(raw.suspendedWeeks ?? 0),
    suspendedMatchesRemaining: Number(
      raw.suspendedMatchesRemaining ?? raw.suspendedWeeks ?? 0
    ),
    injuryWeeks: Number(raw.injuryWeeks ?? 0),
    injuredMatchesRemaining: Number(
      raw.injuredMatchesRemaining ?? raw.injuryWeeks ?? 0
    ),
    injuryMatchesRemaining: Number(
      raw.injuryMatchesRemaining ??
        raw.injuredMatchesRemaining ??
        raw.injuryWeeks ??
        0
    ),
    contract: raw.contract ? { ...raw.contract } : undefined,
    traits: Array.isArray(raw.traits) ? raw.traits.map((t: any) => ({ ...t })) : undefined,
    seasonApps: Number(raw.seasonApps ?? 0),
    seasonAppearances: Number(raw.seasonAppearances ?? raw.seasonApps ?? 0),
    seasonMinutes: Number(raw.seasonMinutes ?? 0),
    seasonSubsOn: Number(raw.seasonSubsOn ?? 0),
    seasonGoals: Number(raw.seasonGoals ?? 0),
    seasonAssists: Number(raw.seasonAssists ?? 0),
    seasonCleanSheets: Number(raw.seasonCleanSheets ?? 0),
    seasonConceded: Number(raw.seasonConceded ?? 0),
    seasonSaves: Number(raw.seasonSaves ?? 0),
    seasonInterceptions: Number(raw.seasonInterceptions ?? 0),
    seasonClearances: Number(raw.seasonClearances ?? 0),
    seasonShotsBlocked: Number(raw.seasonShotsBlocked ?? 0),
    seasonKeyDuelsWon: Number(raw.seasonKeyDuelsWon ?? 0),
    seasonMotmCount: Number(raw.seasonMotmCount ?? 0),
    seasonYellowCards: Number(raw.seasonYellowCards ?? 0),
    seasonRedCards: Number(raw.seasonRedCards ?? 0),
    seasonBlunders: Number(raw.seasonBlunders ?? 0),
    seasonH2hDeltaSum: Number(raw.seasonH2hDeltaSum ?? 0),
    seasonRatingSum: Number(raw.seasonRatingSum ?? 0),
    seasonAvgRating: Number(raw.seasonAvgRating ?? 6.5),
    seasonOvrDelta: Number(raw.seasonOvrDelta ?? 0),
    careerApps: Number(raw.careerApps ?? 0),
    careerGoals: Number(raw.careerGoals ?? 0),
    careerAssists: Number(raw.careerAssists ?? 0),
    careerCleanSheets: Number(raw.careerCleanSheets ?? 0),
    careerMotm: Number(raw.careerMotm ?? 0),
    careerAwards: {
      goldenBoot: Number(raw.careerAwards?.goldenBoot ?? 0),
      goldenGlove: Number(raw.careerAwards?.goldenGlove ?? 0),
      ballonDor: Number(raw.careerAwards?.ballonDor ?? 0),
      playmaker: Number(raw.careerAwards?.playmaker ?? 0),
      defenderOfSeason: Number(
        raw.careerAwards?.defenderOfSeason ?? raw.careerAwards?.defenderOfYear ?? 0
      ),
      midfielderOfSeason: Number(
        raw.careerAwards?.midfielderOfSeason ?? raw.careerAwards?.midfielderOfYear ?? 0
      ),
      youngPlayerOfSeason: Number(
        raw.careerAwards?.youngPlayerOfSeason ?? raw.careerAwards?.youngPlayer ?? 0
      ),
      teamOfTheSeason: Number(raw.careerAwards?.teamOfTheSeason ?? 0),
    },
  };

  return enrichPlayerBaselineFields(basePlayer, usedShirtNumbers) as Player;
}

function normalizeCoach(raw: any): Coach {
  const baseCoach: Coach = {
    id: String(raw.id),
    name: String(raw.name),
    nationality: String(raw.nationality ?? 'Unknown'),
    age: Number(raw.age ?? 48),
    rating: Number(raw.rating ?? 80),
    tacticalRating:
      raw.tacticalRating !== undefined ? Number(raw.tacticalRating) : undefined,
    playerDevelopment:
      raw.playerDevelopment !== undefined
        ? Number(raw.playerDevelopment)
        : undefined,
    preferredPhilosophy:
      typeof raw.preferredPhilosophy === 'string'
        ? raw.preferredPhilosophy
        : undefined,
    preferredFormations: Array.isArray(raw.preferredFormations)
      ? raw.preferredFormations.map(String)
      : ['4-3-3-attack'],
    preferredTactic: String(
      raw.preferredTactic ?? raw.preferredStrategy ?? 'gegenpressing'
    ),
    aggressionRating:
      raw.aggressionRating !== undefined ? Number(raw.aggressionRating) : undefined,
    formationMastery:
      raw.formationMastery && typeof raw.formationMastery === 'object'
        ? { ...raw.formationMastery }
        : undefined,
    tacticMastery:
      raw.tacticMastery && typeof raw.tacticMastery === 'object'
        ? { ...raw.tacticMastery }
        : undefined,
    formationUsageCount:
      raw.formationUsageCount && typeof raw.formationUsageCount === 'object'
        ? { ...raw.formationUsageCount }
        : undefined,
    tacticUsageCount:
      raw.tacticUsageCount && typeof raw.tacticUsageCount === 'object'
        ? { ...raw.tacticUsageCount }
        : undefined,
    traits: Array.isArray(raw.traits) ? raw.traits.map((t: any) => ({ ...t })) : undefined,
  };
  return enrichCoachBaselineFields(baseCoach);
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

  const usedNumbersByClub: Record<string, Set<number>> = {};
  const players: Record<string, Player> = {};
  for (const rawPlayer of [...p1.players, ...p2.players]) {
    const fallbackClub = String(
      rawPlayer.currentClubId || rawPlayer.clubId || 'unassigned'
    );
    if (!usedNumbersByClub[fallbackClub]) {
      usedNumbersByClub[fallbackClub] = new Set<number>();
    }
    const normalized = normalizePlayer(
      rawPlayer,
      fallbackClub,
      usedNumbersByClub[fallbackClub]
    );
    players[normalized.id] = normalized;
  }

  const clubs: Record<string, ClubState> = {};
  for (const rawClub of [...p1.clubs, ...p2.clubs]) {
    const clubId = String(rawClub.id);
    const clubName = String(rawClub.name);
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
      .sort((a, b) => (b.overall ?? b.baseOvr) - (a.overall ?? a.baseOvr));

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

    const captains = pickDefaultClubCaptains(
      [...startingXI, ...bench],
      players
    );

    const identity = resolveClubIdentityProfile(clubId, clubName);
    const philosophy = getClubPhilosophyProfile(clubId, clubName);
    const preferredFormations =
      Array.isArray(philosophy.preferredFormations) &&
      philosophy.preferredFormations.length > 0
        ? philosophy.preferredFormations.slice(0, 3)
        : identity.preferredFormations;

    clubs[clubId] = {
      id: clubId,
      name: clubName,
      shortName: String(
        rawClub.shortName || rawClub.name.slice(0, 3).toUpperCase()
      ),
      league: String(rawClub.league || 'Euro Premier League'),
      isGamer: false,
      coachId,
      formationId: formations[rawFormationId] ? rawFormationId : '4-3-3-attack',
      tacticId: strategies[rawTacticId] ? rawTacticId : 'gegenpressing',
      consecutiveStrategyWeeks: 0,
      lastStrategyId: strategies[rawTacticId] ? rawTacticId : 'gegenpressing',
      tacticExposureScore: {},
      reserveIds: [],
      captainId: captains.captainId,
      viceCaptainId: captains.viceCaptainId,
      startingXI,
      bench,
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
      trophyCabinet: [],
      presidentName: identity.presidentName,
      stadiumName: identity.stadiumName,
      stadiumCapacity: identity.stadiumCapacity,
      preferredFormations,
      clubDNA: philosophy,
      supporterFanaticism: getClubSupporterProfile(clubId, clubName).fanaticismIndex,
      atmosphere: ensureClubAtmosphereState(undefined),
    };
  }

  // Distribusikan peringkat kekuatan awal, marketTier, kontrak CBA seluruh 20 klub, dan kas awal proporsional
  const initializedLeague = initializeLeagueRosterContracts({
    clubs,
    players,
    seasonYear: 1,
  });

  // Lengkapi sifat dinamis awal Presiden Klub setelah marketTier terhitung
  const clubsWithTraits: Record<string, ClubState> = {};
  for (const [cid, c] of Object.entries(initializedLeague.clubs)) {
    const presName = c.presidentName ?? 'Presiden Klub';
    clubsWithTraits[cid] = {
      ...c,
      presidentTraits:
        Array.isArray(c.presidentTraits) && c.presidentTraits.length > 0
          ? c.presidentTraits
          : deriveInitialPresidentTraits({
              clubId: c.id,
              presidentName: presName,
              marketTier: c.marketTier ?? 'MID_TABLE',
              fanaticism: c.supporterFanaticism ?? 75,
            }),
    };
  }

  return {
    clubs: clubsWithTraits,
    players: initializedLeague.players,
    coaches: ensureFreeAgentCoachesSeeded(coaches, clubsWithTraits),
    formations,
    strategies,
    quantumMatrix,
  };
}
