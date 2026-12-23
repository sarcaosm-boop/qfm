// ============================================================================
// UNIFIED PLAYER FITNESS & STAMINA SYSTEM
// Single source of truth for rationality, thresholds, exertion, recovery,
// performance impact curve, and fatigue injury risk.
// Game: Quantum Pitch: Football Tactic Sim
// ============================================================================

export const FITNESS_THRESHOLDS = {
  /** >= 80%: Kondisi puncak / prima */
  PEAK_MIN: 80,
  /** >= 65%: Siap bermain penuh */
  READY_MIN: 65,
  /** >= 50%: Lelah, disarankan rotasi */
  TIRED_MIN: 50,
  /** < 50%: Kritis, risiko cedera & kolaps performa tinggi */
  CRITICAL_MAX: 49,
  /** Pemicu pergantian darurat babak pertama (outfield) */
  EARLY_SUB_MAX: 60,
  /** Pemicu proyeksi pergantian kelelahan babak kedua */
  SECOND_HALF_SUB_PROJECTION_MAX: 66,
  /** Pemicu isu/perselisihan kelelahan & sorotan konferensi pers */
  LOW_STAMINA_ALERT_THRESHOLD: 64,
  /** Batas atas pemulihan kebugaran selama pemain masih cedera medis */
  INJURED_RECOVERY_CAP: 88,
} as const;

export type FitnessTier = 'PEAK' | 'READY' | 'TIRED' | 'CRITICAL';

export interface FitnessTierMeta {
  tier: FitnessTier;
  label: string;
  barClass: string;
  textClass: string;
  isWarning: boolean;
  isCritical: boolean;
}

export const POSITION_EXERTION_FACTOR: Record<string, number> = {
  GK: 0.4,
  CB: 0.82,
  SW: 0.8,
  ST: 0.94,
  CF: 0.96,
  CAM: 1.02,
  CDM: 1.06,
  CM: 1.1,
  LM: 1.12,
  RM: 1.12,
  LW: 1.12,
  RW: 1.12,
  LWB: 1.14,
  RWB: 1.14,
  LB: 1.14,
  RB: 1.14,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getPositionExertionFactor(position?: string): number {
  if (!position) return 1.0;
  return POSITION_EXERTION_FACTOR[position.toUpperCase()] ?? 1.0;
}

export function getFitnessTierMeta(stamina: number): FitnessTierMeta {
  const s = clamp(Math.round(stamina), 0, 100);
  if (s >= FITNESS_THRESHOLDS.PEAK_MIN) {
    return {
      tier: 'PEAK',
      label: 'Prima',
      barClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
      isWarning: false,
      isCritical: false,
    };
  }
  if (s >= FITNESS_THRESHOLDS.READY_MIN) {
    return {
      tier: 'READY',
      label: 'Siap',
      barClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
      isWarning: false,
      isCritical: false,
    };
  }
  if (s >= FITNESS_THRESHOLDS.TIRED_MIN) {
    return {
      tier: 'TIRED',
      label: 'Lelah',
      barClass: 'bg-amber-400',
      textClass: 'text-amber-300',
      isWarning: true,
      isCritical: false,
    };
  }
  return {
    tier: 'CRITICAL',
    label: 'Kritis',
    barClass: 'bg-rose-500',
    textClass: 'text-rose-300',
    isWarning: true,
    isCritical: true,
  };
}

/**
 * Kurva dampak stamina terhadap efektivitas OVR/performa secara realistis:
 * - 85-100%: 98.5% - 100.0% (hampir tanpa penalti saat bugar)
 * - 70-84% : 94.0% - 98.5%  (penurunan halus)
 * - 55-69% : 86.0% - 94.0%  (mulai terasa lambat / perlu rotasi)
 * - 40-54% : 74.0% - 86.0%  (kelelahan berat, penurunan tajam)
 * - 0-39%  : 56.0% - 74.0%  (kolaps performa)
 */
export function computeStaminaPerformanceMultiplier(stamina: number): number {
  const s = clamp(Number.isFinite(stamina) ? stamina : 100, 0, 100);
  if (s >= 85) {
    return 0.985 + ((s - 85) / 15) * 0.015;
  }
  if (s >= 70) {
    return 0.94 + ((s - 70) / 15) * 0.045;
  }
  if (s >= 55) {
    return 0.86 + ((s - 55) / 15) * 0.08;
  }
  if (s >= 40) {
    return 0.74 + ((s - 40) / 15) * 0.12;
  }
  return 0.56 + (s / 40) * 0.18;
}

/**
 * Faktor kelelahan tambahan jika pemain dipaksa turun sebagai starter
 * dalam kondisi kebugaran sudah menurun (< 70%).
 */
export function computeStartingFatigueStrainFactor(
  startingStamina: number
): number {
  const s = clamp(startingStamina, 0, 100);
  if (s < 50) return 1.18;
  if (s < 65) return 1.1;
  if (s < 75) return 1.04;
  return 1.0;
}

/**
 * Risiko cedera akibat kelelahan yang seragam di seluruh mesin pertandingan.
 */
export function computeFatigueInjuryRiskFactor(params: {
  stamina: number;
  position?: string;
}): number {
  const s = clamp(params.stamina, 0, 100);
  const posUpper = params.position?.toUpperCase() ?? '';
  const positionScale = posUpper === 'GK' ? 0.35 : 1.0;

  let baseRisk = 0.005;
  if (s < 40) baseRisk = 0.062;
  else if (s < 55) baseRisk = 0.036;
  else if (s < 68) baseRisk = 0.016;

  return baseRisk * positionScale;
}

/**
 * Pemulihan stamina mingguan TUNGGAL & RASIONAL berdasarkan usia, beban menit bermain,
 * status istirahat penuh / cadangan, status cedera, dan modifier trait individu pemain.
 *
 * Contoh keseimbangan (taktik seimbang, CM kehilangan ~18 per 90'):
 * - Starter 90' usia 25 thn: +12 -> net -6/pekan (butuh rotasi tiap ~4-5 laga beruntun)
 * - Starter 90' Gegenpress (loss ~21): +12 -> net -9/pekan (wajib rotasi lebih sering)
 * - GK 90' (loss ~7): +12 -> tetap stabil 95-100%
 * - Istirahat penuh 0' (bangku): +22 -> pulih penuh dalam 1-2 pekan
 * - Di luar 18 pemain hari laga: +25
 * - Sedang cedera medis: +10, batas atas 88% sampai dinyatakan pulih
 */
export function computeWeeklyStaminaRecovery(params: {
  currentStamina: number;
  age: number;
  minutesPlayed: number;
  isOutsideMatchday18?: boolean;
  isInjured?: boolean;
  individualRecoveryMult?: number;
}): number {
  const {
    currentStamina,
    age,
    minutesPlayed,
    isOutsideMatchday18 = false,
    isInjured = false,
    individualRecoveryMult = 1.0,
  } = params;

  const baseAgeRecovery =
    age <= 23 ? 13 : age <= 28 ? 12 : age <= 31 ? 10 : 9;

  if (isInjured) {
    const rehabGain = Math.round(baseAgeRecovery * 0.85 * clamp(individualRecoveryMult, 0.85, 1.15));
    return clamp(
      Math.round(currentStamina + rehabGain),
      15,
      FITNESS_THRESHOLDS.INJURED_RECOVERY_CAP
    );
  }

  let workloadBonus = 0;
  if (minutesPlayed <= 0) {
    workloadBonus = isOutsideMatchday18 ? 13 : 10;
  } else if (minutesPlayed < 30) {
    workloadBonus = 6;
  } else if (minutesPlayed < 55) {
    workloadBonus = 3;
  } else if (minutesPlayed < 75) {
    workloadBonus = 1;
  } else {
    workloadBonus = 0;
  }

  const totalGain = Math.round(
    (baseAgeRecovery + workloadBonus) *
      clamp(individualRecoveryMult, 0.85, 1.15)
  );
  return clamp(Math.round(currentStamina + totalGain), 15, 100);
}
