// ============================================================================
// NARRATIVE, MORALE & MEDIA ADAPTER (NON-DESTRUCTIVE WRAPPER FOR CORE ENGINE)
// Menjaga sinkronisasi Lineup <-> Match Result <-> Standings <-> Media News
// ============================================================================

import {
  getPositionFitMultiplier,
  type DynastyPlayerEntity,
  type TacticalPosition,
} from '../types/dynasty';
import {
  CBA_CONSTANTS,
  TWO_WAY_RULES,
  evaluateClubCapStatus,
  validateSquadSizeCompliance,
  type ExtendedClubWithHardCap,
  type SquadCompliancePlayerInput,
  type SquadSizeComplianceReport,
} from './cbaCapAndDraftEngine';
import {
  computeCoachTraitModifiers,
  type DynamicTrait,
} from './dynamicTraitsAndSalaryEngine';

export type GameLifecyclePhase =
  | 'PERSIAPAN_LINEUP'
  | 'JALANNYA_PERTANDINGAN'
  | 'HASIL_DAN_KLASEMEN'
  | 'PEMBERITAAN_MEDIA';

export interface ClubAtmosphereState {
  squadMorale: number; // 15 - 98 (default 72)
  boardConfidence: number; // 15 - 98 (default 70)
  supporterMood: number; // 20 - 98 (default 75)
  suspendedPlayerIds: string[]; // ID pemain yang kena skorsing laga berikutnya
  recentFormStreak: Array<'W' | 'D' | 'L'>; // 5 laga terakhir
  lastMediaHeadline?: string;
}

export interface LineupSlotAssignment {
  slotIndex: number; // 0 - 10 (0 wajib GK)
  assignedPosition: TacticalPosition;
  playerId: string;
}

export interface LineupValidationReport {
  canKickOff: boolean;
  hardBlockers: string[];
  tacticalWarnings: string[];
  averageStartingFit: number; // 0.52 - 1.00
  averageStartingStamina: number; // 0 - 100
  squadCompliance?: SquadSizeComplianceReport;
}

export type DynastyLineupValidationReport = LineupValidationReport;

export interface PressConferenceOption {
  id: 'TEGAS' | 'RENDAH_HATI' | 'LINDUNGI_TIM';
  stanceTitle: string;
  buttonLabel: string;
  label: string;
  coachQuote: string;
  moraleDelta: number;
  boardDelta: number;
  supporterDelta: number;
}

export interface PostMatchMediaPackage {
  headline: string;
  subheadline: string;
  category:
    | 'KEJUTAN_BESAR'
    | 'DERBI'
    | 'KARTU_MERAH'
    | 'DRAMA_MENIT_AKHIR'
    | 'SOROTAN_BINTANG'
    | 'REGULER';
  motmBadgeText: string;
  motmSummary: string;
  journalistQuestion: string;
  options: PressConferenceOption[];
  baseMoraleDelta: number;
  baseBoardDelta: number;
  baseSupporterDelta: number;
}

export interface PostMatchCycleCommitResult {
  nextAtmosphere: ClubAtmosphereState;
  nextRoster: DynastyPlayerEntity[];
  disciplinaryNotices: string[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Migrasi aman untuk save file lama agar tidak pernah undefined/crash
 */
export function ensureClubAtmosphereState(
  raw?: Partial<ClubAtmosphereState> | null
): ClubAtmosphereState {
  return {
    squadMorale: clamp(raw?.squadMorale ?? 72, 15, 98),
    boardConfidence: clamp(raw?.boardConfidence ?? 70, 15, 98),
    supporterMood: clamp(raw?.supporterMood ?? 75, 20, 98),
    suspendedPlayerIds: Array.isArray(raw?.suspendedPlayerIds)
      ? raw.suspendedPlayerIds
      : [],
    recentFormStreak: Array.isArray(raw?.recentFormStreak)
      ? raw.recentFormStreak.slice(-5)
      : [],
    lastMediaHeadline:
      typeof raw?.lastMediaHeadline === 'string' &&
      raw.lastMediaHeadline.trim().length > 0
        ? raw.lastMediaHeadline
        : undefined,
  };
}

/**
 * 1A. GERBANG VALIDASI LINEUP PRA-PERTANDINGAN
 * 5 Hard Blockers:
 *  - Kepatuhan skuad CBA (18–23 utama, maks 2 Two-Way, min 2 GK murni)
 *  - Kelengkapan 11 pemain inti + maks 7 cadangan hari laga tanpa duplikasi
 *  - Larangan pemain cedera/skorsing & non-GK di slot GK jika kiper tersedia
 *  - Batas 12 panggilan liga untuk pemain Akademi U-21
 *  - Batas keras pengeluaran pertama (€112.0M) jika aktif
 * 4 Tactical Advisories:
 *  - Stamina kritis (< 42%)
 *  - Luar posisi (kecocokan posisi < 0.90)
 *  - Rawan akumulasi kartu kuning (2 KK)
 *  - Ketiadaan kiper cadangan di bangku hari laga
 */
export function validateLineupReadiness(params: {
  roster: DynastyPlayerEntity[];
  finances: ExtendedClubWithHardCap;
  startingXI: LineupSlotAssignment[];
  benchPlayerIds: string[];
  extraSuspendedIds?: string[];
}): LineupValidationReport {
  const {
    roster,
    finances,
    startingXI,
    benchPlayerIds,
    extraSuspendedIds = [],
  } = params;
  const hardBlockers: string[] = [];
  const tacticalWarnings: string[] = [];
  const extraSuspendedSet = new Set(extraSuspendedIds);

  const playerMap = new Map<string, DynastyPlayerEntity>(
    roster.map((p) => [p.id, p])
  );

  // 1. Validasi Kepatuhan Skuad CBA (18-23 Pemain Utama + Maksimal 2 Two-Way + Min 2 GK)
  const complianceInput: SquadCompliancePlayerInput[] = roster.map((p) => ({
    id: p.id,
    name: p.name,
    age: p.age,
    position: p.primaryPosition,
    primaryPosition: p.primaryPosition,
    contract: p.contract,
  }));
  const allMatchdayIds = [
    ...startingXI.map((s) => s.playerId),
    ...benchPlayerIds,
  ];
  const squadCompliance = validateSquadSizeCompliance(complianceInput, {
    matchdayPlayerIds: allMatchdayIds,
  });
  if (!squadCompliance.isCompliant) {
    hardBlockers.push(...squadCompliance.errors);
  }
  tacticalWarnings.push(...squadCompliance.warnings);

  // 2. Validasi Hard-Cap First Apron jika aktif musim ini
  const capStatus = evaluateClubCapStatus(
    roster.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      position: p.primaryPosition,
      overall: p.overall,
      potential: p.potential,
      stamina: p.stamina,
      contract: p.contract,
    })),
    finances
  );
  if (
    finances.isHardCappedAtFirstApron &&
    capStatus.totalCapPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    hardBlockers.push(
      `Total gaji klub (€${capStatus.totalCapPayroll}M) melewati batas keras pengeluaran pertama (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M). Sesuaikan skuad di Manajemen Klub sebelum bertanding.`
    );
  }

  // 3. Validasi Jumlah & Duplikasi Pemain di Starting XI (11) + Bench (Maksimal 7)
  if (startingXI.length !== 11) {
    hardBlockers.push(
      `Susunan pemain inti baru berjumlah ${startingXI.length}/11 pemain.`
    );
  }
  if (benchPlayerIds.length > 7) {
    hardBlockers.push(
      `Pemain cadangan hari pertandingan melebihi batas maksimal (${benchPlayerIds.length}/7 pemain).`
    );
  }

  const uniqueMatchdayIds = new Set(allMatchdayIds);
  if (uniqueMatchdayIds.size !== allMatchdayIds.length) {
    hardBlockers.push(
      'Terdapat pemain ganda yang terdaftar lebih dari satu kali di susunan inti atau bangku cadangan.'
    );
  }

  // 4. Pemeriksaan Per Pemain di Starting XI (Skorsing, Cedera, Kuota Two-Way, Posisi, Stamina, Kartu)
  let totalFit = 0;
  let totalStamina = 0;
  let countedStarters = 0;

  const healthyClubGKs = roster.filter(
    (p) =>
      p.primaryPosition === 'GK' &&
      p.injuryMatchesRemaining <= 0 &&
      p.suspendedMatchesRemaining <= 0 &&
      !extraSuspendedSet.has(p.id) &&
      (!p.contract.isTwoWay ||
        (p.contract.twoWayCallUpsUsed ?? 0) <
          TWO_WAY_RULES.MAX_MATCHDAY_CALLUPS_PER_SEASON)
  );

  for (const slot of startingXI) {
    const player = playerMap.get(slot.playerId);
    if (!player) {
      hardBlockers.push(
        `Slot posisi ${slot.assignedPosition} belum diisi pemain yang valid.`
      );
      continue;
    }

    countedStarters += 1;
    totalStamina += player.stamina;

    const effSusp =
      player.suspendedMatchesRemaining > 0
        ? player.suspendedMatchesRemaining
        : extraSuspendedSet.has(player.id)
          ? 1
          : 0;

    // A. Cek Skorsing
    if (effSusp > 0) {
      hardBlockers.push(
        `${player.name} sedang menjalani skorsing (${effSusp} laga) dan tidak boleh masuk daftar pertandingan.`
      );
    }

    // B. Cek Cedera
    if (player.injuryMatchesRemaining > 0) {
      hardBlockers.push(
        `${player.name} masih cedera (sisa pemulihan ${player.injuryMatchesRemaining} laga) dan tidak dapat dimainkan.`
      );
    }

    // C. Cek Kuota Panggilan Two-Way U-21 (Maksimal 12 laga/musim)
    if (player.contract.isTwoWay) {
      const usedCallUps = player.contract.twoWayCallUpsUsed ?? 0;
      if (usedCallUps >= TWO_WAY_RULES.MAX_MATCHDAY_CALLUPS_PER_SEASON) {
        hardBlockers.push(
          `${player.name} (Akademi U-21) telah menghabiskan kuota 12 laga musim ini. Promosikan ke Skuad Utama untuk memainkannya lagi.`
        );
      }
    }

    // D. Cek Posisi Kiper Utama (Slot 0 / GK)
    if (
      slot.assignedPosition === 'GK' &&
      player.primaryPosition !== 'GK' &&
      healthyClubGKs.length > 0
    ) {
      hardBlockers.push(
        `${player.name} (${player.primaryPosition}) dipasang sebagai kiper padahal kiper utama tersedia di skuad.`
      );
    }

    // Advisory 1: Stamina Kritis (< 42%)
    if (player.stamina < 42) {
      tacticalWarnings.push(
        `Kebugaran ${player.name} kritis (${Math.round(player.stamina)}%) — berisiko kelelahan dini dan cedera otot.`
      );
    }

    // Advisory 2: Luar Posisi Asli (Fit < 0.90)
    const fitMultiplier = getPositionFitMultiplier(
      player,
      slot.assignedPosition
    );
    totalFit += fitMultiplier;
    if (fitMultiplier < 0.9 && slot.assignedPosition !== 'GK') {
      const penaltyPct = Math.round((1 - fitMultiplier) * 100);
      tacticalWarnings.push(
        `${player.name} (${player.primaryPosition}) bermain di posisi ${slot.assignedPosition} dengan penurunan efektivitas -${penaltyPct}%.`
      );
    }

    // Advisory 3: Rawan Akumulasi Kartu Kuning (2 KK)
    if (player.yellowCardsAccumulated === 2) {
      tacticalWarnings.push(
        `${player.name} mengantongi 2 kartu kuning — 1 kartu kuning lagi memicu skorsing 1 pertandingan.`
      );
    }
  }

  // 5. Pemeriksaan Bangku Cadangan (Maksimal 7 Pemain)
  let benchHasGK = false;
  for (const benchId of benchPlayerIds) {
    const benchPlayer = playerMap.get(benchId);
    if (!benchPlayer) {
      hardBlockers.push('Terdapat slot bangku cadangan yang tidak valid.');
      continue;
    }

    if (benchPlayer.primaryPosition === 'GK') {
      benchHasGK = true;
    }

    const effBenchSusp =
      benchPlayer.suspendedMatchesRemaining > 0
        ? benchPlayer.suspendedMatchesRemaining
        : extraSuspendedSet.has(benchPlayer.id)
          ? 1
          : 0;

    if (effBenchSusp > 0) {
      hardBlockers.push(
        `Pemain cadangan ${benchPlayer.name} sedang terkena skorsing (${effBenchSusp} laga).`
      );
    }

    if (benchPlayer.injuryMatchesRemaining > 0) {
      hardBlockers.push(
        `Pemain cadangan ${benchPlayer.name} masih cedera (${benchPlayer.injuryMatchesRemaining} laga).`
      );
    }

    if (benchPlayer.contract.isTwoWay) {
      const usedCallUps = benchPlayer.contract.twoWayCallUpsUsed ?? 0;
      if (usedCallUps >= TWO_WAY_RULES.MAX_MATCHDAY_CALLUPS_PER_SEASON) {
        hardBlockers.push(
          `Pemain cadangan ${benchPlayer.name} (Akademi U-21) sudah mencapai batas 12 panggilan laga musim ini.`
        );
      }
    }
  }

  // Advisory 4: Tidak ada GK di Bangku Cadangan
  if (benchPlayerIds.length > 0 && !benchHasGK) {
    tacticalWarnings.push(
      'Tidak ada kiper pelapis (GK) di bangku cadangan hari pertandingan.'
    );
  }

  return {
    canKickOff: hardBlockers.length === 0,
    hardBlockers,
    tacticalWarnings,
    averageStartingFit:
      countedStarters > 0
        ? Math.round((totalFit / countedStarters) * 100) / 100
        : 1,
    averageStartingStamina:
      countedStarters > 0 ? Math.round(totalStamina / countedStarters) : 100,
    squadCompliance,
  };
}

export const validateDynastyLineupReadiness = validateLineupReadiness;

/**
 * 1B. PERBAIKI LINEUP OTOMATIS SATU KETUKAN (MENGISI 11 INTI + 7 CADANGAN YANG SAH & BUGAR)
 */
export function autoRepairMatchdayLineup(params: {
  roster: DynastyPlayerEntity[];
  formationSlots: TacticalPosition[]; // 11 posisi sesuai formasi aktif (indeks 0 = GK)
  extraSuspendedIds?: string[];
}): {
  startingXI: LineupSlotAssignment[];
  benchPlayerIds: string[];
} {
  const { roster, formationSlots, extraSuspendedIds = [] } = params;
  const extraSuspendedSet = new Set(extraSuspendedIds);

  // Saring seluruh pemain yang sah dimainkan hari ini
  const eligiblePlayers = roster.filter((p) => {
    if (p.injuryMatchesRemaining > 0) return false;
    if (p.suspendedMatchesRemaining > 0 || extraSuspendedSet.has(p.id)) {
      return false;
    }
    if (
      p.contract.isTwoWay &&
      (p.contract.twoWayCallUpsUsed ?? 0) >=
        TWO_WAY_RULES.MAX_MATCHDAY_CALLUPS_PER_SEASON
    ) {
      return false;
    }
    return true;
  });

  const usedIds = new Set<string>();
  const startingXI: LineupSlotAssignment[] = [];

  // Isi 11 slot Starting XI berdasarkan skor kecocokan posisi × OVR × faktor stamina
  formationSlots.slice(0, 11).forEach((slotPos, idx) => {
    let bestCandidate: DynastyPlayerEntity | null = null;
    let bestScore = -1;

    for (const candidate of eligiblePlayers) {
      if (usedIds.has(candidate.id)) continue;
      const fit = getPositionFitMultiplier(candidate, slotPos);
      const staminaFactor = 0.65 + (candidate.stamina / 100) * 0.35;
      const score = candidate.overall * fit * staminaFactor;
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate) {
      usedIds.add(bestCandidate.id);
      startingXI.push({
        slotIndex: idx,
        assignedPosition: slotPos,
        playerId: bestCandidate.id,
      });
    }
  });

  // Isi 7 slot Matchday Bench secara seimbang: 1 GK + 2 DEF + 2 MID + 2 FWD terbaik tersisa
  const remaining = eligiblePlayers
    .filter((p) => !usedIds.has(p.id))
    .sort(
      (a, b) =>
        b.overall * (b.stamina / 100) - a.overall * (a.stamina / 100)
    );

  const benchPlayerIds: string[] = [];
  const pickBySector = (positions: TacticalPosition[], count: number) => {
    for (const p of remaining) {
      if (benchPlayerIds.length >= 7) break;
      if (usedIds.has(p.id)) continue;
      if (positions.includes(p.primaryPosition)) {
        usedIds.add(p.id);
        benchPlayerIds.push(p.id);
        count -= 1;
        if (count <= 0) break;
      }
    }
  };

  pickBySector(['GK'], 1);
  pickBySector(['CB', 'LB', 'RB', 'LWB', 'RWB'], 2);
  pickBySector(['CDM', 'CM', 'CAM'], 2);
  pickBySector(['LW', 'RW', 'CF', 'ST'], 2);

  // Lengkapi sisa slot bangku cadangan hingga 7 pemain jika sektor tertentu kurang
  for (const p of remaining) {
    if (benchPlayerIds.length >= 7) break;
    if (!usedIds.has(p.id)) {
      usedIds.add(p.id);
      benchPlayerIds.push(p.id);
    }
  }

  return { startingXI, benchPlayerIds };
}

/**
 * 2. ADAPTER PENGALI MORAL TERBATAS (Hard Clamp -4% s/d +4%)
 * Mengonversi moral & dukungan suporter menjadi pengali halus tanpa merusak rumus core
 */
export function computeBoundedAtmosphereMultiplier(params: {
  atmosphere: ClubAtmosphereState;
  isHomeMatch: boolean;
}): number {
  const { atmosphere, isHomeMatch } = params;
  // Moral 70 = netral (0%). Maksimal dampak moral = +/- 2.5%
  const moraleEffect = ((atmosphere.squadMorale - 70) / 30) * 0.025;
  // Dukungan suporter hanya berdampak di laga kandang, maksimal +/- 1.5%
  const homeCrowdEffect = isHomeMatch
    ? ((atmosphere.supporterMood - 70) / 30) * 0.015
    : 0;

  return 1 + clamp(moraleEffect + homeCrowdEffect, -0.04, 0.04);
}

function makePressOption(params: {
  id: PressConferenceOption['id'];
  stanceTitle: string;
  buttonLabel: string;
  coachQuote: string;
  moraleDelta: number;
  boardDelta: number;
  supporterDelta: number;
}): PressConferenceOption {
  return {
    id: params.id,
    stanceTitle: params.stanceTitle,
    buttonLabel: params.buttonLabel,
    label: `${params.stanceTitle}: "${params.buttonLabel}"`,
    coachQuote: params.coachQuote,
    moraleDelta: params.moraleDelta,
    boardDelta: params.boardDelta,
    supporterDelta: params.supporterDelta,
  };
}

function pickRotatedTemplate(
  templates: string[],
  seed: number,
  previousHeadline?: string
): string {
  if (templates.length === 0) return '';
  const startIdx = Math.abs(seed) % templates.length;
  for (let offset = 0; offset < templates.length; offset += 1) {
    const candidate = templates[(startIdx + offset) % templates.length];
    if (!previousHeadline || candidate !== previousHeadline) {
      return candidate;
    }
  }
  return templates[startIdx];
}

/**
 * 3. GENERATOR BERITA MEDIA & KONFERENSI PERS (Single Source of Truth dari Timeline Laga)
 * Membaca timelineEvents yang sudah direkonsiliasi agar berita 100% akurat dengan kejadian laga.
 * Mendukung 6 prioritas berita, rotasi anti-duplikasi 4 templat, serta tekanan anggaran direksi.
 */
export function buildPostMatchMediaPackage(params: {
  userClubName: string;
  opponentClubName: string;
  isUserHome: boolean;
  userGoals: number;
  opponentGoals: number;
  userPhilosophy: string;
  isDerby?: boolean;
  isGiantKilling?: boolean;
  totalCapPayroll?: number;
  matchweek?: number;
  previousHeadline?: string;
  timelineEvents: Array<{
    minute: number;
    type: string;
    side?: 'HOME' | 'AWAY' | 'NEUTRAL';
    animationCue?: {
      actorPlayerId?: string;
      actorPlayerName?: string;
      actorPosition?: string;
    };
  }>;
  motmName?: string;
  motmRating?: number;
  coachTraits?: DynamicTrait[];
  presidentTraits?: DynamicTrait[];
  isLeadingAtHalfTime?: boolean;
}): PostMatchMediaPackage {
  const {
    userClubName,
    opponentClubName,
    userGoals,
    opponentGoals,
    userPhilosophy,
    isUserHome,
    isDerby = false,
    isGiantKilling = false,
    totalCapPayroll,
    matchweek = 1,
    previousHeadline,
    timelineEvents,
    motmName = 'Pemain Terbaik Laga',
    motmRating = 8.1,
    coachTraits = [],
    presidentTraits = [],
    isLeadingAtHalfTime = false,
  } = params;

  const userSide = isUserHome ? 'HOME' : 'AWAY';
  const isWin = userGoals > opponentGoals;
  const isDraw = userGoals === opponentGoals;
  const goalDiff = userGoals - opponentGoals;
  const motmBadgeText = `Pemain Terbaik: ${motmName} (${motmRating.toFixed(1)})`;

  const coachTraitMod = computeCoachTraitModifiers({
    coachTraits,
    isBigMatchOrDerby: Boolean(isDerby || isGiantKilling),
    isLeadingAtHalfTime,
    isHomeMatch: isUserHome,
  });
  const impatientOwnerPenalty =
    !isWin && presidentTraits.some((t) => t.id === 'IMPATIENT_OWNER') ? -2 : 0;

  // Tekanan finansial direksi apabila beban gaji melewati ambang pajak gaji (€100M) namun tim gagal menang
  const luxuryTaxBoardPenalty =
    !isWin &&
    typeof totalCapPayroll === 'number' &&
    totalCapPayroll > CBA_CONSTANTS.LUXURY_TAX_LINE
      ? -2
      : 0;
  const traitBoardDelta =
    coachTraitMod.postMatchBoardExtraDelta + impatientOwnerPenalty;
  const traitSupporterDelta = coachTraitMod.postMatchSupporterExtraDelta;
  const coachPressNote =
    coachTraitMod.mediaPressToneHint === 'VOLATILE_CONTROVERSY'
      ? ' Sikap meledak-ledak pelatih di tepi lapangan ikut menjadi sorotan media.'
      : coachTraitMod.mediaPressToneHint === 'TACTICAL_PRAISE'
        ? ' Kecerdikan taktik pelatih pada laga besar menuai pujian analis.'
        : coachTraitMod.mediaPressToneHint === 'CALM_SHIELD' && !isWin
          ? ' Pelatih tampak tenang melindungi ruang ganti dari tekanan publik.'
          : '';
  const budgetNote =
    (luxuryTaxBoardPenalty < 0
      ? ` Beban gaji skuad yang tinggi (€${totalCapPayroll!.toFixed(1)}M) ikut memicu sorotan direksi.`
      : '') + coachPressNote;

  // Cari kejadian krusial dari timeline resmi
  const userRedCards = timelineEvents.filter(
    (e) => e.type === 'RED_CARD' && e.side === userSide
  );
  const lateUserGoals = timelineEvents.filter(
    (e) =>
      (e.type === 'GOAL' ||
        e.type === 'GOAL_OPEN_PLAY' ||
        e.type === 'GOAL_SET_PIECE') &&
      e.side === userSide &&
      e.minute >= 85
  );

  // Prioritas 1: Kejutan Besar (Giant Killing)
  if (isGiantKilling && (isWin || isDraw)) {
    return {
      headline: isWin
        ? `Kejutan Besar! ${userClubName} Tumbangkan ${opponentClubName} Lewat Skema ${userPhilosophy}`
        : `${userClubName} Tahan Imbang Raksasa ${opponentClubName} dengan Disiplin Tinggi`,
      subheadline: `Strategi ${userPhilosophy} meredam kekuatan ${opponentClubName} dalam laga berakhir ${userGoals}-${opponentGoals}.${budgetNote}`,
      category: 'KEJUTAN_BESAR',
      motmBadgeText,
      motmSummary: `${motmName} tampil gemilang dengan rating ${motmRating.toFixed(1)}.`,
      journalistQuestion: `Banyak pengamat memprediksi ${opponentClubName} akan menang mudah hari ini. Apa kunci keberhasilan tim Anda mematahkan prediksi tersebut?`,
      baseMoraleDelta: 9,
      baseBoardDelta: 8 + luxuryTaxBoardPenalty + traitBoardDelta,
      baseSupporterDelta: 8 + traitSupporterDelta,
      options: [
        makePressOption({
          id: 'TEGAS',
          stanceTitle: 'Tegas',
          buttonLabel:
            'Kami membuktikan taktik kami mampu mengalahkan siapa saja.',
          coachQuote:
            'Kami tidak pernah gentar oleh nama besar. Rencana permainan berjalan sempurna.',
          moraleDelta: 3,
          boardDelta: 2,
          supporterDelta: 3,
        }),
        makePressOption({
          id: 'RENDAH_HATI',
          stanceTitle: 'Rendah Hati',
          buttonLabel: 'Ini baru satu laga, fokus kami tetap ke pekan depan.',
          coachQuote:
            'Hasil yang patut disyukuri, tetapi perjalanan musim masih panjang dan kami harus membumi.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 1,
        }),
        makePressOption({
          id: 'LINDUNGI_TIM',
          stanceTitle: 'Puji Skuad',
          buttonLabel:
            'Kredit penuh untuk kerja keras seluruh pemain di lapangan.',
          coachQuote:
            'Para pemain berlari tanpa henti sepanjang 90 menit. Kemenangan ini milik ruang ganti.',
          moraleDelta: 4,
          boardDelta: 1,
          supporterDelta: 2,
        }),
      ],
    };
  }

  // Prioritas 2: Laga Derbi
  if (isDerby) {
    return {
      headline: isWin
        ? `${userClubName} Rajai Laga Derbi! ${opponentClubName} Takluk ${userGoals}-${opponentGoals}`
        : isDraw
          ? `Derbi Panas ${userClubName} Kontra ${opponentClubName} Berakhir Sama Kuat ${userGoals}-${opponentGoals}`
          : `Pil Pahit Derbi: ${userClubName} Akui Keunggulan ${opponentClubName} ${userGoals}-${opponentGoals}`,
      subheadline: `Atmosfer stadion membara sepanjang 90 menit dalam duel penuh gengsi antarkota.${budgetNote}`,
      category: 'DERBI',
      motmBadgeText,
      motmSummary: `${motmName} menjadi sorotan utama laga derbi (Rating ${motmRating.toFixed(1)}).`,
      journalistQuestion: `Laga derbi selalu menguras emosi suporter dan pemain. Bagaimana Anda menilai mentalitas skuad Anda hari ini?`,
      baseMoraleDelta: isWin ? 8 : isDraw ? 1 : -7,
      baseBoardDelta: (isWin ? 7 : isDraw ? 0 : -6) + luxuryTaxBoardPenalty + traitBoardDelta,
      baseSupporterDelta: (isWin ? 9 : isDraw ? 1 : -7) + traitSupporterDelta,
      options: [
        makePressOption({
          id: 'TEGAS',
          stanceTitle: 'Tegas',
          buttonLabel:
            'Derbi adalah soal harga diri, dan standar kami harus selalu di atas.',
          coachQuote:
            'Di laga sebesar ini, detail kecil menentukan segalanya. Kami akan terus menuntut standar tertinggi.',
          moraleDelta: 2,
          boardDelta: 2,
          supporterDelta: 3,
        }),
        makePressOption({
          id: 'RENDAH_HATI',
          stanceTitle: 'Analitis',
          buttonLabel:
            'Kami akan mengevaluasi transisi permainan untuk laga berikutnya.',
          coachQuote:
            'Kami mencatat beberapa celah taktis yang harus segera diperbaiki di sesi latihan.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 0,
        }),
        makePressOption({
          id: 'LINDUNGI_TIM',
          stanceTitle: 'Bela Pemain',
          buttonLabel:
            'Skuad sudah memberikan segalanya demi lambang di dada.',
          coachQuote:
            'Saya bangga dengan keberanian para pemain menghadapi tekanan stadion hari ini.',
          moraleDelta: 4,
          boardDelta: 0,
          supporterDelta: 2,
        }),
      ],
    };
  }

  // Prioritas 3: Kartu Merah yang Memengaruhi Laga
  if (userRedCards.length > 0) {
    const primaryRed = userRedCards[0];
    const offenderName =
      primaryRed.animationCue?.actorPlayerName || 'pemain kami';
    const redMinute = primaryRed.minute;
    return {
      headline: isWin
        ? `Bermain 10 Orang Sejak Menit ${redMinute}', ${userClubName} Tetap Bungkam ${opponentClubName} ${userGoals}-${opponentGoals}`
        : `Petaka Kartu Merah ${offenderName} (Menit ${redMinute}') Buyarkan Rencana ${userClubName}`,
      subheadline: `Insiden kartu merah ${offenderName} pada menit ${redMinute}' memaksa ${userClubName} mengubah pendekatan permainan di sisa waktu.${budgetNote}`,
      category: 'KARTU_MERAH',
      motmBadgeText,
      motmSummary: `${motmName} mencatat rating ${motmRating.toFixed(1)} di tengah laga penuh tensi.`,
      journalistQuestion: `Kartu merah yang diterima ${offenderName} pada menit ${redMinute}' menjadi titik balik pertandingan. Bagaimana sikap Anda terhadap insiden tersebut?`,
      baseMoraleDelta: isWin ? 6 : -6,
      baseBoardDelta: (isWin ? 4 : -5) + luxuryTaxBoardPenalty + traitBoardDelta,
      baseSupporterDelta: (isWin ? 6 : -4) + traitSupporterDelta,
      options: [
        makePressOption({
          id: 'TEGAS',
          stanceTitle: 'Disiplin',
          buttonLabel:
            'Tidak ada toleransi untuk pelanggaran ceroboh yang merugikan tim.',
          coachQuote:
            'Kedisiplinan adalah fondasi taktik kami. Hal seperti ini tidak boleh terulang.',
          moraleDelta: -1,
          boardDelta: 4,
          supporterDelta: 2,
        }),
        makePressOption({
          id: 'RENDAH_HATI',
          stanceTitle: 'Netral',
          buttonLabel:
            'Kami menghormati keputusan wasit dan fokus menyiapkan penggantinya.',
          coachQuote:
            'Hukuman skorsing sudah menanti, jadi kami langsung menyiapkan rotasi untuk pekan depan.',
          moraleDelta: 1,
          boardDelta: 2,
          supporterDelta: 1,
        }),
        makePressOption({
          id: 'LINDUNGI_TIM',
          stanceTitle: 'Lindungi Pemain',
          buttonLabel:
            'Itu murni duel perebutan bola dalam tensi tinggi.',
          coachQuote: `${offenderName} hanya berusaha memenangkan bola. Ia tetap mendapat dukungan penuh tim.`,
          moraleDelta: 4,
          boardDelta: -1,
          supporterDelta: 1,
        }),
      ],
    };
  }

  // Prioritas 4: Gol Penentu Menit 85'+
  if (lateUserGoals.length > 0 && (isWin || isDraw)) {
    const heroEvent = lateUserGoals[lateUserGoals.length - 1];
    const heroName = heroEvent.animationCue?.actorPlayerName || motmName;
    const lateMinute = heroEvent.minute;
    return {
      headline: isWin
        ? `Drama Menit Akhir! Gol ${heroName} (${lateMinute}') Pastikan Kemenangan ${userClubName} Atas ${opponentClubName}`
        : `Gol Telat ${heroName} (${lateMinute}') Selamatkan ${userClubName} dari Kekalahan`,
      subheadline: `Ketahanan fisik hingga menit ${lateMinute}' membuahkan hasil krusial (${userGoals}-${opponentGoals}).${budgetNote}`,
      category: 'DRAMA_MENIT_AKHIR',
      motmBadgeText,
      motmSummary: `${motmName} memimpin performa tim dengan rating ${motmRating.toFixed(1)}.`,
      journalistQuestion: `Gol krusial ${heroName} pada menit ${lateMinute}' menegaskan determinasi tinggi tim Anda. Apakah ini bagian dari skema kebugaran dan taktik Anda?`,
      baseMoraleDelta: isWin ? 7 : 3,
      baseBoardDelta: (isWin ? 5 : 2) + luxuryTaxBoardPenalty + traitBoardDelta,
      baseSupporterDelta: (isWin ? 7 : 4) + traitSupporterDelta,
      options: [
        makePressOption({
          id: 'TEGAS',
          stanceTitle: 'Tegas',
          buttonLabel:
            'Pertandingan baru selesai saat peluit panjang berbunyi.',
          coachQuote:
            'Kami melatih intensitas hingga menit ke-95, dan hari ini lawan kehabisan bensin.',
          moraleDelta: 3,
          boardDelta: 2,
          supporterDelta: 2,
        }),
        makePressOption({
          id: 'RENDAH_HATI',
          stanceTitle: 'Evaluatif',
          buttonLabel:
            'Kami senang dengan gol akhir, tapi seharusnya bisa mengunci laga lebih cepat.',
          coachQuote:
            'Penyelesaian akhir di babak pertama perlu lebih klinis agar tidak menunggu hingga menit akhir.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 1,
        }),
        makePressOption({
          id: 'LINDUNGI_TIM',
          stanceTitle: 'Apresiasi',
          buttonLabel:
            'Mental pantang menyerah para pemain layak mendapat pujian.',
          coachQuote: `Keyakinan ${heroName} dan rekan-rekannya tidak pernah padam sedetik pun.`,
          moraleDelta: 4,
          boardDelta: 1,
          supporterDelta: 2,
        }),
      ],
    };
  }

  // Prioritas 5: Kemenangan Telak / Sorotan Bintang (selisih >= 3 gol)
  if (isWin && goalDiff >= 3) {
    return {
      headline: `Pesta Gol ${userClubName}! ${motmName} Bersinar Saat Bantai ${opponentClubName} ${userGoals}-${opponentGoals}`,
      subheadline: `Dominasi penuh ${userClubName} dengan pendekatan ${userPhilosophy} tidak memberi ruang bernapas bagi lawan.${coachPressNote}`,
      category: 'SOROTAN_BINTANG',
      motmBadgeText,
      motmSummary: `${motmName} tampil luar biasa dan meraih rating ${motmRating.toFixed(1)}.`,
      journalistQuestion: `${motmName} tampil sangat dominan dalam kemenangan telak hari ini. Seberapa besar perannya dalam skema ${userPhilosophy} Anda?`,
      baseMoraleDelta: 7,
      baseBoardDelta: 6 + traitBoardDelta,
      baseSupporterDelta: 7 + traitSupporterDelta,
      options: [
        makePressOption({
          id: 'TEGAS',
          stanceTitle: 'Ambisius',
          buttonLabel:
            'Standar permainan seperti ini yang ingin kami jaga sepanjang musim.',
          coachQuote:
            'Kami tidak boleh cepat puas. Kemenangan besar harus jadi bahan bakar untuk pekan depan.',
          moraleDelta: 2,
          boardDelta: 3,
          supporterDelta: 3,
        }),
        makePressOption({
          id: 'RENDAH_HATI',
          stanceTitle: 'Rendah Hati',
          buttonLabel:
            'Skor akhir terlihat mudah, tetapi kerja taktisnya sangat berat.',
          coachQuote:
            'Respek penuh untuk lawan. Kami hanya memanfaatkan setiap momentum yang datang.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 1,
        }),
        makePressOption({
          id: 'LINDUNGI_TIM',
          stanceTitle: 'Puji Kolektif',
          buttonLabel:
            'Penampilan brilian individu lahir dari kekompakan seluruh tim.',
          coachQuote: `${motmName} luar biasa, tetapi suplai bola dan pressing kolektif seluruh pemain adalah kuncinya.`,
          moraleDelta: 4,
          boardDelta: 1,
          supporterDelta: 2,
        }),
      ],
    };
  }

  // Prioritas 6: Berita Laga Reguler (Rotasi 4 Templat Anti-Pengulangan)
  const rotationSeed =
    matchweek * 7 + userGoals * 3 + opponentGoals * 5 + userClubName.length;

  const winHeadlines = [
    `${userClubName} Petik Poin Penuh Usai Taklukkan ${opponentClubName} ${userGoals}-${opponentGoals}`,
    `Skema ${userPhilosophy} Efektif, ${userClubName} Atasi Perlawanan ${opponentClubName} ${userGoals}-${opponentGoals}`,
    `Tiga Poin Penting! ${userClubName} Bungkam ${opponentClubName} dengan Skor ${userGoals}-${opponentGoals}`,
    `${motmName} Antar ${userClubName} Raih Kemenangan ${userGoals}-${opponentGoals} Atas ${opponentClubName}`,
  ];
  const drawHeadlines = [
    `${userClubName} dan ${opponentClubName} Berbagi Angka dalam Skor ${userGoals}-${opponentGoals}`,
    `Duel Sengit Tanpa Pemenang: ${userClubName} Imbang ${userGoals}-${opponentGoals} Melawan ${opponentClubName}`,
    `Skor Sama Kuat ${userGoals}-${opponentGoals} Warnai Pertemuan ${userClubName} Kontra ${opponentClubName}`,
    `Pertahanan Rapat Bikin ${userClubName} dan ${opponentClubName} Puas Berbagi Satu Poin`,
  ];
  const lossHeadlines = [
    `${userClubName} Harus Mengakui Keunggulan ${opponentClubName} ${userGoals}-${opponentGoals}`,
    `Laga Berat, ${userClubName} Takluk ${userGoals}-${opponentGoals} di Hadapan ${opponentClubName}`,
    `Evaluasi Diperlukan Usai ${userClubName} Kehilangan Poin Melawan ${opponentClubName} (${userGoals}-${opponentGoals})`,
    `${opponentClubName} Redam Taktik ${userPhilosophy}, ${userClubName} Kalah ${userGoals}-${opponentGoals}`,
  ];

  const chosenHeadline = pickRotatedTemplate(
    isWin ? winHeadlines : isDraw ? drawHeadlines : lossHeadlines,
    rotationSeed,
    previousHeadline
  );

  return {
    headline: chosenHeadline,
    subheadline: `Pertarungan taktik ketat tersaji antara ${userClubName} dan ${opponentClubName} dalam skor akhir ${userGoals}-${opponentGoals}.${budgetNote}`,
    category: 'REGULER',
    motmBadgeText,
    motmSummary: `${motmName} meraih predikat Pemain Terbaik dengan rating ${motmRating.toFixed(1)}.`,
    journalistQuestion: `Bagaimana evaluasi Anda terhadap penerapan taktik ${userPhilosophy} dalam pertandingan melawan ${opponentClubName} tadi?`,
    baseMoraleDelta: isWin ? 5 : isDraw ? 0 : -4,
    baseBoardDelta: (isWin ? 4 : isDraw ? 0 : -3) + luxuryTaxBoardPenalty + traitBoardDelta,
    baseSupporterDelta: (isWin ? 5 : isDraw ? 0 : -3) + traitSupporterDelta,
    options: [
      makePressOption({
        id: 'TEGAS',
        stanceTitle: 'Tegas',
        buttonLabel:
          'Kami akan terus mempertajam eksekusi taktik untuk naik di klasemen.',
        coachQuote:
          'Setiap pekan adalah ujian konsistensi. Kami tahu persis area mana yang harus ditingkatkan.',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
      }),
      makePressOption({
        id: 'RENDAH_HATI',
        stanceTitle: 'Fokus',
        buttonLabel:
          'Kami langsung mengalihkan perhatian ke persiapan susunan pemain pekan depan.',
        coachQuote:
          'Kebugaran pemain adalah prioritas utama kami menghadapi jadwal berikutnya.',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 1,
      }),
      makePressOption({
        id: 'LINDUNGI_TIM',
        stanceTitle: 'Dukung Skuad',
        buttonLabel:
          'Komitmen para pemain di sesi latihan mulai terlihat hasilnya.',
        coachQuote:
          'Saya melihat perkembangan positif dari kekompakan antarlini tim ini.',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
      }),
    ],
  };
}

/**
 * 4A. KOMITMEN ATOMIK SIKLUS TERTUTUP (Versi Ringkas Kompatibel Langsung dengan State Atmosfer)
 */
export function commitPostMatchCycleUpdate(params: {
  currentAtmosphere: ClubAtmosphereState;
  mediaPackage: PostMatchMediaPackage;
  selectedOption: PressConferenceOption;
  matchOutcome: 'W' | 'D' | 'L';
  newRedCardPlayerIds: string[];
}): ClubAtmosphereState {
  const {
    currentAtmosphere,
    mediaPackage,
    selectedOption,
    matchOutcome,
    newRedCardPlayerIds,
  } = params;

  const nextMorale = clamp(
    currentAtmosphere.squadMorale +
      mediaPackage.baseMoraleDelta +
      selectedOption.moraleDelta,
    15,
    98
  );
  const nextBoard = clamp(
    currentAtmosphere.boardConfidence +
      mediaPackage.baseBoardDelta +
      selectedOption.boardDelta,
    15,
    98
  );
  const nextSupporter = clamp(
    currentAtmosphere.supporterMood +
      mediaPackage.baseSupporterDelta +
      selectedOption.supporterDelta,
    20,
    98
  );

  // Hukuman kartu merah pekan sebelumnya lunas setelah 1 laga berlalu;
  // kartu merah baru dari laga ini berlaku untuk pekan berikutnya
  return {
    squadMorale: nextMorale,
    boardConfidence: nextBoard,
    supporterMood: nextSupporter,
    suspendedPlayerIds: [...new Set(newRedCardPlayerIds)],
    recentFormStreak: [
      ...currentAtmosphere.recentFormStreak,
      matchOutcome,
    ].slice(-5),
    lastMediaHeadline: mediaPackage.headline,
  };
}

/**
 * 4B. KOMITMEN ATOMIK SIKLUS TERTUTUP BESERTA SKORSING & AKUMULASI KARTU SKUAD
 * - Mengurangi masa skorsing pemain yang absen pada laga ini
 * - Memberikan skorsing 1 laga untuk penerima kartu merah baru
 * - Mengakumulasi kartu kuning; 3 kartu kuning memicu skorsing 1 laga & reset hitungan
 */
export function commitPostMatchCycleWithRoster(params: {
  currentAtmosphere: ClubAtmosphereState;
  mediaPackage: PostMatchMediaPackage;
  selectedOption: PressConferenceOption;
  matchOutcome: 'W' | 'D' | 'L';
  roster: DynastyPlayerEntity[];
  participatedPlayerIds: string[];
  newRedCardPlayerIds: string[];
  newYellowCardPlayerIds?: string[];
}): PostMatchCycleCommitResult {
  const {
    currentAtmosphere,
    mediaPackage,
    selectedOption,
    matchOutcome,
    roster,
    participatedPlayerIds,
    newRedCardPlayerIds,
    newYellowCardPlayerIds = [],
  } = params;

  const participatedSet = new Set(participatedPlayerIds);
  const newRedCardSet = new Set(newRedCardPlayerIds);
  const yellowCountsInMatch = new Map<string, number>();
  for (const pid of newYellowCardPlayerIds) {
    yellowCountsInMatch.set(pid, (yellowCountsInMatch.get(pid) ?? 0) + 1);
  }

  const disciplinaryNotices: string[] = [];
  const activeSuspendedIds: string[] = [];

  const nextRoster = roster.map((player) => {
    let nextSuspended = player.suspendedMatchesRemaining;
    let nextYellows = player.yellowCardsAccumulated;

    // 1. Lunasi 1 laga skorsing apabila pemain tidak ikut bertanding
    if (nextSuspended > 0 && !participatedSet.has(player.id)) {
      nextSuspended = Math.max(0, nextSuspended - 1);
      if (nextSuspended === 0) {
        disciplinaryNotices.push(
          `${player.name} telah menuntaskan hukuman skorsing dan siap bermain pekan depan.`
        );
      }
    }

    // 2. Kartu merah langsung pada laga ini -> skorsing 1 laga
    if (newRedCardSet.has(player.id)) {
      nextSuspended = Math.max(nextSuspended, 1);
      disciplinaryNotices.push(
        `${player.name} menerima kartu merah dan otomatis absen pada pertandingan berikutnya.`
      );
    } else {
      // 3. Akumulasi kartu kuning (3 KK -> skorsing 1 laga & reset)
      const gainedYellows = yellowCountsInMatch.get(player.id) ?? 0;
      if (gainedYellows > 0) {
        nextYellows += gainedYellows;
        if (nextYellows >= 3) {
          nextSuspended = Math.max(nextSuspended, 1);
          nextYellows = 0;
          disciplinaryNotices.push(
            `${player.name} mencapai batas 3 kartu kuning dan dijatuhi skorsing 1 pertandingan.`
          );
        } else if (nextYellows === 2) {
          disciplinaryNotices.push(
            `${player.name} kini mengantongi 2 kartu kuning dan rawan skorsing pada laga berikutnya.`
          );
        }
      }
    }

    if (nextSuspended > 0) {
      activeSuspendedIds.push(player.id);
    }

    if (
      nextSuspended === player.suspendedMatchesRemaining &&
      nextYellows === player.yellowCardsAccumulated
    ) {
      return player;
    }

    return {
      ...player,
      suspendedMatchesRemaining: nextSuspended,
      yellowCardsAccumulated: nextYellows,
    };
  });

  const baseAtmosphere = commitPostMatchCycleUpdate({
    currentAtmosphere,
    mediaPackage,
    selectedOption,
    matchOutcome,
    newRedCardPlayerIds: activeSuspendedIds,
  });

  return {
    nextAtmosphere: baseAtmosphere,
    nextRoster,
    disciplinaryNotices,
  };
}
