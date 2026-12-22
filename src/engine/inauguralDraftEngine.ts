// ============================================================================
// FANTASY DRAFT ENGINE WITH COACH POOL & MULTI-FILTER SUPPORT (26 ROUNDS)
// File: src/engine/inauguralDraftEngine.ts
// ============================================================================

import {
  ClubEntity,
  CoachEntity,
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';
import {
  CBA_CONSTANTS,
  ContractType,
  FreeAgentListing,
  buildOpenFreeAgentPool,
} from './cbaCapAndDraftEngine';
import { buildRealReserveDraftPoolFromAllClubs } from '../data/reserveAcademyPoolData';

export type CareerStartMode = 'INAUGURAL_DRAFT' | 'ORIGINAL_ROSTERS';

export type ExactDraftPositionFilter =
  | 'ALL'
  | 'COACH'
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export type DraftFilterCategory = ExactDraftPositionFilter;

export const DRAFT_POSITION_FILTER_TABS: Array<{
  id: ExactDraftPositionFilter;
  label: string;
}> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'COACH', label: 'Pelatih' },
  { id: 'GK', label: 'GK' },
  { id: 'CB', label: 'CB' },
  { id: 'LB', label: 'LB' },
  { id: 'RB', label: 'RB' },
  { id: 'CDM', label: 'CDM' },
  { id: 'CM', label: 'CM' },
  { id: 'CAM', label: 'CAM' },
  { id: 'LW', label: 'LW' },
  { id: 'RW', label: 'RW' },
  { id: 'ST', label: 'ST' },
];

export type DraftSortOption = 'RATING' | 'POTENTIAL' | 'AGE_ASC' | 'SALARY_ASC';

export interface FantasyDraftCandidate {
  kind: 'COACH' | 'PLAYER';
  id: string;
  name: string;
  age: number;
  roleLabel: string; // 'Pelatih Kepala' atau kode posisi ('ST', 'CB', 'GK', dll.)
  category: Exclude<DraftFilterCategory, 'ALL'>;
  primaryRating: number; // tacticalRating untuk Pelatih, overall untuk Pemain
  secondaryRating: number; // playerDevelopment untuk Pelatih, potential untuk Pemain
  philosophyOrStyle: string; // Filosofi & formasi pelatih, atau posisi alternatif pemain
  coachData?: CoachEntity;
  playerData?: DynastyPlayerEntity;
}

export interface InauguralDraftPickSlot {
  overallPick: number; // 1 - 520 (20 klub x 26 putaran)
  round: number; // 1 - 26
  pickInRound: number; // 1 - 20
  clubId: string;
  clubName: string;
}

export interface InauguralDraftLogItem {
  overallPick: number;
  round: number;
  clubId: string;
  clubName: string;
  pickedName: string;
  roleLabel: string;
  rating: number;
  assignedSalary: number;
}

export interface InauguralDraftSession {
  isActive: boolean;
  seasonYear: number;
  totalRounds: number; // 26 putaran (1 Pelatih + 25 Pemain Utama)
  clubs: ClubEntity[];
  availableCoaches: CoachEntity[];
  availablePlayers: DynastyPlayerEntity[];
  pickOrder: InauguralDraftPickSlot[];
  currentPickIndex: number;
  draftLogs: InauguralDraftLogItem[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function mapPositionToArea(
  pos: TacticalPosition
): 'GK' | 'DEF' | 'MID' | 'FWD' {
  if (pos === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) return 'DEF';
  if (['CDM', 'CM', 'CAM'].includes(pos)) return 'MID';
  return 'FWD';
}

function normalizeExactDraftPosition(
  pos: TacticalPosition
): Exclude<ExactDraftPositionFilter, 'ALL' | 'COACH'> {
  if (pos === 'LWB') return 'LB';
  if (pos === 'RWB') return 'RB';
  if (pos === 'CF') return 'ST';
  return pos;
}

function matchesExactPositionFilter(
  playerPos: TacticalPosition,
  filter: Exclude<ExactDraftPositionFilter, 'ALL' | 'COACH'>
): boolean {
  if (playerPos === filter) return true;
  if (filter === 'LB' && playerPos === 'LWB') return true;
  if (filter === 'RB' && playerPos === 'RWB') return true;
  if (filter === 'ST' && playerPos === 'CF') return true;
  return false;
}

export function computeInauguralDraftContract(
  player: DynastyPlayerEntity,
  roundNumber: number
): DynastyPlayerEntity['contract'] {
  let salary: number = CBA_CONSTANTS.VETERAN_MINIMUM;
  let years = 2;
  let contractType: ContractType = 'STANDARD';

  if (roundNumber <= 2) {
    salary = round2(9.6 + Math.max(0, player.overall - 84) * 0.65);
    years = 4;
    contractType = salary >= 12.0 ? 'MAX_CONTRACT' : 'STANDARD';
  } else if (roundNumber === 3) {
    salary = round2(6.8 + Math.max(0, player.overall - 80) * 0.42);
    years = 4;
  } else if (roundNumber <= 6) {
    salary = round2(4.2 + (6 - roundNumber) * 0.65);
    years = 3;
  } else if (roundNumber <= 10) {
    salary = round2(2.4 + (10 - roundNumber) * 0.42);
    years = 3;
  } else if (roundNumber <= 15) {
    salary = round2(1.35 + (15 - roundNumber) * 0.2);
    years = 2;
  } else if (roundNumber <= 21) {
    salary = round2(0.8 + (21 - roundNumber) * 0.09);
    years = 2;
  } else {
    salary = CBA_CONSTANTS.VETERAN_MINIMUM;
    years = 1;
    contractType = 'VETERAN_MIN';
  }

  return {
    annualSalary: salary,
    yearsRemaining: years,
    contractType,
    yearsWithClub: 0,
    hasTeamOption: player.age <= 21 && roundNumber <= 7,
    isTwoWay: false,
  };
}

/**
 * 1. MEMULAI SESI FANTASY DRAFT (MENGUMPULKAN 20 PELATIH + SELURUH PEMAIN KE POOL)
 */
export function createInauguralFantasyDraftSession(params: {
  clubs: ClubEntity[];
  extraCoachPool?: CoachEntity[];
  seasonYear: number;
  seedOffset?: number;
}): InauguralDraftSession {
  const {
    clubs,
    extraCoachPool = [],
    seasonYear,
    seedOffset = Date.now(),
  } = params;
  const totalRounds = 26; // 1 Pelatih + 25 Pemain Tim Utama

  const seenCoachIds = new Set<string>();
  const pooledCoaches: CoachEntity[] = [];

  for (const club of clubs) {
    if (club.coach && !seenCoachIds.has(club.coach.id)) {
      seenCoachIds.add(club.coach.id);
      pooledCoaches.push({ ...club.coach });
    }
  }
  for (const c of extraCoachPool) {
    if (!seenCoachIds.has(c.id)) {
      seenCoachIds.add(c.id);
      pooledCoaches.push({ ...c });
    }
  }
  pooledCoaches.sort((a, b) => b.tacticalRating - a.tacticalRating);

  const seenPlayerIds = new Set<string>();
  const pooledPlayers: DynastyPlayerEntity[] = [];

  for (const club of clubs) {
    for (const p of club.roster) {
      if (!seenPlayerIds.has(p.id)) {
        seenPlayerIds.add(p.id);
        pooledPlayers.push({
          ...p,
          injuryMatchesRemaining: 0,
          yellowCardsAccumulated: 0,
          suspendedMatchesRemaining: 0,
          stamina: 96,
        });
      }
    }
  }
  pooledPlayers.sort(
    (a, b) => b.overall - a.overall || b.potential - a.potential
  );

  const shuffledClubs = [...clubs].sort((a, b) => {
    const hashA =
      (a.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 19 +
        seedOffset) %
      101;
    const hashB =
      (b.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 19 +
        seedOffset) %
      101;
    return hashA - hashB;
  });

  const pickOrder: InauguralDraftPickSlot[] = [];
  let counter = 1;
  for (let r = 1; r <= totalRounds; r++) {
    const order = r % 2 === 1 ? shuffledClubs : [...shuffledClubs].reverse();
    order.forEach((club, idx) => {
      pickOrder.push({
        overallPick: counter,
        round: r,
        pickInRound: idx + 1,
        clubId: club.id,
        clubName: club.name,
      });
      counter += 1;
    });
  }

  const clearedClubs: ClubEntity[] = clubs.map((club) => ({
    ...club,
    coach: null,
    roster: [],
    finances: {
      ...club.finances,
      deadCapPenalty: 0,
      mleRemaining: CBA_CONSTANTS.MLE_NON_TAXPAYER,
      isHardCappedAtFirstApron: false,
    },
  }));

  return {
    isActive: true,
    seasonYear,
    totalRounds,
    clubs: clearedClubs,
    availableCoaches: pooledCoaches,
    availablePlayers: pooledPlayers,
    pickOrder,
    currentPickIndex: 0,
    draftLogs: [],
  };
}

/**
 * 2. MENGHASILKAN DAFTAR KANDIDAT TERFILTER PER POSISI SPESIFIK
 * (Semua / Pelatih / GK / CB / LB / RB / CDM / CM / CAM / LW / RW / ST)
 */
export function getFilteredDraftCandidatesByExactPosition(params: {
  session: InauguralDraftSession;
  filter: ExactDraftPositionFilter;
  sortBy: DraftSortOption;
  searchQuery?: string;
}): FantasyDraftCandidate[] {
  const { session, filter, sortBy, searchQuery = '' } = params;
  const currentRound =
    session.pickOrder[session.currentPickIndex]?.round ?? 1;
  const q = searchQuery.trim().toLowerCase();

  const coachCandidates: FantasyDraftCandidate[] =
    filter === 'ALL' || filter === 'COACH'
      ? session.availableCoaches.map((c) => ({
          kind: 'COACH',
          id: c.id,
          name: c.name,
          age: c.age,
          roleLabel: 'Pelatih Kepala',
          category: 'COACH',
          primaryRating: c.tacticalRating,
          secondaryRating: c.playerDevelopment,
          philosophyOrStyle: `${c.preferredPhilosophy} (${c.preferredFormation})`,
          coachData: c,
        }))
      : [];

  const playerCandidates: FantasyDraftCandidate[] =
    filter === 'COACH'
      ? []
      : session.availablePlayers
          .filter((p) =>
            filter === 'ALL'
              ? true
              : matchesExactPositionFilter(p.primaryPosition, filter)
          )
          .map((p) => ({
            kind: 'PLAYER',
            id: p.id,
            name: p.name,
            age: p.age,
            roleLabel: p.primaryPosition,
            category: normalizeExactDraftPosition(p.primaryPosition),
            primaryRating: p.overall,
            secondaryRating: p.potential,
            philosophyOrStyle:
              p.secondaryPositions.length > 0
                ? `Alternatif: ${p.secondaryPositions.join(', ')}`
                : `Posisi Murni ${p.primaryPosition}`,
            playerData: p,
          }));

  let merged = [...coachCandidates, ...playerCandidates];

  if (q) {
    merged = merged.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.roleLabel.toLowerCase().includes(q) ||
        item.philosophyOrStyle.toLowerCase().includes(q)
    );
  }

  merged.sort((a, b) => {
    if (sortBy === 'POTENTIAL') {
      return (
        b.secondaryRating - a.secondaryRating ||
        b.primaryRating - a.primaryRating
      );
    }
    if (sortBy === 'AGE_ASC') {
      return a.age - b.age || b.primaryRating - a.primaryRating;
    }
    if (sortBy === 'SALARY_ASC') {
      const salA =
        a.kind === 'COACH'
          ? a.coachData?.annualSalary ?? 3
          : computeInauguralDraftContract(a.playerData!, currentRound)
              .annualSalary;
      const salB =
        b.kind === 'COACH'
          ? b.coachData?.annualSalary ?? 3
          : computeInauguralDraftContract(b.playerData!, currentRound)
              .annualSalary;
      return salA - salB;
    }
    return (
      b.primaryRating - a.primaryRating ||
      b.secondaryRating - a.secondaryRating
    );
  });

  return merged;
}

export function getFilteredDraftCandidates(params: {
  session: InauguralDraftSession;
  category: DraftFilterCategory;
  sortBy: DraftSortOption;
  searchQuery?: string;
}): FantasyDraftCandidate[] {
  return getFilteredDraftCandidatesByExactPosition({
    session: params.session,
    filter: params.category,
    sortBy: params.sortBy,
    searchQuery: params.searchQuery,
  });
}

/**
 * 3. EKSEKUSI PILIHAN DRAFT (PELATIH MAUPUN PEMAIN)
 */
export function executeFantasyDraftSelection(params: {
  session: InauguralDraftSession;
  candidateKind: 'COACH' | 'PLAYER';
  candidateId: string;
}): {
  success: boolean;
  reason?: string;
  updatedSession: InauguralDraftSession;
} {
  const { session, candidateKind, candidateId } = params;

  if (
    !session.isActive ||
    session.currentPickIndex >= session.pickOrder.length
  ) {
    return {
      success: false,
      reason: 'Seluruh putaran draft telah selesai.',
      updatedSession: session,
    };
  }

  const slot = session.pickOrder[session.currentPickIndex];
  const clubIdx = session.clubs.findIndex((c) => c.id === slot.clubId);
  if (clubIdx === -1) {
    return {
      success: false,
      reason: 'Klub tidak ditemukan.',
      updatedSession: session,
    };
  }

  const club = session.clubs[clubIdx];
  const roundsLeftIncludingThis = session.totalRounds - slot.round + 1;
  const needsCoach = club.coach === null;

  // A. Jika memilih Pelatih Kepala
  if (candidateKind === 'COACH') {
    if (!needsCoach) {
      return {
        success: false,
        reason: `Klub Anda sudah memiliki Pelatih Kepala (${club.coach?.name}). Pilih pemain untuk melengkapi skuad.`,
        updatedSession: session,
      };
    }
    const coach = session.availableCoaches.find((c) => c.id === candidateId);
    if (!coach) {
      return {
        success: false,
        reason: 'Pelatih tersebut sudah direkrut klub lain.',
        updatedSession: session,
      };
    }

    const updatedClubs = [...session.clubs];
    updatedClubs[clubIdx] = {
      ...club,
      coach: { ...coach, contractYearsRemaining: 3 },
    };

    const nextIdx = session.currentPickIndex + 1;
    return {
      success: true,
      updatedSession: {
        ...session,
        isActive: nextIdx < session.pickOrder.length,
        clubs: updatedClubs,
        availableCoaches: session.availableCoaches.filter(
          (c) => c.id !== candidateId
        ),
        currentPickIndex: nextIdx,
        draftLogs: [
          {
            overallPick: slot.overallPick,
            round: slot.round,
            clubId: club.id,
            clubName: club.name,
            pickedName: coach.name,
            roleLabel: 'Pelatih Kepala',
            rating: coach.tacticalRating,
            assignedSalary: coach.annualSalary,
          },
          ...session.draftLogs,
        ].slice(0, 60),
      },
    };
  }

  // B. Jika memilih Pemain
  if (club.roster.length >= 25) {
    return {
      success: false,
      reason:
        'Kuota 25 pemain Tim Utama sudah penuh. Anda wajib memilih Pelatih Kepala di putaran terakhir ini.',
      updatedSession: session,
    };
  }

  if (needsCoach && roundsLeftIncludingThis <= 1) {
    return {
      success: false,
      reason:
        'Ini adalah putaran terakhir dan klub Anda belum memiliki Pelatih Kepala. Aktifkan filter Pelatih untuk memilih pelatih.',
      updatedSession: session,
    };
  }

  const player = session.availablePlayers.find((p) => p.id === candidateId);
  if (!player) {
    return {
      success: false,
      reason: 'Pemain tersebut sudah dipilih klub lain.',
      updatedSession: session,
    };
  }

  const currentGkCount = club.roster.filter(
    (p) => p.primaryPosition === 'GK'
  ).length;
  const gksNeeded = Math.max(0, 2 - currentGkCount);
  const playerSlotsLeftIncludingThis =
    roundsLeftIncludingThis - (needsCoach ? 1 : 0);

  if (
    gksNeeded >= playerSlotsLeftIncludingThis &&
    player.primaryPosition !== 'GK'
  ) {
    return {
      success: false,
      reason: `Wajib memilih Kiper: Skuad baru memiliki ${currentGkCount}/2 kiper di sisa ${playerSlotsLeftIncludingThis} slot pemain.`,
      updatedSession: session,
    };
  }

  const assignedContract = computeInauguralDraftContract(player, slot.round);
  const usedNumbers = new Set(club.roster.map((p) => p.shirtNumber));
  let shirtNumber = player.primaryPosition === 'GK' ? 1 : 2;
  while (usedNumbers.has(shirtNumber)) shirtNumber += 1;

  const updatedClubs = [...session.clubs];
  updatedClubs[clubIdx] = {
    ...club,
    roster: [
      ...club.roster,
      { ...player, shirtNumber, contract: assignedContract },
    ],
  };

  const nextIdx = session.currentPickIndex + 1;
  return {
    success: true,
    updatedSession: {
      ...session,
      isActive: nextIdx < session.pickOrder.length,
      clubs: updatedClubs,
      availablePlayers: session.availablePlayers.filter(
        (p) => p.id !== candidateId
      ),
      currentPickIndex: nextIdx,
      draftLogs: [
        {
          overallPick: slot.overallPick,
          round: slot.round,
          clubId: club.id,
          clubName: club.name,
          pickedName: player.name,
          roleLabel: player.primaryPosition,
          rating: player.overall,
          assignedSalary: assignedContract.annualSalary,
        },
        ...session.draftLogs,
      ].slice(0, 60),
    },
  };
}

/**
 * 4. PILIHAN OTOMATIS AI / AUTO-DRAFT (MEMILIH PELATIH & 25 PEMAIN SECARA SEIMBANG)
 */
export function pickSmartFantasyAssetForClub(
  club: ClubEntity,
  session: InauguralDraftSession,
  currentRound: number
): { kind: 'COACH' | 'PLAYER'; id: string } | null {
  const roundsLeft = session.totalRounds - currentRound + 1;
  const needsCoach = club.coach === null;

  // AI mengambil pelatih top di putaran 3-6 atau wajib di putaran terakhir jika belum punya pelatih
  if (
    needsCoach &&
    session.availableCoaches.length > 0 &&
    (roundsLeft <= 1 ||
      (currentRound >= 3 &&
        session.availableCoaches[0].tacticalRating >= 84) ||
      currentRound >= 8)
  ) {
    // Prioritaskan pelatih yang filosofinya cocok dengan filosofi klub
    const matchingCoach =
      session.availableCoaches
        .slice(0, 5)
        .find((c) => c.preferredPhilosophy === club.clubDNA) ??
      session.availableCoaches[0];
    return { kind: 'COACH', id: matchingCoach.id };
  }

  if (session.availablePlayers.length === 0) return null;

  const gkCount = club.roster.filter((p) => p.primaryPosition === 'GK').length;
  const defCount = club.roster.filter((p) =>
    ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(p.primaryPosition)
  ).length;
  const midCount = club.roster.filter((p) =>
    ['CDM', 'CM', 'CAM'].includes(p.primaryPosition)
  ).length;
  const fwdCount = club.roster.filter((p) =>
    ['ST', 'CF', 'LW', 'RW'].includes(p.primaryPosition)
  ).length;

  const playerSlotsLeft = roundsLeft - (needsCoach ? 1 : 0);
  if (2 - gkCount >= playerSlotsLeft) {
    const bestGk = session.availablePlayers.find(
      (p) => p.primaryPosition === 'GK'
    );
    if (bestGk) return { kind: 'PLAYER', id: bestGk.id };
  }

  let bestPlayer = session.availablePlayers[0];
  let bestScore = -999;

  for (const cand of session.availablePlayers.slice(0, 12)) {
    const pos = cand.primaryPosition;
    let bonus = 0;
    if (pos === 'GK')
      bonus = gkCount === 0 && currentRound >= 7 ? 12 : gkCount < 3 ? 3 : -40;
    else if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos))
      bonus = defCount < 8 ? 7 : -8;
    else if (['CDM', 'CM', 'CAM'].includes(pos)) bonus = midCount < 8 ? 7 : -8;
    else if (['ST', 'CF', 'LW', 'RW'].includes(pos))
      bonus = fwdCount < 6 ? 8 : -8;

    const score = cand.overall + bonus;
    if (score > bestScore) {
      bestScore = score;
      bestPlayer = cand;
    }
  }

  return { kind: 'PLAYER', id: bestPlayer.id };
}

export function simulateFantasyDraftUntilUserTurn(params: {
  session: InauguralDraftSession;
  userClubId: string;
}): InauguralDraftSession {
  let current = params.session;
  while (
    current.isActive &&
    current.currentPickIndex < current.pickOrder.length
  ) {
    const slot = current.pickOrder[current.currentPickIndex];
    if (slot.clubId === params.userClubId) break;
    const club = current.clubs.find((c) => c.id === slot.clubId);
    if (!club) break;
    const pick = pickSmartFantasyAssetForClub(club, current, slot.round);
    if (!pick) break;
    const res = executeFantasyDraftSelection({
      session: current,
      candidateKind: pick.kind,
      candidateId: pick.id,
    });
    if (!res.success) break;
    current = res.updatedSession;
  }
  return current;
}

export function autoCompleteFantasyDraft(
  session: InauguralDraftSession
): InauguralDraftSession {
  let current = session;
  while (
    current.isActive &&
    current.currentPickIndex < current.pickOrder.length
  ) {
    const slot = current.pickOrder[current.currentPickIndex];
    const club = current.clubs.find((c) => c.id === slot.clubId);
    if (!club) break;
    const pick = pickSmartFantasyAssetForClub(club, current, slot.round);
    if (!pick) break;
    const res = executeFantasyDraftSelection({
      session: current,
      candidateKind: pick.kind,
      candidateId: pick.id,
    });
    if (!res.success) break;
    current = res.updatedSession;
  }
  return current;
}

export function distributeReservePoolViaAutoDraft(
  clubs: ClubEntity[]
): ClubEntity[] {
  if (clubs.length === 0) return clubs;
  const pool = buildRealReserveDraftPoolFromAllClubs(clubs).sort(
    (a, b) => b.potential - a.potential || b.overall - a.overall
  );
  const remaining = [...pool];
  const assignedByClubId: Record<string, DynastyPlayerEntity[]> = {};
  for (const club of clubs) {
    assignedByClubId[club.id] = [];
  }

  const pickBestForReserveClub = (
    current: DynastyPlayerEntity[]
  ): DynastyPlayerEntity | null => {
    if (remaining.length === 0) return null;
    const gkCount = current.filter((p) => p.primaryPosition === 'GK').length;
    const defCount = current.filter((p) =>
      ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(p.primaryPosition)
    ).length;
    const midCount = current.filter((p) =>
      ['CDM', 'CM', 'CAM'].includes(p.primaryPosition)
    ).length;
    const fwdCount = current.filter((p) =>
      ['ST', 'CF', 'LW', 'RW'].includes(p.primaryPosition)
    ).length;

    let desiredCat: 'GK' | 'DEF' | 'MID' | 'FWD' | null = null;
    if (gkCount < 2) desiredCat = 'GK';
    else if (defCount < 6) desiredCat = 'DEF';
    else if (midCount < 6) desiredCat = 'MID';
    else if (fwdCount < 4) desiredCat = 'FWD';

    let chosenIdx = -1;
    if (desiredCat) {
      chosenIdx = remaining.findIndex(
        (p) => mapPositionToArea(p.primaryPosition) === desiredCat
      );
    }
    if (chosenIdx === -1) {
      chosenIdx = 0;
    }
    const [picked] = remaining.splice(chosenIdx, 1);
    return picked ?? null;
  };

  for (let round = 1; round <= 18; round++) {
    const order = round % 2 === 1 ? clubs : [...clubs].reverse();
    for (const club of order) {
      const picked = pickBestForReserveClub(assignedByClubId[club.id]);
      if (picked) {
        assignedByClubId[club.id].push({
          ...picked,
          id: `res_${club.id}_${assignedByClubId[club.id].length + 1}`,
          shirtNumber: 30 + assignedByClubId[club.id].length,
        });
      }
    }
  }

  return clubs.map((club) => ({
    ...club,
    reserveAcademyRoster: assignedByClubId[club.id] ?? [],
  }));
}

export function finalizeFantasyDraftToSeason(
  session: InauguralDraftSession
): {
  readyClubs: ClubEntity[];
  initialFreeAgents: FreeAgentListing[];
} {
  const undraftedPlayers = session.availablePlayers.map((p) => ({
    ...p,
    position: p.primaryPosition,
  }));
  const readyClubsWithReserves = distributeReservePoolViaAutoDraft(
    session.clubs
  );
  return {
    readyClubs: readyClubsWithReserves,
    initialFreeAgents: buildOpenFreeAgentPool(
      undraftedPlayers,
      session.seasonYear
    ),
  };
}
