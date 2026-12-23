// src/components/TacticsSquadTab.tsx

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Flame,
  LayoutGrid,
  ShieldAlert,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { getQualitativePotentialLabel } from '../utils/scoutingLabel';
import {
  Coach,
  Formation,
  MatchSimulationResult,
  Player,
  QuantumMatrix,
  Strategy,
  computeClubAggressionProfile,
  evaluateClubPhilosophyAlignment,
  evaluateStartingXI,
  evaluateTacticalTriangle,
  getClubSupporterProfile,
  getCoachFormationMastery,
  getCoachTacticMastery,
  resolveClubLeadership,
  validateSelectedTacticalLoadout,
} from '../engine/quantumEngine';
import {
  ClubState,
  getInjuryCauseCategoryLabel,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import {
  CBA_CONSTANTS,
  isTwoWayPlayerMatchdayEligible,
  type DynastyPlayer,
  type SquadSizeComplianceReport,
} from '../engine/cbaCapAndDraftEngine';
import { getPositionFitMultiplier } from '../types/dynasty';
import { getPositionGroupColor } from '../utils/clubVisuals';
import { ClubPhilosophyCard } from './ClubPhilosophyCard';
import { SystemFyiCard } from './SystemFyiGuide';
import { TraitBadgeList } from './TraitBadgeList';
import { deriveInitialCoachTraits } from '../engine/dynamicTraitsAndSalaryEngine';
import { formatPlayerLineupStatusBadge } from '../engine/triggersRivalryEscalationAndMobileUx';
import type {
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';

function toLineupStatusEntity(
  p: Player,
  injRem: number,
  suspRem: number
): DynastyPlayerEntity {
  const ovr = p.overall ?? p.baseOvr;
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    shirtNumber: p.shirtNumber ?? 0,
    overall: ovr,
    potential: p.potential ?? ovr,
    primaryPosition: p.primaryPos as TacticalPosition,
    secondaryPositions: (p.secondaryPositions ?? []) as TacticalPosition[],
    attributes: {
      pace: p.pace ?? ovr,
      shooting: p.shooting ?? ovr,
      passing: p.passing ?? ovr,
      dribbling: p.dribbling ?? ovr,
      defending: p.defending ?? ovr,
      physical: p.physical ?? ovr,
      vision: p.vision ?? ovr,
      heading: p.heading ?? ovr,
      goalkeeping: p.goalkeeping ?? 20,
    },
    stamina: Math.round(p.stamina ?? 0),
    injuryMatchesRemaining: injRem,
    suspendedMatchesRemaining: suspRem,
    suspensionMatchesRemaining: suspRem,
    yellowCardsAccumulated:
      p.yellowCardsAccumulated ?? p.yellowCards ?? 0,
    yellowCardsSeason:
      p.seasonYellowCards ?? p.yellowCardsAccumulated ?? p.yellowCards ?? 0,
    redCardsSeason: p.seasonRedCards ?? 0,
    seasonStats: {
      appearances: p.seasonApps ?? 0,
      goals: p.seasonGoals ?? 0,
      assists: p.seasonAssists ?? 0,
      cleanSheets: p.seasonCleanSheets ?? 0,
      averageRating: p.seasonAvgRating ?? 6.5,
    },
    traits: p.traits,
    contract: p.contract ?? {
      annualSalary: 1,
      yearsRemaining: 1,
      contractType: 'STANDARD',
      yearsWithClub: 1,
      hasTeamOption: false,
      isTwoWay: false,
      twoWayCallUpsUsed: 0,
    },
  };
}

interface TacticsSquadTabProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  quantumMatrix: QuantumMatrix;
  unlockedFormationIds: string[];
  unlockedStrategyIds: string[];
  lastWeekResults: MatchSimulationResult[];
  onChangeFormation: (formationId: string) => void;
  onChangeStrategy: (strategyId: string) => void;
  onToggleSelectedFormation?: (formationId: string) => void;
  onToggleSelectedStrategy?: (strategyId: string) => void;
  onSwapPlayers: (
    source: { list: 'startingXI' | 'bench'; index: number },
    target: { list: 'startingXI' | 'bench'; index: number }
  ) => void;
  onBlockedSwapWarning?: (message: string) => void;
  onAutoArrangeBestXI: () => void;
  onSetCaptain: (playerId: string) => void;
  onSetViceCaptain: (playerId: string) => void;
  onOpenAllFyiModal?: () => void;
  suspendedPlayerIds?: string[];
  twoWayPlayers?: DynastyPlayer[];
  squadCompliance?: SquadSizeComplianceReport;
  lineupReadiness?: {
    canKickOff: boolean;
    hardBlockers: string[];
    tacticalWarnings: string[];
    averageStartingFit?: number;
    averageStartingStamina?: number;
  };
  onAutoRepairLineup?: () => void;
  onPromoteTwoWay?: (playerId: string) => void;
  onCallUpTwoWayToMatchday?: (playerId: string) => void;
  onRecallTwoWayFromMatchday?: (playerId: string) => void;
  mode?: 'LINEUP' | 'TACTICS' | 'ALL';
}

type SquadSelection = {
  list: 'startingXI' | 'bench';
  index: number;
  playerId: string;
};

export const TacticsSquadTab: React.FC<TacticsSquadTabProps> = ({
  gamerClub,
  players,
  coaches,
  formations,
  strategies,
  quantumMatrix,
  unlockedFormationIds,
  unlockedStrategyIds,
  lastWeekResults,
  onChangeFormation,
  onChangeStrategy,
  onToggleSelectedFormation,
  onToggleSelectedStrategy,
  onSwapPlayers,
  onBlockedSwapWarning,
  onAutoArrangeBestXI,
  onSetCaptain,
  onSetViceCaptain,
  onOpenAllFyiModal,
  suspendedPlayerIds,
  twoWayPlayers = [],
  squadCompliance,
  lineupReadiness,
  onAutoRepairLineup,
  onPromoteTwoWay,
  onCallUpTwoWayToMatchday,
  onRecallTwoWayFromMatchday,
  mode = 'ALL',
}) => {
  const adapterSuspendedSet = useMemo(
    () => new Set(suspendedPlayerIds ?? []),
    [suspendedPlayerIds]
  );
  const getEffectiveSuspendedRemaining = (player: Player): number => {
    const base = getPlayerSuspendedRemaining(player);
    return base > 0 ? base : adapterSuspendedSet.has(player.id) ? 1 : 0;
  };
  const [squadViewMode, setSquadViewMode] = useState<'PITCH' | 'SEASON_STATS'>(
    'PITCH'
  );
  const [showLoadoutEditor, setShowLoadoutEditor] = useState(false);
  const [tacticalAnalysisOpen, setTacticalAnalysisOpen] = useState(false);
  const [inspected, setInspected] = useState<SquadSelection | null>(null);
  const [swapSource, setSwapSource] = useState<SquadSelection | null>(null);
  const [blockedSwapNotice, setBlockedSwapNotice] = useState<string | null>(null);
  const selectedSwapPlayerId = swapSource?.playerId ?? null;

  const tacticalLoadout = useMemo(
    () =>
      validateSelectedTacticalLoadout({
        selectedFormationIds:
          gamerClub.selectedFormationIds && gamerClub.selectedFormationIds.length > 0
            ? gamerClub.selectedFormationIds
            : unlockedFormationIds,
        selectedTacticIds:
          gamerClub.selectedTacticIds && gamerClub.selectedTacticIds.length > 0
            ? gamerClub.selectedTacticIds
            : unlockedStrategyIds,
        allFormations: Object.values(formations),
        allStrategies: Object.values(strategies),
        activeFormationId: gamerClub.formationId,
        activeStrategyId: gamerClub.tacticId,
      }),
    [
      gamerClub.selectedFormationIds,
      gamerClub.selectedTacticIds,
      gamerClub.formationId,
      gamerClub.tacticId,
      unlockedFormationIds,
      unlockedStrategyIds,
      formations,
      strategies,
    ]
  );

  const formation = tacticalLoadout.activeFormation;
  const strategy = tacticalLoadout.activeStrategy;
  const selectedFormations = tacticalLoadout.selectedFormations;
  const selectedTactics = tacticalLoadout.selectedTactics;
  const selectedFormationIdSet = useMemo(
    () => new Set(selectedFormations.map((f) => f.id)),
    [selectedFormations]
  );
  const selectedTacticIdSet = useMemo(
    () => new Set(selectedTactics.map((s) => s.id)),
    [selectedTactics]
  );
  const coach = coaches[gamerClub.coachId] ?? Object.values(coaches)[0];

  const xiPlayers = useMemo(
    () =>
      gamerClub.startingXI
        .map((id) => players[id])
        .filter((p): p is Player => Boolean(p)),
    [gamerClub.startingXI, players]
  );

  const benchPlayers = useMemo(
    () =>
      gamerClub.bench
        .map((id) => players[id])
        .filter((p): p is Player => Boolean(p)),
    [gamerClub.bench, players]
  );

  const matchdayBenchPlayers = useMemo(
    () => benchPlayers.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    [benchPlayers]
  );

  const reserveBenchPlayers = useMemo(
    () => benchPlayers.slice(CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    [benchPlayers]
  );

  const reserveIdPlayers = useMemo(() => {
    const activeIds = new Set([...gamerClub.startingXI, ...gamerClub.bench]);
    return (gamerClub.reserveIds ?? [])
      .filter((id) => !activeIds.has(id))
      .map((id) => players[id])
      .filter((p): p is Player => Boolean(p));
  }, [gamerClub.startingXI, gamerClub.bench, gamerClub.reserveIds, players]);

  const twoWayById = useMemo(() => {
    const map = new Map<string, DynastyPlayer>();
    for (const tw of twoWayPlayers) {
      map.set(tw.id, tw);
    }
    return map;
  }, [twoWayPlayers]);

  const matchday18IdSet = useMemo(
    () =>
      new Set([
        ...gamerClub.startingXI.slice(0, 11),
        ...gamerClub.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      ]),
    [gamerClub.startingXI, gamerClub.bench]
  );

  const philosophyEval = useMemo(
    () =>
      evaluateClubPhilosophyAlignment({
        clubId: gamerClub.id,
        clubName: gamerClub.name,
        formation,
        strategy,
        coach,
      }),
    [gamerClub.id, gamerClub.name, formation, strategy, coach]
  );

  const evaluatedXI = useMemo(
    () =>
      evaluateStartingXI(
        xiPlayers,
        formation,
        coach,
        strategy,
        gamerClub.consecutiveStrategyWeeks ?? 2,
        gamerClub.captainId,
        gamerClub.viceCaptainId,
        undefined,
        philosophyEval
      ),
    [
      xiPlayers,
      formation,
      coach,
      strategy,
      gamerClub.consecutiveStrategyWeeks,
      gamerClub.captainId,
      gamerClub.viceCaptainId,
      philosophyEval,
    ]
  );

  const liveLeadership = useMemo(
    () =>
      resolveClubLeadership(
        xiPlayers,
        gamerClub.captainId,
        gamerClub.viceCaptainId
      ),
    [xiPlayers, gamerClub.captainId, gamerClub.viceCaptainId]
  );

  const lastMatchLeadership = useMemo(() => {
    const match = lastWeekResults.find(
      (r) => r.homeClubId === gamerClub.id || r.awayClubId === gamerClub.id
    );
    if (!match) return null;
    return match.homeClubId === gamerClub.id
      ? match.homeLeadership
      : match.awayLeadership;
  }, [lastWeekResults, gamerClub.id]);

  const designatedCaptain = gamerClub.captainId
    ? players[gamerClub.captainId]
    : undefined;
  const designatedViceCaptain = gamerClub.viceCaptainId
    ? players[gamerClub.viceCaptainId]
    : undefined;

  const triangle = useMemo(
    () =>
      evaluateTacticalTriangle(
        coach,
        formation,
        strategy,
        quantumMatrix,
        philosophyEval
      ),
    [coach, formation, strategy, quantumMatrix, philosophyEval]
  );

  const clubAggression = useMemo(
    () => computeClubAggressionProfile(coach, strategy, evaluatedXI),
    [coach, strategy, evaluatedXI]
  );

  const supporterProfile = useMemo(
    () => getClubSupporterProfile(gamerClub.id, gamerClub.name),
    [gamerClub.id, gamerClub.name]
  );

  const avgEffectiveOvr = useMemo(() => {
    if (evaluatedXI.length === 0) return 0;
    const sum = evaluatedXI.reduce((acc, s) => acc + s.effectiveOvr, 0);
    return sum / evaluatedXI.length;
  }, [evaluatedXI]);

  const avgChemistry = useMemo(() => {
    if (evaluatedXI.length === 0) return 0;
    const sum = evaluatedXI.reduce((acc, s) => acc + (s.harmonyScore ?? 65), 0);
    return Math.round(sum / evaluatedXI.length);
  }, [evaluatedXI]);

  const avgStaminaXI = useMemo(() => {
    if (xiPlayers.length === 0) return 100;
    const sum = xiPlayers.reduce((acc, p) => acc + p.stamina, 0);
    return Math.round(sum / xiPlayers.length);
  }, [xiPlayers]);

  const unavailableStartersCount = useMemo(
    () =>
      xiPlayers.filter(
        (p) =>
          getPlayerInjuredRemaining(p) > 0 ||
          getEffectiveSuspendedRemaining(p) > 0
      ).length,
    [xiPlayers, adapterSuspendedSet]
  );

  const getUnavailableReasonLabel = (p: Player): string | null => {
    const susp = getEffectiveSuspendedRemaining(p);
    const inj = getPlayerInjuredRemaining(p);
    if (susp > 0 && inj > 0) {
      return `SKORSING (${susp} Laga) & CEDERA (${inj} Laga)`;
    }
    if (susp > 0) {
      return `SKORSING (${susp} Laga)`;
    }
    if (inj > 0) {
      return `CEDERA (${inj} Laga)`;
    }
    return null;
  };

  const handleTapPlayer = (
    list: 'startingXI' | 'bench',
    index: number,
    playerId: string
  ) => {
    const tappedPlayer = players[playerId];
    const isReserveSlot =
      list === 'bench' && index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX;

    if (swapSource) {
      if (swapSource.list === list && swapSource.index === index) {
        setSwapSource(null);
        setBlockedSwapNotice(null);
        return;
      }

      const srcPlayer = players[swapSource.playerId];
      const tgtPlayer = players[playerId];
      const playerEnteringXI =
        swapSource.list === 'bench' && list === 'startingXI'
          ? srcPlayer
          : swapSource.list === 'startingXI' && list === 'bench'
            ? tgtPlayer
            : null;

      if (playerEnteringXI) {
        const reason = getUnavailableReasonLabel(playerEnteringXI);
        if (reason) {
          const msg = `${playerEnteringXI.name} berstatus ${reason} dan dinonaktifkan sehingga tidak dapat dipasang ke Starting XI.`;
          setBlockedSwapNotice(msg);
          onBlockedSwapWarning?.(msg);
          setSwapSource(null);
          setInspected({ list, index, playerId });
          return;
        }
        const twMeta = twoWayById.get(playerEnteringXI.id);
        if (twMeta) {
          const twCheck = isTwoWayPlayerMatchdayEligible(twMeta);
          if (!twCheck.eligible) {
            const msg =
              twCheck.reason ??
              `${playerEnteringXI.name} tidak memenuhi syarat panggilan Pemain Cadangan U-21.`;
            setBlockedSwapNotice(msg);
            onBlockedSwapWarning?.(msg);
            setSwapSource(null);
            setInspected({ list, index, playerId });
            return;
          }
        }
      }

      const playerEnteringMatchdayBench =
        list === 'bench' &&
        index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX &&
        (swapSource.list !== 'bench' ||
          swapSource.index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX)
          ? srcPlayer
          : swapSource.list === 'bench' &&
              swapSource.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX &&
              (list !== 'bench' || index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX)
            ? tgtPlayer
            : null;
      if (playerEnteringMatchdayBench) {
        const reason = getUnavailableReasonLabel(playerEnteringMatchdayBench);
        if (reason) {
          const msg = `${playerEnteringMatchdayBench.name} berstatus ${reason} dan dinonaktifkan sehingga tidak dapat dipasang ke bangku cadangan hari laga.`;
          setBlockedSwapNotice(msg);
          onBlockedSwapWarning?.(msg);
          setSwapSource(null);
          setInspected({ list, index, playerId });
          return;
        }
        const twMeta = twoWayById.get(playerEnteringMatchdayBench.id);
        if (twMeta) {
          const twCheck = isTwoWayPlayerMatchdayEligible(twMeta);
          if (!twCheck.eligible) {
            const msg =
              twCheck.reason ??
              `${playerEnteringMatchdayBench.name} tidak memenuhi syarat panggilan Pemain Cadangan U-21.`;
            setBlockedSwapNotice(msg);
            onBlockedSwapWarning?.(msg);
            setSwapSource(null);
            setInspected({ list, index, playerId });
            return;
          }
        }
      }

      setBlockedSwapNotice(null);
      onSwapPlayers(
        { list: swapSource.list, index: swapSource.index },
        { list, index }
      );
      setSwapSource(null);
      setInspected({ list, index, playerId: swapSource.playerId });
      return;
    }

    if (isReserveSlot && tappedPlayer) {
      const reason = getUnavailableReasonLabel(tappedPlayer);
      if (reason) {
        const msg = `${tappedPlayer.name} berstatus ${reason} dan dinonaktifkan sehingga tidak bisa dipasang.`;
        setBlockedSwapNotice(msg);
        onBlockedSwapWarning?.(msg);
        setInspected({ list, index, playerId });
        return;
      }
    }

    setBlockedSwapNotice(null);
    // Ketukan 1: langsung aktifkan mode tukar cepat sekaligus tampilkan info pemain
    setSwapSource({ list, index, playerId });
    setInspected({ list, index, playerId });
  };

  const getSwapPreviewDot = (
    candidate: Player,
    targetList: 'startingXI' | 'bench',
    targetIndex: number
  ): { dotCls: string; label: string } | null => {
    if (!swapSource || !selectedSwapPlayerId) return null;
    if (swapSource.list === targetList && swapSource.index === targetIndex) {
      return null;
    }

    const activePlayer = players[selectedSwapPlayerId];
    if (!activePlayer) return null;

    let playerToEvaluate: Player | null = null;
    let slotPosToEvaluate: Formation['slots'][number]['pos'] | null = null;

    if (swapSource.list === 'startingXI') {
      // Pemain target akan masuk ke slot startingXI milik pemain yang dipilih
      playerToEvaluate = candidate;
      slotPosToEvaluate = formation.slots[swapSource.index]?.pos ?? null;
    } else if (targetList === 'startingXI') {
      // Pemain cadangan yang dipilih akan masuk ke slot startingXI target
      playerToEvaluate = activePlayer;
      slotPosToEvaluate = formation.slots[targetIndex]?.pos ?? null;
    } else {
      return null;
    }

    if (!slotPosToEvaluate) return null;
    if (playerToEvaluate.primaryPos === slotPosToEvaluate) {
      return { dotCls: 'bg-emerald-400', label: `Cocok Utama (${slotPosToEvaluate})` };
    }
    if (playerToEvaluate.secondaryPos === slotPosToEvaluate) {
      return { dotCls: 'bg-amber-400', label: `Posisi Tambahan (${slotPosToEvaluate})` };
    }
    return { dotCls: 'bg-rose-500', label: `Salah Posisi (${slotPosToEvaluate})` };
  };

  const coachHarmony =
    triangle.coachMultiplier >= 1.0
      ? {
          cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
          label: 'Harmoni Cocok',
        }
      : triangle.coachMultiplier >= 0.9
        ? {
            cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
            label: 'Cukup Cocok',
          }
        : {
            cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
            label: 'Kurang Cocok',
          };

  const getPositionFitInfo = (multiplier: number) => {
    if (multiplier >= 1.0) {
      return {
        label: 'Posisi Utama',
        cls: 'text-emerald-300',
      };
    }
    if (multiplier >= 0.9) {
      return {
        label: 'Posisi Tambahan',
        cls: 'text-amber-300',
      };
    }
    return {
      label: 'Salah Posisi',
      cls: 'text-rose-300',
    };
  };

  // Resolve details for inspected player card
  const inspectedDetails = useMemo(() => {
    if (!inspected) return null;
    if (inspected.list === 'startingXI') {
      const slot = evaluatedXI[inspected.index];
      const p = slot?.player ?? players[inspected.playerId];
      if (!p) return null;
      return {
        player: p,
        assignedPos: slot?.assignedPos ?? p.primaryPos,
        effectiveOvr: slot ? Math.round(slot.effectiveOvr) : p.baseOvr,
        fit: slot
          ? getPositionFitInfo(slot.positionMultiplier)
          : { label: 'Posisi Utama', cls: 'text-emerald-300' },
        synergyBonus: slot?.synergyBonus ?? 0,
        isStarter: true,
      };
    }

    const p = benchPlayers[inspected.index] ?? players[inspected.playerId];
    if (!p) return null;
    const sameClubMates =
      p.originClubId !== 'academy'
        ? xiPlayers.filter(
            (m) => m.id !== p.id && m.originClubId === p.originClubId
          ).length
        : 0;
    const sameNationMates =
      p.nationality !== 'Local'
        ? xiPlayers.filter(
            (m) => m.id !== p.id && m.nationality === p.nationality
          ).length
        : 0;
    const potentialSynergy =
      (sameClubMates >= 2 ? 2 : 0) + (sameNationMates >= 2 ? 1 : 0);

    return {
      player: p,
      assignedPos: p.primaryPos,
      effectiveOvr: p.baseOvr,
      fit: { label: 'Pemain Cadangan', cls: 'text-sky-300' },
      synergyBonus: potentialSynergy,
      isStarter: false,
    };
  }, [inspected, evaluatedXI, benchPlayers, players, xiPlayers]);

  const renderFormTrend = (form?: number) => {
    const val = form ?? 0;
    if (val >= 1.5) {
      return (
        <span
          title="Performa sedang menanjak"
          className="inline-block text-[10px] font-bold leading-none text-emerald-400"
        >
          ▲
        </span>
      );
    }
    if (val <= -1.5) {
      return (
        <span
          title="Performa sedang menurun"
          className="inline-block text-[10px] font-bold leading-none text-rose-400"
        >
          ▼
        </span>
      );
    }
    return null;
  };

  const showTacticsPanel = mode === 'ALL' || mode === 'TACTICS';
  const showLineupPitch = mode === 'ALL' || mode === 'LINEUP';
  const consecutiveWeeks = gamerClub.consecutiveStrategyWeeks ?? 0;

  return (
    <div className="space-y-5 pb-20 sm:pb-0">
      {/* Compact Lineup Header Bar (shown in LINEUP mode only) */}
      {mode === 'LINEUP' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-bold text-slate-100">
                Lapangan &amp; Lineup
              </span>
              <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                {formation.name}
              </span>
              {unavailableStartersCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {unavailableStartersCount} Starter Absen
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTacticalAnalysisOpen(true)}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300"
              >
                <span>Lihat Analisis Taktik &amp; Kecocokan Formasi →</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwapSource(null);
                  setInspected(null);
                  onAutoArrangeBestXI();
                }}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <span>⚡ Susun XI Terbaik</span>
              </button>
            </div>
          </div>

          {/* 4 Core Squad Metrics Only */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                OVR Tim
              </div>
              <div className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
                {Math.round(avgEffectiveOvr)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Kekompakan
              </div>
              <div className="mt-0.5 font-mono text-xl font-extrabold text-sky-300 tabular-nums">
                {avgChemistry}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Kebugaran Rata-rata
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-extrabold tabular-nums ${
                  avgStaminaXI >= 80
                    ? 'text-emerald-300'
                    : avgStaminaXI >= 65
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {avgStaminaXI}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Kesesuaian DNA Klub
              </div>
              <div
                className={`mt-0.5 font-mono text-sm font-extrabold tabular-nums sm:text-base ${
                  philosophyEval.tier === 'DNA_SEMPURNA' ||
                  philosophyEval.tier === 'SELARAS'
                    ? 'text-emerald-300'
                    : philosophyEval.tier === 'BENTURAN_FILOSOFI'
                      ? 'text-rose-300'
                      : 'text-amber-300'
                }`}
              >
                {philosophyEval.alignmentScore}% · {philosophyEval.tierLabel}
              </div>
            </div>
          </div>

          {/* Quick-Switch 3 Formasi & 2 Taktik Terpilih sebelum laga */}
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="mr-1 text-[11px] font-semibold text-slate-400">
                Formasi ({selectedFormations.length}/3):
              </span>
              {selectedFormations.map((f) => {
                const active = f.id === formation.id;
                const isFav = coach.preferredFormations.includes(f.id);
                return (
                  <button
                    key={`quick-form-${f.id}`}
                    type="button"
                    onClick={() => {
                      setSwapSource(null);
                      setInspected(null);
                      onChangeFormation(f.id);
                    }}
                    className={`min-h-[48px] rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                      active
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-500/50'
                    }`}
                  >
                    {f.name}
                    {isFav ? ' ★' : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="mr-1 text-[11px] font-semibold text-slate-400">
                Taktik ({selectedTactics.length}/2):
              </span>
              {selectedTactics.map((s) => {
                const active = s.id === strategy.id;
                const isFav = coach.preferredTactic === s.id;
                return (
                  <button
                    key={`quick-tac-${s.id}`}
                    type="button"
                    onClick={() => onChangeStrategy(s.id)}
                    className={`min-h-[48px] rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-500/50'
                    }`}
                  >
                    {s.name}
                    {isFav ? ' ★' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leadership Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-400 font-mono text-[10px] font-extrabold text-slate-950">
                  C
                </span>
                <strong className="text-slate-100">
                  {designatedCaptain?.name ?? 'Belum dipilih'}
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="inline-flex h-5 w-6 items-center justify-center rounded bg-sky-400 font-mono text-[10px] font-extrabold text-slate-950">
                  VC
                </span>
                <strong className="text-slate-100">
                  {designatedViceCaptain?.name ?? 'Belum dipilih'}
                </strong>
              </span>
            </div>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${
                liveLeadership.role === 'CAPTAIN'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : liveLeadership.role === 'VICE_CAPTAIN'
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
              }`}
            >
              {liveLeadership.role === 'CAPTAIN'
                ? `Kapten Aktif (${liveLeadership.composureBonus >= 0 ? '+' : ''}${liveLeadership.composureBonus.toFixed(1)} Ketenangan)`
                : liveLeadership.role === 'VICE_CAPTAIN'
                  ? `Wakil Kapten Aktif (+${liveLeadership.composureBonus.toFixed(1)} Ketenangan)`
                  : 'Tanpa Pemimpin di XI (-1.1 Ketenangan)'}
            </span>
          </div>
        </div>
      )}

      {/* Top Tactics Control Bar (shown in TACTICS or ALL mode) */}
      {showTacticsPanel && (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Pelatih:</span>
              <span className="font-display text-sm font-bold text-slate-100">
                {coach.name}
              </span>
              <span
                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${coachHarmony.cls}`}
              >
                {coachHarmony.label}
              </span>
              {unavailableStartersCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {unavailableStartersCount} Starter Absen
                </span>
              )}
            </div>
            <TraitBadgeList
              traits={
                coach.traits && coach.traits.length > 0
                  ? coach.traits
                  : deriveInitialCoachTraits({
                      coachId: coach.id,
                      name: coach.name,
                      tacticalRating: coach.rating,
                      preferredPhilosophy: coach.preferredPhilosophy,
                    })
              }
              variant="compact"
            />
          </div>

          <button
            type="button"
            onClick={() => setTacticalAnalysisOpen(true)}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/20"
          >
            <span>Lihat Analisis Taktik &amp; Kecocokan Formasi →</span>
          </button>
        </div>

        {/* 4 Core Squad Metrics Summary */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              OVR Tim
            </div>
            <div className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
              {Math.round(avgEffectiveOvr)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Kekompakan
            </div>
            <div className="mt-0.5 font-mono text-xl font-extrabold text-sky-300 tabular-nums">
              {avgChemistry}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Kebugaran Rata-rata
            </div>
            <div
              className={`mt-0.5 font-mono text-xl font-extrabold tabular-nums ${
                avgStaminaXI >= 80
                  ? 'text-emerald-300'
                  : avgStaminaXI >= 65
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {avgStaminaXI}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Kesesuaian DNA Klub
            </div>
            <div
              className={`mt-0.5 font-mono text-sm font-extrabold tabular-nums sm:text-base ${
                philosophyEval.tier === 'DNA_SEMPURNA' ||
                philosophyEval.tier === 'SELARAS'
                  ? 'text-emerald-300'
                  : philosophyEval.tier === 'BENTURAN_FILOSOFI'
                    ? 'text-rose-300'
                    : 'text-amber-300'
              }`}
            >
              {philosophyEval.alignmentScore}% · {philosophyEval.tierLabel}
            </div>
          </div>
        </div>

        {/* Quick Switcher untuk 3 Formasi & 2 Taktik Terpilih */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <LayoutGrid className="h-3.5 w-3.5 text-emerald-400" />
                <span>Formasi Terpilih ({selectedFormations.length}/3)</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSwapSource(null);
                  setInspected(null);
                  onAutoArrangeBestXI();
                }}
                className="inline-flex min-h-[48px] items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
              >
                <span>⚡ Susun XI Terbaik</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {selectedFormations.map((f) => {
                const active = f.id === formation.id;
                const isFav = coach.preferredFormations.includes(f.id);
                const mastery = Math.round(getCoachFormationMastery(coach, f.id));
                return (
                  <button
                    key={`active-f-${f.id}`}
                    type="button"
                    onClick={() => {
                      setSwapSource(null);
                      setInspected(null);
                      onChangeFormation(f.id);
                    }}
                    className={`min-h-[48px] rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-mono text-xs font-extrabold">
                      {f.name}
                      {isFav ? ' ★' : ''}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {mastery}% · {f.hasWingPresence ? 'Sayap' : 'Tengah'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Zap className="h-3.5 w-3.5 text-sky-400" />
                <span>Taktik Terpilih ({selectedTactics.length}/2)</span>
              </span>
              {onToggleSelectedFormation && onToggleSelectedStrategy && (
                <button
                  type="button"
                  onClick={() => setShowLoadoutEditor((v) => !v)}
                  className="inline-flex min-h-[48px] items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 transition-colors hover:bg-amber-500/25"
                >
                  <span>
                    {showLoadoutEditor
                      ? 'Sembunyikan Paket'
                      : 'Ubah 3 Formasi & 2 Taktik'}
                  </span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {selectedTactics.map((s) => {
                const active = s.id === strategy.id;
                const isFav = coach.preferredTactic === s.id;
                const mastery = Math.round(getCoachTacticMastery(coach, s.id));
                const idealMatch = s.idealFormations.includes(formation.id);
                return (
                  <button
                    key={`active-s-${s.id}`}
                    type="button"
                    onClick={() => onChangeStrategy(s.id)}
                    className={`min-h-[48px] rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div className="truncate text-xs font-extrabold">
                      {s.name}
                      {isFav ? ' ★' : ''}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {mastery}% · {idealMatch ? 'Ideal dgn formasi' : 'Standar'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Direct Loadout Picker (Bebas pilih 3 Formasi & 2 Taktik) */}
        {showLoadoutEditor &&
          onToggleSelectedFormation &&
          onToggleSelectedStrategy && (
            <div className="space-y-4 rounded-xl border border-amber-500/30 bg-slate-950/90 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-amber-300">
                    Pilih Langsung 3 Formasi &amp; 2 Taktik
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Ketuk formasi/taktik lain untuk mengganti slot tertua atau toggle pilihan langsung.
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-300">
                    Formasi ({selectedFormations.length}/3)
                  </span>
                  <span className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 font-bold text-sky-300">
                    Taktik ({selectedTactics.length}/2)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Semua Formasi ({Object.values(formations).length})
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {Object.values(formations).map((f) => {
                    const isPicked = selectedFormationIdSet.has(f.id);
                    const isFav = coach.preferredFormations.includes(f.id);
                    const mastery = Math.round(getCoachFormationMastery(coach, f.id));
                    return (
                      <button
                        key={`pick-f-${f.id}`}
                        type="button"
                        onClick={() => onToggleSelectedFormation(f.id)}
                        className={`flex min-h-[48px] items-start justify-between gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                          isPicked
                            ? 'border-emerald-400 bg-emerald-950/35 text-emerald-200'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold">
                            {f.name}
                            {isFav ? ' ★' : ''}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {f.hasWingPresence ? 'Sayap' : 'Tengah'} · {mastery}%
                          </div>
                        </div>
                        {isPicked && (
                          <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Semua Taktik ({Object.values(strategies).length})
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.values(strategies).map((s) => {
                    const isPicked = selectedTacticIdSet.has(s.id);
                    const isFav = coach.preferredTactic === s.id;
                    const mastery = Math.round(getCoachTacticMastery(coach, s.id));
                    const matchCount = selectedFormations.filter((f) =>
                      s.idealFormations.includes(f.id)
                    ).length;
                    return (
                      <button
                        key={`pick-s-${s.id}`}
                        type="button"
                        onClick={() => onToggleSelectedStrategy(s.id)}
                        className={`flex min-h-[48px] items-start justify-between gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                          isPicked
                            ? 'border-sky-400 bg-sky-950/35 text-sky-200'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold">
                            {s.name}
                            {isFav ? ' ★' : ''}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Cocok {matchCount}/3 formasi · {mastery}% · Lelah{' '}
                            {s.staminaDrain}%
                          </div>
                        </div>
                        {isPicked && (
                          <Check className="h-4 w-4 shrink-0 text-sky-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        {strategy.id === 'wing_play' && !formation.hasWingPresence && (
          <p className="flex items-center gap-1.5 text-xs text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Strategi bermain sayap kurang efektif jika memakai formasi tanpa pemain sayap.
            </span>
          </p>
        )}

        {/* Modal Trigger Notice for Detailed Analysis */}
        {mode === 'ALL' && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-1 sm:inline-grid sm:w-auto sm:min-w-[320px]">
            <button
              type="button"
              onClick={() => setSquadViewMode('PITCH')}
              className={`min-h-[48px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                squadViewMode === 'PITCH'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Formasi &amp; Lapangan
            </button>
            <button
              type="button"
              onClick={() => setSquadViewMode('SEASON_STATS')}
              className={`min-h-[48px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                squadViewMode === 'SEASON_STATS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Statistik Musim ({xiPlayers.length + benchPlayers.length})
            </button>
          </div>
        )}
      </div>
      )}

      {/* Modal Detail Analisis Taktik, DNA Klub, & Kecocokan Formasi */}
      {tacticalAnalysisOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setTacticalAnalysisOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Analisis Taktik dan Kecocokan Formasi"
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-100">
                  Analisis Taktik &amp; Kecocokan Formasi
                </h2>
                <p className="text-xs text-slate-400">
                  {coach.name} · {formation.name} · {strategy.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTacticalAnalysisOpen(false)}
                aria-label="Tutup analisis taktik"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Coach Mastery & Club Aggression Progress Bars */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 sm:grid-cols-3">
              {(() => {
                const formMastery = Math.round(triangle.formationMastery);
                const tacMastery = Math.round(triangle.tacticMastery);
                const aggro = clubAggression.overallAggression;
                const aggroLabel =
                  aggro >= 75 ? 'Tinggi' : aggro >= 55 ? 'Sedang' : 'Terkontrol';
                return (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          Penguasaan Formasi
                        </span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums">
                          {formMastery}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, formMastery))}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Naik tiap pekan dipakai · turun jika jarang dipakai
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          Penguasaan Taktik
                        </span>
                        <span className="font-mono font-bold text-sky-300 tabular-nums">
                          {tacMastery}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-500 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, tacMastery))}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Naik saat rutin dimainkan · meluruh jika diganti
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          Agresivitas Klub
                        </span>
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          {aggro} ({aggroLabel})
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            aggro >= 75
                              ? 'bg-rose-500'
                              : aggro >= 55
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, aggro))}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Taktik {clubAggression.strategyAggression} · Pelatih{' '}
                        {clubAggression.coachAggression} · Skuad{' '}
                        {clubAggression.squadAggression}
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Club Philosophy & DNA Alignment Card */}
            <ClubPhilosophyCard
              evaluation={philosophyEval}
              formations={formations}
              strategies={strategies}
            />

            {/* Supporter Fanaticism & Stadium Profile Strip */}
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-orange-500/25 bg-orange-950/15 px-4 py-3 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-bold text-orange-300">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    {supporterProfile.stadiumName}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="truncate font-medium text-slate-200">
                    {supporterProfile.ultrasGroup}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-slate-400">
                  {supporterProfile.atmosphereNote}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-md border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-200">
                  {supporterProfile.tierLabel}
                </span>
                <span className="rounded-lg border border-orange-500/40 bg-slate-950 px-2.5 py-1 font-mono text-xs font-extrabold text-orange-300 tabular-nums">
                  {supporterProfile.fanaticismIndex}/100
                </span>
              </div>
            </div>

            {/* Strategy Matchup & Tactical Variation */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-100">
                    Karakter Strategi: {strategy.name}
                  </span>
                  <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    Lelah {strategy.staminaDrain}%
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {strategy.description}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-2.5">
                    <div className="text-[10px] font-bold text-emerald-400">
                      Unggul Melawan
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-200">
                      {strategy.strongAgainst.length > 0
                        ? strategy.strongAgainst
                            .map((id) => strategies[id]?.name ?? id)
                            .join(', ')
                        : 'Seimbang'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-rose-950/20 p-2.5">
                    <div className="text-[10px] font-bold text-rose-400">
                      Rentan Melawan
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-200">
                      {strategy.weakAgainst.length > 0
                        ? strategy.weakAgainst
                            .map((id) => strategies[id]?.name ?? id)
                            .join(', ')
                        : 'Seimbang'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-100">
                    Kecocokan &amp; Variasi Taktik
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                      consecutiveWeeks >= 9
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        : consecutiveWeeks >= 3
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {consecutiveWeeks >= 9
                      ? 'Mulai Terbaca'
                      : consecutiveWeeks >= 3
                        ? 'Kompak Optimal'
                        : 'Adaptasi Awal'}
                  </span>
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Pekan Beruntun Taktik Ini</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {consecutiveWeeks} pekan
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Pengali Harmoni Pelatih</span>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      ×{triangle.coachMultiplier.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Kehadiran Sayap Formasi</span>
                    <span
                      className={`font-semibold ${
                        formation.hasWingPresence
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {formation.hasWingPresence ? 'Aktif (Cocok Wing Play)' : 'Fokus Tengah'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Disiplin Taktis Skuad</span>
                    <span className="font-mono font-bold text-sky-300 tabular-nums">
                      {clubAggression.tacticalDiscipline}/100
                    </span>
                  </div>
                </div>
                {lastMatchLeadership && (
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-300">
                    Pemimpin Laga Lalu:{' '}
                    <strong className="text-slate-100">
                      {lastMatchLeadership.activeLeaderName ?? 'Tanpa Pemimpin'}
                    </strong>{' '}
                    (
                    {lastMatchLeadership.role === 'CAPTAIN'
                      ? 'Kapten'
                      : lastMatchLeadership.role === 'VICE_CAPTAIN'
                        ? 'Wakil Kapten'
                        : 'Absen'}
                    )
                  </div>
                )}
                <p className="text-[10px] leading-snug text-slate-500">
                  Taktik mencapai puncak kekompakan pada pekan ke-3 hingga ke-8. Variasikan strategi bila lawan mulai membaca pola permainan.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTacticalAnalysisOpen(false)}
              className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Tutup Analisis
            </button>
          </div>
        </div>
      )}

      {mode === 'TACTICS' && onOpenAllFyiModal && (
        <SystemFyiCard onOpenAllTipsModal={onOpenAllFyiModal} />
      )}

      {!showLineupPitch ? null : squadViewMode === 'SEASON_STATS' && mode === 'ALL' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-100">
                Rekap Statistik Musim Skuad ({xiPlayers.length + benchPlayers.length} Pemain)
              </h2>
              <p className="text-xs text-slate-400">
                Termasuk penampilan sebagai pemain pengganti, rata-rata rating, dan evolusi OVR musim
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                  <th className="sticky left-0 z-10 bg-slate-950 px-3 py-2.5">Pemain</th>
                  <th className="px-2 py-2.5 text-center">Pos</th>
                  <th className="px-2 py-2.5 text-right">OVR</th>
                  <th className="px-2 py-2.5 text-right">Apps</th>
                  <th className="px-2 py-2.5 text-right">Menit</th>
                  <th className="px-2 py-2.5 text-right">Gol</th>
                  <th className="px-2 py-2.5 text-right">Assist</th>
                  <th className="px-2 py-2.5 text-right">CS / Save</th>
                  <th className="px-2 py-2.5 text-center">K / M</th>
                  <th className="px-2 py-2.5 text-right">Mrl</th>
                  <th className="px-3 py-2.5 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {[
                  ...xiPlayers.map((p) => ({ p, role: 'XI' as const })),
                  ...benchPlayers.map((p) => ({ p, role: 'Cad' as const })),
                ].map(({ p, role }) => {
                  const isCap = gamerClub.captainId === p.id;
                  const isVice = gamerClub.viceCaptainId === p.id;
                  const ovrDelta = p.seasonOvrDelta ?? 0;
                  const avgRating =
                    p.seasonApps > 0
                      ? ((p.seasonRatingSum ?? p.seasonApps * 6.0) / p.seasonApps).toFixed(2)
                      : '-';
                  const avgNum =
                    p.seasonApps > 0
                      ? (p.seasonRatingSum ?? p.seasonApps * 6.0) / p.seasonApps
                      : 0;
                  const ratingCls =
                    p.seasonApps === 0
                      ? 'text-slate-500'
                      : avgNum >= 7.5
                        ? 'text-emerald-300 font-bold'
                        : avgNum >= 6.7
                          ? 'text-sky-300 font-semibold'
                          : avgNum >= 6.0
                            ? 'text-slate-200'
                            : 'text-rose-300';

                  return (
                    <tr key={`season-stat-${p.id}`} className="hover:bg-slate-800/40">
                      <td className="sticky left-0 z-10 bg-slate-900/95 px-3 py-2.5">
                        <div className="flex min-w-[165px] items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              role === 'XI'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {role}
                          </span>
                          <span className="truncate font-semibold text-slate-100">
                            {p.name}
                          </span>
                          {renderFormTrend(p.form)}
                          {isCap && (
                            <span className="rounded bg-amber-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                              C
                            </span>
                          )}
                          {isVice && (
                            <span className="rounded bg-sky-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                              VC
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono font-semibold text-slate-300">
                        {p.primaryPos}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        <span className="font-bold text-amber-300">{p.baseOvr}</span>
                        {ovrDelta !== 0 && (
                          <span
                            className={`ml-1 rounded px-1 py-0.5 text-[10px] font-bold ${
                              ovrDelta > 0
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {ovrDelta > 0 ? `+${ovrDelta}` : ovrDelta}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                        {p.seasonApps}
                        {(p.seasonSubsOn ?? 0) > 0 && (
                          <span className="ml-0.5 text-[10px] text-slate-400">
                            ({p.seasonSubsOn})
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                        {p.seasonMinutes ?? 0}&apos;
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono font-bold text-slate-100 tabular-nums">
                        {p.seasonGoals}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-emerald-300 tabular-nums">
                        {p.seasonAssists}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                        {p.primaryPos === 'GK'
                          ? `${p.seasonCleanSheets} / ${p.seasonSaves}`
                          : '-'}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-slate-300 tabular-nums">
                        <span className="text-amber-300">
                          {p.seasonYellowCards ?? p.yellowCards}
                        </span>
                        <span className="text-slate-600"> / </span>
                        <span className="text-rose-400">{p.seasonRedCards}</span>
                      </td>
                      {(() => {
                        const morale = p.morale ?? 68;
                        const moraleCls =
                          morale >= 78
                            ? 'text-emerald-300'
                            : morale >= 58
                              ? 'text-slate-300'
                              : 'text-rose-300';
                        return (
                          <td
                            className={`px-2 py-2.5 text-right font-mono font-semibold tabular-nums ${moraleCls}`}
                          >
                            {morale}
                          </td>
                        );
                      })()}
                      <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${ratingCls}`}>
                        {avgRating}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>

      {/* Blocked Swap Notice Banner */}
      {blockedSwapNotice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span className="font-semibold">{blockedSwapNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setBlockedSwapNotice(null)}
            className="rounded p-1 hover:bg-white/10"
            aria-label="Tutup peringatan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Swap Mode Banner */}
      {swapSource && selectedSwapPlayerId && players[selectedSwapPlayerId] && (
        <div className="rounded-xl border border-amber-400/60 bg-amber-500/15 px-4 py-3 text-xs text-amber-100 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <ArrowLeftRight className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="leading-snug">
                Menukar{' '}
                <strong className="text-white">
                  {players[selectedSwapPlayerId].name} (
                  {players[selectedSwapPlayerId].primaryPos})
                </strong>{' '}
                — Ketuk pemain lain untuk bertukar posisi
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSwapSource(null)}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-lg border border-amber-400/40 bg-slate-900 px-3 text-xs font-semibold text-amber-200 hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Batal
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-amber-200/80">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Cocok Utama
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Posisi Tambahan
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Salah Posisi
            </span>
          </div>
        </div>
      )}

      {/* Squad Size & Two-Way Compliance Strip */}
      {squadCompliance && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs ${
            squadCompliance.isCompliant
              ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-100'
              : 'border-rose-500/50 bg-rose-950/40 text-rose-100'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-200">
              Skuad Utama: {squadCompliance.mainCount}/{CBA_CONSTANTS.ROSTER_MAX} (Min {CBA_CONSTANTS.ROSTER_MIN})
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                squadCompliance.pureGkCount >= CBA_CONSTANTS.MIN_PURE_GK
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-500/20 text-rose-200'
              }`}
            >
              Kiper Murni (GK): {squadCompliance.pureGkCount}/{CBA_CONSTANTS.MIN_PURE_GK} min
            </span>
            <span className="rounded-md border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200">
              Pemain Cadangan U-21 (Maks. 12 Laga): {squadCompliance.twoWayCount}/{CBA_CONSTANTS.TWO_WAY_MAX}
            </span>
          </div>
          {!squadCompliance.isCompliant && squadCompliance.errors[0] && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{squadCompliance.errors[0]}</span>
            </span>
          )}
        </div>
      )}

      {/* Pre-Match Lineup Readiness Gate & One-Tap Auto-Repair */}
      {lineupReadiness && (
        <div
          className={`rounded-2xl border p-3.5 text-xs ${
            !lineupReadiness.canKickOff
              ? 'border-rose-500/55 bg-rose-950/35 text-rose-100'
              : lineupReadiness.tacticalWarnings.length > 0
                ? 'border-amber-500/45 bg-amber-950/25 text-amber-100'
                : 'border-emerald-500/35 bg-emerald-950/20 text-emerald-100'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${
                  !lineupReadiness.canKickOff
                    ? 'bg-rose-500 text-white'
                    : lineupReadiness.tacticalWarnings.length > 0
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-emerald-500 text-slate-950'
                }`}
              >
                {!lineupReadiness.canKickOff
                  ? '⛔ LINEUP TERBLOKIR'
                  : lineupReadiness.tacticalWarnings.length > 0
                    ? '⚠️ SIAP (ADA CATATAN TAKTIS)'
                    : '✅ SIAP KICK-OFF'}
              </span>
              {typeof lineupReadiness.averageStartingFit === 'number' && (
                <span className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-200">
                  Fit Posisi XI:{' '}
                  <strong className="text-emerald-300">
                    {Math.round(lineupReadiness.averageStartingFit * 100)}%
                  </strong>
                </span>
              )}
              {typeof lineupReadiness.averageStartingStamina === 'number' && (
                <span className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-200">
                  Stamina XI:{' '}
                  <strong
                    className={
                      lineupReadiness.averageStartingStamina >= 70
                        ? 'text-emerald-300'
                        : lineupReadiness.averageStartingStamina >= 50
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }
                  >
                    {lineupReadiness.averageStartingStamina}%
                  </strong>
                </span>
              )}
            </div>

            {onAutoRepairLineup && (
              <button
                type="button"
                onClick={onAutoRepairLineup}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
              >
                <Zap className="h-3.5 w-3.5" />
                Perbaiki Lineup Otomatis
              </button>
            )}
          </div>

          {lineupReadiness.hardBlockers.length > 0 && (
            <ul className="mt-2.5 space-y-1 border-t border-rose-500/30 pt-2 text-[11px] text-rose-200">
              {lineupReadiness.hardBlockers.map((err, i) => (
                <li key={`blk_${i}`} className="flex items-start gap-1.5">
                  <span className="shrink-0 font-bold text-rose-400">•</span>
                  <span>{err}</span>
                </li>
              ))}
            </ul>
          )}

          {lineupReadiness.tacticalWarnings.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-amber-500/25 pt-2 text-[11px] text-amber-200">
              {lineupReadiness.tacticalWarnings.map((warn, i) => (
                <li key={`wrn_${i}`} className="flex items-start gap-1.5">
                  <span className="shrink-0 font-bold text-amber-400">!</span>
                  <span>{warn}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Main Split: Green Pitch + Selected Player Info (Left) & 3-Group Squad Panel (Right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Spacious Football Pitch & Compact Player Info Card */}
        <div className="space-y-4 xl:col-span-7">
          <div className="relative w-full overflow-hidden rounded-2xl border border-emerald-800/70 bg-gradient-to-b from-emerald-950 via-emerald-900/90 to-emerald-950 aspect-[4/4.6] sm:aspect-[4/3.9]">
            <svg
              viewBox="0 0 100 110"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
              aria-hidden="true"
            >
              {[0, 2, 4, 6, 8].map((i) => (
                <rect
                  key={i}
                  x="0"
                  y={i * 11}
                  width="100"
                  height="11"
                  fill="#10b981"
                  fillOpacity="0.06"
                />
              ))}
              <rect
                x="4"
                y="4"
                width="92"
                height="102"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.6"
              />
              <line
                x1="4"
                y1="55"
                x2="96"
                y2="55"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
              <circle
                cx="50"
                cy="55"
                r="11"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
              <circle cx="50" cy="55" r="0.8" fill="#a7f3d0" />
              <rect
                x="24"
                y="4"
                width="52"
                height="16"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
              <rect
                x="36"
                y="4"
                width="28"
                height="6"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
              <rect
                x="24"
                y="90"
                width="52"
                height="16"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
              <rect
                x="36"
                y="100"
                width="28"
                height="6"
                fill="none"
                stroke="#a7f3d0"
                strokeWidth="0.5"
              />
            </svg>

            {formation.slots.map((slot, idx) => {
              const evalSlot = evaluatedXI[idx];
              const playerId = gamerClub.startingXI[idx];
              const player = evalSlot?.player;
              if (!player || !evalSlot) return null;

              const isSwapActive =
                swapSource?.list === 'startingXI' && swapSource.index === idx;
              const isOtherSwapTarget = Boolean(selectedSwapPlayerId) && !isSwapActive;
              const swapPreview = getSwapPreviewDot(player, 'startingXI', idx);
              const isInspected =
                inspected?.list === 'startingXI' && inspected.index === idx;
              const suspRem = getEffectiveSuspendedRemaining(player);
              const injRem = getPlayerInjuredRemaining(player);
              const isUnavailable = suspRem > 0 || injRem > 0;
              const isRhythmRecovering =
                !isUnavailable &&
                (player.rhythmRecoveryMatchesRemaining ?? 0) > 0;
              const fitMultiplier = getPositionFitMultiplier(
                {
                  primaryPosition: player.primaryPos,
                  secondaryPositions:
                    player.secondaryPositions ??
                    (player.secondaryPos ? [player.secondaryPos] : []),
                },
                slot.pos
              );
              const isOutOfPos = fitMultiplier < 0.9 && slot.pos !== 'GK';
              const outOfPosPenaltyPct = Math.round((1 - fitMultiplier) * 100);
              const isLowStamina = !isUnavailable && player.stamina < 50;
              const yellowAcc =
                player.seasonYellowCards ??
                player.yellowCardsAccumulated ??
                player.yellowCards ??
                0;
              const isYellowRisk =
                !isUnavailable &&
                (yellowAcc === 4 || yellowAcc === 9 || (yellowAcc > 10 && yellowAcc % 5 === 4));
              const injTooltip = player.activeInjuryDiagnosis
                ? `${player.activeInjuryDiagnosis} (${getInjuryCauseCategoryLabel(player.activeInjuryCause)} • Sisa ${injRem} laga)`
                : `Cedera • Sisa ${injRem} laga`;
              const suspTooltip = player.activeSuspensionReason
                ? `Skorsing ${suspRem} Laga (${player.activeSuspensionReason})`
                : `Skorsing • Sisa ${suspRem} laga`;
              const lastName =
                player.name.split(' ').slice(-1)[0] || player.name;

              const fitBorder = isUnavailable
                ? 'border-rose-500/85 ring-1 ring-rose-500/40'
                : isOutOfPos || isLowStamina || isYellowRisk || isRhythmRecovering
                  ? 'border-amber-400/80 ring-1 ring-amber-400/35'
                  : evalSlot.positionMultiplier >= 1.0
                    ? 'border-emerald-400/70'
                    : evalSlot.positionMultiplier >= 0.9
                      ? 'border-amber-400/70'
                      : 'border-rose-400/80';

              return (
                <button
                  key={`${slot.slotIndex}-${player.id}`}
                  type="button"
                  title={
                    suspRem > 0
                      ? suspTooltip
                      : injRem > 0
                        ? injTooltip
                        : isRhythmRecovering
                          ? `⚡ Pemulihan Ritme — Baru pulih dari cedera berat (${player.rhythmRecoveryMatchesRemaining} laga adaptasi tersisa)`
                          : undefined
                  }
                  onClick={() => handleTapPlayer('startingXI', idx, playerId)}
                  style={{
                    left: `${slot.x}%`,
                    bottom: `${slot.y}%`,
                  }}
                  className={`absolute -translate-x-1/2 translate-y-1/2 flex w-[80px] sm:w-[96px] flex-col items-center rounded-xl border bg-slate-950/90 px-2 py-1.5 shadow-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isSwapActive
                      ? 'z-20 scale-105 border-amber-300 ring-2 ring-amber-400'
                      : isInspected
                        ? 'z-20 scale-105 border-emerald-300 ring-2 ring-emerald-400/60'
                        : `z-10 ${fitBorder} hover:scale-105`
                  }`}
                >
                  {isUnavailable && (
                    <span
                      title={suspRem > 0 ? suspTooltip : injTooltip}
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-rose-300/70 bg-rose-600 px-1.5 py-0.5 font-mono text-[8px] font-extrabold leading-none text-white shadow"
                    >
                      {suspRem > 0
                        ? `SKORSING (${suspRem} Laga)`
                        : `CEDERA (${injRem} Laga)`}
                    </span>
                  )}

                  {!isUnavailable &&
                    (isLowStamina || isOutOfPos || isYellowRisk) && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-300/80 bg-amber-400 px-1.5 py-0.5 font-mono text-[8px] font-extrabold leading-none text-slate-950 shadow">
                        {isLowStamina
                          ? `STAMINA RENDAH (${Math.round(player.stamina)}%)`
                          : isOutOfPos
                            ? `LUAR POSISI (-${outOfPosPenaltyPct}%)`
                            : `RAWAN SKORSING (${yellowAcc} KK)`}
                      </span>
                    )}

                  {!isUnavailable &&
                    !isLowStamina &&
                    !isOutOfPos &&
                    !isYellowRisk &&
                    isRhythmRecovering && (
                      <span
                        title={`⚡ Pemulihan Ritme — Baru pulih dari cedera berat (${player.rhythmRecoveryMatchesRemaining} laga adaptasi tersisa)`}
                        className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-300/75 bg-amber-500 px-1.5 py-0.5 font-mono text-[8px] font-extrabold leading-none text-slate-950 shadow"
                      >
                        <span className="sm:hidden">⚡ Ritme</span>
                        <span className="hidden sm:inline">⚡ Pemulihan Ritme</span>
                      </span>
                    )}

                  {(evalSlot.isCaptain || evalSlot.isViceCaptain) && (
                    <span
                      title={evalSlot.isCaptain ? 'Kapten Tim' : 'Wakil Kapten'}
                      className={`absolute -top-2 -right-1 rounded px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none shadow ring-1 ${
                        evalSlot.isCaptain
                          ? 'bg-amber-400 text-slate-950 ring-amber-200'
                          : 'bg-sky-400 text-slate-950 ring-sky-200'
                      }`}
                    >
                      {evalSlot.isCaptain ? 'C' : 'VC'}
                    </span>
                  )}

                  {isOtherSwapTarget && (
                    <span
                      title={swapPreview?.label ?? 'Ketuk untuk bertukar posisi'}
                      className="absolute -top-2 -left-1.5 inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shadow"
                    >
                      <span>⇄</span>
                      {swapPreview && (
                        <span
                          className={`h-2 w-2 rounded-full ${swapPreview.dotCls}`}
                        />
                      )}
                    </span>
                  )}

                  <div className="flex w-full items-center justify-between text-[10px]">
                    <span className="font-mono font-semibold text-slate-300">
                      {slot.pos}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums">
                      {renderFormTrend(player.form)}
                      {Math.round(evalSlot.effectiveOvr)}
                    </span>
                  </div>

                  <div className="mt-0.5 w-full truncate text-center text-[11px] font-semibold text-slate-50">
                    {lastName}
                  </div>

                  {/* Thin Stamina Bar */}
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        player.stamina >= 65
                          ? 'bg-emerald-400'
                          : player.stamina >= 50
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(6, player.stamina)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Player Compact Info Card */}
          {inspectedDetails ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold ${getPositionGroupColor(
                      inspectedDetails.player.primaryPos
                    )}`}
                  >
                    {inspectedDetails.player.primaryPos}
                  </span>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 truncate font-display text-base font-bold text-slate-50">
                      <span className="truncate">
                        {inspectedDetails.player.name}
                      </span>
                      {renderFormTrend(inspectedDetails.player.form)}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {inspectedDetails.player.nationality} ·{' '}
                      {inspectedDetails.player.age} thn · Moral{' '}
                      <span
                        className={`font-mono font-semibold ${
                          (inspectedDetails.player.morale ?? 68) >= 78
                            ? 'text-emerald-300'
                            : (inspectedDetails.player.morale ?? 68) >= 58
                              ? 'text-slate-200'
                              : 'text-rose-300'
                        }`}
                      >
                        {inspectedDetails.player.morale ?? 68}
                      </span>{' '}
                      · {inspectedDetails.player.weeksAtClub ?? 0} pkn di klub
                      {inspectedDetails.player.secondaryPos
                        ? ` · Posisi Tambahan: ${inspectedDetails.player.secondaryPos}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">OVR</div>
                    <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">
                      {inspectedDetails.effectiveOvr}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    aria-label="Tutup Info Pemain"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-slate-800/80 py-3 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-slate-500">Kecocokan Posisi</div>
                  <div className={`mt-0.5 font-semibold ${inspectedDetails.fit.cls}`}>
                    {inspectedDetails.fit.label}
                  </div>
                </div>

                <div>
                  <div className="text-slate-500">Kondisi &amp; Status</div>
                  <div className="mt-0.5 flex flex-wrap gap-1 font-semibold text-slate-100">
                    {(() => {
                      const ip = inspectedDetails.player;
                      const injRem = getPlayerInjuredRemaining(ip);
                      const suspRem = getEffectiveSuspendedRemaining(ip);
                      const isRhythmRecovering =
                        injRem === 0 &&
                        suspRem === 0 &&
                        (ip.rhythmRecoveryMatchesRemaining ?? 0) > 0;
                      const fitMultiplier = inspectedDetails.isStarter
                        ? getPositionFitMultiplier(
                            {
                              primaryPosition: ip.primaryPos,
                              secondaryPositions:
                                ip.secondaryPositions ??
                                (ip.secondaryPos ? [ip.secondaryPos] : []),
                            },
                            inspectedDetails.assignedPos
                          )
                        : 1;
                      const isOutOfPos =
                        inspectedDetails.isStarter &&
                        fitMultiplier < 0.9 &&
                        inspectedDetails.assignedPos !== 'GK';
                      const outOfPosPenaltyPct = Math.round(
                        (1 - fitMultiplier) * 100
                      );
                      const isLowStamina = ip.stamina < 50;
                      const ipYellows =
                        ip.seasonYellowCards ??
                        ip.yellowCardsAccumulated ??
                        ip.yellowCards ??
                        0;
                      const isYellowRisk =
                        ipYellows === 4 || ipYellows === 9 || (ipYellows > 10 && ipYellows % 5 === 4);

                      return (
                        <>
                          {injRem === 0 && suspRem === 0 && (
                            <span className="text-emerald-300">Siap Main</span>
                          )}
                          {suspRem > 0 && (
                            <span
                              title={
                                ip.activeSuspensionReason ??
                                `Skorsing ${suspRem} laga`
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-200"
                            >
                              SKORSING ({suspRem} Laga)
                            </span>
                          )}
                          {injRem > 0 && (
                            <span
                              title={`${ip.activeInjuryDiagnosis ?? 'Cedera Laga'} (${getInjuryCauseCategoryLabel(ip.activeInjuryCause)})`}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-200"
                            >
                              CEDERA ({injRem} Laga)
                            </span>
                          )}
                          {isLowStamina && (
                            <span className="inline-flex items-center rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                              STAMINA RENDAH ({Math.round(ip.stamina)}%)
                            </span>
                          )}
                          {isOutOfPos && (
                            <span className="inline-flex items-center rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                              LUAR POSISI (-{outOfPosPenaltyPct}%)
                            </span>
                          )}
                          {isYellowRisk && (
                            <span className="inline-flex items-center rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                              RAWAN SKORSING ({ipYellows} KK)
                            </span>
                          )}
                          {isRhythmRecovering && (
                            <span
                              title={`Baru pulih dari cedera berat (${ip.rhythmRecoveryMatchesRemaining} laga pemulihan ritme tersisa)`}
                              className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200"
                            >
                              ⚡ Pemulihan Ritme
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <div className="text-slate-500">Kekompakan Tim</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {inspectedDetails.synergyBonus > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Users className="h-3.5 w-3.5" />+
                        {inspectedDetails.synergyBonus} OVR
                      </span>
                    ) : (
                      'Standar'
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-slate-500">Stamina</div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          inspectedDetails.player.stamina >= 65
                            ? 'bg-emerald-400'
                            : inspectedDetails.player.stamina >= 50
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${inspectedDetails.player.stamina}%` }}
                      />
                    </div>
                    <span className="font-mono font-semibold text-slate-200 tabular-nums">
                      {inspectedDetails.player.stamina}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSetCaptain(inspectedDetails.player.id)}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                    gamerClub.captainId === inspectedDetails.player.id
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                  }`}
                >
                  <span className="font-mono font-extrabold">C</span>
                  <span>
                    {gamerClub.captainId === inspectedDetails.player.id
                      ? 'Kapten Aktif'
                      : 'Jadikan Kapten'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetViceCaptain(inspectedDetails.player.id)}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                    gamerClub.viceCaptainId === inspectedDetails.player.id
                      ? 'border-sky-400 bg-sky-400 text-slate-950'
                      : 'border-sky-500/40 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'
                  }`}
                >
                  <span className="font-mono font-extrabold">VC</span>
                  <span>
                    {gamerClub.viceCaptainId === inspectedDetails.player.id
                      ? 'Wakil Kapten Aktif'
                      : 'Jadikan Wakil Kapten'}
                  </span>
                </button>
              </div>

              {swapSource &&
              inspected &&
              swapSource.list === inspected.list &&
              swapSource.index === inspected.index ? (
                <button
                  type="button"
                  onClick={() => setSwapSource(null)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                >
                  <X className="h-4 w-4" />
                  <span>Batalkan Mode Tukar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (inspected) setSwapSource(inspected);
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>Tukar Posisi Pemain Ini</span>
                </button>
              )}
            </div>
          ) : (
            <p className="text-center text-xs text-slate-500">
              Ketuk pemain mana saja untuk langsung memilih dan menukarnya dengan pemain lain.
            </p>
          )}

          {/* Group 1: Quick Captain / Vice-Captain Assignment Strip for Starting XI */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-100">
                1. 11 Pemain Inti (Starting XI) — {evaluatedXI.length}/11
              </h3>
              <span className="text-[11px] text-slate-400">
                Ketuk pemain untuk tukar • C / VC
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {evaluatedXI.map((slot, idx) => {
                const p = slot.player;
                const isCap = gamerClub.captainId === p.id;
                const isVice = gamerClub.viceCaptainId === p.id;
                const suspRem = getEffectiveSuspendedRemaining(p);
                const injRem = getPlayerInjuredRemaining(p);
                const isRhythmRecovering =
                  suspRem === 0 &&
                  injRem === 0 &&
                  (p.rhythmRecoveryMatchesRemaining ?? 0) > 0;
                const fitMultiplier = getPositionFitMultiplier(
                  {
                    primaryPosition: p.primaryPos,
                    secondaryPositions:
                      p.secondaryPositions ??
                      (p.secondaryPos ? [p.secondaryPos] : []),
                  },
                  slot.assignedPos
                );
                const isOutOfPos =
                  fitMultiplier < 0.9 && slot.assignedPos !== 'GK';
                const outOfPosPenaltyPct = Math.round(
                  (1 - fitMultiplier) * 100
                );
                const isLowStamina = p.stamina < 50;
                const pYellowsCap =
                  p.seasonYellowCards ??
                  p.yellowCardsAccumulated ??
                  p.yellowCards ??
                  0;
                const isYellowRisk =
                  pYellowsCap === 4 || pYellowsCap === 9 || (pYellowsCap > 10 && pYellowsCap % 5 === 4);
                return (
                  <div
                    key={`xi-cap-${p.id}-${idx}`}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                      suspRem > 0 || injRem > 0
                        ? 'border-rose-500/50 bg-rose-950/25'
                        : isLowStamina || isOutOfPos || isYellowRisk
                          ? 'border-amber-500/45 bg-amber-950/15'
                          : 'border-slate-800/80 bg-slate-950/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleTapPlayer('startingXI', idx, p.id)}
                      className="flex min-h-[48px] min-w-0 flex-1 flex-wrap items-center gap-1.5 text-left"
                    >
                      <span className="w-8 shrink-0 font-mono text-[10px] font-bold text-slate-400">
                        {slot.assignedPos}
                      </span>
                      <span className="truncate font-medium text-slate-100">
                        {p.name}
                      </span>
                      {(() => {
                        const lineupBadge = formatPlayerLineupStatusBadge(
                          toLineupStatusEntity(p, injRem, suspRem)
                        );
                        return (
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                              lineupBadge.tone === 'BLOCKED'
                                ? 'border-rose-500/60 bg-rose-600/25 text-rose-200'
                                : lineupBadge.tone === 'WARNING'
                                  ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {lineupBadge.badgeText}
                          </span>
                        );
                      })()}
                      {isOutOfPos && (
                        <span className="shrink-0 rounded border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-amber-200">
                          LUAR POSISI (-{outOfPosPenaltyPct}%)
                        </span>
                      )}
                      {isRhythmRecovering && (
                        <span
                          title={`Baru pulih dari cedera berat (${p.rhythmRecoveryMatchesRemaining} laga adaptasi tersisa)`}
                          className="shrink-0 rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200"
                        >
                          ⚡ Pemulihan Ritme
                        </span>
                      )}
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSetCaptain(p.id)}
                        title="Jadikan Kapten"
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold transition-colors ${
                          isCap
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-slate-700 bg-slate-900 text-slate-400 hover:border-amber-400/60 hover:text-amber-300'
                        }`}
                      >
                        C
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetViceCaptain(p.id)}
                        title="Jadikan Wakil Kapten"
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold transition-colors ${
                          isVice
                            ? 'bg-sky-400 text-slate-950'
                            : 'border border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-400/60 hover:text-sky-300'
                        }`}
                      >
                        VC
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Group 2 (7 Matchday Bench) & Group 3 (Reserves + Two-Way U-21) */}
        <div className="xl:col-span-5 space-y-4">
          {/* Group 2: 7 Pemain Cadangan Hari Laga */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-100">
                2. 7 Pemain Cadangan Hari Laga ({matchdayBenchPlayers.length}/
                {CBA_CONSTANTS.MATCHDAY_BENCH_MAX})
              </h2>
              <span className="text-[11px] text-emerald-300/90">
                Masuk daftar 18 pemain laga
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {matchdayBenchPlayers.map((p, idx) => {
                const isSwapActive =
                  swapSource?.list === 'bench' && swapSource.index === idx;
                const isOtherSwapTarget =
                  Boolean(selectedSwapPlayerId) && !isSwapActive;
                const swapPreview = getSwapPreviewDot(p, 'bench', idx);
                const isInspected =
                  inspected?.list === 'bench' && inspected.index === idx;
                const suspRem = getEffectiveSuspendedRemaining(p);
                const injRem = getPlayerInjuredRemaining(p);
                const isUnavailable = suspRem > 0 || injRem > 0;
                const isRhythmRecovering =
                  !isUnavailable && (p.rhythmRecoveryMatchesRemaining ?? 0) > 0;
                const isLowStamina = p.stamina < 50;
                const pYellowsBench =
                  p.seasonYellowCards ??
                  p.yellowCardsAccumulated ??
                  p.yellowCards ??
                  0;
                const isYellowRisk =
                  pYellowsBench === 4 || pYellowsBench === 9 || (pYellowsBench > 10 && pYellowsBench % 5 === 4);
                const swapBlockedIntoXI =
                  isUnavailable &&
                  (swapSource?.list === 'startingXI' ||
                    (swapSource?.list === 'bench' &&
                      swapSource.index >= CBA_CONSTANTS.MATCHDAY_BENCH_MAX));
                const isCap = gamerClub.captainId === p.id;
                const isVice = gamerClub.viceCaptainId === p.id;
                const twMeta = twoWayById.get(p.id);
                const twStatus = twMeta
                  ? isTwoWayPlayerMatchdayEligible(twMeta)
                  : null;

                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    aria-disabled={swapBlockedIntoXI}
                    onClick={() => handleTapPlayer('bench', idx, p.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTapPlayer('bench', idx, p.id);
                      }
                    }}
                    className={`flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isSwapActive
                        ? 'scale-[1.01] bg-amber-500/20 ring-2 ring-amber-400'
                        : isInspected
                          ? 'bg-emerald-500/15 ring-1 ring-emerald-400/50'
                          : isUnavailable || (twStatus && !twStatus.eligible)
                            ? 'bg-rose-950/25 hover:bg-rose-950/35'
                            : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`w-10 shrink-0 rounded-lg border py-1 text-center font-mono text-[11px] font-bold ${getPositionGroupColor(
                          p.primaryPos
                        )}`}
                      >
                        {p.primaryPos}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`truncate text-sm font-semibold ${
                              isUnavailable ? 'text-slate-300' : 'text-slate-100'
                            }`}
                          >
                            {p.name}
                          </span>
                          {renderFormTrend(p.form)}
                          {twMeta && twStatus && (
                            <span
                              className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                twStatus.eligible
                                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                                  : 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                              }`}
                            >
                              TWO-WAY (Sisa: {twStatus.remainingCallUps}/12 Laga)
                            </span>
                          )}
                          {(() => {
                            const lineupBadge = formatPlayerLineupStatusBadge(
                              toLineupStatusEntity(p, injRem, suspRem)
                            );
                            return (
                              <span
                                className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                                  lineupBadge.tone === 'BLOCKED'
                                    ? 'border-rose-500/60 bg-rose-600/25 text-rose-200'
                                    : lineupBadge.tone === 'WARNING'
                                      ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {lineupBadge.badgeText}
                              </span>
                            );
                          })()}
                          {isRhythmRecovering && (
                            <span
                              title={`Baru pulih dari cedera berat (${p.rhythmRecoveryMatchesRemaining} laga pemulihan ritme tersisa)`}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200"
                            >
                              ⚡ Pemulihan Ritme
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1 w-16 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                p.stamina >= 65
                                  ? 'bg-emerald-400'
                                  : p.stamina >= 50
                                    ? 'bg-amber-400'
                                    : 'bg-rose-500'
                              }`}
                              style={{ width: `${p.stamina}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {p.age} thn
                          </span>
                          {twMeta && onRecallTwoWayFromMatchday && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRecallTwoWayFromMatchday(p.id);
                              }}
                              className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:border-amber-400/60 hover:text-amber-200"
                            >
                              Kembalikan ke Tim Cadangan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isOtherSwapTarget && !swapBlockedIntoXI && (
                        <span
                          title={swapPreview?.label ?? 'Ketuk untuk bertukar posisi'}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2 py-0.5 text-xs font-bold text-amber-300"
                        >
                          <span>⇄</span>
                          {swapPreview && (
                            <span
                              className={`h-2 w-2 rounded-full ${swapPreview.dotCls}`}
                            />
                          )}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetCaptain(p.id);
                        }}
                        title="Jadikan Kapten"
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold transition-colors ${
                          isCap
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-slate-700 bg-slate-950 text-slate-400 hover:border-amber-400/60 hover:text-amber-300'
                        }`}
                      >
                        C
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetViceCaptain(p.id);
                        }}
                        title="Jadikan Wakil Kapten"
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold transition-colors ${
                          isVice
                            ? 'bg-sky-400 text-slate-950'
                            : 'border border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-400/60 hover:text-sky-300'
                        }`}
                      >
                        VC
                      </button>
                      <span className="ml-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                        {p.baseOvr}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Group 3: Pemain Rotasi & Akademi (Reserves & Two-Way U-21) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-100">
                  3. Tim Cadangan ({reserveBenchPlayers.length + reserveIdPlayers.length} Skuad · {twoWayPlayers.length}/{CBA_CONSTANTS.TWO_WAY_MAX} Cadangan U-21)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Pemain di luar 18 pemain hari laga mendapat bonus pemulihan stamina ekstra.
                </p>
              </div>
              <span className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                +6% Stamina Ekstra
              </span>
            </div>

            {/* Sub-group A: Reserves Skuad Utama */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Reserves Skuad Utama ({reserveBenchPlayers.length + reserveIdPlayers.length})
              </div>
              {reserveBenchPlayers.length === 0 && reserveIdPlayers.length === 0 ? (
                <p className="rounded-xl border border-slate-800/70 bg-slate-950/60 px-3 py-2.5 text-xs text-slate-500">
                  Semua pemain skuad utama saat ini berada di daftar 18 pemain hari laga.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {reserveBenchPlayers.map((p, localIdx) => {
                    const realBenchIdx = CBA_CONSTANTS.MATCHDAY_BENCH_MAX + localIdx;
                    const isSwapActive =
                      swapSource?.list === 'bench' &&
                      swapSource.index === realBenchIdx;
                    const isOtherSwapTarget =
                      Boolean(selectedSwapPlayerId) && !isSwapActive;
                    const swapPreview = getSwapPreviewDot(
                      p,
                      'bench',
                      realBenchIdx
                    );
                    const isInspected =
                      inspected?.list === 'bench' &&
                      inspected.index === realBenchIdx;
                    const suspRem = getEffectiveSuspendedRemaining(p);
                    const injRem = getPlayerInjuredRemaining(p);
                    const isUnavailable = suspRem > 0 || injRem > 0;
                    const isLowStamina = p.stamina < 50;
                    const pYellowsRes =
                      p.seasonYellowCards ??
                      p.yellowCardsAccumulated ??
                      p.yellowCards ??
                      0;
                    const isYellowRisk =
                      pYellowsRes === 4 || pYellowsRes === 9 || (pYellowsRes > 10 && pYellowsRes % 5 === 4);
                    const swapBlockedIntoXI =
                      isUnavailable &&
                      (swapSource?.list === 'startingXI' ||
                        (swapSource?.list === 'bench' &&
                          swapSource.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX));

                    return (
                      <div
                        key={`res-${p.id}`}
                        role="button"
                        tabIndex={0}
                        aria-disabled={isUnavailable}
                        onClick={() =>
                          handleTapPlayer('bench', realBenchIdx, p.id)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleTapPlayer('bench', realBenchIdx, p.id);
                          }
                        }}
                        className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                          isUnavailable
                            ? 'cursor-not-allowed border border-rose-500/35 bg-rose-950/20 opacity-70'
                            : isSwapActive
                              ? 'cursor-pointer scale-[1.01] bg-amber-500/20 ring-2 ring-amber-400'
                              : isInspected
                                ? 'cursor-pointer bg-emerald-500/15 ring-1 ring-emerald-400/50'
                                : 'cursor-pointer hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`w-10 shrink-0 rounded-lg border py-1 text-center font-mono text-[11px] font-bold ${getPositionGroupColor(
                              p.primaryPos
                            )}`}
                          >
                            {p.primaryPos}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-slate-200">
                                {p.name}
                              </span>
                              <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-300">
                                RESERVE
                              </span>
                              {suspRem > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  SKORSING ({suspRem} Laga)
                                </span>
                              )}
                              {injRem > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  CEDERA ({injRem} Laga)
                                </span>
                              )}
                              {isLowStamina && (
                                <span className="rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                                  STAMINA RENDAH ({Math.round(p.stamina)}%)
                                </span>
                              )}
                              {isYellowRisk && (
                                <span className="rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                                  RAWAN SKORSING ({pYellowsRes} KK)
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1 w-16 overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className={`h-full rounded-full ${
                                    p.stamina >= 65
                                      ? 'bg-emerald-400'
                                      : p.stamina >= 50
                                        ? 'bg-amber-400'
                                        : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${p.stamina}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-slate-400">
                                {p.age} thn · {p.stamina}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isOtherSwapTarget && !swapBlockedIntoXI && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2 py-0.5 text-xs font-bold text-amber-300">
                              <span>⇄</span>
                              {swapPreview && (
                                <span
                                  className={`h-2 w-2 rounded-full ${swapPreview.dotCls}`}
                                />
                              )}
                            </span>
                          )}
                          <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                            {p.baseOvr}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {reserveIdPlayers.map((p) => {
                    const suspRem = getEffectiveSuspendedRemaining(p);
                    const injRem = getPlayerInjuredRemaining(p);
                    const isLowStamina = p.stamina < 50;
                    const pYellowsUnavail =
                      p.seasonYellowCards ??
                      p.yellowCardsAccumulated ??
                      p.yellowCards ??
                      0;
                    const isYellowRisk =
                      pYellowsUnavail === 4 || pYellowsUnavail === 9 || (pYellowsUnavail > 10 && pYellowsUnavail % 5 === 4);
                    return (
                      <div
                        key={`res-unavail-${p.id}`}
                        aria-disabled={suspRem > 0 || injRem > 0}
                        className="flex min-h-[54px] cursor-not-allowed items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/20 px-3 py-2 text-left opacity-70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`w-10 shrink-0 rounded-lg border py-1 text-center font-mono text-[11px] font-bold ${getPositionGroupColor(
                              p.primaryPos
                            )}`}
                          >
                            {p.primaryPos}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-slate-300">
                                {p.name}
                              </span>
                              {suspRem > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  SKORSING ({suspRem} Laga)
                                </span>
                              )}
                              {injRem > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  CEDERA ({injRem} Laga)
                                </span>
                              )}
                              {isLowStamina && (
                                <span className="rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                                  STAMINA RENDAH ({Math.round(p.stamina)}%)
                                </span>
                              )}
                              {isYellowRisk && (
                                <span className="rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                                  RAWAN SKORSING ({pYellowsUnavail} KK)
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {p.age} thn · Stamina {p.stamina}%
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-base font-bold text-slate-300 tabular-nums">
                          {p.baseOvr}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sub-group B: Slot Cadangan U-21 */}
            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Pemain Cadangan U-21 (Maks. 12 Laga) ({twoWayPlayers.length}/
                  {CBA_CONSTANTS.TWO_WAY_MAX})
                </span>
                <span className="text-[10px] text-slate-400">
                  €0,35M · Maks. 12 laga/musim
                </span>
              </div>

              {twoWayPlayers.length === 0 ? (
                <p className="rounded-xl border border-slate-800/70 bg-slate-950/60 px-3 py-2.5 text-xs text-slate-500">
                  Belum ada Pemain Cadangan U-21 aktif. Rekrut talenta muda di tab Kantor Klub → Transfer.
                </p>
              ) : (
                <div className="space-y-2">
                  {twoWayPlayers.map((tw) => {
                    const twCheck = isTwoWayPlayerMatchdayEligible(tw);
                    const simTw = players[tw.id];
                    const twSusp = simTw ? getEffectiveSuspendedRemaining(simTw) : 0;
                    const twInj = simTw ? getPlayerInjuredRemaining(simTw) : 0;
                    const twUnavailable = twSusp > 0 || twInj > 0;
                    const twLowStamina = (simTw?.stamina ?? tw.stamina) < 50;
                    const isCalledUp = matchday18IdSet.has(tw.id);
                    const mainCount =
                      squadCompliance?.mainCount ??
                      xiPlayers.length + benchPlayers.length;
                    const canPromoteMain = mainCount < CBA_CONSTANTS.ROSTER_MAX;

                    return (
                      <div
                        key={`tw-card-${tw.id}`}
                        className={`rounded-xl border p-3 space-y-2.5 ${
                          twUnavailable
                            ? 'border-rose-500/50 bg-rose-950/20 opacity-80'
                            : !twCheck.eligible
                              ? 'border-amber-500/45 bg-amber-950/20'
                              : isCalledUp
                                ? 'border-sky-500/50 bg-sky-950/25'
                                : 'border-slate-800 bg-slate-950/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${getPositionGroupColor(
                                  tw.position as Player['primaryPos']
                                )}`}
                              >
                                {tw.position}
                              </span>
                              <span className="truncate text-sm font-bold text-slate-100">
                                {tw.name}
                              </span>
                              <span
                                className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  twCheck.eligible
                                    ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                                    : 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                                }`}
                              >
                                TWO-WAY (Sisa: {twCheck.remainingCallUps}/12 Laga)
                              </span>
                              {twSusp > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  SKORSING ({twSusp} Laga)
                                </span>
                              )}
                              {twInj > 0 && (
                                <span className="rounded-md border border-rose-500/60 bg-rose-600/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                                  CEDERA ({twInj} Laga)
                                </span>
                              )}
                              {twLowStamina && (
                                <span className="rounded-md border border-amber-400/60 bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                                  STAMINA RENDAH ({Math.round(simTw?.stamina ?? tw.stamina)}%)
                                </span>
                              )}
                              {isCalledUp && (
                                <span className="rounded-md border border-emerald-500/45 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                                  DI SKUAD HARI LAGA
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400">
                              Usia {tw.age} thn · OVR {tw.overall} ·{' '}
                              {getQualitativePotentialLabel(
                                tw.overall,
                                tw.potential,
                                tw.age
                              )}{' '}
                              · Stamina {simTw?.stamina ?? tw.stamina}%
                            </div>
                            {!twCheck.eligible && twCheck.reason && (
                              <p className="mt-1 text-[11px] font-semibold text-amber-300">
                                {twCheck.reason}
                              </p>
                            )}
                          </div>
                          <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                            {tw.overall}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {onPromoteTwoWay && (
                            <button
                              type="button"
                              disabled={!canPromoteMain}
                              onClick={() => onPromoteTwoWay(tw.id)}
                              className={`inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl px-3 text-xs font-extrabold transition-colors ${
                                canPromoteMain
                                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                  : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                              }`}
                            >
                              {canPromoteMain
                                ? 'Promosikan ke Skuad Utama'
                                : `Skuad Utama Penuh (${CBA_CONSTANTS.ROSTER_MAX}/${CBA_CONSTANTS.ROSTER_MAX})`}
                            </button>
                          )}

                          {isCalledUp
                            ? onRecallTwoWayFromMatchday && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRecallTwoWayFromMatchday(tw.id)
                                  }
                                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                                >
                                  Kembalikan ke Tim Cadangan
                                </button>
                              )
                            : onCallUpTwoWayToMatchday && (
                                <button
                                  type="button"
                                  disabled={!twCheck.eligible || twUnavailable}
                                  onClick={() =>
                                    onCallUpTwoWayToMatchday(tw.id)
                                  }
                                  className={`inline-flex min-h-[48px] items-center justify-center rounded-xl px-3 text-xs font-bold transition-colors ${
                                    twCheck.eligible && !twUnavailable
                                      ? 'border border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                                      : 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                                  }`}
                                >
                                  Panggil ke 18 Laga
                                </button>
                              )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
