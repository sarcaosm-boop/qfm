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
import type { Coach, Player } from './quantumEngine';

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

function getEffectivePositionGroup(pos: string): 'GK' | 'DEF' | 'MID' | 'ATT' {
  const p = String(pos || 'CM').toUpperCase();
  if (p === 'GK') return 'GK';
  if (p === 'CB' || p === 'LB' || p === 'RB') return 'DEF';
  if (p === 'ST' || p === 'CF' || p === 'LW' || p === 'RW') return 'ATT';
  return 'MID';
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
    .filter((p): p is Player => Boolean(p && canPlayThisWeek(p)));

  if (availableBenchPool.length === 0) {
    return { rotatedClub: club, report: null };
  }

  const maxSwaps = isRivalry ? 2 : 3;

  for (let i = 0; i < nextXI.length && swaps.length < maxSwaps; i++) {
    const starterId = nextXI[i];
    const starter = players[starterId];
    if (!starter) continue;

    const starterStamina = starter.stamina ?? 80;
    const starterYellow = starter.yellowCards ?? 0;
    const starterGroup = getEffectivePositionGroup(starter.primaryPosition ?? 'CM');
    const starterOvr = starter.overall ?? 70;
    // Jaga kiper utama kecuali benar-benar kelelahan parah
    if (starterGroup === 'GK' && starterStamina >= 62) continue;

    let triggerReason = '';
    let swapChance = 0;
    if (starterStamina < 58) {
      swapChance = 0.88;
      triggerReason = 'Pemulihan Kelelahan Berat';
    } else if (starterStamina < 68) {
      swapChance = 0.42 + rotationAffinity * 0.45;
      triggerReason = 'Manajemen Kebugaran';
    } else if (starterYellow >= 4 && !isRivalry) {
      swapChance = 0.48;
      triggerReason = 'Hindari Akumulasi Kartu';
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

    // Cari pengganti yang bugar & cocok grup posisinya
    const candidates = availableBenchPool
      .filter(
        (b) =>
          nextBench.includes(b.id) &&
          getEffectivePositionGroup(b.primaryPosition ?? 'CM') === starterGroup &&
          (b.stamina ?? 80) >= starterStamina + 6 &&
          (b.overall ?? 70) >= starterOvr - 11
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

  // Evaluasi dampak rotasi (bisa POSITIF, NETRAL, atau NEGATIF)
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
