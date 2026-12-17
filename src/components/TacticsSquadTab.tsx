// src/components/TacticsSquadTab.tsx

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  HeartPulse,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  QuantumMatrix,
  Strategy,
  evaluateStartingXI,
  evaluateTacticalTriangle,
} from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';
import { getPositionGroupColor } from '../utils/clubVisuals';

interface TacticsSquadTabProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  quantumMatrix: QuantumMatrix;
  unlockedFormationIds: string[];
  unlockedStrategyIds: string[];
  onChangeFormation: (formationId: string) => void;
  onChangeStrategy: (strategyId: string) => void;
  onSwapPlayers: (
    source: { list: 'startingXI' | 'bench'; index: number },
    target: { list: 'startingXI' | 'bench'; index: number }
  ) => void;
  onAutoArrangeBestXI: () => void;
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
  onChangeFormation,
  onChangeStrategy,
  onSwapPlayers,
  onAutoArrangeBestXI,
}) => {
  const [inspected, setInspected] = useState<SquadSelection | null>(null);
  const [swapSource, setSwapSource] = useState<SquadSelection | null>(null);
  const selectedSwapPlayerId = swapSource?.playerId ?? null;

  const formation =
    formations[gamerClub.formationId] ?? Object.values(formations)[0];
  const strategy =
    strategies[gamerClub.tacticId] ?? Object.values(strategies)[0];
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

  const evaluatedXI = useMemo(
    () => evaluateStartingXI(xiPlayers, formation),
    [xiPlayers, formation]
  );

  const triangle = useMemo(
    () => evaluateTacticalTriangle(coach, formation, strategy, quantumMatrix),
    [coach, formation, strategy, quantumMatrix]
  );

  const avgEffectiveOvr = useMemo(() => {
    if (evaluatedXI.length === 0) return 0;
    const sum = evaluatedXI.reduce((acc, s) => acc + s.effectiveOvr, 0);
    return sum / evaluatedXI.length;
  }, [evaluatedXI]);

  const unavailableStartersCount = useMemo(
    () =>
      xiPlayers.filter((p) => p.injuryWeeks > 0 || p.suspendedWeeks > 0).length,
    [xiPlayers]
  );

  const handleTapPlayer = (
    list: 'startingXI' | 'bench',
    index: number,
    playerId: string
  ) => {
    if (swapSource) {
      if (swapSource.list === list && swapSource.index === index) {
        setSwapSource(null);
        return;
      }
      onSwapPlayers(
        { list: swapSource.list, index: swapSource.index },
        { list, index }
      );
      setSwapSource(null);
      setInspected({ list, index, playerId: swapSource.playerId });
      return;
    }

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

  return (
    <div className="space-y-5">
      {/* Top Tactics Control Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-slate-400">Pelatih:</span>
            <span className="font-display text-sm font-bold text-slate-100">
              {coach.name}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${coachHarmony.cls}`}
            >
              {coachHarmony.label}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-400">
              Kekuatan XI:{' '}
              <strong className="font-mono text-sm text-emerald-300 tabular-nums">
                {Math.round(avgEffectiveOvr)}
              </strong>
            </span>
            {unavailableStartersCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {unavailableStartersCount} Starter Absen
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="formation-select"
                className="text-xs font-medium text-slate-400"
              >
                Formasi
              </label>
              <button
                type="button"
                onClick={() => {
                  setSwapSource(null);
                  setInspected(null);
                  onAutoArrangeBestXI();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
              >
                <span>⚡ Susun Posisi Terbaik</span>
              </button>
            </div>
            <select
              id="formation-select"
              value={formation.id}
              onChange={(e) => {
                setSwapSource(null);
                setInspected(null);
                onChangeFormation(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm font-medium text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {unlockedFormationIds.map((fid) => {
                const f = formations[fid];
                if (!f) return null;
                const isFav = coach.preferredFormations.includes(fid);
                return (
                  <option key={fid} value={fid}>
                    {f.name}
                    {isFav ? ' ★' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="strategy-select"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Strategi Bermain
            </label>
            <select
              id="strategy-select"
              value={strategy.id}
              onChange={(e) => onChangeStrategy(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm font-medium text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {unlockedStrategyIds.map((sid) => {
                const s = strategies[sid];
                if (!s) return null;
                const isFav = coach.preferredTactic === sid;
                return (
                  <option key={sid} value={sid}>
                    {s.name}
                    {isFav ? ' ★' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {strategy.id === 'wing_play' && !formation.hasWingPresence && (
          <p className="flex items-center gap-1.5 text-xs text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Strategi bermain sayap kurang efektif jika memakai formasi tanpa pemain sayap.
            </span>
          </p>
        )}
      </div>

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
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-amber-400/40 bg-slate-900 px-3 text-xs font-semibold text-amber-200 hover:bg-slate-800"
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

      {/* Main Split: Green Pitch + Selected Player Info (Left) & Bench (Right) */}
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
              const isUnavailable =
                player.injuryWeeks > 0 || player.suspendedWeeks > 0;
              const lastName =
                player.name.split(' ').slice(-1)[0] || player.name;

              const fitBorder =
                evalSlot.positionMultiplier >= 1.0
                  ? 'border-emerald-400/70'
                  : evalSlot.positionMultiplier >= 0.9
                    ? 'border-amber-400/70'
                    : 'border-rose-400/80';

              return (
                <button
                  key={`${slot.slotIndex}-${player.id}`}
                  type="button"
                  onClick={() => handleTapPlayer('startingXI', idx, playerId)}
                  style={{
                    left: `${slot.x}%`,
                    bottom: `${slot.y}%`,
                  }}
                  className={`absolute -translate-x-1/2 translate-y-1/2 flex w-[76px] sm:w-[90px] flex-col items-center rounded-xl border bg-slate-950/90 px-2 py-1.5 shadow-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isSwapActive
                      ? 'z-20 scale-105 border-amber-300 ring-2 ring-amber-400'
                      : isInspected
                        ? 'z-20 scale-105 border-emerald-300 ring-2 ring-emerald-400/60'
                        : `z-10 ${fitBorder} hover:scale-105`
                  }`}
                >
                  {isUnavailable && (
                    <span
                      title="Cedera atau skorsing"
                      className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-slate-950"
                    />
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
                        player.stamina >= 70
                          ? 'bg-emerald-400'
                          : player.stamina >= 45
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
                      {inspectedDetails.player.age} thn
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
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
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
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {inspectedDetails.player.injuryWeeks > 0 ? (
                      <span className="inline-flex items-center gap-1 text-rose-300">
                        <HeartPulse className="h-3.5 w-3.5" />
                        Cedera {inspectedDetails.player.injuryWeeks} pkn
                      </span>
                    ) : inspectedDetails.player.suspendedWeeks > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Skors {inspectedDetails.player.suspendedWeeks} pkn
                      </span>
                    ) : (
                      <span className="text-emerald-300">Siap Main</span>
                    )}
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
                          inspectedDetails.player.stamina >= 70
                            ? 'bg-emerald-400'
                            : inspectedDetails.player.stamina >= 45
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

              {swapSource &&
              inspected &&
              swapSource.list === inspected.list &&
              swapSource.index === inspected.index ? (
                <button
                  type="button"
                  onClick={() => setSwapSource(null)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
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
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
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
        </div>

        {/* Right: Bench (5 Subs) */}
        <div className="xl:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-100">
                Bangku Cadangan ({benchPlayers.length})
              </h2>
              <span className="text-xs text-slate-400">
                Pulih +20% stamina tiap pekan
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {benchPlayers.map((p, idx) => {
                const isSwapActive =
                  swapSource?.list === 'bench' && swapSource.index === idx;
                const isOtherSwapTarget = Boolean(selectedSwapPlayerId) && !isSwapActive;
                const swapPreview = getSwapPreviewDot(p, 'bench', idx);
                const isInspected =
                  inspected?.list === 'bench' && inspected.index === idx;
                const isUnavailable =
                  p.injuryWeeks > 0 || p.suspendedWeeks > 0;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleTapPlayer('bench', idx, p.id)}
                    className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                      isSwapActive
                        ? 'scale-105 bg-amber-500/20 ring-2 ring-amber-400'
                        : isInspected
                          ? 'bg-emerald-500/15 ring-1 ring-emerald-400/50'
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
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-slate-100">
                            {p.name}
                          </span>
                          {renderFormTrend(p.form)}
                          {isUnavailable && (
                            <span
                              title="Cedera atau skorsing"
                              className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                            />
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1 w-16 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                p.stamina >= 70
                                  ? 'bg-emerald-400'
                                  : p.stamina >= 45
                                    ? 'bg-amber-400'
                                    : 'bg-rose-500'
                              }`}
                              style={{ width: `${p.stamina}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {p.age} thn
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isOtherSwapTarget && (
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
                      <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                        {p.baseOvr}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
