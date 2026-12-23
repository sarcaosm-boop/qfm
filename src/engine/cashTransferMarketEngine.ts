// ============================================================================
// CASH TRANSFER MARKET ENGINE (BUY & SELL FOR CASH — TERPISAH DARI BARTER)
// Menyediakan sistem jual/beli pemain berbasis uang tunai yang realistis:
// kurva OVR, usia, potensi, sisa kontrak, kelangkaan posisi, performa, cedera,
// sanksi, premi rivalitas, kekuatan tawar posisi klasemen, negosiasi AI, serta
// riwayat transaksi resmi klub.
// ============================================================================

import {
  CBA_CONSTANTS,
  type DynastyPlayer,
  estimateFairMarketSalary,
} from './cbaCapAndDraftEngine';
import {
  calculateAdjustedPlayerValuation,
  evaluateFfpTransferPurchaseGate,
  type FfpTransferSanction,
} from './balancingAndAntiExploitEngine';
import type { DynamicRivalryRecord } from './disputesAndRivalriesEngine';
import { getSeededUnitFloat } from './careerSeedAndMatchLockEngine';
import type { DynastyPlayerEntity, TacticalPosition } from '../types/dynasty';

export type CashTransferDirection = 'BUY' | 'SELL';

export interface RealisticValuationBreakdown {
  askingPriceMillions: number;
  fairValueMillions: number;
  minimumAcceptMillions: number;
  quickSellPriceMillions: number;
  annualSalaryEstimate: number;
  factorsLabel: string[];
  transferBlockedReason?: string;
}

export interface CashMarketListing {
  id: string;
  sellerClubId: string;
  sellerClubName: string;
  sellerLeagueRank: number;
  player: DynastyPlayer;
  valuation: RealisticValuationBreakdown;
  isRivalClub: boolean;
  willingnessTag: 'TERBUKA' | 'SELEKTIF' | 'SULIT';
}

export interface IncomingCashOffer {
  id: string;
  buyerClubId: string;
  buyerClubName: string;
  playerId: string;
  playerName: string;
  position: string;
  overall: number;
  age: number;
  offerAmountMillions: number;
  fairValueMillions: number;
  weekCreated: number;
  expiresWeek: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  note: string;
}

export interface CashTransferTransactionRecord {
  id: string;
  direction: CashTransferDirection;
  playerId: string;
  playerName: string;
  position: string;
  overall: number;
  age: number;
  counterpartyClubId: string;
  counterpartyClubName: string;
  feeMillions: number;
  annualSalaryMillions: number;
  contractYears: number;
  season: number;
  week: number;
  summary: string;
}

export type PositionNeedTag = 'KRITIS' | 'DIBUTUHKAN' | 'CUKUP' | 'PADAT';

export interface SquadPositionNeed {
  position: string;
  count: number;
  bestOverall: number;
  tag: PositionNeedTag;
  label: string;
}

export interface CashNegotiationResult {
  decision: 'ACCEPTED' | 'COUNTER' | 'REJECTED';
  counterOfferMillions?: number;
  message: string;
  agreedSalaryMillions?: number;
  agreedYears?: number;
  stage1ClubStance?: {
    passed: boolean;
    label: string;
    detail: string;
  };
  stage2PlayerWillingness?: {
    passed: boolean;
    label: string;
    score: number; // 0..100
    detail: string;
  };
  capSpaceAfterMillions?: number;
  positionNeedTag?: PositionNeedTag;
}

export function evaluateSquadPositionNeed(
  roster: DynastyPlayer[],
  position: string
): SquadPositionNeed {
  const posKey = String(position || 'CM').toUpperCase();
  const samePos = roster.filter(
    (p) => !p.contract?.isTwoWay && String(p.position).toUpperCase() === posKey
  );
  const count = samePos.length;
  const bestOverall =
    samePos.length > 0 ? Math.max(...samePos.map((p) => p.overall)) : 0;

  const isGk = posKey === 'GK';
  if (count === 0 || (isGk && count < 2)) {
    return {
      position: posKey,
      count,
      bestOverall,
      tag: 'KRITIS',
      label: `Kebutuhan Kritis (${count} pemain)`,
    };
  }
  if (count === 1 || bestOverall < 72) {
    return {
      position: posKey,
      count,
      bestOverall,
      tag: 'DIBUTUHKAN',
      label: `Dibutuhkan (${count} pemain)`,
    };
  }
  if (count >= (isGk ? 3 : 4)) {
    return {
      position: posKey,
      count,
      bestOverall,
      tag: 'PADAT',
      label: `Posisi Padat (${count} pemain)`,
    };
  }
  return {
    position: posKey,
    count,
    bestOverall,
    tag: 'CUKUP',
    label: `Cukup (${count} pemain)`,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

const POSITION_SCARCITY_MULT: Record<string, number> = {
  ST: 1.18,
  CF: 1.15,
  LW: 1.12,
  RW: 1.12,
  CAM: 1.1,
  CM: 1.05,
  CDM: 1.02,
  CB: 1.0,
  LB: 0.96,
  RB: 0.96,
  GK: 0.9,
};

function computeNonlinearOvrBaseValue(overall: number): number {
  // Kurva pasar sepak bola Eropa (€M) realistis
  const clamped = clamp(overall, 52, 95);
  if (clamped < 65) return 0.35 + (clamped - 52) * 0.14;
  if (clamped < 74) return 2.2 + Math.pow(clamped - 65, 1.55) * 0.34;
  if (clamped < 82) return 12.0 + Math.pow(clamped - 74, 1.62) * 1.18;
  return 46.0 + Math.pow(clamped - 82, 1.72) * 2.25;
}

export function computeRealisticTransferPrice(params: {
  player: DynastyPlayer;
  sellerLeagueRank?: number;
  isRivalClub?: boolean;
  isListedForSale?: boolean;
  recentAverageRating?: number;
  morale?: number;
  injuryMatchesRemaining?: number;
  suspensionMatchesRemaining?: number;
}): RealisticValuationBreakdown {
  const {
    player,
    sellerLeagueRank = 10,
    isRivalClub = false,
    isListedForSale = false,
    recentAverageRating,
    morale = 70,
    injuryMatchesRemaining = 0,
    suspensionMatchesRemaining = 0,
  } = params;

  const factorsLabel: string[] = [];
  let value = computeNonlinearOvrBaseValue(player.overall);

  // 1. Kurva usia
  let ageMult = 1.0;
  if (player.age <= 19) {
    ageMult = 1.24;
    factorsLabel.push('Prospek Remaja');
  } else if (player.age <= 22) {
    ageMult = 1.16;
    factorsLabel.push('Talenta Muda');
  } else if (player.age <= 27) {
    ageMult = 1.06;
    factorsLabel.push('Usia Emas');
  } else if (player.age <= 30) {
    ageMult = 0.88;
  } else if (player.age <= 33) {
    ageMult = 0.62;
    factorsLabel.push('Senior');
  } else {
    ageMult = 0.38;
    factorsLabel.push('Veteran');
  }
  value *= ageMult;

  // 2. Potensi tersisa (hanya bernilai tinggi bila masih muda)
  const potentialGap = Math.max(0, (player.potential ?? player.overall) - player.overall);
  if (potentialGap >= 4 && player.age <= 24) {
    value *= 1 + Math.min(0.45, potentialGap * 0.032);
    factorsLabel.push('Potensi Tinggi');
  }

  // 3. Kelangkaan posisi
  const posKey = String(player.position || 'CM').toUpperCase();
  const posMult = POSITION_SCARCITY_MULT[posKey] ?? 1.0;
  value *= posMult;

  // 4. Sisa durasi kontrak
  const yearsLeft = Math.max(0, player.contract?.yearsRemaining ?? 1);
  if (yearsLeft <= 0) {
    value *= 0.4;
    factorsLabel.push('Kontrak Habis');
  } else if (yearsLeft === 1) {
    value *= 0.68;
    factorsLabel.push('Sisa 1 Tahun');
  } else if (yearsLeft === 2) {
    value *= 0.94;
  } else if (yearsLeft >= 4) {
    value *= 1.16;
    factorsLabel.push('Kontrak Panjang');
  } else {
    value *= 1.04;
  }

  // 5. Performa & kebugaran terbaru
  if (typeof recentAverageRating === 'number' && recentAverageRating > 0) {
    if (recentAverageRating >= 7.3) {
      value *= 1.14;
      factorsLabel.push('Sedang On-Fire');
    } else if (recentAverageRating < 6.2) {
      value *= 0.84;
      factorsLabel.push('Performa Menurun');
    }
  }

  if (morale >= 82) {
    value *= 1.04;
  } else if (morale <= 45) {
    value *= 0.86;
    factorsLabel.push('Kurang Bahagia');
  }

  // 6. Posisi klasemen penjual (klub papan atas menuntut harga lebih tinggi)
  const rankMult = clamp(1.12 - (sellerLeagueRank - 1) * 0.011, 0.88, 1.12);
  value *= rankMult;

  // 7. Penyesuaian cedera & sanksi kartu menggunakan helper resmi
  const valuationAdapter: DynastyPlayerEntity = {
    id: player.id,
    name: player.name,
    age: player.age,
    shirtNumber: 10,
    primaryPosition: (player.position || 'CM') as TacticalPosition,
    secondaryPositions: [],
    attributes: {
      pace: 70,
      shooting: 70,
      passing: 70,
      dribbling: 70,
      defending: 70,
      physical: 70,
      vision: 70,
      heading: 70,
      goalkeeping: player.position === 'GK' ? player.overall : 15,
    },
    overall: player.overall,
    potential: player.potential,
    stamina: player.stamina ?? 80,
    marketValue: round2(Math.max(0.25, value)),
    injuryMatchesRemaining,
    suspensionMatchesRemaining,
    yellowCardsAccumulated: 0,
    suspendedMatchesRemaining: suspensionMatchesRemaining,
    contract: {
      annualSalary: player.contract?.annualSalary ?? 1,
      yearsRemaining: yearsLeft,
      yearsWithClub: player.contract?.yearsWithClub ?? 1,
      contractType: player.contract?.contractType ?? 'STANDARD',
      isTwoWay: Boolean(player.contract?.isTwoWay),
      hasTeamOption: Boolean(player.contract?.hasTeamOption),
    },
    traits: [],
    seasonStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
  };
  const adjusted = calculateAdjustedPlayerValuation(valuationAdapter);
  const fairValueMillions = Math.max(0.25, round2(adjusted.adjustedMarketValue));

  if (injuryMatchesRemaining > 0) {
    factorsLabel.push(`Cedera ${injuryMatchesRemaining} Laga`);
  }
  if (suspensionMatchesRemaining > 0) {
    factorsLabel.push(`Sanksi ${suspensionMatchesRemaining} Laga`);
  }

  // 8. Harga minta (asking price) & batas jual cepat
  let askMult = isListedForSale ? 0.94 : 1.08;
  if (isRivalClub) {
    askMult += 0.22;
    factorsLabel.push('Premi Rival');
  }
  if (isListedForSale) {
    factorsLabel.push('Daftar Jual');
  }

  const askingPriceMillions = round2(Math.max(0.3, fairValueMillions * askMult));
  const minimumAcceptMillions = round2(
    Math.max(0.25, fairValueMillions * (isRivalClub ? 1.12 : isListedForSale ? 0.84 : 0.95))
  );
  const quickSellPriceMillions = round2(Math.max(0.2, fairValueMillions * 0.8));

  const fairSalary = estimateFairMarketSalary({
    overall: player.overall,
    age: player.age,
    yearsWithClub: player.contract?.yearsWithClub ?? 1,
  });

  return {
    askingPriceMillions,
    fairValueMillions,
    minimumAcceptMillions,
    quickSellPriceMillions,
    annualSalaryEstimate: round2(Math.max(0.35, fairSalary)),
    factorsLabel: factorsLabel.slice(0, 4),
    transferBlockedReason: adjusted.transferBlockedReason,
  };
}

export function buildMarketListingsForUser(params: {
  aiClubs: Array<{
    id: string;
    name: string;
    leagueRank: number;
    roster: DynastyPlayer[];
  }>;
  dynamicRivalries: DynamicRivalryRecord[];
  positionFilter?: string;
  searchQuery?: string;
  maxPrice?: number;
  limit?: number;
}): CashMarketListing[] {
  const {
    aiClubs,
    dynamicRivalries,
    positionFilter = 'ALL',
    searchQuery = '',
    maxPrice,
    limit = 45,
  } = params;

  const rivalSet = new Set(dynamicRivalries.map((r) => r.opponentClubId));
  const query = searchQuery.trim().toLowerCase();
  const listings: CashMarketListing[] = [];

  for (const club of aiClubs) {
    const isRivalClub = rivalSet.has(club.id);
    const gkCount = club.roster.filter((p) => p.position === 'GK').length;

    for (const player of club.roster) {
      if (positionFilter !== 'ALL' && player.position !== positionFilter) continue;
      if (
        query &&
        !player.name.toLowerCase().includes(query) &&
        !club.name.toLowerCase().includes(query) &&
        !player.position.toLowerCase().includes(query)
      ) {
        continue;
      }

      // Klub AI menjaga minimal 1 kiper utama dan kedalaman 18 pemain
      if (club.roster.length <= 18) continue;
      if (player.position === 'GK' && gkCount <= 1) continue;

      const valuation = computeRealisticTransferPrice({
        player,
        sellerLeagueRank: club.leagueRank,
        isRivalClub,
        isListedForSale: (player.contract?.yearsRemaining ?? 2) <= 1,
      });

      if (typeof maxPrice === 'number' && maxPrice > 0 && valuation.askingPriceMillions > maxPrice) {
        continue;
      }

      const willingnessTag: CashMarketListing['willingnessTag'] = isRivalClub
        ? 'SULIT'
        : (player.contract?.yearsRemaining ?? 2) <= 1
          ? 'TERBUKA'
          : player.overall >= 82
            ? 'SULIT'
            : 'SELEKTIF';

      listings.push({
        id: `LST_${club.id}_${player.id}`,
        sellerClubId: club.id,
        sellerClubName: club.name,
        sellerLeagueRank: club.leagueRank,
        player,
        valuation,
        isRivalClub,
        willingnessTag,
      });
    }
  }

  return listings
    .sort((a, b) => b.player.overall - a.player.overall)
    .slice(0, limit);
}

export function evaluateCashBuyOffer(params: {
  listing: CashMarketListing;
  offeredFeeMillions: number;
  offeredSalaryMillions?: number;
  buyerTreasuryCash: number;
  buyerRosterCount: number;
  buyerGkCount: number;
  buyerLeagueRank?: number;
  buyerPopularity?: number;
  buyerRoster?: DynastyPlayer[];
  buyerCurrentPayroll?: number;
  buyerSecondApron?: number;
  sellerRosterCount: number;
  sellerGkCount: number;
  sellerPopularity?: number;
  isTransferWindowOpen: boolean;
  activeFfpSanction?: FfpTransferSanction;
  seasonTransferSpendMillions?: number;
  seasonTransferSalesMillions?: number;
  seedKey?: string;
}): CashNegotiationResult {
  const {
    listing,
    offeredFeeMillions,
    offeredSalaryMillions,
    buyerTreasuryCash,
    buyerRosterCount,
    buyerGkCount,
    buyerLeagueRank = 10,
    buyerPopularity = 65,
    buyerRoster,
    buyerCurrentPayroll,
    buyerSecondApron = CBA_CONSTANTS.SECOND_APRON,
    sellerRosterCount,
    sellerGkCount,
    sellerPopularity = 65,
    isTransferWindowOpen,
    activeFfpSanction,
    seasonTransferSpendMillions,
    seasonTransferSalesMillions,
    seedKey,
  } = params;

  const posNeed = buyerRoster
    ? evaluateSquadPositionNeed(buyerRoster, listing.player.position)
    : undefined;
  const fairSalary = listing.valuation.annualSalaryEstimate;
  const proposedSalary = round2(
    Math.max(
      CBA_CONSTANTS.VETERAN_MINIMUM,
      offeredSalaryMillions && offeredSalaryMillions > 0
        ? offeredSalaryMillions
        : fairSalary
    )
  );
  const currentPayroll =
    typeof buyerCurrentPayroll === 'number'
      ? buyerCurrentPayroll
      : buyerRoster
        ? buyerRoster
            .filter((p) => !p.contract?.isTwoWay)
            .reduce((sum, p) => sum + (p.contract?.annualSalary ?? 0), 0)
        : undefined;
  const capSpaceAfterMillions =
    typeof currentPayroll === 'number'
      ? round2(buyerSecondApron - (currentPayroll + proposedSalary))
      : undefined;

  if (!isTransferWindowOpen) {
    return {
      decision: 'REJECTED',
      message: 'Jendela transfer sedang tertutup. Pembelian pemain hanya dapat dilakukan saat bursa transfer resmi FIFA dibuka (MW 19–20, Pra-Musim, atau Offseason Stage 5).',
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
    };
  }

  const ffpGate = evaluateFfpTransferPurchaseGate({
    activeFfpSanction,
    seasonTransferSpendMillions,
    seasonTransferSalesMillions,
    offeredFeeMillions,
  });
  if (!ffpGate.allowed) {
    return {
      decision: 'REJECTED',
      capSpaceAfterMillions,
      positionNeedTag: posNeed?.tag,
      stage1ClubStance: {
        passed: false,
        label: 'Sanksi FFP',
        detail: ffpGate.reason ?? 'Transaksi dibatasi oleh aturan FIFA FFP.',
      },
      message: ffpGate.reason ?? 'Pembelian diblokir oleh sanksi FIFA Financial Fair Play.',
    };
  }

  if (listing.valuation.transferBlockedReason) {
    return {
      decision: 'REJECTED',
      message: listing.valuation.transferBlockedReason,
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
    };
  }

  if (buyerRosterCount >= CBA_CONSTANTS.ROSTER_MAX) {
    return {
      decision: 'REJECTED',
      message: `Skuad utama sudah penuh (${buyerRosterCount}/${CBA_CONSTANTS.ROSTER_MAX}). Jual atau kirim pemain ke Tim Cadangan terlebih dahulu.`,
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
    };
  }

  // Validasi batas keras CBA Salary Cap (Second Apron)
  if (
    typeof currentPayroll === 'number' &&
    currentPayroll + proposedSalary > buyerSecondApron &&
    proposedSalary > CBA_CONSTANTS.VETERAN_MINIMUM
  ) {
    return {
      decision: 'REJECTED',
      capSpaceAfterMillions,
      positionNeedTag: posNeed?.tag,
      stage1ClubStance: {
        passed: false,
        label: 'Diblokir Cap',
        detail: `Total gaji akan menembus batas Second Apron (€${buyerSecondApron.toFixed(1)}M).`,
      },
      message: `Transfer diblokir CBA Salary Cap: gaji ${listing.player.name} (€${proposedSalary.toFixed(2)}M) membuat total gaji melampaui Second Apron €${buyerSecondApron.toFixed(1)}M.`,
    };
  }

  if (buyerTreasuryCash < 0) {
    return {
      decision: 'REJECTED',
      capSpaceAfterMillions,
      positionNeedTag: posNeed?.tag,
      stage1ClubStance: {
        passed: false,
        label: 'Embargo Kas',
        detail: `Kas klub negatif (€${buyerTreasuryCash.toFixed(2)}M). Transfer tunai dibekukan hingga kas kembali positif.`,
      },
      message: `Embargo Transfer & Buyout Aktif: kas klub negatif (€${buyerTreasuryCash.toFixed(2)}M). Hanya Free Agent murah (≤ €1,00M), Rookie Draft, & promosi Youth yang diizinkan.`,
    };
  }

  if (offeredFeeMillions <= 0 || offeredFeeMillions > buyerTreasuryCash) {
    return {
      decision: 'REJECTED',
      message: 'Kas klub tidak mencukupi untuk memenuhi nominal tawaran transfer ini.',
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
    };
  }

  if (sellerRosterCount <= 18 || (listing.player.position === 'GK' && sellerGkCount <= 1)) {
    return {
      decision: 'REJECTED',
      stage1ClubStance: {
        passed: false,
        label: 'Skuad Tipis',
        detail: `${listing.sellerClubName} tidak punya pelapis memadai.`,
      },
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
      message: `${listing.sellerClubName} menolak melepas ${listing.player.name} karena kedalaman skuad mereka tidak mencukupi.`,
    };
  }

  // Jangan blokir bila kiper masih kurang; justru bantu
  const gkNeedNote = buyerGkCount === 0 && listing.player.position === 'GK' ? ' (Kiper Utama)' : '';

  const seedHash = Math.abs(
    Array.from(seedKey ?? `${listing.id}_${offeredFeeMillions}`).reduce(
      (a, c) => (a * 31 + c.charCodeAt(0)) | 0,
      19
    )
  );
  const moodJitter = (getSeededUnitFloat(seedHash, listing.id) - 0.5) * 0.08;
  const acceptFloor = round2(listing.valuation.minimumAcceptMillions * (1 + moodJitter));

  // === TAHAP 1: SIKAP KLUB PENJUAL ===
  if (offeredFeeMillions < acceptFloor) {
    if (offeredFeeMillions >= listing.valuation.fairValueMillions * 0.72) {
      const counter = round2(
        Math.max(
          offeredFeeMillions + 0.35,
          (acceptFloor + listing.valuation.askingPriceMillions) / 2
        )
      );
      return {
        decision: 'COUNTER',
        counterOfferMillions: counter,
        positionNeedTag: posNeed?.tag,
        capSpaceAfterMillions,
        stage1ClubStance: {
          passed: false,
          label: 'Ajukan Harga Balik',
          detail: `${listing.sellerClubName} meminta €${counter.toFixed(2)}M.`,
        },
        message: `[Tahap 1 · Klub] ${listing.sellerClubName} menilai tawaran masih di bawah harga jual. Mereka mengajukan angka balik €${counter.toFixed(2)}M.`,
      };
    }

    return {
      decision: 'REJECTED',
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
      stage1ClubStance: {
        passed: false,
        label: 'Menolak Keras',
        detail: 'Selisih terlalu jauh dari valuasi pasar.',
      },
      message: `[Tahap 1 · Klub] ${listing.sellerClubName} menolak tegas tawaran tersebut karena terpaut terlalu jauh dari valuasi ${listing.player.name}.`,
    };
  }

  const stage1ClubStance = {
    passed: true,
    label: 'Sepakat Biaya Transfer',
    detail: `${listing.sellerClubName} menerima biaya €${offeredFeeMillions.toFixed(2)}M.`,
  };

  // === TAHAP 2: KEINGINAN PEMAIN (REPUTASI, POPULARITAS, GAJI, PERAN SKUAD, RIVALITAS) ===
  let willingnessScore = 62;
  const rankDelta = listing.sellerLeagueRank - buyerLeagueRank; // positif = pindah ke klub lebih tinggi
  willingnessScore += clamp(rankDelta * 2.2, -16, 18);

  const popularityBonus = clamp((buyerPopularity - 60) * 0.28 + (buyerPopularity - sellerPopularity) * 0.12, -10, 12);
  willingnessScore += popularityBonus;

  const wageRatio = proposedSalary / Math.max(0.35, fairSalary);
  if (wageRatio >= 1.15) willingnessScore += 18;
  else if (wageRatio >= 1.0) willingnessScore += 10;
  else if (wageRatio >= 0.85) willingnessScore -= 8;
  else willingnessScore -= 28;

  if (posNeed) {
    if (posNeed.tag === 'KRITIS' || posNeed.tag === 'DIBUTUHKAN') {
      willingnessScore += 12; // jaminan menit bermain utama
    } else if (posNeed.tag === 'PADAT' && listing.player.overall <= posNeed.bestOverall) {
      willingnessScore -= 14; // persaingan ketat di posisi yang sama
    }
  }
  if (listing.isRivalClub) willingnessScore -= 12;
  if ((listing.player.contract?.yearsRemaining ?? 2) <= 1) willingnessScore += 10;

  willingnessScore = Math.round(clamp(willingnessScore, 10, 99));

  if (willingnessScore < 45) {
    const suggestedWage = round2(fairSalary * 1.15);
    return {
      decision: 'REJECTED',
      stage1ClubStance,
      positionNeedTag: posNeed?.tag,
      capSpaceAfterMillions,
      stage2PlayerWillingness: {
        passed: false,
        label: 'Pemain Menolak',
        score: willingnessScore,
        detail: `Minat bergabung ${willingnessScore}% — tawarkan gaji lebih tinggi (~€${suggestedWage.toFixed(2)}M) atau tunggu reputasi klub naik.`,
      },
      message: `[Tahap 2 · Pemain] ${listing.sellerClubName} sudah sepakat, namun ${listing.player.name} menolak pindah (minat ${willingnessScore}%). Pertimbangkan menaikkan tawaran gaji ke sekitar €${suggestedWage.toFixed(2)}M/thn.`,
    };
  }

  const agreedYears = listing.player.age <= 24 ? 4 : listing.player.age <= 29 ? 3 : 2;
  return {
    decision: 'ACCEPTED',
    agreedSalaryMillions: proposedSalary,
    agreedYears,
    stage1ClubStance,
    positionNeedTag: posNeed?.tag,
    capSpaceAfterMillions,
    stage2PlayerWillingness: {
      passed: true,
      label: willingnessScore >= 75 ? 'Sangat Antusias' : 'Bersedia Bergabung',
      score: willingnessScore,
      detail: `Sepakat gaji €${proposedSalary.toFixed(2)}M/thn (${agreedYears} thn).`,
    },
    message: `Transfer selesai! ${listing.sellerClubName} menerima €${offeredFeeMillions.toFixed(2)}M dan ${listing.player.name} setuju bergabung${gkNeedNote} (minat ${willingnessScore}%).`,
  };
}

export function generateIncomingCashOffersForUserClub(params: {
  userClubId: string;
  userLeagueRank: number;
  userRoster: DynastyPlayer[];
  aiClubs: Array<{ id: string; name: string; cashBalance: number; leagueRank: number }>;
  dynamicRivalries: DynamicRivalryRecord[];
  listedPlayerIds: string[];
  calendarWeek: number;
  isTransferWindowOpen: boolean;
  careerSeed: number;
}): IncomingCashOffer[] {
  const {
    userClubId,
    userLeagueRank,
    userRoster,
    aiClubs,
    dynamicRivalries,
    listedPlayerIds,
    calendarWeek,
    isTransferWindowOpen,
    careerSeed,
  } = params;

  if (!isTransferWindowOpen || userRoster.length <= 18) return [];

  const rivalSet = new Set(dynamicRivalries.map((r) => r.opponentClubId));
  const eligible = userRoster.filter(
    (p) =>
      p.id &&
      !p.contract?.isTwoWay &&
      userRoster.filter((x) => x.position === p.position).length > (p.position === 'GK' ? 1 : 0)
  );
  if (eligible.length === 0) return [];

  const prioritized = [...eligible].sort((a, b) => {
    const aListed = listedPlayerIds.includes(a.id) ? 1 : 0;
    const bListed = listedPlayerIds.includes(b.id) ? 1 : 0;
    if (aListed !== bListed) return bListed - aListed;
    return b.overall - a.overall;
  });

  const offers: IncomingCashOffer[] = [];
  const maxBids = listedPlayerIds.length > 0 ? 2 : 1;

  for (let i = 0; i < Math.min(maxBids, prioritized.length); i++) {
    const player = prioritized[i];
    const isListed = listedPlayerIds.includes(player.id);
    const chance = isListed ? 0.85 : 0.42;
    const roll = getSeededUnitFloat(careerSeed, `BID_${userClubId}_${calendarWeek}_${player.id}`);
    if (roll > chance) continue;

    const buyers = aiClubs.filter((c) => c.id !== userClubId && c.cashBalance >= 1.5);
    if (buyers.length === 0) continue;

    const buyerIdx = Math.floor(
      getSeededUnitFloat(careerSeed, `BUYER_${calendarWeek}_${player.id}`) * buyers.length
    );
    const buyer = buyers[buyerIdx % buyers.length];
    const isRival = rivalSet.has(buyer.id);

    const val = computeRealisticTransferPrice({
      player,
      sellerLeagueRank: userLeagueRank,
      isRivalClub: isRival,
      isListedForSale: isListed,
    });
    if (val.transferBlockedReason) continue;

    const bidFactor =
      (isListed ? 0.88 : 0.96) +
      getSeededUnitFloat(careerSeed, `FEE_${calendarWeek}_${player.id}`) * 0.2;
    const maxAffordable = Math.max(0.4, round2(buyer.cashBalance * 0.82));
    const offerAmountMillions = round2(
      Math.min(maxAffordable, Math.max(0.3, val.fairValueMillions * bidFactor))
    );

    if (offerAmountMillions < val.fairValueMillions * 0.65) continue;

    offers.push({
      id: `OFF_${calendarWeek}_${buyer.id}_${player.id}`,
      buyerClubId: buyer.id,
      buyerClubName: buyer.name,
      playerId: player.id,
      playerName: player.name,
      position: player.position,
      overall: player.overall,
      age: player.age,
      offerAmountMillions,
      fairValueMillions: val.fairValueMillions,
      weekCreated: calendarWeek,
      expiresWeek: calendarWeek + 2,
      status: 'PENDING',
      note: isListed
        ? `${buyer.name} merespons status jual ${player.name} dengan penawaran tunai resmi.`
        : isRival
          ? `Klub rival ${buyer.name} mencoba membajak ${player.name} dari skuad Anda.`
          : `${buyer.name} mengajukan tawaran resmi untuk merekrut ${player.name}.`,
    });
  }

  return offers;
}
