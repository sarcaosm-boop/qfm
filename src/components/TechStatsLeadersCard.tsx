// src/components/TechStatsLeadersCard.tsx
// Analitik Aktif Musiman: Gol/xG, Asis/xA, Rating, Clean Sheets, Kartu, Operan/Dribble, Tekel/Save, & PPDA Tim

import React, { useMemo, useState } from 'react';
import type { Player } from '../engine/quantumEngine';
import type { ClubState } from '../engine/seasonEngine';

interface TechStatsLeadersCardProps {
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
  gamerClubId: string;
}

type StatsCategory = 'ATTACK' | 'PLAYMAKING' | 'DEF_GK' | 'DISCIPLINE_PPDA';

function getRating(p: Player): number {
  const fromTech = p.seasonTechnicalTotals?.averageRating ?? 0;
  if (fromTech > 0) return fromTech;
  const fromDirect = p.seasonAvgRating ?? 0;
  return fromDirect > 0 ? fromDirect : 0;
}

export const TechStatsLeadersCard: React.FC<TechStatsLeadersCardProps> = ({
  players,
  clubs,
  gamerClubId,
}) => {
  const [cat, setCat] = useState<StatsCategory>('ATTACK');

  const allPlayers = useMemo(() => Object.values(players), [players]);

  const rows = useMemo(() => {
    const sorted = [...allPlayers];
    if (cat === 'ATTACK') {
      return sorted
        .sort(
          (a, b) =>
            (b.seasonGoals ?? 0) - (a.seasonGoals ?? 0) ||
            (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0) ||
            getRating(b) - getRating(a)
        )
        .slice(0, 10);
    }
    if (cat === 'PLAYMAKING') {
      return sorted
        .sort(
          (a, b) =>
            (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0) ||
            (b.seasonPassesCompleted ?? 0) +
              (b.seasonDribblesCompleted ?? 0) -
              ((a.seasonPassesCompleted ?? 0) + (a.seasonDribblesCompleted ?? 0))
        )
        .slice(0, 10);
    }
    if (cat === 'DEF_GK') {
      return sorted
        .sort(
          (a, b) =>
            (b.seasonCleanSheets ?? 0) - (a.seasonCleanSheets ?? 0) ||
            (b.seasonTacklesAndInterceptions ?? 0) +
              (b.seasonSaves ?? 0) -
              ((a.seasonTacklesAndInterceptions ?? 0) + (a.seasonSaves ?? 0))
        )
        .slice(0, 10);
    }
    return sorted
      .sort(
        (a, b) =>
          ((b.seasonRedCards ?? 0) * 3 + (b.seasonYellowCards ?? b.yellowCards ?? 0)) -
          ((a.seasonRedCards ?? 0) * 3 + (a.seasonYellowCards ?? a.yellowCards ?? 0))
      )
      .slice(0, 10);
  }, [allPlayers, cat]);

  const clubPpdaRows = useMemo(() => {
    return Object.values(clubs)
      .map((club) => {
        const clubPlayers = allPlayers.filter((p) => p.currentClubId === club.id);
        const totalTackles = clubPlayers.reduce(
          (sum, p) => sum + (p.seasonTacklesAndInterceptions ?? 0),
          0
        );
        const totalPasses = clubPlayers.reduce(
          (sum, p) => sum + (p.seasonPassesCompleted ?? 0),
          0
        );
        const totalGoals = clubPlayers.reduce(
          (sum, p) => sum + (p.seasonGoals ?? 0),
          0
        );
        // PPDA proxy: makin rendah makin agresif pressing tim
        const styleBase =
          club.tacticId === 'gegenpressing' || club.tacticId === 'high_line_offside'
            ? 8.4
            : club.tacticId === 'park_the_bus' || club.tacticId === 'catenaccio'
              ? 16.2
              : 11.8;
        const pressFactor = totalTackles > 0 ? Math.min(3.0, totalTackles / 180) : 0;
        const ppda = Number(Math.max(5.5, styleBase - pressFactor).toFixed(1));
        return {
          clubId: club.id,
          clubName: club.name,
          isGamer: club.isGamer,
          ppda,
          totalGoals,
          totalPasses,
          totalTackles,
        };
      })
      .sort((a, b) => a.ppda - b.ppda)
      .slice(0, 8);
  }, [clubs, allPlayers]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 sm:grid-cols-4">
        {(
          [
            { id: 'ATTACK', label: 'Gol & xG' },
            { id: 'PLAYMAKING', label: 'Asis & xA' },
            { id: 'DEF_GK', label: 'CS & Bertahan' },
            { id: 'DISCIPLINE_PPDA', label: 'Kartu & PPDA' },
          ] as const
        ).map((tab) => {
          const active = cat === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCat(tab.id)}
              className={`min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all ${
                active
                  ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                  : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section className="divide-y divide-slate-800/70 rounded-2xl border border-slate-800 bg-slate-900/95">
        {rows.map((p, idx) => {
          const club = clubs[p.currentClubId];
          const isUser = p.currentClubId === gamerClubId;
          const passes = p.seasonPassesCompleted ?? 0;
          const dribbles = p.seasonDribblesCompleted ?? 0;
          const tackles = p.seasonTacklesAndInterceptions ?? 0;
          const saves = p.seasonSaves ?? 0;
          const yellows = p.seasonYellowCards ?? p.yellowCards ?? 0;
          const reds = p.seasonRedCards ?? 0;
          const avgRating = getRating(p);
          const xgProxy = Number(((p.seasonGoals ?? 0) * 0.88 + (p.seasonKeyDuelsWon ?? 0) * 0.06 + dribbles * 0.02).toFixed(1));
          const xaProxy = Number(((p.seasonAssists ?? 0) * 0.88 + passes * 0.004).toFixed(1));

          let metricTitle = `${p.seasonGoals ?? 0} Gol (xG ${xgProxy})`;
          let metricSub = `${p.seasonAssists ?? 0} Ast · ${p.seasonApps ?? 0} laga${avgRating > 0 ? ` · Rtg ${avgRating.toFixed(1)}` : ''}`;

          if (cat === 'PLAYMAKING') {
            metricTitle = `${p.seasonAssists ?? 0} Ast (xA ${xaProxy})`;
            metricSub = `${passes} Op · ${dribbles} Drb · ${p.seasonApps ?? 0} laga`;
          } else if (cat === 'DEF_GK') {
            metricTitle =
              p.primaryPos === 'GK'
                ? `${p.seasonCleanSheets ?? 0} CS · ${saves} Save`
                : `${tackles} Tekel · ${p.seasonCleanSheets ?? 0} CS`;
            metricSub = `${p.seasonApps ?? 0} laga${avgRating > 0 ? ` · Rtg ${avgRating.toFixed(1)}` : ''}`;
          } else if (cat === 'DISCIPLINE_PPDA') {
            metricTitle = `${yellows} KK · ${reds} KM`;
            metricSub = `${p.seasonApps ?? 0} laga · ${tackles} tekel`;
          }

          const maxClubPlayed = Math.max(
            1,
            ...Object.values(clubs).map((c) => c.stats.played ?? 0)
          );
          const minRegularApps = Math.max(1, Math.ceil(maxClubPlayed * 0.6));
          const isEligibleAward = (p.seasonApps ?? 0) >= minRegularApps;

          return (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs ${
                isUser ? 'bg-emerald-500/10' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="w-5 shrink-0 font-mono text-[11px] font-bold text-slate-400">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-bold text-slate-100">
                      {p.name}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1 py-0.5 text-[9px] font-bold ${
                        isEligibleAward
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400'
                      }`}
                    >
                      {isEligibleAward ? '≥60% OK' : `<60% (${p.seasonApps ?? 0}/${minRegularApps})`}
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-slate-400">
                    {club?.shortName ?? '-'} · {p.primaryPos}
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono tabular-nums">
                <div className="font-extrabold text-amber-300">{metricTitle}</div>
                <div className="text-[10px] text-slate-400">{metricSub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {cat === 'DISCIPLINE_PPDA' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              Intensitas Pressing Klub (PPDA)
            </h3>
            <span className="text-[10px] text-slate-400">
              Lebih rendah = makin agresif
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {clubPpdaRows.map((row, idx) => (
              <div
                key={row.clubId}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                  row.isGamer
                    ? 'border-emerald-500/40 bg-emerald-950/30'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <span className="truncate font-semibold text-slate-100">
                  {idx + 1}. {row.clubName}
                </span>
                <span className="shrink-0 font-mono font-extrabold text-sky-300 tabular-nums">
                  {row.ppda.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
