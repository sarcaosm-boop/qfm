// src/components/ScheduleSimulationTab.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  HeartPulse,
  Play,
  ShieldAlert,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { MatchSimulationResult } from '../engine/quantumEngine';
import { ClubState, Fixture } from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { PrimaryCtaButton } from './PrimaryCtaButton';

interface ScheduleSimulationTabProps {
  currentWeek: number;
  gamerClubId: string;
  clubs: Record<string, ClubState>;
  fixtures: Fixture[];
  lastWeekResults: MatchSimulationResult[];
  onSimulateCurrentWeek: () => void;
  onEnterOffseason: () => void;
}

export const ScheduleSimulationTab: React.FC<ScheduleSimulationTabProps> = ({
  currentWeek,
  gamerClubId,
  clubs,
  fixtures,
  lastWeekResults,
  onSimulateCurrentWeek,
  onEnterOffseason,
}) => {
  const [inspectWeek, setInspectWeek] = useState<number>(currentWeek);
  const [reportModalMatch, setReportModalMatch] =
    useState<MatchSimulationResult | null>(null);
  const autoOpenNextResultRef = useRef(false);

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

  // Open gamer's match report automatically right after clicking "Mainkan Pekan Ini"
  useEffect(() => {
    if (!autoOpenNextResultRef.current || lastWeekResults.length === 0) return;
    autoOpenNextResultRef.current = false;
    const gamerRes =
      lastWeekResults.find(
        (r) => r.homeClubId === gamerClubId || r.awayClubId === gamerClubId
      ) ?? lastWeekResults[0];
    if (gamerRes) {
      setReportModalMatch(gamerRes);
    }
  }, [lastWeekResults, gamerClubId]);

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

  const handlePlayWeek = () => {
    autoOpenNextResultRef.current = true;
    onSimulateCurrentWeek();
  };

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
    ];
  };

  const heroHome = gamerFixtureThisWeek
    ? clubs[gamerFixtureThisWeek.homeClubId]
    : null;
  const heroAway = gamerFixtureThisWeek
    ? clubs[gamerFixtureThisWeek.awayClubId]
    : null;

  return (
    <div className="space-y-6 pb-24 sm:pb-0">
      {/* 1. Highlighted Hero Card: Pertandingan Klub Anda */}
      {gamerFixtureThisWeek && heroHome && heroAway && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-emerald-400">
              {isSeasonFinished
                ? 'Pekan Terakhir · Musim Reguler Selesai'
                : `Pertandingan Anda · Pekan ${currentWeek} dari 38`}
            </span>
            {gamerLastMatchReport && (
              <button
                type="button"
                onClick={() => setReportModalMatch(gamerLastMatchReport)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Lihat Laporan Laga (P{lastSimulatedWeek})</span>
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
            </div>
          </div>

          {/* Primary Desktop Action */}
          <div className="hidden justify-center pt-1 sm:flex">
            {isSeasonFinished ? (
              <PrimaryCtaButton
                label="Masuk Akhir Musim"
                variant="amber"
                icon={<Trophy className="h-4 w-4" />}
                showArrow
                onClick={onEnterOffseason}
              />
            ) : (
              <PrimaryCtaButton
                label={
                  currentWeek === 38
                    ? 'Mainkan Pekan 38 (Terakhir)'
                    : 'Mainkan Pekan Ini'
                }
                icon={<Play className="h-4 w-4" />}
                showArrow
                onClick={handlePlayWeek}
              />
            )}
          </div>
        </div>
      )}

      {/* 2. Compact Results / Schedule Browser (9 AI Matches per Week) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              Laga Liga Lainnya · Pekan {inspectWeek}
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
              disabled={inspectWeek <= 1}
              onClick={() => setInspectWeek((w) => Math.max(1, w - 1))}
              aria-label="Pekan sebelumnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="w-16 text-center font-mono text-xs font-semibold text-slate-300 tabular-nums">
              {inspectWeek} / 38
            </span>
            <button
              type="button"
              disabled={inspectWeek >= 38}
              onClick={() => setInspectWeek((w) => Math.min(38, w + 1))}
              aria-label="Pekan berikutnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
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
              if (rep) setReportModalMatch(rep);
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
                {clubs[inspectGamerFixture.homeClubId]?.name}
              </span>
              <ClubBadge
                clubId={inspectGamerFixture.homeClubId}
                shortName={
                  clubs[inspectGamerFixture.homeClubId]?.shortName ?? 'HOM'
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
                  clubs[inspectGamerFixture.awayClubId]?.shortName ?? 'AWY'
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
                {clubs[inspectGamerFixture.awayClubId]?.name}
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

            return (
              <button
                key={fix.id}
                type="button"
                disabled={!report}
                onClick={() => report && setReportModalMatch(report)}
                className={`flex min-h-[46px] w-full items-center justify-between gap-2 px-2 py-2 text-xs transition-colors ${
                  report
                    ? 'rounded-lg hover:bg-slate-800/60'
                    : 'cursor-default'
                }`}
              >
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky Mobile Bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
        {isSeasonFinished ? (
          <PrimaryCtaButton
            label="Masuk Akhir Musim"
            variant="amber"
            icon={<Trophy className="h-4 w-4" />}
            showArrow
            fullWidth
            onClick={onEnterOffseason}
          />
        ) : (
          <PrimaryCtaButton
            label={
              currentWeek === 38
                ? 'Mainkan Pekan 38 (Terakhir)'
                : 'Mainkan Pekan Ini'
            }
            icon={<Play className="h-4 w-4" />}
            showArrow
            fullWidth
            onClick={handlePlayWeek}
          />
        )}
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
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-5"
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
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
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

            {/* Pemain Terbaik Laga (MOTM) */}
            {reportModalMatch.motmPlayerName && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs">
                <span className="font-semibold text-amber-200">
                  ⭐ Pemain Terbaik Laga
                </span>
                <span className="font-bold text-amber-300">
                  {reportModalMatch.motmPlayerName}
                </span>
              </div>
            )}

            {/* Varied Match Narrative */}
            {reportModalMatch.narrative && (
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                <h3 className="font-display text-base font-extrabold leading-snug text-white">
                  {reportModalMatch.narrative.headline}
                </h3>
                <div className="space-y-2 rounded-xl border border-slate-800/80 bg-slate-900/70 p-3">
                  <p className="text-xs leading-relaxed text-slate-200">
                    {reportModalMatch.narrative.summary}
                  </p>
                  <p className="border-t border-slate-800/80 pt-2 text-xs leading-relaxed text-emerald-300">
                    {reportModalMatch.narrative.tacticalNote}
                  </p>
                </div>
                {reportModalMatch.narrative.highlights.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Sorotan Momen Kunci
                    </div>
                    <ul className="space-y-1.5">
                      {reportModalMatch.narrative.highlights.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-200"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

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
                <div className="space-y-1.5">
                  {reportModalMatch.goals.map((g, i) => (
                    <div
                      key={`${g.scorerId}-${g.minute}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs"
                    >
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
                      {g.isQuantumTunneling && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                          <Zap className="h-3 w-3" />
                          Gol Kejutan
                        </span>
                      )}
                    </div>
                  ))}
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

            <button
              type="button"
              onClick={() => setReportModalMatch(null)}
              className="min-h-[44px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Tutup Laporan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
