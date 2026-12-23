// src/components/StartingXISwapModal.tsx

import React, { useMemo } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import type { Player, PositionCode } from '../engine/quantumEngine';
import {
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import { getPositionLine } from '../utils/clubVisuals';

interface StartingXISwapModalProps {
  starter: Player | null;
  starterSlotIndex: number;
  slotPosition: PositionCode;
  candidates: Array<{
    player: Player;
    sourceZone: 'BENCH' | 'RESERVE';
  }>;
  suspendedIds: Set<string>;
  onSelectReplacement: (replacementId: string, sourceZone: 'BENCH' | 'RESERVE') => void;
  onClose: () => void;
}

type MatchTier = 'PRIMARY' | 'SECONDARY' | 'SAME_LINE' | 'OTHER';

function evaluateFitTier(
  candidate: Player,
  targetPos: PositionCode
): { tier: MatchTier; rank: number; label: string; badgeCls: string } {
  if (candidate.primaryPos === targetPos) {
    return {
      tier: 'PRIMARY',
      rank: 0,
      label: 'Posisi Utama',
      badgeCls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
    };
  }
  const sec = candidate.secondaryPositions ?? [];
  if (candidate.secondaryPos === targetPos || sec.includes(targetPos)) {
    return {
      tier: 'SECONDARY',
      rank: 1,
      label: 'Posisi Alternatif',
      badgeCls: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
    };
  }
  if (getPositionLine(candidate.primaryPos) === getPositionLine(targetPos)) {
    return {
      tier: 'SAME_LINE',
      rank: 2,
      label: 'Satu Lini',
      badgeCls: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    };
  }
  return {
    tier: 'OTHER',
    rank: 3,
    label: 'Lintas Lini',
    badgeCls: 'border-slate-700 bg-slate-800 text-slate-400',
  };
}

export const StartingXISwapModal: React.FC<StartingXISwapModalProps> = ({
  starter,
  starterSlotIndex,
  slotPosition,
  candidates,
  suspendedIds,
  onSelectReplacement,
  onClose,
}) => {
  const rankedCandidates = useMemo(() => {
    if (!starter) return [];
    const targetPos = slotPosition || starter.primaryPos;
    return candidates
      .filter((c) => {
        if (c.player.id === starter.id) return false;
        const inj = getPlayerInjuredRemaining(c.player) > 0;
        const susp =
          getPlayerSuspendedRemaining(c.player) > 0 ||
          suspendedIds.has(c.player.id);
        return !inj && !susp;
      })
      .map((c) => ({
        ...c,
        fit: evaluateFitTier(c.player, targetPos),
        ovr: c.player.overall ?? c.player.baseOvr,
        stamina: Math.round(c.player.stamina ?? 0),
      }))
      .sort((a, b) => {
        if (a.fit.rank !== b.fit.rank) return a.fit.rank - b.fit.rank;
        return b.ovr - a.ovr || b.stamina - a.stamina;
      });
  }, [starter, slotPosition, candidates, suspendedIds]);

  if (!starter) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-swap-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-3xl border border-slate-700 bg-slate-900 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Ganti Pemain Inti #{starterSlotIndex + 1}</span>
            </div>
            <h2
              id="quick-swap-title"
              className="mt-0.5 truncate font-display text-base font-extrabold text-white"
            >
              {starter.name} ({slotPosition})
            </h2>
            <p className="text-[11px] text-slate-400">
              Ketuk pengganti yang sesuai posisi untuk langsung ditukar dalam 1 ketukan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar pengganti"
            className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-0.5">
          {rankedCandidates.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-center text-xs text-slate-400">
              Tidak ada pemain pengganti yang bugar dan siap dimainkan saat ini.
            </div>
          ) : (
            rankedCandidates.map(({ player, sourceZone, fit, ovr, stamina }) => (
              <button
                key={player.id}
                type="button"
                onClick={() => onSelectReplacement(player.id, sourceZone)}
                className="flex min-h-[56px] w-full items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-left transition-colors hover:border-emerald-400/60 hover:bg-slate-800/80"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono text-[11px] font-extrabold text-white">
                    {player.primaryPos}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-white">
                      {player.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-bold ${fit.badgeCls}`}
                      >
                        {fit.label}
                      </span>
                      <span className="text-slate-400">
                        {sourceZone === 'BENCH' ? 'Cadangan Laga' : 'Skuad Utama'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                  <div className="text-right">
                    <div className="text-[9px] text-slate-500">OVR</div>
                    <div className="text-sm font-extrabold text-amber-300">
                      {ovr}
                    </div>
                  </div>
                  <div className="w-10 text-right">
                    <div className="text-[9px] text-slate-500">Bugar</div>
                    <div
                      className={`text-sm font-extrabold ${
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
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
