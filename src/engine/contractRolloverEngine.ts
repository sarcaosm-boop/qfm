// ============================================================================
// TIERED CONTRACT ROLLOVER ENGINE (MAIN, RESERVE, YOUTH, FREE_AGENT)
// File: src/engine/contractRolloverEngine.ts
// ============================================================================

import type { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { ContractType, PlayerContract } from './cbaCapAndDraftEngine';
import { RATIONALIZED_CAP_RULES } from './dynamicTraitsAndSalaryEngine';

export type SquadTier = 'MAIN' | 'RESERVE' | 'YOUTH' | 'FREE_AGENT';
export type ContractTier = 'MAIN' | 'RESERVE' | 'YOUTH';
export type ContractRolloverDecision =
  | 'EXTEND_RESERVE'
  | 'PROMOTE_MAIN'
  | 'RELEASE';

export interface TieredPlayerContract {
  tier: ContractTier;
  annualWage: number; // € Juta / tahun
  yearsRemaining: number;
  isRookieScale?: boolean;
}

export interface RolloverPlayer {
  overall: number;
  clubId?: string | null;
  squadTier: SquadTier;
  contract: TieredPlayerContract | null;
  [key: string]: unknown;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeBaseMainWageByOverall(overall: number): number {
  if (overall >= 86) {
    return 9.5 + (overall - 86) * 0.85;
  }
  if (overall >= 80) {
    return 5.0 + (overall - 80) * 0.75;
  }
  if (overall >= 75) {
    return 2.6 + (overall - 75) * 0.48;
  }
  if (overall >= 70) {
    return 1.2 + (overall - 70) * 0.3;
  }
  return (
    RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY +
    Math.max(0, overall - 60) * 0.05
  );
}

/**
 * Menghitung gaji awal (€ Juta/tahun) untuk pemain Youth yang dipromosikan ke Tim Utama.
 * Selaras dengan batas minimum liga (€0.65M) dan diskon skala muda (~82% dari nilai pasar).
 */
export function calculatePromotedYouthWage(overall: number): number {
  const scaled = computeBaseMainWageByOverall(overall) * 0.82;
  return round2(Math.max(RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY, scaled));
}

/**
 * Menghitung gaji perpanjangan kontrak (€ Juta/tahun) berdasarkan OVR dan tier skuad.
 */
export function calculateRenewalWage(
  overall: number,
  tier: ContractTier
): number {
  if (tier === 'YOUTH') {
    const youthWage =
      RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY +
      Math.max(0, overall - 60) * 0.02;
    return round2(Math.min(0.65, Math.max(0.35, youthWage)));
  }

  if (tier === 'RESERVE') {
    const mainEquivalent = computeBaseMainWageByOverall(overall);
    const reserveWage = mainEquivalent * 0.52;
    return round2(
      Math.min(2.2, Math.max(RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY, reserveWage))
    );
  }

  return round2(
    Math.max(
      RATIONALIZED_CAP_RULES.LEAGUE_MINIMUM_SALARY,
      computeBaseMainWageByOverall(overall)
    )
  );
}

/**
 * Pemrosesan transisi kontrak akhir musim untuk tier MAIN, RESERVE, dan YOUTH.
 * - Jika yearsRemaining > 1: cukup kurangi sisa kontrak 1 tahun.
 * - YOUTH habis: hanya 'PROMOTE_MAIN' yang bertahan (kontrak MAIN 3 tahun); selain itu -> FREE_AGENT.
 * - RESERVE habis: 'EXTEND_RESERVE' atau 'PROMOTE_MAIN' -> kontrak 2 tahun sesuai targetTier; selain itu -> FREE_AGENT.
 * - MAIN habis: 'EXTEND_RESERVE' atau 'PROMOTE_MAIN' -> perpanjang MAIN 2 tahun; selain itu -> FREE_AGENT.
 */
export function processEndOfSeasonContractRollover<T extends RolloverPlayer>(
  player: T,
  decision?: ContractRolloverDecision
): T {
  if (!player.contract) return player;
  const nextYears = player.contract.yearsRemaining - 1;

  if (nextYears > 0) {
    return {
      ...player,
      contract: { ...player.contract, yearsRemaining: nextYears },
    };
  }

  // Kontrak Youth Habis -> Pilihan lanjutan adalah Promosi ke Tim Utama atau Release
  if (player.squadTier === 'YOUTH') {
    if (decision === 'PROMOTE_MAIN') {
      return {
        ...player,
        squadTier: 'MAIN',
        contract: {
          tier: 'MAIN',
          annualWage: calculatePromotedYouthWage(player.overall),
          yearsRemaining: 3,
        },
      };
    }
    return {
      ...player,
      clubId: null,
      squadTier: 'FREE_AGENT',
      contract: null,
    };
  }

  // Kontrak Reserve Habis -> Perpanjang atau Otomatis Jadi Free Agent
  if (player.squadTier === 'RESERVE') {
    if (decision === 'EXTEND_RESERVE' || decision === 'PROMOTE_MAIN') {
      const targetTier: ContractTier =
        decision === 'PROMOTE_MAIN' ? 'MAIN' : 'RESERVE';
      return {
        ...player,
        squadTier: targetTier,
        contract: {
          tier: targetTier,
          annualWage: calculateRenewalWage(player.overall, targetTier),
          yearsRemaining: 2,
        },
      };
    }
    return {
      ...player,
      clubId: null,
      squadTier: 'FREE_AGENT',
      contract: null,
    };
  }

  // Kontrak Main Habis -> Perpanjang (MAIN 2 tahun) atau Lepas ke Free Agent
  if (player.squadTier === 'MAIN') {
    if (decision === 'EXTEND_RESERVE' || decision === 'PROMOTE_MAIN') {
      return {
        ...player,
        squadTier: 'MAIN',
        contract: {
          tier: 'MAIN',
          annualWage: calculateRenewalWage(player.overall, 'MAIN'),
          yearsRemaining: 2,
        },
      };
    }
    return {
      ...player,
      clubId: null,
      squadTier: 'FREE_AGENT',
      contract: null,
    };
  }

  return {
    ...player,
    clubId: null,
    squadTier: 'FREE_AGENT',
    contract: null,
  };
}

// ============================================================================
// BRIDGE KE SKEMA DynastyPlayerEntity / PlayerContract YANG SUDAH ADA
// ============================================================================

export function resolveDynastyPlayerSquadTier(
  player: DynastyPlayerEntity,
  isInReserveRoster = false
): SquadTier {
  if (player.squadTier) {
    return player.squadTier;
  }
  if (
    player.contract.isTwoWay ||
    player.contract.contractType === 'TWO_WAY' ||
    (isInReserveRoster && player.age <= 20)
  ) {
    return 'YOUTH';
  }
  if (isInReserveRoster) {
    return 'RESERVE';
  }
  return 'MAIN';
}

export function toTieredPlayerContract(
  contract: PlayerContract,
  squadTier: SquadTier
): TieredPlayerContract {
  const tier: ContractTier =
    squadTier === 'YOUTH' || squadTier === 'RESERVE' ? squadTier : 'MAIN';
  return {
    tier,
    annualWage: contract.annualSalary,
    yearsRemaining: contract.yearsRemaining,
    isRookieScale: contract.contractType === 'ROOKIE_SCALE',
  };
}

function mapTierToContractType(
  tier: ContractTier,
  previousType: ContractType
): ContractType {
  if (tier === 'YOUTH') return 'TWO_WAY';
  if (tier === 'RESERVE') {
    return previousType === 'TWO_WAY' ? 'STANDARD' : previousType;
  }
  if (previousType === 'TWO_WAY') return 'STANDARD';
  return previousType;
}

export function syncDynastyPlayerContractWithTier(
  player: DynastyPlayerEntity,
  clubId: string | null,
  squadTier: SquadTier,
  tiered: TieredPlayerContract
): DynastyPlayerEntity {
  const isYouth = squadTier === 'YOUTH';
  const nextContract: PlayerContract = {
    ...player.contract,
    annualSalary: tiered.annualWage,
    annualWage: tiered.annualWage,
    yearsRemaining: tiered.yearsRemaining,
    tier: tiered.tier,
    contractType: mapTierToContractType(tiered.tier, player.contract.contractType),
    hasTeamOption: false,
    isTwoWay: isYouth,
    isRookieScale:
      tiered.isRookieScale ?? player.contract.contractType === 'ROOKIE_SCALE',
    twoWayCallUpsUsed: 0,
  };
  return {
    ...player,
    clubId,
    squadTier,
    contract: nextContract,
  };
}

export function createDraftRookieReserveContract(
  overall: number,
  rookieSalary?: number
): PlayerContract {
  const annualWage = round2(
    Math.max(
      RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY,
      rookieSalary ?? calculateRenewalWage(overall, 'RESERVE')
    )
  );
  return {
    annualSalary: annualWage,
    annualWage,
    yearsRemaining: 2,
    tier: 'RESERVE',
    contractType: 'ROOKIE_SCALE',
    yearsWithClub: 0,
    hasTeamOption: false,
    isTwoWay: false,
    isRookieScale: true,
    twoWayCallUpsUsed: 0,
  };
}

export function decideAiReserveOrYouthRollover(
  player: DynastyPlayerEntity,
  tier: SquadTier
): ContractRolloverDecision {
  if (tier === 'YOUTH') {
    if (player.overall >= 70 || player.potential >= 80) {
      return 'PROMOTE_MAIN';
    }
    return 'RELEASE';
  }
  if (tier === 'RESERVE') {
    if (player.overall >= 73) {
      return 'PROMOTE_MAIN';
    }
    if (player.overall >= 60 || player.potential >= 74) {
      return 'EXTEND_RESERVE';
    }
    return 'RELEASE';
  }
  return player.overall >= 68 ? 'PROMOTE_MAIN' : 'RELEASE';
}

export function resolveSingleReserveOrYouthRollover(
  player: DynastyPlayerEntity,
  clubId: string,
  decision: ContractRolloverDecision
): {
  destination: 'MAIN' | 'RESERVE' | 'FREE_AGENT';
  player: DynastyPlayerEntity;
} {
  const currentTier = resolveDynastyPlayerSquadTier(player, true);
  // Kontrak YOUTH tidak bisa diperpanjang sebagai kontrak youth/reserve
  const safeDecision: ContractRolloverDecision =
    currentTier === 'YOUTH' && decision === 'EXTEND_RESERVE'
      ? 'RELEASE'
      : decision;
  const rolled = processEndOfSeasonContractRollover(
    {
      overall: player.overall,
      clubId,
      squadTier: currentTier,
      contract: {
        ...toTieredPlayerContract(player.contract, currentTier),
        yearsRemaining: 1, // memaksa evaluasi jatuh tempo
      },
    },
    safeDecision
  );

  if (rolled.squadTier === 'FREE_AGENT' || !rolled.contract) {
    return {
      destination: 'FREE_AGENT',
      player: {
        ...player,
        clubId: null,
        squadTier: 'FREE_AGENT',
        contract: {
          ...player.contract,
          yearsRemaining: 0,
          isTwoWay: false,
          hasTeamOption: false,
        },
      },
    };
  }

  const synced = syncDynastyPlayerContractWithTier(
    player,
    clubId,
    rolled.squadTier,
    rolled.contract
  );
  return {
    destination: rolled.squadTier === 'MAIN' ? 'MAIN' : 'RESERVE',
    player: synced,
  };
}

export function buildReserveContractFromMain(
  player: DynastyPlayerEntity,
  clubId: string
): DynastyPlayerEntity {
  const annualWage = calculateRenewalWage(player.overall, 'RESERVE');
  return {
    ...player,
    clubId,
    squadTier: 'RESERVE',
    contract: {
      ...player.contract,
      tier: 'RESERVE',
      annualSalary: annualWage,
      annualWage,
      yearsRemaining: Math.max(1, player.contract.yearsRemaining),
      isTwoWay: false,
      hasTeamOption: false,
    },
  };
}

export function applyReserveAndYouthContractRolloverForClub(params: {
  club: ClubEntity;
  isUserClub: boolean;
  decisions?: Record<string, ContractRolloverDecision>;
}): {
  retainedReserveRoster: DynastyPlayerEntity[];
  promotedToMain: DynastyPlayerEntity[];
  expiredFreeAgents: DynastyPlayerEntity[];
  pendingUserReserveDecisions: DynastyPlayerEntity[];
} {
  const { club, isUserClub, decisions = {} } = params;
  const reservePlayers = club.reserveAcademyRoster ?? [];

  const retainedReserveRoster: DynastyPlayerEntity[] = [];
  const promotedToMain: DynastyPlayerEntity[] = [];
  const expiredFreeAgents: DynastyPlayerEntity[] = [];
  const pendingUserReserveDecisions: DynastyPlayerEntity[] = [];

  for (const player of reservePlayers) {
    const currentTier = resolveDynastyPlayerSquadTier(player, true);
    const tieredContract = toTieredPlayerContract(player.contract, currentTier);

    if (tieredContract.yearsRemaining > 1) {
      const decremented = processEndOfSeasonContractRollover({
        overall: player.overall,
        clubId: club.id,
        squadTier: currentTier,
        contract: tieredContract,
      });
      if (decremented.contract) {
        retainedReserveRoster.push(
          syncDynastyPlayerContractWithTier(
            player,
            club.id,
            decremented.squadTier,
            decremented.contract
          )
        );
      }
      continue;
    }

    // Kontrak tepat habis (<= 1 tahun tersisa)
    const explicitDecision = decisions[player.id];
    if (isUserClub && !explicitDecision) {
      pendingUserReserveDecisions.push({
        ...player,
        clubId: club.id,
        squadTier: currentTier,
        contract: {
          ...player.contract,
          yearsRemaining: 0,
        },
      });
      continue;
    }

    const decision =
      explicitDecision ?? decideAiReserveOrYouthRollover(player, currentTier);
    const resolved = resolveSingleReserveOrYouthRollover(
      player,
      club.id,
      decision
    );

    if (resolved.destination === 'MAIN') {
      promotedToMain.push(resolved.player);
    } else if (resolved.destination === 'RESERVE') {
      retainedReserveRoster.push(resolved.player);
    } else {
      expiredFreeAgents.push(resolved.player);
    }
  }

  return {
    retainedReserveRoster,
    promotedToMain,
    expiredFreeAgents,
    pendingUserReserveDecisions,
  };
}
