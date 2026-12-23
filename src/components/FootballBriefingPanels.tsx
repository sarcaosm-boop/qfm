// ============================================================================
// FOOTBALL BRIEFING UI PANELS
// - DirectorBriefingPanel (Asisten Direktur / Direktur Teknik)
// - QuantumPitchPressFeed (Portal Berita & Media Liga Dinamis)
// - ContextualTacticsTipBar (Tips Papan Taktik 1 Baris Kontekstual)
// File: src/components/FootballBriefingPanels.tsx
// ============================================================================

import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  Newspaper,
  ShieldCheck,
} from 'lucide-react';
import type {
  DirectorBriefingItem,
  QuantumPitchPressArticle,
} from '../engine/footballBriefingEngine';

const SEVERITY_STYLE: Record<
  DirectorBriefingItem['severity'],
  { card: string; badge: string; title: string; icon: React.ReactNode }
> = {
  CRITICAL: {
    card: 'border-rose-500/45 bg-rose-950/25',
    badge: 'border-rose-500/50 bg-rose-500/20 text-rose-200',
    title: 'text-rose-200',
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />,
  },
  WARNING: {
    card: 'border-amber-500/45 bg-amber-950/20',
    badge: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
    title: 'text-amber-200',
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />,
  },
  POSITIVE: {
    card: 'border-emerald-500/35 bg-emerald-950/20',
    badge: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
    title: 'text-emerald-200',
    icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />,
  },
  INFO: {
    card: 'border-sky-500/35 bg-sky-950/20',
    badge: 'border-sky-500/45 bg-sky-500/15 text-sky-200',
    title: 'text-sky-200',
    icon: <Info className="h-3.5 w-3.5 shrink-0 text-sky-300" />,
  },
};

export const DirectorBriefingPanel: React.FC<{
  items: DirectorBriefingItem[];
  subtitle?: string;
  defaultExpanded?: boolean;
}> = ({
  items,
  subtitle = 'Ringkasan CBA, FIFA FFP, kontrak, & kelayakan penghargaan.',
  defaultExpanded = true,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  if (items.length === 0) return null;

  const urgentCount = items.filter(
    (i) => i.severity === 'CRITICAL' || i.severity === 'WARNING'
  ).length;

  return (
    <section className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-3 shadow-md sm:p-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Briefcase className="h-4 w-4 shrink-0 text-amber-300" />
            <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-amber-200 sm:text-sm">
              Saran Asisten Direktur
            </h3>
            {urgentCount > 0 && (
              <span className="rounded-md border border-rose-500/50 bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                {urgentCount} Perhatian
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>

      {expanded && (
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const st = SEVERITY_STYLE[item.severity];
            return (
              <article
                key={item.id}
                className={`rounded-xl border p-2.5 text-xs ${st.card}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {st.icon}
                    <h4 className={`text-[11px] font-extrabold leading-snug ${st.title}`}>
                      {item.title}
                    </h4>
                  </div>
                  {item.badgeText && (
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${st.badge}`}
                    >
                      {item.badgeText}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                  {item.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

const PRESS_TONE_STYLE: Record<QuantumPitchPressArticle['tone'], string> = {
  AMBER: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  EMERALD: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  ROSE: 'border-rose-500/45 bg-rose-500/15 text-rose-200',
  SKY: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
};

const PRESS_CATEGORY_LABEL: Record<QuantumPitchPressArticle['category'], string> = {
  TRANSFER: 'Bursa FIFA',
  KLASEMEN: 'Liga Tertutup',
  DRAMA_LAGA: 'Drama Pekan Ini',
  FFP_REKOR: 'FFP & Rekor',
};

export const QuantumPitchPressFeed: React.FC<{
  articles: QuantumPitchPressArticle[];
}> = ({ articles }) => {
  if (articles.length === 0) return null;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
          <Newspaper className="h-3.5 w-3.5 shrink-0" />
          <span>Quantum Pitch Press · Laporan Liga</span>
        </span>
        <span className="font-mono text-[10px] text-slate-400">
          {articles.length} Laporan
        </span>
      </div>
      <div className="space-y-2">
        {articles.map((art) => (
          <article
            key={art.id}
            className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
              <span
                className={`rounded-md border px-2 py-0.5 font-bold uppercase tracking-wide ${PRESS_TONE_STYLE[art.tone]}`}
              >
                {art.outletLabel}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-300">
                  {PRESS_CATEGORY_LABEL[art.category]}
                </span>
                <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-400">
                  {art.weekLabel}
                </span>
              </div>
            </div>
            <h3 className="font-display text-xs font-extrabold leading-snug text-white sm:text-sm">
              {art.headline}
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {art.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
};

export const ContextualTacticsTipBar: React.FC<{
  tip: string;
}> = ({ tip }) => {
  if (!tip) return null;
  return (
    <div
      role="note"
      className="flex items-center gap-2 rounded-xl border border-slate-800/90 bg-slate-900/85 px-3 py-1.5 text-[11px] text-slate-200"
    >
      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <p className="truncate font-medium leading-snug sm:whitespace-normal">
        {tip}
      </p>
    </div>
  );
};
