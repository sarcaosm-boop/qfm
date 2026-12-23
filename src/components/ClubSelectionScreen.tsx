// src/components/ClubSelectionScreen.tsx

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Compass,
  Flame,
  Play,
  Search,
  Shield,
  Shuffle,
  Trophy,
  UserCheck,
} from 'lucide-react';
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
import type { CareerStartMode } from '../engine/inauguralDraftEngine';
import type { TutorialPreferenceChoice } from '../data/interactiveTutorialEngine';
import { resolveClubIdentityProfile } from '../engine/cbaCapAndDraftEngine';
import {
  deriveInitialCoachTraits,
  deriveInitialPresidentTraits,
} from '../engine/dynamicTraitsAndSalaryEngine';
import { getClubAverageOvr, getClubSquadPlayers } from '../utils/clubVisuals';
import { ClubBadge } from './ClubBadge';
import { PrimaryCtaButton } from './PrimaryCtaButton';
import { TraitBadgeList } from './TraitBadgeList';

interface ClubSelectionScreenProps {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  forcedStartMode?: CareerStartMode;
  selectedTutorialChoice?: TutorialPreferenceChoice;
  activeHighlightId?: string | null;
  continueSaveSummary?: SaveSlotSummary | null;
  onContinueCareer?: () => void;
  onBackToModeSelect?: () => void;
  onSelectClub: (
    clubId: string,
    startMode: CareerStartMode,
    tutorialChoice?: TutorialPreferenceChoice
  ) => void;
}

export const ClubSelectionScreen: React.FC<ClubSelectionScreenProps> = ({
  clubs,
  players,
  coaches,
  formations,
  strategies,
  forcedStartMode,
  selectedTutorialChoice = 'WITH_TUTORIAL',
  activeHighlightId = null,
  continueSaveSummary,
  onContinueCareer,
  onBackToModeSelect,
  onSelectClub,
}) => {
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [internalMode, setInternalMode] = useState<CareerStartMode>(
    forcedStartMode ?? 'INAUGURAL_DRAFT'
  );
  const tutorialChoice = selectedTutorialChoice;
  const [searchQuery, setSearchQuery] = useState('');

  const startMode = forcedStartMode ?? internalMode;
  const isDraftMode = startMode === 'INAUGURAL_DRAFT';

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
        const fallbackIdentity = resolveClubIdentityProfile(club.id, club.name);
        const presidentName =
          club.presidentName || fallbackIdentity.presidentName;
        const stadiumName = club.stadiumName || fallbackIdentity.stadiumName;
        const stadiumCapacity =
          club.stadiumCapacity || fallbackIdentity.stadiumCapacity;
        const preferredFormations =
          club.preferredFormations && club.preferredFormations.length > 0
            ? club.preferredFormations
            : fallbackIdentity.preferredFormations;
        const fanaticism =
          club.supporterFanaticism ?? supporter.fanaticismIndex;
        const presidentTraits =
          club.presidentTraits && club.presidentTraits.length > 0
            ? club.presidentTraits
            : deriveInitialPresidentTraits({
                clubId: club.id,
                presidentName,
                marketTier: club.marketTier,
                fanaticism,
              });
        const coachTraits = coach
          ? coach.traits && coach.traits.length > 0
            ? coach.traits
            : deriveInitialCoachTraits({
                coachId: coach.id,
                name: coach.name,
                tacticalRating: coach.tacticalRating,
                playerDevelopment: coach.playerDevelopment,
                preferredTactic: coach.preferredTactic,
                preferredPhilosophy: coach.preferredPhilosophy,
              })
          : [];

        return {
          club,
          avgOvr,
          top3Players,
          coach,
          formation,
          strategy,
          supporter,
          philosophy,
          presidentName,
          presidentTraits,
          coachTraits,
          stadiumName,
          stadiumCapacity,
          preferredFormations,
          fanaticism,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.club.name.toLowerCase().includes(q) ||
          item.club.league.toLowerCase().includes(q) ||
          item.philosophy.philosophyName.toLowerCase().includes(q) ||
          item.presidentName.toLowerCase().includes(q) ||
          item.stadiumName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        isDraftMode
          ? a.club.name.localeCompare(b.club.name)
          : b.avgOvr - a.avgOvr
      );
  }, [clubs, players, coaches, formations, strategies, searchQuery, isDraftMode]);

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
    <section
      className={`mx-auto max-w-[1160px] px-4 py-5 sm:px-6 sm:py-7 ${
        activeHighlightId ? 'pb-56' : 'pb-32'
      }`}
    >
      {onBackToModeSelect && (
        <div className="mb-4">
          <button
            type="button"
            onClick={onBackToModeSelect}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ganti Gaya Permainan</span>
          </button>
        </div>
      )}

      {!forcedStartMode && continueSaveSummary && onContinueCareer && (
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
                    Musim {continueSaveSummary.season} · Pekan{' '}
                    {continueSaveSummary.currentWeek}/38
                  </span>
                  <span className="text-slate-400">
                    · {formatSaveTimestamp(continueSaveSummary.savedAt)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onContinueCareer}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Lanjutkan Karier</span>
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div
        id="club-selection-header"
        className={`mb-6 flex flex-col justify-between gap-4 rounded-2xl transition-all sm:flex-row sm:items-end ${
          activeHighlightId === 'club-selection-header'
            ? 'p-3 ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-950'
            : ''
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-400">
            <Trophy className="h-4 w-4" />
            <span>
              {isDraftMode
                ? 'Mode 1 · Draft (Fantasy Game)'
                : 'Mode 2 · Original Bawaan Game'}
            </span>
            <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-300">
              {tutorialChoice === 'WITH_TUTORIAL'
                ? 'Dengan Tutorial Interaktif'
                : 'Tanpa Tutorial'}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Pilih Klub Tujuan Anda
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            {isDraftMode
              ? 'Pilih klub berdasarkan identitas presiden, filosofi permainan, dan atmosfer stadionnya. Seluruh pelatih dan pemain akan dipilih ulang melalui 26 putaran draft (1 pelatih + 25 pemain utama).'
              : 'Pilih klub favorit Anda untuk langsung memulai Pekan 1 dengan susunan pemain dan pelatih asli bawaan klub.'}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isDraftMode
                ? 'Cari klub, presiden, stadion, filosofi...'
                : 'Cari klub, liga, atau filosofi...'
            }
            className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Mode Switcher (hanya tampil jika tidak dikunci oleh layar pemilihan mode sebelumnya) */}
      {!forcedStartMode && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setInternalMode('INAUGURAL_DRAFT')}
            aria-pressed={isDraftMode}
            className={`flex min-h-[48px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
              isDraftMode
                ? 'border-emerald-400 bg-emerald-950/35 ring-1 ring-emerald-400/50'
                : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Shuffle className="h-4 w-4 text-emerald-300" />
                <span className="font-display text-sm font-bold text-slate-50">
                  1. Draft (Fantasy Game)
                </span>
              </div>
              {isDraftMode && <Check className="h-4 w-4 text-emerald-400" />}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Semua pelatih dan pemain dikumpulkan ke bursa draft. Pilih klub
              tujuan Anda, lalu bangun tim dari nol lewat 26 putaran draft.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setInternalMode('ORIGINAL_ROSTERS')}
            aria-pressed={!isDraftMode}
            className={`flex min-h-[48px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
              !isDraftMode
                ? 'border-emerald-400 bg-emerald-950/35 ring-1 ring-emerald-400/50'
                : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Shield className="h-4 w-4 text-sky-300" />
                <span className="font-display text-sm font-bold text-slate-50">
                  2. Original Bawaan Game
                </span>
              </div>
              {!isDraftMode && <Check className="h-4 w-4 text-emerald-400" />}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Langsung mulai musim dari Pekan 1 dengan susunan pemain dan
              pelatih asli bawaan klub.
            </p>
          </button>
        </div>
      )}

      {/* Grid Kartu Klub */}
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
            presidentName,
            presidentTraits,
            coachTraits,
            stadiumName,
            stadiumCapacity,
            preferredFormations,
            fanaticism,
          }) => {
            const isSelected = selectedClubId === club.id;
            return (
              <div
                key={club.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => setSelectedClubId(club.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedClubId(club.id);
                  }
                }}
                className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                    : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                }`}
              >
                <div className="w-full space-y-3">
                  {/* Header Klub */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ClubBadge
                        clubId={club.id}
                        shortName={club.shortName}
                        clubName={club.name}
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

                    {/* OVR hanya tampil pada mode Original Bawaan Game */}
                    {!isDraftMode && (
                      <div className="shrink-0 text-right">
                        <div className="text-[10px] text-slate-400">OVR</div>
                        <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
                          {Math.round(avgOvr)}
                        </div>
                      </div>
                    )}
                  </div>

                  {isDraftMode ? (
                    /* MODE DRAFT (FANTASY GAME): HANYA 3 PROFIL KLUB */
                    <div className="space-y-2.5 border-t border-slate-800/80 pt-3">
                      {/* 1. Presiden Klub */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          <UserCheck className="h-3.5 w-3.5 text-sky-400" />
                          <span>Presiden Klub</span>
                        </div>
                        <div className="truncate text-sm font-bold text-slate-100">
                          {presidentName}
                        </div>
                        <TraitBadgeList traits={presidentTraits} variant="compact" />
                        {presidentTraits[0] && (
                          <p className="line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {presidentTraits[0].description}
                          </p>
                        )}
                      </div>

                      {/* 2. Filosofi & Pilihan Formasi */}
                      <div className="rounded-xl border border-amber-500/20 bg-amber-950/15 px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-300/85">
                          <Compass className="h-3.5 w-3.5 text-amber-300" />
                          <span>Filosofi &amp; Pilihan Formasi</span>
                        </div>
                        <div className="mt-0.5 truncate text-xs font-bold text-amber-100">
                          {philosophy.philosophyName}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {preferredFormations.map((fmt) => (
                            <span
                              key={fmt}
                              className="rounded-md border border-amber-500/30 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200"
                            >
                              {fmt}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* 3. Suporter & Stadion */}
                      <div className="rounded-xl border border-orange-500/20 bg-orange-950/15 px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-orange-300/85">
                          <Building2 className="h-3.5 w-3.5 text-orange-300" />
                          <span>Suporter &amp; Stadion</span>
                        </div>
                        <div className="mt-0.5 truncate text-xs font-bold text-slate-100">
                          {stadiumName}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                          <span className="font-mono tabular-nums">
                            {stadiumCapacity.toLocaleString('id-ID')} kursi
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-orange-300 tabular-nums">
                            <Flame className="h-3 w-3" />
                            Dukungan {fanaticism}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* MODE ORIGINAL BAWAAN GAME: INFO LENGKAP SKUAD ASLI */
                    <>
                      <div className="space-y-1 border-y border-slate-800/80 py-2.5 text-xs text-slate-300">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Presiden</span>
                          <span className="truncate font-medium text-slate-100">
                            {presidentName}
                          </span>
                        </div>
                        {presidentTraits.length > 0 && (
                          <div className="pt-0.5">
                            <TraitBadgeList traits={presidentTraits} variant="compact" />
                          </div>
                        )}
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Stadion</span>
                          <span className="truncate font-medium text-slate-100">
                            {stadiumName} (
                            {stadiumCapacity.toLocaleString('id-ID')})
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Pelatih</span>
                          <span className="truncate font-medium text-slate-100">
                            {coach?.name ?? club.coachId}
                          </span>
                        </div>
                        {coachTraits.length > 0 && (
                          <div className="pt-0.5">
                            <TraitBadgeList traits={coachTraits} variant="compact" />
                          </div>
                        )}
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
                            {fanaticism} · {supporter.tierLabel}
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
                    </>
                  )}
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
              </div>
            );
          }
        )}
      </div>

      {/* Bar Konfirmasi Bawah */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-2 sm:flex-row">
          <span className="text-center text-xs font-semibold text-slate-300 sm:text-left">
            {selectedClubName
              ? `${selectedClubName} · ${
                  isDraftMode
                    ? 'Draft (Fantasy Game · 26 Putaran)'
                    : 'Original Bawaan Game (Pekan 1)'
                }`
              : 'Pilih salah satu dari 20 klub untuk memulai.'}
          </span>
          <PrimaryCtaButton
            label={
              selectedClubName
                ? isDraftMode
                  ? `Mulai Draft Bersama ${selectedClubName}`
                  : `Mulai Karier Bersama ${selectedClubName}`
                : 'Pilih Klub Terlebih Dahulu'
            }
            showArrow
            disabled={!selectedClubId}
            onClick={() =>
              selectedClubId &&
              onSelectClub(selectedClubId, startMode, tutorialChoice)
            }
          />
        </div>
      </div>
    </section>
  );
};
