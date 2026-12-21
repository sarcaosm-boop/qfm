// src/components/TopHeader.tsx

import React, { useRef, useState } from 'react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  Wallet,
  Trophy,
  Trash2,
  FolderOpen,
  X,
  Lightbulb,
  Heart,
  Zap,
  Users,
  Scale,
} from 'lucide-react';
import { GameState, SaveSlotSummary } from '../types/game';
import { getCalendarWeekInfo } from '../engine/footballCalendarEngine';
import { ClubBadge } from './ClubBadge';

interface TopHeaderProps {
  state: GameState;
  autoSaveSummary: SaveSlotSummary | null;
  manualSlotSummaries: Array<SaveSlotSummary | null>;
  gamerRank?: number | null;
  avgMorale?: number;
  avgStamina?: number;
  capSpace?: number;
  treasuryCash?: number;
  activeRosterCount?: number;
  twoWayCount?: number;
  liveBroadcastWeek?: number | null;
  onOpenFyiModal?: () => void;
  onSaveToManualSlot: (slotIndex: number) => void;
  onLoadFromSlot: (slotKey: string, label: string) => void;
  onDeleteManualSlot: (slotIndex: number) => void;
  onExportSave: () => void;
  onImportSave: (file: File) => void;
  onResetGame: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  state,
  autoSaveSummary,
  manualSlotSummaries,
  gamerRank,
  avgMorale,
  avgStamina,
  capSpace,
  treasuryCash,
  activeRosterCount,
  twoWayCount,
  liveBroadcastWeek,
  onOpenFyiModal,
  onSaveToManualSlot,
  onLoadFromSlot,
  onDeleteManualSlot,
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

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const isLiveBroadcastActive = typeof liveBroadcastWeek === 'number';
  const calendarInfo = state.calendarState
    ? getCalendarWeekInfo(state.calendarState.currentWeekOfYear)
    : null;

  const stageShort = isLiveBroadcastActive
    ? `Siaran Langsung · Laga ${liveBroadcastWeek} / 38`
    : state.screen === 'INITIAL_DRAFT'
      ? 'Persiapan'
      : state.screen === 'INAUGURAL_DRAFT_ROOM'
        ? 'Draft Awal'
        : state.screen === 'OFFSEASON_DYNASTY_WIZARD'
          ? 'Pergantian Musim'
          : state.screen === 'OFFSEASON'
            ? 'Akhir Musim'
            : calendarInfo
              ? `${calendarInfo.displayLabel} • ${state.calendarState?.seasonYear ?? ''}${
                  calendarInfo.hasLeagueMatch
                    ? ` · Laga ${calendarInfo.leagueMatchdayNumber ?? state.currentWeek}/38`
                    : ''
                }`
              : `Pekan Laga ${state.currentWeek} / 38`;

  const showDashboardHud =
    state.screen === 'DASHBOARD' && Boolean(gamerClub) && !isLiveBroadcastActive;

  return (
    <>
      <header className="border-b border-slate-800/90 bg-slate-950/95 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className="mx-auto flex min-h-[56px] max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          {/* Left: Club Identity & Compact HUD Metrics */}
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
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                  {gamerClub ? gamerClub.name : 'Football Manager'}
                </span>
                {isLiveBroadcastActive ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold tracking-wide text-rose-200">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                    <span>SIARAN LANGSUNG • PEKAN {liveBroadcastWeek}</span>
                  </span>
                ) : (
                  showDashboardHud &&
                  typeof gamerRank === 'number' &&
                  gamerRank > 0 && (
                    <span className="shrink-0 rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-300 tabular-nums">
                      #{gamerRank}
                    </span>
                  )
                )}
              </div>
              {gamerClub && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400">
                  <span className="font-mono font-semibold text-slate-200 tabular-nums">
                    {stageShort}
                  </span>
                  {showDashboardHud && calendarInfo && (
                    <span className="rounded border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {calendarInfo.phaseTitle}
                    </span>
                  )}
                  {showDashboardHud && calendarInfo?.isTransferWindowOpen && (
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      Bursa Transfer Dibuka
                    </span>
                  )}
                  {showDashboardHud && typeof avgMorale === 'number' && (
                    <span
                      title="Rata-rata Moral Skuad"
                      className="inline-flex items-center gap-1 font-mono text-sky-300 tabular-nums"
                    >
                      <Heart className="h-3 w-3 text-sky-400" />
                      Moral {avgMorale}
                    </span>
                  )}
                  {showDashboardHud && typeof avgStamina === 'number' && (
                    <span
                      title="Rata-rata Stamina Skuad"
                      className="inline-flex items-center gap-1 font-mono text-emerald-300 tabular-nums"
                    >
                      <Zap className="h-3 w-3 text-emerald-400" />
                      Stamina {avgStamina}%
                    </span>
                  )}
                  {typeof capSpace === 'number' && (
                    <span
                      title="Sisa Ruang Gaji di bawah Batas Gaji Liga (€85M)"
                      className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${
                        capSpace > 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      <Scale className="h-3 w-3" />
                      Sisa Gaji: €{capSpace.toFixed(1)}M
                    </span>
                  )}
                  {typeof treasuryCash === 'number' && (
                    <span
                      title="Kas Tunai Klub"
                      className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums"
                    >
                      <Wallet className="h-3 w-3 text-amber-400" />
                      Kas Klub: €{treasuryCash.toFixed(1)}M
                    </span>
                  )}
                  {typeof activeRosterCount === 'number' && (
                    <span
                      title="Slot Skuad Utama / 23 + Slot Pemain Akademi U-21 / 2"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-slate-200 tabular-nums"
                    >
                      <Users className="h-3 w-3 text-sky-400" />
                      Skuad: {activeRosterCount}/23
                      {typeof twoWayCount === 'number'
                        ? ` (+${twoWayCount}/2 Akademi)`
                        : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: FYI Sistem & Save/Load (Single Play Button lives in Sticky Matchday Bar) */}
          <div className="flex shrink-0 items-center gap-2">
            {onOpenFyiModal && (
              <button
                type="button"
                onClick={onOpenFyiModal}
                aria-label="FYI Rahasia Sistem Simulasi"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/20"
              >
                <Lightbulb className="h-4 w-4 shrink-0 text-amber-300" />
                <span className="hidden md:inline">FYI Sistem</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                setMenuOpen(true);
              }}
              aria-label="Save / Load Karier"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/50 hover:bg-slate-800"
            >
              <Save className="h-4 w-4 text-emerald-400" />
              <span className="hidden lg:inline">Save / Load</span>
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

      {/* Save / Load Karier Modal */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="safe-bottom max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-100">
                  Save / Load Karier
                </h2>
                <p className="text-xs text-slate-400">
                  Simpan Otomatis aktif · 3 Slot Simpan &amp; Cadangan Data Karier
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup Menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Auto-Save Status */}
            {autoSaveSummary && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-emerald-300">
                    Auto-Save · {autoSaveSummary.clubName}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Musim {autoSaveSummary.season} ·{' '}
                    {autoSaveSummary.screen === 'INITIAL_DRAFT'
                      ? 'Persiapan'
                      : autoSaveSummary.screen === 'OFFSEASON'
                        ? 'Akhir Musim'
                        : `Pekan ${autoSaveSummary.currentWeek}/38`}
                    {autoSaveSummary.rank !== null
                      ? ` · Peringkat #${autoSaveSummary.rank}`
                      : ''}
                    {autoSaveSummary.avgOvr > 0
                      ? ` · OVR ${autoSaveSummary.avgOvr}`
                      : ''}{' '}
                    · {formatTimestamp(autoSaveSummary.savedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLoadFromSlot(autoSaveSummary.slotKey, 'Auto-Save');
                    setMenuOpen(false);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Muat</span>
                </button>
              </div>
            )}

            {/* 3 Manual Save Slots */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">
                3 Slot Save Manual
              </div>
              {[0, 1, 2].map((idx) => {
                const slot = manualSlotSummaries[idx];
                const slotNum = idx + 1;
                return (
                  <div
                    key={`manual-slot-${slotNum}`}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {slot ? (
                        <ClubBadge
                          clubId={slot.clubId}
                          shortName={slot.shortName}
                          size="md"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 font-mono text-xs font-bold text-slate-500">
                          #{slotNum}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-amber-300">
                            SLOT {slotNum}
                          </span>
                          <span className="truncate text-sm font-bold text-slate-100">
                            {slot ? slot.clubName : 'Slot Kosong'}
                          </span>
                        </div>
                        {slot ? (
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            Musim {slot.season} ·{' '}
                            {slot.screen === 'INITIAL_DRAFT'
                              ? 'Persiapan Skuad'
                              : slot.screen === 'OFFSEASON'
                                ? 'Akhir Musim'
                                : `Pekan ${slot.currentWeek}/38`}
                            {slot.rank !== null ? ` · #${slot.rank}` : ''}
                            {slot.avgOvr > 0 ? ` · OVR ${slot.avgOvr}` : ''} ·{' '}
                            {formatTimestamp(slot.savedAt)}
                          </div>
                        ) : (
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            Belum ada data tersimpan di slot ini.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {gamerClub && (
                        <button
                          type="button"
                          onClick={() => onSaveToManualSlot(idx)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{slot ? 'Timpa' : 'Simpan'}</span>
                        </button>
                      )}
                      {slot && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onLoadFromSlot(slot.slotKey, `Slot ${slotNum}`);
                              setMenuOpen(false);
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                            <span>Muat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteManualSlot(idx)}
                            aria-label={`Hapus Slot ${slotNum}`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* JSON Backup & Reset */}
            <div className="grid grid-cols-1 gap-2.5 border-t border-slate-800 pt-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  onExportSave();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-emerald-500/50 hover:bg-slate-800"
              >
                <Download className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Simpan Berkas Karier</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-500/50 hover:bg-slate-800"
              >
                <Upload className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Muat Berkas Karier</span>
              </button>
            </div>

            {gamerClub && (
              <div>
                {confirmReset ? (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 space-y-3">
                    <p className="text-xs text-rose-200">
                      Yakin ingin memulai karier baru? (Slot cadangan manual tetap tersimpan aman).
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
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 text-xs font-semibold text-rose-300 transition-colors hover:border-rose-500/40 hover:bg-rose-950/30"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" />
                    <span>Mulai Karier Baru</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

