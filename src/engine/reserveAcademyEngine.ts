// ============================================================================
// RESERVE & ACADEMY LEAGUE ENGINE (AUTO-DRAFT, PROMOTION/DEMOTION, SIMULATION)
// File: src/engine/reserveAcademyEngine.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';
import { RATIONALIZED_CAP_RULES } from './dynamicTraitsAndSalaryEngine';

export type ReserveTacticalDirective =
  | 'HIGH_PRESS_ATTACK'
  | 'POSSESSION_CONTROL'
  | 'BALANCED_DEVELOPMENT'
  | 'DEFENSIVE_DISCIPLINE';

export interface ReserveDirectiveMeta {
  id: ReserveTacticalDirective;
  label: string;
  description: string;
  attackBonus: number;
  defenseBonus: number;
  growthBonusChance: number;
}

export const RESERVE_DIRECTIVE_CATALOG: ReserveDirectiveMeta[] = [
  {
    id: 'BALANCED_DEVELOPMENT',
    label: 'Pengembangan Seimbang',
    description:
      'Menjaga keseimbangan hasil pertandingan dan menit bermain merata untuk pemain muda.',
    attackBonus: 0,
    defenseBonus: 0,
    growthBonusChance: 0.14,
  },
  {
    id: 'POSSESSION_CONTROL',
    label: 'Kontrol Bola & Operan',
    description:
      'Melatih visi dan ketenangan lini tengah dengan penguasaan bola tinggi.',
    attackBonus: 0.18,
    defenseBonus: 0.12,
    growthBonusChance: 0.16,
  },
  {
    id: 'HIGH_PRESS_ATTACK',
    label: 'Tekanan Tinggi & Menyerang',
    description:
      'Fokus mencetak gol dan duel kecepatan untuk mengasah penyerang muda.',
    attackBonus: 0.35,
    defenseBonus: -0.15,
    growthBonusChance: 0.15,
  },
  {
    id: 'DEFENSIVE_DISCIPLINE',
    label: 'Disiplin Bertahan',
    description:
      'Memperkokoh garis belakang dan melatih penjaga gawang menghadapi tekanan.',
    attackBonus: -0.12,
    defenseBonus: 0.35,
    growthBonusChance: 0.13,
  },
];

export interface ReserveStandingRow {
  clubId: string;
  clubName: string;
  shortName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface ReserveMatchResult {
  matchday: number;
  homeClubId: string;
  homeClubName: string;
  homeShortName: string;
  awayClubId: string;
  awayClubName: string;
  awayShortName: string;
  homeGoals: number;
  awayGoals: number;
}

export interface ReserveLeagueState {
  seasonYear: number;
  lastSimulatedMatchday: number;
  directiveByClubId: Record<string, ReserveTacticalDirective>;
  standingsByClubId: Record<string, ReserveStandingRow>;
  recentResults: ReserveMatchResult[];
}

function getReserveSector(pos: TacticalPosition): 'GK' | 'DEF' | 'MID' | 'FWD' {
  if (pos === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) return 'DEF';
  if (['CDM', 'CM', 'CAM'].includes(pos)) return 'MID';
  return 'FWD';
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function hashToUnit(seed: string): number {
  return (deterministicHash(seed) % 10000) / 10000;
}

/**
 * 1. AUTO-DRAFT TIM CADANGAN & AKADEMI (18 pemain seimbang per klub, rentang 15-25)
 */
export function autoDraftReserveAndAcademyTeams(params: {
  clubs: ClubEntity[];
  undraftedPlayersPool: DynastyPlayerEntity[];
  seasonYear: number;
  targetSizePerClub?: number;
}): {
  updatedClubs: ClubEntity[];
  remainingPool: DynastyPlayerEntity[];
} {
  const { clubs, undraftedPlayersPool, targetSizePerClub = 18 } = params;
  const clampedTarget = Math.max(15, Math.min(25, targetSizePerClub));

  if (clubs.length === 0) {
    return { updatedClubs: clubs, remainingPool: undraftedPlayersPool };
  }

  const remaining = [...undraftedPlayersPool].sort(
    (a, b) => b.potential - a.potential || b.overall - a.overall
  );
  const assignedByClubId: Record<string, DynastyPlayerEntity[]> = {};
  for (const club of clubs) {
    assignedByClubId[club.id] = [];
  }

  const pickBestCandidate = (
    current: DynastyPlayerEntity[]
  ): DynastyPlayerEntity | null => {
    if (remaining.length === 0) return null;
    const gkCount = current.filter((p) => p.primaryPosition === 'GK').length;
    const defCount = current.filter(
      (p) => getReserveSector(p.primaryPosition) === 'DEF'
    ).length;
    const midCount = current.filter(
      (p) => getReserveSector(p.primaryPosition) === 'MID'
    ).length;
    const fwdCount = current.filter(
      (p) => getReserveSector(p.primaryPosition) === 'FWD'
    ).length;

    let desired: 'GK' | 'DEF' | 'MID' | 'FWD' | null = null;
    if (gkCount < 2) desired = 'GK';
    else if (defCount < 6) desired = 'DEF';
    else if (midCount < 6) desired = 'MID';
    else if (fwdCount < 4) desired = 'FWD';

    let pickIdx = -1;
    if (desired) {
      pickIdx = remaining.findIndex(
        (p) => getReserveSector(p.primaryPosition) === desired
      );
    }
    if (pickIdx === -1) pickIdx = 0;

    const [picked] = remaining.splice(pickIdx, 1);
    return picked ?? null;
  };

  for (let round = 1; round <= clampedTarget; round++) {
    const order = round % 2 === 1 ? clubs : [...clubs].reverse();
    for (const club of order) {
      const squad = assignedByClubId[club.id];
      if (squad.length >= clampedTarget) continue;
      const picked = pickBestCandidate(squad);
      if (picked) {
        const isYouth = picked.age <= 21;
        squad.push({
          ...picked,
          shirtNumber: 30 + squad.length,
          stamina: 96,
          injuryMatchesRemaining: 0,
          yellowCardsAccumulated: 0,
          suspendedMatchesRemaining: 0,
          contract: {
            ...picked.contract,
            annualSalary: isYouth
              ? RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY
              : Math.min(picked.contract.annualSalary, 0.55),
            contractType: isYouth ? 'ROOKIE_SCALE' : 'STANDARD',
            isTwoWay: false,
          },
        });
      }
    }
  }

  return {
    updatedClubs: clubs.map((club) => ({
      ...club,
      reserveAcademyRoster: assignedByClubId[club.id] ?? [],
    })),
    remainingPool: remaining,
  };
}

/**
 * 2. INISIALISASI KLASEMEN & ARAHAN TAKTIK LIGA CADANGAN & AKADEMI (20 KLUB)
 */
export function createInitialReserveLeagueState(
  clubs: ClubEntity[],
  seasonYear: number
): ReserveLeagueState {
  const directiveByClubId: Record<string, ReserveTacticalDirective> = {};
  const standingsByClubId: Record<string, ReserveStandingRow> = {};

  for (const club of clubs) {
    directiveByClubId[club.id] = 'BALANCED_DEVELOPMENT';
    standingsByClubId[club.id] = {
      clubId: club.id,
      clubName: club.name,
      shortName: club.shortName,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      pts: 0,
    };
  }

  return {
    seasonYear,
    lastSimulatedMatchday: 0,
    directiveByClubId,
    standingsByClubId,
    recentResults: [],
  };
}

/**
 * 3. PROMOSI PEMAIN DARI TIM CADANGAN KE TIM UTAMA
 */
export function promoteReservePlayerToFirstTeam(params: {
  club: ClubEntity;
  playerId: string;
}): {
  ok: boolean;
  message: string;
  updatedClub: ClubEntity;
} {
  const { club, playerId } = params;
  const reserves = club.reserveAcademyRoster ?? [];
  const target = reserves.find((p) => p.id === playerId);
  if (!target) {
    return {
      ok: false,
      message: 'Pemain tidak ditemukan di Tim Cadangan & Akademi.',
      updatedClub: club,
    };
  }

  const mainCount = club.roster.filter((p) => !p.contract.isTwoWay).length;
  if (mainCount >= RATIONALIZED_CAP_RULES.ROSTER_MAX) {
    return {
      ok: false,
      message: `Skuad Utama sudah penuh (${RATIONALIZED_CAP_RULES.ROSTER_MAX}/${RATIONALIZED_CAP_RULES.ROSTER_MAX} pemain). Kosongkan satu slot terlebih dahulu.`,
      updatedClub: club,
    };
  }

  const promotedSalary = Math.max(
    RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY,
    target.contract.annualSalary
  );
  const currentMainPayroll = club.roster
    .filter((p) => !p.contract.isTwoWay)
    .reduce((sum, p) => sum + p.contract.annualSalary, 0);
  if (
    currentMainPayroll + promotedSalary > RATIONALIZED_CAP_RULES.SECOND_APRON &&
    promotedSalary > RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY
  ) {
    return {
      ok: false,
      message: `Ruang CBA Salary Cap tidak mencukupi (melewati batas Second Apron €${RATIONALIZED_CAP_RULES.SECOND_APRON.toFixed(1)}M). Lepas atau tukar pemain bergaji tinggi terlebih dahulu.`,
      updatedClub: club,
    };
  }

  const promotedPlayer: DynastyPlayerEntity = {
    ...target,
    clubId: club.id,
    squadTier: 'MAIN',
    contract: {
      ...target.contract,
      tier: 'MAIN',
      annualSalary: promotedSalary,
      annualWage: promotedSalary,
      contractType: target.age <= 21 ? 'ROOKIE_SCALE' : 'STANDARD',
      isTwoWay: false,
      hasTeamOption: target.age <= 21,
    },
  };

  return {
    ok: true,
    message: `${target.name} berhasil dipromosikan ke Tim Utama (€${promotedSalary.toFixed(2)}M/thn).`,
    updatedClub: {
      ...club,
      roster: [...club.roster, promotedPlayer],
      reserveAcademyRoster: reserves.filter((p) => p.id !== playerId),
    },
  };
}

/**
 * 4. KIRIM PEMAIN TIM UTAMA KE TIM CADANGAN & AKADEMI
 */
export function sendFirstTeamPlayerToReserves(params: {
  club: ClubEntity;
  playerId: string;
}): {
  ok: boolean;
  message: string;
  updatedClub: ClubEntity;
} {
  const { club, playerId } = params;
  const target = club.roster.find((p) => p.id === playerId);
  if (!target) {
    return {
      ok: false,
      message: 'Pemain tidak ditemukan di Tim Utama.',
      updatedClub: club,
    };
  }

  const remainingMain = club.roster.filter(
    (p) => p.id !== playerId && !p.contract.isTwoWay
  );
  if (remainingMain.length < 18) {
    return {
      ok: false,
      message: 'Skuad Utama minimal harus berisi 18 pemain aktif.',
      updatedClub: club,
    };
  }

  const reserves = club.reserveAcademyRoster ?? [];
  const reserveOnlyCount = reserves.filter(
    (p) =>
      p.squadTier !== 'YOUTH' &&
      p.contract.tier !== 'YOUTH' &&
      !p.contract.isTwoWay
  ).length;
  if (reserveOnlyCount >= 20) {
    return {
      ok: false,
      message: 'Tim Reserve sudah penuh (maksimal 20 pemain Reserve).',
      updatedClub: club,
    };
  }

  const demotedPlayer: DynastyPlayerEntity = {
    ...target,
    squadTier: 'RESERVE',
    contract: {
      ...target.contract,
      tier: 'RESERVE',
      isTwoWay: false,
    },
  };

  return {
    ok: true,
    message: `${target.name} dikirim ke Tim Reserve untuk menambah menit bermain.`,
    updatedClub: {
      ...club,
      roster: club.roster.filter((p) => p.id !== playerId),
      reserveAcademyRoster: [demotedPlayer, ...reserves],
    },
  };
}

function getDirectiveMeta(
  directive?: ReserveTacticalDirective
): ReserveDirectiveMeta {
  return (
    RESERVE_DIRECTIVE_CATALOG.find((d) => d.id === directive) ??
    RESERVE_DIRECTIVE_CATALOG[0]
  );
}

function computeReserveSquadStrength(club: ClubEntity): number {
  const squad = club.reserveAcademyRoster ?? [];
  if (squad.length === 0) return 65;
  const top11 = [...squad]
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 11);
  const avg = top11.reduce((sum, p) => sum + p.overall, 0) / top11.length;
  const coachDevBonus = ((club.coach?.playerDevelopment ?? 72) - 70) * 0.08;
  return avg + coachDevBonus;
}

/**
 * 5. SIMULASI 1 PEKAN LIGA CADANGAN & AKADEMI (SINKRON DENGAN LAGA UTAMA)
 */
export function simulateReserveLeagueMatchday(params: {
  matchday: number;
  pairings: Array<{ homeClubId: string; awayClubId: string }>;
  clubs: ClubEntity[];
  reserveLeague: ReserveLeagueState;
}): {
  updatedClubs: ClubEntity[];
  updatedReserveLeague: ReserveLeagueState;
} {
  const { matchday, pairings, clubs, reserveLeague } = params;

  if (pairings.length === 0 || matchday <= reserveLeague.lastSimulatedMatchday) {
    return { updatedClubs: clubs, updatedReserveLeague: reserveLeague };
  }

  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const nextStandings: Record<string, ReserveStandingRow> = {
    ...reserveLeague.standingsByClubId,
  };
  const nextDirectives: Record<string, ReserveTacticalDirective> = {
    ...reserveLeague.directiveByClubId,
  };
  const matchdayResults: ReserveMatchResult[] = [];
  const participatedClubIds = new Set<string>();

  for (const club of clubs) {
    if (!nextStandings[club.id]) {
      nextStandings[club.id] = {
        clubId: club.id,
        clubName: club.name,
        shortName: club.shortName,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        pts: 0,
      };
    }
    if (!nextDirectives[club.id]) {
      nextDirectives[club.id] = 'BALANCED_DEVELOPMENT';
    }
  }

  for (const pair of pairings) {
    const home = clubById.get(pair.homeClubId);
    const away = clubById.get(pair.awayClubId);
    if (!home || !away) continue;

    participatedClubIds.add(home.id);
    participatedClubIds.add(away.id);

    const homeDir = getDirectiveMeta(nextDirectives[home.id]);
    const awayDir = getDirectiveMeta(nextDirectives[away.id]);

    const homeStr = computeReserveSquadStrength(home);
    const awayStr = computeReserveSquadStrength(away);
    const diff = (homeStr - awayStr) * 0.085;

    const homeExpected = Math.max(
      0.35,
      1.35 + diff + homeDir.attackBonus - awayDir.defenseBonus + 0.15
    );
    const awayExpected = Math.max(
      0.25,
      1.15 - diff + awayDir.attackBonus - homeDir.defenseBonus
    );

    const rHome = hashToUnit(
      `res_${reserveLeague.seasonYear}_${matchday}_${home.id}_${away.id}_H`
    );
    const rAway = hashToUnit(
      `res_${reserveLeague.seasonYear}_${matchday}_${home.id}_${away.id}_A`
    );

    const homeGoals = Math.max(
      0,
      Math.min(5, Math.floor(homeExpected + (rHome - 0.36) * 2.4))
    );
    const awayGoals = Math.max(
      0,
      Math.min(5, Math.floor(awayExpected + (rAway - 0.36) * 2.4))
    );

    matchdayResults.push({
      matchday,
      homeClubId: home.id,
      homeClubName: home.name,
      homeShortName: home.shortName,
      awayClubId: away.id,
      awayClubName: away.name,
      awayShortName: away.shortName,
      homeGoals,
      awayGoals,
    });

    const hRow = { ...nextStandings[home.id] };
    const aRow = { ...nextStandings[away.id] };
    hRow.played += 1;
    aRow.played += 1;
    hRow.gf += homeGoals;
    hRow.ga += awayGoals;
    aRow.gf += awayGoals;
    aRow.ga += homeGoals;

    if (homeGoals > awayGoals) {
      hRow.won += 1;
      hRow.pts += 3;
      aRow.lost += 1;
    } else if (awayGoals > homeGoals) {
      aRow.won += 1;
      aRow.pts += 3;
      hRow.lost += 1;
    } else {
      hRow.drawn += 1;
      aRow.drawn += 1;
      hRow.pts += 1;
      aRow.pts += 1;
    }

    nextStandings[home.id] = hRow;
    nextStandings[away.id] = aRow;
  }

  // Perkembangan & statistik proporsional Tim Cadangan berdasarkan hasil laga
  const goalsByClub = new Map<string, { gf: number; ga: number; won: boolean }>();
  for (const r of matchdayResults) {
    goalsByClub.set(r.homeClubId, {
      gf: r.homeGoals,
      ga: r.awayGoals,
      won: r.homeGoals > r.awayGoals,
    });
    goalsByClub.set(r.awayClubId, {
      gf: r.awayGoals,
      ga: r.homeGoals,
      won: r.awayGoals > r.homeGoals,
    });
  }

  const updatedClubs = clubs.map((club) => {
    if (!participatedClubIds.has(club.id) || !club.reserveAcademyRoster) {
      return club;
    }
    const dir = getDirectiveMeta(nextDirectives[club.id]);
    const clubRes = goalsByClub.get(club.id) ?? { gf: 0, ga: 0, won: false };
    const nextReserves = club.reserveAcademyRoster.map((p, idx) => {
      const canGrow = p.age <= 21 && p.overall < p.potential;
      const growthRoll = hashToUnit(
        `res_grow_${reserveLeague.seasonYear}_${matchday}_${p.id}`
      );
      const ovrGain =
        canGrow && matchday % 6 === 0 && growthRoll < dir.growthBonusChance
          ? 1
          : 0;
      const playedThisMatch =
        idx < 14 || hashToUnit(`res_play_${matchday}_${p.id}`) < 0.35;
      const prevRes = p.reserveStats ?? {
        appearances: p.seasonStats.appearances,
        goals: p.seasonStats.goals,
        assists: p.seasonStats.assists,
        cleanSheets: p.seasonStats.cleanSheets,
        averageRating: p.seasonStats.averageRating || 6.5,
      };
      const matchRating = Math.max(
        5.4,
        Math.min(
          8.8,
          6.4 +
            (clubRes.won ? 0.35 : -0.1) +
            (growthRoll - 0.5) * 1.1 +
            (dir.growthBonusChance - 0.14) * 2.5
        )
      );
      const nextApps = prevRes.appearances + (playedThisMatch ? 1 : 0);
      const nextAvgRating = playedThisMatch
        ? Math.round(
            ((prevRes.averageRating * prevRes.appearances + matchRating) /
              Math.max(1, nextApps)) *
              100
          ) / 100
        : prevRes.averageRating;
      const scoredThisMatch =
        playedThisMatch &&
        clubRes.gf > 0 &&
        ['ST', 'CF', 'LW', 'RW', 'CAM'].includes(p.primaryPosition) &&
        hashToUnit(`res_g_${matchday}_${p.id}`) < 0.25
          ? 1
          : 0;
      const assistedThisMatch =
        playedThisMatch &&
        clubRes.gf > 0 &&
        ['CM', 'CAM', 'LW', 'RW', 'LB', 'RB'].includes(p.primaryPosition) &&
        hashToUnit(`res_a_${matchday}_${p.id}`) < 0.22
          ? 1
          : 0;
      const cleanSheetThisMatch =
        playedThisMatch && p.primaryPosition === 'GK' && clubRes.ga === 0
          ? 1
          : 0;

      return {
        ...p,
        overall: Math.min(p.potential, p.overall + ovrGain),
        stamina: Math.max(82, Math.min(100, p.stamina + 2)),
        contract: { ...p.contract, isTwoWay: false },
        reserveStats: {
          appearances: nextApps,
          goals: prevRes.goals + scoredThisMatch,
          assists: prevRes.assists + assistedThisMatch,
          cleanSheets: prevRes.cleanSheets + cleanSheetThisMatch,
          averageRating: nextAvgRating,
        },
        seasonStats: {
          ...p.seasonStats,
          appearances: nextApps,
          goals: prevRes.goals + scoredThisMatch,
          assists: prevRes.assists + assistedThisMatch,
          cleanSheets: prevRes.cleanSheets + cleanSheetThisMatch,
          averageRating: nextAvgRating,
        },
      };
    });
    return {
      ...club,
      reserveAcademyRoster: nextReserves,
    };
  });

  return {
    updatedClubs,
    updatedReserveLeague: {
      ...reserveLeague,
      lastSimulatedMatchday: matchday,
      directiveByClubId: nextDirectives,
      standingsByClubId: nextStandings,
      recentResults: [...matchdayResults, ...reserveLeague.recentResults].slice(
        0,
        40
      ),
    },
  };
}

export function getSortedReserveStandings(
  reserveLeague: ReserveLeagueState
): ReserveStandingRow[] {
  return Object.values(reserveLeague.standingsByClubId).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubName.localeCompare(b.clubName);
  });
}
