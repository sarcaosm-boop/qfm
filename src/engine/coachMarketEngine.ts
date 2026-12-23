// ============================================================================
// Bursa Pelatih Engine — Kontrak, Pemecatan, Pelatih Menganggur & Rotasi AI
// - Pelatih menganggur (termasuk 25 pelatih baru & pelatih yang dipecat)
//   bisa dikontrak oleh klub user maupun klub AI.
// - Klub user dan klub AI sama-sama dapat memecat pelatih.
// - Jika klub user sementara tanpa pelatih utama, asisten pelatih sementara
//   (interim) mengambil alih agar pertandingan tetap berjalan aman.
// ============================================================================

import type { Coach, Player } from './quantumEngine';
import type { ClubState, LeagueStandingRow } from './seasonEngine';
import type { PublishedMediaNewsItem } from '../data/mediaNews100Catalog';
import { ensureFreeAgentCoachesSeeded } from '../data/freeAgentCoaches25';

export type CoachMarketEventType = 'HIRED' | 'FIRED' | 'INTERIM_ASSIGNED';

export interface CoachMarketEventRecord {
  id: string;
  week: number;
  season: number;
  clubId: string;
  clubName: string;
  coachId: string;
  coachName: string;
  type: CoachMarketEventType;
  isUserClub: boolean;
  feeMillions: number;
  reason: string;
}

export const INTERIM_COACH_PREFIX = 'coach_interim_';
export const AI_COACH_FIRE_COOLDOWN_WEEKS = 6;
export const MAX_COACH_MARKET_HISTORY = 40;

function seededFloat(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function isInterimCoach(coach?: Coach | null): boolean {
  if (!coach) return true;
  return Boolean(coach.isInterim || coach.id.startsWith(INTERIM_COACH_PREFIX));
}

export function createInterimCoachForClub(club: ClubState): Coach {
  const id = `${INTERIM_COACH_PREFIX}${club.id}`;
  return {
    id,
    name: `Asisten Pelatih (${club.shortName})`,
    nationality: 'International',
    age: 42,
    rating: 68,
    tacticalRating: 66,
    playerDevelopment: 65,
    aggressionRating: 50,
    preferredPhilosophy: 'Stabilisasi Sementara',
    preferredFormations: [club.formationId || '4-2-3-1'],
    preferredTactic: club.tacticId || 'counter_attack',
    annualSalary: 0,
    contractYearsRemaining: 0,
    currentClubId: club.id,
    isUnemployed: false,
    isInterim: true,
    careerNote: 'Mengambil alih tim secara sementara sambil menunggu penunjukan pelatih kepala baru.',
    traits: [],
  };
}

export function getActiveCoachClubMap(
  clubs: Record<string, ClubState>
): Record<string, ClubState> {
  const map: Record<string, ClubState> = {};
  for (const club of Object.values(clubs)) {
    if (club.coachId) {
      map[club.coachId] = club;
    }
  }
  return map;
}

export function getUnemployedCoaches(
  coaches: Record<string, Coach>,
  clubs: Record<string, ClubState>
): Coach[] {
  const clubByCoachId = getActiveCoachClubMap(clubs);
  return Object.values(coaches)
    .filter((c) => !isInterimCoach(c) && !clubByCoachId[c.id])
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
}

export function computeCoachAnnualSalary(coach: Coach): number {
  if (typeof coach.annualSalary === 'number' && coach.annualSalary > 0) {
    return Number(coach.annualSalary.toFixed(2));
  }
  const base = Math.max(1.2, (coach.rating - 68) * 0.44);
  return Number(clamp(base, 1.2, 13.5).toFixed(2));
}

export function computeCoachSeveranceFee(coach?: Coach | null): number {
  if (!coach || isInterimCoach(coach)) return 0;
  const salary = computeCoachAnnualSalary(coach);
  const years = clamp(coach.contractYearsRemaining ?? 1, 0.5, 4);
  return Number((salary * years * 0.55).toFixed(2));
}

export function computeCoachSigningFee(coach: Coach, contractYears = 2): number {
  if (isInterimCoach(coach)) return 0;
  const salary = computeCoachAnnualSalary(coach);
  const years = clamp(contractYears, 1, 4);
  return Number((salary * (0.35 + years * 0.12)).toFixed(2));
}

export function computeCoachBuyoutFee(coach?: Coach | null): number {
  if (!coach || isInterimCoach(coach) || !coach.currentClubId) return 0;
  const salary = computeCoachAnnualSalary(coach);
  const years = clamp(coach.contractYearsRemaining ?? 1.5, 0.5, 4);
  return Number((salary * years * 0.85).toFixed(2));
}

export function getEmployedPoachableCoaches(
  coaches: Record<string, Coach>,
  clubs: Record<string, ClubState>,
  excludeClubId: string
): Array<{ coach: Coach; club: ClubState; buyoutFee: number }> {
  const results: Array<{ coach: Coach; club: ClubState; buyoutFee: number }> = [];
  for (const club of Object.values(clubs)) {
    if (club.id === excludeClubId || !club.coachId) continue;
    const coach = coaches[club.coachId];
    if (!coach || isInterimCoach(coach)) continue;
    results.push({
      coach,
      club,
      buyoutFee: computeCoachBuyoutFee({ ...coach, currentClubId: club.id }),
    });
  }
  return results.sort((a, b) => b.coach.rating - a.coach.rating);
}

export function computeCoachSquadTacticalFit(
  coach: Coach,
  squadPlayers: Player[]
): { fitPercent: number; label: string; summary: string } {
  if (squadPlayers.length === 0) {
    return {
      fitPercent: 65,
      label: 'Cukup',
      summary: 'Belum cukup data pemain untuk menilai kecocokan taktik.',
    };
  }
  const avg = (fn: (p: Player) => number) =>
    squadPlayers.reduce((sum, p) => sum + fn(p), 0) / squadPlayers.length;

  const avgPass = avg((p) => p.passing ?? p.overall ?? p.baseOvr);
  const avgPace = avg((p) => p.pace ?? p.overall ?? p.baseOvr);
  const avgDef = avg((p) => p.defending ?? p.overall ?? p.baseOvr);
  const avgDrib = avg((p) => p.dribbling ?? p.overall ?? p.baseOvr);
  const avgPhys = avg((p) => p.physical ?? p.overall ?? p.baseOvr);
  const avgVis = avg((p) => p.vision ?? p.overall ?? p.baseOvr);

  const tac = String(coach.preferredTactic || '').toLowerCase();
  let rawScore = 66;
  let focusLabel = 'keseimbangan tim';

  if (tac.includes('tiki') || tac.includes('overload')) {
    rawScore = avgPass * 0.45 + avgVis * 0.35 + avgDrib * 0.2;
    focusLabel = 'operan & visi lini tengah';
  } else if (tac.includes('gegen') || tac.includes('high_line')) {
    rawScore = avgPace * 0.4 + avgPhys * 0.35 + avgDef * 0.25;
    focusLabel = 'kecepatan & tekanan tinggi';
  } else if (tac.includes('counter') || tac.includes('wing')) {
    rawScore = avgPace * 0.45 + avgDrib * 0.35 + avgPass * 0.2;
    focusLabel = 'transisi cepat & sayap';
  } else if (tac.includes('bus') || tac.includes('catenaccio')) {
    rawScore = avgDef * 0.55 + avgPhys * 0.3 + avgPass * 0.15;
    focusLabel = 'kedisiplinan bertahan';
  } else {
    rawScore = (avgPass + avgPace + avgDef + avgDrib + avgPhys) / 5;
  }

  const fitPercent = Math.round(clamp(rawScore * 1.05 - 4, 38, 98));
  const label =
    fitPercent >= 82
      ? 'Sangat Cocok'
      : fitPercent >= 70
        ? 'Cocok'
        : fitPercent >= 58
          ? 'Adaptasi Sedang'
          : 'Kurang Cocok';

  return {
    fitPercent,
    label,
    summary: `Kecocokan pada ${focusLabel}.`,
  };
}

export function computeCoachClubInterest(
  coach: Coach,
  club: ClubState,
  leagueRank = 10
): {
  interested: boolean;
  prestigeScore: number;
  requiredSalaryMultiplier: number;
  reason: string;
} {
  const tierBase =
    club.marketTier === 'ELITE'
      ? 88
      : club.marketTier === 'CONTENDER'
        ? 78
        : club.marketTier === 'MID_TABLE'
          ? 68
          : 58;
  const rankBonus = clamp((11 - leagueRank) * 1.1, -9, 10);
  const fanBonus = clamp(((club.supporterFanaticism ?? 70) - 65) * 0.18, -3, 6);
  const prestigeScore = Math.round(clamp(tierBase + rankBonus + fanBonus, 40, 99));

  const gap = coach.rating - prestigeScore;
  if (gap >= 16) {
    return {
      interested: false,
      prestigeScore,
      requiredSalaryMultiplier: 1.4,
      reason: `Reputasi klub (${prestigeScore}) belum sepadan dengan ambisi ${coach.name} (Rating ${coach.rating}).`,
    };
  }
  if (gap >= 8) {
    return {
      interested: true,
      prestigeScore,
      requiredSalaryMultiplier: 1.2,
      reason: 'Tertarik namun meminta premi reputasi (+20% gaji/kontrak).',
    };
  }
  return {
    interested: true,
    prestigeScore,
    requiredSalaryMultiplier: 1.0,
    reason: 'Tertarik memimpin proyek klub ini.',
  };
}

export function fireClubCoach(params: {
  club: ClubState;
  coach: Coach | undefined;
  coaches: Record<string, Coach>;
  players: Record<string, Player>;
  calendarWeek: number;
  season: number;
  reason?: string;
  isUserClub: boolean;
}): {
  ok: boolean;
  error?: string;
  updatedClub: ClubState;
  updatedCoaches: Record<string, Coach>;
  updatedPlayers: Record<string, Player>;
  severanceFee: number;
  events: CoachMarketEventRecord[];
} {
  const {
    club,
    coach,
    coaches,
    players,
    calendarWeek,
    season,
    isUserClub,
  } = params;

  if (!coach || isInterimCoach(coach)) {
    return {
      ok: false,
      error: 'Saat ini klub belum memiliki pelatih kepala tetap untuk diberhentikan.',
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      severanceFee: 0,
      events: [],
    };
  }

  const severanceFee = computeCoachSeveranceFee(coach);
  const currentCash = club.finances?.treasuryCash ?? 25;
  const nextCash = Number(Math.max(0, currentCash - severanceFee).toFixed(2));

  const nextCoaches: Record<string, Coach> = { ...coaches };
  nextCoaches[coach.id] = {
    ...coach,
    currentClubId: null,
    isUnemployed: true,
    contractYearsRemaining: 0,
    lastClubId: club.id,
    lastFiredWeek: calendarWeek,
  };

  const interim = createInterimCoachForClub(club);
  nextCoaches[interim.id] = interim;

  const updatedAtmosphere = club.atmosphere
    ? {
        ...club.atmosphere,
        boardTrust: clamp((club.atmosphere.boardTrust ?? 65) - (isUserClub ? 4 : 0), 15, 100),
        supporterMood: clamp((club.atmosphere.supporterMood ?? 65) + (isUserClub ? -2 : 4), 15, 100),
      }
    : undefined;

  const updatedClub: ClubState = {
    ...club,
    coachId: interim.id,
    finances: club.finances
      ? {
          ...club.finances,
          treasuryCash: nextCash,
        }
      : club.finances,
    atmosphere: updatedAtmosphere ?? club.atmosphere,
  };

  // Sedikit guncangan moral pemain akibat pergantian pelatih
  const updatedPlayers: Record<string, Player> = { ...players };
  const squadIds = [...club.startingXI, ...club.bench];
  for (const pid of squadIds) {
    const p = updatedPlayers[pid];
    if (!p) continue;
    updatedPlayers[pid] = {
      ...p,
      morale: clamp((p.morale ?? 68) - 3, 25, 100),
    };
  }

  const reason =
    params.reason ??
    (isUserClub
      ? 'Keputusan strategis manajemen klub.'
      : 'Evaluasi performa tim dan target klasemen liga.');

  const events: CoachMarketEventRecord[] = [
    {
      id: `cm_fire_${club.id}_${coach.id}_s${season}w${calendarWeek}`,
      week: calendarWeek,
      season,
      clubId: club.id,
      clubName: club.name,
      coachId: coach.id,
      coachName: coach.name,
      type: 'FIRED',
      isUserClub,
      feeMillions: severanceFee,
      reason,
    },
  ];

  return {
    ok: true,
    updatedClub,
    updatedCoaches: nextCoaches,
    updatedPlayers,
    severanceFee,
    events,
  };
}

export function hireCoachForClub(params: {
  club: ClubState;
  newCoach: Coach;
  coaches: Record<string, Coach>;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  contractYears: number;
  calendarWeek: number;
  season: number;
  isUserClub: boolean;
  allowPoachBuyout?: boolean;
  clubLeagueRank?: number;
  reason?: string;
}): {
  ok: boolean;
  error?: string;
  updatedClub: ClubState;
  updatedClubsMap?: Record<string, ClubState>;
  updatedCoaches: Record<string, Coach>;
  updatedPlayers: Record<string, Player>;
  totalCost: number;
  signingFee: number;
  severanceFee: number;
  buyoutFee: number;
  events: CoachMarketEventRecord[];
} {
  const {
    club,
    newCoach,
    coaches,
    clubs,
    players,
    calendarWeek,
    season,
    isUserClub,
    allowPoachBuyout = false,
    clubLeagueRank = 10,
  } = params;
  const years = clamp(Math.round(params.contractYears || 2), 1, 4);

  const employedMap = getActiveCoachClubMap(clubs);
  const currentEmployerClub = employedMap[newCoach.id];
  const isPoach = Boolean(
    currentEmployerClub && currentEmployerClub.id !== club.id
  );
  if (isPoach && !allowPoachBuyout) {
    return {
      ok: false,
      error: `${newCoach.name} saat ini sedang terikat kontrak dengan ${currentEmployerClub.name}. Aktifkan opsi tebus kontrak (buyout) untuk membajaknya.`,
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      totalCost: 0,
      signingFee: 0,
      severanceFee: 0,
      buyoutFee: 0,
      events: [],
    };
  }

  if (club.coachId === newCoach.id) {
    return {
      ok: false,
      error: `${newCoach.name} sudah menangani ${club.name}.`,
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      totalCost: 0,
      signingFee: 0,
      severanceFee: 0,
      buyoutFee: 0,
      events: [],
    };
  }

  const interest = computeCoachClubInterest(newCoach, club, clubLeagueRank);
  if (isUserClub && !interest.interested) {
    return {
      ok: false,
      error: interest.reason,
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      totalCost: 0,
      signingFee: 0,
      severanceFee: 0,
      buyoutFee: 0,
      events: [],
    };
  }

  const prevCoach = club.coachId ? coaches[club.coachId] : undefined;
  const severanceFee =
    prevCoach && !isInterimCoach(prevCoach)
      ? computeCoachSeveranceFee(prevCoach)
      : 0;
  const buyoutFee = isPoach
    ? computeCoachBuyoutFee({
        ...newCoach,
        currentClubId: currentEmployerClub.id,
      })
    : 0;
  const signingFee = Number(
    (computeCoachSigningFee(newCoach, years) * interest.requiredSalaryMultiplier).toFixed(2)
  );
  const totalCost = Number((signingFee + severanceFee + buyoutFee).toFixed(2));
  const currentCash = club.finances?.treasuryCash ?? 25;

  if (isUserClub && currentCash < 0 && totalCost > 0) {
    return {
      ok: false,
      error: `Embargo Transfer & Buyout Aktif: kas klub negatif (€${currentCash.toFixed(2)}M). Rekrutmen pelatih berbayar atau buyout (€${totalCost.toFixed(1)}M) dibekukan hingga kas kembali positif.`,
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      totalCost,
      signingFee,
      severanceFee,
      buyoutFee,
      events: [],
    };
  }

  if (isUserClub && currentCash < totalCost) {
    return {
      ok: false,
      error: `Dana kas klub (€${currentCash.toFixed(1)}M) tidak mencukupi total biaya kontrak, pesangon & buyout (€${totalCost.toFixed(1)}M).`,
      updatedClub: club,
      updatedCoaches: coaches,
      updatedPlayers: players,
      totalCost,
      signingFee,
      severanceFee,
      buyoutFee,
      events: [],
    };
  }

  const nextCoaches: Record<string, Coach> = { ...coaches };
  const nextClubs: Record<string, ClubState> = { ...clubs };
  const events: CoachMarketEventRecord[] = [];

  if (isPoach && currentEmployerClub) {
    const employerInterim = createInterimCoachForClub(currentEmployerClub);
    nextCoaches[employerInterim.id] = employerInterim;
    nextClubs[currentEmployerClub.id] = {
      ...currentEmployerClub,
      coachId: employerInterim.id,
      finances: currentEmployerClub.finances
        ? {
            ...currentEmployerClub.finances,
            treasuryCash: Number(
              ((currentEmployerClub.finances.treasuryCash ?? 0) + buyoutFee).toFixed(2)
            ),
          }
        : currentEmployerClub.finances,
    };
    events.push({
      id: `cm_poach_${currentEmployerClub.id}_${newCoach.id}_s${season}w${calendarWeek}`,
      week: calendarWeek,
      season,
      clubId: currentEmployerClub.id,
      clubName: currentEmployerClub.name,
      coachId: newCoach.id,
      coachName: newCoach.name,
      type: 'INTERIM_ASSIGNED',
      isUserClub: false,
      feeMillions: buyoutFee,
      reason: `Dibajak oleh ${club.name} (kompensasi buyout €${buyoutFee.toFixed(1)}M).`,
    });
  }

  if (prevCoach && !isInterimCoach(prevCoach)) {
    nextCoaches[prevCoach.id] = {
      ...prevCoach,
      currentClubId: null,
      isUnemployed: true,
      contractYearsRemaining: 0,
      lastClubId: club.id,
      lastFiredWeek: calendarWeek,
    };
    events.push({
      id: `cm_fire_rep_${club.id}_${prevCoach.id}_s${season}w${calendarWeek}`,
      week: calendarWeek,
      season,
      clubId: club.id,
      clubName: club.name,
      coachId: prevCoach.id,
      coachName: prevCoach.name,
      type: 'FIRED',
      isUserClub,
      feeMillions: severanceFee,
      reason: `Digantikan oleh ${newCoach.name}.`,
    });
  }

  nextCoaches[newCoach.id] = {
    ...newCoach,
    currentClubId: club.id,
    isUnemployed: false,
    isInterim: false,
    contractYearsRemaining: years,
    annualSalary: Number(
      (computeCoachAnnualSalary(newCoach) * interest.requiredSalaryMultiplier).toFixed(2)
    ),
    touchlineBanRemaining: 0,
  };

  const nextCash = Number(Math.max(0, currentCash - totalCost).toFixed(2));
  const updatedAtmosphere = club.atmosphere
    ? {
        ...club.atmosphere,
        boardTrust: clamp(
          (club.atmosphere.boardTrust ?? 65) + (newCoach.rating >= 86 ? 4 : 2),
          15,
          100
        ),
        supporterMood: clamp(
          (club.atmosphere.supporterMood ?? 65) + (newCoach.rating >= 86 ? 5 : 2),
          15,
          100
        ),
      }
    : undefined;

  const updatedClub: ClubState = {
    ...club,
    coachId: newCoach.id,
    finances: club.finances
      ? {
          ...club.finances,
          treasuryCash: nextCash,
        }
      : club.finances,
    atmosphere: updatedAtmosphere ?? club.atmosphere,
  };
  nextClubs[club.id] = updatedClub;

  // Moral skuad terangkat oleh energi pelatih baru
  const updatedPlayers: Record<string, Player> = { ...players };
  const squadIds = [...club.startingXI, ...club.bench];
  const moraleLift = newCoach.rating >= 88 ? 5 : 3;
  for (const pid of squadIds) {
    const p = updatedPlayers[pid];
    if (!p) continue;
    updatedPlayers[pid] = {
      ...p,
      morale: clamp((p.morale ?? 68) + moraleLift, 25, 100),
    };
  }

  events.push({
    id: `cm_hire_${club.id}_${newCoach.id}_s${season}w${calendarWeek}`,
    week: calendarWeek,
    season,
    clubId: club.id,
    clubName: club.name,
    coachId: newCoach.id,
    coachName: newCoach.name,
    type: 'HIRED',
    isUserClub,
    feeMillions: signingFee + buyoutFee,
    reason:
      params.reason ??
      (isPoach
        ? `Tebus kontrak dari ${currentEmployerClub.name} (€${buyoutFee.toFixed(1)}M) selama ${years} tahun.`
        : `Menandatangani kontrak ${years} tahun bersama ${club.name}.`),
  });

  return {
    ok: true,
    updatedClub,
    updatedClubsMap: nextClubs,
    updatedCoaches: nextCoaches,
    updatedPlayers,
    totalCost,
    signingFee,
    severanceFee,
    buyoutFee,
    events,
  };
}

function getExpectedRankForClub(club: ClubState): number {
  const rank = club.initialOvrRank ?? 10;
  return clamp(rank, 1, 20);
}

function pickBestFreeAgentForClub(
  club: ClubState,
  unemployed: Coach[],
  seed: number
): Coach | null {
  if (unemployed.length === 0) return null;
  const cash = club.finances?.treasuryCash ?? 30;
  const isElite = club.marketTier === 'ELITE' || (club.initialOvrRank ?? 10) <= 6;
  const minTargetRating = isElite ? 84 : 78;

  const affordable = unemployed.filter((c) => {
    const fee = computeCoachSigningFee(c, 2);
    // Klub AI tetap boleh merekrut pelatih bebas biaya sedang jika kas ketat
    return fee <= Math.max(cash * 0.65, 5.0);
  });

  const pool = affordable.length > 0 ? affordable : unemployed;
  const preferred = pool
    .filter((c) => c.rating >= minTargetRating)
    .sort((a, b) => {
      const aTacBonus = a.preferredTactic === club.tacticId ? 3 : 0;
      const bTacBonus = b.preferredTactic === club.tacticId ? 3 : 0;
      const aAvoid = a.lastClubId === club.id ? -12 : 0;
      const bAvoid = b.lastClubId === club.id ? -12 : 0;
      return b.rating + bTacBonus + bAvoid - (a.rating + aTacBonus + aAvoid);
    });

  const finalPool = preferred.length > 0 ? preferred.slice(0, 4) : pool.slice(0, 4);
  const idx = Math.floor(seededFloat(seed) * finalPool.length);
  return finalPool[idx] ?? finalPool[0] ?? null;
}

export function runWeeklyAiCoachMarket(params: {
  clubs: Record<string, ClubState>;
  coaches: Record<string, Coach>;
  players: Record<string, Player>;
  standings: LeagueStandingRow[];
  userClubId: string | null;
  calendarWeek: number;
  season: number;
  careerSeed: number;
  lastFiredWeekByClubId?: Record<string, number>;
}): {
  updatedClubs: Record<string, ClubState>;
  updatedCoaches: Record<string, Coach>;
  updatedPlayers: Record<string, Player>;
  updatedLastFiredWeekByClubId: Record<string, number>;
  events: CoachMarketEventRecord[];
  newsItems: PublishedMediaNewsItem[];
} {
  const {
    userClubId,
    calendarWeek,
    season,
    careerSeed,
    standings,
  } = params;

  const updatedClubs: Record<string, ClubState> = { ...params.clubs };
  let updatedCoaches: Record<string, Coach> = ensureFreeAgentCoachesSeeded(
    params.coaches,
    updatedClubs
  );
  let updatedPlayers: Record<string, Player> = { ...params.players };
  const updatedLastFiredWeekByClubId: Record<string, number> = {
    ...(params.lastFiredWeekByClubId ?? {}),
  };
  const events: CoachMarketEventRecord[] = [];

  const rankByClubId = new Map<string, number>();
  standings.forEach((row, idx) => {
    rankByClubId.set(row.clubId, idx + 1);
  });

  // 1) Evaluasi pemecatan AI (maks 1-2 pemecatan per pekan agar realistis)
  let sackingsThisWeek = 0;
  for (const club of Object.values(updatedClubs)) {
    if (sackingsThisWeek >= 2) break;
    if (club.id === userClubId || club.isGamer) continue;

    const currentCoach = club.coachId ? updatedCoaches[club.coachId] : undefined;
    if (!currentCoach || isInterimCoach(currentCoach)) continue;

    const lastFired = updatedLastFiredWeekByClubId[club.id] ?? -99;
    if (calendarWeek - lastFired < AI_COACH_FIRE_COOLDOWN_WEEKS) continue;

    const played = club.stats?.played ?? 0;
    if (played < 6) continue;

    const actualRank = rankByClubId.get(club.id) ?? 10;
    const expectedRank = getExpectedRankForClub(club);
    const rankDeficit = actualRank - expectedRank;
    const winRatio = played > 0 ? (club.stats.won ?? 0) / played : 0.5;
    const boardTrust = club.atmosphere?.boardTrust ?? 65;

    let fireChance = 0;
    if (rankDeficit >= 8 || boardTrust < 36) fireChance = 0.28;
    else if (rankDeficit >= 6 || (winRatio < 0.22 && played >= 9)) fireChance = 0.16;
    else if (rankDeficit >= 4 && winRatio < 0.3) fireChance = 0.08;

    if (fireChance <= 0) continue;

    const roll = seededFloat(
      careerSeed ^ hashStr(`ai_fire_${club.id}_${season}_${calendarWeek}`)
    );
    if (roll < fireChance) {
      const fired = fireClubCoach({
        club,
        coach: currentCoach,
        coaches: updatedCoaches,
        players: updatedPlayers,
        calendarWeek,
        season,
        isUserClub: false,
        reason: `Tekanan direksi akibat posisi peringkat #${actualRank} di bawah ekspektasi klub.`,
      });
      if (fired.ok) {
        updatedClubs[club.id] = fired.updatedClub;
        updatedCoaches = fired.updatedCoaches;
        updatedPlayers = fired.updatedPlayers;
        updatedLastFiredWeekByClubId[club.id] = calendarWeek;
        events.push(...fired.events);
        sackingsThisWeek++;
      }
    }
  }

  // 2) Klub AI yang sedang memakai interim otomatis mencari pelatih menganggur terbaik
  for (const club of Object.values(updatedClubs)) {
    if (club.id === userClubId || club.isGamer) continue;
    const currentCoach = club.coachId ? updatedCoaches[club.coachId] : undefined;
    if (currentCoach && !isInterimCoach(currentCoach)) continue;

    const unemployed = getUnemployedCoaches(updatedCoaches, updatedClubs);
    const candidate = pickBestFreeAgentForClub(
      club,
      unemployed,
      careerSeed ^ hashStr(`ai_hire_${club.id}_${season}_${calendarWeek}`)
    );
    if (!candidate) continue;

    const hired = hireCoachForClub({
      club,
      newCoach: candidate,
      coaches: updatedCoaches,
      clubs: updatedClubs,
      players: updatedPlayers,
      contractYears: candidate.age >= 63 ? 2 : 3,
      calendarWeek,
      season,
      isUserClub: false,
      reason: `Resmi ditunjuk manajemen ${club.name} untuk memimpin proyek tim.`,
    });
    if (hired.ok) {
      updatedClubs[club.id] = hired.updatedClub;
      updatedCoaches = hired.updatedCoaches;
      updatedPlayers = hired.updatedPlayers;
      events.push(...hired.events);
    }
  }

  const newsItems = buildCoachMarketNewsItems(events, calendarWeek, season);

  return {
    updatedClubs,
    updatedCoaches,
    updatedPlayers,
    updatedLastFiredWeekByClubId,
    events,
    newsItems,
  };
}

export function buildCoachMarketNewsItems(
  events: CoachMarketEventRecord[],
  calendarWeek: number,
  season: number
): PublishedMediaNewsItem[] {
  return events.slice(0, 4).map((ev) => {
    const isFire = ev.type === 'FIRED';
    return {
      id: `news_${ev.id}`,
      templateId: isFire ? 'COACH_MARKET_FIRED' : 'COACH_MARKET_HIRED',
      week: calendarWeek,
      outlet: 'BURSA_TRANSFER',
      outletLabel: 'Bursa Pelatih Eropa',
      category: 'TRANSFER_CONTRACT',
      headline: isFire
        ? `${ev.clubName} Resmi Berpisah dengan ${ev.coachName}`
        : `${ev.clubName} Tunjuk ${ev.coachName} sebagai Pelatih Kepala`,
      body: isFire
        ? `Manajemen ${ev.clubName} memutuskan mengakhiri kerja sama dengan ${ev.coachName}. ${ev.reason} Sang pelatih kini berstatus tanpa klub dan terbuka menerima tawaran baru.`
        : `${ev.clubName} resmi mengamankan tanda tangan ${ev.coachName} dari bursa pelatih bebas kontrak. ${ev.reason} (Musim ${season})`,
      consequenceNote: '',
      effect: {},
    };
  });
}
