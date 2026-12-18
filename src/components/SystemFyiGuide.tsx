// src/components/SystemFyiGuide.tsx

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Lightbulb,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  SYSTEM_MECHANICS_FYI_TIPS,
  SystemMechanicTip,
} from '../engine/quantumEngine';

export type TipCategoryFilter =
  | 'ALL'
  | SystemMechanicTip['category'];

const CATEGORY_BADGE_STYLE: Record<
  SystemMechanicTip['category'],
  string
> = {
  TAKTIK: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  SKUAD: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  PELATIH: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  PERTANDINGAN: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  DISIPLIN: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  SUPORTER: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
};

const ALL_CATEGORIES: Array<{ id: TipCategoryFilter; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'TAKTIK', label: 'TAKTIK' },
  { id: 'SKUAD', label: 'SKUAD' },
  { id: 'PELATIH', label: 'PELATIH' },
  { id: 'PERTANDINGAN', label: 'PERTANDINGAN' },
  { id: 'DISIPLIN', label: 'DISIPLIN' },
  { id: 'SUPORTER', label: 'SUPORTER' },
];

interface SystemFyiCardProps {
  onOpenAllTipsModal: () => void;
}

export const SystemFyiCard: React.FC<SystemFyiCardProps> = ({
  onOpenAllTipsModal,
}) => {
  const [categoryFilter, setCategoryFilter] =
    useState<TipCategoryFilter>('ALL');
  const [tipCursor, setTipCursor] = useState(0);

  const filteredTips = useMemo(() => {
    if (categoryFilter === 'ALL') return SYSTEM_MECHANICS_FYI_TIPS;
    return SYSTEM_MECHANICS_FYI_TIPS.filter(
      (t) => t.category === categoryFilter
    );
  }, [categoryFilter]);

  const activeTip =
    filteredTips[tipCursor % Math.max(1, filteredTips.length)] ??
    SYSTEM_MECHANICS_FYI_TIPS[0];

  const handleChangeCategory = (cat: TipCategoryFilter) => {
    setCategoryFilter(cat);
    setTipCursor(0);
  };

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <Lightbulb className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-sm font-bold text-amber-200">
              💡 Tips &amp; Intuisi Manajer
            </h3>
            <p className="text-[11px] text-slate-400">
              Wawasan taktis, kebugaran, ruang ganti, dan atmosfer stadion untuk memandu keputusan Anda
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setTipCursor((c) => (c + 1) % Math.max(1, filteredTips.length))
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300"
          >
            <span>Tips Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenAllTipsModal}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Lihat Semua {SYSTEM_MECHANICS_FYI_TIPS.length} Rahasia</span>
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1.5">
        {ALL_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleChangeCategory(cat.id)}
              className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                active
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {activeTip && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-slate-500">
                #{activeTip.number}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  CATEGORY_BADGE_STYLE[activeTip.category]
                }`}
              >
                {activeTip.category}
              </span>
              <span className="text-sm font-bold text-slate-100">
                {activeTip.title}
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              {(tipCursor % Math.max(1, filteredTips.length)) + 1} /{' '}
              {filteredTips.length}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            {activeTip.fyiText}
          </p>

          <div className="flex items-start gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-2.5 py-2 text-xs text-emerald-200">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              <strong className="text-emerald-300">Pro Tip:</strong>{' '}
              {activeTip.proTip}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

interface SystemFyiModalProps {
  open: boolean;
  onClose: () => void;
}

export const SystemFyiModal: React.FC<SystemFyiModalProps> = ({
  open,
  onClose,
}) => {
  const [categoryFilter, setCategoryFilter] =
    useState<TipCategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const tips = useMemo(() => {
    const byCat =
      categoryFilter === 'ALL'
        ? SYSTEM_MECHANICS_FYI_TIPS
        : SYSTEM_MECHANICS_FYI_TIPS.filter(
            (t) => t.category === categoryFilter
          );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.fyiText.toLowerCase().includes(q) ||
        t.proTip.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [categoryFilter, searchQuery]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <Lightbulb className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-100">
                {SYSTEM_MECHANICS_FYI_TIPS.length} Tips &amp; Intuisi Manajer
              </h2>
              <p className="text-xs text-slate-400">
                Panduan praktis seputar taktik, kapten, rotasi, derbi, suporter, dan harmoni skuad
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panduan Sistem"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tips manajer (mis. suporter, kapten, derbi, stamina, rotasi)..."
            className="min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            const count =
              cat.id === 'ALL'
                ? SYSTEM_MECHANICS_FYI_TIPS.length
                : SYSTEM_MECHANICS_FYI_TIPS.filter((t) => t.category === cat.id)
                    .length;
            return (
              <button
                key={`modal-${cat.id}`}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3">
          {tips.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
              Tidak ada tips yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            tips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      #{tip.number}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        CATEGORY_BADGE_STYLE[tip.category]
                      }`}
                    >
                      {tip.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">
                      {tip.title}
                    </h3>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {tip.fyiText}
                </p>
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-200">
                  <strong className="text-emerald-300">Pro Tip:</strong>{' '}
                  {tip.proTip}
                </div>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
        >
          Tutup Panduan
        </button>
      </div>
    </div>
  );
};

interface FloatingTipToastProps {
  tipIndex: number;
  visible: boolean;
  onClose: () => void;
  onNextTip: () => void;
  onOpenAllTipsModal?: () => void;
}

export const FloatingTipToast: React.FC<FloatingTipToastProps> = ({
  tipIndex,
  visible,
  onClose,
  onNextTip,
  onOpenAllTipsModal,
}) => {
  if (!visible || SYSTEM_MECHANICS_FYI_TIPS.length === 0) return null;

  const safeIndex =
    ((tipIndex % SYSTEM_MECHANICS_FYI_TIPS.length) +
      SYSTEM_MECHANICS_FYI_TIPS.length) %
    SYSTEM_MECHANICS_FYI_TIPS.length;
  const tip = SYSTEM_MECHANICS_FYI_TIPS[safeIndex];

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 z-40 sm:left-auto sm:right-4 sm:w-full sm:max-w-sm"
    >
      <div className="rounded-2xl border border-amber-500/40 bg-slate-900/95 p-3.5 shadow-2xl shadow-black/60 backdrop-blur-md space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                CATEGORY_BADGE_STYLE[tip.category]
              }`}
            >
              💡 FYI #{tip.number}/{SYSTEM_MECHANICS_FYI_TIPS.length} ·{' '}
              {tip.category}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pop-up tips"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          <h4 className="text-xs font-bold leading-snug text-slate-100">
            {tip.title}
          </h4>
          <p className="text-[11px] leading-relaxed text-slate-300">
            {tip.fyiText}
          </p>
        </div>

        <div className="flex items-start gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-2.5 py-1.5 text-[11px] leading-snug text-emerald-200">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
          <span>
            <strong className="text-emerald-300">Saran:</strong> {tip.proTip}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          {onOpenAllTipsModal ? (
            <button
              type="button"
              onClick={onOpenAllTipsModal}
              className="text-[11px] font-semibold text-amber-300 hover:text-amber-200"
            >
              Lihat semua {SYSTEM_MECHANICS_FYI_TIPS.length} tips
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onNextTip}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
          >
            <span>Berikutnya →</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
