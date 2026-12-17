// src/components/StandingsStatsTab.tsx

import React, { useMemo, useState } from 'react';
import { Award, Shield, Sparkles, Swords } from 'lucide-react';
import { Player } from '../engine/quantumEngine';
import { ClubState, computeLeagueStandings } from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';

interface StandingsStatsTabProps {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  gamerClubId: string;
}

type StatLeaderFilter = 'GOALS' | 'ASSISTS' | 'GOALKEEPERS' | 'DUELS';

export const StandingsStatsTab: React.FC<StandingsStatsTabProps> = ({
  clubs,
  players,
  gamerClubId,
}) => {
  const [statLeaderTab, setStatLeaderTab] =
    useState<StatLeaderFilter>('GOALS');

  const standings = useMemo(() => computeLeagueStandings(clubs), [clubs]);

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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Compact 20-Club Standings Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <h2 className="font-display text-base font-bold text-slate-100">
            Klasemen Liga
          </h2>
          <span className="text-xs text-slate-400">20 Klub</span>
        </div>

        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400">
              <th className="w-10 px-3 py-2.5 text-center">#</th>
              <th className="px-2 py-2.5">Klub</th>
              <th className="w-12 px-2 py-2.5 text-right">M</th>
              <th className="w-12 px-2 py-2.5 text-right">SG</th>
              <th className="w-14 px-3 py-2.5 text-right text-slate-200">
                Poin
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {standings.map((row) => {
              const rankColor =
                row.rank === 1
                  ? 'text-amber-300'
                  : row.rank <= 4
                    ? 'text-emerald-300'
                    : row.rank >= 18
                      ? 'text-rose-400'
                      : 'text-slate-400';

              return (
                <tr
                  key={row.clubId}
                  className={
                    row.isGamer
                      ? 'bg-emerald-500/15'
                      : 'hover:bg-slate-800/40'
                  }
                >
                  <td
                    className={`px-3 py-2.5 text-center font-mono font-bold tabular-nums ${rankColor}`}
                  >
                    {row.rank}
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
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
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                    {row.played}
                  </td>
                  <td
                    className={`px-2 py-2.5 text-right font-mono font-semibold tabular-nums ${
                      row.gd > 0
                        ? 'text-emerald-300'
                        : row.gd < 0
                          ? 'text-rose-300'
                          : 'text-slate-400'
                    }`}
                  >
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-bold text-white tabular-nums">
                    {row.pts}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Top 5 Players Switch Card */}
      <div className="lg:col-span-5">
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
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
                      <div
                        className={`truncate text-sm font-semibold ${
                          isGamer ? 'text-emerald-300' : 'text-slate-100'
                        }`}
                      >
                        {p.name}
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
    </div>
  );
};
