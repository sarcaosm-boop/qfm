// ============================================================================
// 52-WEEK FOOTBALL CALENDAR, TRANSFER WINDOWS, BREAKS & OPTIONAL CAMP ENGINE
// File: src/engine/footballCalendarEngine.ts
// ============================================================================

import { ClubEntity } from '../types/dynasty';
import { FITNESS_THRESHOLDS } from './fitnessSystem';

export type CalendarPhaseType =
  | 'POST_SEASON_HOLIDAY' // Libur Pasca-Musim (Tanpa Laga)
  | 'PRE_SEASON_CAMP' // Pra-Musim, Pilihan Camp & Transfer Awal Musim (Tanpa Laga Liga)
  | 'LEAGUE_FIRST_HALF' // Paruh Pertama Kompetisi (Laga 1 - 17)
  | 'INTERNATIONAL_BREAK' // Jeda Internasional (Tanpa Laga Liga)
  | 'MID_SEASON_BREAK' // Jeda Tengah Musim & Bursa Transfer Januari (Tanpa Laga Liga)
  | 'LEAGUE_SECOND_HALF'; // Paruh Kedua Kompetisi & Bursa Januari (Laga 18 - 38)

export interface CalendarWeekDescriptor {
  weekOfYear: number; // 1 - 52
  monthName: string; // 'Januari' - 'Desember'
  weekInMonth: number; // 1 - 5
  displayLabel: string; // Contoh: 'Januari Pekan 1'
  phase: CalendarPhaseType;
  phaseTitle: string;
  hasLeagueMatch: boolean;
  leagueMatchdayNumber: number | null; // 1 - 38 atau null jika pekan non-laga
  isTransferWindowOpen: boolean;
  transferWindowLabel: string | null;
  canStartTrainingCamp: boolean;
  activityHint: string;
}

export type TrainingCampLocationId =
  | 'NONE'
  | 'HIGH_ALTITUDE_MOUNTAIN'
  | 'ELITE_TACTICAL_CENTER'
  | 'COMMERCIAL_WORLD_TOUR'
  | 'YOUTH_ACADEMY_COMPLEX';

export interface TrainingCampCatalogItem {
  id: TrainingCampLocationId;
  name: string;
  subtitle: string;
  weeklyNetCashDelta: number; // Negatif = biaya, Positif = pemasukan tur
  staminaBonusPerWeek: number;
  tacticalCohesionBonusPerWeek: number;
  supporterMoodDeltaPerWeek: number;
  youthGrowthPointsPerWeek: number;
  injuryProtectionBonus: number;
}

export interface ActiveTrainingCampPlan {
  locationId: TrainingCampLocationId;
  locationName: string;
  totalWeeks: number; // 1 - 3 minggu
  weeksCompleted: number;
  startWeekLabel: string;
}

export interface SeasonCalendarState {
  seasonYear: number; // Contoh: 2026 (Musim 2026/2027)
  currentWeekOfYear: number; // 1 - 52 (Mulai karier baru di Minggu 29 = Juli Pekan 3)
  activeCampPlan: ActiveTrainingCampPlan | null;
  campDecisionMadeThisPreseason: boolean;
  activeCampTacticalBonus: number; // Bonus taktik hasil camp (0 s/d 0.04)
  activeCampInjuryReduction: number; // Pengurang risiko cedera hasil camp (0 s/d 0.15)
  lastWeekSummaryNote: string;
}

/**
 * 1. KATALOG LOKASI CAMP LATIHAN (TERMASUK OPSI TIDAK MEMAKAI CAMP)
 */
export const TRAINING_CAMP_CATALOG: TrainingCampCatalogItem[] = [
  {
    id: 'NONE',
    name: 'Tidak Pakai Camp (Latihan di Markas)',
    subtitle:
      'Tanpa biaya tambahan; fokus penuh pada penyusunan tim dan negosiasi bursa transfer.',
    weeklyNetCashDelta: 0,
    staminaBonusPerWeek: 3,
    tacticalCohesionBonusPerWeek: 0,
    supporterMoodDeltaPerWeek: 0,
    youthGrowthPointsPerWeek: 0,
    injuryProtectionBonus: 0,
  },
  {
    id: 'HIGH_ALTITUDE_MOUNTAIN',
    name: 'Pegunungan Sejuk (Dataran Tinggi)',
    subtitle:
      'Meningkatkan kebugaran maksimal dan menekan risiko cedera pada paruh pertama musim.',
    weeklyNetCashDelta: -0.8,
    staminaBonusPerWeek: 8,
    tacticalCohesionBonusPerWeek: 0.005,
    supporterMoodDeltaPerWeek: 0,
    youthGrowthPointsPerWeek: 0,
    injuryProtectionBonus: 0.05,
  },
  {
    id: 'ELITE_TACTICAL_CENTER',
    name: 'Pusat Taktik Modern',
    subtitle:
      'Mempercepat pemahaman formasi dan filosofi bermain sebelum kompetisi dimulai.',
    weeklyNetCashDelta: -1.1,
    staminaBonusPerWeek: 4,
    tacticalCohesionBonusPerWeek: 0.013,
    supporterMoodDeltaPerWeek: 0,
    youthGrowthPointsPerWeek: 1,
    injuryProtectionBonus: 0.01,
  },
  {
    id: 'COMMERCIAL_WORLD_TOUR',
    name: 'Tur Komersial & Laga Uji Coba',
    subtitle:
      'Menambah kas klub dan antusiasme suporter, namun pemulihan fisik lebih ringan.',
    weeklyNetCashDelta: 1.35,
    staminaBonusPerWeek: 1,
    tacticalCohesionBonusPerWeek: 0.004,
    supporterMoodDeltaPerWeek: 3,
    youthGrowthPointsPerWeek: 0,
    injuryProtectionBonus: 0,
  },
  {
    id: 'YOUTH_ACADEMY_COMPLEX',
    name: 'Kompleks Akademi Terpadu',
    subtitle:
      'Program intensif untuk mempercepat perkembangan pemain muda U-21.',
    weeklyNetCashDelta: -0.5,
    staminaBonusPerWeek: 5,
    tacticalCohesionBonusPerWeek: 0.006,
    supporterMoodDeltaPerWeek: 1,
    youthGrowthPointsPerWeek: 3,
    injuryProtectionBonus: 0.02,
  },
];

/**
 * 2. KONSTRUKSI KALENDER TAHUNAN TEPAT 52 PEKAN (JANUARI PEKAN 1 - DESEMBER PEKAN 4)
 * Distribusi 12 bulan: Jan(5), Feb(4), Mar(4), Apr(5), Mei(4), Jun(4),
 * Jul(5), Agu(4), Sep(4), Okt(5), Nov(4), Des(4) = 52 Pekan
 */
const MONTHS_52_WEEK_STRUCTURE: Array<{ month: string; weeks: number }> = [
  { month: 'Januari', weeks: 5 }, // Minggu 1 - 5
  { month: 'Februari', weeks: 4 }, // Minggu 6 - 9
  { month: 'Maret', weeks: 4 }, // Minggu 10 - 13
  { month: 'April', weeks: 5 }, // Minggu 14 - 18
  { month: 'Mei', weeks: 4 }, // Minggu 19 - 22
  { month: 'Juni', weeks: 4 }, // Minggu 23 - 26
  { month: 'Juli', weeks: 5 }, // Minggu 27 - 31
  { month: 'Agustus', weeks: 4 }, // Minggu 32 - 35
  { month: 'September', weeks: 4 }, // Minggu 36 - 39
  { month: 'Oktober', weeks: 5 }, // Minggu 40 - 44
  { month: 'November', weeks: 4 }, // Minggu 45 - 48
  { month: 'Desember', weeks: 4 }, // Minggu 49 - 52
];

export function buildAnnual52WeekCalendar(): CalendarWeekDescriptor[] {
  const calendar: CalendarWeekDescriptor[] = [];
  let weekOfYear = 1;

  for (const m of MONTHS_52_WEEK_STRUCTURE) {
    for (let w = 1; w <= m.weeks; w++) {
      const displayLabel = `${m.month} Pekan ${w}`;

      let phase: CalendarPhaseType = 'LEAGUE_FIRST_HALF';
      let phaseTitle = 'Kompetisi Liga';
      let hasLeagueMatch = false;
      let isTransferWindowOpen = false;
      let transferWindowLabel: string | null = null;
      let canStartTrainingCamp = false;
      let activityHint = '';

      if (weekOfYear >= 25 && weekOfYear <= 28) {
        phase = 'POST_SEASON_HOLIDAY';
        phaseTitle = 'Libur Pasca-Musim';
        activityHint =
          'Masa liburan skuad, pemulihan kebugaran penuh, dan penataan kontrak musim baru.';
      } else if (weekOfYear >= 29 && weekOfYear <= 33) {
        phase = 'PRE_SEASON_CAMP';
        phaseTitle = 'Pra-Musim';
        isTransferWindowOpen = true;
        transferWindowLabel = 'Bursa Transfer Dibuka';
        canStartTrainingCamp = true;
        activityHint =
          'Waktu persiapan pra-musim: Anda dapat memilih program Camp Latihan atau langsung merapikan skuad di bursa transfer.';
      } else if (weekOfYear === 41 || weekOfYear === 47 || weekOfYear === 13) {
        phase = 'INTERNATIONAL_BREAK';
        phaseTitle = 'Jeda Internasional';
        activityHint =
          'Tidak ada pertandingan liga pekan ini. Gunakan untuk pemulihan stamina, penyembuhan cedera, dan evaluasi taktik.';
      } else if (weekOfYear === 1 || weekOfYear === 2) {
        phase = 'MID_SEASON_BREAK';
        phaseTitle = 'Tengah Musim';
        isTransferWindowOpen = false;
        transferWindowLabel = null;
        activityHint =
          'Jeda paruh musim tanpa pertandingan liga. Bursa transfer tengah musim resmi dibuka pada Pekan 19–20 (MW 19–20).';
      } else if (weekOfYear >= 3 && weekOfYear <= 5) {
        phase = 'LEAGUE_SECOND_HALF';
        phaseTitle = 'Paruh Kedua';
        hasLeagueMatch = true;
        isTransferWindowOpen = false;
        transferWindowLabel = null;
        activityHint =
          'Pertandingan liga berlanjut. Evaluasi kedalaman skuad menjelang jendela transfer tengah musim resmi.';
      } else if (weekOfYear >= 34 && weekOfYear <= 52) {
        phase = 'LEAGUE_FIRST_HALF';
        phaseTitle = 'Paruh Pertama';
        hasLeagueMatch = true;
        activityHint = 'Pekan pertandingan resmi Paruh Pertama Kompetisi.';
      } else {
        phase = 'LEAGUE_SECOND_HALF';
        phaseTitle = 'Paruh Kedua';
        hasLeagueMatch = true;
        activityHint = 'Pekan pertandingan resmi Paruh Kedua Kompetisi.';
      }

      calendar.push({
        weekOfYear,
        monthName: m.month,
        weekInMonth: w,
        displayLabel,
        phase,
        phaseTitle,
        hasLeagueMatch,
        leagueMatchdayNumber: null,
        isTransferWindowOpen,
        transferWindowLabel,
        canStartTrainingCamp,
        activityHint,
      });

      weekOfYear += 1;
    }
  }

  const seasonOrderIndices = [
    ...Array.from({ length: 52 - 28 }, (_, i) => 28 + i), // Minggu 29..52
    ...Array.from({ length: 28 }, (_, i) => i), // Minggu 1..28
  ];

  let matchCounter = 1;
  for (const idx of seasonOrderIndices) {
    if (calendar[idx].hasLeagueMatch && matchCounter <= 38) {
      calendar[idx].leagueMatchdayNumber = matchCounter;
      // Aturan Resmi Bursa Transfer FIFA: Matchweek 1–18 & 21–38 TERTUTUP,
      // hanya Matchweek 19–20 (Bursa Tengah Musim) yang dibuka selama musim liga berjalan.
      if (matchCounter === 19 || matchCounter === 20) {
        calendar[idx].isTransferWindowOpen = true;
        calendar[idx].transferWindowLabel =
          matchCounter === 20
            ? 'Pekan Terakhir Bursa (MW 20)!'
            : 'Bursa Tengah Musim (MW 19–20)';
        calendar[idx].activityHint =
          matchCounter === 20
            ? 'Pekan terakhir Bursa Transfer Tengah Musim (MW 20). Selesaikan negosiasi antar-klub sebelum jendela ditutup.'
            : 'Bursa Transfer Tengah Musim resmi dibuka (MW 19–20). Negosiasi transfer tunai dan barter aktif pekan ini.';
      } else {
        calendar[idx].isTransferWindowOpen = false;
        calendar[idx].transferWindowLabel = null;
      }
      matchCounter += 1;
    }
  }

  return calendar;
}

export const ANNUAL_52_WEEK_CALENDAR = buildAnnual52WeekCalendar();

export function getNextTransferWindowDescription(weekOfYear: number): string {
  const normalized = ((weekOfYear - 1 + 52) % 52) + 1;
  const info = ANNUAL_52_WEEK_CALENDAR[normalized - 1];
  if (info.isTransferWindowOpen) {
    return info.transferWindowLabel ?? 'Bursa Transfer Dibuka';
  }
  const md = info.leagueMatchdayNumber;
  if ((md !== null && md < 19) || normalized >= 34 || normalized <= 3) {
    return 'Bursa transfer berikutnya dibuka pada Pekan 19–20 (Bursa Tengah Musim FIFA).';
  }
  return 'Bursa transfer berikutnya dibuka pada Offseason (Stage 5) & Pra-Musim (Pekan 29–33).';
}

export function getCalendarWeekInfo(weekOfYear: number): CalendarWeekDescriptor {
  const normalized = ((weekOfYear - 1 + 52) % 52) + 1;
  return ANNUAL_52_WEEK_CALENDAR[normalized - 1];
}

export function findCalendarWeekForLeagueMatchday(
  matchday: number
): CalendarWeekDescriptor {
  const clamped = Math.max(1, Math.min(38, Math.round(matchday)));
  return (
    ANNUAL_52_WEEK_CALENDAR.find((w) => w.leagueMatchdayNumber === clamped) ??
    getCalendarWeekInfo(34)
  );
}

/**
 * 3. INISIALISASI STATUS KALENDER UNTUK KARIER BARU (MULAI JULI PEKAN 3 / PRA-MUSIM)
 */
export function createInitialSeasonCalendar(
  seasonYear = 2026
): SeasonCalendarState {
  return {
    seasonYear,
    currentWeekOfYear: 29, // Juli Pekan 3 (Awal Pra-Musim & Pilihan Camp)
    activeCampPlan: null,
    campDecisionMadeThisPreseason: false,
    activeCampTacticalBonus: 0,
    activeCampInjuryReduction: 0,
    lastWeekSummaryNote:
      'Pra-musim dimulai pada Juli Pekan 3. Anda bebas memilih Camp Latihan atau langsung melanjutkan ke pekan berikutnya.',
  };
}

/**
 * 4. MENERAPKAN PILIHAN CAMP LATIHAN (ATAU MEMILIH TIDAK PAKAI CAMP)
 */
export function configurePreseasonTrainingCamp(params: {
  calendarState: SeasonCalendarState;
  locationId: TrainingCampLocationId;
  durationWeeks: number; // 1, 2, atau 3 minggu (diabaikan jika locationId === 'NONE')
}): {
  ok: boolean;
  message: string;
  updatedCalendar: SeasonCalendarState;
} {
  const { calendarState, locationId, durationWeeks } = params;
  const currentInfo = getCalendarWeekInfo(calendarState.currentWeekOfYear);

  if (locationId === 'NONE') {
    return {
      ok: true,
      message:
        'Anda memilih tidak mengadakan camp. Tim berlatih reguler di markas tanpa biaya tambahan.',
      updatedCalendar: {
        ...calendarState,
        activeCampPlan: null,
        campDecisionMadeThisPreseason: true,
        lastWeekSummaryNote: 'Tim menjalani latihan reguler di markas sendiri.',
      },
    };
  }

  const maxAvailableWeeks = Math.max(1, 34 - calendarState.currentWeekOfYear);
  const clampedWeeks = Math.max(
    1,
    Math.min(3, Math.min(durationWeeks, maxAvailableWeeks))
  );
  const campSpec =
    TRAINING_CAMP_CATALOG.find((c) => c.id === locationId) ??
    TRAINING_CAMP_CATALOG[0];

  return {
    ok: true,
    message: `Camp ${campSpec.name} dijadwalkan selama ${clampedWeeks} minggu mulai ${currentInfo.displayLabel}.`,
    updatedCalendar: {
      ...calendarState,
      campDecisionMadeThisPreseason: true,
      activeCampPlan: {
        locationId,
        locationName: campSpec.name,
        totalWeeks: clampedWeeks,
        weeksCompleted: 0,
        startWeekLabel: currentInfo.displayLabel,
      },
      lastWeekSummaryNote: `Program ${campSpec.name} (${clampedWeeks} minggu) aktif mulai ${currentInfo.displayLabel}.`,
    },
  };
}

/**
 * 5. MEMAJUKAN KALENDER 1 PEKAN (MEMPROSES CAMP, LIBURAN, JEDA, ATAU LAGA LIGA)
 */
export function advanceCalendarByOneWeek(params: {
  calendarState: SeasonCalendarState;
  userClub: ClubEntity;
}): {
  updatedCalendar: SeasonCalendarState;
  updatedClub: ClubEntity;
  nextWeekInfo: CalendarWeekDescriptor;
  shouldTriggerOffseasonWizard: boolean;
  weekEventBanner: string;
} {
  const { calendarState, userClub } = params;
  const completedWeekInfo = getCalendarWeekInfo(calendarState.currentWeekOfYear);

  let nextSeasonYear = calendarState.seasonYear;
  const nextWeekOfYear =
    calendarState.currentWeekOfYear === 52
      ? 1
      : calendarState.currentWeekOfYear + 1;

  if (calendarState.currentWeekOfYear === 52) {
    nextSeasonYear += 1;
  }

  const nextWeekInfo = getCalendarWeekInfo(nextWeekOfYear);

  let updatedClub: ClubEntity = { ...userClub };
  let activeCampPlan = calendarState.activeCampPlan;
  let tacticalBonus = calendarState.activeCampTacticalBonus;
  let injuryReduction = calendarState.activeCampInjuryReduction;
  let campDecisionMade = calendarState.campDecisionMadeThisPreseason;
  let banner = `Memasuki ${nextWeekInfo.displayLabel} (${nextWeekInfo.phaseTitle}).`;

  if (
    activeCampPlan &&
    activeCampPlan.weeksCompleted < activeCampPlan.totalWeeks
  ) {
    const spec =
      TRAINING_CAMP_CATALOG.find((c) => c.id === activeCampPlan!.locationId) ??
      TRAINING_CAMP_CATALOG[0];

    const newCompleted = activeCampPlan.weeksCompleted + 1;
    tacticalBonus = Math.min(
      0.04,
      tacticalBonus + spec.tacticalCohesionBonusPerWeek
    );
    injuryReduction = Math.min(
      0.15,
      injuryReduction + spec.injuryProtectionBonus
    );

    updatedClub = {
      ...updatedClub,
      finances: {
        ...updatedClub.finances,
        treasuryCash:
          Math.round(
            Math.max(
              1,
              updatedClub.finances.treasuryCash + spec.weeklyNetCashDelta
            ) * 100
          ) / 100,
      },
      atmosphere: {
        ...updatedClub.atmosphere,
        supporterMood: Math.max(
          20,
          Math.min(
            98,
            updatedClub.atmosphere.supporterMood +
              spec.supporterMoodDeltaPerWeek
          )
        ),
      },
      roster: updatedClub.roster.map((p) => {
        const youthBoost =
          p.age <= 21 &&
          spec.youthGrowthPointsPerWeek >= 3 &&
          p.overall < p.potential
            ? 1
            : 0;
        const cap =
          (p.injuryMatchesRemaining ?? 0) > 0
            ? FITNESS_THRESHOLDS.INJURED_RECOVERY_CAP
            : 100;
        return {
          ...p,
          stamina: Math.min(cap, p.stamina + spec.staminaBonusPerWeek),
          overall: Math.min(p.potential, p.overall + youthBoost),
        };
      }),
    };

    if (newCompleted >= activeCampPlan.totalWeeks) {
      banner = `Program ${activeCampPlan.locationName} selesai! Sekarang memasuki ${nextWeekInfo.displayLabel}.`;
      activeCampPlan = null;
    } else {
      activeCampPlan = {
        ...activeCampPlan,
        weeksCompleted: newCompleted,
      };
      banner = `Camp ${activeCampPlan.locationName} (Minggu ${newCompleted}/${activeCampPlan.totalWeeks}) selesai. Memasuki ${nextWeekInfo.displayLabel}.`;
    }
  } else if (
    completedWeekInfo.phase === 'POST_SEASON_HOLIDAY' ||
    completedWeekInfo.phase === 'INTERNATIONAL_BREAK' ||
    completedWeekInfo.phase === 'MID_SEASON_BREAK'
  ) {
    const staminaGain =
      completedWeekInfo.phase === 'POST_SEASON_HOLIDAY' ? 20 : 12;
    updatedClub = {
      ...updatedClub,
      roster: updatedClub.roster.map((p) => {
        const cap =
          (p.injuryMatchesRemaining ?? 0) > 0
            ? FITNESS_THRESHOLDS.INJURED_RECOVERY_CAP
            : 100;
        return {
          ...p,
          stamina: Math.min(cap, p.stamina + staminaGain),
        };
      }),
    };
    banner = `${completedWeekInfo.phaseTitle} selesai — pemain memulihkan kebugaran. Kini memasuki ${nextWeekInfo.displayLabel}.`;
  }

  if (nextWeekOfYear === 29) {
    campDecisionMade = false;
    tacticalBonus = 0;
    injuryReduction = 0;
  }

  const shouldTriggerOffseasonWizard = nextWeekOfYear === 25;

  return {
    updatedCalendar: {
      seasonYear: nextSeasonYear,
      currentWeekOfYear: nextWeekOfYear,
      activeCampPlan,
      campDecisionMadeThisPreseason: campDecisionMade,
      activeCampTacticalBonus: tacticalBonus,
      activeCampInjuryReduction: injuryReduction,
      lastWeekSummaryNote: banner,
    },
    updatedClub,
    nextWeekInfo,
    shouldTriggerOffseasonWizard,
    weekEventBanner: banner,
  };
}
