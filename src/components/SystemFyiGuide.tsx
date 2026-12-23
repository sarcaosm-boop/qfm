// src/components/SystemFyiGuide.tsx

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Compass,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import {
  AutoTipCategory,
  MANAGER_AUTO_TIPS_100,
  ManagerAutoTip,
} from '../data/autoTips100';
import { BEGINNER_QUICK_GUIDE_SECTIONS } from '../data/beginnerTipsAndFlashNews';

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

export interface ExtraFlashNewsItem {
  id: string;
  badge: string;
  text: string;
}

interface FlashNewsTickerProps {
  onOpenAllTipsModal?: () => void;
  extraFlashItems?: ExtraFlashNewsItem[];
}

export const FlashNewsTicker: React.FC<FlashNewsTickerProps> = ({
  onOpenAllTipsModal,
  extraFlashItems = [],
}) => {
  const combinedItems = useMemo<ExtraFlashNewsItem[]>(() => {
    const base = MANAGER_AUTO_TIPS_100.map((tip) => ({
      id: tip.id,
      badge: tip.badge,
      text: tip.text,
    }));
    return extraFlashItems.length > 0 ? [...extraFlashItems, ...base] : base;
  }, [extraFlashItems]);

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    extraFlashItems.length > 0
      ? 0
      : Math.floor(Math.random() * MANAGER_AUTO_TIPS_100.length)
  );
  const [cycleKey, setCycleKey] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  const safeIndex =
    combinedItems.length > 0 ? currentIndex % combinedItems.length : 0;
  const activeTip = combinedItems[safeIndex] ?? combinedItems[0];
  // Durasi proporsional dengan panjang karakter agar kecepatan baca konsisten di HP & Desktop
  const scrollDurationSec = useMemo(() => {
    return Math.max(11, Math.round(activeTip.text.length * 0.15));
  }, [activeTip.text]);

  const handleAdvanceTip = () => {
    setCurrentIndex((prev) => (prev + 1) % combinedItems.length);
    setCycleKey((k) => k + 1);
  };

  const handleAnimationEnd = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    handleAdvanceTip();
  };

  if (isCollapsed) {
    return (
      <div className="relative w-full bg-slate-900/90 border-b border-slate-800 px-3 py-1 flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate">Flash Info Manajer disembunyikan</span>
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="text-emerald-400 font-semibold whitespace-nowrap ml-2 px-1.5 py-0.5 rounded hover:bg-slate-800"
        >
          Tampilkan
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-8 bg-slate-900/95 border-b border-slate-800 flex items-center overflow-hidden select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Badge Kategori Terkunci di Kiri (1 Baris) */}
      <div className="flex-none h-full flex items-center pl-2.5 pr-2 bg-slate-900 border-r border-slate-800 z-10">
        {onOpenAllTipsModal ? (
          <button
            type="button"
            onClick={onOpenAllTipsModal}
            title="Lihat semua 100 tips manajer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-bold tracking-wider uppercase text-amber-400 hover:text-amber-300"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            {activeTip.badge}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-bold tracking-wider uppercase text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            {activeTip.badge}
          </span>
        )}
      </div>

      {/* Jalur Teks Berjalan 1 Baris Penuh */}
      <div className="flex-1 min-w-0 h-full overflow-hidden flex items-center relative">
        <span
          key={`${activeTip.id}-${cycleKey}`}
          onAnimationEnd={handleAnimationEnd}
          style={{
            animationDuration: `${scrollDurationSec}s`,
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
          className="animate-flash-marquee text-xs font-medium text-slate-200"
        >
          {activeTip.text}
        </span>
      </div>

      {/* Tombol Kontrol Mini di Kanan (1 Baris) */}
      <div className="flex-none h-full flex items-center gap-0.5 px-1.5 bg-slate-900 border-l border-slate-800 z-10">
        <button
          type="button"
          onClick={handleAdvanceTip}
          title="Tips Berikutnya"
          aria-label="Tips Berikutnya"
          className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-bold"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() => setIsCollapsed(true)}
          title="Sembunyikan Flash Info"
          aria-label="Sembunyikan Flash Info"
          className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 text-xs"
        >
          ×
        </button>
      </div>
    </div>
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
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300"
          >
            <span>Tips Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenAllTipsModal}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/25"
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
              className={`min-h-[48px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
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
  onStartInteractiveTutorial?: () => void;
}

export const SystemFyiModal: React.FC<SystemFyiModalProps> = ({
  open,
  onClose,
  onStartInteractiveTutorial,
}) => {
  const [modalTab, setModalTab] = useState<'GUIDE' | 'TIPS'>('GUIDE');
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
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-1.5">
          <button
            type="button"
            onClick={() => setModalTab('GUIDE')}
            className={`min-h-[48px] rounded-xl px-2 text-xs font-extrabold transition-colors ${
              modalTab === 'GUIDE'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Panduan Pemula
          </button>
          <button
            type="button"
            onClick={() => setModalTab('TIPS')}
            className={`min-h-[48px] rounded-xl px-2 text-xs font-extrabold transition-colors ${
              modalTab === 'TIPS'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Tips Taktis ({MANAGER_AUTO_TIPS_100.length})
          </button>
        </div>

        {modalTab === 'GUIDE' ? (
          <div className="space-y-3">
            {onStartInteractiveTutorial && (
              <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-emerald-300">
                    Tutorial Interaktif Langsung di Layar
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    Ikuti panduan sorotan langkah demi langkah untuk menata
                    skuad, taktik, cadangan, dan keuangan klub.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartInteractiveTutorial();
                  }}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <Compass className="h-4 w-4" />
                  <span>Mulai Tutorial Interaktif</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {BEGINNER_QUICK_GUIDE_SECTIONS.map((sec) => (
                <article
                  key={sec.title}
                  className="space-y-1.5 rounded-xl border border-slate-800 border-l-4 border-l-emerald-400 bg-slate-950/80 p-3.5"
                >
                  <h3 className="font-display text-xs font-extrabold text-emerald-300 sm:text-sm">
                    {sec.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {sec.summary}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari auto-tips (mis. offside, super-sub, kapten, derbi, bola mati, 60%)..."
                className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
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
                    className={`min-h-[48px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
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
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
        >
          Tutup Panduan
        </button>
      </div>
    </div>
  );
};
