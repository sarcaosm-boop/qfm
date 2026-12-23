// src/components/StandingsStatsTab.tsx

import React, { useMemo, useState } from 'react';
import { Award, ChevronRight, Flame, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  Strategy,
  getClubSupporterProfile,
} from '../engine/quantumEngine';
import {
  ClubState,
  Fixture,
  computeLeagueStandings,
  computeLiveSeasonAwardCards,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';

interface StandingsStatsTabProps {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches?: Record<string, Coach>;
  formations?: Record<string, Formation>;
  strategies?: Record<string, Strategy>;
  fixtures?: Fixture[];
  currentWeek?: number;
  gamerClubId: string;
  showStandings?: boolean;
  showLeaders?: boolean;
}

type StatLeaderFilter = 'GOALS' | 'ASSISTS' | 'GOALKEEPERS' | 'DUELS';

export const StandingsStatsTab: React.FC<StandingsStatsTabProps> = ({
  clubs,
  players,
  coaches,
  formations,
  strategies,
  fixtures = [],
  currentWeek,
  gamerClubId,
  showStandings = true,
  showLeaders = true,
}) => {
  const [statLeaderTab, setStatLeaderTab] =
    useState<StatLeaderFilter>('GOALS');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  const standings = useMemo(
    () => computeLeagueStandings(clubs, fixtures),
    [clubs, fixtures]
  );

  const liveAwardCards = useMemo(
    () => computeLiveSeasonAwardCards(players, clubs, standings),
    [players, clubs, standings]
  );

  const nextOpponentByClub = useMemo(() => {
    const map: Record<
      string,
      { opponentId: string; shortName: string; name: string; venue: 'H' | 'A'; week: number }
    > = {};
    const upcoming = [...fixtures]
      .filter((f) => !f.played && (currentWeek === undefined || f.matchweek >= currentWeek))
      .sort((a, b) => a.matchweek - b.matchweek);
    for (const f of upcoming) {
      if (!map[f.homeClubId] && clubs[f.awayClubId]) {
        map[f.homeClubId] = {
          opponentId: f.awayClubId,
          shortName: clubs[f.awayClubId].shortName,
          name: clubs[f.awayClubId].name,
          venue: 'H',
          week: f.matchweek,
        };
      }
      if (!map[f.awayClubId] && clubs[f.homeClubId]) {
        map[f.awayClubId] = {
          opponentId: f.homeClubId,
          shortName: clubs[f.homeClubId].shortName,
          name: clubs[f.homeClubId].name,
          venue: 'A',
          week: f.matchweek,
        };
      }
    }
    return map;
  }, [fixtures, clubs, currentWeek]);

  const activePlayers = useMemo(
    () =>
      Object.values(players).filter(
        (p) => p.originClubId !== 'academy' && clubs[p.currentClubId]
      ),
    [players, clubs]
  );

  const top5Scorers = useMemo(
    () =>
      [...activePlayers]
        .sort((a, b) => {
          if (b.seasonGoals !== a.seasonGoals) return b.seasonGoals - a.seasonGoals;
          const rA = a.seasonApps > 0 ? a.seasonGoals / a.seasonApps : 0;
          const rB = b.seasonApps > 0 ? b.seasonGoals / b.seasonApps : 0;
          if (Math.abs(rB - rA) > 0.0001) return rB - rA;
          return b.baseOvr - a.baseOvr;
        })
        .slice(0, 5),
    [activePlayers]
  );

  const top5Assists = useMemo(
    () =>
      [...activePlayers]
        .sort((a, b) => {
          if (b.seasonAssists !== a.seasonAssists) {
            return b.seasonAssists - a.seasonAssists;
          }
          if (b.seasonKeyDuelsWon !== a.seasonKeyDuelsWon) {
            return b.seasonKeyDuelsWon - a.seasonKeyDuelsWon;
          }
          return b.baseOvr - a.baseOvr;
        })
        .slice(0, 5),
    [activePlayers]
  );

  const top5Goalkeepers = useMemo(
    () =>
      activePlayers
        .filter((p) => p.primaryPos === 'GK')
        .sort((a, b) => {
          if (b.seasonCleanSheets !== a.seasonCleanSheets) {
            return b.seasonCleanSheets - a.seasonCleanSheets;
          }
          if (b.seasonSaves !== a.seasonSaves) {
            return b.seasonSaves - a.seasonSaves;
          }
          const gaA = a.seasonApps > 0 ? a.seasonConceded / a.seasonApps : 99;
          const gaB = b.seasonApps > 0 ? b.seasonConceded / b.seasonApps : 99;
          if (Math.abs(gaA - gaB) > 0.0001) return gaA - gaB;
          return b.baseOvr - a.baseOvr;
        })
        .slice(0, 5),
    [activePlayers]
  );

  const top5KeyDuels = useMemo(
    () =>
      [...activePlayers]
        .sort((a, b) => {
          if (b.seasonKeyDuelsWon !== a.seasonKeyDuelsWon) {
            return b.seasonKeyDuelsWon - a.seasonKeyDuelsWon;
          }
          if (b.seasonMotmCount !== a.seasonMotmCount) {
            return b.seasonMotmCount - a.seasonMotmCount;
          }
          return b.baseOvr - a.baseOvr;
        })
        .slice(0, 5),
    [activePlayers]
  );

  const selectedClub = selectedClubId ? clubs[selectedClubId] : null;
  const selectedClubStanding = selectedClubId
    ? standings.find((s) => s.clubId === selectedClubId)
    : null;
  const selectedClubSquad = useMemo(() => {
    if (!selectedClub) return [];
    const starters = selectedClub.startingXI
      .map((id) => players[id])
      .filter((p): p is Player => Boolean(p))
      .map((p) => ({ p, role: 'XI' as const }));
    const xiIds = new Set(selectedClub.startingXI);
    const bench = selectedClub.bench
      .filter((id) => !xiIds.has(id))
      .map((id) => players[id])
      .filter((p): p is Player => Boolean(p))
      .map((p) => ({ p, role: 'Cad' as const }));
    return [...starters, ...bench];
  }, [selectedClub, players]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Pro 20-Club Standings Table */}
      {showStandings && (
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 lg:col-span-12">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              Klasemen Liga Profesional
            </h2>
            <p className="text-[11px] text-slate-400">
              Poin → Selisih Gol → Gol Masuk → Head-to-Head · Ketuk klub untuk detail skuad &amp; statistik pemain
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
            20 Klub{currentWeek ? ` · Pekan ${currentWeek}/38` : ''}
          </span>
        </div>

        <div className="overflow-x-hidden lg:overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs lg:min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                <th className="w-11 px-2 py-2.5 text-center lg:w-16 lg:px-3">#</th>
                <th className="px-2 py-2.5 lg:sticky lg:left-0 lg:z-10 lg:bg-slate-950">Klub</th>
                <th className="w-11 px-1.5 py-2.5 text-right lg:w-12 lg:px-2" title="Pertandingan Dimainkan">
                  Main
                </th>
                <th className="hidden w-10 px-2 py-2.5 text-right lg:table-cell" title="Menang">
                  M
                </th>
                <th className="hidden w-10 px-2 py-2.5 text-right lg:table-cell" title="Seri">
                  S
                </th>
                <th className="hidden w-10 px-2 py-2.5 text-right lg:table-cell" title="Kalah">
                  K
                </th>
                <th className="hidden w-11 px-2 py-2.5 text-right lg:table-cell" title="Gol Masuk">
                  GM
                </th>
                <th className="hidden w-11 px-2 py-2.5 text-right lg:table-cell" title="Kebobolan">
                  GK
                </th>
                <th className="w-11 px-1.5 py-2.5 text-right lg:w-12 lg:px-2" title="Selisih Gol">
                  SG
                </th>
                <th className="w-12 px-2.5 py-2.5 text-right text-slate-100" title="Total Poin">
                  Poin
                </th>
                <th className="hidden w-36 px-2.5 py-2.5 text-center lg:table-cell">5 Terakhir</th>
                <th className="hidden w-32 px-3 py-2.5 text-left lg:table-cell">Lawan Berikutnya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {standings.map((row) => {
                const rankColor =
                  row.rank === 1
                    ? 'text-amber-300'
                    : row.rank <= 10
                      ? 'text-emerald-300'
                      : 'text-sky-300';

                const zoneBorder =
                  row.rank === 1
                    ? 'border-l-4 border-l-amber-400'
                    : row.rank <= 10
                      ? 'border-l-4 border-l-emerald-500'
                      : 'border-l-4 border-l-sky-500/70';

                const rankDelta =
                  row.played > 0 && row.previousRank > 0
                    ? row.previousRank - row.rank
                    : 0;

                const nextOpp = nextOpponentByClub[row.clubId];
                const formSlots = Array.from({ length: 5 }, (_, idx) => {
                  return row.recentForm[idx] ?? null;
                });

                return (
                  <tr
                    key={row.clubId}
                    onClick={() => setSelectedClubId(row.clubId)}
                    className={`cursor-pointer transition-colors ${zoneBorder} ${
                      row.isGamer
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25'
                        : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="px-2 py-2.5 lg:px-3">
                      <div className="flex items-center justify-center gap-0.5 font-mono tabular-nums lg:gap-1.5">
                        <span className={`font-bold ${rankColor}`}>
                          {row.rank}
                        </span>
                        {rankDelta > 0 ? (
                          <span
                            title={`Naik ${rankDelta} peringkat`}
                            className="hidden text-[10px] font-bold text-emerald-400 lg:inline"
                          >
                            ▲{rankDelta}
                          </span>
                        ) : rankDelta < 0 ? (
                          <span
                            title={`Turun ${Math.abs(rankDelta)} peringkat`}
                            className="hidden text-[10px] font-bold text-rose-400 lg:inline"
                          >
                            ▼{Math.abs(rankDelta)}
                          </span>
                        ) : (
                          <span className="hidden text-[10px] text-slate-600 lg:inline">—</span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-2 py-2.5 lg:sticky lg:left-0 lg:z-10 ${
                        row.isGamer ? 'lg:bg-slate-900' : 'lg:bg-slate-900/95'
                      }`}
                    >
                      <div className="flex min-w-0 items-center justify-between gap-1.5 lg:min-w-[165px] lg:gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <ClubBadge
                            clubId={row.clubId}
                            shortName={row.shortName}
                            size="sm"
                          />
                          <span
                            className={`truncate font-medium ${
                              row.isGamer
                                ? 'font-bold text-emerald-300'
                                : 'text-slate-100'
                            }`}
                          >
                            {row.clubName}
                          </span>
                          {row.isGamer && (
                            <span className="hidden shrink-0 rounded bg-emerald-500 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-slate-950 sm:inline">
                              ANDA
                            </span>
                          )}
                        </div>
                        <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-600 sm:block" />
                      </div>
                    </td>
                    <td className="px-1.5 py-2.5 text-right font-mono text-slate-300 tabular-nums lg:px-2">
                      {row.played}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right font-mono text-emerald-300/90 tabular-nums lg:table-cell">
                      {row.won}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right font-mono text-slate-400 tabular-nums lg:table-cell">
                      {row.drawn}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right font-mono text-rose-300/90 tabular-nums lg:table-cell">
                      {row.lost}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums lg:table-cell">
                      {row.gf}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right font-mono text-slate-400 tabular-nums lg:table-cell">
                      {row.ga}
                    </td>
                    <td
                      className={`px-1.5 py-2.5 text-right font-mono font-semibold tabular-nums lg:px-2 ${
                        row.gd > 0
                          ? 'text-emerald-300'
                          : row.gd < 0
                            ? 'text-rose-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {row.gd > 0 ? `+${row.gd}` : row.gd}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono text-sm font-extrabold text-white tabular-nums">
                      {row.pts}
                    </td>
                    <td className="hidden px-2.5 py-2.5 lg:table-cell">
                      <div className="flex items-center justify-center gap-1">
                        {formSlots.map((entry, idx) => {
                          if (!entry) {
                            return (
                              <span
                                key={`empty-${row.clubId}-${idx}`}
                                className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-800/80 font-mono text-[10px] text-slate-600"
                              >
                                -
                              </span>
                            );
                          }
                          const cls =
                            entry.result === 'W'
                              ? 'bg-emerald-500 text-slate-950'
                              : entry.result === 'D'
                                ? 'bg-slate-600 text-slate-100'
                                : 'bg-rose-500 text-white';
                          return (
                            <span
                              key={`form-${row.clubId}-${idx}`}
                              title={`vs ${entry.opponentShort} (${entry.score})`}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[10px] font-extrabold ${cls}`}
                            >
                              {entry.result}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="hidden px-3 py-2.5 lg:table-cell">
                      {nextOpp ? (
                        <div
                          title={`Pekan ${nextOpp.week}: vs ${nextOpp.name} (${nextOpp.venue})`}
                          className="flex items-center gap-1.5"
                        >
                          <ClubBadge
                            clubId={nextOpp.opponentId}
                            shortName={nextOpp.shortName}
                            size="sm"
                          />
                          <span className="font-mono text-[11px] font-semibold text-slate-200">
                            {nextOpp.shortName}
                          </span>
                          <span
                            className={`rounded px-1 py-0.5 font-mono text-[9px] font-bold ${
                              nextOpp.venue === 'H'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            ({nextOpp.venue})
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500">Selesai</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pure 3-Impact Standings Legend (No Promotion/Relegation/Cups) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800 bg-slate-950/60 px-4 py-2.5 text-[11px] text-slate-400 sm:px-5">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            <span>#1 Juara Klasemen &amp; Bonus Kas Tertinggi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            <span>#2–10 Papan Atas (Naik Popularitas &amp; Bonus Kas)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            <span>#11–20 Prioritas Rookie Draft Teratas (#20 = Pick #1 · Tanpa Degradasi)</span>
          </span>
        </div>
      </div>
      )}

      {/* Top 5 Players Switch Card */}
      {showLeaders && (
      <div className="lg:col-span-12 space-y-6">
        {/* Kandidat & Proyeksi Penghargaan Musim (Transparansi Syarat Kelayakan) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
                <Award className="h-4 w-4 text-amber-400" />
                <span>Kandidat Penghargaan Musim Ini</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Dihitung dengan pembobotan konsistensi penampilan, menit bermain, dan syarat kelayakan minimum per kategori.
              </p>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
              Format 38 Laga Liga
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {liveAwardCards.map((card) => (
              <div
                key={card.awardKey}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 ${
                  card.isGamerClub
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : 'border-slate-800 bg-slate-950/75'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-extrabold uppercase tracking-wide ${card.accentCls}`}>
                      {card.title}
                    </span>
                    {card.hasMatchesPlayed && (
                      <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                        {card.primaryPos}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate font-display text-sm font-bold text-slate-50">
                      {card.playerName}
                    </span>
                    {card.isGamerClub && (
                      <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                        Klub Anda
                      </span>
                    )}
                  </div>

                  <div className="truncate text-[11px] text-slate-400">
                    {card.clubName}
                  </div>

                  <div className="rounded-lg border border-slate-800/80 bg-slate-900/75 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200">
                    {card.summaryStatLine}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-slate-800/70 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                      {card.appearances}/{card.totalSeasonMatches} Laga •{' '}
                      {card.minutesPlayed} Menit
                    </div>
                    {(() => {
                      const matchesPlayed = Math.max(1, card.totalSeasonMatches);
                      const isYoung = card.awardKey === 'YOUNG_PLAYER_OF_THE_SEASON';
                      const minReq = Math.max(
                        1,
                        Math.ceil(matchesPlayed * (isYoung ? 0.5 : 0.6))
                      );
                      const isEligible = card.appearances >= minReq;
                      return (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-extrabold ${
                            isEligible
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {isEligible
                            ? isYoung
                              ? 'Lolos ≥50% & ≤21'
                              : 'Lolos ≥60% Laga'
                            : `Min ${minReq} Laga`}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-[11px] leading-snug text-slate-400">
                    {card.qualificationNote}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-100">
              Pemain Terbaik Liga
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setStatLeaderTab('GOALS')}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                statLeaderTab === 'GOALS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>Top Gol</span>
            </button>
            <button
              type="button"
              onClick={() => setStatLeaderTab('ASSISTS')}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                statLeaderTab === 'ASSISTS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Top Assist</span>
            </button>
            <button
              type="button"
              onClick={() => setStatLeaderTab('GOALKEEPERS')}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                statLeaderTab === 'GOALKEEPERS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span>Clean Sheet &amp; Save</span>
            </button>
            <button
              type="button"
              onClick={() => setStatLeaderTab('DUELS')}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                statLeaderTab === 'DUELS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Swords className="h-3.5 w-3.5 shrink-0" />
              <span>Top Duel Kunci</span>
            </button>
          </div>

          <div className="divide-y divide-slate-800/70">
            {(statLeaderTab === 'GOALS'
              ? top5Scorers
              : statLeaderTab === 'ASSISTS'
                ? top5Assists
                : statLeaderTab === 'GOALKEEPERS'
                  ? top5Goalkeepers
                  : top5KeyDuels
            ).map((p, idx) => {
              const club = clubs[p.currentClubId];
              const isGamer = p.currentClubId === gamerClubId;

              let subtitle = `${club?.name} · ${p.primaryPos}`;
              let primaryMetric = '';
              let metricColor = 'text-amber-300';

              if (statLeaderTab === 'GOALS') {
                subtitle = `${club?.name} · ${p.primaryPos} · ${p.seasonAssists} assist`;
                primaryMetric = `${p.seasonGoals} gol`;
                metricColor = 'text-amber-300';
              } else if (statLeaderTab === 'ASSISTS') {
                subtitle = `${club?.name} · ${p.primaryPos} · ${p.seasonKeyDuelsWon} duel`;
                primaryMetric = `${p.seasonAssists} assist`;
                metricColor = 'text-sky-300';
              } else if (statLeaderTab === 'GOALKEEPERS') {
                subtitle = `${club?.name} · ${p.seasonSaves} save · ${p.seasonConceded} kebobolan`;
                primaryMetric = `${p.seasonCleanSheets} CS`;
                metricColor = 'text-emerald-300';
              } else {
                subtitle = `${club?.name} · ${p.primaryPos} · ${p.seasonMotmCount} MOTM`;
                primaryMetric = `${p.seasonKeyDuelsWon} duel`;
                metricColor = 'text-violet-300';
              }

              const totalPlayedLeague = Math.max(
                1,
                currentWeek ?? standings[0]?.played ?? 1
              );
              const minRegularApps = Math.max(1, Math.ceil(totalPlayedLeague * 0.6));
              const isEligibleRegular = (p.seasonApps ?? 0) >= minRegularApps;

              return (
                <div
                  key={p.id}
                  className="flex min-h-[54px] items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 shrink-0 font-mono text-sm font-bold text-slate-500 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`truncate text-sm font-semibold ${
                            isGamer ? 'text-emerald-300' : 'text-slate-100'
                          }`}
                        >
                          {p.name}
                        </span>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                            isEligibleRegular
                              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                              : 'border-slate-700 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {isEligibleRegular
                            ? `Syarat ≥60% (${p.seasonApps}L)`
                            : `<60% (${p.seasonApps}/${minRegularApps}L)`}
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {subtitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${metricColor}`}
                  >
                    {primaryMetric}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Modal Detail Skuad & Statistik Klub (AI & Gamer) */}
      {selectedClub && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedClubId(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubBadge
                  clubId={selectedClub.id}
                  shortName={selectedClub.shortName}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-lg font-bold text-slate-100">
                      {selectedClub.name}
                    </h2>
                    {selectedClub.isGamer && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        Klub Anda
                      </span>
                    )}
                    {selectedClubStanding && (
                      <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                        Peringkat #{selectedClubStanding.rank} ·{' '}
                        {selectedClubStanding.pts} Poin
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {coaches?.[selectedClub.coachId]
                      ? `Pelatih: ${coaches[selectedClub.coachId].name} (${coaches[selectedClub.coachId].rating}) · `
                      : ''}
                    {formations?.[selectedClub.formationId]
                      ? `${formations[selectedClub.formationId].name} · `
                      : ''}
                    {strategies?.[selectedClub.tacticId]
                      ? strategies[selectedClub.tacticId].name
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClubId(null)}
                aria-label="Tutup Detail Klub"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const sup = getClubSupporterProfile(selectedClub.id, selectedClub.name);
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-500/25 bg-orange-950/15 px-3.5 py-2 text-xs">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    <span className="font-bold text-orange-200">
                      {sup.stadiumName}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="truncate text-slate-300">
                      {sup.ultrasGroup}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
                    <span className="rounded bg-orange-500/15 px-2 py-0.5 font-semibold text-orange-300">
                      {sup.tierLabel}
                    </span>
                    <span className="font-extrabold text-orange-300">
                      {sup.fanaticismIndex}/100
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center text-xs sm:grid-cols-6">
              <div>
                <div className="text-[10px] text-slate-500">Main</div>
                <div className="font-mono font-bold text-slate-100">
                  {selectedClub.stats.played}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">M / S / K</div>
                <div className="font-mono font-bold text-slate-100">
                  {selectedClub.stats.won}/{selectedClub.stats.drawn}/
                  {selectedClub.stats.lost}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Gol (GM-GK)</div>
                <div className="font-mono font-bold text-slate-100">
                  {selectedClub.stats.gf}-{selectedClub.stats.ga}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Kapten (C)</div>
                <div className="truncate font-semibold text-amber-300">
                  {selectedClub.captainId
                    ? players[selectedClub.captainId]?.name ?? '-'
                    : '-'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Wakil (VC)</div>
                <div className="truncate font-semibold text-sky-300">
                  {selectedClub.viceCaptainId
                    ? players[selectedClub.viceCaptainId]?.name ?? '-'
                    : '-'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Skuad &amp; Trofi</div>
                <div className="font-mono font-bold text-emerald-300">
                  {selectedClubSquad.length} Pmn · 🏆{' '}
                  {selectedClub.trophyCabinet?.length ?? 0}
                </div>
              </div>
            </div>

            {selectedClub.trophyCabinet &&
              selectedClub.trophyCabinet.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-[11px]">
                  <span className="font-bold text-amber-300">Lemari Trofi:</span>
                  {selectedClub.trophyCabinet.map((t, idx) => (
                    <span
                      key={`club-trophy-${idx}`}
                      className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-amber-200"
                    >
                      🏆 M{t.season} {t.label}
                    </span>
                  ))}
                </div>
              )}

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950 text-[11px] font-semibold text-slate-400">
                      <th className="px-3 py-2.5">Pemain</th>
                      <th className="px-2 py-2.5 text-center">Pos</th>
                      <th className="px-2 py-2.5 text-right">Umur</th>
                      <th className="px-2 py-2.5 text-right">OVR</th>
                      <th className="px-2 py-2.5 text-right">Apps</th>
                      <th className="px-2 py-2.5 text-right">Menit</th>
                      <th className="px-2 py-2.5 text-right">Gol</th>
                      <th className="px-2 py-2.5 text-right">Assist</th>
                      <th className="px-2 py-2.5 text-right">CS / Save</th>
                      <th className="px-2 py-2.5 text-center">K / M</th>
                      <th className="px-2 py-2.5 text-right">Mrl</th>
                      <th className="px-3 py-2.5 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {selectedClubSquad.map(({ p, role }) => {
                      const isCap = selectedClub.captainId === p.id;
                      const isVice = selectedClub.viceCaptainId === p.id;
                      const ovrDelta = p.seasonOvrDelta ?? 0;
                      const avgRating =
                        p.seasonApps > 0
                          ? (
                              (p.seasonRatingSum ?? p.seasonApps * 6.0) /
                              p.seasonApps
                            ).toFixed(2)
                          : '-';
                      const avgNum =
                        p.seasonApps > 0
                          ? (p.seasonRatingSum ?? p.seasonApps * 6.0) /
                            p.seasonApps
                          : 0;
                      const ratingCls =
                        p.seasonApps === 0
                          ? 'text-slate-500'
                          : avgNum >= 7.5
                            ? 'text-emerald-300 font-bold'
                            : avgNum >= 6.7
                              ? 'text-sky-300 font-semibold'
                              : avgNum >= 6.0
                                ? 'text-slate-200'
                                : 'text-rose-300';

                      return (
                        <tr
                          key={`club-modal-${p.id}`}
                          className="hover:bg-slate-800/40"
                        >
                          <td className="px-3 py-2">
                            <div className="flex min-w-[160px] items-center gap-1.5">
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  role === 'XI'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {role}
                              </span>
                              <span className="truncate font-semibold text-slate-100">
                                {p.name}
                              </span>
                              {isCap && (
                                <span className="rounded bg-amber-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                                  C
                                </span>
                              )}
                              {isVice && (
                                <span className="rounded bg-sky-400 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none text-slate-950">
                                  VC
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center font-mono text-slate-300">
                            {p.primaryPos}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-400 tabular-nums">
                            {p.age}
                          </td>
                          <td className="px-2 py-2 text-right font-mono tabular-nums">
                            <span className="font-bold text-amber-300">
                              {p.baseOvr}
                            </span>
                            {ovrDelta !== 0 && (
                              <span
                                className={`ml-1 rounded px-1 py-0.5 text-[10px] font-bold ${
                                  ovrDelta > 0
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {ovrDelta > 0 ? `+${ovrDelta}` : ovrDelta}
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-200 tabular-nums">
                            {p.seasonApps}
                            {(p.seasonSubsOn ?? 0) > 0 && (
                              <span className="ml-0.5 text-[10px] text-slate-400">
                                ({p.seasonSubsOn})
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-300 tabular-nums">
                            {p.seasonMinutes ?? 0}&apos;
                          </td>
                          <td className="px-2 py-2 text-right font-mono font-bold text-slate-100 tabular-nums">
                            {p.seasonGoals}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-emerald-300 tabular-nums">
                            {p.seasonAssists}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-slate-300 tabular-nums">
                            {p.primaryPos === 'GK'
                              ? `${p.seasonCleanSheets} / ${p.seasonSaves}`
                              : '-'}
                          </td>
                          <td className="px-2 py-2 text-center font-mono text-slate-300 tabular-nums">
                            <span className="text-amber-300">
                              {p.seasonYellowCards ?? p.yellowCards}
                            </span>
                            <span className="text-slate-600"> / </span>
                            <span className="text-rose-400">
                              {p.seasonRedCards}
                            </span>
                          </td>
                          <td
                            className={`px-2 py-2 text-right font-mono font-semibold tabular-nums ${
                              (p.morale ?? 68) >= 78
                                ? 'text-emerald-300'
                                : (p.morale ?? 68) >= 58
                                  ? 'text-slate-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            {p.morale ?? 68}
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-mono tabular-nums ${ratingCls}`}
                          >
                            {avgRating}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedClubId(null)}
              className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Tutup Detail Klub
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

