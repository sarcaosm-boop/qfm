// src/components/MatchdayBroadcastOverlay.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FastForward,
  Flame,
  Newspaper,
  Pause,
  Play,
  Quote,
  Radio,
  SkipForward,
  Star,
  Swords,
} from 'lucide-react';
import {
  LiveCommentaryEntry,
  MatchSimulationResult,
} from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { getPhilosophyTierStyle } from './ClubPhilosophyCard';

type BroadcastPhase = 'PRE_MATCH' | 'LIVE_MATCH' | 'POST_MATCH';

interface MatchdayBroadcastOverlayProps {
  matchResult: MatchSimulationResult;
  matchweek: number;
  clubs: Record<string, ClubState>;
  onComplete: () => void;
}

function getLiveEntryVisual(entry: LiveCommentaryEntry) {
  switch (entry.eventType) {
    case 'GOAL':
      return {
        cardCls:
          'border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-emerald-950/35 to-slate-900/90 shadow-md shadow-amber-950/20',
        badgeCls: 'border-amber-300/60 bg-amber-400 text-slate-950',
        minCls: 'bg-amber-400 text-slate-950',
        headlineCls: 'text-amber-200',
        icon: '⚽',
      };
    case 'WOODWORK':
      return {
        cardCls: 'border-orange-400/55 bg-orange-950/30',
        badgeCls: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
        minCls: 'bg-orange-500/25 text-orange-200',
        headlineCls: 'text-orange-200',
        icon: '🥅',
      };
    case 'BIG_CHANCE_MISSED':
      return {
        cardCls: 'border-orange-500/45 bg-orange-950/20',
        badgeCls: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
        minCls: 'bg-orange-500/20 text-orange-200',
        headlineCls: 'text-orange-100',
        icon: '🔥',
      };
    case 'GREAT_SAVE':
      return {
        cardCls: 'border-sky-400/50 bg-sky-950/30',
        badgeCls: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
        minCls: 'bg-sky-500/25 text-sky-200',
        headlineCls: 'text-sky-200',
        icon: '🧤',
      };
    case 'CARD':
    case 'HARD_TACKLE':
      return {
        cardCls: 'border-rose-500/50 bg-rose-950/30',
        badgeCls: 'border-rose-400/50 bg-rose-500/25 text-rose-200',
        minCls: 'bg-rose-500/25 text-rose-200',
        headlineCls: 'text-rose-200',
        icon:
          entry.badge === 'KARTU MERAH'
            ? '🟥'
            : entry.badge === 'KARTU KUNING'
              ? '🟨'
              : entry.badge === 'CEDERA'
                ? '🚑'
                : '💥',
      };
    case 'SUBSTITUTION':
      return {
        cardCls: 'border-slate-700/80 bg-slate-900/80',
        badgeCls: 'border-slate-500/50 bg-slate-700/60 text-slate-200',
        minCls: 'bg-slate-800 text-slate-300',
        headlineCls: 'text-slate-100',
        icon: '🔄',
      };
    case 'KICKOFF':
      return {
        cardCls: 'border-emerald-500/45 bg-emerald-950/25',
        badgeCls: 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
        minCls: 'bg-emerald-500/25 text-emerald-200',
        headlineCls: 'text-emerald-200',
        icon: '🟢',
      };
    case 'FULLTIME':
      return {
        cardCls:
          'border-emerald-400/60 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-emerald-950/40',
        badgeCls: 'border-emerald-300/60 bg-emerald-400 text-slate-950',
        minCls: 'bg-emerald-400 text-slate-950',
        headlineCls: 'text-emerald-200',
        icon: '🏁',
      };
    case 'HALFTIME':
    default:
      return {
        cardCls: 'border-amber-400/50 bg-slate-900/95',
        badgeCls: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
        minCls: 'bg-amber-500/25 text-amber-200',
        headlineCls: 'text-amber-200',
        icon: '⏸️',
      };
  }
}

export const MatchdayBroadcastOverlay: React.FC<
  MatchdayBroadcastOverlayProps
> = ({ matchResult, matchweek, clubs, onComplete }) => {
  const [phase, setPhase] = useState<BroadcastPhase>('PRE_MATCH');
  const [visibleCount, setVisibleCount] = useState<number>(1);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isFast, setIsFast] = useState<boolean>(false);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const broadcast = matchResult.threePhaseBroadcast;
  const liveEntries = broadcast.phase2LiveMatch.entries;
  const totalEntries = liveEntries.length;
  const isLiveComplete = visibleCount >= totalEntries;

  const homeClub = clubs[matchResult.homeClubId];
  const awayClub = clubs[matchResult.awayClubId];
  const homeShort = homeClub?.shortName ?? 'HOM';
  const awayShort = awayClub?.shortName ?? 'AWY';
  const homeName = homeClub?.name ?? matchResult.homeClubId;
  const awayName = awayClub?.name ?? matchResult.awayClubId;

  const visibleEntries = useMemo(
    () => liveEntries.slice(0, Math.min(visibleCount, totalEntries)),
    [liveEntries, visibleCount, totalEntries]
  );

  const latestEntry =
    visibleEntries[visibleEntries.length - 1] ?? liveEntries[0];

  // Auto-advance live commentary ticks every ~1.1s (or ~0.55s at 2x speed)
  useEffect(() => {
    if (phase !== 'LIVE_MATCH' || isPaused || isLiveComplete) return;
    const delayMs = isFast ? 520 : 1100;
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(totalEntries, prev + 1));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [phase, isPaused, isFast, isLiveComplete, visibleCount, totalEntries]);

  // Smoothly keep the latest live commentary entry in view
  useEffect(() => {
    if (phase !== 'LIVE_MATCH') return;
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [phase, visibleCount]);

  // Reset scroll to top when switching phases
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase]);

  const handleStartLive = () => {
    setVisibleCount(1);
    setIsPaused(false);
    setPhase('LIVE_MATCH');
  };

  const handleSkipToFulltime = () => {
    setVisibleCount(totalEntries);
    setIsPaused(false);
  };

  const steps: Array<{ id: BroadcastPhase; num: number; label: string }> = [
    { id: 'PRE_MATCH', num: 1, label: 'Pra-Pertandingan' },
    { id: 'LIVE_MATCH', num: 2, label: 'Jalannya Pertandingan' },
    { id: 'POST_MATCH', num: 3, label: 'Pasca-Pertandingan' },
  ];

  const phaseOrder: Record<BroadcastPhase, number> = {
    PRE_MATCH: 1,
    LIVE_MATCH: 2,
    POST_MATCH: 3,
  };

  const liveProgressPct =
    totalEntries > 0 ? Math.round((visibleCount / totalEntries) * 100) : 100;

  const statRows = useMemo(() => {
    const h = matchResult.matchStats.home;
    const a = matchResult.matchStats.away;
    const pct = (hv: number, av: number) => {
      const t = hv + av;
      if (t <= 0) return { hPct: 50, aPct: 50 };
      const hPct = Math.round((hv / t) * 100);
      return { hPct, aPct: 100 - hPct };
    };
    return [
      {
        label: 'Penguasaan Bola',
        hText: `${h.possession}%`,
        aText: `${a.possession}%`,
        ...pct(h.possession, a.possession),
      },
      {
        label: 'Tembakan (Tepat)',
        hText: `${h.shots} (${h.shotsOnTarget})`,
        aText: `${a.shots} (${a.shotsOnTarget})`,
        ...pct(h.shots, a.shots),
      },
      {
        label: 'Peluang Emas',
        hText: `${h.bigChances}`,
        aText: `${a.bigChances}`,
        ...pct(h.bigChances, a.bigChances),
      },
      {
        label: 'Penyelamatan Kiper',
        hText: `${h.saves}`,
        aText: `${a.saves}`,
        ...pct(h.saves, a.saves),
      },
      {
        label: 'Pelanggaran',
        hText: `${h.fouls}`,
        aText: `${a.fouls}`,
        ...pct(h.fouls, a.fouls),
      },
      {
        label: 'Kartu Kuning / Merah',
        hText: `${h.yellowCards}/${h.redCards}`,
        aText: `${a.yellowCards}/${a.redCards}`,
        ...pct(
          h.yellowCards + h.redCards * 2,
          a.yellowCards + a.redCards * 2
        ),
      },
    ];
  }, [matchResult.matchStats]);

  const homePhilStyle = getPhilosophyTierStyle(matchResult.homePhilosophy.tier);
  const awayPhilStyle = getPhilosophyTierStyle(matchResult.awayPhilosophy.tier);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Siaran & Berita Hari Pertandingan"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      {/* Top 3-Phase Stepper Bar */}
      <div className="shrink-0 border-b border-slate-800 bg-slate-950/95 px-3 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-slate-200">
            <Radio
              className={`h-4 w-4 shrink-0 ${
                phase === 'LIVE_MATCH' && !isLiveComplete
                  ? 'animate-pulse text-rose-400'
                  : 'text-emerald-400'
              }`}
            />
            <span>Siaran Hari Pertandingan · Pekan {matchweek}</span>
            {matchResult.rivalry.isRivalry && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                <Swords className="h-3 w-3" />
                {matchResult.rivalry.rivalryName}
              </span>
            )}
          </div>

          <ol className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2">
            {steps.map((step) => {
              const currentNum = phaseOrder[phase];
              const isActive = phase === step.id;
              const isDone = step.num < currentNum;
              const canClick =
                step.num < currentNum ||
                (step.id === 'POST_MATCH' && isLiveComplete) ||
                step.id === 'PRE_MATCH';
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && setPhase(step.id)}
                    className={`flex w-full items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold transition-colors sm:px-2.5 sm:text-[11px] ${
                      isActive
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : isDone
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                          : 'border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                    ) : (
                      <span className="font-mono">{step.num}.</span>
                    )}
                    <span className="truncate">{step.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Scrollable Broadcast Body */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-7"
      >
        <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
          {/* ============================================================= */}
          {/* FASE 1: PRA-PERTANDINGAN (EDISI MENJELANG KICK-OFF)           */}
          {/* ============================================================= */}
          {phase === 'PRE_MATCH' && (
            <div className="space-y-5">
              {/* Portal Hero Masthead */}
              <article className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
                <div className="border-b border-slate-800/80 bg-slate-950/70 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    {broadcast.phase1PreMatch.kicker}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Edisi Pra-Laga · Pekan {matchweek} / 38
                  </span>
                </div>

                <div className="p-5 sm:p-7 space-y-6">
                  <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                    {broadcast.phase1PreMatch.headline}
                  </h1>

                  {/* Matchup Emblem Strip */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5">
                    <div className="flex flex-1 flex-col items-center gap-2 text-center min-w-0">
                      <ClubBadge
                        clubId={matchResult.homeClubId}
                        shortName={homeShort}
                        size="lg"
                      />
                      <div className="truncate max-w-full font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {homeName}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                        Tuan Rumah
                      </span>
                    </div>

                    <div className="shrink-0 text-center px-2">
                      <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 font-display text-xl font-extrabold text-amber-300 sm:text-2xl">
                        VS
                      </div>
                      <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                        {matchResult.supporterImpact.homeProfile.stadiumName}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col items-center gap-2 text-center min-w-0">
                      <ClubBadge
                        clubId={matchResult.awayClubId}
                        shortName={awayShort}
                        size="lg"
                      />
                      <div className="truncate max-w-full font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {awayName}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-400">
                        Tim Tamu
                      </span>
                    </div>
                  </div>

                  {/* Pre-Match Editorial Grid */}
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {/* Stadium Atmosphere */}
                    <div className="space-y-2 rounded-xl border border-orange-500/30 bg-orange-950/20 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-orange-300">
                          <Flame className="h-4 w-4 text-orange-400" />
                          Atmosfer Stadion &amp; Suporter
                        </span>
                        <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-200">
                          {matchResult.supporterImpact.effectiveMatchdayAtmosphere}/100
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-orange-50/90">
                        {broadcast.phase1PreMatch.stadiumAtmosphere}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                        <span className="rounded border border-emerald-500/35 bg-emerald-950/40 px-2 py-0.5 text-emerald-300">
                          Kandang +{matchResult.supporterImpact.homeCrowdOvrBoost.toFixed(2)} OVR
                        </span>
                        {matchResult.supporterImpact
                          .visitorIntimidationOvrPenalty > 0 && (
                          <span className="rounded border border-rose-500/35 bg-rose-950/40 px-2 py-0.5 text-rose-300">
                            Tamu -{matchResult.supporterImpact.visitorIntimidationOvrPenalty.toFixed(2)} OVR
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rivalry Story */}
                    <div
                      className={`space-y-2 rounded-xl border p-4 ${
                        matchResult.rivalry.isRivalry
                          ? 'border-rose-500/40 bg-rose-950/25'
                          : 'border-slate-800 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-300">
                          <Swords className="h-4 w-4 text-rose-400" />
                          {matchResult.rivalry.isRivalry
                            ? matchResult.rivalry.rivalryName
                            : 'Konteks Pertandingan'}
                        </span>
                        {matchResult.rivalry.isRivalry && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                            {matchResult.rivalry.intensity === 'HISTORIC_DERBY'
                              ? 'DERBI'
                              : 'RIVAL'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200">
                        {broadcast.phase1PreMatch.rivalryStory}
                      </p>
                    </div>
                  </div>

                  {/* Tactical & Philosophy Preview */}
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                      Adu Taktik &amp; Identitas Filosofi Klub
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {broadcast.phase1PreMatch.tacticalAndPhilosophyPreview}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] ${homePhilStyle.cardBorderCls}`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-100">
                            {homeShort} ·{' '}
                            {matchResult.homePhilosophy.profile.philosophyName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {matchResult.homePhilosophy.tierLabel}
                          </div>
                        </div>
                        <span
                          className={`ml-2 shrink-0 font-mono text-sm font-extrabold tabular-nums ${homePhilStyle.scoreCls}`}
                        >
                          {matchResult.homePhilosophy.alignmentScore}%
                        </span>
                      </div>
                      <div
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] ${awayPhilStyle.cardBorderCls}`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-100">
                            {awayShort} ·{' '}
                            {matchResult.awayPhilosophy.profile.philosophyName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {matchResult.awayPhilosophy.tierLabel}
                          </div>
                        </div>
                        <span
                          className={`ml-2 shrink-0 font-mono text-sm font-extrabold tabular-nums ${awayPhilStyle.scoreCls}`}
                        >
                          {matchResult.awayPhilosophy.alignmentScore}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Key Players Spotlight */}
                  <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      Sorotan Pemain Kunci
                    </div>
                    <p className="text-xs leading-relaxed text-amber-50/90">
                      {broadcast.phase1PreMatch.keyPlayersSpotlight}
                    </p>
                  </div>
                </div>
              </article>

              {/* Phase 1 Primary Action */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleStartLive}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 sm:w-auto"
                >
                  <span>Peluit Kick-Off — Masuk ke Jalannya Pertandingan</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* FASE 2: JALANNYA PERTANDINGAN (SIARAN LANGSUNG MENIT KE MENIT)*/}
          {/* ============================================================= */}
          {phase === 'LIVE_MATCH' && (
            <div className="space-y-4">
              {/* Live Scoreboard */}
              <div className="sticky top-0 z-10 space-y-3 rounded-2xl border border-slate-700/90 bg-slate-900/95 p-4 shadow-xl shadow-black/40 backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-bold uppercase tracking-wide text-slate-300">
                    {broadcast.phase2LiveMatch.broadcastTitle}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-extrabold ${
                      isLiveComplete
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : latestEntry.eventType === 'HALFTIME'
                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                          : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {!isLiveComplete && (
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                    )}
                    {isLiveComplete
                      ? 'SELESAI'
                      : latestEntry.periodLabel}{' '}
                    · {latestEntry.minute}&apos;
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-1 items-center justify-end gap-2.5 min-w-0 text-right">
                    <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                      {homeName}
                    </span>
                    <ClubBadge
                      clubId={matchResult.homeClubId}
                      shortName={homeShort}
                      size="md"
                    />
                  </div>

                  <div
                    className={`shrink-0 rounded-xl border px-4 py-1.5 font-mono text-2xl font-extrabold tabular-nums transition-colors sm:px-5 sm:text-3xl ${
                      latestEntry.eventType === 'GOAL'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-white'
                    }`}
                  >
                    {latestEntry.runningHomeGoals} -{' '}
                    {latestEntry.runningAwayGoals}
                  </div>

                  <div className="flex flex-1 items-center gap-2.5 min-w-0 text-left">
                    <ClubBadge
                      clubId={matchResult.awayClubId}
                      shortName={awayShort}
                      size="md"
                    />
                    <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                      {awayName}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${liveProgressPct}%` }}
                  />
                </div>

                {/* Broadcast Playback Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isLiveComplete && (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsPaused((p) => !p)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-slate-100 hover:border-emerald-400/50"
                        >
                          {isPaused ? (
                            <>
                              <Play className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Lanjut</span>
                            </>
                          ) : (
                            <>
                              <Pause className="h-3.5 w-3.5 text-amber-300" />
                              <span>Jeda</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsFast((f) => !f)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                            isFast
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          <span>Percepat 2x</span>
                        </button>
                      </>
                    )}
                    <span className="ml-1 font-mono text-[10px] text-slate-400 tabular-nums">
                      {visibleCount} / {totalEntries} momen
                    </span>
                  </div>

                  {!isLiveComplete && (
                    <button
                      type="button"
                      onClick={handleSkipToFulltime}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Langsung ke Peluit Panjang</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Chronological Live Text Commentary Feed */}
              <div className="space-y-2.5">
                {visibleEntries.map((entry, idx) => {
                  const vis = getLiveEntryVisual(entry);

                  if (entry.eventType === 'HALFTIME') {
                    return (
                      <div
                        key={`live-ht-${idx}`}
                        className="my-4 space-y-2 rounded-2xl border-2 border-amber-400/50 bg-slate-900/95 p-4 text-center shadow-lg"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <span className="h-px flex-1 bg-amber-500/35" />
                          <span className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                            ⏸️ Turun Minum · 45&apos; · Skor{' '}
                            {entry.runningHomeGoals}-{entry.runningAwayGoals}
                          </span>
                          <span className="h-px flex-1 bg-amber-500/35" />
                        </div>
                        <div className="font-display text-sm font-extrabold text-white">
                          {entry.headline}
                        </div>
                        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-slate-300">
                          {entry.commentary}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`live-${entry.minute}-${entry.eventType}-${idx}`}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${vis.cardCls}`}
                    >
                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <span
                          className={`w-10 rounded-lg py-0.5 text-center font-mono text-xs font-extrabold tabular-nums ${vis.minCls}`}
                        >
                          {entry.minute}&apos;
                        </span>
                        <span className="text-base leading-none" aria-hidden="true">
                          {vis.icon}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-wide ${vis.badgeCls}`}
                            >
                              {entry.badge}
                            </span>
                            <span
                              className={`text-xs font-extrabold sm:text-sm ${vis.headlineCls}`}
                            >
                              {entry.headline}
                            </span>
                          </div>
                          {entry.eventType === 'GOAL' && (
                            <span className="shrink-0 rounded-lg border border-amber-300/50 bg-slate-950 px-2 py-0.5 font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                              {homeShort} {entry.runningHomeGoals}-
                              {entry.runningAwayGoals} {awayShort}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-200">
                          {entry.commentary}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>

              {/* Phase 2 Completion Action */}
              {isLiveComplete && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setPhase('POST_MATCH')}
                    className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-950/50 transition-colors hover:bg-amber-300 sm:w-auto"
                  >
                    <span>
                      Peluit Panjang — Baca Berita Pasca-Pertandingan
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* FASE 3: PASCA-PERTANDINGAN (HALAMAN DEPAN KORAN OLAHRAGA)     */}
          {/* ============================================================= */}
          {phase === 'POST_MATCH' && (
            <div className="space-y-5">
              {/* Front-page Sports Newspaper Article */}
              <article className="overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900 shadow-2xl">
                {/* Masthead */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-400/70 bg-slate-950 px-5 py-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                    <Newspaper className="h-4 w-4" />
                    {broadcast.phase3PostMatch.newspaperKicker}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Edisi Pekan {matchweek} ·{' '}
                    {matchResult.supporterImpact.homeProfile.stadiumName}
                  </span>
                </div>

                <div className="p-5 sm:p-8 space-y-6">
                  {/* Headline & Deck */}
                  <header className="space-y-3 border-b border-slate-800 pb-5">
                    <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                      {broadcast.phase3PostMatch.newspaperHeadline}
                    </h1>
                    <p className="text-sm font-medium leading-relaxed text-slate-300">
                      {broadcast.phase3PostMatch.subHeadline}
                    </p>
                  </header>

                  {/* Final Scoreboard Strip */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/85 p-4">
                    <div className="flex flex-1 items-center justify-end gap-2.5 min-w-0 text-right">
                      <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {homeName}
                      </span>
                      <ClubBadge
                        clubId={matchResult.homeClubId}
                        shortName={homeShort}
                        size="md"
                      />
                    </div>
                    <div className="shrink-0 rounded-xl border border-amber-400/40 bg-slate-900 px-5 py-2 text-center">
                      <div className="font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                        {matchResult.homeGoals} - {matchResult.awayGoals}
                      </div>
                      <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                        Skor Akhir
                      </div>
                    </div>
                    <div className="flex flex-1 items-center gap-2.5 min-w-0 text-left">
                      <ClubBadge
                        clubId={matchResult.awayClubId}
                        shortName={awayShort}
                        size="md"
                      />
                      <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {awayName}
                      </span>
                    </div>
                  </div>

                  {/* Lead + Body Paragraphs */}
                  <div className="space-y-4 text-sm leading-relaxed text-slate-200">
                    <p className="font-semibold text-slate-50">
                      {broadcast.phase3PostMatch.leadParagraph}
                    </p>
                    {broadcast.phase3PostMatch.bodyParagraphs.map(
                      (para, idx) => (
                        <p key={`news-body-${idx}`} className="text-slate-300">
                          {para}
                        </p>
                      )
                    )}
                  </div>

                  {/* Supporter Reaction Quote */}
                  <blockquote className="space-y-1.5 rounded-xl border border-orange-500/35 bg-orange-950/20 p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-orange-300">
                      <Quote className="h-3.5 w-3.5" />
                      Reaksi Tribun Suporter
                    </div>
                    <p className="text-sm italic leading-relaxed text-orange-50/95">
                      &ldquo;{broadcast.phase3PostMatch.supporterReaction}&rdquo;
                    </p>
                  </blockquote>

                  {/* Tactical Verdict */}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-300">
                      Vonis Taktis Redaksi
                    </div>
                    <p className="text-xs leading-relaxed text-emerald-100/95">
                      {broadcast.phase3PostMatch.tacticalVerdict}
                    </p>
                  </div>

                  {/* MOTM & Match Stats Summary Grid */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-slate-950 p-4">
                      <div className="space-y-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-300">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          Man of the Match
                        </span>
                        <div className="flex items-end justify-between gap-2">
                          <div className="font-display text-lg font-extrabold text-white">
                            {matchResult.motmPlayerName}
                          </div>
                          <span className="rounded-lg border border-amber-400/50 bg-amber-400 px-2.5 py-0.5 font-mono text-sm font-extrabold text-slate-950 tabular-nums">
                            {matchResult.motmRating.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-amber-50/90">
                          {broadcast.phase3PostMatch.motmSummary}
                        </p>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Pergantian pemain: {matchResult.substitutions.length} ·
                        Kartu/cedera: {matchResult.events.length}
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                        <span>{homeShort}</span>
                        <span>Statistik Ringkas</span>
                        <span>{awayShort}</span>
                      </div>
                      {statRows.map((row) => (
                        <div key={`p3-stat-${row.label}`} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="w-16 font-mono font-bold text-emerald-300 tabular-nums">
                              {row.hText}
                            </span>
                            <span className="text-center text-slate-400">
                              {row.label}
                            </span>
                            <span className="w-16 text-right font-mono font-bold text-sky-300 tabular-nums">
                              {row.aText}
                            </span>
                          </div>
                          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="bg-emerald-500"
                              style={{ width: `${row.hPct}%` }}
                            />
                            <div
                              className="bg-sky-500"
                              style={{ width: `${row.aPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>

              {/* Final Commit Button */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onComplete}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Selesai &amp; Lanjut ke Pekan Berikutnya</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
