// ============================================================================
// OFFSEASON DYNASTY WIZARD (6-STAGE NEW SEASON TRANSITION UI)
// File: src/components/OffseasonDynastyWizard.tsx
// ============================================================================

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Coins,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import { getQualitativePotentialLabel } from '../utils/scoutingLabel';
import {
  CBA_CONSTANTS,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  validateSquadSizeCompliance,
  type DraftProspect,
  type FreeAgentListing,
} from '../engine/cbaCapAndDraftEngine';
import type {
  OffseasonPhaseStep,
  OffseasonWizardState,
} from '../engine/offseasonDynastyEngine';
import { POSITION_INDONESIAN_LABELS } from '../engine/quantumEngine';

interface OffseasonDynastyWizardProps {
  wizardState: OffseasonWizardState;
  userClub: ClubEntity;
  auditIssues: string[];
  onAdvanceToAging: () => void;
  onAdvanceToOptions: () => void;
  onExerciseTeamOption: (playerId: string) => void;
  onDeclineTeamOption: (playerId: string) => void;
  onAdvanceToDraft: () => void;
  onSimDraftUntilUserPick: () => void;
  onDraftProspect: (prospect: DraftProspect) => void;
  onAdvanceToFreeAgency: () => void;
  onResignBirdPlayer: (playerId: string, salary: number) => void;
  onReleaseBirdPlayer: (playerId: string) => void;
  onSignFreeAgent: (listing: FreeAgentListing) => void;
  onAdvanceToAudit: () => void;
  onQuickSignVeteranMinimum: () => void;
  onLaunchNewSeason: () => void;
}

const STEP_ORDER: Array<{ id: OffseasonPhaseStep; shortLabel: string }> = [
  { id: 'FINANCE_AND_AWARDS', shortLabel: '1. Keuangan' },
  { id: 'AGING_AND_DEVELOPMENT', shortLabel: '2. Skuad' },
  { id: 'TEAM_OPTIONS_AND_EXPIRATIONS', shortLabel: '3. Opsi' },
  { id: 'ROOKIE_DRAFT_NIGHT', shortLabel: '4. Muda' },
  { id: 'BIRD_RIGHTS_AND_FREE_AGENCY', shortLabel: '5. Bursa' },
  { id: 'PRESEASON_AUDIT_AND_KICKOFF', shortLabel: '6. Audit' },
];

function formatEuro(val: number): string {
  return `€${val.toFixed(2).replace('.', ',')}M`;
}

function posLabel(pos: string): string {
  return (
    POSITION_INDONESIAN_LABELS[pos as keyof typeof POSITION_INDONESIAN_LABELS] ??
    pos
  );
}

export const OffseasonDynastyWizard: React.FC<OffseasonDynastyWizardProps> = ({
  wizardState,
  userClub,
  auditIssues,
  onAdvanceToAging,
  onAdvanceToOptions,
  onExerciseTeamOption,
  onDeclineTeamOption,
  onAdvanceToDraft,
  onSimDraftUntilUserPick,
  onDraftProspect,
  onAdvanceToFreeAgency,
  onResignBirdPlayer,
  onReleaseBirdPlayer,
  onSignFreeAgent,
  onAdvanceToAudit,
  onQuickSignVeteranMinimum,
  onLaunchNewSeason,
}) => {
  const [selectedWave, setSelectedWave] = useState<1 | 2 | 3>(1);

  const activeStepIdx = STEP_ORDER.findIndex(
    (s) => s.id === wizardState.currentStep
  );

  const legacyRoster = useMemo(
    () =>
      userClub.roster.map((p) => ({
        ...p,
        position: p.primaryPosition,
      })),
    [userClub.roster]
  );

  const capReport = useMemo(
    () => evaluateClubCapStatus(legacyRoster, userClub.finances),
    [legacyRoster, userClub.finances]
  );

  const complianceReport = useMemo(
    () => validateSquadSizeCompliance(legacyRoster),
    [legacyRoster]
  );

  const currentDraftSlot =
    wizardState.draftOrderSlots[wizardState.currentDraftPickIndex] ?? null;
  const isDraftComplete =
    wizardState.currentDraftPickIndex >= wizardState.draftOrderSlots.length ||
    wizardState.availableDraftProspects.length === 0;
  const isUserOnTheClock = Boolean(
    currentDraftSlot && currentDraftSlot.clubId === userClub.id
  );
  const canUserDraftMore =
    complianceReport.mainCount < CBA_CONSTANTS.ROSTER_MAX;

  const filteredFreeAgents = useMemo(
    () =>
      wizardState.openFreeAgentPool.filter((fa) => fa.waveTier === selectedWave),
    [wizardState.openFreeAgentPool, selectedWave]
  );

  const needsEmergencyVet =
    complianceReport.mainCount < CBA_CONSTANTS.ROSTER_MIN ||
    complianceReport.pureGkCount < CBA_CONSTANTS.MIN_PURE_GK;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-3 py-4 pb-24 sm:px-6">
      {/* Header Banner */}
      <header className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              Pergantian Musim • {wizardState.completedSeasonYear} →{' '}
              {wizardState.nextSeasonYear}
            </p>
            <h1 className="mt-0.5 font-display text-lg font-extrabold text-white sm:text-xl">
              {userClub.name}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200">
              Kas{' '}
              <strong className="text-emerald-300">
                {formatEuro(userClub.finances.treasuryCash)}
              </strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200">
              Gaji{' '}
              <strong className="text-sky-300">
                {formatEuro(capReport.totalCapPayroll)}
              </strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200">
              Skuad{' '}
              <strong className="text-amber-300">
                {complianceReport.mainCount}/{CBA_CONSTANTS.ROSTER_MAX}
              </strong>
            </span>
          </div>
        </div>

        {/* 6-Step Progress Bar */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {STEP_ORDER.map((step, idx) => {
            const isActive = idx === activeStepIdx;
            const isDone = idx < activeStepIdx;
            return (
              <div
                key={step.id}
                className={`rounded-lg border px-2 py-1.5 text-center text-[10px] font-bold sm:text-[11px] ${
                  isActive
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : isDone
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                }`}
              >
                {step.shortLabel}
              </div>
            );
          })}
        </div>
      </header>

      {/* LANGKAH 1: PENGHARGAAN & KEUANGAN */}
      {wizardState.currentStep === 'FINANCE_AND_AWARDS' && (
        <section className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {/* Penghargaan Akhir Musim */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                <Trophy className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Penghargaan Musim {wizardState.completedSeasonYear}
                </h2>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-950/20 px-3 py-2">
                  <dt className="font-semibold text-amber-200">Juara Liga</dt>
                  <dd className="text-right font-bold text-white">
                    {wizardState.awardsSummary.championClubName}
                  </dd>
                </div>
                {wizardState.awardsSummary.fullAwards ? (
                  <>
                    {[
                      {
                        label: "Ballon d'Or",
                        award: wizardState.awardsSummary.fullAwards.ballonDor,
                        valCls: 'text-amber-300',
                      },
                      {
                        label: 'Sepatu Emas',
                        award: wizardState.awardsSummary.fullAwards.goldenBoot,
                        valCls: 'text-emerald-300',
                      },
                      {
                        label: 'Playmaker Terbaik',
                        award: wizardState.awardsSummary.fullAwards.playmaker,
                        valCls: 'text-sky-300',
                      },
                      {
                        label: 'Sarung Tangan Emas',
                        award: wizardState.awardsSummary.fullAwards.goldenGlove,
                        valCls: 'text-teal-300',
                      },
                      {
                        label: 'Bek Terbaik',
                        award:
                          wizardState.awardsSummary.fullAwards.defenderOfSeason,
                        valCls: 'text-indigo-300',
                      },
                      {
                        label: 'Gelandang Terbaik',
                        award:
                          wizardState.awardsSummary.fullAwards
                            .midfielderOfSeason,
                        valCls: 'text-violet-300',
                      },
                      {
                        label: 'Pemain Muda Terbaik',
                        award:
                          wizardState.awardsSummary.fullAwards
                            .youngPlayerOfSeason,
                        valCls: 'text-lime-300',
                      },
                    ].map(({ label, award, valCls }) => (
                      <div
                        key={label}
                        className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
                      >
                        <dt className="text-slate-400">{label}</dt>
                        <dd className="text-right font-semibold text-white">
                          {award.playerName}{' '}
                          <span className="text-slate-400">
                            ({award.clubName})
                          </span>{' '}
                          <span className={`font-mono ${valCls}`}>
                            · {award.metricValue} {award.metricLabel}
                          </span>
                        </dd>
                      </div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                      <dt className="text-slate-400">Pelatih Terbaik</dt>
                      <dd className="text-right font-semibold text-white">
                        {
                          wizardState.awardsSummary.fullAwards.managerOfSeason
                            .coachName
                        }{' '}
                        <span className="text-rose-300">
                          (
                          {
                            wizardState.awardsSummary.fullAwards.managerOfSeason
                              .clubName
                          }
                          )
                        </span>
                      </dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                      <dt className="text-slate-400">Pemain Terbaik</dt>
                      <dd className="text-right font-semibold text-white">
                        {wizardState.awardsSummary.playerOfTheSeason.playerName}{' '}
                        <span className="text-slate-400">
                          ({wizardState.awardsSummary.playerOfTheSeason.clubName}{' '}
                          •{' '}
                          {wizardState.awardsSummary.playerOfTheSeason.avgRating.toFixed(
                            2
                          )}
                          )
                        </span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                      <dt className="text-slate-400">Rookie Terbaik</dt>
                      <dd className="text-right font-semibold text-white">
                        {wizardState.awardsSummary.rookieOfTheYear.playerName}{' '}
                        <span className="text-slate-400">
                          ({wizardState.awardsSummary.rookieOfTheYear.clubName})
                        </span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                      <dt className="text-slate-400">Sepatu Emas</dt>
                      <dd className="text-right font-semibold text-white">
                        {wizardState.awardsSummary.goldenBoot.playerName}{' '}
                        <span className="text-emerald-300">
                          ({wizardState.awardsSummary.goldenBoot.goals} gol)
                        </span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                      <dt className="text-slate-400">Sarung Tangan Emas</dt>
                      <dd className="text-right font-semibold text-white">
                        {wizardState.awardsSummary.goldenGlove.playerName}{' '}
                        <span className="text-sky-300">
                          ({wizardState.awardsSummary.goldenGlove.cleanSheets}{' '}
                          nirbobol)
                        </span>
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            {/* Rincian Keuangan Akhir Musim */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                <Coins className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Penyelesaian Keuangan Klub
                </h2>
              </div>
              <dl className="mt-3 space-y-2 font-mono text-xs tabular-nums">
                <div className="flex justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <dt className="font-sans text-slate-300">Hadiah &amp; Hak Siar TV</dt>
                  <dd className="font-bold text-emerald-300">
                    +{formatEuro(wizardState.userFinancialSummary.tvAndPrizeIncome)}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <dt className="font-sans text-slate-300">
                    Bagi Hasil Pajak Mewah
                  </dt>
                  <dd className="font-bold text-emerald-300">
                    +{formatEuro(wizardState.userFinancialSummary.taxRebateIncome)}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <dt className="font-sans text-slate-300">Gaji Tahunan Skuad</dt>
                  <dd className="font-bold text-rose-300">
                    -{formatEuro(wizardState.userFinancialSummary.payrollDeducted)}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <dt className="font-sans text-slate-300">Pajak Kemewahan Gaji</dt>
                  <dd className="font-bold text-rose-300">
                    -{formatEuro(wizardState.userFinancialSummary.luxuryTaxPaid)}
                  </dd>
                </div>
                {(wizardState.userFinancialSummary.deadCapCleared ?? 0) > 0 && (
                  <div className="flex justify-between rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2">
                    <dt className="font-sans text-amber-200">
                      Pelunasan Beban Gaji Putus Kontrak
                    </dt>
                    <dd className="font-bold text-amber-300">
                      {formatEuro(
                        wizardState.userFinancialSummary.deadCapCleared ?? 0
                      )}
                    </dd>
                  </div>
                )}
                {wizardState.userFinancialSummary.floorShortfallPaid > 0 && (
                  <div className="flex justify-between rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2">
                    <dt className="font-sans text-amber-200">
                      Penyesuaian Batas Bawah Gaji
                    </dt>
                    <dd className="font-bold text-amber-300">
                      -
                      {formatEuro(
                        wizardState.userFinancialSummary.floorShortfallPaid
                      )}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-3 py-2.5 text-sm">
                  <dt className="font-sans font-bold text-white">
                    Saldo Kas Akhir
                  </dt>
                  <dd className="font-extrabold text-emerald-300">
                    {formatEuro(
                      wizardState.userFinancialSummary.closingTreasuryCash
                    )}
                  </dd>
                </div>
              </dl>
              {wizardState.userFinancialSummary.secondApronPickFrozen && (
                <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-[11px] text-rose-200">
                  Peringatan Batas Zona Pajak (€125M): Hak pilih putaran pertama klub Anda musim depan digeser ke urutan terakhir.
                </p>
              )}
            </div>
          </div>

          {wizardState.awardsSummary.fullAwards && (() => {
            const full = wizardState.awardsSummary.fullAwards;
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { title: 'Serangan Terbaik', item: full.clubAwards.bestAttack },
                    { title: 'Pertahanan Terbaik', item: full.clubAwards.bestDefense },
                    { title: 'Fair Play Award', item: full.clubAwards.fairPlay },
                    { title: 'Kejutan Musim Ini', item: full.clubAwards.overachiever },
                  ].map(({ title, item }) => (
                    <div
                      key={title}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs"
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

                <div className="grid gap-3 md:grid-cols-2">
                  {full.ballonDorTop5.length > 0 && (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                        5 Besar Ballon d&apos;Or
                      </h3>
                      <div className="divide-y divide-slate-800/70">
                        {full.ballonDorTop5.map((cand, idx) => (
                          <div
                            key={`${cand.playerId}-${idx}`}
                            className="flex items-center justify-between gap-2 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-white">
                                <span className="mr-1.5 font-mono text-slate-400">
                                  #{idx + 1}
                                </span>
                                {cand.playerName}{' '}
                                <span className="text-[10px] text-slate-400">
                                  ({cand.primaryPos})
                                </span>
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {cand.clubName} · {cand.statLine}
                              </div>
                            </div>
                            <span className="shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                              {cand.indexScore}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {full.teamOfTheSeason.length > 0 && (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                        Team of the Season (Best XI)
                      </h3>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {full.teamOfTheSeason.map((slot, idx) => (
                          <div
                            key={`${slot.playerId}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0 truncate">
                              <span className="mr-1.5 font-mono text-[10px] font-bold text-sky-300">
                                {slot.primaryPos}
                              </span>
                              <span className="font-semibold text-slate-100">
                                {slot.playerName}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] font-bold text-emerald-300 tabular-nums">
                              {slot.avgRating.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onAdvanceToAging}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Perkembangan Skuad</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* LANGKAH 2: PERKEMBANGAN SKUAD */}
      {wizardState.currentStep === 'AGING_AND_DEVELOPMENT' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-extrabold text-white">
                Laporan Usia, Perkembangan &amp; Pensiun Skuad
              </h2>
            </div>

            {wizardState.userProgressionLogs.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Seluruh pemain mempertahankan rating keseluruhan stabil memasuki musim {wizardState.nextSeasonYear}.
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {wizardState.userProgressionLogs.map((item) => {
                  const diff = item.newOverall - item.oldOverall;
                  const isUp = diff > 0;
                  const isRetired = item.statusTag === 'PENSIUN';
                  const isGrad = item.statusTag === 'LULUS_ACADEMY';
                  return (
                    <div
                      key={item.playerId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-white">
                          {item.playerName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {posLabel(item.position)} • Usia {item.ageAfter} thn •{' '}
                          {getQualitativePotentialLabel(
                            item.newOverall,
                            item.potential,
                            item.ageAfter
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5 font-mono">
                        {isRetired ? (
                          <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                            PENSIUN
                          </span>
                        ) : isGrad ? (
                          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            LULUS AKADEMI
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold ${
                              isUp
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {isUp ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {item.oldOverall} → {item.newOverall}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dinamika Perubahan Sifat (Presiden, Pelatih & Pemain) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <Award className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-extrabold text-white">
                Dinamika Sifat Presiden, Pelatih &amp; Pemain
              </h2>
            </div>
            {(wizardState.traitEvolutionEvents ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Tidak ada perubahan sifat baru maupun sifat yang hilang sepanjang musim {wizardState.completedSeasonYear}.
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(wizardState.traitEvolutionEvents ?? []).map((ev, idx) => {
                  const isGained = ev.changeType === 'GAINED';
                  const roleTag =
                    ev.entityKind === 'PRESIDENT'
                      ? 'Presiden'
                      : ev.entityKind === 'COACH'
                        ? 'Pelatih'
                        : 'Pemain';
                  return (
                    <div
                      key={`${ev.entityKind}-${ev.entityName}-${ev.trait.id}-${idx}`}
                      className={`rounded-xl border p-3 text-xs ${
                        isGained
                          ? 'border-emerald-500/35 bg-emerald-950/20'
                          : 'border-rose-500/35 bg-rose-950/20'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                            {roleTag}
                          </span>
                          <span className="truncate font-bold text-white">
                            {ev.entityName}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                            isGained
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {isGained ? 'SIFAT BARU' : 'SIFAT HILANG'}
                        </span>
                      </div>
                      <div className="mt-1.5 font-semibold text-amber-200">
                        {ev.trait.name}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                        {ev.reasonText}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onAdvanceToOptions}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Opsi Klub &amp; Kontrak Habis</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* LANGKAH 3: OPSI KLUB & KONTRAK HABIS */}
      {wizardState.currentStep === 'TEAM_OPTIONS_AND_EXPIRATIONS' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <Award className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-extrabold text-white">
                Keputusan Opsi Klub Tahun Ke-4 (Pemain Muda)
              </h2>
            </div>

            {wizardState.pendingTeamOptionPlayers.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Tidak ada pemain dengan klausul Opsi Klub yang menunggu keputusan musim ini.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {wizardState.pendingTeamOptionPlayers.map((p) => {
                  const newSalary =
                    Math.round(p.contract.annualSalary * 1.22 * 100) / 100;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{p.name}</p>
                        <p className="text-xs text-slate-400">
                          {posLabel(p.primaryPosition)} • Usia {p.age} • OVR{' '}
                          <strong className="text-white">{p.overall}</strong> •{' '}
                          {getQualitativePotentialLabel(
                            p.overall,
                            p.potential,
                            p.age
                          )}{' '}
                          • Gaji saat ini{' '}
                          {formatEuro(p.contract.annualSalary)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onExerciseTeamOption(p.id)}
                          className="min-h-[48px] flex-1 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 sm:flex-none"
                        >
                          Aktifkan Opsi (+22% Gaji: {formatEuro(newSalary)})
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeclineTeamOption(p.id)}
                          className="min-h-[48px] flex-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20 sm:flex-none"
                        >
                          Tolak Opsi
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              Pemain Kontrak Habis (Hak Loyalitas Klub) Menuju Tahap 5
            </h3>
            {wizardState.userExpiringBirdPlayers.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                Tidak ada kontrak pemain utama yang berakhir musim ini.
              </p>
            ) : (
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {wizardState.userExpiringBirdPlayers.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-white">{p.name}</span>
                    <span className="text-slate-400">
                      {posLabel(p.primaryPosition)} • OVR {p.overall}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onAdvanceToDraft}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Malam Rookie Draft</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* LANGKAH 4: MALAM ROOKIE DRAFT */}
      {wizardState.currentStep === 'ROOKIE_DRAFT_NIGHT' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Malam Rookie Draft {wizardState.nextSeasonYear}
                </h2>
                <p className="text-xs text-slate-400">
                  {isDraftComplete
                    ? 'Seluruh putaran draft telah selesai.'
                    : currentDraftSlot
                      ? `Pick #${currentDraftSlot.pickNumber} (Putaran ${currentDraftSlot.round}) — ${currentDraftSlot.clubName}${isUserOnTheClock ? ' (Giliran Klub Anda!)' : ''}`
                      : 'Menyiapkan urutan draft...'}
                </p>
              </div>
              {!isDraftComplete && !isUserOnTheClock && (
                <button
                  type="button"
                  onClick={onSimDraftUntilUserPick}
                  className="min-h-[48px] rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  Simulasikan Hingga Giliran Saya
                </button>
              )}
            </div>

            {/* Urutan Draft Pick */}
            {wizardState.draftOrderSlots.length > 0 && (
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <span>
                    Urutan Draft Pick ({wizardState.draftOrderSlots.length} Slot)
                  </span>
                  <span className="text-amber-300">
                    Aktif:{' '}
                    {Math.min(
                      wizardState.currentDraftPickIndex + 1,
                      wizardState.draftOrderSlots.length
                    )}
                    /{wizardState.draftOrderSlots.length}
                  </span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {wizardState.draftOrderSlots.map((slot, slotIdx) => {
                    const isCurrent =
                      slotIdx === wizardState.currentDraftPickIndex &&
                      !isDraftComplete;
                    const isDone = slotIdx < wizardState.currentDraftPickIndex;
                    const isUserSlot = slot.clubId === userClub.id;
                    return (
                      <div
                        key={`${slot.round}_${slot.pickNumber}_${slot.clubId}`}
                        className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/50'
                            : isUserSlot
                              ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                              : isDone
                                ? 'border-slate-800/80 bg-slate-900/50 text-slate-500'
                                : 'border-slate-800 bg-slate-900/80 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
                          <span>#{slot.pickNumber}</span>
                          <span className="opacity-70">R{slot.round}</span>
                          {isUserSlot && (
                            <span className="rounded bg-emerald-500/20 px-1 text-[9px] text-emerald-300">
                              ANDA
                            </span>
                          )}
                        </div>
                        <div className="max-w-[110px] truncate text-[10px] font-semibold">
                          {slot.clubName}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Riwayat Pick Terbaru */}
            {wizardState.draftHistoryLog.length > 0 && (
              <div className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px]">
                {[...wizardState.draftHistoryLog]
                  .reverse()
                  .slice(0, 12)
                  .map((log) => (
                    <div
                      key={log.pickNumber}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 py-1 last:border-b-0"
                    >
                      <span className="text-slate-300">
                        <strong className="text-amber-300">
                          #{log.pickNumber}
                        </strong>{' '}
                        {log.clubName} memilih{' '}
                        <strong className="text-white">
                          {log.prospectName}
                        </strong>
                      </span>
                      <span className="font-mono text-slate-400">
                        {posLabel(log.position)} • OVR {log.overall} •{' '}
                        {getQualitativePotentialLabel(
                          log.overall,
                          log.potential,
                          19
                        )}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            {/* Daftar Prospek Tersedia */}
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Prospek Tersedia ({wizardState.availableDraftProspects.length})
                </h3>
                {isUserOnTheClock && !canUserDraftMore && (
                  <span className="text-[11px] font-semibold text-rose-300">
                    Skuad utama penuh ({CBA_CONSTANTS.ROSTER_MAX}/{CBA_CONSTANTS.ROSTER_MAX}).
                  </span>
                )}
              </div>
              <div className="grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {wizardState.availableDraftProspects
                  .slice(0, 24)
                  .map((prospect) => (
                    <div
                      key={prospect.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-white">
                          {prospect.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {posLabel(prospect.position)} • {prospect.age} thn •
                          OVR {prospect.overall} •{' '}
                          <strong className="text-emerald-300">
                            {getQualitativePotentialLabel(
                              prospect.overall,
                              prospect.potential,
                              prospect.age
                            )}
                          </strong>
                        </p>
                        <p className="font-mono text-[10px] text-sky-300">
                          Gaji Rookie: {formatEuro(prospect.rookieScaleSalary)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isUserOnTheClock || !canUserDraftMore}
                        onClick={() => onDraftProspect(prospect)}
                        className={`min-h-[48px] shrink-0 rounded-xl px-3 text-xs font-extrabold transition-colors ${
                          isUserOnTheClock && canUserDraftMore
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            : 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                        }`}
                      >
                        Draft Pemain
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onAdvanceToFreeAgency}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Hak Loyalitas &amp; Bursa Pemain</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* LANGKAH 5: HAK LOYALITAS & BURSA PEMAIN */}
      {wizardState.currentStep === 'BIRD_RIGHTS_AND_FREE_AGENCY' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-sky-500/30 bg-slate-900/90 p-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <Users className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-extrabold text-white">
                Perpanjangan Kontrak Klub (Hak Loyalitas Klub)
              </h2>
            </div>
            {wizardState.userExpiringBirdPlayers.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Seluruh pemain dengan Hak Loyalitas Klub sudah diputuskan.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {wizardState.userExpiringBirdPlayers.map((p) => {
                  const askSalary = estimateFairMarketSalary({
                    overall: p.overall,
                    age: p.age,
                    yearsWithClub: p.contract.yearsWithClub,
                  });
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">
                            {p.name}
                          </span>
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-sky-300 ring-1 ring-sky-400/40">
                            HAK LOYALITAS
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          {posLabel(p.primaryPosition)} • Usia {p.age} • OVR{' '}
                          {p.overall} • Permintaan {formatEuro(askSalary)}/musim
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onResignBirdPlayer(p.id, askSalary)}
                          disabled={!canUserDraftMore}
                          className={`min-h-[48px] flex-1 rounded-xl px-3.5 text-xs font-extrabold sm:flex-none ${
                            canUserDraftMore
                              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                              : 'cursor-not-allowed bg-slate-800 text-slate-500'
                          }`}
                        >
                          Perpanjang (2 Thn)
                        </button>
                        <button
                          type="button"
                          onClick={() => onReleaseBirdPlayer(p.id)}
                          className="min-h-[48px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-bold text-slate-300 hover:bg-slate-800 sm:flex-none"
                        >
                          Lepas ke Pasar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pasar Free Agency 3 Gelombang */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h2 className="text-sm font-extrabold text-white">
                Bursa Pemain Bebas Transfer (3 Gelombang)
              </h2>
              <div className="flex gap-1.5">
                {([1, 2, 3] as const).map((wave) => (
                  <button
                    key={wave}
                    type="button"
                    onClick={() => setSelectedWave(wave)}
                    className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                      selectedWave === wave
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    Gelombang {wave}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredFreeAgents.length === 0 ? (
                <p className="col-span-full py-4 text-center text-xs text-slate-400">
                  Tidak ada pemain tersisa di Gelombang {selectedWave}.
                </p>
              ) : (
                filteredFreeAgents.map((fa) => (
                  <div
                    key={fa.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-white">{fa.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {posLabel(fa.position)} • {fa.age} thn • OVR{' '}
                        {fa.overall}
                      </p>
                      <p className="font-mono text-[10px] text-emerald-300">
                        {formatEuro(fa.askingSalary)}/musim ({fa.preferredYears}{' '}
                        thn)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canUserDraftMore}
                      onClick={() => onSignFreeAgent(fa)}
                      className={`min-h-[48px] shrink-0 rounded-xl px-3 text-xs font-extrabold ${
                        canUserDraftMore
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : 'cursor-not-allowed bg-slate-800 text-slate-500'
                      }`}
                    >
                      Rekrut
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onAdvanceToAudit}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Audit Pra-Musim</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* LANGKAH 6: AUDIT PRA-MUSIM & KICK-OFF MUSIM BARU */}
      {wizardState.currentStep === 'PRESEASON_AUDIT_AND_KICKOFF' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-extrabold text-white">
                Audit Kepatuhan Skuad Pra-Musim {wizardState.nextSeasonYear}
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                <span className="block text-[10px] text-slate-400">
                  Skuad Utama
                </span>
                <strong
                  className={`text-base ${
                    complianceReport.mainCount >= CBA_CONSTANTS.ROSTER_MIN &&
                    complianceReport.mainCount <= CBA_CONSTANTS.ROSTER_MAX
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {complianceReport.mainCount}
                </strong>
                <span className="block text-[10px] text-slate-500">
                  Target 18–23
                </span>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                <span className="block text-[10px] text-slate-400">
                  Kiper Murni
                </span>
                <strong
                  className={`text-base ${
                    complianceReport.pureGkCount >= CBA_CONSTANTS.MIN_PURE_GK
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {complianceReport.pureGkCount}
                </strong>
                <span className="block text-[10px] text-slate-500">
                  Minimal 2
                </span>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                <span className="block text-[10px] text-slate-400">
                  Cadangan U-21
                </span>
                <strong className="text-base text-amber-300">
                  {complianceReport.twoWayCount}
                </strong>
                <span className="block text-[10px] text-slate-500">
                  Maksimal 2
                </span>
              </div>
            </div>

            {auditIssues.length > 0 || !complianceReport.isCompliant ? (
              <div className="mt-4 space-y-3 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5">
                <div className="flex items-start gap-2 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <ul className="list-disc space-y-1 pl-4">
                    {(auditIssues.length > 0
                      ? auditIssues
                      : complianceReport.errors
                    ).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>

                {needsEmergencyVet && (
                  <button
                    type="button"
                    onClick={onQuickSignVeteranMinimum}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-300 sm:w-auto"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Rekrut Minimum Liga (€0,65M)</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  Skuad Anda lolos seluruh audit liga dan siap memulai musim{' '}
                  {wizardState.nextSeasonYear}!
                </span>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={!complianceReport.isCompliant}
                onClick={onLaunchNewSeason}
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-extrabold sm:w-auto ${
                  complianceReport.isCompliant
                    ? 'bg-emerald-500 text-slate-950 shadow-lg hover:bg-emerald-400'
                    : 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                <span>
                  Mulai Musim Baru (Pekan 1) — {wizardState.nextSeasonYear}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
