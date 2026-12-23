// src/components/TraitBadgeList.tsx

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { DynamicTrait } from '../engine/dynamicTraitsAndSalaryEngine';
import {
  getMasterTraitById,
  type MasterTraitDefinition,
} from '../data/masterTraits100Catalog';
import {
  getTraitDefinitionById,
  type TraitRarityTier,
} from '../engine/organicProgressionAndTraitsEngine';
import { formatCompactTraitBadgesFor360px } from '../engine/triggersRivalryEscalationAndMobileUx';

interface TraitBadgeListProps {
  traits?: Array<DynamicTrait | string> | null;
  variant?: 'compact' | 'detailed';
  emptyText?: string;
}

function getTierBadgeMeta(tier?: TraitRarityTier): {
  label: string;
  classes: string;
} {
  if (tier === 'RARE') {
    return {
      label: 'Langka',
      classes:
        'border-amber-400/55 bg-amber-500/20 text-amber-200',
    };
  }
  return {
    label: 'Biasa',
    classes:
      'border-slate-600/70 bg-slate-800/80 text-slate-300',
  };
}

function normalizeTraitItem(item: DynamicTrait | string): {
  trait: DynamicTrait;
  tier: TraitRarityTier;
  ownerLabel: string;
  subCategory?: string;
  description: string;
} {
  const id = typeof item === 'string' ? item : item.id;
  const tiered = getTraitDefinitionById(id);
  const master = getMasterTraitById(id);
  const polarity: DynamicTrait['polarity'] =
    typeof item === 'string'
      ? tiered?.polarity ?? 'NEUTRAL'
      : item.polarity;
  const name =
    typeof item === 'string'
      ? tiered?.name ?? master?.name ?? item
      : item.name;
  const description =
    tiered?.description ??
    master?.description ??
    (typeof item === 'string' ? '' : item.description);
  const tier: TraitRarityTier =
    tiered?.tier ?? (id.includes('_RAR') ? 'RARE' : 'COMMON');
  const owner = tiered?.role ?? master?.owner;
  const ownerLabel =
    owner === 'PLAYER'
      ? 'Pemain'
      : owner === 'COACH'
        ? 'Pelatih'
        : owner === 'PRESIDENT'
          ? 'Presiden Klub'
          : owner === 'SUPPORTERS' || owner === 'SUPPORTER'
            ? 'Suporter Klub'
            : 'Karakter Klub';

  return {
    trait:
      typeof item === 'string'
        ? { id, name, polarity, description }
        : item,
    tier,
    ownerLabel,
    subCategory: master?.subCategory,
    description,
  };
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
  const [expandedAllTraits, setExpandedAllTraits] = useState(false);
  const rawTraits = Array.isArray(traits) ? traits : [];
  const compactSummary = formatCompactTraitBadgesFor360px(rawTraits, 3);
  const normalizedById = new Map(
    rawTraits.map((item) => {
      const entry = normalizeTraitItem(item);
      return [entry.trait.id, entry] as const;
    })
  );
  const orderedBadges = expandedAllTraits
    ? compactSummary.allBadges
    : compactSummary.visibleBadges;
  const list = orderedBadges.map((badge) => {
    const existing = normalizedById.get(badge.id);
    if (existing) return existing;
    return normalizeTraitItem(badge.id);
  });

  if (list.length === 0) {
    if (!emptyText) return null;
    return <p className="text-[11px] text-slate-500">{emptyText}</p>;
  }

  const selectedInfo = selectedTrait
    ? normalizeTraitItem(selectedTrait)
    : undefined;
  const selectedMaster = selectedTrait
    ? getMasterTraitById(selectedTrait.id)
    : undefined;
  const selectedTierMeta = getTierBadgeMeta(selectedInfo?.tier);

  const modalNode = selectedTrait && selectedInfo ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail sifat ${selectedInfo.trait.name}`}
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
                  selectedInfo.trait.polarity
                )}`}
              >
                {selectedInfo.trait.name}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${selectedTierMeta.classes}`}
              >
                {selectedTierMeta.label}
              </span>
              <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {selectedInfo.ownerLabel}
              </span>
              {selectedInfo.subCategory && (
                <span className="rounded border border-slate-700 bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                  {selectedInfo.subCategory}
                </span>
              )}
            </div>
            {typeof selectedInfo.trait.acquiredSeason === 'number' && (
              <p className="font-mono text-[10px] text-slate-400">
                Aktif sejak Musim {selectedInfo.trait.acquiredSeason}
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
            className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:bg-slate-700 hover:text-white"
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
              {selectedInfo.description}
            </p>
          </div>

          {(selectedInfo.trait.acquiredReason || selectedMaster?.canBeAcquiredTrigger) && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Latar Belakang Karakter
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {selectedInfo.trait.acquiredReason || selectedMaster?.canBeAcquiredTrigger}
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
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-white transition hover:bg-slate-700"
        >
          Tutup
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'compact') {
    return (
      <>
        <div className="flex flex-wrap items-center gap-1.5">
          {list.map((entry, idx) => {
            const tierMeta = getTierBadgeMeta(entry.tier);
            return (
              <button
                key={`${entry.trait.id}_${idx}`}
                type="button"
                title={`${entry.trait.name} (${tierMeta.label}) — ${entry.description}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTrait(entry.trait);
                }}
                className={`inline-flex min-h-[28px] max-w-full cursor-pointer touch-manipulation items-center gap-1 rounded-md border px-2 py-1 text-left text-[10px] font-bold leading-tight transition hover:brightness-110 active:scale-[0.98] ${getTraitPolarityClasses(
                  entry.trait.polarity
                )}`}
              >
                <span className="break-words">{entry.trait.name}</span>
                <span
                  className={`shrink-0 rounded border px-1 py-0.2 text-[9px] font-extrabold ${tierMeta.classes}`}
                >
                  {tierMeta.label}
                </span>
              </button>
            );
          })}
          {compactSummary.hiddenCount > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedAllTraits((prev) => !prev);
              }}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-500/25"
            >
              {expandedAllTraits
                ? 'Tampilkan 3 Teratas'
                : `+${compactSummary.hiddenCount} Lainnya`}
            </button>
          )}
        </div>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {list.map((entry, idx) => {
          const tierMeta = getTierBadgeMeta(entry.tier);
          return (
            <button
              key={`${entry.trait.id}_${idx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTrait(entry.trait);
              }}
              className="w-full cursor-pointer touch-manipulation rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left text-xs transition hover:border-slate-700 hover:bg-slate-900/90"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${getTraitPolarityClasses(
                      entry.trait.polarity
                    )}`}
                  >
                    {entry.trait.name}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${tierMeta.classes}`}
                  >
                    {tierMeta.label}
                  </span>
                  {entry.subCategory && (
                    <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                      {entry.subCategory}
                    </span>
                  )}
                </div>
                {typeof entry.trait.acquiredSeason === 'number' && (
                  <span className="font-mono text-[10px] text-slate-500">
                    Sejak Musim {entry.trait.acquiredSeason}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                {entry.description}
              </p>
            </button>
          );
        })}
        {compactSummary.hiddenCount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpandedAllTraits((prev) => !prev);
            }}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25"
          >
            {expandedAllTraits
              ? 'Ringkas Menjadi 3 Sifat Teratas'
              : `+${compactSummary.hiddenCount} Lainnya`}
          </button>
        )}
      </div>
      {modalNode}
    </>
  );
};
