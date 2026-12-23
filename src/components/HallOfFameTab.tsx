// src/components/HallOfFameTab.tsx

import React, { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  History,
  Medal,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ClubState,
  LeagueHistoryState,
} from '../engine/seasonEngine';
import type { ClubHonourRecord } from '../engine/awardsAndReadinessEngine';
import type { DynastyLedger } from '../types/dynastyLedger';
import { ClubBadge } from './ClubBadge';

export type HallOfFameMode =
  | 'COMBINED'
  | 'STATS_ARCHIVE_ONLY'
  | 'WORLD_HOF'
  | 'CLUB_HOF';

interface HallOfFameTabProps {
  currentSeason: number;
  gamerClubId: string;
  clubs: Record<string, ClubState>;
  leagueHistory: LeagueHistoryState;
  mode?: HallOfFameMode;
  clubHonours?: ClubHonourRecord[];
  dynastyLedger?: DynastyLedger;
}

type HofSubTab =
  | 'SEASON_ARCHIVE'
  | 'ALL_TIME_RECORDS'
  | 'CLUB_SEASON'
  | 'CLUB_ALL_TIME';

export const HallOfFameTab: React.FC<HallOfFameTabProps> = ({
  currentSeason,
  gamerClubId,
  clubs,
  leagueHistory,
  mode = 'COMBINED',
  clubHonours = [],
  dynastyLedger,
}) => {
  const defaultTab: HofSubTab =
    mode === 'WORLD_HOF'
      ? 'ALL_TIME_RECORDS'
      : mode === 'CLUB_HOF'
        ? 'CLUB_ALL_TIME'
        : 'SEASON_ARCHIVE';
  const [subTab, setSubTab] = useState<HofSubTab>(defaultTab);
  const sortedSeasons = useMemo(
    () =>
      [...leagueHistory.seasonArchives].sort((a, b) => b.season - a.season),
    [leagueHistory.seasonArchives]
  );

  const [selectedSeason, setSelectedSeason] = useState<number>(
    sortedSeasons[0]?.season ?? 1
  );

  const allClubsSorted = useMemo(() => {
    return Object.values(clubs).sort((a, b) => {
      if (a.isGamer !== b.isGamer) return a.isGamer ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [clubs]);

  const [selectedClubId, setSelectedClubId] = useState<string>(
    gamerClubId || allClubsSorted[0]?.id || ''
  );

  const activeArchive = useMemo(() => {
    if (sortedSeasons.length === 0) return null;
    return (
      sortedSeasons.find((s) => s.season === selectedSeason) ?? sortedSeasons[0]
    );
  }, [sortedSeasons, selectedSeason]);

  const selectedClub = clubs[selectedClubId] ?? allClubsSorted[0];
  const selectedClubSeasons = useMemo(() => {
    if (!selectedClub) return [];
    return [...(leagueHistory.clubSeasonHistory[selectedClub.id] ?? [])].sort(
      (a, b) => b.season - a.season
    );
  }, [leagueHistory.clubSeasonHistory, selectedClub]);

  const selectedClubAllTime = selectedClub
    ? leagueHistory.clubAllTimeRecords[selectedClub.id]
    : undefined;

  const selectedClubLegends = useMemo(() => {
    if (!selectedClubAllTime) return [];
    return Object.values(selectedClubAllTime.legendsByPlayerId)
      .sort((a, b) => {
        if (b.contributionScore !== a.contributionScore) {
          return b.contributionScore - a.contributionScore;
        }
        return b.apps - a.apps;
      })
      .slice(0, 15);
  }, [selectedClubAllTime]);

  const allTimeClubTable = useMemo(() => {
    return Object.values(leagueHistory.clubAllTimeRecords).sort((a, b) => {
      if (b.titles !== a.titles) return b.titles - a.titles;
      if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
      return b.totalGf - b.totalGa - (a.totalGf - a.totalGa);
    });
  }, [leagueHistory.clubAllTimeRecords]);

  const rec = leagueHistory.allTimeLeagueRecords;

  return (
    <div className="space-y-5 pb-20 sm:pb-0">
      {/* Header & Mode-Scoped Sub-Tab Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 font-display text-lg font-extrabold text-amber-300 sm:text-xl">
              <Trophy className="h-5 w-5 text-amber-400" />
              <span>
                {mode === 'STATS_ARCHIVE_ONLY'
                  ? 'Arsip Tabel Statistik Musiman'
                  : mode === 'WORLD_HOF'
                    ? 'World Hall of Fame'
                    : mode === 'CLUB_HOF'
                      ? 'Club Hall of Fame & Trophy Room'
                      : 'Hall of Fame & Penghargaan Permanen'}
              </span>
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {mode === 'STATS_ARCHIVE_ONLY'
                ? 'Arsip statistik mentah dan rekap performa per musim kompetisi.'
                : mode === 'WORLD_HOF'
                  ? 'Rekor sepanjang masa seluruh liga, pemenang penghargaan tahunan, dan legenda pensiun lintas klub.'
                  : mode === 'CLUB_HOF'
                    ? 'Lemari trofi klub, top skor dan penampilan sepanjang masa klub, serta legenda internal klub.'
                    : 'Arsip kejuaraan, peraih penghargaan individu & klub, rekor sepanjang masa, serta legenda seluruh 20 klub.'}
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs font-semibold text-slate-300">
            {sortedSeasons.length} Musim Terarsip · Musim Berjalan #{currentSeason}
          </span>
        </div>

        {mode === 'CLUB_HOF' && clubHonours.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-2.5">
            {clubHonours.slice(0, 8).map((h) => (
              <span
                key={h.id}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-200"
              >
                <Trophy className="h-3 w-3 shrink-0 text-amber-400" />
                <span>
                  M{h.season}: {h.label}
                </span>
              </span>
            ))}
          </div>
        )}

        <div
          className={`grid gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1 ${
            mode === 'COMBINED'
              ? 'grid-cols-2 lg:grid-cols-4'
              : mode === 'STATS_ARCHIVE_ONLY'
                ? 'hidden'
                : 'grid-cols-2'
          }`}
        >
          {(mode === 'COMBINED' || mode === 'STATS_ARCHIVE_ONLY') && (
            <button
              type="button"
              onClick={() => setSubTab('SEASON_ARCHIVE')}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                subTab === 'SEASON_ARCHIVE'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>Liga Per Musim</span>
            </button>
          )}
          {(mode === 'COMBINED' || mode === 'WORLD_HOF') && (
            <>
              <button
                type="button"
                onClick={() => setSubTab('ALL_TIME_RECORDS')}
                className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  subTab === 'ALL_TIME_RECORDS'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Crown className="h-3.5 w-3.5 shrink-0" />
                <span>Rekor All-Time Liga</span>
              </button>
              {mode === 'WORLD_HOF' && (
                <button
                  type="button"
                  onClick={() => setSubTab('SEASON_ARCHIVE')}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                    subTab === 'SEASON_ARCHIVE'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  <span>Pemenang Tahunan</span>
                </button>
              )}
            </>
          )}
          {(mode === 'COMBINED' || mode === 'CLUB_HOF') && (
            <>
              <button
                type="button"
                onClick={() => setSubTab('CLUB_ALL_TIME')}
                className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  subTab === 'CLUB_ALL_TIME'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>Trofi &amp; Legenda Klub</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('CLUB_SEASON')}
                className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  subTab === 'CLUB_SEASON'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <History className="h-3.5 w-3.5 shrink-0" />
                <span>Rekap Klub / Musim</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: LIGA PER MUSIM & PENGHARGAAN */}
      {subTab === 'SEASON_ARCHIVE' && (
        <div className="space-y-5">
          {!activeArchive ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center space-y-3">
              <Trophy className="mx-auto h-10 w-10 text-amber-400/70" />
              <h2 className="font-display text-base font-bold text-slate-100">
                Belum Ada Arsip Musim Selesai
              </h2>
              <p className="mx-auto max-w-md text-xs text-slate-400 leading-relaxed">
                Selesaikan Pekan 38 pada Musim {currentSeason} dan masuk ke tahap Akhir Musim untuk mengarsipkan juara liga, peraih penghargaan individu, Team of the Season (Best XI), serta trofi klub.
              </p>
              {(leagueHistory.currentSeasonBiggestWin ||
                leagueHistory.currentSeasonHighestScoring) && (
                <div className="mx-auto mt-3 grid max-w-xl grid-cols-1 gap-2 sm:grid-cols-2 text-left">
                  {leagueHistory.currentSeasonBiggestWin && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                      <div className="text-[10px] font-bold uppercase text-emerald-400">
                        Kemenangan Terbesar Musim Ini
                      </div>
                      <div className="mt-1 font-semibold text-slate-100">
                        {leagueHistory.currentSeasonBiggestWin.homeShortName}{' '}
                        {leagueHistory.currentSeasonBiggestWin.homeGoals} -{' '}
                        {leagueHistory.currentSeasonBiggestWin.awayGoals}{' '}
                        {leagueHistory.currentSeasonBiggestWin.awayShortName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Pekan {leagueHistory.currentSeasonBiggestWin.week}
                      </div>
                    </div>
                  )}
                  {leagueHistory.currentSeasonHighestScoring && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                      <div className="text-[10px] font-bold uppercase text-amber-400">
                        Laga Skor Terbesar Musim Ini
                      </div>
                      <div className="mt-1 font-semibold text-slate-100">
                        {leagueHistory.currentSeasonHighestScoring.homeShortName}{' '}
                        {leagueHistory.currentSeasonHighestScoring.homeGoals} -{' '}
                        {leagueHistory.currentSeasonHighestScoring.awayGoals}{' '}
                        {leagueHistory.currentSeasonHighestScoring.awayShortName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Pekan {leagueHistory.currentSeasonHighestScoring.week} ·{' '}
                        {leagueHistory.currentSeasonHighestScoring.totalGoals} Gol
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Season Selector Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">
                  Pilih Musim:
                </span>
                {sortedSeasons.map((arch) => (
                  <button
                    key={`arch-btn-${arch.season}`}
                    type="button"
                    onClick={() => setSelectedSeason(arch.season)}
                    className={`min-h-[48px] rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                      activeArchive.season === arch.season
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    Musim {arch.season}
                  </button>
                ))}
              </div>

              {/* Podium Top 4 */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-amber-500/45 bg-gradient-to-br from-amber-950/50 to-slate-900 p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                    <span>🏆 JUARA LIGA</span>
                    <span className="font-mono">
                      {activeArchive.champion.pts} Poin
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ClubBadge
                      clubId={activeArchive.champion.clubId}
                      shortName={activeArchive.champion.shortName}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-extrabold text-white">
                        {activeArchive.champion.clubName}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {activeArchive.champion.won}M ·{' '}
                        {activeArchive.champion.drawn}S ·{' '}
                        {activeArchive.champion.lost}K (
                        {activeArchive.champion.gf}-{activeArchive.champion.ga})
                      </div>
                    </div>
                  </div>
                </div>

                {[
                  { label: '🥈 Runner-Up (#2)', data: activeArchive.runnerUp },
                  { label: '🥉 Peringkat 3', data: activeArchive.thirdPlace },
                  { label: '⭐ Zona Top 4 (#4)', data: activeArchive.fourthPlace },
                ].map((posItem) => (
                  <div
                    key={posItem.label}
                    className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                      <span>{posItem.label}</span>
                      <span className="font-mono text-slate-200">
                        {posItem.data.pts} Poin
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ClubBadge
                        clubId={posItem.data.clubId}
                        shortName={posItem.data.shortName}
                        size="md"
                      />
                      <div className="truncate font-display text-sm font-bold text-slate-100">
                        {posItem.data.clubName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Individual & Club Awards Grid */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Penghargaan Individu Musim {activeArchive.season}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {[
                      {
                        title: 'Player of the Season',
                        accent: 'text-amber-300',
                        award: activeArchive.awards.ballonDor,
                      },
                      {
                        title: 'Golden Boot',
                        accent: 'text-emerald-300',
                        award: activeArchive.awards.goldenBoot,
                      },
                      {
                        title: 'Playmaker',
                        accent: 'text-sky-300',
                        award: activeArchive.awards.playmaker,
                      },
                      {
                        title: 'Golden Glove',
                        accent: 'text-teal-300',
                        award: activeArchive.awards.goldenGlove,
                      },
                      {
                        title: 'Best Defender',
                        accent: 'text-indigo-300',
                        award: activeArchive.awards.defenderOfSeason,
                      },
                      {
                        title: 'Midfielder of the Season',
                        accent: 'text-violet-300',
                        award: activeArchive.awards.midfielderOfSeason,
                      },
                      {
                        title: 'Young Player',
                        accent: 'text-lime-300',
                        award: activeArchive.awards.youngPlayerOfSeason,
                      },
                    ].map(({ title, accent, award }) => (
                      <div
                        key={title}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1.5"
                      >
                        <div className={`text-[10px] font-bold uppercase ${accent}`}>
                          {title}
                        </div>
                        <div className="truncate text-sm font-bold text-white">
                          {award.playerName}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {award.clubName} · {award.primaryPos}
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {award.secondaryStatText}
                        </div>
                        {typeof award.appearances === 'number' && (
                          <div className="inline-flex items-center rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                            {award.appearances}/{award.totalSeasonMatches ?? 38}{' '}
                            Laga • {award.minutesPlayed ?? award.appearances * 80}{' '}
                            Menit
                          </div>
                        )}
                        {award.qualificationNote && (
                          <p className="text-[10px] leading-snug text-slate-400">
                            {award.qualificationNote}
                          </p>
                        )}
                      </div>
                    ))}
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-rose-300">
                        Manager of the Season
                      </div>
                      <div className="truncate text-sm font-bold text-white">
                        {activeArchive.awards.managerOfSeason.coachName}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {activeArchive.awards.managerOfSeason.clubName}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {activeArchive.awards.managerOfSeason.detail}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Club Awards & Match Highlights */}
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Penghargaan Klub Musim {activeArchive.season}
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {[
                        {
                          label: '⚡ Serangan Terbaik',
                          item: activeArchive.awards.clubAwards.bestAttack,
                        },
                        {
                          label: '🛡️ Pertahanan Terbaik',
                          item: activeArchive.awards.clubAwards.bestDefense,
                        },
                        {
                          label: '🤝 Fair Play Award',
                          item: activeArchive.awards.clubAwards.fairPlay,
                        },
                        {
                          label: '🚀 Kejutan Musim Ini',
                          item: activeArchive.awards.clubAwards.overachiever,
                        },
                      ].map(({ label, item }) => (
                        <div
                          key={label}
                          className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1"
                        >
                          <div className="text-[11px] font-bold text-amber-300">
                            {label}
                          </div>
                          <div className="flex items-center gap-2">
                            <ClubBadge
                              clubId={item.clubId}
                              shortName={item.shortName}
                              size="sm"
                            />
                            <span className="truncate text-xs font-bold text-slate-100">
                              {item.clubName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {item.metricText}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Team of the Season (Best XI) */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-slate-100">
                        Team of the Season (Best XI · 1-4-3-3)
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        Musim {activeArchive.season}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {activeArchive.awards.teamOfTheSeason.map((slot, idx) => (
                        <div
                          key={`${slot.playerId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`w-8 shrink-0 rounded px-1 py-0.5 text-center font-mono text-[10px] font-bold ${
                                slot.roleLine === 'GK'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : slot.roleLine === 'DEF'
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : slot.roleLine === 'MID'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {slot.primaryPos}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-slate-100">
                                {slot.playerName}
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {slot.shortName} · {slot.statSummary}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                            {slot.avgRating.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {activeArchive.awards.ballonDorTop5 &&
                activeArchive.awards.ballonDorTop5.length > 0 && (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-amber-300">
                        5 Besar Ballon d&apos;Or Musim {activeArchive.season}
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        Skor Performa Terpadu
                      </span>
                    </div>
                    <div className="divide-y divide-slate-800/70">
                      {activeArchive.awards.ballonDorTop5.map((cand, idx) => (
                        <div
                          key={`${cand.playerId}-${idx}`}
                          className="flex items-center justify-between gap-2 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`w-6 shrink-0 font-mono font-extrabold ${
                                idx === 0 ? 'text-amber-300' : 'text-slate-400'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-slate-100">
                                {cand.playerName}{' '}
                                <span className="text-[10px] font-normal text-slate-400">
                                  ({cand.primaryPos})
                                </span>
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {cand.clubName} · {cand.statLine}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                            {cand.indexScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </>
          )}
        </div>
      )}

      {/* SUB-TAB 2: REKOR ALL-TIME LIGA */}
      {subTab === 'ALL_TIME_RECORDS' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: 'Poin Tertinggi 1 Musim',
                value: rec.mostPointsInSeason
                  ? `${rec.mostPointsInSeason.value} Poin`
                  : '-',
                sub: rec.mostPointsInSeason
                  ? `${rec.mostPointsInSeason.clubName} (Musim ${rec.mostPointsInSeason.season})`
                  : 'Menunggu musim selesai',
                icon: <Crown className="h-4 w-4 text-amber-400" />,
              },
              {
                label: 'Kemenangan Terbanyak 1 Musim',
                value: rec.mostWinsInSeason
                  ? `${rec.mostWinsInSeason.value} Menang`
                  : '-',
                sub: rec.mostWinsInSeason
                  ? `${rec.mostWinsInSeason.clubName} (Musim ${rec.mostWinsInSeason.season})`
                  : 'Menunggu musim selesai',
                icon: <Flame className="h-4 w-4 text-emerald-400" />,
              },
              {
                label: 'Gol Terbanyak 1 Musim',
                value: rec.mostGoalsInSeason
                  ? `${rec.mostGoalsInSeason.value} Gol`
                  : '-',
                sub: rec.mostGoalsInSeason
                  ? `${rec.mostGoalsInSeason.clubName} (Musim ${rec.mostGoalsInSeason.season})`
                  : 'Menunggu musim selesai',
                icon: <Sparkles className="h-4 w-4 text-sky-400" />,
              },
              {
                label: 'Kebobolan Paling Sedikit 1 Musim',
                value: rec.fewestConcededInSeason
                  ? `${rec.fewestConcededInSeason.value} Gol`
                  : '-',
                sub: rec.fewestConcededInSeason
                  ? `${rec.fewestConcededInSeason.clubName} (Musim ${rec.fewestConcededInSeason.season})`
                  : 'Menunggu musim selesai',
                icon: <Shield className="h-4 w-4 text-teal-400" />,
              },
              {
                label: 'Kemenangan Terbesar All-Time',
                value: rec.biggestWin
                  ? `${rec.biggestWin.homeShortName} ${rec.biggestWin.homeGoals}-${rec.biggestWin.awayGoals} ${rec.biggestWin.awayShortName}`
                  : '-',
                sub: rec.biggestWin
                  ? `Selisih ${rec.biggestWin.margin} gol · M${rec.biggestWin.season} P${rec.biggestWin.week}`
                  : 'Belum ada laga dimainkan',
                icon: <Medal className="h-4 w-4 text-amber-300" />,
              },
              {
                label: 'Laga Skor Terbesar All-Time',
                value: rec.highestScoringMatch
                  ? `${rec.highestScoringMatch.homeShortName} ${rec.highestScoringMatch.homeGoals}-${rec.highestScoringMatch.awayGoals} ${rec.highestScoringMatch.awayShortName}`
                  : '-',
                sub: rec.highestScoringMatch
                  ? `Total ${rec.highestScoringMatch.totalGoals} gol · M${rec.highestScoringMatch.season} P${rec.highestScoringMatch.week}`
                  : 'Belum ada laga dimainkan',
                icon: <Star className="h-4 w-4 text-rose-400" />,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{card.label}</span>
                  {card.icon}
                </div>
                <div className="font-mono text-lg font-extrabold text-white">
                  {card.value}
                </div>
                <div className="text-[11px] text-slate-400">{card.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                title: 'All-Time Top Skor Liga',
                unit: 'Gol',
                rows: rec.topScorers,
                accent: 'text-amber-300',
              },
              {
                title: 'All-Time Top Assist Liga',
                unit: 'Assist',
                rows: rec.topAssisters,
                accent: 'text-sky-300',
              },
              {
                title: 'All-Time Clean Sheet Kiper',
                unit: 'CS',
                rows: rec.topCleanSheets,
                accent: 'text-emerald-300',
              },
              {
                title: "Kolektor Ballon d'Or Liga",
                unit: 'Trofi',
                rows: rec.topBallonDor,
                accent: 'text-amber-400',
              },
            ].map((board) => (
              <div
                key={board.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3"
              >
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {board.title}
                </h3>
                {board.rows.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Catatan leaderboard all-time akan terkunci setiap akhir musim.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {board.rows.slice(0, 8).map((entry, idx) => (
                      <div
                        key={`${board.title}-${entry.playerId}`}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="w-5 shrink-0 font-mono font-bold text-slate-500">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-100">
                              {entry.playerName}
                            </div>
                            <div className="truncate text-[10px] text-slate-400">
                              {entry.primaryPos} · {entry.lastClubName}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-mono font-bold tabular-nums ${board.accent}`}
                        >
                          {entry.value} {board.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {(() => {
            const milestones = [
              ...(leagueHistory.allTimeHallOfFameMilestones ??
                leagueHistory.seasonSyncState?.hallOfFame ??
                []),
            ].sort((a, b) => b.season - a.season || b.matchweek - a.matchweek);
            return (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-amber-300">
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>Momen Bersejarah Liga (Hall of Fame Milestones)</span>
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {milestones.length} Catatan
                  </span>
                </div>
                {milestones.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada penghargaan akhir musim, hat-trick, performa rating 9.6+, atau kemenangan selisih 4+ gol yang tercatat.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {milestones.slice(0, 12).map((ms) => (
                      <div
                        key={ms.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-amber-300">
                            {ms.title}
                          </div>
                          <div className="truncate font-bold text-slate-100">
                            {ms.holderName} ·{' '}
                            <span className="font-medium text-slate-400">
                              {ms.clubName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            {ms.valueLabel}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-400 tabular-nums">
                          M{ms.season} P{ms.matchweek}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {dynastyLedger && (
            <div className="space-y-4">
              {Object.keys(dynastyLedger.allTimeRecords).length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-amber-300">
                      <Crown className="h-4 w-4 text-amber-400" />
                      <span>Rekor Sepanjang Masa Liga (Dynasty Ledger)</span>
                    </h2>
                    <span className="font-mono text-[10px] text-slate-400">
                      {Object.keys(dynastyLedger.allTimeRecords).length}/10 Kategori Tercatat
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.values(dynastyLedger.allTimeRecords).map((entry) => (
                      <div
                        key={entry.recordKey}
                        className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          {entry.label}
                        </div>
                        <div className="mt-1 font-mono text-base font-extrabold text-amber-300">
                          {entry.displayValue}
                        </div>
                        <div className="mt-0.5 truncate font-semibold text-white">
                          {entry.holderName}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {entry.clubName} · {entry.seasonLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dynastyLedger.retiredLegends.length > 0 && (
                <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/95 p-4 space-y-3">
                  <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-emerald-300">
                    <Star className="h-4 w-4 text-emerald-400" />
                    <span>Legenda Pensiun Lintas Klub</span>
                  </h2>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {dynastyLedger.retiredLegends.slice(0, 12).map((leg) => (
                      <div
                        key={leg.playerId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-bold text-white">
                              {leg.name}
                            </span>
                            {leg.isWorldLegend && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                Dunia
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {leg.position} · {leg.primaryClubName} · Pensiun {leg.retiredSeason} (Usia {leg.retiredAge})
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono text-[10px] text-emerald-300">
                          <div>{leg.careerStats.apps} Laga</div>
                          <div>
                            {leg.careerStats.goals}G {leg.careerStats.assists}A · {leg.careerStats.trophies}🏆
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3 & 4 CLUB SELECTOR */}
      {(subTab === 'CLUB_SEASON' || subTab === 'CLUB_ALL_TIME') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-center gap-3 min-w-0">
              {selectedClub && (
                <ClubBadge
                  clubId={selectedClub.id}
                  shortName={selectedClub.shortName}
                  size="md"
                />
              )}
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">
                  Filter Klub (20 Klub Liga)
                </div>
                <div className="truncate font-display text-sm font-bold text-slate-100">
                  {selectedClub?.name}
                  {selectedClub?.isGamer ? ' (Klub Anda)' : ''}
                </div>
              </div>
            </div>

            <select
              value={selectedClub?.id ?? ''}
              onChange={(e) => setSelectedClubId(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none sm:w-72"
            >
              {allClubsSorted.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.isGamer ? ' ★ (Klub Anda)' : ''}
                </option>
              ))}
            </select>
          </div>

          {subTab === 'CLUB_SEASON' && selectedClub && (
            <div className="space-y-4">
              {/* Club Trophy Cabinet */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-amber-300">
                  Lemari Trofi {selectedClub.name} (
                  {(selectedClub.trophyCabinet ?? []).length})
                </h3>
                {(selectedClub.trophyCabinet ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada trofi maupun penghargaan akhir musim yang diraih klub ini.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(selectedClub.trophyCabinet ?? []).map((t, i) => (
                      <div
                        key={`${t.season}-${t.type}-${i}`}
                        className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs"
                      >
                        <div className="font-bold text-amber-300">
                          🏆 {t.label} (Musim {t.season})
                        </div>
                        <div className="text-[10px] text-slate-300">
                          {t.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Season-by-season table */}
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
                <div className="border-b border-slate-800 px-4 py-3">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Riwayat Klub Per Musim
                  </h3>
                </div>
                {selectedClubSeasons.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500">
                    Riwayat musim klub tercatat otomatis setelah Pekan 38 selesai.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                          <th className="px-3 py-2.5">Musim</th>
                          <th className="px-2 py-2.5 text-center">Posisi</th>
                          <th className="px-2 py-2.5 text-right">Poin</th>
                          <th className="px-2 py-2.5 text-center">M-S-K</th>
                          <th className="px-2 py-2.5 text-center">GM-GK</th>
                          <th className="px-2 py-2.5">Top Skor Klub</th>
                          <th className="px-2 py-2.5">Pemain Terbaik</th>
                          <th className="px-3 py-2.5">Trofi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {selectedClubSeasons.map((entry) => (
                          <tr
                            key={`club-s-${entry.season}`}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="px-3 py-2.5 font-mono font-bold text-slate-200">
                              Musim {entry.season}
                            </td>
                            <td className="px-2 py-2.5 text-center font-mono font-bold">
                              <span
                                className={
                                  entry.rank === 1
                                    ? 'text-amber-300'
                                    : entry.rank <= 4
                                      ? 'text-emerald-300'
                                      : entry.rank >= 18
                                        ? 'text-rose-400'
                                        : 'text-slate-200'
                                }
                              >
                                #{entry.rank}
                              </span>
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono font-bold text-white">
                              {entry.pts}
                            </td>
                            <td className="px-2 py-2.5 text-center font-mono text-slate-300">
                              {entry.won}-{entry.drawn}-{entry.lost}
                            </td>
                            <td className="px-2 py-2.5 text-center font-mono text-slate-300">
                              {entry.gf}-{entry.ga}
                            </td>
                            <td className="px-2 py-2.5 text-slate-200">
                              {entry.topScorer
                                ? `${entry.topScorer.name} (${entry.topScorer.goals}G)`
                                : '-'}
                            </td>
                            <td className="px-2 py-2.5 text-slate-200">
                              {entry.bestPlayer
                                ? `${entry.bestPlayer.name} (${entry.bestPlayer.avgRating.toFixed(2)})`
                                : '-'}
                            </td>
                            <td className="px-3 py-2.5 text-amber-300">
                              {entry.trophies.length > 0
                                ? entry.trophies.join(', ')
                                : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'CLUB_ALL_TIME' && selectedClub && (
            <div className="space-y-5">
              {/* Club All-Time Summary Cards */}
              {selectedClubAllTime && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                    <div className="text-[11px] text-slate-400">
                      Gelar Liga / Top 4
                    </div>
                    <div className="mt-1 font-mono text-lg font-extrabold text-amber-300">
                      {selectedClubAllTime.titles} 🏆 ·{' '}
                      {selectedClubAllTime.top4Finishes}× Top 4
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                    <div className="text-[11px] text-slate-400">
                      Total Poin All-Time
                    </div>
                    <div className="mt-1 font-mono text-lg font-extrabold text-emerald-300">
                      {selectedClubAllTime.totalPts} Poin (
                      {selectedClubAllTime.seasonsPlayed} Msm)
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                    <div className="text-[11px] text-slate-400">
                      Total Menang / Gol
                    </div>
                    <div className="mt-1 font-mono text-lg font-extrabold text-slate-100">
                      {selectedClubAllTime.totalWins}M ·{' '}
                      {selectedClubAllTime.totalGf} Gol
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                    <div className="text-[11px] text-slate-400">
                      Rekor Poin / Finis Terbaik
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-sky-300">
                      {selectedClubAllTime.bestSeasonPts
                        ? `${selectedClubAllTime.bestSeasonPts.pts} Poin (M${selectedClubAllTime.bestSeasonPts.season})`
                        : '-'}{' '}
                      {selectedClubAllTime.bestRank
                        ? `· #${selectedClubAllTime.bestRank.rank}`
                        : ''}
                    </div>
                  </div>
                </div>
              )}

              {/* Club Hall of Fame Legends */}
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
                <div className="border-b border-slate-800 px-4 py-3">
                  <h3 className="font-display text-sm font-bold text-amber-300">
                    Hall of Fame Legenda {selectedClub.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Pemain dengan kontribusi gol, assist, clean sheet, MOTM, dan penampilan tertinggi sepanjang masa di klub ini.
                  </p>
                </div>
                {selectedClubLegends.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500">
                    Belum ada catatan legenda klub. Kontribusi pemain tercatat otomatis setiap pekan pertandingan dimainkan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                          <th className="w-10 px-3 py-2.5 text-center">#</th>
                          <th className="px-2 py-2.5">Pemain</th>
                          <th className="px-2 py-2.5 text-center">Pos</th>
                          <th className="px-2 py-2.5 text-right">Apps</th>
                          <th className="px-2 py-2.5 text-right">Gol</th>
                          <th className="px-2 py-2.5 text-right">Assist</th>
                          <th className="px-2 py-2.5 text-right">CS</th>
                          <th className="px-2 py-2.5 text-right">MOTM</th>
                          <th className="px-3 py-2.5 text-right">Skor Legenda</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {selectedClubLegends.map((leg, idx) => (
                          <tr
                            key={`leg-${leg.playerId}`}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="px-2 py-2.5 font-semibold text-slate-100">
                              {leg.playerName}
                            </td>
                            <td className="px-2 py-2.5 text-center font-mono text-slate-400">
                              {leg.primaryPos}
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono text-slate-300">
                              {leg.apps}
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono font-bold text-white">
                              {leg.goals}
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono text-emerald-300">
                              {leg.assists}
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono text-sky-300">
                              {leg.cleanSheets}
                            </td>
                            <td className="px-2 py-2.5 text-right font-mono text-amber-300">
                              {leg.motm}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-amber-300">
                              {leg.contributionScore.toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* All-Time 20-Club Ranking Table */}
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
                <div className="border-b border-slate-800 px-4 py-3">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Klasemen Sepanjang Masa 20 Klub Liga
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                        <th className="w-10 px-3 py-2.5 text-center">#</th>
                        <th className="px-2 py-2.5">Klub</th>
                        <th className="px-2 py-2.5 text-right">Msm</th>
                        <th className="px-2 py-2.5 text-right">Juara</th>
                        <th className="px-2 py-2.5 text-right">Top 4</th>
                        <th className="px-2 py-2.5 text-right">M-S-K</th>
                        <th className="px-2 py-2.5 text-right">GM-GK</th>
                        <th className="px-3 py-2.5 text-right">Total Poin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {allTimeClubTable.map((c, idx) => (
                        <tr
                          key={`alltime-club-${c.clubId}`}
                          onClick={() => setSelectedClubId(c.clubId)}
                          className={`cursor-pointer transition-colors ${
                            c.clubId === gamerClubId
                              ? 'bg-emerald-500/15 hover:bg-emerald-500/25'
                              : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="px-3 py-2 text-center font-mono font-bold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex items-center gap-2">
                              <ClubBadge
                                clubId={c.clubId}
                                shortName={c.shortName}
                                size="sm"
                              />
                              <span
                                className={`font-semibold ${
                                  c.clubId === gamerClubId
                                    ? 'text-emerald-300'
                                    : 'text-slate-100'
                                }`}
                              >
                                {c.clubName}
                              </span>
                            </div>
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-400">
                            {c.seasonsPlayed}
                          </td>
                          <td className="px-2 py-2 text-right font-mono font-bold text-amber-300">
                            {c.titles}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-emerald-300">
                            {c.top4Finishes}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-300">
                            {c.totalWins}-{c.totalDraws}-{c.totalLosses}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-300">
                            {c.totalGf}-{c.totalGa}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-white">
                            {c.totalPts}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {dynastyLedger && (() => {
                const clubBucket = dynastyLedger.clubAllTimeRecords[selectedClub.id];
                const clubRecords = clubBucket ? Object.values(clubBucket) : [];
                const clubLegends = dynastyLedger.retiredLegends.filter(
                  (l) => l.primaryClubId === selectedClub.id
                );
                const clubSeasonSummaries = dynastyLedger.archivedSeasons.filter(
                  (s) => s.userClubSummary.clubId === selectedClub.id
                );
                if (
                  clubRecords.length === 0 &&
                  clubLegends.length === 0 &&
                  clubSeasonSummaries.length === 0
                ) {
                  return (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 text-center text-xs text-slate-400">
                      <Trophy className="mx-auto mb-2 h-8 w-8 text-amber-400/50" />
                      <div className="font-bold text-slate-200">
                        Belum Ada Arsip Permanen untuk {selectedClub.name}
                      </div>
                      <p className="mt-1">
                        Rekor klub, riwayat peringkat, trofi, dan legenda pensiun akan terekam otomatis ke IndexedDB setelah pekan pertandingan &amp; Musim 1 selesai.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="space-y-4">
                    {clubSeasonSummaries.length > 0 && (
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-2.5">
                        <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-amber-300">
                          <History className="h-4 w-4 text-amber-400" />
                          <span>Riwayat Peringkat &amp; Trofi {selectedClub.name}</span>
                        </h3>
                        <div className="space-y-1.5">
                          {clubSeasonSummaries.map((s) => (
                            <div
                              key={`ledger-club-s-${s.seasonNumber}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs"
                            >
                              <div>
                                <span className="font-bold text-white">
                                  Musim {s.seasonLabel}
                                </span>
                                <span className="ml-2 text-slate-400">
                                  Peringkat #{s.userClubSummary.finalRank} · {s.userClubSummary.points} Poin ({s.userClubSummary.won}M-{s.userClubSummary.drawn}S-{s.userClubSummary.lost}K)
                                </span>
                              </div>
                              {s.userClubSummary.trophiesWon.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {s.userClubSummary.trophiesWon.map((t) => (
                                    <span
                                      key={t}
                                      className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {clubRecords.length > 0 && (
                      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 space-y-3">
                        <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-amber-300">
                          <Medal className="h-4 w-4 text-amber-400" />
                          <span>Rekor Musiman Sepanjang Masa {selectedClub.name}</span>
                        </h3>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                          {clubRecords.map((recItem) => (
                            <div
                              key={`${selectedClub.id}-${recItem.recordKey}`}
                              className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                            >
                              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                {recItem.label}
                              </div>
                              <div className="mt-1 font-mono text-base font-extrabold text-amber-300">
                                {recItem.displayValue}
                              </div>
                              <div className="truncate font-semibold text-white">
                                {recItem.holderName}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {recItem.seasonLabel}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {clubLegends.length > 0 && (
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-2">
                        <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-emerald-300">
                          <Sparkles className="h-4 w-4 text-emerald-400" />
                          <span>Legenda Pensiun {selectedClub.name}</span>
                        </h3>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {clubLegends.map((leg) => (
                            <div
                              key={leg.playerId}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-bold text-white">
                                  {leg.name}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {leg.position} · Pensiun {leg.retiredSeason}
                                </div>
                              </div>
                              <div className="shrink-0 text-right font-mono text-[10px] text-amber-300">
                                {leg.careerStats.apps}L · {leg.careerStats.goals}G {leg.careerStats.assists}A
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
