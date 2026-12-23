// ============================================================================
// TAHAP 1: NATIONAL TEAM CHEMISTRY, DEEP MATCH STATS, 25+25 UNIFIED SQUADS,
// PROPORTIONAL RESERVE EVOLUTION & PLAYTIME-WEIGHTED RETIREMENT ENGINE
// File: src/engine/squadAndStatsCoreEngine.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';
import { getMasterTraitById } from '../data/masterTraits100Catalog';

export const SQUAD_QUOTA_RULES = {
  MAIN: {
    min: 18,
    idealMin: 22,
    idealMax: 25,
    max: 25,
    minGk: 2,
    aiRepairMin: 20,
  },
  RESERVE: {
    min: 10,
    idealMin: 14,
    idealMax: 18,
    max: 20,
  },
  YOUTH: {
    min: 8,
    idealMin: 12,
    idealMax: 16,
    max: 18,
  },
} as const;

export const UNIFIED_SQUAD_CAP = {
  FIRST_TEAM_MAX: SQUAD_QUOTA_RULES.MAIN.max,
  FIRST_TEAM_MIN: SQUAD_QUOTA_RULES.MAIN.min,
  RESERVE_TEAM_MAX: SQUAD_QUOTA_RULES.RESERVE.max,
  RESERVE_TEAM_MIN: SQUAD_QUOTA_RULES.RESERVE.min,
  YOUTH_TEAM_MAX: SQUAD_QUOTA_RULES.YOUTH.max,
  YOUTH_TEAM_MIN: SQUAD_QUOTA_RULES.YOUTH.min,
} as const;

export function partitionReserveAndYouthRoster(
  list: DynastyPlayerEntity[]
): {
  reserve: DynastyPlayerEntity[];
  youth: DynastyPlayerEntity[];
} {
  const reserve: DynastyPlayerEntity[] = [];
  const youth: DynastyPlayerEntity[] = [];
  for (const p of list) {
    const tier = p.squadTier ?? p.contract?.tier;
    if (tier === 'YOUTH' || p.contract?.isTwoWay) {
      youth.push(p);
    } else {
      reserve.push(p);
    }
  }
  return { reserve, youth };
}

export interface PlayerMatchTechnicalStats {
  playerId: string;
  playerName: string;
  position: TacticalPosition;
  minutesPlayed: number;
  passesCompleted: number;
  passesAttempted: number;
  dribblesCompleted: number;
  dribblesAttempted: number;
  tacklesAndInterceptions: number;
  shotsOnTarget: number;
  goals: number;
  assists: number;
  saves: number;
  matchRating: number; // 5.0 - 10.0
  highlightCommentary?: string;
}

export interface PlayerSeasonTechnicalTotals {
  appearances: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  passesCompleted: number;
  passesAttempted: number;
  dribblesCompleted: number;
  dribblesAttempted: number;
  tacklesAndInterceptions: number;
  saves: number;
  cleanSheets: number;
  averageRating: number;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * 1. CHEMISTRY KHUSUS SATU TIMNAS (MENIADAKAN BONUS KESAMAAN KLUB ASAL)
 */
export function computeNationalTeamChemistry(
  startingEleven: DynastyPlayerEntity[]
): {
  chemistryBonusMultiplier: number; // 1.00 s/d 1.045
  dominantNationalities: Array<{ nation: string; count: number }>;
  summaryLabel: string;
} {
  const counts = new Map<string, number>();

  for (const p of startingEleven) {
    const nation = (p.nationality || 'Internasional').trim();
    if (!nation) continue;
    counts.set(nation, (counts.get(nation) ?? 0) + 1);
  }

  let totalBonus = 0;
  const groups: Array<{ nation: string; count: number }> = [];

  counts.forEach((count, nation) => {
    if (count >= 2) {
      groups.push({ nation, count });
      if (count >= 6) totalBonus += 0.035;
      else if (count >= 4) totalBonus += 0.02;
      else totalBonus += 0.01;
    }
  });

  groups.sort((a, b) => b.count - a.count);
  const cappedBonus = Math.min(0.045, round2(totalBonus));

  const summaryLabel =
    groups.length > 0
      ? `Kompak Timnas (${groups
          .slice(0, 2)
          .map((g) => `${g.nation}${g.count}`)
          .join(', ')}) +${round1(cappedBonus * 100)}%`
      : 'Komposisi Lintas Negara (Netral)';

  return {
    chemistryBonusMultiplier: round2(1 + cappedBonus),
    dominantNationalities: groups,
    summaryLabel,
  };
}

/**
 * 2. GENERATOR STATISTIK TEKNIS PERTANDINGAN SESUAI POSISI & SALING MEMENGARUHI
 * Menghasilkan Operan Sukses, Dribble Sukses, Tekel, Rating, & Komentar Laga
 */
export function generatePositionalMatchTechnicalStats(params: {
  player: DynastyPlayerEntity;
  minutesPlayed: number;
  goalsScored: number;
  assistsMade: number;
  goalsConcededByTeam: number;
  teamWon: boolean;
  matchSeed: number;
}): PlayerMatchTechnicalStats {
  const {
    player,
    minutesPlayed,
    goalsScored,
    assistsMade,
    goalsConcededByTeam,
    teamWon,
    matchSeed,
  } = params;

  const pos = player.primaryPosition;
  const attrs = player.attributes;
  const minFactor = Math.max(0.15, Math.min(1, minutesPlayed / 90));
  const noise = ((matchSeed * 17 + player.name.length * 11) % 21) - 10; // -10 s/d +10

  // Volume percobaan operan berdasarkan peran posisi
  let basePassAttempts = 36;
  if (['CM', 'CDM', 'CAM'].includes(pos)) basePassAttempts = 62;
  else if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) basePassAttempts = 52;
  else if (['LW', 'RW'].includes(pos)) basePassAttempts = 34;
  else if (['ST', 'CF'].includes(pos)) basePassAttempts = 24;
  else if (pos === 'GK') basePassAttempts = 26;

  let traitPassDelta = 0;
  let traitDribbleDelta = 0;
  let traitTackleDelta = 0;
  for (const t of player.traits ?? []) {
    const def = getMasterTraitById(t.id);
    if (!def) continue;
    traitPassDelta += def.modifiers.passAccuracyDelta ?? 0;
    traitDribbleDelta += def.modifiers.dribbleSuccessDelta ?? 0;
    traitTackleDelta += def.modifiers.tackleWinDelta ?? 0;
  }

  const passesAttempted = Math.max(
    4,
    Math.round((basePassAttempts + noise * 0.7) * minFactor)
  );
  const passSuccessRate = Math.max(
    0.58,
    Math.min(
      0.96,
      0.64 + (attrs.passing / 100) * 0.28 + noise * 0.003 + traitPassDelta * 0.008
    )
  );
  const passesCompleted = Math.min(
    passesAttempted,
    Math.round(passesAttempted * passSuccessRate)
  );

  // Percobaan & keberhasilan dribble sesuai posisi
  let baseDribbleAttempts = 2;
  if (['LW', 'RW', 'CAM'].includes(pos)) baseDribbleAttempts = 6;
  else if (['ST', 'CF', 'CM', 'LB', 'RB'].includes(pos)) baseDribbleAttempts = 4;
  else if (pos === 'GK') baseDribbleAttempts = 0;

  const dribblesAttempted = Math.max(
    0,
    Math.round((baseDribbleAttempts + (noise % 3)) * minFactor)
  );
  const dribbleSuccessRate = Math.max(
    0.35,
    Math.min(0.92, 0.42 + (attrs.dribbling / 100) * 0.42 + traitDribbleDelta * 0.01)
  );
  const dribblesCompleted = Math.min(
    dribblesAttempted,
    Math.round(dribblesAttempted * dribbleSuccessRate)
  );

  // Tekel & intersep defensif
  let baseDefActions = 2;
  if (['CB', 'CDM', 'LB', 'RB'].includes(pos)) baseDefActions = 6;
  else if (pos === 'CM') baseDefActions = 4;
  else if (pos === 'GK') baseDefActions = 0;

  const tacklesAndInterceptions = Math.max(
    0,
    Math.round(
      (baseDefActions +
        (attrs.defending - 65) * 0.06 +
        (noise % 3) +
        traitTackleDelta * 0.15) *
        minFactor
    )
  );

  const shotsOnTarget =
    pos === 'GK'
      ? 0
      : Math.max(
          goalsScored,
          Math.round(
            ((['ST', 'CF', 'LW', 'RW', 'CAM'].includes(pos) ? 2.4 : 0.8) +
              (attrs.shooting - 70) * 0.04) *
              minFactor
          )
        );

  const saves =
    pos === 'GK'
      ? Math.max(
          0,
          Math.round((3.2 + (attrs.goalkeeping - 70) * 0.08 - goalsConcededByTeam * 0.4) * minFactor)
        )
      : 0;

  // Rating pertandingan dipengaruhi langsung oleh statistik teknis di atas
  const passRatio = passesAttempted > 0 ? passesCompleted / passesAttempted : 0.75;
  let rating =
    6.2 +
    (teamWon ? 0.35 : 0) +
    goalsScored * 0.85 +
    assistsMade * 0.55 +
    (passRatio - 0.75) * 1.4 +
    dribblesCompleted * 0.14 +
    tacklesAndInterceptions * 0.11 +
    saves * 0.18 -
    (pos === 'GK' || ['CB', 'LB', 'RB'].includes(pos) ? goalsConcededByTeam * 0.22 : 0);

  rating = round1(Math.max(5.0, Math.min(10.0, rating)));

  // Kalimat komentar otomatis berdasarkan statistik menonjol
  let highlightCommentary: string | undefined;
  if (goalsScored >= 2) {
    highlightCommentary = `${player.name} tampil tajam dengan ${goalsScored} gol dan akurasi operan ${Math.round(passRatio * 100)}%.`;
  } else if (dribblesCompleted >= 4) {
    highlightCommentary = `${player.name} mengacak-acak pertahanan lawan lewat ${dribblesCompleted} dribble sukses.`;
  } else if (passesCompleted >= 55 && passRatio >= 0.88) {
    highlightCommentary = `${player.name} mengatur tempo permainan dengan ${passesCompleted} operan sukses (${Math.round(passRatio * 100)}%).`;
  } else if (pos === 'GK' && saves >= 5) {
    highlightCommentary = `${player.name} melakukan ${saves} penyelamatan gemilang di bawah mistar.`;
  } else if (tacklesAndInterceptions >= 6) {
    highlightCommentary = `${player.name} memutus ${tacklesAndInterceptions} serangan lawan dengan disiplin.`;
  }

  return {
    playerId: player.id,
    playerName: player.name,
    position: pos,
    minutesPlayed,
    passesCompleted,
    passesAttempted,
    dribblesCompleted,
    dribblesAttempted,
    tacklesAndInterceptions,
    shotsOnTarget,
    goals: goalsScored,
    assists: assistsMade,
    saves,
    matchRating: rating,
    highlightCommentary,
  };
}

/**
 * 3. PENYATUAN PEMAIN CADANGAN & AKADEMI KE RESERVED TEAM (25 + 25 SLOT)
 * Menghapus label khusus academy dan memindahkannya ke reserveTeamRoster
 */
export function normalizeUnifiedFirstAndReserveSquads(
  club: ClubEntity
): ClubEntity {
  const rawMain = [...(club.roster ?? [])];
  const rawReserve = [...(club.reserveAcademyRoster ?? [])];

  const cleanMain: DynastyPlayerEntity[] = [];
  const overflowToReserve: DynastyPlayerEntity[] = [];

  for (const p of rawMain) {
    const isYouthTagged =
      p.squadTier === 'YOUTH' ||
      p.contract?.tier === 'YOUTH' ||
      Boolean(p.contract?.isTwoWay);
    if (isYouthTagged && cleanMain.length >= SQUAD_QUOTA_RULES.MAIN.min) {
      overflowToReserve.push({
        ...p,
        clubId: club.id,
        squadTier: 'YOUTH',
        contract: { ...p.contract, tier: 'YOUTH', isTwoWay: true },
      });
    } else {
      cleanMain.push({
        ...p,
        clubId: club.id,
        squadTier: 'MAIN',
        contract: { ...p.contract, tier: 'MAIN', isTwoWay: false },
      });
    }
  }

  const normalizedExtras: DynastyPlayerEntity[] = [
    ...rawReserve,
    ...overflowToReserve,
  ].map((p) => {
    const isYouth =
      p.squadTier === 'YOUTH' ||
      p.contract?.tier === 'YOUTH' ||
      Boolean(p.contract?.isTwoWay);
    return {
      ...p,
      clubId: club.id,
      squadTier: isYouth ? ('YOUTH' as const) : ('RESERVE' as const),
      contract: {
        ...p.contract,
        tier: isYouth ? ('YOUTH' as const) : ('RESERVE' as const),
        isTwoWay: isYouth,
      },
    };
  });

  if (cleanMain.length > SQUAD_QUOTA_RULES.MAIN.max) {
    const excess = cleanMain.splice(SQUAD_QUOTA_RULES.MAIN.max).map((p) => ({
      ...p,
      clubId: club.id,
      squadTier: 'RESERVE' as const,
      contract: { ...p.contract, tier: 'RESERVE' as const, isTwoWay: false },
    }));
    normalizedExtras.unshift(...excess);
  }

  const { reserve, youth } = partitionReserveAndYouthRoster(normalizedExtras);

  return {
    ...club,
    roster: cleanMain.slice(0, SQUAD_QUOTA_RULES.MAIN.max),
    reserveAcademyRoster: [
      ...reserve.slice(0, SQUAD_QUOTA_RULES.RESERVE.max),
      ...youth.slice(0, SQUAD_QUOTA_RULES.YOUTH.max),
    ],
  };
}

/**
 * 4. PERTUMBUHAN & PENURUNAN RATING PROPORSIONAL DI TIM CADANGAN
 */
export function evolveReservePlayerProportional(params: {
  player: DynastyPlayerEntity;
  coachDevelopmentRating: number; // 60 - 95
}): {
  updatedPlayer: DynastyPlayerEntity;
  ovrDelta: number;
} {
  const { player, coachDevelopmentRating } = params;
  const apps = player.reserveStats?.appearances ?? 0;
  const avgRating = player.reserveStats?.averageRating ?? 6.5;
  const devFactor = (coachDevelopmentRating - 70) * 0.02; // -0.2 s/d +0.5

  let ovrDelta = 0;

  if (player.age <= 20) {
    // Pemain muda berkembang proporsional sesuai menit bermain & rating laga cadangan
    if (apps >= 16 && avgRating >= 7.1 + (0.2 - devFactor)) {
      ovrDelta = Math.min(2, player.potential - player.overall);
    } else if (apps >= 8 && avgRating >= 6.7) {
      ovrDelta = Math.min(1, player.potential - player.overall);
    }
  } else if (player.age <= 23) {
    if (apps >= 14 && avgRating >= 7.0) {
      ovrDelta = Math.min(1, player.potential - player.overall);
    }
  } else if (player.age >= 30) {
    // Pemain senior di tim cadangan yang jarang bermain mengalami penurunan proporsional
    if (apps < 10) {
      ovrDelta = player.age >= 33 ? -2 : -1;
    } else if (player.age >= 33) {
      ovrDelta = -1;
    }
  }

  const nextOverall = Math.max(52, Math.min(99, player.overall + ovrDelta));

  return {
    ovrDelta,
    updatedPlayer: {
      ...player,
      overall: nextOverall,
    },
  };
}

/**
 * 5. PROBABILITAS PENSIUN REALISTIS (USIA TUA + JARANG DIMAINKAN)
 */
export function computePlayerRetirementProbability(params: {
  player: DynastyPlayerEntity;
  totalSeasonLeagueMatches?: number; // Default 38
}): {
  retirementProbability: number; // 0.00 - 0.98
  shouldRetire: boolean;
  reasonSummary: string;
} {
  const { player, totalSeasonLeagueMatches = 38 } = params;
  const age = player.age;

  if (age < 32) {
    return {
      retirementProbability: 0,
      shouldRetire: false,
      reasonSummary: 'Masih dalam usia produktif.',
    };
  }

  const totalApps =
    (player.seasonStats?.appearances ?? 0) +
    (player.reserveStats?.appearances ?? 0);
  const playtimeRatio = Math.min(1, totalApps / totalSeasonLeagueMatches);

  // Pensiun alami terkonsentrasi pada rentang usia 33-38 tahun
  let baseProb = 0.04;
  if (age === 32) baseProb = 0.04;
  else if (age === 33) baseProb = 0.16;
  else if (age === 34) baseProb = 0.30;
  else if (age === 35) baseProb = 0.48;
  else if (age === 36) baseProb = 0.66;
  else if (age === 37) baseProb = 0.84;
  else if (age >= 38) baseProb = 0.96;

  // Pengali minim menit bermain: semakin jarang dimainkan, semakin cepat gantung sepatu
  let inactivityBonus = 0;
  if (playtimeRatio < 0.15) inactivityBonus = 0.24;
  else if (playtimeRatio < 0.30) inactivityBonus = 0.14;
  else if (playtimeRatio < 0.50) inactivityBonus = 0.06;
  else if (playtimeRatio >= 0.75) inactivityBonus = -0.10;

  const finalProb = round2(
    Math.max(0.02, Math.min(0.98, baseProb + inactivityBonus))
  );

  // Evaluasi deterministik namun bervariasi per pemain
  const rollSeed =
    ((player.name.split('').reduce((s, c) => s + c.charCodeAt(0), 0) * 13 +
      age * 29 +
      totalApps * 7) %
      100) /
    100;

  const shouldRetire = rollSeed < finalProb;
  const reasonSummary =
    playtimeRatio < 0.25
      ? `Memutuskan gantung sepatu di usia ${age} tahun setelah minim kesempatan bermain (${totalApps} laga).`
      : `Mengakhiri karier profesionalnya secara terhormat di usia ${age} tahun.`;

  return {
    retirementProbability: finalProb,
    shouldRetire,
    reasonSummary,
  };
}
