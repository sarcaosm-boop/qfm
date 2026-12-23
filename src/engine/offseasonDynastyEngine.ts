// ============================================================================
// 6-STAGE OFFSEASON DYNASTY ENGINE (FINANCE, AGING, OPTIONS, DRAFT, FA, NEW SEASON)
// File: src/engine/offseasonDynastyEngine.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
  computePositionAwareOverall,
} from '../types/dynasty';
import {
  CBA_CONSTANTS,
  DraftOrderSlot,
  DraftPickAsset,
  DraftProspect,
  DynastyPlayer,
  FfpSanctionEvaluation,
  FreeAgentListing,
  buildOpenFreeAgentPool,
  buildTwoRoundDraftOrder,
  draftProspectToRoster,
  evaluateClubCapStatus,
  exerciseRookieTeamOption,
  generateAnnualDraftPool,
  pruneExpiredFreeAgentsByAttrition,
  selectBestProspectForAIClub,
  settleLeagueWideLuxuryTaxPool,
  validateSquadSizeCompliance,
} from './cbaCapAndDraftEngine';
import { evaluateEndOfSeasonFfpSanctions } from './balancingAndAntiExploitEngine';
import {
  computeCoachTraitModifiers,
  computePlayerTraitModifiers,
  deriveInitialPlayerTraits,
  deriveInitialPresidentTraits,
  evaluateDynamicTraitEvolution,
  type DynamicTrait,
  type TraitEvolutionEvent,
} from './dynamicTraitsAndSalaryEngine';
import { aggregateCatalogEffectsForIds } from '../data/masterTraits100Catalog';
import type {
  ClubSeasonTraitTracking,
  SeasonAwardsResult,
} from './seasonEngine';
import {
  SQUAD_QUOTA_RULES,
  computePlayerRetirementProbability,
  evolveReservePlayerProportional,
  normalizeUnifiedFirstAndReserveSquads,
  partitionReserveAndYouthRoster,
} from './squadAndStatsCoreEngine';
import {
  applyReserveAndYouthContractRolloverForClub,
  buildReserveContractFromMain,
  calculatePromotedYouthWage,
  calculateRenewalWage,
  createDraftRookieReserveContract,
  processEndOfSeasonContractRollover,
  resolveSingleReserveOrYouthRollover,
  type ContractRolloverDecision,
  type SquadTier,
  type TieredPlayerContract,
} from './contractRolloverEngine';

export {
  buildReserveContractFromMain,
  calculatePromotedYouthWage,
  calculateRenewalWage,
  createDraftRookieReserveContract,
  processEndOfSeasonContractRollover,
  resolveSingleReserveOrYouthRollover,
  type ContractRolloverDecision,
  type SquadTier,
  type TieredPlayerContract,
};

export type OffseasonPhaseStep =
  | 'FINANCE_AND_AWARDS'
  | 'AGING_AND_DEVELOPMENT'
  | 'TEAM_OPTIONS_AND_EXPIRATIONS'
  | 'ROOKIE_DRAFT_NIGHT'
  | 'BIRD_RIGHTS_AND_FREE_AGENCY'
  | 'PRESEASON_AUDIT_AND_KICKOFF';

export interface SeasonAwardsSummary {
  seasonYear: number;
  championClubId: string;
  championClubName: string;
  playerOfTheSeason: { playerName: string; clubName: string; avgRating: number };
  rookieOfTheYear: { playerName: string; clubName: string; avgRating: number };
  goldenBoot: { playerName: string; clubName: string; goals: number };
  goldenGlove: { playerName: string; clubName: string; cleanSheets: number };
  fullAwards?: SeasonAwardsResult;
}

export interface PlayerProgressionReportItem {
  playerId: string;
  playerName: string;
  ageAfter: number;
  position: TacticalPosition;
  oldOverall: number;
  newOverall: number;
  potential: number;
  statusTag:
    | 'NAIK_PESAT'
    | 'BERKEMBANG'
    | 'STABIL'
    | 'MENURUN'
    | 'PENSIUN'
    | 'LULUS_ACADEMY';
}

export interface OffseasonWizardState {
  isActive: boolean;
  completedSeasonYear: number;
  nextSeasonYear: number;
  currentStep: OffseasonPhaseStep;
  awardsSummary: SeasonAwardsSummary;
  userFinancialSummary: {
    tvAndPrizeIncome: number;
    taxRebateIncome: number;
    payrollDeducted: number;
    luxuryTaxPaid: number;
    floorShortfallPaid: number;
    deadCapCleared?: number;
    closingTreasuryCash: number;
    secondApronPickFrozen: boolean;
    ffpEvaluation?: FfpSanctionEvaluation;
  };
  userProgressionLogs: PlayerProgressionReportItem[];
  pendingTeamOptionPlayers: DynastyPlayerEntity[];
  userExpiringBirdPlayers: DynastyPlayerEntity[];
  pendingReserveRolloverPlayers?: DynastyPlayerEntity[];
  draftOrderSlots: DraftOrderSlot[];
  currentDraftPickIndex: number; // 0 - 39
  availableDraftProspects: DraftProspect[];
  draftHistoryLog: Array<{
    pickNumber: number;
    round: 1 | 2;
    clubName: string;
    prospectName: string;
    position: string;
    overall: number;
    potential: number;
  }>;
  freeAgencyWave: 1 | 2 | 3;
  openFreeAgentPool: FreeAgentListing[];
  traitEvolutionEvents?: TraitEvolutionEvent[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getSectorGroup(pos: TacticalPosition): 'GK' | 'DEF' | 'MID' | 'FWD' {
  if (pos === 'GK') return 'GK';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
    return 'DEF';
  }
  if (pos === 'CDM' || pos === 'CM' || pos === 'CAM') return 'MID';
  return 'FWD';
}

function toLegacyDynastyPlayer(player: DynastyPlayerEntity): DynastyPlayer {
  return {
    id: player.id,
    name: player.name,
    age: player.age,
    position: player.primaryPosition,
    overall: player.overall,
    potential: player.potential,
    stamina: player.stamina,
    contract: player.contract,
    traits: player.traits,
  };
}

function toLegacyRoster(roster: DynastyPlayerEntity[]): DynastyPlayer[] {
  return roster.map(toLegacyDynastyPlayer);
}

function pickUniqueShirtNumber(
  roster: DynastyPlayerEntity[],
  preferred: number
): number {
  const used = new Set(roster.map((p) => p.shirtNumber));
  const clampedPref = Math.max(1, Math.min(99, preferred));
  if (!used.has(clampedPref)) return clampedPref;
  for (let n = 1; n <= 99; n += 1) {
    if (!used.has(n)) return n;
  }
  return clampedPref;
}

const YOUTH_INTAKE_FIRST_NAMES = [
  'Arjun', 'Mateo', 'Liam', 'Noah', 'Sora', 'Kael', 'Dante', 'Rafael', 'Yusuf', 'Theo',
  'Lukas', 'Enzo', 'Bima', 'Niko', 'Julian', 'Tariq', 'Elias', 'Hugo', 'Felix', 'Rayan',
];
const YOUTH_INTAKE_LAST_NAMES = [
  'Pratama', 'Vargas', 'Kovacs', 'Lindqvist', 'Tanaka', 'Moreira', 'Alves', 'Bauer', 'Diallo', 'Haddad',
  'Novak', 'Serrano', 'Santoso', 'Keller', 'Rossi', 'Mendes', 'Vega', 'Sato', 'Ndiaye', 'Costa',
];
const YOUTH_INTAKE_POSITIONS: TacticalPosition[] = [
  'GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST',
];

function buildYouthProspectEntity(
  club: ClubEntity,
  seasonYear: number,
  idx: number,
  existingRoster: DynastyPlayerEntity[],
  forcedPosition?: TacticalPosition
): DynastyPlayerEntity {
  const hash = Array.from(`${club.id}_${seasonYear}_${idx}`).reduce(
    (acc, ch) => (acc * 33 + ch.charCodeAt(0)) % 9973,
    17
  );
  const pos = forcedPosition ?? YOUTH_INTAKE_POSITIONS[hash % YOUTH_INTAKE_POSITIONS.length];
  const fn = YOUTH_INTAKE_FIRST_NAMES[hash % YOUTH_INTAKE_FIRST_NAMES.length];
  const ln = YOUTH_INTAKE_LAST_NAMES[(hash * 7 + idx) % YOUTH_INTAKE_LAST_NAMES.length];
  const age = 17 + (hash % 2); // U-18 / U-19
  const devBoost = Math.round(((club.coach?.playerDevelopment ?? 72) - 70) / 8);
  const overall = Math.max(54, Math.min(68, 56 + (hash % 9) + Math.max(0, devBoost)));
  const potential = Math.max(overall + 10, Math.min(91, 74 + (hash % 15) + Math.max(0, devBoost)));
  const attr = (offset: number) => Math.max(38, Math.min(88, overall + offset));
  const id = `yth_${club.id}_${seasonYear}_${idx}_${hash}`;
  return {
    id,
    name: `${fn} ${ln}`,
    age,
    clubId: club.id,
    squadTier: 'YOUTH',
    shirtNumber: pickUniqueShirtNumber(existingRoster, 60 + idx),
    primaryPosition: pos,
    secondaryPositions: [],
    attributes: {
      pace: attr(pos === 'LW' || pos === 'RW' ? 5 : 1),
      shooting: attr(pos === 'ST' ? 5 : -3),
      passing: attr(pos === 'CM' || pos === 'CAM' ? 4 : 0),
      dribbling: attr(pos === 'LW' || pos === 'RW' || pos === 'CAM' ? 4 : 0),
      defending: attr(pos === 'CB' || pos === 'CDM' ? 5 : -5),
      physical: attr(-2),
      vision: attr(pos === 'CAM' || pos === 'CM' ? 4 : 0),
      heading: attr(pos === 'CB' || pos === 'ST' ? 3 : -2),
      goalkeeping: pos === 'GK' ? overall + 2 : 18,
    },
    overall,
    potential,
    stamina: 95,
    injuryMatchesRemaining: 0,
    yellowCardsAccumulated: 0,
    suspendedMatchesRemaining: 0,
    seasonStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
    reserveStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
    contract: {
      tier: 'YOUTH',
      annualSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
      annualWage: CBA_CONSTANTS.TWO_WAY_SALARY,
      yearsRemaining: 1 + (hash % 2),
      contractType: 'TWO_WAY',
      yearsWithClub: 0,
      hasTeamOption: false,
      isTwoWay: true,
    },
    traits: deriveInitialPlayerTraits({
      id,
      name: `${fn} ${ln}`,
      age,
      overall,
      potential,
      primaryPosition: pos,
      yearsWithClub: 0,
    }),
  };
}

export function generatePreseasonYouthIntakeForClub(
  club: ClubEntity,
  seasonYear: number
): DynastyPlayerEntity[] {
  const existingReserveAndYouth = club.reserveAcademyRoster ?? [];
  const { youth } = partitionReserveAndYouthRoster(existingReserveAndYouth);
  const targetMin = SQUAD_QUOTA_RULES.YOUTH.min;
  const maxYouth = SQUAD_QUOTA_RULES.YOUTH.max;
  const baseBatch = 2 + (Array.from(club.id).reduce((a, c) => a + c.charCodeAt(0), seasonYear) % 2); // 2-3 prospek/musim
  const neededForMin = Math.max(0, targetMin - youth.length);
  const slotsAvailable = Math.max(0, maxYouth - youth.length);
  const spawnCount = Math.min(slotsAvailable, Math.max(baseBatch, neededForMin));
  const generated: DynastyPlayerEntity[] = [];
  for (let i = 0; i < spawnCount; i += 1) {
    const needsGk =
      i === 0 && !youth.some((p) => p.primaryPosition === 'GK');
    generated.push(
      buildYouthProspectEntity(
        club,
        seasonYear,
        i + 1,
        [...club.roster, ...existingReserveAndYouth, ...generated],
        needsGk ? 'GK' : undefined
      )
    );
  }
  return generated;
}

/**
 * 1. INISIALISASI OFFSEASON SETELAH PEKAN 38: PENYELESAIAN KEUANGAN LIGA & PENGHARGAAN
 */
export function startOffseasonSettlement(params: {
  completedSeasonYear: number;
  clubsOrderedByFinalStandings: ClubEntity[]; // Indeks 0 = Juara (Rank 1) ... Indeks 19 = Rank 20
  userClubId: string;
  canonicalAwards?: SeasonAwardsResult;
  standingsBonusAlreadyCredited?: boolean;
  weeklyPayrollAlreadyPaidClubIds?: string[];
  standingsBonusByClubId?: Record<string, number>;
}): {
  updatedClubs: ClubEntity[];
  wizardState: OffseasonWizardState;
} {
  const {
    completedSeasonYear,
    clubsOrderedByFinalStandings,
    userClubId,
    canonicalAwards,
    standingsBonusAlreadyCredited = false,
    weeklyPayrollAlreadyPaidClubIds = [],
    standingsBonusByClubId = {},
  } = params;
  const nextSeasonYear = completedSeasonYear + 1;

  // A. Hitung Penghargaan Akhir Musim (utamakan canonicalAwards agar 100% sinkron dengan Hall of Fame)
  let bestPlayer = { playerName: '-', clubName: '-', avgRating: 0, score: -1 };
  let bestRookie = { playerName: '-', clubName: '-', avgRating: 0, score: -1 };
  let topScorer = { playerName: '-', clubName: '-', goals: -1, per90: -1 };
  let topKeeper = { playerName: '-', clubName: '-', cleanSheets: -1, apps: -1 };

  if (canonicalAwards) {
    const findAvgRatingFromEntity = (playerId: string): number => {
      for (const c of clubsOrderedByFinalStandings) {
        const p = c.roster.find((r) => r.id === playerId);
        if (p && (p.seasonStats?.appearances ?? 0) > 0) {
          return round2(p.seasonStats?.averageRating ?? 6.5);
        }
      }
      return 0;
    };
    bestPlayer = {
      playerName: canonicalAwards.ballonDor.playerName,
      clubName: canonicalAwards.ballonDor.clubName,
      avgRating: findAvgRatingFromEntity(canonicalAwards.ballonDor.playerId),
      score: Number(canonicalAwards.ballonDor.metricValue) || 0,
    };
    bestRookie = {
      playerName: canonicalAwards.youngPlayerOfSeason.playerName,
      clubName: canonicalAwards.youngPlayerOfSeason.clubName,
      avgRating: findAvgRatingFromEntity(
        canonicalAwards.youngPlayerOfSeason.playerId
      ),
      score: Number(canonicalAwards.youngPlayerOfSeason.metricValue) || 0,
    };
    topScorer = {
      playerName: canonicalAwards.goldenBoot.playerName,
      clubName: canonicalAwards.goldenBoot.clubName,
      goals: Number(canonicalAwards.goldenBoot.metricValue) || 0,
      per90: 0,
    };
    topKeeper = {
      playerName: canonicalAwards.goldenGlove.playerName,
      clubName: canonicalAwards.goldenGlove.clubName,
      cleanSheets: Number(canonicalAwards.goldenGlove.metricValue) || 0,
      apps: canonicalAwards.goldenGlove.appearances ?? 0,
    };
  } else {
    clubsOrderedByFinalStandings.forEach((club, rankIdx) => {
      const rankBonus = (20 - rankIdx) * 0.04;
      for (const p of club.roster) {
        const apps = p.seasonStats?.appearances ?? 0;
        const rating = apps > 0 ? p.seasonStats?.averageRating ?? 6.0 : 0;
        const goals = p.seasonStats?.goals ?? 0;
        const cs = p.seasonStats?.cleanSheets ?? 0;
        const mins = Math.max(apps * 80, 1);

        if (apps >= 15) {
          const mvpScore = rating + rankBonus + goals * 0.02;
          if (mvpScore > bestPlayer.score) {
            bestPlayer = {
              playerName: p.name,
              clubName: club.name,
              avgRating: round2(rating),
              score: mvpScore,
            };
          }
          if (p.age <= 21 && mvpScore > bestRookie.score) {
            bestRookie = {
              playerName: p.name,
              clubName: club.name,
              avgRating: round2(rating),
              score: mvpScore,
            };
          }
        }

        const per90 = (goals * 90) / mins;
        if (
          goals > topScorer.goals ||
          (goals === topScorer.goals && apps >= 15 && per90 > topScorer.per90)
        ) {
          topScorer = {
            playerName: p.name,
            clubName: club.name,
            goals,
            per90,
          };
        }
        if (
          p.primaryPosition === 'GK' &&
          apps >= 10 &&
          (cs > topKeeper.cleanSheets ||
            (cs === topKeeper.cleanSheets && apps > topKeeper.apps))
        ) {
          topKeeper = {
            playerName: p.name,
            clubName: club.name,
            cleanSheets: cs,
            apps,
          };
        }
      }
    });
  }

  // B. Penyelesaian Keuangan Seluruh 20 Klub (TV Prize + Pembagian Luxury Tax Pool)
  const capSnapshots = clubsOrderedByFinalStandings.map((club, idx) => {
    const cap = evaluateClubCapStatus(
      toLegacyRoster(club.roster),
      club.finances
    );
    return {
      clubId: club.id,
      totalCapPayroll: cap.totalCapPayroll,
      finalRank: idx + 1,
    };
  });

  const taxSettlementMap = settleLeagueWideLuxuryTaxPool(capSnapshots);

  let userSummary: OffseasonWizardState['userFinancialSummary'] = {
    tvAndPrizeIncome: 0,
    taxRebateIncome: 0,
    payrollDeducted: 0,
    luxuryTaxPaid: 0,
    floorShortfallPaid: 0,
    deadCapCleared: 0,
    closingTreasuryCash: 0,
    secondApronPickFrozen: false,
  };

  const updatedClubs = clubsOrderedByFinalStandings.map((club) => {
    const cap = evaluateClubCapStatus(
      toLegacyRoster(club.roster),
      club.finances
    );
    const settlement = taxSettlementMap[club.id] ?? {
      taxPaid: 0,
      taxRebateReceived: 0,
      tvPrize: 25,
    };

    const isSecondApronFrozen =
      cap.totalCapPayroll > CBA_CONSTANTS.SECOND_APRON;

    // Tandai 1st Round Pick tahun depan jika klub melanggar Second Apron
    const updatedPicks: DraftPickAsset[] = club.finances.draftPicks.map((pk) =>
      pk.seasonYear === nextSeasonYear && pk.round === 1 && isSecondApronFrozen
        ? { ...pk, frozenToEndOfRound: true }
        : pk
    );

    // Tambahkan hak pilih baru untuk 2 musim ke depan (nextSeasonYear + 1)
    const futureSeason = nextSeasonYear + 1;
    const hasFutureR1 = updatedPicks.some(
      (pk) =>
        pk.seasonYear === futureSeason &&
        pk.round === 1 &&
        pk.originalClubId === club.id
    );
    const hasFutureR2 = updatedPicks.some(
      (pk) =>
        pk.seasonYear === futureSeason &&
        pk.round === 2 &&
        pk.originalClubId === club.id
    );
    if (!hasFutureR1) {
      updatedPicks.push({
        id: `pick_${futureSeason}_r1_${club.id}`,
        seasonYear: futureSeason,
        round: 1,
        originalClubId: club.id,
        originalClubName: club.name,
      });
    }
    if (!hasFutureR2) {
      updatedPicks.push({
        id: `pick_${futureSeason}_r2_${club.id}`,
        seasonYear: futureSeason,
        round: 2,
        originalClubId: club.id,
        originalClubName: club.name,
      });
    }

    const payrollAlreadyPaid = weeklyPayrollAlreadyPaidClubIds.includes(club.id);
    const payrollDeductedAmount = payrollAlreadyPaid ? 0 : cap.totalCapPayroll;
    const prizeCreditAmount = standingsBonusAlreadyCredited
      ? 0
      : settlement.tvPrize;
    const displayedPrizeAmount =
      standingsBonusByClubId[club.id] ?? settlement.tvPrize;

    const netDelta = round2(
      prizeCreditAmount +
        settlement.taxRebateReceived -
        payrollDeductedAmount -
        settlement.taxPaid -
        cap.floorShortfall
    );
    const closingCashBeforeFfp = round2(
      Math.max(-150.0, club.finances.treasuryCash + netDelta)
    );

    const ffpResult = evaluateEndOfSeasonFfpSanctions({
      club,
      completedSeasonYear,
      standingsBonusMillions: displayedPrizeAmount,
      closingTreasuryCashBeforeFfp: closingCashBeforeFfp,
    });
    const ffpEvaluation = ffpResult.evaluation;
    const ffpFine = round2(ffpEvaluation.bonusFineMillions);
    const closingCash = round2(Math.max(-150.0, closingCashBeforeFfp - ffpFine));

    if (club.id === userClubId) {
      userSummary = {
        tvAndPrizeIncome: round2(displayedPrizeAmount),
        taxRebateIncome: settlement.taxRebateReceived,
        payrollDeducted: round2(payrollDeductedAmount),
        luxuryTaxPaid: settlement.taxPaid,
        floorShortfallPaid: cap.floorShortfall,
        deadCapCleared: round2(club.finances.deadCapPenalty ?? 0),
        closingTreasuryCash: closingCash,
        secondApronPickFrozen: isSecondApronFrozen,
        ffpEvaluation,
      };
    }

    const carriedDeadCap = round2(club.finances.stretchedDeadCapNextSeason ?? 0);
    const nextFanaticism = Math.max(
      15,
      Math.min(100, (club.supporterFanaticism ?? 65) + ffpEvaluation.popularityDelta)
    );
    const nextMood = club.atmosphere
      ? {
          ...club.atmosphere,
          supporterMood: Math.max(
            15,
            Math.min(100, (club.atmosphere.supporterMood ?? 65) + ffpEvaluation.popularityDelta)
          ),
        }
      : club.atmosphere;

    const newLedgerEntries = [
      {
        week: 38,
        label: `Penyelesaian Akhir Musim ${completedSeasonYear}`,
        amount: netDelta,
      },
      ...(ffpFine > 0
        ? [
            {
              week: 38,
              label: `Denda FFP Musim ${completedSeasonYear} (${ffpEvaluation.status})`,
              amount: -ffpFine,
            },
          ]
        : []),
    ];

    return {
      ...club,
      supporterFanaticism: nextFanaticism,
      atmosphere: nextMood,
      finances: {
        ...club.finances,
        treasuryCash: closingCash,
        deadCapPenalty: carriedDeadCap,
        stretchedDeadCapNextSeason: 0,
        mleRemaining: CBA_CONSTANTS.MLE_NON_TAXPAYER,
        isHardCappedAtFirstApron: false,
        secondApronPickFrozen: isSecondApronFrozen,
        seasonTicketRevenue: 0,
        seasonCommercialRevenue: 0,
        seasonTransferSpendMillions: 0,
        seasonTransferSalesMillions: 0,
        seasonPrizeAndTaxShare: round2(
          settlement.tvPrize + settlement.taxRebateReceived
        ),
        ffpSeasonHistory: ffpResult.updatedHistory,
        activeFfpSanction: ffpEvaluation.transferSanctionNextSeason,
        ffpSanctionSeasonYear:
          ffpEvaluation.transferSanctionNextSeason !== 'NONE'
            ? nextSeasonYear
            : undefined,
        ffpDraftDropPositions: ffpEvaluation.round1DraftDropPositions,
        lastFfpEvaluation: ffpEvaluation,
        draftPicks: updatedPicks,
        ledgerHistory: [
          ...(club.finances.ledgerHistory ?? []),
          ...newLedgerEntries,
        ].slice(-30),
      },
    };
  });

  const champion = clubsOrderedByFinalStandings[0];

  return {
    updatedClubs,
    wizardState: {
      isActive: true,
      completedSeasonYear,
      nextSeasonYear,
      currentStep: 'FINANCE_AND_AWARDS',
      awardsSummary: {
        seasonYear: completedSeasonYear,
        championClubId:
          canonicalAwards?.clubAwards.champion.clubId ||
          champion?.id ||
          userClubId,
        championClubName:
          canonicalAwards?.clubAwards.champion.clubName ||
          champion?.name ||
          '-',
        playerOfTheSeason: {
          playerName: bestPlayer.playerName,
          clubName: bestPlayer.clubName,
          avgRating: bestPlayer.avgRating,
        },
        rookieOfTheYear: {
          playerName: bestRookie.playerName,
          clubName: bestRookie.clubName,
          avgRating: bestRookie.avgRating,
        },
        goldenBoot: {
          playerName: topScorer.playerName,
          clubName: topScorer.clubName,
          goals: Math.max(0, topScorer.goals),
        },
        goldenGlove: {
          playerName: topKeeper.playerName,
          clubName: topKeeper.clubName,
          cleanSheets: Math.max(0, topKeeper.cleanSheets),
        },
        fullAwards: canonicalAwards,
      },
      userFinancialSummary: userSummary,
      userProgressionLogs: [],
      pendingTeamOptionPlayers: [],
      userExpiringBirdPlayers: [],
      draftOrderSlots: [],
      currentDraftPickIndex: 0,
      availableDraftProspects: [],
      draftHistoryLog: [],
      freeAgencyWave: 1,
      openFreeAgentPool: [],
      traitEvolutionEvents: [],
    },
  };
}

/**
 * 2. TAHAP AGING +1 TAHUN, PERKEMBANGAN OVR/POT, KELULUSAN AKADEMI U-21, EVOLUSI SIFAT & PENSIUN
 */
export function runLeagueAgingAndDevelopmentStep(params: {
  clubs: ClubEntity[];
  userClubId: string;
  wizardState: OffseasonWizardState;
  seasonTraitTrackingByClubId?: Record<string, ClubSeasonTraitTracking>;
}): {
  updatedClubs: ClubEntity[];
  updatedWizard: OffseasonWizardState;
} {
  const { clubs, userClubId, wizardState, seasonTraitTrackingByClubId = {} } =
    params;
  const userLogs: PlayerProgressionReportItem[] = [];
  let userEvolutionEvents: TraitEvolutionEvent[] = [];

  const updatedClubs = clubs.map((club, clubIdx) => {
    const devBoost = (club.coach?.playerDevelopment ?? 75) >= 82 ? 1 : 0;
    const coachTraits: DynamicTrait[] = club.coach?.traits ?? [];
    const coachMod = computeCoachTraitModifiers({
      coachTraits,
      isBigMatchOrDerby: false,
      isLeadingAtHalfTime: false,
      isHomeMatch: true,
    });
    const mentorSectors = new Set(
      club.roster
        .filter((p) =>
          (p.traits ?? []).some(
            (t) => t.id === 'SENIOR_MENTOR' || t.id === 'PLT_37'
          )
        )
        .map((p) => getSectorGroup(p.primaryPosition))
    );

    const tracking = seasonTraitTrackingByClubId[club.id];
    const presTraits: DynamicTrait[] =
      club.presidentTraits && club.presidentTraits.length > 0
        ? club.presidentTraits
        : deriveInitialPresidentTraits({
            clubId: club.id,
            presidentName: club.presidentName,
            marketTier: club.marketTier,
            fanaticism: club.supporterFanaticism,
          });

    const playerTrackingStats: Record<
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
    > = {};

    for (const p of club.roster) {
      const tracked = tracking?.playerStats?.[p.id];
      const apps = p.seasonStats?.appearances ?? 0;
      const goals = p.seasonStats?.goals ?? 0;
      playerTrackingStats[p.id] = {
        bigMatchGoals:
          tracked?.bigMatchGoals ?? (goals >= 14 ? 3 : goals >= 8 ? 2 : 0),
        seasonRedCards: tracked?.seasonRedCards ?? 0,
        seasonYellowCards: tracked?.seasonYellowCards ?? p.yellowCardsAccumulated,
        seasonInjuries: tracked?.seasonInjuries ?? 0,
        cleanCardStreakMatches:
          tracked?.cleanCardStreakMatches ??
          (apps >= 15 && p.yellowCardsAccumulated <= 1 ? 15 : Math.min(10, apps)),
        injuryFreeStreakMatches:
          tracked?.injuryFreeStreakMatches ??
          (apps >= 20 && p.injuryMatchesRemaining === 0 ? 20 : Math.min(15, apps)),
        consecutiveStartsWithHighMorale:
          tracked?.consecutiveStartsWithHighMorale ??
          (apps >= 18 && club.atmosphere.squadMorale >= 70 ? 10 : 0),
      };
    }

    const capSnap = evaluateClubCapStatus(
      toLegacyRoster(club.roster),
      club.finances
    );
    const evolutionRes = evaluateDynamicTraitEvolution({
      seasonYear: wizardState.completedSeasonYear,
      club,
      presidentTraits: presTraits,
      coachTraits,
      playerTrackingStats,
      coachTrackingStats: tracking?.coachStats ?? {
        winsVsEliteClubs: clubIdx < 5 ? 3 : 1,
        calmPressResponsesStreak: club.atmosphere.boardConfidence >= 72 ? 5 : 2,
        aggressivePressResponsesCount: 0,
      },
      presidentTrackingStats: tracking?.presidentStats ?? {
        consecutiveProfitableCompliantSeasons:
          capSnap.totalCapPayroll <= CBA_CONSTANTS.LUXURY_TAX_LINE &&
          club.finances.treasuryCash >= 20
            ? 2
            : 0,
        seasonsAboveBoardTarget: club.atmosphere.boardConfidence >= 78 ? 2 : 0,
      },
    });

    if (club.id === userClubId) {
      userEvolutionEvents = evolutionRes.evolutionEvents;
    }

    const nextRoster: DynastyPlayerEntity[] = [];

    for (const player of club.roster) {
      const nextAge = player.age + 1;
      const oldOvr = player.overall;

      // Cek pensiun realistis berbasis usia & menit bermain (pemain 32+ jarang main jauh lebih mungkin pensiun)
      const retirementEval = computePlayerRetirementProbability({
        player,
        totalSeasonLeagueMatches: 38,
      });
      if (retirementEval.shouldRetire && club.roster.length > 18) {
        if (club.id === userClubId) {
          userLogs.push({
            playerId: player.id,
            playerName: player.name,
            ageAfter: nextAge,
            position: player.primaryPosition,
            oldOverall: oldOvr,
            newOverall: oldOvr,
            potential: player.potential,
            statusTag: 'PENSIUN',
          });
        }
        continue;
      }

      const evolvedTraits =
        evolutionRes.updatedPlayerTraitsMap[player.id] ?? player.traits ?? [];
      const playerTraitMod = computePlayerTraitModifiers({
        playerTraits: evolvedTraits,
        currentStamina: player.stamina,
        isBigMatchOrDerby: false,
      });
      const mentorBonus =
        player.age <= 21 &&
        mentorSectors.has(getSectorGroup(player.primaryPosition))
          ? 1.15
          : 1.0;

      let ovrDelta = 0;
      let statusTag: PlayerProgressionReportItem['statusTag'] = 'STABIL';

      const presYouthMult = aggregateCatalogEffectsForIds(
        presTraits.map((t) => t.id)
      ).youthGrowthMultiplier;

      if (nextAge <= 23 && oldOvr < player.potential) {
        const gap = player.potential - oldOvr;
        const youthCoachFactor = nextAge <= 21 ? coachMod.youthGrowthMult * presYouthMult : 1.0;
        const growthRate =
          0.26 *
          youthCoachFactor *
          playerTraitMod.trainingGrowthMult *
          mentorBonus;
        ovrDelta = Math.min(
          gap,
          Math.max(1, Math.ceil(gap * growthRate) + devBoost)
        );
        statusTag = ovrDelta >= 3 ? 'NAIK_PESAT' : 'BERKEMBANG';
      } else if (nextAge <= 25 && oldOvr < player.potential) {
        const gap = player.potential - oldOvr;
        ovrDelta =
          playerTraitMod.trainingGrowthMult > 1.1 && gap >= 2 ? 2 : 1;
        statusTag = 'BERKEMBANG';
      } else if (nextAge >= 31) {
        ovrDelta = nextAge >= 34 ? -2 : -1;
        statusTag = 'MENURUN';
      }

      // Sesuaikan atribut secara proporsional
      const attrShift = (val: number, delta: number) =>
        Math.max(40, Math.min(99, val + delta));

      const updatedAttributes = {
        ...player.attributes,
        pace: attrShift(
          player.attributes.pace,
          nextAge >= 31 ? ovrDelta - 1 : ovrDelta
        ),
        physical: attrShift(
          player.attributes.physical,
          nextAge >= 31 ? ovrDelta - 1 : ovrDelta
        ),
        shooting: attrShift(
          player.attributes.shooting,
          nextAge <= 25 ? ovrDelta : 0
        ),
        passing: attrShift(
          player.attributes.passing,
          nextAge <= 25 ? ovrDelta : 0
        ),
        dribbling: attrShift(
          player.attributes.dribbling,
          nextAge <= 25 ? ovrDelta : 0
        ),
        defending: attrShift(
          player.attributes.defending,
          nextAge <= 25 ? ovrDelta : 0
        ),
        vision: attrShift(
          player.attributes.vision,
          nextAge <= 27 ? Math.max(0, ovrDelta) : 0
        ),
        heading: attrShift(
          player.attributes.heading,
          nextAge <= 25 ? ovrDelta : 0
        ),
        goalkeeping: attrShift(
          player.attributes.goalkeeping,
          player.primaryPosition === 'GK' ? ovrDelta : 0
        ),
      };

      const recomputedOvr = computePositionAwareOverall(
        player.primaryPosition,
        updatedAttributes
      );
      const finalOvr = Math.max(
        50,
        Math.min(98, Math.max(oldOvr + ovrDelta, recomputedOvr))
      );

      // Pemain Akademi U-21 yang berusia >= 22 otomatis lulus menjadi kontrak standar habis masa berlaku
      const graduatedFromTwoWay = player.contract.isTwoWay && nextAge >= 22;
      if (graduatedFromTwoWay) {
        statusTag = 'LULUS_ACADEMY';
      }

      if (club.id === userClubId && (ovrDelta !== 0 || graduatedFromTwoWay)) {
        userLogs.push({
          playerId: player.id,
          playerName: player.name,
          ageAfter: nextAge,
          position: player.primaryPosition,
          oldOverall: oldOvr,
          newOverall: finalOvr,
          potential: player.potential,
          statusTag,
        });
      }

      nextRoster.push({
        ...player,
        age: nextAge,
        attributes: updatedAttributes,
        overall: finalOvr,
        stamina: 96,
        injuryMatchesRemaining: 0,
        yellowCardsAccumulated: 0,
        suspendedMatchesRemaining: 0,
        traits: evolvedTraits,
        seasonStats: {
          appearances: 0,
          goals: 0,
          assists: 0,
          cleanSheets: 0,
          averageRating: 6.5,
        },
        contract: {
          ...player.contract,
          yearsWithClub: player.contract.yearsWithClub + 1,
          isTwoWay: graduatedFromTwoWay ? false : player.contract.isTwoWay,
          yearsRemaining: graduatedFromTwoWay
            ? 1
            : player.contract.yearsRemaining,
          twoWayCallUpsUsed: 0,
        },
      });
    }

    const nextReserveRoster: DynastyPlayerEntity[] = (
      club.reserveAcademyRoster ?? []
    )
      .map((resPlayer): DynastyPlayerEntity | null => {
        const retirementCheck = computePlayerRetirementProbability({
          player: resPlayer,
          totalSeasonLeagueMatches: 38,
        });
        if (retirementCheck.shouldRetire) {
          return null;
        }
        const evolved = evolveReservePlayerProportional({
          player: resPlayer,
          coachDevelopmentRating: club.coach?.playerDevelopment ?? 72,
        });
        return {
          ...evolved.updatedPlayer,
          age: resPlayer.age + 1,
          stamina: 96,
          reserveStats: {
            appearances: 0,
            goals: 0,
            assists: 0,
            cleanSheets: 0,
            averageRating: 6.5,
          },
          contract: {
            ...evolved.updatedPlayer.contract,
            yearsWithClub: evolved.updatedPlayer.contract.yearsWithClub + 1,
            isTwoWay:
              resPlayer.squadTier === 'YOUTH' ||
              evolved.updatedPlayer.contract.tier === 'YOUTH',
          },
        };
      })
      .filter((p): p is DynastyPlayerEntity => p !== null);

    const youthIntakeBatch = generatePreseasonYouthIntakeForClub(
      { ...club, roster: nextRoster, reserveAcademyRoster: nextReserveRoster },
      wizardState.nextSeasonYear
    );

    const unifiedClub = normalizeUnifiedFirstAndReserveSquads({
      ...club,
      presidentTraits: evolutionRes.updatedPresidentTraits,
      coach: club.coach
        ? {
            ...club.coach,
            traits: evolutionRes.updatedCoachTraits,
          }
        : null,
      roster: nextRoster,
      reserveAcademyRoster: [...nextReserveRoster, ...youthIntakeBatch],
    });
    return unifiedClub;
  });

  return {
    updatedClubs,
    updatedWizard: {
      ...wizardState,
      currentStep: 'AGING_AND_DEVELOPMENT',
      userProgressionLogs: userLogs,
      traitEvolutionEvents: userEvolutionEvents,
    },
  };
}

/**
 * 3. TAHAP KONTRAK HABIS & PENYARINGAN TEAM OPTION PEMAIN ROOKIE SCALE
 */
export function evaluateContractExpirationsStep(params: {
  clubs: ClubEntity[];
  userClubId: string;
  wizardState: OffseasonWizardState;
}): {
  updatedClubs: ClubEntity[];
  updatedWizard: OffseasonWizardState;
  leagueExpiredFreeAgents: DynastyPlayerEntity[];
} {
  const { clubs, userClubId, wizardState } = params;
  const pendingTeamOptions: DynastyPlayerEntity[] = [];
  const userExpiringBird: DynastyPlayerEntity[] = [];
  const pendingReserveRollovers: DynastyPlayerEntity[] = [];
  const leagueExpiredFreeAgents: DynastyPlayerEntity[] = [];

  const updatedClubs = clubs.map((club) => {
    const retainedRoster: DynastyPlayerEntity[] = [];

    for (const player of club.roster) {
      const remainingAfterDecrement = player.contract.yearsRemaining - 1;

      if (remainingAfterDecrement > 0) {
        retainedRoster.push({
          ...player,
          clubId: club.id,
          squadTier: player.contract.isTwoWay ? 'YOUTH' : 'MAIN',
          contract: {
            ...player.contract,
            yearsRemaining: remainingAfterDecrement,
          },
        });
        continue;
      }

      // Kontrak tepat habis (remainingAfterDecrement <= 0)
      if (player.contract.hasTeamOption) {
        if (club.id === userClubId) {
          pendingTeamOptions.push({
            ...player,
            clubId: club.id,
            squadTier: player.contract.isTwoWay ? 'YOUTH' : 'MAIN',
            contract: { ...player.contract, yearsRemaining: 0 },
          });
        } else {
          // Klub AI otomatis mengaktifkan Team Option jika OVR >= 69
          if (player.overall >= 69) {
            const optionRes = exerciseRookieTeamOption({
              playerId: player.id,
              roster: [toLegacyDynastyPlayer(player)],
            });
            const exercised = optionRes.updatedRoster[0];
            retainedRoster.push({
              ...player,
              clubId: club.id,
              squadTier: 'MAIN',
              contract: exercised.contract,
            });
          } else {
            leagueExpiredFreeAgents.push({
              ...player,
              clubId: null,
              squadTier: 'FREE_AGENT',
            });
          }
        }
      } else {
        if (club.id === userClubId) {
          userExpiringBird.push({
            ...player,
            clubId: club.id,
            squadTier: player.contract.isTwoWay ? 'YOUTH' : 'MAIN',
            contract: { ...player.contract, yearsRemaining: 0 },
          });
        } else {
          leagueExpiredFreeAgents.push({
            ...player,
            clubId: null,
            squadTier: 'FREE_AGENT',
          });
        }
      }
    }

    const reserveRollover = applyReserveAndYouthContractRolloverForClub({
      club,
      isUserClub: club.id === userClubId,
    });
    if (reserveRollover.promotedToMain.length > 0) {
      retainedRoster.push(...reserveRollover.promotedToMain);
    }
    if (reserveRollover.expiredFreeAgents.length > 0) {
      leagueExpiredFreeAgents.push(...reserveRollover.expiredFreeAgents);
    }
    if (reserveRollover.pendingUserReserveDecisions.length > 0) {
      pendingReserveRollovers.push(
        ...reserveRollover.pendingUserReserveDecisions
      );
    }

    return {
      ...club,
      roster: retainedRoster,
      reserveAcademyRoster: reserveRollover.retainedReserveRoster,
    };
  });

  return {
    updatedClubs,
    leagueExpiredFreeAgents,
    updatedWizard: {
      ...wizardState,
      currentStep: 'TEAM_OPTIONS_AND_EXPIRATIONS',
      pendingTeamOptionPlayers: pendingTeamOptions,
      userExpiringBirdPlayers: userExpiringBird,
      pendingReserveRolloverPlayers: pendingReserveRollovers,
    },
  };
}

/**
 * 4. MEMBUKA MALAM ROOKIE DRAFT (LOTERE + 40 PROSPEK)
 */
export function initializeRookieDraftNightStep(params: {
  clubsOrderedByFinalStandings: ClubEntity[];
  wizardState: OffseasonWizardState;
}): OffseasonWizardState {
  const { clubsOrderedByFinalStandings, wizardState } = params;

  const rankingPayload = clubsOrderedByFinalStandings.map((club, idx) => {
    const cap = evaluateClubCapStatus(
      toLegacyRoster(club.roster),
      club.finances
    );
    return {
      clubId: club.id,
      clubName: club.name,
      finalRank: idx + 1,
      secondApronFrozen: cap.totalCapPayroll > CBA_CONSTANTS.SECOND_APRON,
      ffpDraftDropPositions: club.finances.ffpDraftDropPositions ?? 0,
      ownedPicks: club.finances.draftPicks.filter(
        (pk) => pk.seasonYear === wizardState.nextSeasonYear
      ),
    };
  });

  const draftOrderSlots = buildTwoRoundDraftOrder(
    rankingPayload,
    wizardState.nextSeasonYear
  );
  const availableDraftProspects = generateAnnualDraftPool(
    wizardState.nextSeasonYear,
    40
  );

  return {
    ...wizardState,
    currentStep: 'ROOKIE_DRAFT_NIGHT',
    draftOrderSlots,
    currentDraftPickIndex: 0,
    availableDraftProspects,
    draftHistoryLog: [],
  };
}

/**
 * 5. MENJALANKAN SIMULASI PICK KLUB AI HINGGA GILIRAN KLUB USER TIBA
 */
export function advanceDraftUntilUserPick(params: {
  clubs: ClubEntity[];
  userClubId: string;
  wizardState: OffseasonWizardState;
}): {
  updatedClubs: ClubEntity[];
  updatedWizard: OffseasonWizardState;
  isDraftCompleted: boolean;
} {
  const clubsCopy = [...params.clubs];
  let idx = params.wizardState.currentDraftPickIndex;
  let prospects = [...params.wizardState.availableDraftProspects];
  const logs = [...params.wizardState.draftHistoryLog];
  const slots = params.wizardState.draftOrderSlots;

  while (idx < slots.length && prospects.length > 0) {
    const currentSlot = slots[idx];
    if (currentSlot.clubId === params.userClubId) {
      break; // Berhenti tepat di giliran manajer user
    }

    const aiClubIndex = clubsCopy.findIndex(
      (c) => c.id === currentSlot.clubId
    );
    if (aiClubIndex !== -1) {
      const aiClub = clubsCopy[aiClubIndex];
      const aiReserveRoster = aiClub.reserveAcademyRoster ?? [];
      const { reserve: aiReserveOnly } = partitionReserveAndYouthRoster(aiReserveRoster);

      if (aiReserveOnly.length < SQUAD_QUOTA_RULES.RESERVE.max) {
        const chosen = selectBestProspectForAIClub(
          [...toLegacyRoster(aiClub.roster), ...toLegacyRoster(aiReserveRoster)],
          prospects
        );

        if (chosen) {
          const { draftedPlayer } = draftProspectToRoster({
            prospect: chosen,
            roster: [],
          });
          const rookieReserveContract = createDraftRookieReserveContract(
            chosen.overall,
            draftedPlayer.contract.annualSalary
          );

          const newEntity: DynastyPlayerEntity = {
            id: draftedPlayer.id,
            name: draftedPlayer.name,
            age: draftedPlayer.age,
            clubId: aiClub.id,
            squadTier: 'RESERVE',
            shirtNumber: pickUniqueShirtNumber(
              [...aiClub.roster, ...aiReserveRoster],
              30 + idx
            ),
            primaryPosition: chosen.position as TacticalPosition,
            secondaryPositions: [],
            attributes: {
              pace: chosen.overall,
              shooting: chosen.overall,
              passing: chosen.overall,
              dribbling: chosen.overall,
              defending: chosen.overall,
              physical: chosen.overall,
              vision: chosen.overall,
              heading: chosen.overall,
              goalkeeping: chosen.position === 'GK' ? chosen.overall : 18,
            },
            overall: chosen.overall,
            potential: chosen.potential,
            stamina: 96,
            injuryMatchesRemaining: 0,
            yellowCardsAccumulated: 0,
            suspendedMatchesRemaining: 0,
            seasonStats: {
              appearances: 0,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              averageRating: 6.5,
            },
            reserveStats: {
              appearances: 0,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              averageRating: 6.5,
            },
            contract: rookieReserveContract,
            traits:
              draftedPlayer.traits ??
              deriveInitialPlayerTraits({
                id: draftedPlayer.id,
                name: draftedPlayer.name,
                age: draftedPlayer.age,
                overall: chosen.overall,
                potential: chosen.potential,
                primaryPosition: chosen.position,
                yearsWithClub: 0,
              }),
          };

          clubsCopy[aiClubIndex] = {
            ...aiClub,
            reserveAcademyRoster: [...aiReserveRoster, newEntity],
          };

          prospects = prospects.filter((pr) => pr.id !== chosen.id);
          logs.push({
            pickNumber: currentSlot.pickNumber,
            round: currentSlot.round,
            clubName: aiClub.name,
            prospectName: chosen.name,
            position: chosen.position,
            overall: chosen.overall,
            potential: chosen.potential,
          });
        }
      }
    }

    idx += 1;
  }

  const isDraftCompleted = idx >= slots.length || prospects.length === 0;

  return {
    updatedClubs: clubsCopy,
    isDraftCompleted,
    updatedWizard: {
      ...params.wizardState,
      currentDraftPickIndex: idx,
      availableDraftProspects: prospects,
      draftHistoryLog: logs,
    },
  };
}

/**
 * 6. MEMBUKA JENDELA BIRD RIGHTS & FREE AGENCY 3 GELOMBANG
 */
export function openFreeAgencyOffseasonStep(params: {
  wizardState: OffseasonWizardState;
  unclaimedExpiringPlayers: DynastyPlayerEntity[];
  previousFreeAgentPool?: FreeAgentListing[];
}): OffseasonWizardState {
  const { wizardState, unclaimedExpiringPlayers, previousFreeAgentPool = [] } = params;
  const { retainedPool } = pruneExpiredFreeAgentsByAttrition(
    previousFreeAgentPool,
    2
  );
  const legacyList = toLegacyRoster(unclaimedExpiringPlayers);
  const freshPool = buildOpenFreeAgentPool(legacyList, wizardState.nextSeasonYear);
  const seenIds = new Set<string>();
  const mergedPool: FreeAgentListing[] = [];
  for (const item of [...freshPool, ...retainedPool]) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      mergedPool.push(item);
    }
  }

  return {
    ...wizardState,
    currentStep: 'BIRD_RIGHTS_AND_FREE_AGENCY',
    freeAgencyWave: 1,
    openFreeAgentPool: mergedPool.slice(0, 48),
  };
}

/**
 * 7. AUDIT KEPATUHAN SKUAD SELURUH KLUB AI & PERSIAPAN KICK-OFF MUSIM BARU
 */
export function finalizePreseasonAuditForNewSeason(params: {
  clubs: ClubEntity[];
  userClubId: string;
  availableFreeAgents: FreeAgentListing[];
}): {
  canLaunchNewSeason: boolean;
  userComplianceIssues: string[];
  updatedClubs: ClubEntity[];
} {
  const { clubs, userClubId, availableFreeAgents } = params;
  const faPool = [...availableFreeAgents];
  const depthPosCycle: TacticalPosition[] = ['CB', 'CM', 'ST', 'LB', 'RB', 'CDM', 'LW', 'RW', 'CAM'];

  const createSyntheticDepthEntity = (
    club: ClubEntity,
    pos: TacticalPosition,
    tier: 'MAIN' | 'RESERVE',
    idx: number,
    existing: DynastyPlayerEntity[]
  ): DynastyPlayerEntity => {
    const ovr = tier === 'MAIN' ? 64 + (idx % 6) : 59 + (idx % 7);
    const pot = tier === 'MAIN' ? ovr + 4 : Math.min(84, ovr + 12);
    const age = tier === 'MAIN' ? 23 + (idx % 6) : 19 + (idx % 3);
    const fn = YOUTH_INTAKE_FIRST_NAMES[(idx * 3 + club.name.length) % YOUTH_INTAKE_FIRST_NAMES.length];
    const ln = YOUTH_INTAKE_LAST_NAMES[(idx * 5 + club.id.length) % YOUTH_INTAKE_LAST_NAMES.length];
    const id = `syn_${tier.toLowerCase()}_${club.id}_${idx}_${Date.now()}`;
    return {
      id,
      name: `${fn} ${ln}`,
      age,
      clubId: club.id,
      squadTier: tier,
      shirtNumber: pickUniqueShirtNumber(existing, tier === 'MAIN' ? 12 + idx : 35 + idx),
      primaryPosition: pos,
      secondaryPositions: [],
      attributes: {
        pace: ovr,
        shooting: pos === 'GK' ? 40 : ovr,
        passing: ovr,
        dribbling: pos === 'GK' ? 45 : ovr,
        defending: pos === 'GK' ? 45 : ovr,
        physical: ovr,
        vision: ovr,
        heading: ovr,
        goalkeeping: pos === 'GK' ? ovr : 18,
      },
      overall: ovr,
      potential: pot,
      stamina: 95,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      reserveStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract:
        tier === 'MAIN'
          ? {
              tier: 'MAIN',
              annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
              annualWage: CBA_CONSTANTS.VETERAN_MINIMUM,
              yearsRemaining: 1,
              contractType: 'VETERAN_MIN',
              yearsWithClub: 0,
              hasTeamOption: false,
              isTwoWay: false,
            }
          : {
              tier: 'RESERVE',
              annualSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
              annualWage: CBA_CONSTANTS.TWO_WAY_SALARY,
              yearsRemaining: 2,
              contractType: 'ROOKIE_SCALE',
              yearsWithClub: 0,
              hasTeamOption: false,
              isTwoWay: false,
            },
      traits: deriveInitialPlayerTraits({
        id,
        name: `${fn} ${ln}`,
        age,
        overall: ovr,
        potential: pot,
        primaryPosition: pos,
        yearsWithClub: 0,
      }),
    };
  };

  // Pastikan seluruh 19 klub AI memiliki >= 20 pemain utama, >= 2 GK, >= 10 Reserve, >= 8 Youth
  const updatedClubs = clubs.map((club) => {
    if (club.id === userClubId) return club;

    let nextRoster = [...club.roster];
    let nextReserveAndYouth = [...(club.reserveAcademyRoster ?? [])];
    const getMain = () => nextRoster.filter((p) => !p.contract.isTwoWay);
    const getGks = () =>
      getMain().filter((p) => p.primaryPosition === 'GK');

    // 1. Jika kiper kurang dari 2, ambil dari FA pool atau buat kiper cadangan
    while (getGks().length < SQUAD_QUOTA_RULES.MAIN.minGk) {
      const gkIdx = faPool.findIndex((f) => f.position === 'GK');
      if (gkIdx !== -1) {
        const picked = faPool.splice(gkIdx, 1)[0];
        nextRoster.push({
          id: picked.id,
          name: picked.name,
          age: picked.age,
          clubId: club.id,
          squadTier: 'MAIN',
          shirtNumber: pickUniqueShirtNumber(nextRoster, 1 + getGks().length * 12),
          primaryPosition: 'GK',
          secondaryPositions: [],
          attributes: {
            pace: 55,
            shooting: 45,
            passing: picked.overall,
            dribbling: 48,
            defending: 50,
            physical: picked.overall,
            vision: 58,
            heading: 52,
            goalkeeping: picked.overall,
          },
          overall: picked.overall,
          potential: picked.potential,
          stamina: 95,
          injuryMatchesRemaining: 0,
          yellowCardsAccumulated: 0,
          suspendedMatchesRemaining: 0,
          seasonStats: {
            appearances: 0,
            goals: 0,
            assists: 0,
            cleanSheets: 0,
            averageRating: 6.5,
          },
          contract: {
            tier: 'MAIN',
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            annualWage: CBA_CONSTANTS.VETERAN_MINIMUM,
            yearsRemaining: 1,
            contractType: 'VETERAN_MIN',
            yearsWithClub: 0,
            hasTeamOption: false,
            isTwoWay: false,
          },
          traits:
            picked.traits ??
            deriveInitialPlayerTraits({
              id: picked.id,
              name: picked.name,
              age: picked.age,
              overall: picked.overall,
              potential: picked.potential,
              primaryPosition: 'GK',
              yearsWithClub: 0,
            }),
        });
      } else {
        nextRoster.push(
          createSyntheticDepthEntity(
            club,
            'GK',
            'MAIN',
            nextRoster.length + 1,
            [...nextRoster, ...nextReserveAndYouth]
          )
        );
      }
    }

    // 2. Jika jumlah skuad utama AI kurang dari 20, lengkapi dari FA pool lalu synthetic depth
    let mainRepairStep = 0;
    while (getMain().length < SQUAD_QUOTA_RULES.MAIN.aiRepairMin) {
      mainRepairStep += 1;
      const picked = faPool.shift();
      if (picked) {
        nextRoster.push({
          id: picked.id,
          name: picked.name,
          age: picked.age,
          clubId: club.id,
          squadTier: 'MAIN',
          shirtNumber: pickUniqueShirtNumber(nextRoster, nextRoster.length + 1),
          primaryPosition: picked.position as TacticalPosition,
          secondaryPositions: [],
          attributes: {
            pace: picked.overall,
            shooting: picked.overall,
            passing: picked.overall,
            dribbling: picked.overall,
            defending: picked.overall,
            physical: picked.overall,
            vision: picked.overall,
            heading: picked.overall,
            goalkeeping: picked.position === 'GK' ? picked.overall : 18,
          },
          overall: picked.overall,
          potential: picked.potential,
          stamina: 95,
          injuryMatchesRemaining: 0,
          yellowCardsAccumulated: 0,
          suspendedMatchesRemaining: 0,
          seasonStats: {
            appearances: 0,
            goals: 0,
            assists: 0,
            cleanSheets: 0,
            averageRating: 6.5,
          },
          contract: {
            tier: 'MAIN',
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            annualWage: CBA_CONSTANTS.VETERAN_MINIMUM,
            yearsRemaining: 1,
            contractType: 'VETERAN_MIN',
            yearsWithClub: 0,
            hasTeamOption: false,
            isTwoWay: false,
          },
          traits:
            picked.traits ??
            deriveInitialPlayerTraits({
              id: picked.id,
              name: picked.name,
              age: picked.age,
              overall: picked.overall,
              potential: picked.potential,
              primaryPosition: picked.position,
              yearsWithClub: 0,
            }),
        });
      } else {
        const pos = depthPosCycle[mainRepairStep % depthPosCycle.length];
        nextRoster.push(
          createSyntheticDepthEntity(
            club,
            pos,
            'MAIN',
            mainRepairStep,
            [...nextRoster, ...nextReserveAndYouth]
          )
        );
      }
    }

    // 3. Jika melebihi 25 pemain utama, potong pemain dengan OVR terendah
    while (getMain().length > CBA_CONSTANTS.ROSTER_MAX) {
      const removable = getMain()
        .filter((p) => p.primaryPosition !== 'GK' || getGks().length > 2)
        .sort((a, b) => a.overall - b.overall)[0];
      if (!removable) break;
      nextRoster = nextRoster.filter((p) => p.id !== removable.id);
    }

    // 4. Pastikan kuota minimal AI untuk RESERVE (>= 10, maks 20) & YOUTH (>= 8, maks 18)
    let { reserve: aiReserveList, youth: aiYouthList } =
      partitionReserveAndYouthRoster(nextReserveAndYouth);
    let resIdx = 0;
    while (aiReserveList.length < SQUAD_QUOTA_RULES.RESERVE.min) {
      resIdx += 1;
      const pos = depthPosCycle[resIdx % depthPosCycle.length];
      aiReserveList.push(
        createSyntheticDepthEntity(
          club,
          pos,
          'RESERVE',
          resIdx,
          [...nextRoster, ...aiReserveList, ...aiYouthList]
        )
      );
    }
    let ythIdx = 0;
    while (aiYouthList.length < SQUAD_QUOTA_RULES.YOUTH.min) {
      ythIdx += 1;
      aiYouthList.push(
        buildYouthProspectEntity(
          club,
          new Date().getFullYear(),
          100 + ythIdx,
          [...nextRoster, ...aiReserveList, ...aiYouthList]
        )
      );
    }

    return normalizeUnifiedFirstAndReserveSquads({
      ...club,
      roster: nextRoster,
      reserveAcademyRoster: [
        ...aiReserveList.slice(0, SQUAD_QUOTA_RULES.RESERVE.max),
        ...aiYouthList.slice(0, SQUAD_QUOTA_RULES.YOUTH.max),
      ],
    });
  });

  const userClub = updatedClubs.find((c) => c.id === userClubId);
  const compliance = userClub
    ? validateSquadSizeCompliance(toLegacyRoster(userClub.roster))
    : {
        isCompliant: false,
        errors: ['Klub pengguna tidak ditemukan.'],
      };

  return {
    canLaunchNewSeason: compliance.isCompliant,
    userComplianceIssues: compliance.errors,
    updatedClubs,
  };
}
