// src/components/SystemFyiGuide.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import {
  AutoTipCategory,
  MANAGER_AUTO_TIPS_100,
  ManagerAutoTip,
} from '../data/autoTips100';

export type TipCategoryFilter = 'ALL' | AutoTipCategory;

const CATEGORY_ACCENT: Record<
  AutoTipCategory,
  { badge: string; text: string; border: string }
> = {
  'TAKTIK & FORMASI': {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    text: 'text-emerald-300',
    border: 'border-l-emerald-400',
  },
  'FISIK & PERGANTIAN': {
    badge: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    text: 'text-sky-300',
    border: 'border-l-sky-400',
  },
  'MENTAL & CHEMISTRY': {
    badge: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
    text: 'text-violet-300',
    border: 'border-l-violet-400',
  },
  'DNA KLUB & SUPORTER': {
    badge: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
    text: 'text-orange-300',
    border: 'border-l-orange-400',
  },
  'BOLA MATI & MUSIM': {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    text: 'text-amber-300',
    border: 'border-l-amber-400',
  },
};

const ALL_CATEGORIES: Array<{ id: TipCategoryFilter; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'TAKTIK & FORMASI', label: 'Taktik & Formasi' },
  { id: 'FISIK & PERGANTIAN', label: 'Fisik & Pergantian' },
  { id: 'MENTAL & CHEMISTRY', label: 'Mental & Chemistry' },
  { id: 'DNA KLUB & SUPORTER', label: 'DNA Klub & Suporter' },
  { id: 'BOLA MATI & MUSIM', label: 'Bola Mati & Musim' },
];

const TIP_INDEX_MAP: Map<string, number> = new Map(
  MANAGER_AUTO_TIPS_100.map((tip, idx) => [tip.id, idx + 1])
);

function getTipNumber(tip: ManagerAutoTip): number {
  return TIP_INDEX_MAP.get(tip.id) ?? 1;
}

interface FlashNewsTickerProps {
  onOpenAllTipsModal: () => void;
}

export const FlashNewsTicker: React.FC<FlashNewsTickerProps> = ({
  onOpenAllTipsModal,
}) => {
  const [tipIndex, setTipIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const totalTips = MANAGER_AUTO_TIPS_100.length;

  useEffect(() => {
    if (totalTips <= 1 || isPaused || isMinimized) return;
    const interval = window.setInterval(() => {
      setIsTransitioning(true);
      window.setTimeout(() => {
        setTipIndex((prev) => (prev + 1) % totalTips);
        setIsTransitioning(false);
      }, 180);
    }, 9000);
    return () => window.clearInterval(interval);
  }, [totalTips, isPaused, isMinimized]);

  if (totalTips === 0) return null;

  const safeIndex = ((tipIndex % totalTips) + totalTips) % totalTips;
  const activeTip = MANAGER_AUTO_TIPS_100[safeIndex];
  const accent = CATEGORY_ACCENT[activeTip.category];

  const handleStep = (delta: number) => {
    setIsTransitioning(true);
    window.setTimeout(() => {
      setTipIndex((prev) => (prev + delta + totalTips) % totalTips);
      setIsTransitioning(false);
    }, 120);
  };

  return (
    <section
      aria-label="Flash News Auto-Tips Manajer"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      className="border-b border-slate-800/80 bg-slate-900/85"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-1.5 sm:px-6">
        {isMinimized ? (
          <div className="flex items-center justify-between gap-2 py-0.5 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                FLASH NEWS
              </span>
              <span className="truncate text-slate-400">
                {totalTips} Tips Taktik &amp; Manajemen Skuad tersedia
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAllTipsModal}
                className="rounded-md px-2 py-1 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-slate-800 hover:text-amber-200"
              >
                Lihat Semua ({totalTips})
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(false)}
                aria-label="Bentangkan Flash News"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-slate-500"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Tampilkan</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div
              className={`flex min-w-0 flex-1 items-start gap-2 transition-all duration-200 sm:items-center ${
                isTransitioning
                  ? 'translate-y-0.5 opacity-0'
                  : 'translate-y-0 opacity-100'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide sm:mt-0 ${accent.badge}`}
              >
                {activeTip.badge}
              </span>
              <p className="min-w-0 flex-1 text-xs leading-snug text-slate-200 sm:text-[13px]">
                {activeTip.text}
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-1.5 sm:justify-end">
              <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                {safeIndex + 1}/{totalTips}
                {isPaused ? ' · dijeda' : ''}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Tips sebelumnya"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-slate-950 text-slate-300 transition-colors hover:border-amber-400/50 hover:text-amber-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Tips berikutnya"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-slate-950 text-slate-300 transition-colors hover:border-amber-400/50 hover:text-amber-300"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAllTipsModal}
                  className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-amber-500/35 bg-amber-500/10 px-2 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
                >
                  <BookOpen className="h-3 w-3 shrink-0" />
                  <span>100 Tips</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  aria-label="Kecilkan Flash News"
                  title="Kecilkan Flash News"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-800 bg-slate-950 text-slate-400 transition-colors hover:border-slate-600 hover:text-slate-200"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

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
    if (categoryFilter === 'ALL') return MANAGER_AUTO_TIPS_100;
    return MANAGER_AUTO_TIPS_100.filter((t) => t.category === categoryFilter);
  }, [categoryFilter]);

  const activeTip =
    filteredTips[tipCursor % Math.max(1, filteredTips.length)] ??
    MANAGER_AUTO_TIPS_100[0];

  const handleChangeCategory = (cat: TipCategoryFilter) => {
    setCategoryFilter(cat);
    setTipCursor(0);
  };

  const accent = activeTip
    ? CATEGORY_ACCENT[activeTip.category]
    : CATEGORY_ACCENT['TAKTIK & FORMASI'];

  return (
    <section className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <Newspaper className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-sm font-bold text-amber-200">
              Flash News &amp; {MANAGER_AUTO_TIPS_100.length} Auto-Tips Manajer
            </h3>
            <p className="text-[11px] text-slate-400">
              Catatan taktis resmi dalam bahasa manajer sepak bola
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setTipCursor((c) => (c + 1) % Math.max(1, filteredTips.length))
            }
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300"
          >
            <span>Tips Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenAllTipsModal}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Lihat Semua {MANAGER_AUTO_TIPS_100.length} Tips</span>
          </button>
        </div>
      </div>

      {/* Filter Kategori */}
      <div className="flex flex-wrap gap-1.5">
        {ALL_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleChangeCategory(cat.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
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
        <div
          className={`rounded-xl border border-slate-800 border-l-4 ${accent.border} bg-slate-950/80 p-3.5 space-y-1.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide ${accent.badge}`}
              >
                {activeTip.badge}
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-400">
                {activeTip.category}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {activeTip.id} · {(tipCursor % Math.max(1, filteredTips.length)) + 1}/
              {filteredTips.length}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-200 sm:text-[13px]">
            {activeTip.text}
          </p>
        </div>
      )}
    </section>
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
        ? MANAGER_AUTO_TIPS_100
        : MANAGER_AUTO_TIPS_100.filter((t) => t.category === categoryFilter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.badge.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.text.toLowerCase().includes(q)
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
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <Newspaper className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-100">
                {MANAGER_AUTO_TIPS_100.length} Auto-Tips Flash News Manajer
              </h2>
              <p className="text-xs text-slate-400">
                Panduan taktik, pergantian pemain, chemistry, DNA klub, bola mati, dan aturan musim
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panduan Auto-Tips"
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
            placeholder="Cari auto-tips (mis. offside, super-sub, kapten, derbi, bola mati, 60%)..."
            className="min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            const count =
              cat.id === 'ALL'
                ? MANAGER_AUTO_TIPS_100.length
                : MANAGER_AUTO_TIPS_100.filter((t) => t.category === cat.id)
                    .length;
            return (
              <button
                key={`modal-${cat.id}`}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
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

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {tips.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
              Tidak ada tips yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            tips.map((tip) => {
              const accent = CATEGORY_ACCENT[tip.category];
              const num = getTipNumber(tip);
              return (
                <article
                  key={tip.id}
                  className={`rounded-xl border border-slate-800 border-l-4 ${accent.border} bg-slate-950/75 p-3.5 space-y-1.5`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${accent.badge}`}
                    >
                      {tip.badge}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-slate-500">
                      #{num} · {tip.id}
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {tip.category}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {tip.text}
                  </p>
                </article>
              );
            })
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
