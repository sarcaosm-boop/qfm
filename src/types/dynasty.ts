// ============================================================================
// UNIFIED DYNASTY & CBA DATA MODELS (src/types/dynasty.ts)
// ============================================================================

import type {
  ClubFinancialSheet,
  PlayerContract,
} from '../engine/cbaCapAndDraftEngine';
import type { ClubAtmosphereState } from '../engine/narrativeAdapter';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';
import type { SquadTier } from '../engine/contractRolloverEngine';

export type { SquadTier };

export type TacticalPosition =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'LWB'
  | 'RWB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'CF'
  | 'ST';

export interface PlayerAttributes {
  pace: number; // 40 - 99
  shooting: number; // 40 - 99
  passing: number; // 40 - 99
  dribbling: number; // 40 - 99
  defending: number; // 40 - 99
  physical: number; // 40 - 99
  vision: number; // 40 - 99
  heading: number; // 40 - 99
  goalkeeping: number; // 40 - 99 (khusus GK tinggi, outfield 10-25)
}

export interface DynastyPlayerEntity {
  id: string;
  name: string;
  age: number; // 17 - 39
  nationality?: string; // Digunakan untuk chemistry timnas
  shirtNumber: number; // 1 - 99 (unik dalam satu klub)
  primaryPosition: TacticalPosition;
  secondaryPositions: TacticalPosition[];
  attributes: PlayerAttributes;
  overall: number; // 50 - 96 (dihitung berbobot sesuai primaryPosition)
  potential: number; // 55 - 99 (batas atas perkembangan karier)

  // Kebugaran & Kedisiplinan Lintas Pekan
  stamina: number; // 0 - 100
  injuryMatchesRemaining: number; // 0 = bugar
  injuryLabel?: string; // label medis Bahasa Indonesia alami
  yellowCardsAccumulated: number; // 3 kartu kuning = skorsing 1 laga (legacy sync)
  yellowCardsSeason?: number; // total kartu kuning musim berjalan
  redCardsSeason?: number; // total kartu merah musim berjalan
  suspendedMatchesRemaining: number; // > 0 = dilarang masuk lineup (legacy sync)
  suspensionMatchesRemaining?: number; // > 0 = dilarang masuk lineup

  // Statistik Musim Berjalan
  seasonStats: {
    appearances: number;
    goals: number;
    assists: number;
    cleanSheets: number;
    averageRating: number;
  };

  // Statistik Tim Cadangan (Liga Cadangan)
  reserveStats?: {
    appearances: number;
    goals: number;
    assists: number;
    cleanSheets: number;
    averageRating: number;
  };

  // Akumulasi Statistik Teknis Musim (Operan, Dribble, Tekel, Save, Rating)
  seasonTechnicalTotals?: {
    appearances: number;
    minutesPlayed: number;
    goals: number;
    assists: number;
    passesCompleted: number;
    passesAttempted: number;
    dribblesCompleted: number;
    dribblesAttempted: number;
    tacklesAndInterceptions: number;
    saves: number;
    cleanSheets: number;
    averageRating: number;
  };

  // Struktur Kontrak NBA-Style CBA
  clubId?: string | null;
  squadTier?: SquadTier;
  contract: PlayerContract;
  marketValue?: number; // € Juta
  traits?: DynamicTrait[];
}

export interface CoachEntity {
  id: string;
  name: string;
  age: number;
  tacticalRating: number; // 65 - 95 (memengaruhi adaptasi & efisiensi taktik)
  playerDevelopment: number; // 60 - 95 (memengaruhi kenaikan OVR pemain muda)
  preferredPhilosophy: string;
  preferredFormation: string;
  contractYearsRemaining: number;
  annualSalary: number; // Di luar batas gaji pemain (dibayar dari kas klub)
  touchlineBanRemaining?: number; // > 0 = pelatih absen di pinggir lapangan
  traits?: DynamicTrait[];
}

export interface ClubEntity {
  id: string;
  name: string;
  shortName: string;
  primaryColor?: string;
  secondaryColor?: string;
  presidentName: string; // Ditampilkan di profil pemilihan klub Fantasy Draft
  presidentTraits?: DynamicTrait[];
  president?: {
    name?: string;
    traits?: Array<string | DynamicTrait>;
  };
  supporters?: {
    traits?: Array<string | DynamicTrait>;
  };
  cashBalance?: number; // alias sinkron dengan finances.treasuryCash (€ Juta)
  stadiumName: string; // Ditampilkan di profil pemilihan klub Fantasy Draft
  stadiumCapacity: number; // Contoh: 54000
  marketTier: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  clubDNA: string; // Filosofi utama klub
  preferredFormations: string[]; // 2-3 formasi pilihan klub (misal: ['4-3-3', '4-2-3-1'])
  supporterFanaticism: number; // 55 - 95
  coach: CoachEntity | null; // Bisa null sementara selama proses Fantasy Draft berlangsung
  roster: DynastyPlayerEntity[];
  reserveAcademyRoster?: DynastyPlayerEntity[];
  finances: ClubFinancialSheet;
  atmosphere: ClubAtmosphereState;
}

type AttributeWeightSpec = {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  vision: number;
  heading: number;
  goalkeeping: number;
};

const SECTOR_WEIGHT_SPECS: Record<string, AttributeWeightSpec> = {
  GK: {
    pace: 0.06,
    shooting: 0.0,
    passing: 0.12,
    dribbling: 0.0,
    defending: 0.0,
    physical: 0.1,
    vision: 0.1,
    heading: 0.0,
    goalkeeping: 0.62,
  },
  CB: {
    pace: 0.12,
    shooting: 0.0,
    passing: 0.12,
    dribbling: 0.0,
    defending: 0.36,
    physical: 0.22,
    vision: 0.0,
    heading: 0.18,
    goalkeeping: 0.0,
  },
  FULLBACK: {
    pace: 0.24,
    shooting: 0.0,
    passing: 0.2,
    dribbling: 0.16,
    defending: 0.24,
    physical: 0.16,
    vision: 0.0,
    heading: 0.0,
    goalkeeping: 0.0,
  },
  MID_DEEP: {
    pace: 0.0,
    shooting: 0.06,
    passing: 0.26,
    dribbling: 0.16,
    defending: 0.18,
    physical: 0.12,
    vision: 0.22,
    heading: 0.0,
    goalkeeping: 0.0,
  },
  CREATOR_WING: {
    pace: 0.17,
    shooting: 0.16,
    passing: 0.22,
    dribbling: 0.25,
    defending: 0.0,
    physical: 0.0,
    vision: 0.2,
    heading: 0.0,
    goalkeeping: 0.0,
  },
  STRIKER: {
    pace: 0.2,
    shooting: 0.34,
    passing: 0.0,
    dribbling: 0.16,
    defending: 0.0,
    physical: 0.15,
    vision: 0.0,
    heading: 0.15,
    goalkeeping: 0.0,
  },
};

export function resolvePositionWeightSpec(
  primaryPosition: TacticalPosition | string
): AttributeWeightSpec {
  const pos = (primaryPosition || 'CM').toUpperCase();
  if (pos === 'GK') return SECTOR_WEIGHT_SPECS.GK;
  if (pos === 'CB') return SECTOR_WEIGHT_SPECS.CB;
  if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
    return SECTOR_WEIGHT_SPECS.FULLBACK;
  }
  if (pos === 'CDM' || pos === 'CM') return SECTOR_WEIGHT_SPECS.MID_DEEP;
  if (pos === 'CAM' || pos === 'LW' || pos === 'RW') {
    return SECTOR_WEIGHT_SPECS.CREATOR_WING;
  }
  if (pos === 'CF' || pos === 'ST') return SECTOR_WEIGHT_SPECS.STRIKER;
  return SECTOR_WEIGHT_SPECS.MID_DEEP;
}

/**
 * Menghitung OVR berbobot spesifik per sektor posisi:
 * GK, CB, LB/RB/LWB/RWB, CDM/CM, CAM/LW/RW, CF/ST.
 */
export function computePositionAwareOverall(
  primaryPosition: TacticalPosition | string,
  attributes: PlayerAttributes
): number {
  const w = resolvePositionWeightSpec(primaryPosition);
  const weighted =
    attributes.pace * w.pace +
    attributes.shooting * w.shooting +
    attributes.passing * w.passing +
    attributes.dribbling * w.dribbling +
    attributes.defending * w.defending +
    attributes.physical * w.physical +
    attributes.vision * w.vision +
    attributes.heading * w.heading +
    attributes.goalkeeping * w.goalkeeping;

  return Math.max(45, Math.min(99, Math.round(weighted)));
}

const ADJACENT_POSITIONS_MAP: Record<string, ReadonlyArray<string>> = {
  GK: [],
  CB: ['CDM', 'LB', 'RB', 'LWB', 'RWB'],
  LB: ['CB', 'LWB', 'CDM', 'CM', 'LW', 'RB'],
  RB: ['CB', 'RWB', 'CDM', 'CM', 'RW', 'LB'],
  LWB: ['LB', 'CB', 'CDM', 'CM', 'LW', 'RWB'],
  RWB: ['RB', 'CB', 'CDM', 'CM', 'RW', 'LWB'],
  CDM: ['CB', 'LB', 'RB', 'LWB', 'RWB', 'CM', 'CAM'],
  CM: ['CDM', 'CAM', 'LB', 'RB', 'LWB', 'RWB', 'LW', 'RW'],
  CAM: ['CM', 'CDM', 'LW', 'RW', 'CF', 'ST'],
  LW: ['CAM', 'CM', 'LB', 'LWB', 'RW', 'CF', 'ST'],
  RW: ['CAM', 'CM', 'RB', 'RWB', 'LW', 'CF', 'ST'],
  CF: ['ST', 'CAM', 'LW', 'RW', 'CM'],
  ST: ['CF', 'LW', 'RW', 'CAM'],
};

/**
 * Pengali kesesuaian posisi pemain terhadap slot formasi:
 * - 1.00 di posisi utama
 * - 0.94 di posisi sekunder
 * - 0.88 di sektor berdekatan
 * - 0.78 di sektor jauh
 * - 0.52 jika pemain non-GK dipasang sebagai kiper (atau kiper dipasang outfield)
 */
export function getPositionFitMultiplier(
  player: {
    primaryPosition?: TacticalPosition | string;
    primaryPos?: string;
    secondaryPositions?: ReadonlyArray<TacticalPosition | string>;
    secondaryPos?: string | null;
  },
  assignedSlot: TacticalPosition | string
): number {
  const primary = String(
    player.primaryPosition ?? player.primaryPos ?? 'CM'
  ).toUpperCase();
  const slot = String(assignedSlot || 'CM').toUpperCase();

  if (primary === slot) {
    return 1.0;
  }

  if (
    (slot === 'GK' && primary !== 'GK') ||
    (primary === 'GK' && slot !== 'GK')
  ) {
    return 0.52;
  }

  const secondarySet = new Set<string>(
    (player.secondaryPositions ?? []).map((p) => String(p).toUpperCase())
  );
  if (player.secondaryPos) {
    secondarySet.add(String(player.secondaryPos).toUpperCase());
  }

  if (secondarySet.has(slot)) {
    return 0.94;
  }

  const adjacentList = ADJACENT_POSITIONS_MAP[primary] ?? [];
  if (adjacentList.includes(slot)) {
    return 0.88;
  }

  return 0.78;
}
