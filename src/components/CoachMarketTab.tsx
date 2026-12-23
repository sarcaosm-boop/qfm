// src/components/CoachMarketTab.tsx
// Panel Bursa Pelatih (Kantor Klub -> Kontrak -> Pelatih)
// Bersih di layar HP 360px, semua tombol aksi min-h-[48px], tanpa teks delta statistik mentah.

import React, { useMemo, useState } from 'react';
import type { Coach, Player } from '../engine/quantumEngine';
import type { ClubState } from '../engine/seasonEngine';
import {
  computeCoachAnnualSalary,
  computeCoachClubInterest,
  computeCoachSeveranceFee,
  computeCoachSigningFee,
  computeCoachSquadTacticalFit,
  getEmployedPoachableCoaches,
  getUnemployedCoaches,
  isInterimCoach,
  type CoachMarketEventRecord,
} from '../engine/coachMarketEngine';
import { evaluateFinancialSoftLockStatus } from '../engine/balancingAndAntiExploitEngine';

interface CoachMarketTabProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  coaches: Record<string, Coach>;
  players?: Record<string, Player>;
  gamerLeagueRank?: number;
  treasuryCash: number;
  history: CoachMarketEventRecord[];
  onFireCoach: () => void;
  onHireCoach: (
    coachId: string,
    contractYears: number,
    allowPoachBuyout?: boolean
  ) => void;
}

const TACTIC_LABELS: Record<string, string> = {
  gegenpressing: 'Gegenpressing',
  tiki_taka: 'Tiki-Taka',
  counter_attack: 'Serangan Balik',
  wing_play: 'Permainan Sayap',
  park_the_bus: 'Blok Rendah',
  total_football: 'Total Football',
  long_ball: 'Bola Panjang',
  catenaccio: 'Catenaccio',
  overload_midfield: 'Dominasi Tengah',
  high_line_offside: 'Garis Tinggi',
};

function polarityBadgeClass(polarity?: string): string {
  if (polarity === 'POSITIVE') {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
  }
  if (polarity === 'NEGATIVE') {
    return 'border-rose-500/40 bg-rose-500/15 text-rose-200';
  }
  return 'border-amber-500/40 bg-amber-500/15 text-amber-200';
}

export const CoachMarketTab: React.FC<CoachMarketTabProps> = ({
  gamerClub,
  clubs,
  coaches,
  players = {},
  gamerLeagueRank = 10,
  treasuryCash,
  history,
  onFireCoach,
  onHireCoach,
}) => {
  const [marketMode, setMarketMode] = useState<'FREE' | 'POACH'>('FREE');
  const [searchQuery, setSearchQuery] = useState('');
  const [tacticFilter, setTacticFilter] = useState<string>('ALL');
  const [selectedYearsByCoach, setSelectedYearsByCoach] = useState<
    Record<string, number>
  >({});
  const [confirmFireOpen, setConfirmFireOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const currentCoach = gamerClub.coachId ? coaches[gamerClub.coachId] : undefined;
  const isCurrentInterim = isInterimCoach(currentCoach);
  const currentSeverance = computeCoachSeveranceFee(currentCoach);
  const currentSalary = currentCoach ? computeCoachAnnualSalary(currentCoach) : 0;

  const squadPlayers = useMemo(() => {
    const ids = [...gamerClub.startingXI, ...gamerClub.bench];
    return ids.map((id) => players[id]).filter((p): p is Player => Boolean(p));
  }, [gamerClub.startingXI, gamerClub.bench, players]);

  const unemployedCoaches = useMemo(
    () => getUnemployedCoaches(coaches, clubs),
    [coaches, clubs]
  );
  const poachableCoaches = useMemo(
    () => getEmployedPoachableCoaches(coaches, clubs, gamerClub.id),
    [coaches, clubs, gamerClub.id]
  );

  const displayList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      marketMode === 'FREE'
        ? unemployedCoaches.map((c) => ({
            coach: c,
            employerClub: null as ClubState | null,
            buyoutFee: 0,
          }))
        : poachableCoaches.map((entry) => ({
            coach: entry.coach,
            employerClub: entry.club,
            buyoutFee: entry.buyoutFee,
          }));
    return base.filter(({ coach: c, employerClub }) => {
      if (tacticFilter !== 'ALL' && c.preferredTactic !== tacticFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nationality.toLowerCase().includes(q) ||
        (employerClub?.name ?? '').toLowerCase().includes(q) ||
        (c.preferredPhilosophy ?? '').toLowerCase().includes(q) ||
        (c.traits ?? []).some((t) => t.name.toLowerCase().includes(q))
      );
    });
  }, [marketMode, unemployedCoaches, poachableCoaches, searchQuery, tacticFilter]);

  const availableTactics = useMemo(() => {
    const set = new Set<string>();
    for (const c of unemployedCoaches) {
      if (c.preferredTactic) set.add(c.preferredTactic);
    }
    return Array.from(set);
  }, [unemployedCoaches]);

  const recentHistory = history.slice(0, 12);

  return (
    <div className="space-y-3">
      {/* Kartu Pelatih Saat Ini */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  isCurrentInterim
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {isCurrentInterim ? 'Pelatih Sementara' : 'Pelatih Kepala'}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                Kas Klub:{' '}
                <span
                  className={`font-mono font-bold tabular-nums ${
                    treasuryCash < 0 ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  €{treasuryCash.toFixed(1)}M
                </span>
              </span>
            </div>
            {(() => {
              const softLock = evaluateFinancialSoftLockStatus(treasuryCash);
              if (!softLock.isTransferEmbargoActive) return null;
              return (
                <div className="mt-2 rounded-xl border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-[11px] font-semibold text-rose-200">
                  {softLock.embargoReason}
                </div>
              );
            })()}

            <div className="mt-1.5 text-sm font-extrabold text-white">
              {currentCoach?.name ?? 'Belum Ada Pelatih'}
            </div>

            {currentCoach && (
              <>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {currentCoach.nationality} · Usia {currentCoach.age} · Rating{' '}
                  <span className="font-mono font-bold text-amber-300 tabular-nums">
                    {currentCoach.rating}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Filosofi:{' '}
                  <span className="text-slate-200">
                    {currentCoach.preferredPhilosophy ||
                      TACTIC_LABELS[currentCoach.preferredTactic] ||
                      currentCoach.preferredTactic}
                  </span>
                </div>
                {!isCurrentInterim && (
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                    <span>
                      Gaji:{' '}
                      <strong className="font-mono text-slate-200 tabular-nums">
                        €{currentSalary.toFixed(1)}M/thn
                      </strong>
                    </span>
                    <span>
                      Sisa Kontrak:{' '}
                      <strong className="font-mono text-slate-200 tabular-nums">
                        {currentCoach.contractYearsRemaining ?? 1} thn
                      </strong>
                    </span>
                  </div>
                )}

                {currentCoach.traits && currentCoach.traits.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {currentCoach.traits.map((t) => (
                      <span
                        key={t.id}
                        title={t.description}
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${polarityBadgeClass(
                          t.polarity
                        )}`}
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {!isCurrentInterim && currentCoach && (
          <div className="mt-3">
            {!confirmFireOpen ? (
              <button
                type="button"
                onClick={() => setConfirmFireOpen(true)}
                className="min-h-[48px] w-full rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 text-xs font-bold text-rose-200 transition-all hover:bg-rose-900/60 active:scale-[0.98]"
              >
                Pecat Pelatih (Kompensasi €{currentSeverance.toFixed(1)}M)
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-2.5">
                <p className="text-[11px] leading-relaxed text-rose-100">
                  Yakin ingin memberhentikan <strong>{currentCoach.name}</strong>?
                  Biaya kompensasi sebesar{' '}
                  <strong className="font-mono">
                    €{currentSeverance.toFixed(1)}M
                  </strong>{' '}
                  akan dibayarkan dari kas klub dan asisten sementara akan mengambil
                  alih hingga pelatih baru dikontrak.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmFireOpen(false)}
                    className="min-h-[48px] rounded-xl border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-100 active:scale-95"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmFireOpen(false);
                      onFireCoach();
                    }}
                    className="min-h-[48px] rounded-xl border border-rose-400 bg-rose-600 px-3 text-xs font-bold text-white active:scale-95"
                  >
                    Ya, Berhentikan
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Daftar Pelatih Menganggur / Bajak Klub Lain */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold text-amber-300">
              {marketMode === 'FREE'
                ? `Pelatih Bebas Kontrak (${displayList.length})`
                : `Bajak Pelatih Klub Lain (${displayList.length})`}
            </div>
            <div className="text-[11px] text-slate-400">
              Dilengkapi indikator kecocokan taktik skuad, reputasi klub, pesangon, &amp; biaya buyout.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="min-h-[40px] shrink-0 rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-bold text-slate-200 active:scale-95"
          >
            {showHistory ? 'Tutup Log' : 'Riwayat'}
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMarketMode('FREE')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
              marketMode === 'FREE'
                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Bebas Kontrak ({unemployedCoaches.length})
          </button>
          <button
            type="button"
            onClick={() => setMarketMode('POACH')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
              marketMode === 'POACH'
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Bajak Klub Lain ({poachableCoaches.length})
          </button>
        </div>

        {showHistory && (
          <div className="mt-2.5 space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
            <div className="text-[11px] font-bold text-slate-200">
              Riwayat Pergantian Pelatih Liga
            </div>
            {recentHistory.length === 0 ? (
              <div className="py-2 text-[11px] text-slate-400">
                Belum ada pergantian pelatih tercatat musim ini.
              </div>
            ) : (
              recentHistory.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-bold ${
                        ev.type === 'FIRED' ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {ev.type === 'FIRED' ? 'Berpisah' : 'Dikontrak'} ·{' '}
                      {ev.clubName}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      M{ev.season} P{ev.week}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-200">{ev.coachName}</div>
                  <div className="text-[10px] text-slate-400">{ev.reason}</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Filter & Pencarian */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, negara, atau karakter..."
            className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <select
            value={tacticFilter}
            onChange={(e) => setTacticFilter(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
          >
            <option value="ALL">Semua Filosofi Taktik</option>
            {availableTactics.map((tac) => (
              <option key={tac} value={tac}>
                {TACTIC_LABELS[tac] ?? tac}
              </option>
            ))}
          </select>
        </div>

        {/* Kartu Kandidat */}
        <div className="mt-3 space-y-2.5">
          {displayList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-5 text-center text-xs text-slate-400">
              Tidak ada pelatih yang sesuai pencarian.
            </div>
          ) : (
            displayList.map(({ coach: c, employerClub, buyoutFee }) => {
              const years = selectedYearsByCoach[c.id] ?? 2;
              const interest = computeCoachClubInterest(
                c,
                gamerClub,
                gamerLeagueRank
              );
              const tacFit = computeCoachSquadTacticalFit(c, squadPlayers);
              const salary = Number(
                (computeCoachAnnualSalary(c) * interest.requiredSalaryMultiplier).toFixed(2)
              );
              const signingFee = Number(
                (computeCoachSigningFee(c, years) * interest.requiredSalaryMultiplier).toFixed(2)
              );
              const totalCost = Number(
                (signingFee + currentSeverance + buyoutFee).toFixed(2)
              );
              const embargoBlocked = treasuryCash < 0 && totalCost > 0;
              const canHire =
                interest.interested && !embargoBlocked && treasuryCash >= totalCost;
              const isPoach = Boolean(employerClub);

              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/85 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white">
                          {c.name}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            isPoach
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                              : 'border-slate-700 bg-slate-800 text-slate-300'
                          }`}
                        >
                          {employerClub ? employerClub.name : 'Menganggur'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {c.nationality} · Usia {c.age} ·{' '}
                        {TACTIC_LABELS[c.preferredTactic] ?? c.preferredTactic}
                      </div>
                    </div>
                    <div className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-center">
                      <div className="font-mono text-xs font-black text-amber-300 tabular-nums">
                        {c.rating}
                      </div>
                      <div className="text-[9px] font-bold uppercase text-amber-200/80">
                        RTG
                      </div>
                    </div>
                  </div>

                  {/* Tactical Fit & Club Interest Indicators */}
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-400">
                          Squad Tactical Fit
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            tacFit.fitPercent >= 78
                              ? 'text-emerald-300'
                              : tacFit.fitPercent >= 62
                                ? 'text-amber-300'
                                : 'text-rose-300'
                          }`}
                        >
                          {tacFit.fitPercent}% ({tacFit.label})
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            tacFit.fitPercent >= 78
                              ? 'bg-emerald-400'
                              : tacFit.fitPercent >= 62
                                ? 'bg-amber-400'
                                : 'bg-rose-400'
                          }`}
                          style={{ width: `${tacFit.fitPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-[10px]">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-400">
                          Minat / Reputasi
                        </span>
                        <span
                          className={`font-bold ${
                            !interest.interested
                              ? 'text-rose-300'
                              : interest.requiredSalaryMultiplier > 1
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {!interest.interested
                            ? 'Menolak'
                            : interest.requiredSalaryMultiplier > 1
                              ? 'Premi +20%'
                              : 'Tertarik'}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-400">
                        {interest.reason}
                      </div>
                    </div>
                  </div>

                  {c.careerNote && (
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                      {c.careerNote}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-400">
                    <span>
                      Formasi:{' '}
                      <strong className="text-slate-200">
                        {c.preferredFormations.slice(0, 2).join(', ')}
                      </strong>
                    </span>
                    <span>
                      Gaji:{' '}
                      <strong className="font-mono text-slate-200 tabular-nums">
                        €{salary.toFixed(1)}M/thn
                      </strong>
                    </span>
                    {buyoutFee > 0 && (
                      <span>
                        Buyout:{' '}
                        <strong className="font-mono text-amber-300 tabular-nums">
                          €{buyoutFee.toFixed(1)}M
                        </strong>
                      </span>
                    )}
                    {currentSeverance > 0 && (
                      <span>
                        Pesangon:{' '}
                        <strong className="font-mono text-rose-300 tabular-nums">
                          €{currentSeverance.toFixed(1)}M
                        </strong>
                      </span>
                    )}
                  </div>

                  {c.traits && c.traits.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.traits.map((t) => (
                        <span
                          key={t.id}
                          title={t.description}
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${polarityBadgeClass(
                            t.polarity
                          )}`}
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center gap-2">
                    <select
                      value={years}
                      onChange={(e) =>
                        setSelectedYearsByCoach((prev) => ({
                          ...prev,
                          [c.id]: Number(e.target.value),
                        }))
                      }
                      aria-label={`Durasi kontrak ${c.name}`}
                      className="min-h-[48px] shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-xs font-semibold text-slate-100"
                    >
                      <option value={1}>1 Thn</option>
                      <option value={2}>2 Thn</option>
                      <option value={3}>3 Thn</option>
                      <option value={4}>4 Thn</option>
                    </select>
                    <button
                      type="button"
                      disabled={!canHire}
                      onClick={() => onHireCoach(c.id, years, isPoach)}
                      className={`min-h-[48px] flex-1 rounded-xl border px-3 text-xs font-bold transition-all ${
                        canHire
                          ? isPoach
                            ? 'border-amber-400 bg-amber-600 text-slate-950 active:scale-[0.98]'
                            : 'border-emerald-400 bg-emerald-600 text-white active:scale-[0.98]'
                          : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
                      }`}
                    >
                      {!interest.interested
                        ? 'Reputasi Belum Cukup'
                        : embargoBlocked
                          ? 'Embargo Kas Negatif'
                          : canHire
                            ? isPoach
                              ? `Tebus & Rekrut (€${totalCost.toFixed(1)}M)`
                              : currentSeverance > 0
                                ? `Rekrut (€${totalCost.toFixed(1)}M incl. pesangon)`
                                : `Kontrak (€${signingFee.toFixed(1)}M)`
                            : `Dana Kurang (€${totalCost.toFixed(1)}M)`}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
