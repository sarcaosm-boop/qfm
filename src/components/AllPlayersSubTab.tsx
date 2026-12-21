// src/components/AllPlayersSubTab.tsx

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  GraduationCap,
  Sparkles,
  Users,
} from 'lucide-react';
import { CBA_CONSTANTS, type DynastyPlayer } from '../engine/cbaCapAndDraftEngine';
import type { DynastyPlayerEntity } from '../types/dynasty';
import type { Player, PositionCode } from '../engine/quantumEngine';
import {
  ClubState,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import { getPositionLine } from '../utils/clubVisuals';
import { PlayerProfileModal } from './PlayerProfileModal';

interface AllPlayersSubTabProps {
  gamerClub: ClubState;
  players: Record<string, Player>;
  cbaRoster: DynastyPlayer[];
  twoWayPlayers: DynastyPlayer[];
  reserveAcademyRoster?: DynastyPlayerEntity[];
  suspendedPlayerIds?: string[];
  onAutoArrangeBestXI: () => void;
  onPromoteTwoWay: (playerId: string) => void;
  onCallUpReserveToAcademy?: (playerId: string) => void;
  onPromoteReserveToMain?: (playerId: string) => void;
  onReturnTwoWayToReserve?: (playerId: string) => void;
}

type PosFilter = 'SEMUA' | 'GK' | 'BEL' | 'TEN' | 'DEP';

function getPosBadgeClass(pos: string): string {
  const line = getPositionLine(pos as Player['primaryPos']);
  if (line === 'GK') return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  if (line === 'DEF') return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  if (line === 'MID') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
}

function toReservePreviewPlayer(
  rp: DynastyPlayerEntity,
  clubId: string
): Player {
  return {
    id: rp.id,
    name: rp.name,
    age: rp.age,
    nationality: 'Eropa',
    originClubId: clubId,
    currentClubId: clubId,
    primaryPos: rp.primaryPosition as PositionCode,
    secondaryPos: (rp.secondaryPositions?.[0] as PositionCode | undefined) ?? null,
    secondaryPositions: (rp.secondaryPositions ?? []) as PositionCode[],
    baseOvr: rp.overall,
    overall: rp.overall,
    potential: rp.potential,
    shirtNumber: rp.shirtNumber,
    pace: rp.attributes.pace,
    shooting: rp.attributes.shooting,
    passing: rp.attributes.passing,
    dribbling: rp.attributes.dribbling,
    defending: rp.attributes.defending,
    physical: rp.attributes.physical,
    vision: rp.attributes.vision,
    heading: rp.attributes.heading,
    goalkeeping: rp.attributes.goalkeeping,
    form: 75,
    stamina: rp.stamina,
    yellowCards: 0,
    suspendedWeeks: 0,
    injuryWeeks: 0,
    seasonApps: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonCleanSheets: 0,
    seasonConceded: 0,
    seasonSaves: 0,
    seasonKeyDuelsWon: 0,
    seasonMotmCount: 0,
    seasonRedCards: 0,
    seasonH2hDeltaSum: 0,
    careerAwards: { goldenBoot: 0, goldenGlove: 0, ballonDor: 0 },
    contract: rp.contract,
    traits: rp.traits,
  };
}

export const AllPlayersSubTab: React.FC<AllPlayersSubTabProps> = ({
  gamerClub,
  players,
  cbaRoster,
  twoWayPlayers,
  reserveAcademyRoster = [],
  suspendedPlayerIds,
  onAutoArrangeBestXI,
  onPromoteTwoWay,
  onCallUpReserveToAcademy,
  onPromoteReserveToMain,
  onReturnTwoWayToReserve,
}) => {
  const [filter, setFilter] = useState<PosFilter>('SEMUA');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const suspendedSet = useMemo(
    () => new Set(suspendedPlayerIds ?? []),
    [suspendedPlayerIds]
  );

  const contractById = useMemo(() => {
    const map: Record<string, DynastyPlayer['contract']> = {};
    for (const p of cbaRoster) {
      map[p.id] = p.contract;
    }
    return map;
  }, [cbaRoster]);

  const twoWayIds = useMemo(
    () => new Set(twoWayPlayers.map((p) => p.id)),
    [twoWayPlayers]
  );

  const mainPlayers = useMemo(() => {
    const xiSet = new Set(gamerClub.startingXI);
    const benchSet = new Set(gamerClub.bench);
    const orderedIds = Array.from(
      new Set([
        ...gamerClub.startingXI,
        ...gamerClub.bench,
        ...(gamerClub.reserveIds ?? []),
      ])
    ).filter((id) => !twoWayIds.has(id));

    return orderedIds
      .map((id) => {
        const p = players[id];
        if (!p) return null;
        const role = xiSet.has(id)
          ? 'Inti'
          : benchSet.has(id)
            ? 'Cadangan'
            : 'Skuad';
        return { p, role };
      })
      .filter((x): x is { p: Player; role: string } => Boolean(x));
  }, [gamerClub, players, twoWayIds]);

  const filteredMain = useMemo(() => {
    if (filter === 'SEMUA') return mainPlayers;
    return mainPlayers.filter(({ p }) => {
      const line = getPositionLine(p.primaryPos);
      if (filter === 'GK') return line === 'GK';
      if (filter === 'BEL') return line === 'DEF';
      if (filter === 'TEN') return line === 'MID';
      return line === 'ATT';
    });
  }, [mainPlayers, filter]);

  const filteredReserves = useMemo(() => {
    if (filter === 'SEMUA') return reserveAcademyRoster;
    return reserveAcademyRoster.filter((rp) => {
      const line = getPositionLine(rp.primaryPosition as PositionCode);
      if (filter === 'GK') return line === 'GK';
      if (filter === 'BEL') return line === 'DEF';
      if (filter === 'TEN') return line === 'MID';
      return line === 'ATT';
    });
  }, [reserveAcademyRoster, filter]);

  const selectedReserveEntity = selectedId
    ? reserveAcademyRoster.find((r) => r.id === selectedId) ?? null
    : null;
  const selectedPlayer = selectedId
    ? players[selectedId] ??
      (selectedReserveEntity
        ? toReservePreviewPlayer(selectedReserveEntity, gamerClub.id)
        : null)
    : null;
  const selectedTwoWayMeta = selectedId
    ? twoWayPlayers.find((p) => p.id === selectedId) ?? null
    : null;
  const selectedRoleLabel = selectedPlayer
    ? selectedReserveEntity
      ? 'Tim Cadangan & Akademi'
      : twoWayIds.has(selectedPlayer.id)
        ? 'Akademi U-21'
        : gamerClub.startingXI.includes(selectedPlayer.id)
          ? 'Pemain Inti'
          : gamerClub.bench.includes(selectedPlayer.id)
            ? 'Cadangan Laga'
            : 'Skuad Utama'
    : 'Skuad Utama';

  const canAddAcademySlot = twoWayPlayers.length < CBA_CONSTANTS.TWO_WAY_MAX;
  const canPromoteMainSlot = mainPlayers.length < CBA_CONSTANTS.ROSTER_MAX;

  const filters: { id: PosFilter; label: string }[] = [
    { id: 'SEMUA', label: 'Semua' },
    { id: 'GK', label: 'Kiper' },
    { id: 'BEL', label: 'Bek' },
    { id: 'TEN', label: 'Gelandang' },
    { id: 'DEP', label: 'Penyerang' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
            <Users className="h-4 w-4 text-emerald-400" />
            <span>
              Semua Pemain ({mainPlayers.length} Utama
              {twoWayPlayers.length > 0 ? ` · ${twoWayPlayers.length} Akademi` : ''}
              {reserveAcademyRoster.length > 0
                ? ` · ${reserveAcademyRoster.length} Cadangan`
                : ''}
              )
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Ketuk kartu pemain untuk melihat profil lengkap, atribut, dan info
            kontrak.
          </p>
        </div>

        <button
          type="button"
          onClick={onAutoArrangeBestXI}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Susun Otomatis</span>
        </button>
      </div>

      {/* Position Filter */}
      <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-2">
        {filters.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[44px] rounded-xl border px-1 text-[11px] font-bold transition-colors ${
                active
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Main Roster Compact Cards */}
      <div className="space-y-2">
        {filteredMain.map(({ p, role }) => {
          const injured = getPlayerInjuredRemaining(p) > 0;
          const suspended =
            getPlayerSuspendedRemaining(p) > 0 || suspendedSet.has(p.id);
          const stamina = Math.round(p.stamina ?? 0);
          const ovr = p.overall ?? p.baseOvr;

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className="flex min-h-[56px] w-full items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 px-3 py-2.5 text-left transition-colors hover:border-emerald-500/50 active:bg-slate-800"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border px-1.5 py-1 font-mono text-[11px] font-extrabold ${getPosBadgeClass(
                    p.primaryPos
                  )}`}
                >
                  {p.primaryPos}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-display text-sm font-bold text-slate-100">
                      {p.name}
                    </span>
                    {gamerClub.captainId === p.id && (
                      <span className="shrink-0 rounded bg-amber-500/20 px-1 font-mono text-[9px] font-extrabold text-amber-300">
                        K
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{role}</span>
                    {injured && (
                      <span className="font-semibold text-rose-300">
                        · Cedera
                      </span>
                    )}
                    {!injured && suspended && (
                      <span className="font-semibold text-amber-300">
                        · Skorsing
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">OVR</div>
                  <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                    {ovr}
                  </div>
                </div>
                <div className="w-11 text-right">
                  <div className="text-[10px] text-slate-500">Bugar</div>
                  <div
                    className={`font-mono text-sm font-extrabold tabular-nums ${
                      stamina < 65 ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {stamina}%
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {filteredMain.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-center text-xs text-slate-400">
            Tidak ada pemain pada filter posisi ini.
          </div>
        )}
      </div>

      {/* Academy U-21 Players */}
      <div className="space-y-2.5 rounded-2xl border border-sky-500/30 bg-sky-950/15 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-extrabold text-sky-200">
              Pemain Akademi U-21 (Maks. 12 Laga)
            </h3>
            <p className="text-[11px] text-slate-400">
              Slot tambahan {twoWayPlayers.length}/{CBA_CONSTANTS.TWO_WAY_MAX}{' '}
              bebas beban batas gaji liga.
            </p>
          </div>
        </div>

        {twoWayPlayers.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-center text-xs text-slate-400">
            Belum ada Pemain Akademi U-21 aktif. Panggil talenta U-21 dari Tim
            Cadangan &amp; Akademi di bawah atau rekrut di Bursa Pemain.
          </div>
        ) : (
          <div className="space-y-2">
            {twoWayPlayers.map((tp) => {
              const sim = players[tp.id];
              const appsLeft = Math.max(
                0,
                12 - (tp.contract.twoWayCallUpsUsed ?? 0)
              );
              const stamina = Math.round(sim?.stamina ?? tp.stamina ?? 95);
              return (
                <div
                  key={tp.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/95 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => sim && setSelectedId(tp.id)}
                    className="flex min-h-[44px] flex-1 items-center justify-between gap-2 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border px-1.5 py-1 font-mono text-[11px] font-extrabold ${getPosBadgeClass(
                          tp.position
                        )}`}
                      >
                        {tp.position}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-white">
                          {tp.name}
                        </div>
                        <div className="text-[11px] text-sky-300">
                          Sisa {appsLeft}/12 laga · Usia {tp.age}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">OVR</div>
                        <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                          {tp.overall}
                        </div>
                      </div>
                      <div className="w-11 text-right">
                        <div className="text-[10px] text-slate-500">Bugar</div>
                        <div className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
                          {stamina}%
                        </div>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPromoteTwoWay(tp.id)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 sm:flex-initial"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>Promosikan ke Tim Utama</span>
                    </button>
                    {onReturnTwoWayToReserve && (
                      <button
                        type="button"
                        onClick={() => onReturnTwoWayToReserve(tp.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700"
                      >
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                        <span>Ke Cadangan</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reserve & Academy Team Pool (18 Real Players per Club) */}
      <div className="space-y-2.5 rounded-2xl border border-amber-500/30 bg-slate-900/95 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-amber-200">
              <GraduationCap className="h-4 w-4 text-amber-300" />
              <span>
                Tim Cadangan &amp; Akademi ({reserveAcademyRoster.length} Pemain)
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Kelompok talenta pelapis klub. Panggil pemain U-21 ke slot Akademi
              atau promosikan langsung ke Tim Utama.
            </p>
          </div>
        </div>

        {filteredReserves.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
            {reserveAcademyRoster.length === 0
              ? 'Belum ada pemain di Tim Cadangan & Akademi.'
              : 'Tidak ada pemain cadangan pada filter posisi ini.'}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredReserves.map((rp) => {
              const isU21 = rp.age <= 21;
              return (
                <div
                  key={rp.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(rp.id)}
                    className="flex min-h-[44px] flex-1 items-center justify-between gap-2 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex min-w-[42px] shrink-0 items-center justify-center rounded-lg border px-1.5 py-1 font-mono text-[11px] font-extrabold ${getPosBadgeClass(
                          rp.primaryPosition
                        )}`}
                      >
                        {rp.primaryPosition}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-display text-sm font-bold text-slate-100">
                            {rp.name}
                          </span>
                          {isU21 && (
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-300">
                              U-21
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Usia {rp.age} · €{rp.contract.annualSalary.toFixed(2)}
                          M/thn
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">OVR</div>
                        <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                          {rp.overall}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">POT</div>
                        <div className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
                          {rp.potential}
                        </div>
                      </div>
                    </div>
                  </button>

                  {(onCallUpReserveToAcademy || onPromoteReserveToMain) && (
                    <div className="flex flex-wrap items-center gap-2">
                      {onCallUpReserveToAcademy && isU21 && (
                        <button
                          type="button"
                          disabled={!canAddAcademySlot}
                          onClick={() => onCallUpReserveToAcademy(rp.id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-sky-500/45 bg-sky-500/15 px-3 text-xs font-extrabold text-sky-200 transition-colors hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500 sm:flex-initial"
                        >
                          {canAddAcademySlot
                            ? 'Panggil Akademi U-21'
                            : 'Slot Akademi Penuh'}
                        </button>
                      )}
                      {onPromoteReserveToMain && (
                        <button
                          type="button"
                          disabled={!canPromoteMainSlot}
                          onClick={() => onPromoteReserveToMain(rp.id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 sm:flex-initial"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>
                            {canPromoteMainSlot
                              ? 'Promosikan ke Utama'
                              : 'Skuad Utama Penuh'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Player Profile Modal */}
      <PlayerProfileModal
        player={selectedPlayer}
        roleLabel={selectedRoleLabel}
        contractInfo={
          selectedId
            ? contractById[selectedId] ??
              selectedTwoWayMeta?.contract ??
              selectedReserveEntity?.contract
            : null
        }
        isCaptain={selectedId === gamerClub.captainId}
        isViceCaptain={selectedId === gamerClub.viceCaptainId}
        twoWayAppsRemaining={
          selectedTwoWayMeta
            ? Math.max(0, 12 - (selectedTwoWayMeta.contract.twoWayCallUpsUsed ?? 0))
            : null
        }
        onPromoteTwoWay={selectedTwoWayMeta ? onPromoteTwoWay : undefined}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
};
