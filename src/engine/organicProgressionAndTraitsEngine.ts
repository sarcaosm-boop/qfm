// ============================================================================
// TAHAP 2: UNLIMITED TIERED TRAITS (COMMON & RARE), FINANCIAL BALANCING,
//          & ORGANIC PROGRESSION FOR ALL GAME VARIABLES
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/organicProgressionAndTraitsEngine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { DynamicTrait } from './dynamicTraitsAndSalaryEngine';

export type TraitRarityTier = 'COMMON' | 'RARE';
export type TraitPolarity = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
export type TraitHolderRole = 'PLAYER' | 'COACH' | 'PRESIDENT' | 'SUPPORTERS';

export interface TieredTraitModifiers {
  attackRatingDelta?: number;
  midfieldControlDelta?: number;
  defenseRatingDelta?: number;
  setPieceDelta?: number;
  staminaDrainMultiplier?: number; // 1.0 = normal, < 1 hemat, > 1 boros
  injuryRiskMultiplier?: number; // 1.0 = normal
  cardRiskMultiplier?: number; // 1.0 = normal
  youthGrowthMultiplier?: number; // 1.0 = normal
  weeklyCashFlowDeltaMillions?: number; // -0.35 s/d +0.45
  weeklyMoraleDrift?: number; // -2 s/d +2
  weeklyBoardTrustDrift?: number; // -2 s/d +2
  weeklySupporterDrift?: number; // -2 s/d +2
  homeAdvantageBonus?: number; // -0.04 s/d +0.06
}

export interface TieredTraitDefinition {
  id: string;
  name: string;
  role: TraitHolderRole;
  tier: TraitRarityTier;
  polarity: TraitPolarity;
  description: string; // Deskripsi karakter sepak bola alami tanpa narasi konsekuensi
  evolvesToRareId?: string; // ID trait LANGKA hasil evolusi organik
  modifiers: TieredTraitModifiers;
}

export interface WeeklyFinancialLedger {
  matchdayGateIncome: number;
  broadcastAndCommercialIncome: number;
  weeklyWageExpense: number;
  facilityAndTravelExpense: number;
  luxuryTaxPenalty: number;
  netWeeklyCashDelta: number;
}

export interface OrganicWeeklyReport {
  updatedUserClub: ClubEntity;
  financialLedger: WeeklyFinancialLedger;
  newlyAcquiredTraits: Array<{
    holderName: string;
    trait: TieredTraitDefinition;
    isEvolution: boolean;
  }>;
}

// ============================================================================
// 1. KATALOG TRAIT BERJENJANG (BIASA & LANGKA) DENGAN POLARITAS SEIMBANG
//    (Tanpa batas jumlah trait yang dapat dimiliki satu individu/entitas)
// ============================================================================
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

  // --- COACH TRAITS (POSITIVE, NEUTRAL, NEGATIVE) ---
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
    modifiers: { youthGrowthMultiplier: 1.40, weeklyBoardTrustDrift: 1, weeklyMoraleDrift: 1 },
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

  // --- PRESIDENT TRAITS (POSITIVE, NEUTRAL, NEGATIVE) ---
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

  // --- SUPPORTER TRAITS (POSITIVE, NEUTRAL, NEGATIVE) ---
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

function extractTraitId(entry: string | DynamicTrait): string {
  return typeof entry === 'string' ? entry : entry.id;
}

function extractTraitIds(
  list?: ReadonlyArray<string | DynamicTrait>
): string[] {
  if (!Array.isArray(list)) return [];
  return list.map(extractTraitId);
}

function toDynamicTrait(
  def: TieredTraitDefinition,
  reason: string
): DynamicTrait {
  return {
    id: def.id,
    name: def.name,
    polarity: def.polarity,
    description: def.description,
    acquiredReason: reason,
  };
}

export function getTraitDefinitionById(
  id: string
): TieredTraitDefinition | undefined {
  return TRAIT_MAP.get(id);
}

/**
 * 1. AGREGASI SELURUH TRAIT TANPA BATAS JUMLAH PER INDIVIDU
 */
export function aggregateUnlimitedEntityTraits(params: {
  club: ClubEntity;
  startingEleven: DynastyPlayerEntity[];
}): Required<TieredTraitModifiers> {
  const { club, startingEleven } = params;

  const totals: Required<TieredTraitModifiers> = {
    attackRatingDelta: 0,
    midfieldControlDelta: 0,
    defenseRatingDelta: 0,
    setPieceDelta: 0,
    staminaDrainMultiplier: 1.0,
    injuryRiskMultiplier: 1.0,
    cardRiskMultiplier: 1.0,
    youthGrowthMultiplier: 1.0,
    weeklyCashFlowDeltaMillions: 0,
    weeklyMoraleDrift: 0,
    weeklyBoardTrustDrift: 0,
    weeklySupporterDrift: 0,
    homeAdvantageBonus: 0,
  };

  const allTraitIds: string[] = [
    ...extractTraitIds(club.coach?.traits),
    ...extractTraitIds(club.president?.traits ?? club.presidentTraits),
    ...extractTraitIds(club.supporters?.traits),
  ];

  for (const player of startingEleven) {
    allTraitIds.push(...extractTraitIds(player.traits));
  }

  for (const id of allTraitIds) {
    const def = TRAIT_MAP.get(id);
    if (!def) continue;
    const m = def.modifiers;

    totals.attackRatingDelta += m.attackRatingDelta ?? 0;
    totals.midfieldControlDelta += m.midfieldControlDelta ?? 0;
    totals.defenseRatingDelta += m.defenseRatingDelta ?? 0;
    totals.setPieceDelta += m.setPieceDelta ?? 0;
    totals.weeklyCashFlowDeltaMillions += m.weeklyCashFlowDeltaMillions ?? 0;
    totals.weeklyMoraleDrift += m.weeklyMoraleDrift ?? 0;
    totals.weeklyBoardTrustDrift += m.weeklyBoardTrustDrift ?? 0;
    totals.weeklySupporterDrift += m.weeklySupporterDrift ?? 0;
    totals.homeAdvantageBonus += m.homeAdvantageBonus ?? 0;

    if (m.staminaDrainMultiplier) {
      totals.staminaDrainMultiplier *= m.staminaDrainMultiplier;
    }
    if (m.injuryRiskMultiplier) {
      totals.injuryRiskMultiplier *= m.injuryRiskMultiplier;
    }
    if (m.cardRiskMultiplier) {
      totals.cardRiskMultiplier *= m.cardRiskMultiplier;
    }
    if (m.youthGrowthMultiplier) {
      totals.youthGrowthMultiplier *= m.youthGrowthMultiplier;
    }
  }

  // Batas aman fisik agar perkalian banyak trait tidak ekstrem
  totals.staminaDrainMultiplier = clamp(totals.staminaDrainMultiplier, 0.72, 1.45);
  totals.injuryRiskMultiplier = clamp(totals.injuryRiskMultiplier, 0.70, 1.85);
  totals.cardRiskMultiplier = clamp(totals.cardRiskMultiplier, 0.70, 1.85);
  totals.youthGrowthMultiplier = clamp(totals.youthGrowthMultiplier, 0.75, 1.65);
  totals.homeAdvantageBonus = clamp(totals.homeAdvantageBonus, -0.05, 0.12);

  return totals;
}

/**
 * 2. PERHITUNGAN NERACA KEUANGAN MINGGUAN YANG SEIMBANG (POIN 4)
 * Memasukkan pemasukan tiket/komersial sekaligus pengeluaran gaji, fasilitas, tandang, & pajak kemewahan.
 */
export function calculateBalancedWeeklyFinances(params: {
  club: ClubEntity;
  leagueRank: number;
  isHomeMatchWeek: boolean;
  traitWeeklyCashDelta: number;
}): WeeklyFinancialLedger {
  const { club, leagueRank, isHomeMatchWeek, traitWeeklyCashDelta } = params;

  const supporterMood = club.atmosphere?.supporterMood ?? 70;
  const activePayroll = club.roster.reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );
  const reservePayroll = (club.reserveAcademyRoster ?? []).reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );

  // 1. Pemasukan hari pertandingan (hanya saat pekan laga kandang)
  const rankFactor = clamp((21 - leagueRank) / 20, 0.35, 1.0);
  const attendanceFactor = clamp(supporterMood / 100, 0.40, 1.05);
  const matchdayGateIncome = isHomeMatchWeek
    ? round2(0.32 + 0.58 * rankFactor * attendanceFactor)
    : 0;

  // 2. Pemasukan hak siar & sponsor rutin
  const broadcastAndCommercialIncome = round2(
    0.45 + 0.35 * rankFactor + traitWeeklyCashDelta
  );

  // 3. Pengeluaran gaji mingguan Skuad Utama + Tim Cadangan
  const weeklyWageExpense = round2((activePayroll + reservePayroll) / 52);

  // 4. Biaya perawatan fasilitas, medis, & logistik tandang
  const facilityAndTravelExpense = round2(
    0.24 + (isHomeMatchWeek ? 0.04 : 0.11)
  );

  // 5. Pajak kemewahan mingguan jika gaji Skuad Utama melampaui €85,0 Juta
  const overCapAmount = Math.max(0, activePayroll - 85.0);
  const luxuryTaxPenalty = round2(overCapAmount * 0.035);

  const netWeeklyCashDelta = round2(
    matchdayGateIncome +
      broadcastAndCommercialIncome -
      weeklyWageExpense -
      facilityAndTravelExpense -
      luxuryTaxPenalty
  );

  return {
    matchdayGateIncome,
    broadcastAndCommercialIncome,
    weeklyWageExpense,
    facilityAndTravelExpense,
    luxuryTaxPenalty,
    netWeeklyCashDelta,
  };
}

/**
 * 3. EVOLUSI & PEROLEHAN TRAIT ORGANIK TANPA BATAS (POIN 6 & 12)
 * Pemain/pelatih dapat memperoleh trait BIASA baru atau berevolusi menjadi LANGKA secara organik.
 */
function evaluateOrganicEntityTraitGrowth(params: {
  player: DynastyPlayerEntity;
  calendarWeek: number;
  playedThisWeek: boolean;
}): {
  updatedTraits: DynamicTrait[];
  acquired?: { trait: TieredTraitDefinition; isEvolution: boolean };
} {
  const { player, calendarWeek, playedThisWeek } = params;
  const currentTraits: DynamicTrait[] = Array.isArray(player.traits)
    ? player.traits.map((t) =>
        typeof t === 'string'
          ? toDynamicTrait(
              TRAIT_MAP.get(t) ?? {
                id: t,
                name: t,
                role: 'PLAYER',
                tier: 'COMMON',
                polarity: 'NEUTRAL',
                description: '',
                modifiers: {},
              },
              'Karakter bawaan'
            )
          : t
      )
    : [];
  const currentIds = new Set(currentTraits.map((t) => t.id));

  // Cek evolusi dari COMMON -> RARE setiap kelipatan 8 pekan bagi pemain yang aktif bertanding
  if (playedThisWeek && calendarWeek % 8 === 0) {
    for (let i = 0; i < currentTraits.length; i++) {
      const def = TRAIT_MAP.get(currentTraits[i].id);
      if (
        def &&
        def.tier === 'COMMON' &&
        def.evolvesToRareId &&
        player.overall >= 78 &&
        !currentIds.has(def.evolvesToRareId)
      ) {
        const rareDef = TRAIT_MAP.get(def.evolvesToRareId);
        if (rareDef) {
          currentTraits[i] = toDynamicTrait(
            rareDef,
            `Berkembang dari ${def.name}`
          );
          return {
            updatedTraits: currentTraits,
            acquired: { trait: rareDef, isEvolution: true },
          };
        }
      }
    }
  }

  // Cek perolehan trait baru organik (tanpa batas jumlah slot!) setiap kelipatan 10 pekan
  if (playedThisWeek && calendarWeek % 10 === 0) {
    const yellowCards =
      player.yellowCardsSeason ?? player.yellowCardsAccumulated ?? 0;
    if (yellowCards >= 4 && !currentIds.has('TR_PL_COM_HOTHEAD')) {
      const def = TRAIT_MAP.get('TR_PL_COM_HOTHEAD')!;
      currentTraits.push(toDynamicTrait(def, 'Akumulasi disiplin laga'));
      return {
        updatedTraits: currentTraits,
        acquired: { trait: def, isEvolution: false },
      };
    }

    if (
      player.age >= 30 &&
      player.overall >= 79 &&
      !currentIds.has('TR_PL_COM_LEADER') &&
      !currentIds.has('TR_PL_RAR_CAPTAIN')
    ) {
      const def = TRAIT_MAP.get('TR_PL_COM_LEADER')!;
      currentTraits.push(toDynamicTrait(def, 'Kepemimpinan veteran'));
      return {
        updatedTraits: currentTraits,
        acquired: { trait: def, isEvolution: false },
      };
    }

    if (
      player.age <= 22 &&
      player.overall >= 75 &&
      !currentIds.has('TR_PL_COM_ENGINE') &&
      !currentIds.has('TR_PL_RAR_METRONOME')
    ) {
      const def = TRAIT_MAP.get('TR_PL_COM_ENGINE')!;
      currentTraits.push(toDynamicTrait(def, 'Perkembangan pemain muda'));
      return {
        updatedTraits: currentTraits,
        acquired: { trait: def, isEvolution: false },
      };
    }
  }

  return { updatedTraits: currentTraits };
}

/**
 * 4. PERUBAHAN ORGANIK SELURUH VARIABEL GAME SETIAP PEKAN (POIN 12)
 */
export function advanceOrganicWeeklyVariables(params: {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number; // 1 - 52
  isHomeMatchWeek: boolean;
  recentStarterIds: string[];
}): OrganicWeeklyReport {
  const {
    userClub,
    leagueRank,
    calendarWeek,
    isHomeMatchWeek,
    recentStarterIds,
  } = params;

  const startingEleven = userClub.roster.slice(0, 11);
  const starterSet = new Set(recentStarterIds);
  const traitTotals = aggregateUnlimitedEntityTraits({
    club: userClub,
    startingEleven,
  });

  // A. Hitung Neraca Keuangan Mingguan
  const financialLedger = calculateBalancedWeeklyFinances({
    club: userClub,
    leagueRank,
    isHomeMatchWeek,
    traitWeeklyCashDelta: traitTotals.weeklyCashFlowDeltaMillions,
  });

  const newlyAcquiredTraits: OrganicWeeklyReport['newlyAcquiredTraits'] = [];

  // B. Pembaruan Organik Pemain (Kurva Usia, Stamina, Nilai Pasar, & Trait Tanpa Batas)
  const evolvePlayer = (
    p: DynastyPlayerEntity,
    isReserveSquad: boolean
  ): DynastyPlayerEntity => {
    const playedThisWeek = starterSet.has(p.id) || isReserveSquad;

    // 1. Pemulihan stamina organik berbasis usia & trait
    const ageRecoveryBonus = p.age <= 23 ? 16 : p.age <= 29 ? 14 : 11;
    const drainFactor = 1 / traitTotals.staminaDrainMultiplier;
    const recoveredStamina = clamp(
      Math.round(p.stamina + ageRecoveryBonus * drainFactor),
      25,
      100
    );

    // 2. Perubahan kemampuan (OVR) organik berbasis kurva usia & jam terbang
    let nextOvr = p.overall;
    const potentialCap = p.potential ?? Math.min(96, p.overall + 6);

    if (p.age <= 21 && playedThisWeek && calendarWeek % 7 === 0) {
      const growthChance = 0.42 * traitTotals.youthGrowthMultiplier;
      const roll = ((calendarWeek * 17 + p.overall) % 100) / 100;
      if (roll < growthChance && nextOvr < potentialCap) {
        nextOvr += 1;
      }
    } else if (
      p.age >= 22 &&
      p.age <= 27 &&
      playedThisWeek &&
      calendarWeek % 14 === 0
    ) {
      if (nextOvr < potentialCap && (calendarWeek + p.age) % 3 === 0) {
        nextOvr += 1;
      }
    } else if (p.age >= 33 && calendarWeek % 16 === 0) {
      // Penurunan fisik bertahap pada usia veteran
      if (nextOvr > 62) {
        nextOvr -= 1;
      }
    }

    // 3. Rekalibrasi nilai pasar organik
    const baseValByOvr = Math.pow(Math.max(1, nextOvr - 58), 1.65) * 0.14;
    const ageMultiplier =
      p.age <= 21 ? 1.28 : p.age <= 26 ? 1.15 : p.age <= 30 ? 0.92 : 0.55;
    const nextMarketValue = Math.max(
      0.25,
      round2(baseValByOvr * ageMultiplier)
    );

    // 4. Evolusi / Penambahan Trait Tanpa Batas
    const traitEvolution = evaluateOrganicEntityTraitGrowth({
      player: { ...p, overall: nextOvr },
      calendarWeek,
      playedThisWeek,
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

  // C. Pergeseran Organik Suasana Klub (Moral, Direksi, Suporter)
  const rankPressureDelta =
    leagueRank <= 4 ? 1 : leagueRank >= 16 ? -1 : 0;

  const nextMorale = clamp(
    Math.round(
      (userClub.atmosphere?.squadMorale ?? 70) + traitTotals.weeklyMoraleDrift
    ),
    15,
    100
  );
  const currentBoardTrust =
    userClub.atmosphere?.boardTrust ??
    userClub.atmosphere?.boardConfidence ??
    70;
  const nextBoardTrust = clamp(
    Math.round(
      currentBoardTrust + traitTotals.weeklyBoardTrustDrift + rankPressureDelta
    ),
    10,
    100
  );
  const nextSupporterMood = clamp(
    Math.round(
      (userClub.atmosphere?.supporterMood ?? 70) +
        traitTotals.weeklySupporterDrift +
        rankPressureDelta
    ),
    10,
    100
  );

  const currentCash =
    userClub.cashBalance ?? userClub.finances?.treasuryCash ?? 10;
  const nextCash = round2(
    Math.max(0, currentCash + financialLedger.netWeeklyCashDelta)
  );

  const updatedUserClub: ClubEntity = {
    ...userClub,
    cashBalance: nextCash,
    finances: userClub.finances
      ? {
          ...userClub.finances,
          treasuryCash: nextCash,
        }
      : userClub.finances,
    atmosphere: {
      ...userClub.atmosphere,
      squadMorale: nextMorale,
      boardConfidence: nextBoardTrust,
      boardTrust: nextBoardTrust,
      supporterMood: nextSupporterMood,
    },
    roster: userClub.roster.map((p) => evolvePlayer(p, false)),
    reserveAcademyRoster: (userClub.reserveAcademyRoster ?? []).map((p) =>
      evolvePlayer(p, true)
    ),
  };

  return {
    updatedUserClub,
    financialLedger,
    newlyAcquiredTraits,
  };
}

/**
 * 5. PERUBAHAN ORGANIK BAGI 19 KLUB RIVAL DI LIGA AGAR KLASEMEN & SKUAD AI DINAMIS
 */
export function applyOrganicDriftToAiClubs(params: {
  aiClubs: ClubEntity[];
  calendarWeek: number;
}): ClubEntity[] {
  const { aiClubs, calendarWeek } = params;

  return aiClubs.map((club, clubIdx) => {
    const updatedRoster = club.roster.map((p, pIdx) => {
      const recoveredStamina = clamp(p.stamina + 13, 45, 100);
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
