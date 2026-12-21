// src/components/HomeDashboardTab.tsx

import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Flame,
  Newspaper,
  Smile,
  Swords,
  Tent,
} from 'lucide-react';
import type { ClubAtmosphereState } from '../engine/narrativeAdapter';
import type { ClubState, WeeklyLeagueMediaDigest } from '../engine/seasonEngine';
import type { TraitEvolutionEvent } from '../engine/dynamicTraitsAndSalaryEngine';
import {
  TRAINING_CAMP_CATALOG,
  getCalendarWeekInfo,
  type SeasonCalendarState,
  type TrainingCampLocationId,
} from '../engine/footballCalendarEngine';
import { ClubBadge } from './ClubBadge';

interface HomeDashboardTabProps {
  currentWeek: number;
  season: number;
  isSeasonFinished: boolean;
  gamerClub: ClubState;
  nextMatch: {
    home: ClubState;
    away: ClubState;
    isRivalry: boolean;
    rivalryName?: string;
    stadiumName: string;
    effectiveAtmosphere: number;
  } | null;
  atmosphere: ClubAtmosphereState;
  latestDigest?: WeeklyLeagueMediaDigest | null;
  traitEvolutionEvents?: TraitEvolutionEvent[];
  calendarState?: SeasonCalendarState;
  onConfigureCamp?: (
    locationId: TrainingCampLocationId,
    durationWeeks: number
  ) => void;
  onAdvanceCalendarWeek?: () => void;
  onGoToMatchPrep: () => void;
  onEnterOffseason: () => void;
}

function getMeterColor(value: number): string {
  if (value >= 75) return 'bg-emerald-500';
  if (value >= 55) return 'bg-amber-400';
  return 'bg-rose-500';
}

export const HomeDashboardTab: React.FC<HomeDashboardTabProps> = ({
  currentWeek,
  season,
  isSeasonFinished,
  gamerClub,
  nextMatch,
  atmosphere,
  latestDigest,
  traitEvolutionEvents,
  calendarState,
  onConfigureCamp,
  onAdvanceCalendarWeek,
  onGoToMatchPrep,
  onEnterOffseason,
}) => {
  const [selectedCampId, setSelectedCampId] =
    useState<TrainingCampLocationId>('HIGH_ALTITUDE_MOUNTAIN');
  const [campDuration, setCampDuration] = useState<number>(2);
  const [isCampPickerOpen, setIsCampPickerOpen] = useState<boolean>(false);

  const calendarInfo = calendarState
    ? getCalendarWeekInfo(calendarState.currentWeekOfYear)
    : null;
  const maxCampWeeks = calendarState
    ? Math.max(1, Math.min(3, 34 - calendarState.currentWeekOfYear))
    : 3;

  const leadArticle = latestDigest?.newsArticles?.[0];

  const headline =
    leadArticle?.headline ||
    latestDigest?.editionTitle ||
    (isSeasonFinished
      ? `Musim ${season} telah berakhir. Saatnya evaluasi akhir musim dan susun skuad baru.`
      : calendarInfo && !calendarInfo.hasLeagueMatch
        ? `${calendarInfo.displayLabel} • ${calendarState?.seasonYear ?? ''} — ${calendarInfo.phaseTitle}`
        : currentWeek <= 1
          ? `Musim ${season} resmi dimulai! Siapkan susunan pemain terbaik ${gamerClub.name} untuk laga pembuka.`
          : `Pekan ${currentWeek - 1} tuntas. Cek hasil laga dan klasemen terbaru sebelum turun ke lapangan.`);

  const subText =
    leadArticle?.summary ||
    (isSeasonFinished
      ? 'Buka tahap pergantian musim untuk penghargaan liga, perpanjangan kontrak, dan bursa pemain.'
      : calendarState?.lastWeekSummaryNote ||
        'Semua keputusan taktik, rotasi, dan kontrak tersimpan otomatis di perangkat Anda.');

  return (
    <div className="space-y-4">
      {/* 0. Ringkasan Kalender 52 Pekan & Status Bursa */}
      {calendarInfo && calendarState && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-300" />
              <span className="font-display text-sm font-extrabold text-white">
                {calendarInfo.displayLabel} • {calendarState.seasonYear}
              </span>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                {calendarInfo.phaseTitle}
              </span>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                calendarInfo.isTransferWindowOpen
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/80 text-slate-400'
              }`}
            >
              {calendarInfo.transferWindowLabel ?? 'Bursa Transfer Tutup'}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {calendarInfo.activityHint}
          </p>

          {calendarState.activeCampPlan && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-200">
                <Tent className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>{calendarState.activeCampPlan.locationName}</strong>{' '}
                  (Minggu {calendarState.activeCampPlan.weeksCompleted}/
                  {calendarState.activeCampPlan.totalWeeks})
                </span>
              </div>
              <span className="font-mono text-[11px] font-bold text-emerald-300">
                +{Math.round(calendarState.activeCampTacticalBonus * 100)}%
                Taktik · -
                {Math.round(calendarState.activeCampInjuryReduction * 100)}%
                Risiko Cedera
              </span>
            </div>
          )}
        </section>
      )}

      {/* 0B. Pilihan Camp Pra-Musim (Opsional saat Juli Pekan 3 - Agustus Pekan 2) */}
      {calendarInfo?.canStartTrainingCamp &&
        calendarState &&
        !calendarState.activeCampPlan &&
        onConfigureCamp && (
          <section className="space-y-3 rounded-2xl border border-amber-500/40 bg-slate-900/95 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
                  <Tent className="h-3.5 w-3.5" />
                  <span>Camp Latihan (Opsional)</span>
                </div>
                <h2 className="mt-0.5 font-display text-sm font-extrabold text-white">
                  {calendarState.campDecisionMadeThisPreseason
                    ? 'Latihan Reguler di Markas Dipilih'
                    : 'Persiapan Skuad Pra-Musim (Juli Pekan 3 – Agustus Pekan 2)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCampPickerOpen((v) => !v)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-400/50 bg-amber-400/15 px-3.5 text-xs font-extrabold text-amber-200 transition-colors hover:bg-amber-400/25"
              >
                {isCampPickerOpen
                  ? 'Tutup Pilihan Camp'
                  : 'Pilih Lokasi & Durasi Camp'}
              </button>
            </div>

            {isCampPickerOpen && (
              <div className="space-y-3 border-t border-slate-800 pt-3">
                <div className="space-y-2">
                  {TRAINING_CAMP_CATALOG.map((camp) => {
                    const active = selectedCampId === camp.id;
                    const cashLabel =
                      camp.weeklyNetCashDelta === 0
                        ? 'Gratis'
                        : camp.weeklyNetCashDelta > 0
                          ? `+€${camp.weeklyNetCashDelta.toFixed(2)}M/mgg`
                          : `-€${Math.abs(camp.weeklyNetCashDelta).toFixed(2)}M/mgg`;
                    return (
                      <button
                        key={camp.id}
                        type="button"
                        onClick={() => setSelectedCampId(camp.id)}
                        className={`min-h-[44px] w-full rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold text-white">
                            {camp.name}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              camp.weeklyNetCashDelta > 0
                                ? 'text-emerald-300'
                                : camp.weeklyNetCashDelta < 0
                                  ? 'text-amber-300'
                                  : 'text-slate-300'
                            }`}
                          >
                            {cashLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                          {camp.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {selectedCampId !== 'NONE' && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-300">
                      Durasi Camp (1–{maxCampWeeks} minggu tersedia sebelum Laga 1):
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((wk) => {
                        const disabled = wk > maxCampWeeks;
                        const active =
                          Math.min(campDuration, maxCampWeeks) === wk;
                        return (
                          <button
                            key={wk}
                            type="button"
                            disabled={disabled}
                            onClick={() => setCampDuration(wk)}
                            className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition-colors ${
                              disabled
                                ? 'cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600'
                                : active
                                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                                  : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {wk} Minggu
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onConfigureCamp(
                      selectedCampId,
                      selectedCampId === 'NONE'
                        ? 0
                        : Math.min(campDuration, maxCampWeeks)
                    );
                    setIsCampPickerOpen(false);
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  {selectedCampId === 'NONE'
                    ? 'Konfirmasi Tidak Pakai Camp'
                    : `Terapkan Program Camp (${Math.min(campDuration, maxCampWeeks)} Minggu)`}
                </button>
              </div>
            )}
          </section>
        )}

      {/* 1. Kartu Pertandingan Berikutnya / Agenda Pekan Ini */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/35 p-4 shadow-lg sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-emerald-400">
            {isSeasonFinished
              ? `Akhir Musim ${season}`
              : calendarInfo && !calendarInfo.hasLeagueMatch
                ? `Agenda Pekan Ini · ${calendarInfo.displayLabel}`
                : `Pertandingan Berikutnya · Laga ${
                    calendarInfo?.leagueMatchdayNumber ?? currentWeek
                  }/38`}
          </span>
          {nextMatch?.isRivalry && !isSeasonFinished && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
              <Swords className="h-3 w-3" />
              <span>{nextMatch.rivalryName ?? 'Derbi'}</span>
            </span>
          )}
        </div>

        {isSeasonFinished ? (
          <div className="mt-4 space-y-4">
            <div className="text-center">
              <h2 className="font-display text-xl font-extrabold text-white">
                38 Pekan Musim Reguler Selesai
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Lanjutkan ke pergantian musim untuk menentukan kontrak, pemain
                muda baru, dan persiapan musim {season + 1}.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterOffseason}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <span>Mulai Pergantian Musim</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : calendarInfo && !calendarInfo.hasLeagueMatch && onAdvanceCalendarWeek ? (
          <div className="mt-4 space-y-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">
                Agenda Pekan Ini: {calendarInfo.phaseTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {calendarInfo.activityHint}
              </p>
            </div>
            <button
              type="button"
              onClick={onAdvanceCalendarWeek}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400"
            >
              <span>Lanjut ke Pekan Berikutnya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : nextMatch ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-3 items-center gap-2">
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
                <div className="font-mono text-lg font-extrabold text-slate-400">
                  VS
                </div>
                <div className="mt-1 text-[10px] font-semibold text-orange-300">
                  Atmosfer {nextMatch.effectiveAtmosphere}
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

            <div className="text-center text-xs text-slate-400">
              {nextMatch.stadiumName}
            </div>

            <button
              type="button"
              onClick={onGoToMatchPrep}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400"
            >
              <span>Persiapan Laga</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. 3 Indikator Suasana Klub */}
      <section className="grid grid-cols-3 gap-2.5">
        {[
          {
            label: 'Moral Skuad',
            value: Math.round(atmosphere.squadMorale),
            icon: Smile,
            tone: 'text-emerald-300',
          },
          {
            label: 'Kepercayaan Direksi',
            value: Math.round(atmosphere.boardConfidence),
            icon: Building2,
            tone: 'text-sky-300',
          },
          {
            label: 'Dukungan Suporter',
            value: Math.round(atmosphere.supporterMood),
            icon: Flame,
            tone: 'text-orange-300',
          },
        ].map((item) => {
          const Icon = item.icon;
          const clamped = Math.max(0, Math.min(100, item.value));
          return (
            <div
              key={item.label}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/95 p-3"
            >
              <div className="flex items-center gap-1.5">
                <Icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} />
                <span className="truncate text-[10px] font-bold text-slate-300 sm:text-xs">
                  {item.label}
                </span>
              </div>
              <div className={`mt-2 font-mono text-xl font-extrabold tabular-nums ${item.tone}`}>
                {clamped}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${getMeterColor(clamped)}`}
                  style={{ width: `${clamped}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. 1 Kartu Kabar Liga Terbaru */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4">
        <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-amber-300">
          <Newspaper className="h-3.5 w-3.5" />
          <span>Kabar Liga Terbaru</span>
        </div>
        <h3 className="font-display text-sm font-extrabold leading-snug text-white">
          {headline}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {subText}
        </p>

        {traitEvolutionEvents && traitEvolutionEvents.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Perkembangan Karakter Klub
            </div>
            {traitEvolutionEvents.slice(0, 4).map((ev, idx) => {
              const isGained = ev.changeType === 'GAINED';
              const roleLabel =
                ev.entityKind === 'PRESIDENT'
                  ? 'Presiden'
                  : ev.entityKind === 'COACH'
                    ? 'Pelatih'
                    : 'Pemain';
              return (
                <div
                  key={`${ev.entityName}-${ev.trait.id}-${idx}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${
                        isGained
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {isGained ? 'Trait Baru Muncul' : 'Trait Hilang'}
                    </span>
                    <span className="font-bold text-white">
                      {roleLabel} {ev.entityName}
                    </span>
                    <span className="font-semibold text-amber-300">
                      — {ev.trait.name}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {ev.reasonText}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
