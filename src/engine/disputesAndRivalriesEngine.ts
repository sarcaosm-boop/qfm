// ============================================================================
// TAHAP 3: INTERNAL CLUB DISPUTES (REALISTIC PROBABILITY) &
//          MULTI-TRIGGER DYNAMIC RIVALRIES ENGINE
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/disputesAndRivalriesEngine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import { FITNESS_THRESHOLDS } from './fitnessSystem';

export type DisputeFactionPair =
  | 'PLAYERS_VS_COACH'
  | 'PLAYERS_VS_MANAGEMENT'
  | 'SUPPORTERS_VS_MANAGEMENT'
  | 'SUPPORTERS_VS_COACH'
  | 'COACH_VS_MANAGEMENT'
  | 'PLAYER_VS_PLAYER';

export interface SilentDisputeEffect {
  moraleDelta?: number;
  boardTrustDelta?: number;
  supporterMoodDelta?: number;
  cashDeltaMillions?: number;
  targetPlayerStaminaDelta?: number;
}

export interface DisputeResolutionOption {
  id: 'A' | 'B' | 'C';
  label: string; // Bahasa sepak bola alami tanpa angka atau teks konsekuensi
  silentEffect: SilentDisputeEffect;
}

export interface InternalDisputeTemplate {
  id: string;
  pair: DisputeFactionPair;
  pairLabel: string;
  title: string;
  description: string; // Token: {club}, {coach}, {player}, {secondary}
  baseWeeklyProbability: number; // Probabilitas wajar: 0.03 - 0.07
  cooldownWeeks: number;
  conditionCheck: (ctx: DisputeEvaluationContext) => boolean;
  options: DisputeResolutionOption[];
  weeklyUnresolvedDrain: SilentDisputeEffect;
}

export interface ActiveInternalDispute {
  id: string;
  templateId: string;
  pair: DisputeFactionPair;
  pairLabel: string;
  title: string;
  renderedDescription: string;
  startedWeek: number;
  weeksActive: number;
  involvedPlayerId?: string;
  involvedPlayerName?: string;
  options: DisputeResolutionOption[];
  weeklyUnresolvedDrain: SilentDisputeEffect;
}

export interface DisputeEvaluationContext {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  payroll: number;
  morale: number;
  boardTrust: number;
  supporterMood: number;
  benchedSeniorOrStar?: DynastyPlayerEntity;
  hotheadOrRivalPlayer?: DynastyPlayerEntity;
}

// ============================================================================
// 1. KATALOG 12 SKENARIO PERSELISIHAN INTERNAL (6 JALUR ANTAR-ELEMEN KLUB)
// ============================================================================
export const INTERNAL_DISPUTE_CATALOG: InternalDisputeTemplate[] = [
  // --- 1. PEMAIN VS PELATIH ---
  {
    id: 'DSP_01',
    pair: 'PLAYERS_VS_COACH',
    pairLabel: 'Pemain & Pelatih',
    title: 'Ketidakpuasan Peran Taktik di Ruang Ganti',
    description:
      '{player} mempertanyakan instruksi posisi dan porsi bermainnya kepada {coach} setelah merasa peran terbarunya membatasi kontribusinya bagi {club}.',
    baseWeeklyProbability: 0.045,
    cooldownWeeks: 16,
    conditionCheck: (ctx) =>
      ctx.morale < 64 && Boolean(ctx.benchedSeniorOrStar),
    options: [
      {
        id: 'A',
        label: 'Adakan diskusi taktik empat mata untuk menyelaraskan perannya di lapangan',
        silentEffect: { moraleDelta: 4, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Tegaskan kebutuhan kolektif tim di atas preferensi individu',
        silentEffect: { moraleDelta: -2, boardTrustDelta: 2 },
      },
      {
        id: 'C',
        label: 'Beri kesempatan pembuktian pada laga berikutnya',
        silentEffect: { moraleDelta: 3, targetPlayerStaminaDelta: 3 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -2 },
  },
  {
    id: 'DSP_02',
    pair: 'PLAYERS_VS_COACH',
    pairLabel: 'Pemain & Pelatih',
    title: 'Keluhan Beban Intensitas Latihan Pekan Ini',
    description:
      'Sejumlah pemain inti menyampaikan kepada {coach} bahwa porsi latihan fisik belakangan ini terasa terlalu berat di tengah jadwal kompetisi.',
    baseWeeklyProbability: 0.04,
    cooldownWeeks: 18,
    conditionCheck: (ctx) =>
      ctx.calendarWeek >= 10 &&
      ctx.userClub.roster.filter(
        (p) => p.stamina < FITNESS_THRESHOLDS.LOW_STAMINA_ALERT_THRESHOLD
      ).length >= 4,
    options: [
      {
        id: 'A',
        label: 'Turunkan intensitas latihan dan perbanyak sesi pemulihan kebugaran',
        silentEffect: { moraleDelta: 4, targetPlayerStaminaDelta: 6 },
      },
      {
        id: 'B',
        label: 'Pertahankan standar latihan demi menjaga ketahanan akhir pertandingan',
        silentEffect: { moraleDelta: -2, boardTrustDelta: 1 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -1, targetPlayerStaminaDelta: -2 },
  },

  // --- 2. PEMAIN VS MANAJEMEN ---
  {
    id: 'DSP_03',
    pair: 'PLAYERS_VS_MANAGEMENT',
    pairLabel: 'Pemain & Manajemen',
    title: 'Gesekan Struktur Bonus & Kontrak Skuad',
    description:
      'Perwakilan pemain inti meminta kejelasan dari jajaran manajemen {club} mengenai penyesuaian insentif performa musim ini.',
    baseWeeklyProbability: 0.035,
    cooldownWeeks: 20,
    conditionCheck: (ctx) =>
      ctx.calendarWeek >= 14 && (ctx.payroll > 84 || ctx.boardTrust < 60),
    options: [
      {
        id: 'A',
        label: 'Setujui penyesuaian bonus kolektif dari kas operasional klub',
        silentEffect: {
          cashDeltaMillions: -0.45,
          moraleDelta: 5,
          boardTrustDelta: -1,
        },
      },
      {
        id: 'B',
        label: 'Dukung kebijakan anggaran manajemen dan minta skuad fokus ke klasemen',
        silentEffect: { boardTrustDelta: 3, moraleDelta: -3 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -2, boardTrustDelta: -1 },
  },
  {
    id: 'DSP_04',
    pair: 'PLAYERS_VS_MANAGEMENT',
    pairLabel: 'Pemain & Manajemen',
    title: 'Keresahan Pemain atas Kebijakan Registrasi Skuad',
    description:
      '{player} merasa kurang mendapat kepastian dari manajemen {club} terkait rencana jangka panjang klub terhadap posisinya.',
    baseWeeklyProbability: 0.035,
    cooldownWeeks: 18,
    conditionCheck: (ctx) =>
      ctx.morale < 62 && Boolean(ctx.benchedSeniorOrStar),
    options: [
      {
        id: 'A',
        label: 'Jamin bahwa ia tetap masuk dalam rencana utama musim berjalan',
        silentEffect: { moraleDelta: 4 },
      },
      {
        id: 'B',
        label: 'Serahkan evaluasi penuh pada performa latihan dan laga resmi',
        silentEffect: { boardTrustDelta: 2, moraleDelta: -1 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -2 },
  },

  // --- 3. SUPORTER VS MANAJEMEN ---
  {
    id: 'DSP_05',
    pair: 'SUPPORTERS_VS_MANAGEMENT',
    pairLabel: 'Suporter & Manajemen',
    title: 'Protes Tribun Terhadap Kebijakan Belanja Klub',
    description:
      'Kelompok suporter {club} menyuarakan kritik terbuka kepada direksi karena menilai ambisi penguatan skuad belum sejalan dengan ekspektasi tribun.',
    baseWeeklyProbability: 0.04,
    cooldownWeeks: 20,
    conditionCheck: (ctx) =>
      ctx.supporterMood < 54 && ctx.leagueRank >= 10 && ctx.calendarWeek >= 11,
    options: [
      {
        id: 'A',
        label: 'Jembatani dialog terbuka antara perwakilan suporter dan direksi',
        silentEffect: { supporterMoodDelta: 4, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Ajak suporter fokus memberi dukungan penuh di stadion pada laga berikut',
        silentEffect: { supporterMoodDelta: 2, moraleDelta: 1 },
      },
    ],
    weeklyUnresolvedDrain: { supporterMoodDelta: -2, cashDeltaMillions: -0.15 },
  },
  {
    id: 'DSP_06',
    pair: 'SUPPORTERS_VS_MANAGEMENT',
    pairLabel: 'Suporter & Manajemen',
    title: 'Ketegangan Tribun Soal Akses Tiket & Atmosfer Stadion',
    description:
      'Komunitas pendukung setia {club} menyampaikan keberatan atas kebijakan distribusi tiket laga kandang bulan ini.',
    baseWeeklyProbability: 0.03,
    cooldownWeeks: 24,
    conditionCheck: (ctx) => ctx.supporterMood < 56 && ctx.calendarWeek >= 8,
    options: [
      {
        id: 'A',
        label: 'Dukung aspirasi tribun dan rekomendasikan perbaikan kuota pendukung',
        silentEffect: {
          supporterMoodDelta: 5,
          boardTrustDelta: -1,
          cashDeltaMillions: -0.10,
        },
      },
      {
        id: 'B',
        label: 'Pertahankan kebijakan operasional klub yang berlaku saat ini',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: -2 },
      },
    ],
    weeklyUnresolvedDrain: { supporterMoodDelta: -2 },
  },

  // --- 4. SUPORTER VS PELATIH ---
  {
    id: 'DSP_07',
    pair: 'SUPPORTERS_VS_COACH',
    pairLabel: 'Suporter & Pelatih',
    title: 'Sorakan Kritik Tribun Terhadap Pendekatan Taktik',
    description:
      'Sebagian pendukung {club} mempertanyakan pemilihan susunan pemain dan gaya bermain {coach} setelah hasil kurang memuaskan belakangan ini.',
    baseWeeklyProbability: 0.045,
    cooldownWeeks: 16,
    conditionCheck: (ctx) =>
      ctx.supporterMood < 55 && (ctx.lossStreak >= 2 || ctx.leagueRank >= 12),
    options: [
      {
        id: 'A',
        label: 'Terapkan pendekatan lebih menyerang dan proaktif pada laga kandang berikut',
        silentEffect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Pertahankan keyakinan taktik Anda demi stabilitas pertahanan tim',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: -2 },
      },
    ],
    weeklyUnresolvedDrain: { supporterMoodDelta: -2, moraleDelta: -1 },
  },
  {
    id: 'DSP_08',
    pair: 'SUPPORTERS_VS_COACH',
    pairLabel: 'Suporter & Pelatih',
    title: 'Desakan Tribun Memainkan Talenta Muda Binaan',
    description:
      'Suporter {club} mendesak {coach} memberi panggung lebih besar bagi pemain muda binaan klub di pertandingan resmi.',
    baseWeeklyProbability: 0.035,
    cooldownWeeks: 18,
    conditionCheck: (ctx) =>
      (ctx.userClub.reserveAcademyRoster ?? []).length > 0 &&
      ctx.supporterMood < 64 &&
      ctx.calendarWeek >= 10,
    options: [
      {
        id: 'A',
        label: 'Buka ruang rotasi lebih sering untuk talenta muda dalam skuad',
        silentEffect: { supporterMoodDelta: 4, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Utamakan pemain paling siap secara pengalaman untuk mengamankan poin',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: -1 },
      },
    ],
    weeklyUnresolvedDrain: { supporterMoodDelta: -1 },
  },

  // --- 5. PELATIH VS MANAJEMEN ---
  {
    id: 'DSP_09',
    pair: 'COACH_VS_MANAGEMENT',
    pairLabel: 'Pelatih & Manajemen',
    title: 'Perbedaan Pandangan Target & Kedalaman Skuad',
    description:
      'Terjadi perbedaan sudut pandang antara {coach} dan jajaran direksi {club} mengenai keseimbangan belanja gaji dan target peringkat liga.',
    baseWeeklyProbability: 0.04,
    cooldownWeeks: 18,
    conditionCheck: (ctx) =>
      ctx.boardTrust < 56 || (ctx.payroll > 85.0 && ctx.leagueRank > 6),
    options: [
      {
        id: 'A',
        label: 'Selaraskan rencana kerja sama dengan prioritas efisiensi direksi',
        silentEffect: { boardTrustDelta: 5, moraleDelta: -1 },
      },
      {
        id: 'B',
        label: 'Pertahankan otonomi penuh ruang ganti dan rencana teknis tim',
        silentEffect: { moraleDelta: 3, boardTrustDelta: -2 },
      },
    ],
    weeklyUnresolvedDrain: { boardTrustDelta: -2 },
  },
  {
    id: 'DSP_10',
    pair: 'COACH_VS_MANAGEMENT',
    pairLabel: 'Pelatih & Manajemen',
    title: 'Evaluasi Ketat Direksi Atas Tren Klasemen',
    description:
      'Pimpinan {club} menggelar rapat mendadak dengan {coach} untuk menyoroti merosotnya posisi tim dalam beberapa pekan terakhir.',
    baseWeeklyProbability: 0.05,
    cooldownWeeks: 16,
    conditionCheck: (ctx) => ctx.boardTrust < 50 && ctx.lossStreak >= 2,
    options: [
      {
        id: 'A',
        label: 'Komitmenkan perbaikan target poin dalam 3 pekan pertandingan berikutnya',
        silentEffect: { boardTrustDelta: 4, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Minta dukungan penuh manajemen untuk meredam tekanan eksternal',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
    ],
    weeklyUnresolvedDrain: { boardTrustDelta: -2, moraleDelta: -1 },
  },

  // --- 6. PEMAIN VS PEMAIN (PERSAINGAN INTERNAL) ---
  {
    id: 'DSP_11',
    pair: 'PLAYER_VS_PLAYER',
    pairLabel: 'Persaingan Antar-Pemain',
    title: 'Friksi Dua Pemain Seposisi Memperebutkan Tempat Inti',
    description:
      'Persaingan ketat antara {player} dan {secondary} di posisi yang sama memicu ketegangan dingin di sesi latihan {club}.',
    baseWeeklyProbability: 0.04,
    cooldownWeeks: 16,
    conditionCheck: (ctx) =>
      ctx.morale < 68 && Boolean(ctx.hotheadOrRivalPlayer),
    options: [
      {
        id: 'A',
        label: 'Tetapkan rotasi sehat berdasarkan kesiapan fisik dan lawan yang dihadapi',
        silentEffect: { moraleDelta: 3, targetPlayerStaminaDelta: 3 },
      },
      {
        id: 'B',
        label: 'Biarkan keduanya bersaing terbuka di latihan tanpa perlakuan khusus',
        silentEffect: { boardTrustDelta: 1, moraleDelta: -1 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -2 },
  },
  {
    id: 'DSP_12',
    pair: 'PLAYER_VS_PLAYER',
    pairLabel: 'Persaingan Antar-Pemain',
    title: 'Perbedaan Pendapat Eksekutor Bola Mati di Lapangan',
    description:
      '{player} dan {secondary} sempat bersitegang soal pembagian tugas eksekusi tendangan bebas dan penalti tim.',
    baseWeeklyProbability: 0.035,
    cooldownWeeks: 20,
    conditionCheck: (ctx) => ctx.calendarWeek >= 7 && ctx.morale < 72,
    options: [
      {
        id: 'A',
        label: 'Tetapkan hierarki eksekutor bola mati secara jelas sebelum laga',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Bagi tugas berdasarkan sudut tendangan dan kaki terkuat masing-masing',
        silentEffect: { moraleDelta: 2 },
      },
    ],
    weeklyUnresolvedDrain: { moraleDelta: -1 },
  },
];

// ============================================================================
// 2. SISTEM RIVALITAS DINAMIS MULTI-PEMICU (KLUB, PELATIH, PEMAIN, SUPORTER)
// ============================================================================
export type RivalryCategory =
  | 'CLUB_VS_CLUB'
  | 'COACH_VS_COACH'
  | 'PLAYER_VS_PLAYER'
  | 'SUPPORTERS_VS_CLUB';

export type RivalryTier = 'SPARK' | 'HEATED' | 'FIERCE_DERBY';

export interface DynamicRivalryRecord {
  id: string;
  category: RivalryCategory;
  categoryLabel: string;
  opponentClubId: string;
  opponentClubName: string;
  subjectName: string; // Nama klub, pelatih lawan, atau pasangan pemain
  triggerOriginLabel: string; // Pemicu historis munculnya rivalitas
  heat: number; // 1 - 100
  tier: RivalryTier;
  tierLabel: string;
  lastUpdatedWeek: number;
  lastRefereeName?: string;
  lastRefereeCountry?: string;
  refereeControversyCount?: number;
}

export interface PostMatchRivalryInput {
  userClub: ClubEntity;
  opponentClub: ClubEntity;
  userGoals: number;
  opponentGoals: number;
  userLeagueRank: number;
  opponentLeagueRank: number;
  calendarWeek: number;
  totalCardsInMatch: number;
  userHadInjuryInMatch: boolean;
  managerProtestOrCardInMatch: boolean;
  userKeyPlayerName: string;
  opponentKeyPlayerName: string;
  existingRivalries: DynamicRivalryRecord[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function classifyRivalryTier(heat: number): {
  tier: RivalryTier;
  tierLabel: string;
} {
  if (heat >= 70) {
    return { tier: 'FIERCE_DERBY', tierLabel: 'Rivalitas Sengit' };
  }
  if (heat >= 35) {
    return { tier: 'HEATED', tierLabel: 'Persaingan Panas' };
  }
  return { tier: 'SPARK', tierLabel: 'Gesekan Awal' };
}

/**
 * 1. EVALUASI PERSELISIHAN INTERNAL MINGGUAN DENGAN PROBABILITAS WAJAR
 */
export function evaluateWeeklyInternalDisputes(params: {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  currentActiveDispute: ActiveInternalDispute | null;
  lastDisputeWeekByTemplate: Record<string, number>;
}): {
  updatedClub: ClubEntity;
  activeDispute: ActiveInternalDispute | null;
  updatedDisputeCooldowns: Record<string, number>;
} {
  const {
    userClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    currentActiveDispute,
    lastDisputeWeekByTemplate,
  } = params;

  const nextCooldowns = { ...lastDisputeWeekByTemplate };
  let workingClub: ClubEntity = { ...userClub };

  // A. Jika sudah ada perselisihan aktif belum diselesaikan
  if (currentActiveDispute) {
    // Jika tim meraih 3 kemenangan beruntun, perselisihan mereda secara alami
    if (winStreak >= 3) {
      return {
        updatedClub: workingClub,
        activeDispute: null,
        updatedDisputeCooldowns: nextCooldowns,
      };
    }

    // Terapkan gesekan mingguan ringan hingga manajer mengambil keputusan
    const drain = currentActiveDispute.weeklyUnresolvedDrain;
    workingClub = applySilentDisputeEffect(workingClub, drain);

    return {
      updatedClub: workingClub,
      activeDispute: {
        ...currentActiveDispute,
        weeksActive: currentActiveDispute.weeksActive + 1,
      },
      updatedDisputeCooldowns: nextCooldowns,
    };
  }

  // B. Evaluasi kemungkinan munculnya perselisihan baru (maksimal 1 per waktu)
  const morale = workingClub.atmosphere?.squadMorale ?? 70;
  const boardTrust =
    workingClub.atmosphere?.boardTrust ??
    workingClub.atmosphere?.boardConfidence ??
    70;
  const supporterMood = workingClub.atmosphere?.supporterMood ?? 70;
  const payroll = workingClub.roster.reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );

  // Cari pemain cadangan berperingkat tinggi (urutan skuad >= 11 dengan OVR >= 76)
  const benchedSeniorOrStar = workingClub.roster
    .slice(11)
    .find((p) => p.overall >= 76);

  // Cari pasangan pemain di posisi sama untuk potensi persaingan internal
  const sortedByOvr = [...workingClub.roster].sort(
    (a, b) => b.overall - a.overall
  );
  const hotheadOrRivalPlayer = sortedByOvr[0];
  const secondaryPlayer =
    sortedByOvr.find(
      (p) =>
        p.id !== hotheadOrRivalPlayer?.id &&
        p.primaryPosition === hotheadOrRivalPlayer?.primaryPosition
    ) ?? sortedByOvr[1];

  const ctx: DisputeEvaluationContext = {
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    payroll,
    morale,
    boardTrust,
    supporterMood,
    benchedSeniorOrStar,
    hotheadOrRivalPlayer,
  };

  // Faktor pengali friksi alami (saat suasana damai probabilitas sangat kecil)
  const frictionMultiplier =
    morale < 50 || boardTrust < 50 || supporterMood < 50
      ? 2.2
      : morale < 65 || boardTrust < 65 || supporterMood < 65
        ? 1.4
        : 0.75;

  const eligible = INTERNAL_DISPUTE_CATALOG.filter((tpl) => {
    const lastWeek = nextCooldowns[tpl.id];
    if (
      lastWeek !== undefined &&
      Math.abs(calendarWeek - lastWeek) < tpl.cooldownWeeks
    ) {
      return false;
    }
    return tpl.conditionCheck(ctx);
  });

  if (eligible.length === 0) {
    return {
      updatedClub: workingClub,
      activeDispute: null,
      updatedDisputeCooldowns: nextCooldowns,
    };
  }

  const picked =
    eligible[(calendarWeek * 19 + leagueRank * 3) % eligible.length];
  const effectiveProb = clamp(
    picked.baseWeeklyProbability * frictionMultiplier,
    0.02,
    0.22
  );

  // Roll deterministik-organik berbasis kondisi pekan
  const pseudoRoll =
    (((calendarWeek * 37 + morale * 13 + boardTrust * 7 + supporterMood * 5) %
      1000) /
      1000);

  if (pseudoRoll > effectiveProb) {
    return {
      updatedClub: workingClub,
      activeDispute: null,
      updatedDisputeCooldowns: nextCooldowns,
    };
  }

  const targetPlayer =
    picked.pair === 'PLAYERS_VS_COACH' || picked.pair === 'PLAYERS_VS_MANAGEMENT'
      ? benchedSeniorOrStar ?? hotheadOrRivalPlayer
      : hotheadOrRivalPlayer;

  const fillText = (txt: string) =>
    txt
      .replace(/\{club\}/g, workingClub.name)
      .replace(/\{coach\}/g, workingClub.coach?.name ?? 'Pelatih Kepala')
      .replace(/\{player\}/g, targetPlayer?.name ?? 'Pemain Inti')
      .replace(/\{secondary\}/g, secondaryPlayer?.name ?? 'Rekan Setim');

  nextCooldowns[picked.id] = calendarWeek;

  const newDispute: ActiveInternalDispute = {
    id: `DISPUTE_W${calendarWeek}_${picked.id}`,
    templateId: picked.id,
    pair: picked.pair,
    pairLabel: picked.pairLabel,
    title: picked.title,
    renderedDescription: fillText(picked.description),
    startedWeek: calendarWeek,
    weeksActive: 1,
    involvedPlayerId: targetPlayer?.id,
    involvedPlayerName: targetPlayer?.name,
    options: picked.options.map((o) => ({
      ...o,
      label: fillText(o.label),
    })),
    weeklyUnresolvedDrain: picked.weeklyUnresolvedDrain,
  };

  return {
    updatedClub: workingClub,
    activeDispute: newDispute,
    updatedDisputeCooldowns: nextCooldowns,
  };
}

/**
 * 2. MENYELESAIKAN PERSELISIHAN SAAT MANAJER MEMILIH TINDAKAN
 */
export function resolveInternalDisputeChoice(params: {
  club: ClubEntity;
  dispute: ActiveInternalDispute;
  optionId: 'A' | 'B' | 'C';
}): ClubEntity {
  const { club, dispute, optionId } = params;
  const chosen = dispute.options.find((o) => o.id === optionId);
  if (!chosen) return club;

  return applySilentDisputeEffect(
    club,
    chosen.silentEffect,
    dispute.involvedPlayerId
  );
}

function applySilentDisputeEffect(
  club: ClubEntity,
  effect: SilentDisputeEffect,
  targetPlayerId?: string
): ClubEntity {
  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    if (!targetPlayerId || p.id !== targetPlayerId || !effect.targetPlayerStaminaDelta) {
      return p;
    }
    return {
      ...p,
      stamina: clamp(
        Math.round(p.stamina + effect.targetPlayerStaminaDelta),
        20,
        100
      ),
    };
  };

  const baseCash = club.cashBalance ?? club.finances?.treasuryCash ?? 10;
  const nextCash = round2(Math.max(0, baseCash + (effect.cashDeltaMillions ?? 0)));
  const baseBoardTrust =
    club.atmosphere?.boardTrust ?? club.atmosphere?.boardConfidence ?? 70;
  const nextBoardTrust = clamp(
    Math.round(baseBoardTrust + (effect.boardTrustDelta ?? 0)),
    10,
    100
  );

  return {
    ...club,
    cashBalance: nextCash,
    ...(club.finances
      ? {
          finances: {
            ...club.finances,
            treasuryCash: nextCash,
          },
        }
      : {}),
    atmosphere: {
      ...club.atmosphere,
      squadMorale: clamp(
        Math.round(
          (club.atmosphere?.squadMorale ?? 70) + (effect.moraleDelta ?? 0)
        ),
        10,
        100
      ),
      boardConfidence: nextBoardTrust,
      boardTrust: nextBoardTrust,
      supporterMood: clamp(
        Math.round(
          (club.atmosphere?.supporterMood ?? 70) +
            (effect.supporterMoodDelta ?? 0)
        ),
        10,
        100
      ),
    },
    roster: club.roster.map(updatePlayer),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(updatePlayer),
  };
}

/**
 * 3. PEMBARUAN RIVALITAS DINAMIS MULTI-PEMICU PASCA-PERTANDINGAN (POIN 11)
 */
export function evaluatePostMatchRivalryTriggers(
  input: PostMatchRivalryInput
): DynamicRivalryRecord[] {
  const {
    userClub,
    opponentClub,
    userGoals,
    opponentGoals,
    userLeagueRank,
    opponentLeagueRank,
    calendarWeek,
    totalCardsInMatch,
    userHadInjuryInMatch,
    managerProtestOrCardInMatch,
    userKeyPlayerName,
    opponentKeyPlayerName,
    existingRivalries,
  } = input;

  const map = new Map<string, DynamicRivalryRecord>(
    existingRivalries.map((r) => [r.id, { ...r }])
  );

  const upsertRivalry = (params: {
    id: string;
    category: RivalryCategory;
    categoryLabel: string;
    subjectName: string;
    triggerOriginLabel: string;
    heatGain: number;
  }) => {
    const existing = map.get(params.id);
    const nextHeat = clamp(
      (existing ? existing.heat : 18) + params.heatGain,
      5,
      100
    );
    const { tier, tierLabel } = classifyRivalryTier(nextHeat);

    map.set(params.id, {
      id: params.id,
      category: params.category,
      categoryLabel: params.categoryLabel,
      opponentClubId: opponentClub.id,
      opponentClubName: opponentClub.name,
      subjectName: params.subjectName,
      triggerOriginLabel: params.triggerOriginLabel,
      heat: nextHeat,
      tier,
      tierLabel,
      lastUpdatedWeek: calendarWeek,
    });
  };

  const goalDiff = userGoals - opponentGoals;
  const rankGap = Math.abs(userLeagueRank - opponentLeagueRank);

  // Pemicu 1: Rivalitas Klub (Papan Atas / Zona Degradasi / Kekalahan Telak / Laga Keras)
  if (userLeagueRank <= 5 && opponentLeagueRank <= 5 && rankGap <= 2 && calendarWeek >= 12) {
    upsertRivalry({
      id: `RIV_CLUB_${opponentClub.id}`,
      category: 'CLUB_VS_CLUB',
      categoryLabel: 'Rivalitas Klub',
      subjectName: `${userClub.name} vs ${opponentClub.name}`,
      triggerOriginLabel: 'Persaingan Ketat Papan Atas Liga',
      heatGain: 18,
    });
  } else if (userLeagueRank >= 15 && opponentLeagueRank >= 15 && calendarWeek >= 20) {
    upsertRivalry({
      id: `RIV_CLUB_${opponentClub.id}`,
      category: 'CLUB_VS_CLUB',
      categoryLabel: 'Rivalitas Klub',
      subjectName: `${userClub.name} vs ${opponentClub.name}`,
      triggerOriginLabel: 'Pertarungan Zona Degradasi',
      heatGain: 16,
    });
  } else if (goalDiff <= -3 || totalCardsInMatch >= 4) {
    upsertRivalry({
      id: `RIV_CLUB_${opponentClub.id}`,
      category: 'CLUB_VS_CLUB',
      categoryLabel: 'Rivalitas Klub',
      subjectName: `${userClub.name} vs ${opponentClub.name}`,
      triggerOriginLabel:
        goalDiff <= -3
          ? 'Kekalahan Telak Penuh Gengsi'
          : 'Duel Panas Sarat Pelanggaran',
      heatGain: 15,
    });
  }

  // Pemicu 2: Rivalitas Pelatih (Protes Pinggir Lapangan / Benturan Taktik Papan Atas)
  if (
    managerProtestOrCardInMatch ||
    (rankGap <= 1 && userLeagueRank <= 6 && totalCardsInMatch >= 3)
  ) {
    const oppCoachName = opponentClub.coach?.name ?? `Pelatih ${opponentClub.name}`;
    upsertRivalry({
      id: `RIV_COACH_${opponentClub.id}`,
      category: 'COACH_VS_COACH',
      categoryLabel: 'Rivalitas Pelatih',
      subjectName: `${userClub.coach?.name ?? 'Pelatih'} vs ${oppCoachName}`,
      triggerOriginLabel: managerProtestOrCardInMatch
        ? 'Ketegangan di Area Teknis Pinggir Lapangan'
        : 'Adu Strategi Pesaing Langsung',
      heatGain: 17,
    });
  }

  // Pemicu 3: Rivalitas Pemain (Cedera Akibat Duel Keras atau Kartu Beruntun)
  if (userHadInjuryInMatch || totalCardsInMatch >= 5) {
    upsertRivalry({
      id: `RIV_PLAYER_${opponentClub.id}`,
      category: 'PLAYER_VS_PLAYER',
      categoryLabel: 'Rivalitas Pemain',
      subjectName: `${userKeyPlayerName} vs ${opponentKeyPlayerName}`,
      triggerOriginLabel: userHadInjuryInMatch
        ? 'Insiden Duel Keras Berujung Cedera'
        : 'Benturan Fisik Sepanjang Pertandingan',
      heatGain: 16,
    });
  }

  // Pemicu 4: Rivalitas Suporter (Drama Skor Ketat + Atmosfer Stadion Tinggi)
  const supporterMood = userClub.atmosphere?.supporterMood ?? 70;
  if (supporterMood >= 72 && Math.abs(goalDiff) <= 1 && totalCardsInMatch >= 3) {
    upsertRivalry({
      id: `RIV_FANS_${opponentClub.id}`,
      category: 'SUPPORTERS_VS_CLUB',
      categoryLabel: 'Rivalitas Suporter',
      subjectName: `Tribun ${userClub.name} vs ${opponentClub.name}`,
      triggerOriginLabel: 'Atmosfer Panas Pertemuan Sengit',
      heatGain: 15,
    });
  }

  // Pendinginan bertahap untuk rivalitas lama yang tidak bertemu dalam 12+ pekan
  const result: DynamicRivalryRecord[] = [];
  for (const record of map.values()) {
    const weeksIdle = Math.max(0, calendarWeek - record.lastUpdatedWeek);
    const decayedHeat =
      weeksIdle >= 12 ? Math.max(0, record.heat - 3) : record.heat;
    if (decayedHeat >= 10) {
      const { tier, tierLabel } = classifyRivalryTier(decayedHeat);
      result.push({
        ...record,
        heat: decayedHeat,
        tier,
        tierLabel,
      });
    }
  }

  return result.sort((a, b) => b.heat - a.heat).slice(0, 12);
}

/**
 * 4. MENGAMBIL PENGALI PERTANDINGAN SAAT BERTEMU RIVAL AKTIF
 */
export function getRivalryModifiersForOpponent(params: {
  opponentClubId: string;
  rivalries: DynamicRivalryRecord[];
}): {
  hasRivalry: boolean;
  highestTierLabel?: string;
  stadiumEnergyBoost: number;
  cardRiskMultiplier: number;
  intensityXgBoost: number;
} {
  const { opponentClubId, rivalries } = params;
  const matching = rivalries.filter((r) => r.opponentClubId === opponentClubId);

  if (matching.length === 0) {
    return {
      hasRivalry: false,
      stadiumEnergyBoost: 0,
      cardRiskMultiplier: 1.0,
      intensityXgBoost: 1.0,
    };
  }

  const maxHeat = Math.max(...matching.map((m) => m.heat));
  const topRecord = matching.sort((a, b) => b.heat - a.heat)[0];

  return {
    hasRivalry: true,
    highestTierLabel: topRecord.tierLabel,
    stadiumEnergyBoost: maxHeat >= 70 ? 14 : maxHeat >= 35 ? 9 : 5,
    cardRiskMultiplier: maxHeat >= 70 ? 1.28 : maxHeat >= 35 ? 1.18 : 1.08,
    intensityXgBoost: maxHeat >= 70 ? 1.05 : maxHeat >= 35 ? 1.03 : 1.01,
  };
}
