// ============================================================================
// TAHAP 2 + PERBAIKAN 3: UNLIMITED TIERED TRAITS (DYNAMICTRAIT[] SAFE),
//                         52-WEEK FINANCIAL BALANCING, & ORGANIC PROGRESSION
// Resolves: DAM-01, DAM-02, EXP-02, EXP-04, LOG-06
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/organicProgressionAndTraitsEngine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { DynamicTrait } from './dynamicTraitsAndSalaryEngine';
import {
  aggregateTraitsWithDiminishingReturns,
  calculate52WeekBalancedFinances,
  calculateBalancedWeeklyFinances,
  isPlayerEligibleForWeeklyGrowthCredit,
  normalizeDynamicTraitArray,
  toDynamicTraitObject,
  syncClubCashAndBoardState,
  Balanced52WeekLedger,
  WeeklyFinancialLedger,
} from './balancingAndAntiExploitEngine';
import { computeWeeklyStaminaRecovery } from './fitnessSystem';
import {
  MASTER_TRAIT_BY_ID,
  PHYSICAL_TO_MENTAL_CONVERSION_MAP,
  arePlayerTraitsMutuallyExclusive,
  enforcePlayerTraitCapAndExclusions,
  inferMasterTraitPolarity,
} from '../data/masterTraits100Catalog';

export {
  calculate52WeekBalancedFinances,
  calculateBalancedWeeklyFinances,
};
export {
  getPlayerSeasonOvrDelta,
  loadSeasonOvrDeltaMap,
  runWeeklyReserveAndYouthProgression,
} from './systemsAuditAndBridgeEngine';
export type { Balanced52WeekLedger, WeeklyFinancialLedger };

export type TraitRarityTier = 'COMMON' | 'RARE';
export type TraitPolarity = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
export type TraitHolderRole = 'PLAYER' | 'COACH' | 'PRESIDENT' | 'SUPPORTERS';

export interface TieredTraitModifiers {
  attackRatingDelta?: number;
  midfieldControlDelta?: number;
  defenseRatingDelta?: number;
  setPieceDelta?: number;
  staminaDrainMultiplier?: number;
  injuryRiskMultiplier?: number;
  cardRiskMultiplier?: number;
  youthGrowthMultiplier?: number;
  weeklyCashFlowDeltaMillions?: number;
  weeklyMoraleDrift?: number;
  weeklyBoardTrustDrift?: number;
  weeklySupporterDrift?: number;
  homeAdvantageBonus?: number;
}

export interface TieredTraitDefinition {
  id: string;
  name: string;
  role: TraitHolderRole;
  tier: TraitRarityTier;
  polarity: TraitPolarity;
  description: string;
  evolvesToRareId?: string;
  modifiers: TieredTraitModifiers;
}

export interface OrganicWeeklyReport {
  updatedUserClub: ClubEntity;
  financialLedger: Balanced52WeekLedger;
  newlyAcquiredTraits: Array<{
    holderName: string;
    trait: TieredTraitDefinition;
    isEvolution: boolean;
  }>;
}

export const TIERED_TRAIT_CATALOG: TieredTraitDefinition[] = [
  // --- PLAYER: POSITIVE (COMMON -> RARE) ---
  {
    id: 'TR_PL_COM_ENGINE',
    name: 'Mesin Lini Tengah',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Memiliki daya jelajah tinggi untuk menjaga keseimbangan transisi sepanjang laga.',
    evolvesToRareId: 'TR_PL_RAR_METRONOME',
    modifiers: { midfieldControlDelta: 2, staminaDrainMultiplier: 0.94 },
  },
  {
    id: 'TR_PL_RAR_METRONOME',
    name: 'Metronom Tanpa Lelah',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Mengatur tempo permainan dengan akurasi operan tinggi dan ketahanan fisik luar biasa.',
    modifiers: { midfieldControlDelta: 4, staminaDrainMultiplier: 0.88, weeklyMoraleDrift: 1 },
  },
  {
    id: 'TR_PL_COM_POACHER',
    name: 'Naluri Kotak Penalti',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Cermat membaca arah bola pantul dan ruang kosong di depan gawang lawan.',
    evolvesToRareId: 'TR_PL_RAR_CLINICAL',
    modifiers: { attackRatingDelta: 2 },
  },
  {
    id: 'TR_PL_RAR_CLINICAL',
    name: 'Eksekutor Dingin',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Menyelesaikan peluang sempit dengan ketenangan tinggi di momen paling krusial.',
    modifiers: { attackRatingDelta: 4, setPieceDelta: 2 },
  },
  {
    id: 'TR_PL_COM_INTERCEPTOR',
    name: 'Pembaca Arah Umpan',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Sigap memotong jalur umpan vertikal lawan sebelum memasuki area berbahaya.',
    evolvesToRareId: 'TR_PL_RAR_IRON_WALL',
    modifiers: { defenseRatingDelta: 2, cardRiskMultiplier: 0.92 },
  },
  {
    id: 'TR_PL_RAR_IRON_WALL',
    name: 'Jenderal Pertahanan',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Mengorganisasi garis belakang dengan disiplin tinggi dan duel udara dominan.',
    modifiers: { defenseRatingDelta: 4, cardRiskMultiplier: 0.85, weeklyMoraleDrift: 1 },
  },
  {
    id: 'TR_PL_COM_SETPIECE',
    name: 'Spesialis Bola Mati',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Mampu melepaskan umpan silang sepak pojok dan tendangan bebas terukur.',
    evolvesToRareId: 'TR_PL_RAR_DEADBALL',
    modifiers: { setPieceDelta: 3 },
  },
  {
    id: 'TR_PL_RAR_DEADBALL',
    name: 'Maestro Bola Mati',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Setiap situasi bola mati di sepertiga akhir menjadi ancaman nyata bagi kiper lawan.',
    modifiers: { setPieceDelta: 6, attackRatingDelta: 1 },
  },
  {
    id: 'TR_PL_COM_LEADER',
    name: 'Vokal di Ruang Ganti',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Aktif menjaga komunikasi dan konsentrasi rekan setim saat pertandingan berjalan ketat.',
    evolvesToRareId: 'TR_PL_RAR_CAPTAIN',
    modifiers: { weeklyMoraleDrift: 1 },
  },
  {
    id: 'TR_PL_RAR_CAPTAIN',
    name: 'Pemimpin Karismatik',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Menjadi panutan utama yang menyatukan skuad dalam situasi penuh tekanan.',
    modifiers: { weeklyMoraleDrift: 2, weeklyBoardTrustDrift: 1, defenseRatingDelta: 1 },
  },

  // --- PLAYER: NEUTRAL / TRADE-OFF (COMMON & RARE) ---
  {
    id: 'TR_PL_COM_PRESS_HUNTER',
    name: 'Pemburu Pressing Agresif',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Mengejar bola tanpa kompromi sejak garis depan namun menguras energi lebih cepat.',
    evolvesToRareId: 'TR_PL_RAR_GEGENPRESS_ACE',
    modifiers: { attackRatingDelta: 2, defenseRatingDelta: 1, staminaDrainMultiplier: 1.16, cardRiskMultiplier: 1.12 },
  },
  {
    id: 'TR_PL_RAR_GEGENPRESS_ACE',
    name: 'Ujung Tombak Gegenpressing',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'NEUTRAL',
    description: 'Memicu perebutan bola instan di area lawan dengan intensitas fisik ekstrem.',
    modifiers: { attackRatingDelta: 4, midfieldControlDelta: 2, staminaDrainMultiplier: 1.22, cardRiskMultiplier: 1.15 },
  },
  {
    id: 'TR_PL_COM_FLAIR_DRIBBLER',
    name: 'Penggiring Spekulatif',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Sering melakukan aksi individu berisiko tinggi yang memikat tribun namun sesekali kehilangan bola.',
    modifiers: { attackRatingDelta: 2, midfieldControlDelta: -1, weeklySupporterDrift: 1 },
  },
  {
    id: 'TR_PL_COM_HARD_TACKLER',
    name: 'Tekel Tanpa Kompromi',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Tangguh memenangkan duel fisik satu lawan satu dengan risiko pelanggaran lebih tinggi.',
    modifiers: { defenseRatingDelta: 3, cardRiskMultiplier: 1.28 },
  },
  {
    id: 'TR_PL_RARE_LUXURY_PLAYMAKER',
    name: 'Kreator Bebas Posisi',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'NEUTRAL',
    description: 'Menciptakan umpan kunci brilian di sepertiga akhir namun minim kontribusi saat bertahan.',
    modifiers: { attackRatingDelta: 3, midfieldControlDelta: 3, defenseRatingDelta: -3 },
  },

  // --- PLAYER: NEGATIVE (COMMON & RARE) ---
  {
    id: 'TR_PL_COM_GLASS',
    name: 'Otot Sensitif',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Memerlukan pengelolaan beban latihan cermat karena rentan mengalami ketegangan otot.',
    modifiers: { injuryRiskMultiplier: 1.35, staminaDrainMultiplier: 1.08 },
  },
  {
    id: 'TR_PL_RAR_CHRONIC_INJURY',
    name: 'Riwayat Cedera Kambuhan',
    role: 'PLAYER',
    tier: 'RARE',
    polarity: 'NEGATIVE',
    description: 'Kondisi jaringan otot mudah terganggu pada jadwal pertandingan berintensitas tinggi.',
    modifiers: { injuryRiskMultiplier: 1.65, staminaDrainMultiplier: 1.15 },
  },
  {
    id: 'TR_PL_COM_HOTHEAD',
    name: 'Emosi Mudah Terpancing',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Kerap bereaksi keras terhadap keputusan wasit maupun provokasi pemain lawan.',
    modifiers: { cardRiskMultiplier: 1.35, weeklyMoraleDrift: -1 },
  },
  {
    id: 'TR_PL_COM_STREAKY',
    name: 'Performa Naik-Turun',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Kesulitan menjaga konsistensi sentuhan bola ketika kepercayaan diri tim menurun.',
    modifiers: { attackRatingDelta: -1, midfieldControlDelta: -1 },
  },
  {
    id: 'TR_PL_COM_LOW_STAMINA',
    name: 'Daya Tahan Terbatas',
    role: 'PLAYER',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Intensitas pergerakan cenderung menurun memasuki 25 menit terakhir pertandingan.',
    modifiers: { staminaDrainMultiplier: 1.24 },
  },

  // --- COACH TRAITS ---
  {
    id: 'TR_CO_COM_YOUTH_DEVELOPER',
    name: 'Pembina Talenta Muda',
    role: 'COACH',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Terampil memoles pemain U-21 agar cepat beradaptasi dengan ritme sepak bola senior.',
    evolvesToRareId: 'TR_CO_RAR_ACADEMY_ARCHITECT',
    modifiers: { youthGrowthMultiplier: 1.22, weeklyBoardTrustDrift: 1 },
  },
  {
    id: 'TR_CO_RAR_ACADEMY_ARCHITECT',
    name: 'Arsitek Generasi Emas',
    role: 'COACH',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Mempercepat pematangan teknis dan taktis pemain muda secara menyeluruh.',
    modifiers: { youthGrowthMultiplier: 1.4, weeklyBoardTrustDrift: 1, weeklyMoraleDrift: 1 },
  },
  {
    id: 'TR_CO_COM_TACTICAL_PRAGMATIST',
    name: 'Pragmatis Organisasi Rapat',
    role: 'COACH',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Memperkokoh struktur pertahanan tim namun mengurangi kebebasan improvisasi lini depan.',
    modifiers: { defenseRatingDelta: 3, attackRatingDelta: -2 },
  },
  {
    id: 'TR_CO_COM_INTENSE_DRILL',
    name: 'Metode Latihan Keras',
    role: 'COACH',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Meningkatkan kesiapan duel fisik tim namun memperbesar beban kelelahan mingguan.',
    modifiers: { midfieldControlDelta: 2, staminaDrainMultiplier: 1.12, injuryRiskMultiplier: 1.14 },
  },
  {
    id: 'TR_CO_COM_STUBBORN',
    name: 'Kaku Terhadap Perubahan',
    role: 'COACH',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Cenderung lambat merespons perubahan skema lawan di tengah pertandingan.',
    modifiers: { midfieldControlDelta: -1, weeklyBoardTrustDrift: -1 },
  },

  // --- PRESIDENT TRAITS ---
  {
    id: 'TR_PR_COM_COMMERCIAL_MIND',
    name: 'Jaringan Sponsor Luas',
    role: 'PRESIDENT',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Aktif mendatangkan mitra komersial baru untuk memperkuat pemasukan rutin klub.',
    evolvesToRareId: 'TR_PR_RAR_GLOBAL_TYCOON',
    modifiers: { weeklyCashFlowDeltaMillions: 0.22, weeklyBoardTrustDrift: 1 },
  },
  {
    id: 'TR_PR_RAR_GLOBAL_TYCOON',
    name: 'Visioner Komersial Global',
    role: 'PRESIDENT',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Mengangkat nilai merek klub dan menjaga arus kas operasional tetap tangguh.',
    modifiers: { weeklyCashFlowDeltaMillions: 0.42, weeklyBoardTrustDrift: 1 },
  },
  {
    id: 'TR_PR_COM_STRICT_BUDGET',
    name: 'Pengawas Anggaran Ketat',
    role: 'PRESIDENT',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Menekan pemborosan operasional namun menuntut disiplin tinggi pada struktur gaji.',
    modifiers: { weeklyCashFlowDeltaMillions: 0.14, weeklyBoardTrustDrift: -1 },
  },
  {
    id: 'TR_PR_COM_IMPATIENT',
    name: 'Tuntutan Instan Tinggi',
    role: 'PRESIDENT',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Cepat kehilangan kesabaran apabila peringkat klasemen melorot dari target awal.',
    modifiers: { weeklyBoardTrustDrift: -1 },
  },

  // --- SUPPORTER TRAITS ---
  {
    id: 'TR_SU_COM_LOYAL_CURVA',
    name: 'Curva Setia Tanpa Henti',
    role: 'SUPPORTERS',
    tier: 'COMMON',
    polarity: 'POSITIVE',
    description: 'Memberi dukungan vokal sepanjang 90 menit yang mengangkat energi laga kandang.',
    evolvesToRareId: 'TR_SU_RAR_FORTRESS_TWELFTH',
    modifiers: { homeAdvantageBonus: 0.03, weeklySupporterDrift: 1 },
  },
  {
    id: 'TR_SU_RAR_FORTRESS_TWELFTH',
    name: 'Benteng Pemain Kedua Belas',
    role: 'SUPPORTERS',
    tier: 'RARE',
    polarity: 'POSITIVE',
    description: 'Menciptakan atmosfer intimidatif bagi tim tamu dan mendongkrak penjualan tiket.',
    modifiers: { homeAdvantageBonus: 0.05, weeklyCashFlowDeltaMillions: 0.18, weeklySupporterDrift: 1 },
  },
  {
    id: 'TR_SU_COM_DEMANDING_PURISTS',
    name: 'Penuntut Sepak Bola Indah',
    role: 'SUPPORTERS',
    tier: 'COMMON',
    polarity: 'NEUTRAL',
    description: 'Sangat antusias saat tim menyerang atraktif namun cepat gelisah jika bermain pasif.',
    modifiers: { homeAdvantageBonus: 0.02, weeklySupporterDrift: -1 },
  },
  {
    id: 'TR_SU_COM_FICKLE_CROWD',
    name: 'Tribun Mudah Gelisah',
    role: 'SUPPORTERS',
    tier: 'COMMON',
    polarity: 'NEGATIVE',
    description: 'Tekanan dari tribun cepat meningkat ketika tim mengalami kebuntuan gol.',
    modifiers: { weeklySupporterDrift: -1, weeklyMoraleDrift: -1 },
  },
];

const TRAIT_MAP = new Map<string, TieredTraitDefinition>(
  TIERED_TRAIT_CATALOG.map((t) => [t.id, t])
);

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function getTraitDefinitionById(
  id: string
): TieredTraitDefinition | undefined {
  return TRAIT_MAP.get(id);
}

/**
 * Delegasi ke agregator berjenjang dengan Diminishing Returns (DAM-02)
 */
export function aggregateUnlimitedEntityTraits(params: {
  club: ClubEntity;
  startingEleven: DynastyPlayerEntity[];
}): Required<TieredTraitModifiers> {
  return aggregateTraitsWithDiminishingReturns(params);
}

function evaluateOrganicEntityTraitGrowth(params: {
  player: DynastyPlayerEntity;
  calendarWeek: number;
  earnedGrowthCredit: boolean;
}): {
  updatedTraits: DynamicTrait[];
  acquired?: { trait: TieredTraitDefinition; isEvolution: boolean };
} {
  const { player, calendarWeek, earnedGrowthCredit } = params;
  let currentTraits = enforcePlayerTraitCapAndExclusions(
    normalizeDynamicTraitArray(player.traits),
    true
  );
  const hasTraitId = (id: string) => currentTraits.some((t) => t.id === id);

  // EXP-04: Pemain pengganti menit akhir (< 25 menit) tidak memanen kredit evolusi trait
  if (!earnedGrowthCredit) {
    return { updatedTraits: currentTraits };
  }

  // Evaluasi periodik setiap 9 pekan (setara blok 8-10 laga)
  if (calendarWeek % 9 === 0) {
    // 1. Pemulihan trait negatif bila disiplin & kebugaran/forma membaik
    const yellowCards =
      player.yellowCardsSeason ?? player.yellowCardsAccumulated ?? 0;
    const avgRating = player.seasonStats?.averageRating ?? 6.5;

    if (yellowCards <= 1 && (hasTraitId('TR_PL_COM_HOTHEAD') || hasTraitId('PLT_41'))) {
      currentTraits = currentTraits.filter(
        (t) => t.id !== 'TR_PL_COM_HOTHEAD' && t.id !== 'PLT_41'
      );
    }
    if (
      avgRating >= 6.95 &&
      (hasTraitId('TR_PL_COM_STREAKY') || hasTraitId('PLT_44'))
    ) {
      currentTraits = currentTraits.filter(
        (t) => t.id !== 'TR_PL_COM_STREAKY' && t.id !== 'PLT_44'
      );
    }
    if (
      (player.injuryMatchesRemaining ?? 0) === 0 &&
      player.stamina >= 80 &&
      (hasTraitId('TR_PL_COM_GLASS') || hasTraitId('PLT_42'))
    ) {
      currentTraits = currentTraits.filter(
        (t) => t.id !== 'TR_PL_COM_GLASS' && t.id !== 'PLT_42'
      );
    }

    // 2. Konversi bertahap trait fisik -> mental/taktis untuk pemain usia >= 31 tahun
    if (player.age >= 31) {
      const physicalIdx = currentTraits.findIndex(
        (t) => Boolean(PHYSICAL_TO_MENTAL_CONVERSION_MAP[t.id])
      );
      if (physicalIdx >= 0) {
        const physTrait = currentTraits[physicalIdx];
        const conv = PHYSICAL_TO_MENTAL_CONVERSION_MAP[physTrait.id];
        const targetMaster = MASTER_TRAIT_BY_ID[conv.targetId];
        if (targetMaster && !hasTraitId(conv.targetId)) {
          const withoutPhysical = currentTraits.filter((t) => t.id !== physTrait.id);
          const filtered = withoutPhysical.filter(
            (t) => !arePlayerTraitsMutuallyExclusive(t.id, targetMaster.id)
          );
          const convertedDyn: DynamicTrait = {
            id: targetMaster.id,
            name: targetMaster.name,
            polarity: inferMasterTraitPolarity(targetMaster),
            description: targetMaster.description,
            acquiredReason: conv.reason,
          };
          const nextEnforced = enforcePlayerTraitCapAndExclusions(
            [...filtered, convertedDyn],
            true
          );
          return {
            updatedTraits: nextEnforced,
            acquired: {
              trait: {
                id: targetMaster.id,
                name: targetMaster.name,
                role: 'PLAYER',
                tier: 'RARE',
                polarity: inferMasterTraitPolarity(targetMaster),
                description: conv.reason,
                modifiers: {},
              },
              isEvolution: true,
            },
          };
        }
      }
    }

    // 3. Evolusi COMMON -> RARE
    for (let i = 0; i < currentTraits.length; i++) {
      const def = TRAIT_MAP.get(currentTraits[i].id);
      if (
        def &&
        def.tier === 'COMMON' &&
        def.evolvesToRareId &&
        player.overall >= 78 &&
        !hasTraitId(def.evolvesToRareId)
      ) {
        const rareDef = TRAIT_MAP.get(def.evolvesToRareId);
        if (rareDef) {
          currentTraits[i] = toDynamicTraitObject(rareDef);
          return {
            updatedTraits: enforcePlayerTraitCapAndExclusions(currentTraits, true),
            acquired: { trait: rareDef, isEvolution: true },
          };
        }
      }
    }

    // 4. Perolehan trait baru organik (dibatasi 2 Gameplay + 1 Mental & anti-kontradiksi)
    const tryAcquireTiered = (def: TieredTraitDefinition) => {
      const compat = currentTraits.filter(
        (t) => !arePlayerTraitsMutuallyExclusive(t.id, def.id)
      );
      const next = enforcePlayerTraitCapAndExclusions(
        [...compat, toDynamicTraitObject(def)],
        true
      );
      if (next.some((t) => t.id === def.id)) {
        return {
          updatedTraits: next,
          acquired: { trait: def, isEvolution: false },
        };
      }
      return null;
    };

    if (yellowCards >= 4 && !hasTraitId('TR_PL_COM_HOTHEAD')) {
      const res = tryAcquireTiered(TRAIT_MAP.get('TR_PL_COM_HOTHEAD')!);
      if (res) return res;
    }

    if (
      player.age >= 30 &&
      player.overall >= 79 &&
      !hasTraitId('TR_PL_COM_LEADER') &&
      !hasTraitId('TR_PL_RAR_CAPTAIN')
    ) {
      const res = tryAcquireTiered(TRAIT_MAP.get('TR_PL_COM_LEADER')!);
      if (res) return res;
    }

    if (
      player.age <= 22 &&
      player.overall >= 75 &&
      !hasTraitId('TR_PL_COM_ENGINE') &&
      !hasTraitId('TR_PL_RAR_METRONOME')
    ) {
      const res = tryAcquireTiered(TRAIT_MAP.get('TR_PL_COM_ENGINE')!);
      if (res) return res;
    }
  }

  return { updatedTraits: enforcePlayerTraitCapAndExclusions(currentTraits, true) };
}

/**
 * PERUBAHAN ORGANIK SELURUH VARIABEL GAME (DAM-01, DAM-02, EXP-02, EXP-04, LOG-06)
 */
export function advanceOrganicWeeklyVariables(params: {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number;
  isHomeMatchWeek: boolean;
  isAwayMatchWeek?: boolean;
  recentStarterIds: string[];
  minutesPlayedByPlayerId?: Record<string, number>;
  skipStaminaRecovery?: boolean;
}): OrganicWeeklyReport {
  const {
    userClub,
    leagueRank,
    calendarWeek,
    isHomeMatchWeek,
    isAwayMatchWeek = false,
    recentStarterIds,
    minutesPlayedByPlayerId,
    skipStaminaRecovery = false,
  } = params;

  const startingEleven = userClub.roster.slice(0, 11);
  const starterSet = new Set(recentStarterIds);
  const traitTotals = aggregateTraitsWithDiminishingReturns({
    club: userClub,
    startingEleven,
  });

  // DAM-01 & EXP-02: Neraca keuangan 52 pekan seimbang & pajak mencakup Skuad Utama + Tim Cadangan
  const financialLedger = calculate52WeekBalancedFinances({
    club: userClub,
    leagueRank,
    calendarWeek,
    isHomeMatchWeek,
    isAwayMatchWeek,
    traitWeeklyCashDelta: traitTotals.weeklyCashFlowDeltaMillions,
  });

  const newlyAcquiredTraits: OrganicWeeklyReport['newlyAcquiredTraits'] = [];

  const evolvePlayer = (
    p: DynastyPlayerEntity,
    isReserveSquad: boolean
  ): DynastyPlayerEntity => {
    // EXP-04: Cek syarat minimal 25 menit bermain bila catatan menit tersedia
    const earnedGrowthCredit = minutesPlayedByPlayerId
      ? isPlayerEligibleForWeeklyGrowthCredit({
          playerId: p.id,
          minutesPlayedByPlayerId,
          isReserveSquadMatchStarter: isReserveSquad,
        })
      : starterSet.has(p.id) || isReserveSquad;

    // LOG-06: Pemulihan stamina tunggal & rasional berdasarkan beban aktual + trait individu
    // Dilewati bila siklus pekan/laga (seasonEngine / kalender) sudah memulihkan stamina.
    let recoveredStamina = p.stamina;
    if (!skipStaminaRecovery) {
      const minsPlayed =
        typeof minutesPlayedByPlayerId?.[p.id] === 'number'
          ? minutesPlayedByPlayerId[p.id]
          : starterSet.has(p.id)
            ? 90
            : 0;
      const individualTraits = normalizeDynamicTraitArray(p.traits);
      let indivDrainMult = 1.0;
      for (const t of individualTraits) {
        const def = TRAIT_MAP.get(t.id);
        if (def?.modifiers?.staminaDrainMultiplier) {
          indivDrainMult *= def.modifiers.staminaDrainMultiplier;
        }
      }
      const individualRecoveryMult = clamp(1 / indivDrainMult, 0.85, 1.15);
      recoveredStamina = computeWeeklyStaminaRecovery({
        currentStamina: p.stamina,
        age: p.age,
        minutesPlayed: minsPlayed,
        isOutsideMatchday18: isReserveSquad,
        isInjured: (p.injuryMatchesRemaining ?? 0) > 0,
        individualRecoveryMult,
      });
    }

    let nextOvr = p.overall;
    const potentialCap = p.potential ?? Math.min(96, p.overall + 6);

    if (p.age <= 21 && earnedGrowthCredit && calendarWeek % 7 === 0) {
      const growthChance = 0.42 * traitTotals.youthGrowthMultiplier;
      const roll = ((calendarWeek * 17 + p.overall) % 100) / 100;
      if (roll < growthChance && nextOvr < potentialCap) {
        nextOvr += 1;
      }
    } else if (
      p.age >= 22 &&
      p.age <= 27 &&
      earnedGrowthCredit &&
      calendarWeek % 14 === 0
    ) {
      if (nextOvr < potentialCap && (calendarWeek + p.age) % 3 === 0) {
        nextOvr += 1;
      }
    } else if (p.age >= 33 && calendarWeek % 16 === 0) {
      if (nextOvr > 62) {
        nextOvr -= 1;
      }
    }

    const baseValByOvr = Math.pow(Math.max(1, nextOvr - 58), 1.65) * 0.14;
    const ageMultiplier =
      p.age <= 21 ? 1.28 : p.age <= 26 ? 1.15 : p.age <= 30 ? 0.92 : 0.55;
    const nextMarketValue = Math.max(
      0.25,
      round2(baseValByOvr * ageMultiplier)
    );

    const traitEvolution = evaluateOrganicEntityTraitGrowth({
      player: { ...p, overall: nextOvr },
      calendarWeek,
      earnedGrowthCredit,
    });

    if (traitEvolution.acquired) {
      newlyAcquiredTraits.push({
        holderName: p.name,
        trait: traitEvolution.acquired.trait,
        isEvolution: traitEvolution.acquired.isEvolution,
      });
    }

    return {
      ...p,
      overall: nextOvr,
      stamina: recoveredStamina,
      marketValue: nextMarketValue,
      traits: traitEvolution.updatedTraits,
    };
  };

  const rankPressureDelta = leagueRank <= 4 ? 1 : leagueRank >= 16 ? -1 : 0;

  // Sinkronisasi atomik finances.treasuryCash, cashBalance, boardConfidence, & atmosphere
  const syncedClub = syncClubCashAndBoardState({
    club: userClub,
    cashDeltaMillions: financialLedger.netWeeklyCashDelta,
    boardDelta: traitTotals.weeklyBoardTrustDrift + rankPressureDelta,
    moraleDelta: traitTotals.weeklyMoraleDrift,
    supporterDelta: traitTotals.weeklySupporterDrift + rankPressureDelta,
  });

  const updatedUserClub: ClubEntity = {
    ...syncedClub,
    presidentTraits: normalizeDynamicTraitArray(syncedClub.presidentTraits),
    coach: syncedClub.coach
      ? {
          ...syncedClub.coach,
          traits: normalizeDynamicTraitArray(syncedClub.coach.traits),
        }
      : syncedClub.coach,
    president: syncedClub.president
      ? {
          ...syncedClub.president,
          traits: normalizeDynamicTraitArray(syncedClub.president.traits),
        }
      : syncedClub.president,
    supporters: syncedClub.supporters
      ? {
          ...syncedClub.supporters,
          traits: normalizeDynamicTraitArray(syncedClub.supporters.traits),
        }
      : syncedClub.supporters,
    roster: syncedClub.roster.map((p) => evolvePlayer(p, false)),
    reserveAcademyRoster: (syncedClub.reserveAcademyRoster ?? []).map((p) =>
      evolvePlayer(p, true)
    ),
  };

  return {
    updatedUserClub,
    financialLedger,
    newlyAcquiredTraits,
  };
}

export function applyOrganicDriftToAiClubs(params: {
  aiClubs: ClubEntity[];
  calendarWeek: number;
  skipStaminaRecovery?: boolean;
}): ClubEntity[] {
  const { aiClubs, calendarWeek, skipStaminaRecovery = false } = params;

  return aiClubs.map((club, clubIdx) => {
    const updatedRoster = club.roster.map((p, pIdx) => {
      const recoveredStamina = skipStaminaRecovery
        ? p.stamina
        : computeWeeklyStaminaRecovery({
            currentStamina: p.stamina,
            age: p.age,
            minutesPlayed: pIdx < 11 ? 90 : 0,
            isOutsideMatchday18: pIdx >= 18,
            isInjured: (p.injuryMatchesRemaining ?? 0) > 0,
          });
      let nextOvr = p.overall;

      if (
        p.age <= 21 &&
        calendarWeek % 9 === 0 &&
        (clubIdx + pIdx + calendarWeek) % 4 === 0
      ) {
        nextOvr = Math.min(p.potential ?? 92, nextOvr + 1);
      } else if (
        p.age >= 33 &&
        calendarWeek % 18 === 0 &&
        (clubIdx + pIdx) % 3 === 0
      ) {
        nextOvr = Math.max(62, nextOvr - 1);
      }

      return {
        ...p,
        overall: nextOvr,
        stamina: recoveredStamina,
      };
    });

    return {
      ...club,
      roster: updatedRoster,
    };
  });
}
