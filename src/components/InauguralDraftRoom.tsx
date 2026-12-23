// src/components/InauguralDraftRoom.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Briefcase,
  CheckCircle2,
  FastForward,
  Search,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { CBA_CONSTANTS } from '../engine/cbaCapAndDraftEngine';
import {
  deriveInitialCoachTraits,
  deriveInitialPlayerTraits,
} from '../engine/dynamicTraitsAndSalaryEngine';
import {
  DRAFT_POSITION_FILTER_TABS,
  DraftSortOption,
  ExactDraftPositionFilter,
  FantasyDraftCandidate,
  InauguralDraftSession,
  computeInauguralDraftContract,
  getFilteredDraftCandidatesByExactPosition,
} from '../engine/inauguralDraftEngine';
import { TacticalPosition } from '../types/dynasty';
import { TraitBadgeList } from './TraitBadgeList';
import {
  getQualitativePotentialColor,
  getQualitativePotentialLabel,
} from '../utils/scoutingLabel';
import { getContextualBeginnerTips } from '../data/beginnerTipsAndFlashNews';
import { FlashNewsTicker } from './SystemFyiGuide';

interface InauguralDraftRoomProps {
  session: InauguralDraftSession;
  userClubId: string;
  activeHighlightId?: string | null;
  onPickCandidate: (kind: 'COACH' | 'PLAYER', id: string) => void;
  onSimToUserTurn: () => void;
  onAutoDraftRemaining: () => void;
  onFinalizeDraft: () => void;
}

const DEF_POSITIONS: TacticalPosition[] = ['CB', 'LB', 'RB', 'LWB', 'RWB'];
const MID_POSITIONS: TacticalPosition[] = ['CDM', 'CM', 'CAM'];
const FWD_POSITIONS: TacticalPosition[] = ['LW', 'RW', 'CF', 'ST'];

function getCandidateBadgeClass(candidate: FantasyDraftCandidate): string {
  if (candidate.kind === 'COACH') {
    return 'border-violet-400/45 bg-violet-500/20 text-violet-200';
  }
  const pos = candidate.playerData?.primaryPosition;
  if (pos === 'GK') {
    return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  }
  if (pos && DEF_POSITIONS.includes(pos)) {
    return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  }
  if (pos && MID_POSITIONS.includes(pos)) {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  }
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export const InauguralDraftRoom: React.FC<InauguralDraftRoomProps> = ({
  session,
  userClubId,
  activeHighlightId = null,
  onPickCandidate,
  onSimToUserTurn,
  onAutoDraftRemaining,
  onFinalizeDraft,
}) => {
  const [category, setCategory] = useState<ExactDraftPositionFilter>('ALL');
  const [sortBy, setSortBy] = useState<DraftSortOption>('RATING');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmAutoOpen, setConfirmAutoOpen] = useState(false);

  const currentSlot = session.isActive
    ? session.pickOrder[session.currentPickIndex] ?? null
    : null;
  const isUserTurn = Boolean(
    session.isActive && currentSlot && currentSlot.clubId === userClubId
  );

  const userClub = useMemo(
    () => session.clubs.find((c) => c.id === userClubId) ?? null,
    [session.clubs, userClubId]
  );

  const userComposition = useMemo(() => {
    const roster = userClub?.roster ?? [];
    let gk = 0;
    let def = 0;
    let mid = 0;
    let fwd = 0;
    let payroll = 0;

    for (const p of roster) {
      payroll += p.contract?.annualSalary ?? 0;
      if (p.primaryPosition === 'GK') gk += 1;
      else if (DEF_POSITIONS.includes(p.primaryPosition)) def += 1;
      else if (MID_POSITIONS.includes(p.primaryPosition)) mid += 1;
      else if (FWD_POSITIONS.includes(p.primaryPosition)) fwd += 1;
    }

    return {
      totalPlayers: roster.length,
      hasCoach: Boolean(userClub?.coach),
      gk,
      def,
      mid,
      fwd,
      payroll: round1(payroll),
    };
  }, [userClub]);

  const activeRound = currentSlot?.round ?? session.totalRounds;
  const roundsRemainingIncludingThis = session.isActive
    ? session.totalRounds - activeRound + 1
    : 0;
  const needsCoach = !userComposition.hasCoach;
  const mustPickCoachNow =
    isUserTurn &&
    needsCoach &&
    (userComposition.totalPlayers >= 25 || roundsRemainingIncludingThis <= 1);
  const playerSlotsLeftIncludingThis =
    roundsRemainingIncludingThis - (needsCoach ? 1 : 0);
  const gksStillNeeded = Math.max(0, 2 - userComposition.gk);
  const mustPickGkNow =
    isUserTurn &&
    !mustPickCoachNow &&
    gksStillNeeded >= playerSlotsLeftIncludingThis;

  useEffect(() => {
    if (mustPickCoachNow) {
      setCategory('COACH');
    } else if (mustPickGkNow) {
      setCategory('GK');
    } else if (userComposition.hasCoach && category === 'COACH') {
      setCategory('ALL');
    }
  }, [mustPickCoachNow, mustPickGkNow, userComposition.hasCoach, category]);

  const userNextPickSlot = useMemo(() => {
    if (!session.isActive) return null;
    for (
      let i = session.currentPickIndex;
      i < session.pickOrder.length;
      i += 1
    ) {
      const slot = session.pickOrder[i];
      if (slot.clubId === userClubId) return slot;
    }
    return null;
  }, [
    session.isActive,
    session.currentPickIndex,
    session.pickOrder,
    userClubId,
  ]);

  const allFilteredCandidates = useMemo(
    () =>
      getFilteredDraftCandidatesByExactPosition({
        session,
        filter: category,
        sortBy,
        searchQuery,
      }),
    [session, category, sortBy, searchQuery]
  );

  const countByFilter = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: session.availableCoaches.length + session.availablePlayers.length,
      COACH: session.availableCoaches.length,
    };
    for (const f of DRAFT_POSITION_FILTER_TABS) {
      if (f.id === 'ALL' || f.id === 'COACH') continue;
      counts[f.id] = getFilteredDraftCandidatesByExactPosition({
        session,
        filter: f.id,
        sortBy,
        searchQuery: '',
      }).length;
    }
    return counts;
  }, [session, sortBy]);

  const visibleCandidates = allFilteredCandidates;

  const filters = DRAFT_POSITION_FILTER_TABS;

  const sortOptions: { id: DraftSortOption; label: string }[] = [
    { id: 'RATING', label: 'Rating Tertinggi' },
    { id: 'POTENTIAL', label: 'Prospek Muda' },
    { id: 'AGE_ASC', label: 'Usia Termuda' },
    { id: 'SALARY_ASC', label: 'Gaji Terendah' },
  ];

  const draftTips = useMemo(
    () =>
      getContextualBeginnerTips({ context: 'DRAFT_ROOM' })
        .slice(0, 4)
        .map((t) => ({ id: t.id, badge: t.badge.toUpperCase(), text: t.text })),
    []
  );

  const renderCandidateCard = (candidate: FantasyDraftCandidate) => {
    const isCoach = candidate.kind === 'COACH';
    const projectedSalary = isCoach
      ? candidate.coachData?.annualSalary ?? 3
      : computeInauguralDraftContract(candidate.playerData!, activeRound)
          .annualSalary;
    const candidateTraits = isCoach
      ? candidate.coachData?.traits && candidate.coachData.traits.length > 0
        ? candidate.coachData.traits
        : candidate.coachData
          ? deriveInitialCoachTraits({
              coachId: candidate.coachData.id,
              name: candidate.coachData.name,
              tacticalRating: candidate.coachData.tacticalRating,
              playerDevelopment: candidate.coachData.playerDevelopment,
              preferredTactic: candidate.coachData.preferredFormation,
              preferredPhilosophy: candidate.coachData.preferredPhilosophy,
            })
          : []
      : candidate.playerData?.traits && candidate.playerData.traits.length > 0
        ? candidate.playerData.traits
        : candidate.playerData
          ? deriveInitialPlayerTraits({
              id: candidate.playerData.id,
              name: candidate.playerData.name,
              age: candidate.playerData.age,
              overall: candidate.playerData.overall,
              primaryPosition: candidate.playerData.primaryPosition,
              potential: candidate.playerData.potential,
            })
          : [];

    const blockedBecauseCoachFull = isCoach && userComposition.hasCoach;
    const blockedByCoachGuard = mustPickCoachNow && !isCoach;
    const blockedByGkGuard =
      mustPickGkNow &&
      (isCoach || candidate.playerData?.primaryPosition !== 'GK');
    const pickDisabled =
      !isUserTurn ||
      blockedBecauseCoachFull ||
      blockedByCoachGuard ||
      blockedByGkGuard;

    return (
      <div
        key={`${candidate.kind}-${candidate.id}`}
        className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
          isCoach
            ? 'border-violet-500/35 bg-violet-950/15'
            : 'border-slate-800 bg-slate-900/90'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex min-w-[44px] items-center justify-center rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold ${getCandidateBadgeClass(
                candidate
              )}`}
            >
              {isCoach ? 'PELATIH' : candidate.roleLabel}
            </span>
            <span className="truncate font-display text-sm font-bold text-slate-50">
              {candidate.name}
            </span>
          </div>

          <div className="truncate text-[11px] text-slate-400">
            {candidate.philosophyOrStyle}
          </div>

          {candidateTraits.length > 0 && (
            <TraitBadgeList traits={candidateTraits} variant="compact" />
          )}

          <div className="grid grid-cols-4 gap-2 text-[11px]">
            <div className="rounded-lg bg-slate-950/70 px-2 py-1 text-center">
              <div className="text-slate-500">{isCoach ? 'Taktik' : 'OVR'}</div>
              <div className="font-mono font-bold text-amber-300 tabular-nums">
                {candidate.primaryRating}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/70 px-2 py-1 text-center">
              <div className="text-slate-500">
                {isCoach ? 'Latih' : 'Proyeksi'}
              </div>
              {isCoach ? (
                <div className="font-mono font-bold text-emerald-300 tabular-nums">
                  {candidate.secondaryRating}
                </div>
              ) : (
                <div
                  className={`text-[10px] font-bold leading-tight ${getQualitativePotentialColor(
                    candidate.primaryRating,
                    candidate.secondaryRating,
                    candidate.age
                  )}`}
                >
                  {getQualitativePotentialLabel(
                    candidate.primaryRating,
                    candidate.secondaryRating,
                    candidate.age
                  )}
                </div>
              )}
            </div>
            <div className="rounded-lg bg-slate-950/70 px-2 py-1 text-center">
              <div className="text-slate-500">Usia</div>
              <div className="font-mono font-bold text-slate-100 tabular-nums">
                {candidate.age}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/70 px-2 py-1 text-center">
              <div className="text-slate-500">Gaji</div>
              <div className="font-mono font-bold text-sky-300 tabular-nums">
                €{projectedSalary.toFixed(1)}M
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={pickDisabled}
          onClick={() => onPickCandidate(candidate.kind, candidate.id)}
          className={`inline-flex min-h-[48px] w-full shrink-0 items-center justify-center rounded-xl px-4 text-xs font-extrabold transition-colors sm:w-auto ${
            pickDisabled
              ? 'cursor-not-allowed border border-slate-800 bg-slate-800/50 text-slate-500'
              : isCoach
                ? 'bg-violet-400 text-slate-950 hover:bg-violet-300'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
          }`}
        >
          {isCoach
            ? userComposition.hasCoach
              ? 'Pelatih Sudah Ada'
              : 'Rekrut Pelatih'
            : 'Pilih Pemain'}
        </button>
      </div>
    );
  };

  return (
    <section
      className={`mx-auto max-w-[1160px] space-y-4 px-3 py-4 sm:px-6 sm:py-6 ${
        activeHighlightId ? 'pb-52' : 'pb-8'
      }`}
    >
      <div className="overflow-hidden rounded-xl border border-slate-800">
        <FlashNewsTicker extraFlashItems={draftTips} />
      </div>

      {/* Status Giliran */}
      <div
        className={`rounded-2xl border p-4 ${
          !session.isActive
            ? 'border-emerald-500/50 bg-emerald-950/35'
            : isUserTurn
              ? 'border-amber-400/60 bg-amber-950/30'
              : 'border-slate-800 bg-slate-900/95'
        }`}
      >
        {!session.isActive ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h1 className="font-display text-lg font-extrabold text-emerald-300">
                  Draft Awal Musim Selesai!
                </h1>
                <p className="mt-0.5 text-xs text-slate-300">
                  Seluruh {session.totalRounds} putaran (1 pelatih + 25 pemain
                  Tim Utama) telah tuntas. Lanjutkan untuk menjalankan
                  Auto-Draft 18 pemain Tim Cadangan (termasuk U-21) serta melihat
                  Ringkasan Skuad Lengkap sebelum Pra-Musim.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onFinalizeDraft}
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 sm:w-auto"
            >
              <span>Lanjut ke Ringkasan Skuad</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                Putaran {currentSlot?.round}/{session.totalRounds} • Pick #
                {currentSlot?.overallPick} • Giliran: {currentSlot?.clubName}
              </div>
              {isUserTurn && (
                <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  Giliran Anda
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300">
              {isUserTurn
                ? `Pilih 1 ${
                    userComposition.hasCoach
                      ? 'pemain'
                      : 'Pelatih Kepala atau pemain'
                  } dari daftar. Gaji kontrak pemain Putaran ${activeRound} ditetapkan otomatis (gaji pelatih di luar batas gaji pemain).`
                : userNextPickSlot
                  ? `Giliran klub Anda berikutnya: Putaran ${userNextPickSlot.round} (Pick #${userNextPickSlot.overallPick}).`
                  : 'Seluruh pilihan klub Anda selesai. Gunakan Pilih Otomatis untuk menuntaskan sisa giliran lawan.'}
            </p>
          </div>
        )}
      </div>

      {/* Peringatan Wajib Pilih Pelatih */}
      {mustPickCoachNow && (
        <div className="flex items-start gap-2.5 rounded-xl border border-violet-400/50 bg-violet-950/35 p-3 text-xs text-violet-100">
          <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
          <span>
            <strong>Wajib Pilih Pelatih Kepala:</strong> Klub Anda belum
            memiliki pelatih pada putaran terakhir ini. Filter otomatis
            diarahkan ke tab <strong>Pelatih</strong>.
          </span>
        </div>
      )}

      {/* Peringatan Wajib Pilih Kiper */}
      {mustPickGkNow && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/50 bg-rose-950/35 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>
            <strong>Wajib Pilih Kiper:</strong> Skuad Anda baru memiliki{' '}
            {userComposition.gk}/2 kiper di sisa {playerSlotsLeftIncludingThis}{' '}
            slot pemain. Filter otomatis diarahkan ke posisi{' '}
            <strong>Kiper</strong>.
          </span>
        </div>
      )}

      {/* Ringkasan Skuad & Pelatih Klub Anda */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <Users className="h-4 w-4 text-emerald-400" />
            <span>Skuad {userClub?.name ?? 'Klub Anda'}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums">
            <Wallet className="h-3.5 w-3.5 text-sky-400" />
            <span
              className={
                userComposition.payroll > CBA_CONSTANTS.SOFT_SALARY_CAP
                  ? 'text-amber-300'
                  : 'text-sky-300'
              }
            >
              Gaji €{userComposition.payroll.toFixed(1)}M / €
              {CBA_CONSTANTS.SOFT_SALARY_CAP}M
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-500/30 bg-violet-950/20 px-3 py-2 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-violet-300" />
            <span className="text-slate-400">Pelatih:</span>
            <span className="truncate font-bold text-slate-100">
              {userClub?.coach
                ? `Sudah Dipilih · ${userClub.coach.name}`
                : 'Belum Dipilih'}
            </span>
            {userClub?.coach?.traits && userClub.coach.traits.length > 0 && (
              <TraitBadgeList traits={userClub.coach.traits} variant="compact" />
            )}
          </div>
          {userClub?.coach ? (
            <span className="shrink-0 font-mono text-[11px] font-bold text-violet-200 tabular-nums">
              Taktik {userClub.coach.tacticalRating} · €
              {userClub.coach.annualSalary.toFixed(1)}M/thn
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setCategory('COACH')}
              className="min-h-[48px] shrink-0 rounded-lg bg-violet-500/20 px-2.5 py-1 text-[11px] font-bold text-violet-200 hover:bg-violet-500/30"
            >
              Lihat Pelatih
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2">
            <div className="text-[10px] text-slate-400">Pemain</div>
            <div className="font-mono text-sm font-extrabold text-white tabular-nums">
              {userComposition.totalPlayers}/25
            </div>
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-2">
            <div className="text-[10px] text-amber-300/80">Kiper</div>
            <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
              {userComposition.gk}
            </div>
          </div>
          <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-2">
            <div className="text-[10px] text-sky-300/80">Bek</div>
            <div className="font-mono text-sm font-extrabold text-sky-300 tabular-nums">
              {userComposition.def}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-2">
            <div className="text-[10px] text-emerald-300/80">Gel.</div>
            <div className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
              {userComposition.mid}
            </div>
          </div>
          <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 p-2">
            <div className="text-[10px] text-rose-300/80">Pen.</div>
            <div className="font-mono text-sm font-extrabold text-rose-300 tabular-nums">
              {userComposition.fwd}
            </div>
          </div>
        </div>
      </div>

      {/* Tombol Aksi */}
      {session.isActive && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={isUserTurn}
            onClick={onSimToUserTurn}
            className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-extrabold transition-colors ${
              isUserTurn
                ? 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-500'
                : 'border-sky-500/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            <FastForward className="h-4 w-4" />
            <span>Simulasikan Hingga Giliran Saya</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAutoOpen(true)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 text-xs font-extrabold text-amber-200 transition-colors hover:bg-amber-500/25"
          >
            <Sparkles className="h-4 w-4" />
            <span>Auto-Draft Sisa Tim Utama</span>
          </button>
        </div>
      )}

      {/* Pool Kandidat & Riwayat */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {/* Filter Kategori, Urutan & Pencarian */}
          <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-3">
            <div
              id="draft-position-filter-bar"
              className={`flex gap-1.5 overflow-x-auto pb-1 transition-all ${
                activeHighlightId === 'draft-position-filter-bar'
                  ? 'rounded-xl p-1 ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
                  : ''
              }`}
            >
              {filters.map((f) => {
                const active = category === f.id;
                const lockedCoach = f.id === 'COACH' && userComposition.hasCoach;
                const lockedByCoachGuard = mustPickCoachNow && f.id !== 'COACH';
                const lockedByGkGuard = mustPickGkNow && f.id !== 'GK';
                const isLocked =
                  lockedCoach || lockedByCoachGuard || lockedByGkGuard;
                const lockHint = lockedCoach
                  ? 'Penuh'
                  : lockedByCoachGuard
                    ? 'Wajib Pelatih'
                    : lockedByGkGuard
                      ? 'Wajib GK'
                      : null;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={isLocked}
                    title={lockHint ? `Terkunci: ${lockHint}` : undefined}
                    onClick={() => {
                      if (!isLocked) setCategory(f.id);
                    }}
                    className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1 rounded-xl border px-3 text-xs whitespace-nowrap transition-all ${
                      isLocked
                        ? 'cursor-not-allowed border-dashed border-slate-800 bg-slate-900/40 font-semibold text-slate-500 opacity-50'
                        : active
                          ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                          : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                    }`}
                  >
                    {isLocked && <span aria-hidden="true">🔒</span>}
                    <span>{f.label}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        isLocked
                          ? 'text-slate-600'
                          : active
                            ? 'text-emerald-100'
                            : 'text-slate-400'
                      }`}
                    >
                      ({countByFilter[f.id] ?? 0})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, posisi, atau filosofi..."
                  className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as DraftSortOption)}
                  aria-label="Urutkan kandidat"
                  className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-[11px] text-slate-400">
              Tersedia:{' '}
              <strong className="text-violet-200">
                {session.availableCoaches.length}
              </strong>{' '}
              pelatih ·{' '}
              <strong className="text-slate-200">
                {session.availablePlayers.length}
              </strong>{' '}
              pemain · Menampilkan{' '}
              <strong className="text-emerald-300">
                {visibleCandidates.length}
              </strong>{' '}
              pilihan
            </div>
          </div>

          {/* Daftar Kandidat */}
          <div className="space-y-2.5">
            {visibleCandidates.length > 0 ? (
              visibleCandidates.map(renderCandidateCard)
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-center text-xs text-slate-400">
                Tidak ada pelatih atau pemain yang cocok dengan filter saat ini.
              </div>
            )}
          </div>
        </div>

        {/* Riwayat Pilihan Terbaru */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
            <h2 className="mb-2.5 font-display text-sm font-bold text-slate-100">
              Riwayat Pilihan Terbaru
            </h2>
            {session.draftLogs.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada pelatih atau pemain yang dipilih.
              </p>
            ) : (
              <div className="space-y-2">
                {session.draftLogs.slice(0, 12).map((log) => {
                  const isMine = log.clubId === userClubId;
                  const isCoachLog = log.roleLabel === 'Pelatih Kepala';
                  return (
                    <div
                      key={`${log.overallPick}-${log.pickedName}`}
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        isMine
                          ? 'border-emerald-500/40 bg-emerald-950/25'
                          : isCoachLog
                            ? 'border-violet-500/35 bg-violet-950/15'
                            : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                          #{log.overallPick} · R{log.round}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-bold tabular-nums ${
                            isCoachLog ? 'text-violet-300' : 'text-amber-300'
                          }`}
                        >
                          {isCoachLog
                            ? `Pelatih · ${log.rating}`
                            : `${log.roleLabel} · OVR ${log.rating}`}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-bold text-slate-100">
                        {log.pickedName}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="truncate">{log.clubName}</span>
                        <span className="shrink-0 font-mono text-sky-300 tabular-nums">
                          €{log.assignedSalary.toFixed(1)}M
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Pilih Otomatis */}
      {confirmAutoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auto-draft-confirm-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <h3
              id="auto-draft-confirm-title"
              className="font-display text-base font-extrabold text-slate-50"
            >
              Jalankan Pilih Otomatis?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Sistem akan otomatis memilihkan 1 Pelatih Kepala (jika belum ada)
              dan pemain terbaik sesuai kebutuhan posisi (minimal 2 kiper) untuk
              seluruh klub hingga Putaran {session.totalRounds} selesai.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAutoOpen(false)}
                className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmAutoOpen(false);
                  onAutoDraftRemaining();
                }}
                className="min-h-[48px] rounded-xl bg-amber-500 px-3 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
