// src/components/TraitBadgeList.tsx

import React from 'react';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';

interface TraitBadgeListProps {
  traits?: DynamicTrait[] | null;
  variant?: 'compact' | 'detailed';
  emptyText?: string;
}

export function getTraitPolarityClasses(polarity: DynamicTrait['polarity']): string {
  if (polarity === 'POSITIVE') {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  }
  if (polarity === 'NEGATIVE') {
    return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  }
  return 'border-slate-500/45 bg-slate-700/45 text-slate-200';
}

export const TraitBadgeList: React.FC<TraitBadgeListProps> = ({
  traits,
  variant = 'compact',
  emptyText,
}) => {
  const list = Array.isArray(traits) ? traits : [];

  if (list.length === 0) {
    if (!emptyText) return null;
    return <p className="text-[11px] text-slate-500">{emptyText}</p>;
  }

  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap gap-1">
        {list.map((t) => (
          <span
            key={t.id}
            title={t.description}
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-tight ${getTraitPolarityClasses(
              t.polarity
            )}`}
          >
            {t.name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {list.map((t) => (
        <div
          key={t.id}
          className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${getTraitPolarityClasses(
                t.polarity
              )}`}
            >
              {t.name}
            </span>
            {typeof t.acquiredSeason === 'number' && (
              <span className="font-mono text-[10px] text-slate-500">
                Sejak Musim {t.acquiredSeason}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
            {t.description}
          </p>
          {t.acquiredReason && (
            <p className="mt-1 text-[10px] italic text-slate-400">
              {t.acquiredReason}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};
