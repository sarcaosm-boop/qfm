// src/components/ClubPhilosophyCard.tsx

import React from 'react';
import { AlertTriangle, Compass, ShieldCheck, Sparkles } from 'lucide-react';
import {
  ClubPhilosophyEvaluation,
  ClubPhilosophyTier,
  Formation,
  Strategy,
} from '../engine/quantumEngine';

export function getPhilosophyTierStyle(tier: ClubPhilosophyTier): {
  badgeCls: string;
  barCls: string;
  scoreCls: string;
  cardBorderCls: string;
} {
  switch (tier) {
    case 'DNA_SEMPURNA':
      return {
        badgeCls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
        barCls: 'bg-emerald-400',
        scoreCls: 'text-emerald-300',
        cardBorderCls: 'border-emerald-500/35 bg-emerald-950/15',
      };
    case 'SELARAS':
      return {
        badgeCls: 'border-sky-500/45 bg-sky-500/15 text-sky-300',
        barCls: 'bg-sky-400',
        scoreCls: 'text-sky-300',
        cardBorderCls: 'border-sky-500/30 bg-sky-950/10',
      };
    case 'NETRAL':
      return {
        badgeCls: 'border-slate-600/70 bg-slate-800/80 text-slate-200',
        barCls: 'bg-slate-400',
        scoreCls: 'text-slate-100',
        cardBorderCls: 'border-slate-700/80 bg-slate-950/60',
      };
    case 'KURANG_COCOK':
      return {
        badgeCls: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
        barCls: 'bg-amber-400',
        scoreCls: 'text-amber-300',
        cardBorderCls: 'border-amber-500/35 bg-amber-950/15',
      };
    case 'BENTURAN_FILOSOFI':
      return {
        badgeCls: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
        barCls: 'bg-rose-500',
        scoreCls: 'text-rose-300',
        cardBorderCls: 'border-rose-500/45 bg-rose-950/20',
      };
  }
}

interface ClubPhilosophyCardProps {
  evaluation: ClubPhilosophyEvaluation;
  formations?: Record<string, Formation>;
  strategies?: Record<string, Strategy>;
  compact?: boolean;
}

export const ClubPhilosophyCard: React.FC<ClubPhilosophyCardProps> = ({
  evaluation,
  formations,
  strategies,
  compact = false,
}) => {
  const {
    profile,
    alignmentScore,
    tacticScore,
    formationScore,
    coachScore,
    tier,
    tierLabel,
    harmonyMod,
    ovrMod,
    phaseShiftMod,
    moraleDriftMod,
    clashWarnings,
  } = evaluation;

  const style = getPhilosophyTierStyle(tier);
  const isClash = tier === 'BENTURAN_FILOSOFI';
  const hasPenalty = ovrMod < 0 || harmonyMod < 0;

  const pillars = [
    { label: 'Taktik', value: tacticScore },
    { label: 'Formasi', value: formationScore },
    { label: 'Pelatih', value: coachScore },
  ];

  const fmtSigned = (n: number, suffix = '') =>
    `${n > 0 ? '+' : ''}${Number.isInteger(n) ? n : n.toFixed(1)}${suffix}`;

  return (
    <div
      className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${style.cardBorderCls}`}
    >
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-300">
              <Compass className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              Identitas &amp; Keselarasan Filosofi Klub
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style.badgeCls}`}
            >
              {tier === 'DNA_SEMPURNA' ? (
                <Sparkles className="h-3 w-3" />
              ) : tier === 'SELARAS' ? (
                <ShieldCheck className="h-3 w-3" />
              ) : isClash ? (
                <AlertTriangle className="h-3 w-3" />
              ) : null}
              {tierLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="font-display text-sm font-extrabold text-slate-50 sm:text-base">
              {profile.philosophyName}
            </h3>
          </div>
          {!compact && (
            <p className="text-[11px] leading-relaxed text-slate-400">
              {profile.motto}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:gap-0.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Skor ADN
          </span>
          <span
            className={`font-mono text-2xl font-extrabold leading-none tabular-nums ${style.scoreCls}`}
          >
            {alignmentScore}%
          </span>
        </div>
      </div>

      {/* Main Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className={`h-full rounded-full transition-all duration-300 ${style.barCls}`}
          style={{ width: `${alignmentScore}%` }}
        />
      </div>

      {/* 3 Pillars Grid */}
      <div className="grid grid-cols-3 gap-2">
        {pillars.map((pillar) => {
          const pBarCls =
            pillar.value >= 80
              ? 'bg-emerald-400'
              : pillar.value >= 55
                ? 'bg-sky-400'
                : pillar.value >= 38
                  ? 'bg-amber-400'
                  : 'bg-rose-500';
          const pTextCls =
            pillar.value >= 80
              ? 'text-emerald-300'
              : pillar.value >= 55
                ? 'text-sky-300'
                : pillar.value >= 38
                  ? 'text-amber-300'
                  : 'text-rose-300';
          return (
            <div
              key={pillar.label}
              className="rounded-lg border border-slate-800/90 bg-slate-950/75 px-2.5 py-2 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="font-semibold text-slate-400">
                  {pillar.label}
                </span>
                <span className={`font-mono font-bold tabular-nums ${pTextCls}`}>
                  {pillar.value}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${pBarCls}`}
                  style={{ width: `${pillar.value}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Modifiers Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400">Dampak Aktif:</span>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${
            ovrMod > 0
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : ovrMod < 0
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          OVR {fmtSigned(ovrMod)}
        </span>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${
            harmonyMod > 0
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : harmonyMod < 0
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          Harmoni {fmtSigned(harmonyMod)}
        </span>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${
            phaseShiftMod > 0
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : phaseShiftMod < 0
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          Ritme {fmtSigned(Number(phaseShiftMod.toFixed(2)))}
        </span>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${
            moraleDriftMod > 0
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : moraleDriftMod < 0
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          Moral {fmtSigned(moraleDriftMod)}
        </span>
      </div>

      {/* Preferred / DNA Badges (full mode only) */}
      {!compact && (formations || strategies) && (
        <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
          {formations && (
            <div className="flex flex-wrap items-center gap-1 text-[10px]">
              <span className="mr-1 font-semibold text-slate-400">
                Formasi ADN:
              </span>
              {profile.preferredFormations.slice(0, 3).map((fid) => (
                <span
                  key={`dna-f-${fid}`}
                  className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono font-semibold text-emerald-300"
                >
                  {formations[fid]?.name ?? fid}
                </span>
              ))}
            </div>
          )}
          {strategies && (
            <div className="flex flex-wrap items-center gap-1 text-[10px]">
              <span className="mr-1 font-semibold text-slate-400">
                Taktik ADN:
              </span>
              {profile.coreTactics.slice(0, 3).map((sid) => (
                <span
                  key={`dna-s-${sid}`}
                  className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-semibold text-sky-300"
                >
                  {strategies[sid]?.name ?? sid}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clash Warnings Box */}
      {clashWarnings.length > 0 && (
        <div
          className={`rounded-xl border p-3 text-xs space-y-1.5 ${
            isClash
              ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
              : 'border-amber-500/45 bg-amber-950/35 text-amber-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {isClash
                  ? 'Peringatan Benturan Filosofi!'
                  : 'Peringatan Ketidakselarasan ADN'}
              </span>
            </span>
            {hasPenalty && (
              <span className="rounded-md bg-black/30 px-2 py-0.5 font-mono text-[11px] tabular-nums">
                Penalti Aktif: OVR {fmtSigned(ovrMod)} · Harmoni{' '}
                {fmtSigned(harmonyMod)}
              </span>
            )}
          </div>
          <ul className="list-disc space-y-0.5 pl-4 text-[11px] leading-snug opacity-95">
            {clashWarnings.map((warn, idx) => (
              <li key={`clash-${idx}`}>{warn}</li>
            ))}
          </ul>
          {isClash && (
            <p className="text-[10px] font-medium text-rose-300/90">
              Jika tim seri atau kalah saat berstatus Benturan Filosofi, penalti
              penurunan moral pemain digandakan.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
