// src/components/TechStatsLeadersCard.tsx

import React, { useMemo, useState } from 'react';
import type { Player } from '../engine/quantumEngine';
import type { ClubState } from '../engine/seasonEngine';

interface TechStatsLeadersCardProps {
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
  gamerClubId: string;
}

type StatsCategory = 'ATTACK' | 'PLAYMAKING' | 'DEF_GK';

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
            (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0)
        )
        .slice(0, 10);
    }
    if (cat === 'PLAYMAKING') {
      return sorted
        .sort(
          (a, b) =>
            (b.seasonPassesCompleted ?? 0) +
            (b.seasonDribblesCompleted ?? 0) -
            ((a.seasonPassesCompleted ?? 0) + (a.seasonDribblesCompleted ?? 0))
        )
        .slice(0, 10);
    }
    return sorted
      .sort(
        (a, b) =>
          (b.seasonTacklesAndInterceptions ?? 0) +
          (b.seasonSaves ?? 0) -
          ((a.seasonTacklesAndInterceptions ?? 0) + (a.seasonSaves ?? 0))
      )
      .slice(0, 10);
  }, [allPlayers, cat]);

  return (
    <div className="space-y-3">
      {/* Sub-Sub-Tab Switch: Gol & Assist | Operan & Dribble | Bertahan & Kiper */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5">
        {(
          [
            { id: 'ATTACK', label: 'Gol & Assist' },
            { id: 'PLAYMAKING', label: 'Operan & Dribble' },
            { id: 'DEF_GK', label: 'Bertahan & Kiper' },
          ] as const
        ).map((tab) => {
          const active = cat === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCat(tab.id)}
              className={`min-h-[48px] rounded-xl px-1 text-[11px] leading-tight transition-all ${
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
          const avgRatingRaw = p.seasonTechnicalTotals?.averageRating ?? 0;
          const avgRating = avgRatingRaw > 0 ? avgRatingRaw : null;

          let metricTitle = `${p.seasonGoals} Gol · ${p.seasonAssists} Ast`;
          let metricSub = `${p.seasonApps} laga${avgRating ? ` · Rtg ${avgRating.toFixed(1)}` : ''}`;
          if (cat === 'PLAYMAKING') {
            metricTitle = `${passes} Op · ${dribbles} Drb`;
            metricSub = `${p.seasonApps} laga${avgRating ? ` · Rtg ${avgRating.toFixed(1)}` : ''}`;
          } else if (cat === 'DEF_GK') {
            metricTitle =
              p.primaryPos === 'GK'
                ? `${saves} Save`
                : `${tackles} Tekel`;
            metricSub =
              p.primaryPos === 'GK'
                ? `${p.seasonCleanSheets} CS · ${p.seasonApps} laga`
                : `${p.seasonKeyDuelsWon} duel · ${p.seasonApps} laga`;
          }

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
                  <div className="truncate font-display text-xs font-bold text-white">
                    {p.name}{' '}
                    <span className="font-mono text-[10px] text-slate-400">
                      ({p.primaryPos})
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-slate-400">
                    {club?.shortName ?? club?.name ?? '-'}
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono tabular-nums">
                <div className="text-xs font-extrabold text-amber-300">
                  {metricTitle}
                </div>
                <div className="text-[10px] text-slate-400">{metricSub}</div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
