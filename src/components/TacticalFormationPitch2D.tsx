// src/components/TacticalFormationPitch2D.tsx

import React from 'react';
import type { Player, PositionCode } from '../engine/quantumEngine';
import {
  evaluatePitchSlotFit,
  getFormationPitchLayout,
} from '../engine/tacticalPitchAndReserveStats';
import {
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import type { TacticalPosition } from '../types/dynasty';

export interface PitchStarterEntry {
  player: Player;
  slotIndex: number;
  slotPos: PositionCode;
}

interface TacticalFormationPitch2DProps {
  formationName: string;
  starters?: PitchStarterEntry[];
  captainId?: string;
  suspendedIds?: Set<string>;
  compact?: boolean;
  onSelectStarter?: (entry: PitchStarterEntry) => void;
}

function getShortDisplayName(fullName: string): string {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return 'Pemain';
  const parts = cleaned.split(/\s+/);
  const last = parts[parts.length - 1] ?? cleaned;
  return last.length > 10 ? `${last.slice(0, 9)}.` : last;
}

function toTacticalPos(pos?: string): TacticalPosition {
  const valid: TacticalPosition[] = [
    'GK',
    'CB',
    'LB',
    'RB',
    'LWB',
    'RWB',
    'CDM',
    'CM',
    'CAM',
    'LW',
    'RW',
    'CF',
    'ST',
  ];
  const upper = (pos || 'CM').toUpperCase() as TacticalPosition;
  return valid.includes(upper) ? upper : 'CM';
}

export const TacticalFormationPitch2D: React.FC<TacticalFormationPitch2DProps> = ({
  formationName,
  starters = [],
  captainId,
  suspendedIds,
  compact = false,
  onSelectStarter,
}) => {
  const layout = getFormationPitchLayout(formationName);

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-emerald-700/60 bg-emerald-950 shadow-inner ${
          compact ? 'aspect-[4/3] max-h-[240px]' : 'aspect-[4/5] max-h-[430px]'
        }`}
      >
        {/* Lapangan 2D SVG Offline */}
        <svg
          viewBox="0 0 100 120"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="pitch-grass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f5132" />
              <stop offset="50%" stopColor="#146c43" />
              <stop offset="100%" stopColor="#0d472c" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="100" height="120" fill="url(#pitch-grass)" />

          {/* Garis rumput horizontal */}
          {[0, 20, 40, 60, 80, 100].map((yPos) => (
            <rect
              key={yPos}
              x="0"
              y={yPos}
              width="100"
              height="10"
              fill="rgba(255,255,255,0.035)"
            />
          ))}

          {/* Garis tepi lapangan */}
          <rect
            x="4"
            y="4"
            width="92"
            height="112"
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="0.7"
          />

          {/* Garis tengah & lingkaran tengah */}
          <line
            x1="4"
            y1="60"
            x2="96"
            y2="60"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="0.6"
          />
          <circle
            cx="50"
            cy="60"
            r="11"
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="0.6"
          />
          <circle cx="50" cy="60" r="1" fill="rgba(255,255,255,0.5)" />

          {/* Kotak penalti lawan (atas) */}
          <rect
            x="24"
            y="4"
            width="52"
            height="16"
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="0.6"
          />
          <rect
            x="37"
            y="4"
            width="26"
            height="6"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="0.6"
          />

          {/* Kotak penalti sendiri (bawah / GK) */}
          <rect
            x="24"
            y="100"
            width="52"
            height="16"
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="0.6"
          />
          <rect
            x="37"
            y="110"
            width="26"
            height="6"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="0.6"
          />
        </svg>

        {/* Badge Formasi di Pojok */}
        <div className="pointer-events-none absolute left-2.5 top-2 z-10 rounded-lg border border-white/20 bg-slate-950/75 px-2 py-0.5 font-mono text-[10px] font-extrabold text-emerald-300 backdrop-blur-sm">
          {formationName}
        </div>

        {/* 11 Node Pemain Berdasarkan Koordinat Formasi */}
        {layout.map((coord) => {
          const entry = starters[coord.slotIndex];
          const player = entry?.player;
          const slotRole = toTacticalPos(entry?.slotPos ?? coord.role);

          const fit = player
            ? evaluatePitchSlotFit(
                {
                  primaryPosition: toTacticalPos(player.primaryPos),
                  secondaryPositions: [
                    ...(player.secondaryPos
                      ? [toTacticalPos(player.secondaryPos)]
                      : []),
                    ...(player.secondaryPositions ?? []).map(toTacticalPos),
                  ],
                },
                slotRole
              )
            : 'PRIMARY';

          const isInjured = player
            ? getPlayerInjuredRemaining(player) > 0
            : false;
          const isSuspended = player
            ? getPlayerSuspendedRemaining(player) > 0 ||
              Boolean(suspendedIds?.has(player.id))
            : false;
          const isUnavailable = isInjured || isSuspended;
          const isCaptain = Boolean(player && captainId === player.id);
          const ovr = player ? player.overall ?? player.baseOvr : null;

          const circleClass = isUnavailable
            ? 'border-rose-400 bg-rose-900/95 text-rose-100 ring-2 ring-rose-500/60'
            : fit === 'PRIMARY'
              ? 'border-emerald-300 bg-slate-950/90 text-white'
              : fit === 'SECONDARY'
                ? 'border-amber-300 bg-amber-950/90 text-amber-100'
                : 'border-rose-400 bg-rose-950/90 text-rose-100';

          if (!player) {
            return (
              <div
                key={`slot-${coord.slotIndex}`}
                style={{
                  left: `${coord.xPercent}%`,
                  top: `${coord.yPercent}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-emerald-300/80 bg-slate-950/90 font-mono text-[9px] font-extrabold text-emerald-200 shadow-md">
                  {coord.role}
                </div>
              </div>
            );
          }

          const interactive = Boolean(onSelectStarter && entry);

          return (
            <button
              key={`${player.id}-${coord.slotIndex}`}
              type="button"
              disabled={!interactive}
              onClick={() => entry && onSelectStarter?.(entry)}
              style={{
                left: `${coord.xPercent}%`,
                top: `${coord.yPercent}%`,
              }}
              title={`${player.name} (${slotRole}) — OVR ${ovr}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 focus:outline-none ${
                interactive
                  ? 'cursor-pointer transition-transform active:scale-95 hover:scale-105'
                  : 'cursor-default'
              }`}
            >
              <div
                className={`relative flex ${
                  compact ? 'h-7 w-7 text-[9px]' : 'h-9 w-9 text-[10px]'
                } items-center justify-center rounded-full border-2 font-mono font-extrabold shadow-lg ${circleClass}`}
              >
                <span>{ovr}</span>
                {isCaptain && (
                  <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-[8px] font-black text-slate-950">
                    K
                  </span>
                )}
                {isUnavailable && (
                  <span className="absolute -left-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 text-[8px] font-black text-white">
                    !
                  </span>
                )}
              </div>

              <div className="max-w-[74px] truncate rounded bg-slate-950/85 px-1.5 py-0.5 text-center text-[9px] font-bold leading-none text-white shadow">
                <span className="mr-0.5 text-[8px] text-emerald-300">
                  {slotRole}
                </span>
                {getShortDisplayName(player.name)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legenda Kecocokan Posisi */}
      {starters.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 px-1 text-[10px] font-semibold text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-emerald-300 bg-emerald-500/40" />
            Posisi Utama
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-amber-300 bg-amber-500/40" />
            Alternatif
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-rose-400 bg-rose-500/40" />
            Kurang Cocok
          </span>
        </div>
      )}
    </div>
  );
};
