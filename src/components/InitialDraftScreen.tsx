// src/components/InitialDraftScreen.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  LayoutGrid,
  Sparkles,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  PositionCode,
  Strategy,
  computeSquadPositionNeeds,
} from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';
import { InitialDraftState } from '../types/game';
import {
  getClubAverageOvr,
  getClubSquadPlayers,
} from '../utils/clubVisuals';
import { ClubBadge } from './ClubBadge';
import { PreSeasonStepper } from './PreSeasonStepper';
import { PrimaryCtaButton } from './PrimaryCtaButton';

interface InitialDraftScreenProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  draftState: InitialDraftState;
  // Stage 2: Coach
  onDrawCoaches: () => void;
  onSelectCoachCandidate: (coachId: string) => void;
  onConfirmCoachStage: () => void;
  // Stage 3: Formation
  onDrawFormations: () => void;
  onToggleFormationCandidate: (formationId: string) => void;
  onConfirmFormationStage: () => void;
  // Stage 4: Strategy
  onDrawStrategies: () => void;
  onToggleStrategyCandidate: (strategyId: string) => void;
  onConfirmStrategyStage: () => void;
  // Stage 5: 23-Slot Squad Player Gacha
  onSelectActiveSlot: (slotIndex: number) => void;
  onDrawTwoClubsForActiveSlot: () => void;
  onPickPlayerForActiveSlot: (sourceClubId: string, playerId: string) => void;
  onAutoFillRemainingSlots: () => void;
  onCompleteDraft: () => void;
}

export const InitialDraftScreen: React.FC<InitialDraftScreenProps> = ({
  gamerClub,
  clubs,
  players,
  coaches,
  formations,
  strategies,
  draftState,
  onDrawCoaches,
  onSelectCoachCandidate,
  onConfirmCoachStage,
  onDrawFormations,
  onToggleFormationCandidate,
  onConfirmFormationStage,
  onDrawStrategies,
  onToggleStrategyCandidate,
  onConfirmStrategyStage,
  onSelectActiveSlot,
  onDrawTwoClubsForActiveSlot,
  onPickPlayerForActiveSlot,
  onAutoFillRemainingSlots,
  onCompleteDraft,
}) => {
  const activeCoach = coaches[gamerClub.coachId];

  const [refFormationIds, setRefFormationIds] = useState<string[]>(() =>
    draftState.selectedFormationIds.length > 0
      ? draftState.selectedFormationIds.slice(0, 3)
      : [gamerClub.formationId]
  );
  const [showRefFormationPicker, setShowRefFormationPicker] = useState(false);

  useEffect(() => {
    if (draftState.selectedFormationIds.length > 0) {
      setRefFormationIds(draftState.selectedFormationIds.slice(0, 3));
    }
  }, [draftState.selectedFormationIds]);

  const handleToggleRefFormation = (fid: string) => {
    setRefFormationIds((prev) => {
      if (prev.includes(fid)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== fid);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), fid];
      }
      return [...prev, fid];
    });
  };

  const filledCount = useMemo(
    () => draftState.draftSlots.filter((s) => s.playerId !== null).length,
    [draftState.draftSlots]
  );

  const isSquadComplete =
    filledCount === 23 &&
    gamerClub.startingXI.length === 11 &&
    gamerClub.bench.length === 12;

  const activeSlot =
    draftState.draftSlots[draftState.activeSlotIndex] ??
    draftState.draftSlots.find((s) => s.playerId === null) ??
    draftState.draftSlots[0];

  const squadNeeds = useMemo(() => {
    const activeIds =
      refFormationIds.length > 0
        ? refFormationIds
        : draftState.selectedFormationIds.length > 0
          ? draftState.selectedFormationIds
          : [gamerClub.formationId];
    const selectedForms = activeIds
      .map((fid) => formations[fid])
      .filter((f): f is Formation => Boolean(f));
    const recruited = draftState.draftSlots
      .map((s) => (s.playerId ? players[s.playerId] : null))
      .filter((p): p is Player => Boolean(p));
    return computeSquadPositionNeeds(selectedForms, recruited, 23);
  }, [
    refFormationIds,
    draftState.selectedFormationIds,
    draftState.draftSlots,
    gamerClub.formationId,
    formations,
    players,
  ]);

  const remainingNeededMap = useMemo(() => {
    const map = new Map<PositionCode, number>();
    for (const item of squadNeeds.positions) {
      map.set(item.pos, item.remainingNeeded);
    }
    return map;
  }, [squadNeeds.positions]);

  const getSlotFitDot = (p: Player) => {
    if (!activeSlot || p.primaryPos === activeSlot.pos) {
      return {
        dotClass: 'bg-emerald-400',
        label: 'Cocok',
      };
    }
    if (p.secondaryPos === activeSlot.pos) {
      return {
        dotClass: 'bg-amber-400',
        label: 'Bisa',
      };
    }
    return {
      dotClass: 'bg-rose-500',
      label: 'Kurang Cocok',
    };
  };

  return (
    <section className="mx-auto max-w-[1060px] px-4 py-6 pb-28 sm:px-6 sm:py-8">
      <PreSeasonStepper currentStage={draftState.stage} />

      {/* =================================================================== */}
      {/* TAHAP 2: PELATIH (UNDI 3, PILIH 1)                                  */}
      {/* =================================================================== */}
      {draftState.stage === 2 && (
        <div className="space-y-6">
          {draftState.coachCandidateIds.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center sm:p-10">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <Compass className="h-7 w-7" />
              </div>
              <p className="text-xs font-semibold text-emerald-400">
                Tahap 2 dari 5 · Pelatih Kepala
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
                Pilih Nakhoda {gamerClub.name}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
                Undi 3 pelatih kandidat untuk memimpin ruang ganti. Pelatih akan memengaruhi kecocokan formasi dan gaya main tim sepanjang musim.
              </p>
              <div className="mt-8 hidden justify-center sm:flex">
                <PrimaryCtaButton
                  label="Undi 3 Kandidat Pelatih"
                  variant="amber"
                  showArrow
                  onClick={onDrawCoaches}
                />
              </div>
              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label="Undi 3 Kandidat Pelatih"
                  variant="amber"
                  showArrow
                  fullWidth
                  onClick={onDrawCoaches}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold text-emerald-400">
                  Tahap 2 dari 5 · Hasil Undian Pelatih
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
                  Pilih 1 Pelatih Kepala
                </h1>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {draftState.coachCandidateIds.map((cid) => {
                  const c = coaches[cid];
                  if (!c) return null;
                  const isSelected = draftState.selectedCoachId === c.id;
                  const ownerClub = Object.values(clubs).find(
                    (cl) => cl.coachId === c.id
                  );

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCoachCandidate(c.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                          : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs text-slate-400">
                              {c.nationality} · {c.age} thn
                            </div>
                            <h2 className="mt-0.5 font-display text-lg font-bold text-slate-50">
                              {c.name}
                            </h2>
                            <div className="mt-1 text-xs text-slate-400">
                              {ownerClub
                                ? ownerClub.id === gamerClub.id
                                  ? 'Pelatih Saat Ini'
                                  : `Dari ${ownerClub.name}`
                                : 'Pelatih Bebas'}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-[11px] text-slate-400">Rating</div>
                            <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">
                              {c.rating}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-800/80 pt-3 text-xs">
                          <div>
                            <div className="text-slate-500">Formasi Favorit</div>
                            <div className="mt-0.5 font-mono font-medium text-slate-100">
                              {c.preferredFormations
                                .map((fid) => formations[fid]?.name ?? fid)
                                .join(' · ')}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Gaya Main Favorit</div>
                            <div className="mt-0.5 font-medium text-emerald-300">
                              {strategies[c.preferredTactic]?.name ??
                                c.preferredTactic}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex w-full items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold">
                        <span
                          className={
                            isSelected ? 'text-emerald-300' : 'text-slate-400'
                          }
                        >
                          {isSelected ? 'Pelatih Terpilih' : 'Ketuk untuk pilih'}
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 text-emerald-400" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="hidden justify-end pt-2 sm:flex">
                <PrimaryCtaButton
                  label="Lanjut ke Pilihan Formasi"
                  showArrow
                  disabled={!draftState.selectedCoachId}
                  onClick={onConfirmCoachStage}
                />
              </div>

              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label="Lanjut ke Pilihan Formasi"
                  showArrow
                  fullWidth
                  disabled={!draftState.selectedCoachId}
                  onClick={onConfirmCoachStage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAHAP 3: FORMASI (UNDI 5, PILIH 3)                                  */}
      {/* =================================================================== */}
      {draftState.stage === 3 && (
        <div className="space-y-6">
          {draftState.formationCandidateIds.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center sm:p-10">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <LayoutGrid className="h-7 w-7" />
              </div>
              <p className="text-xs font-semibold text-emerald-400">
                Tahap 3 dari 5 · Pilihan Formasi
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
                Siapkan 3 Skema Formasi
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
                Pelatih Anda{' '}
                <strong className="text-slate-200">{activeCoach?.name}</strong>{' '}
                menyukai formasi{' '}
                <strong className="text-emerald-300">
                  {activeCoach?.preferredFormations
                    .map((f) => formations[f]?.name ?? f)
                    .join(' / ')}
                </strong>
                . Undi 5 formasi lalu pilih 3 untuk digunakan sepanjang musim.
              </p>
              <div className="mt-8 hidden justify-center sm:flex">
                <PrimaryCtaButton
                  label="Undi 5 Formasi"
                  variant="amber"
                  showArrow
                  onClick={onDrawFormations}
                />
              </div>
              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label="Undi 5 Formasi"
                  variant="amber"
                  showArrow
                  fullWidth
                  onClick={onDrawFormations}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-400">
                    Tahap 3 dari 5 · Hasil Undian Formasi
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-slate-50">
                    Pilih 3 Formasi Musim Ini
                  </h1>
                </div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  Terpilih: {draftState.selectedFormationIds.length} / 3
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {draftState.formationCandidateIds.map((fid) => {
                  const f = formations[fid];
                  if (!f) return null;
                  const isSelected = draftState.selectedFormationIds.includes(f.id);
                  const matchesCoach =
                    activeCoach?.preferredFormations.includes(f.id) ?? false;

                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onToggleFormationCandidate(f.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                          : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-display text-lg font-bold text-slate-50">
                              {f.name}
                            </h2>
                            <p className="text-xs text-slate-400">
                              {f.category} ·{' '}
                              {f.hasWingPresence ? 'Bermain Sayap' : 'Tengah Padat'}
                            </p>
                          </div>
                          {isSelected && (
                            <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                          )}
                        </div>

                        {matchesCoach && (
                          <div className="text-xs font-semibold text-amber-300">
                            ★ Cocok dengan Pelatih
                          </div>
                        )}

                        <div className="border-t border-slate-800/80 pt-3 font-mono text-[11px] leading-relaxed text-slate-300">
                          {f.slots.map((s) => s.pos).join(' · ')}
                        </div>
                      </div>

                      <div className="mt-4 text-xs font-semibold">
                        <span
                          className={
                            isSelected ? 'text-emerald-300' : 'text-slate-400'
                          }
                        >
                          {isSelected ? 'Terpilih' : 'Ketuk untuk pilih'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="hidden justify-end pt-2 sm:flex">
                <PrimaryCtaButton
                  label="Simpan 3 Formasi & Lanjut"
                  showArrow
                  disabled={draftState.selectedFormationIds.length !== 3}
                  onClick={onConfirmFormationStage}
                />
              </div>

              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label={`Simpan 3 Formasi (${draftState.selectedFormationIds.length}/3) & Lanjut`}
                  showArrow
                  fullWidth
                  disabled={draftState.selectedFormationIds.length !== 3}
                  onClick={onConfirmFormationStage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAHAP 4: STRATEGI (UNDI 4, PILIH 2)                                 */}
      {/* =================================================================== */}
      {draftState.stage === 4 && (
        <div className="space-y-6">
          {draftState.strategyCandidateIds.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center sm:p-10">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <Zap className="h-7 w-7" />
              </div>
              <p className="text-xs font-semibold text-emerald-400">
                Tahap 4 dari 5 · Gaya Bermain
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
                Pilih 2 Strategi Pertandingan
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
                Gaya main favorit{' '}
                <strong className="text-slate-200">{activeCoach?.name}</strong>{' '}
                adalah{' '}
                <strong className="text-emerald-300">
                  {strategies[activeCoach?.preferredTactic ?? '']?.name ??
                    activeCoach?.preferredTactic}
                </strong>
                . Undi 4 strategi lalu pilih 2 untuk opsi taktik Anda.
              </p>
              <div className="mt-8 hidden justify-center sm:flex">
                <PrimaryCtaButton
                  label="Undi 4 Strategi"
                  variant="amber"
                  showArrow
                  onClick={onDrawStrategies}
                />
              </div>
              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label="Undi 4 Strategi"
                  variant="amber"
                  showArrow
                  fullWidth
                  onClick={onDrawStrategies}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-400">
                    Tahap 4 dari 5 · Hasil Undian Strategi
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-slate-50">
                    Pilih 2 Strategi Musim Ini
                  </h1>
                </div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  Terpilih: {draftState.selectedStrategyIds.length} / 2
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {draftState.strategyCandidateIds.map((sid) => {
                  const s = strategies[sid];
                  if (!s) return null;
                  const isSelected = draftState.selectedStrategyIds.includes(s.id);
                  const isFav = activeCoach?.preferredTactic === s.id;

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onToggleStrategyCandidate(s.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400/50'
                          : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-display text-lg font-bold text-slate-50">
                              {s.name}
                            </h2>
                            {isFav && (
                              <div className="mt-0.5 text-xs font-semibold text-amber-300">
                                ★ Gaya Main Favorit Pelatih
                              </div>
                            )}
                          </div>
                          {isSelected && (
                            <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                          )}
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {s.description}
                        </p>

                        <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 text-xs">
                          <div>
                            <div className="font-medium text-emerald-400">
                              Unggul Melawan
                            </div>
                            <div className="mt-0.5 text-slate-300">
                              {s.strongAgainst.length > 0
                                ? s.strongAgainst
                                    .map((id) => strategies[id]?.name ?? id)
                                    .join(', ')
                                : 'Seimbang'}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-rose-400">
                              Rentan Melawan
                            </div>
                            <div className="mt-0.5 text-slate-300">
                              {s.weakAgainst.length > 0
                                ? s.weakAgainst
                                    .map((id) => strategies[id]?.name ?? id)
                                    .join(', ')
                                : 'Seimbang'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold">
                        <span
                          className={
                            isSelected ? 'text-emerald-300' : 'text-slate-400'
                          }
                        >
                          {isSelected ? 'Terpilih' : 'Ketuk untuk pilih'}
                        </span>
                        <span className="text-slate-400">
                          Intensitas Lelah: {s.staminaDrain}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="hidden justify-end pt-2 sm:flex">
                <PrimaryCtaButton
                  label="Simpan 2 Strategi & Susun Skuad"
                  showArrow
                  disabled={draftState.selectedStrategyIds.length !== 2}
                  onClick={onConfirmStrategyStage}
                />
              </div>

              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
                <PrimaryCtaButton
                  label={`Simpan 2 Strategi (${draftState.selectedStrategyIds.length}/2) & Lanjut`}
                  showArrow
                  fullWidth
                  disabled={draftState.selectedStrategyIds.length !== 2}
                  onClick={onConfirmStrategyStage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAHAP 5: SUSUN 23 PEMAIN VIA UNDIAN 2 KLUB                          */}
      {/* =================================================================== */}
      {draftState.stage === 5 && (
        <div className="space-y-6">
          {/* Focused Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                Tahap 5 dari 5 · Penyusunan 23 Pemain ({formations[gamerClub.formationId]?.name})
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-50">
                Lengkapi Skuad {gamerClub.shortName}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                {filledCount} / 23 Terisi
              </span>
              {!isSquadComplete && (
                <button
                  type="button"
                  onClick={onAutoFillRemainingSlots}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                  <span>Auto-Isi Sisa ({23 - filledCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Kebutuhan Posisi 3 Formasi + Cadangan */}
          {squadNeeds.positions.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-200">
                    Kebutuhan Posisi (3 Formasi + Cadangan)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {refFormationIds
                      .map((fid) => formations[fid]?.name)
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowRefFormationPicker((v) => !v)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    {showRefFormationPicker
                      ? 'Tutup Acuan'
                      : 'Ubah 3 Formasi Acuan'}
                  </button>
                  <span className="font-mono text-[11px] font-semibold text-slate-300">
                    {squadNeeds.totalOwned}/{squadNeeds.totalTarget} Pemain
                  </span>
                </div>
              </div>

              {showRefFormationPicker && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 space-y-2">
                  <div className="text-[11px] text-slate-400">
                    Pilih maksimal 3 formasi acuan untuk menghitung kebutuhan starter + cadangan (23 pemain):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.values(formations).map((f) => {
                      const active = refFormationIds.includes(f.id);
                      const isCoachPref =
                        activeCoach?.preferredFormations.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleToggleRefFormation(f.id)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {f.name}
                          {isCoachPref ? ' ★' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="text-[11px] font-mono text-slate-400">
                {squadNeeds.compactProgressLabel}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {squadNeeds.positions.map((item) => {
                  const fulfilled = item.remainingNeeded === 0;
                  const starterShortage =
                    item.ownedPrimary < item.maxStartersIn3Formations;
                  return (
                    <span
                      key={item.pos}
                      title={`Starter maks: ${item.maxStartersIn3Formations}, Cadangan: ${item.benchAllocation}, Posisi sekunder: ${item.ownedSecondary}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums ${
                        fulfilled
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : starterShortage
                            ? 'border-rose-500/45 bg-rose-950/35 text-rose-200'
                            : 'border-amber-500/40 bg-amber-950/25 text-amber-200'
                      }`}
                    >
                      <span>{item.pos}</span>
                      <span
                        className={
                          fulfilled
                            ? 'text-emerald-300'
                            : starterShortage
                              ? 'text-rose-300'
                              : 'text-amber-300'
                        }
                      >
                        {item.ownedPrimary}/{item.neededTotal}
                      </span>
                      {!fulfilled ? (
                        <span
                          className={`rounded px-1 py-0.5 text-[10px] font-bold ${
                            starterShortage
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          Butuh +{item.remainingNeeded}
                        </span>
                      ) : (
                        <Check className="h-3 w-3 text-emerald-400" />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Area: 23 Slots (Left) + Active Gacha Focus Card (Right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Compact 23-Slot Tracker */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 lg:col-span-4">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>11 Pemain Inti</span>
                <span className="font-mono tabular-nums">
                  {gamerClub.startingXI.length}/11
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {draftState.draftSlots.slice(0, 11).map((slot) => {
                  const p = slot.playerId ? players[slot.playerId] : null;
                  const isActive =
                    !isSquadComplete &&
                    slot.playerId === null &&
                    draftState.activeSlotIndex === slot.slotIndex;
                  const clickable =
                    slot.playerId === null && !draftState.drawnClubIds;

                  return (
                    <button
                      key={slot.slotIndex}
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && onSelectActiveSlot(slot.slotIndex)}
                      className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        p
                          ? 'border-emerald-500/30 bg-emerald-950/20'
                          : isActive
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-8 shrink-0 font-mono text-[11px] font-bold text-slate-400">
                          {slot.pos}
                        </span>
                        <span
                          className={`truncate ${
                            p
                              ? 'font-semibold text-slate-100'
                              : isActive
                                ? 'font-medium text-amber-200'
                                : 'text-slate-500'
                          }`}
                        >
                          {p ? p.name : isActive ? 'Slot Aktif' : 'Kosong'}
                        </span>
                      </div>
                      {p && (
                        <span className="shrink-0 font-mono font-bold text-emerald-300 tabular-nums">
                          {p.baseOvr}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 mb-2 flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>12 Pemain Cadangan</span>
                <span className="font-mono tabular-nums">
                  {gamerClub.bench.length}/12
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {draftState.draftSlots.slice(11, 23).map((slot) => {
                  const p = slot.playerId ? players[slot.playerId] : null;
                  const isActive =
                    !isSquadComplete &&
                    slot.playerId === null &&
                    draftState.activeSlotIndex === slot.slotIndex;
                  const clickable =
                    slot.playerId === null && !draftState.drawnClubIds;

                  return (
                    <button
                      key={slot.slotIndex}
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && onSelectActiveSlot(slot.slotIndex)}
                      className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        p
                          ? 'border-emerald-500/30 bg-emerald-950/20'
                          : isActive
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-10 shrink-0 font-mono text-[11px] font-bold text-slate-500">
                          {p ? p.primaryPos : isActive ? slot.pos : `C${slot.slotIndex - 10}`}
                        </span>
                        <span
                          className={`truncate ${
                            p
                              ? 'font-semibold text-slate-100'
                              : isActive
                                ? 'font-medium text-amber-200'
                                : 'text-slate-500'
                          }`}
                        >
                          {p
                            ? p.name
                            : isActive
                              ? `Slot Cadangan #${slot.slotIndex - 10} (${slot.pos})`
                              : 'Kosong'}
                        </span>
                      </div>
                      {p && (
                        <span className="shrink-0 font-mono font-bold text-emerald-300 tabular-nums">
                          {p.baseOvr}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Focus Area */}
            <div className="lg:col-span-8">
              {isSquadComplete ? (
                <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-8 text-center sm:p-10">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-50">
                    Skuad 23 Pemain Lengkap!
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-400 leading-relaxed">
                    Seluruh persiapan pra-musim selesai. Anda memulai Musim 1 dengan{' '}
                    <strong className="text-amber-300">0 CP</strong> — bonus CP didapatkan di akhir musim berdasarkan peringkat klasemen.
                  </p>
                  <div className="mt-7 hidden justify-center sm:flex">
                    <PrimaryCtaButton
                      label="🚀 Selesai Setup & Mulai Musim 1"
                      showArrow
                      onClick={onCompleteDraft}
                    />
                  </div>
                </div>
              ) : !draftState.drawnClubIds && activeSlot ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center sm:p-10">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                    <Users className="h-7 w-7" />
                  </div>
                  <p className="text-xs font-semibold text-amber-400">
                    {activeSlot.isStarter
                      ? 'Slot Starting XI'
                      : 'Slot Bangku Cadangan'}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
                    {activeSlot.isStarter
                      ? `Slot #${activeSlot.slotIndex + 1} · ${activeSlot.pos}`
                      : `Slot Cadangan #${activeSlot.slotIndex - 10} — Target Posisi Formasi: ${activeSlot.pos}`}
                  </h2>
                  <p className="mx-auto mt-2.5 max-w-md text-sm text-slate-400 leading-relaxed">
                    {activeSlot.isStarter
                      ? 'Undi 2 klub untuk memilih 1 pemain ke slot Starting XI ini. Anda bebas merekrut posisi mana pun sesuai kebutuhan tim.'
                      : 'Undi 2 klub untuk memilih pelapis bangku cadangan. Pada slot cadangan, hanya pemain cadangan dari klub lawan (atau stok asli klub Anda) yang tersedia.'}
                  </p>
                  <div className="mt-7 hidden justify-center sm:flex">
                    <PrimaryCtaButton
                      label={`Undi 2 Klub untuk Slot #${activeSlot.slotIndex + 1}`}
                      variant="amber"
                      showArrow
                      onClick={onDrawTwoClubsForActiveSlot}
                    />
                  </div>
                </div>
              ) : draftState.drawnClubIds && activeSlot ? (
                <div className="space-y-4">
                  {/* Compact Header + Color Dot Legend */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-100">
                      {activeSlot.isStarter
                        ? `Pilih 1 pemain untuk Slot #${activeSlot.slotIndex + 1} (${activeSlot.pos})`
                        : `Slot Cadangan #${activeSlot.slotIndex - 10} — Target Posisi Formasi: ${activeSlot.pos}`}
                    </span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        Cocok
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        Bisa
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                        Kurang Cocok
                      </span>
                    </div>
                  </div>

                  {/* 2 Drawn Club Rosters (Compact Rows) */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {draftState.drawnClubIds.map((clubId) => {
                      const club = clubs[clubId];
                      if (!club) return null;
                      const isSelf = club.id === gamerClub.id;
                      // Untuk slot 12-23 (cadangan), eliminasi 11 starter klub AI sehingga hanya 12 pemain bench AI yang muncul
                      const roster = isSelf
                        ? [...draftState.unassignedGamerOriginPool].sort(
                            (a, b) => b.baseOvr - a.baseOvr
                          )
                        : (activeSlot.isStarter
                            ? getClubSquadPlayers(club, players)
                            : club.bench
                                .map((id) => players[id])
                                .filter((p): p is Player => Boolean(p))
                          ).sort((a, b) => b.baseOvr - a.baseOvr);

                      return (
                        <div
                          key={club.id}
                          className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <ClubBadge
                                clubId={club.id}
                                shortName={club.shortName}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="truncate font-display text-sm font-bold text-slate-100">
                                  {club.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {isSelf
                                    ? `Klub Sendiri (${roster.length} tersisa)`
                                    : activeSlot.isStarter
                                      ? `Rata-rata OVR ${Math.round(
                                          getClubAverageOvr(club, players)
                                        )}`
                                      : `${roster.length} Pemain Cadangan AI`}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-semibold ${
                                isSelf ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {isSelf
                                ? 'Tanpa Tukar'
                                : activeSlot.isStarter
                                  ? 'Tukar 1 Pemain'
                                  : 'Cadangan AI · Tukar 1'}
                            </span>
                          </div>

                          <div className="max-h-[440px] divide-y divide-slate-800/70 overflow-y-auto">
                            {roster.map((p) => {
                              const fit = getSlotFitDot(p);
                              const needCount =
                                remainingNeededMap.get(p.primaryPos) ?? 0;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() =>
                                    onPickPlayerForActiveSlot(club.id, p.id)
                                  }
                                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-800/70"
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                      title={fit.label}
                                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${fit.dotClass}`}
                                    />
                                    <span className="w-8 shrink-0 font-mono text-xs font-semibold text-slate-400">
                                      {p.primaryPos}
                                    </span>
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <span className="truncate text-sm font-medium text-slate-100">
                                        {p.name}
                                      </span>
                                      {needCount > 0 && (
                                        <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                          Butuh +{needCount}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                                    <span className="text-slate-400">
                                      {p.age} thn
                                    </span>
                                    <span className="w-7 text-right text-sm font-bold text-amber-300">
                                      {p.baseOvr}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Sticky Mobile CTA for Stage 5 */}
          {(isSquadComplete || (!draftState.drawnClubIds && activeSlot)) && (
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
              {isSquadComplete ? (
                <PrimaryCtaButton
                  label="🚀 Selesai Setup & Mulai Musim 1"
                  showArrow
                  fullWidth
                  onClick={onCompleteDraft}
                />
              ) : (
                activeSlot && (
                  <PrimaryCtaButton
                    label={`Undi 2 Klub untuk Slot #${activeSlot.slotIndex + 1}`}
                    variant="amber"
                    showArrow
                    fullWidth
                    onClick={onDrawTwoClubsForActiveSlot}
                  />
                )
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
