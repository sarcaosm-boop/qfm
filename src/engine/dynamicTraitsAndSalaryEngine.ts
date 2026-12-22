// ============================================================================
// RATIONALIZED SALARY CAP & UNBOUNDED DYNAMIC TRAITS ENGINE
// (PRESIDENT, COACH, AND PLAYER TRAITS + EMERGENCE / LOSS EVOLUTION)
// File: src/engine/dynamicTraitsAndSalaryEngine.ts
// ============================================================================

import {
  ClubEntity,
  CoachEntity,
  DynastyPlayerEntity,
} from '../types/dynasty';
import {
  MASTER_TRAIT_BY_ID,
  inferMasterTraitPolarity,
  pickCatalogCoachTraitId,
  pickCatalogPlayerTraitId,
} from '../data/masterTraits100Catalog';

export type TraitPolarity = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

export interface DynamicTrait {
  id: string;
  name: string;
  polarity: TraitPolarity;
  description: string;
  acquiredSeason?: number;
  acquiredReason?: string;
}

/**
 * 1. KONSTANTA RASIONALISASI GAJI & BATAS GAJI LIGA (SEPAK BOLA REALISTIS)
 */
export const RATIONALIZED_CAP_RULES = {
  SALARY_FLOOR: 45.0, // €45,0 Juta / tahun
  SOFT_SALARY_CAP: 85.0, // €85,0 Juta / tahun (ideal untuk 20 pemain)
  LUXURY_TAX_THRESHOLD: 100.0, // €100,0 Juta / tahun
  FIRST_APRON: 112.0, // €112,0 Juta / tahun
  SECOND_APRON: 125.0, // €125,0 Juta / tahun
  LEAGUE_MINIMUM_SALARY: 0.65, // €0,65 Juta / tahun (~€12,5rb/pekan)
  ACADEMY_TWO_WAY_SALARY: 0.35, // €0,35 Juta / tahun (di luar batas gaji utama)
  MLE_EXCEPTION: 7.5, // €7,5 Juta / tahun
  MAX_MARQUEE_PLAYERS: 2, // Maksimal 2 pemain bergaji > €9,5M per klub
  ROSTER_MIN: 18,
  ROSTER_MAX: 25,
} as const;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Menghitung gaji tahunan wajar (€ Juta) berdasarkan OVR, usia, & trait pemain
 */
export function computeRationalizedPlayerSalary(params: {
  overall: number;
  age: number;
  traits?: DynamicTrait[];
}): { annualSalary: number; weeklySalaryThousands: number } {
  const { overall, age, traits = [] } = params;
  let base = RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY;

  if (overall >= 86) {
    base = 9.5 + (overall - 86) * 0.85; // €9.50M - €17.15M
  } else if (overall >= 80) {
    base = 5.0 + (overall - 80) * 0.75; // €5.00M - €8.75M
  } else if (overall >= 75) {
    base = 2.6 + (overall - 75) * 0.48; // €2.60M - €4.52M
  } else if (overall >= 70) {
    base = 1.2 + (overall - 70) * 0.30; // €1.20M - €2.40M
  } else {
    base = 0.65 + Math.max(0, overall - 60) * 0.05; // €0.65M - €1.10M
  }

  // Penyesuaian usia (puncak nilai di usia 24-29, diskon veteran 32+)
  if (age >= 33) base *= 0.72;
  else if (age >= 31) base *= 0.85;
  else if (age <= 20) base *= 0.78;

  // Pengaruh trait pemain terhadap tuntutan gaji
  const traitIds = new Set(traits.map((t) => t.id));
  if (traitIds.has('MERCENARY')) base *= 1.22;
  if (traitIds.has('BIG_GAME_PLAYER')) base *= 1.10;
  if (traitIds.has('CLUB_LOYALIST')) base *= 0.90;
  if (traitIds.has('MODEL_PRO')) base *= 0.95;
  for (const t of traits) {
    const cat = MASTER_TRAIT_BY_ID[t.id];
    if (cat?.modifiers.salaryDemandMultiplier) {
      base *= cat.modifiers.salaryDemandMultiplier;
    }
  }

  const annualSalary = round2(
    Math.max(RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY, base)
  );
  const weeklySalaryThousands = Math.round((annualSalary * 1000) / 52);

  return { annualSalary, weeklySalaryThousands };
}

/**
 * 2. KATALOG TRAIT PRESIDEN KLUB, PELATIH, & PEMAIN
 */
export const PRESIDENT_TRAIT_CATALOG: Record<string, DynamicTrait> = {
  TROPHY_HUNTER: {
    id: 'TROPHY_HUNTER',
    name: 'Pemburu Gelar Ambisius',
    polarity: 'POSITIVE',
    description:
      'Mendukung perekrutan pemain bintang (OVR 84+), tetapi menuntut hasil papan atas dan menolak penjualan pemain kunci.',
  },
  FISCAL_HAWK: {
    id: 'FISCAL_HAWK',
    name: 'Akuntan Ketat',
    polarity: 'NEUTRAL',
    description:
      'Mengapresiasi efisiensi anggaran, namun menolak transaksi yang menembus zona pajak gaji (€100M) atau kontrak panjang pemain 30+.',
  },
  YOUTH_PATRON: {
    id: 'YOUTH_PATRON',
    name: 'Pembina Akademi',
    polarity: 'POSITIVE',
    description:
      'Menyetujui promosi pemain muda U-21 dan memberi bonus kepercayaan direksi saat bakat akademi bermain, namun menolak veteran mahal.',
  },
  CLUB_TRADITIONALIST: {
    id: 'CLUB_TRADITIONALIST',
    name: 'Penjaga Tradisi Klub',
    polarity: 'NEUTRAL',
    description:
      'Mendukung penuh pelatih yang menerapkan filosofi DNA asli klub dan sabar terhadap proses jangka panjang.',
  },
  IMPATIENT_OWNER: {
    id: 'IMPATIENT_OWNER',
    name: 'Kurang Sabar',
    polarity: 'NEGATIVE',
    description:
      'Kepercayaan direksi turun lebih cepat saat tim gagal menang dalam beberapa pekan beruntun.',
  },
};

export const COACH_TRAIT_CATALOG: Record<string, DynamicTrait> = {
  BIG_MATCH_TACTICIAN: {
    id: 'BIG_MATCH_TACTICIAN',
    name: 'Ahli Taktik Laga Besar',
    polarity: 'POSITIVE',
    description:
      'Meningkatkan efektivitas taktik (+4,5%) melawan klub papan atas dan laga derbi; mendapat sorotan tajam media jika kalah dari tim bawah.',
  },
  DRESSING_ROOM_MOTIVATOR: {
    id: 'DRESSING_ROOM_MOTIVATOR',
    name: 'Motivator Ruang Ganti',
    polarity: 'POSITIVE',
    description:
      'Meningkatkan daya juang 15 menit terakhir (+4%) dan meredam tekanan konferensi pers saat tim kalah.',
  },
  TEMPERAMENTAL: {
    id: 'TEMPERAMENTAL',
    name: 'Temperamental',
    polarity: 'NEGATIVE',
    description:
      'Meningkatkan agresivitas pressing (+3%), namun menaikkan risiko kartu skuad (+22%) dan memicu kontroversi di media.',
  },
  YOUTH_DEVELOPER: {
    id: 'YOUTH_DEVELOPER',
    name: 'Pengorbit Bakat Muda',
    polarity: 'POSITIVE',
    description:
      'Mempercepat perkembangan kemampuan pemain U-21 (+30%) dan mendapat pujian media saat menurunkan pemain muda.',
  },
  DEFENSIVE_PRAGMATIST: {
    id: 'DEFENSIVE_PRAGMATIST',
    name: 'Pragmatis Defensif',
    polarity: 'NEUTRAL',
    description:
      'Memperkokoh pertahanan (+5%) saat unggul skor, namun mudah dikritik media jika bermain terlalu pasif di kandang.',
  },
  HIGH_INTENSITY_TRAINER: {
    id: 'HIGH_INTENSITY_TRAINER',
    name: 'Latihan Intensitas Tinggi',
    polarity: 'NEUTRAL',
    description:
      'Meningkatkan ketajaman umpan dan fisik awal laga (+3%), tetapi mempercepat penurunan stamina di babak kedua (+12%).',
  },
};

export const PLAYER_TRAIT_CATALOG: Record<string, DynamicTrait> = {
  CLINICAL_FINISHER: {
    id: 'CLINICAL_FINISHER',
    name: 'Penyelesai Dingin',
    polarity: 'POSITIVE',
    description: 'Meningkatkan ketajaman konversi peluang tembakan (+8%) di depan gawang.',
  },
  BIG_GAME_PLAYER: {
    id: 'BIG_GAME_PLAYER',
    name: 'Pemain Laga Besar',
    polarity: 'POSITIVE',
    description:
      'Tampil lebih gemilang (+0,4 rating & +5% efektivitas) pada laga derbi maupun duel melawan tim 4 besar.',
  },
  ENGINE_STAMINA: {
    id: 'ENGINE_STAMINA',
    name: 'Mesin Lari',
    polarity: 'POSITIVE',
    description: 'Menghemat konsumsi stamina sepanjang 90 menit (-18%).',
  },
  NATURAL_LEADER: {
    id: 'NATURAL_LEADER',
    name: 'Kapten Alami',
    polarity: 'POSITIVE',
    description:
      'Menjaga ketenangan tim saat tertinggal gol dan menstabilkan moral ruang ganti (+2 poin).',
  },
  MODEL_PRO: {
    id: 'MODEL_PRO',
    name: 'Profesional Teladan',
    polarity: 'POSITIVE',
    description:
      'Mempercepat perkembangan latihan (+20%) dan lebih kooperatif saat perpanjangan kontrak.',
  },
  CLUB_LOYALIST: {
    id: 'CLUB_LOYALIST',
    name: 'Loyal pada Klub',
    polarity: 'POSITIVE',
    description:
      'Memberikan bonus kesediaan bertahan (+12 poin) dan bersedia menerima gaji 10% lebih ringan.',
  },
  SENIOR_MENTOR: {
    id: 'SENIOR_MENTOR',
    name: 'Mentor Senior',
    polarity: 'POSITIVE',
    description:
      'Mempercepat perkembangan pemain U-21 di posisi yang sama (+15%) selama berada dalam satu skuad.',
  },
  INCONSISTENT: {
    id: 'INCONSISTENT',
    name: 'Inkonsisten',
    polarity: 'NEUTRAL',
    description:
      'Performa pertandingan berfluktuasi lebih lebar dari rata-rata kemampuannya (-6% hingga +6%).',
  },
  INJURY_PRONE: {
    id: 'INJURY_PRONE',
    name: 'Rentan Cedera',
    polarity: 'NEGATIVE',
    description:
      'Risiko cedera meningkat 2,2x lipat jika dipaksa bertanding saat kebugaran di bawah 68%.',
  },
  HOT_HEADED: {
    id: 'HOT_HEADED',
    name: 'Emosional',
    polarity: 'NEGATIVE',
    description:
      'Mudah terpancing provokasi lawan sehingga peluang kartu kuning/merah naik +35%.',
  },
  MERCENARY: {
    id: 'MERCENARY',
    name: 'Mata Duitan',
    polarity: 'NEGATIVE',
    description:
      'Menuntut kenaikan gaji +22% di atas nilai pasar wajar setiap kali negosiasi kontrak.',
  },
  HIGH_EGO: {
    id: 'HIGH_EGO',
    name: 'Ego Tinggi',
    polarity: 'NEGATIVE',
    description:
      'Menurunkan moral skuad (-3 poin) apabila dicadangkan selama 3 pekan berturut-turut.',
  },
};

function stableSeedHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Menurunkan sifat awal Presiden Klub secara deterministik & realistis sesuai profil klub
 */
export function deriveInitialPresidentTraits(params: {
  clubId: string;
  presidentName: string;
  marketTier?: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  fanaticism?: number;
}): DynamicTrait[] {
  const { clubId, presidentName, marketTier = 'MID_TABLE', fanaticism = 72 } = params;
  const h = stableSeedHash(`${clubId}:${presidentName}`);
  const picked: DynamicTrait[] = [];
  const pushUnique = (id: string, reason: string) => {
    const base = PRESIDENT_TRAIT_CATALOG[id];
    if (!base || picked.some((t) => t.id === id)) return;
    picked.push({ ...base, acquiredSeason: 1, acquiredReason: reason });
  };

  if (marketTier === 'ELITE') {
    pushUnique('TROPHY_HUNTER', 'Standar ambisi juara klub papan atas.');
    if (h % 3 === 0 || fanaticism >= 88) {
      pushUnique('IMPATIENT_OWNER', 'Tekanan tinggi mengejar trofi setiap musim.');
    } else {
      pushUnique('CLUB_TRADITIONALIST', 'Menjaga warisan gaya main dan sejarah klub.');
    }
  } else if (marketTier === 'CONTENDER') {
    if (h % 2 === 0) {
      pushUnique('TROPHY_HUNTER', 'Bertekad menembus jajaran juara liga.');
      pushUnique('CLUB_TRADITIONALIST', 'Menuntut keselarasan dengan DNA klub.');
    } else {
      pushUnique('YOUTH_PATRON', 'Menyeimbangkan prestasi dengan orbitan akademi.');
      pushUnique('FISCAL_HAWK', 'Menjaga pertumbuhan skuad tetap sehat secara finansial.');
    }
  } else if (marketTier === 'MID_TABLE') {
    if (h % 3 === 0) {
      pushUnique('FISCAL_HAWK', 'Disiplin menjaga arus kas dan struktur gaji klub.');
    } else if (h % 3 === 1) {
      pushUnique('CLUB_TRADITIONALIST', 'Mengutamakan kestabilan identitas klub.');
    } else {
      pushUnique('YOUTH_PATRON', 'Mengandalkan pembinaan talenta muda U-21.');
    }
    if (h % 5 === 0) {
      pushUnique('IMPATIENT_OWNER', 'Mendesak lonjakan peringkat ke zona Eropa.');
    }
  } else {
    pushUnique('YOUTH_PATRON', 'Fondasi klub bertumpu pada perkembangan talenta muda.');
    if (h % 2 === 0) {
      pushUnique('FISCAL_HAWK', 'Wajib menjaga efisiensi biaya di bawah batas aman.');
    }
  }

  return picked;
}

/**
 * Menurunkan sifat awal Pelatih secara deterministik sesuai profil taktik & rating
 */
export function deriveInitialCoachTraits(params: {
  coachId: string;
  name: string;
  tacticalRating?: number;
  playerDevelopment?: number;
  preferredTactic?: string;
  preferredPhilosophy?: string;
  aggressionRating?: number;
}): DynamicTrait[] {
  const {
    coachId,
    name,
    tacticalRating = 78,
    playerDevelopment = 76,
    preferredTactic = '',
    preferredPhilosophy = '',
    aggressionRating = 55,
  } = params;
  const h = stableSeedHash(`${coachId}:${name}`);
  const tacticLower = `${preferredTactic} ${preferredPhilosophy}`.toLowerCase();
  const picked: DynamicTrait[] = [];
  const pushUnique = (id: string, reason: string) => {
    const base = COACH_TRAIT_CATALOG[id];
    if (!base || picked.some((t) => t.id === id)) return;
    picked.push({ ...base, acquiredSeason: 1, acquiredReason: reason });
  };

  if (tacticalRating >= 84 || h % 4 === 0) {
    pushUnique('BIG_MATCH_TACTICIAN', 'Rekam jejak kuat menyiapkan strategi partai besar.');
  }
  if (playerDevelopment >= 82 || h % 5 === 1) {
    pushUnique('YOUTH_DEVELOPER', 'Terkenal piawai mengorbitkan bakat muda U-21.');
  }
  if (
    tacticLower.includes('park') ||
    tacticLower.includes('counter') ||
    tacticLower.includes('catenaccio') ||
    tacticLower.includes('defens')
  ) {
    pushUnique('DEFENSIVE_PRAGMATIST', 'Mengutamakan organisasi blok pertahanan rapat.');
  } else if (
    tacticLower.includes('gegen') ||
    tacticLower.includes('high') ||
    tacticLower.includes('press') ||
    tacticLower.includes('total')
  ) {
    pushUnique('HIGH_INTENSITY_TRAINER', 'Menuntut intensitas pressing dan fisik tinggi.');
  }
  if (aggressionRating >= 74 || h % 7 === 0) {
    pushUnique('TEMPERAMENTAL', 'Ekspresif dan berapi-api di pinggir lapangan.');
  } else if (picked.length === 0 || h % 3 === 1) {
    pushUnique('DRESSING_ROOM_MOTIVATOR', 'Dekat dengan pemain dan mampu menjaga api semangat tim.');
  }

  const catalogCoachId = pickCatalogCoachTraitId({
    coachId,
    name,
    preferredTactic,
    preferredPhilosophy,
  });
  const catalogCoachDef = MASTER_TRAIT_BY_ID[catalogCoachId];
  if (
    catalogCoachDef &&
    !picked.some((t) => t.id === catalogCoachDef.id || t.name === catalogCoachDef.name)
  ) {
    picked.unshift({
      id: catalogCoachDef.id,
      name: catalogCoachDef.name,
      polarity: inferMasterTraitPolarity(catalogCoachDef),
      description: `${catalogCoachDef.description} ${catalogCoachDef.logicalConsequence}`,
      acquiredSeason: 1,
      acquiredReason: catalogCoachDef.canBeAcquiredTrigger,
    });
  }

  return picked.slice(0, 2);
}

/**
 * Menurunkan sifat awal Pemain secara deterministik sesuai usia, posisi, OVR, dan atribut
 */
export function deriveInitialPlayerTraits(params: {
  id: string;
  name: string;
  age: number;
  overall: number;
  primaryPosition: string;
  shooting?: number;
  physical?: number;
  aggression?: number;
  yearsWithClub?: number;
  potential?: number;
}): DynamicTrait[] {
  const {
    id,
    name,
    age,
    overall,
    primaryPosition,
    shooting = 65,
    physical = 70,
    aggression = 60,
    yearsWithClub = 2,
    potential = overall + 3,
  } = params;

  const h = stableSeedHash(`${id}:${name}`);
  const pos = primaryPosition.toUpperCase();
  const picked: DynamicTrait[] = [];
  const pushUnique = (traitId: string, reason: string) => {
    const base = PLAYER_TRAIT_CATALOG[traitId];
    if (!base || picked.some((t) => t.id === traitId)) return;
    picked.push({ ...base, acquiredSeason: 1, acquiredReason: reason });
  };

  if ((pos === 'ST' || pos === 'CF' || pos === 'LW' || pos === 'RW' || pos === 'CAM') && shooting >= 80) {
    pushUnique('CLINICAL_FINISHER', 'Akurasi penyelesaian akhir di atas rata-rata liga.');
  }
  if (overall >= 85 && h % 2 === 0) {
    pushUnique('BIG_GAME_PLAYER', 'Terbiasa tampil menentukan dalam laga bertekanan tinggi.');
  }
  if (physical >= 82 && age <= 30 && h % 3 === 0) {
    pushUnique('ENGINE_STAMINA', 'Daya jelajah dan ketahanan fisik luar biasa.');
  }
  if (age >= 28 && overall >= 80 && h % 4 === 1) {
    pushUnique('NATURAL_LEADER', 'Sosok panutan dan vokal mengarahkan rekan setim.');
  }
  if (yearsWithClub >= 4 || (age >= 29 && h % 6 === 2)) {
    pushUnique('CLUB_LOYALIST', 'Memiliki ikatan emosional kuat bersama klub.');
  }
  if (age >= 30 && overall >= 76 && h % 3 === 2) {
    pushUnique('SENIOR_MENTOR', 'Berpengalaman membimbing pemain muda di posisinya.');
  }
  if (age <= 22 && potential - overall >= 7 && h % 3 === 0) {
    pushUnique('MODEL_PRO', 'Disiplin berlatih untuk memaksimalkan potensi karier.');
  }
  if (aggression >= 83 || (aggression >= 76 && h % 4 === 0)) {
    pushUnique('HOT_HEADED', 'Gaya bermain keras yang sering memancing gesekan di lapangan.');
  }
  if (overall >= 83 && yearsWithClub <= 2 && h % 7 === 0) {
    pushUnique('MERCENARY', 'Sangat selektif menuntut paket gaji tertinggi di negosiasi.');
  }
  if (age >= 29 && physical <= 65 && h % 5 === 0) {
    pushUnique('INJURY_PRONE', 'Riwayat kelelahan otot saat jadwal padat.');
  }
  if (overall >= 82 && age <= 27 && h % 11 === 0) {
    pushUnique('HIGH_EGO', 'Berharap selalu menjadi pilihan utama di starting XI.');
  }
  if (picked.length === 0 && h % 5 === 0) {
    pushUnique('INCONSISTENT', 'Performanya kadang meledak atau sedikit turun antarpekan.');
  }

  const catalogPlayerId = pickCatalogPlayerTraitId({
    id,
    name,
    primaryPosition: pos,
    overall,
    age,
  });
  const catalogPlayerDef = MASTER_TRAIT_BY_ID[catalogPlayerId];
  if (
    catalogPlayerDef &&
    !picked.some((t) => t.id === catalogPlayerDef.id || t.name === catalogPlayerDef.name)
  ) {
    picked.push({
      id: catalogPlayerDef.id,
      name: catalogPlayerDef.name,
      polarity: inferMasterTraitPolarity(catalogPlayerDef),
      description: `${catalogPlayerDef.description} ${catalogPlayerDef.logicalConsequence}`,
      acquiredSeason: 1,
      acquiredReason: catalogPlayerDef.canBeAcquiredTrigger,
    });
  }

  return picked.slice(0, 2);
}

/**
 * 3. EVALUASI PERSETUJUAN / PENOLAKAN PRESIDEN KLUB TERHADAP KEPUTUSAN MANAJER
 */
export function evaluatePresidentDecisionApproval(params: {
  presidentName: string;
  presidentTraits: DynamicTrait[];
  actionType:
    | 'SIGN_STAR_PLAYER'
    | 'SIGN_VETERAN_EXPENSIVE'
    | 'SELL_KEY_PLAYER'
    | 'PROMOTE_ACADEMY_U21'
    | 'EXCEED_LUXURY_TAX';
  playerAge?: number;
  playerOverall?: number;
  projectedPayrollAfter?: number;
}): {
  approved: boolean;
  boardConfidenceDelta: number;
  presidentMessage: string;
} {
  const {
    presidentName,
    presidentTraits,
    actionType,
    playerAge = 25,
    playerOverall = 78,
    projectedPayrollAfter = 80,
  } = params;

  const traitIds = new Set(presidentTraits.map((t) => t.id));

  if (
    actionType === 'EXCEED_LUXURY_TAX' ||
    projectedPayrollAfter > RATIONALIZED_CAP_RULES.LUXURY_TAX_THRESHOLD
  ) {
    if (traitIds.has('FISCAL_HAWK')) {
      return {
        approved: false,
        boardConfidenceDelta: -3,
        presidentMessage: `Presiden ${presidentName} (Akuntan Ketat) menolak transaksi ini karena total gaji melewati ambang pajak kemewahan €100,0 Juta.`,
      };
    }
    if (traitIds.has('TROPHY_HUNTER')) {
      return {
        approved: true,
        boardConfidenceDelta: 2,
        presidentMessage: `Presiden ${presidentName} (Pemburu Gelar Ambisius) menyetujui pengeluaran ekstra demi mengejar trofi musim ini.`,
      };
    }
  }

  if (actionType === 'SIGN_STAR_PLAYER' && playerOverall >= 84) {
    if (traitIds.has('TROPHY_HUNTER')) {
      return {
        approved: true,
        boardConfidenceDelta: 4,
        presidentMessage: `Presiden ${presidentName} menyambut antusias kedatangan pemain bintang baru untuk mengangkat pamor klub.`,
      };
    }
  }

  if (actionType === 'SIGN_VETERAN_EXPENSIVE' && playerAge >= 31) {
    if (traitIds.has('YOUTH_PATRON') || traitIds.has('FISCAL_HAWK')) {
      return {
        approved: false,
        boardConfidenceDelta: -2,
        presidentMessage: `Presiden ${presidentName} menolak kontrak mahal untuk pemain berusia ${playerAge} tahun karena bertentangan dengan arah kebijakan klub.`,
      };
    }
  }

  if (actionType === 'SELL_KEY_PLAYER' && playerOverall >= 82) {
    if (traitIds.has('TROPHY_HUNTER')) {
      return {
        approved: false,
        boardConfidenceDelta: -4,
        presidentMessage: `Presiden ${presidentName} memblokir penjualan pemain kunci (OVR ${playerOverall}) karena klub sedang berburu prestasi.`,
      };
    }
    if (traitIds.has('FISCAL_HAWK')) {
      return {
        approved: true,
        boardConfidenceDelta: 4,
        presidentMessage: `Presiden ${presidentName} menyetujui penjualan tersebut demi menyehatkan neraca keuangan klub.`,
      };
    }
  }

  if (actionType === 'PROMOTE_ACADEMY_U21') {
    if (traitIds.has('YOUTH_PATRON')) {
      return {
        approved: true,
        boardConfidenceDelta: 4,
        presidentMessage: `Presiden ${presidentName} (Pembina Akademi) sangat mendukung promosi talenta muda ke tim utama.`,
      };
    }
  }

  return {
    approved: true,
    boardConfidenceDelta: 0,
    presidentMessage: `Presiden ${presidentName} menyetujui langkah manajerial tersebut.`,
  };
}

/**
 * 4. PENGARUH TRAIT PELATIH KE VARIABEL PERTANDINGAN & PEMBERITAAN MEDIA
 */
export function computeCoachTraitModifiers(params: {
  coachTraits: DynamicTrait[];
  isBigMatchOrDerby: boolean;
  isLeadingAtHalfTime: boolean;
  isHomeMatch: boolean;
}): {
  tacticalEffectivenessMult: number;
  lateGameBoostMult: number;
  defensiveHoldMult: number;
  cardRiskMult: number;
  staminaDrainMult: number;
  youthGrowthMult: number;
  mediaPressToneHint: 'CALM_SHIELD' | 'VOLATILE_CONTROVERSY' | 'TACTICAL_PRAISE' | 'STANDARD';
  postMatchSupporterExtraDelta: number;
  postMatchBoardExtraDelta: number;
} {
  const {
    coachTraits,
    isBigMatchOrDerby,
    isLeadingAtHalfTime,
    isHomeMatch,
  } = params;
  const ids = new Set(coachTraits.map((t) => t.id));

  let tacticalEffectivenessMult = 1.0;
  let lateGameBoostMult = 1.0;
  let defensiveHoldMult = 1.0;
  let cardRiskMult = 1.0;
  let staminaDrainMult = 1.0;
  let youthGrowthMult = 1.0;
  let mediaPressToneHint:
    | 'CALM_SHIELD'
    | 'VOLATILE_CONTROVERSY'
    | 'TACTICAL_PRAISE'
    | 'STANDARD' = 'STANDARD';
  let postMatchSupporterExtraDelta = 0;
  let postMatchBoardExtraDelta = 0;

  if (ids.has('BIG_MATCH_TACTICIAN') && isBigMatchOrDerby) {
    tacticalEffectivenessMult += 0.045;
    mediaPressToneHint = 'TACTICAL_PRAISE';
  }
  if (ids.has('DRESSING_ROOM_MOTIVATOR')) {
    lateGameBoostMult += 0.04;
    if (mediaPressToneHint === 'STANDARD') mediaPressToneHint = 'CALM_SHIELD';
  }
  if (ids.has('TEMPERAMENTAL')) {
    tacticalEffectivenessMult += 0.02;
    cardRiskMult += 0.22;
    mediaPressToneHint = 'VOLATILE_CONTROVERSY';
    postMatchBoardExtraDelta -= 1;
  }
  if (ids.has('YOUTH_DEVELOPER')) {
    youthGrowthMult += 0.30;
  }
  if (ids.has('DEFENSIVE_PRAGMATIST')) {
    if (isLeadingAtHalfTime) defensiveHoldMult += 0.05;
    if (isHomeMatch) postMatchSupporterExtraDelta -= 1;
  }
  if (ids.has('HIGH_INTENSITY_TRAINER')) {
    tacticalEffectivenessMult += 0.025;
    staminaDrainMult += 0.12;
  }

  for (const t of coachTraits) {
    const cat = MASTER_TRAIT_BY_ID[t.id];
    if (!cat) continue;
    const m = cat.modifiers;
    if (m.xgAttackDelta) tacticalEffectivenessMult += m.xgAttackDelta * 0.45;
    if (m.xgDefenseDelta) defensiveHoldMult += -m.xgDefenseDelta * 0.45;
    if (m.cardRiskMultiplier) cardRiskMult *= m.cardRiskMultiplier;
    if (m.staminaDrainMultiplier) staminaDrainMult *= m.staminaDrainMultiplier;
    if (m.youthGrowthMultiplier) youthGrowthMult *= m.youthGrowthMultiplier;
    if (m.bigMatchRatingBonus && isBigMatchOrDerby) {
      tacticalEffectivenessMult += m.bigMatchRatingBonus * 0.08;
      if (m.bigMatchRatingBonus > 0 && mediaPressToneHint === 'STANDARD') {
        mediaPressToneHint = 'TACTICAL_PRAISE';
      }
    }
    if (m.supporterMoodWeeklyDelta) {
      postMatchSupporterExtraDelta += Math.round(m.supporterMoodWeeklyDelta);
    }
    if (m.boardTrustWeeklyDelta) {
      postMatchBoardExtraDelta += Math.round(m.boardTrustWeeklyDelta);
    }
  }

  return {
    tacticalEffectivenessMult: round2(tacticalEffectivenessMult),
    lateGameBoostMult: round2(lateGameBoostMult),
    defensiveHoldMult: round2(defensiveHoldMult),
    cardRiskMult: round2(cardRiskMult),
    staminaDrainMult: round2(staminaDrainMult),
    youthGrowthMult: round2(youthGrowthMult),
    mediaPressToneHint,
    postMatchSupporterExtraDelta,
    postMatchBoardExtraDelta,
  };
}

/**
 * 5. PENGARUH TRAIT PEMAIN KE VARIABEL DALAM & LUAR PERTANDINGAN
 */
export function computePlayerTraitModifiers(params: {
  playerTraits: DynamicTrait[];
  currentStamina: number;
  isBigMatchOrDerby: boolean;
  matchSeed?: number;
}): {
  shotConversionMult: number;
  performanceMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  cardRiskMult: number;
  contractWillingnessBonus: number;
  trainingGrowthMult: number;
  benchedMoralePenalty: number;
} {
  const {
    playerTraits,
    currentStamina,
    isBigMatchOrDerby,
    matchSeed = 1,
  } = params;
  const ids = new Set(playerTraits.map((t) => t.id));

  let shotConversionMult = 1.0;
  let performanceMult = 1.0;
  let staminaDrainMult = 1.0;
  let injuryRiskMult = 1.0;
  let cardRiskMult = 1.0;
  let contractWillingnessBonus = 0;
  let trainingGrowthMult = 1.0;
  let benchedMoralePenalty = 0;

  if (ids.has('CLINICAL_FINISHER')) shotConversionMult += 0.08;
  if (ids.has('BIG_GAME_PLAYER') && isBigMatchOrDerby) performanceMult += 0.05;
  if (ids.has('ENGINE_STAMINA')) staminaDrainMult -= 0.18;
  if (ids.has('INJURY_PRONE') && currentStamina < 68) injuryRiskMult *= 2.2;
  if (ids.has('HOT_HEADED')) cardRiskMult += 0.35;
  if (ids.has('INCONSISTENT')) {
    const swing = ((matchSeed % 13) - 6) * 0.01; // -6% s/d +6%
    performanceMult += swing;
  }

  if (ids.has('MODEL_PRO')) {
    trainingGrowthMult += 0.20;
    contractWillingnessBonus += 6;
  }
  if (ids.has('CLUB_LOYALIST')) {
    contractWillingnessBonus += 12;
  }
  if (ids.has('MERCENARY')) {
    contractWillingnessBonus -= 10;
  }
  if (ids.has('HIGH_EGO')) {
    benchedMoralePenalty = -3;
  }

  for (const t of playerTraits) {
    const cat = MASTER_TRAIT_BY_ID[t.id];
    if (!cat) continue;
    const m = cat.modifiers;
    if (m.xgAttackDelta) shotConversionMult += m.xgAttackDelta * 0.65;
    if (m.xgDefenseDelta) performanceMult += -m.xgDefenseDelta * 0.25;
    if (m.bigMatchRatingBonus && isBigMatchOrDerby) {
      performanceMult += m.bigMatchRatingBonus * 0.1;
    }
    if (m.staminaDrainMultiplier) staminaDrainMult *= m.staminaDrainMultiplier;
    if (m.injuryRiskMultiplier) injuryRiskMult *= m.injuryRiskMultiplier;
    if (m.cardRiskMultiplier) cardRiskMult *= m.cardRiskMultiplier;
    if (m.youthGrowthMultiplier) trainingGrowthMult *= m.youthGrowthMultiplier;
    if (m.salaryDemandMultiplier) {
      contractWillingnessBonus += Math.round((1 - m.salaryDemandMultiplier) * 60);
    }
  }

  return {
    shotConversionMult: round2(shotConversionMult),
    performanceMult: round2(performanceMult),
    staminaDrainMult: round2(staminaDrainMult),
    injuryRiskMult: round2(injuryRiskMult),
    cardRiskMult: round2(cardRiskMult),
    contractWillingnessBonus,
    trainingGrowthMult: round2(trainingGrowthMult),
    benchedMoralePenalty,
  };
}

/**
 * 6. EVOLUSI TRAIT DINAMIS TANPA BATAS (KEMUNCULAN & HILANGNYA TRAIT OTOMATIS)
 */
export interface TraitEvolutionEvent {
  entityKind: 'PRESIDENT' | 'COACH' | 'PLAYER';
  entityName: string;
  changeType: 'GAINED' | 'LOST';
  trait: DynamicTrait;
  reasonText: string;
}

export function evaluateDynamicTraitEvolution(params: {
  seasonYear: number;
  club: ClubEntity;
  presidentTraits: DynamicTrait[];
  coachTraits: DynamicTrait[];
  playerTrackingStats: Record<
    string,
    {
      bigMatchGoals: number;
      seasonRedCards: number;
      seasonYellowCards: number;
      seasonInjuries: number;
      cleanCardStreakMatches: number;
      injuryFreeStreakMatches: number;
      consecutiveStartsWithHighMorale: number;
    }
  >;
  coachTrackingStats: {
    winsVsEliteClubs: number;
    calmPressResponsesStreak: number;
    aggressivePressResponsesCount: number;
  };
  presidentTrackingStats: {
    consecutiveProfitableCompliantSeasons: number;
    seasonsAboveBoardTarget: number;
  };
}): {
  updatedPresidentTraits: DynamicTrait[];
  updatedCoachTraits: DynamicTrait[];
  updatedPlayerTraitsMap: Record<string, DynamicTrait[]>;
  evolutionEvents: TraitEvolutionEvent[];
} {
  const {
    seasonYear,
    club,
    presidentTraits,
    coachTraits,
    playerTrackingStats,
    coachTrackingStats,
    presidentTrackingStats,
  } = params;

  const evolutionEvents: TraitEvolutionEvent[] = [];

  // A. Evolusi Trait Presiden Klub
  let nextPresTraits = [...presidentTraits];
  const hasPresTrait = (id: string) => nextPresTraits.some((t) => t.id === id);

  if (
    presidentTrackingStats.consecutiveProfitableCompliantSeasons >= 2 &&
    !hasPresTrait('FISCAL_HAWK')
  ) {
    const trait = {
      ...PRESIDENT_TRAIT_CATALOG.FISCAL_HAWK,
      acquiredSeason: seasonYear,
      acquiredReason: 'Menjaga efisiensi anggaran dan arus kas sehat 2 musim beruntun.',
    };
    nextPresTraits.push(trait);
    evolutionEvents.push({
      entityKind: 'PRESIDENT',
      entityName: club.presidentName,
      changeType: 'GAINED',
      trait,
      reasonText: trait.acquiredReason,
    });
  }

  if (
    presidentTrackingStats.seasonsAboveBoardTarget >= 2 &&
    hasPresTrait('IMPATIENT_OWNER')
  ) {
    const lost = nextPresTraits.find((t) => t.id === 'IMPATIENT_OWNER')!;
    nextPresTraits = nextPresTraits.filter((t) => t.id !== 'IMPATIENT_OWNER');
    evolutionEvents.push({
      entityKind: 'PRESIDENT',
      entityName: club.presidentName,
      changeType: 'LOST',
      trait: lost,
      reasonText: 'Target klub terlampaui 2 musim berturut-turut sehingga presiden lebih percaya pada proyek tim.',
    });
  }

  // B. Evolusi Trait Pelatih
  let nextCoachTraits = [...coachTraits];
  const hasCoachTrait = (id: string) => nextCoachTraits.some((t) => t.id === id);

  if (
    coachTrackingStats.winsVsEliteClubs >= 3 &&
    !hasCoachTrait('BIG_MATCH_TACTICIAN')
  ) {
    const trait = {
      ...COACH_TRAIT_CATALOG.BIG_MATCH_TACTICIAN,
      acquiredSeason: seasonYear,
      acquiredReason: 'Meraih 3 kemenangan taktis atas klub papan atas.',
    };
    nextCoachTraits.push(trait);
    evolutionEvents.push({
      entityKind: 'COACH',
      entityName: club.coach?.name || 'Pelatih Kepala',
      changeType: 'GAINED',
      trait,
      reasonText: trait.acquiredReason,
    });
  }

  if (
    coachTrackingStats.aggressivePressResponsesCount >= 4 &&
    !hasCoachTrait('TEMPERAMENTAL')
  ) {
    const trait = {
      ...COACH_TRAIT_CATALOG.TEMPERAMENTAL,
      acquiredSeason: seasonYear,
      acquiredReason: 'Sering melontarkan pernyataan keras di hadapan media.',
    };
    nextCoachTraits.push(trait);
    evolutionEvents.push({
      entityKind: 'COACH',
      entityName: club.coach?.name || 'Pelatih Kepala',
      changeType: 'GAINED',
      trait,
      reasonText: trait.acquiredReason,
    });
  }

  if (
    coachTrackingStats.calmPressResponsesStreak >= 5 &&
    hasCoachTrait('TEMPERAMENTAL')
  ) {
    const lost = nextCoachTraits.find((t) => t.id === 'TEMPERAMENTAL')!;
    nextCoachTraits = nextCoachTraits.filter((t) => t.id !== 'TEMPERAMENTAL');
    evolutionEvents.push({
      entityKind: 'COACH',
      entityName: club.coach?.name || 'Pelatih Kepala',
      changeType: 'LOST',
      trait: lost,
      reasonText: 'Menunjukkan kedewasaan dan ketenangan di 5 konferensi pers beruntun.',
    });
  }

  // C. Evolusi Trait Seluruh Pemain
  const updatedPlayerTraitsMap: Record<string, DynamicTrait[]> = {};

  for (const player of club.roster) {
    const existing: DynamicTrait[] = Array.isArray(
      (player as unknown as { traits?: DynamicTrait[] }).traits
    )
      ? [...((player as unknown as { traits: DynamicTrait[] }).traits)]
      : [];
    let currentList = [...existing];
    const hasTrait = (id: string) => currentList.some((t) => t.id === id);
    const stats = playerTrackingStats[player.id];

    // Kemunculan Trait Baru
    if (stats?.bigMatchGoals >= 3 && !hasTrait('BIG_GAME_PLAYER')) {
      const trait = {
        ...PLAYER_TRAIT_CATALOG.BIG_GAME_PLAYER,
        acquiredSeason: seasonYear,
        acquiredReason: 'Mencetak 3 gol krusial di pertandingan besar.',
      };
      currentList.push(trait);
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'GAINED',
        trait,
        reasonText: trait.acquiredReason,
      });
    }

    if (
      stats &&
      (stats.seasonRedCards >= 2 || stats.seasonYellowCards >= 6) &&
      !hasTrait('HOT_HEADED')
    ) {
      const trait = {
        ...PLAYER_TRAIT_CATALOG.HOT_HEADED,
        acquiredSeason: seasonYear,
        acquiredReason: 'Akumulasi pelanggaran keras dan kartu sepanjang musim.',
      };
      currentList.push(trait);
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'GAINED',
        trait,
        reasonText: trait.acquiredReason,
      });
    }

    if (stats && stats.seasonInjuries >= 3 && !hasTrait('INJURY_PRONE')) {
      const trait = {
        ...PLAYER_TRAIT_CATALOG.INJURY_PRONE,
        acquiredSeason: seasonYear,
        acquiredReason: 'Mengalami 3 cedera berbeda dalam satu musim.',
      };
      currentList.push(trait);
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'GAINED',
        trait,
        reasonText: trait.acquiredReason,
      });
    }

    if (player.contract.yearsWithClub >= 4 && !hasTrait('CLUB_LOYALIST')) {
      const trait = {
        ...PLAYER_TRAIT_CATALOG.CLUB_LOYALIST,
        acquiredSeason: seasonYear,
        acquiredReason: 'Mengabdi selama 4 musim penuh bersama klub.',
      };
      currentList.push(trait);
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'GAINED',
        trait,
        reasonText: trait.acquiredReason,
      });
    }

    if (
      player.age >= 30 &&
      (player.seasonStats?.appearances ?? 0) >= 15 &&
      !hasTrait('SENIOR_MENTOR')
    ) {
      const trait = {
        ...PLAYER_TRAIT_CATALOG.SENIOR_MENTOR,
        acquiredSeason: seasonYear,
        acquiredReason: 'Menjadi panutan berpengalaman bagi pemain muda di ruang ganti.',
      };
      currentList.push(trait);
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'GAINED',
        trait,
        reasonText: trait.acquiredReason,
      });
    }

    // Hilangnya Trait Lama karena Perubahan Perilaku / Kondisi
    if (stats && stats.cleanCardStreakMatches >= 15 && hasTrait('HOT_HEADED')) {
      const lost = currentList.find((t) => t.id === 'HOT_HEADED')!;
      currentList = currentList.filter((t) => t.id !== 'HOT_HEADED');
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'LOST',
        trait: lost,
        reasonText: 'Bermain disiplin 15 laga beruntun tanpa menerima satu pun kartu.',
      });
    }

    if (stats && stats.injuryFreeStreakMatches >= 20 && hasTrait('INJURY_PRONE')) {
      const lost = currentList.find((t) => t.id === 'INJURY_PRONE')!;
      currentList = currentList.filter((t) => t.id !== 'INJURY_PRONE');
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'LOST',
        trait: lost,
        reasonText: 'Menjalani 20 pertandingan beruntun tanpa cedera dengan manajemen kebugaran baik.',
      });
    }

    if (
      stats &&
      stats.consecutiveStartsWithHighMorale >= 10 &&
      hasTrait('HIGH_EGO')
    ) {
      const lost = currentList.find((t) => t.id === 'HIGH_EGO')!;
      currentList = currentList.filter((t) => t.id !== 'HIGH_EGO');
      evolutionEvents.push({
        entityKind: 'PLAYER',
        entityName: player.name,
        changeType: 'LOST',
        trait: lost,
        reasonText: 'Menyatu dengan kolektivitas tim setelah 10 laga inti beruntun.',
      });
    }

    updatedPlayerTraitsMap[player.id] = currentList;
  }

  return {
    updatedPresidentTraits: nextPresTraits,
    updatedCoachTraits: nextCoachTraits,
    updatedPlayerTraitsMap,
    evolutionEvents,
  };
}
