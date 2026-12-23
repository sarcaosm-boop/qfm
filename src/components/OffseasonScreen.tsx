// src/components/OffseasonScreen.tsx

import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Play,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  CBA_CONSTANTS,
  ClubCbaState,
  DraftProspect,
  DynastyPlayer,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  generateAnnualDraftPool,
  validateContractSigning,
} from '../engine/cbaCapAndDraftEngine';
import { Coach, Player } from '../engine/quantumEngine';
import { ClubState, OffseasonPreparationState } from '../engine/seasonEngine';
import { EnrichedSeasonAwards, OffseasonStage } from '../types/game';
import { PrimaryCtaButton } from './PrimaryCtaButton';
import {
  getQualitativePotentialColor,
  getQualitativePotentialLabel,
} from '../utils/scoutingLabel';

interface OffseasonScreenProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  offseasonState: OffseasonPreparationState;
  awardsDisplay?: EnrichedSeasonAwards | null;
  offseasonStage: OffseasonStage;
  cbaState: ClubCbaState;
  onProceedToRegenDraft: () => void;
  onSelectReplacementCoach?: (coachId: string) => void;
  onDraftProspect: (prospect: DraftProspect) => void;
  onProceedToMarket: () => void;
  onResolveTeamOption: (playerId: string, exercise: boolean) => void;
  onResignExpiredFa: (playerId: string) => void;
  onDismissExpiredFa: (playerId: string) => void;
  onSignFreeAgent: (
    player: DynastyPlayer,
    offeredSalary: number,
    years: number,
    asTwoWay?: boolean
  ) => void;
  onStartNextSeason: () => void;
}

const POS_OPTIONS = [
  'ST',
  'LW',
  'RW',
  'CAM',
  'CM',
  'CDM',
  'CB',
  'LB',
  'RB',
  'GK',
];

function formatEuroM(val: number): string {
  return `€${(Math.round(val * 100) / 100).toFixed(2)}M`;
}

export const OffseasonScreen: React.FC<OffseasonScreenProps> = ({
  gamerClub,
  players,
  coaches,
  offseasonState,
  awardsDisplay,
  offseasonStage,
  cbaState,
  onProceedToRegenDraft,
  onSelectReplacementCoach,
  onDraftProspect,
  onProceedToMarket,
  onResolveTeamOption,
  onResignExpiredFa,
  onDismissExpiredFa,
  onSignFreeAgent,
  onStartNextSeason,
}) => {
  const [progressionFilter, setProgressionFilter] = useState<'GAMER' | 'ALL'>(
    'GAMER'
  );
  const [roundFilter, setRoundFilter] = useState<'ALL' | 1 | 2>('ALL');
  const [posFilter, setPosFilter] = useState<string>('ALL');

  const capReport = useMemo(
    () => evaluateClubCapStatus(cbaState.roster, cbaState.finances),
    [cbaState.roster, cbaState.finances]
  );

  const draftPool = useMemo(
    () => generateAnnualDraftPool(cbaState.seasonYear, 40),
    [cbaState.seasonYear]
  );

  const filteredDraftPool = useMemo(
    () =>
      draftPool.filter((p) => {
        if (roundFilter !== 'ALL' && p.projectedRound !== roundFilter) {
          return false;
        }
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        return true;
      }),
    [draftPool, roundFilter, posFilter]
  );

  const gamerRetirements = useMemo(
    () => offseasonState.retiredPlayers.filter((r) => r.clubId === gamerClub.id),
    [offseasonState.retiredPlayers, gamerClub.id]
  );

  const visibleProgressions = useMemo(() => {
    const base =
      progressionFilter === 'GAMER'
        ? offseasonState.ageProgressions.filter(
            (a) => a.clubId === gamerClub.id
          )
        : offseasonState.ageProgressions;
    return [...base].sort((a, b) => b.newOvr - a.newOvr);
  }, [offseasonState.ageProgressions, gamerClub.id, progressionFilter]);

  const resolvedAwards = awardsDisplay ?? offseasonState.awards;

  const steps: Array<{ id: OffseasonStage; num: number; label: string }> = [
    { id: 'AWARDS_REPORT', num: 1, label: 'Penghargaan, Pajak & Opsi' },
    { id: 'REGEN_DRAFT', num: 2, label: 'Rookie Draft Pool (40)' },
    { id: 'TRANSFER_MARKET', num: 3, label: 'Bursa Free Agent' },
  ];
  const currentIdx = steps.findIndex((s) => s.id === offseasonStage);

  return (
    <section className="mx-auto max-w-[1160px] space-y-5 px-4 py-6 pb-20 sm:px-6">
      {/* Header Stepper */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Trophy className="h-4 w-4" />
              <span>
                Siklus Akhir Musim — Menuju Musim #{offseasonState.newSeasonNumber}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
              {gamerClub.name} · Finis #{offseasonState.gamerFinalRank}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-mono">
            <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-300">
              Sisa Ruang Gaji {formatEuroM(capReport.availableCapSpace)}
            </span>
            <span className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-bold text-amber-200">
              Kas {formatEuroM(cbaState.finances.treasuryCash)}
            </span>
            <span className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-bold text-sky-200">
              Skuad {capReport.activeRosterCount}/23 (+{capReport.twoWayCount}/2 U-21)
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {steps.map((st, idx) => {
            const done = idx < currentIdx;
            const active = idx === currentIdx;
            return (
              <div
                key={st.id}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                    : done
                      ? 'border-slate-700 bg-slate-800/70 text-slate-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px]">
                    {st.num}
                  </span>
                )}
                <span className="truncate">{st.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* LANGKAH 1: PENGHARGAAN, KEUANGAN CBA, & OPSI KONTRAK */}
      {offseasonStage === 'AWARDS_REPORT' && (
        <div className="space-y-4">
          {/* Keuangan Akhir Musim CBA */}
          <div className="rounded-2xl border border-amber-500/35 bg-slate-900/90 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Wallet className="h-4 w-4" />
              <span>Laporan Kas, Pajak Mewah &amp; Transisi Kontrak CBA</span>
            </div>
            {cbaState.lastSeasonLog.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-200">
                {cbaState.lastSeasonLog.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-300">
                Estimasi pendapatan tiket &amp; hadiah klasemen #{offseasonState.gamerFinalRank}:{' '}
                <strong className="text-emerald-300">
                  {formatEuroM(offseasonState.seasonRevenueEstimate)}
                </strong>
                .
              </p>
            )}
          </div>

          {/* Keputusan Team Option & Kontrak Habis */}
          {(cbaState.pendingTeamOptions.length > 0 ||
            cbaState.pendingFreeAgents.length > 0) && (
            <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-5 space-y-3">
              <h2 className="text-sm font-bold text-sky-300">
                Keputusan Kontrak &amp; Team Option Pemain Muda
              </h2>
              {cbaState.pendingTeamOptions.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
                >
                  <div>
                    <strong className="text-white">{p.name}</strong> (
                    {p.position}, OVR {p.overall}, Usia {p.age}) — Opsi Tim
                    Rookie {formatEuroM(p.contract.annualSalary)}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveTeamOption(p.id, true)}
                      className="min-h-[48px] rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-slate-950"
                    >
                      Aktifkan +1 Thn
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveTeamOption(p.id, false)}
                      className="min-h-[48px] rounded-lg border border-rose-500/40 px-3 text-[11px] font-bold text-rose-300"
                    >
                      Lepas
                    </button>
                  </div>
                </div>
              ))}
              {cbaState.pendingFreeAgents.map((p) => {
                const fair = estimateFairMarketSalary({
                  overall: p.overall,
                  age: p.age,
                  yearsWithClub: p.contract.yearsWithClub,
                });
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
                  >
                    <div>
                      <strong className="text-white">{p.name}</strong> (
                      {p.position}, OVR {p.overall}, Usia {p.age}) — Kontrak
                      Habis (Nilai pasar {formatEuroM(fair)}
                      {p.contract.yearsWithClub >= 2 ? ', Hak Loyalitas Klub' : ''})
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onResignExpiredFa(p.id)}
                        className="min-h-[48px] rounded-lg bg-sky-500 px-3 text-[11px] font-bold text-slate-950"
                      >
                        Perpanjang 2 Thn
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissExpiredFa(p.id)}
                        className="min-h-[48px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-300"
                      >
                        Lepas
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Awards Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Ballon d'Or", card: resolvedAwards.ballonDor },
              { title: 'Sepatu Emas', card: resolvedAwards.goldenBoot },
              { title: 'Playmaker Terbaik', card: resolvedAwards.playmaker },
              { title: 'Sarung Tangan Emas', card: resolvedAwards.goldenGlove },
              ...(resolvedAwards.defenderOfSeason
                ? [
                    {
                      title: 'Bek Terbaik',
                      card: resolvedAwards.defenderOfSeason,
                    },
                  ]
                : []),
              ...(resolvedAwards.midfielderOfSeason
                ? [
                    {
                      title: 'Gelandang Terbaik',
                      card: resolvedAwards.midfielderOfSeason,
                    },
                  ]
                : []),
              ...(resolvedAwards.youngPlayerOfSeason
                ? [
                    {
                      title: 'Pemain Muda Terbaik',
                      card: resolvedAwards.youngPlayerOfSeason,
                    },
                  ]
                : []),
            ].map(({ title, card }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>{title}</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold text-white">
                  {card.playerName}
                </div>
                <div className="text-[11px] text-slate-400">
                  {card.clubName} • {card.primaryPos}
                </div>
                <div className="mt-2 font-mono text-xs font-bold text-emerald-300">
                  {card.metricValue} {card.metricLabel}
                </div>
              </div>
            ))}
            {resolvedAwards.managerOfSeason && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>Pelatih Terbaik</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold text-white">
                  {resolvedAwards.managerOfSeason.coachName}
                </div>
                <div className="text-[11px] text-slate-400">
                  {resolvedAwards.managerOfSeason.clubName}
                </div>
                <div className="mt-2 font-mono text-xs font-bold text-emerald-300">
                  {resolvedAwards.managerOfSeason.detail}
                </div>
              </div>
            )}
          </div>

          {resolvedAwards.clubAwards && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: 'Serangan Terbaik',
                  item: resolvedAwards.clubAwards.bestAttack,
                },
                {
                  title: 'Pertahanan Terbaik',
                  item: resolvedAwards.clubAwards.bestDefense,
                },
                {
                  title: 'Fair Play Award',
                  item: resolvedAwards.clubAwards.fairPlay,
                },
                {
                  title: 'Kejutan Musim Ini',
                  item: resolvedAwards.clubAwards.overachiever,
                },
              ].map(({ title, item }) => (
                <div
                  key={title}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs"
                >
                  <div className="text-[10px] font-bold uppercase text-amber-300">
                    {title}
                  </div>
                  <div className="mt-1 truncate font-bold text-white">
                    {item.clubName}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {item.metricText}
                  </div>
                </div>
              ))}
            </div>
          )}

          {resolvedAwards.ballonDorTop5.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-amber-300">
                5 Besar Ballon d&apos;Or
              </h3>
              <div className="divide-y divide-slate-800/70">
                {resolvedAwards.ballonDorTop5.map((cand, idx) => (
                  <div
                    key={cand.playerId}
                    className="flex items-center justify-between gap-2 py-1.5 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="mr-2 font-mono font-bold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold text-white">
                        {cand.playerName}
                      </span>{' '}
                      <span className="text-slate-400">
                        ({cand.clubName} · {cand.primaryPos})
                      </span>
                    </div>
                    <span className="shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                      {cand.indexScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Retired Coach Replacement if needed */}
          {offseasonState.gamerCoachRetired &&
            offseasonState.gamerCoachCandidates.length > 0 &&
            onSelectReplacementCoach && (
              <div className="rounded-2xl border border-rose-500/40 bg-slate-900/90 p-4 space-y-2.5">
                <div className="text-sm font-bold text-rose-300">
                  Pelatih Kepala Pensiun — Pilih Pengganti
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {offseasonState.gamerCoachCandidates.map((c: Coach) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectReplacementCoach(c.id)}
                      className={`min-h-[48px] rounded-xl border p-3 text-left text-xs ${
                        gamerClub.coachId === c.id
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-slate-700 bg-slate-950/70'
                      }`}
                    >
                      <div className="font-bold text-white">{c.name}</div>
                      <div className="text-slate-400">
                        Rating {c.rating} • Usia {c.age}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

          {/* Retirements & Age Progression */}
          {gamerRetirements.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 text-xs text-slate-300">
              <strong className="text-white">Pemain Pensiun Klub Anda:</strong>{' '}
              {gamerRetirements
                .map((r) => `${r.player.name} (${r.player.age} thn)`)
                .join(', ')}
            </div>
          )}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Perkembangan Atribut Musim Baru
              </h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setProgressionFilter('GAMER')}
                  className={`min-h-[48px] rounded-lg px-3 text-[11px] font-bold ${
                    progressionFilter === 'GAMER'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Klub Saya
                </button>
                <button
                  type="button"
                  onClick={() => setProgressionFilter('ALL')}
                  className={`min-h-[48px] rounded-lg px-3 text-[11px] font-bold ${
                    progressionFilter === 'ALL'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Semua Klub
                </button>
              </div>
            </div>
            <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
              {visibleProgressions.slice(0, 36).map((item) => {
                const diff = item.newOvr - item.oldOvr;
                return (
                  <div
                    key={item.playerId}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-slate-200">
                      {item.playerName}{' '}
                      <span className="text-slate-500">({item.newAge})</span>
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        diff > 0
                          ? 'text-emerald-300'
                          : diff < 0
                            ? 'text-rose-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {item.oldOvr} → {item.newOvr}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <PrimaryCtaButton
              label="Lanjut ke Rookie Draft Pool (40 Prospek)"
              showArrow
              onClick={onProceedToRegenDraft}
            />
          </div>
        </div>
      )}

      {/* LANGKAH 2: ROOKIE DRAFT POOL (40 PROSPEK) */}
      {offseasonStage === 'REGEN_DRAFT' && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                <GraduationCap className="h-4 w-4" />
                <span>
                  Rookie Draft Pool Musim #{cbaState.seasonYear} (40 Prospek)
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Pilih pemain menggunakan jatah Draft Pick Anda ({cbaState.finances.draftPicks.length} pick tersisa) — kontrak Rookie Scale 3+1 tahun.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 1, 2] as const).map((r) => (
                <button
                  key={String(r)}
                  type="button"
                  onClick={() => setRoundFilter(r)}
                  className={`min-h-[48px] rounded-xl px-3 text-xs font-bold ${
                    roundFilter === r
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {r === 'ALL' ? 'Semua' : `Putaran ${r}`}
                </button>
              ))}
              <select
                value={posFilter}
                onChange={(e) => setPosFilter(e.target.value)}
                className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
              >
                <option value="ALL">Semua Posisi</option>
                {POS_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredDraftPool.map((prospect) => {
              const pickRank = Number(prospect.id.split('_').pop()) || 0;
              const isDrafted = cbaState.draftedIds.includes(prospect.id);
              const noPick = cbaState.finances.draftPicks.length === 0;
              const isFull =
                capReport.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX;
              return (
                <div
                  key={prospect.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    isDrafted
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : 'border-slate-800 bg-slate-950/75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                        #{pickRank} • R{prospect.projectedRound}
                      </span>
                      <span className="truncate text-xs font-extrabold text-white">
                        {prospect.name}
                      </span>
                      <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                        {prospect.position}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {prospect.archetype} • Usia {prospect.age}
                    </div>
                    <div className="mt-1 flex gap-2 text-[11px]">
                      <span className="font-bold text-white">
                        OVR {prospect.overall}
                      </span>
                      <span
                        className={`font-bold ${getQualitativePotentialColor(
                          prospect.overall,
                          prospect.potential,
                          prospect.age
                        )}`}
                      >
                        {getQualitativePotentialLabel(
                          prospect.overall,
                          prospect.potential,
                          prospect.age
                        )}
                      </span>
                      <span className="text-amber-200">
                        {formatEuroM(prospect.rookieScaleSalary)}/thn
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isDrafted || noPick || isFull}
                    onClick={() => onDraftProspect(prospect)}
                    className={`min-h-[48px] shrink-0 rounded-xl px-3 text-xs font-extrabold ${
                      isDrafted
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : noPick || isFull
                          ? 'bg-slate-800 text-slate-500'
                          : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {isDrafted ? 'Direkrut' : 'Draft Pemain'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <PrimaryCtaButton
              label="Lanjut ke Bursa Free Agent"
              showArrow
              onClick={onProceedToMarket}
            />
          </div>
        </div>
      )}

      {/* LANGKAH 3: BURSA FREE AGENT & MULAI MUSIM BARU */}
      {offseasonStage === 'TRANSFER_MARKET' && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Bursa Pemain Bebas Kontrak Pra-Musim #{offseasonState.newSeasonNumber}
              </h2>
              <p className="text-xs text-slate-400">
                Rekrut menggunakan Sisa Ruang Gaji ({formatEuroM(capReport.availableCapSpace)}), Slot Pengecualian Gaji ({capReport.canUseTaxpayerMLE ? formatEuroM(cbaState.finances.mleRemaining) : 'Terkunci'}), atau Gaji Minimum Liga (€0,65M).
              </p>
            </div>
            <button
              type="button"
              onClick={onStartNextSeason}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Pekan 1 Musim #{offseasonState.newSeasonNumber}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {cbaState.freeAgentPool.map((fa) => {
              const check = validateContractSigning({
                roster: cbaState.roster,
                finances: cbaState.finances,
                offeredSalary: fa.contract.annualSalary,
                isBirdRightsExtension: false,
                isTwoWaySigning: fa.contract.isTwoWay,
              });
              return (
                <div
                  key={fa.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                >
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {fa.name}{' '}
                      <span className="text-slate-400">
                        ({fa.position} • Usia {fa.age})
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      OVR <strong className="text-amber-300">{fa.overall}</strong>{' '}
                      •{' '}
                      <strong
                        className={getQualitativePotentialColor(
                          fa.overall,
                          fa.potential,
                          fa.age
                        )}
                      >
                        {getQualitativePotentialLabel(
                          fa.overall,
                          fa.potential,
                          fa.age
                        )}
                      </strong>{' '}
                      • {formatEuroM(fa.contract.annualSalary)}
                      {fa.contract.isTwoWay ? ' (Cadangan U-21)' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!check.allowed}
                    onClick={() =>
                      onSignFreeAgent(
                        fa,
                        fa.contract.annualSalary,
                        fa.contract.isTwoWay ? 1 : 2,
                        fa.contract.isTwoWay
                      )
                    }
                    className="min-h-[48px] rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    Rekrut
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
