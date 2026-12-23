// ============================================================================
// FOOTBALL CBA, SALARY CAP, CONTRACT & DRAFT POOL ENGINE
// Adaptasi Aturan NBA CBA + Ekonomi Sepak Bola Eropa
// ============================================================================

import type { Coach, Player } from './quantumEngine';
import type { ClubState } from './seasonEngine';
import {
  computePositionAwareOverall as computePositionAwareOverallCore,
  resolvePositionWeightSpec,
  type ClubEntity,
  type CoachEntity,
  type DynastyPlayerEntity,
  type PlayerAttributes,
  type TacticalPosition,
} from '../types/dynasty';
import {
  RATIONALIZED_CAP_RULES,
  computePlayerTraitModifiers,
  computeRationalizedPlayerSalary,
  deriveInitialCoachTraits,
  deriveInitialPlayerTraits,
  deriveInitialPresidentTraits,
  type DynamicTrait,
} from './dynamicTraitsAndSalaryEngine';
import { getScoutingOutlookSummary } from '../utils/scoutingLabel';

export const CBA_CONSTANTS = {
  SALARY_FLOOR: RATIONALIZED_CAP_RULES.SALARY_FLOOR, // €45.0 Juta / musim
  SOFT_SALARY_CAP: RATIONALIZED_CAP_RULES.SOFT_SALARY_CAP, // €85.0 Juta / musim
  LUXURY_TAX_LINE: RATIONALIZED_CAP_RULES.LUXURY_TAX_THRESHOLD, // €100.0 Juta / musim
  FIRST_APRON: RATIONALIZED_CAP_RULES.FIRST_APRON, // €112.0 Juta / musim
  SECOND_APRON: RATIONALIZED_CAP_RULES.SECOND_APRON, // €125.0 Juta / musim
  MLE_NON_TAXPAYER: RATIONALIZED_CAP_RULES.MLE_EXCEPTION, // €7.5 Juta / musim
  MLE_TAXPAYER: 4.5, // €4.5 Juta / musim
  VETERAN_MINIMUM: RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY, // €0.65 Juta / musim
  TWO_WAY_SALARY: RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY, // €0.35 Juta / musim (di luar batas gaji)
  MAX_MARQUEE_PLAYERS: RATIONALIZED_CAP_RULES.MAX_MARQUEE_PLAYERS,
  ROSTER_MIN: RATIONALIZED_CAP_RULES.ROSTER_MIN,
  ROSTER_MAX: RATIONALIZED_CAP_RULES.ROSTER_MAX,
  TWO_WAY_MAX: 2,
  TWO_WAY_MAX_CALLUPS: 12,
  MIN_PURE_GK: 2,
  MATCHDAY_BENCH_MAX: 9,
  MATCHDAY_SQUAD_MAX: 20,
  TRADE_DEADLINE_WEEK: 24,
} as const;

export const TWO_WAY_RULES = {
  MAX_TWO_WAY_SLOTS: CBA_CONSTANTS.TWO_WAY_MAX,
  MAX_MATCHDAY_CALLUPS_PER_SEASON: CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS,
  FIXED_SALARY_M: CBA_CONSTANTS.TWO_WAY_SALARY,
} as const;

export type ContractType =
  | 'STANDARD'
  | 'ROOKIE_SCALE'
  | 'MAX_CONTRACT'
  | 'MID_LEVEL_EXCEPTION'
  | 'VETERAN_MIN'
  | 'TWO_WAY';

export interface PlayerContract {
  annualSalary: number; // dalam € Juta (misal: 4.5 = €4.5M/musim)
  yearsRemaining: number; // 1 s/d 5 tahun
  contractType: ContractType;
  yearsWithClub: number; // >= 2 mengaktifkan Bird Rights
  hasTeamOption: boolean; // berlaku pada tahun terakhir Rookie Scale
  isTwoWay: boolean; // true = slot akademi U-21 (bebas Cap)
  twoWayCallUpsUsed?: number; // 0..12 panggilan hari laga per musim (reset setiap musim baru)
  tier?: 'MAIN' | 'RESERVE' | 'YOUTH';
  annualWage?: number; // alias sinkron dengan annualSalary (€ Juta)
  isRookieScale?: boolean;
}

export interface DynastyPlayer {
  id: string;
  name: string;
  age: number;
  position: string;
  overall: number; // 50 - 96
  potential: number; // 55 - 99
  stamina: number;
  contract: PlayerContract;
  marketValue?: number;
  traits?: DynamicTrait[];
}

export interface DraftProspect {
  id: string;
  name: string;
  age: number;
  position: string;
  overall: number;
  potential: number;
  archetype: string;
  scoutingSummary: string;
  projectedRound: 1 | 2;
  rookieScaleSalary: number; // €0.65M - €4.5M sesuai urutan pick
}

export interface DraftPickAsset {
  id: string;
  seasonYear: number;
  round: 1 | 2;
  originalClubId: string;
  originalClubName: string;
  frozenToEndOfRound?: boolean; // Penalti Second Apron
}

export type FfpStatusTier = 'COMPLIANT' | 'MINOR_BREACH' | 'MAJOR_BREACH';
export type FfpTransferSanction = 'NONE' | 'SELL_TO_BUY' | 'TRANSFER_EMBARGO';

export interface FfpSeasonBalanceRecord {
  seasonYear: number;
  totalRevenueMillions: number; // Sponsor + Tiket + Bonus Klasemen/TV
  totalFootballCostMillions: number; // Total gaji seluruh skuad + pelatih + belanja transfer bersih
  squadCostRatioPct: number; // SCR %
  netBalanceMillions: number; // Laba/Rugi bersih musim
  closingTreasuryCash: number;
  status: FfpStatusTier;
}

export interface FfpSanctionEvaluation {
  status: FfpStatusTier;
  squadCostRatioPct: number;
  totalSquadAndCoachPayroll: number;
  netTransferSpendMillions: number;
  totalFootballCostMillions: number;
  totalOperatingRevenueMillions: number;
  rolling3SeasonBalanceMillions: number;
  rolling3SeasonDeficitLimitMillions: number;
  isRollingDeficitBreached: boolean;
  hasOverduePayables: boolean;
  popularityDelta: number;
  bonusFineMillions: number;
  transferSanctionNextSeason: FfpTransferSanction;
  round1DraftDropPositions: number;
  verdictSummary: string;
  breachReasons: string[];
}

export interface ClubFinancialSheet {
  treasuryCash: number; // Kas tunai klub (€ Juta)
  deadCapPenalty: number; // Beban gaji sisa dari pemutusan kontrak (Waive)
  mleRemaining: number; // Sisa Mid-Level Exception musim berjalan
  draftPicks: DraftPickAsset[];
  seasonTicketRevenue?: number;
  seasonCommercialRevenue?: number;
  seasonPrizeAndTaxShare?: number;
  ledgerHistory?: ClubLedgerEntry[];
  secondApronPickFrozen?: boolean;
  isHardCappedAtFirstApron?: boolean;
  stretchedDeadCapNextSeason?: number;
  // FIFA Financial Fair Play (FFP / Financial Sustainability)
  seasonTransferSpendMillions?: number;
  seasonTransferSalesMillions?: number;
  ffpSeasonHistory?: FfpSeasonBalanceRecord[]; // 3 musim terakhir
  activeFfpSanction?: FfpTransferSanction;
  ffpSanctionSeasonYear?: number;
  ffpDraftDropPositions?: number;
  lastFfpEvaluation?: FfpSanctionEvaluation;
}

export interface ClubLedgerEntry {
  week: number;
  label: string;
  amount: number; // positif = pemasukan (€M), negatif = pengeluaran (€M)
}

export interface ExtendedClubFinancialSheet extends ClubFinancialSheet {
  seasonTicketRevenue: number;
  seasonCommercialRevenue: number;
  seasonPrizeAndTaxShare: number;
  ledgerHistory: ClubLedgerEntry[];
}

export interface CapStatusReport {
  activeRosterCount: number;
  twoWayCount: number;
  totalCapPayroll: number; // Total gaji yang dihitung ke Cap
  availableCapSpace: number; // Sisa di bawah €85M (0 jika over cap)
  floorShortfall: number; // Kekurangan di bawah €45M
  luxuryTaxBill: number; // Tagihan pajak akhir musim jika di atas €100M
  capTier:
    | 'BELOW_FLOOR'
    | 'UNDER_CAP'
    | 'OVER_CAP_SAFE'
    | 'LUXURY_TAX'
    | 'FIRST_APRON'
    | 'SECOND_APRON';
  canUseFullMLE: boolean;
  canUseTaxpayerMLE: boolean;
  tradeMatchRatio: number; // 1.25 normal, 1.10 di atas First Apron
  isHardCappedAtFirstApron: boolean;
}

export type OffseasonCbaStage =
  | 'SEASON_ACTIVE'
  | 'AWARDS_AND_TAX'
  | 'CONTRACT_OPTIONS'
  | 'ROOKIE_DRAFT'
  | 'BIRD_RESIGNING'
  | 'FREE_AGENCY'
  | 'PRESEASON_CAMP';

export interface DraftPickLogEntry {
  pickNumber: number;
  round: 1 | 2;
  clubId: string;
  clubName: string;
  prospectId: string;
  prospectName: string;
  position: string;
  overall: number;
  isUser: boolean;
}

export interface ClubCbaState {
  clubId: string;
  seasonYear: number;
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  freeAgentPool: DynastyPlayer[];
  draftedIds: string[];
  pendingFreeAgents: DynastyPlayer[];
  pendingTeamOptions: DynastyPlayer[];
  lastSeasonLog: string[];
  draftOrderSlots?: DraftOrderSlot[];
  draftCursorIndex?: number;
  draftPickLogs?: DraftPickLogEntry[];
  openFaWave?: 1 | 2 | 3;
  lastAiFaLogs?: string[];
}

function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

function clampAttr(val: number, min = 20, max = 99): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function deterministicSeedHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface PositionAwareOverallInput {
  primaryPosition?: string;
  primaryPos?: string;
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
  vision?: number;
  heading?: number;
  goalkeeping?: number;
  baseOvr?: number;
  overall?: number;
}

/**
 * Kalkulasi OVR berbobot sesuai posisi (GK, CB, LB/RB/LWB/RWB, CDM/CM, CAM/LW/RW, ST/CF).
 * Mendukung pemanggilan (primaryPosition, attributes) maupun objek pemain.
 */
export function computePositionAwareOverall(
  primaryOrPlayer: TacticalPosition | string | PositionAwareOverallInput,
  maybeAttributes?: PlayerAttributes
): number {
  if (typeof primaryOrPlayer === 'string' && maybeAttributes) {
    return computePositionAwareOverallCore(primaryOrPlayer, maybeAttributes);
  }
  const player =
    typeof primaryOrPlayer === 'object' && primaryOrPlayer !== null
      ? primaryOrPlayer
      : { primaryPosition: String(primaryOrPlayer) };
  const pos = String(
    player.primaryPosition ?? player.primaryPos ?? 'CM'
  ).toUpperCase();
  const fallback = Number(player.overall ?? player.baseOvr ?? 72);
  return computePositionAwareOverallCore(pos, {
    pace: Number(player.pace ?? fallback),
    shooting: Number(player.shooting ?? fallback),
    passing: Number(player.passing ?? fallback),
    dribbling: Number(player.dribbling ?? fallback),
    defending: Number(player.defending ?? fallback),
    physical: Number(player.physical ?? fallback),
    vision: Number(player.vision ?? fallback),
    heading: Number(player.heading ?? fallback),
    goalkeeping: Number(player.goalkeeping ?? fallback),
  });
}

/**
 * Potensi awal berdasarkan usia:
 * - 17–21 tahun: +9 s/d +15 di atas overall
 * - 22–25 tahun: +3 s/d +8 di atas overall
 * - 26+ tahun: sama dengan overall
 */
export function computeInitialPotentialByAge(
  overall: number,
  age: number,
  seedKey = ''
): number {
  const ovr = Math.max(45, Math.min(99, Math.round(overall)));
  const h = deterministicSeedHash(`${seedKey}_${age}_${ovr}`);
  let growth = 0;
  if (age <= 21) {
    growth = 9 + (h % 7); // +9 .. +15
  } else if (age <= 25) {
    growth = 3 + (h % 6); // +3 .. +8
  } else {
    growth = 0;
  }
  return Math.min(99, Math.max(ovr, ovr + growth));
}

export interface GeneratedPlayerAttributes {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  vision: number;
  heading: number;
  goalkeeping: number;
}

/**
 * Pembangkit 9 atribut teknis/fisik deterministik yang dikalibrasi agar
 * computePositionAwareOverall() menghasilkan tepat targetOverall.
 */
export function generateAttributesForPosition(
  primaryPos: string,
  targetOverall: number,
  seedKey: string
): GeneratedPlayerAttributes {
  const pos = (primaryPos || 'CM').toUpperCase();
  const ovr = Math.max(45, Math.min(99, Math.round(targetOverall)));
  const h = deterministicSeedHash(`${seedKey}_${pos}_${ovr}`);
  const j = (offset: number, span = 7) =>
    ((h >> offset) % span) - Math.floor(span / 2);

  let base: GeneratedPlayerAttributes;
  if (pos === 'GK') {
    base = {
      pace: clampAttr(ovr - 24 + j(0, 9), 30, 82),
      shooting: clampAttr(28 + j(2, 9), 18, 50),
      passing: clampAttr(ovr - 8 + j(4, 9), 42, 92),
      dribbling: clampAttr(36 + j(6, 9), 22, 62),
      defending: clampAttr(32 + j(8, 9), 20, 58),
      physical: clampAttr(ovr - 2 + j(10, 7), 50, 94),
      vision: clampAttr(ovr - 6 + j(12, 9), 45, 92),
      heading: clampAttr(42 + j(14, 9), 24, 68),
      goalkeeping: clampAttr(ovr + 3 + j(16, 5), 50, 99),
    };
  } else if (pos === 'CB') {
    base = {
      pace: clampAttr(ovr - 8 + j(0, 9), 45, 92),
      shooting: clampAttr(46 + j(2, 11), 30, 74),
      passing: clampAttr(ovr - 5 + j(4, 9), 48, 92),
      dribbling: clampAttr(ovr - 11 + j(6, 9), 42, 86),
      defending: clampAttr(ovr + 4 + j(8, 5), 55, 99),
      physical: clampAttr(ovr + 2 + j(10, 7), 52, 98),
      vision: clampAttr(ovr - 9 + j(12, 9), 44, 88),
      heading: clampAttr(ovr + 2 + j(14, 7), 52, 98),
      goalkeeping: clampAttr(16 + (h % 12), 10, 29),
    };
  } else if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
    base = {
      pace: clampAttr(ovr + 4 + j(0, 7), 55, 98),
      shooting: clampAttr(ovr - 14 + j(2, 9), 40, 84),
      passing: clampAttr(ovr - 1 + j(4, 7), 52, 95),
      dribbling: clampAttr(ovr - 2 + j(6, 7), 50, 94),
      defending: clampAttr(ovr - 1 + j(8, 7), 52, 95),
      physical: clampAttr(ovr - 3 + j(10, 7), 50, 94),
      vision: clampAttr(ovr - 5 + j(12, 7), 48, 90),
      heading: clampAttr(ovr - 12 + j(14, 9), 42, 86),
      goalkeeping: clampAttr(15 + (h % 12), 10, 28),
    };
  } else if (pos === 'CDM' || pos === 'CM') {
    const isAnchor = pos === 'CDM';
    base = {
      pace: clampAttr(ovr - 7 + j(0, 9), 46, 90),
      shooting: clampAttr(ovr - (isAnchor ? 14 : 7) + j(2, 9), 42, 92),
      passing: clampAttr(ovr + 3 + j(4, 5), 55, 99),
      dribbling: clampAttr(ovr - (isAnchor ? 5 : 1) + j(6, 7), 50, 96),
      defending: clampAttr(ovr + (isAnchor ? 4 : -4) + j(8, 7), 48, 96),
      physical: clampAttr(ovr - (isAnchor ? 1 : 4) + j(10, 7), 50, 95),
      vision: clampAttr(ovr + 2 + j(12, 7), 52, 98),
      heading: clampAttr(ovr - 10 + j(14, 9), 42, 88),
      goalkeeping: clampAttr(15 + (h % 12), 10, 28),
    };
  } else if (pos === 'CAM' || pos === 'LW' || pos === 'RW') {
    const isWing = pos === 'LW' || pos === 'RW';
    base = {
      pace: clampAttr(ovr + (isWing ? 5 : -3) + j(0, 7), 50, 99),
      shooting: clampAttr(ovr - 2 + j(2, 7), 50, 96),
      passing: clampAttr(ovr + (isWing ? -2 : 3) + j(4, 7), 52, 98),
      dribbling: clampAttr(ovr + 3 + j(6, 5), 56, 99),
      defending: clampAttr(44 + j(8, 11), 28, 74),
      physical: clampAttr(ovr - 12 + j(10, 9), 42, 88),
      vision: clampAttr(ovr + (isWing ? -2 : 4) + j(12, 7), 52, 98),
      heading: clampAttr(ovr - 16 + j(14, 9), 36, 84),
      goalkeeping: clampAttr(14 + (h % 12), 10, 27),
    };
  } else {
    // ST / CF
    base = {
      pace: clampAttr(ovr + 1 + j(0, 7), 50, 98),
      shooting: clampAttr(ovr + 4 + j(2, 5), 58, 99),
      passing: clampAttr(ovr - 9 + j(4, 9), 45, 90),
      dribbling: clampAttr(ovr - 1 + j(6, 7), 50, 96),
      defending: clampAttr(38 + j(8, 11), 24, 68),
      physical: clampAttr(ovr - 1 + j(10, 7), 50, 96),
      vision: clampAttr(ovr - 8 + j(12, 9), 45, 90),
      heading: clampAttr(ovr + j(14, 7), 48, 96),
      goalkeeping: clampAttr(14 + (h % 12), 10, 27),
    };
  }

  // Kalibrasi halus agar computePositionAwareOverall tepat sama dengan targetOverall
  const weights = resolvePositionWeightSpec(pos);
  const weightedKeys = (Object.keys(weights) as Array<keyof PlayerAttributes>).filter(
    (k) => weights[k] > 0
  );
  for (let pass = 0; pass < 14; pass++) {
    const cur = computePositionAwareOverall({ primaryPosition: pos, ...base });
    const diff = ovr - cur;
    if (diff === 0) break;
    const step = diff > 0 ? 1 : -1;
    let changed = false;
    for (const k of weightedKeys) {
      const nextVal = base[k] + step;
      if (nextVal >= 35 && nextVal <= 99) {
        base[k] = nextVal;
        changed = true;
      }
      if (
        computePositionAwareOverall({ primaryPosition: pos, ...base }) === ovr
      ) {
        break;
      }
    }
    if (!changed) break;
  }

  return base;
}

const TACTIC_TO_PHILOSOPHY_LABEL: Record<string, string> = {
  gegenpressing: 'Gegenpressing Agresif & Tekanan Tinggi',
  tiki_taka: 'Penguasaan Bola & Sirkulasi Progresif',
  total_football: 'Sepak Bola Total & Rotasi Posisi Dinamis',
  counter_attack: 'Transisi Kilat & Serangan Balik Vertikal',
  wing_play: 'Eksploitasi Lebar Lapangan & Umpan Silang',
  park_the_bus: 'Blok Rendah Ultra-Disiplin & Soliditas Pertahanan',
  catenaccio: 'Organisasi Pertahanan Berlapis & Disiplin Taktis',
  long_ball: 'Bola Langsung Vertikal & Duel Udara',
};

export function enrichCoachBaselineFields<
  T extends {
    id: string;
    name: string;
    age?: number;
    rating?: number;
    tacticalRating?: number;
    playerDevelopment?: number;
    preferredPhilosophy?: string;
    preferredFormations?: string[];
    preferredTactic?: string;
    aggressionRating?: number;
    contractYearsRemaining?: number;
    annualSalary?: number;
    traits?: DynamicTrait[];
  },
>(coach: T): T & {
  tacticalRating: number;
  playerDevelopment: number;
  preferredPhilosophy: string;
  preferredFormations: string[];
  contractYearsRemaining: number;
  annualSalary: number;
  traits: DynamicTrait[];
} {
  const h = deterministicSeedHash(`${coach.id}_${coach.name}`);
  const rating = Math.max(65, Math.min(95, Number(coach.rating ?? 78)));
  const tacticalRating =
    typeof coach.tacticalRating === 'number' && Number.isFinite(coach.tacticalRating)
      ? Math.max(65, Math.min(95, Math.round(coach.tacticalRating)))
      : Math.max(65, Math.min(95, rating + ((h % 7) - 3)));
  const devBase = rating - 4 + ((h >> 4) % 9);
  const ageBonus = (coach.age ?? 48) <= 46 ? 3 : 0;
  const playerDevelopment =
    typeof coach.playerDevelopment === 'number' &&
    Number.isFinite(coach.playerDevelopment)
      ? Math.max(60, Math.min(95, Math.round(coach.playerDevelopment)))
      : Math.max(60, Math.min(95, devBase + ageBonus));
  const preferredTactic = String(coach.preferredTactic ?? 'gegenpressing');
  const preferredPhilosophy =
    typeof coach.preferredPhilosophy === 'string' &&
    coach.preferredPhilosophy.trim().length > 0
      ? coach.preferredPhilosophy
      : TACTIC_TO_PHILOSOPHY_LABEL[preferredTactic] ??
        'Keseimbangan Taktis & Disiplin Kolektif';
  const preferredFormations =
    Array.isArray(coach.preferredFormations) &&
    coach.preferredFormations.length > 0
      ? coach.preferredFormations.map(String)
      : ['4-3-3-attack', '4-2-3-1'];
  const contractYearsRemaining =
    typeof coach.contractYearsRemaining === 'number' &&
    Number.isFinite(coach.contractYearsRemaining)
      ? Math.max(1, Math.min(5, Math.round(coach.contractYearsRemaining)))
      : 1 + (h % 4);
  const annualSalary =
    typeof coach.annualSalary === 'number' &&
    Number.isFinite(coach.annualSalary)
      ? round2(Math.max(1.2, coach.annualSalary))
      : round2(1.8 + Math.max(0, (rating - 70) / 25) * 7.7);
  const traits =
    Array.isArray(coach.traits) && coach.traits.length > 0
      ? coach.traits.map((t) => ({ ...t }))
      : deriveInitialCoachTraits({
          coachId: coach.id,
          name: coach.name,
          tacticalRating,
          playerDevelopment,
          preferredTactic,
          preferredPhilosophy,
          aggressionRating: coach.aggressionRating,
        });

  return {
    ...coach,
    tacticalRating,
    playerDevelopment,
    preferredPhilosophy,
    preferredFormations,
    contractYearsRemaining,
    annualSalary,
    traits,
  };
}

export function resolveClubMarketTier(
  clubOvrRank: number
): ClubEntity['marketTier'] {
  if (clubOvrRank <= 4) return 'ELITE';
  if (clubOvrRank <= 9) return 'CONTENDER';
  if (clubOvrRank <= 15) return 'MID_TABLE';
  return 'CHALLENGER';
}

export function toDynastyPlayerEntity(player: Player): DynastyPlayerEntity {
  const enriched = enrichPlayerBaselineFields(player);
  const primaryPosition = (enriched.primaryPosition ??
    enriched.primaryPos) as TacticalPosition;
  const secondaryPositions = (enriched.secondaryPositions ?? []) as TacticalPosition[];
  const overall = Number(enriched.overall ?? enriched.baseOvr);
  return {
    id: enriched.id,
    name: enriched.name,
    age: enriched.age,
    nationality: enriched.nationality,
    shirtNumber: Number(enriched.shirtNumber ?? 14),
    primaryPosition,
    secondaryPositions,
    attributes: {
      pace: Number(enriched.pace ?? overall),
      shooting: Number(enriched.shooting ?? overall),
      passing: Number(enriched.passing ?? overall),
      dribbling: Number(enriched.dribbling ?? overall),
      defending: Number(enriched.defending ?? overall),
      physical: Number(enriched.physical ?? overall),
      vision: Number(enriched.vision ?? overall),
      heading: Number(enriched.heading ?? overall),
      goalkeeping: Number(enriched.goalkeeping ?? 18),
    },
    overall,
    potential: Number(
      enriched.potential ?? computeInitialPotentialByAge(overall, enriched.age, enriched.id)
    ),
    stamina: enriched.stamina,
    injuryMatchesRemaining: Number(enriched.injuryMatchesRemaining ?? 0),
    yellowCardsAccumulated: Number(enriched.yellowCardsAccumulated ?? 0),
    suspendedMatchesRemaining: Number(enriched.suspendedMatchesRemaining ?? 0),
    seasonStats: {
      appearances: Number(enriched.seasonAppearances ?? enriched.seasonApps ?? 0),
      goals: Number(enriched.seasonGoals ?? 0),
      assists: Number(enriched.seasonAssists ?? 0),
      cleanSheets: Number(enriched.seasonCleanSheets ?? 0),
      averageRating: Number(enriched.seasonAvgRating ?? 6.5),
    },
    contract: enriched.contract ?? {
      annualSalary: estimateFairMarketSalary({
        overall,
        age: enriched.age,
        traits: enriched.traits,
      }),
      yearsRemaining: 2,
      contractType: 'STANDARD',
      yearsWithClub: 2,
      hasTeamOption: false,
      isTwoWay: false,
    },
    marketValue:
      typeof enriched.marketValue === 'number'
        ? enriched.marketValue
        : undefined,
    traits: enriched.traits ?? [],
  };
}

export function toDynastyCoachEntity(coach: Coach): CoachEntity {
  const enriched = enrichCoachBaselineFields(coach);
  return {
    id: enriched.id,
    name: enriched.name,
    age: enriched.age,
    tacticalRating: enriched.tacticalRating,
    playerDevelopment: enriched.playerDevelopment,
    preferredPhilosophy: enriched.preferredPhilosophy,
    preferredFormation: enriched.preferredFormations[0] ?? '4-3-3-attack',
    contractYearsRemaining: enriched.contractYearsRemaining,
    annualSalary: enriched.annualSalary,
    traits: enriched.traits,
  };
}

export interface ClubIdentityProfile {
  presidentName: string;
  stadiumName: string;
  stadiumCapacity: number;
  preferredFormations: string[];
}

export const CLUB_IDENTITY_PROFILES: Record<string, ClubIdentityProfile> = {
  real_madrid: {
    presidentName: 'Florentino Pérez',
    stadiumName: 'Santiago Bernabéu',
    stadiumCapacity: 81044,
    preferredFormations: ['4-3-3', '4-2-3-1', '4-4-2'],
  },
  man_city: {
    presidentName: 'Khaldoon Al Mubarak',
    stadiumName: 'Etihad Stadium',
    stadiumCapacity: 53400,
    preferredFormations: ['4-3-3', '3-2-4-1', '4-2-3-1'],
  },
  bayern_munich: {
    presidentName: 'Herbert Hainer',
    stadiumName: 'Allianz Arena',
    stadiumCapacity: 75024,
    preferredFormations: ['4-2-3-1', '4-3-3'],
  },
  inter_milan: {
    presidentName: 'Giuseppe Marotta',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    stadiumCapacity: 75817,
    preferredFormations: ['3-5-2', '3-4-2-1', '5-3-2'],
  },
  arsenal: {
    presidentName: 'Josh Kroenke',
    stadiumName: 'Emirates Stadium',
    stadiumCapacity: 60704,
    preferredFormations: ['4-3-3', '4-2-3-1'],
  },
  psg: {
    presidentName: 'Nasser Al-Khelaïfi',
    stadiumName: 'Parc des Princes',
    stadiumCapacity: 47929,
    preferredFormations: ['4-3-3', '4-2-3-1'],
  },
  liverpool: {
    presidentName: 'Tom Werner',
    stadiumName: 'Anfield',
    stadiumCapacity: 61276,
    preferredFormations: ['4-3-3', '4-2-3-1'],
  },
  barcelona: {
    presidentName: 'Joan Laporta',
    stadiumName: 'Spotify Camp Nou',
    stadiumCapacity: 99354,
    preferredFormations: ['4-3-3', '4-2-3-1'],
  },
  bayer_leverkusen: {
    presidentName: 'Fernando Carro',
    stadiumName: 'BayArena',
    stadiumCapacity: 30210,
    preferredFormations: ['3-4-2-1', '4-2-3-1', '3-4-3'],
  },
  borussia_dortmund: {
    presidentName: 'Reinhold Lunow',
    stadiumName: 'Signal Iduna Park',
    stadiumCapacity: 81365,
    preferredFormations: ['4-2-3-1', '4-3-3', '3-4-2-1'],
  },
  atletico_madrid: {
    presidentName: 'Enrique Cerezo',
    stadiumName: 'Riyadh Air Metropolitano',
    stadiumCapacity: 70460,
    preferredFormations: ['4-4-2', '3-5-2', '5-3-2'],
  },
  juventus: {
    presidentName: 'Gianluca Ferrero',
    stadiumName: 'Allianz Stadium Turin',
    stadiumCapacity: 41507,
    preferredFormations: ['4-2-3-1', '3-5-2', '4-3-3'],
  },
  ac_milan: {
    presidentName: 'Paolo Scaroni',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    stadiumCapacity: 75817,
    preferredFormations: ['4-2-3-1', '4-3-3'],
  },
  napoli: {
    presidentName: 'Aurelio De Laurentiis',
    stadiumName: 'Stadio Diego Armando Maradona',
    stadiumCapacity: 54726,
    preferredFormations: ['4-3-3', '3-4-2-1', '4-2-3-1'],
  },
  chelsea: {
    presidentName: 'Todd Boehly',
    stadiumName: 'Stamford Bridge',
    stadiumCapacity: 40343,
    preferredFormations: ['4-2-3-1', '4-3-3'],
  },
  man_united: {
    presidentName: 'Sir Jim Ratcliffe',
    stadiumName: 'Old Trafford',
    stadiumCapacity: 74310,
    preferredFormations: ['3-4-2-1', '4-2-3-1'],
  },
  benfica: {
    presidentName: 'Rui Costa',
    stadiumName: 'Estádio da Luz',
    stadiumCapacity: 64642,
    preferredFormations: ['4-2-3-1', '4-3-3'],
  },
  fc_porto: {
    presidentName: 'André Villas-Boas',
    stadiumName: 'Estádio do Dragão',
    stadiumCapacity: 50033,
    preferredFormations: ['4-2-3-1', '4-4-2', '3-4-2-1'],
  },
  rb_leipzig: {
    presidentName: 'Oliver Mintzlaff',
    stadiumName: 'Red Bull Arena',
    stadiumCapacity: 47069,
    preferredFormations: ['4-2-2-2', '4-2-3-1', '3-4-2-1'],
  },
  as_roma: {
    presidentName: 'Dan Friedkin',
    stadiumName: 'Stadio Olimpico',
    stadiumCapacity: 70634,
    preferredFormations: ['3-4-2-1', '4-2-3-1', '3-5-2'],
  },
};

export function resolveClubIdentityProfile(
  clubId: string,
  clubName?: string
): ClubIdentityProfile {
  const key = (clubId || '').toLowerCase();
  if (CLUB_IDENTITY_PROFILES[key]) {
    return CLUB_IDENTITY_PROFILES[key];
  }
  return {
    presidentName: `Direksi ${clubName || 'Klub'}`,
    stadiumName: `${clubName || 'Klub'} Arena`,
    stadiumCapacity: 45000,
    preferredFormations: ['4-3-3', '4-2-3-1'],
  };
}

export function toClubEntity(params: {
  club: ClubState;
  coach: Coach | null;
  players: Record<string, Player>;
  seasonYear?: number;
}): ClubEntity {
  const { club, coach, players, seasonYear = 1 } = params;
  const squadIds = Array.from(
    new Set([
      ...club.startingXI,
      ...club.bench,
      ...(club.reserveIds ?? []),
    ])
  );
  const roster = squadIds
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p))
    .map((p) => toDynastyPlayerEntity(p));
  const rank = club.initialOvrRank ?? 10;
  const identity = resolveClubIdentityProfile(club.id, club.name);
  const rawPreferred = club.clubDNA?.preferredFormations;
  const preferredFormations =
    Array.isArray(rawPreferred) && rawPreferred.length > 0
      ? rawPreferred.slice(0, 3)
      : identity.preferredFormations;

  const marketTier = club.marketTier ?? resolveClubMarketTier(rank);
  const fanaticism = Math.max(
    55,
    Math.min(95, Number(club.supporterFanaticism ?? 78))
  );
  const presidentName = club.presidentName || identity.presidentName;
  const presidentTraits =
    Array.isArray(club.presidentTraits) && club.presidentTraits.length > 0
      ? club.presidentTraits.map((t) => ({ ...t }))
      : deriveInitialPresidentTraits({
          clubId: club.id,
          presidentName,
          marketTier,
          fanaticism,
        });

  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    presidentName,
    presidentTraits,
    stadiumName: identity.stadiumName,
    stadiumCapacity: identity.stadiumCapacity,
    marketTier,
    clubDNA: club.clubDNA?.clubDnaLabel ?? 'Keseimbangan Taktis Eropa',
    preferredFormations,
    supporterFanaticism: fanaticism,
    coach: coach ? toDynastyCoachEntity(coach) : null,
    roster,
    reserveAcademyRoster: Array.isArray(club.reserveAcademyRoster)
      ? club.reserveAcademyRoster.map((p) => ({ ...p }))
      : undefined,
    finances:
      club.finances ?? buildClubProportionalFinances(club, rank, seasonYear),
    atmosphere: club.atmosphere ?? {
      squadMorale: 72,
      boardConfidence: 70,
      supporterMood: 75,
      suspendedPlayerIds: [],
      recentFormStreak: [],
    },
  };
}

export function resolveDefaultShirtNumber(
  primaryPos: string,
  seedKey: string,
  usedNumbers?: Set<number>
): number {
  const pos = (primaryPos || 'CM').toUpperCase();
  const preferredPools: Record<string, number[]> = {
    GK: [1, 13, 23, 31, 99],
    CB: [4, 5, 2, 15, 24, 26, 33],
    LB: [3, 12, 19, 25, 27, 36],
    RB: [2, 12, 20, 22, 28, 32],
    CDM: [6, 16, 14, 18, 21, 29],
    CM: [8, 14, 17, 21, 25, 30],
    CAM: [10, 20, 21, 14, 27, 34],
    LW: [11, 7, 17, 20, 29, 37],
    RW: [7, 11, 19, 22, 26, 38],
    CF: [10, 9, 18, 23, 30],
    ST: [9, 19, 11, 18, 27, 39],
  };
  const pool = preferredPools[pos] ?? [14, 15, 16, 17, 18, 22, 24];
  const h = deterministicSeedHash(seedKey);
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(h + i) % pool.length];
    if (!usedNumbers || !usedNumbers.has(candidate)) {
      usedNumbers?.add(candidate);
      return candidate;
    }
  }
  for (let num = 2; num <= 99; num++) {
    if (!usedNumbers || !usedNumbers.has(num)) {
      usedNumbers?.add(num);
      return num;
    }
  }
  return 1 + (h % 98);
}

export function enrichPlayerBaselineFields<
  T extends {
    id: string;
    name: string;
    age: number;
    primaryPos?: string;
    primaryPosition?: string;
    secondaryPos?: string | null;
    secondaryPositions?: string[];
    shirtNumber?: number;
    baseOvr?: number;
    overall?: number;
    potential?: number;
    pace?: number;
    shooting?: number;
    passing?: number;
    dribbling?: number;
    defending?: number;
    physical?: number;
    vision?: number;
    heading?: number;
    goalkeeping?: number;
    yellowCards?: number;
    yellowCardsAccumulated?: number;
    injuryWeeks?: number;
    injuredMatchesRemaining?: number;
    injuryMatchesRemaining?: number;
    suspendedWeeks?: number;
    suspendedMatchesRemaining?: number;
    aggression?: number;
    weeksAtClub?: number;
    contract?: { yearsWithClub?: number };
    traits?: DynamicTrait[];
  },
>(player: T, usedShirtNumbers?: Set<number>): T & { traits: DynamicTrait[] } {
  const primaryPosition = (player.primaryPosition ??
    player.primaryPos ??
    'CM') as string;
  const secondaryList = Array.isArray(player.secondaryPositions) &&
    player.secondaryPositions.length > 0
    ? [...player.secondaryPositions]
    : player.secondaryPos
      ? [player.secondaryPos]
      : [];

  const targetOvr = Number(player.overall ?? player.baseOvr ?? 74);
  const generatedAttrs = generateAttributesForPosition(
    primaryPosition,
    targetOvr,
    `${player.id}_${player.name}`
  );

  const hasAllAttrs =
    typeof player.pace === 'number' &&
    typeof player.shooting === 'number' &&
    typeof player.passing === 'number' &&
    typeof player.dribbling === 'number' &&
    typeof player.defending === 'number' &&
    typeof player.physical === 'number' &&
    typeof player.vision === 'number' &&
    typeof player.heading === 'number' &&
    typeof player.goalkeeping === 'number';

  const pace = hasAllAttrs ? Number(player.pace) : generatedAttrs.pace;
  const shooting = hasAllAttrs
    ? Number(player.shooting)
    : generatedAttrs.shooting;
  const passing = hasAllAttrs ? Number(player.passing) : generatedAttrs.passing;
  const dribbling = hasAllAttrs
    ? Number(player.dribbling)
    : generatedAttrs.dribbling;
  const defending = hasAllAttrs
    ? Number(player.defending)
    : generatedAttrs.defending;
  const physical = hasAllAttrs
    ? Number(player.physical)
    : generatedAttrs.physical;
  const vision = hasAllAttrs ? Number(player.vision) : generatedAttrs.vision;
  const heading = hasAllAttrs ? Number(player.heading) : generatedAttrs.heading;
  const goalkeeping = hasAllAttrs
    ? Number(player.goalkeeping)
    : generatedAttrs.goalkeeping;

  const overall = computePositionAwareOverall({
    primaryPosition,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    vision,
    heading,
    goalkeeping,
    baseOvr: targetOvr,
  });

  const potential =
    typeof player.potential === 'number' && Number.isFinite(player.potential)
      ? Math.max(overall, Math.min(99, Math.round(player.potential)))
      : computeInitialPotentialByAge(
          overall,
          player.age,
          `${player.id}_${player.name}`
        );

  let shirtNumber =
    typeof player.shirtNumber === 'number' &&
    Number.isFinite(player.shirtNumber) &&
    player.shirtNumber >= 1 &&
    player.shirtNumber <= 99
      ? Math.round(player.shirtNumber)
      : 0;
  if (shirtNumber === 0) {
    shirtNumber = resolveDefaultShirtNumber(
      primaryPosition,
      `${player.id}_${player.name}`,
      usedShirtNumbers
    );
  } else {
    usedShirtNumbers?.add(shirtNumber);
  }

  const injuryMatchesRemaining = Number(
    player.injuryMatchesRemaining ??
      player.injuredMatchesRemaining ??
      player.injuryWeeks ??
      0
  );
  const yellowCardsAccumulated = Number(
    player.yellowCardsAccumulated ?? player.yellowCards ?? 0
  );
  const suspendedMatchesRemaining = Number(
    player.suspendedMatchesRemaining ?? player.suspendedWeeks ?? 0
  );

  const traits =
    Array.isArray(player.traits) && player.traits.length > 0
      ? player.traits.map((t) => ({ ...t }))
      : deriveInitialPlayerTraits({
          id: player.id,
          name: player.name,
          age: player.age,
          overall,
          primaryPosition,
          shooting,
          physical,
          aggression: typeof player.aggression === 'number' ? player.aggression : 60,
          yearsWithClub:
            typeof player.contract?.yearsWithClub === 'number'
              ? player.contract.yearsWithClub
              : Math.round(Number(player.weeksAtClub ?? 60) / 38),
          potential,
        });

  return {
    ...player,
    primaryPos: player.primaryPos ?? primaryPosition,
    primaryPosition,
    secondaryPositions: secondaryList,
    shirtNumber,
    baseOvr: Number(player.baseOvr ?? overall),
    overall,
    potential,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    vision,
    heading,
    goalkeeping,
    injuryWeeks: Number(player.injuryWeeks ?? injuryMatchesRemaining),
    injuredMatchesRemaining: Number(
      player.injuredMatchesRemaining ?? injuryMatchesRemaining
    ),
    injuryMatchesRemaining,
    yellowCards: Number(player.yellowCards ?? yellowCardsAccumulated),
    yellowCardsAccumulated,
    suspendedWeeks: Number(player.suspendedWeeks ?? suspendedMatchesRemaining),
    suspendedMatchesRemaining,
    traits,
  };
}

/**
 * 1. KALKULATOR STATUS SALARY CAP & PAJAK MEWAH KLUB
 */
export function evaluateClubCapStatus(
  roster: DynastyPlayer[],
  finances: ClubFinancialSheet
): CapStatusReport {
  const isCapExempt = (p: DynastyPlayer) => {
    const squadTier = (p as DynastyPlayer & { squadTier?: string }).squadTier;
    const contractTier = (p.contract as { tier?: string }).tier;
    return (
      Boolean(p.contract.isTwoWay) ||
      squadTier === 'RESERVE' ||
      squadTier === 'YOUTH' ||
      contractTier === 'RESERVE' ||
      contractTier === 'YOUTH'
    );
  };
  const standardPlayers = roster.filter((p) => !isCapExempt(p));
  const twoWayPlayers = roster.filter((p) => isCapExempt(p));

  const activeSalaries = standardPlayers.reduce(
    (sum, p) => sum + p.contract.annualSalary,
    0
  );
  const totalCapPayroll = round2(activeSalaries + finances.deadCapPenalty);
  const availableCapSpace = round2(
    Math.max(0, CBA_CONSTANTS.SOFT_SALARY_CAP - totalCapPayroll)
  );
  const floorShortfall = round2(
    Math.max(0, CBA_CONSTANTS.SALARY_FLOOR - totalCapPayroll)
  );

  const luxuryTaxBill = calculateProgressiveLuxuryTax(totalCapPayroll);

  let capTier: CapStatusReport['capTier'] = 'UNDER_CAP';
  if (totalCapPayroll < CBA_CONSTANTS.SALARY_FLOOR) {
    capTier = 'BELOW_FLOOR';
  } else if (totalCapPayroll <= CBA_CONSTANTS.SOFT_SALARY_CAP) {
    capTier = 'UNDER_CAP';
  } else if (totalCapPayroll <= CBA_CONSTANTS.LUXURY_TAX_LINE) {
    capTier = 'OVER_CAP_SAFE';
  } else if (totalCapPayroll <= CBA_CONSTANTS.FIRST_APRON) {
    capTier = 'LUXURY_TAX';
  } else if (totalCapPayroll <= CBA_CONSTANTS.SECOND_APRON) {
    capTier = 'FIRST_APRON';
  } else {
    capTier = 'SECOND_APRON';
  }

  return {
    activeRosterCount: standardPlayers.length,
    twoWayCount: twoWayPlayers.length,
    totalCapPayroll,
    availableCapSpace,
    floorShortfall,
    luxuryTaxBill,
    capTier,
    canUseFullMLE:
      totalCapPayroll < CBA_CONSTANTS.FIRST_APRON &&
      finances.mleRemaining > CBA_CONSTANTS.MLE_TAXPAYER,
    canUseTaxpayerMLE:
      totalCapPayroll < CBA_CONSTANTS.SECOND_APRON &&
      finances.mleRemaining > 0,
    tradeMatchRatio:
      totalCapPayroll > CBA_CONSTANTS.SECOND_APRON
        ? 1.0
        : totalCapPayroll >= CBA_CONSTANTS.FIRST_APRON
          ? 1.1
          : 1.25,
    isHardCappedAtFirstApron: Boolean(finances.isHardCappedAtFirstApron),
  };
}

export function ensureExtendedClubFinances(
  finances?: Partial<ClubFinancialSheet>
): ExtendedClubFinancialSheet {
  const f = finances ?? {};
  return {
    ...f,
    treasuryCash: round2(f.treasuryCash ?? 30),
    deadCapPenalty: round2(f.deadCapPenalty ?? 0),
    mleRemaining: round2(
      f.mleRemaining ?? CBA_CONSTANTS.MLE_NON_TAXPAYER
    ),
    draftPicks: Array.isArray(f.draftPicks) ? f.draftPicks : [],
    seasonTicketRevenue: round2(f.seasonTicketRevenue ?? 0),
    seasonCommercialRevenue: round2(f.seasonCommercialRevenue ?? 0),
    seasonPrizeAndTaxShare: round2(f.seasonPrizeAndTaxShare ?? 0),
    ledgerHistory: Array.isArray(f.ledgerHistory) ? f.ledgerHistory : [],
    isHardCappedAtFirstApron: Boolean(f.isHardCappedAtFirstApron),
    stretchedDeadCapNextSeason: round2(f.stretchedDeadCapNextSeason ?? 0),
    seasonTransferSpendMillions: round2(f.seasonTransferSpendMillions ?? 0),
    seasonTransferSalesMillions: round2(f.seasonTransferSalesMillions ?? 0),
    ffpSeasonHistory: Array.isArray(f.ffpSeasonHistory)
      ? f.ffpSeasonHistory.slice(-3)
      : [],
    activeFfpSanction: f.activeFfpSanction ?? 'NONE',
    ffpSanctionSeasonYear: f.ffpSanctionSeasonYear,
    ffpDraftDropPositions: Number(f.ffpDraftDropPositions ?? 0),
    lastFfpEvaluation: f.lastFfpEvaluation,
  };
}

/**
 * 1B. KALKULATOR PAJAK MEWAH PROGRESIF (1,5x di atas €100M, 2,5x di atas Luxury Apron €112M)
 */
export function calculateProgressiveLuxuryTax(totalCapPayroll: number): number {
  if (totalCapPayroll <= CBA_CONSTANTS.LUXURY_TAX_LINE) return 0;

  const tier1Band = CBA_CONSTANTS.FIRST_APRON - CBA_CONSTANTS.LUXURY_TAX_LINE; // €12.0M
  const totalOverage = totalCapPayroll - CBA_CONSTANTS.LUXURY_TAX_LINE;

  if (totalOverage <= tier1Band) {
    return round2(totalOverage * 1.5);
  }

  const tier2Overage = totalOverage - tier1Band;
  return round2(tier1Band * 1.5 + tier2Overage * 2.5);
}

/**
 * 1C. ARUS KAS MINGGUAN KLUB (TIKET PERTANDINGAN + KOMERSIAL + OPERASIONAL PELATIH)
 */
export function processWeeklyClubCashflow(params: {
  finances: ExtendedClubFinancialSheet;
  week: number;
  isHomeMatch: boolean;
  fanSupportIndex: number; // 0..100
  marketTier: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  coachAnnualSalary: number;
  opponentName: string;
  traitCommercialBonus?: number;
}): ExtendedClubFinancialSheet {
  const {
    finances,
    week,
    isHomeMatch,
    fanSupportIndex,
    marketTier,
    coachAnnualSalary,
    opponentName,
    traitCommercialBonus = 0,
  } = params;

  const clampedFanSupport = Math.max(0, Math.min(100, fanSupportIndex));
  const ticketIncome = isHomeMatch
    ? round2(0.42 + (clampedFanSupport / 100) * 0.96) // ~€0.42M - €1.38M per laga kandang
    : 0;

  const commercialByTier: Record<
    'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER',
    number
  > = {
    ELITE: 1.54,
    CONTENDER: 1.38,
    MID_TABLE: 1.24,
    CHALLENGER: 1.12,
  };
  const clampedTraitCommercial = Math.max(-0.35, Math.min(0.95, traitCommercialBonus));
  const commercialIncome = round2(
    Math.max(0.2, commercialByTier[marketTier] + clampedTraitCommercial)
  );
  const weeklyCoachCost = round2(coachAnnualSalary / 52);

  const netWeeklyCash = round2(ticketIncome + commercialIncome - weeklyCoachCost);
  const newLedgerEntries: ClubLedgerEntry[] = [
    {
      week,
      label: isHomeMatch
        ? `Tiket Kandang vs ${opponentName}`
        : `Bagian Tandang @ ${opponentName}`,
      amount: ticketIncome,
    },
    {
      week,
      label:
        Math.abs(clampedTraitCommercial) >= 0.05
          ? `Sponsor Mingguan (${marketTier} + Karakter Klub) - Gaji Pelatih`
          : `Sponsor Mingguan (${marketTier}) - Gaji Pelatih`,
      amount: round2(commercialIncome - weeklyCoachCost),
    },
  ];

  return {
    ...finances,
    treasuryCash: round2(Math.max(-150, finances.treasuryCash + netWeeklyCash)),
    seasonTicketRevenue: round2((finances.seasonTicketRevenue ?? 0) + ticketIncome),
    seasonCommercialRevenue: round2(
      (finances.seasonCommercialRevenue ?? 0) + commercialIncome
    ),
    ledgerHistory: [...(finances.ledgerHistory ?? []), ...newLedgerEntries].slice(
      -30
    ),
  };
}

/**
 * 1D. CEK SOLVABILITAS KAS & PENALTI APRON SEBELUM KONTRAK BARU / TRADE
 */
export function checkFinancialSolvencyAndApron(params: {
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  additionalAnnualSalary: number;
}): {
  allowed: boolean;
  projectedPayroll: number;
  projectedTax: number;
  warning: string | null;
} {
  const { roster, finances, additionalAnnualSalary } = params;
  const currentStatus = evaluateClubCapStatus(roster, finances);
  const projectedPayroll = round2(
    currentStatus.totalCapPayroll + additionalAnnualSalary
  );
  const projectedTax = calculateProgressiveLuxuryTax(projectedPayroll);

  if (
    finances.isHardCappedAtFirstApron &&
    projectedPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      allowed: false,
      projectedPayroll,
      projectedTax,
      warning: `Ditolak Hard Cap First Apron (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M): Penggunaan Full MLE (> €4,5M) mengunci plafon gaji di First Apron.`,
    };
  }

  if (
    projectedPayroll > CBA_CONSTANTS.LUXURY_TAX_LINE &&
    finances.treasuryCash < 12.0
  ) {
    return {
      allowed: false,
      projectedPayroll,
      projectedTax,
      warning: `Kas klub (€${finances.treasuryCash}M) terlalu tipis untuk menanggung beban Luxury Tax (proyeksi pajak €${projectedTax}M).`,
    };
  }

  return {
    allowed: true,
    projectedPayroll,
    projectedTax,
    warning:
      projectedPayroll > CBA_CONSTANTS.FIRST_APRON
        ? `Peringatan: Payroll menembus Luxury Apron (€${projectedPayroll}M). Pajak progresif 2,5x aktif.`
        : null,
  };
}

/**
 * 1E. DISTRIBUSI POOL PAJAK MEWAH LIGA KE KLUB NON-TAXPAYER DI AKHIR MUSIM
 */
export function settleLeagueWideLuxuryTaxPool(
  allClubsFinancialSnapshots: Array<{
    clubId: string;
    finalRank: number; // 1..20
    totalCapPayroll: number;
  }>
): Record<
  string,
  {
    taxPaid: number;
    taxRebateReceived: number;
    tvPrize: number;
    netEndOfSeasonSettlement: number;
  }
> {
  const taxes = allClubsFinancialSnapshots.map((c) => ({
    ...c,
    taxPaid: calculateProgressiveLuxuryTax(c.totalCapPayroll),
  }));

  const totalLeagueTaxPool = taxes.reduce((sum, c) => sum + c.taxPaid, 0);
  const nonTaxpayers = taxes.filter((c) => c.taxPaid === 0);

  // 80% pajak liga dibagikan rata ke klub non-taxpayer; 20% bonus juara liga
  const rebatePerNonTaxpayer =
    nonTaxpayers.length > 0
      ? round2((totalLeagueTaxPool * 0.8) / nonTaxpayers.length)
      : 0;
  const championBonus = round2(totalLeagueTaxPool * 0.2);

  const result: Record<
    string,
    {
      taxPaid: number;
      taxRebateReceived: number;
      tvPrize: number;
      netEndOfSeasonSettlement: number;
    }
  > = {};

  for (const club of taxes) {
    const clampedRank = Math.max(1, Math.min(20, club.finalRank));
    // Bonus Klasemen Akhir Musim (rasio 2,8x): €28.00M (#1) hingga €10.00M (#20)
    const baseTvPrize = round2(10.0 + ((20 - clampedRank) / 19) * 18.0);
    const tvPrize =
      clampedRank === 1 ? round2(baseTvPrize + championBonus) : baseTvPrize;
    const taxRebateReceived = club.taxPaid === 0 ? rebatePerNonTaxpayer : 0;
    const netEndOfSeasonSettlement = round2(
      tvPrize + taxRebateReceived - club.taxPaid
    );

    result[club.clubId] = {
      taxPaid: club.taxPaid,
      taxRebateReceived,
      tvPrize,
      netEndOfSeasonSettlement,
    };
  }

  return result;
}

/**
 * 2. GAJI MAKSIMUM & NILAI PASAR PEMAIN BERDASARKAN OVR & MASA BAKTI
 */
export function calculateMaxAllowedSalary(yearsOfService: number): number {
  if (yearsOfService >= 9) return round2(CBA_CONSTANTS.SOFT_SALARY_CAP * 0.3); // €25.5M
  if (yearsOfService >= 5) return round2(CBA_CONSTANTS.SOFT_SALARY_CAP * 0.26); // €22.1M
  return round2(CBA_CONSTANTS.SOFT_SALARY_CAP * 0.22); // €18.7M
}

export function estimateFairMarketSalary(player: {
  overall: number;
  age: number;
  yearsWithClub?: number;
  traits?: DynamicTrait[];
}): number {
  const { annualSalary } = computeRationalizedPlayerSalary({
    overall: player.overall,
    age: player.age,
    traits: player.traits,
  });
  const maxCap = calculateMaxAllowedSalary(player.yearsWithClub ?? 4);
  return round2(
    Math.max(CBA_CONSTANTS.VETERAN_MINIMUM, Math.min(maxCap, annualSalary))
  );
}

export function estimatePlayerPotential(
  overall: number,
  age: number,
  seedKey = ''
): number {
  return computeInitialPotentialByAge(overall, age, seedKey);
}

export function calculateSeasonPrizeAndTicketRevenue(rank: number): number {
  // Bonus klasemen akhir musim (rasio 2,8x): Peringkat #20 = €10.00M, Juara #1 = €28.00M
  const clampedRank = Math.max(1, Math.min(20, rank));
  const revenue = 10.0 + ((20 - clampedRank) / 19) * 18.0;
  return round2(revenue);
}

/**
 * 3. VALIDASI PENANDATANGANAN KONTRAK (FREE AGENT / PERPANJANGAN BIRD RIGHTS)
 */
export function validateContractSigning(params: {
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  offeredSalary: number;
  isBirdRightsExtension: boolean;
  isTwoWaySigning?: boolean;
  candidateAge?: number;
}): {
  allowed: boolean;
  methodUsed: ContractType | null;
  reason?: string;
  triggersFirstApronHardCap?: boolean;
} {
  const {
    roster,
    finances,
    offeredSalary,
    isBirdRightsExtension,
    isTwoWaySigning = false,
    candidateAge,
  } = params;

  const status = evaluateClubCapStatus(roster, finances);

  if (isTwoWaySigning) {
    if (typeof candidateAge === 'number' && candidateAge > 21) {
      return {
        allowed: false,
        methodUsed: null,
        reason: `Slot Akademi Two-Way hanya untuk pemain U-21 (usia kandidat ${candidateAge} thn).`,
      };
    }
    if (status.twoWayCount >= CBA_CONSTANTS.TWO_WAY_MAX) {
      return {
        allowed: false,
        methodUsed: null,
        reason: `Slot Akademi Two-Way sudah penuh (${CBA_CONSTANTS.TWO_WAY_MAX}/${CBA_CONSTANTS.TWO_WAY_MAX}).`,
      };
    }
    return { allowed: true, methodUsed: 'TWO_WAY' };
  }

  if (
    !isBirdRightsExtension &&
    status.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX
  ) {
    return {
      allowed: false,
      methodUsed: null,
      reason: `Skuad utama penuh (${CBA_CONSTANTS.ROSTER_MAX} pemain). Lepas atau tukar pemain terlebih dahulu.`,
    };
  }

  const projectedPayroll = round2(status.totalCapPayroll + offeredSalary);
  if (
    finances.isHardCappedAtFirstApron &&
    projectedPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      allowed: false,
      methodUsed: null,
      reason: `Ditolak Batas Ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M): Klub telah memakai Pengecualian Gaji Penuh (> €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M) musim ini.`,
    };
  }

  // Jalur 1: Bird Rights (Perpanjangan pemain sendiri yang sudah >= 2 musim)
  if (isBirdRightsExtension) {
    return { allowed: true, methodUsed: 'STANDARD' };
  }

  // Jalur 2: Ruang Cap Space Murni
  if (offeredSalary <= status.availableCapSpace) {
    return { allowed: true, methodUsed: 'STANDARD' };
  }

  // Jalur 3: Mid-Level Exception (MLE)
  if (
    status.totalCapPayroll < CBA_CONSTANTS.FIRST_APRON &&
    offeredSalary <= Math.min(CBA_CONSTANTS.MLE_NON_TAXPAYER, finances.mleRemaining)
  ) {
    const usesFullMle = offeredSalary > CBA_CONSTANTS.MLE_TAXPAYER;
    if (usesFullMle && projectedPayroll > CBA_CONSTANTS.FIRST_APRON) {
      return {
        allowed: false,
        methodUsed: null,
        reason: `Pemakaian Pengecualian Gaji Penuh (> €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M) mengunci batas gaji maksimum di €${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M dan tidak boleh melewatinya.`,
      };
    }
    return {
      allowed: true,
      methodUsed: 'MID_LEVEL_EXCEPTION',
      triggersFirstApronHardCap: usesFullMle,
    };
  }
  if (
    status.totalCapPayroll < CBA_CONSTANTS.SECOND_APRON &&
    offeredSalary <= Math.min(CBA_CONSTANTS.MLE_TAXPAYER, finances.mleRemaining)
  ) {
    return {
      allowed: true,
      methodUsed: 'MID_LEVEL_EXCEPTION',
      triggersFirstApronHardCap: false,
    };
  }

  // Jalur 4: Veteran Minimum (Selalu tersedia kecuali terkena Hard Cap First Apron)
  if (offeredSalary <= CBA_CONSTANTS.VETERAN_MINIMUM) {
    return { allowed: true, methodUsed: 'VETERAN_MIN' };
  }

  return {
    allowed: false,
    methodUsed: null,
    reason: `Sisa ruang gaji tidak cukup (€${status.availableCapSpace}M). Gunakan Pertukaran atau Putus Kontrak untuk melonggarkan anggaran gaji.`,
  };
}

// ============================================================================
// FRONT OFFICE CONTRACT ROOM: EXTENSIONS, BIRD RIGHTS, MLE & WAIVE/STRETCH
// ============================================================================

export interface ContractOfferInput {
  offeredSalary: number; // dalam € Juta / musim
  offeredYears: number; // 1 - 5 tahun
  useMLEIfOverCap?: boolean;
}

export interface ContractNegotiationResult {
  accepted: boolean;
  willingnessScore: number; // 0 - 100
  methodUsed: ContractType | null;
  playerFeedback: string;
  updatedPlayer?: DynastyPlayer;
  updatedFinances?: ExtendedClubWithHardCap;
}

export interface ExtendedClubWithHardCap extends ExtendedClubFinancialSheet {
  isHardCappedAtFirstApron?: boolean; // Aktif jika Pengecualian Gaji penuh dipakai
}

/**
 * Kalkulasi indikator kesediaan pemain (0 - 99%) secara real-time untuk UI & Engine
 */
export function calculateContractOfferWillingness(params: {
  player: DynastyPlayer;
  offer: ContractOfferInput;
  squadMorale: number;
}): number {
  const { player, offer, squadMorale } = params;
  const fairSalary = estimateFairMarketSalary({
    overall: player.overall,
    age: player.age,
    yearsWithClub: player.contract.yearsWithClub,
    traits: player.traits,
  });

  const salaryRatio =
    offer.offeredSalary / Math.max(CBA_CONSTANTS.VETERAN_MINIMUM, fairSalary);
  let willingness = 72;
  if (salaryRatio >= 1) {
    willingness += (salaryRatio - 1) * 140;
  } else {
    willingness -= (1 - salaryRatio) * 180;
  }

  if (player.age <= 26) {
    willingness += offer.offeredYears >= 3 ? 6 : -10;
  } else if (player.age >= 32) {
    willingness += offer.offeredYears <= 2 ? 6 : -5;
  }

  if (player.contract.yearsWithClub >= 2) willingness += 6;
  if (squadMorale >= 80) willingness += 5;

  const traitMods = computePlayerTraitModifiers({
    playerTraits: player.traits ?? [],
    currentStamina: player.stamina ?? 90,
    isBigMatchOrDerby: false,
  });
  willingness += traitMods.contractWillingnessBonus;

  return Math.round(Math.max(5, Math.min(99, willingness)));
}

/**
 * 1. EVALUASI KESEDIAAN PEMAIN & EKSEKUSI PERPANJANGAN KONTRAK (HAK LOYALITAS / RUANG GAJI / PENGECUALIAN)
 */
export function negotiateContractExtension(params: {
  player: DynastyPlayer;
  roster: DynastyPlayer[];
  finances: ExtendedClubWithHardCap;
  squadMorale: number;
  offer: ContractOfferInput;
}): ContractNegotiationResult {
  const { player, roster, finances, squadMorale, offer } = params;
  const status = evaluateClubCapStatus(roster, finances);

  const fairSalary = estimateFairMarketSalary({
    overall: player.overall,
    age: player.age,
    yearsWithClub: player.contract.yearsWithClub,
    traits: player.traits,
  });

  const finalWillingness = calculateContractOfferWillingness({
    player,
    offer,
    squadMorale,
  });

  if (player.contract.isTwoWay && status.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX) {
    return {
      accepted: false,
      willingnessScore: finalWillingness,
      methodUsed: null,
      playerFeedback: `Skuad utama penuh (${CBA_CONSTANTS.ROSTER_MAX}/${CBA_CONSTANTS.ROSTER_MAX}). Lepas atau tukar pemain terlebih dahulu sebelum memberi kontrak standar.`,
    };
  }

  if (finalWillingness < 70) {
    const requestedMin = round2(fairSalary * 0.96);
    return {
      accepted: false,
      willingnessScore: finalWillingness,
      methodUsed: null,
      playerFeedback: `${player.name} menolak tawaran ini. Agennya meminta minimal €${requestedMin}M/musim${player.age <= 26 && offer.offeredYears < 3 ? ' dengan durasi minimal 3 tahun' : ''}.`,
    };
  }

  const maxAllowed = calculateMaxAllowedSalary(player.contract.yearsWithClub);
  if (offer.offeredSalary > maxAllowed) {
    return {
      accepted: false,
      willingnessScore: finalWillingness,
      methodUsed: null,
      playerFeedback: `Melebihi batas gaji maksimum liga untuk masa bakti pemain (€${maxAllowed}M/musim).`,
    };
  }

  const salaryDelta = player.contract.isTwoWay
    ? round2(offer.offeredSalary)
    : round2(offer.offeredSalary - player.contract.annualSalary);
  const projectedPayroll = round2(status.totalCapPayroll + salaryDelta);

  if (
    finances.isHardCappedAtFirstApron &&
    projectedPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      accepted: false,
      willingnessScore: finalWillingness,
      methodUsed: null,
      playerFeedback: `Ditolak Liga: Klub terkena batas ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M) karena memakai Slot Pengecualian Penuh (> €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M) musim ini.`,
    };
  }

  const hasFullBirdRights = player.contract.yearsWithClub >= 2;
  const hasEarlyBirdRights = player.contract.yearsWithClub === 1;
  let methodUsed: ContractType = 'STANDARD';
  let nextMleRemaining = finances.mleRemaining;
  let triggerHardCap = finances.isHardCappedAtFirstApron ?? false;

  if (projectedPayroll <= CBA_CONSTANTS.SOFT_SALARY_CAP) {
    methodUsed = 'STANDARD';
  } else if (hasFullBirdRights) {
    methodUsed = 'STANDARD';
  } else if (hasEarlyBirdRights) {
    const earlyBirdCeiling = round2(
      Math.max(
        player.contract.annualSalary * 1.75,
        CBA_CONSTANTS.MLE_NON_TAXPAYER
      )
    );
    if (offer.offeredSalary > earlyBirdCeiling) {
      return {
        accepted: false,
        willingnessScore: finalWillingness,
        methodUsed: null,
        playerFeedback: `Hak Loyalitas Awal hanya mengizinkan perpanjangan hingga €${earlyBirdCeiling}M/musim saat klub di atas Batas Gaji Liga.`,
      };
    }
    methodUsed = 'STANDARD';
  } else if (offer.useMLEIfOverCap && nextMleRemaining >= offer.offeredSalary) {
    if (status.totalCapPayroll >= CBA_CONSTANTS.SECOND_APRON) {
      return {
        accepted: false,
        willingnessScore: finalWillingness,
        methodUsed: null,
        playerFeedback: `Klub melewati Zona Pajak Puncak (€${CBA_CONSTANTS.SECOND_APRON.toFixed(1)}M): Seluruh Slot Pengecualian Gaji dibekukan oleh liga.`,
      };
    }
    if (
      (status.totalCapPayroll >= CBA_CONSTANTS.FIRST_APRON ||
        projectedPayroll > CBA_CONSTANTS.FIRST_APRON) &&
      offer.offeredSalary > CBA_CONSTANTS.MLE_TAXPAYER
    ) {
      return {
        accepted: false,
        willingnessScore: finalWillingness,
        methodUsed: null,
        playerFeedback: `Pemakaian Pengecualian Penuh (> €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M) mengunci batas gaji di €${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M. Gunakan maksimal €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M.`,
      };
    }
    methodUsed = 'MID_LEVEL_EXCEPTION';
    nextMleRemaining = round2(nextMleRemaining - offer.offeredSalary);
    if (offer.offeredSalary > CBA_CONSTANTS.MLE_TAXPAYER) {
      triggerHardCap = true;
    }
  } else if (offer.offeredSalary <= CBA_CONSTANTS.VETERAN_MINIMUM) {
    methodUsed = 'VETERAN_MIN';
  } else {
    return {
      accepted: false,
      willingnessScore: finalWillingness,
      methodUsed: null,
      playerFeedback: `Sisa ruang gaji tidak mencukupi. Pemain belum memiliki Hak Loyalitas Klub (baru ${player.contract.yearsWithClub} musim di klub).`,
    };
  }

  const finalContractType: ContractType =
    methodUsed === 'STANDARD' && offer.offeredSalary >= maxAllowed * 0.95
      ? 'MAX_CONTRACT'
      : methodUsed;

  const updatedPlayer: DynastyPlayer = {
    ...player,
    contract: {
      ...player.contract,
      annualSalary: round2(offer.offeredSalary),
      yearsRemaining: Math.max(1, Math.min(5, offer.offeredYears)),
      contractType: finalContractType,
      hasTeamOption: false,
      isTwoWay: false,
    },
  };

  return {
    accepted: true,
    willingnessScore: finalWillingness,
    methodUsed: finalContractType,
    playerFeedback: `${player.name} resmi menandatangani kontrak baru (€${round2(offer.offeredSalary)}M/musim selama ${offer.offeredYears} tahun) melalui jalur ${hasFullBirdRights ? 'Hak Loyalitas Klub' : hasEarlyBirdRights && projectedPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP ? 'Hak Loyalitas Awal' : finalContractType}${triggerHardCap && !finances.isHardCappedAtFirstApron ? ` • Batas ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(0)}M) aktif` : ''}.`,
    updatedPlayer,
    updatedFinances: {
      ...finances,
      mleRemaining: nextMleRemaining,
      isHardCappedAtFirstApron: triggerHardCap,
    },
  };
}

export interface WaiveImpactPreview {
  canWaive: boolean;
  blockedReason?: string;
  canStretch: boolean;
  stretchIneligibleReason?: string;
  addedDeadCap: number;
  nextSeasonDeadCap: number;
  savedSalary: number;
  currentTotalPayroll: number;
  projectedTotalPayroll: number;
  currentCapSpace: number;
  projectedCapSpace: number;
  currentDeadCap: number;
  projectedDeadCap: number;
}

export function previewWaiveImpact(params: {
  playerId: string;
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  useStretchProvision?: boolean;
}): WaiveImpactPreview | null {
  const { playerId, roster, finances, useStretchProvision = false } = params;
  const target = roster.find((p) => p.id === playerId);
  if (!target) return null;

  const status = evaluateClubCapStatus(roster, finances);
  const mainRoster = roster.filter((p) => !p.contract.isTwoWay);
  const gkCount = mainRoster.filter(
    (p) => p.position.toUpperCase() === 'GK'
  ).length;

  let canWaive = true;
  let blockedReason: string | undefined;

  if (!target.contract.isTwoWay) {
    if (mainRoster.length <= CBA_CONSTANTS.ROSTER_MIN) {
      canWaive = false;
      blockedReason = `Skuad Utama minimal ${CBA_CONSTANTS.ROSTER_MIN} pemain (saat ini ${mainRoster.length}).`;
    } else if (
      target.position.toUpperCase() === 'GK' &&
      gkCount <= CBA_CONSTANTS.MIN_PURE_GK
    ) {
      canWaive = false;
      blockedReason = `Minimal ${CBA_CONSTANTS.MIN_PURE_GK} kiper aktif wajib dipertahankan (saat ini ${gkCount}).`;
    }
  }

  const canStretch =
    !target.contract.isTwoWay &&
    target.contract.yearsRemaining >= 2 &&
    target.contract.annualSalary >= 4.0;

  let stretchIneligibleReason: string | undefined;
  if (target.contract.isTwoWay) {
    stretchIneligibleReason = 'Kontrak Two-Way langsung bebas tanpa Dead Cap.';
  } else if (target.contract.yearsRemaining < 2) {
    stretchIneligibleReason = 'Butuh sisa kontrak minimal 2 tahun untuk Stretch.';
  } else if (target.contract.annualSalary < 4.0) {
    stretchIneligibleReason = 'Gaji minimal €4,0M/musim untuk Stretch Provision.';
  }

  if (target.contract.isTwoWay) {
    return {
      canWaive,
      blockedReason,
      canStretch: false,
      stretchIneligibleReason,
      addedDeadCap: 0,
      nextSeasonDeadCap: 0,
      savedSalary: 0,
      currentTotalPayroll: status.totalCapPayroll,
      projectedTotalPayroll: status.totalCapPayroll,
      currentCapSpace: status.availableCapSpace,
      projectedCapSpace: status.availableCapSpace,
      currentDeadCap: finances.deadCapPenalty,
      projectedDeadCap: finances.deadCapPenalty,
    };
  }

  const applyStretch = useStretchProvision && canStretch;
  const totalRemainingValue = round2(
    target.contract.annualSalary * Math.max(1, target.contract.yearsRemaining)
  );
  const addedDeadCap = applyStretch
    ? round2((totalRemainingValue * 0.7) / 2)
    : round2(target.contract.annualSalary * 0.6);
  const nextSeasonDeadCap = applyStretch ? addedDeadCap : 0;

  const projectedTotalPayroll = round2(
    Math.max(0, status.totalCapPayroll - target.contract.annualSalary + addedDeadCap)
  );
  const projectedCapSpace = round2(
    Math.max(0, CBA_CONSTANTS.SOFT_SALARY_CAP - projectedTotalPayroll)
  );

  return {
    canWaive,
    blockedReason,
    canStretch,
    stretchIneligibleReason,
    addedDeadCap,
    nextSeasonDeadCap,
    savedSalary: round2(target.contract.annualSalary - addedDeadCap),
    currentTotalPayroll: status.totalCapPayroll,
    projectedTotalPayroll,
    currentCapSpace: status.availableCapSpace,
    projectedCapSpace,
    currentDeadCap: finances.deadCapPenalty,
    projectedDeadCap: round2(finances.deadCapPenalty + addedDeadCap),
  };
}

/**
 * 2. PEMUTUSAN KONTRAK (STANDARD WAIVE vs STRETCH PROVISION)
 */
export function executeWaivePlayer(params: {
  playerId: string;
  roster: DynastyPlayer[];
  finances: ExtendedClubWithHardCap;
  useStretchProvision?: boolean;
}): {
  success: boolean;
  message: string;
  updatedRoster: DynastyPlayer[];
  updatedFinances: ExtendedClubWithHardCap;
  waivedPlayer?: DynastyPlayer;
} {
  const { playerId, roster, finances, useStretchProvision = false } = params;
  const target = roster.find((p) => p.id === playerId);

  if (!target) {
    return {
      success: false,
      message: 'Pemain tidak ditemukan di dalam skuad.',
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  // Kontrak Two-Way bebas dilepas tanpa penalti Dead Cap & tanpa memengaruhi batas 18 pemain utama
  if (target.contract.isTwoWay) {
    return {
      success: true,
      message: `${target.name} dilepas dari slot Akademi Two-Way tanpa beban Dead Cap.`,
      updatedRoster: roster.filter((p) => p.id !== playerId),
      updatedFinances: finances,
      waivedPlayer: target,
    };
  }

  const mainRoster = roster.filter((p) => !p.contract.isTwoWay);
  if (mainRoster.length <= CBA_CONSTANTS.ROSTER_MIN) {
    return {
      success: false,
      message: `Tidak dapat melepas pemain: Skuad Utama sudah berada di batas minimal ${CBA_CONSTANTS.ROSTER_MIN} pemain.`,
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  const gkCount = mainRoster.filter(
    (p) => p.position.toUpperCase() === 'GK'
  ).length;
  if (
    target.position.toUpperCase() === 'GK' &&
    gkCount <= CBA_CONSTANTS.MIN_PURE_GK
  ) {
    return {
      success: false,
      message:
        'Tidak dapat melepas kiper: Skuad Utama wajib memiliki minimal 2 kiper aktif.',
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  // Kalkulasi beban Dead Cap (Standard = 60% tahun berjalan; Stretch = dicicil 2 musim)
  const totalRemainingValue = round2(
    target.contract.annualSalary * Math.max(1, target.contract.yearsRemaining)
  );
  const canStretch =
    useStretchProvision &&
    target.contract.yearsRemaining >= 2 &&
    target.contract.annualSalary >= 4.0;

  const addedDeadCap = canStretch
    ? round2((totalRemainingValue * 0.7) / 2)
    : round2(target.contract.annualSalary * 0.6);

  const nextFinances: ExtendedClubWithHardCap = {
    ...finances,
    deadCapPenalty: round2(finances.deadCapPenalty + addedDeadCap),
    stretchedDeadCapNextSeason: canStretch
      ? round2((finances.stretchedDeadCapNextSeason ?? 0) + addedDeadCap)
      : round2(finances.stretchedDeadCapNextSeason ?? 0),
    ledgerHistory: [
      ...(finances.ledgerHistory ?? []),
      {
        week: 0,
        label: `Dead Cap Waive: ${target.name}${canStretch ? ' (Stretch 2 Musim)' : ''}`,
        amount: -addedDeadCap,
      },
    ].slice(-30),
  };

  return {
    success: true,
    message: canStretch
      ? `${target.name} dilepas dengan Stretch Provision & masuk Bursa Free Agent. Dead Cap €${addedDeadCap}M/musim (dicicil 2 musim).`
      : `${target.name} resmi dilepas (Standard Waive) & masuk Bursa Free Agent. Dead Cap musim ini bertambah €${addedDeadCap}M.`,
    updatedRoster: roster.filter((p) => p.id !== playerId),
    updatedFinances: nextFinances,
    waivedPlayer: target,
  };
}

/**
 * 3. AKTIVASI TEAM OPTION TAHUN KE-4 PEMAIN ROOKIE SCALE
 */
export function exerciseRookieTeamOption(params: {
  playerId: string;
  roster: DynastyPlayer[];
  finances?: ExtendedClubWithHardCap;
}): {
  success: boolean;
  message: string;
  updatedRoster: DynastyPlayer[];
} {
  const { playerId, roster, finances } = params;
  const target = roster.find((p) => p.id === playerId);

  if (!target || !target.contract.hasTeamOption) {
    return {
      success: false,
      message: 'Pemain ini tidak memiliki klausul Team Option.',
      updatedRoster: roster,
    };
  }

  const optionSalary = round2(target.contract.annualSalary * 1.22);
  if (finances?.isHardCappedAtFirstApron) {
    const status = evaluateClubCapStatus(roster, finances);
    const projectedPayroll = round2(
      status.totalCapPayroll + (optionSalary - target.contract.annualSalary)
    );
    if (projectedPayroll > CBA_CONSTANTS.FIRST_APRON) {
      return {
        success: false,
        message: `Ditolak Hard Cap First Apron (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M): Opsi tahun ke-4 ${target.name} mendorong payroll ke €${projectedPayroll}M.`,
        updatedRoster: roster,
      };
    }
  }

  const updatedRoster = roster.map((p) =>
    p.id === playerId
      ? {
          ...p,
          contract: {
            ...p.contract,
            annualSalary: optionSalary,
            yearsRemaining: 1,
            hasTeamOption: false,
          },
        }
      : p
  );

  return {
    success: true,
    message: `Team Option tahun ke-4 diaktifkan untuk ${target.name} (€${optionSalary}M untuk 1 musim ke depan).`,
    updatedRoster,
  };
}

export interface SquadCompliancePlayerInput {
  id: string;
  name: string;
  age: number;
  position?: string;
  primaryPosition?: string;
  primaryPos?: string;
  contract?: Partial<PlayerContract>;
}

export interface SquadSizeComplianceReport {
  isCompliant: boolean;
  mainCount: number;
  twoWayCount: number;
  pureGkCount: number;
  errors: string[];
  warnings: string[];
  ineligibleTwoWayIds: string[];
  ineligibleMatchdayTwoWayIds: string[];
}

export function isTwoWayPlayerMatchdayEligible(player: {
  name: string;
  age: number;
  contract?: Partial<PlayerContract>;
}): {
  eligible: boolean;
  usedCallUps: number;
  remainingCallUps: number;
  reason?: string;
} {
  const isTwoWay = Boolean(player.contract?.isTwoWay);
  const usedCallUps = Math.max(
    0,
    Math.min(
      CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS,
      Number(player.contract?.twoWayCallUpsUsed ?? 0)
    )
  );
  const remainingCallUps = Math.max(
    0,
    CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS - usedCallUps
  );
  if (!isTwoWay) {
    return {
      eligible: true,
      usedCallUps: 0,
      remainingCallUps: CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS,
    };
  }
  if (player.age >= 22) {
    return {
      eligible: false,
      usedCallUps,
      remainingCallUps,
      reason: `${player.name} berusia ${player.age} tahun (>= 22) dan tidak bisa masuk daftar 18 pemain laga sebelum dipromosikan ke Skuad Utama.`,
    };
  }
  if (usedCallUps >= CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS) {
    return {
      eligible: false,
      usedCallUps,
      remainingCallUps: 0,
      reason: `${player.name} sudah menghabiskan ${usedCallUps}/${CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS} panggilan Two-Way musim ini. Promosikan ke Skuad Utama untuk dimainkan kembali.`,
    };
  }
  return {
    eligible: true,
    usedCallUps,
    remainingCallUps,
  };
}

/**
 * 3B. VALIDASI KEPATUHAN UKURAN SKUAD (18–23 PEMAIN UTAMA, MIN 2 GK MURNI, MAX 2 TWO-WAY U-21)
 */
export function validateSquadSizeCompliance(
  roster: SquadCompliancePlayerInput[],
  options?: { matchdayPlayerIds?: string[] }
): SquadSizeComplianceReport {
  const uniqueMap = new Map<string, SquadCompliancePlayerInput>();
  for (const p of roster) {
    if (p && p.id && !uniqueMap.has(p.id)) {
      uniqueMap.set(p.id, p);
    }
  }
  const uniqueRoster = Array.from(uniqueMap.values());
  const mainPlayers = uniqueRoster.filter((p) => !p.contract?.isTwoWay);
  const twoWayPlayers = uniqueRoster.filter((p) => Boolean(p.contract?.isTwoWay));

  const mainCount = mainPlayers.length;
  const twoWayCount = twoWayPlayers.length;
  const pureGkCount = mainPlayers.filter((p) => {
    const pos = String(
      p.position ?? p.primaryPosition ?? p.primaryPos ?? ''
    ).toUpperCase();
    return pos === 'GK';
  }).length;

  const errors: string[] = [];
  const warnings: string[] = [];
  const ineligibleTwoWayIds: string[] = [];
  const ineligibleMatchdayTwoWayIds: string[] = [];

  if (mainCount < CBA_CONSTANTS.ROSTER_MIN) {
    errors.push(
      `Skuad utama baru berisi ${mainCount} pemain (minimal ${CBA_CONSTANTS.ROSTER_MIN} pemain untuk kickoff).`
    );
  }
  if (mainCount > CBA_CONSTANTS.ROSTER_MAX) {
    errors.push(
      `Skuad utama melebihi batas maksimal (${mainCount}/${CBA_CONSTANTS.ROSTER_MAX} pemain).`
    );
  }
  if (pureGkCount < CBA_CONSTANTS.MIN_PURE_GK) {
    errors.push(
      `Skuad utama hanya memiliki ${pureGkCount} kiper murni (GK). Wajib memiliki minimal ${CBA_CONSTANTS.MIN_PURE_GK} kiper murni.`
    );
  }
  if (twoWayCount > CBA_CONSTANTS.TWO_WAY_MAX) {
    errors.push(
      `Slot Akademi Two-Way melebihi batas (${twoWayCount}/${CBA_CONSTANTS.TWO_WAY_MAX} pemain).`
    );
  }

  const matchdaySet = new Set(options?.matchdayPlayerIds ?? []);
  for (const tw of twoWayPlayers) {
    const check = isTwoWayPlayerMatchdayEligible(tw);
    if (!check.eligible) {
      ineligibleTwoWayIds.push(tw.id);
      if (matchdaySet.has(tw.id)) {
        ineligibleMatchdayTwoWayIds.push(tw.id);
        errors.push(
          check.reason ??
            `${tw.name} tidak memenuhi syarat panggilan Two-Way untuk masuk daftar 18 pemain laga.`
        );
      } else if (check.reason) {
        warnings.push(check.reason);
      }
    }
  }

  return {
    isCompliant: errors.length === 0,
    mainCount,
    twoWayCount,
    pureGkCount,
    errors,
    warnings,
    ineligibleTwoWayIds,
    ineligibleMatchdayTwoWayIds,
  };
}

/**
 * 3C. PROMOSI PEMAIN AKADEMI TWO-WAY KE SKUAD UTAMA (18–23)
 */
export function promoteTwoWayToMainRoster(params: {
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  playerId: string;
  offeredSalary?: number;
}): {
  allowed: boolean;
  updatedRoster: DynastyPlayer[];
  promotedPlayer: DynastyPlayer | null;
  reason?: string;
} {
  const { roster, finances, playerId, offeredSalary } = params;
  const target = roster.find((p) => p.id === playerId);
  if (!target) {
    return {
      allowed: false,
      updatedRoster: roster,
      promotedPlayer: null,
      reason: 'Pemain Two-Way tidak ditemukan dalam daftar roster klub.',
    };
  }
  if (!target.contract.isTwoWay) {
    return {
      allowed: false,
      updatedRoster: roster,
      promotedPlayer: null,
      reason: `${target.name} sudah berstatus pemain Skuad Utama.`,
    };
  }

  const status = evaluateClubCapStatus(roster, finances);
  if (status.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX) {
    return {
      allowed: false,
      updatedRoster: roster,
      promotedPlayer: null,
      reason: `Skuad utama penuh (${CBA_CONSTANTS.ROSTER_MAX}/${CBA_CONSTANTS.ROSTER_MAX} pemain). Lepas atau tukar pemain terlebih dahulu.`,
    };
  }

  const salary = round2(
    Math.max(
      CBA_CONSTANTS.VETERAN_MINIMUM,
      offeredSalary ?? CBA_CONSTANTS.VETERAN_MINIMUM
    )
  );
  if (salary > CBA_CONSTANTS.VETERAN_MINIMUM) {
    const signingCheck = validateContractSigning({
      roster: roster.filter((p) => p.id !== playerId),
      finances,
      offeredSalary: salary,
      isBirdRightsExtension: false,
      isTwoWaySigning: false,
    });
    if (!signingCheck.allowed) {
      return {
        allowed: false,
        updatedRoster: roster,
        promotedPlayer: null,
        reason:
          signingCheck.reason ??
          'Ruang gaji tidak cukup untuk mempromosikan pemain di atas Veteran Minimum.',
      };
    }
  }

  const promotedPlayer: DynastyPlayer = {
    ...target,
    contract: {
      ...target.contract,
      annualSalary: salary,
      contractType:
        salary <= CBA_CONSTANTS.VETERAN_MINIMUM ? 'VETERAN_MIN' : 'STANDARD',
      yearsRemaining: Math.max(1, target.contract.yearsRemaining || 1),
      isTwoWay: false,
      twoWayCallUpsUsed: 0,
    },
  };

  const updatedRoster = roster.map((p) =>
    p.id === playerId ? promotedPlayer : p
  );

  return {
    allowed: true,
    updatedRoster,
    promotedPlayer,
  };
}

/**
 * 3D. CATAT PANGGILAN HARI PERTANDINGAN PEMAIN TWO-WAY (MAKSIMAL 12 / MUSIM)
 */
export function recordTwoWayMatchdayAppearances(params: {
  roster: DynastyPlayer[];
  matchdayPlayerIds: string[];
}): {
  updatedRoster: DynastyPlayer[];
  incrementedPlayerIds: string[];
} {
  const { roster, matchdayPlayerIds } = params;
  const matchdaySet = new Set(matchdayPlayerIds);
  const incrementedPlayerIds: string[] = [];

  const updatedRoster = roster.map((p) => {
    if (!p.contract.isTwoWay || !matchdaySet.has(p.id)) {
      return p;
    }
    const currentUsed = Math.max(0, Number(p.contract.twoWayCallUpsUsed ?? 0));
    const nextUsed = Math.min(
      CBA_CONSTANTS.TWO_WAY_MAX_CALLUPS,
      currentUsed + 1
    );
    if (nextUsed !== currentUsed) {
      incrementedPlayerIds.push(p.id);
    }
    return {
      ...p,
      contract: {
        ...p.contract,
        twoWayCallUpsUsed: nextUsed,
      },
    };
  });

  return {
    updatedRoster,
    incrementedPlayerIds,
  };
}

/**
 * 4. GENERATOR DRAFT POOL 2 PUTARAN (40 PROSPEK MUDA TRANSPARAN)
 */
const FIRST_NAMES = [
  'Mateo',
  'Lukas',
  'Kilian',
  'Thiago',
  'Soren',
  'Rafael',
  'Noah',
  'Enzo',
  'Julian',
  'Arda',
  'Bastian',
  'Kenan',
  'Hugo',
  'Tariq',
  'Nico',
  'Gavi',
  'Rayan',
  'Malik',
  'Dario',
  'Leo',
  'Samu',
  'Viktor',
  'Yusuf',
  'Emre',
];
const LAST_NAMES = [
  'Vargas',
  'Lindholm',
  'Kovacic',
  'Moreira',
  'Alvarez',
  'Belling',
  'Saka',
  'Mendes',
  'Saliba',
  'Wirtz',
  'Sesko',
  'Yildiz',
  'Scalvini',
  'Barcola',
  'Zaire',
  'Diomande',
  'Hato',
  'Cubarsi',
  'Mainoo',
  'Camavinga',
  'Guler',
];
const POSITIONS_POOL = [
  'ST',
  'LW',
  'RW',
  'CAM',
  'CM',
  'CDM',
  'CB',
  'LB',
  'RB',
  'GK',
];
const ARCHETYPES: Record<string, string> = {
  ST: 'Penyerang Klinis Kotak Penalti',
  LW: 'Penyerang Sayap Pemotong Dalam',
  RW: 'Kreator Umpan Silang Cepat',
  CAM: 'Playmaker Klasik Nomor 10',
  CM: 'Gelandang Box-to-Box Dinamis',
  CDM: 'Jangkar Pemutus Serangan',
  CB: 'Bek Tengah Modern Ball-Playing',
  LB: 'Bek Sayap Progresif',
  RB: 'Bek Sayap Bertahan Solid',
  GK: 'Kiper Sweeper Refleks Cepat',
};

export function generateAnnualDraftPool(
  seasonYear: number,
  totalProspects = 40
): DraftProspect[] {
  const prospects: DraftProspect[] = [];

  for (let i = 0; i < totalProspects; i++) {
    const pickRank = i + 1;
    const isFirstRound = pickRank <= 20;
    const pos = POSITIONS_POOL[i % POSITIONS_POOL.length];
    const fn = FIRST_NAMES[(i * 7 + seasonYear) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 11 + seasonYear * 3) % LAST_NAMES.length];

    const baseOvr = isFirstRound
      ? Math.max(64, 75 - Math.floor(i * 0.45))
      : Math.max(57, 65 - Math.floor((i - 20) * 0.35));
    const potential = Math.min(
      96,
      baseOvr + (isFirstRound ? 14 - (i % 5) : 11 - (i % 4))
    );
    const rookieScaleSalary = isFirstRound
      ? round2(Math.max(1.4, 4.5 - i * 0.15))
      : round2(Math.max(0.65, 1.25 - (i - 20) * 0.03));

    prospects.push({
      id: `draft_${seasonYear}_${pickRank}`,
      name: `${fn} ${ln}`,
      age: 18 + (i % 3),
      position: pos,
      overall: baseOvr,
      potential,
      archetype: ARCHETYPES[pos] || 'Talenta Serba Bisa',
      scoutingSummary: getScoutingOutlookSummary(
        baseOvr,
        potential,
        18 + (i % 3),
        isFirstRound
      ),
      projectedRound: isFirstRound ? 1 : 2,
      rookieScaleSalary,
    });
  }

  return prospects;
}

const FA_FIRST_NAMES = [
  'Marco',
  'Ivan',
  'Carlos',
  'Nabil',
  'Tomas',
  'Jonas',
  'David',
  'Lucas',
  'Sergio',
  'Piotr',
  'Moussa',
  'Lorenzo',
  'Stefan',
  'Andre',
  'Gabriel',
  'Kieran',
];
const FA_LAST_NAMES = [
  'Bellini',
  'Perisic',
  'Soler',
  'Fekir',
  'Soucek',
  'Hector',
  'Neres',
  'Digne',
  'Rico',
  'Zielinski',
  'Dembele',
  'Pellegrini',
  'Savic',
  'Gomes',
  'Barbosa',
  'Trippier',
];

export function generateFreeAgentPool(
  seasonYear: number,
  count = 16
): DynastyPlayer[] {
  const result: DynastyPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const pos = POSITIONS_POOL[i % POSITIONS_POOL.length];
    const fn = FA_FIRST_NAMES[(i * 3 + seasonYear) % FA_FIRST_NAMES.length];
    const ln = FA_LAST_NAMES[(i * 5 + seasonYear * 2) % FA_LAST_NAMES.length];
    const isYouthFreeAgent = i % 4 === 1;
    const overall = isYouthFreeAgent
      ? 65 + ((i + seasonYear) % 6) // 65 - 70
      : 69 + ((i * 3 + seasonYear) % 16); // 69 - 84
    const age = isYouthFreeAgent
      ? 19 + (i % 3) // 19 - 21 tahun
      : i % 5 === 0
        ? 33
        : 22 + ((i * 2) % 9);
    const traits = deriveInitialPlayerTraits({
      id: `fa_pool_${seasonYear}_${i + 1}`,
      name: `${fn} ${ln}`,
      age,
      overall,
      primaryPosition: pos,
      yearsWithClub: 0,
    });
    const fairSalary = estimateFairMarketSalary({
      overall,
      age,
      yearsWithClub: 0,
      traits,
    });
    const isTwoWayCandidate = age <= 21 && overall <= 71;

    result.push({
      id: `fa_pool_${seasonYear}_${i + 1}`,
      name: `${fn} ${ln}`,
      age,
      position: pos,
      overall,
      potential: estimatePlayerPotential(overall, age),
      stamina: 92 + (i % 6),
      traits,
      contract: {
        annualSalary: isTwoWayCandidate
          ? CBA_CONSTANTS.TWO_WAY_SALARY
          : fairSalary,
        yearsRemaining: 0,
        contractType: isTwoWayCandidate
          ? 'TWO_WAY'
          : fairSalary <= CBA_CONSTANTS.VETERAN_MINIMUM
            ? 'VETERAN_MIN'
            : 'STANDARD',
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: isTwoWayCandidate,
        twoWayCallUpsUsed: 0,
      },
    });
  }
  return result.sort((a, b) => b.overall - a.overall);
}

/**
 * 5. REKRUT PEMAIN DARI DRAFT POOL (OTOMATIS KONTRAK ROOKIE SCALE 3+1 TAHUN)
 */
export function draftProspectToRoster(params: {
  prospect: DraftProspect;
  roster: DynastyPlayer[];
}): { updatedRoster: DynastyPlayer[]; draftedPlayer: DynastyPlayer } {
  const { prospect, roster } = params;

  const draftedPlayer: DynastyPlayer = {
    id: prospect.id,
    name: prospect.name,
    age: prospect.age,
    position: prospect.position,
    overall: prospect.overall,
    potential: prospect.potential,
    stamina: 96,
    contract: {
      annualSalary: prospect.rookieScaleSalary,
      yearsRemaining: 3,
      contractType: 'ROOKIE_SCALE',
      yearsWithClub: 0,
      hasTeamOption: true,
      isTwoWay: false,
    },
  };

  return {
    updatedRoster: [...roster, draftedPlayer],
    draftedPlayer,
  };
}

/**
 * 6. VALIDATOR PERTUKARAN PEMAIN & PICK (NBA TRADE MACHINE)
 */
export function evaluateTradeProposal(params: {
  userCapStatus: CapStatusReport;
  outgoingPlayers: DynastyPlayer[];
  incomingPlayers: DynastyPlayer[];
  draftPicks?: DraftPickAsset[];
  currentSeasonYear?: number;
}): {
  isLegal: boolean;
  reason: string;
  freezeNextFirstRoundPick?: boolean;
  updatedDraftPicks?: DraftPickAsset[];
} {
  const {
    userCapStatus,
    outgoingPlayers,
    incomingPlayers,
    draftPicks,
    currentSeasonYear,
  } = params;

  const outSalary = round2(
    outgoingPlayers.reduce((s, p) => s + p.contract.annualSalary, 0)
  );
  const inSalary = round2(
    incomingPlayers.reduce((s, p) => s + p.contract.annualSalary, 0)
  );

  const isSecondApron =
    userCapStatus.totalCapPayroll > CBA_CONSTANTS.SECOND_APRON ||
    userCapStatus.capTier === 'SECOND_APRON';

  // Aturan ketat Zona Pajak Puncak (> €125.0M):
  // 1) Dilarang melepas lebih dari 1 pemain dalam satu pertukaran (tanpa agregasi gaji)
  if (isSecondApron && outgoingPlayers.length > 1) {
    return {
      isLegal: false,
      reason: `Penalti Zona Pajak Puncak (> €${CBA_CONSTANTS.SECOND_APRON.toFixed(0)}M): Klub dilarang mengeluarkan lebih dari 1 pemain dalam satu pertukaran.`,
    };
  }

  // 2) Gaji masuk tidak boleh melebihi 100% gaji keluar
  if (isSecondApron && inSalary > outSalary) {
    return {
      isLegal: false,
      reason: `Penalti Zona Pajak Puncak (> €${CBA_CONSTANTS.SECOND_APRON.toFixed(0)}M): Gaji masuk (€${inSalary}M) melebihi batas 100% gaji keluar (€${outSalary}M).`,
    };
  }

  const freezeFirstRoundPickList = (
    picks?: DraftPickAsset[]
  ): DraftPickAsset[] | undefined => {
    if (!picks) return undefined;
    const hasFutureRound1 =
      typeof currentSeasonYear === 'number' &&
      picks.some(
        (pk) => pk.round === 1 && pk.seasonYear >= currentSeasonYear + 1
      );
    let frozeOne = false;
    return picks.map((pk) => {
      if (frozeOne || pk.round !== 1) return pk;
      if (hasFutureRound1) {
        if (pk.seasonYear >= (currentSeasonYear ?? 0) + 1) {
          frozeOne = true;
          return { ...pk, frozenToEndOfRound: true };
        }
        return pk;
      }
      frozeOne = true;
      return { ...pk, frozenToEndOfRound: true };
    });
  };

  if (isSecondApron) {
    return {
      isLegal: true,
      freezeNextFirstRoundPick: true,
      updatedDraftPicks: freezeFirstRoundPickList(draftPicks),
      reason:
        'Sah (Zona Pajak Puncak): Kecocokan gaji ≤100% terpenuhi. Penalti: Hak pilih Putaran 1 musim berikutnya bergeser ke akhir putaran.',
    };
  }

  const projectedPayroll = round2(
    userCapStatus.totalCapPayroll - outSalary + inSalary
  );
  if (
    userCapStatus.isHardCappedAtFirstApron &&
    projectedPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      isLegal: false,
      reason: `Ditolak Batas Ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M): Pertukaran mendorong total gaji ke €${projectedPayroll}M setelah memakai Slot Pengecualian Penuh (> €${CBA_CONSTANTS.MLE_TAXPAYER.toFixed(1)}M).`,
    };
  }

  if (projectedPayroll <= CBA_CONSTANTS.SOFT_SALARY_CAP) {
    return {
      isLegal: true,
      reason: `Sah: Total gaji klub tetap berada di bawah Batas Gaji Liga (€${CBA_CONSTANTS.SOFT_SALARY_CAP.toFixed(0)}M).`,
    };
  }

  // Jika di atas Batas Gaji Liga, berlaku aturan Kecocokan Gaji (125% atau 110% di atas Zona Pajak Tahap 1)
  const maxIncomingAllowed = round2(
    outSalary * userCapStatus.tradeMatchRatio + 0.25
  );
  if (inSalary > maxIncomingAllowed) {
    return {
      isLegal: false,
      reason: `Gaji masuk (€${inSalary}M) melebihi batas kecocokan ${Math.round(userCapStatus.tradeMatchRatio * 100)}% dari gaji keluar (€${maxIncomingAllowed}M).`,
    };
  }

  return {
    isLegal: true,
    reason: `Sah: Kecocokan gaji memenuhi syarat liga (${Math.round(userCapStatus.tradeMatchRatio * 100)}%).`,
  };
}

/**
 * 7. TRANSISI PERGANTIAN MUSIM (KONTRAK HABIS, USIA +1, PERKEMBANGAN OVR/POT)
 */
export function advanceRosterToNewSeason(params: {
  roster: DynastyPlayer[];
  finances: ClubFinancialSheet;
  seasonPrizeAndTicketRevenue: number;
}): {
  nextRoster: DynastyPlayer[];
  expiredFreeAgents: DynastyPlayer[];
  teamOptionDecisions: DynastyPlayer[];
  nextFinances: ExtendedClubFinancialSheet;
  summaryLog: string[];
} {
  const { roster, finances, seasonPrizeAndTicketRevenue } = params;
  const capReport = evaluateClubCapStatus(roster, finances);
  const summaryLog: string[] = [];

  const netCashChange = round2(
    seasonPrizeAndTicketRevenue -
      capReport.totalCapPayroll -
      capReport.luxuryTaxBill -
      capReport.floorShortfall
  );

  summaryLog.push(
    `Pendapatan hak siar TV & pool pajak: +€${round2(seasonPrizeAndTicketRevenue)}M.`
  );
  summaryLog.push(`Total beban gaji musim ini: -€${capReport.totalCapPayroll}M.`);

  if (capReport.luxuryTaxBill > 0) {
    summaryLog.push(
      `Pajak Mewah (Luxury Tax Progresif) dibayarkan: -€${capReport.luxuryTaxBill}M.`
    );
  }
  if (capReport.floorShortfall > 0) {
    summaryLog.push(
      `Penalti Salary Floor dibagikan ke skuad: -€${capReport.floorShortfall}M.`
    );
  }

  const nextRoster: DynastyPlayer[] = [];
  const expiredFreeAgents: DynastyPlayer[] = [];
  const teamOptionDecisions: DynastyPlayer[] = [];

  for (const player of roster) {
    const nextAge = player.age + 1;
    const nextYearsWithClub = player.contract.yearsWithClub + 1;
    const nextYearsRemaining = player.contract.yearsRemaining - 1;

    let ovrDelta = 0;
    if (nextAge <= 23 && player.overall < player.potential) {
      ovrDelta = Math.min(
        3,
        Math.ceil((player.potential - player.overall) * 0.28)
      );
    } else if (nextAge >= 31) {
      ovrDelta = nextAge >= 34 ? -2 : -1;
    }

    const updatedPlayer: DynastyPlayer = {
      ...player,
      age: nextAge,
      overall: Math.max(50, Math.min(98, player.overall + ovrDelta)),
      stamina: 95,
      contract: {
        ...player.contract,
        yearsWithClub: nextYearsWithClub,
        yearsRemaining: Math.max(0, nextYearsRemaining),
        twoWayCallUpsUsed: 0,
      },
    };

    if (updatedPlayer.contract.isTwoWay && nextAge >= 22) {
      summaryLog.push(
        `${updatedPlayer.name} mencapai usia ${nextAge} tahun pada kontrak Two-Way dan harus dipromosikan ke Skuad Utama sebelum masuk daftar 18 pemain laga.`
      );
    }

    if (nextYearsRemaining <= 0) {
      if (player.contract.hasTeamOption) {
        teamOptionDecisions.push(updatedPlayer);
      } else {
        expiredFreeAgents.push(updatedPlayer);
      }
    } else {
      nextRoster.push(updatedPlayer);
    }
  }

  const shouldFreezeNextFirstRound = Boolean(
    finances.secondApronPickFrozen ||
      capReport.capTier === 'SECOND_APRON' ||
      finances.draftPicks.some(
        (pk) => pk.round === 1 && pk.frozenToEndOfRound
      )
  );
  if (shouldFreezeNextFirstRound) {
    summaryLog.push(
      `Penalti Zona Pajak Puncak (> €${CBA_CONSTANTS.SECOND_APRON.toFixed(0)}M): Hak Pilih Putaran 1 musim baru dibekukan ke urutan akhir putaran.`
    );
  }

  const endSeasonEntries: ClubLedgerEntry[] = [
    {
      week: 38,
      label: 'Hadiah Hak Siar TV & Pool Pajak Akhir Musim',
      amount: round2(seasonPrizeAndTicketRevenue),
    },
    {
      week: 38,
      label:
        capReport.luxuryTaxBill > 0
          ? 'Beban Gaji Tahunan & Pajak Mewah'
          : 'Beban Gaji Tahunan Skuad',
      amount: round2(
        -(
          capReport.totalCapPayroll +
          capReport.luxuryTaxBill +
          capReport.floorShortfall
        )
      ),
    },
  ];

  const baseExtended = ensureExtendedClubFinances(finances);
  const nextDraftPicks = finances.draftPicks.map((pk) =>
    shouldFreezeNextFirstRound && pk.round === 1
      ? { ...pk, frozenToEndOfRound: true }
      : pk
  );

  return {
    nextRoster,
    expiredFreeAgents,
    teamOptionDecisions,
    nextFinances: {
      treasuryCash: round2(Math.max(-150, finances.treasuryCash + netCashChange)),
      deadCapPenalty: round2(finances.stretchedDeadCapNextSeason ?? 0),
      stretchedDeadCapNextSeason: 0,
      mleRemaining:
        capReport.totalCapPayroll >= CBA_CONSTANTS.FIRST_APRON
          ? CBA_CONSTANTS.MLE_TAXPAYER
          : CBA_CONSTANTS.MLE_NON_TAXPAYER,
      draftPicks: nextDraftPicks,
      seasonTicketRevenue: 0,
      seasonCommercialRevenue: 0,
      seasonPrizeAndTaxShare: round2(seasonPrizeAndTicketRevenue),
      ledgerHistory: [...baseExtended.ledgerHistory, ...endSeasonEntries].slice(
        -30
      ),
      secondApronPickFrozen: shouldFreezeNextFirstRound,
      isHardCappedAtFirstApron: false,
    },
    summaryLog,
  };
}

/**
 * 8. INISIALISASI & BANTUAN KONVERSI SKUAD KLUB KE SISTEM CBA
 */
export function createDefaultDraftPicks(
  club: Pick<ClubState, 'id' | 'name'>,
  seasonYear: number
): DraftPickAsset[] {
  return [
    {
      id: `pick_${club.id}_${seasonYear}_r1`,
      seasonYear,
      round: 1,
      originalClubId: club.id,
      originalClubName: club.name,
    },
    {
      id: `pick_${club.id}_${seasonYear}_r2`,
      seasonYear,
      round: 2,
      originalClubId: club.id,
      originalClubName: club.name,
    },
  ];
}

export function buildClubProportionalFinances(
  club: Pick<ClubState, 'id' | 'name'> & {
    marketTier?: ClubEntity['marketTier'];
  },
  clubOvrRank: number,
  seasonYear: number
): ExtendedClubFinancialSheet {
  const clampedRank = Math.max(1, Math.min(20, clubOvrRank));
  const tier = club.marketTier ?? resolveClubMarketTier(clampedRank);
  // Kas awal sesuai marketTier klub dalam rentang ketat €26.0M – €68.0M
  const h = deterministicSeedHash(`${club.id}_${seasonYear}`);
  let treasuryCash = 40.0;
  if (tier === 'ELITE') {
    treasuryCash = 68.0 - Math.min(10, (clampedRank - 1) * 2.5); // €58M–€68M
  } else if (tier === 'CONTENDER') {
    treasuryCash = 56.0 - Math.min(10, Math.max(0, clampedRank - 5) * 2.0); // €46M–€56M
  } else if (tier === 'MID_TABLE') {
    treasuryCash = 44.0 - Math.min(10, Math.max(0, clampedRank - 10) * 1.6); // €34M–€44M
  } else {
    treasuryCash = 33.0 - Math.min(7, Math.max(0, clampedRank - 16) * 1.5) - (h % 2) * 0.5; // €26M–€33M
  }
  return {
    treasuryCash: round2(Math.max(26.0, Math.min(68.0, treasuryCash))),
    deadCapPenalty: 0,
    mleRemaining: CBA_CONSTANTS.MLE_NON_TAXPAYER,
    draftPicks: createDefaultDraftPicks(club, seasonYear),
    seasonTicketRevenue: 0,
    seasonCommercialRevenue: 0,
    seasonPrizeAndTaxShare: 0,
    ledgerHistory: [],
    secondApronPickFrozen: false,
    seasonTransferSpendMillions: 0,
    seasonTransferSalesMillions: 0,
    ffpSeasonHistory: [],
    activeFfpSanction: 'NONE',
    ffpDraftDropPositions: 0,
  };
}

/**
 * Generator kontrak awal liga proporsional untuk 23 pemain per klub (Rasionalisasi €85M).
 * - Maksimal 2 bintang utama bergaji > €9.5M per klub
 * - Total payroll awal setiap klub berada ketat pada €54.0M – €83.0M.
 */
export function assignProportionalClubCbaContracts(params: {
  club: Pick<ClubState, 'id' | 'name'> & {
    marketTier?: ClubEntity['marketTier'];
  };
  clubPlayers: Player[];
  clubOvrRank: number;
  seasonYear: number;
}): {
  contractsByPlayerId: Record<string, PlayerContract>;
  finances: ClubFinancialSheet;
  totalPayroll: number;
  marketTier: ClubEntity['marketTier'];
} {
  const { club, clubPlayers, clubOvrRank, seasonYear } = params;
  const clampedRank = Math.max(1, Math.min(20, clubOvrRank));
  const marketTier = club.marketTier ?? resolveClubMarketTier(clampedRank);
  // Target payroll berjenjang realistis dari €81.0M (rank #1) hingga €58.0M (rank #20), ketat di [54.0, 83.0]
  const targetPayroll = round2(81.0 - ((clampedRank - 1) / 19) * 23.0);

  const ovrRankMap = new Map<string, number>();
  [...clubPlayers]
    .sort(
      (a, b) =>
        Number(b.overall ?? b.baseOvr) - Number(a.overall ?? a.baseOvr)
    )
    .forEach((p, rankIdx) => {
      ovrRankMap.set(p.id, rankIdx);
    });

  // Maksimal 2 pemain marquee (> €9.5M) per klub sesuai aturan rasionalisasi
  const starCount = CBA_CONSTANTS.MAX_MARQUEE_PLAYERS;

  const drafts = clubPlayers.map((p, idx) => {
    const h = deterministicSeedHash(`${club.id}_${p.id}_${p.name}`);
    const ovr = Number(p.overall ?? p.baseOvr ?? 74);
    const ovrIdx = ovrRankMap.get(p.id) ?? idx;
    const isStar = ovrIdx < starCount;
    const isRookie = !isStar && p.age <= 21;
    const isVeteranMin =
      !isStar && !isRookie && ((p.age >= 32 && ovrIdx >= 13) || (p.age >= 30 && ovrIdx >= 19));

    const yearsWithClub = isStar
      ? Math.max(2, Math.min(8, Math.round((p.weeksAtClub ?? 90) / 38)))
      : Math.max(
          1,
          Math.min(7, Math.round((p.weeksAtClub ?? (idx % 3 === 0 ? 95 : 45)) / 38))
        );

    const fair = estimateFairMarketSalary({
      overall: ovr,
      age: p.age,
      yearsWithClub,
      traits: (p as { traits?: DynamicTrait[] }).traits,
    });
    const maxAllowed = isStar
      ? calculateMaxAllowedSalary(yearsWithClub)
      : Math.min(9.4, calculateMaxAllowedSalary(yearsWithClub));
    const rawWeight = isVeteranMin
      ? CBA_CONSTANTS.VETERAN_MINIMUM
      : isRookie
        ? Math.max(0.75, Math.min(2.6, fair * 0.55))
        : isStar
          ? Math.max(fair * 1.15, 9.8)
          : Math.min(8.8, fair * 0.92);

    return {
      player: p,
      idx,
      h,
      yearsWithClub,
      isStar,
      isRookie,
      isVeteranMin,
      rawWeight,
      maxAllowed,
      salary: rawWeight,
      ovrIdx,
    };
  });

  const fixedVetTotal = drafts
    .filter((d) => d.isVeteranMin)
    .reduce((s, d) => s + CBA_CONSTANTS.VETERAN_MINIMUM, 0);
  const adjustableDrafts = drafts.filter((d) => !d.isVeteranMin);
  const adjustableRawTotal = adjustableDrafts.reduce(
    (s, d) => s + d.rawWeight,
    0
  );
  const desiredAdjustablePayroll = Math.max(35, targetPayroll - fixedVetTotal);
  const scale =
    adjustableRawTotal > 0 ? desiredAdjustablePayroll / adjustableRawTotal : 1;

  for (const d of drafts) {
    if (d.isVeteranMin) {
      d.salary = CBA_CONSTANTS.VETERAN_MINIMUM;
    } else {
      const scaled = d.rawWeight * scale;
      const floorForRole = d.isRookie ? 0.75 : CBA_CONSTANTS.VETERAN_MINIMUM;
      d.salary = round2(Math.max(floorForRole, Math.min(d.maxAllowed, scaled)));
    }
  }

  // Penyeimbang iteratif agar total payroll berada ketat dalam rentang [54.0, 83.0]
  const minBound = 54.0;
  const maxBound = 83.0;
  for (let pass = 0; pass < 10; pass++) {
    const curTotal = round2(drafts.reduce((s, d) => s + d.salary, 0));
    if (curTotal >= minBound && curTotal <= maxBound) break;
    const desired = curTotal < minBound ? minBound + 1.0 : maxBound - 1.0;
    const delta = desired - curTotal;
    const adjustable = drafts.filter((d) =>
      delta > 0
        ? !d.isVeteranMin && d.salary < d.maxAllowed - 0.1
        : !d.isVeteranMin && d.salary > CBA_CONSTANTS.VETERAN_MINIMUM + 0.15
    );
    if (adjustable.length === 0) break;
    const adjWeight = adjustable.reduce((s, d) => s + d.salary, 0);
    for (const d of adjustable) {
      const share =
        adjWeight > 0
          ? (d.salary / adjWeight) * delta
          : delta / adjustable.length;
      d.salary = round2(
        Math.max(
          CBA_CONSTANTS.VETERAN_MINIMUM,
          Math.min(d.maxAllowed, d.salary + share)
        )
      );
    }
  }

  const contractsByPlayerId: Record<string, PlayerContract> = {};
  for (const d of drafts) {
    let contractType: ContractType = 'STANDARD';
    if (d.isVeteranMin || d.salary <= CBA_CONSTANTS.VETERAN_MINIMUM) {
      contractType = 'VETERAN_MIN';
    } else if (d.isRookie) {
      contractType = 'ROOKIE_SCALE';
    } else if (d.isStar && d.salary >= 9.5) {
      contractType = 'MAX_CONTRACT';
    }

    contractsByPlayerId[d.player.id] = {
      annualSalary: d.salary,
      yearsRemaining: d.isVeteranMin
        ? 1
        : d.isRookie
          ? 2 + (d.h % 3)
          : d.isStar
            ? 3 + (d.h % 3)
            : 1 + (d.h % 4),
      contractType,
      yearsWithClub: d.yearsWithClub,
      hasTeamOption: d.isRookie,
      isTwoWay: false,
    };
  }

  const totalPayroll = round2(
    Object.values(contractsByPlayerId).reduce((s, c) => s + c.annualSalary, 0)
  );
  const finances = buildClubProportionalFinances(
    { ...club, marketTier },
    clampedRank,
    seasonYear
  );

  return {
    contractsByPlayerId,
    finances,
    totalPayroll,
    marketTier,
  };
}

/**
 * Generator Kontrak CBA Awal Liga untuk seluruh 20 klub sekaligus:
 * Menghitung peringkat kekuatan awal, marketTier, kontrak seluruh pemain,
 * treasuryCash (€26M–€68M), serta slot akademi Two-Way U-21 bebas Cap.
 */
export function initializeLeagueRosterContracts(params: {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  seasonYear?: number;
}): {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  clubPayrollSummary: Record<
    string,
    { totalPayroll: number; treasuryCash: number; marketTier: ClubEntity['marketTier'] }
  >;
} {
  const { clubs, players, seasonYear = 1 } = params;
  const nextClubs: Record<string, ClubState> = { ...clubs };
  const nextPlayers: Record<string, Player> = { ...players };
  const clubPayrollSummary: Record<
    string,
    { totalPayroll: number; treasuryCash: number; marketTier: ClubEntity['marketTier'] }
  > = {};

  const rankedByOvr = Object.values(nextClubs)
    .map((c) => {
      const sq = [...c.startingXI, ...c.bench]
        .map((id) => nextPlayers[id])
        .filter(Boolean);
      const avg =
        sq.length > 0
          ? sq.reduce((acc, p) => acc + (p.overall ?? p.baseOvr), 0) / sq.length
          : 75;
      return { clubId: c.id, avg };
    })
    .sort((a, b) => b.avg - a.avg);

  rankedByOvr.forEach((item, idx) => {
    const rank = idx + 1;
    const club = nextClubs[item.clubId];
    if (!club) return;
    const marketTier = resolveClubMarketTier(rank);
    const squadIds = Array.from(new Set([...club.startingXI, ...club.bench]));
    const clubPlayers = squadIds
      .map((pid) => nextPlayers[pid])
      .filter((p): p is Player => Boolean(p));

    const { contractsByPlayerId, finances, totalPayroll } =
      assignProportionalClubCbaContracts({
        club: { ...club, marketTier },
        clubPlayers,
        clubOvrRank: rank,
        seasonYear,
      });

    nextClubs[item.clubId] = {
      ...club,
      initialOvrRank: rank,
      marketTier,
      finances,
    };

    for (const [pid, contract] of Object.entries(contractsByPlayerId)) {
      if (nextPlayers[pid]) {
        nextPlayers[pid] = {
          ...nextPlayers[pid],
          contract,
        };
      }
    }

    clubPayrollSummary[item.clubId] = {
      totalPayroll,
      treasuryCash: finances.treasuryCash,
      marketTier,
    };
  });

  return {
    clubs: nextClubs,
    players: nextPlayers,
    clubPayrollSummary,
  };
}

export function buildAiClubDynastyPlayers(
  club: ClubState,
  players: Record<string, Player>
): DynastyPlayer[] {
  const ids = Array.from(new Set([...club.startingXI, ...club.bench]));
  return ids
    .map((id, idx): DynastyPlayer | null => {
      const p = players[id];
      if (!p) return null;
      const ovr = Number(p.overall ?? p.baseOvr ?? 74);
      const yearsWithClub = Math.max(
        1,
        Math.min(6, Math.round((p.weeksAtClub ?? 60) / 38))
      );
      const existingContract = p.contract;
      const salary =
        existingContract?.annualSalary ??
        estimateFairMarketSalary({
          overall: ovr,
          age: p.age,
          yearsWithClub,
        });
      return {
        id: p.id,
        name: p.name,
        age: p.age,
        position: p.primaryPosition ?? p.primaryPos,
        overall: ovr,
        potential:
          p.potential ?? computeInitialPotentialByAge(ovr, p.age, p.id),
        stamina: p.stamina,
        contract: existingContract
          ? { ...existingContract }
          : {
              annualSalary: salary,
              yearsRemaining: 1 + (idx % 4),
              contractType: 'STANDARD' as ContractType,
              yearsWithClub,
              hasTeamOption: false,
              isTwoWay: false,
            },
        traits: p.traits ? p.traits.map((t) => ({ ...t })) : [],
      };
    })
    .filter((p): p is DynastyPlayer => p !== null);
}

export function seedClubCbaState(
  gamerClub: ClubState,
  players: Record<string, Player>,
  seasonYear: number
): ClubCbaState {
  const orderedIds = Array.from(
    new Set([
      ...gamerClub.startingXI,
      ...gamerClub.bench,
      ...(gamerClub.reserveIds || []),
    ])
  );

  const clubPlayerObjects = orderedIds
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p))
    .slice(0, CBA_CONSTANTS.ROSTER_MAX);

  const needsContractBackfill = clubPlayerObjects.some((p) => !p.contract);
  const generatedContracts = needsContractBackfill
    ? assignProportionalClubCbaContracts({
        club: gamerClub,
        clubPlayers: clubPlayerObjects,
        clubOvrRank: gamerClub.initialOvrRank ?? 10,
        seasonYear,
      }).contractsByPlayerId
    : null;

  const rawStandard: DynastyPlayer[] = clubPlayerObjects.map((p, idx) => {
    const ovr = Number(p.overall ?? p.baseOvr ?? 74);
    const pot =
      p.potential ?? computeInitialPotentialByAge(ovr, p.age, `${p.id}_${p.name}`);
    const resolvedContract =
      p.contract ??
      generatedContracts?.[p.id] ?? {
        annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
        yearsRemaining: 1 + (idx % 4),
        contractType: 'STANDARD' as ContractType,
        yearsWithClub: 2,
        hasTeamOption: false,
        isTwoWay: false,
      };

    return {
      id: p.id,
      name: p.name,
      age: p.age,
      position: p.primaryPosition ?? p.primaryPos,
      overall: ovr,
      potential: pot,
      stamina: p.stamina,
      traits: p.traits ? p.traits.map((t) => ({ ...t })) : [],
      contract: {
        ...resolvedContract,
        twoWayCallUpsUsed: resolvedContract.twoWayCallUpsUsed ?? 0,
      },
    };
  });

  // Pastikan 2 pemain muda akademi Two-Way (bebas Cap) tersedia bila slot kosong
  const twoWayDefaults: DynastyPlayer[] = [
    {
      id: `tw_${gamerClub.id}_${seasonYear}_1`,
      name: 'Rafi Al-Mansoor',
      age: 19,
      position: 'CM',
      overall: 66,
      potential: computeInitialPotentialByAge(66, 19, `tw_${gamerClub.id}_1`),
      stamina: 95,
      contract: {
        annualSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
        yearsRemaining: 2,
        contractType: 'TWO_WAY',
        yearsWithClub: 1,
        hasTeamOption: false,
        isTwoWay: true,
        twoWayCallUpsUsed: 0,
      },
    },
    {
      id: `tw_${gamerClub.id}_${seasonYear}_2`,
      name: 'Toma Novak',
      age: 18,
      position: 'RW',
      overall: 64,
      potential: computeInitialPotentialByAge(64, 18, `tw_${gamerClub.id}_2`),
      stamina: 96,
      contract: {
        annualSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
        yearsRemaining: 2,
        contractType: 'TWO_WAY',
        yearsWithClub: 1,
        hasTeamOption: false,
        isTwoWay: true,
        twoWayCallUpsUsed: 0,
      },
    },
  ];

  const roster = [...rawStandard, ...twoWayDefaults];

  const baseFinances: ExtendedClubFinancialSheet = gamerClub.finances
    ? ensureExtendedClubFinances({
        ...gamerClub.finances,
        treasuryCash: round2(gamerClub.finances.treasuryCash),
        deadCapPenalty: round2(gamerClub.finances.deadCapPenalty ?? 0),
        mleRemaining: round2(
          gamerClub.finances.mleRemaining ?? CBA_CONSTANTS.MLE_NON_TAXPAYER
        ),
        draftPicks:
          Array.isArray(gamerClub.finances.draftPicks) &&
          gamerClub.finances.draftPicks.length > 0
            ? gamerClub.finances.draftPicks.map((pk) => ({ ...pk }))
            : createDefaultDraftPicks(gamerClub, seasonYear),
      })
    : buildClubProportionalFinances(
        gamerClub,
        gamerClub.initialOvrRank ?? 10,
        seasonYear
      );

  const prelimStatus = evaluateClubCapStatus(roster, baseFinances);
  const finances: ExtendedClubFinancialSheet = {
    ...baseFinances,
    mleRemaining:
      prelimStatus.totalCapPayroll >= CBA_CONSTANTS.FIRST_APRON
        ? Math.min(baseFinances.mleRemaining, CBA_CONSTANTS.MLE_TAXPAYER)
        : baseFinances.mleRemaining,
  };

  return {
    clubId: gamerClub.id,
    seasonYear,
    roster,
    finances,
    freeAgentPool: buildOpenFreeAgentPool([], seasonYear),
    draftedIds: [],
    pendingFreeAgents: [],
    pendingTeamOptions: [],
    lastSeasonLog: [],
    openFaWave: 1,
    draftCursorIndex: 0,
    draftPickLogs: [],
    lastAiFaLogs: [],
  };
}

// ============================================================================
// ROOKIE DRAFT LOTTERY, 3-WAVE OPEN FREE AGENCY & AI TRADE MACHINE
// ============================================================================

export interface DraftOrderSlot {
  pickNumber: number; // 1 - 40
  round: 1 | 2;
  clubId: string;
  clubName: string;
  originalClubName: string;
  isFrozenPenalty?: boolean;
}

export interface FreeAgentListing extends DynastyPlayer {
  askingSalary: number; // dalam € Juta / musim
  preferredYears: number; // 1 - 4 tahun
  waveTier: 1 | 2 | 3;
  unattachedSeasons?: number; // Atriksi FA: >= 2 musim beruntun tanpa klub dihapus otomatis
}

export interface ClubTradeEntity {
  id: string;
  name: string;
  marketTier: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  roster: DynastyPlayer[];
  finances: ExtendedClubWithHardCap;
}

export interface TradeProposalPayload {
  userClub: ClubTradeEntity;
  partnerClub: ClubTradeEntity;
  userOutgoingPlayers: DynastyPlayer[];
  userOutgoingPicks: DraftPickAsset[];
  partnerOutgoingPlayers: DynastyPlayer[];
  partnerOutgoingPicks: DraftPickAsset[];
  currentWeek: number;
  isOffseason: boolean;
}

export interface TradeExecutionOutcome {
  accepted: boolean;
  reason: string;
  userPackageScore: number;
  partnerPackageScore: number;
  updatedUserClub?: ClubTradeEntity;
  updatedPartnerClub?: ClubTradeEntity;
}

/**
 * 1. GENERATOR URUTAN DRAFT 2 PUTARAN (40 PICK) DENGAN LOTERE & PENALTI SECOND APRON
 */
export function buildTwoRoundDraftOrder(
  clubsRankedFirstToLast: Array<{
    clubId: string;
    clubName: string;
    finalRank: number; // 1 (juara) s/d 20 (juru kunci)
    secondApronFrozen: boolean;
    ownedPicks: DraftPickAsset[];
    ffpDraftDropPositions?: number;
  }>,
  _seasonYear: number
): DraftOrderSlot[] {
  // Sistem Reverse-Standings Murni: peringkat terbawah (#20) mendapat Pick #1, juara (#1) mendapat pick terakhir
  const baseOrdered = [...clubsRankedFirstToLast].sort(
    (a, b) => b.finalRank - a.finalRank
  );

  // Terapkan penalti FFP Major Breach (turun N posisi di Putaran 1) & pembekuan Second Apron
  const total = baseOrdered.length;
  const r1Prioritized = baseOrdered
    .map((club, baseIdx) => {
      const ffpDrop = Math.max(0, Math.round(club.ffpDraftDropPositions ?? 0));
      const adjustedPos = club.secondApronFrozen
        ? total + baseIdx
        : Math.min(total - 1, baseIdx + ffpDrop);
      return {
        club,
        baseIdx,
        adjustedPos,
        hasPenalty: ffpDrop > 0 || club.secondApronFrozen,
      };
    })
    .sort((a, b) => {
      if (a.adjustedPos !== b.adjustedPos) return a.adjustedPos - b.adjustedPos;
      // Klub tanpa penalti diprioritaskan lebih dulu jika target posisi sama
      if (a.hasPenalty !== b.hasPenalty) return a.hasPenalty ? 1 : -1;
      return a.baseIdx - b.baseIdx;
    });

  const slots: DraftOrderSlot[] = [];

  // Putaran 1 (Pick 1 - 20, reverse-standings + penalti FFP / Second Apron)
  r1Prioritized.forEach(({ club, hasPenalty }, idx) => {
    slots.push({
      pickNumber: idx + 1,
      round: 1,
      clubId: club.clubId,
      clubName: club.clubName,
      originalClubName: club.clubName,
      isFrozenPenalty: hasPenalty,
    });
  });

  // Putaran 2 (Pick 21 - 40, reverse-standings murni)
  baseOrdered.forEach((club, idx) => {
    slots.push({
      pickNumber: 21 + idx,
      round: 2,
      clubId: club.clubId,
      clubName: club.clubName,
      originalClubName: club.clubName,
    });
  });

  return slots;
}

/**
 * 2. AI MEMILIH PROSPEK TERBAIK SESUAI KEBUTUHAN POSISI SKUAD
 */
export function selectBestProspectForAIClub(
  aiRoster: DynastyPlayer[],
  availableProspects: DraftProspect[]
): DraftProspect | null {
  if (availableProspects.length === 0) return null;

  const gkCount = aiRoster.filter((p) => p.position.toUpperCase() === 'GK').length;
  const defCount = aiRoster.filter((p) =>
    ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(p.position.toUpperCase())
  ).length;
  const midCount = aiRoster.filter((p) =>
    ['CDM', 'CM', 'CAM', 'LM', 'RM'].includes(p.position.toUpperCase())
  ).length;
  const fwdCount = aiRoster.filter((p) =>
    ['ST', 'CF', 'LW', 'RW'].includes(p.position.toUpperCase())
  ).length;

  let bestProspect = availableProspects[0];
  let bestScore = -999;

  // Evaluasi 10 prospek teratas yang tersedia dengan kebutuhan posisi & kedalaman skuad
  const shortlist = availableProspects.slice(0, 10);
  for (const candidate of shortlist) {
    const pos = candidate.position.toUpperCase();
    let needBonus = 0;
    if (pos === 'GK') {
      needBonus = gkCount < 2 ? 20 : gkCount >= 4 ? -12 : 0;
    } else if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) {
      needBonus = defCount < 6 ? 9 : defCount >= 10 ? -6 : 0;
    } else if (['CDM', 'CM', 'CAM', 'LM', 'RM'].includes(pos)) {
      needBonus = midCount < 6 ? 8 : midCount >= 10 ? -5 : 0;
    } else if (['ST', 'CF', 'LW', 'RW'].includes(pos)) {
      needBonus = fwdCount < 4 ? 9 : fwdCount >= 8 ? -6 : 0;
    }

    const score = candidate.overall * 0.65 + candidate.potential * 0.35 + needBonus;
    if (score > bestScore) {
      bestScore = score;
      bestProspect = candidate;
    }
  }

  return bestProspect;
}

/**
 * 3. REKRUT PROSPEK UNDRAFTED U-21 KE SLOT AKADEMI TWO-WAY (€0.45M BEBAS CAP)
 */
export function signProspectToTwoWaySlot(params: {
  prospect: DraftProspect;
  roster: DynastyPlayer[];
}): { success: boolean; message: string; updatedRoster: DynastyPlayer[] } {
  const { prospect, roster } = params;
  const twoWayCount = roster.filter((p) => p.contract.isTwoWay).length;

  if (twoWayCount >= CBA_CONSTANTS.TWO_WAY_MAX) {
    return {
      success: false,
      message: 'Slot Akademi Two-Way sudah penuh (2/2 pemain).',
      updatedRoster: roster,
    };
  }
  if (prospect.age > 21) {
    return {
      success: false,
      message: 'Hanya pemain berusia 21 tahun ke bawah yang memenuhi syarat kontrak Two-Way.',
      updatedRoster: roster,
    };
  }

  const academyPlayer: DynastyPlayer = {
    id: prospect.id,
    name: prospect.name,
    age: prospect.age,
    position: prospect.position,
    overall: prospect.overall,
    potential: prospect.potential,
    stamina: 96,
    contract: {
      annualSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
      yearsRemaining: 2,
      contractType: 'TWO_WAY',
      yearsWithClub: 0,
      hasTeamOption: false,
      isTwoWay: true,
    },
  };

  return {
    success: true,
    message: `${prospect.name} direkrut ke Slot Akademi U-21 (€${CBA_CONSTANTS.TWO_WAY_SALARY.toFixed(2)}M/musim, di luar batas gaji utama).`,
    updatedRoster: [...roster, academyPlayer],
  };
}

export function pruneExpiredFreeAgentsByAttrition(
  pool: FreeAgentListing[],
  maxUnattachedSeasons = 2
): {
  retainedPool: FreeAgentListing[];
  retiredByAttritionCount: number;
} {
  const retainedPool: FreeAgentListing[] = [];
  let retiredByAttritionCount = 0;
  for (const fa of pool) {
    const nextUnattached = (fa.unattachedSeasons ?? 0) + 1;
    if (nextUnattached >= maxUnattachedSeasons || fa.age >= 38) {
      retiredByAttritionCount += 1;
      continue;
    }
    retainedPool.push({
      ...fa,
      unattachedSeasons: nextUnattached,
    });
  }
  return { retainedPool, retiredByAttritionCount };
}

/**
 * 4. GENERATOR BURSA FREE AGENT TERBUKA (GABUNGAN KONTRAK HABIS + VETERAN PASAR)
 */
export function buildOpenFreeAgentPool(
  expiredOrWaivedPlayers: DynastyPlayer[],
  seasonYear: number
): FreeAgentListing[] {
  const seenIds = new Set<string>();
  const listings: FreeAgentListing[] = [];

  const toListing = (p: DynastyPlayer, unattachedSeasons = 0): FreeAgentListing => {
    const ask = estimateFairMarketSalary({
      overall: p.overall,
      age: p.age,
      yearsWithClub: 0,
      traits: p.traits,
    });
    const waveTier: 1 | 2 | 3 =
      p.overall >= 78 ? 1 : p.overall >= 70 ? 2 : 3;
    return {
      ...p,
      askingSalary: ask,
      preferredYears: p.age <= 27 ? 3 : p.age <= 31 ? 2 : 1,
      waveTier,
      unattachedSeasons:
        (p as FreeAgentListing).unattachedSeasons ?? unattachedSeasons,
    };
  };

  for (const p of expiredOrWaivedPlayers) {
    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      listings.push(toListing(p, 0));
    }
  }

  // Tambah stok pemain bebas transfer internasional agar pasar tetap hidup (maks 36 pemain awal, terjaga atriksi)
  const positions = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  let idx = 0;
  while (listings.length < 36) {
    const pos = positions[idx % positions.length];
    const ovr = 64 + ((idx * 5 + seasonYear) % 21); // OVR 64 - 84
    const age = 22 + ((idx * 3 + seasonYear) % 13); // Usia 22 - 34
    const fn = FIRST_NAMES[(idx * 5 + seasonYear * 2) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(idx * 9 + seasonYear * 5) % LAST_NAMES.length];
    const id = `fa_${seasonYear}_${idx + 1}`;

    if (!seenIds.has(id)) {
      seenIds.add(id);
      listings.push(
        toListing(
          {
            id,
            name: `${fn} ${ln}`,
            age,
            position: pos,
            overall: ovr,
            potential: age <= 24 ? Math.min(90, ovr + 6) : ovr,
            stamina: 92,
            contract: {
              annualSalary: 0,
              yearsRemaining: 0,
              contractType: 'STANDARD',
              yearsWithClub: 0,
              hasTeamOption: false,
              isTwoWay: false,
            },
          },
          0
        )
      );
    }
    idx += 1;
  }

  return listings.sort((a, b) => b.overall - a.overall);
}

/**
 * 5. PENGAJUAN TAWARAN REKRUTMEN DI OPEN FREE AGENCY
 */
export function signFreeAgentPlayer(params: {
  freeAgent: FreeAgentListing;
  roster: DynastyPlayer[];
  finances: ExtendedClubWithHardCap;
  squadMorale: number;
  offeredSalary: number;
  offeredYears: number;
  useMLE: boolean;
}): {
  accepted: boolean;
  feedback: string;
  updatedRoster: DynastyPlayer[];
  updatedFinances: ExtendedClubWithHardCap;
} {
  const {
    freeAgent,
    roster,
    finances,
    squadMorale,
    offeredSalary,
    offeredYears,
    useMLE,
  } = params;

  // 1. Cek kesediaan pemain menerima tawaran gaji & durasi
  const ratio =
    offeredSalary /
    Math.max(CBA_CONSTANTS.VETERAN_MINIMUM, freeAgent.askingSalary);
  let score = 70 + (ratio >= 1 ? (ratio - 1) * 145 : -(1 - ratio) * 185);
  if (freeAgent.age <= 27 && offeredYears >= 3) score += 6;
  if (squadMorale >= 78) score += 4;
  score += computePlayerTraitModifiers({
    playerTraits: freeAgent.traits ?? [],
    currentStamina: freeAgent.stamina ?? 90,
    isBigMatchOrDerby: false,
  }).contractWillingnessBonus;

  if (score < 70) {
    return {
      accepted: false,
      feedback: `${freeAgent.name} menolak tawaran ini. Ia menginginkan sekitar €${freeAgent.askingSalary}M/musim (${freeAgent.preferredYears} tahun).`,
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  // 2. Cek solvabilitas kas direksi & batas ketat Zona Pajak
  const solvency = checkFinancialSolvencyAndApron({
    roster,
    finances,
    additionalAnnualSalary: offeredSalary,
  });
  if (!solvency.allowed) {
    return {
      accepted: false,
      feedback: solvency.warning || 'Direksi memblokir penandatanganan karena batas aman kas.',
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  const status = evaluateClubCapStatus(roster, finances);
  const projectedPayroll = round2(status.totalCapPayroll + offeredSalary);
  if (
    finances.isHardCappedAtFirstApron &&
    projectedPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      accepted: false,
      feedback: `Klub terkena batas ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M) musim ini sehingga kontrak ini tidak sah.`,
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  // 3. Validasi jalur CBA (Cap Space / MLE / Veteran Minimum)
  const capCheck = validateContractSigning({
    roster,
    finances,
    offeredSalary,
    isBirdRightsExtension: false,
    isTwoWaySigning: false,
  });

  if (!capCheck.allowed || !capCheck.methodUsed) {
    return {
      accepted: false,
      feedback: capCheck.reason || 'Ruang gaji tidak mencukupi untuk merekrut pemain ini.',
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  if (capCheck.methodUsed === 'MID_LEVEL_EXCEPTION' && !useMLE) {
    return {
      accepted: false,
      feedback: 'Ruang Cap Space murni habis. Centang opsi gunakan Mid-Level Exception (MLE) untuk menyelesaikan kontrak ini.',
      updatedRoster: roster,
      updatedFinances: finances,
    };
  }

  let nextMle = finances.mleRemaining;
  let triggerHardCap = finances.isHardCappedAtFirstApron ?? false;
  if (capCheck.methodUsed === 'MID_LEVEL_EXCEPTION') {
    nextMle = round2(Math.max(0, nextMle - offeredSalary));
    if (offeredSalary > CBA_CONSTANTS.MLE_TAXPAYER) {
      triggerHardCap = true;
    }
  }

  const signedPlayer: DynastyPlayer = {
    ...freeAgent,
    stamina: 95,
    contract: {
      annualSalary: round2(offeredSalary),
      yearsRemaining: Math.max(1, Math.min(5, offeredYears)),
      contractType: capCheck.methodUsed,
      yearsWithClub: 0,
      hasTeamOption: false,
      isTwoWay: false,
    },
  };

  return {
    accepted: true,
    feedback: `${freeAgent.name} resmi bergabung dengan kontrak €${round2(offeredSalary)}M/musim (${offeredYears} tahun) via ${capCheck.methodUsed}.`,
    updatedRoster: [...roster, signedPlayer],
    updatedFinances: {
      ...finances,
      mleRemaining: nextMle,
      isHardCappedAtFirstApron: triggerHardCap,
    },
  };
}

/**
 * 6. SKOR VALUASI ASET UNTUK TRADE MACHINE (PEMAIN + DRAFT PICK)
 */
export function evaluateTradeAssetPackageScore(params: {
  players: DynastyPlayer[];
  picks: DraftPickAsset[];
}): number {
  const { players, picks } = params;
  let totalScore = 0;

  for (const p of players) {
    const skillBase = Math.pow(Math.max(1, p.overall - 54), 2) * 0.18;
    const youthBonus =
      p.age <= 23 ? Math.max(0, p.potential - p.overall) * 1.15 : 0;
    const fairSal = estimateFairMarketSalary({
      overall: p.overall,
      age: p.age,
    });
    // Kontrak murah (seperti Rookie Scale) memberi nilai tambah tinggi
    const contractSurplus = (fairSal - p.contract.annualSalary) * 0.85;
    totalScore += skillBase + youthBonus + contractSurplus;
  }

  for (const pick of picks) {
    if (pick.round === 1) {
      totalScore += pick.frozenToEndOfRound ? 18 : 27;
    } else {
      totalScore += 8;
    }
  }

  return round2(totalScore);
}

/**
 * 7. EKSEKUSI PENUH TRADE MACHINE (CEK DEADLINE, CBA CAP/APRON, BATAS SKUAD 18-23, & AI GM)
 */
export function proposeAndExecuteTrade(
  payload: TradeProposalPayload
): TradeExecutionOutcome {
  const {
    userClub,
    partnerClub,
    userOutgoingPlayers,
    userOutgoingPicks,
    partnerOutgoingPlayers,
    partnerOutgoingPicks,
    currentWeek,
    isOffseason,
  } = payload;

  if (!isOffseason && currentWeek > CBA_CONSTANTS.TRADE_DEADLINE_WEEK) {
    return {
      accepted: false,
      reason: `Bursa pertukaran ditutup: Trade Deadline (Pekan ${CBA_CONSTANTS.TRADE_DEADLINE_WEEK}) sudah terlewati.`,
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }

  if (
    userOutgoingPlayers.length + userOutgoingPicks.length === 0 ||
    partnerOutgoingPlayers.length + partnerOutgoingPicks.length === 0
  ) {
    return {
      accepted: false,
      reason: 'Pilih minimal 1 aset (pemain atau draft pick) dari masing-masing klub.',
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }

  // 1. Cek aturan Salary Matching & Apron CBA untuk klub user
  const userCapStatus = evaluateClubCapStatus(userClub.roster, userClub.finances);
  const cbaLegality = evaluateTradeProposal({
    userCapStatus,
    outgoingPlayers: userOutgoingPlayers,
    incomingPlayers: partnerOutgoingPlayers,
    draftPicks: userClub.finances.draftPicks,
  });

  if (!cbaLegality.isLegal) {
    return {
      accepted: false,
      reason: cbaLegality.reason,
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }

  // Cek Hard-Cap First Apron jika aktif
  const userOutSal = userOutgoingPlayers.reduce(
    (s, p) => s + p.contract.annualSalary,
    0
  );
  const userInSal = partnerOutgoingPlayers.reduce(
    (s, p) => s + p.contract.annualSalary,
    0
  );
  const projectedUserPayroll = round2(
    userCapStatus.totalCapPayroll - userOutSal + userInSal
  );
  if (
    userClub.finances.isHardCappedAtFirstApron &&
    projectedUserPayroll > CBA_CONSTANTS.FIRST_APRON
  ) {
    return {
      accepted: false,
      reason: `Ditolak Liga: Proyeksi gaji Anda melewati batas ketat Zona Pajak (€${CBA_CONSTANTS.FIRST_APRON.toFixed(1)}M).`,
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }

  // 2. Simulasikan susunan skuad baru kedua klub & pastikan patuh batas 18-23 pemain utama + min 2 GK
  const userOutIds = new Set(userOutgoingPlayers.map((p) => p.id));
  const partnerOutIds = new Set(partnerOutgoingPlayers.map((p) => p.id));

  const nextUserRoster = [
    ...userClub.roster.filter((p) => !userOutIds.has(p.id)),
    ...partnerOutgoingPlayers.map((p) => ({
      ...p,
      contract: { ...p.contract, yearsWithClub: 0 }, // Reset masa bakti Bird Rights saat pindah klub
    })),
  ];

  const nextPartnerRoster = [
    ...partnerClub.roster.filter((p) => !partnerOutIds.has(p.id)),
    ...userOutgoingPlayers.map((p) => ({
      ...p,
      contract: { ...p.contract, yearsWithClub: 0 },
    })),
  ];

  const userMainCount = nextUserRoster.filter((p) => !p.contract.isTwoWay).length;
  const partnerMainCount = nextPartnerRoster.filter((p) => !p.contract.isTwoWay).length;
  const userGkCount = nextUserRoster.filter(
    (p) => !p.contract.isTwoWay && p.position.toUpperCase() === 'GK'
  ).length;
  const partnerGkCount = nextPartnerRoster.filter(
    (p) => !p.contract.isTwoWay && p.position.toUpperCase() === 'GK'
  ).length;

  if (userMainCount < CBA_CONSTANTS.ROSTER_MIN || userMainCount > CBA_CONSTANTS.ROSTER_MAX) {
    return {
      accepted: false,
      reason: `Pertukaran tidak sah: Jumlah skuad utama Anda menjadi ${userMainCount} pemain (wajib 18–23 pemain).`,
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }
  if (
    partnerMainCount < CBA_CONSTANTS.ROSTER_MIN ||
    partnerMainCount > CBA_CONSTANTS.ROSTER_MAX
  ) {
    return {
      accepted: false,
      reason: `${partnerClub.name} menolak karena jumlah skuad utama mereka menjadi ${partnerMainCount} pemain (wajib 18–23 pemain).`,
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }
  if (userGkCount < 2 || partnerGkCount < 2) {
    return {
      accepted: false,
      reason: 'Pertukaran ditolak: Kedua klub wajib mempertahankan minimal 2 kiper utama.',
      userPackageScore: 0,
      partnerPackageScore: 0,
    };
  }

  // 3. Penilaian AI GM terhadap nilai aset yang diterima vs dilepas
  const userOfferScore = evaluateTradeAssetPackageScore({
    players: userOutgoingPlayers,
    picks: userOutgoingPicks,
  });
  const partnerOfferScore = evaluateTradeAssetPackageScore({
    players: partnerOutgoingPlayers,
    picks: partnerOutgoingPicks,
  });

  if (userOfferScore < partnerOfferScore * 1.02) {
    const gap = round2(partnerOfferScore * 1.02 - userOfferScore);
    return {
      accepted: false,
      reason: `${partnerClub.name} menolak paket ini (selisih nilai aset -${gap} poin). Tambahkan Draft Pick atau pemain ber-OVR lebih tinggi.`,
      userPackageScore: userOfferScore,
      partnerPackageScore: partnerOfferScore,
    };
  }

  // 4. Tukar kepemilikan Draft Pick
  const userOutPickIds = new Set(userOutgoingPicks.map((pk) => pk.id));
  const partnerOutPickIds = new Set(partnerOutgoingPicks.map((pk) => pk.id));

  const baseUserPicks = cbaLegality.updatedDraftPicks ?? userClub.finances.draftPicks;
  const nextUserPicks = [
    ...baseUserPicks.filter((pk) => !userOutPickIds.has(pk.id)),
    ...partnerOutgoingPicks,
  ];
  const nextPartnerPicks = [
    ...partnerClub.finances.draftPicks.filter((pk) => !partnerOutPickIds.has(pk.id)),
    ...userOutgoingPicks,
  ];

  return {
    accepted: true,
    reason: `Kesepakatan Tercapai! Pertukaran resmi disahkan oleh Liga.`,
    userPackageScore: userOfferScore,
    partnerPackageScore: partnerOfferScore,
    updatedUserClub: {
      ...userClub,
      roster: nextUserRoster,
      finances: {
        ...userClub.finances,
        draftPicks: nextUserPicks,
        secondApronPickFrozen: Boolean(
          userClub.finances.secondApronPickFrozen || cbaLegality.freezeNextFirstRoundPick
        ),
      },
    },
    updatedPartnerClub: {
      ...partnerClub,
      roster: nextPartnerRoster,
      finances: {
        ...partnerClub.finances,
        draftPicks: nextPartnerPicks,
      },
    },
  };
}
