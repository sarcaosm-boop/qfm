// ============================================================================
// UNIFIED RESERVE & ACADEMY INTEGRATION BRIDGE
// Connects 360 Real Reserve Players, Post-Draft Auto-Draft, & Weekly League Sync
// File: src/engine/reserveIntegrationBridge.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
  computePositionAwareOverall,
} from '../types/dynasty';
import {
  buildRealReserveDraftPoolFromAllClubs,
  populateAllOriginalReserveTeams,
} from '../data/reserveAcademyPoolData';
import {
  ReserveLeagueState,
  ReserveTacticalDirective,
  autoDraftReserveAndAcademyTeams,
  createInitialReserveLeagueState,
  promoteReservePlayerToFirstTeam,
  sendFirstTeamPlayerToReserves,
  simulateReserveLeagueMatchday,
} from './reserveAcademyEngine';
import {
  InauguralDraftSession,
  finalizeFantasyDraftToSeason,
} from './inauguralDraftEngine';
import { FreeAgentListing } from './cbaCapAndDraftEngine';
import { computeRationalizedPlayerSalary } from './dynamicTraitsAndSalaryEngine';
import { normalizeUnifiedFirstAndReserveSquads } from './squadAndStatsCoreEngine';

const CLUB_DEPTH_FALLBACK_NAMES: string[] = [
  'Tomás Navarro',
  'Luca Bellini',
  'Matteo Ferri',
  'Daniel Kovač',
  'Jonas Berg',
  'Hugo Lemaire',
  'Samuel Osei',
  'Rayan Haddad',
  'Nikola Petrović',
  'Gabriel Costa',
  'Erik Holm',
  'Filippo Conti',
  'David Novak',
  'Adrian Molina',
  'Stefan Mayer',
  'Victor Almeida',
  'Owen Bennett',
  'Rafael Mendes',
  'Lukas Vogel',
  'Noah Vermeer',
  'Diego Serrano',
  'Marco Gallo',
  'IvanHorvat',
  'Kieran Shaw',
  'Bruno Tavares',
  'Paul Laurent',
  'Marek Svoboda',
  'Alexandru Popa',
  'Henrik Dahl',
  'Carlos Prieto',
  'Simone Ricci',
  'Milan Kolar',
  'Fabian Koch',
  'Tiago Rocha',
  'Callum Reid',
  'Antoine Morel',
  'Emil Lind',
  'Sergio Rubio',
  'Andrea Vitale',
  'Maxime Bernard',
];

function buildDepthPlayerForClub(params: {
  club: ClubEntity;
  slotIndex: number;
  existingNames: Set<string>;
  usedNumbers: Set<number>;
}): DynastyPlayerEntity {
  const { club, slotIndex, existingNames, usedNumbers } = params;
  const seed = club.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const gkCount = club.roster.filter((p) => p.primaryPosition === 'GK').length;
  const pos: TacticalPosition =
    slotIndex === 0
      ? gkCount < 3
        ? 'GK'
        : 'CB'
      : slotIndex % 2 === 1
        ? (['CM', 'CDM', 'RW', 'ST', 'LB', 'RB'] as TacticalPosition[])[
            seed % 6
          ]
        : 'CB';

  let nameIdx = (seed + slotIndex * 13) % CLUB_DEPTH_FALLBACK_NAMES.length;
  let candidateName = CLUB_DEPTH_FALLBACK_NAMES[nameIdx].replace(
    'IvanHorvat',
    'Ivan Horvat'
  );
  let guard = 0;
  while (existingNames.has(candidateName.toLowerCase()) && guard < 40) {
    nameIdx = (nameIdx + 1) % CLUB_DEPTH_FALLBACK_NAMES.length;
    candidateName = CLUB_DEPTH_FALLBACK_NAMES[nameIdx].replace(
      'IvanHorvat',
      'Ivan Horvat'
    );
    guard += 1;
  }
  existingNames.add(candidateName.toLowerCase());

  let shirtNumber = pos === 'GK' ? 25 : 24 + slotIndex;
  while (usedNumbers.has(shirtNumber)) shirtNumber += 1;
  usedNumbers.add(shirtNumber);

  const age = slotIndex === 0 ? 25 + (seed % 5) : 20 + (seed % 4);
  const targetOvr =
    club.marketTier === 'ELITE'
      ? 74 + (slotIndex % 3)
      : club.marketTier === 'CONTENDER'
        ? 73 + (slotIndex % 2)
        : 71 + (slotIndex % 2);
  const pot = age <= 22 ? targetOvr + 6 : targetOvr + 1;
  const baseAttr = Math.max(55, targetOvr - 2);
  const attributes = {
    pace: pos === 'GK' ? 46 : baseAttr + (pos === 'RW' || pos === 'RB' || pos === 'LB' ? 4 : 0),
    shooting: pos === 'GK' ? 22 : pos === 'ST' || pos === 'RW' ? baseAttr + 3 : Math.max(45, baseAttr - 8),
    passing: pos === 'CM' || pos === 'CDM' ? baseAttr + 3 : baseAttr - 2,
    dribbling: pos === 'GK' ? 32 : baseAttr + (pos === 'RW' ? 3 : -1),
    defending: pos === 'CB' || pos === 'CDM' || pos === 'LB' || pos === 'RB' ? baseAttr + 3 : Math.max(42, baseAttr - 14),
    physical: baseAttr + 1,
    vision: pos === 'CM' || pos === 'CDM' ? baseAttr + 2 : baseAttr - 3,
    heading: pos === 'CB' || pos === 'ST' ? baseAttr + 3 : baseAttr - 4,
    goalkeeping: pos === 'GK' ? targetOvr + 2 : 16,
  };
  const overall = computePositionAwareOverall(pos, attributes);
  const salaryCalc = computeRationalizedPlayerSalary({
    overall,
    age,
    traits: [],
  });

  const homeNatMap: Record<string, string> = {
    real_madrid: 'Spain',
    barcelona: 'Spain',
    atletico_madrid: 'Spain',
    man_city: 'England',
    man_united: 'England',
    arsenal: 'England',
    liverpool: 'England',
    chelsea: 'England',
    bayern_munich: 'Germany',
    borussia_dortmund: 'Germany',
    bayer_leverkusen: 'Germany',
    rb_leipzig: 'Germany',
    inter_milan: 'Italy',
    ac_milan: 'Italy',
    juventus: 'Italy',
    napoli: 'Italy',
    as_roma: 'Italy',
    psg: 'France',
    benfica: 'Portugal',
    fc_porto: 'Portugal',
  };
  const nationality = homeNatMap[club.id] ?? 'Spain';

  return {
    id: `depth_${club.id}_${slotIndex + 1}`,
    name: candidateName,
    age,
    nationality,
    shirtNumber,
    primaryPosition: pos,
    secondaryPositions: [],
    attributes,
    overall,
    potential: Math.max(overall, pot),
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
      annualSalary: salaryCalc.annualSalary,
      yearsRemaining: 2,
      contractType: age <= 21 ? 'ROOKIE_SCALE' : 'STANDARD',
      yearsWithClub: 1,
      hasTeamOption: age <= 21,
      isTwoWay: false,
    },
    traits: [],
  };
}

export function ensureClubsHave25FirstTeamPlayers(
  clubs: ClubEntity[]
): ClubEntity[] {
  const existingNames = new Set<string>();
  for (const club of clubs) {
    for (const p of club.roster) {
      existingNames.add(p.name.toLowerCase());
    }
    for (const rp of club.reserveAcademyRoster ?? []) {
      existingNames.add(rp.name.toLowerCase());
    }
  }

  return clubs.map((club) => {
    if (club.roster.length >= 25) return club;
    const usedNumbers = new Set(club.roster.map((p) => p.shirtNumber));
    const additions: DynastyPlayerEntity[] = [];
    const needed = 25 - club.roster.length;
    for (let i = 0; i < needed; i++) {
      additions.push(
        buildDepthPlayerForClub({
          club,
          slotIndex: i,
          existingNames,
          usedNumbers,
        })
      );
    }
    return {
      ...club,
      roster: [...club.roster, ...additions],
    };
  });
}

export interface PostFantasyDraftSummary {
  userClubName: string;
  coachName: string;
  firstTeamCount: number; // 25 pemain
  reserveAcademyCount: number; // 18 pemain (rentang 15-25)
  highlightedReserveProspects: Array<{
    name: string;
    position: string;
    age: number;
    overall: number;
    potential: number;
  }>;
}

/**
 * 1. INISIALISASI MODE "ORIGINAL BAWAAN GAME"
 * Memastikan seluruh 20 klub memiliki 25 Tim Utama + 18 Tim Cadangan & Akademi Asli
 */
export function initializeOriginalCareerWithReserves(params: {
  clubs: ClubEntity[];
  seasonYear: number;
}): {
  clubsWithReserves: ClubEntity[];
  reserveLeague: ReserveLeagueState;
} {
  const clubsWithReserves = ensureClubsHave25FirstTeamPlayers(
    populateAllOriginalReserveTeams(params.clubs)
  ).map(normalizeUnifiedFirstAndReserveSquads);
  const reserveLeague = createInitialReserveLeagueState(
    clubsWithReserves,
    params.seasonYear
  );

  return {
    clubsWithReserves,
    reserveLeague,
  };
}

/**
 * 2. PENYELESAIAN "DRAFT (FANTASY GAME)":
 * Setelah Draft Tim Utama selesai, jalankan Auto-Draft Tim Cadangan & Akademi
 * menggunakan 360 pemain asli 20 klub + sisa pool utama
 */
export function completeFantasyDraftWithAutoReserves(params: {
  draftSession: InauguralDraftSession;
  originalClubsReference: ClubEntity[];
  userClubId: string;
}): {
  readyClubs: ClubEntity[];
  reserveLeague: ReserveLeagueState;
  initialFreeAgents: FreeAgentListing[];
  summary: PostFantasyDraftSummary;
} {
  const { draftSession, originalClubsReference, userClubId } = params;

  // A. Konversi hasil Draft Tim Utama
  const mainDrafted = finalizeFantasyDraftToSeason(draftSession);

  // B. Gabungkan sisa pemain tak terpilih dari kolam utama + 360 pemain asli Tim Cadangan 20 klub
  const realReservePool = buildRealReserveDraftPoolFromAllClubs(
    originalClubsReference
  );
  const seenIds = new Set(
    mainDrafted.readyClubs.flatMap((c) => c.roster.map((p) => p.id))
  );
  const combinedCandidatePool: DynastyPlayerEntity[] = [
    ...draftSession.availablePlayers.filter((p) => !seenIds.has(p.id)),
    ...realReservePool.filter((p) => !seenIds.has(p.id)),
  ];

  // C. Jalankan Auto-Draft Tim Cadangan (18 pemain per klub, maksimal 25 slot terpadu)
  const autoDraftResult = autoDraftReserveAndAcademyTeams({
    clubs: mainDrafted.readyClubs,
    undraftedPlayersPool: combinedCandidatePool,
    seasonYear: draftSession.seasonYear,
  });
  const normalizedClubs = autoDraftResult.updatedClubs.map(
    normalizeUnifiedFirstAndReserveSquads
  );

  // D. Bentuk Liga Cadangan untuk 20 klub
  const reserveLeague = createInitialReserveLeagueState(
    normalizedClubs,
    draftSession.seasonYear
  );

  const userClub =
    normalizedClubs.find((c) => c.id === userClubId) ?? normalizedClubs[0];

  const topProspects = [...(userClub.reserveAcademyRoster ?? [])]
    .sort((a, b) => b.potential - a.potential || b.overall - a.overall)
    .slice(0, 4)
    .map((p) => ({
      name: p.name,
      position: p.primaryPosition,
      age: p.age,
      overall: p.overall,
      potential: p.potential,
    }));

  return {
    readyClubs: normalizedClubs,
    reserveLeague,
    initialFreeAgents: mainDrafted.initialFreeAgents,
    summary: {
      userClubName: userClub.name,
      coachName: userClub.coach?.name ?? 'Pelatih Kepala',
      firstTeamCount: userClub.roster.length,
      reserveAcademyCount: (userClub.reserveAcademyRoster ?? []).length,
      highlightedReserveProspects: topProspects,
    },
  };
}

/**
 * 3. EKSEKUSI PANGGIL KE TIM UTAMA / KIRIM KE TIM CADANGAN UNTUK KLUB USER
 */
export function movePlayerBetweenFirstAndReserveTeam(params: {
  clubs: ClubEntity[];
  userClubId: string;
  playerId: string;
  direction: 'PROMOTE_TO_FIRST_TEAM' | 'DEMOTE_TO_RESERVES';
}): {
  ok: boolean;
  message: string;
  updatedClubs: ClubEntity[];
} {
  const { clubs, userClubId, playerId, direction } = params;
  const targetClub = clubs.find((c) => c.id === userClubId);
  if (!targetClub) {
    return {
      ok: false,
      message: 'Klub tidak ditemukan.',
      updatedClubs: clubs,
    };
  }

  const actionResult =
    direction === 'PROMOTE_TO_FIRST_TEAM'
      ? promoteReservePlayerToFirstTeam({ club: targetClub, playerId })
      : sendFirstTeamPlayerToReserves({ club: targetClub, playerId });

  if (!actionResult.ok) {
    return {
      ok: false,
      message: actionResult.message,
      updatedClubs: clubs,
    };
  }

  return {
    ok: true,
    message: actionResult.message,
    updatedClubs: clubs.map((c) =>
      c.id === userClubId ? actionResult.updatedClub : c
    ),
  };
}

/**
 * 4. UBAH ARAHAN TAKTIK TIM CADANGAN (WEWENANG PENUH PELATIH)
 */
export function setClubReserveTacticalDirective(params: {
  reserveLeague: ReserveLeagueState;
  clubId: string;
  directive: ReserveTacticalDirective;
}): ReserveLeagueState {
  return {
    ...params.reserveLeague,
    directiveByClubId: {
      ...params.reserveLeague.directiveByClubId,
      [params.clubId]: params.directive,
    },
  };
}

/**
 * 5. SINKRONISASI OTOMATIS LIGA CADANGAN SETIAP PEKAN LAGA UTAMA SELESAI
 */
export function syncReserveLeagueWithMainMatchday(params: {
  matchday: number;
  leagueFixturesForMatchday: Array<{ homeClubId: string; awayClubId: string }>;
  clubs: ClubEntity[];
  reserveLeague: ReserveLeagueState;
}): {
  updatedClubs: ClubEntity[];
  updatedReserveLeague: ReserveLeagueState;
} {
  return simulateReserveLeagueMatchday({
    matchday: params.matchday,
    pairings: params.leagueFixturesForMatchday,
    clubs: params.clubs,
    reserveLeague: params.reserveLeague,
  });
}
