// src/components/ClubSelectionScreen.tsx

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Compass, Flame, Play, Trophy } from 'lucide-react';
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
import { PreSeasonStepper } from './PreSeasonStepper';
import { PrimaryCtaButton } from './PrimaryCtaButton';

interface ClubSelectionScreenProps {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  candidateClubIds: string[];
  continueSaveSummary?: SaveSlotSummary | null;
  onContinueCareer?: () => void;
  onDrawGachaClubs: () => void;
  onSelectClub: (clubId: string) => void;
}

export const ClubSelectionScreen: React.FC<ClubSelectionScreenProps> = ({
  clubs,
  players,
  coaches,
  formations,
  strategies,
  candidateClubIds,
  continueSaveSummary,
  onContinueCareer,
  onDrawGachaClubs,
  onSelectClub,
}) => {
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [showAllPhilosophy, setShowAllPhilosophy] = useState(false);

  const candidates = useMemo(() => {
    return candidateClubIds
      .map((id) => clubs[id])
      .filter((club): club is ClubState => Boolean(club))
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
      });
  }, [candidateClubIds, clubs, players, coaches, formations, strategies]);

  const allEuropeanClubs = useMemo(() => {
    return Object.values(clubs)
      .map((club) => ({
        club,
        avgOvr: getClubAverageOvr(club, players),
        philosophy: getClubPhilosophyProfile(club.id, club.name),
      }))
      .sort((a, b) => b.avgOvr - a.avgOvr);
  }, [clubs, players]);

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

  return (
    <section className="mx-auto max-w-[1000px] px-4 py-6 pb-28 sm:px-6 sm:py-10">
      {continueSaveSummary && onContinueCareer && (
        <div className="mb-6 rounded-2xl border border-emerald-500/45 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5 min-w-0">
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
                    {continueSaveSummary.screen === 'INITIAL_DRAFT'
                      ? 'Persiapan Skuad'
                      : continueSaveSummary.screen === 'OFFSEASON'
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
              <span>▶️ Lanjutkan Karier (Continue)</span>
            </button>
          </div>
        </div>
      )}

      <PreSeasonStepper currentStage={1} />

      {candidates.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center sm:p-10">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="text-xs font-semibold text-emerald-400">
            Tahap 1 dari 5 · Pemilihan Klub
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Mulai Karier Manajer Anda
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
            Undi 3 klub kandidat dari liga utama untuk menentukan klub awal Anda sebelum menyusun pelatih, taktik, dan skuad 23 pemain.
          </p>

          <div className="mt-8 hidden justify-center sm:flex">
            <PrimaryCtaButton
              label="Undi 3 Klub Kandidat"
              variant="amber"
              showArrow
              onClick={onDrawGachaClubs}
            />
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
            <PrimaryCtaButton
              label="Undi 3 Klub Kandidat"
              variant="amber"
              showArrow
              fullWidth
              onClick={onDrawGachaClubs}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center sm:text-left">
            <p className="text-xs font-semibold text-emerald-400">
              Tahap 1 dari 5 · Hasil Undian Klub
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
              Pilih 1 Klub untuk Dimanajeri
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Ketuk salah satu klub di bawah, lalu lanjut ke pemilihan pelatih.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {candidates.map(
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
                    className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                        : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                    }`}
                  >
                    <div className="w-full space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <ClubBadge
                            clubId={club.id}
                            shortName={club.shortName}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <h2 className="truncate font-display text-lg font-bold text-slate-50">
                              {club.name}
                            </h2>
                            <p className="truncate text-xs text-slate-400">
                              {club.league}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-[11px] text-slate-400">OVR</div>
                          <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">
                            {Math.round(avgOvr)}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 border-y border-slate-800/80 py-3 text-xs text-slate-300">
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
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Flame className="h-3.5 w-3.5 text-orange-400" />
                            <span>Suporter</span>
                          </span>
                          <span className="truncate font-mono text-[11px] font-bold text-orange-300 tabular-nums">
                            {supporter.fanaticismIndex} · {supporter.tierLabel}
                          </span>
                        </div>
                        <div className="truncate text-[10px] text-slate-500">
                          {supporter.stadiumName} ({supporter.ultrasGroup})
                        </div>
                      </div>

                      {/* Club Philosophy DNA Block */}
                      <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                          <Compass className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {philosophy.philosophyName}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-[10px] leading-relaxed text-slate-300">
                          {philosophy.motto}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {philosophy.preferredFormations.slice(0, 2).map((fid) => (
                            <span
                              key={`${club.id}-pf-${fid}`}
                              className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300"
                            >
                              {formations[fid]?.name ?? fid}
                            </span>
                          ))}
                          {philosophy.coreTactics.slice(0, 2).map((sid) => (
                            <span
                              key={`${club.id}-ct-${sid}`}
                              className="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300"
                            >
                              {strategies[sid]?.name ?? sid}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-medium text-slate-400">
                          Pemain Kunci
                        </div>
                        {top3Players.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="w-8 shrink-0 font-mono text-[11px] font-semibold text-slate-400">
                                {p.primaryPos}
                              </span>
                              <span className="truncate font-medium text-slate-100">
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

                    <div className="mt-5 flex w-full items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold">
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

          <div className="hidden justify-end pt-2 sm:flex">
            <PrimaryCtaButton
              label="Pilih Klub Ini & Lanjut"
              showArrow
              disabled={!selectedClubId}
              onClick={() => selectedClubId && onSelectClub(selectedClubId)}
            />
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
            <PrimaryCtaButton
              label="Pilih Klub Ini & Lanjut"
              showArrow
              fullWidth
              disabled={!selectedClubId}
              onClick={() => selectedClubId && onSelectClub(selectedClubId)}
            />
          </div>
        </div>
      )}

      {/* Katalog Filosofi 20 Klub Eropa */}
      <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowAllPhilosophy((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Compass className="h-4 w-4 shrink-0 text-amber-400" />
              <span>Katalog Filosofi &amp; ADN 20 Klub Eropa</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Bandingkan motto, formasi pakem, dan taktik ADN seluruh 20 klub
              Eropa sebelum memilih.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300">
            {showAllPhilosophy ? (
              <>
                Tutup <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Lihat 20 Klub <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </span>
        </button>

        {showAllPhilosophy && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allEuropeanClubs.map(({ club, avgOvr, philosophy }) => (
              <div
                key={`catalog-${club.id}`}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ClubBadge
                        clubId={club.id}
                        shortName={club.shortName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-100">
                          {club.name}
                        </div>
                        <div className="truncate text-[10px] font-semibold text-amber-300">
                          {philosophy.philosophyName}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-slate-300 tabular-nums">
                      {Math.round(avgOvr)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[10px] leading-relaxed text-slate-400">
                    {philosophy.motto}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1 border-t border-slate-800/80 pt-2">
                  {philosophy.preferredFormations.slice(0, 2).map((fid) => (
                    <span
                      key={`cat-pf-${club.id}-${fid}`}
                      className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300"
                    >
                      {formations[fid]?.name ?? fid}
                    </span>
                  ))}
                  {philosophy.coreTactics.slice(0, 2).map((sid) => (
                    <span
                      key={`cat-ct-${club.id}-${sid}`}
                      className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-sky-300"
                    >
                      {strategies[sid]?.name ?? sid}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
