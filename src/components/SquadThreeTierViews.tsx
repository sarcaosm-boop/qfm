// src/components/SquadThreeTierViews.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  LayoutGrid,
  List,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  Coach,
  Formation,
  Player,
  PositionCode,
  Strategy,
} from '../engine/quantumEngine';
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

interface LineupSubSubTabViewProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  formations: Record<string, Formation>;
  suspendedPlayerIds?: string[];
  isReadyToKickoff: boolean;
  blockReason?: string | null;
  hasLeagueMatch: boolean;
  calendarPhaseLabel: string;
  matchLabel: string;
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

export const LineupSubSubTabView: React.FC<LineupSubSubTabViewProps> = ({
  gamerClub,
  players,
  formations,
  suspendedPlayerIds,
  isReadyToKickoff,
  blockReason,
  hasLeagueMatch,
  calendarPhaseLabel,
  matchLabel,
  onStartMatch,
  onAdvanceCalendarWeek,
  onAutoArrangeBestXI,
  onAutoRepairLineup,
  onChangeFormation,
  onSwapPlayers,
  activeHighlightId = null,
}) => {
  const [subTab, setSubTab] = useState<'XI' | 'BENCH'>('XI');
  const [xiViewMode, setXiViewMode] = useState<'PITCH' | 'LIST'>('PITCH');
  const [swapTarget, setSwapTarget] = useState<{
    player: Player;
    slotIndex: number;
    slotPos: PositionCode;
  } | null>(null);

  useEffect(() => {
    if (activeHighlightId === 'squad-starting-eleven-list') {
      setSubTab('XI');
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

  const benchPlayers = useMemo(
    () =>
      gamerClub.bench
        .map((id) => players[id])
        .filter((p): p is Player => Boolean(p)),
    [gamerClub.bench, players]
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

  return (
    <div className="space-y-3">
      {/* Compact Kickoff / Week Action Strip + Pre-Match Readiness Badge */}
      {(() => {
        const readiness = computePreMatchReadiness({
          startingXI: gamerClub.startingXI,
          players,
          suspendedPlayerIds,
        });
        return (
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <span className="block text-xs font-semibold text-slate-300">
                {!hasLeagueMatch
                  ? `${calendarPhaseLabel} (Tanpa laga liga)`
                  : isReadyToKickoff
                    ? matchLabel
                    : blockReason ?? 'Ganti pemain inti yang cedera atau terkena skorsing.'}
              </span>
              <div className="flex flex-wrap gap-1">
                {readiness.badges.map((b, idx) => (
                  <span
                    key={`${b.text}-${idx}`}
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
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
            <div className="flex gap-2">
              {!isReadyToKickoff && hasLeagueMatch && (
                <button
                  type="button"
                  onClick={onAutoRepairLineup}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 text-[11px] font-extrabold text-amber-200 sm:flex-none"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Perbaiki</span>
                </button>
              )}
              <button
                type="button"
                disabled={hasLeagueMatch && !isReadyToKickoff}
                onClick={hasLeagueMatch ? onStartMatch : onAdvanceCalendarWeek}
                className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors sm:flex-none ${
                  hasLeagueMatch && !isReadyToKickoff
                    ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{hasLeagueMatch ? 'Mulai Laga' : 'Pekan Berikutnya'}</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Sub-Sub-Tab Switch: Inti (11) | Cadangan Laga (7) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('XI')}
          className={`min-h-[48px] rounded-xl px-2 text-xs transition-all ${
            subTab === 'XI'
              ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
              : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
          }`}
        >
          Inti ({starterEntries.length}/11)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('BENCH')}
          className={`min-h-[48px] rounded-xl px-2 text-xs transition-all ${
            subTab === 'BENCH'
              ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
              : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
          }`}
        >
          Cadangan Laga ({benchPlayers.length}/9)
        </button>
      </div>

      {subTab === 'XI' && (
        <div
          id="squad-starting-eleven-list"
          className={`space-y-2.5 transition-all ${
            activeHighlightId === 'squad-starting-eleven-list'
              ? 'rounded-2xl p-1 ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
              : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/90 p-0.5">
              <button
                type="button"
                onClick={() => setXiViewMode('PITCH')}
                className={`inline-flex min-h-[48px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors ${
                  xiViewMode === 'PITCH'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Lapangan 2D</span>
              </button>
              <button
                type="button"
                onClick={() => setXiViewMode('LIST')}
                className={`inline-flex min-h-[48px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors ${
                  xiViewMode === 'LIST'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>Daftar</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {onChangeFormation && (
                <select
                  aria-label="Pilih Formasi Tim"
                  value={gamerClub.formationId}
                  onChange={(e) => onChangeFormation(e.target.value)}
                  className="min-h-[48px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 font-mono text-[11px] font-extrabold text-emerald-300 focus:border-emerald-400 focus:outline-none"
                >
                  {Object.values(formations).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={onAutoArrangeBestXI}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-bold text-slate-200 hover:border-emerald-400/50"
              >
                <Sparkles className="h-3 w-3 text-emerald-400" />
                <span>Terbaik</span>
              </button>
            </div>
          </div>

          <p className="px-1 text-[11px] text-slate-400">
            Ketuk salah satu dari 11 pemain inti untuk mengganti sesuai posisi dalam 1 ketukan.
          </p>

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
            <div className="space-y-1.5">
              {starterEntries.map(({ player, slotIndex, slotPos }) => {
                const inj = getPlayerInjuredRemaining(player) > 0;
                const susp =
                  getPlayerSuspendedRemaining(player) > 0 ||
                  suspendedSet.has(player.id);
                const stamina = Math.round(player.stamina ?? 0);
                const ovr = player.overall ?? player.baseOvr;
                const posMismatch =
                  player.primaryPos !== slotPos &&
                  player.secondaryPos !== slotPos &&
                  !(player.secondaryPositions ?? []).includes(slotPos);

                return (
                  <button
                    key={`${player.id}_${slotIndex}`}
                    type="button"
                    onClick={() => setSwapTarget({ player, slotIndex, slotPos })}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition-colors ${
                      inj || susp
                        ? 'border-rose-500/50 bg-rose-950/25'
                        : 'border-slate-800 bg-slate-900/95 hover:border-emerald-400/60 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border px-1.5 py-1 font-mono text-[11px] font-extrabold ${getLineBadgeCls(
                          slotPos
                        )}`}
                      >
                        {slotPos}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-sm font-bold text-white">
                            {player.name}
                          </span>
                          {gamerClub.captainId === player.id && (
                            <span className="rounded bg-amber-500/20 px-1 font-mono text-[9px] font-extrabold text-amber-300">
                              K
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                          <span>{player.primaryPos}</span>
                          {posMismatch && (
                            <span className="font-bold text-amber-300">
                              · Luar Posisi
                            </span>
                          )}
                          {(() => {
                            const injRem = getPlayerInjuredRemaining(player);
                            const suspRem = Math.max(
                              getPlayerSuspendedRemaining(player),
                              suspendedSet.has(player.id) ? 1 : 0
                            );
                            const badge = formatPlayerLineupStatusBadge(
                              toLineupBadgeEntity(player, injRem, suspRem)
                            );
                            return (
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                                  badge.tone === 'BLOCKED'
                                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                                    : badge.tone === 'WARNING'
                                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {badge.badgeText}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-[9px] text-slate-500">OVR</div>
                        <div className="text-xs font-extrabold text-amber-300">
                          {ovr}
                        </div>
                      </div>
                      <div className="w-9 text-right font-mono tabular-nums">
                        <div className="text-[9px] text-slate-500">Bugar</div>
                        <div
                          className={`text-xs font-extrabold ${
                            stamina < 50
                              ? 'text-rose-300'
                              : stamina < 65
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {stamina}%
                        </div>
                      </div>
                      <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'BENCH' && (
        <div className="space-y-1.5">
          {benchPlayers.map((player) => {
            const inj = getPlayerInjuredRemaining(player) > 0;
            const susp =
              getPlayerSuspendedRemaining(player) > 0 ||
              suspendedSet.has(player.id);
            const stamina = Math.round(player.stamina ?? 0);
            const ovr = player.overall ?? player.baseOvr;

            return (
              <div
                key={player.id}
                className="flex min-h-[50px] items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border px-1.5 py-1 font-mono text-[11px] font-extrabold ${getLineBadgeCls(
                      player.primaryPos
                    )}`}
                  >
                    {player.primaryPos}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-white">
                      {player.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                      <span>Usia {player.age}</span>
                      {(() => {
                        const injRem = getPlayerInjuredRemaining(player);
                        const suspRem = Math.max(
                          getPlayerSuspendedRemaining(player),
                          suspendedSet.has(player.id) ? 1 : 0
                        );
                        const badge = formatPlayerLineupStatusBadge(
                          toLineupBadgeEntity(player, injRem, suspRem)
                        );
                        return (
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                              badge.tone === 'BLOCKED'
                                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                                : badge.tone === 'WARNING'
                                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {badge.badgeText}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                  <div className="text-right">
                    <div className="text-[9px] text-slate-500">OVR</div>
                    <div className="text-xs font-extrabold text-amber-300">
                      {ovr}
                    </div>
                  </div>
                  <div className="w-10 text-right">
                    <div className="text-[9px] text-slate-500">Bugar</div>
                    <div
                      className={`text-xs font-extrabold ${
                        stamina < 50
                          ? 'text-rose-300'
                          : stamina < 65
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {stamina}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {benchPlayers.length === 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-center text-xs text-slate-400">
              Belum ada pemain di bangku cadangan hari laga.
            </div>
          )}
        </div>
      )}

      {/* Position-Matched 1-Tap Quick Swap Modal */}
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
