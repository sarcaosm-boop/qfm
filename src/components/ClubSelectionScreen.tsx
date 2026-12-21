// src/components/ClubSelectionScreen.tsx

import React, { useMemo, useState } from 'react';
import { Check, Compass, Flame, Play, Search, Trophy } from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  Strategy,
  getClubPhilosophyProfile,
  getClubSupporterProfile,
} from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';
import { SaveSlotSummary } from '../types/game';
import { getClubAverageOvr, getClubSquadPlayers } from '../utils/clubVisuals';
import { ClubBadge } from './ClubBadge';
import { PrimaryCtaButton } from './PrimaryCtaButton';

interface ClubSelectionScreenProps {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  continueSaveSummary?: SaveSlotSummary | null;
  onContinueCareer?: () => void;
  onSelectClub: (clubId: string) => void;
}

export const ClubSelectionScreen: React.FC<ClubSelectionScreenProps> = ({
  clubs,
  players,
  coaches,
  formations,
  strategies,
  continueSaveSummary,
  onContinueCareer,
  onSelectClub,
}) => {
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const allClubCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.values(clubs)
      .map((club) => {
        const avgOvr = getClubAverageOvr(club, players);
        const top3Players = getClubSquadPlayers(club, players)
          .sort((a, b) => b.baseOvr - a.baseOvr)
          .slice(0, 3);
        const coach = coaches[club.coachId];
        const formation = formations[club.formationId];
        const strategy = strategies[club.tacticId];
        const supporter = getClubSupporterProfile(club.id, club.name);
        const philosophy = getClubPhilosophyProfile(club.id, club.name);
        return {
          club,
          avgOvr,
          top3Players,
          coach,
          formation,
          strategy,
          supporter,
          philosophy,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.club.name.toLowerCase().includes(q) ||
          item.club.league.toLowerCase().includes(q) ||
          item.philosophy.philosophyName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.avgOvr - a.avgOvr);
  }, [clubs, players, coaches, formations, strategies, searchQuery]);

  const formatSaveTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const selectedClubName = selectedClubId ? clubs[selectedClubId]?.name : null;

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-6 pb-28 sm:px-6 sm:py-8">
      {continueSaveSummary && onContinueCareer && (
        <div className="mb-6 rounded-2xl border border-emerald-500/45 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-3.5">
              <ClubBadge
                clubId={continueSaveSummary.clubId}
                shortName={continueSaveSummary.shortName}
                size="lg"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-400">
                  Simpanan Terakhir Tersedia
                </div>
                <div className="truncate font-display text-base font-extrabold text-white sm:text-lg">
                  {continueSaveSummary.clubName}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="font-mono font-semibold text-amber-300">
                    Musim {continueSaveSummary.season} ·{' '}
                    {continueSaveSummary.screen === 'OFFSEASON'
                      ? 'Akhir Musim'
                      : `Pekan ${continueSaveSummary.currentWeek}/38`}
                  </span>
                  {continueSaveSummary.rank !== null && (
                    <span>· Peringkat #{continueSaveSummary.rank}</span>
                  )}
                  {continueSaveSummary.avgOvr > 0 && (
                    <span>· OVR {continueSaveSummary.avgOvr}</span>
                  )}
                  <span className="text-slate-400">
                    · {formatSaveTimestamp(continueSaveSummary.savedAt)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onContinueCareer}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Lanjutkan Karier</span>
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
            <Trophy className="h-4 w-4" />
            <span>Pemilihan Langsung · 20 Klub Eropa</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Pilih Klub untuk Dimanajeri
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Pilih langsung klub favorit Anda lengkap dengan skuad asli, pelatih,
            struktur gaji Salary Cap (€110M Soft Cap), dan aset Draft Pick.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari klub, liga, atau filosofi..."
            className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Direct Club Selection Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allClubCards.map(
          ({
            club,
            avgOvr,
            top3Players,
            coach,
            formation,
            strategy,
            supporter,
            philosophy,
          }) => {
            const isSelected = selectedClubId === club.id;
            return (
              <button
                key={club.id}
                type="button"
                onClick={() => setSelectedClubId(club.id)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                    : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                }`}
              >
                <div className="w-full space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ClubBadge
                        clubId={club.id}
                        shortName={club.shortName}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-bold text-slate-50">
                          {club.name}
                        </h2>
                        <p className="truncate text-xs text-slate-400">
                          {club.league}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[10px] text-slate-400">OVR</div>
                      <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
                        {Math.round(avgOvr)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 border-y border-slate-800/80 py-2.5 text-xs text-slate-300">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Pelatih</span>
                      <span className="truncate font-medium text-slate-100">
                        {coach?.name ?? club.coachId}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Formasi</span>
                      <span className="font-mono font-medium text-slate-100">
                        {formation?.name ?? club.formationId}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Gaya Main</span>
                      <span className="truncate font-medium text-slate-100">
                        {strategy?.name ?? club.tacticId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Flame className="h-3 w-3 text-orange-400" />
                        Suporter
                      </span>
                      <span className="truncate font-mono text-[11px] font-bold text-orange-300 tabular-nums">
                        {supporter.fanaticismIndex} · {supporter.tierLabel}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-500/20 bg-amber-950/15 px-2.5 py-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                      <Compass className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {philosophy.philosophyName}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {top3Players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-7 shrink-0 font-mono text-[10px] font-semibold text-slate-400">
                            {p.primaryPos}
                          </span>
                          <span className="truncate font-medium text-slate-200">
                            {p.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                          {p.baseOvr}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex w-full items-center justify-between border-t border-slate-800 pt-2.5 text-xs font-semibold">
                  <span
                    className={
                      isSelected ? 'text-emerald-300' : 'text-slate-400'
                    }
                  >
                    {isSelected ? 'Klub Terpilih' : 'Ketuk untuk pilih'}
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 text-emerald-400" />
                  )}
                </div>
              </button>
            );
          }
        )}
      </div>

      {/* Sticky Confirm Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-2 sm:flex-row">
          <span className="text-xs font-semibold text-slate-300">
            {selectedClubName
              ? `Klub terpilih: ${selectedClubName} — siap mulai Musim 1.`
              : 'Pilih salah satu dari 20 klub untuk memulai karier.'}
          </span>
          <PrimaryCtaButton
            label={
              selectedClubName
                ? `Mulai Karier Bersama ${selectedClubName}`
                : 'Pilih Klub Terlebih Dahulu'
            }
            showArrow
            disabled={!selectedClubId}
            onClick={() => selectedClubId && onSelectClub(selectedClubId)}
          />
        </div>
      </div>
    </section>
  );
};
