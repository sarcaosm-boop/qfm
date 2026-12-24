// src/components/SquadThreeTierViews.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Compass,
  LayoutGrid,
  List,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  evaluateStrictPositionFit,
  type Coach,
  type Formation,
  type Player,
  type PositionCode,
  type Strategy,
} from '../engine/quantumEngine';
import type { CoachRotationEvaluation } from '../engine/coachRotationEngine';
import {
  RESERVE_DIRECTIVE_CATALOG,
  type ReserveLeagueState,
  type ReserveTacticalDirective,
} from '../engine/reserveAcademyEngine';
import {
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
  type ClubState,
} from '../engine/seasonEngine';
import { getPositionLine } from '../utils/clubVisuals';
import { StartingXISwapModal } from './StartingXISwapModal';
import { TacticalFormationPitch2D } from './TacticalFormationPitch2D';
import { formatPlayerLineupStatusBadge } from '../engine/triggersRivalryEscalationAndMobileUx';
import { computePreMatchReadiness } from '../engine/awardsAndReadinessEngine';
import { generateAssistantCoachAlignmentNote } from '../engine/footballBriefingEngine';
import type {
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';

function toLineupBadgeEntity(
  player: Player,
  injRem: number,
  suspRem: number
): DynastyPlayerEntity {
  const ovr = player.overall ?? player.baseOvr;
  return {
    id: player.id,
    name: player.name,
    age: player.age,
    shirtNumber: player.shirtNumber ?? 0,
    overall: ovr,
    potential: player.potential ?? ovr,
    primaryPosition: player.primaryPos as TacticalPosition,
    secondaryPositions: (player.secondaryPositions ?? []) as TacticalPosition[],
    attributes: {
      pace: player.pace ?? ovr,
      shooting: player.shooting ?? ovr,
      passing: player.passing ?? ovr,
      dribbling: player.dribbling ?? ovr,
      defending: player.defending ?? ovr,
      physical: player.physical ?? ovr,
      vision: player.vision ?? ovr,
      heading: player.heading ?? ovr,
      goalkeeping: player.goalkeeping ?? 20,
    },
    stamina: Math.round(player.stamina ?? 0),
    injuryMatchesRemaining: injRem,
    suspendedMatchesRemaining: suspRem,
    suspensionMatchesRemaining: suspRem,
    yellowCardsAccumulated:
      player.yellowCardsAccumulated ?? player.yellowCards ?? 0,
    yellowCardsSeason:
      player.seasonYellowCards ??
      player.yellowCardsAccumulated ??
      player.yellowCards ??
      0,
    redCardsSeason: player.seasonRedCards ?? 0,
    seasonStats: {
      appearances: player.seasonApps ?? 0,
      goals: player.seasonGoals ?? 0,
      assists: player.seasonAssists ?? 0,
      cleanSheets: player.seasonCleanSheets ?? 0,
      averageRating: player.seasonAvgRating ?? 6.5,
    },
    traits: player.traits,
    contract: player.contract ?? {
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

function getLineBadgeCls(pos: string): string {
  const line = getPositionLine(pos as PositionCode);
  if (line === 'GK') return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  if (line === 'DEF') return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  if (line === 'MID') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
}

function getFitBadgeCls(color: 'GREEN' | 'YELLOW' | 'RED'): string {
  if (color === 'GREEN') {
    return 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200';
  }
  if (color === 'YELLOW') {
    return 'border-amber-500/45 bg-amber-500/15 text-amber-200';
  }
  return 'border-rose-500/50 bg-rose-500/15 text-rose-200';
}

function getStaminaBarCls(stamina: number): string {
  if (stamina < 60) return 'bg-rose-500';
  if (stamina < 75) return 'bg-amber-400';
  return 'bg-emerald-400';
}

function getStaminaTextCls(stamina: number): string {
  if (stamina < 60) return 'text-rose-300';
  if (stamina < 75) return 'text-amber-300';
  return 'text-emerald-300';
}

interface LineupSubSubTabViewProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  formations: Record<string, Formation>;
  suspendedPlayerIds?: string[];
  isReadyToKickoff: boolean;
  blockReason?: string | null;
  hasLeagueMatch: boolean;
  isFriendlyMatch?: boolean;
  calendarPhaseLabel: string;
  matchLabel: string;
  coachRotationDelegated?: boolean;
  coachRotationEvaluation?: CoachRotationEvaluation | null;
  onToggleCoachRotationDelegation?: () => void;
  onApplyCoachRotation?: () => void;
  onStartMatch: () => void;
  onAdvanceCalendarWeek: () => void;
  onAutoArrangeBestXI: () => void;
  onAutoRepairLineup: () => void;
  onChangeFormation?: (formationId: string) => void;
  onSwapPlayers: (
    playerAId: string,
    zoneA: 'XI' | 'BENCH' | 'RESERVE',
    playerBId: string,
    zoneB: 'XI' | 'BENCH' | 'RESERVE'
  ) => void;
  activeHighlightId?: string | null;
}

type SwapSelection = {
  playerId: string;
  playerName: string;
  zone: 'XI' | 'BENCH';
  slotPos: PositionCode;
};

export const LineupSubSubTabView: React.FC<LineupSubSubTabViewProps> = ({
  gamerClub,
  players,
  formations,
  suspendedPlayerIds,
  isReadyToKickoff,
  blockReason,
  hasLeagueMatch,
  isFriendlyMatch = false,
  calendarPhaseLabel,
  matchLabel,
  coachRotationDelegated = false,
  coachRotationEvaluation = null,
  onToggleCoachRotationDelegation,
  onApplyCoachRotation,
  onStartMatch,
  onAdvanceCalendarWeek,
  onAutoArrangeBestXI,
  onAutoRepairLineup,
  onChangeFormation,
  onSwapPlayers,
  activeHighlightId = null,
}) => {
  const [xiViewMode, setXiViewMode] = useState<'LIST' | 'PITCH'>('LIST');
  const [selectedSwap, setSelectedSwap] = useState<SwapSelection | null>(null);
  const [showOverflowSquad, setShowOverflowSquad] = useState<boolean>(false);
  const [swapTarget, setSwapTarget] = useState<{
    player: Player;
    slotIndex: number;
    slotPos: PositionCode;
  } | null>(null);

  useEffect(() => {
    if (activeHighlightId === 'squad-starting-eleven-list') {
      setXiViewMode('LIST');
    }
  }, [activeHighlightId]);

  const suspendedSet = useMemo(
    () => new Set(suspendedPlayerIds ?? []),
    [suspendedPlayerIds]
  );

  const activeFormation = formations[gamerClub.formationId];
  const slotPositions = activeFormation?.slots?.map((s) => s.pos) ?? [];

  const starterEntries = useMemo(
    () =>
      gamerClub.startingXI
        .slice(0, 11)
        .map((id, idx) => {
          const p = players[id];
          if (!p) return null;
          return {
            player: p,
            slotIndex: idx,
            slotPos: (slotPositions[idx] ?? p.primaryPos) as PositionCode,
          };
        })
        .filter(
          (x): x is { player: Player; slotIndex: number; slotPos: PositionCode } =>
            Boolean(x)
        ),
    [gamerClub.startingXI, players, slotPositions]
  );

  const allBenchPlayers = useMemo(
    () =>
      gamerClub.bench
        .map((id) => players[id])
        .filter((p): p is Player => Boolean(p)),
    [gamerClub.bench, players]
  );

  const matchdayBench7 = useMemo(
    () => allBenchPlayers.slice(0, 7),
    [allBenchPlayers]
  );

  const overflowMainPlayers = useMemo(
    () => allBenchPlayers.slice(7),
    [allBenchPlayers]
  );

  const replacementCandidates = useMemo(() => {
    const out: Array<{ player: Player; sourceZone: 'BENCH' | 'RESERVE' }> = [];
    for (const id of gamerClub.bench) {
      const p = players[id];
      if (p) out.push({ player: p, sourceZone: 'BENCH' });
    }
    for (const id of gamerClub.reserveIds ?? []) {
      const p = players[id];
      if (p) out.push({ player: p, sourceZone: 'RESERVE' });
    }
    return out;
  }, [gamerClub.bench, gamerClub.reserveIds, players]);

  const rotationCount = coachRotationEvaluation?.swaps.length ?? 0;

  const handleRowTap = (
    player: Player,
    zone: 'XI' | 'BENCH',
    slotPos: PositionCode
  ) => {
    if (!selectedSwap) {
      setSelectedSwap({
        playerId: player.id,
        playerName: player.name,
        zone,
        slotPos,
      });
      return;
    }
    if (selectedSwap.playerId === player.id) {
      setSelectedSwap(null);
      return;
    }
    onSwapPlayers(selectedSwap.playerId, selectedSwap.zone, player.id, zone);
    setSelectedSwap(null);
  };

  const readiness = computePreMatchReadiness({
    startingXI: gamerClub.startingXI,
    players,
    suspendedPlayerIds,
  });

  const renderCompactRow = (params: {
    player: Player;
    zone: 'XI' | 'BENCH';
    slotPos: PositionCode;
    slotLabel: string;
    index: number;
  }) => {
    const { player, zone, slotPos, slotLabel, index } = params;
    const injRem = getPlayerInjuredRemaining(player);
    const suspRem = Math.max(
      getPlayerSuspendedRemaining(player),
      suspendedSet.has(player.id) ? 1 : 0
    );
    const isBlocked = injRem > 0 || suspRem > 0;
    const stamina = Math.round(player.stamina ?? 0);
    const ovr = player.overall ?? player.baseOvr;
    const yellowCount = player.seasonYellowCards ?? player.yellowCards ?? 0;
    const isSelected = selectedSwap?.playerId === player.id;
    const fit =
      zone === 'XI'
        ? evaluateStrictPositionFit(player, slotPos)
        : selectedSwap?.zone === 'XI'
          ? evaluateStrictPositionFit(player, selectedSwap.slotPos)
          : null;

    const rotationReason =
      zone === 'XI'
        ? coachRotationEvaluation?.starterReasonByPlayerId[player.id]
        : coachRotationEvaluation?.benchReasonByPlayerId[player.id];

    const badge = isBlocked
      ? formatPlayerLineupStatusBadge(
          toLineupBadgeEntity(player, injRem, suspRem)
        )
      : null;

    return (
      <button
        key={`${zone}_${player.id}_${index}`}
        type="button"
        onClick={() => handleRowTap(player, zone, slotPos)}
        className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
          isSelected
            ? 'border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400'
            : isBlocked
              ? 'border-rose-500/50 bg-rose-950/30'
              : selectedSwap && selectedSwap.playerId !== player.id
                ? 'border-slate-700 bg-slate-900 hover:border-emerald-400/70 hover:bg-slate-800/90'
                : 'border-slate-800 bg-slate-900/95 hover:border-slate-600'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`inline-flex min-w-[38px] shrink-0 items-center justify-center rounded-md border px-1 py-0.5 font-mono text-[10px] font-extrabold ${getLineBadgeCls(
              slotLabel
            )}`}
          >
            {slotLabel}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate font-display text-xs font-bold text-white">
                {player.name}
              </span>
              {gamerClub.captainId === player.id && (
                <span className="shrink-0 rounded bg-amber-500/20 px-1 font-mono text-[9px] font-extrabold text-amber-300">
                  K
                </span>
              )}
              {zone === 'BENCH' && player.primaryPos !== slotLabel && (
                <span className="shrink-0 font-mono text-[9px] text-slate-400">
                  {player.primaryPos}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px]">
              {fit && (
                <span
                  className={`rounded border px-1 py-0.5 font-bold leading-none ${getFitBadgeCls(
                    fit.color
                  )}`}
                >
                  {fit.label}
                </span>
              )}
              {zone === 'BENCH' && !fit && (
                <span className="rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono font-semibold leading-none text-slate-300">
                  U{player.age}
                </span>
              )}
              {badge && (
                <span className="rounded border border-rose-500/50 bg-rose-500/15 px-1 py-0.5 font-mono font-extrabold leading-none text-rose-200">
                  {badge.badgeText}
                </span>
              )}
              {!badge && (yellowCount === 4 || yellowCount === 9) && (
                <span className="rounded border border-amber-500/50 bg-amber-500/15 px-1 py-0.5 font-mono font-bold leading-none text-amber-200">
                  {yellowCount} KK
                </span>
              )}
              {!badge && player.justRecoveredFromInjury && stamina < 80 && (
                <span className="rounded border border-sky-500/45 bg-sky-500/15 px-1 py-0.5 font-bold leading-none text-sky-200">
                  Baru Pulih
                </span>
              )}
              {rotationReason && (
                <span className="truncate font-semibold text-amber-300">
                  · {rotationReason}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
          <div className="text-right">
            <div className="text-[8px] leading-none text-slate-500">OVR</div>
            <div className="text-xs font-extrabold leading-tight text-amber-300">
              {ovr}
            </div>
          </div>
          <div className="w-11 text-right">
            <div className={`text-[10px] font-extrabold leading-none ${getStaminaTextCls(stamina)}`}>
              {stamina}%
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${getStaminaBarCls(stamina)}`}
                style={{ width: `${Math.max(4, Math.min(100, stamina))}%` }}
              />
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-2.5 pb-2">
      {/* Compact Header: Match Info + Delegation Toggle + Formation */}
      <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <span className="block truncate text-xs font-extrabold text-slate-100">
              {!hasLeagueMatch
                ? `${calendarPhaseLabel} (Tanpa laga)`
                : isReadyToKickoff
                  ? matchLabel
                  : blockReason ?? 'Ganti pemain inti yang cedera / skorsing.'}
            </span>
            <div className="flex flex-wrap gap-1">
              {isFriendlyMatch && hasLeagueMatch && (
                <span className="rounded border border-sky-400/50 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                  Pra-Musim · Uji Coba
                </span>
              )}
              {readiness.badges.slice(0, 2).map((b, idx) => (
                <span
                  key={`${b.text}-${idx}`}
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                    b.tone === 'rose'
                      ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                      : b.tone === 'amber'
                        ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                        : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  {b.text}
                </span>
              ))}
            </div>
          </div>

          {!isReadyToKickoff && hasLeagueMatch && (
            <button
              type="button"
              onClick={onAutoRepairLineup}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 text-[11px] font-extrabold text-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Perbaiki</span>
            </button>
          )}
        </div>

        {/* Controls Row: View Mode + Formation + Delegasi Rotasi Pelatih */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/90 p-0.5">
            <button
              type="button"
              onClick={() => setXiViewMode('LIST')}
              className={`inline-flex min-h-[48px] items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-colors ${
                xiViewMode === 'LIST'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>11+7</span>
            </button>
            <button
              type="button"
              onClick={() => setXiViewMode('PITCH')}
              className={`inline-flex min-h-[48px] items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-colors ${
                xiViewMode === 'PITCH'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>2D</span>
            </button>
          </div>

          {onChangeFormation && (
            <select
              aria-label="Pilih Formasi Tim"
              value={gamerClub.formationId}
              onChange={(e) => onChangeFormation(e.target.value)}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-2 font-mono text-[11px] font-extrabold text-emerald-300 focus:border-emerald-400 focus:outline-none"
            >
              {Object.values(formations).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}

          {onToggleCoachRotationDelegation && (
            <button
              type="button"
              role="switch"
              aria-checked={coachRotationDelegated}
              onClick={onToggleCoachRotationDelegation}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-between gap-1.5 rounded-xl border px-2.5 text-[10px] font-bold transition-colors sm:flex-none ${
                coachRotationDelegated
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              <span className="truncate">Delegasi Rotasi Pelatih</span>
              <span
                className={`inline-flex h-5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  coachRotationDelegated ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-slate-950 transition-transform ${
                    coachRotationDelegated ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Active 2-Tap Swap Helper Banner */}
      {selectedSwap && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/60 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-100">
          <div className="flex min-w-0 items-center gap-1.5">
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span className="truncate">
              Tukar <strong>{selectedSwap.playerName}</strong> — ketuk pemain tujuan
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedSwap(null)}
            className="min-h-[48px] shrink-0 rounded-lg border border-emerald-500/40 bg-slate-950/70 px-2.5 text-[11px] font-bold text-emerald-200"
          >
            Batal
          </button>
        </div>
      )}

      {/* Main Content: Unified Compact 11+7 List OR 2D Pitch */}
      <div
        id="squad-starting-eleven-list"
        className={`space-y-3 transition-all ${
          activeHighlightId === 'squad-starting-eleven-list'
            ? 'rounded-2xl p-1 ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
            : ''
        }`}
      >
        {xiViewMode === 'PITCH' ? (
          <TacticalFormationPitch2D
            formationName={activeFormation?.name ?? gamerClub.formationId}
            starters={starterEntries}
            captainId={gamerClub.captainId}
            suspendedIds={suspendedSet}
            onSelectStarter={(entry) =>
              setSwapTarget({
                player: entry.player,
                slotIndex: entry.slotIndex,
                slotPos: entry.slotPos,
              })
            }
          />
        ) : (
          <div className="space-y-3">
            {/* Section 1: 11 Starting XI */}
            <section className="space-y-1">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Starting XI ({starterEntries.length}/11)
                </h3>
                <span className="text-[10px] text-slate-400">
                  Ketuk 2 pemain untuk tukar
                </span>
              </div>
              <div className="space-y-1">
                {starterEntries.map(({ player, slotIndex, slotPos }) =>
                  renderCompactRow({
                    player,
                    zone: 'XI',
                    slotPos,
                    slotLabel: slotPos,
                    index: slotIndex,
                  })
                )}
              </div>
            </section>

            {/* Section 2: 7 Matchday Bench */}
            <section className="space-y-1">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                  Cadangan Laga ({matchdayBench7.length}/7)
                </h3>
                <span className="text-[10px] text-slate-400">
                  1 GK · 2 DEF · 2 MID · 2 FWD
                </span>
              </div>
              <div className="space-y-1">
                {matchdayBench7.map((player, idx) =>
                  renderCompactRow({
                    player,
                    zone: 'BENCH',
                    slotPos: player.primaryPos,
                    slotLabel: player.primaryPos,
                    index: idx,
                  })
                )}
                {matchdayBench7.length === 0 && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-center text-xs text-slate-400">
                    Belum ada pemain di bangku cadangan hari laga.
                  </div>
                )}
              </div>
            </section>

            {/* Collapsible Overflow Main Squad (#19+) */}
            {overflowMainPlayers.length > 0 && (
              <section className="rounded-xl border border-slate-800 bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => setShowOverflowSquad((v) => !v)}
                  className="flex min-h-[48px] w-full items-center justify-between px-3 text-xs font-bold text-slate-300"
                >
                  <span>
                    Cadangan Skuad Utama Tersisa ({overflowMainPlayers.length})
                  </span>
                  {showOverflowSquad ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {showOverflowSquad && (
                  <div className="space-y-1 border-t border-slate-800 p-2">
                    {overflowMainPlayers.map((player, idx) =>
                      renderCompactRow({
                        player,
                        zone: 'BENCH',
                        slotPos: player.primaryPos,
                        slotLabel: player.primaryPos,
                        index: 7 + idx,
                      })
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      {/* Compact Sticky Bottom Action Bar (<=15% viewport height, >=48px touch targets) */}
      <div className="sticky bottom-0 z-20 -mx-1 rounded-2xl border border-slate-700/90 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-md">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onAutoArrangeBestXI}
            className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-1.5 text-[11px] font-bold text-slate-100 hover:border-emerald-400/60"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate">Susunan Kilat</span>
          </button>

          <button
            type="button"
            disabled={!onApplyCoachRotation || rotationCount === 0}
            onClick={() => {
              setSelectedSwap(null);
              onApplyCoachRotation?.();
            }}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-bold transition-colors ${
              rotationCount > 0 && onApplyCoachRotation
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              Rotasi{rotationCount > 0 ? ` (${rotationCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            disabled={hasLeagueMatch && !isReadyToKickoff}
            onClick={hasLeagueMatch ? onStartMatch : onAdvanceCalendarWeek}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition-colors ${
              hasLeagueMatch && !isReadyToKickoff
                ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
            <span className="truncate">
              {hasLeagueMatch ? 'Mulai Laga' : 'Pekan +1'}
            </span>
          </button>
        </div>
      </div>

      {/* Position-Matched 1-Tap Quick Swap Modal (2D Pitch mode) */}
      <StartingXISwapModal
        starter={swapTarget?.player ?? null}
        starterSlotIndex={swapTarget?.slotIndex ?? 0}
        slotPosition={swapTarget?.slotPos ?? 'CM'}
        candidates={replacementCandidates}
        suspendedIds={suspendedSet}
        onSelectReplacement={(replacementId, sourceZone) => {
          if (!swapTarget) return;
          onSwapPlayers(
            swapTarget.player.id,
            'XI',
            replacementId,
            sourceZone
          );
          setSwapTarget(null);
        }}
        onClose={() => setSwapTarget(null)}
      />
    </div>
  );
};

interface TacticsSubSubTabViewProps {
  gamerClub: ClubState;
  coach?: Coach;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  unlockedFormationIds: string[];
  unlockedStrategyIds: string[];
  reserveLeague?: ReserveLeagueState | null;
  onChangeFormation: (formationId: string) => void;
  onChangeStrategy: (strategyId: string) => void;
  onChangeReserveDirective?: (directive: ReserveTacticalDirective) => void;
  activeHighlightId?: string | null;
}

export const TacticsSubSubTabView: React.FC<TacticsSubSubTabViewProps> = ({
  gamerClub,
  coach,
  formations,
  strategies,
  unlockedFormationIds,
  unlockedStrategyIds,
  reserveLeague,
  onChangeFormation,
  onChangeStrategy,
  onChangeReserveDirective,
  activeHighlightId = null,
}) => {
  const [subTab, setSubTab] = useState<'FORMATION' | 'STYLE' | 'RESERVE_DIR'>(
    'FORMATION'
  );

  const activeDirective =
    reserveLeague?.directiveByClubId[gamerClub.id] ?? 'BALANCED_DEVELOPMENT';

  const formationList = Object.values(formations);
  const strategyList = Object.values(strategies);
  const alignmentNote = generateAssistantCoachAlignmentNote({
    formationId: gamerClub.formationId,
    formations,
    strategyId: gamerClub.tacticId,
    strategies,
    coach,
  });
  const { alignment } = alignmentNote;

  return (
    <div className="space-y-3">
      {/* Tactical Alignment Meter (Manajer vs Pelatih Kepala) */}
      <div
        className={`rounded-2xl border p-3 text-xs ${
          alignment.status === 'ALIGNED'
            ? 'border-emerald-500/40 bg-emerald-950/25'
            : alignment.status === 'PARTIAL'
              ? 'border-amber-500/35 bg-amber-950/20'
              : 'border-rose-500/40 bg-rose-950/20'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-bold text-white">
              Keselarasan Taktik Manajer vs Pelatih
            </div>
            <div className="text-[10px] text-slate-300">
              Preferensi {coach?.name ?? 'Pelatih'}: {alignment.preferredFormationLabel} · {alignment.preferredPhilosophyLabel}
            </div>
          </div>
          <div className="text-right font-mono">
            <div
              className={`text-base font-extrabold ${
                alignment.status === 'ALIGNED'
                  ? 'text-emerald-300'
                  : alignment.status === 'PARTIAL'
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {alignment.score}%
            </div>
            <div className="text-[9px] font-bold uppercase text-slate-300">
              {alignment.label}
            </div>
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
          <div
            className={`h-full transition-all ${
              alignment.status === 'ALIGNED'
                ? 'bg-emerald-400'
                : alignment.status === 'PARTIAL'
                  ? 'bg-amber-400'
                  : 'bg-rose-400'
            }`}
            style={{ width: `${alignment.score}%` }}
          />
        </div>
        <div className="mt-2 rounded-xl border border-slate-800/80 bg-slate-950/75 p-2.5 text-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-extrabold uppercase tracking-wider text-sky-300">
              Catatan Asisten Pelatih
            </span>
            <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-200">
              {alignmentNote.adaptationEstimateLabel}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
            {alignmentNote.comment}
          </p>
        </div>
      </div>

      {/* Sub-Sub-Tab Switch: Formasi | Gaya Main | Arahan Cadangan */}
      <div
        id="squad-tactics-selector"
        className={`grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 transition-all ${
          activeHighlightId === 'squad-tactics-selector'
            ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
            : ''
        }`}
      >
        {(
          [
            { id: 'FORMATION', label: 'Formasi' },
            { id: 'STYLE', label: 'Gaya Main' },
            { id: 'RESERVE_DIR', label: 'Arahan Cadangan' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                active
                  ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                  : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'FORMATION' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span>Pilih pola permainan utama tim.</span>
            {coach && (
              <span className="font-semibold text-emerald-300">
                Pelatih: {coach.name}
              </span>
            )}
          </div>
          <TacticalFormationPitch2D
            formationName={
              formations[gamerClub.formationId]?.name ?? gamerClub.formationId
            }
            compact
          />
          <div className="grid grid-cols-2 gap-2">
            {formationList.map((f) => {
              const active = gamerClub.formationId === f.id;
              const unlocked =
                unlockedFormationIds.length === 0 ||
                unlockedFormationIds.includes(f.id) ||
                active;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onChangeFormation(f.id)}
                  className={`flex min-h-[54px] flex-col justify-center rounded-2xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : !unlocked
                        ? 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-600'
                        : 'border-slate-800 bg-slate-900/95 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-sm font-extrabold">
                      {f.name}
                    </span>
                    {active && (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    )}
                  </div>
                  <span className="mt-0.5 truncate text-[10px] text-slate-400">
                    {f.category || 'Keseimbangan Lini'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'STYLE' && (
        <div className="space-y-2">
          {strategyList.map((s) => {
            const active = gamerClub.tacticId === s.id;
            const unlocked =
              unlockedStrategyIds.length === 0 ||
              unlockedStrategyIds.includes(s.id) ||
              active;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onChangeStrategy(s.id)}
                className={`flex min-h-[56px] w-full flex-col justify-center rounded-2xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-white'
                    : !unlocked
                      ? 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-600'
                      : 'border-slate-800 bg-slate-900/95 text-slate-200 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-extrabold">
                    {s.name}
                  </span>
                  {active && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                  {s.description}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {subTab === 'RESERVE_DIR' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 px-1 text-xs font-bold text-amber-300">
            <Compass className="h-3.5 w-3.5" />
            <span>Arahan Taktik Tim Cadangan</span>
          </div>
          {RESERVE_DIRECTIVE_CATALOG.map((dir) => {
            const active = activeDirective === dir.id;
            return (
              <button
                key={dir.id}
                type="button"
                onClick={() => onChangeReserveDirective?.(dir.id)}
                className={`min-h-[56px] w-full rounded-2xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15'
                    : 'border-slate-800 bg-slate-900/95 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    {dir.label}
                  </span>
                  {active && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                  {dir.description}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
