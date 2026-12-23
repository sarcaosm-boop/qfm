// src/components/SquadRotationTab.tsx

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Formation, Player } from '../engine/quantumEngine';
import {
  ClubState,
  getInjuryCauseCategoryLabel,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
  getShortInjuryLabel,
} from '../engine/seasonEngine';
import { getPositionGroupColor, getPositionLine } from '../utils/clubVisuals';

interface SquadRotationTabProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  formations: Record<string, Formation>;
  onSetCaptain: (playerId: string) => void;
  onSetViceCaptain: (playerId: string) => void;
  onSwapPlayers: (
    source: { list: 'startingXI' | 'bench'; index: number },
    target: { list: 'startingXI' | 'bench'; index: number }
  ) => void;
  onAutoArrangeBestXI: () => void;
  suspendedPlayerIds?: string[];
}

type SquadFilter = 'ALL' | 'GK' | 'DEF' | 'MID' | 'ATT';

type SwapRef = {
  list: 'startingXI' | 'bench';
  index: number;
  playerId: string;
};

export const SquadRotationTab: React.FC<SquadRotationTabProps> = ({
  gamerClub,
  players,
  formations,
  onSetCaptain,
  onSetViceCaptain,
  onSwapPlayers,
  onAutoArrangeBestXI,
  suspendedPlayerIds,
}) => {
  const adapterSuspendedSet = useMemo(
    () => new Set(suspendedPlayerIds ?? []),
    [suspendedPlayerIds]
  );
  const getEffectiveSuspendedRemaining = (p: Player): number => {
    const base = getPlayerSuspendedRemaining(p);
    return base > 0 ? base : adapterSuspendedSet.has(p.id) ? 1 : 0;
  };
  const [filter, setFilter] = useState<SquadFilter>('ALL');
  const [swapSource, setSwapSource] = useState<SwapRef | null>(null);

  const formation =
    formations[gamerClub.formationId] ?? Object.values(formations)[0];

  const rows = useMemo(() => {
    const xi = gamerClub.startingXI
      .map((id, index) => {
        const p = players[id];
        if (!p) return null;
        return {
          p,
          list: 'startingXI' as const,
          index,
          assignedPos: formation?.slots[index]?.pos ?? p.primaryPos,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const bench = gamerClub.bench
      .map((id, index) => {
        const p = players[id];
        if (!p) return null;
        return {
          p,
          list: 'bench' as const,
          index,
          assignedPos: p.primaryPos,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return [...xi, ...bench];
  }, [gamerClub.startingXI, gamerClub.bench, players, formation]);

  const filteredRows = useMemo(() => {
    if (filter === 'ALL') return rows;
    return rows.filter((r) => {
      const line = getPositionLine(r.p.primaryPos);
      if (filter === 'GK') return line === 'GK';
      if (filter === 'DEF') return line === 'DEF';
      if (filter === 'MID') return line === 'MID';
      return line === 'ATT';
    });
  }, [rows, filter]);

  const summary = useMemo(() => {
    if (rows.length === 0) {
      return { avgStamina: 0, avgMorale: 0, unavailable: 0 };
    }
    const avgStamina = Math.round(
      rows.reduce((s, r) => s + r.p.stamina, 0) / rows.length
    );
    const avgMorale = Math.round(
      rows.reduce((s, r) => s + (r.p.morale ?? 68), 0) / rows.length
    );
    const unavailable = rows.filter(
      (r) =>
        getPlayerInjuredRemaining(r.p) > 0 ||
        getEffectiveSuspendedRemaining(r.p) > 0
    ).length;
    return { avgStamina, avgMorale, unavailable };
  }, [rows]);

  const handleRowSwapClick = (
    list: 'startingXI' | 'bench',
    index: number,
    playerId: string
  ) => {
    if (!swapSource) {
      setSwapSource({ list, index, playerId });
      return;
    }
    if (swapSource.list === list && swapSource.index === index) {
      setSwapSource(null);
      return;
    }
    onSwapPlayers(
      { list: swapSource.list, index: swapSource.index },
      { list, index }
    );
    setSwapSource(null);
  };

  return (
    <div className="space-y-5 pb-20 sm:pb-0">
      {/* Header & Summary */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-100">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>Skuad &amp; Rotasi ({rows.length} Pemain)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pemain cadangan yang tidak bermain pulih +20 s.d. +25% stamina · Ketuk ↔ untuk rotasi antar pemain
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300">
              Rata-rata Stamina:{' '}
              <strong
                className={
                  summary.avgStamina >= 75
                    ? 'text-emerald-300'
                    : summary.avgStamina >= 60
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }
              >
                {summary.avgStamina}%
              </strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300">
              Moral:{' '}
              <strong className="text-sky-300">{summary.avgMorale}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSwapSource(null);
                onAutoArrangeBestXI();
              }}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Susun XI Terbaik Otomatis</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: `Semua (${rows.length})` },
                {
                  id: 'GK',
                  label: `GK (${rows.filter((r) => getPositionLine(r.p.primaryPos) === 'GK').length})`,
                },
                {
                  id: 'DEF',
                  label: `DEF (${rows.filter((r) => getPositionLine(r.p.primaryPos) === 'DEF').length})`,
                },
                {
                  id: 'MID',
                  label: `MID (${rows.filter((r) => getPositionLine(r.p.primaryPos) === 'MID').length})`,
                },
                {
                  id: 'ATT',
                  label: `ATT (${rows.filter((r) => getPositionLine(r.p.primaryPos) === 'ATT').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[48px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {swapSource && players[swapSource.playerId] && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs text-amber-200">
              <span>
                Tukar: <strong>{players[swapSource.playerId].name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSwapSource(null)}
                className="rounded p-0.5 hover:bg-amber-400/20"
                aria-label="Batalkan tukar"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full Roster Rotation Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                <th className="px-3 py-2.5">Peran</th>
                <th className="sticky left-0 z-10 bg-slate-950 px-2 py-2.5">Pemain</th>
                <th className="px-2 py-2.5 text-center">Posisi</th>
                <th className="px-2 py-2.5 text-right">OVR</th>
                <th className="w-36 px-2 py-2.5">Stamina</th>
                <th className="px-2 py-2.5 text-right">Moral</th>
                <th className="px-2 py-2.5 text-center">Form</th>
                <th className="px-2 py-2.5 text-center">Krt (K/M)</th>
                <th className="px-2 py-2.5">Status</th>
                <th className="px-2 py-2.5 text-center">Pemimpin</th>
                <th className="px-3 py-2.5 text-right">Rotasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredRows.map(({ p, list, index, assignedPos }) => {
                const isCap = gamerClub.captainId === p.id;
                const isVice = gamerClub.viceCaptainId === p.id;
                const isSwapping =
                  swapSource?.list === list && swapSource.index === index;
                const staminaBarCls =
                  p.stamina >= 70
                    ? 'bg-emerald-400'
                    : p.stamina >= 45
                      ? 'bg-amber-400'
                      : 'bg-rose-500';
                const staminaTextCls =
                  p.stamina >= 70
                    ? 'text-emerald-300'
                    : p.stamina >= 45
                      ? 'text-amber-300'
                      : 'text-rose-300';
                const morale = p.morale ?? 68;
                const moraleCls =
                  morale >= 78
                    ? 'text-emerald-300'
                    : morale >= 58
                      ? 'text-slate-200'
                      : 'text-rose-300';
                const ovrDelta = p.seasonOvrDelta ?? 0;

                return (
                  <tr
                    key={`rot-${p.id}-${list}-${index}`}
                    className={`transition-colors ${
                      isSwapping
                        ? 'bg-amber-500/15'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          list === 'startingXI'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {list === 'startingXI' ? `XI · ${assignedPos}` : 'Cad'}
                      </span>
                    </td>
                    <td
                      className={`sticky left-0 z-10 px-2 py-2.5 ${
                        isSwapping ? 'bg-amber-950' : 'bg-slate-900/95'
                      }`}
                    >
                      <div className="min-w-[140px]">
                        <div className="truncate font-semibold text-slate-100">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.age} thn · {p.nationality}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${getPositionGroupColor(
                            p.primaryPos
                          )}`}
                        >
                          {p.primaryPos}
                        </span>
                        {p.secondaryPos && (
                          <span className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 font-mono text-[10px] text-slate-400">
                            {p.secondaryPos}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      <span className="font-bold text-amber-300">
                        {p.baseOvr}
                      </span>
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
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${staminaBarCls}`}
                            style={{ width: `${Math.max(4, p.stamina)}%` }}
                          />
                        </div>
                        <span
                          className={`w-9 text-right font-mono font-bold tabular-nums ${staminaTextCls}`}
                        >
                          {p.stamina}%
                        </span>
                      </div>
                    </td>
                    <td
                      className={`px-2 py-2.5 text-right font-mono font-bold tabular-nums ${moraleCls}`}
                    >
                      {morale}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono">
                      {p.form >= 1.5 ? (
                        <span className="font-bold text-emerald-400">
                          ▲ +{p.form.toFixed(1)}
                        </span>
                      ) : p.form <= -1.5 ? (
                        <span className="font-bold text-rose-400">
                          ▼ {p.form.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {p.form >= 0 ? `+${p.form.toFixed(1)}` : p.form.toFixed(1)}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono tabular-nums">
                      <span className="text-amber-300">
                        {p.seasonYellowCards ?? p.yellowCards ?? 0}
                      </span>
                      <span className="text-slate-600">/</span>
                      <span className="text-rose-400">
                        {p.seasonRedCards ?? 0}
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      {(() => {
                        const injRem = getPlayerInjuredRemaining(p);
                        const suspRem = getEffectiveSuspendedRemaining(p);
                        const isRhythmRecovering =
                          injRem === 0 &&
                          suspRem === 0 &&
                          (p.rhythmRecoveryMatchesRemaining ?? 0) > 0;
                        const injShort = getShortInjuryLabel(
                          p.activeInjuryDiagnosis,
                          p.activeInjuryCause
                        );

                        if (injRem === 0 && suspRem === 0) {
                          return (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[11px] font-semibold text-emerald-300">
                                Siap Main
                              </span>
                              {isRhythmRecovering && (
                                <span
                                  title={`Baru pulih dari cedera berat (${p.rhythmRecoveryMatchesRemaining} laga adaptasi tersisa)`}
                                  className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200"
                                >
                                  ⚡ Pemulihan Ritme
                                </span>
                              )}
                            </div>
                          );
                        }
                        return (
                          <div className="flex flex-wrap gap-1">
                            {suspRem > 0 && (
                              <span
                                title={
                                  p.activeSuspensionReason ??
                                  `Skorsing ${suspRem} Laga`
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-200"
                              >
                                🟥 Skorsing • {suspRem} Laga
                              </span>
                            )}
                            {injRem > 0 && (
                              <span
                                title={`${p.activeInjuryDiagnosis ?? 'Cedera Laga'} (${getInjuryCauseCategoryLabel(p.activeInjuryCause)})`}
                                className="inline-flex items-center gap-1 rounded-full border border-orange-500/45 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-200"
                              >
                                🏥 {injShort} • {injRem} Laga
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSetCaptain(p.id)}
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
                          onClick={() => onSetViceCaptain(p.id)}
                          title="Jadikan Wakil Kapten"
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold transition-colors ${
                            isVice
                              ? 'bg-sky-400 text-slate-950'
                              : 'border border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-400/60 hover:text-sky-300'
                          }`}
                        >
                          VC
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRowSwapClick(list, index, p.id)}
                        className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          isSwapping
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : swapSource
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        <span>
                          {isSwapping
                            ? 'Batal'
                            : swapSource
                              ? 'Tukar ke Sini'
                              : 'Tukar'}
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
