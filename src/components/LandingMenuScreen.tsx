// src/components/LandingMenuScreen.tsx

import React, { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  FolderOpen,
  Play,
  PlusCircle,
  Shield,
  Shuffle,
  Upload,
  Zap,
} from 'lucide-react';
import type { CareerStartMode } from '../engine/inauguralDraftEngine';
import type { SaveSlotId, SaveSlotMetadata } from '../engine/offlineSaveStorage';
import type { TutorialPreferenceChoice } from '../data/interactiveTutorialEngine';
import {
  DEVELOPER_LOGO_VIDEO_SRC,
  GAME_EMBLEM_VIDEO_SRC,
} from './SplashScreen';

export type SetupStep =
  | 'MENU'
  | 'LOAD_SLOTS'
  | 'SELECT_TUTORIAL'
  | 'SELECT_MODE'
  | 'SELECT_CLUB';

interface LandingMenuScreenProps {
  step: Exclude<SetupStep, 'SELECT_CLUB'>;
  saveSlots: SaveSlotMetadata[];
  continueSlot: SaveSlotMetadata | null;
  fallbackContinueSummary?: {
    clubName: string;
    season: number;
    currentWeek: number;
    gameModeLabel?: string;
  } | null;
  onOpenModeSelect: () => void;
  onContinueGame: () => void;
  onOpenLoadSlots: () => void;
  onLoadSlot: (slotId: SaveSlotId, label: string) => void;
  onImportBackupFile: (file: File) => void;
  onChooseTutorialChoice?: (choice: TutorialPreferenceChoice) => void;
  onBackToTutorialSelect?: () => void;
  onChooseStartMode: (mode: CareerStartMode) => void;
  onBackToMenu: () => void;
  onOpenBeginnerGuide?: () => void;
}

export const LandingMenuScreen: React.FC<LandingMenuScreenProps> = ({
  step,
  saveSlots,
  continueSlot,
  fallbackContinueSummary,
  onOpenModeSelect,
  onContinueGame,
  onOpenLoadSlots,
  onLoadSlot,
  onImportBackupFile,
  onChooseTutorialChoice,
  onBackToTutorialSelect,
  onChooseStartMode,
  onBackToMenu,
  onOpenBeginnerGuide,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasContinueData = Boolean(
    (continueSlot && !continueSlot.isEmpty) || fallbackContinueSummary
  );

  const continueSubtitle =
    continueSlot && !continueSlot.isEmpty
      ? `${continueSlot.userClubName ?? 'Klub Liga'} · Musim ${
          continueSlot.seasonYear ?? 1
        } · Pekan ${continueSlot.currentWeek ?? 1}`
      : fallbackContinueSummary
        ? `${fallbackContinueSummary.clubName} · Musim ${fallbackContinueSummary.season} · Pekan ${fallbackContinueSummary.currentWeek}`
        : 'Belum ada karier tersimpan';

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportBackupFile(file);
    }
    event.target.value = '';
  };

  return (
    <section className="mx-auto flex min-h-full max-w-[520px] flex-col justify-center px-4 py-8 sm:py-12">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileChange}
      />

      {step === 'MENU' && (
        <div className="space-y-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 h-36 w-36 overflow-hidden rounded-2xl border border-emerald-500/40 bg-black shadow-xl shadow-emerald-950/60 ring-1 ring-amber-400/25 sm:h-40 sm:w-40">
              <video
                src={GAME_EMBLEM_VIDEO_SRC}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                aria-label="Lambang Quantum Pitch: Football Tactic Sim"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Quantum Pitch: Football Tactic Sim
            </h1>
            <div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-black/70 px-2.5 py-1.5">
              <video
                src={DEVELOPER_LOGO_VIDEO_SRC}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                aria-label="Logo RIP: Rest in Passive"
                className="h-8 w-8 rounded-md border border-emerald-500/30 object-cover object-center"
              />
              <div className="text-left leading-tight">
                <div className="text-[11px] font-bold tracking-wide text-amber-300">
                  RIP: Rest in Passive
                </div>
                <div className="text-[9px] font-semibold tracking-wider text-emerald-400/90 uppercase">
                  Code Beyond the Grave
                </div>
              </div>
            </div>
            <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-slate-400 sm:text-sm">
              Kelola klub Eropa impian Anda secara penuh tanpa koneksi internet.
              Bangun skuad juara dari awal atau pimpin langsung dengan komposisi
              asli.
            </p>
          </div>

          {/* Tepat 3 Tombol Utama */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={onOpenModeSelect}
              className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl bg-emerald-500 px-5 py-3.5 text-left text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400"
            >
              <div className="flex items-center gap-3.5">
                <PlusCircle className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-display text-base font-extrabold leading-tight">
                    New Game
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-950/80">
                    Mulai karier manajer baru
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>

            <button
              type="button"
              disabled={!hasContinueData}
              onClick={onContinueGame}
              className={`flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-left transition-colors ${
                hasContinueData
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                  : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <Play
                  className={`h-6 w-6 shrink-0 ${
                    hasContinueData ? 'fill-current text-amber-300' : ''
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-display text-base font-extrabold leading-tight">
                    Continue Game
                  </div>
                  <div
                    className={`truncate text-[11px] font-medium ${
                      hasContinueData ? 'text-amber-200/85' : 'text-slate-500'
                    }`}
                  >
                    {continueSubtitle}
                  </div>
                </div>
              </div>
              {hasContinueData && (
                <ArrowRight className="h-5 w-5 shrink-0 text-amber-300" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLoadSlots}
              className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900/95 px-5 py-3.5 text-left text-slate-100 transition-colors hover:border-sky-400/50 hover:bg-slate-800"
            >
              <div className="flex items-center gap-3.5">
                <FolderOpen className="h-6 w-6 shrink-0 text-sky-400" />
                <div>
                  <div className="font-display text-base font-extrabold leading-tight">
                    Load Game
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">
                    Pilih slot simpanan atau berkas cadangan
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-400" />
            </button>
            {onOpenBeginnerGuide && (
              <button
                type="button"
                onClick={onOpenBeginnerGuide}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200 active:scale-95"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>Panduan Pemula</span>
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'SELECT_TUTORIAL' && (
        <div className="space-y-5">
          <div>
            <button
              type="button"
              onClick={onBackToMenu}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
              Pilih Mode Panduan
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Pilih apakah Anda ingin dipandu langkah demi langkah atau langsung
              memulai permainan.
            </p>
          </div>

          <div className="space-y-3.5">
            <button
              type="button"
              onClick={() => onChooseTutorialChoice?.('WITH_TUTORIAL')}
              className="flex min-h-[56px] w-full flex-col gap-2.5 rounded-2xl border border-emerald-500/55 bg-gradient-to-br from-emerald-950/50 via-slate-900 to-slate-900 p-5 text-left transition-colors hover:border-emerald-400 active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <Compass className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-display text-base font-extrabold text-white">
                      1. Dengan Tutorial
                    </div>
                    <div className="text-[11px] font-bold text-emerald-300">
                      Panduan Interaktif Pemula
                    </div>
                  </div>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-emerald-400" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Menampilkan petunjuk interaktif dan sorotan tombol penting mulai
                dari pemilihan klub, ruang draft, penyusunan formasi 2D, hingga
                keuangan klub.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChooseTutorialChoice?.('WITHOUT_TUTORIAL')}
              className="flex min-h-[56px] w-full flex-col gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/95 p-5 text-left transition-colors hover:border-sky-400/70 active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-display text-base font-extrabold text-white">
                      2. Tanpa Tutorial
                    </div>
                    <div className="text-[11px] font-bold text-sky-300">
                      Langsung Bermain
                    </div>
                  </div>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-sky-400" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Lewati panduan interaktif mengambang dan langsung kelola klub
                Anda dengan cepat. Panduan tetap bisa dibuka kapan saja dari
                menu Panduan Pemula.
              </p>
            </button>
          </div>
        </div>
      )}

      {step === 'SELECT_MODE' && (
        <div className="space-y-5">
          <div>
            <button
              type="button"
              onClick={onBackToTutorialSelect ?? onBackToMenu}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
              Pilih Gaya Permainan
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Tentukan bagaimana perjalanan karier klub Anda dimulai.
            </p>
          </div>

          <div className="space-y-3.5">
            <button
              type="button"
              onClick={() => onChooseStartMode('INAUGURAL_DRAFT')}
              className="flex min-h-[48px] w-full flex-col gap-3 rounded-2xl border border-emerald-500/45 bg-gradient-to-br from-emerald-950/45 via-slate-900 to-slate-900 p-5 text-left transition-colors hover:border-emerald-400"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <Shuffle className="h-5 w-5" />
                  </div>
                  <div className="font-display text-base font-extrabold text-white">
                    1. Draft (Fantasy Game)
                  </div>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-emerald-400" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Semua pelatih dan pemain dikumpulkan ke bursa draft. Pilih klub
                tujuan Anda, lalu bangun tim dari nol lewat 26 putaran draft (1
                pelatih + 25 pemain utama).
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChooseStartMode('ORIGINAL_ROSTERS')}
              className="flex min-h-[48px] w-full flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-900/95 p-5 text-left transition-colors hover:border-sky-400/70"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div className="font-display text-base font-extrabold text-white">
                    2. Original Bawaan Game
                  </div>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-sky-400" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Langsung mulai musim dari Pekan 1 dengan susunan pemain dan
                pelatih asli bawaan klub.
              </p>
            </button>
          </div>
        </div>
      )}

      {step === 'LOAD_SLOTS' && (
        <div className="space-y-5">
          <div>
            <button
              type="button"
              onClick={onBackToMenu}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
              Daftar Slot Simpanan
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Pilih karier tersimpan yang ingin Anda lanjutkan.
            </p>
          </div>

          <div className="space-y-2.5">
            {saveSlots.map((slot) => (
              <button
                key={slot.slotId}
                type="button"
                disabled={slot.isEmpty}
                onClick={() => onLoadSlot(slot.slotId, slot.slotLabel)}
                className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  slot.isEmpty
                    ? 'cursor-not-allowed border-slate-800/80 bg-slate-900/45 text-slate-500'
                    : slot.slotId === 'AUTOSAVE'
                      ? 'border-amber-400/45 bg-amber-950/20 text-slate-100 hover:border-amber-300'
                      : 'border-slate-700 bg-slate-900/95 text-slate-100 hover:border-emerald-400/60'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {slot.slotLabel}
                    </span>
                    {!slot.isEmpty && slot.gameModeLabel && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          slot.gameModeLabel.includes('Draft')
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {slot.gameModeLabel}
                      </span>
                    )}
                  </div>
                  {slot.isEmpty ? (
                    <div className="text-xs font-medium text-slate-500">
                      Slot Kosong
                    </div>
                  ) : (
                    <>
                      <div className="truncate font-display text-sm font-extrabold text-white">
                        {slot.userClubName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-300 tabular-nums">
                        Musim {slot.seasonYear} · Pekan {slot.currentWeek}
                        {slot.savedAtFormatted
                          ? ` · ${slot.savedAtFormatted}`
                          : ''}
                      </div>
                    </>
                  )}
                </div>

                {!slot.isEmpty && (
                  <ArrowRight className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
              </button>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-4 text-xs font-extrabold text-slate-100 transition-colors hover:border-amber-400/60 hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-amber-300" />
              <span>Muat Berkas Cadangan</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
