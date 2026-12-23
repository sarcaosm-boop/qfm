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
  getSortedReserveStandings,
  type ReserveLeagueState,
  type ReserveTacticalDirective,
} from '../engine/reserveAcademyEngine';
import {
  ClubState,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
} from '../engine/seasonEngine';
import { getPositionLine } from '../utils/clubVisuals';
import { PlayerProfileModal } from './PlayerProfileModal';
import { getPlayerSeasonOvrDelta } from '../engine/systemsAuditAndBridgeEngine';
import {
  getQualitativePotentialColor,
  getQualitativePotentialLabel,
} from '../utils/scoutingLabel';

export type PlayersSectionMode = 'ALL' | 'MAIN' | 'RESERVE';

interface AllPlayersSubTabProps {
  sectionMode?: PlayersSectionMode;
  gamerClub: ClubState;
  players: Record<string, Player>;
  cbaRoster: DynastyPlayer[];
  twoWayPlayers: DynastyPlayer[];
  reserveAcademyRoster?: DynastyPlayerEntity[];
  reserveLeague?: ReserveLeagueState | null;
  suspendedPlayerIds?: string[];
  onAutoArrangeBestXI: () => void;
  onPromoteTwoWay: (playerId: string) => void;
  onCallUpReserveToAcademy?: (playerId: string) => void;
  onPromoteReserveToMain?: (playerId: string) => void;
  onDemoteMainToReserve?: (playerId: string) => void;
  onReturnTwoWayToReserve?: (playerId: string) => void;
  onChangeReserveDirective?: (directive: ReserveTacticalDirective) => void;
}

type PosFilter = 'GK_DEF' | 'MID' | 'ATT';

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
    seasonApps: rp.seasonStats?.appearances ?? 0,
    seasonGoals: rp.seasonStats?.goals ?? 0,
    seasonAssists: rp.seasonStats?.assists ?? 0,
    seasonCleanSheets: rp.seasonStats?.cleanSheets ?? 0,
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
  sectionMode = 'ALL',
  gamerClub,
  players,
  cbaRoster,
  twoWayPlayers,
  reserveAcademyRoster = [],
  reserveLeague = null,
  suspendedPlayerIds,
  onAutoArrangeBestXI,
  onPromoteTwoWay,
  onPromoteReserveToMain,
  onDemoteMainToReserve,
}) => {
  const [filter, setFilter] = useState<PosFilter>('GK_DEF');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const showMainSection = sectionMode === 'ALL' || sectionMode === 'MAIN';
  const showReserveSection = sectionMode === 'ALL' || sectionMode === 'RESERVE';

  const suspendedSet = useMemo(
    () => new Set(suspendedPlayerIds ?? []),
    [suspendedPlayerIds]
  );

  const starterSet = useMemo(
    () => new Set(gamerClub.startingXI),
    [gamerClub.startingXI]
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
            ? 'Cadangan Laga'
            : 'Skuad Utama';
        return { p, role };
      })
      .filter((x): x is { p: Player; role: string } => Boolean(x));
  }, [gamerClub, players, twoWayIds]);

  const filteredMain = useMemo(() => {
    return mainPlayers.filter(({ p }) => {
      const line = getPositionLine(p.primaryPos);
      if (filter === 'GK_DEF') return line === 'GK' || line === 'DEF';
      if (filter === 'MID') return line === 'MID';
      return line === 'ATT';
    });
  }, [mainPlayers, filter]);

  const filteredReserves = useMemo(() => {
    return reserveAcademyRoster.filter((rp) => {
      const line = getPositionLine(rp.primaryPosition as PositionCode);
      if (filter === 'GK_DEF') return line === 'GK' || line === 'DEF';
      if (filter === 'MID') return line === 'MID';
      return line === 'ATT';
    });
  }, [reserveAcademyRoster, filter]);

  const reserveStandingSummary = useMemo(() => {
    if (!reserveLeague) return null;
    const sorted = getSortedReserveStandings(reserveLeague);
    const rankIdx = sorted.findIndex((r) => r.clubId === gamerClub.id);
    if (rankIdx === -1) return null;
    return {
      rank: rankIdx + 1,
      totalClubs: sorted.length,
      row: sorted[rankIdx],
    };
  }, [reserveLeague, gamerClub.id]);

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
      ? 'Tim Cadangan'
      : gamerClub.startingXI.includes(selectedPlayer.id)
        ? 'Pemain Inti'
        : gamerClub.bench.includes(selectedPlayer.id)
          ? 'Cadangan Laga'
          : 'Skuad Utama'
    : 'Skuad Utama';

  const canPromoteMainSlot = mainPlayers.length < CBA_CONSTANTS.ROSTER_MAX;
  const canDemoteMore =
    mainPlayers.length > CBA_CONSTANTS.ROSTER_MIN &&
    reserveAcademyRoster.length < 25;

  const filters: { id: PosFilter; label: string }[] = [
    { id: 'GK_DEF', label: 'Kiper & Bek' },
    { id: 'MID', label: 'Gelandang' },
    { id: 'ATT', label: 'Penyerang' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      {sectionMode === 'RESERVE' ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-slate-900/95 px-3.5 py-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-amber-200">
              <GraduationCap className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Tim Cadangan ({reserveAcademyRoster.length}/25)</span>
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Seluruh pemain cadangan &amp; muda disatukan tanpa label khusus.
            </p>
          </div>
          {reserveStandingSummary && (
            <span className="shrink-0 rounded-xl border border-amber-500/30 bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
              #{reserveStandingSummary.rank} · {reserveStandingSummary.row.pts}p
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 px-3.5 py-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-white">
              <Users className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Skuad Utama ({mainPlayers.length}/{CBA_CONSTANTS.ROSTER_MAX})
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onAutoArrangeBestXI}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Susun Otomatis</span>
          </button>
        </div>
      )}

      {/* Sub-Sub-Tab Position Filter (3 Tingkat) */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
        {filters.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[48px] rounded-xl border px-1.5 text-[11px] transition-all ${
                active
                  ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                  : 'border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Main Roster Compact Cards */}
      {showMainSection && (
        <div className="space-y-2">
          {filteredMain.map(({ p, role }) => {
            const injured = getPlayerInjuredRemaining(p) > 0;
            const suspended =
              getPlayerSuspendedRemaining(p) > 0 || suspendedSet.has(p.id);
            const stamina = Math.round(p.stamina ?? 0);
            const ovr = p.overall ?? p.baseOvr;
            const isStarter = starterSet.has(p.id);
            const demoteDisabled = !canDemoteMore || isStarter;

            return (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className="flex min-h-[48px] flex-1 items-center justify-between gap-2 text-left"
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
                        <span>· Usia {p.age}</span>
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
                          stamina < 50
                            ? 'text-rose-300'
                            : stamina < 65
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                        }`}
                      >
                        {stamina}%
                      </div>
                    </div>
                  </div>
                </button>

                {onDemoteMainToReserve && !isStarter && (
                  <button
                    type="button"
                    disabled={demoteDisabled}
                    onClick={() => onDemoteMainToReserve(p.id)}
                    className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500 sm:w-auto"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    <span>Turunkan ke Tim Cadangan</span>
                  </button>
                )}
              </div>
            );
          })}

          {filteredMain.length === 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-center text-xs text-slate-400">
              Tidak ada pemain pada filter posisi ini.
            </div>
          )}
        </div>
      )}

      {/* Reserve Team Unified Pool (Max 25) */}
      {showReserveSection && (
        <div className="space-y-2.5 rounded-2xl border border-amber-500/30 bg-slate-900/95 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-amber-200">
                <GraduationCap className="h-4 w-4 text-amber-300" />
                <span>
                  Daftar Tim Cadangan ({reserveAcademyRoster.length}/25 Pemain)
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Menampilkan kewarganegaraan, penampilan &amp; rating Liga Cadangan,
                serta tombol promosi ke Tim Utama.
              </p>
            </div>
          </div>

          {filteredReserves.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              {reserveAcademyRoster.length === 0
                ? 'Belum ada pemain di Tim Cadangan.'
                : 'Tidak ada pemain cadangan pada filter posisi ini.'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredReserves.map((rp) => {
                const resApps =
                  rp.reserveStats?.appearances ?? rp.seasonStats?.appearances ?? 0;
                const resRating =
                  rp.reserveStats?.averageRating ??
                  rp.seasonStats?.averageRating ??
                  6.5;
                return (
                  <div
                    key={rp.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(rp.id)}
                      className="flex min-h-[48px] flex-1 items-center justify-between gap-2 text-left"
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
                            {rp.nationality && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                {rp.nationality}
                              </span>
                            )}
                            {(() => {
                              const ovrDelta = getPlayerSeasonOvrDelta(rp.id, rp.overall);
                              if (ovrDelta === 0) return null;
                              return (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                                    ovrDelta > 0
                                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                  }`}
                                >
                                  {ovrDelta > 0 ? `+${ovrDelta}` : ovrDelta} musim ini
                                </span>
                              );
                            })()}
                            <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                              Cap-Exempt
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Usia {rp.age} · €{rp.contract.annualSalary.toFixed(2)}
                            M/thn · {resApps} laga · Rtg {resRating.toFixed(1)}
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
                          <div className="text-[10px] text-slate-500">Proyeksi</div>
                          <div
                            className={`text-[11px] font-bold ${getQualitativePotentialColor(
                              rp.overall,
                              rp.potential,
                              rp.age
                            )}`}
                          >
                            {getQualitativePotentialLabel(
                              rp.overall,
                              rp.potential,
                              rp.age
                            )}
                          </div>
                        </div>
                      </div>
                    </button>

                    {onPromoteReserveToMain && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!canPromoteMainSlot}
                          onClick={() => onPromoteReserveToMain(rp.id)}
                          className="inline-flex min-h-[48px] w-full items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 sm:w-auto"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>
                            {canPromoteMainSlot
                              ? 'Panggil ke Skuad Utama'
                              : 'Skuad Utama Penuh'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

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
