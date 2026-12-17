// src/components/TopHeader.tsx

import React, { useRef, useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  Coins,
  Trophy,
  X,
} from 'lucide-react';
import { GameState } from '../types/game';
import { ClubBadge } from './ClubBadge';

interface TopHeaderProps {
  state: GameState;
  onExportSave: () => void;
  onImportSave: (file: File) => void;
  onResetGame: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  state,
  onExportSave,
  onImportSave,
  onResetGame,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const gamerClub = Object.values(state.clubs).find((c) => c.isGamer);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportSave(file);
      setMenuOpen(false);
    }
    e.target.value = '';
  };

  const stageShort =
    state.screen === 'INITIAL_DRAFT'
      ? 'Persiapan'
      : state.screen === 'OFFSEASON'
        ? 'Akhir Musim'
        : `P${state.currentWeek}/38`;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Club Identity */}
          <div className="flex min-w-0 items-center gap-2.5">
            {gamerClub ? (
              <ClubBadge
                clubId={gamerClub.id}
                shortName={gamerClub.shortName}
                size="sm"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Trophy className="h-4 w-4" />
              </div>
            )}
            <span className="truncate font-display text-sm font-bold tracking-tight text-slate-100 sm:text-base">
              {gamerClub ? gamerClub.name : 'Football Manager'}
            </span>
          </div>

          {/* Right: Season/Week, CP & Settings Menu */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            {gamerClub && (
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <span className="whitespace-nowrap font-mono font-semibold text-slate-300 tabular-nums">
                  M{state.season} <span className="text-slate-600">•</span> {stageShort}
                </span>
                <span className="text-slate-700" aria-hidden="true">
                  |
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono font-bold text-amber-300 tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-amber-400" />
                  {state.cp} CP
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                setMenuOpen(true);
              }}
              aria-label="Menu Pengaturan"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800"
            >
              <Settings className="h-4 w-4 text-slate-300" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Settings & Save/Load Modal */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-100">
                Menu Permainan
              </h2>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup Menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  onExportSave();
                  setMenuOpen(false);
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-left text-sm font-semibold text-slate-100 transition-colors hover:border-emerald-500/50 hover:bg-slate-800"
              >
                <Download className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Simpan Data (Export .json)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-left text-sm font-semibold text-slate-100 transition-colors hover:border-amber-500/50 hover:bg-slate-800"
              >
                <Upload className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Muat Data (Import .json)</span>
              </button>

              {gamerClub && (
                <div className="pt-2">
                  {confirmReset ? (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 space-y-3">
                      <p className="text-xs text-rose-200">
                        Yakin ingin menghapus progres saat ini dan memulai karier baru?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmReset(false);
                            setMenuOpen(false);
                            onResetGame();
                          }}
                          className="min-h-[44px] flex-1 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-500"
                        >
                          Ya, Mulai Baru
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-left text-sm font-semibold text-rose-300 transition-colors hover:border-rose-500/40 hover:bg-rose-950/30"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      <span>Mulai Karier Baru (Reset)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
