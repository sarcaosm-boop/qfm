// src/components/GachaScoutingTab.tsx

import React, { useMemo, useState } from 'react';
import { Check, Compass, Dices, RefreshCw, Sparkles, Target } from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  PositionCode,
  boltzmannSampleN,
  computeSquadPositionNeeds,
} from '../engine/quantumEngine';
import {
  ClubState,
  getGachaTempByRank,
  getPlayerBarterCPCost,
} from '../engine/seasonEngine';
import { getClubAverageOvr, getClubSquadPlayers } from '../utils/clubVisuals';
import { ClubBadge } from './ClubBadge';

interface GachaScoutingTabProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  unlockedFormationIds: string[];
  gamerRank: number;
  cp: number;
}

export const GachaScoutingTab: React.FC<GachaScoutingTabProps> = ({
  gamerClub,
  clubs,
  players,
  coaches,
  formations,
  unlockedFormationIds,
  gamerRank,
  cp,
}) => {
  const coach = coaches[gamerClub.coachId];

  const [selected3FormationIds, setSelected3FormationIds] = useState<string[]>(
    () => {
      const seed = Array.from(
        new Set([
          gamerClub.formationId,
          ...unlockedFormationIds,
          ...(coach?.preferredFormations ?? []),
        ])
      ).filter((fid) => Boolean(formations[fid]));
      return seed.slice(0, 3);
    }
  );

  const [scoutedClubIds, setScoutedClubIds] = useState<[string, string] | null>(
    null
  );

  const handleToggleFormation = (fid: string) => {
    setSelected3FormationIds((prev) => {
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

  const gamerRoster = useMemo(() => {
    const ids = Array.from(
      new Set([...gamerClub.startingXI, ...gamerClub.bench])
    );
    return ids.map((id) => players[id]).filter((p): p is Player => Boolean(p));
  }, [gamerClub.startingXI, gamerClub.bench, players]);

  const squadNeeds = useMemo(() => {
    const activeForms = selected3FormationIds
      .map((fid) => formations[fid])
      .filter((f): f is Formation => Boolean(f));
    return computeSquadPositionNeeds(
      activeForms.length > 0
        ? activeForms
        : [formations[gamerClub.formationId]].filter(Boolean),
      gamerRoster,
      23
    );
  }, [selected3FormationIds, formations, gamerClub.formationId, gamerRoster]);

  const missingPosMap = useMemo(() => {
    const map = new Map<PositionCode, number>();
    for (const pos of squadNeeds.positions) {
      map.set(pos.pos, pos.remainingNeeded);
    }
    return map;
  }, [squadNeeds.positions]);

  const gachaTemp = useMemo(() => getGachaTempByRank(gamerRank), [gamerRank]);

  const handleDrawScoutingClubs = () => {
    const otherClubs = Object.values(clubs).filter(
      (c) => c.id !== gamerClub.id
    );
    const drawn = boltzmannSampleN(
      otherClubs,
      2,
      (c) => getClubAverageOvr(c, players),
      gachaTemp
    );
    if (drawn.length === 2) {
      setScoutedClubIds([drawn[0].id, drawn[1].id]);
    }
  };

  const deficitPositions = squadNeeds.positions.filter(
    (item) => item.remainingNeeded > 0
  );

  return (
    <div className="space-y-5 pb-20 sm:pb-0">
      {/* 1. 3-Formation + Bench Squad Position Needs */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-100">
              <Target className="h-4 w-4 text-emerald-400" />
              <span>Analisis Kebutuhan Posisi (3 Formasi + Cadangan)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pilih maksimal 3 formasi utama untuk melihat kekurangan posisi pada skuad 23 pemain Anda
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs font-bold text-slate-200 tabular-nums">
            Skuad: {squadNeeds.totalOwned}/{squadNeeds.totalTarget} Pemain
          </span>
        </div>

        {/* Formation Reference Selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-400">
            3 Formasi Acuan Terpilih ({selected3FormationIds.length}/3):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.values(formations).map((f) => {
              const active = selected3FormationIds.includes(f.id);
              const isUnlocked = unlockedFormationIds.includes(f.id);
              const isCoachFav = coach?.preferredFormations.includes(f.id);
              return (
                <button
                  key={`scout-form-${f.id}`}
                  type="button"
                  onClick={() => handleToggleFormation(f.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>{f.name}</span>
                  {isCoachFav && <span className="text-amber-300">★</span>}
                  {!isUnlocked && (
                    <span className="text-[10px] text-slate-500">(Kunci)</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Progress Line */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-2.5 font-mono text-xs text-slate-300">
          {squadNeeds.compactProgressLabel}
        </div>

        {/* Position Need Pills with Red/Amber Warning */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {squadNeeds.positions.map((item) => {
            const criticalShort =
              item.ownedPrimary < item.maxStartersIn3Formations;
            const benchShort = !criticalShort && item.remainingNeeded > 0;
            const fulfilled = item.remainingNeeded === 0;

            return (
              <div
                key={`scout-need-${item.pos}`}
                title={`Starter maks: ${item.maxStartersIn3Formations}, Cadangan: ${item.benchAllocation}, Sekunder: ${item.ownedSecondary}`}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  criticalShort
                    ? 'border-rose-500/50 bg-rose-500/15'
                    : benchShort
                      ? 'border-amber-500/45 bg-amber-500/15'
                      : 'border-emerald-500/35 bg-emerald-500/10'
                }`}
              >
                <div className="flex items-center justify-between font-mono font-bold">
                  <span className="text-slate-100">{item.pos}</span>
                  <span
                    className={
                      criticalShort
                        ? 'text-rose-300'
                        : benchShort
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }
                  >
                    {item.ownedPrimary}/{item.neededTotal}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">
                    XI:{item.maxStartersIn3Formations} + C:{item.benchAllocation}
                  </span>
                  {fulfilled ? (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-300">
                      <Check className="h-3 w-3" />
                      Pas
                    </span>
                  ) : (
                    <span
                      className={`rounded px-1 py-0.5 font-mono font-bold ${
                        criticalShort
                          ? 'bg-rose-500/25 text-rose-200'
                          : 'bg-amber-500/25 text-amber-200'
                      }`}
                    >
                      Butuh +{item.remainingNeeded}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {deficitPositions.length > 0 ? (
          <p className="text-xs text-amber-200/90">
            Rekomendasi Scouting:{' '}
            <strong>
              {deficitPositions
                .map((d) => `${d.pos} (+${d.remainingNeeded})`)
                .join(', ')}
            </strong>{' '}
            untuk melengkapi keseimbangan 3 formasi pilihan saat bursa transfer akhir musim.
          </p>
        ) : (
          <p className="text-xs text-emerald-300">
            ✓ Kedalaman skuad Anda sudah memenuhi seluruh kebutuhan starter dan cadangan dari 3 formasi pilihan.
          </p>
        )}
      </div>

      {/* 2. Interactive Boltzmann Scouting Gacha Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-100">
              <Compass className="h-4 w-4 text-amber-400" />
              <span>Gacha Scouting Klub Rival</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Intip skuad klub rival secara acak terbobot (Boltzmann Temp {gachaTemp}) · Modal CP saat ini:{' '}
              <strong className="font-mono text-amber-300">{cp} CP</strong> (barter pemain dibuka saat Akhir Musim)
            </p>
          </div>
          <button
            type="button"
            onClick={handleDrawScoutingClubs}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
          >
            {scoutedClubIds ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Dices className="h-4 w-4" />
            )}
            <span>
              {scoutedClubIds ? 'Undi Ulang 2 Klub Scouting' : 'Undi 2 Klub Scouting'}
            </span>
          </button>
        </div>

        {!scoutedClubIds ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-8 text-center">
            <Sparkles className="mx-auto mb-2.5 h-7 w-7 text-amber-400" />
            <p className="text-sm font-semibold text-slate-200">
              Belum ada klub yang dipantau pekan ini
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
              Tekan &ldquo;Undi 2 Klub Scouting&rdquo; untuk melihat kandidat pemain sesuai posisi yang masih dibutuhkan skuad Anda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {scoutedClubIds.map((cid) => {
              const club = clubs[cid];
              if (!club) return null;
              const roster = getClubSquadPlayers(club, players).sort(
                (a, b) => b.baseOvr - a.baseOvr
              );
              const avgOvr = Math.round(getClubAverageOvr(club, players));
              return (
                <div
                  key={`scout-club-${club.id}`}
                  className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/75"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-4 py-3">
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
                          Rata-rata OVR {avgOvr} · {roster.length} Pemain
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {club.stats.pts} Poin
                    </span>
                  </div>

                  <div className="max-h-[380px] divide-y divide-slate-800/70 overflow-y-auto">
                    {roster.map((p) => {
                      const needCount = missingPosMap.get(p.primaryPos) ?? 0;
                      const estCost = getPlayerBarterCPCost(p.baseOvr);
                      return (
                        <div
                          key={`scout-player-${p.id}`}
                          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs ${
                            needCount > 0 ? 'bg-amber-500/5' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="w-9 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-slate-200">
                              {p.primaryPos}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate font-semibold text-slate-100">
                                  {p.name}
                                </span>
                                {needCount > 0 && (
                                  <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                                    Butuh +{needCount}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {p.age} thn · {p.nationality}
                                {p.secondaryPos
                                  ? ` · Pos 2: ${p.secondaryPos}`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                            <span className="text-[10px] text-slate-400">
                              ~{estCost} CP
                            </span>
                            <span className="w-7 text-right text-sm font-bold text-amber-300">
                              {p.baseOvr}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
