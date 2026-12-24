// ============================================================================
// COACH AUTONOMOUS SQUAD ROTATION ENGINE
// Pelatih kepala memiliki kemungkinan merotasi pemain secara mandiri sebelum laga
// berdasarkan kebugaran/kelelahan, akumulasi kartu, kualitas lawan, status derbi,
// kesiapan bangku cadangan/U-21, dan karakter/trait pelatih.
// Dampak rotasi dapat POSITIF, NETRAL, atau NEGATIF terhadap kesiapan tim,
// moral pemain, harmoni taktik, dan pemberitaan media.
// ============================================================================

import { getSeededUnitFloat } from './careerSeedAndMatchLockEngine';
import type { ClubState } from './seasonEngine';
import {
  buildBalancedMatchdayBench7,
  evaluateStrictPositionFit,
  getTacticalLineBucket,
  isMainSquadTierPlayer,
  type Coach,
  type Formation,
  type Player,
} from './quantumEngine';

export type CoachRotationOutcomeTone = 'POSITIF' | 'NETRAL' | 'NEGATIF';

export interface CoachRotationSwapDetail {
  outPlayerId: string;
  outPlayerName: string;
  outPosition: string;
  outStamina: number;
  inPlayerId: string;
  inPlayerName: string;
  inPosition: string;
  inStamina: number;
  reasonLabel: string;
}

export interface CoachRotationMatchReport {
  clubId: string;
  clubName: string;
  coachName: string;
  swaps: CoachRotationSwapDetail[];
  outcomeTone: CoachRotationOutcomeTone;
  headline: string;
  summary: string;
  moraleShiftDelta: number;
  harmonyDelta: number;
  benchedStarDisputeRisk: boolean;
}

export interface CoachRotationEvaluation {
  rotatedClub: ClubState;
  report: CoachRotationMatchReport | null;
  swaps: CoachRotationSwapDetail[];
  starterReasonByPlayerId: Record<string, string>;
  benchReasonByPlayerId: Record<string, string>;
  hasRecommendedRotations: boolean;
}

const HIGH_PRESSING_TACTICS = new Set([
  'gegenpressing',
  'high_line_offside',
  'total_football',
]);

function getEffectivePositionGroup(pos: string): 'GK' | 'DEF' | 'MID' | 'ATT' {
  const bucket = getTacticalLineBucket(pos);
  return bucket === 'FWD' ? 'ATT' : bucket;
}

function extractCoachTraitCodes(coach?: Coach | null): Set<string> {
  const out = new Set<string>();
  if (!coach?.traits) return out;
  for (const t of coach.traits) {
    const raw = typeof t === 'string' ? t : t?.id ?? '';
    if (raw) out.add(raw.toUpperCase());
  }
  return out;
}

/**
 * Evaluasi Rotasi Pelatih Presisi (untuk pratinjau UI & tombol 1-ketuk "Terapkan Rotasi Pelatih"
 * maupun mode "Delegasi Rotasi Pelatih"):
 * a. Stamina starter < 70% (< 75% untuk taktik pressing tinggi) & ada pelapis bugar >= 85% selisih OVR <= 6.
 * b. Laga berstatus Pra-Musim Friendly atau akhir musim non-krusial (pelatih ber-playerDevelopment tinggi memprioritaskan U-21).
 * c. Proteksi akumulasi kartu: pemain inti mengoleksi 4 atau 9 kartu kuning menjelang laga besar.
 * d. Pemain yang baru pulih dari cedera (stamina < 80% / flag justRecoveredFromInjury / rhythmRecovery) dicadangkan dulu.
 */
export function evaluateCoachSquadRotation(params: {
  club: ClubState;
  opponentClub?: ClubState | null;
  coach?: Coach | null;
  formation?: Formation | null;
  players: Record<string, Player>;
  matchweek: number;
  matchType?: 'LEAGUE' | 'FRIENDLY';
  isBigMatchOrRivalry?: boolean;
  isNonCrucialLateSeason?: boolean;
  canPlayThisWeek?: (p: Player) => boolean;
}): CoachRotationEvaluation {
  const {
    club,
    opponentClub,
    coach,
    formation,
    players,
    matchweek,
    matchType = matchweek === 0 ? 'FRIENDLY' : 'LEAGUE',
    isBigMatchOrRivalry = false,
    isNonCrucialLateSeason = false,
    canPlayThisWeek,
  } = params;

  const traits = extractCoachTraitCodes(coach);
  const coachName = coach?.name ?? 'Pelatih Kepala';
  const tacticId = String(club.tacticId ?? '').toLowerCase();
  const isHighPressing = HIGH_PRESSING_TACTICS.has(tacticId);
  const staminaThreshold = isHighPressing ? 75 : 70;
  const isFriendly = matchType === 'FRIENDLY' || matchweek === 0;
  const isYouthPriorityCoach =
    (coach?.playerDevelopment ?? 70) >= 74 ||
    traits.has('TR_CO_RAR_ACADEMY_ARCHITECT') ||
    traits.has('TR_CO_COM_YOUTH_DEVELOPER');
  const isNearBigMatch =
    Boolean(isBigMatchOrRivalry) ||
    (opponentClub?.initialOvrRank ?? 20) <= 6 ||
    (opponentClub?.marketTier === 'ELITE');

  const isEligibleBackup = (p: Player | undefined): p is Player => {
    if (!p || !isMainSquadTierPlayer(p)) return false;
    if ((p.injuryWeeks ?? p.injuredMatchesRemaining ?? 0) > 0) return false;
    if ((p.suspendedWeeks ?? p.suspendedMatchesRemaining ?? 0) > 0) return false;
    if (canPlayThisWeek && !canPlayThisWeek(p)) return false;
    return true;
  };

  const nextXI = [...club.startingXI.slice(0, 11)];
  const fullBenchOrder = [...club.bench];
  const candidateBenchIds = Array.from(
    new Set([...fullBenchOrder, ...(club.reserveIds ?? [])])
  ).filter((id) => !nextXI.includes(id));

  const starterReasonByPlayerId: Record<string, string> = {};
  const benchReasonByPlayerId: Record<string, string> = {};
  const swaps: CoachRotationSwapDetail[] = [];
  const usedBenchIds = new Set<string>();

  const maxSwaps = isFriendly ? 5 : isNonCrucialLateSeason ? 4 : 3;

  for (let i = 0; i < nextXI.length && swaps.length < maxSwaps; i++) {
    const starterId = nextXI[i];
    const starter = players[starterId];
    if (!starter) continue;

    const slotPos =
      formation?.slots?.[i]?.pos ?? starter.primaryPosition ?? starter.primaryPos ?? 'CM';
    const starterStamina = Math.round(starter.stamina ?? 80);
    const starterOvr = starter.overall ?? starter.baseOvr ?? 70;
    const starterYellow = starter.seasonYellowCards ?? starter.yellowCards ?? 0;
    const isRecoveringFromInjury =
      Boolean(starter.justRecoveredFromInjury) ||
      (starter.rhythmRecoveryMatchesRemaining ?? 0) > 0;

    let triggerType: 'INJURY_RECOVERY' | 'STAMINA' | 'CARD_PROTECTION' | 'YOUTH_ROTATION' | null =
      null;
    let starterNote = '';

    // d. Baru pulih cedera (< 80% stamina / masih fase pemulihan ritme)
    if (isRecoveringFromInjury && starterStamina < 80) {
      triggerType = 'INJURY_RECOVERY';
      starterNote = `Baru pulih cedera (stamina ${starterStamina}% — mulai dari bangku cadangan)`;
    }
    // a. Kelelahan di bawah ambang taktik (< 70% atau < 75% untuk pressing tinggi)
    else if (starterStamina < staminaThreshold) {
      triggerType = 'STAMINA';
      starterNote = `Diistirahatkan karena stamina ${starterStamina}%`;
    }
    // c. Proteksi akumulasi 4 atau 9 kartu kuning menjelang laga besar
    else if (
      !isFriendly &&
      (starterYellow === 4 || starterYellow === 9) &&
      (isNearBigMatch || starter.age >= 24)
    ) {
      triggerType = 'CARD_PROTECTION';
      starterNote = `Proteksi ${starterYellow} kartu kuning`;
    }
    // b. Friendly pra-musim atau akhir musim non-krusial untuk memberi menit bermain U-21
    else if (
      (isFriendly || isNonCrucialLateSeason) &&
      slotPos !== 'GK' &&
      starter.age > 21 &&
      (isYouthPriorityCoach || isFriendly)
    ) {
      triggerType = 'YOUTH_ROTATION';
      starterNote = isFriendly
        ? 'Rotasi pramusim (beri menit bermain U-21)'
        : 'Rotasi akhir musim (orbitkan pemain U-21)';
    }

    if (!triggerType) continue;

    // Cari pelapis terbaik sesuai matriks posisi ketat & aturan kondisi
    const backups = candidateBenchIds
      .filter((bid) => !usedBenchIds.has(bid))
      .map((bid) => players[bid])
      .filter(isEligibleBackup)
      .filter((b) => {
        const fit = evaluateStrictPositionFit(b, slotPos);
        if (fit.isForbiddenCrossLine) return false;
        const bStamina = b.stamina ?? 80;
        const bOvr = b.overall ?? b.baseOvr ?? 70;
        const bRecovering =
          Boolean(b.justRecoveredFromInjury) ||
          (b.rhythmRecoveryMatchesRemaining ?? 0) > 0;
        if (bRecovering && bStamina < 80) return false;

        if (triggerType === 'STAMINA') {
          return bStamina >= 85 && starterOvr - bOvr <= 6;
        }
        if (triggerType === 'INJURY_RECOVERY') {
          return bStamina >= Math.max(75, starterStamina + 5) && starterOvr - bOvr <= 8;
        }
        if (triggerType === 'CARD_PROTECTION') {
          const bYellow = b.seasonYellowCards ?? b.yellowCards ?? 0;
          return bYellow !== 4 && bYellow !== 9 && bStamina >= 76 && starterOvr - bOvr <= 8;
        }
        // YOUTH_ROTATION
        return b.age <= 21 && bStamina >= 78 && starterOvr - bOvr <= 12;
      })
      .sort((a, b) => {
        const fitA = evaluateStrictPositionFit(a, slotPos).fitMultiplier;
        const fitB = evaluateStrictPositionFit(b, slotPos).fitMultiplier;
        const youthBoostA = a.age <= 21 && isYouthPriorityCoach ? 5 : 0;
        const youthBoostB = b.age <= 21 && isYouthPriorityCoach ? 5 : 0;
        const scoreA =
          (a.overall ?? a.baseOvr) * fitA + ((a.stamina ?? 80) - 75) * 0.25 + youthBoostA;
        const scoreB =
          (b.overall ?? b.baseOvr) * fitB + ((b.stamina ?? 80) - 75) * 0.25 + youthBoostB;
        return scoreB - scoreA;
      });

    const chosen = backups[0];
    if (!chosen) continue;

    usedBenchIds.add(chosen.id);
    nextXI[i] = chosen.id;

    starterReasonByPlayerId[starter.id] = starterNote;
    benchReasonByPlayerId[chosen.id] =
      triggerType === 'YOUTH_ROTATION'
        ? `Starter U-21 (${starter.name} dirotasi)`
        : `Masuk XI (${starterNote.toLowerCase()})`;

    swaps.push({
      outPlayerId: starter.id,
      outPlayerName: starter.name,
      outPosition: String(slotPos),
      outStamina: starterStamina,
      inPlayerId: chosen.id,
      inPlayerName: chosen.name,
      inPosition: String(chosen.primaryPosition ?? chosen.primaryPos ?? slotPos),
      inStamina: Math.round(chosen.stamina ?? 85),
      reasonLabel: starterNote,
    });
  }

  if (swaps.length === 0) {
    return {
      rotatedClub: club,
      report: null,
      swaps: [],
      starterReasonByPlayerId: {},
      benchReasonByPlayerId: {},
      hasRecommendedRotations: false,
    };
  }

  // Susun ulang Bangku Cadangan Matchday 7 seimbang (1 GK + 2 DEF + 2 MID + 2 FWD)
  const xiSet = new Set(nextXI);
  const poolForBench = Array.from(
    new Set([...club.startingXI, ...club.bench, ...(club.reserveIds ?? [])])
  )
    .filter((id) => !xiSet.has(id))
    .map((id) => players[id])
    .filter(isEligibleBackup);

  const balancedBench7 = buildBalancedMatchdayBench7(poolForBench, 7).map((p) => p.id);
  const balancedSet = new Set(balancedBench7);
  const extraMainIds = Array.from(
    new Set([...club.startingXI, ...club.bench])
  ).filter((id) => !xiSet.has(id) && !balancedSet.has(id));

  const nextBench = [...balancedBench7, ...extraMainIds];

  const swapText = swaps
    .map((s) => `${s.inPlayerName} menggantikan ${s.outPlayerName} (${s.reasonLabel})`)
    .join('; ');

  const report: CoachRotationMatchReport = {
    clubId: club.id,
    clubName: club.name,
    coachName,
    swaps,
    outcomeTone: 'POSITIF',
    headline: `${coachName} Terapkan ${swaps.length} Rotasi Taktis`,
    summary: `Keputusan rotasi pelatih: ${swapText}.`,
    moraleShiftDelta: swaps.some((s) => s.outStamina < 70) ? 1 : 0,
    harmonyDelta: 1,
    benchedStarDisputeRisk: false,
  };

  return {
    rotatedClub: {
      ...club,
      startingXI: nextXI,
      bench: nextBench,
    },
    report,
    swaps,
    starterReasonByPlayerId,
    benchReasonByPlayerId,
    hasRecommendedRotations: true,
  };
}

export function evaluateAutonomousCoachSquadRotation(params: {
  club: ClubState;
  opponentClub?: ClubState | null;
  coach?: Coach | null;
  players: Record<string, Player>;
  matchweek: number;
  isRivalry?: boolean;
  canPlayThisWeek: (p: Player) => boolean;
  careerSeed?: number;
}): {
  rotatedClub: ClubState;
  report: CoachRotationMatchReport | null;
} {
  const {
    club,
    opponentClub,
    coach,
    players,
    matchweek,
    isRivalry = false,
    canPlayThisWeek,
    careerSeed = 2026,
  } = params;

  const traits = extractCoachTraitCodes(coach);
  const coachName = coach?.name ?? 'Pelatih Kepala';
  const coachTactical = coach?.tacticalRating ?? 74;

  // Hitung kecenderungan rotasi pelatih
  let rotationAffinity = 0.42;
  if (traits.has('TR_CO_RAR_ACADEMY_ARCHITECT') || traits.has('TR_CO_COM_YOUTH_DEVELOPER')) {
    rotationAffinity += 0.24;
  }
  if (traits.has('TR_CO_COM_TACTICAL_PRAGMATIST')) {
    rotationAffinity += 0.1;
  }
  if (traits.has('TR_CO_COM_STUBBORN')) {
    rotationAffinity -= 0.22;
  }
  if (isRivalry) {
    rotationAffinity -= 0.2;
  }

  // Hitung selisih kekuatan terhadap lawan (lebih berani rotasi jika lawan lebih ringan)
  const avgClubOvr =
    club.startingXI.length > 0
      ? club.startingXI.reduce((s, id) => s + (players[id]?.overall ?? 70), 0) /
        club.startingXI.length
      : 72;
  const avgOppOvr =
    opponentClub && opponentClub.startingXI.length > 0
      ? opponentClub.startingXI.reduce((s, id) => s + (players[id]?.overall ?? 70), 0) /
        opponentClub.startingXI.length
      : 72;
  if (avgClubOvr - avgOppOvr >= 4) {
    rotationAffinity += 0.18;
  } else if (avgOppOvr - avgClubOvr >= 5) {
    rotationAffinity -= 0.1;
  }

  const nextXI = [...club.startingXI];
  const nextBench = [...club.bench];
  const swaps: CoachRotationSwapDetail[] = [];

  const availableBenchPool = nextBench
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p && canPlayThisWeek(p) && isMainSquadTierPlayer(p)));

  if (availableBenchPool.length === 0) {
    return { rotatedClub: club, report: null };
  }

  const maxSwaps = isRivalry ? 2 : 3;

  for (let i = 0; i < nextXI.length && swaps.length < maxSwaps; i++) {
    const starterId = nextXI[i];
    const starter = players[starterId];
    if (!starter) continue;

    const starterStamina = starter.stamina ?? 80;
    const starterYellow = starter.seasonYellowCards ?? starter.yellowCards ?? 0;
    const starterGroup = getEffectivePositionGroup(starter.primaryPosition ?? 'CM');
    const starterOvr = starter.overall ?? 70;
    // Jaga kiper utama kecuali benar-benar kelelahan parah
    if (starterGroup === 'GK' && starterStamina >= 62) continue;

    let triggerReason = '';
    let swapChance = 0;
    if (
      (starter.justRecoveredFromInjury || (starter.rhythmRecoveryMatchesRemaining ?? 0) > 0) &&
      starterStamina < 80
    ) {
      swapChance = 0.92;
      triggerReason = 'Pemulihan Cedera (Cadangan)';
    } else if (starterStamina < 58) {
      swapChance = 0.88;
      triggerReason = `Diistirahatkan karena stamina ${Math.round(starterStamina)}%`;
    } else if (starterStamina < 70) {
      swapChance = 0.45 + rotationAffinity * 0.45;
      triggerReason = `Diistirahatkan karena stamina ${Math.round(starterStamina)}%`;
    } else if ((starterYellow === 4 || starterYellow === 9) && !isRivalry) {
      swapChance = 0.55;
      triggerReason = `Proteksi ${starterYellow} kartu kuning`;
    } else if (rotationAffinity >= 0.45 && matchweek >= 3) {
      swapChance = Math.max(0.05, (rotationAffinity - 0.35) * 0.35);
      triggerReason = 'Kesempatan Pemain Segar';
    }

    if (swapChance <= 0) continue;

    const roll = getSeededUnitFloat(
      careerSeed,
      `COACH_ROT_${club.id}_W${matchweek}_${starterId}`
    );
    if (roll > swapChance) continue;

    const slotPos = starter.primaryPosition ?? 'CM';
    const candidates = availableBenchPool
      .filter(
        (b) =>
          nextBench.includes(b.id) &&
          !evaluateStrictPositionFit(b, slotPos).isForbiddenCrossLine &&
          getEffectivePositionGroup(b.primaryPosition ?? 'CM') === starterGroup &&
          (b.stamina ?? 80) >= Math.max(starterStamina + 6, 80) &&
          starterOvr - (b.overall ?? 70) <= 6
      )
      .sort((a, b) => {
        const youthBonusA =
          (traits.has('TR_CO_COM_YOUTH_DEVELOPER') || traits.has('TR_CO_RAR_ACADEMY_ARCHITECT')) &&
          a.age <= 21
            ? 4
            : 0;
        const youthBonusB =
          (traits.has('TR_CO_COM_YOUTH_DEVELOPER') || traits.has('TR_CO_RAR_ACADEMY_ARCHITECT')) &&
          b.age <= 21
            ? 4
            : 0;
        return (b.overall ?? 70) + youthBonusB - ((a.overall ?? 70) + youthBonusA);
      });

    const chosen = candidates[0];
    if (!chosen) continue;

    const benchIdx = nextBench.indexOf(chosen.id);
    if (benchIdx < 0) continue;

    nextXI[i] = chosen.id;
    nextBench[benchIdx] = starterId;

    swaps.push({
      outPlayerId: starter.id,
      outPlayerName: starter.name,
      outPosition: starter.primaryPosition ?? 'CM',
      outStamina: Math.round(starterStamina),
      inPlayerId: chosen.id,
      inPlayerName: chosen.name,
      inPosition: chosen.primaryPosition ?? 'CM',
      inStamina: Math.round(chosen.stamina ?? 85),
      reasonLabel:
        chosen.age <= 21 && triggerReason === 'Kesempatan Pemain Segar'
          ? 'Orbitkan Talenta Muda'
          : triggerReason,
    });
  }

  if (swaps.length === 0) {
    return { rotatedClub: club, report: null };
  }

  const outcomeRoll = getSeededUnitFloat(
    careerSeed,
    `COACH_ROT_OUT_${club.id}_W${matchweek}`
  );
  const fatigueTriggered = swaps.some((s) => s.outStamina < 68);
  const successProb =
    0.42 +
    (coachTactical - 70) / 80 +
    (fatigueTriggered ? 0.14 : -0.05) -
    (swaps.length >= 3 ? 0.1 : 0) -
    (isRivalry ? 0.12 : 0);

  let outcomeTone: CoachRotationOutcomeTone = 'NETRAL';
  let moraleShiftDelta = 0;
  let harmonyDelta = 0;
  let benchedStarDisputeRisk = false;

  if (outcomeRoll < Math.max(0.2, Math.min(0.78, successProb))) {
    outcomeTone = 'POSITIF';
    moraleShiftDelta = 2;
    harmonyDelta = 1;
  } else if (outcomeRoll > Math.max(0.45, successProb + 0.18)) {
    outcomeTone = 'NEGATIF';
    moraleShiftDelta = -2;
    harmonyDelta = -2;
    benchedStarDisputeRisk = swaps.some(
      (s) => (players[s.outPlayerId]?.overall ?? 70) >= avgClubOvr + 2 && s.outStamina >= 68
    );
  }

  const swapText = swaps
    .map((s) => `${s.inPlayerName} menggantikan ${s.outPlayerName}`)
    .join(', ');

  const headline =
    outcomeTone === 'POSITIF'
      ? `Rotasi Cerdas ${coachName} Segarkan ${club.name}`
      : outcomeTone === 'NEGATIF'
        ? `Rotasi Berisiko ${coachName} Tuai Tanda Tanya`
        : `${coachName} Lakukan Rotasi Terukur di ${club.name}`;

  const summary =
    outcomeTone === 'POSITIF'
      ? `Keputusan merotasi ${swaps.length} pemain (${swapText}) menjaga energi skuad tetap prima dan menyuntikkan gairah baru.`
      : outcomeTone === 'NEGATIF'
        ? `Perubahan ${swaps.length} starter (${swapText}) sempat mengganggu kekompakan lini dan memicu ketidakpuasan sebagian pemain inti.`
        : `Pelatih mengistirahatkan ${swaps.length} pemain utama (${swapText}) demi menjaga keseimbangan fisik sepanjang jadwal liga.`;

  return {
    rotatedClub: {
      ...club,
      startingXI: nextXI,
      bench: nextBench,
    },
    report: {
      clubId: club.id,
      clubName: club.name,
      coachName,
      swaps,
      outcomeTone,
      headline,
      summary,
      moraleShiftDelta,
      harmonyDelta,
      benchedStarDisputeRisk,
    },
  };
}
