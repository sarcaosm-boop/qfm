// src/components/ScheduleSimulationTab.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  Heart,
  HeartPulse,
  MessageSquare,
  Newspaper,
  Quote,
  RefreshCw,
  Repeat2,
  ShieldAlert,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  ClubRivalryInfo,
  Coach,
  DynamicPostMatchEditorial,
  Formation,
  MatchEditorialPattern,
  MatchSimulationResult,
  Player,
  PlayerMatchStatLine,
  QuantumMatrix,
  Strategy,
  TeamMatchStatistics,
  buildSupporterAtmosphereNarrative,
  computeClubAggressionProfile,
  computeMatchSupporterImpact,
  evaluateClubPhilosophyAlignment,
  evaluateClubRivalry,
  generateDynamicPostMatchEditorial,
  getCoachFormationMastery,
  getCoachTacticMastery,
} from '../engine/quantumEngine';
import { getPhilosophyTierStyle } from './ClubPhilosophyCard';
import {
  ChronologicalHighlightItem,
  ClubState,
  Fixture,
  WeeklyLeagueMediaDigest,
  buildChronologicalMatchHighlights,
  computeOrganicTeamHarmony,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';

type TimelineFilter = 'ALL' | 'ATTACK' | 'DISCIPLINE';

interface ScheduleSimulationTabProps {
  currentWeek: number;
  gamerClubId: string;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  quantumMatrix: QuantumMatrix;
  fixtures: Fixture[];
  lastWeekResults: MatchSimulationResult[];
  lastWeekMediaDigest?: WeeklyLeagueMediaDigest | null;
  viewMode?: 'ALL' | 'SCHEDULE' | 'REPORTS';
}

export const ScheduleSimulationTab: React.FC<ScheduleSimulationTabProps> = ({
  currentWeek,
  gamerClubId,
  clubs,
  players,
  coaches,
  formations,
  strategies,
  quantumMatrix,
  fixtures,
  lastWeekResults,
  lastWeekMediaDigest,
  viewMode = 'ALL',
}) => {
  const [inspectWeek, setInspectWeek] = useState<number>(currentWeek);
  const [reportModalMatch, setReportModalMatch] =
    useState<MatchSimulationResult | null>(null);
  const [reportModalTab, setReportModalTab] = useState<'SUMMARY' | 'PLAYER_STATS'>(
    'SUMMARY'
  );
  const [inlineTimelineFilter, setInlineTimelineFilter] =
    useState<TimelineFilter>('ALL');
  const [modalTimelineFilter, setModalTimelineFilter] =
    useState<TimelineFilter>('ALL');

  const openMatchReport = (match: MatchSimulationResult) => {
    setReportModalTab('SUMMARY');
    setModalTimelineFilter('ALL');
    setReportModalMatch(match);
  };

  const currentWeekFixtures = useMemo(
    () => fixtures.filter((f) => f.matchweek === currentWeek),
    [fixtures, currentWeek]
  );

  const isSeasonFinished =
    currentWeek === 38 &&
    currentWeekFixtures.length > 0 &&
    currentWeekFixtures.every((f) => f.played);

  const lastSimulatedWeek = isSeasonFinished ? 38 : currentWeek - 1;

  // Keep inspectWeek aligned cleanly after simulation
  useEffect(() => {
    setInspectWeek(isSeasonFinished ? 38 : currentWeek);
  }, [currentWeek, isSeasonFinished]);

  const gamerFixtureThisWeek = useMemo(
    () =>
      currentWeekFixtures.find(
        (f) => f.homeClubId === gamerClubId || f.awayClubId === gamerClubId
      ) ?? null,
    [currentWeekFixtures, gamerClubId]
  );

  const gamerLastMatchReport = useMemo(
    () =>
      lastWeekResults.find(
        (r) => r.homeClubId === gamerClubId || r.awayClubId === gamerClubId
      ) ?? null,
    [lastWeekResults, gamerClubId]
  );

  const inspectAiFixtures = useMemo(
    () =>
      fixtures.filter(
        (f) =>
          f.matchweek === inspectWeek &&
          f.homeClubId !== gamerClubId &&
          f.awayClubId !== gamerClubId
      ),
    [fixtures, inspectWeek, gamerClubId]
  );

  const inspectGamerFixture = useMemo(
    () =>
      fixtures.find(
        (f) =>
          f.matchweek === inspectWeek &&
          (f.homeClubId === gamerClubId || f.awayClubId === gamerClubId)
      ) ?? null,
    [fixtures, inspectWeek, gamerClubId]
  );

  const findReportForFixture = (fix: Fixture): MatchSimulationResult | null => {
    if (fix.matchweek !== lastSimulatedWeek) return null;
    return (
      lastWeekResults.find(
        (r) =>
          r.homeClubId === fix.homeClubId && r.awayClubId === fix.awayClubId
      ) ?? null
    );
  };

  const getTacticStatusPill = (report: MatchSimulationResult) => {
    const effectiveCos =
      report.awayClubId === gamerClubId
        ? -report.interferenceCosine
        : report.interferenceCosine;

    if (effectiveCos > 0.25) {
      return {
        label: 'Taktik Unggul',
        cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      };
    }
    if (effectiveCos < -0.25) {
      return {
        label: 'Taktik Terbaca',
        cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      };
    }
    return {
      label: 'Taktik Berimbang',
      cls: 'border-slate-700 bg-slate-800 text-slate-300',
    };
  };

  const resolveMatchPhilosophyPair = (report: MatchSimulationResult) => {
    const homeClub = clubs[report.homeClubId];
    const awayClub = clubs[report.awayClubId];

    const homePhilosophy =
      report.homePhilosophy ??
      (homeClub &&
      formations[homeClub.formationId] &&
      strategies[homeClub.tacticId] &&
      coaches[homeClub.coachId]
        ? evaluateClubPhilosophyAlignment({
            clubId: homeClub.id,
            clubName: homeClub.name,
            formation: formations[homeClub.formationId],
            strategy: strategies[homeClub.tacticId],
            coach: coaches[homeClub.coachId],
          })
        : null);

    const awayPhilosophy =
      report.awayPhilosophy ??
      (awayClub &&
      formations[awayClub.formationId] &&
      strategies[awayClub.tacticId] &&
      coaches[awayClub.coachId]
        ? evaluateClubPhilosophyAlignment({
            clubId: awayClub.id,
            clubName: awayClub.name,
            formation: formations[awayClub.formationId],
            strategy: strategies[awayClub.tacticId],
            coach: coaches[awayClub.coachId],
          })
        : null);

    return { homePhilosophy, awayPhilosophy };
  };

  const renderPhilosophyComparison = (report: MatchSimulationResult) => {
    const { homePhilosophy, awayPhilosophy } = resolveMatchPhilosophyPair(report);
    if (!homePhilosophy || !awayPhilosophy) return null;

    const fmtSigned = (n: number) =>
      `${n > 0 ? '+' : ''}${Number.isInteger(n) ? n : n.toFixed(1)}`;

    const sides = [
      {
        clubId: report.homeClubId,
        label: 'Kandang',
        evalData: homePhilosophy,
      },
      {
        clubId: report.awayClubId,
        label: 'Tandang',
        evalData: awayPhilosophy,
      },
    ];

    return (
      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Perbandingan Keselarasan Filosofi Klub</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {homePhilosophy.alignmentScore}% vs {awayPhilosophy.alignmentScore}%
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {sides.map(({ clubId, label, evalData }) => {
            const club = clubs[clubId];
            const style = getPhilosophyTierStyle(evalData.tier);
            return (
              <div
                key={`phil-cmp-${clubId}-${label}`}
                className={`rounded-xl border p-3 space-y-2 ${style.cardBorderCls}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <ClubBadge
                      clubId={clubId}
                      shortName={club?.shortName ?? label.slice(0, 3).toUpperCase()}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-100">
                        {club?.name ?? clubId}
                      </div>
                      <div className="truncate text-[10px] font-semibold text-amber-300">
                        {evalData.profile.philosophyName}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className={`font-mono text-base font-extrabold leading-none tabular-nums ${style.scoreCls}`}
                    >
                      {evalData.alignmentScore}%
                    </div>
                    <span className="text-[9px] text-slate-400">{label}</span>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${style.barCls}`}
                    style={{ width: `${evalData.alignmentScore}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                  <span
                    className={`rounded-full border px-2 py-0.5 font-bold ${style.badgeCls}`}
                  >
                    {evalData.tierLabel}
                  </span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    OVR {fmtSigned(evalData.ovrMod)} · Harmoni{' '}
                    {fmtSigned(evalData.harmonyMod)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const getRivalryBadgeMeta = (intensity: ClubRivalryInfo['intensity']) => {
    if (intensity === 'HISTORIC_DERBY') {
      return {
        label: 'Derbi Bersejarah',
        badgeCls: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
        cardCls:
          'border-amber-500/45 bg-gradient-to-br from-rose-950/45 via-slate-950/85 to-amber-950/35',
      };
    }
    if (intensity === 'FIERCE_RIVALRY') {
      return {
        label: 'Rivalitas Panas',
        badgeCls: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
        cardCls:
          'border-orange-500/40 bg-gradient-to-br from-orange-950/40 via-slate-950/85 to-slate-950/90',
      };
    }
    return {
      label: 'Duel Gengsi Eropa',
      badgeCls: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
      cardCls:
        'border-violet-500/40 bg-gradient-to-br from-violet-950/40 via-slate-950/85 to-slate-950/90',
    };
  };

  const getEditorialPatternMeta = (pattern: MatchEditorialPattern) => {
    switch (pattern) {
      case 'WASTED_DOMINANCE':
        return {
          label: 'Dominasi Tanpa Ketajaman',
          cls: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
        };
      case 'GOALKEEPER_HEROICS':
        return {
          label: 'Panggung Pahlawan Kiper',
          cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
        };
      case 'LATE_DRAMA':
        return {
          label: 'Drama Menit Akhir',
          cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
        };
      case 'PHILOSOPHY_CLASH':
        return {
          label: 'Benturan Filosofi',
          cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
        };
      case 'BRUISING_DERBY':
        return {
          label: 'Derbi Penuh Tensi',
          cls: 'border-red-500/40 bg-red-500/15 text-red-300',
        };
      default:
        return {
          label: 'Duel Berimbang',
          cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
        };
    }
  };

  const getHighlightVisual = (item: ChronologicalHighlightItem) => {
    const titleLower = (item.title ?? '').toLowerCase();
    const textLower = item.text.toLowerCase();
    const isPenaltyOrWonder =
      titleLower.includes('penalti') ||
      textLower.includes('penalti') ||
      titleLower.includes('kejutan') ||
      textLower.includes('kejutan');
    const isFirstHalfSub =
      titleLower.includes('babak pertama') ||
      textLower.includes('kelelahan awal') ||
      textLower.includes('babak pertama');

    switch (item.category) {
      case 'GOAL':
        return isPenaltyOrWonder
          ? {
              rowCls:
                'border-amber-500/40 bg-amber-500/12 text-amber-100',
              badgeLabel: titleLower.includes('penalti') || textLower.includes('penalti')
                ? 'PENALTI'
                : 'GOL EMAS',
              badgeCls: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
              minCls: 'bg-amber-500/20 text-amber-200',
            }
          : {
              rowCls:
                'border-emerald-500/40 bg-emerald-500/12 text-emerald-100',
              badgeLabel: 'GOL',
              badgeCls: 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
              minCls: 'bg-emerald-500/20 text-emerald-200',
            };
      case 'WOODWORK':
        return {
          rowCls: 'border-amber-500/40 bg-orange-500/12 text-amber-100',
          badgeLabel: 'TIANG GAWANG',
          badgeCls: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
          minCls: 'bg-orange-500/20 text-orange-200',
        };
      case 'BIG_CHANCE_MISSED':
        return {
          rowCls: 'border-orange-500/40 bg-orange-500/12 text-orange-100',
          badgeLabel: 'PELUANG EMAS',
          badgeCls: 'border-orange-400/45 bg-orange-500/20 text-orange-200',
          minCls: 'bg-orange-500/20 text-orange-200',
        };
      case 'GREAT_SAVE':
      case 'SAVE':
        return {
          rowCls: 'border-cyan-500/40 bg-cyan-500/12 text-cyan-100',
          badgeLabel:
            item.category === 'GREAT_SAVE' ? 'PENYELAMATAN' : 'AKSI KIPER',
          badgeCls: 'border-cyan-400/45 bg-cyan-500/20 text-cyan-200',
          minCls: 'bg-cyan-500/20 text-cyan-200',
        };
      case 'HARD_TACKLE':
        return {
          rowCls: 'border-rose-500/40 bg-rose-500/12 text-rose-100',
          badgeLabel: 'TEKEL KERAS',
          badgeCls: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
          minCls: 'bg-rose-500/20 text-rose-200',
        };
      case 'CARD':
        return {
          rowCls: 'border-rose-500/40 bg-rose-500/12 text-rose-100',
          badgeLabel:
            item.icon === '🟥' || titleLower.includes('merah')
              ? 'KARTU MERAH'
              : 'KARTU KUNING',
          badgeCls:
            item.icon === '🟥' || titleLower.includes('merah')
              ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
              : 'border-amber-400/45 bg-amber-500/20 text-amber-200',
          minCls: 'bg-rose-500/20 text-rose-200',
        };
      case 'INJURY':
        return {
          rowCls: 'border-rose-500/45 bg-rose-950/35 text-rose-100',
          badgeLabel: 'CEDERA',
          badgeCls: 'border-rose-400/50 bg-rose-500/25 text-rose-200',
          minCls: 'bg-rose-500/25 text-rose-200',
        };
      case 'PITCH_BRAWL':
        return {
          rowCls: 'border-red-500/55 bg-red-950/45 text-red-100',
          badgeLabel: 'KERIBUTAN DERBI',
          badgeCls: 'border-red-400/60 bg-red-500/30 text-red-100',
          minCls: 'bg-red-500/30 text-red-100',
        };
      case 'BLUNDER':
        return {
          rowCls: 'border-rose-500/50 bg-rose-950/35 text-rose-100',
          badgeLabel: 'BLUNDER',
          badgeCls: 'border-rose-400/55 bg-rose-500/25 text-rose-100',
          minCls: 'bg-rose-500/25 text-rose-100',
        };
      case 'GK_SWEEPER_RUSH':
        return {
          rowCls: 'border-cyan-500/40 bg-cyan-500/12 text-cyan-100',
          badgeLabel: 'SWEEPER KEEPER',
          badgeCls: 'border-cyan-400/45 bg-cyan-500/20 text-cyan-200',
          minCls: 'bg-cyan-500/20 text-cyan-200',
        };
      case 'INTERCEPT':
      case 'CLEARANCE':
      case 'SHOT_BLOCKED':
        return {
          rowCls: 'border-teal-500/40 bg-teal-500/12 text-teal-100',
          badgeLabel:
            item.category === 'SHOT_BLOCKED'
              ? 'BLOK KRUSIAL'
              : item.category === 'INTERCEPT'
                ? 'INTERSEP'
                : 'SAPUAN',
          badgeCls: 'border-teal-400/45 bg-teal-500/20 text-teal-200',
          minCls: 'bg-teal-500/20 text-teal-200',
        };
      case 'SUB':
      default:
        return {
          rowCls: 'border-slate-700/80 bg-slate-800/55 text-slate-200',
          badgeLabel: isFirstHalfSub ? 'BABAK 1 · STAMINA' : 'PERGANTIAN',
          badgeCls: 'border-slate-500/50 bg-slate-700/60 text-slate-200',
          minCls: 'bg-slate-700/70 text-slate-200',
        };
    }
  };

  const matchesTimelineFilter = (
    item: ChronologicalHighlightItem,
    filter: TimelineFilter
  ): boolean => {
    if (filter === 'ALL') return true;
    if (filter === 'ATTACK') {
      return (
        item.category === 'GOAL' ||
        item.category === 'BIG_CHANCE_MISSED' ||
        item.category === 'WOODWORK' ||
        item.category === 'GREAT_SAVE' ||
        item.category === 'SAVE' ||
        item.category === 'GK_SWEEPER_RUSH'
      );
    }
    return (
      item.category === 'HARD_TACKLE' ||
      item.category === 'CARD' ||
      item.category === 'INJURY' ||
      item.category === 'PITCH_BRAWL' ||
      item.category === 'BLUNDER'
    );
  };

  const resolveMatchEditorial = (
    report: MatchSimulationResult
  ): DynamicPostMatchEditorial | null => {
    if (report.editorial) return report.editorial;
    if (report.narrative?.editorial) return report.narrative.editorial;
    const homeClub = clubs[report.homeClubId];
    const awayClub = clubs[report.awayClubId];
    const homeCoach = homeClub ? coaches[homeClub.coachId] : undefined;
    const awayCoach = awayClub ? coaches[awayClub.coachId] : undefined;
    const homeForm = homeClub ? formations[homeClub.formationId] : undefined;
    const awayForm = awayClub ? formations[awayClub.formationId] : undefined;
    const homeStrat = homeClub ? strategies[homeClub.tacticId] : undefined;
    const awayStrat = awayClub ? strategies[awayClub.tacticId] : undefined;
    if (
      !homeClub ||
      !awayClub ||
      !homeCoach ||
      !awayCoach ||
      !homeForm ||
      !awayForm ||
      !homeStrat ||
      !awayStrat ||
      !report.matchStats ||
      !report.supporterImpact
    ) {
      return null;
    }
    const rivalry = report.rivalry ?? evaluateClubRivalry(homeClub, awayClub);
    return generateDynamicPostMatchEditorial({
      home: {
        id: homeClub.id,
        name: homeClub.name,
        shortName: homeClub.shortName,
        coach: homeCoach,
        formation: homeForm,
        strategy: homeStrat,
        startingXI: [],
      },
      away: {
        id: awayClub.id,
        name: awayClub.name,
        shortName: awayClub.shortName,
        coach: awayCoach,
        formation: awayForm,
        strategy: awayStrat,
        startingXI: [],
      },
      homeGoals: report.homeGoals,
      awayGoals: report.awayGoals,
      outcome: report.outcome,
      matchStats: report.matchStats,
      goals: report.goals,
      events: report.events,
      matchEvents: report.matchEvents ?? [],
      supporterImpact: report.supporterImpact,
      rivalry,
      homePhilosophy: report.homePhilosophy,
      awayPhilosophy: report.awayPhilosophy,
      motmName: report.motmPlayerName || 'Pemain Terbaik',
    });
  };

  const renderEditorialCard = (report: MatchSimulationResult) => {
    const homeClub = clubs[report.homeClubId];
    const awayClub = clubs[report.awayClubId];
    const rivalry =
      report.rivalry ??
      (homeClub && awayClub ? evaluateClubRivalry(homeClub, awayClub) : null);
    const editorial = resolveMatchEditorial(report);
    const patternMeta = editorial
      ? getEditorialPatternMeta(editorial.pattern)
      : null;
    const atmosphere = report.supporterAtmosphere;

    return (
      <div className="space-y-3 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-slate-950 via-slate-900/95 to-amber-950/15 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-300">
              <Newspaper className="h-3.5 w-3.5" />
              Ulasan Utama Pertandingan
            </span>
            {patternMeta && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${patternMeta.cls}`}
              >
                {patternMeta.label}
              </span>
            )}
            {rivalry?.isRivalry && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                <Swords className="h-3 w-3" />
                {rivalry.rivalryName}
              </span>
            )}
          </div>
        </div>

        {report.narrative?.headline && (
          <h3 className="font-display text-base font-extrabold leading-snug text-white sm:text-lg">
            {report.narrative.headline}
          </h3>
        )}

        {editorial ? (
          <div className="space-y-2 text-xs leading-relaxed text-slate-200">
            <p>{editorial.opening}</p>
            <p className="rounded-xl border border-slate-800/90 bg-slate-950/75 px-3 py-2 text-slate-100">
              {editorial.turningPoint}
            </p>
            <p className="text-slate-300">{editorial.closing}</p>
          </div>
        ) : (
          report.narrative?.summary && (
            <p className="text-xs leading-relaxed text-slate-200">
              {report.narrative.summary}
            </p>
          )
        )}

        {atmosphere?.postMatch && (
          <blockquote className="space-y-1 rounded-xl border border-orange-500/30 bg-orange-950/20 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-orange-300">
              <Quote className="h-3 w-3 shrink-0" />
              <span>Reaksi Tribun Akhir Laga</span>
              {report.supporterImpact?.homeProfile && (
                <span className="font-normal normal-case text-orange-200/80">
                  · {report.supporterImpact.homeProfile.stadiumName} (
                  {report.supporterImpact.homeProfile.ultrasGroup})
                </span>
              )}
            </div>
            <p className="text-xs italic leading-relaxed text-orange-100/95">
              &ldquo;{atmosphere.postMatch}&rdquo;
            </p>
            {atmosphere.inMatch && (
              <p className="pt-1 text-[11px] leading-relaxed text-slate-300/90">
                Suasana selama laga: {atmosphere.inMatch}
              </p>
            )}
          </blockquote>
        )}

        {report.narrative?.tacticalNote && (
          <p className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 px-3 py-2 text-[11px] leading-relaxed text-emerald-200">
            {report.narrative.tacticalNote}
          </p>
        )}
      </div>
    );
  };

  const renderTimelineSection = (params: {
    report: MatchSimulationResult;
    filter: TimelineFilter;
    onChangeFilter: (next: TimelineFilter) => void;
    keyPrefix: string;
    scrollable?: boolean;
  }) => {
    const { report, filter, onChangeFilter, keyPrefix, scrollable = false } =
      params;
    const allItems = buildChronologicalMatchHighlights(report, clubs);
    const attackCount = allItems.filter((i) =>
      matchesTimelineFilter(i, 'ATTACK')
    ).length;
    const disciplineCount = allItems.filter((i) =>
      matchesTimelineFilter(i, 'DISCIPLINE')
    ).length;
    const visibleItems = allItems.filter((i) =>
      matchesTimelineFilter(i, filter)
    );

    const filterButtons: Array<{
      id: TimelineFilter;
      label: string;
      count: number;
    }> = [
      { id: 'ALL', label: 'Semua Momen', count: allItems.length },
      { id: 'ATTACK', label: 'Gol & Peluang Emas', count: attackCount },
      { id: 'DISCIPLINE', label: 'Duel Keras & Kartu', count: disciplineCount },
    ];

    return (
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <span>Linimasa Momen Kunci</span>
            <span className="font-mono text-[11px] font-medium text-slate-500">
              1&apos; – 90&apos;
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
            {visibleItems.length} momen ditampilkan
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={`${keyPrefix}-flt-${btn.id}`}
                type="button"
                onClick={() => onChangeFilter(btn.id)}
                className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? btn.id === 'ATTACK'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : btn.id === 'DISCIPLINE'
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                <span>{btn.label}</span>
                <span className="rounded bg-black/25 px-1 py-0.5 font-mono text-[9px] tabular-nums">
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        {visibleItems.length === 0 ? (
          <p className="rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-4 text-center text-xs text-slate-500">
            {allItems.length === 0
              ? 'Tidak ada kejadian menonjol pada laga ini.'
              : 'Tidak ada momen yang cocok dengan filter ini.'}
          </p>
        ) : (
          <ul
            className={`space-y-2 ${
              scrollable ? 'max-h-[420px] overflow-y-auto pr-1' : ''
            }`}
          >
            {visibleItems.map((item, idx) => {
              const vis = getHighlightVisual(item);
              return (
                <li
                  key={`${keyPrefix}-item-${item.minute}-${item.category}-${idx}`}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs leading-relaxed ${vis.rowCls}`}
                >
                  <span
                    className={`mt-0.5 w-9 shrink-0 rounded-md px-1.5 py-0.5 text-center font-mono text-[11px] font-extrabold tabular-nums ${vis.minCls}`}
                  >
                    {item.minute}&apos;
                  </span>
                  <span className="mt-0.5 shrink-0 text-sm leading-none" aria-hidden="true">
                    {item.icon}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-wide ${vis.badgeCls}`}
                      >
                        {vis.badgeLabel}
                      </span>
                      {item.title && (
                        <span className="font-bold text-slate-100">
                          {item.title}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-95">
                      {item.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  const getDominanceBars = (report: MatchSimulationResult) => {
    const mid = report.zoneDuels.find((z) => z.zoneName === 'MIDFIELD');
    const left = report.zoneDuels.find((z) => z.zoneName === 'LEFT_FLANK');
    const right = report.zoneDuels.find((z) => z.zoneName === 'RIGHT_FLANK');
    const box = report.zoneDuels.find((z) => z.zoneName === 'PENALTY_BOX');

    const toShare = (homeVal: number, awayVal: number) => {
      const h = Math.max(1, homeVal);
      const a = Math.max(1, awayVal);
      const homePct = Math.round((h / (h + a)) * 100);
      return { homePct, awayPct: 100 - homePct };
    };

    return [
      {
        label: 'Lini Tengah',
        ...toShare(mid?.homeScore ?? 50, mid?.awayScore ?? 50),
      },
      {
        label: 'Sektor Sayap',
        ...toShare(
          (left?.homeScore ?? 50) + (right?.homeScore ?? 50),
          (left?.awayScore ?? 50) + (right?.awayScore ?? 50)
        ),
      },
      {
        label: 'Kotak Penalti',
        ...toShare(box?.homeScore ?? 50, box?.awayScore ?? 50),
      },
    ];
  };

  const getFullMatchStatsRows = (report: MatchSimulationResult) => {
    const ms = report.matchStats;
    if (!ms) return [];
    const h = ms.home;
    const a = ms.away;

    const toBarPct = (hVal: number, aVal: number) => {
      const total = hVal + aVal;
      if (total <= 0) return { homePct: 50, awayPct: 50 };
      const homePct = Math.round((hVal / total) * 100);
      return { homePct, awayPct: 100 - homePct };
    };

    return [
      {
        label: 'Penguasaan Bola',
        homeText: `${h.possession}%`,
        awayText: `${a.possession}%`,
        ...toBarPct(h.possession, a.possession),
      },
      {
        label: 'Total Peluang / Tembakan',
        homeText: `${h.shots}`,
        awayText: `${a.shots}`,
        ...toBarPct(h.shots, a.shots),
      },
      {
        label: 'Tembakan Tepat Sasaran',
        homeText: `${h.shotsOnTarget}`,
        awayText: `${a.shotsOnTarget}`,
        ...toBarPct(h.shotsOnTarget, a.shotsOnTarget),
      },
      {
        label: 'Peluang Emas',
        homeText: `${h.bigChances}`,
        awayText: `${a.bigChances}`,
        ...toBarPct(h.bigChances, a.bigChances),
      },
      {
        label: 'Penyelamatan Kiper',
        homeText: `${h.saves}`,
        awayText: `${a.saves}`,
        ...toBarPct(h.saves, a.saves),
      },
      {
        label: 'Tendangan Sudut',
        homeText: `${h.corners}`,
        awayText: `${a.corners}`,
        ...toBarPct(h.corners, a.corners),
      },
      {
        label: 'Pelanggaran',
        homeText: `${h.fouls}`,
        awayText: `${a.fouls}`,
        ...toBarPct(h.fouls, a.fouls),
      },
      {
        label: 'Offside',
        homeText: `${h.offsides}`,
        awayText: `${a.offsides}`,
        ...toBarPct(h.offsides, a.offsides),
      },
      {
        label: 'Kartu Kuning / Merah',
        homeText: `${h.yellowCards} / ${h.redCards}`,
        awayText: `${a.yellowCards} / ${a.redCards}`,
        ...toBarPct(
          h.yellowCards + h.redCards * 2,
          a.yellowCards + a.redCards * 2
        ),
      },
      {
        label: 'Akurasi Umpan',
        homeText: `${h.passAccuracy}%`,
        awayText: `${a.passAccuracy}%`,
        ...toBarPct(h.passAccuracy, a.passAccuracy),
      },
      ...(h.teamAggression !== undefined && a.teamAggression !== undefined
        ? [
            {
              label: 'Agresivitas Tim',
              homeText: `${h.teamAggression}`,
              awayText: `${a.teamAggression}`,
              ...toBarPct(h.teamAggression, a.teamAggression),
            },
          ]
        : []),
      ...(h.supporterFanaticism !== undefined &&
      a.supporterFanaticism !== undefined
        ? [
            {
              label: 'Fanatisme Suporter',
              homeText: `${h.supporterFanaticism}`,
              awayText: `${a.supporterFanaticism}`,
              ...toBarPct(h.supporterFanaticism, a.supporterFanaticism),
            },
          ]
        : []),
    ];
  };

  const hasWeek0Fixture = useMemo(
    () => fixtures.some((f) => f.matchweek === 0 || f.matchType === 'FRIENDLY'),
    [fixtures]
  );

  const minInspectWeek = hasWeek0Fixture ? 0 : 1;

  const heroHome = gamerFixtureThisWeek
    ? clubs[gamerFixtureThisWeek.homeClubId] ??
      (gamerFixtureThisWeek.externalOpponentClub?.club.id ===
      gamerFixtureThisWeek.homeClubId
        ? gamerFixtureThisWeek.externalOpponentClub.club
        : null)
    : null;
  const heroAway = gamerFixtureThisWeek
    ? clubs[gamerFixtureThisWeek.awayClubId] ??
      (gamerFixtureThisWeek.externalOpponentClub?.club.id ===
      gamerFixtureThisWeek.awayClubId
        ? gamerFixtureThisWeek.externalOpponentClub.club
        : null)
    : null;

  const heroPreMatchContext = useMemo(() => {
    if (!heroHome || !heroAway) return null;
    const rivalry = evaluateClubRivalry(heroHome, heroAway);
    const recentWins = (heroHome.recentForm ?? []).filter(
      (f) => f.result === 'W'
    ).length;
    const supporterImpact = computeMatchSupporterImpact({
      homeClubId: heroHome.id,
      homeClubName: heroHome.name,
      awayClubId: heroAway.id,
      awayClubName: heroAway.name,
      homeRecentWins: recentWins,
    });
    const homeForm = formations[heroHome.formationId];
    const homeStrat = strategies[heroHome.tacticId];
    const homeCoach = coaches[heroHome.coachId];
    const awayForm = formations[heroAway.formationId];
    const awayStrat = strategies[heroAway.tacticId];
    const awayCoach = coaches[heroAway.coachId];

    let atmosphereText = `${supporterImpact.homeProfile.stadiumName} siap bergemuruh bersama ${supporterImpact.homeProfile.ultrasGroup} saat ${heroHome.name} menjamu ${heroAway.name}.`;
    if (
      homeForm &&
      homeStrat &&
      homeCoach &&
      awayForm &&
      awayStrat &&
      awayCoach
    ) {
      const neutralStats: TeamMatchStatistics = {
        possession: 50,
        shots: 10,
        shotsOnTarget: 4,
        bigChances: 1,
        saves: 3,
        corners: 4,
        fouls: 10,
        offsides: 1,
        yellowCards: 1,
        redCards: 0,
        passAccuracy: 82,
        teamHarmony: 72,
        teamMorale: 70,
        teamAggression: 60,
        coachFormationMastery: 75,
        coachTacticMastery: 75,
        supporterFanaticism: supporterImpact.homeProfile.fanaticismIndex,
      };
      const homePhilosophy = evaluateClubPhilosophyAlignment({
        clubId: heroHome.id,
        clubName: heroHome.name,
        formation: homeForm,
        strategy: homeStrat,
        coach: homeCoach,
      });
      const awayPhilosophy = evaluateClubPhilosophyAlignment({
        clubId: heroAway.id,
        clubName: heroAway.name,
        formation: awayForm,
        strategy: awayStrat,
        coach: awayCoach,
      });
      atmosphereText = buildSupporterAtmosphereNarrative({
        homeClubName: heroHome.name,
        awayClubName: heroAway.name,
        supporterImpact,
        rivalry,
        homePhilosophy,
        awayPhilosophy,
        homeGoals: 0,
        awayGoals: 0,
        outcome: 'DRAW',
        homeStats: neutralStats,
        awayStats: neutralStats,
        homeStrategyId: heroHome.tacticId,
        awayStrategyId: heroAway.tacticId,
      }).preMatch;
    }

    return { rivalry, supporterImpact, atmosphereText };
    // Intentionally keyed on match identity & week so random phrasing stays stable during preview
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroHome?.id, heroAway?.id, currentWeek]);

  return (
    <div className="space-y-6 pb-4 sm:pb-0">
      {/* Inline Latest Gamer Match Report (shown in REPORTS mode) */}
      {viewMode === 'REPORTS' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-50">
                Laporan Pertandingan Terbaru
              </h2>
              <p className="text-xs text-slate-400">
                {gamerLastMatchReport
                  ? `${lastSimulatedWeek === 0 || gamerLastMatchReport.isFriendlyMatch ? 'Pra-Musim · Uji Coba' : `Pekan ${lastSimulatedWeek}`} · Ringkasan skor, statistik proporsional, linimasa momen, & rating pemain (1.0–10.0)`
                  : 'Belum ada pertandingan dimainkan musim ini. Klik tombol "Mainkan Laga" di bilah atas untuk memulai siaran 4 fase.'}
              </p>
            </div>
            {gamerLastMatchReport && (
              <button
                type="button"
                onClick={() => openMatchReport(gamerLastMatchReport)}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Buka Statistik &amp; Rating Lengkap</span>
              </button>
            )}
          </div>

          {gamerLastMatchReport && (
            <div className="space-y-4">
              {/* Scoreboard + Tactical Pill */}
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center justify-between gap-3">
                  <div className="flex flex-1 items-center justify-end gap-2 min-w-0 text-right">
                    <span
                      className={`truncate text-sm font-bold ${
                        gamerLastMatchReport.homeClubId === gamerClubId
                          ? 'text-emerald-300'
                          : 'text-slate-100'
                      }`}
                    >
                      {clubs[gamerLastMatchReport.homeClubId]?.name}
                    </span>
                    <ClubBadge
                      clubId={gamerLastMatchReport.homeClubId}
                      shortName={
                        clubs[gamerLastMatchReport.homeClubId]?.shortName ?? 'HOM'
                      }
                      size="md"
                    />
                  </div>
                  <div className="shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-4 py-1.5 font-mono text-xl font-extrabold text-white tabular-nums">
                    {gamerLastMatchReport.homeGoals} -{' '}
                    {gamerLastMatchReport.awayGoals}
                  </div>
                  <div className="flex flex-1 items-center gap-2 min-w-0 text-left">
                    <ClubBadge
                      clubId={gamerLastMatchReport.awayClubId}
                      shortName={
                        clubs[gamerLastMatchReport.awayClubId]?.shortName ?? 'AWY'
                      }
                      size="md"
                    />
                    <span
                      className={`truncate text-sm font-bold ${
                        gamerLastMatchReport.awayClubId === gamerClubId
                          ? 'text-emerald-300'
                          : 'text-slate-100'
                      }`}
                    >
                      {clubs[gamerLastMatchReport.awayClubId]?.name}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center justify-center gap-2">
                  {(() => {
                    const pill = getTacticStatusPill(gamerLastMatchReport);
                    return (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${pill.cls}`}
                      >
                        {pill.label}
                      </span>
                    );
                  })()}
                  {gamerLastMatchReport.motmPlayerName && (
                    <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                      ⭐ {gamerLastMatchReport.motmPlayerName} (
                      {(gamerLastMatchReport.motmRating ?? 7.5).toFixed(1)})
                    </span>
                  )}
                </div>
              </div>

              {/* Ulasan Utama Pertandingan (Editorial Dinamis + Reaksi Tribun) */}
              {renderEditorialCard(gamerLastMatchReport)}

              {/* Perbandingan Keselarasan Filosofi Klub */}
              {renderPhilosophyComparison(gamerLastMatchReport)}

              {/* Stats + Rich Chronological Timeline side by side */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {gamerLastMatchReport.matchStats && (
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                      <span>{clubs[gamerLastMatchReport.homeClubId]?.shortName}</span>
                      <span>Statistik Utama Laga</span>
                      <span>{clubs[gamerLastMatchReport.awayClubId]?.shortName}</span>
                    </div>
                    {getFullMatchStatsRows(gamerLastMatchReport)
                      .slice(0, 6)
                      .map((row) => (
                        <div key={`inline-${row.label}`} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="w-12 font-mono font-semibold text-emerald-300 tabular-nums">
                              {row.homeText}
                            </span>
                            <span className="text-slate-400">{row.label}</span>
                            <span className="w-12 text-right font-mono font-semibold text-sky-300 tabular-nums">
                              {row.awayText}
                            </span>
                          </div>
                          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="bg-emerald-500"
                              style={{ width: `${row.homePct}%` }}
                            />
                            <div
                              className="bg-sky-500"
                              style={{ width: `${row.awayPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {renderTimelineSection({
                  report: gamerLastMatchReport,
                  filter: inlineTimelineFilter,
                  onChangeFilter: setInlineTimelineFilter,
                  keyPrefix: 'inline-chrono',
                  scrollable: true,
                })}
              </div>
              {/* Ringkasan Pergantian Pemain (Inline di Laporan & Linimasa) */}
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Ringkasan Pergantian Pemain</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {gamerLastMatchReport.substitutions?.length ?? 0} Pergantian
                  </span>
                </div>
                {!gamerLastMatchReport.substitutions ||
                gamerLastMatchReport.substitutions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Tidak ada pergantian pemain pada pertandingan ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {gamerLastMatchReport.substitutions.map((sub, i) => {
                      const badge =
                        sub.reason === 'EARLY_FATIGUE'
                          ? {
                              cls: 'border-slate-500/50 bg-slate-800/80 text-slate-200',
                              label: "⚡ Stamina Babak 1 (12'–45')",
                            }
                          : sub.reason === 'INJURY'
                            ? {
                                cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
                                label: '🚑 Cedera',
                              }
                            : sub.reason === 'FATIGUE'
                              ? {
                                  cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
                                  label: '🔋 Kelelahan',
                                }
                              : {
                                  cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
                                  label: '🧠 Taktik',
                                };
                      return (
                        <div
                          key={`inline-sub-${sub.teamId}-${sub.playerInId}-${sub.minute}-${i}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-2 text-[11px]"
                        >
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-300 tabular-nums">
                              {sub.minute}&apos;
                            </span>
                            <span className="text-slate-400">
                              ({clubs[sub.teamId]?.shortName})
                            </span>
                            <span className="font-semibold text-emerald-300">
                              IN {sub.playerInName}
                            </span>
                            <span className="text-slate-500">/</span>
                            <span className="text-rose-300/90">
                              OUT {sub.playerOutName}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Statistik & Rating Pemain Laga Inline (11 Starter + Hingga 5 Pengganti) */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-200">
                  Statistik &amp; Rating Pemain Laga (Starter &amp; Pemain Pengganti)
                </h3>
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                  {[
                    {
                      clubId: gamerLastMatchReport.homeClubId,
                      label: 'Kandang',
                      lines: gamerLastMatchReport.homePlayerStats ?? [],
                    },
                    {
                      clubId: gamerLastMatchReport.awayClubId,
                      label: 'Tandang',
                      lines: gamerLastMatchReport.awayPlayerStats ?? [],
                    },
                  ].map(({ clubId, label, lines }) => {
                    const sorted = [...lines].sort((a, b) => {
                      if (a.isStarter !== b.isStarter) return a.isStarter ? -1 : 1;
                      return b.matchRating - a.matchRating;
                    });
                    const club = clubs[clubId];
                    return (
                      <div
                        key={`inline-pstat-${clubId}`}
                        className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-3 py-2 text-xs">
                          <div className="flex items-center gap-2">
                            <ClubBadge
                              clubId={clubId}
                              shortName={club?.shortName ?? 'CLB'}
                              size="sm"
                            />
                            <span className="font-bold text-slate-100">
                              {club?.name ?? clubId}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              ({label})
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {sorted.length} Pemain
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-slate-800/80 bg-slate-950 text-[10px] font-semibold text-slate-400">
                                <th className="px-2.5 py-2">Pemain</th>
                                <th className="px-1.5 py-2 text-center">Pos</th>
                                <th className="px-1.5 py-2 text-right">Mnt</th>
                                <th className="px-1.5 py-2 text-right">G</th>
                                <th className="px-1.5 py-2 text-right">A</th>
                                <th className="px-2 py-2 text-right">Rtg</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {sorted.map((line) => {
                                const ratingCls =
                                  line.matchRating >= 8.0
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : line.matchRating >= 7.0
                                      ? 'bg-sky-500/20 text-sky-300'
                                      : line.matchRating >= 6.0
                                        ? 'bg-slate-800 text-slate-200'
                                        : 'bg-rose-500/20 text-rose-300';
                                const isMotm =
                                  line.playerId === gamerLastMatchReport.motmPlayerId;
                                return (
                                  <tr
                                    key={`inline-line-${clubId}-${line.playerId}`}
                                    className={isMotm ? 'bg-amber-500/10' : ''}
                                  >
                                    <td className="px-2.5 py-1.5">
                                      <div className="flex flex-wrap items-center gap-1 min-w-[140px]">
                                        <span className="font-semibold text-slate-100">
                                          {isMotm ? '⭐ ' : ''}
                                          {line.playerName}
                                        </span>
                                        {line.subInMinute !== undefined && (
                                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                                            MASUK {line.subInMinute}&apos;
                                          </span>
                                        )}
                                        {line.subOutMinute !== undefined && (
                                          <span
                                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                                              line.subReason === 'EARLY_FATIGUE'
                                                ? 'bg-orange-500/20 text-orange-300'
                                                : 'bg-amber-500/20 text-amber-300'
                                            }`}
                                          >
                                            KELUAR {line.subOutMinute}&apos;
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-1.5 py-1.5 text-center font-mono text-slate-400">
                                      {line.assignedPos}
                                    </td>
                                    <td className="px-1.5 py-1.5 text-right font-mono text-slate-300 tabular-nums">
                                      {line.minutesPlayed}&apos;
                                    </td>
                                    <td className="px-1.5 py-1.5 text-right font-mono font-bold text-slate-100 tabular-nums">
                                      {line.goals > 0 ? line.goals : '-'}
                                    </td>
                                    <td className="px-1.5 py-1.5 text-right font-mono text-emerald-300 tabular-nums">
                                      {line.assists > 0 ? line.assists : '-'}
                                    </td>
                                    <td className="px-2 py-1.5 text-right">
                                      <span
                                        className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums ${ratingCls}`}
                                      >
                                        {line.matchRating.toFixed(1)}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {lastWeekMediaDigest && (
            <div className="space-y-4 border-t border-slate-800 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Newspaper className="h-4 w-4 shrink-0 text-amber-400" />
                  <h3 className="font-display text-base font-bold text-slate-50">
                    {lastWeekMediaDigest.editionTitle}
                  </h3>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {lastWeekMediaDigest.newsArticles.length} Berita ·{' '}
                  {lastWeekMediaDigest.socialFeed.length} Unggahan Medsos
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
                <div className="space-y-2.5 lg:col-span-7">
                  {lastWeekMediaDigest.newsArticles.map((article) => {
                    const isClubEvent =
                      article.categoryBadge === 'DINAMIKA KLUB' ||
                      article.categoryBadge === 'MOMEN LANGKA' ||
                      article.categoryBadge === 'KEJADIAN KUANTUM';
                    const displayBadge =
                      article.categoryBadge === 'KEJADIAN KUANTUM'
                        ? 'DINAMIKA KLUB'
                        : article.categoryBadge;
                    return (
                      <article
                        key={`arch-${article.id}`}
                        className={`space-y-1.5 rounded-xl border p-3.5 ${
                          isClubEvent
                            ? 'border-amber-400/55 bg-gradient-to-br from-amber-950/30 via-slate-950 to-violet-950/25'
                            : 'border-slate-800 bg-slate-950/75'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              isClubEvent
                                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                                : article.categoryBadge === 'KABAR KLUB ANDA'
                                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-800 text-slate-300'
                            }`}
                          >
                            {isClubEvent && (
                              <Zap className="h-3 w-3 shrink-0 text-amber-300" />
                            )}
                            <span>{displayBadge}</span>
                          </span>
                          <span className="text-slate-400">
                            {article.outletName}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-100">
                          {article.headline}
                        </h4>
                        <p className="text-xs leading-relaxed text-slate-300">
                          {article.summary}
                        </p>
                      </article>
                    );
                  })}
                </div>

                <div className="space-y-2.5 lg:col-span-5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span>Linimasa Medsos Pekan {lastWeekMediaDigest.matchweek}</span>
                  </div>
                  {lastWeekMediaDigest.socialFeed.slice(0, 6).map((post) => (
                    <article
                      key={`arch-soc-${post.id}`}
                      className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate font-bold text-slate-100">
                          {post.authorName}{' '}
                          <span className="font-normal text-slate-400">
                            {post.handle}
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {post.roleBadge}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {post.content}
                      </p>
                      <div className="flex items-center gap-4 font-mono text-[10px] text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-rose-300">
                          <Heart className="h-3 w-3 shrink-0" />
                          <span>{post.likes.toLocaleString('id-ID')}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Repeat2 className="h-3 w-3 shrink-0" />
                          <span>{post.reposts.toLocaleString('id-ID')}</span>
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1. Highlighted Hero Card: Pertandingan Klub Anda */}
      {viewMode !== 'REPORTS' && gamerFixtureThisWeek && heroHome && heroAway && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-emerald-400">
              {isSeasonFinished
                ? 'Pekan Terakhir · Musim Reguler Selesai'
                : currentWeek === 0 || gamerFixtureThisWeek.matchType === 'FRIENDLY'
                  ? 'Pertandingan Anda · Pra-Musim · Uji Coba'
                  : `Pertandingan Anda · Pekan ${currentWeek} dari 38`}
            </span>
            {gamerLastMatchReport && (
              <button
                type="button"
                onClick={() => openMatchReport(gamerLastMatchReport)}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>
                  Lihat Laporan Laga ({lastSimulatedWeek === 0 ? 'Pra-Musim' : `P${lastSimulatedWeek}`})
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            {/* Home Club */}
            <div className="flex flex-1 flex-col items-center text-center gap-2 min-w-0">
              <ClubBadge
                clubId={heroHome.id}
                shortName={heroHome.shortName}
                size="lg"
              />
              <div
                className={`truncate max-w-full font-display text-sm sm:text-lg font-bold ${
                  heroHome.id === gamerClubId
                    ? 'text-emerald-300'
                    : 'text-slate-100'
                }`}
              >
                {heroHome.name}
              </div>
              <span className="text-[11px] text-slate-500">Tuan Rumah</span>
              <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {formations[heroHome.formationId]?.name ?? '-'} ·{' '}
                {strategies[heroHome.tacticId]?.name ?? '-'}
              </span>
            </div>

            {/* Center Score / VS */}
            <div className="shrink-0 text-center px-2">
              {gamerFixtureThisWeek.played ? (
                <div className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-2.5 font-mono text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {gamerFixtureThisWeek.homeGoals} -{' '}
                  {gamerFixtureThisWeek.awayGoals}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-slate-950 px-5 py-2.5 font-display text-xl sm:text-2xl font-bold text-slate-400">
                  VS
                </div>
              )}
            </div>

            {/* Away Club */}
            <div className="flex flex-1 flex-col items-center text-center gap-2 min-w-0">
              <ClubBadge
                clubId={heroAway.id}
                shortName={heroAway.shortName}
                size="lg"
              />
              <div
                className={`truncate max-w-full font-display text-sm sm:text-lg font-bold ${
                  heroAway.id === gamerClubId
                    ? 'text-emerald-300'
                    : 'text-slate-100'
                }`}
              >
                {heroAway.name}
              </div>
              <span className="text-[11px] text-slate-500">Tamu</span>
              <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {formations[heroAway.formationId]?.name ?? '-'} ·{' '}
                {strategies[heroAway.tacticId]?.name ?? '-'}
              </span>
            </div>
          </div>

          {/* Kartu Pra-Pertandingan: Rivalitas & Atmosfer Stadion */}
          {heroPreMatchContext && (() => {
            const { rivalry, supporterImpact: previewImpact, atmosphereText } =
              heroPreMatchContext;
            const rMeta = rivalry.isRivalry
              ? getRivalryBadgeMeta(rivalry.intensity)
              : null;
            return (
              <div className="space-y-2.5">
                {rivalry.isRivalry && rMeta && (
                  <div
                    className={`rounded-xl border p-3.5 space-y-1.5 ${rMeta.cardCls}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${rMeta.badgeCls}`}
                      >
                        <Swords className="h-3.5 w-3.5" />
                        {rivalry.rivalryName}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        {rMeta.label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-100">
                      {rivalry.preMatchStory}
                    </p>
                  </div>
                )}

                <div className="space-y-2 rounded-xl border border-orange-500/25 bg-orange-950/15 px-3.5 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="inline-flex items-center gap-1 font-bold text-orange-300">
                        <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                        {previewImpact.homeProfile.stadiumName}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="truncate text-slate-300">
                        {previewImpact.homeProfile.ultrasGroup}
                      </span>
                      <span className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-200">
                        {previewImpact.homeProfile.tierLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] tabular-nums">
                      <span className="text-orange-300">
                        Atmosfer{' '}
                        <strong>
                          {previewImpact.effectiveMatchdayAtmosphere}
                        </strong>
                      </span>
                      <span className="text-emerald-300">
                        Kandang +{previewImpact.homeCrowdOvrBoost.toFixed(2)} OVR
                      </span>
                      {previewImpact.visitorIntimidationOvrPenalty > 0 && (
                        <span className="text-rose-300">
                          Tamu -
                          {previewImpact.visitorIntimidationOvrPenalty.toFixed(
                            2
                          )}{' '}
                          OVR
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] italic leading-relaxed text-orange-100/90">
                    &ldquo;{atmosphereText}&rdquo;
                  </p>
                </div>
              </div>
            );
          })()}

        </div>
      )}

      {/* 2. Compact Results / Schedule Browser (9 AI Matches per Week) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              {inspectWeek === 0
                ? 'Laga Uji Coba · Pra-Musim'
                : `Laga Liga Lainnya · Pekan ${inspectWeek}`}
            </h2>
            {inspectWeek === lastSimulatedWeek && lastWeekResults.length > 0 && (
              <p className="text-xs text-slate-400">
                Ketuk pertandingan mana saja untuk membuka laporan laga
              </p>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={inspectWeek <= minInspectWeek}
              onClick={() =>
                setInspectWeek((w) => Math.max(minInspectWeek, w - 1))
              }
              aria-label="Pekan sebelumnya"
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="w-16 text-center font-mono text-xs font-semibold text-slate-300 tabular-nums">
              {inspectWeek === 0 ? 'Pra-M' : `${inspectWeek} / 38`}
            </span>
            <button
              type="button"
              disabled={inspectWeek >= 38}
              onClick={() => setInspectWeek((w) => Math.min(38, w + 1))}
              aria-label="Pekan berikutnya"
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* If browsing a past week, also show gamer's match result row */}
        {inspectGamerFixture && inspectWeek !== currentWeek && (
          <button
            type="button"
            disabled={!findReportForFixture(inspectGamerFixture)}
            onClick={() => {
              const rep = findReportForFixture(inspectGamerFixture);
              if (rep) openMatchReport(rep);
            }}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-xs transition-colors hover:bg-emerald-950/50 disabled:cursor-default"
          >
            <div className="flex flex-1 items-center justify-end gap-2 min-w-0 text-right">
              <span
                className={`truncate font-semibold ${
                  inspectGamerFixture.homeClubId === gamerClubId
                    ? 'text-emerald-300'
                    : 'text-slate-100'
                }`}
              >
                {clubs[inspectGamerFixture.homeClubId]?.name ??
                  (inspectGamerFixture.externalOpponentClub?.club.id ===
                  inspectGamerFixture.homeClubId
                    ? inspectGamerFixture.externalOpponentClub.club.name
                    : '')}
              </span>
              <ClubBadge
                clubId={inspectGamerFixture.homeClubId}
                shortName={
                  clubs[inspectGamerFixture.homeClubId]?.shortName ??
                  (inspectGamerFixture.externalOpponentClub?.club.id ===
                  inspectGamerFixture.homeClubId
                    ? inspectGamerFixture.externalOpponentClub.club.shortName
                    : 'HOM')
                }
                size="sm"
              />
            </div>

            <div className="w-16 shrink-0 text-center font-mono text-sm font-bold text-white tabular-nums">
              {inspectGamerFixture.played
                ? `${inspectGamerFixture.homeGoals} - ${inspectGamerFixture.awayGoals}`
                : 'VS'}
            </div>

            <div className="flex flex-1 items-center gap-2 min-w-0 text-left">
              <ClubBadge
                clubId={inspectGamerFixture.awayClubId}
                shortName={
                  clubs[inspectGamerFixture.awayClubId]?.shortName ??
                  (inspectGamerFixture.externalOpponentClub?.club.id ===
                  inspectGamerFixture.awayClubId
                    ? inspectGamerFixture.externalOpponentClub.club.shortName
                    : 'AWY')
                }
                size="sm"
              />
              <span
                className={`truncate font-semibold ${
                  inspectGamerFixture.awayClubId === gamerClubId
                    ? 'text-emerald-300'
                    : 'text-slate-100'
                }`}
              >
                {clubs[inspectGamerFixture.awayClubId]?.name ??
                  (inspectGamerFixture.externalOpponentClub?.club.id ===
                  inspectGamerFixture.awayClubId
                    ? inspectGamerFixture.externalOpponentClub.club.name
                    : '')}
              </span>
            </div>
          </button>
        )}

        {/* 9 Compact 1-Line AI Match Rows */}
        <div className="divide-y divide-slate-800/70">
          {inspectAiFixtures.map((fix) => {
            const home = clubs[fix.homeClubId];
            const away = clubs[fix.awayClubId];
            const report = findReportForFixture(fix);
            const fixRivalry =
              home && away ? evaluateClubRivalry(home, away) : null;

            return (
              <button
                key={fix.id}
                type="button"
                disabled={!report}
                onClick={() => report && openMatchReport(report)}
                className={`flex min-h-[48px] w-full flex-col justify-center gap-1 px-2 py-2 text-xs transition-colors ${
                  report
                    ? 'rounded-lg hover:bg-slate-800/60'
                    : 'cursor-default'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex flex-1 items-center justify-end gap-2 min-w-0 text-right">
                    <span className="truncate font-medium text-slate-200">
                      {home?.name ?? fix.homeClubId}
                    </span>
                    {home && (
                      <ClubBadge
                        clubId={home.id}
                        shortName={home.shortName}
                        size="sm"
                      />
                    )}
                  </div>

                  <div className="w-16 shrink-0 text-center font-mono text-xs font-bold tabular-nums">
                    {fix.played ? (
                      <span className="rounded bg-slate-800 px-2 py-1 text-slate-100">
                        {fix.homeGoals} - {fix.awayGoals}
                      </span>
                    ) : (
                      <span className="text-slate-500">VS</span>
                    )}
                  </div>

                  <div className="flex flex-1 items-center gap-2 min-w-0 text-left">
                    {away && (
                      <ClubBadge
                        clubId={away.id}
                        shortName={away.shortName}
                        size="sm"
                      />
                    )}
                    <span className="truncate font-medium text-slate-200">
                      {away?.name ?? fix.awayClubId}
                    </span>
                  </div>
                </div>
                {fixRivalry?.isRivalry && (
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-300">
                      🔥 {fixRivalry.rivalryName}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SIMPLE MATCH REPORT MODAL                                           */}
      {/* =================================================================== */}
      {reportModalMatch && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setReportModalMatch(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base font-bold text-slate-100">
                  Laporan Pertandingan
                </h2>
                {(() => {
                  const pill = getTacticStatusPill(reportModalMatch);
                  return (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pill.cls}`}
                    >
                      {pill.label}
                    </span>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setReportModalMatch(null)}
                aria-label="Tutup Laporan"
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Big Scoreboard */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <div className="flex flex-1 flex-col items-center text-center gap-1.5 min-w-0">
                <ClubBadge
                  clubId={reportModalMatch.homeClubId}
                  shortName={
                    clubs[reportModalMatch.homeClubId]?.shortName ?? 'HOM'
                  }
                  size="lg"
                />
                <div className="truncate max-w-full text-xs sm:text-sm font-bold text-slate-100">
                  {clubs[reportModalMatch.homeClubId]?.name}
                </div>
              </div>

              <div className="shrink-0 px-3 text-center">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                  {reportModalMatch.homeGoals} - {reportModalMatch.awayGoals}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-emerald-400">
                  {reportModalMatch.outcome === 'HOME_WIN'
                    ? 'Menang Tuan Rumah'
                    : reportModalMatch.outcome === 'AWAY_WIN'
                      ? 'Menang Tamu'
                      : 'Imbang'}
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center text-center gap-1.5 min-w-0">
                <ClubBadge
                  clubId={reportModalMatch.awayClubId}
                  shortName={
                    clubs[reportModalMatch.awayClubId]?.shortName ?? 'AWY'
                  }
                  size="lg"
                />
                <div className="truncate max-w-full text-xs sm:text-sm font-bold text-slate-100">
                  {clubs[reportModalMatch.awayClubId]?.name}
                </div>
              </div>
            </div>

            {/* Team Harmony Comparison Bar */}
            {(() => {
              const homeClub = clubs[reportModalMatch.homeClubId];
              const awayClub = clubs[reportModalMatch.awayClubId];
              const homeComputed = computeOrganicTeamHarmony({
                coach: homeClub ? coaches[homeClub.coachId] : undefined,
                formation: homeClub ? formations[homeClub.formationId] : undefined,
                strategy: homeClub ? strategies[homeClub.tacticId] : undefined,
                quantumMatrix,
                evaluatedXI: reportModalMatch.homeEvaluatedXI ?? [],
              });
              const awayComputed = computeOrganicTeamHarmony({
                coach: awayClub ? coaches[awayClub.coachId] : undefined,
                formation: awayClub ? formations[awayClub.formationId] : undefined,
                strategy: awayClub ? strategies[awayClub.tacticId] : undefined,
                quantumMatrix,
                evaluatedXI: reportModalMatch.awayEvaluatedXI ?? [],
              });
              const homeScore = Math.round(
                reportModalMatch.matchStats?.home?.teamHarmony ?? homeComputed.score
              );
              const awayScore = Math.round(
                reportModalMatch.matchStats?.away?.teamHarmony ?? awayComputed.score
              );
              const getHarmonyLabel = (val: number) =>
                val >= 86
                  ? 'Sangat Harmonis'
                  : val >= 74
                    ? 'Harmonis'
                    : val >= 62
                      ? 'Cukup Selaras'
                      : 'Kurang Selaras';
              return (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400">
                        Harmoni Tim ({homeClub?.shortName ?? 'HOM'})
                      </div>
                      <div className="truncate font-semibold text-emerald-300">
                        {getHarmonyLabel(homeScore)}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                      {homeScore}/100
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-l border-slate-800 pl-2.5">
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400">
                        Harmoni Tim ({awayClub?.shortName ?? 'AWY'})
                      </div>
                      <div className="truncate font-semibold text-sky-300">
                        {getHarmonyLabel(awayScore)}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-bold text-sky-300 tabular-nums">
                      {awayScore}/100
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Coach Mastery & Club Aggression Comparison Strip */}
            {(() => {
              const homeClub = clubs[reportModalMatch.homeClubId];
              const awayClub = clubs[reportModalMatch.awayClubId];
              const homeCoach = homeClub ? coaches[homeClub.coachId] : undefined;
              const awayCoach = awayClub ? coaches[awayClub.coachId] : undefined;
              const homeStrat = homeClub ? strategies[homeClub.tacticId] : undefined;
              const awayStrat = awayClub ? strategies[awayClub.tacticId] : undefined;

              const homeFormMastery = Math.round(
                reportModalMatch.matchStats?.home?.coachFormationMastery ??
                  (homeCoach && homeClub
                    ? getCoachFormationMastery(homeCoach, homeClub.formationId)
                    : 65)
              );
              const homeTacMastery = Math.round(
                reportModalMatch.matchStats?.home?.coachTacticMastery ??
                  (homeCoach && homeClub
                    ? getCoachTacticMastery(homeCoach, homeClub.tacticId)
                    : 65)
              );
              const awayFormMastery = Math.round(
                reportModalMatch.matchStats?.away?.coachFormationMastery ??
                  (awayCoach && awayClub
                    ? getCoachFormationMastery(awayCoach, awayClub.formationId)
                    : 65)
              );
              const awayTacMastery = Math.round(
                reportModalMatch.matchStats?.away?.coachTacticMastery ??
                  (awayCoach && awayClub
                    ? getCoachTacticMastery(awayCoach, awayClub.tacticId)
                    : 65)
              );
              const homeAggro = Math.round(
                reportModalMatch.matchStats?.home?.teamAggression ??
                  (homeCoach && homeStrat
                    ? computeClubAggressionProfile(
                        homeCoach,
                        homeStrat,
                        reportModalMatch.homeEvaluatedXI ?? []
                      ).overallAggression
                    : 58)
              );
              const awayAggro = Math.round(
                reportModalMatch.matchStats?.away?.teamAggression ??
                  (awayCoach && awayStrat
                    ? computeClubAggressionProfile(
                        awayCoach,
                        awayStrat,
                        reportModalMatch.awayEvaluatedXI ?? []
                      ).overallAggression
                    : 58)
              );

              return (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-[11px]">
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-300">
                      Pelatih &amp; Agresivitas ({homeClub?.shortName ?? 'HOM'})
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-slate-400">
                      <span>
                        Formasi:{' '}
                        <strong className="text-emerald-300">{homeFormMastery}%</strong>
                      </span>
                      <span>
                        Taktik:{' '}
                        <strong className="text-sky-300">{homeTacMastery}%</strong>
                      </span>
                      <span>
                        Agresi:{' '}
                        <strong className="text-amber-300">{homeAggro}</strong>
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1 border-l border-slate-800 pl-2.5">
                    <div className="font-semibold text-slate-300">
                      Pelatih &amp; Agresivitas ({awayClub?.shortName ?? 'AWY'})
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-slate-400">
                      <span>
                        Formasi:{' '}
                        <strong className="text-emerald-300">{awayFormMastery}%</strong>
                      </span>
                      <span>
                        Taktik:{' '}
                        <strong className="text-sky-300">{awayTacMastery}%</strong>
                      </span>
                      <span>
                        Agresi:{' '}
                        <strong className="text-amber-300">{awayAggro}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Supporter Fanaticism & Stadium Atmosphere Impact Strip */}
            {reportModalMatch.supporterImpact && (
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-orange-500/30 bg-orange-950/15 px-3.5 py-2.5 text-[11px] sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    <span className="font-bold text-orange-200">
                      {reportModalMatch.supporterImpact.homeProfile.stadiumName}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="truncate text-slate-300">
                      {reportModalMatch.supporterImpact.homeProfile.ultrasGroup}
                    </span>
                    <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-300">
                      {reportModalMatch.supporterImpact.homeProfile.tierLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Moral kandang: menang{' '}
                    <span className="font-mono text-emerald-300">
                      +{reportModalMatch.supporterImpact.homeWinMoraleBonus.toFixed(1)}
                    </span>{' '}
                    · kalah{' '}
                    <span className="font-mono text-rose-300">
                      -{reportModalMatch.supporterImpact.homeLossMoralePenalty.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="rounded-lg border border-orange-500/35 bg-slate-950 px-2 py-0.5 font-bold text-orange-300">
                    Atmosfer {reportModalMatch.supporterImpact.effectiveMatchdayAtmosphere}/100
                  </span>
                  <span className="text-emerald-300">
                    +{reportModalMatch.supporterImpact.homeCrowdOvrBoost.toFixed(2)} OVR
                  </span>
                  {reportModalMatch.supporterImpact.visitorIntimidationOvrPenalty > 0 && (
                    <span className="text-rose-300">
                      Tamu -{reportModalMatch.supporterImpact.visitorIntimidationOvrPenalty.toFixed(2)} OVR
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Sub-tab Switcher: Ringkasan Laga vs Statistik Pemain */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setReportModalTab('SUMMARY')}
                className={`min-h-[48px] rounded-lg px-3 text-xs font-bold transition-colors ${
                  reportModalTab === 'SUMMARY'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Ringkasan Laga
              </button>
              <button
                type="button"
                onClick={() => setReportModalTab('PLAYER_STATS')}
                className={`min-h-[48px] rounded-lg px-3 text-xs font-bold transition-colors ${
                  reportModalTab === 'PLAYER_STATS'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Statistik Pemain
              </button>
            </div>

            {reportModalTab === 'PLAYER_STATS' ? (
              <div className="space-y-4">
                {[
                  {
                    clubId: reportModalMatch.homeClubId,
                    label: 'Tuan Rumah',
                    lines: reportModalMatch.homePlayerStats ?? [],
                  },
                  {
                    clubId: reportModalMatch.awayClubId,
                    label: 'Tamu',
                    lines: reportModalMatch.awayPlayerStats ?? [],
                  },
                ].map(({ clubId, label, lines }) => {
                  const club = clubs[clubId];
                  const sortedLines: PlayerMatchStatLine[] = [...lines].sort(
                    (a, b) => {
                      if (a.isStarter !== b.isStarter) return a.isStarter ? -1 : 1;
                      if (!a.isStarter && !b.isStarter) {
                        return (a.subInMinute ?? 90) - (b.subInMinute ?? 90);
                      }
                      return b.matchRating - a.matchRating;
                    }
                  );
                  return (
                    <div
                      key={`stats-table-${clubId}`}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70"
                    >
                      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <ClubBadge
                            clubId={clubId}
                            shortName={club?.shortName ?? 'CLB'}
                            size="sm"
                          />
                          <span className="text-xs font-bold text-slate-100">
                            {club?.name ?? clubId}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            ({label})
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {sortedLines.length} Pemain Turun
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-[11px]">
                          <thead>
                            <tr className="border-b border-slate-800/80 bg-slate-950 text-[10px] font-semibold text-slate-400">
                              <th className="px-2.5 py-2">Pemain</th>
                              <th className="px-1.5 py-2 text-center">Pos</th>
                              <th className="px-1.5 py-2 text-right">Mnt</th>
                              <th className="px-1.5 py-2 text-right">G</th>
                              <th className="px-1.5 py-2 text-right">A</th>
                              <th className="px-1.5 py-2 text-right">Tmb</th>
                              <th className="px-1.5 py-2 text-right">Dl/Sv</th>
                              <th className="px-1.5 py-2 text-center" title="Intersep / Sapuan / Blok / Sweeper">
                                Def
                              </th>
                              <th className="px-1.5 py-2 text-center">Krt</th>
                              <th className="px-1.5 py-2 text-right">Mrl</th>
                              <th className="px-1.5 py-2 text-right">Rtg</th>
                              <th className="px-2 py-2 text-right">OVR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {sortedLines.map((line) => {
                              const ratingCls =
                                line.matchRating >= 8.0
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : line.matchRating >= 7.0
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : line.matchRating >= 6.0
                                      ? 'bg-slate-800 text-slate-200'
                                      : 'bg-rose-500/20 text-rose-300';
                              const ovrCls =
                                line.ovrDelta >= 0.005
                                  ? 'text-emerald-300'
                                  : line.ovrDelta <= -0.005
                                    ? 'text-rose-300'
                                    : 'text-slate-500';
                              const isMotm =
                                line.playerId === reportModalMatch.motmPlayerId;
                              const playerDefActions = reportModalMatch.matchEvents.reduce(
                                (acc, ev) => {
                                  if (ev.playerId !== line.playerId) return acc;
                                  if (ev.type === 'INTERCEPT') acc.i += 1;
                                  else if (ev.type === 'CLEARANCE') acc.s += 1;
                                  else if (ev.type === 'SHOT_BLOCKED') acc.b += 1;
                                  else if (ev.type === 'GK_SWEEPER_RUSH') acc.sw += 1;
                                  else if (ev.type === 'BLUNDER') acc.bl = true;
                                  return acc;
                                },
                                { i: 0, s: 0, b: 0, sw: 0, bl: false }
                              );
                              return (
                                <tr
                                  key={`${clubId}-${line.playerId}`}
                                  className={
                                    isMotm ? 'bg-amber-500/10' : 'hover:bg-slate-900/50'
                                  }
                                >
                                  <td className="px-2.5 py-2">
                                    <div className="flex items-center gap-1.5 min-w-[130px]">
                                      <span className="truncate font-semibold text-slate-100">
                                        {isMotm ? '⭐ ' : ''}
                                        {line.playerName}
                                      </span>
                                      {playerDefActions.bl && (
                                        <span
                                          title="Melakukan blunder fatal"
                                          className="rounded bg-red-700/85 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-red-50"
                                        >
                                          BL
                                        </span>
                                      )}
                                      {line.isCaptain && (
                                        <span className="rounded bg-amber-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                                          C
                                        </span>
                                      )}
                                      {line.isViceCaptain && (
                                        <span className="rounded bg-sky-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                                          VC
                                        </span>
                                      )}
                                      {line.subInMinute !== undefined && (
                                        <span
                                          title={
                                            line.subReason === 'EARLY_FATIGUE'
                                              ? 'Masuk lebih awal (gantikan pemain kelelahan awal)'
                                              : 'Masuk sebagai pemain pengganti'
                                          }
                                          className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300"
                                        >
                                          <ArrowUpRight className="h-2.5 w-2.5" />
                                          MASUK {line.subInMinute}&apos;
                                        </span>
                                      )}
                                      {line.subOutMinute !== undefined && (
                                        <span
                                          title={
                                            line.subReason === 'EARLY_FATIGUE'
                                              ? 'Pergantian cepat: kelelahan sejak awal laga'
                                              : line.subReason === 'INJURY'
                                                ? 'Diganti karena cedera'
                                                : line.subReason === 'FATIGUE'
                                                  ? 'Diganti karena kelelahan'
                                                  : 'Diganti (taktik)'
                                          }
                                          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                                            line.subReason === 'EARLY_FATIGUE'
                                              ? 'bg-orange-500/20 text-orange-300'
                                              : 'bg-amber-500/20 text-amber-300'
                                          }`}
                                        >
                                          <ArrowDownRight className="h-2.5 w-2.5" />
                                          KELUAR {line.subOutMinute}&apos;
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-1.5 py-2 text-center font-mono text-slate-400">
                                    {line.assignedPos}
                                  </td>
                                  <td className="px-1.5 py-2 text-right font-mono text-slate-300 tabular-nums">
                                    {line.minutesPlayed}&apos;
                                  </td>
                                  <td className="px-1.5 py-2 text-right font-mono font-bold text-slate-100 tabular-nums">
                                    {line.goals > 0 ? line.goals : '-'}
                                  </td>
                                  <td className="px-1.5 py-2 text-right font-mono text-emerald-300 tabular-nums">
                                    {line.assists > 0 ? line.assists : '-'}
                                  </td>
                                  <td className="px-1.5 py-2 text-right font-mono text-slate-300 tabular-nums">
                                    {line.assignedPos === 'GK'
                                      ? '-'
                                      : `${line.shotsOnTarget}/${line.shots}`}
                                  </td>
                                  <td className="px-1.5 py-2 text-right font-mono text-slate-300 tabular-nums">
                                    {line.assignedPos === 'GK'
                                      ? `${line.saves} Sv`
                                      : line.keyDuelsWon}
                                  </td>
                                  <td className="px-1.5 py-2 text-center font-mono text-[10px] tabular-nums">
                                    {playerDefActions.i +
                                      playerDefActions.s +
                                      playerDefActions.b +
                                      playerDefActions.sw ===
                                    0 ? (
                                      <span className="text-slate-600">-</span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                                        {playerDefActions.i > 0 && (
                                          <span className="rounded bg-teal-500/20 px-1">
                                            {playerDefActions.i}I
                                          </span>
                                        )}
                                        {playerDefActions.s > 0 && (
                                          <span className="rounded bg-teal-500/20 px-1">
                                            {playerDefActions.s}S
                                          </span>
                                        )}
                                        {playerDefActions.b > 0 && (
                                          <span className="rounded bg-emerald-500/20 px-1">
                                            {playerDefActions.b}B
                                          </span>
                                        )}
                                        {playerDefActions.sw > 0 && (
                                          <span className="rounded bg-indigo-500/25 px-1 text-indigo-200">
                                            {playerDefActions.sw}W
                                          </span>
                                        )}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-1.5 py-2 text-center">
                                    <span className="inline-flex items-center gap-0.5">
                                      {line.yellowCard && (
                                        <span className="inline-block h-2.5 w-1.5 rounded-[1px] bg-amber-400" />
                                      )}
                                      {line.redCard && (
                                        <span className="inline-block h-2.5 w-1.5 rounded-[1px] bg-rose-500" />
                                      )}
                                      {!line.yellowCard && !line.redCard && (
                                        <span className="text-slate-600">-</span>
                                      )}
                                    </span>
                                  </td>
                                  {(() => {
                                    const morale = players[line.playerId]?.morale ?? 68;
                                    const moraleCls =
                                      morale >= 78
                                        ? 'text-emerald-300'
                                        : morale >= 58
                                          ? 'text-slate-300'
                                          : 'text-rose-300';
                                    return (
                                      <td
                                        className={`px-1.5 py-2 text-right font-mono font-semibold tabular-nums ${moraleCls}`}
                                      >
                                        {morale}
                                      </td>
                                    );
                                  })()}
                                  <td className="px-1.5 py-2 text-right">
                                    <span
                                      className={`inline-block rounded px-1.5 py-0.5 font-mono font-bold tabular-nums ${ratingCls}`}
                                    >
                                      {line.matchRating.toFixed(1)}
                                    </span>
                                  </td>
                                  <td
                                    className={`px-2 py-2 text-right font-mono font-semibold tabular-nums ${ovrCls}`}
                                  >
                                    {line.ovrDelta > 0 ? '+' : ''}
                                    {line.ovrDelta.toFixed(2)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <>

            {/* Ulasan Utama Pertandingan (Editorial Dinamis + Reaksi Tribun) */}
            {renderEditorialCard(reportModalMatch)}

            {/* Pemain Terbaik Laga (MOTM) */}
            {reportModalMatch.motmPlayerName && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs">
                <span className="font-semibold text-amber-200">
                  Pemain Terbaik Laga
                </span>
                <span className="font-bold text-amber-300">
                  ⭐ {reportModalMatch.motmPlayerName} (
                  {(reportModalMatch.motmRating ?? 7.5).toFixed(1)})
                </span>
              </div>
            )}

            {/* Daftar Pemain Terbaik Laga (Rating 1.0 - 10.0) */}
            {(reportModalMatch.homeEvaluatedXI?.length > 0 ||
              reportModalMatch.awayEvaluatedXI?.length > 0) && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Rating Pemain Terbaik Laga
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Skala 1.0 – 10.0
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {[
                    ...(reportModalMatch.homeEvaluatedXI ?? []).map((slot) => ({
                      slot,
                      teamId: reportModalMatch.homeClubId,
                    })),
                    ...(reportModalMatch.awayEvaluatedXI ?? []).map((slot) => ({
                      slot,
                      teamId: reportModalMatch.awayClubId,
                    })),
                  ]
                    .sort(
                      (a, b) =>
                        (b.slot.matchRating ?? 6.0) - (a.slot.matchRating ?? 6.0)
                    )
                    .slice(0, 6)
                    .map(({ slot, teamId }, idx) => {
                      const rating = slot.matchRating ?? 6.0;
                      const ratingCls =
                        rating >= 8.0
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : rating >= 7.0
                            ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                            : rating >= 6.0
                              ? 'border-slate-700 bg-slate-800 text-slate-200'
                              : 'border-rose-500/40 bg-rose-500/15 text-rose-300';
                      const isMotm =
                        slot.player.id === reportModalMatch.motmPlayerId;
                      return (
                        <div
                          key={`${teamId}-${slot.player.id}-${idx}`}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                            isMotm
                              ? 'border-amber-500/40 bg-amber-500/10'
                              : 'border-slate-800/80 bg-slate-900/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="w-4 shrink-0 font-mono text-[10px] font-bold text-slate-500">
                              {idx + 1}.
                            </span>
                            <span className="shrink-0 rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
                              {slot.assignedPos}
                            </span>
                            <span className="truncate font-semibold text-slate-100">
                              {isMotm ? '⭐ ' : ''}
                              {slot.player.name}
                            </span>
                            {(slot.isCaptain || slot.isViceCaptain) && (
                              <span
                                className={`shrink-0 rounded px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none ${
                                  slot.isCaptain
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'bg-sky-400 text-slate-950'
                                }`}
                              >
                                {slot.isCaptain ? 'C' : 'VC'}
                              </span>
                            )}
                            <span className="shrink-0 text-[10px] text-slate-400">
                              ({clubs[teamId]?.shortName})
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${ratingCls}`}
                          >
                            {rating.toFixed(1)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Perbandingan Keselarasan Filosofi Klub */}
            {renderPhilosophyComparison(reportModalMatch)}

            {/* Rich Color-Coded Chronological Timeline with Filter Pills */}
            {renderTimelineSection({
              report: reportModalMatch,
              filter: modalTimelineFilter,
              onChangeFilter: setModalTimelineFilter,
              keyPrefix: 'modal-chrono',
            })}

            {/* Statistik Lengkap Pertandingan (10 Kategori) */}
            {reportModalMatch.matchStats && (
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>{clubs[reportModalMatch.homeClubId]?.shortName}</span>
                  <span>Statistik Pertandingan</span>
                  <span>{clubs[reportModalMatch.awayClubId]?.shortName}</span>
                </div>
                {getFullMatchStatsRows(reportModalMatch).map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="w-14 font-mono font-semibold text-emerald-300 tabular-nums">
                        {row.homeText}
                      </span>
                      <span className="text-center text-slate-400">
                        {row.label}
                      </span>
                      <span className="w-14 text-right font-mono font-semibold text-sky-300 tabular-nums">
                        {row.awayText}
                      </span>
                    </div>
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="bg-emerald-500"
                        style={{ width: `${row.homePct}%` }}
                      />
                      <div
                        className="bg-sky-500"
                        style={{ width: `${row.awayPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 3 Simple Dominance Comparison Bars */}
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs font-semibold text-slate-300">
                Dominasi Wilayah Lapangan
              </div>
              {getDominanceBars(reportModalMatch).map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                      {bar.homePct}%
                    </span>
                    <span className="text-slate-400">{bar.label}</span>
                    <span className="font-mono font-semibold text-sky-300 tabular-nums">
                      {bar.awayPct}%
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="bg-emerald-500"
                      style={{ width: `${bar.homePct}%` }}
                    />
                    <div
                      className="bg-sky-500"
                      style={{ width: `${bar.awayPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Goalscorers */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">
                Pencetak Gol
              </h3>
              {reportModalMatch.goals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Pertandingan berakhir tanpa gol.
                </p>
              ) : (
                <div className="space-y-2">
                  {reportModalMatch.goals.map((g, i) => (
                    <div
                      key={`${g.scorerId}-${g.minute}-${i}`}
                      className="space-y-1 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="w-7 shrink-0 font-mono font-bold text-slate-400 tabular-nums">
                            {g.minute}&apos;
                          </span>
                          <span className="font-semibold text-slate-100">
                            {g.scorerName}
                          </span>
                          {g.assistName && (
                            <span className="text-[11px] text-emerald-300/90">
                              (assist: {g.assistName})
                            </span>
                          )}
                          <span className="text-slate-400">
                            ({clubs[g.teamId]?.shortName})
                          </span>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {g.isPenalty ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                              ⚽ Penalti
                            </span>
                          ) : g.isOwnGoal ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                              ⚠️ Gol Bunuh Diri
                            </span>
                          ) : g.goalTypeLabel ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                              {g.goalTypeLabel}
                            </span>
                          ) : null}
                          {g.isQuantumTunneling && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                              ⚡ Gol Kejutan
                            </span>
                          )}
                        </div>
                      </div>
                      {g.narrative && (
                        <p className="pl-9 text-[11px] leading-relaxed text-slate-400">
                          {g.narrative}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Substitutions Summary */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">
                Pergantian Pemain
              </h3>
              {!reportModalMatch.substitutions ||
              reportModalMatch.substitutions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tidak ada pergantian pemain pada laga ini.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {reportModalMatch.substitutions.map((sub, i) => {
                    const reasonCls =
                      sub.reason === 'EARLY_FATIGUE'
                        ? 'border-slate-500/50 bg-slate-800/80 text-slate-200'
                        : sub.reason === 'INJURY'
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          : sub.reason === 'FATIGUE'
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            : 'border-sky-500/40 bg-sky-500/15 text-sky-300';
                    const reasonText =
                      sub.reason === 'EARLY_FATIGUE'
                        ? "⚡ Stamina Babak 1 (12'–45')"
                        : sub.reason === 'INJURY'
                          ? '🚑 Cedera'
                          : sub.reason === 'FATIGUE'
                            ? '🔋 Kelelahan'
                            : '🧠 Taktik';
                    return (
                      <div
                        key={`${sub.teamId}-${sub.playerInId}-${sub.minute}-${i}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span className="font-mono font-bold text-slate-400 tabular-nums">
                            {sub.minute}&apos;
                          </span>
                          <span className="text-slate-400">
                            ({clubs[sub.teamId]?.shortName})
                          </span>
                          <span className="font-semibold text-emerald-300">
                            IN ↑ {sub.playerInName}
                          </span>
                          <span className="text-slate-500">gantikan</span>
                          <span className="text-rose-300/90">
                            OUT ↓ {sub.playerOutName}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${reasonCls}`}
                        >
                          {reasonText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bookings & Injuries */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">
                Kartu &amp; Cedera
              </h3>
              {reportModalMatch.events.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tidak ada kartu maupun cedera pada laga ini.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {reportModalMatch.events.map((ev, i) => (
                    <div
                      key={`${ev.playerId}-${ev.type}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {ev.type === 'INJURY' ? (
                          <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        ) : ev.type === 'RED_CARD' ? (
                          <span className="h-3 w-2 shrink-0 rounded-[2px] bg-rose-500" />
                        ) : (
                          <span className="h-3 w-2 shrink-0 rounded-[2px] bg-amber-400" />
                        )}
                        <span className="truncate font-medium text-slate-100">
                          {ev.playerName}
                        </span>
                        <span className="text-slate-400">
                          ({clubs[ev.teamId]?.shortName})
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium">
                        {ev.type === 'INJURY' ? (
                          <span className="text-rose-300">
                            Cedera {ev.injuryWeeks ?? 1} pkn
                            {ev.injurySource === 'OPPONENT_FOUL' && ev.causedByTeamId
                              ? ` (tekel ${clubs[ev.causedByTeamId]?.shortName ?? 'lawan'})`
                              : ev.injurySource === 'MATCH_STRAIN'
                                ? ' (otot)'
                                : ''}
                          </span>
                        ) : ev.type === 'RED_CARD' ? (
                          <span className="inline-flex items-center gap-1 text-rose-300">
                            <ShieldAlert className="h-3 w-3" />
                            Kartu Merah
                          </span>
                        ) : (
                          <span className="text-amber-300">
                            Kartu Kuning
                            {ev.suspendedNextWeek ? ' (Skors 1 pkn)' : ''}
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
              </>
            )}

            <button
              type="button"
              onClick={() => setReportModalMatch(null)}
              className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Tutup Laporan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
