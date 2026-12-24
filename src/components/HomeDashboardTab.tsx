// src/components/HomeDashboardTab.tsx

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  Info,
  MessageSquareWarning,
  Newspaper,
  Smile,
  Swords,
  Tent,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { evaluateFinancialSoftLockStatus } from '../engine/balancingAndAntiExploitEngine';
import type { ClubAtmosphereState } from '../engine/narrativeAdapter';
import type { ClubState, WeeklyLeagueMediaDigest } from '../engine/seasonEngine';
import type {
  DynamicTrait,
  TraitEvolutionEvent,
} from '../engine/dynamicTraitsAndSalaryEngine';
import {
  deriveSupporterTraitsForClub,
  inferMasterTraitPolarity,
} from '../data/masterTraits100Catalog';
import {
  TRAINING_CAMP_CATALOG,
  getCalendarWeekInfo,
  type SeasonCalendarState,
  type TrainingCampLocationId,
} from '../engine/footballCalendarEngine';
import { CONDITIONAL_EVENT_CATEGORY_LABEL } from '../data/conditionalEvents100Engine';
import {
  NEWS_TOPIC_CATEGORY_LABEL,
  type PublishedMediaNewsItem,
} from '../data/mediaNews100Catalog';
import type { WeeklyConditionalEventState } from '../types/game';
import { ClubBadge } from './ClubBadge';
import type { PreMatchReadinessSummary } from '../engine/awardsAndReadinessEngine';
import { TraitBadgeList } from './TraitBadgeList';
import { QuantumPitchPressFeed } from './FootballBriefingPanels';
import type { QuantumPitchPressArticle } from '../engine/footballBriefingEngine';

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
    dynamicRivalryTierLabel?: string;
    stadiumName: string;
    effectiveAtmosphere: number;
    isFriendly?: boolean;
  } | null;
  atmosphere: ClubAtmosphereState;
  latestDigest?: WeeklyLeagueMediaDigest | null;
  publishedMediaNews?: PublishedMediaNewsItem[];
  traitEvolutionEvents?: TraitEvolutionEvent[];
  calendarState?: SeasonCalendarState;
  conditionalEventState?: WeeklyConditionalEventState;
  avgStamina?: number;
  treasuryCash?: number;
  rosterQuotaLabel?: string;
  activeHighlightId?: string | null;
  onConfigureCamp?: (
    locationId: TrainingCampLocationId,
    durationWeeks: number
  ) => void;
  onAdvanceCalendarWeek?: () => void;
  onResolveConditionalChoice?: (optionId: 'A' | 'B' | 'C') => void;
  onDismissConditionalOutcome?: () => void;
  onGoToMatchPrep: () => void;
  onEnterOffseason: () => void;
  onOpenBeginnerGuide?: () => void;
  onStartInteractiveTutorial?: () => void;
  readinessSummary?: PreMatchReadinessSummary;
  onAutoFixXI?: () => void;
  pressArticles?: QuantumPitchPressArticle[];
}

type HomeSubTab = 'AGENDA' | 'ATMOSPHERE' | 'MEDIA';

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
  publishedMediaNews = [],
  traitEvolutionEvents,
  calendarState,
  conditionalEventState,
  avgStamina,
  treasuryCash,
  rosterQuotaLabel,
  activeHighlightId = null,
  onConfigureCamp,
  onAdvanceCalendarWeek,
  onResolveConditionalChoice,
  onDismissConditionalOutcome,
  onGoToMatchPrep,
  onEnterOffseason,
  onOpenBeginnerGuide,
  onStartInteractiveTutorial,
  readinessSummary,
  onAutoFixXI,
  pressArticles = [],
}) => {
  const [homeSubTab, setHomeSubTab] = useState<HomeSubTab>('AGENDA');
  const [selectedCampId, setSelectedCampId] =
    useState<TrainingCampLocationId>('HIGH_ALTITUDE_MOUNTAIN');
  const [campDuration, setCampDuration] = useState<number>(2);
  const [isCampPickerOpen, setIsCampPickerOpen] = useState<boolean>(false);
  const [showAllMediaNews, setShowAllMediaNews] = useState<boolean>(false);

  useEffect(() => {
    if (activeHighlightId === 'home-primary-action-card') {
      setHomeSubTab('AGENDA');
    }
  }, [activeHighlightId]);

  const calendarInfo = calendarState
    ? getCalendarWeekInfo(calendarState.currentWeekOfYear)
    : null;
  const maxCampWeeks = calendarState
    ? Math.max(1, Math.min(3, 34 - calendarState.currentWeekOfYear))
    : 3;

  const publishedNewsIds = new Set(publishedMediaNews.map((a) => a.id));
  const mediaArticles = (latestDigest?.newsArticles ?? []).filter(
    (a) => !publishedNewsIds.has(a.id)
  );
  const isFriendlyMatch = currentWeek === 0 || Boolean(nextMatch?.isFriendly);
  const fallbackHeadline = isSeasonFinished
    ? `Musim ${season} telah berakhir. Saatnya evaluasi akhir musim dan susun skuad baru.`
    : isFriendlyMatch
      ? `Laga Uji Coba Pra-Musim! Uji formasi dan tingkatkan match sharpness ${gamerClub.name} sebelum Pekan 1 Liga.`
      : calendarInfo && !calendarInfo.hasLeagueMatch
        ? `${calendarInfo.displayLabel} • ${calendarState?.seasonYear ?? ''} — ${calendarInfo.phaseTitle}`
        : currentWeek <= 1
          ? `Musim ${season} resmi dimulai! Siapkan susunan pemain terbaik ${gamerClub.name} untuk laga pembuka.`
          : `Pekan ${currentWeek - 1} tuntas. Pantau hasil laga, klasemen, dan kabar terbaru.`;

  return (
    <div className="space-y-3">
      {/* Sub-Tab Bar (3 Tingkat Beranda) */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5">
        {(
          [
            { id: 'AGENDA', label: 'Agenda Pekan' },
            { id: 'ATMOSPHERE', label: 'Suasana Klub' },
            { id: 'MEDIA', label: 'Kabar Media' },
          ] as const
        ).map((tab) => {
          const active = homeSubTab === tab.id;
          const hasPendingChoice =
            tab.id === 'AGENDA' &&
            Boolean(conditionalEventState?.activeChoiceEvent);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHomeSubTab(tab.id)}
              className={`relative min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                active
                  ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                  : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
              }`}
            >
              <span>{tab.label}</span>
              {hasPendingChoice && (
                <span
                  aria-label="Keputusan menunggu"
                  className="ml-1 inline-block h-2 w-2 rounded-full bg-amber-300 align-middle"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: AGENDA PEKAN */}
      {homeSubTab === 'AGENDA' && (
        <div className="space-y-3">
          {typeof treasuryCash === 'number' &&
            evaluateFinancialSoftLockStatus(treasuryCash).isTransferEmbargoActive && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-500/50 bg-rose-950/55 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  {evaluateFinancialSoftLockStatus(treasuryCash).embargoReason}
                </span>
              </div>
            )}
          {calendarInfo && calendarState && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-300" />
                  <span className="font-display text-xs font-extrabold text-white sm:text-sm">
                    {calendarInfo.displayLabel} • {calendarState.seasonYear}
                  </span>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                    calendarInfo.isTransferWindowOpen
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/80 text-slate-400'
                  }`}
                >
                  {calendarInfo.transferWindowLabel ?? 'Bursa Tutup'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {calendarInfo.phaseTitle} — {calendarInfo.activityHint}
              </p>

              {calendarState.activeCampPlan && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3 py-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-200">
                    <Tent className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>
                      <strong>{calendarState.activeCampPlan.locationName}</strong>{' '}
                      (Mgg {calendarState.activeCampPlan.weeksCompleted}/
                      {calendarState.activeCampPlan.totalWeeks})
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-300">
                    +{Math.round(calendarState.activeCampTacticalBonus * 100)}%
                    Taktik
                  </span>
                </div>
              )}
            </section>
          )}

          {calendarInfo?.canStartTrainingCamp &&
            calendarState &&
            !calendarState.activeCampPlan &&
            onConfigureCamp && (
              <section className="space-y-2.5 rounded-2xl border border-amber-500/40 bg-slate-900/95 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                      <Tent className="h-3.5 w-3.5" />
                      <span>Camp Pra-Musim (Opsional)</span>
                    </div>
                    <h2 className="mt-0.5 text-xs font-extrabold text-white">
                      {calendarState.campDecisionMadeThisPreseason
                        ? 'Latihan Reguler di Markas Dipilih'
                        : 'Program Persiapan Skuad'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCampPickerOpen((v) => !v)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-amber-400/50 bg-amber-400/15 px-3 text-[11px] font-extrabold text-amber-200 hover:bg-amber-400/25"
                  >
                    {isCampPickerOpen ? 'Tutup' : 'Pilih Camp'}
                  </button>
                </div>

                {isCampPickerOpen && (
                  <div className="space-y-2.5 border-t border-slate-800 pt-2.5">
                    <div className="space-y-1.5">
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
                            className={`min-h-[48px] w-full rounded-xl border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-emerald-400 bg-emerald-500/15'
                                : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-extrabold text-white">
                                {camp.name}
                              </span>
                              <span className="font-mono text-[10px] font-bold text-amber-300">
                                {cashLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">
                              {camp.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCampId !== 'NONE' && (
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
                              className={`min-h-[48px] rounded-xl border text-xs font-extrabold ${
                                disabled
                                  ? 'cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600'
                                  : active
                                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                                    : 'border-slate-700 bg-slate-950 text-slate-200'
                              }`}
                            >
                              {wk} Mgg
                            </button>
                          );
                        })}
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
                      className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      {selectedCampId === 'NONE'
                        ? 'Konfirmasi Tanpa Camp'
                        : `Terapkan (${Math.min(campDuration, maxCampWeeks)} Minggu)`}
                    </button>
                  </div>
                )}
              </section>
            )}

          <section
            id="home-primary-action-card"
            className={`rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/35 p-4 shadow-lg transition-all ${
              activeHighlightId === 'home-primary-action-card'
                ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-emerald-400">
                {isSeasonFinished
                  ? `Akhir Musim ${season}`
                  : isFriendlyMatch
                    ? 'Pra-Musim · Uji Coba'
                    : calendarInfo && !calendarInfo.hasLeagueMatch
                      ? calendarInfo.displayLabel
                      : `Laga ${calendarInfo?.leagueMatchdayNumber ?? currentWeek}/38`}
              </span>
              {!isSeasonFinished &&
                (nextMatch?.dynamicRivalryTierLabel || nextMatch?.isRivalry) && (
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {nextMatch?.dynamicRivalryTierLabel && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-200">
                        <Flame className="h-3 w-3" />
                        <span>{nextMatch.dynamicRivalryTierLabel}</span>
                      </span>
                    )}
                    {nextMatch?.isRivalry && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                        <Swords className="h-3 w-3" />
                        <span>{nextMatch.rivalryName ?? 'Derbi'}</span>
                      </span>
                    )}
                  </div>
                )}
            </div>

            {isSeasonFinished ? (
              <div className="mt-3 space-y-3">
                <h2 className="text-center font-display text-lg font-extrabold text-white">
                  38 Pekan Musim Reguler Selesai
                </h2>
                <button
                  type="button"
                  onClick={onEnterOffseason}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <span>Mulai Pergantian Musim</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : !isFriendlyMatch && calendarInfo && !calendarInfo.hasLeagueMatch && onAdvanceCalendarWeek ? (
              <div className="mt-3 space-y-3">
                <h2 className="font-display text-base font-extrabold text-white">
                  {calendarInfo.phaseTitle}
                </h2>
                <button
                  type="button"
                  onClick={onAdvanceCalendarWeek}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <span>Lanjut ke Pekan Berikutnya</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : nextMatch ? (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-3 items-center gap-2">
                  <div className="flex flex-col items-center gap-1 text-center">
                    <ClubBadge
                      clubId={nextMatch.home.id}
                      shortName={nextMatch.home.shortName}
                      size="lg"
                    />
                    <span className="line-clamp-2 font-display text-xs font-extrabold text-white">
                      {nextMatch.home.name}
                    </span>
                  </div>
                  <div className="text-center">
                    <div className="font-mono text-lg font-extrabold text-slate-400">
                      VS
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold text-orange-300">
                      Atmosfer {nextMatch.effectiveAtmosphere}
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1 text-center">
                    <ClubBadge
                      clubId={nextMatch.away.id}
                      shortName={nextMatch.away.shortName}
                      size="lg"
                    />
                    <span className="line-clamp-2 font-display text-xs font-extrabold text-white">
                      {nextMatch.away.name}
                    </span>
                  </div>
                </div>

                <div className="text-center text-[11px] text-slate-400">
                  {nextMatch.stadiumName}
                </div>

                {readinessSummary && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {readinessSummary.badges.map((b, i) => (
                        <span
                          key={i}
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            b.tone === 'rose'
                              ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                              : b.tone === 'amber'
                                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                                : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                          }`}
                        >
                          {b.text}
                        </span>
                      ))}
                    </div>
                    {readinessSummary.status !== 'READY' && onAutoFixXI && (
                      <button
                        type="button"
                        onClick={onAutoFixXI}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/20 px-3.5 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/30"
                      >
                        Auto-Fix XI
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onGoToMatchPrep}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <span>Persiapan Laga</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </section>

          {/* PERISTIWA & KEPUTUSAN MANAJER (EVENT PILIHAN) */}
          {conditionalEventState?.activeChoiceEvent &&
            onResolveConditionalChoice && (
              <section className="space-y-3 rounded-2xl border border-amber-500/45 bg-slate-900/95 p-3.5 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" />
                    <span>Keputusan Manajer</span>
                  </div>
                  <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    {CONDITIONAL_EVENT_CATEGORY_LABEL[
                      conditionalEventState.activeChoiceEvent.category
                    ] ?? 'Agenda Klub'}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-sm font-extrabold leading-snug text-white">
                    {conditionalEventState.activeChoiceEvent.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {
                      conditionalEventState.activeChoiceEvent
                        .renderedDescription
                    }
                  </p>
                </div>

                <div className="space-y-2">
                  {(
                    conditionalEventState.activeChoiceEvent.options ?? []
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onResolveConditionalChoice(opt.id)}
                      className="flex min-h-[48px] w-full items-start gap-2.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-3 text-left text-xs font-semibold leading-snug text-slate-100 transition-all hover:border-amber-400/70 hover:bg-slate-800 active:scale-[0.99]"
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-amber-500/40 bg-amber-500/15 font-mono text-[10px] font-extrabold text-amber-300">
                        {opt.id}
                      </span>
                      <span className="min-w-0 flex-1 break-words">
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

          {/* NARASI HASIL KEPUTUSAN MANAJER */}
          {!conditionalEventState?.activeChoiceEvent &&
            conditionalEventState?.resolvedChoiceOutcome && (
              <section className="space-y-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Keputusan Diterapkan</span>
                  </div>
                  {onDismissConditionalOutcome && (
                    <button
                      type="button"
                      onClick={onDismissConditionalOutcome}
                      className="min-h-[48px] rounded-lg border border-emerald-500/35 bg-slate-900/80 px-2.5 text-[10px] font-bold text-emerald-200 hover:bg-slate-800"
                    >
                      Tutup
                    </button>
                  )}
                </div>
                <h3 className="font-display text-xs font-extrabold text-white sm:text-sm">
                  {conditionalEventState.resolvedChoiceOutcome.title}
                </h3>
                <p className="text-[11px] font-semibold text-emerald-200/90">
                  Pilihan: {conditionalEventState.resolvedChoiceOutcome.chosenLabel}
                </p>
              </section>
            )}

          {/* EVENT INFORMASI OTOMATIS PEKAN INI (MAKS 2 KARTU RINGKAS) */}
          {conditionalEventState &&
            conditionalEventState.activeInfoEvents.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>Laporan Otomatis Pekan Ini</span>
                </div>
                <div className="space-y-2">
                  {conditionalEventState.activeInfoEvents
                    .slice(0, 2)
                    .map((infoEv) => (
                      <article
                        key={infoEv.eventId}
                        className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <h4 className="font-display text-xs font-extrabold leading-snug text-white sm:text-sm">
                            {infoEv.title}
                          </h4>
                          <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                            {CONDITIONAL_EVENT_CATEGORY_LABEL[
                              infoEv.category
                            ] ?? 'Info Klub'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                          {infoEv.renderedDescription}
                        </p>
                      </article>
                    ))}
                </div>
              </section>
            )}

          {(onOpenBeginnerGuide || onStartInteractiveTutorial) && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onOpenBeginnerGuide && (
                <button
                  type="button"
                  onClick={onOpenBeginnerGuide}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-600 bg-slate-800 px-4 text-xs font-bold text-slate-100 transition-all hover:border-amber-400/60 hover:text-amber-200 active:scale-95"
                >
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>Panduan Pemula</span>
                </button>
              )}
              {onStartInteractiveTutorial && (
                <button
                  type="button"
                  onClick={onStartInteractiveTutorial}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/45 bg-emerald-950/35 px-4 text-xs font-bold text-emerald-200 transition-all hover:border-emerald-400 hover:bg-emerald-950/55 active:scale-95"
                >
                  <Compass className="h-4 w-4 text-emerald-300" />
                  <span>Ulangi Tutorial Interaktif</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: SUASANA KLUB */}
      {homeSubTab === 'ATMOSPHERE' && (
        <div className="space-y-3">
          <section className="grid grid-cols-3 gap-2">
            {[
              {
                label: 'Moral Skuad',
                value: Math.round(atmosphere.squadMorale),
                icon: Smile,
                tone: 'text-emerald-300',
              },
              {
                label: 'Direksi',
                value: Math.round(atmosphere.boardConfidence),
                icon: Building2,
                tone: 'text-sky-300',
              },
              {
                label: 'Suporter',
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
                  <div className="flex items-center gap-1">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} />
                    <span className="truncate text-[10px] font-bold text-slate-300">
                      {item.label}
                    </span>
                  </div>
                  <div
                    className={`mt-2 font-mono text-xl font-extrabold tabular-nums ${item.tone}`}
                  >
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

          {/* Ringkasan Kondisi Skuad, Kas & Presiden (Dipindahkan dari Header Atas) */}
          <section className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                <Zap className="h-3.5 w-3.5 text-emerald-400" />
                <span className="truncate">Kebugaran</span>
              </div>
              <div className="mt-1 font-mono text-base font-extrabold text-emerald-300 tabular-nums">
                {typeof avgStamina === 'number' ? `${avgStamina}%` : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                <Wallet
                  className={`h-3.5 w-3.5 ${
                    typeof treasuryCash === 'number' && treasuryCash < 0
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                />
                <span className="truncate">Kas Tunai</span>
              </div>
              <div
                className={`mt-1 font-mono text-base font-extrabold tabular-nums ${
                  typeof treasuryCash === 'number' && treasuryCash < 0
                    ? 'text-rose-300'
                    : 'text-amber-300'
                }`}
              >
                {typeof treasuryCash === 'number'
                  ? `€${treasuryCash.toFixed(1)}M`
                  : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                <span className="truncate">Kuota Skuad</span>
              </div>
              <div className="mt-1 font-mono text-xs font-extrabold text-slate-100 tabular-nums">
                {rosterQuotaLabel ?? '25/25'}
              </div>
            </div>
          </section>

          {gamerClub.presidentTraits && gamerClub.presidentTraits.length > 0 && (
            <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Karakter Presiden Klub
                </span>
                <span className="truncate text-xs font-bold text-white">
                  {gamerClub.presidentName || 'Dewan Direksi'}
                </span>
              </div>
              <TraitBadgeList
                traits={gamerClub.presidentTraits}
                variant="compact"
              />
            </section>
          )}

          {(() => {
            const supporterTraits: DynamicTrait[] = deriveSupporterTraitsForClub({
              id: gamerClub.id,
              name: gamerClub.name,
              supporterFanaticism: gamerClub.supporterFanaticism,
              marketTier: gamerClub.marketTier,
            }).map((def) => ({
              id: def.id,
              name: def.name,
              polarity: inferMasterTraitPolarity(def),
              description: def.description,
              acquiredReason: def.canBeAcquiredTrigger,
            }));
            if (supporterTraits.length === 0) return null;
            return (
              <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                    Karakter Suporter Klub
                  </span>
                  <span className="truncate text-xs font-bold text-white">
                    {gamerClub.stadiumName || 'Basis Suporter'}
                  </span>
                </div>
                <TraitBadgeList traits={supporterTraits} variant="compact" />
              </section>
            );
          })()}

          {atmosphere.lastCoachTipNote && (
            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 text-xs leading-relaxed text-emerald-100">
              <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-300">
                Catatan Asisten Pelatih
              </div>
              <p>{atmosphere.lastCoachTipNote}</p>
            </section>
          )}

          {traitEvolutionEvents && traitEvolutionEvents.length > 0 && (
            <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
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
                        {isGained ? 'Sifat Baru' : 'Sifat Hilang'}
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
            </section>
          )}
        </div>
      )}

      {/* SUB-TAB 3: KABAR MEDIA */}
      {homeSubTab === 'MEDIA' && (
        <div className="space-y-2.5">
          {atmosphere.lastMediaHeadline && (
            <section className="rounded-2xl border border-emerald-500/35 bg-slate-900/95 p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-300">
                <Newspaper className="h-3.5 w-3.5" />
                <span>Hasil Konferensi Pers Terakhir</span>
              </div>
              <p className="font-display text-sm font-extrabold text-white">
                {atmosphere.lastMediaHeadline}
              </p>
            </section>
          )}

          {pressArticles.length > 0 && (
            <QuantumPitchPressFeed articles={pressArticles} />
          )}

          {publishedMediaNews.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  <Newspaper className="h-3.5 w-3.5 shrink-0" />
                  <span>Sorotan Media &amp; Dampak Klub</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {publishedMediaNews.length} Berita
                </span>
              </div>
              {(showAllMediaNews
                ? publishedMediaNews.slice(0, 40)
                : publishedMediaNews.slice(0, 10)
              ).map((art) => (
                <article
                  key={art.id}
                  className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                    <span className="rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 font-bold uppercase tracking-wide text-amber-200">
                      {art.outletLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-300">
                        {NEWS_TOPIC_CATEGORY_LABEL[art.category] ?? 'Berita Klub'}
                      </span>
                      <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-400">
                        Mgg {art.week}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-display text-xs font-extrabold leading-snug text-white break-words sm:text-sm">
                    {art.headline}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-slate-300 break-words">
                    {art.body}
                  </p>
                </article>
              ))}
              {publishedMediaNews.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAllMediaNews((v) => !v)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-bold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
                >
                  {showAllMediaNews
                    ? 'Tampilkan 10 Berita Terbaru'
                    : `Lihat Semua Arsip Berita (${Math.min(40, publishedMediaNews.length)})`}
                </button>
              )}
            </section>
          )}

          {mediaArticles.length === 0 && publishedMediaNews.length === 0 ? (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                <Newspaper className="h-3.5 w-3.5" />
                <span>Kabar Media</span>
              </div>
              <h3 className="font-display text-sm font-extrabold text-white">
                {fallbackHeadline}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Ulasan pertandingan, berita transfer, dan sorotan pemandu bakat
                akan terbit otomatis setiap pekan.
              </p>
            </section>
          ) : (
            mediaArticles.slice(0, 6).map((article) => (
              <article
                key={article.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                  <span className="font-bold uppercase tracking-wide text-amber-300">
                    {article.outletName}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-300">
                    {article.categoryBadge}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-xs font-extrabold leading-snug text-white sm:text-sm">
                  {article.headline}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {article.summary}
                </p>
              </article>
            ))
          )}

          {conditionalEventState &&
            conditionalEventState.recentEventHistory.length > 0 && (
              <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>Riwayat Peristiwa Klub</span>
                </div>
                <div className="space-y-2">
                  {conditionalEventState.recentEventHistory
                    .slice(0, 8)
                    .map((item, idx) => (
                      <div
                        key={`${item.eventId}-${item.seasonYear}-${item.calendarWeek}-${idx}`}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold text-white">
                            {item.title}
                          </span>
                          <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                            {item.kind === 'CHOICE' ? 'Keputusan' : 'Otomatis'} • Mgg {item.calendarWeek}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                          {item.summary}
                        </p>
                      </div>
                    ))}
                </div>
              </section>
            )}
        </div>
      )}
    </div>
  );
};
