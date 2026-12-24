// src/components/MatchPrepTab.tsx

import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { ClubState } from '../engine/seasonEngine';
import type { CalendarWeekDescriptor } from '../engine/footballCalendarEngine';
import { ClubBadge } from './ClubBadge';

interface MatchPrepTabProps {
  currentWeek: number;
  season: number;
  isSeasonFinished: boolean;
  isLiveBroadcastActive: boolean;
  isReadyToKickoff: boolean;
  blockReason?: string | null;
  lowStaminaCount: number;
  nextMatch: {
    home: ClubState;
    away: ClubState;
    isRivalry: boolean;
    rivalryName?: string;
    dynamicRivalryTierLabel?: string;
    stadiumName: string;
    effectiveAtmosphere: number;
    isFriendly?: boolean;
  } | null;
  calendarInfo?: CalendarWeekDescriptor | null;
  onAdvanceCalendarWeek?: () => void;
  onStartMatch: () => void;
  onAutoRepairLineup: () => void;
  onOpenLineup: () => void;
  onOpenTactics: () => void;
  onEnterOffseason: () => void;
}

export const MatchPrepTab: React.FC<MatchPrepTabProps> = ({
  currentWeek,
  season,
  isSeasonFinished,
  isLiveBroadcastActive,
  isReadyToKickoff,
  blockReason,
  lowStaminaCount,
  nextMatch,
  calendarInfo,
  onAdvanceCalendarWeek,
  onStartMatch,
  onAutoRepairLineup,
  onOpenLineup,
  onOpenTactics,
  onEnterOffseason,
}) => {
  if (isSeasonFinished) {
    return (
      <section className="rounded-3xl border border-amber-500/40 bg-slate-900/95 p-5 text-center">
        <h2 className="font-display text-lg font-extrabold text-amber-300">
          Musim {season} Telah Selesai
        </h2>
        <p className="mt-1.5 text-xs text-slate-300">
          Seluruh 38 pekan sudah dimainkan. Lanjutkan ke tahap pergantian musim
          untuk mempersiapkan skuad musim berikutnya.
        </p>
        <button
          type="button"
          onClick={onEnterOffseason}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
        >
          <span>Mulai Pergantian Musim</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    );
  }

  const isFriendlyMatch = currentWeek === 0 || Boolean(nextMatch?.isFriendly);

  if (!isSeasonFinished && !isFriendlyMatch && calendarInfo && !calendarInfo.hasLeagueMatch) {
    return (
      <div className="space-y-4">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/95 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-amber-300">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {calendarInfo.displayLabel} · {calendarInfo.phaseTitle}
              </span>
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                calendarInfo.isTransferWindowOpen
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {calendarInfo.transferWindowLabel ?? 'Bursa Tutup'}
            </span>
          </div>

          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              Agenda Pekan Ini: {calendarInfo.phaseTitle}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {calendarInfo.activityHint}
            </p>
          </div>

          {onAdvanceCalendarWeek && (
            <button
              type="button"
              onClick={onAdvanceCalendarWeek}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <span>Lanjut ke Pekan Berikutnya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLineup}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-bold text-slate-100 hover:bg-slate-700"
            >
              Atur Susunan Laga
            </button>
            <button
              type="button"
              onClick={onOpenTactics}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-bold text-slate-100 hover:bg-slate-700"
            >
              Ubah Taktik
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-emerald-400">
            {isFriendlyMatch ? 'Pra-Musim · Uji Coba' : `Pekan ${currentWeek} / 38`}
          </span>
          {(nextMatch?.dynamicRivalryTierLabel || nextMatch?.isRivalry) && (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {nextMatch?.dynamicRivalryTierLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-200">
                  <Flame className="h-3 w-3" />
                  <span>{nextMatch.dynamicRivalryTierLabel}</span>
                </span>
              )}
              {nextMatch?.isRivalry && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  <Swords className="h-3 w-3" />
                  <span>{nextMatch.rivalryName ?? 'Derbi'}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {nextMatch && (
          <div className="mt-4 grid grid-cols-3 items-center gap-2">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <ClubBadge
                clubId={nextMatch.home.id}
                shortName={nextMatch.home.shortName}
                size="lg"
              />
              <span className="line-clamp-2 font-display text-xs font-extrabold text-white sm:text-sm">
                {nextMatch.home.name}
              </span>
            </div>

            <div className="text-center">
              <div className="font-mono text-xl font-extrabold text-slate-400">
                VS
              </div>
              <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300">
                <Flame className="h-3 w-3" />
                <span>Atmosfer {nextMatch.effectiveAtmosphere}</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1.5 text-center">
              <ClubBadge
                clubId={nextMatch.away.id}
                shortName={nextMatch.away.shortName}
                size="lg"
              />
              <span className="line-clamp-2 font-display text-xs font-extrabold text-white sm:text-sm">
                {nextMatch.away.name}
              </span>
            </div>
          </div>
        )}

        {nextMatch && (
          <div className="mt-3 text-center text-xs text-slate-400">
            Stadion: {nextMatch.stadiumName}
          </div>
        )}

        {/* Readiness status */}
        <div
          className={`mt-4 flex items-start gap-2.5 rounded-2xl border p-3 text-xs ${
            isReadyToKickoff
              ? lowStaminaCount > 0
                ? 'border-amber-500/40 bg-amber-950/25 text-amber-200'
                : 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/30 text-rose-200'
          }`}
        >
          {isReadyToKickoff ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div className="space-y-1">
            <div className="font-bold">
              {!isReadyToKickoff
                ? 'Susunan pemain belum siap bertanding'
                : lowStaminaCount > 0
                  ? `${lowStaminaCount} pemain inti sedang kelelahan`
                  : 'Skuad siap turun ke lapangan'}
            </div>
            {!isReadyToKickoff && blockReason && (
              <p className="text-rose-200/90">{blockReason}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2.5">
          {!isReadyToKickoff && (
            <button
              type="button"
              onClick={onAutoRepairLineup}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
            >
              <Sparkles className="h-4 w-4" />
              <span>Susun Otomatis Pemain Siap</span>
            </button>
          )}

          <button
            type="button"
            disabled={!isReadyToKickoff || isLiveBroadcastActive}
            onClick={onStartMatch}
            className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-extrabold transition-colors ${
              !isReadyToKickoff || isLiveBroadcastActive
                ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950/50 hover:bg-emerald-400'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {isLiveBroadcastActive
                ? 'Pertandingan Sedang Berlangsung'
                : 'Mulai Pertandingan'}
            </span>
            {!isLiveBroadcastActive && (
              <span
                className={`ml-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  !isReadyToKickoff
                    ? 'bg-rose-500/20 text-rose-300'
                    : lowStaminaCount > 0
                      ? 'bg-amber-950/50 text-amber-200'
                      : 'bg-emerald-950/30 text-emerald-950'
                }`}
              >
                {!isReadyToKickoff
                  ? 'Belum Siap'
                  : lowStaminaCount > 0
                    ? `${lowStaminaCount} Lelah`
                    : 'Siap'}
              </span>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLineup}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-bold text-slate-100 hover:bg-slate-700"
            >
              Atur Susunan Laga
            </button>
            <button
              type="button"
              onClick={onOpenTactics}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-bold text-slate-100 hover:bg-slate-700"
            >
              Ubah Taktik
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
