// src/components/ReserveLeagueSubTab.tsx
// Hub Terpadu Tim Cadangan (Reserved Team) — menyatukan skuad cadangan & binaan U-21

import React, { useMemo, useState } from 'react';
import { BarChart3, Shield, Trophy, Users } from 'lucide-react';
import {
  RESERVE_DIRECTIVE_CATALOG,
  getSortedReserveStandings,
  type ReserveLeagueState,
  type ReserveTacticalDirective,
} from '../engine/reserveAcademyEngine';
import {
  buildReserveLeagueStatistics,
  type ReservePlayerLeaderboardEntry,
} from '../engine/tacticalPitchAndReserveStats';
import type { ClubEntity } from '../types/dynasty';

interface ReserveLeagueSubTabProps {
  reserveLeague: ReserveLeagueState;
  gamerClubId: string;
  clubEntities?: ClubEntity[];
  onChangeDirective?: (directive: ReserveTacticalDirective) => void;
  onPromoteReserveToMain?: (playerId: string) => void;
}

type ReserveLeagueSubSubTab = 'SQUAD' | 'STANDINGS' | 'RESULTS' | 'STATS';
type ReserveStatsCategory = 'SCORERS' | 'ASSISTS' | 'CLEAN_SHEETS' | 'RATINGS';

export const ReserveLeagueSubTab: React.FC<ReserveLeagueSubTabProps> = ({
  reserveLeague,
  gamerClubId,
  clubEntities = [],
  onChangeDirective,
  onPromoteReserveToMain,
}) => {
  const [subTab, setSubTab] = useState<ReserveLeagueSubSubTab>('SQUAD');
  const [statsCategory, setStatsCategory] =
    useState<ReserveStatsCategory>('SCORERS');

  const gamerEntity = useMemo(
    () => clubEntities.find((c) => c.id === gamerClubId) ?? null,
    [clubEntities, gamerClubId]
  );

  const unifiedReserveSquad = useMemo(
    () =>
      [...(gamerEntity?.reserveAcademyRoster ?? [])].sort((a, b) => {
        const aYouth = a.contract?.isTwoWay || a.age <= 21 ? 0 : 1;
        const bYouth = b.contract?.isTwoWay || b.age <= 21 ? 0 : 1;
        if (aYouth !== bYouth) return aYouth - bYouth;
        return b.overall - a.overall;
      }),
    [gamerEntity?.reserveAcademyRoster]
  );

  const youthCount = useMemo(
    () => unifiedReserveSquad.filter((p) => p.age <= 21 || p.contract?.isTwoWay).length,
    [unifiedReserveSquad]
  );

  const standings = useMemo(
    () => getSortedReserveStandings(reserveLeague),
    [reserveLeague]
  );

  const latestResults = useMemo(
    () => reserveLeague.recentResults.slice(0, 12),
    [reserveLeague.recentResults]
  );

  const reserveStats = useMemo(
    () => buildReserveLeagueStatistics(clubEntities),
    [clubEntities]
  );

  const gamerClubName = useMemo(
    () =>
      gamerEntity?.name ??
      reserveLeague.standingsByClubId[gamerClubId]?.clubName ??
      '',
    [gamerEntity, gamerClubId, reserveLeague.standingsByClubId]
  );

  const activeDirective =
    (reserveLeague as { userDirective?: ReserveTacticalDirective }).userDirective ??
    'BALANCED_PROGRESSION';

  const activeLeaderboard: ReservePlayerLeaderboardEntry[] =
    statsCategory === 'SCORERS'
      ? reserveStats.topScorers
      : statsCategory === 'ASSISTS'
        ? reserveStats.topAssists
        : statsCategory === 'CLEAN_SHEETS'
          ? reserveStats.topCleanSheets
          : reserveStats.topRatings;

  return (
    <div className="space-y-3">
      {/* Sub-Sub-Tab Bar */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-1.5 sm:grid-cols-4">
        {(
          [
            { id: 'SQUAD', label: 'Skuad Cadangan' },
            { id: 'STANDINGS', label: 'Klasemen' },
            { id: 'RESULTS', label: 'Hasil Laga' },
            { id: 'STATS', label: 'Statistik' },
          ] as Array<{ id: ReserveLeagueSubSubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
              subTab === tab.id
                ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* UNIFIED RESERVED TEAM SQUAD & DEVELOPMENT */}
      {subTab === 'SQUAD' && (
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-extrabold text-white">
                Tim Cadangan Terpadu (Reserved Team)
              </h3>
            </div>
            <span className="font-mono text-[10px] font-bold text-slate-300">
              {unifiedReserveSquad.length}/25 · {youthCount} U-21
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Seluruh pemain cadangan dan binaan usia muda (U-21) kini tergabung
            dalam satu wadah <strong className="text-slate-200">Tim Cadangan</strong>{' '}
            untuk pembinaan rutin, kompetisi liga cadangan, serta promosi ke tim utama.
          </p>

          {onChangeDirective && (
            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/75 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                <Shield className="h-3 w-3" />
                Arahan Latihan Tim Cadangan
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {RESERVE_DIRECTIVE_CATALOG.slice(0, 4).map((dir) => {
                  const selected = activeDirective === dir.id;
                  return (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => onChangeDirective(dir.id)}
                      className={`min-h-[48px] rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/20 font-bold text-emerald-100'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="truncate font-bold">{dir.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {unifiedReserveSquad.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              Belum ada pemain di Tim Cadangan saat ini. Kirim pemain rotasi atau rekrut prospek muda ke Tim Cadangan.
            </p>
          ) : (
            <div className="space-y-1.5">
              {unifiedReserveSquad.map((rp) => {
                const isYouth = rp.age <= 21 || Boolean(rp.contract?.isTwoWay);
                return (
                  <div
                    key={rp.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                          {rp.primaryPosition}
                        </span>
                        <span className="truncate text-xs font-extrabold text-white">
                          {rp.name}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-amber-300">
                          OVR {rp.overall}
                        </span>
                        {isYouth && (
                          <span className="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-200">
                            Cadangan U-21
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Usia {rp.age} · Kebugaran {Math.round(rp.stamina ?? 85)}% · Gaji €
                        {(rp.contract?.annualSalary ?? 0.35).toFixed(2)}M
                      </div>
                    </div>
                    {onPromoteReserveToMain && (
                      <button
                        type="button"
                        onClick={() => onPromoteReserveToMain(rp.id)}
                        className="min-h-[48px] shrink-0 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                      >
                        Promosikan
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {subTab === 'STANDINGS' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-300" />
              <h3 className="font-display text-sm font-extrabold text-white">
                Klasemen Liga Cadangan
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              Pekan {reserveLeague.lastSimulatedMatchday}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  <th className="py-2 pl-2 pr-1">#</th>
                  <th className="py-2 px-1">Klub</th>
                  <th className="py-2 px-1 text-center">L</th>
                  <th className="py-2 px-1 text-center">M</th>
                  <th className="py-2 px-1 text-center">S</th>
                  <th className="py-2 px-1 text-center">K</th>
                  <th className="py-2 px-1 text-center">SG</th>
                  <th className="py-2 pl-1 pr-2 text-right">Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {standings.map((row, idx) => {
                  const isUser = row.clubId === gamerClubId;
                  const gd = row.gf - row.ga;
                  return (
                    <tr
                      key={row.clubId}
                      className={
                        isUser
                          ? 'bg-emerald-500/15 font-bold text-white'
                          : 'text-slate-200 hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2 pl-2 pr-1 font-mono text-[11px] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="max-w-[135px] truncate py-2 px-1">
                        {row.clubName}
                      </td>
                      <td className="py-2 px-1 text-center font-mono tabular-nums">
                        {row.played}
                      </td>
                      <td className="py-2 px-1 text-center font-mono tabular-nums">
                        {row.won}
                      </td>
                      <td className="py-2 px-1 text-center font-mono tabular-nums">
                        {row.drawn}
                      </td>
                      <td className="py-2 px-1 text-center font-mono tabular-nums">
                        {row.lost}
                      </td>
                      <td className="py-2 px-1 text-center font-mono tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-2 pl-1 pr-2 text-right font-mono font-extrabold text-amber-300 tabular-nums">
                        {row.pts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'RESULTS' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <h3 className="font-display text-sm font-extrabold text-white">
            Hasil Pekan Ini — Liga Cadangan
          </h3>
          {latestResults.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              Belum ada laga Liga Cadangan yang dimainkan musim ini. Hasil akan
              muncul otomatis setelah pekan laga utama selesai.
            </p>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {latestResults.map((res, idx) => {
                const isUserMatch =
                  res.homeClubId === gamerClubId ||
                  res.awayClubId === gamerClubId;
                return (
                  <div
                    key={`${res.matchday}_${res.homeClubId}_${idx}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      isUserMatch
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <span className="truncate font-semibold">
                      Pekan {res.matchday}: {res.homeShortName} vs{' '}
                      {res.awayShortName}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums">
                      {res.homeGoals} - {res.awayGoals}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {subTab === 'STATS' && (
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-extrabold text-white">
                Papan Statistik Liga Cadangan
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              Top 10
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {(
              [
                { id: 'SCORERS', label: 'Top Skor' },
                { id: 'ASSISTS', label: 'Raja Assist' },
                { id: 'CLEAN_SHEETS', label: 'Kiper Clean Sheet' },
                { id: 'RATINGS', label: 'Rating Tertinggi' },
              ] as const
            ).map((cat) => {
              const active = statsCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStatsCategory(cat.id)}
                  className={`min-h-[48px] rounded-xl border px-2 text-[11px] transition-all ${
                    active
                      ? 'border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                      : 'border-slate-700 bg-slate-800 font-semibold text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {activeLeaderboard.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              Belum ada catatan statistik pemain Liga Cadangan. Mainkan minimal
              1–2 pekan liga untuk melihat daftar pemimpin statistik.
            </p>
          ) : (
            <div className="space-y-1.5">
              {activeLeaderboard.map((entry, idx) => {
                const isUserClub =
                  Boolean(gamerClubName) && entry.clubName === gamerClubName;
                const statValue =
                  statsCategory === 'SCORERS'
                    ? `${entry.goals} Gol`
                    : statsCategory === 'ASSISTS'
                      ? `${entry.assists} Assist`
                      : statsCategory === 'CLEAN_SHEETS'
                        ? `${entry.cleanSheets} CS`
                        : entry.averageRating.toFixed(2);

                return (
                  <div
                    key={`${statsCategory}-${entry.playerId}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      isUserClub
                        ? 'border-emerald-500/45 bg-emerald-950/30 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-5 shrink-0 font-mono text-[11px] font-extrabold text-slate-400 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="inline-flex min-w-[34px] shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 px-1 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                        {entry.position}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-bold text-white">
                          {entry.playerName}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {entry.clubName} · Usia {entry.age} ·{' '}
                          {entry.appearances} Laga
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div className="text-xs font-extrabold text-amber-300">
                        {statValue}
                      </div>
                      {statsCategory !== 'RATINGS' && (
                        <div className="text-[10px] text-slate-400">
                          Rtg {entry.averageRating.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
