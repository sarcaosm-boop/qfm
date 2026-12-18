// src/components/ScheduleSimulationTab.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  HeartPulse,
  Play,
  RefreshCw,
  ShieldAlert,
  Trophy,
  X,
} from 'lucide-react';
import {
  Coach,
  Formation,
  MatchSimulationResult,
  Player,
  PlayerMatchStatLine,
  QuantumMatrix,
  Strategy,
  computeClubAggressionProfile,
  getCoachFormationMastery,
  getCoachTacticMastery,
} from '../engine/quantumEngine';
import {
  ClubState,
  Fixture,
  buildChronologicalMatchHighlights,
  computeOrganicTeamHarmony,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { PrimaryCtaButton } from './PrimaryCtaButton';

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
  onSimulateCurrentWeek: () => void;
  onEnterOffseason: () => void;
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
  onSimulateCurrentWeek,
  onEnterOffseason,
  viewMode = 'ALL',
}) => {
  const [inspectWeek, setInspectWeek] = useState<number>(currentWeek);
  const [reportModalMatch, setReportModalMatch] =
    useState<MatchSimulationResult | null>(null);
  const [reportModalTab, setReportModalTab] = useState<'SUMMARY' | 'PLAYER_STATS'>(
    'SUMMARY'
  );
  const autoOpenNextResultRef = useRef(false);

  const openMatchReport = (match: MatchSimulationResult) => {
    setReportModalTab('SUMMARY');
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

  // Open gamer's match report automatically right after clicking "Mainkan Pekan Ini"
  useEffect(() => {
    if (!autoOpenNextResultRef.current || lastWeekResults.length === 0) return;
    autoOpenNextResultRef.current = false;
    const gamerRes =
      lastWeekResults.find(
        (r) => r.homeClubId === gamerClubId || r.awayClubId === gamerClubId
      ) ?? lastWeekResults[0];
    if (gamerRes) {
      openMatchReport(gamerRes);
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
                  ? `Pekan ${lastSimulatedWeek} · Ringkasan skor, statistik proporsional, linimasa momen, & rating pemain (1.0–10.0)`
                  : 'Belum ada pertandingan dimainkan musim ini. Klik "Mainkan Pekan Ini" di bar atas untuk memulai laga.'}
              </p>
            </div>
            {gamerLastMatchReport && (
              <button
                type="button"
                onClick={() => openMatchReport(gamerLastMatchReport)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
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

              {/* Stats + Chronological Timeline side by side */}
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

                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Linimasa Momen Kunci</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      1&apos; – 90&apos;
                    </span>
                  </div>
                  {(() => {
                    const chrono = buildChronologicalMatchHighlights(
                      gamerLastMatchReport,
                      clubs
                    );
                    if (chrono.length === 0) {
                      return (
                        <p className="text-xs text-slate-500">
                          Tidak ada kejadian menonjol pada laga ini.
                        </p>
                      );
                    }
                    return (
                      <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                        {chrono.map((item, idx) => (
                          <li
                            key={`inline-chrono-${idx}`}
                            className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-200"
                          >
                            <span className="w-6 shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                              {item.minute}&apos;
                            </span>
                            <span className="shrink-0">{item.icon}</span>
                            <span className="min-w-0 flex-1">{item.text}</span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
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
                : `Pertandingan Anda · Pekan ${currentWeek} dari 38`}
            </span>
            {gamerLastMatchReport && (
              <button
                type="button"
                onClick={() => openMatchReport(gamerLastMatchReport)}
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
                onClick={() => report && openMatchReport(report)}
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
      {viewMode !== 'REPORTS' && (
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
      )}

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

            {/* Sub-tab Switcher: Ringkasan Laga vs Statistik Pemain */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setReportModalTab('SUMMARY')}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-colors ${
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
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-colors ${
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
                                          title="Masuk sebagai pemain pengganti"
                                          className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1 py-0.5 font-mono text-[9px] font-bold text-emerald-300"
                                        >
                                          <ArrowUpRight className="h-2.5 w-2.5" />
                                          {line.subInMinute}&apos;
                                        </span>
                                      )}
                                      {line.subOutMinute !== undefined && (
                                        <span
                                          title={
                                            line.subReason === 'INJURY'
                                              ? 'Diganti karena cedera'
                                              : line.subReason === 'FATIGUE'
                                                ? 'Diganti karena kelelahan'
                                                : 'Diganti (taktik)'
                                          }
                                          className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-300"
                                        >
                                          <ArrowDownRight className="h-2.5 w-2.5" />
                                          {line.subOutMinute}&apos;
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

            {/* Varied Match Narrative + Sorotan Momen Kunci Berurutan (1'-90') */}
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
                {(() => {
                  const chrono = buildChronologicalMatchHighlights(
                    reportModalMatch,
                    clubs
                  );
                  if (chrono.length > 0) {
                    return (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          <span>Sorotan Momen Kunci Berurutan</span>
                          <span className="font-mono text-slate-500">1&apos; – 90&apos;</span>
                        </div>
                        <ul className="space-y-1.5">
                          {chrono.map((item, idx) => {
                            const catCls =
                              item.category === 'GOAL'
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                                : item.category === 'SUB'
                                  ? 'border-sky-500/35 bg-sky-500/10 text-sky-200'
                                  : item.category === 'INJURY'
                                    ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                                    : item.category === 'CARD'
                                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                                      : 'border-violet-500/35 bg-violet-500/10 text-violet-200';
                            return (
                              <li
                                key={`chrono-${item.minute}-${item.category}-${idx}`}
                                className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed ${catCls}`}
                              >
                                <span className="w-7 shrink-0 font-mono text-[11px] font-extrabold text-white tabular-nums">
                                  {item.minute}&apos;
                                </span>
                                <span className="shrink-0" aria-hidden="true">
                                  {item.icon}
                                </span>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  {item.title && (
                                    <div className="font-semibold text-slate-100">
                                      {item.title}
                                    </div>
                                  )}
                                  <div>{item.text}</div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  }
                  if (reportModalMatch.narrative && reportModalMatch.narrative.highlights.length > 0) {
                    return (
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
                    );
                  }
                  return null;
                })()}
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
                      sub.reason === 'INJURY'
                        ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                        : sub.reason === 'FATIGUE'
                          ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                          : 'border-sky-500/35 bg-sky-500/15 text-sky-300';
                    const reasonText =
                      sub.reason === 'INJURY'
                        ? 'Cedera'
                        : sub.reason === 'FATIGUE'
                          ? 'Kelelahan'
                          : 'Taktik';
                    return (
                      <div
                        key={`${sub.teamId}-${sub.playerInId}-${sub.minute}-${i}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs"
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
                            ↑ {sub.playerInName}
                          </span>
                          <span className="text-slate-500">gantikan</span>
                          <span className="text-rose-300/90">
                            ↓ {sub.playerOutName}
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
