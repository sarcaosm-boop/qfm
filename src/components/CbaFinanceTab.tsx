import React, { useMemo, useState } from 'react';
import {
  getQualitativePotentialColor,
  getQualitativePotentialLabel,
} from '../utils/scoutingLabel';
import {
  CBA_CONSTANTS,
  CapStatusReport,
  ClubCbaState,
  ClubLedgerEntry,
  ContractType,
  DraftOrderSlot,
  DraftPickAsset,
  DraftProspect,
  DynastyPlayer,
  FreeAgentListing,
  advanceRosterToNewSeason,
  buildAiClubDynastyPlayers,
  buildClubProportionalFinances,
  buildTwoRoundDraftOrder,
  calculateContractOfferWillingness,
  calculateMaxAllowedSalary,
  calculateSeasonPrizeAndTicketRevenue,
  createDefaultDraftPicks,
  ensureExtendedClubFinances,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  evaluateTradeAssetPackageScore,
  evaluateTradeProposal,
  generateAnnualDraftPool,
  isTwoWayPlayerMatchdayEligible,
  previewWaiveImpact,
  signFreeAgentPlayer,
  validateContractSigning,
} from '../engine/cbaCapAndDraftEngine';
import {
  deriveInitialCoachTraits,
  deriveInitialPlayerTraits,
  deriveInitialPresidentTraits,
} from '../engine/dynamicTraitsAndSalaryEngine';
import { Coach, Player } from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';
import {
  getNextTransferWindowDescription,
  type CalendarWeekDescriptor,
} from '../engine/footballCalendarEngine';
import { TraitBadgeList } from './TraitBadgeList';
import {
  calculateAdjustedPlayerValuation,
  evaluateClubLiveFfpStatus,
  evaluateFinancialSoftLockStatus,
} from '../engine/balancingAndAntiExploitEngine';
import { partitionReserveAndYouthRoster } from '../engine/squadAndStatsCoreEngine';
import type {
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';

interface CbaFinanceTabProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coach?: Coach | null;
  season: number;
  currentWeek?: number;
  isOffseason?: boolean;
  calendarInfo?: CalendarWeekDescriptor | null;
  cbaState: ClubCbaState;
  squadMorale?: number;
  onExtendContract: (
    playerId: string,
    offeredSalary: number,
    years: number,
    useMLEIfOverCap?: boolean
  ) => { accepted: boolean; feedback: string } | void;
  onWaivePlayer: (playerId: string, useStretchProvision?: boolean) => void;
  onExerciseTeamOption?: (playerId: string) => void;
  onPromoteTwoWay: (playerId: string) => void;
  onDraftProspect: (prospect: DraftProspect) => void;
  onSimulateDraftUntilUserTurn?: () => void;
  onSignProspectTwoWay?: (prospect: DraftProspect) => void;
  onSignFreeAgent: (
    player: DynastyPlayer,
    offeredSalary: number,
    years: number,
    asTwoWay?: boolean
  ) => void;
  onOfferFreeAgent?: (
    fa: FreeAgentListing,
    offeredSalary: number,
    offeredYears: number,
    useMLE: boolean
  ) => { accepted: boolean; feedback: string };
  onAdvanceFreeAgencyWave?: () => void;
  onExecuteTrade: (params: {
    partnerClubId: string;
    outgoingPlayers: DynastyPlayer[];
    incomingPlayers: DynastyPlayer[];
    outgoingPickIds: string[];
    incomingPickIds?: string[];
  }) => { accepted: boolean; reason: string } | void;
  onResolveTeamOption: (playerId: string, exercise: boolean) => void;
  onResignExpiredFa: (playerId: string) => void;
  onDismissExpiredFa: (playerId: string) => void;
  onResetCbaFromSquad: () => void;
  controlledSubTab?: FrontOfficeSubTab;
  hideInternalSubNav?: boolean;
  extraFinanceFooter?: React.ReactNode;
  activeHighlightId?: string | null;
}

export type FrontOfficeSubTab =
  | 'SKUAD_KONTRAK'
  | 'NERACA_KAS'
  | 'DRAFT_POOL'
  | 'FREE_AGENT'
  | 'TRADE';

const CAP_TIER_META: Record<
  CapStatusReport['capTier'],
  { label: string; badgeClass: string; desc: string }
> = {
  BELOW_FLOOR: {
    label: 'Di Bawah Batas Minimum',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    desc: 'Total gaji di bawah batas bawah €45M; kekurangan dibagikan ke skuad akhir musim.',
  },
  UNDER_CAP: {
    label: 'Aman (Bawah Batas)',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    desc: 'Sisa ruang gaji tersedia di bawah Batas Gaji Liga (€85M) untuk merekrut pemain bebas transfer.',
  },
  OVER_CAP_SAFE: {
    label: 'Di Atas Batas (Aman)',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    desc: 'Melewati Batas Gaji Liga (€85M) namun masih aman di bawah Pajak Kemewahan Gaji (€100M).',
  },
  LUXURY_TAX: {
    label: 'Pajak Kemewahan Gaji',
    badgeClass: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
    desc: 'Melewati €100M. Pajak Kemewahan Gaji 1,5x berlaku di akhir musim.',
  },
  FIRST_APRON: {
    label: 'Zona Pajak €112M',
    badgeClass: 'border-orange-500/50 bg-orange-500/20 text-orange-300',
    desc: 'Melewati €112M. Pajak naik ke 2,5x, Slot Pengecualian Gaji dibatasi €4,5M, dan tukar pemain dibatasi 110%.',
  },
  SECOND_APRON: {
    label: 'Zona Pajak €125M',
    badgeClass: 'border-rose-500/50 bg-rose-500/25 text-rose-200',
    desc: 'Melewati €125M. Tanpa Slot Pengecualian Gaji, tukar pemain maks. 1 pemain keluar, dan hak pilih putaran pertama dibekukan.',
  },
};

const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  STANDARD: 'Standar',
  ROOKIE_SCALE: 'Pemain Muda',
  MAX_CONTRACT: 'Maksimum',
  MID_LEVEL_EXCEPTION: 'Pengecualian Gaji',
  VETERAN_MIN: 'Minimum Liga',
  TWO_WAY: 'Cadangan U-21',
};

const POS_OPTIONS = [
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

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function formatEuroM(value: number): string {
  return `€${round2(value).toFixed(2)}M`;
}

function buildValuationEntity(
  dp: DynastyPlayer,
  simPlayer?: Player
): DynastyPlayerEntity {
  const inj =
    simPlayer?.injuredMatchesRemaining ??
    simPlayer?.injuryMatchesRemaining ??
    simPlayer?.injuryWeeks ??
    0;
  const susp =
    simPlayer?.suspendedMatchesRemaining ?? simPlayer?.suspendedWeeks ?? 0;
  const ovr = dp.overall;
  return {
    id: dp.id,
    name: dp.name,
    age: dp.age,
    shirtNumber: simPlayer?.shirtNumber ?? 0,
    overall: ovr,
    potential: dp.potential,
    primaryPosition: (simPlayer?.primaryPos ?? dp.position) as TacticalPosition,
    secondaryPositions: (simPlayer?.secondaryPositions ?? []) as TacticalPosition[],
    attributes: {
      pace: simPlayer?.pace ?? ovr,
      shooting: simPlayer?.shooting ?? ovr,
      passing: simPlayer?.passing ?? ovr,
      dribbling: simPlayer?.dribbling ?? ovr,
      defending: simPlayer?.defending ?? ovr,
      physical: simPlayer?.physical ?? ovr,
      vision: simPlayer?.vision ?? ovr,
      heading: simPlayer?.heading ?? ovr,
      goalkeeping: simPlayer?.goalkeeping ?? 20,
    },
    stamina: simPlayer?.stamina ?? dp.stamina,
    marketValue:
      simPlayer?.marketValue ??
      Math.max(0.5, dp.contract.annualSalary * 3.5),
    injuryMatchesRemaining: inj,
    suspendedMatchesRemaining: susp,
    suspensionMatchesRemaining: susp,
    yellowCardsAccumulated:
      simPlayer?.yellowCardsAccumulated ?? simPlayer?.yellowCards ?? 0,
    yellowCardsSeason:
      simPlayer?.seasonYellowCards ?? simPlayer?.yellowCards ?? 0,
    redCardsSeason: simPlayer?.seasonRedCards ?? 0,
    seasonStats: {
      appearances: simPlayer?.seasonApps ?? 0,
      goals: simPlayer?.seasonGoals ?? 0,
      assists: simPlayer?.seasonAssists ?? 0,
      cleanSheets: simPlayer?.seasonCleanSheets ?? 0,
      averageRating: simPlayer?.seasonAvgRating ?? 6.5,
    },
    traits: dp.traits,
    contract: dp.contract,
  };
}

export const CbaFinanceTab: React.FC<CbaFinanceTabProps> = ({
  gamerClub,
  clubs,
  players,
  coach = null,
  season,
  currentWeek = 1,
  isOffseason = false,
  calendarInfo = null,
  cbaState,
  squadMorale = 75,
  onExtendContract,
  onWaivePlayer,
  onExerciseTeamOption,
  onPromoteTwoWay,
  onDraftProspect,
  onSimulateDraftUntilUserTurn,
  onSignProspectTwoWay,
  onSignFreeAgent,
  onOfferFreeAgent,
  onAdvanceFreeAgencyWave,
  onExecuteTrade,
  onResolveTeamOption,
  onResignExpiredFa,
  onDismissExpiredFa,
  onResetCbaFromSquad,
  controlledSubTab,
  hideInternalSubNav = false,
  extraFinanceFooter,
  activeHighlightId = null,
}) => {
  const [subTab, setSubTab] = useState<FrontOfficeSubTab>('SKUAD_KONTRAK');
  const activeSubTab = controlledSubTab ?? subTab;
  const [negotiatingPlayerId, setNegotiatingPlayerId] = useState<string | null>(null);
  const [offerSalary, setOfferSalary] = useState<number>(5.0);
  const [offerYears, setOfferYears] = useState<number>(3);
  const [useMLEIfOverCap, setUseMLEIfOverCap] = useState<boolean>(false);
  const [negotiationFeedback, setNegotiationFeedback] = useState<{
    accepted: boolean;
    message: string;
  } | null>(null);

  const [waiveModalPlayerId, setWaiveModalPlayerId] = useState<string | null>(null);
  const [waiveUseStretch, setWaiveUseStretch] = useState<boolean>(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');

  // Draft pool filter
  const [roundFilter, setRoundFilter] = useState<'ALL' | 1 | 2>('ALL');
  const [posFilter, setPosFilter] = useState<string>('ALL');

  // Free agency filters & offer modal
  const [faPosFilter, setFaPosFilter] = useState<string>('ALL');
  const [faWaveFilter, setFaWaveFilter] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [faOfferTarget, setFaOfferTarget] = useState<FreeAgentListing | null>(null);
  const [faOfferSalary, setFaOfferSalary] = useState<number>(2.5);
  const [faOfferYears, setFaOfferYears] = useState<number>(2);
  const [faUseMLE, setFaUseMLE] = useState<boolean>(false);
  const [faOfferFeedback, setFaOfferFeedback] = useState<{
    accepted: boolean;
    message: string;
  } | null>(null);

  // Trade machine state with REAL AI clubs
  const aiClubs = useMemo(
    () =>
      Object.values(clubs)
        .filter((c) => c.id !== gamerClub.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [clubs, gamerClub.id]
  );
  const [partnerClubId, setPartnerClubId] = useState<string>(
    () => aiClubs[0]?.id ?? ''
  );
  const [selectedOutIds, setSelectedOutIds] = useState<string[]>([]);
  const [selectedOutPickIds, setSelectedOutPickIds] = useState<string[]>([]);
  const [selectedInIds, setSelectedInIds] = useState<string[]>([]);
  const [selectedInPickIds, setSelectedInPickIds] = useState<string[]>([]);
  const [tradeOutcome, setTradeOutcome] = useState<{
    accepted: boolean;
    reason: string;
  } | null>(null);

  const capReport = useMemo(
    () => evaluateClubCapStatus(cbaState.roster, cbaState.finances),
    [cbaState.roster, cbaState.finances]
  );

  const tierMeta = CAP_TIER_META[capReport.capTier];

  const standardRoster = useMemo(
    () =>
      cbaState.roster
        .filter((p) => !p.contract.isTwoWay)
        .sort((a, b) => b.contract.annualSalary - a.contract.annualSalary),
    [cbaState.roster]
  );

  const twoWayRoster = useMemo(
    () => cbaState.roster.filter((p) => p.contract.isTwoWay),
    [cbaState.roster]
  );

  const draftPool = useMemo(
    () => generateAnnualDraftPool(cbaState.seasonYear, 40),
    [cbaState.seasonYear]
  );

  const resolvedDraftOrder: DraftOrderSlot[] = useMemo(() => {
    if (cbaState.draftOrderSlots && cbaState.draftOrderSlots.length > 0) {
      return cbaState.draftOrderSlots;
    }
    const allClubs = Object.values(clubs);
    if (allClubs.length === 0) return [];
    const ranked = [...allClubs]
      .sort(
        (a, b) =>
          b.stats.pts - a.stats.pts ||
          b.stats.gf - b.stats.ga - (a.stats.gf - a.stats.ga) ||
          (a.initialOvrRank ?? 10) - (b.initialOvrRank ?? 10)
      )
      .map((c, idx) => {
        const fin =
          c.id === gamerClub.id
            ? cbaState.finances
            : ensureExtendedClubFinances(
                c.finances ??
                  buildClubProportionalFinances(
                    c,
                    c.initialOvrRank ?? 10,
                    cbaState.seasonYear
                  )
              );
        const roster =
          c.id === gamerClub.id
            ? cbaState.roster
            : buildAiClubDynastyPlayers(c, players);
        const cap = evaluateClubCapStatus(roster, fin);
        return {
          clubId: c.id,
          clubName: c.name,
          finalRank: idx + 1,
          secondApronFrozen:
            Boolean(fin.secondApronPickFrozen) ||
            cap.totalCapPayroll >= CBA_CONSTANTS.SECOND_APRON,
          ownedPicks: fin.draftPicks ?? createDefaultDraftPicks(c, cbaState.seasonYear),
        };
      });
    return buildTwoRoundDraftOrder(ranked, cbaState.seasonYear);
  }, [
    cbaState.draftOrderSlots,
    cbaState.finances,
    cbaState.roster,
    cbaState.seasonYear,
    clubs,
    gamerClub.id,
    players,
  ]);

  const draftCursorIndex = Math.min(
    resolvedDraftOrder.length,
    cbaState.draftCursorIndex ?? 0
  );
  const currentDraftSlot = resolvedDraftOrder[draftCursorIndex] ?? null;
  const isDraftComplete =
    resolvedDraftOrder.length > 0 &&
    draftCursorIndex >= resolvedDraftOrder.length;
  const isUserDraftTurn =
    Boolean(currentDraftSlot && currentDraftSlot.clubId === gamerClub.id);

  const filteredDraftPool = useMemo(
    () =>
      draftPool.filter((p) => {
        if (roundFilter !== 'ALL' && p.projectedRound !== roundFilter) {
          return false;
        }
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        return true;
      }),
    [draftPool, roundFilter, posFilter]
  );

  const normalizedFreeAgents: FreeAgentListing[] = useMemo(() => {
    return cbaState.freeAgentPool.map((p) => {
      const existing = p as Partial<FreeAgentListing>;
      const ask =
        typeof existing.askingSalary === 'number' && existing.askingSalary > 0
          ? existing.askingSalary
          : estimateFairMarketSalary({
              overall: p.overall,
              age: p.age,
              yearsWithClub: 0,
            });
      const waveTier: 1 | 2 | 3 =
        existing.waveTier ??
        (p.overall >= 78 ? 1 : p.overall >= 70 ? 2 : 3);
      const preferredYears =
        existing.preferredYears ?? (p.age <= 27 ? 3 : p.age <= 31 ? 2 : 1);
      return {
        ...p,
        askingSalary: ask,
        preferredYears,
        waveTier,
      };
    });
  }, [cbaState.freeAgentPool]);

  const currentFaWave: 1 | 2 | 3 = cbaState.openFaWave ?? 1;

  const filteredFreeAgents = useMemo(
    () =>
      normalizedFreeAgents.filter((p) => {
        if (faPosFilter !== 'ALL' && p.position !== faPosFilter) return false;
        if (faWaveFilter !== 'ALL' && p.waveTier !== faWaveFilter) return false;
        return true;
      }),
    [normalizedFreeAgents, faPosFilter, faWaveFilter]
  );

  const activePartnerClub = clubs[partnerClubId] ?? aiClubs[0];
  const partnerPlayers = useMemo(() => {
    if (!activePartnerClub) return [];
    return buildAiClubDynastyPlayers(activePartnerClub, players).sort(
      (a, b) => b.overall - a.overall
    );
  }, [activePartnerClub, players]);

  const partnerPicks: DraftPickAsset[] = useMemo(() => {
    if (!activePartnerClub) return [];
    if (
      activePartnerClub.finances?.draftPicks &&
      activePartnerClub.finances.draftPicks.length > 0
    ) {
      return activePartnerClub.finances.draftPicks;
    }
    return createDefaultDraftPicks(activePartnerClub, cbaState.seasonYear);
  }, [activePartnerClub, cbaState.seasonYear]);

  const outgoingPlayers = useMemo(
    () => cbaState.roster.filter((p) => selectedOutIds.includes(p.id)),
    [cbaState.roster, selectedOutIds]
  );

  const outgoingPicks = useMemo(
    () =>
      cbaState.finances.draftPicks.filter((pk) =>
        selectedOutPickIds.includes(pk.id)
      ),
    [cbaState.finances.draftPicks, selectedOutPickIds]
  );

  const incomingPlayers = useMemo(
    () => partnerPlayers.filter((p) => selectedInIds.includes(p.id)),
    [partnerPlayers, selectedInIds]
  );

  const incomingPicks = useMemo(
    () => partnerPicks.filter((pk) => selectedInPickIds.includes(pk.id)),
    [partnerPicks, selectedInPickIds]
  );

  const userPackageScore = useMemo(
    () =>
      evaluateTradeAssetPackageScore({
        players: outgoingPlayers,
        picks: outgoingPicks,
      }),
    [outgoingPlayers, outgoingPicks]
  );

  const partnerPackageScore = useMemo(
    () =>
      evaluateTradeAssetPackageScore({
        players: incomingPlayers,
        picks: incomingPicks,
      }),
    [incomingPlayers, incomingPicks]
  );

  const isTradeDeadlinePassed =
    !isOffseason && currentWeek > CBA_CONSTANTS.TRADE_DEADLINE_WEEK;

  const tradeEval = useMemo(() => {
    if (isTradeDeadlinePassed) {
      return {
        isLegal: false,
        reason: `Bursa pertukaran ditutup: Trade Deadline (Pekan ${CBA_CONSTANTS.TRADE_DEADLINE_WEEK}) sudah terlewati.`,
      };
    }
    if (
      outgoingPlayers.length + outgoingPicks.length === 0 ||
      incomingPlayers.length + incomingPicks.length === 0
    ) {
      return {
        isLegal: false,
        reason: 'Pilih minimal 1 aset (pemain atau Draft Pick) dari kedua klub.',
      };
    }
    if (outgoingPlayers.length === 0 && incomingPlayers.length === 0) {
      return {
        isLegal: true,
        reason: 'Pertukaran murni hak pilih pemain sah sesuai regulasi gaji liga.',
      };
    }
    return evaluateTradeProposal({
      userCapStatus: capReport,
      outgoingPlayers,
      incomingPlayers,
      draftPicks: cbaState.finances.draftPicks,
      currentSeasonYear: cbaState.seasonYear,
    });
  }, [
    isTradeDeadlinePassed,
    capReport,
    outgoingPlayers,
    outgoingPicks.length,
    incomingPlayers,
    incomingPicks.length,
    cbaState.finances.draftPicks,
    cbaState.seasonYear,
  ]);

  const ledgerEntries: ClubLedgerEntry[] = useMemo(() => {
    const raw = Array.isArray(cbaState.finances.ledgerHistory)
      ? [...cbaState.finances.ledgerHistory].reverse()
      : [];
    if (ledgerFilter === 'IN') return raw.filter((e) => e.amount >= 0);
    if (ledgerFilter === 'OUT') return raw.filter((e) => e.amount < 0);
    return raw;
  }, [cbaState.finances.ledgerHistory, ledgerFilter]);

  const outSalaryTotal = round2(
    outgoingPlayers.reduce((sum, p) => sum + p.contract.annualSalary, 0)
  );
  const inSalaryTotal = round2(
    incomingPlayers.reduce((sum, p) => sum + p.contract.annualSalary, 0)
  );
  const projectedTradePayroll = round2(
    capReport.totalCapPayroll - outSalaryTotal + inSalaryTotal
  );

  const projectedEndOfSeason = useMemo(() => {
    return advanceRosterToNewSeason({
      roster: cbaState.roster,
      finances: cbaState.finances,
      seasonPrizeAndTicketRevenue: calculateSeasonPrizeAndTicketRevenue(6),
    });
  }, [cbaState.roster, cbaState.finances]);

  const MAX_BAR = 145;
  const pct = (val: number) => Math.max(0, Math.min(100, (val / MAX_BAR) * 100));

  const isTransferWindowActive =
    isOffseason || !calendarInfo || calendarInfo.isTransferWindowOpen;
  const isEmergencyRosterLow = capReport.activeRosterCount < CBA_CONSTANTS.ROSTER_MIN;

  const presidentTraits = useMemo(
    () =>
      gamerClub.presidentTraits && gamerClub.presidentTraits.length > 0
        ? gamerClub.presidentTraits
        : deriveInitialPresidentTraits({
            clubId: gamerClub.id,
            presidentName: gamerClub.presidentName ?? 'Dewan Direksi Klub',
            fanaticism: gamerClub.supporterFanaticism,
          }),
    [gamerClub]
  );

  const coachTraits = useMemo(
    () =>
      coach
        ? coach.traits && coach.traits.length > 0
          ? coach.traits
          : deriveInitialCoachTraits({
              coachId: coach.id,
              name: coach.name,
              tacticalRating: coach.tacticalRating,
              playerDevelopment: coach.playerDevelopment,
              preferredTactic: coach.preferredTactic,
              preferredPhilosophy: coach.preferredPhilosophy,
            })
        : [],
    [coach]
  );

  const negotiatingPlayer = useMemo(
    () => cbaState.roster.find((p) => p.id === negotiatingPlayerId) ?? null,
    [cbaState.roster, negotiatingPlayerId]
  );

  const waiveModalPlayer = useMemo(
    () => cbaState.roster.find((p) => p.id === waiveModalPlayerId) ?? null,
    [cbaState.roster, waiveModalPlayerId]
  );

  const openNegotiationModal = (player: DynastyPlayer) => {
    const fair = estimateFairMarketSalary({
      overall: player.overall,
      age: player.age,
      yearsWithClub: player.contract.yearsWithClub,
    });
    const maxAllowed = calculateMaxAllowedSalary(player.contract.yearsWithClub);
    const initialSalary = round2(
      Math.max(CBA_CONSTANTS.VETERAN_MINIMUM, Math.min(maxAllowed, fair))
    );
    setNegotiatingPlayerId(player.id);
    setOfferSalary(initialSalary);
    setOfferYears(player.age >= 32 ? 2 : 3);
    setUseMLEIfOverCap(
      capReport.totalCapPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP &&
        player.contract.yearsWithClub === 0 &&
        cbaState.finances.mleRemaining > 0 &&
        capReport.totalCapPayroll < CBA_CONSTANTS.SECOND_APRON
    );
    setNegotiationFeedback(null);
  };

  const openWaiveModal = (player: DynastyPlayer) => {
    setWaiveModalPlayerId(player.id);
    setWaiveUseStretch(false);
  };

  const renderPlayerCard = (player: DynastyPlayer) => {
    const isBird = player.contract.yearsWithClub >= 2;
    const isEarlyBird = player.contract.yearsWithClub === 1;
    const isTwoWay = player.contract.isTwoWay;
    const fairValue = estimateFairMarketSalary({
      overall: player.overall,
      age: player.age,
      yearsWithClub: player.contract.yearsWithClub,
    });
    const valuation = calculateAdjustedPlayerValuation(
      buildValuationEntity(player, players[player.id])
    );
    const waiveCheck = previewWaiveImpact({
      playerId: player.id,
      roster: cbaState.roster,
      finances: cbaState.finances,
    });
    const canWaive = Boolean(waiveCheck?.canWaive);
    const canPromote =
      isTwoWay && capReport.activeRosterCount < CBA_CONSTANTS.ROSTER_MAX;
    const optionSalary = round2(player.contract.annualSalary * 1.22);

    return (
      <div
        key={player.id}
        className={`rounded-2xl border p-3.5 transition-colors ${
          isTwoWay
            ? 'border-emerald-500/35 bg-emerald-950/15'
            : 'border-slate-800 bg-slate-950/75'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                {player.position}
              </span>
              <h4 className="truncate text-sm font-extrabold text-white">
                {player.name}
              </h4>
              {isBird && (
                <span className="rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-sky-300">
                  HAK LOYALITAS
                </span>
              )}
              {isEarlyBird && (
                <span className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-cyan-300">
                  LOYALITAS AWAL
                </span>
              )}
              {isTwoWay && (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                  AKADEMI U-21 (Sisa: {isTwoWayPlayerMatchdayEligible(player).remainingCallUps}/12 Laga)
                </span>
              )}
              {player.contract.hasTeamOption && (
                <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-amber-300">
                  OPSI KLUB
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
              <span>
                Usia <strong className="text-slate-200">{player.age}</strong>
              </span>
              <span>
                OVR{' '}
                <strong className="text-amber-300">{player.overall}</strong>
              </span>
              <span>
                Proyeksi{' '}
                <strong
                  className={getQualitativePotentialColor(
                    player.overall,
                    player.potential,
                    player.age
                  )}
                >
                  {getQualitativePotentialLabel(
                    player.overall,
                    player.potential,
                    player.age
                  )}
                </strong>
              </span>
              <span>
                {CONTRACT_TYPE_LABEL[player.contract.contractType]} •{' '}
                <strong className="text-slate-200">
                  {player.contract.yearsRemaining} thn
                </strong>
              </span>
              <span>
                Masa bakti: {player.contract.yearsWithClub} thn
              </span>
            </div>
            {(() => {
              const playerTraits =
                player.traits && player.traits.length > 0
                  ? player.traits
                  : deriveInitialPlayerTraits({
                      id: player.id,
                      name: player.name,
                      age: player.age,
                      overall: player.overall,
                      primaryPosition: player.position,
                      yearsWithClub: player.contract.yearsWithClub,
                      potential: player.potential,
                    });
              return playerTraits.length > 0 ? (
                <div className="mt-1.5">
                  <TraitBadgeList traits={playerTraits} variant="compact" />
                </div>
              ) : null;
            })()}
          </div>

          <div className="text-right">
            <div className="text-sm font-extrabold text-emerald-300 tabular-nums">
              {formatEuroM(player.contract.annualSalary)}
              <span className="text-[10px] font-normal text-slate-400">
                /thn
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Nilai jual: {formatEuroM(valuation.adjustedMarketValue)}
            </div>
            <div className="text-[10px] text-slate-500">
              Standar gaji: {formatEuroM(fairValue)}/thn
            </div>
          </div>
        </div>
        {valuation.transferBlockedReason && (
          <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-950/25 px-2.5 py-1.5 text-[10px] font-semibold text-rose-200">
            {valuation.transferBlockedReason}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5">
          {!isTwoWay && (
            <button
              type="button"
              onClick={() => openNegotiationModal(player)}
              className="min-h-[48px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
            >
              Negosiasi Kontrak
            </button>
          )}

          {player.contract.hasTeamOption && onExerciseTeamOption && (
            <button
              type="button"
              onClick={() => onExerciseTeamOption(player.id)}
              title={`Aktifkan kontrak tahun ke-4 sebesar ${formatEuroM(optionSalary)}/thn`}
              className="min-h-[48px] rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/25"
            >
              Aktifkan Opsi Tahun Ke-4
            </button>
          )}

          {isTwoWay && (
            <button
              type="button"
              disabled={!canPromote}
              onClick={() => onPromoteTwoWay(player.id)}
              className="min-h-[48px] rounded-xl bg-emerald-500 px-3 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
            >
              Promosikan ke Tim Utama
            </button>
          )}

          <button
            type="button"
            disabled={!canWaive}
            title={waiveCheck?.blockedReason ?? 'Putus kontrak pemain'}
            onClick={() => openWaiveModal(player)}
            className="min-h-[48px] rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
          >
            Putus Kontrak
          </button>
        </div>
        {!canWaive && waiveCheck?.blockedReason && (
          <p className="mt-1.5 text-[10px] text-slate-500">
            {waiveCheck.blockedReason}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="space-y-4">
      {/* Front Office Header & Cap Gauge */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white">
                Kantor Klub &amp; Batas Gaji Liga — {gamerClub.name}
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${tierMeta.badgeClass}`}
              >
                {tierMeta.label}
              </span>
              {cbaState.finances.isHardCappedAtFirstApron && (
                <span className="rounded-full border border-orange-500/50 bg-orange-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-200">
                  Batas Zona Pajak (€112M) Aktif
                </span>
              )}
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                Musim #{season}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{tierMeta.desc}</p>
            {cbaState.finances.isHardCappedAtFirstApron && (
              <p className="mt-1 text-[11px] font-semibold text-orange-300">
                Batas Zona Pajak (€112M) aktif musim ini karena pemakaian penuh Slot Pengecualian Gaji (&gt; €4,50M).
              </p>
            )}
            {(() => {
              const softLock = evaluateFinancialSoftLockStatus(
                cbaState.finances.treasuryCash
              );
              if (!softLock.isTransferEmbargoActive) return null;
              return (
                <div className="mt-2 rounded-xl border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-[11px] font-semibold text-rose-200">
                  {softLock.embargoReason}
                </div>
              );
            })()}
          </div>

          <div>
            {resetConfirmOpen ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-amber-200">
                  Reset kontrak?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetCbaFromSquad();
                    setResetConfirmOpen(false);
                  }}
                  className="min-h-[48px] rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-slate-950"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="min-h-[48px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-200"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
              >
                ↻ Sinkron Ulang Kontrak
              </button>
            )}
          </div>
        </div>

        {/* Kartu Meteran Batas Gaji Liga (5 Titik Ambang) */}
        <div
          id="office-salary-cap-meter"
          className={`mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 transition-all ${
            activeHighlightId === 'office-salary-cap-meter'
              ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
              : ''
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Meteran Batas Gaji Liga
              </h3>
              <span className="font-semibold text-slate-300">
                Total Beban Gaji (Khusus MAIN):{' '}
                <strong className="text-white">
                  {formatEuroM(capReport.totalCapPayroll)}
                </strong>{' '}
                <span className="text-slate-400">
                  {(() => {
                    const { reserve, youth } = partitionReserveAndYouthRoster(
                      gamerClub.reserveAcademyRoster ?? []
                    );
                    return `(MAIN ${capReport.activeRosterCount}/${CBA_CONSTANTS.ROSTER_MAX} · Reserve ${reserve.length}/20 · Youth ${youth.length}/18 Cap-Exempt)`;
                  })()}
                </span>
              </span>
              <p className="mt-0.5 text-[10px] font-semibold text-emerald-300/90">
                Aturan CBA: Hanya pemain berstatus MAIN yang dihitung ke Batas Gaji &amp; Pajak Kemewahan; gaji RESERVE &amp; YOUTH bebas cap (Cap-Exempt) dan dibayar lewat kas operasional mingguan.
              </p>
            </div>
            <span className="text-[11px] text-slate-400">
              Batas Tukar Pemain:{' '}
              <strong className="text-emerald-300">
                {Math.round(capReport.tradeMatchRatio * 100)}%
              </strong>
            </span>
          </div>

          <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                capReport.capTier === 'SECOND_APRON'
                  ? 'bg-rose-500'
                  : capReport.capTier === 'FIRST_APRON'
                    ? 'bg-orange-500'
                    : capReport.capTier === 'LUXURY_TAX'
                      ? 'bg-amber-400'
                      : capReport.capTier === 'OVER_CAP_SAFE'
                        ? 'bg-sky-400'
                        : capReport.capTier === 'BELOW_FLOOR'
                          ? 'bg-amber-500/80'
                          : 'bg-emerald-400'
              }`}
              style={{ width: `${pct(capReport.totalCapPayroll)}%` }}
            />
            {[
              { val: CBA_CONSTANTS.SALARY_FLOOR, color: 'bg-amber-300/90' },
              { val: CBA_CONSTANTS.SOFT_SALARY_CAP, color: 'bg-emerald-300' },
              { val: CBA_CONSTANTS.LUXURY_TAX_LINE, color: 'bg-yellow-300' },
              { val: CBA_CONSTANTS.FIRST_APRON, color: 'bg-orange-300' },
              { val: CBA_CONSTANTS.SECOND_APRON, color: 'bg-rose-300' },
            ].map((m) => (
              <div
                key={m.val}
                className={`absolute top-0 h-full w-0.5 ${m.color}`}
                style={{ left: `${pct(m.val)}%` }}
              />
            ))}
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1 text-[10px] text-slate-400">
            <div>
              <span className="font-bold text-amber-300">Minimum</span> (€45M)
            </div>
            <div>
              <span className="font-bold text-emerald-300">Batas Gaji</span> (€85M)
            </div>
            <div>
              <span className="font-bold text-yellow-300">Pajak</span> (€100M)
            </div>
            <div>
              <span className="font-bold text-orange-300">Batas I</span> (€112M)
            </div>
            <div className="text-right">
              <span className="font-bold text-rose-300">Batas II</span> (€125M)
            </div>
          </div>
        </div>

        {/* Ringkasan Neraca Keuangan Klub */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Kas Tunai Klub</div>
            <div className="mt-0.5 text-sm font-extrabold text-white">
              {formatEuroM(cbaState.finances.treasuryCash)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">
              Estimasi Pajak Kemewahan Gaji
            </div>
            <div
              className={`mt-0.5 text-sm font-extrabold ${
                capReport.luxuryTaxBill > 0 ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {formatEuroM(capReport.luxuryTaxBill)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">
              Slot Pengecualian Gaji
            </div>
            <div className="mt-0.5 text-sm font-extrabold text-sky-300">
              {capReport.canUseTaxpayerMLE
                ? formatEuroM(cbaState.finances.mleRemaining)
                : 'Terkunci'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Sisa Ruang Gaji</div>
            <div className="mt-0.5 text-sm font-extrabold text-emerald-300">
              {formatEuroM(capReport.availableCapSpace)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">
              Beban Gaji Putus Kontrak
            </div>
            <div
              className={`mt-0.5 text-sm font-extrabold ${
                cbaState.finances.deadCapPenalty > 0
                  ? 'text-rose-300'
                  : 'text-slate-200'
              }`}
            >
              {formatEuroM(cbaState.finances.deadCapPenalty)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Hak Pilih Pemain</div>
            <div className="mt-0.5 text-sm font-extrabold text-amber-200">
              {cbaState.finances.draftPicks.length} Hak
            </div>
          </div>
        </div>

        {/* Profil Kepemimpinan Klub (Presiden & Pelatih) */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                Presiden Klub
              </span>
              <span className="truncate text-xs font-bold text-white">
                {gamerClub.presidentName || 'Dewan Direksi Klub'}
              </span>
            </div>
            <TraitBadgeList
              traits={presidentTraits}
              variant="detailed"
              emptyText="Kebijakan kepemimpinan seimbang."
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                Pelatih Kepala
              </span>
              <span className="truncate text-xs font-bold text-white">
                {coach?.name ?? 'Pelatih Utama'}
              </span>
            </div>
            <TraitBadgeList
              traits={coachTraits}
              variant="detailed"
              emptyText="Pendekatan taktik adaptif standar."
            />
          </div>
        </div>

        {/* Sub-Tabs */}
        {!hideInternalSubNav && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(
              [
                { id: 'SKUAD_KONTRAK', label: 'Kontrak' },
                { id: 'NERACA_KAS', label: 'Keuangan' },
                { id: 'DRAFT_POOL', label: 'Pemain Muda' },
                { id: 'FREE_AGENT', label: 'Bursa Pemain' },
                { id: 'TRADE', label: 'Tukar Pemain' },
              ] as Array<{ id: FrontOfficeSubTab; label: string }>
            ).map((item) => {
              const active = activeSubTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id)}
                  className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pending Season-Transition Decisions Banner */}
      {(cbaState.pendingTeamOptions.length > 0 ||
        cbaState.pendingFreeAgents.length > 0) && (
        <div className="space-y-3 rounded-2xl border border-amber-500/45 bg-amber-950/20 p-4">
          <h3 className="text-sm font-bold text-amber-300">
            ⚠️ Keputusan Kontrak Akhir Musim Menunggu Tindakan
          </h3>
          {cbaState.pendingTeamOptions.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
            >
              <div>
                <strong className="text-white">{p.name}</strong> ({p.position},
                OVR {p.overall}, Usia {p.age}) —{' '}
                <span className="text-amber-300">Opsi Tim Rookie</span> (
                {formatEuroM(p.contract.annualSalary)})
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onResolveTeamOption(p.id, true)}
                  className="min-h-[48px] rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-slate-950"
                >
                  Aktifkan +1 Thn
                </button>
                <button
                  type="button"
                  onClick={() => onResolveTeamOption(p.id, false)}
                  className="min-h-[48px] rounded-lg border border-rose-500/40 px-3 text-[11px] font-bold text-rose-300"
                >
                  Lepas
                </button>
              </div>
            </div>
          ))}
          {cbaState.pendingFreeAgents.map((p) => {
            const fair = estimateFairMarketSalary({
              overall: p.overall,
              age: p.age,
              yearsWithClub: p.contract.yearsWithClub,
            });
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
              >
                <div>
                  <strong className="text-white">{p.name}</strong> ({p.position}
                  , OVR {p.overall}, Usia {p.age}) — Kontrak Habis (Nilai pasar{' '}
                  <strong className="text-emerald-300">
                    {formatEuroM(fair)}
                  </strong>
                  {p.contract.yearsWithClub >= 2 ? ', Hak Loyalitas Klub' : ''})
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onResignExpiredFa(p.id)}
                    className="min-h-[48px] rounded-lg bg-sky-500 px-3 text-[11px] font-bold text-slate-950"
                  >
                    Perpanjang 2 Thn
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissExpiredFa(p.id)}
                    className="min-h-[48px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-300"
                  >
                    Lepas
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 1: SKUAD & KONTRAK */}
      {activeSubTab === 'SKUAD_KONTRAK' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Skuad Utama ({standardRoster.length}/{CBA_CONSTANTS.ROSTER_MAX}{' '}
                Pemain · Min {CBA_CONSTANTS.ROSTER_MIN})
              </h3>
              <span className="text-[11px] text-slate-400">
                Proyeksi arus kas akhir musim (Finis #6):{' '}
                <strong className="text-emerald-300">
                  {formatEuroM(projectedEndOfSeason.nextFinances.treasuryCash)}
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {standardRoster.map(renderPlayerCard)}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-300">
                Pemain Tim Cadangan U-21 (Maks. 12 Laga) ({twoWayRoster.length}/
                {CBA_CONSTANTS.TWO_WAY_MAX} Slot)
              </h3>
              <span className="text-[11px] text-slate-400">
                Gaji tetap €0,35M/musim. Promosikan bila skuad utama &lt; 23.
              </span>
            </div>
            {twoWayRoster.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {twoWayRoster.map(renderPlayerCard)}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                Belum ada Pemain Tim Cadangan U-21. Rekrut pemain muda dari Bursa Pemain.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 1B: NERACA & RIWAYAT MUTASI KEUANGAN */}
      {activeSubTab === 'NERACA_KAS' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  📒 Neraca Keuangan &amp; Mutasi Kas Musim #{season}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Arus kas mingguan dari tiket kandang/tandang, komersial klub,
                  operasional pelatih, serta estimasi pajak mewah progresif.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'ALL', label: 'Semua Mutasi' },
                    { id: 'IN', label: 'Pemasukan (+)' },
                    { id: 'OUT', label: 'Operasional (-)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLedgerFilter(opt.id)}
                    className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold ${
                      ledgerFilter === opt.id
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Pendapatan Tiket Musim Berjalan
                </div>
                <div className="mt-1 text-base font-extrabold text-emerald-300">
                  {formatEuroM(cbaState.finances.seasonTicketRevenue ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Pendapatan Komersial &amp; Sponsor
                </div>
                <div className="mt-1 text-base font-extrabold text-sky-300">
                  {formatEuroM(cbaState.finances.seasonCommercialRevenue ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Hadiah TV &amp; Pool Pajak Sebelumnya
                </div>
                <div className="mt-1 text-base font-extrabold text-amber-300">
                  {formatEuroM(cbaState.finances.seasonPrizeAndTaxShare ?? 0)}
                </div>
              </div>
            </div>

            {(() => {
              const { reserve, youth } = partitionReserveAndYouthRoster(
                gamerClub.reserveAcademyRoster ?? []
              );
              const reserveAnnualWages = round2(
                reserve.reduce(
                  (sum, p) => sum + Number(p.contract?.annualSalary ?? 0.35),
                  0
                )
              );
              const youthAnnualWages = round2(
                youth.reduce(
                  (sum, p) => sum + Number(p.contract?.annualSalary ?? 0.35),
                  0
                )
              );
              const exemptTotal = round2(reserveAnnualWages + youthAnnualWages);
              return (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
                  <span className="text-slate-300">
                    Beban Gaji Operasional Non-Cap:{' '}
                    <strong className="text-sky-300">
                      Reserve ({reserve.length}/20): {formatEuroM(reserveAnnualWages)}/thn
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-emerald-300">
                      Youth ({youth.length}/18): {formatEuroM(youthAnnualWages)}/thn
                    </strong>
                  </span>
                  <span className="font-mono font-bold text-slate-200">
                    Total Cap-Exempt: {formatEuroM(exemptTotal)}/thn
                  </span>
                </div>
              );
            })()}

            {/* Kartu Pemantau FIFA Financial Fair Play (FFP) */}
            {(() => {
              const ffpClubEntity = {
                id: gamerClub.id,
                name: gamerClub.name,
                marketTier: gamerClub.marketTier ?? 'MID_TABLE',
                coach: gamerClub.coachId
                  ? { id: gamerClub.coachId, name: '', tacticalRating: 70, preferredFormation: '4-3-3', preferredPhilosophy: 'Balanced', annualSalary: 2.5 }
                  : undefined,
                roster: cbaState.roster.map((p) => ({
                  id: p.id,
                  name: p.name,
                  age: p.age,
                  shirtNumber: 0,
                  primaryPosition: p.position as TacticalPosition,
                  secondaryPositions: [],
                  attributes: { pace: p.overall, shooting: p.overall, passing: p.overall, dribbling: p.overall, defending: p.overall, physical: p.overall, vision: p.overall, heading: p.overall, goalkeeping: p.position === 'GK' ? p.overall : 20 },
                  overall: p.overall,
                  potential: p.potential,
                  stamina: p.stamina,
                  injuryMatchesRemaining: 0,
                  yellowCardsAccumulated: 0,
                  suspendedMatchesRemaining: 0,
                  seasonStats: { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, averageRating: 6.5 },
                  contract: p.contract,
                })),
                reserveAcademyRoster: gamerClub.reserveAcademyRoster ?? [],
                finances: cbaState.finances,
              };
              const liveFfp = evaluateClubLiveFfpStatus({
                club: ffpClubEntity as unknown as import('../types/dynasty').ClubEntity,
                currentMatchweek: Math.max(1, Math.min(38, currentWeek)),
                currentLeagueRank: 10,
              });
              const scrColor =
                liveFfp.status === 'COMPLIANT' && !liveFfp.isScrWarning
                  ? 'text-emerald-300'
                  : liveFfp.isScrWarning
                    ? 'text-amber-300'
                    : 'text-rose-300';
              const scrBar =
                liveFfp.status === 'COMPLIANT' && !liveFfp.isScrWarning
                  ? 'bg-emerald-500'
                  : liveFfp.isScrWarning
                    ? 'bg-amber-400'
                    : 'bg-rose-500';
              const ffpBadge =
                liveFfp.status === 'COMPLIANT' && !liveFfp.isScrWarning
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                  : liveFfp.isScrWarning
                    ? 'border-amber-500/40 bg-amber-950/50 text-amber-200'
                    : 'border-rose-500/50 bg-rose-950/55 text-rose-200';
              const ffpLabel =
                liveFfp.status === 'COMPLIANT' && !liveFfp.isScrWarning
                  ? 'PATUH FFP (+2 Popularitas)'
                  : liveFfp.isScrWarning
                    ? 'WASPADA SCR (75%–85%)'
                    : liveFfp.status === 'MINOR_BREACH'
                      ? 'RISIKO RINGAN (Denda + Sell-to-Buy)'
                      : 'RISIKO BERAT (Embargo + -5 Draft)';
              return (
                <div className="mt-3 rounded-2xl border border-sky-500/30 bg-slate-950/85 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                        ⚖️ Kepatuhan FIFA Financial Fair Play (FFP)
                      </h4>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        Berjalan berdampingan dengan CBA Salary Cap. Batas sehat SCR ≤ 75%, defisit 3 musim ≥ -15% pendapatan, &amp; kas akhir wajib ≥ €0.
                      </p>
                    </div>
                    <span className={`rounded-lg border px-2 py-1 text-[10px] font-extrabold ${ffpBadge}`}>
                      {ffpLabel}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>Squad Cost Ratio (SCR)</span>
                        <span className={`font-mono text-xs font-extrabold ${scrColor}`}>
                          {liveFfp.squadCostRatioPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full transition-all ${scrBar}`}
                          style={{
                            width: `${Math.min(100, Math.max(4, liveFfp.squadCostRatioPct))}%`,
                          }}
                        />
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        Gaji Total {formatEuroM(liveFfp.totalSquadAndCoachPayroll)} + Belanja Bersih{' '}
                        {formatEuroM(liveFfp.netTransferSpendMillions)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="text-[10px] text-slate-400">
                        Neraca Bergulir 3 Musim
                      </div>
                      <div
                        className={`mt-1 font-mono text-sm font-extrabold ${
                          liveFfp.isRollingDeficitBreached
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {liveFfp.rolling3SeasonBalanceMillions >= 0 ? '+' : ''}
                        {formatEuroM(liveFfp.rolling3SeasonBalanceMillions)}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        Batas defisit: {formatEuroM(liveFfp.rolling3SeasonDeficitLimitMillions)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="text-[10px] text-slate-400">
                        No Overdue Payables &amp; Sanksi
                      </div>
                      <div
                        className={`mt-1 text-xs font-extrabold ${
                          liveFfp.hasOverduePayables ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {liveFfp.hasOverduePayables
                          ? 'Kas Negatif (Waspada Denda)'
                          : 'Kas Aman (Lunas)'}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-300">
                        Sanksi aktif:{' '}
                        <strong>
                          {liveFfp.activeFfpSanction === 'TRANSFER_EMBARGO'
                            ? 'Embargo 1 Musim'
                            : liveFfp.activeFfpSanction === 'SELL_TO_BUY'
                              ? 'Sell-to-Buy'
                              : 'Tidak Ada'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 space-y-2">
              <div className="text-xs font-bold text-slate-300">
                Riwayat Mutasi Keuangan Terbaru ({ledgerEntries.length} Entri)
              </div>
              {ledgerEntries.length > 0 ? (
                <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
                  {ledgerEntries.map((entry, idx) => (
                    <div
                      key={`${entry.week}_${entry.label}_${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                          Pekan {entry.week}
                        </span>
                        <span className="truncate text-slate-200">
                          {entry.label}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-extrabold tabular-nums ${
                          entry.amount >= 0
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {entry.amount >= 0 ? '+' : ''}
                        {formatEuroM(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                  Belum ada mutasi mingguan. Mainkan pertandingan pekan pertama
                  untuk mencatat pemasukan tiket stadion, sponsor, dan biaya
                  operasional pelatih.
                </div>
              )}
            </div>
          </div>
          {extraFinanceFooter}
        </div>
      )}

      {/* SUB-TAB 2: PEMAIN MUDA / DRAFT */}
      {activeSubTab === 'DRAFT_POOL' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  🎓 Bursa Pemain Muda 2 Putaran (40 Prospek · Musim #
                  {cbaState.seasonYear})
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Urutan pemilihan mengikuti klasemen akhir musim (reverse-standings) &amp; penalti Zona Pajak (€125M). Pemain terpilih otomatis masuk Tim Cadangan (RESERVE) dengan kontrak rookie 2 tahun (Cap-Exempt).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onSimulateDraftUntilUserTurn && (
                  <button
                    type="button"
                    disabled={isDraftComplete || isUserDraftTurn}
                    onClick={onSimulateDraftUntilUserTurn}
                    className="min-h-[48px] rounded-xl bg-sky-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    Simulasikan Hingga Giliran Saya
                  </button>
                )}
                {(['ALL', 1, 2] as const).map((r) => (
                  <button
                    key={String(r)}
                    type="button"
                    onClick={() => setRoundFilter(r)}
                    className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold ${
                      roundFilter === r
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {r === 'ALL' ? 'Semua' : `Putaran ${r}`}
                  </button>
                ))}
                <select
                  value={posFilter}
                  onChange={(e) => setPosFilter(e.target.value)}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
                >
                  <option value="ALL">Semua Posisi</option>
                  {POS_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Banner Giliran Draft Aktif */}
            <div
              className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                isDraftComplete
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                  : isUserDraftTurn
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                    : 'border-sky-500/40 bg-sky-950/20 text-sky-200'
              }`}
            >
              {isDraftComplete ? (
                <span>
                  ✅ Seluruh 40 slot pemilihan pemain muda musim #{cbaState.seasonYear}{' '}
                  telah selesai. Prospek Putaran 2 U-21 yang tersisa dapat direkrut ke Tim Cadangan U-21 (€0,35M).
                </span>
              ) : currentDraftSlot ? (
                <>
                  <span>
                    <strong className="uppercase tracking-wide">
                      {isUserDraftTurn
                        ? '🔔 GILIRAN ANDA MEMILIH'
                        : '⏳ GILIRAN KLUB AI'}
                    </strong>{' '}
                    — Pilihan #{currentDraftSlot.pickNumber} (Putaran{' '}
                    {currentDraftSlot.round}) •{' '}
                    <strong>{currentDraftSlot.clubName}</strong>
                    {currentDraftSlot.isFrozenPenalty
                      ? ' (Digeser ke akhir Putaran 1 akibat Zona Pajak €125M)'
                      : ''}
                  </span>
                  <span className="font-mono text-[11px] font-bold">
                    Progres: {draftCursorIndex}/{resolvedDraftOrder.length}
                  </span>
                </>
              ) : (
                <span>Urutan Draft siap dijalankan.</span>
              )}
            </div>

            {/* Urutan Draft Pick 2 Putaran (Horizontal Strip) */}
            {resolvedDraftOrder.length > 0 && (
              <div className="mt-3">
                <div className="mb-1.5 text-[11px] font-bold text-slate-300">
                  Urutan Draft Pick (40 Slot · Putaran 1 &amp; 2):
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {resolvedDraftOrder.map((slot, idx) => {
                    const isCurrent = idx === draftCursorIndex;
                    const isDone = idx < draftCursorIndex;
                    const isMine = slot.clubId === gamerClub.id;
                    return (
                      <div
                        key={`${slot.round}_${slot.pickNumber}`}
                        className={`shrink-0 rounded-xl border px-2.5 py-2 text-[10px] ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-400/20 text-white'
                            : isDone
                              ? 'border-slate-800 bg-slate-950/40 text-slate-500'
                              : isMine
                                ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
                                : 'border-slate-800 bg-slate-950/80 text-slate-300'
                        }`}
                      >
                        <div className="font-extrabold">
                          #{slot.pickNumber} • R{slot.round}
                          {slot.isFrozenPenalty ? ' ❄️' : ''}
                        </div>
                        <div className="mt-0.5 max-w-[110px] truncate">
                          {isMine ? `★ ${slot.clubName}` : slot.clubName}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Riwayat Pick Terbaru */}
            {cbaState.draftPickLogs && cbaState.draftPickLogs.length > 0 && (
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/65 p-3">
                <div className="mb-1.5 text-[11px] font-bold text-slate-300">
                  Riwayat Draft Terbaru ({cbaState.draftPickLogs.length} Pick)
                </div>
                <div className="max-h-[120px] space-y-1 overflow-y-auto pr-1 text-[11px]">
                  {[...cbaState.draftPickLogs].reverse().map((log) => (
                    <div
                      key={`${log.pickNumber}_${log.prospectId}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-slate-300"
                    >
                      <span>
                        <strong className="text-amber-300">
                          #{log.pickNumber} (R{log.round})
                        </strong>{' '}
                        {log.clubName} →{' '}
                        <strong className="text-white">
                          {log.prospectName}
                        </strong>{' '}
                        ({log.position}, OVR {log.overall})
                      </span>
                      {log.isUser && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                          KLUB ANDA
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Aset Draft Pick Milik Klub */}
            <div className="mt-3 flex flex-wrap gap-2">
              {cbaState.finances.draftPicks.length > 0 ? (
                cbaState.finances.draftPicks.map((pick) => (
                  <span
                    key={pick.id}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      pick.frozenToEndOfRound
                        ? 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    🎫 Pick R{pick.round} • {pick.seasonYear} (
                    {pick.originalClubName})
                    {pick.frozenToEndOfRound
                      ? ' • Dibekukan ke Akhir Putaran (Zona Pajak II)'
                      : ''}
                  </span>
                ))
              ) : (
                <span className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300">
                  Seluruh hak pilih pemain musim ini telah digunakan.
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {filteredDraftPool.map((prospect) => {
                const pickRank = Number(prospect.id.split('_').pop()) || 0;
                const isDrafted = cbaState.draftedIds.includes(prospect.id);
                const noPickLeft = cbaState.finances.draftPicks.length === 0;
                const isReserveFull =
                  (gamerClub.reserveAcademyRoster ?? []).length >= 25;
                const canDraftNow =
                  !isDrafted &&
                  !noPickLeft &&
                  !isReserveFull &&
                  (resolvedDraftOrder.length === 0 || isUserDraftTurn);
                const canTwoWaySign =
                  Boolean(onSignProspectTwoWay) &&
                  !isDrafted &&
                  prospect.projectedRound === 2 &&
                  prospect.age <= 21 &&
                  capReport.twoWayCount < CBA_CONSTANTS.TWO_WAY_MAX;

                return (
                  <div
                    key={prospect.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                      isDrafted
                        ? 'border-emerald-500/40 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          #{pickRank} • R{prospect.projectedRound}
                        </span>
                        <span className="truncate text-xs font-extrabold text-white">
                          {prospect.name}
                        </span>
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          {prospect.position}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {prospect.archetype} • Usia {prospect.age}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-bold text-white">
                          OVR {prospect.overall}
                        </span>
                        <span
                          className={`font-bold ${getQualitativePotentialColor(
                            prospect.overall,
                            prospect.potential,
                            prospect.age
                          )}`}
                        >
                          {getQualitativePotentialLabel(
                            prospect.overall,
                            prospect.potential,
                            prospect.age
                          )}
                        </span>
                        <span className="text-amber-200">
                          Rookie {formatEuroM(prospect.rookieScaleSalary)}/thn
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!canDraftNow}
                        onClick={() => onDraftProspect(prospect)}
                        className={`min-h-[48px] shrink-0 rounded-xl px-3 text-xs font-extrabold transition-colors ${
                          isDrafted
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : !canDraftNow
                              ? 'bg-slate-800 text-slate-500'
                              : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        }`}
                      >
                        {isDrafted ? 'Terpilih' : 'Pilih Pemain (Draft)'}
                      </button>

                      {prospect.projectedRound === 2 &&
                        !isDrafted &&
                        onSignProspectTwoWay && (
                          <button
                            type="button"
                            disabled={!canTwoWaySign}
                            onClick={() => onSignProspectTwoWay(prospect)}
                            title={
                              prospect.age > 21
                                ? 'Hanya prospek usia <= 21 tahun'
                                : capReport.twoWayCount >=
                                    CBA_CONSTANTS.TWO_WAY_MAX
                                  ? 'Slot Tim Cadangan U-21 penuh (2/2)'
                                  : 'Rekrut langsung ke Tim Cadangan U-21 (€0,35M di luar batas gaji)'
                            }
                            className="min-h-[48px] shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
                          >
                            Rekrut Cadangan U-21
                          </button>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: BURSA PEMAIN */}
      {activeSubTab === 'FREE_AGENT' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Bursa Pemain Bebas Transfer ({filteredFreeAgents.length} Pemain)
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Gelombang Aktif:{' '}
                  <strong className="text-amber-300">
                    Gelombang {currentFaWave}/3
                  </strong>{' '}
                  • Sisa Ruang Gaji:{' '}
                  <strong className="text-emerald-300">
                    {formatEuroM(capReport.availableCapSpace)}
                  </strong>{' '}
                  • Slot Pengecualian Gaji:{' '}
                  <strong className="text-sky-300">
                    {capReport.canUseTaxpayerMLE
                      ? formatEuroM(cbaState.finances.mleRemaining)
                      : 'Terkunci'}
                  </strong>
                </p>
                {calendarInfo && (
                  <div
                    className={`mt-2 inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                      isTransferWindowActive
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {isTransferWindowActive
                      ? calendarInfo.transferWindowLabel ?? 'Bursa Transfer Dibuka'
                      : `Bursa Transfer Tutup — ${getNextTransferWindowDescription(calendarInfo.weekOfYear)}`}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onAdvanceFreeAgencyWave && (
                  <button
                    type="button"
                    onClick={onAdvanceFreeAgencyWave}
                    className="min-h-[48px] rounded-xl bg-sky-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
                  >
                    {currentFaWave < 3
                      ? 'Lanjut ke Gelombang Berikutnya'
                      : 'Simulasikan Aktivitas Pasar AI'}
                  </button>
                )}
                <select
                  value={faPosFilter}
                  onChange={(e) => setFaPosFilter(e.target.value)}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
                >
                  <option value="ALL">Semua Posisi</option>
                  {POS_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter 3 Gelombang Free Agency */}
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  { id: 'ALL', label: 'Semua Gelombang' },
                  { id: 1, label: 'Gelombang 1: Bintang 78+' },
                  { id: 2, label: 'Gelombang 2: Rotasi 70-77' },
                  { id: 3, label: 'Gelombang 3: Veteran Min' },
                ] as const
              ).map((w) => (
                <button
                  key={String(w.id)}
                  type="button"
                  onClick={() => setFaWaveFilter(w.id)}
                  className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold ${
                    faWaveFilter === w.id
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            {cbaState.lastAiFaLogs && cbaState.lastAiFaLogs.length > 0 && (
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/65 p-3">
                <div className="mb-1 text-[11px] font-bold text-amber-300">
                  Aktivitas Perekrutan Klub AI Gelombang Terakhir:
                </div>
                <div className="max-h-[110px] space-y-1 overflow-y-auto pr-1 text-[11px] text-slate-300">
                  {cbaState.lastAiFaLogs.map((line, i) => (
                    <div key={`${i}_${line.slice(0, 12)}`}>• {line}</div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {filteredFreeAgents.map((fa) => {
                const checkTwoWay =
                  fa.contract.isTwoWay || fa.age <= 21
                    ? validateContractSigning({
                        roster: cbaState.roster,
                        finances: cbaState.finances,
                        offeredSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
                        isBirdRightsExtension: false,
                        isTwoWaySigning: true,
                        candidateAge: fa.age,
                      })
                    : null;

                return (
                  <div
                    key={fa.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                            {fa.position}
                          </span>
                          <span className="text-xs font-extrabold text-white">
                            {fa.name}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                              fa.waveTier === 1
                                ? 'bg-amber-500/20 text-amber-300'
                                : fa.waveTier === 2
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            Gelombang {fa.waveTier}
                          </span>
                          {(fa.contract.isTwoWay || fa.age <= 21) && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                              Kandidat Cadangan U-21
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-400">
                          <span>Usia {fa.age}</span>
                          <span className="font-bold text-amber-300">
                            OVR {fa.overall}
                          </span>
                          <span
                            className={`font-bold ${getQualitativePotentialColor(
                              fa.overall,
                              fa.potential,
                              fa.age
                            )}`}
                          >
                            {getQualitativePotentialLabel(
                              fa.overall,
                              fa.potential,
                              fa.age
                            )}
                          </span>
                          <span>Target: {fa.preferredYears} thn</span>
                        </div>
                        {fa.traits && fa.traits.length > 0 && (
                          <div className="mt-1.5">
                            <TraitBadgeList traits={fa.traits} variant="compact" />
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-extrabold text-emerald-300">
                          {formatEuroM(fa.askingSalary)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Permintaan /thn
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!isTransferWindowActive && !isEmergencyRosterLow}
                        onClick={() => {
                          setFaOfferTarget(fa);
                          setFaOfferSalary(fa.askingSalary);
                          setFaOfferYears(fa.preferredYears);
                          setFaUseMLE(
                            capReport.totalCapPayroll >
                              CBA_CONSTANTS.SOFT_SALARY_CAP &&
                              capReport.canUseTaxpayerMLE &&
                              cbaState.finances.mleRemaining > 0
                          );
                          setFaOfferFeedback(null);
                        }}
                        className="min-h-[48px] flex-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {isTransferWindowActive || isEmergencyRosterLow
                          ? 'Tawar Kontrak'
                          : 'Bursa Tutup'}
                      </button>

                      {(fa.contract.isTwoWay || fa.age <= 21) && (
                        <button
                          type="button"
                          disabled={!checkTwoWay?.allowed}
                          onClick={() =>
                            onSignFreeAgent(
                              fa,
                              CBA_CONSTANTS.TWO_WAY_SALARY,
                              1,
                              true
                            )
                          }
                          className="min-h-[48px] rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/25 disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
                        >
                          Cadangan U-21 (€0,35M)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TUKAR PEMAIN */}
      {activeSubTab === 'TRADE' && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-4 ${
              tradeEval.isLegal
                ? 'border-emerald-500/50 bg-emerald-950/25'
                : 'border-rose-500/50 bg-rose-950/25'
            }`}
          >
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-extrabold ${
                  !isTransferWindowActive || isTradeDeadlinePassed
                    ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                    : 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                }`}
              >
                {isOffseason
                  ? 'Bursa Pergantian Musim Terbuka'
                  : !isTransferWindowActive && calendarInfo
                    ? `Bursa Transfer Tutup — ${getNextTransferWindowDescription(calendarInfo.weekOfYear)}`
                    : !isTransferWindowActive
                      ? 'Bursa Transfer Tutup (Dibuka Pra-Musim & Januari)'
                      : calendarInfo?.transferWindowLabel ??
                        (isTradeDeadlinePassed
                          ? `Batas Waktu Tukar Pemain Lewat (Pekan ${currentWeek}/${CBA_CONSTANTS.TRADE_DEADLINE_WEEK})`
                          : `Batas Waktu Tukar Pemain: Pekan ${currentWeek}/${CBA_CONSTANTS.TRADE_DEADLINE_WEEK}`)}
              </span>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-200">
                Aturan Liga:{' '}
                {capReport.totalCapPayroll >= CBA_CONSTANTS.SECOND_APRON
                  ? '100% (Zona Pajak €125M · Maks 1 Pemain)'
                  : capReport.totalCapPayroll >= CBA_CONSTANTS.FIRST_APRON
                    ? '110% (Zona Pajak €112M)'
                    : capReport.totalCapPayroll <= CBA_CONSTANTS.SOFT_SALARY_CAP
                      ? 'Bebas hingga Batas Gaji Liga (€85M)'
                      : '125% (+€0,25M)'}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-bold text-slate-200">
                Nilai Paket: Anda {userPackageScore} poin vs{' '}
                {activePartnerClub?.shortName ?? 'Lawan'} {partnerPackageScore} poin
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      tradeEval.isLegal
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {tradeEval.isLegal ? 'SAH' : 'DITOLAK'}
                  </span>
                  <span className="text-xs font-bold text-white">
                    Keluar: {formatEuroM(outSalaryTotal)}
                    {selectedOutPickIds.length > 0
                      ? ` + ${selectedOutPickIds.length} Hak Pilih`
                      : ''}{' '}
                    • Masuk: {formatEuroM(inSalaryTotal)}
                    {selectedInPickIds.length > 0
                      ? ` + ${selectedInPickIds.length} Hak Pilih`
                      : ''}{' '}
                    • Proyeksi Total Gaji: {formatEuroM(projectedTradePayroll)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  {tradeEval.reason}
                </p>
              </div>
              <button
                type="button"
                disabled={
                  !tradeEval.isLegal ||
                  !activePartnerClub ||
                  !isTransferWindowActive
                }
                onClick={() => {
                  if (!activePartnerClub) return;
                  const result = onExecuteTrade({
                    partnerClubId: activePartnerClub.id,
                    outgoingPlayers,
                    incomingPlayers,
                    outgoingPickIds: selectedOutPickIds,
                    incomingPickIds: selectedInPickIds,
                  });
                  if (result) {
                    setTradeOutcome(result);
                    if (result.accepted) {
                      setSelectedOutIds([]);
                      setSelectedInIds([]);
                      setSelectedOutPickIds([]);
                      setSelectedInPickIds([]);
                    }
                  } else {
                    setSelectedOutIds([]);
                    setSelectedInIds([]);
                    setSelectedOutPickIds([]);
                    setSelectedInPickIds([]);
                  }
                }}
                className="min-h-[48px] rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
              >
                Ajukan Pertukaran
              </button>
            </div>

            {tradeOutcome && (
              <div
                className={`mt-3 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  tradeOutcome.accepted
                    ? 'border-emerald-400/50 bg-emerald-950/40 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-950/40 text-amber-200'
                }`}
              >
                {tradeOutcome.reason}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Outgoing Assets */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
              <h3 className="text-sm font-bold text-white">
                📤 Aset Keluar ({gamerClub.shortName})
              </h3>
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {standardRoster.map((p) => {
                  const checked = selectedOutIds.includes(p.id);
                  const valuation = calculateAdjustedPlayerValuation(
                    buildValuationEntity(p, players[p.id])
                  );
                  const isTransferBlocked = Boolean(
                    valuation.transferBlockedReason
                  );
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isTransferBlocked}
                      title={valuation.transferBlockedReason}
                      onClick={() => {
                        if (isTransferBlocked) return;
                        setSelectedOutIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        );
                      }}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                        isTransferBlocked
                          ? 'cursor-not-allowed border-rose-500/40 bg-rose-950/25 opacity-65'
                          : checked
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800 bg-slate-950/70 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-white">
                          {checked ? '✓ ' : ''}
                          {p.name}
                        </span>{' '}
                        <span className="text-slate-400">
                          ({p.position} • OVR {p.overall})
                        </span>
                        {isTransferBlocked && (
                          <span className="mt-0.5 block text-[10px] font-semibold text-rose-300">
                            Cedera Panjang — Tak Bisa Dilepas
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-extrabold text-amber-300">
                          {formatEuroM(p.contract.annualSalary)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Nilai {formatEuroM(valuation.adjustedMarketValue)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {cbaState.finances.draftPicks.length > 0 && (
                <div className="border-t border-slate-800 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-bold text-amber-200">
                    Sertakan Draft Pick Keluar:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cbaState.finances.draftPicks.map((pick) => {
                      const active = selectedOutPickIds.includes(pick.id);
                      return (
                        <button
                          key={pick.id}
                          type="button"
                          onClick={() =>
                            setSelectedOutPickIds((prev) =>
                              prev.includes(pick.id)
                                ? prev.filter((id) => id !== pick.id)
                                : [...prev, pick.id]
                            )
                          }
                          className={`min-h-[48px] rounded-lg border px-2.5 text-[11px] font-semibold ${
                            active
                              ? 'border-amber-400 bg-amber-400 text-slate-950'
                              : pick.frozenToEndOfRound
                                ? 'border-rose-500/50 bg-rose-950/30 text-rose-200'
                                : 'border-slate-700 bg-slate-950 text-amber-200'
                          }`}
                        >
                          {active ? '✓ ' : ''}🎫 R{pick.round} •{' '}
                          {pick.seasonYear}
                          {pick.frozenToEndOfRound ? ' (Beku)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Incoming Assets from REAL AI Club */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  📥 Target Klub AI
                </h3>
                <select
                  value={partnerClubId}
                  onChange={(e) => {
                    setPartnerClubId(e.target.value);
                    setSelectedInIds([]);
                    setSelectedInPickIds([]);
                    setTradeOutcome(null);
                  }}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-white"
                >
                  {aiClubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {partnerPlayers.map((p) => {
                  const checked = selectedInIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedInIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                        checked
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-slate-800 bg-slate-950/70 hover:bg-slate-800/70'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-white">
                          {checked ? '✓ ' : ''}
                          {p.name}
                        </span>{' '}
                        <span className="text-slate-400">
                          ({p.position} • OVR {p.overall})
                        </span>
                      </div>
                      <span className="font-extrabold text-emerald-300">
                        {formatEuroM(p.contract.annualSalary)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {partnerPicks.length > 0 && (
                <div className="border-t border-slate-800 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-bold text-emerald-200">
                    Sertakan Draft Pick Masuk ({activePartnerClub?.shortName}):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {partnerPicks.map((pick) => {
                      const active = selectedInPickIds.includes(pick.id);
                      return (
                        <button
                          key={pick.id}
                          type="button"
                          onClick={() =>
                            setSelectedInPickIds((prev) =>
                              prev.includes(pick.id)
                                ? prev.filter((id) => id !== pick.id)
                                : [...prev, pick.id]
                            )
                          }
                          className={`min-h-[48px] rounded-lg border px-2.5 text-[11px] font-semibold ${
                            active
                              ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                              : 'border-slate-700 bg-slate-950 text-emerald-200'
                          }`}
                        >
                          {active ? '✓ ' : ''}🎫 R{pick.round} •{' '}
                          {pick.seasonYear}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* MODAL NEGOSIASI KONTRAK INTERAKTIF */}
      {negotiatingPlayer && (() => {
        const fairSalary = estimateFairMarketSalary({
          overall: negotiatingPlayer.overall,
          age: negotiatingPlayer.age,
          yearsWithClub: negotiatingPlayer.contract.yearsWithClub,
        });
        const maxAllowed = calculateMaxAllowedSalary(
          negotiatingPlayer.contract.yearsWithClub
        );
        const willingnessScore = calculateContractOfferWillingness({
          player: negotiatingPlayer,
          offer: {
            offeredSalary: offerSalary,
            offeredYears: offerYears,
            useMLEIfOverCap,
          },
          squadMorale,
        });
        const hasFullBird = negotiatingPlayer.contract.yearsWithClub >= 2;
        const hasEarlyBird = negotiatingPlayer.contract.yearsWithClub === 1;
        const salaryDelta = round2(
          offerSalary - negotiatingPlayer.contract.annualSalary
        );
        const projectedPayroll = round2(capReport.totalCapPayroll + salaryDelta);
        const projectedCapSpace = round2(
          Math.max(0, CBA_CONSTANTS.SOFT_SALARY_CAP - projectedPayroll)
        );
        const isClubOverSoftCap =
          capReport.totalCapPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP ||
          projectedPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP;
        const mleRemaining = round2(cbaState.finances.mleRemaining);
        const canCheckMLE =
          isClubOverSoftCap &&
          mleRemaining > 0 &&
          capReport.totalCapPayroll < CBA_CONSTANTS.SECOND_APRON;
        const triggersHardCapOnSubmit =
          !hasFullBird &&
          !hasEarlyBird &&
          isClubOverSoftCap &&
          useMLEIfOverCap &&
          offerSalary > CBA_CONSTANTS.MLE_TAXPAYER;

        const willingnessColorClass =
          willingnessScore >= 70
            ? 'bg-emerald-500 text-emerald-300'
            : willingnessScore >= 50
              ? 'bg-amber-400 text-amber-300'
              : 'bg-rose-500 text-rose-300';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contract-negotiation-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          >
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                      {negotiatingPlayer.position}
                    </span>
                    <h3
                      id="contract-negotiation-title"
                      className="text-base font-extrabold text-white"
                    >
                      Negosiasi Kontrak — {negotiatingPlayer.name}
                    </h3>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>Usia {negotiatingPlayer.age}</span>
                    <span>•</span>
                    <span>
                      OVR{' '}
                      <strong className="text-amber-300">
                        {negotiatingPlayer.overall}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Kontrak saat ini:{' '}
                      <strong className="text-slate-200">
                        {formatEuroM(negotiatingPlayer.contract.annualSalary)}/thn
                      </strong>{' '}
                      ({negotiatingPlayer.contract.yearsRemaining} thn)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNegotiatingPlayerId(null)}
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Tutup
                </button>
              </div>

              {/* Status Hak Kontrak & Estimasi Harga Pasar */}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Estimasi Harga Pasar
                  </div>
                  <div className="mt-1 text-base font-extrabold text-emerald-300 tabular-nums">
                    {formatEuroM(fairSalary)}
                    <span className="text-[10px] font-normal text-slate-400">
                      /musim
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Status Loyalitas Kontrak
                  </div>
                  <div className="mt-1 text-xs font-extrabold">
                    {hasFullBird ? (
                      <span className="text-sky-300">
                        HAK LOYALITAS KLUB ({negotiatingPlayer.contract.yearsWithClub} thn)
                      </span>
                    ) : hasEarlyBird ? (
                      <span className="text-cyan-300">
                        LOYALITAS AWAL (1 thn)
                      </span>
                    ) : (
                      <span className="text-slate-300">
                        Kontrak Standar (Ruang Gaji)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {negotiatingPlayer.traits && negotiatingPlayer.traits.length > 0 && (
                <div className="mt-3">
                  <TraitBadgeList
                    traits={negotiatingPlayer.traits}
                    variant="compact"
                  />
                </div>
              )}

              {/* Slider Tawaran Gaji */}
              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="salary-offer-slider"
                    className="font-bold text-slate-200"
                  >
                    Tawaran Gaji Tahunan
                  </label>
                  <span className="font-mono text-base font-extrabold text-amber-300 tabular-nums">
                    {formatEuroM(offerSalary)}/thn
                  </span>
                </div>
                <input
                  id="salary-offer-slider"
                  type="range"
                  min={CBA_CONSTANTS.VETERAN_MINIMUM}
                  max={maxAllowed}
                  step={0.1}
                  value={offerSalary}
                  onChange={(e) => {
                    setOfferSalary(round2(Number(e.target.value)));
                    setNegotiationFeedback(null);
                  }}
                  className="mt-2.5 h-2 w-full cursor-pointer accent-emerald-400"
                />
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Min: {formatEuroM(CBA_CONSTANTS.VETERAN_MINIMUM)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOfferSalary(
                        round2(
                          Math.max(
                            CBA_CONSTANTS.VETERAN_MINIMUM,
                            Math.min(maxAllowed, fairSalary)
                          )
                        )
                      );
                      setNegotiationFeedback(null);
                    }}
                    className="font-bold text-emerald-300 underline hover:text-emerald-200"
                  >
                    Sesuaikan Harga Pasar ({formatEuroM(fairSalary)})
                  </button>
                  <span className="text-slate-400">Maks Liga: {formatEuroM(maxAllowed)}</span>
                </div>
              </div>

              {/* Pilihan Durasi 1 - 5 Tahun */}
              <div className="mt-3">
                <div className="mb-1.5 text-xs font-bold text-slate-200">
                  Durasi Kontrak Baru (1–5 Tahun)
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setOfferYears(yr);
                        setNegotiationFeedback(null);
                      }}
                      className={`min-h-[48px] rounded-xl border text-xs font-extrabold transition-colors ${
                        offerYears === yr
                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {yr} Thn
                    </button>
                  ))}
                </div>
              </div>

              {/* Kotak Centang Pengecualian Gaji jika Klub di Atas Batas Gaji */}
              {isClubOverSoftCap && (
                <div className="mt-3 rounded-xl border border-sky-500/35 bg-sky-950/20 p-3">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={useMLEIfOverCap}
                      disabled={!canCheckMLE}
                      onChange={(e) => {
                        setUseMLEIfOverCap(e.target.checked);
                        setNegotiationFeedback(null);
                      }}
                      className="mt-0.5 h-4 w-4 accent-sky-400"
                    />
                    <div>
                      <div className="font-bold text-sky-200">
                        Gunakan Slot Pengecualian Gaji ({formatEuroM(mleRemaining)})
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {!canCheckMLE
                          ? capReport.totalCapPayroll >= CBA_CONSTANTS.SECOND_APRON
                            ? 'Terkunci: Klub melewati Batas Zona Pajak (€125M).'
                            : 'Slot Pengecualian Gaji musim ini sudah habis.'
                          : triggersHardCapOnSubmit
                            ? 'Tawaran > €4,50M akan mengunci Batas Zona Pajak (€112M).'
                            : 'Di atas Batas Gaji Liga, pemain tanpa Hak Loyalitas Klub dapat dikontrak via slot ini.'}
                      </div>
                    </div>
                  </label>
                </div>
              )}

              {/* Indikator Persentase Kesediaan Pemain */}
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Kesediaan Pemain
                  </span>
                  <span
                    className={`font-mono text-sm font-extrabold tabular-nums ${
                      willingnessScore >= 70
                        ? 'text-emerald-300'
                        : willingnessScore >= 50
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {willingnessScore}%
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${willingnessColorClass.split(' ')[0]}`}
                    style={{ width: `${willingnessScore}%` }}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    {willingnessScore >= 70
                      ? 'Pemain & agen cenderung menerima tawaran ini (ambang ≥ 70%).'
                      : willingnessScore >= 50
                        ? 'Pemain masih ragu; naikkan gaji atau sesuaikan durasi.'
                        : 'Tawaran terlalu rendah dan berpotensi langsung ditolak.'}
                  </span>
                  <span className="tabular-nums">
                    Total Gaji: <strong className="text-white">{formatEuroM(projectedPayroll)}</strong> • Sisa Ruang Gaji: <strong className="text-emerald-300">{formatEuroM(projectedCapSpace)}</strong>
                  </span>
                </div>
              </div>

              {negotiationFeedback && (
                <div
                  className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${
                    negotiationFeedback.accepted
                      ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                      : 'border-rose-500/45 bg-rose-950/35 text-rose-200'
                  }`}
                >
                  {negotiationFeedback.message}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNegotiatingPlayerId(null)}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const result = onExtendContract(
                      negotiatingPlayer.id,
                      offerSalary,
                      offerYears,
                      useMLEIfOverCap
                    );
                    if (result && !result.accepted) {
                      setNegotiationFeedback({
                        accepted: false,
                        message: result.feedback,
                      });
                    } else {
                      setNegotiatingPlayerId(null);
                    }
                  }}
                  className="min-h-[48px] rounded-xl bg-emerald-500 px-5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  Ajukan Tawaran
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL KONFIRMASI WAIVE & STRETCH PROVISION */}
      {waiveModalPlayer && (() => {
        const preview = previewWaiveImpact({
          playerId: waiveModalPlayer.id,
          roster: cbaState.roster,
          finances: cbaState.finances,
          useStretchProvision: waiveUseStretch,
        });
        if (!preview) return null;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="waive-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          >
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-rose-500/40 bg-slate-900 p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h3
                    id="waive-modal-title"
                    className="text-base font-extrabold text-white"
                  >
                    Putus Kontrak — {waiveModalPlayer.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {waiveModalPlayer.position} • OVR {waiveModalPlayer.overall} • Kontrak{' '}
                    {formatEuroM(waiveModalPlayer.contract.annualSalary)}/thn (
                    {waiveModalPlayer.contract.yearsRemaining} thn tersisa)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWaiveModalPlayerId(null)}
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Tutup
                </button>
              </div>

              {!waiveModalPlayer.contract.isTwoWay && (
                <div className="mt-4 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Pilih Skema Putus Kontrak
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setWaiveUseStretch(false)}
                      className={`min-h-[48px] rounded-xl border p-3 text-left transition-colors ${
                        !waiveUseStretch
                          ? 'border-rose-400 bg-rose-500/15 text-white'
                          : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="text-xs font-extrabold">Putus Kontrak</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Beban gaji 60% tahun berjalan ditanggung penuh musim ini.
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!preview.canStretch}
                      onClick={() => setWaiveUseStretch(true)}
                      className={`min-h-[48px] rounded-xl border p-3 text-left transition-colors ${
                        waiveUseStretch && preview.canStretch
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:bg-slate-800/70 disabled:cursor-not-allowed disabled:opacity-50'
                      }`}
                    >
                      <div className="text-xs font-extrabold">
                        Putus Kontrak (Cicil 2 Musim)
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {preview.canStretch
                          ? '70% total sisa kontrak dicicil rata 2 musim untuk membuka ruang gaji segera.'
                          : preview.stretchIneligibleReason}
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Simulasi Perubahan Sisa Ruang Gaji */}
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  Simulasi Dampak Batas Gaji Liga
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Sisa Ruang Gaji</span>
                  <span className="font-mono font-extrabold text-emerald-300 tabular-nums">
                    {formatEuroM(preview.currentCapSpace)} →{' '}
                    {formatEuroM(preview.projectedCapSpace)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Total Gaji Skuad</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatEuroM(preview.currentTotalPayroll)} →{' '}
                    {formatEuroM(preview.projectedTotalPayroll)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Beban Putus Kontrak</span>
                  <span className="font-mono font-extrabold text-rose-300 tabular-nums">
                    {formatEuroM(preview.currentDeadCap)} →{' '}
                    {formatEuroM(preview.projectedDeadCap)} (+
                    {formatEuroM(preview.addedDeadCap)})
                  </span>
                </div>
                {preview.nextSeasonDeadCap > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      Cicilan Musim Depan
                    </span>
                    <span className="font-mono font-bold text-amber-300 tabular-nums">
                      +{formatEuroM(preview.nextSeasonDeadCap)}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 rounded-xl border border-sky-500/30 bg-sky-950/20 px-3 py-2 text-[11px] text-sky-200">
                Pemain yang dilepas akan langsung masuk ke{' '}
                <strong>Bursa Pemain</strong> sehingga dapat direkrut klub lain.
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setWaiveModalPlayerId(null)}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!preview.canWaive}
                  onClick={() => {
                    onWaivePlayer(
                      waiveModalPlayer.id,
                      waiveUseStretch && preview.canStretch
                    );
                    setWaiveModalPlayerId(null);
                  }}
                  className="min-h-[48px] rounded-xl bg-rose-500 px-5 text-xs font-extrabold text-white hover:bg-rose-400 disabled:bg-slate-800 disabled:text-slate-500"
                >
                  Konfirmasi Putus Kontrak
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL TAWAR KONTRAK FREE AGENT */}
      {faOfferTarget && (() => {
        const previewSign = signFreeAgentPlayer({
          freeAgent: faOfferTarget,
          roster: cbaState.roster,
          finances: ensureExtendedClubFinances(cbaState.finances),
          squadMorale,
          offeredSalary: faOfferSalary,
          offeredYears: faOfferYears,
          useMLE: faUseMLE,
        });
        const maxOfferCap = Math.max(
          round2(faOfferTarget.askingSalary * 1.5),
          calculateMaxAllowedSalary(0)
        );
        const projectedPayrollFa = round2(
          capReport.totalCapPayroll + faOfferSalary
        );
        const projectedSpaceFa = round2(
          Math.max(0, CBA_CONSTANTS.SOFT_SALARY_CAP - projectedPayrollFa)
        );

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fa-offer-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          >
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-emerald-500/40 bg-slate-900 p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h3
                    id="fa-offer-modal-title"
                    className="text-base font-extrabold text-white"
                  >
                    Tawar Kontrak Free Agent — {faOfferTarget.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {faOfferTarget.position} • OVR {faOfferTarget.overall} •
                    Usia {faOfferTarget.age} • Gelombang {faOfferTarget.waveTier}
                  </p>
                  {faOfferTarget.traits && faOfferTarget.traits.length > 0 && (
                    <div className="mt-2">
                      <TraitBadgeList
                        traits={faOfferTarget.traits}
                        variant="compact"
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFaOfferTarget(null)}
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Tutup
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[11px] text-slate-400">
                    Permintaan Pasar
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-amber-300">
                    {formatEuroM(faOfferTarget.askingSalary)}/thn (
                    {faOfferTarget.preferredYears} thn)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[11px] text-slate-400">
                    Sisa Ruang / Pengecualian Gaji
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-emerald-300">
                    {formatEuroM(capReport.availableCapSpace)} /{' '}
                    {capReport.canUseTaxpayerMLE
                      ? formatEuroM(cbaState.finances.mleRemaining)
                      : 'Terkunci'}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Tawaran Gaji Tahunan
                  </span>
                  <span className="font-mono font-extrabold text-emerald-300">
                    {formatEuroM(faOfferSalary)}/thn
                  </span>
                </div>
                <input
                  type="range"
                  min={CBA_CONSTANTS.VETERAN_MINIMUM}
                  max={maxOfferCap}
                  step={0.1}
                  value={faOfferSalary}
                  onChange={(e) => {
                    setFaOfferSalary(round2(Number(e.target.value)));
                    setFaOfferFeedback(null);
                  }}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="mt-4">
                <div className="mb-1.5 text-xs font-bold text-slate-200">
                  Durasi Kontrak
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setFaOfferYears(yr);
                        setFaOfferFeedback(null);
                      }}
                      className={`min-h-[48px] rounded-xl border text-xs font-extrabold ${
                        faOfferYears === yr
                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {yr} Thn
                    </button>
                  ))}
                </div>
              </div>

              {capReport.totalCapPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP &&
                capReport.canUseTaxpayerMLE &&
                cbaState.finances.mleRemaining > 0 && (
                  <label className="mt-4 flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-sky-500/35 bg-sky-950/25 px-3 py-2 text-xs text-sky-100">
                    <input
                      type="checkbox"
                      checked={faUseMLE}
                      onChange={(e) => {
                        setFaUseMLE(e.target.checked);
                        setFaOfferFeedback(null);
                      }}
                      className="h-4 w-4 accent-sky-400"
                    />
                    <span>
                      Gunakan Slot Pengecualian Gaji (
                      <strong>
                        {formatEuroM(cbaState.finances.mleRemaining)}
                      </strong>
                      )
                    </span>
                  </label>
                )}

              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Proyeksi Sisa Ruang Gaji</span>
                  <span className="font-mono font-bold text-white">
                    Total Gaji {formatEuroM(projectedPayrollFa)} • Sisa{' '}
                    {formatEuroM(projectedSpaceFa)}
                  </span>
                </div>
                <p
                  className={`mt-1.5 text-[11px] font-semibold ${
                    previewSign.accepted ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {previewSign.accepted
                    ? 'Tawaran memenuhi ekspektasi pemain & aturan liga.'
                    : previewSign.feedback}
                </p>
              </div>

              {faOfferFeedback && (
                <div
                  className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${
                    faOfferFeedback.accepted
                      ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                      : 'border-rose-500/45 bg-rose-950/35 text-rose-200'
                  }`}
                >
                  {faOfferFeedback.message}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFaOfferTarget(null)}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOfferFreeAgent) {
                      const res = onOfferFreeAgent(
                        faOfferTarget,
                        faOfferSalary,
                        faOfferYears,
                        faUseMLE
                      );
                      if (res.accepted) {
                        setFaOfferTarget(null);
                      } else {
                        setFaOfferFeedback({
                          accepted: false,
                          message: res.feedback,
                        });
                      }
                    } else {
                      onSignFreeAgent(
                        faOfferTarget,
                        faOfferSalary,
                        faOfferYears,
                        false
                      );
                      setFaOfferTarget(null);
                    }
                  }}
                  className="min-h-[48px] rounded-xl bg-emerald-500 px-5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  Ajukan Tawaran
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
