// src/components/TraitBadgeList.tsx

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';
import {
  getMasterTraitById,
  type MasterTraitDefinition,
} from '../data/masterTraits100Catalog';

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

function getTraitOwnerLabel(owner?: MasterTraitDefinition['owner']): string {
  if (owner === 'PLAYER') return 'Pemain';
  if (owner === 'COACH') return 'Pelatih';
  if (owner === 'PRESIDENT') return 'Presiden Klub';
  if (owner === 'SUPPORTER') return 'Suporter Klub';
  return 'Karakter Klub';
}

export const TraitBadgeList: React.FC<TraitBadgeListProps> = ({
  traits,
  variant = 'compact',
  emptyText,
}) => {
  const [selectedTrait, setSelectedTrait] = useState<DynamicTrait | null>(null);
  const list = Array.isArray(traits) ? traits : [];

  if (list.length === 0) {
    if (!emptyText) return null;
    return <p className="text-[11px] text-slate-500">{emptyText}</p>;
  }

  const selectedMaster = selectedTrait
    ? getMasterTraitById(selectedTrait.id)
    : undefined;

  const modalNode = selectedTrait ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail sifat ${selectedTrait.name}`}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedTrait(null);
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700/90 bg-slate-900 p-4 text-left shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-extrabold leading-tight ${getTraitPolarityClasses(
                  selectedTrait.polarity
                )}`}
              >
                {selectedTrait.name}
              </span>
              <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {getTraitOwnerLabel(selectedMaster?.owner)}
              </span>
              {selectedMaster?.subCategory && (
                <span className="rounded border border-slate-700 bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                  {selectedMaster.subCategory}
                </span>
              )}
            </div>
            {typeof selectedTrait.acquiredSeason === 'number' && (
              <p className="font-mono text-[10px] text-slate-400">
                Aktif sejak Musim {selectedTrait.acquiredSeason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTrait(null);
            }}
            aria-label="Tutup detail sifat"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Deskripsi
            </div>
            <p className="mt-1 leading-relaxed text-slate-200">
              {selectedMaster ? selectedMaster.description : selectedTrait.description}
            </p>
          </div>

          {selectedMaster?.logicalConsequence && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/35 p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                Konsekuensi Logis
              </div>
              <p className="mt-1 leading-relaxed text-sky-100">
                {selectedMaster.logicalConsequence}
              </p>
            </div>
          )}

          {(selectedTrait.acquiredReason || selectedMaster?.canBeAcquiredTrigger) && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Pemicu Karakter
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {selectedTrait.acquiredReason || selectedMaster?.canBeAcquiredTrigger}
              </p>
            </div>
          )}

          {selectedMaster?.canBeLostTrigger && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Kondisi Perubahan / Hilang
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {selectedMaster.canBeLostTrigger}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTrait(null);
          }}
          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-white transition hover:bg-slate-700"
        >
          Tutup
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'compact') {
    return (
      <>
        <div className="flex flex-wrap gap-1.5">
          {list.map((t) => {
            const master = getMasterTraitById(t.id);
            const tooltipText = master
              ? `${master.name} (${master.subCategory})\n${master.description}\nKonsekuensi Logis: ${master.logicalConsequence}`
              : t.description;
            return (
              <button
                key={t.id}
                type="button"
                title={tooltipText}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTrait(t);
                }}
                className={`inline-flex min-h-[28px] max-w-full cursor-pointer touch-manipulation items-center rounded-md border px-2 py-1 text-left text-[10px] font-bold leading-tight transition hover:brightness-110 active:scale-[0.98] ${getTraitPolarityClasses(
                  t.polarity
                )}`}
              >
                <span className="break-words">{t.name}</span>
              </button>
            );
          })}
        </div>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {list.map((t) => {
          const master = getMasterTraitById(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTrait(t);
              }}
              className="w-full cursor-pointer touch-manipulation rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left text-xs transition hover:border-slate-700 hover:bg-slate-900/90"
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
                  <strong className="text-sky-300">Konsekuensi Logis:</strong>{' '}
                  {master.logicalConsequence}
                </p>
              )}
              {t.acquiredReason && (
                <p className="mt-1 text-[10px] italic text-slate-400">
                  Pemicu: {t.acquiredReason}
                </p>
              )}
            </button>
          );
        })}
      </div>
      {modalNode}
    </>
  );
};
