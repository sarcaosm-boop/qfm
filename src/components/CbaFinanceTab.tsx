import React, { useMemo, useState } from 'react';
import {
  CBA_CONSTANTS,
  CapStatusReport,
  ClubCbaState,
  ClubLedgerEntry,
  ContractType,
  DraftProspect,
  DynastyPlayer,
  advanceRosterToNewSeason,
  buildAiClubDynastyPlayers,
  calculateMaxAllowedSalary,
  calculateSeasonPrizeAndTicketRevenue,
  checkFinancialSolvencyAndApron,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  evaluateTradeProposal,
  generateAnnualDraftPool,
  isTwoWayPlayerMatchdayEligible,
  validateContractSigning,
} from '../engine/cbaCapAndDraftEngine';
import { Player } from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';

interface CbaFinanceTabProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  season: number;
  cbaState: ClubCbaState;
  onExtendContract: (
    playerId: string,
    offeredSalary: number,
    years: number
  ) => void;
  onWaivePlayer: (playerId: string) => void;
  onPromoteTwoWay: (playerId: string) => void;
  onDraftProspect: (prospect: DraftProspect) => void;
  onSignFreeAgent: (
    player: DynastyPlayer,
    offeredSalary: number,
    years: number,
    asTwoWay?: boolean
  ) => void;
  onExecuteTrade: (params: {
    partnerClubId: string;
    outgoingPlayers: DynastyPlayer[];
    incomingPlayers: DynastyPlayer[];
    outgoingPickIds: string[];
  }) => void;
  onResolveTeamOption: (playerId: string, exercise: boolean) => void;
  onResignExpiredFa: (playerId: string) => void;
  onDismissExpiredFa: (playerId: string) => void;
  onResetCbaFromSquad: () => void;
}

type FrontOfficeSubTab =
  | 'SKUAD_KONTRAK'
  | 'NERACA_KAS'
  | 'DRAFT_POOL'
  | 'FREE_AGENT'
  | 'TRADE';

const CAP_TIER_META: Record<
  CapStatusReport['capTier'],
  { label: string; badgeClass: string; desc: string }
> = {
  BELOW_FLOOR: {
    label: 'Di Bawah Floor',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    desc: 'Total gaji di bawah batas minimum €75M; kekurangan dibagikan ke skuad akhir musim.',
  },
  UNDER_CAP: {
    label: 'Under Cap',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    desc: 'Ruang gaji tersedia di bawah Soft Cap €110M untuk merekrut Free Agent bebas.',
  },
  OVER_CAP_SAFE: {
    label: 'Over Cap (Aman)',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    desc: 'Melewati Soft Cap namun di bawah Pajak Mewah €135M. Gunakan Bird Rights, MLE, atau Vet Min.',
  },
  LUXURY_TAX: {
    label: 'Luxury Tax',
    badgeClass: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
    desc: 'Melewati €135M. Pajak mewah progresif 1,5x untuk zona €135M–€148M di akhir musim.',
  },
  FIRST_APRON: {
    label: 'First Apron',
    badgeClass: 'border-orange-500/50 bg-orange-500/20 text-orange-300',
    desc: 'Melewati €148M. Pajak mewah naik ke 2,0x, MLE turun ke €5,5M, dan Trade Match dibatasi 110%.',
  },
  SECOND_APRON: {
    label: 'Second Apron',
    badgeClass: 'border-rose-500/50 bg-rose-500/25 text-rose-200',
    desc: 'Melewati €162M (Hard Ceiling). Tanpa MLE, Trade maks 1 pemain keluar & 100% gaji, serta 1st Round Pick dibekukan.',
  },
};

const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  STANDARD: 'Standar',
  ROOKIE_SCALE: 'Rookie Scale',
  MAX_CONTRACT: 'Maksimum',
  MID_LEVEL_EXCEPTION: 'MLE',
  VETERAN_MIN: 'Veteran Min',
  TWO_WAY: 'Two-Way',
};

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

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function formatEuroM(value: number): string {
  return `€${round2(value).toFixed(2)}M`;
}

export const CbaFinanceTab: React.FC<CbaFinanceTabProps> = ({
  gamerClub,
  clubs,
  players,
  season,
  cbaState,
  onExtendContract,
  onWaivePlayer,
  onPromoteTwoWay,
  onDraftProspect,
  onSignFreeAgent,
  onExecuteTrade,
  onResolveTeamOption,
  onResignExpiredFa,
  onDismissExpiredFa,
  onResetCbaFromSquad,
}) => {
  const [subTab, setSubTab] = useState<FrontOfficeSubTab>('SKUAD_KONTRAK');
  const [extendingId, setExtendingId] = useState<string | null>(null);
  const [extendSalary, setExtendSalary] = useState<string>('5');
  const [extendYears, setExtendYears] = useState<number>(3);
  const [waiveConfirmId, setWaiveConfirmId] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');

  // Draft pool filter
  const [roundFilter, setRoundFilter] = useState<'ALL' | 1 | 2>('ALL');
  const [posFilter, setPosFilter] = useState<string>('ALL');

  // Free agency filters
  const [faPosFilter, setFaPosFilter] = useState<string>('ALL');

  // Trade machine state with REAL AI clubs
  const aiClubs = useMemo(
    () =>
      Object.values(clubs)
        .filter((c) => c.id !== gamerClub.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [clubs, gamerClub.id]
  );
  const [partnerClubId, setPartnerClubId] = useState<string>(
    () => aiClubs[0]?.id ?? ''
  );
  const [selectedOutIds, setSelectedOutIds] = useState<string[]>([]);
  const [selectedOutPickIds, setSelectedOutPickIds] = useState<string[]>([]);
  const [selectedInIds, setSelectedInIds] = useState<string[]>([]);

  const capReport = useMemo(
    () => evaluateClubCapStatus(cbaState.roster, cbaState.finances),
    [cbaState.roster, cbaState.finances]
  );

  const tierMeta = CAP_TIER_META[capReport.capTier];

  const standardRoster = useMemo(
    () =>
      cbaState.roster
        .filter((p) => !p.contract.isTwoWay)
        .sort((a, b) => b.contract.annualSalary - a.contract.annualSalary),
    [cbaState.roster]
  );

  const twoWayRoster = useMemo(
    () => cbaState.roster.filter((p) => p.contract.isTwoWay),
    [cbaState.roster]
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

  const filteredFreeAgents = useMemo(
    () =>
      cbaState.freeAgentPool.filter(
        (p) => faPosFilter === 'ALL' || p.position === faPosFilter
      ),
    [cbaState.freeAgentPool, faPosFilter]
  );

  const activePartnerClub = clubs[partnerClubId] ?? aiClubs[0];
  const partnerPlayers = useMemo(() => {
    if (!activePartnerClub) return [];
    return buildAiClubDynastyPlayers(activePartnerClub, players).sort(
      (a, b) => b.overall - a.overall
    );
  }, [activePartnerClub, players]);

  const outgoingPlayers = useMemo(
    () => cbaState.roster.filter((p) => selectedOutIds.includes(p.id)),
    [cbaState.roster, selectedOutIds]
  );

  const incomingPlayers = useMemo(
    () => partnerPlayers.filter((p) => selectedInIds.includes(p.id)),
    [partnerPlayers, selectedInIds]
  );

  const tradeEval = useMemo(() => {
    if (
      outgoingPlayers.length === 0 &&
      incomingPlayers.length === 0 &&
      selectedOutPickIds.length === 0
    ) {
      return {
        isLegal: false,
        reason: 'Pilih minimal satu pemain atau Draft Pick untuk ditukar.',
      };
    }
    if (incomingPlayers.length === 0) {
      return {
        isLegal: false,
        reason: 'Pilih minimal satu pemain target dari klub AI.',
      };
    }
    return evaluateTradeProposal({
      userCapStatus: capReport,
      outgoingPlayers,
      incomingPlayers,
      draftPicks: cbaState.finances.draftPicks,
      currentSeasonYear: cbaState.seasonYear,
    });
  }, [
    capReport,
    outgoingPlayers,
    incomingPlayers,
    selectedOutPickIds,
    cbaState.finances.draftPicks,
    cbaState.seasonYear,
  ]);

  const ledgerEntries: ClubLedgerEntry[] = useMemo(() => {
    const raw = Array.isArray(cbaState.finances.ledgerHistory)
      ? [...cbaState.finances.ledgerHistory].reverse()
      : [];
    if (ledgerFilter === 'IN') return raw.filter((e) => e.amount >= 0);
    if (ledgerFilter === 'OUT') return raw.filter((e) => e.amount < 0);
    return raw;
  }, [cbaState.finances.ledgerHistory, ledgerFilter]);

  const outSalaryTotal = round2(
    outgoingPlayers.reduce((sum, p) => sum + p.contract.annualSalary, 0)
  );
  const inSalaryTotal = round2(
    incomingPlayers.reduce((sum, p) => sum + p.contract.annualSalary, 0)
  );
  const projectedTradePayroll = round2(
    capReport.totalCapPayroll - outSalaryTotal + inSalaryTotal
  );

  const projectedEndOfSeason = useMemo(() => {
    return advanceRosterToNewSeason({
      roster: cbaState.roster,
      finances: cbaState.finances,
      seasonPrizeAndTicketRevenue: calculateSeasonPrizeAndTicketRevenue(6),
    });
  }, [cbaState.roster, cbaState.finances]);

  const MAX_BAR = 185;
  const pct = (val: number) => Math.max(0, Math.min(100, (val / MAX_BAR) * 100));

  const renderPlayerCard = (player: DynastyPlayer) => {
    const isBird = player.contract.yearsWithClub >= 2;
    const isTwoWay = player.contract.isTwoWay;
    const fairValue = estimateFairMarketSalary({
      overall: player.overall,
      age: player.age,
      yearsWithClub: player.contract.yearsWithClub,
    });
    const maxAllowed = calculateMaxAllowedSalary(player.contract.yearsWithClub);
    const isExtending = extendingId === player.id;
    const isConfirmingWaive = waiveConfirmId === player.id;
    const canPromote =
      isTwoWay && capReport.activeRosterCount < CBA_CONSTANTS.ROSTER_MAX;

    return (
      <div
        key={player.id}
        className={`rounded-2xl border p-3.5 transition-colors ${
          isTwoWay
            ? 'border-emerald-500/35 bg-emerald-950/15'
            : 'border-slate-800 bg-slate-950/75'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                {player.position}
              </span>
              <h4 className="truncate text-sm font-extrabold text-white">
                {player.name}
              </h4>
              {isBird && (
                <span className="rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-sky-300">
                  BIRD RIGHTS
                </span>
              )}
              {isTwoWay && (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                  TWO-WAY (Sisa: {isTwoWayPlayerMatchdayEligible(player).remainingCallUps}/12 Laga)
                </span>
              )}
              {player.contract.hasTeamOption && (
                <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                  OPSI TIM
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
              <span>
                Usia <strong className="text-slate-200">{player.age}</strong>
              </span>
              <span>
                OVR{' '}
                <strong className="text-amber-300">{player.overall}</strong>
              </span>
              <span>
                POT{' '}
                <strong className="text-emerald-300">{player.potential}</strong>
              </span>
              <span>
                {CONTRACT_TYPE_LABEL[player.contract.contractType]} •{' '}
                <strong className="text-slate-200">
                  {player.contract.yearsRemaining} thn
                </strong>
              </span>
              <span>
                Masa bakti: {player.contract.yearsWithClub} thn
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm font-extrabold text-emerald-300 tabular-nums">
              {formatEuroM(player.contract.annualSalary)}
              <span className="text-[10px] font-normal text-slate-400">
                /thn
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Nilai pasar: {formatEuroM(fairValue)}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5">
          {!isTwoWay && (
            <button
              type="button"
              onClick={() => {
                if (isExtending) {
                  setExtendingId(null);
                } else {
                  setExtendingId(player.id);
                  setExtendSalary(String(fairValue));
                  setExtendYears(3);
                  setWaiveConfirmId(null);
                }
              }}
              className="min-h-[44px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
            >
              {isExtending ? 'Tutup Form' : 'Perpanjang Kontrak'}
            </button>
          )}

          {isTwoWay && (
            <button
              type="button"
              disabled={!canPromote}
              onClick={() => onPromoteTwoWay(player.id)}
              className="min-h-[44px] rounded-xl bg-emerald-500 px-3 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
            >
              Promosikan ke Skuad Utama
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setWaiveConfirmId(isConfirmingWaive ? null : player.id);
              setExtendingId(null);
            }}
            className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
          >
            Lepas / Waive
          </button>
        </div>

        {/* Extend Drawer */}
        {isExtending && (
          <div className="mt-3 rounded-xl border border-sky-500/35 bg-slate-900 p-3 space-y-2">
            <div className="text-[11px] text-slate-300">
              Batas Maks CBA:{' '}
              <strong className="text-amber-300">
                {formatEuroM(maxAllowed)}
              </strong>{' '}
              {isBird
                ? '• Bird Rights aktif (boleh melewati Soft Cap)'
                : '• Menggunakan Cap Space / MLE'}
            </div>
            {(() => {
              const sol = checkFinancialSolvencyAndApron({
                roster: cbaState.roster,
                finances: cbaState.finances,
                additionalAnnualSalary: Math.max(
                  0,
                  Number(extendSalary || 0) - player.contract.annualSalary
                ),
              });
              if (!sol.warning) return null;
              return (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    sol.allowed
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {sol.warning}
                </div>
              );
            })()}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                step={0.1}
                min={0.9}
                max={maxAllowed}
                value={extendSalary}
                onChange={(e) => setExtendSalary(e.target.value)}
                className="min-h-[44px] w-28 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
                aria-label="Nominal gaji perpanjangan"
              />
              <select
                value={extendYears}
                onChange={(e) => setExtendYears(Number(e.target.value))}
                className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
              >
                {[1, 2, 3, 4, 5].map((y) => (
                  <option key={y} value={y}>
                    {y} Tahun
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  onExtendContract(player.id, Number(extendSalary), extendYears);
                  setExtendingId(null);
                }}
                className="min-h-[44px] rounded-lg bg-sky-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
              >
                Sah &amp; Simpan
              </button>
            </div>
          </div>
        )}

        {/* Waive Confirmation */}
        {isConfirmingWaive && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/45 bg-rose-950/35 p-3 text-xs">
            <span className="text-rose-100">
              Lepas <strong>{player.name}</strong>? Beban Dead Cap:{' '}
              <strong>
                {formatEuroM(
                  player.contract.isTwoWay
                    ? 0
                    : player.contract.annualSalary * 0.5
                )}
              </strong>{' '}
              musim ini.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onWaivePlayer(player.id);
                  setWaiveConfirmId(null);
                }}
                className="min-h-[44px] rounded-lg bg-rose-500 px-3 text-[11px] font-bold text-white hover:bg-rose-400"
              >
                Konfirmasi Waive
              </button>
              <button
                type="button"
                onClick={() => setWaiveConfirmId(null)}
                className="min-h-[44px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="space-y-4">
      {/* Front Office Header & Cap Gauge */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white">
                💼 Front Office, Kontrak &amp; Salary Cap — {gamerClub.name}
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${tierMeta.badgeClass}`}
              >
                {tierMeta.label}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                Musim #{season}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{tierMeta.desc}</p>
          </div>

          <div>
            {resetConfirmOpen ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-amber-200">
                  Reset kontrak?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetCbaFromSquad();
                    setResetConfirmOpen(false);
                  }}
                  className="min-h-[44px] rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-slate-950"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="min-h-[44px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-200"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
              >
                ↻ Sinkron Ulang Kontrak
              </button>
            )}
          </div>
        </div>

        {/* Kartu Meteran Batas Gaji CBA (5 Titik Ambang) */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Meteran Batas Gaji CBA
              </h3>
              <span className="font-semibold text-slate-300">
                Total Beban Cap:{' '}
                <strong className="text-white">
                  {formatEuroM(capReport.totalCapPayroll)}
                </strong>{' '}
                <span className="text-slate-400">
                  (Skuad Utama {capReport.activeRosterCount}/
                  {CBA_CONSTANTS.ROSTER_MAX} • Akademi Two-Way{' '}
                  {capReport.twoWayCount}/{CBA_CONSTANTS.TWO_WAY_MAX})
                </span>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Batas Trade Match:{' '}
              <strong className="text-emerald-300">
                {Math.round(capReport.tradeMatchRatio * 100)}%
              </strong>
            </span>
          </div>

          <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                capReport.capTier === 'SECOND_APRON'
                  ? 'bg-rose-500'
                  : capReport.capTier === 'FIRST_APRON'
                    ? 'bg-orange-500'
                    : capReport.capTier === 'LUXURY_TAX'
                      ? 'bg-amber-400'
                      : capReport.capTier === 'OVER_CAP_SAFE'
                        ? 'bg-sky-400'
                        : capReport.capTier === 'BELOW_FLOOR'
                          ? 'bg-amber-500/80'
                          : 'bg-emerald-400'
              }`}
              style={{ width: `${pct(capReport.totalCapPayroll)}%` }}
            />
            {[
              { val: CBA_CONSTANTS.SALARY_FLOOR, color: 'bg-amber-300/90' },
              { val: CBA_CONSTANTS.SOFT_SALARY_CAP, color: 'bg-emerald-300' },
              { val: CBA_CONSTANTS.LUXURY_TAX_LINE, color: 'bg-yellow-300' },
              { val: CBA_CONSTANTS.FIRST_APRON, color: 'bg-orange-300' },
              { val: CBA_CONSTANTS.SECOND_APRON, color: 'bg-rose-300' },
            ].map((m) => (
              <div
                key={m.val}
                className={`absolute top-0 h-full w-0.5 ${m.color}`}
                style={{ left: `${pct(m.val)}%` }}
              />
            ))}
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1 text-[10px] text-slate-400">
            <div>
              <span className="font-bold text-amber-300">Floor</span> (€75M)
            </div>
            <div>
              <span className="font-bold text-emerald-300">Soft Cap</span> (€110M)
            </div>
            <div>
              <span className="font-bold text-yellow-300">Tax</span> (€135M)
            </div>
            <div>
              <span className="font-bold text-orange-300">1st Apron</span> (€148M)
            </div>
            <div className="text-right">
              <span className="font-bold text-rose-300">2nd Apron</span> (€162M)
            </div>
          </div>
        </div>

        {/* Ringkasan Neraca Keuangan Klub */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Kas Tunai Klub</div>
            <div className="mt-0.5 text-sm font-extrabold text-white">
              {formatEuroM(cbaState.finances.treasuryCash)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">
              Estimasi Pajak Mewah Musim Ini
            </div>
            <div
              className={`mt-0.5 text-sm font-extrabold ${
                capReport.luxuryTaxBill > 0 ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {formatEuroM(capReport.luxuryTaxBill)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">
              Sisa Mid-Level Exception (MLE)
            </div>
            <div className="mt-0.5 text-sm font-extrabold text-sky-300">
              {capReport.canUseTaxpayerMLE
                ? formatEuroM(cbaState.finances.mleRemaining)
                : 'Terkunci'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Cap Space</div>
            <div className="mt-0.5 text-sm font-extrabold text-emerald-300">
              {formatEuroM(capReport.availableCapSpace)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Dead Cap</div>
            <div
              className={`mt-0.5 text-sm font-extrabold ${
                cbaState.finances.deadCapPenalty > 0
                  ? 'text-rose-300'
                  : 'text-slate-200'
              }`}
            >
              {formatEuroM(cbaState.finances.deadCapPenalty)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] text-slate-400">Draft Picks</div>
            <div className="mt-0.5 text-sm font-extrabold text-amber-200">
              {cbaState.finances.draftPicks.length} Pick
            </div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(
            [
              { id: 'SKUAD_KONTRAK', label: '📋 Skuad & Kontrak' },
              { id: 'NERACA_KAS', label: '📒 Neraca & Mutasi Kas' },
              { id: 'DRAFT_POOL', label: '🎓 Draft Pool (40)' },
              { id: 'FREE_AGENT', label: '✍️ Bursa Free Agent' },
              { id: 'TRADE', label: '🔄 Trade Machine' },
            ] as Array<{ id: FrontOfficeSubTab; label: string }>
          ).map((item) => {
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pending Season-Transition Decisions Banner */}
      {(cbaState.pendingTeamOptions.length > 0 ||
        cbaState.pendingFreeAgents.length > 0) && (
        <div className="space-y-3 rounded-2xl border border-amber-500/45 bg-amber-950/20 p-4">
          <h3 className="text-sm font-bold text-amber-300">
            ⚠️ Keputusan Kontrak Akhir Musim Menunggu Tindakan
          </h3>
          {cbaState.pendingTeamOptions.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
            >
              <div>
                <strong className="text-white">{p.name}</strong> ({p.position},
                OVR {p.overall}, Usia {p.age}) —{' '}
                <span className="text-amber-300">Opsi Tim Rookie</span> (
                {formatEuroM(p.contract.annualSalary)})
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onResolveTeamOption(p.id, true)}
                  className="min-h-[36px] rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-slate-950"
                >
                  Aktifkan +1 Thn
                </button>
                <button
                  type="button"
                  onClick={() => onResolveTeamOption(p.id, false)}
                  className="min-h-[36px] rounded-lg border border-rose-500/40 px-3 text-[11px] font-bold text-rose-300"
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
                  <strong className="text-white">{p.name}</strong> ({p.position}
                  , OVR {p.overall}, Usia {p.age}) — Kontrak Habis (Nilai pasar{' '}
                  <strong className="text-emerald-300">
                    {formatEuroM(fair)}
                  </strong>
                  {p.contract.yearsWithClub >= 2 ? ', Bird Rights' : ''})
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onResignExpiredFa(p.id)}
                    className="min-h-[36px] rounded-lg bg-sky-500 px-3 text-[11px] font-bold text-slate-950"
                  >
                    Perpanjang 2 Thn
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissExpiredFa(p.id)}
                    className="min-h-[36px] rounded-lg border border-slate-700 px-3 text-[11px] font-semibold text-slate-300"
                  >
                    Lepas
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 1: SKUAD & KONTRAK */}
      {subTab === 'SKUAD_KONTRAK' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Skuad Utama ({standardRoster.length}/{CBA_CONSTANTS.ROSTER_MAX}{' '}
                Pemain · Min {CBA_CONSTANTS.ROSTER_MIN})
              </h3>
              <span className="text-[11px] text-slate-400">
                Proyeksi arus kas akhir musim (Finis #6):{' '}
                <strong className="text-emerald-300">
                  {formatEuroM(projectedEndOfSeason.nextFinances.treasuryCash)}
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {standardRoster.map(renderPlayerCard)}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-300">
                Akademi Two-Way ({twoWayRoster.length}/
                {CBA_CONSTANTS.TWO_WAY_MAX} Slot · Bebas Salary Cap)
              </h3>
              <span className="text-[11px] text-slate-400">
                Gaji tetap €0,45M/musim. Promosikan bila skuad utama &lt; 23.
              </span>
            </div>
            {twoWayRoster.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {twoWayRoster.map(renderPlayerCard)}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                Belum ada pemain di slot Akademi Two-Way. Rekrut prospek U-22
                Two-Way dari Bursa Free Agent.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 1B: NERACA & RIWAYAT MUTASI KEUANGAN (LEDGER) */}
      {subTab === 'NERACA_KAS' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  📒 Neraca Keuangan &amp; Mutasi Kas Musim #{season}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Arus kas mingguan dari tiket kandang/tandang, komersial klub,
                  operasional pelatih, serta estimasi pajak mewah progresif.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'ALL', label: 'Semua Mutasi' },
                    { id: 'IN', label: 'Pemasukan (+)' },
                    { id: 'OUT', label: 'Operasional (-)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLedgerFilter(opt.id)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                      ledgerFilter === opt.id
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Pendapatan Tiket Musim Berjalan
                </div>
                <div className="mt-1 text-base font-extrabold text-emerald-300">
                  {formatEuroM(cbaState.finances.seasonTicketRevenue ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Pendapatan Komersial &amp; Sponsor
                </div>
                <div className="mt-1 text-base font-extrabold text-sky-300">
                  {formatEuroM(cbaState.finances.seasonCommercialRevenue ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  Hadiah TV &amp; Pool Pajak Sebelumnya
                </div>
                <div className="mt-1 text-base font-extrabold text-amber-300">
                  {formatEuroM(cbaState.finances.seasonPrizeAndTaxShare ?? 0)}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="text-xs font-bold text-slate-300">
                Riwayat Mutasi Keuangan Terbaru ({ledgerEntries.length} Entri)
              </div>
              {ledgerEntries.length > 0 ? (
                <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
                  {ledgerEntries.map((entry, idx) => (
                    <div
                      key={`${entry.week}_${entry.label}_${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                          Pekan {entry.week}
                        </span>
                        <span className="truncate text-slate-200">
                          {entry.label}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-extrabold tabular-nums ${
                          entry.amount >= 0
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {entry.amount >= 0 ? '+' : ''}
                        {formatEuroM(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                  Belum ada mutasi mingguan. Mainkan pertandingan pekan pertama
                  untuk mencatat pemasukan tiket stadion, sponsor, dan biaya
                  operasional pelatih.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DRAFT POOL (40 PROSPEK) */}
      {subTab === 'DRAFT_POOL' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                🎓 Draft Pool Transparan (40 Prospek · Musim #
                {cbaState.seasonYear})
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Transparan &amp; berbasis evaluasi statistik. Setiap prospek memakai kontrak Rookie
                Scale tetap (3+1 tahun Opsi Tim).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 1, 2] as const).map((r) => (
                <button
                  key={String(r)}
                  type="button"
                  onClick={() => setRoundFilter(r)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                    roundFilter === r
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {r === 'ALL' ? 'Semua' : `Putaran ${r}`}
                </button>
              ))}
              <select
                value={posFilter}
                onChange={(e) => setPosFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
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

          <div className="mt-3 flex flex-wrap gap-2">
            {cbaState.finances.draftPicks.length > 0 ? (
              cbaState.finances.draftPicks.map((pick) => (
                <span
                  key={pick.id}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    pick.frozenToEndOfRound
                      ? 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  🎫 Pick R{pick.round} • {pick.seasonYear} (
                  {pick.originalClubName})
                  {pick.frozenToEndOfRound
                    ? ' • ❄️ Beku Akhir Putaran (2nd Apron)'
                    : ''}
                </span>
              ))
            ) : (
              <span className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300">
                Seluruh hak pilih Draft Pick musim ini telah digunakan.
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredDraftPool.map((prospect) => {
              const pickRank = Number(prospect.id.split('_').pop()) || 0;
              const isDrafted = cbaState.draftedIds.includes(prospect.id);
              const noPickLeft = cbaState.finances.draftPicks.length === 0;
              const isFull =
                capReport.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX;
              return (
                <div
                  key={prospect.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    isDrafted
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : 'border-slate-800 bg-slate-950/70'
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
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-white">
                        OVR {prospect.overall}
                      </span>
                      <span className="font-bold text-emerald-300">
                        POT {prospect.potential}
                      </span>
                      <span className="text-amber-200">
                        Rookie {formatEuroM(prospect.rookieScaleSalary)}/thn
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isDrafted || noPickLeft || isFull}
                    onClick={() => onDraftProspect(prospect)}
                    className={`min-h-[44px] shrink-0 rounded-xl px-3 text-xs font-extrabold transition-colors ${
                      isDrafted
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : noPickLeft || isFull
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
        </div>
      )}

      {/* SUB-TAB 3: BURSA FREE AGENT */}
      {subTab === 'FREE_AGENT' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                ✍️ Bursa Free Agent ({filteredFreeAgents.length} Pemain)
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Rekrut memakai Cap Space ({formatEuroM(capReport.availableCapSpace)}),
                MLE ({capReport.canUseTaxpayerMLE ? formatEuroM(cbaState.finances.mleRemaining) : 'Terkunci'}),
                Veteran Min (€0,90M), atau slot Two-Way (€0,45M).
              </p>
            </div>
            <select
              value={faPosFilter}
              onChange={(e) => setFaPosFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
            >
              <option value="ALL">Semua Posisi</option>
              {POS_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredFreeAgents.map((fa) => {
              const checkStandard = validateContractSigning({
                roster: cbaState.roster,
                finances: cbaState.finances,
                offeredSalary: fa.contract.annualSalary,
                isBirdRightsExtension: false,
                isTwoWaySigning: false,
              });
              const checkTwoWay = fa.contract.isTwoWay
                ? validateContractSigning({
                    roster: cbaState.roster,
                    finances: cbaState.finances,
                    offeredSalary: CBA_CONSTANTS.TWO_WAY_SALARY,
                    isBirdRightsExtension: false,
                    isTwoWaySigning: true,
                  })
                : null;
              const vetMinAllowed = validateContractSigning({
                roster: cbaState.roster,
                finances: cbaState.finances,
                offeredSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
                isBirdRightsExtension: false,
              });

              return (
                <div
                  key={fa.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                          {fa.position}
                        </span>
                        <span className="text-xs font-extrabold text-white">
                          {fa.name}
                        </span>
                        {fa.contract.isTwoWay && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                            Kandidat Two-Way
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-400">
                        <span>Usia {fa.age}</span>
                        <span className="font-bold text-amber-300">
                          OVR {fa.overall}
                        </span>
                        <span className="font-bold text-emerald-300">
                          POT {fa.potential}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-extrabold text-emerald-300">
                        {formatEuroM(fa.contract.annualSalary)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {checkStandard.allowed && checkStandard.methodUsed
                          ? `Jalur: ${CONTRACT_TYPE_LABEL[checkStandard.methodUsed]}`
                          : checkTwoWay?.allowed
                            ? 'Jalur: Two-Way'
                            : 'Di luar Cap/MLE'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {fa.contract.isTwoWay ? (
                      <button
                        type="button"
                        disabled={!checkTwoWay?.allowed}
                        onClick={() =>
                          onSignFreeAgent(
                            fa,
                            CBA_CONSTANTS.TWO_WAY_SALARY,
                            1,
                            true
                          )
                        }
                        className="min-h-[44px] flex-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        Kontrak Two-Way (€0,45M)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!checkStandard.allowed}
                        onClick={() =>
                          onSignFreeAgent(
                            fa,
                            fa.contract.annualSalary,
                            2,
                            false
                          )
                        }
                        className="min-h-[44px] flex-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {checkStandard.allowed && checkStandard.methodUsed
                          ? `Rekrut (${CONTRACT_TYPE_LABEL[checkStandard.methodUsed]})`
                          : 'Cap / MLE Tidak Cukup'}
                      </button>
                    )}

                    {!fa.contract.isTwoWay &&
                      fa.contract.annualSalary <= 2.2 &&
                      !checkStandard.allowed &&
                      vetMinAllowed.allowed && (
                        <button
                          type="button"
                          onClick={() =>
                            onSignFreeAgent(
                              fa,
                              CBA_CONSTANTS.VETERAN_MINIMUM,
                              1,
                              false
                            )
                          }
                          className="min-h-[44px] rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 text-[11px] font-bold text-amber-200"
                        >
                          Tawar Vet Min (€0,90M)
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TRADE MACHINE */}
      {subTab === 'TRADE' && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-4 ${
              tradeEval.isLegal
                ? 'border-emerald-500/50 bg-emerald-950/25'
                : 'border-rose-500/50 bg-rose-950/25'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      tradeEval.isLegal
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {tradeEval.isLegal ? 'TRADE SAH' : 'TRADE DITOLAK'}
                  </span>
                  <span className="text-xs font-bold text-white">
                    Keluar: {formatEuroM(outSalaryTotal)}
                    {selectedOutPickIds.length > 0
                      ? ` + ${selectedOutPickIds.length} Pick`
                      : ''}{' '}
                    • Masuk: {formatEuroM(inSalaryTotal)} • Proyeksi Cap:{' '}
                    {formatEuroM(projectedTradePayroll)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  {tradeEval.reason}
                </p>
              </div>
              <button
                type="button"
                disabled={!tradeEval.isLegal || !activePartnerClub}
                onClick={() => {
                  if (!activePartnerClub) return;
                  onExecuteTrade({
                    partnerClubId: activePartnerClub.id,
                    outgoingPlayers,
                    incomingPlayers,
                    outgoingPickIds: selectedOutPickIds,
                  });
                  setSelectedOutIds([]);
                  setSelectedInIds([]);
                  setSelectedOutPickIds([]);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
              >
                Eksekusi Trade
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Outgoing Assets */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">
                📤 Aset Keluar ({gamerClub.shortName})
              </h3>
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {standardRoster.map((p) => {
                  const checked = selectedOutIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedOutIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                        checked
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-800 bg-slate-950/70 hover:bg-slate-800/70'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-white">
                          {checked ? '✓ ' : ''}
                          {p.name}
                        </span>{' '}
                        <span className="text-slate-400">
                          ({p.position} • OVR {p.overall})
                        </span>
                      </div>
                      <span className="font-extrabold text-amber-300">
                        {formatEuroM(p.contract.annualSalary)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {cbaState.finances.draftPicks.length > 0 && (
                <div className="border-t border-slate-800 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-bold text-amber-200">
                    Sertakan Draft Pick Keluar:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cbaState.finances.draftPicks.map((pick) => {
                      const active = selectedOutPickIds.includes(pick.id);
                      return (
                        <button
                          key={pick.id}
                          type="button"
                          onClick={() =>
                            setSelectedOutPickIds((prev) =>
                              prev.includes(pick.id)
                                ? prev.filter((id) => id !== pick.id)
                                : [...prev, pick.id]
                            )
                          }
                          className={`min-h-[44px] rounded-lg border px-2.5 text-[11px] font-semibold ${
                            active
                              ? 'border-amber-400 bg-amber-400 text-slate-950'
                              : pick.frozenToEndOfRound
                                ? 'border-rose-500/50 bg-rose-950/30 text-rose-200'
                                : 'border-slate-700 bg-slate-950 text-amber-200'
                          }`}
                        >
                          {active ? '✓ ' : ''}🎫 R{pick.round} •{' '}
                          {pick.seasonYear}
                          {pick.frozenToEndOfRound ? ' (Beku)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Incoming Players from REAL AI Club */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  📥 Target Klub AI
                </h3>
                <select
                  value={partnerClubId}
                  onChange={(e) => {
                    setPartnerClubId(e.target.value);
                    setSelectedInIds([]);
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-white"
                >
                  {aiClubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
                {partnerPlayers.map((p) => {
                  const checked = selectedInIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedInIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                        checked
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-slate-800 bg-slate-950/70 hover:bg-slate-800/70'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-white">
                          {checked ? '✓ ' : ''}
                          {p.name}
                        </span>{' '}
                        <span className="text-slate-400">
                          ({p.position} • OVR {p.overall})
                        </span>
                      </div>
                      <span className="font-extrabold text-emerald-300">
                        {formatEuroM(p.contract.annualSalary)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
