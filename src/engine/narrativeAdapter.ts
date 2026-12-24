// ============================================================================
// NARRATIVE, MORALE & MEDIA ADAPTER (NON-DESTRUCTIVE WRAPPER FOR CORE ENGINE)
// Menjaga sinkronisasi Lineup <-> Match Result <-> Standings <-> Media News
// ============================================================================

import {
  getPositionFitMultiplier,
  type DynastyPlayerEntity,
  type TacticalPosition,
} from '../types/dynasty';
import { FITNESS_THRESHOLDS } from './fitnessSystem';
import {
  evaluateStrictPositionFit,
  getTacticalLineBucket,
} from './quantumEngine';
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
import {
  selectContextualPressTemplate,
  type PressChoiceOption,
} from '../data/pressAndMediaScoutingEngine';
import {
  aggregateCatalogEffectsForIds,
  collectClubActiveCatalogTraitIds,
} from '../data/masterTraits100Catalog';

export type GameLifecyclePhase =
  | 'PERSIAPAN_LINEUP'
  | 'JALANNYA_PERTANDINGAN'
  | 'HASIL_DAN_KLASEMEN'
  | 'PEMBERITAAN_MEDIA';

export interface ClubAtmosphereState {
  squadMorale: number; // 15 - 98 (default 72)
  boardConfidence: number; // 15 - 98 (default 70)
  boardTrust?: number; // alias sinkron dengan boardConfidence
  supporterMood: number; // 20 - 98 (default 75)
  suspendedPlayerIds: string[]; // ID pemain yang kena skorsing laga berikutnya
  recentFormStreak: Array<'W' | 'D' | 'L'>; // 5 laga terakhir
  lastMediaHeadline?: string;
  lastCoachTipNote?: string;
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
  mediaHeadline?: string;
  coachTipNote?: string;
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
  journalistOutlet?: string;
  journalistQuestion: string;
  templateId?: string;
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
    lastCoachTipNote:
      typeof raw?.lastCoachTipNote === 'string' &&
      raw.lastCoachTipNote.trim().length > 0
        ? raw.lastCoachTipNote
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

    // Advisory 1: Stamina Kritis (< 50%) atau Lelah (50–64%)
    if (player.stamina < FITNESS_THRESHOLDS.TIRED_MIN) {
      tacticalWarnings.push(
        `Kebugaran ${player.name} kritis (${Math.round(player.stamina)}%) — risiko cedera otot dan penurunan performa tajam.`
      );
    } else if (player.stamina < FITNESS_THRESHOLDS.READY_MIN) {
      tacticalWarnings.push(
        `Kebugaran ${player.name} mulai lelah (${Math.round(player.stamina)}%) — pertimbangkan rotasi agar tetap optimal.`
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

  // Saring seluruh pemain Tim Utama ('MAIN') yang sehat & bebas skorsing
  const eligiblePlayers = roster.filter((p) => {
    const explicitTier = (p as { squadTier?: string }).squadTier;
    const contractTier = (p.contract as { tier?: string } | undefined)?.tier;
    if (explicitTier && explicitTier !== 'MAIN') return false;
    if (contractTier && contractTier !== 'MAIN') return false;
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
  const slotsToFill = formationSlots.slice(0, 11);
  const slotAssignments: Array<LineupSlotAssignment | null> = new Array(
    slotsToFill.length
  ).fill(null);

  const scoreCandidate = (candidate: DynastyPlayerEntity, slotPos: TacticalPosition) => {
    const strictFit = evaluateStrictPositionFit(
      {
        primaryPos: candidate.primaryPosition as never,
        primaryPosition: candidate.primaryPosition as never,
        secondaryPos: (candidate.secondaryPositions?.[0] ?? null) as never,
        secondaryPositions: (candidate.secondaryPositions ?? []) as never,
      },
      slotPos
    );
    const staminaFactor = 0.65 + (candidate.stamina / 100) * 0.35;
    const score = candidate.overall * strictFit.fitMultiplier * staminaFactor;
    return { strictFit, score };
  };

  // Pass 1: Isi slot dengan pemain yang cocok secara posisi/lini (tanpa penempatan lintas lini terlarang)
  const orderedIndices = slotsToFill
    .map((slotPos, idx) => ({ slotPos, idx }))
    .sort((a, b) => (a.slotPos === 'GK' ? -1 : b.slotPos === 'GK' ? 1 : a.idx - b.idx));

  for (const { slotPos, idx } of orderedIndices) {
    let bestCandidate: DynastyPlayerEntity | null = null;
    let bestScore = -1;

    for (const candidate of eligiblePlayers) {
      if (usedIds.has(candidate.id)) continue;
      const { strictFit, score } = scoreCandidate(candidate, slotPos);
      if (strictFit.isForbiddenCrossLine) continue;
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate) {
      usedIds.add(bestCandidate.id);
      slotAssignments[idx] = {
        slotIndex: idx,
        assignedPosition: slotPos,
        playerId: bestCandidate.id,
      };
    }
  }

  // Pass 2: Fallback darurat ekstrem jika slot masih kosong
  for (const { slotPos, idx } of orderedIndices) {
    if (slotAssignments[idx]) continue;
    let bestCandidate: DynastyPlayerEntity | null = null;
    let bestScore = -1;

    for (const candidate of eligiblePlayers) {
      if (usedIds.has(candidate.id)) continue;
      const { score } = scoreCandidate(candidate, slotPos);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate) {
      usedIds.add(bestCandidate.id);
      slotAssignments[idx] = {
        slotIndex: idx,
        assignedPosition: slotPos,
        playerId: bestCandidate.id,
      };
    }
  }

  const startingXI = slotAssignments.filter(
    (s): s is LineupSlotAssignment => s !== null
  );

  // Isi tepat 7 slot Matchday Bench: 1 GK + 2 DEF + 2 MID + 2 FWD terbaik tersisa
  const remaining = eligiblePlayers
    .filter((p) => !usedIds.has(p.id))
    .sort(
      (a, b) =>
        b.overall * (0.7 + (b.stamina / 100) * 0.3) -
        a.overall * (0.7 + (a.stamina / 100) * 0.3)
    );

  const benchPlayerIds: string[] = [];
  const pickByBucket = (bucket: 'GK' | 'DEF' | 'MID' | 'FWD', quota: number) => {
    let rem = quota;
    for (const p of remaining) {
      if (benchPlayerIds.length >= 7 || rem <= 0) break;
      if (usedIds.has(p.id)) continue;
      if (getTacticalLineBucket(p.primaryPosition) === bucket) {
        usedIds.add(p.id);
        benchPlayerIds.push(p.id);
        rem -= 1;
      }
    }
  };

  pickByBucket('GK', 1);
  pickByBucket('DEF', 2);
  pickByBucket('MID', 2);
  pickByBucket('FWD', 2);

  // Backfill sisa slot bangku cadangan hingga 7 pemain jika sektor tertentu kurang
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
  coachName?: string;
  hasYoungStarter?: boolean;
  injuredCount?: number;
  isTransferWindowOpen?: boolean;
  coachTraits?: DynamicTrait[];
  presidentTraits?: DynamicTrait[];
  isLeadingAtHalfTime?: boolean;
  clubId?: string;
  supporterFanaticism?: number;
  marketTier?: string;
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
    coachName = 'Pelatih Kepala',
    hasYoungStarter = false,
    injuredCount = 0,
    isTransferWindowOpen = false,
    coachTraits = [],
    presidentTraits = [],
    isLeadingAtHalfTime = false,
    clubId = userClubName,
    supporterFanaticism,
    marketTier,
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
    !isWin &&
    presidentTraits.some(
      (t) => t.id === 'IMPATIENT_OWNER' || t.id === 'PRT_17'
    )
      ? -2
      : 0;

  // Tekanan finansial direksi apabila beban gaji melewati ambang pajak gaji (€100M) namun tim gagal menang
  const luxuryTaxBoardPenalty =
    !isWin &&
    typeof totalCapPayroll === 'number' &&
    totalCapPayroll > CBA_CONSTANTS.LUXURY_TAX_LINE
      ? -2
      : 0;
  const infraCatalogMods = aggregateCatalogEffectsForIds(
    collectClubActiveCatalogTraitIds({
      clubId,
      clubName: userClubName,
      supporterFanaticism,
      marketTier,
      presidentTraitIds: presidentTraits.map((t) => t.id),
    })
  );

  const traitBoardDelta =
    coachTraitMod.postMatchBoardExtraDelta +
    impatientOwnerPenalty +
    Math.max(-2, Math.min(2, Math.round(infraCatalogMods.boardTrustWeeklyDelta)));
  const traitSupporterDelta =
    coachTraitMod.postMatchSupporterExtraDelta +
    Math.max(-2, Math.min(2, Math.round(infraCatalogMods.supporterMoodWeeklyDelta)));
  const traitMoraleDelta = Math.max(
    -2,
    Math.min(2, Math.round(infraCatalogMods.moraleWeeklyDelta))
  );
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

  // Pilih template konferensi pers realistis (25 template tanpa label dampak pada pilihan)
  const pressSeed =
    matchweek * 13 +
    userGoals * 7 +
    opponentGoals * 5 +
    userClubName.length * 3 +
    opponentClubName.length;
  const template = selectContextualPressTemplate({
    goalsFor: userGoals,
    goalsAgainst: opponentGoals,
    isBigMatchOrDerby: Boolean(isDerby || isGiantKilling),
    hasYoungStarter,
    injuredCount,
    isTransferWindowOpen,
    seed: pressSeed,
  });

  const toneToId: Record<PressChoiceOption['tone'], PressConferenceOption['id']> = {
    PASSIONATE_BOLD: 'TEGAS',
    CALM_ANALYTICAL: 'RENDAH_HATI',
    PROTECTIVE_TEAM: 'LINDUNGI_TIM',
  };
  const usedIds = new Set<PressConferenceOption['id']>();
  const fallbackIds: PressConferenceOption['id'][] = [
    'RENDAH_HATI',
    'TEGAS',
    'LINDUNGI_TIM',
  ];

  const mappedOptions: PressConferenceOption[] = template.options.map((opt) => {
    let mappedId = toneToId[opt.tone];
    if (usedIds.has(mappedId)) {
      mappedId =
        fallbackIds.find((fid) => !usedIds.has(fid)) ?? 'RENDAH_HATI';
    }
    usedIds.add(mappedId);
    const resolvedHeadline = opt.mediaHeadlineTemplate
      .replace(/\{coach\}/g, coachName)
      .replace(/\{club\}/g, userClubName);
    return {
      id: mappedId,
      stanceTitle: `Pernyataan ${opt.id}`,
      buttonLabel: opt.managerQuote,
      label: opt.managerQuote,
      coachQuote: opt.managerQuote,
      moraleDelta: opt.moraleDelta,
      boardDelta: opt.boardDelta,
      supporterDelta: opt.supporterDelta,
      mediaHeadline: resolvedHeadline,
      coachTipNote: opt.coachTipNote,
    };
  });

  // Tentukan kategori & headline laga utama dari fakta timeline
  let category: PostMatchMediaPackage['category'] = 'REGULER';
  let headline = '';
  let subheadline = '';
  let baseMoraleDelta = (isWin ? 5 : isDraw ? 0 : -4) + traitMoraleDelta;
  let baseBoardDelta = (isWin ? 4 : isDraw ? 0 : -3) + luxuryTaxBoardPenalty + traitBoardDelta;
  let baseSupporterDelta = (isWin ? 5 : isDraw ? 0 : -3) + traitSupporterDelta;

  if (isGiantKilling && (isWin || isDraw)) {
    category = 'KEJUTAN_BESAR';
    headline = isWin
      ? `Kejutan Besar! ${userClubName} Tumbangkan ${opponentClubName} Lewat Skema ${userPhilosophy}`
      : `${userClubName} Tahan Imbang Raksasa ${opponentClubName} dengan Disiplin Tinggi`;
    subheadline = `Strategi ${userPhilosophy} meredam kekuatan ${opponentClubName} dalam laga berakhir ${userGoals}-${opponentGoals}.${budgetNote}`;
    baseMoraleDelta = 9;
    baseBoardDelta = 8 + luxuryTaxBoardPenalty + traitBoardDelta;
    baseSupporterDelta = 8 + traitSupporterDelta;
  } else if (isDerby) {
    category = 'DERBI';
    headline = isWin
      ? `${userClubName} Rajai Laga Derbi! ${opponentClubName} Takluk ${userGoals}-${opponentGoals}`
      : isDraw
        ? `Derbi Panas ${userClubName} Kontra ${opponentClubName} Berakhir Sama Kuat ${userGoals}-${opponentGoals}`
        : `Pil Pahit Derbi: ${userClubName} Akui Keunggulan ${opponentClubName} ${userGoals}-${opponentGoals}`;
    subheadline = `Atmosfer stadion membara sepanjang 90 menit dalam duel penuh gengsi antarkota.${budgetNote}`;
    baseMoraleDelta = isWin ? 8 : isDraw ? 1 : -7;
    baseBoardDelta = (isWin ? 7 : isDraw ? 0 : -6) + luxuryTaxBoardPenalty + traitBoardDelta;
    baseSupporterDelta = (isWin ? 9 : isDraw ? 1 : -7) + traitSupporterDelta;
  } else if (userRedCards.length > 0) {
    const primaryRed = userRedCards[0];
    const offenderName =
      primaryRed.animationCue?.actorPlayerName || 'pemain kami';
    const redMinute = primaryRed.minute;
    category = 'KARTU_MERAH';
    headline = isWin
      ? `Bermain 10 Orang Sejak Menit ${redMinute}', ${userClubName} Tetap Bungkam ${opponentClubName} ${userGoals}-${opponentGoals}`
      : `Petaka Kartu Merah ${offenderName} (Menit ${redMinute}') Buyarkan Rencana ${userClubName}`;
    subheadline = `Insiden kartu merah ${offenderName} pada menit ${redMinute}' memaksa ${userClubName} mengubah pendekatan permainan di sisa waktu.${budgetNote}`;
    baseMoraleDelta = isWin ? 6 : -6;
    baseBoardDelta = (isWin ? 4 : -5) + luxuryTaxBoardPenalty + traitBoardDelta;
    baseSupporterDelta = (isWin ? 6 : -4) + traitSupporterDelta;
  } else if (lateUserGoals.length > 0 && (isWin || isDraw)) {
    const heroEvent = lateUserGoals[lateUserGoals.length - 1];
    const heroName = heroEvent.animationCue?.actorPlayerName || motmName;
    const lateMinute = heroEvent.minute;
    category = 'DRAMA_MENIT_AKHIR';
    headline = isWin
      ? `Drama Menit Akhir! Gol ${heroName} (${lateMinute}') Pastikan Kemenangan ${userClubName} Atas ${opponentClubName}`
      : `Gol Telat ${heroName} (${lateMinute}') Selamatkan ${userClubName} dari Kekalahan`;
    subheadline = `Ketahanan fisik hingga menit ${lateMinute}' membuahkan hasil krusial (${userGoals}-${opponentGoals}).${budgetNote}`;
    baseMoraleDelta = isWin ? 7 : 3;
    baseBoardDelta = (isWin ? 5 : 2) + luxuryTaxBoardPenalty + traitBoardDelta;
    baseSupporterDelta = (isWin ? 7 : 4) + traitSupporterDelta;
  } else if (isWin && goalDiff >= 3) {
    category = 'SOROTAN_BINTANG';
    headline = `Pesta Gol ${userClubName}! ${motmName} Bersinar Saat Bantai ${opponentClubName} ${userGoals}-${opponentGoals}`;
    subheadline = `Dominasi penuh ${userClubName} dengan pendekatan ${userPhilosophy} tidak memberi ruang bernapas bagi lawan.${coachPressNote}`;
    baseMoraleDelta = 7;
    baseBoardDelta = 6 + traitBoardDelta;
    baseSupporterDelta = 7 + traitSupporterDelta;
  } else {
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
    headline = pickRotatedTemplate(
      isWin ? winHeadlines : isDraw ? drawHeadlines : lossHeadlines,
      rotationSeed,
      previousHeadline
    );
    subheadline = `Pertarungan taktik ketat tersaji antara ${userClubName} dan ${opponentClubName} dalam skor akhir ${userGoals}-${opponentGoals}.${budgetNote}`;
  }

  return {
    headline,
    subheadline,
    category,
    motmBadgeText,
    motmSummary: `${motmName} tampil dengan rating ${motmRating.toFixed(1)}.`,
    journalistOutlet: template.journalistOutlet,
    journalistQuestion: template.journalistQuestion,
    templateId: template.id,
    baseMoraleDelta,
    baseBoardDelta,
    baseSupporterDelta,
    options: mappedOptions,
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
    lastMediaHeadline: selectedOption.mediaHeadline || mediaPackage.headline,
    lastCoachTipNote: selectedOption.coachTipNote,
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
