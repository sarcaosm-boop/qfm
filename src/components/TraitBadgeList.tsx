// src/components/TraitBadgeList.tsx

import React from 'react';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';
import { getMasterTraitById } from '../data/masterTraits100Catalog';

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
        {list.map((t) => {
          const master = getMasterTraitById(t.id);
          const tooltipText = master
            ? `${master.name} (${master.subCategory})\n${master.description}\nDampak Logis: ${master.logicalConsequence}`
            : t.description;
          return (
            <span
              key={t.id}
              title={tooltipText}
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-tight ${getTraitPolarityClasses(
                t.polarity
              )}`}
            >
              {t.name}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {list.map((t) => {
        const master = getMasterTraitById(t.id);
        return (
          <div
            key={t.id}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${getTraitPolarityClasses(
                    t.polarity
                  )}`}
                >
                  {t.name}
                </span>
                {master?.subCategory && (
                  <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    {master.subCategory}
                  </span>
                )}
              </div>
              {typeof t.acquiredSeason === 'number' && (
                <span className="font-mono text-[10px] text-slate-500">
                  Sejak Musim {t.acquiredSeason}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              {master ? master.description : t.description}
            </p>
            {master?.logicalConsequence && (
              <p className="mt-1.5 rounded-lg border border-slate-800/80 bg-slate-900/80 px-2.5 py-1.5 text-[10px] leading-relaxed text-sky-200">
                <strong className="text-sky-300">Dampak Logis:</strong>{' '}
                {master.logicalConsequence}
              </p>
            )}
            {t.acquiredReason && (
              <p className="mt-1 text-[10px] italic text-slate-400">
                Pemicu: {t.acquiredReason}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};
