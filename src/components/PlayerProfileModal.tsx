// src/components/PlayerProfileModal.tsx

import React from 'react';
import { Award, ShieldCheck, X } from 'lucide-react';
import type { DynastyPlayer } from '../engine/cbaCapAndDraftEngine';
import { deriveInitialPlayerTraits } from '../engine/dynamicTraitsAndSalaryEngine';
import type { Player } from '../engine/quantumEngine';
import {
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import { TraitBadgeList } from './TraitBadgeList';
import {
  getQualitativePotentialColor,
  getQualitativePotentialLabel,
} from '../utils/scoutingLabel';
import { calculateAdjustedPlayerValuation } from '../engine/balancingAndAntiExploitEngine';
import type {
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';

interface PlayerProfileModalProps {
  player: Player | null;
  roleLabel: string;
  contractInfo?: DynastyPlayer['contract'] | null;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  twoWayAppsRemaining?: number | null;
  onPromoteTwoWay?: (playerId: string) => void;
  onClose: () => void;
}

const CONTRACT_LABEL: Record<string, string> = {
  STANDARD: 'Standar',
  ROOKIE_SCALE: 'Pemain Muda',
  MAX_CONTRACT: 'Bintang Utama',
  MID_LEVEL_EXCEPTION: 'Pengecualian Gaji',
  VETERAN_MIN: 'Minimum Liga',
  TWO_WAY: 'Cadangan U-21',
};

function getStatTone(value: number): string {
  if (value >= 85) return 'text-emerald-300';
  if (value >= 75) return 'text-sky-300';
  if (value >= 65) return 'text-amber-300';
  return 'text-slate-300';
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  roleLabel,
  contractInfo,
  isCaptain = false,
  isViceCaptain = false,
  twoWayAppsRemaining,
  onPromoteTwoWay,
  onClose,
}) => {
  if (!player) return null;

  const injured = getPlayerInjuredRemaining(player);
  const suspended = getPlayerSuspendedRemaining(player);
  const ovr = player.overall ?? player.baseOvr;
  const pot = player.potential ?? ovr;
  const stamina = Math.round(player.stamina ?? 0);
  const morale = Math.round(player.morale ?? 70);
  const effectiveContract = contractInfo ?? player.contract ?? null;
  const isTwoWay = Boolean(effectiveContract?.isTwoWay);
  const resolvedTraits =
    player.traits && player.traits.length > 0
      ? player.traits
      : deriveInitialPlayerTraits({
          id: player.id,
          name: player.name,
          age: player.age,
          overall: ovr,
          primaryPosition: player.primaryPos,
          shooting: player.shooting,
          physical: player.physical,
          yearsWithClub: effectiveContract?.yearsWithClub ?? 2,
          potential: pot,
        });
  const valuationEntity: DynastyPlayerEntity = {
    id: player.id,
    name: player.name,
    age: player.age,
    shirtNumber: player.shirtNumber ?? 0,
    overall: ovr,
    potential: pot,
    primaryPosition: player.primaryPos as TacticalPosition,
    secondaryPositions: (player.secondaryPositions ?? []) as TacticalPosition[],
    attributes: {
      pace: player.pace ?? ovr,
      shooting: player.shooting ?? ovr,
      passing: player.passing ?? ovr,
      dribbling: player.dribbling ?? ovr,
      defending: player.defending ?? ovr,
      physical: player.physical ?? ovr,
      vision: player.vision ?? ovr,
      heading: player.heading ?? ovr,
      goalkeeping: player.goalkeeping ?? 20,
    },
    stamina,
    marketValue:
      player.marketValue ??
      Math.max(0.5, (effectiveContract?.annualSalary ?? 1.2) * 3.5),
    injuryMatchesRemaining: injured,
    suspendedMatchesRemaining: suspended,
    suspensionMatchesRemaining: suspended,
    yellowCardsAccumulated:
      player.yellowCardsAccumulated ?? player.yellowCards ?? 0,
    yellowCardsSeason: player.seasonYellowCards ?? player.yellowCards ?? 0,
    redCardsSeason: player.seasonRedCards ?? 0,
    seasonStats: {
      appearances: player.seasonApps ?? 0,
      goals: player.seasonGoals ?? 0,
      assists: player.seasonAssists ?? 0,
      cleanSheets: player.seasonCleanSheets ?? 0,
      averageRating: player.seasonAvgRating ?? 6.5,
    },
    traits: resolvedTraits,
    contract: effectiveContract ?? {
      annualSalary: 1.2,
      yearsRemaining: 2,
      contractType: 'STANDARD',
      yearsWithClub: 1,
      hasTeamOption: false,
      isTwoWay: false,
      twoWayCallUpsUsed: 0,
    },
  };
  const adjustedValuation = calculateAdjustedPlayerValuation(valuationEntity);

  const attrs = [
    { label: 'Kecepatan', value: player.pace ?? ovr },
    { label: 'Tembakan', value: player.shooting ?? ovr },
    { label: 'Operan', value: player.passing ?? ovr },
    { label: 'Dribel', value: player.dribbling ?? ovr },
    { label: 'Bertahan', value: player.defending ?? ovr },
    { label: 'Fisik', value: player.physical ?? ovr },
    { label: 'Visi', value: player.vision ?? ovr },
    { label: 'Sundulan', value: player.heading ?? ovr },
    { label: 'Kiper', value: player.goalkeeping ?? 20 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-profile-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-700 bg-slate-900 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                {player.primaryPos}
              </span>
              <span className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                {roleLabel}
              </span>
              {isCaptain && (
                <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  Kapten
                </span>
              )}
              {!isCaptain && isViceCaptain && (
                <span className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                  Wakil Kapten
                </span>
              )}
            </div>
            <h2
              id="player-profile-title"
              className="mt-1.5 font-display text-lg font-extrabold text-white"
            >
              {player.shirtNumber ? `#${player.shirtNumber} ` : ''}
              {player.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Usia {player.age} tahun
              {player.secondaryPositions && player.secondaryPositions.length > 0
                ? ` · Posisi Alternatif: ${player.secondaryPositions.join(', ')}`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil pemain"
            className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Core Summary */}
        <div className="mt-3.5 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[10px] text-slate-400">OVR</div>
            <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
              {ovr}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[10px] text-slate-400">Proyeksi</div>
            <div
              className={`mt-1 text-[11px] font-bold leading-tight ${getQualitativePotentialColor(
                ovr,
                pot,
                player.age
              )}`}
            >
              {getQualitativePotentialLabel(ovr, pot, player.age)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[10px] text-slate-400">Kebugaran</div>
            <div
              className={`font-mono text-lg font-extrabold tabular-nums ${
                stamina < 50
                  ? 'text-rose-300'
                  : stamina < 65
                    ? 'text-amber-300'
                    : 'text-sky-300'
              }`}
            >
              {stamina}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[10px] text-slate-400">Moral</div>
            <div className="font-mono text-lg font-extrabold text-slate-100 tabular-nums">
              {morale}
            </div>
          </div>
        </div>

        {/* Status Warning */}
        {(injured > 0 || suspended > 0) && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-200">
            {injured > 0
              ? `Cedera: absen ${injured} laga lagi.`
              : `Skorsing: absen ${suspended} laga lagi.`}
          </div>
        )}

        {/* Sifat & Karakter Dinamis */}
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
            Sifat &amp; Karakter
          </h3>
          <TraitBadgeList
            traits={resolvedTraits}
            variant="detailed"
            emptyText="Belum memiliki sifat khusus musim ini."
          />
        </div>

        {/* Full Attributes */}
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
            Rincian Atribut
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {attrs.map((a) => (
              <div
                key={a.label}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-xs"
              >
                <span className="text-slate-400">{a.label}</span>
                <span
                  className={`font-mono font-extrabold tabular-nums ${getStatTone(
                    Math.round(a.value)
                  )}`}
                >
                  {Math.round(a.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Season Stats */}
        <div className="mt-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span>Catatan Musim Ini</span>
          </h3>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="rounded-xl bg-slate-950/60 p-2">
              <div className="text-[10px] text-slate-400">Main</div>
              <div className="font-mono font-bold text-slate-100 tabular-nums">
                {player.seasonApps ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2">
              <div className="text-[10px] text-slate-400">Gol</div>
              <div className="font-mono font-bold text-emerald-300 tabular-nums">
                {player.seasonGoals ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2">
              <div className="text-[10px] text-slate-400">Assist</div>
              <div className="font-mono font-bold text-sky-300 tabular-nums">
                {player.seasonAssists ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2">
              <div className="text-[10px] text-slate-400">Nirbobol</div>
              <div className="font-mono font-bold text-amber-300 tabular-nums">
                {player.seasonCleanSheets ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Career Totals & Earned Awards */}
        {(() => {
          const ca = player.careerAwards;
          const awardBadges = [
            { label: "Ballon d'Or", count: ca?.ballonDor ?? 0, cls: 'border-amber-500/40 bg-amber-950/30 text-amber-200' },
            { label: 'Sepatu Emas', count: ca?.goldenBoot ?? 0, cls: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200' },
            { label: 'Playmaker', count: ca?.playmaker ?? 0, cls: 'border-sky-500/40 bg-sky-950/30 text-sky-200' },
            { label: 'Sarung Tangan Emas', count: ca?.goldenGlove ?? 0, cls: 'border-teal-500/40 bg-teal-950/30 text-teal-200' },
            { label: 'Bek Terbaik', count: ca?.defenderOfSeason ?? 0, cls: 'border-indigo-500/40 bg-indigo-950/30 text-indigo-200' },
            { label: 'Gelandang Terbaik', count: ca?.midfielderOfSeason ?? 0, cls: 'border-violet-500/40 bg-violet-950/30 text-violet-200' },
            { label: 'Pemain Muda', count: ca?.youngPlayerOfSeason ?? 0, cls: 'border-lime-500/40 bg-lime-950/30 text-lime-200' },
            { label: 'Best XI', count: ca?.teamOfTheSeason ?? 0, cls: 'border-slate-600 bg-slate-800/70 text-slate-200' },
          ].filter((b) => b.count > 0);
          const hasCareerTotals =
            (player.careerApps ?? 0) > 0 || awardBadges.length > 0;
          if (!hasCareerTotals) return null;
          return (
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-3 space-y-2.5">
              <div className="text-xs font-bold text-slate-200">
                Rekam Jejak Karier &amp; Penghargaan
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                <div className="rounded-lg bg-slate-900/80 py-1.5">
                  <div className="text-[9px] text-slate-400">Main</div>
                  <div className="font-mono font-bold text-slate-100 tabular-nums">
                    {player.careerApps ?? player.seasonApps ?? 0}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 py-1.5">
                  <div className="text-[9px] text-slate-400">Gol</div>
                  <div className="font-mono font-bold text-emerald-300 tabular-nums">
                    {player.careerGoals ?? player.seasonGoals ?? 0}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 py-1.5">
                  <div className="text-[9px] text-slate-400">Assist</div>
                  <div className="font-mono font-bold text-sky-300 tabular-nums">
                    {player.careerAssists ?? player.seasonAssists ?? 0}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 py-1.5">
                  <div className="text-[9px] text-slate-400">CS</div>
                  <div className="font-mono font-bold text-teal-300 tabular-nums">
                    {player.careerCleanSheets ?? player.seasonCleanSheets ?? 0}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 py-1.5">
                  <div className="text-[9px] text-slate-400">MOTM</div>
                  <div className="font-mono font-bold text-amber-300 tabular-nums">
                    {player.careerMotm ?? player.seasonMotmCount ?? 0}
                  </div>
                </div>
              </div>
              {awardBadges.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {awardBadges.map((b) => (
                    <span
                      key={b.label}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${b.cls}`}
                    >
                      {b.label} ×{b.count}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500">
                  Belum ada penghargaan individu liga.
                </div>
              )}
            </div>
          );
        })()}

        {/* Contract Details */}
        {effectiveContract && (
          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Informasi Kontrak</span>
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-xs">
              <span className="text-slate-400">Jenis Kontrak</span>
              <span className="text-right font-semibold text-slate-100">
                {CONTRACT_LABEL[effectiveContract.contractType] ?? 'Standar'}
              </span>
              <span className="text-slate-400">Gaji</span>
              <span className="text-right font-mono font-bold text-sky-300 tabular-nums">
                €{effectiveContract.annualSalary.toFixed(2)}M/thn · €
                {Math.round((effectiveContract.annualSalary * 1000) / 52)}rb/pekan
              </span>
              <span className="text-slate-400">Sisa Durasi</span>
              <span className="text-right font-mono font-bold text-slate-100 tabular-nums">
                {effectiveContract.yearsRemaining} musim
                {effectiveContract.hasTeamOption ? ' (+Opsi 1 Thn)' : ''}
              </span>
              <span className="text-slate-400">Nilai Jual Pasar</span>
              <span className="text-right font-mono font-bold text-amber-300 tabular-nums">
                €{adjustedValuation.adjustedMarketValue.toFixed(2)}M
              </span>
              {adjustedValuation.transferBlockedReason && (
                <div className="col-span-2 mt-1 rounded-lg border border-rose-500/40 bg-rose-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200">
                  {adjustedValuation.transferBlockedReason}
                </div>
              )}
              {effectiveContract.yearsWithClub >= 2 && !isTwoWay && (
                <>
                  <span className="text-slate-400">Status Khusus</span>
                  <span className="text-right font-semibold text-emerald-300">
                    Hak Loyalitas Klub
                  </span>
                </>
              )}
              {isTwoWay && typeof twoWayAppsRemaining === 'number' && (
                <>
                  <span className="text-slate-400">Sisa Kuota Laga</span>
                  <span className="text-right font-mono font-bold text-amber-300 tabular-nums">
                    {twoWayAppsRemaining}/12 laga
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Promote Action for Academy U-21 */}
        {isTwoWay && onPromoteTwoWay && (
          <button
            type="button"
            onClick={() => {
              onPromoteTwoWay(player.id);
              onClose();
            }}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            Promosikan ke Tim Utama
          </button>
        )}
      </div>
    </div>
  );
};
