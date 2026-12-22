// src/components/StadiumSupporterTab.tsx

import React, { useMemo } from 'react';
import {
  Flame,
  Heart,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import {
  computeMatchSupporterImpact,
  getClubSupporterProfile,
} from '../engine/quantumEngine';
import { ClubState, Fixture } from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import {
  aggregateClubLogicalTraitEffects,
  collectClubActiveCatalogTraitIds,
  deriveSupporterTraitsForClub,
  inferMasterTraitPolarity,
} from '../data/masterTraits100Catalog';
import { getTraitPolarityClasses } from './TraitBadgeList';

interface StadiumSupporterTabProps {
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  fixtures: Fixture[];
  currentWeek: number;
}

const TIER_BADGE_STYLE: Record<string, string> = {
  'Kawah Neraka Eropa': 'border-rose-500/45 bg-rose-500/15 text-rose-300',
  'Benteng Fanatik': 'border-orange-500/45 bg-orange-500/15 text-orange-300',
  'Atmosfer Panas': 'border-amber-500/45 bg-amber-500/15 text-amber-300',
  'Taktis & Modern': 'border-sky-500/45 bg-sky-500/15 text-sky-300',
};

export const StadiumSupporterTab: React.FC<StadiumSupporterTabProps> = ({
  gamerClub,
  clubs,
  fixtures,
  currentWeek,
}) => {
  const gamerProfile = useMemo(
    () => getClubSupporterProfile(gamerClub.id, gamerClub.name),
    [gamerClub.id, gamerClub.name]
  );

  const nextFixture = useMemo(() => {
    const upcoming = fixtures
      .filter(
        (f) =>
          !f.played &&
          f.matchweek >= currentWeek &&
          (f.homeClubId === gamerClub.id || f.awayClubId === gamerClub.id)
      )
      .sort((a, b) => a.matchweek - b.matchweek);
    return upcoming[0] ?? null;
  }, [fixtures, currentWeek, gamerClub.id]);

  // Baseline impact when playing at home (standard 2 recent wins)
  const baselineHomeImpact = useMemo(() => {
    const recentWins = (gamerClub.recentForm ?? []).filter(
      (f) => f.result === 'W'
    ).length;
    return computeMatchSupporterImpact({
      homeClubId: gamerClub.id,
      homeClubName: gamerClub.name,
      awayClubId: 'average_european_club',
      awayClubName: 'Klub Eropa',
      homeRecentWins: Math.max(0, recentWins),
    });
  }, [gamerClub.id, gamerClub.name, gamerClub.recentForm]);

  const nextMatchImpact = useMemo(() => {
    if (!nextFixture) return null;
    const homeClub = clubs[nextFixture.homeClubId];
    const awayClub = clubs[nextFixture.awayClubId];
    if (!homeClub || !awayClub) return null;
    const homeRecentWins = (homeClub.recentForm ?? []).filter(
      (f) => f.result === 'W'
    ).length;
    return {
      fixture: nextFixture,
      homeClub,
      awayClub,
      isGamerHome: homeClub.id === gamerClub.id,
      impact: computeMatchSupporterImpact({
        homeClubId: homeClub.id,
        homeClubName: homeClub.name,
        awayClubId: awayClub.id,
        awayClubName: awayClub.name,
        homeRecentWins,
      }),
    };
  }, [nextFixture, clubs, gamerClub.id]);

  const europeRanking = useMemo(() => {
    return Object.values(clubs)
      .map((club) => ({
        club,
        profile: getClubSupporterProfile(club.id, club.name),
      }))
      .sort((a, b) => {
        if (b.profile.fanaticismIndex !== a.profile.fanaticismIndex) {
          return b.profile.fanaticismIndex - a.profile.fanaticismIndex;
        }
        return a.club.name.localeCompare(b.club.name);
      });
  }, [clubs]);

  const gamerFanRank =
    europeRanking.findIndex((r) => r.club.id === gamerClub.id) + 1;

  const supporterTraits = useMemo(
    () =>
      deriveSupporterTraitsForClub({
        id: gamerClub.id,
        name: gamerClub.name,
        supporterFanaticism: gamerProfile.fanaticismIndex,
        marketTier: gamerClub.marketTier,
      }),
    [gamerClub.id, gamerClub.name, gamerClub.marketTier, gamerProfile.fanaticismIndex]
  );

  const aggregatedClubEffects = useMemo(() => {
    const activeTraitIds = collectClubActiveCatalogTraitIds({
      clubId: gamerClub.id,
      clubName: gamerClub.name,
      supporterFanaticism: gamerProfile.fanaticismIndex,
      marketTier: gamerClub.marketTier,
      presidentTraitIds: (gamerClub.presidentTraits ?? []).map((t) => t.id),
    });
    return aggregateClubLogicalTraitEffects({
      club: {
        id: gamerClub.id,
        name: gamerClub.name,
      },
      startingEleven: [],
      activeTraitIds,
    });
  }, [gamerClub, gamerProfile.fanaticismIndex]);

  return (
    <div className="space-y-5 pb-20 sm:pb-0">
      {/* Gamer Club Stadium Hero Card */}
      <div className="rounded-2xl border border-orange-500/35 bg-gradient-to-br from-orange-950/35 via-slate-900/95 to-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3.5 min-w-0">
            <ClubBadge
              clubId={gamerClub.id}
              shortName={gamerClub.shortName}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-orange-300">
                  <Flame className="h-3 w-3 text-orange-400" />
                  Kandang Resmi · #{gamerFanRank} di Liga
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    TIER_BADGE_STYLE[gamerProfile.tierLabel] ??
                    'border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  {gamerProfile.tierLabel}
                </span>
              </div>
              <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                {gamerProfile.stadiumName}
              </h2>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-200">
                <Users className="h-3.5 w-3.5 text-orange-400" />
                <span>Basis Ultras: {gamerProfile.ultrasGroup}</span>
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-orange-500/40 bg-slate-950/90 px-4 py-3 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Indeks Fanatisme
            </div>
            <div className="font-mono text-3xl font-extrabold text-orange-300 tabular-nums">
              {gamerProfile.fanaticismIndex}
              <span className="text-sm font-bold text-slate-500"> / 100</span>
            </div>
          </div>
        </div>

        <p className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-4 py-3 text-xs leading-relaxed text-slate-200">
          {gamerProfile.atmosphereNote}
        </p>

        {/* Home Impact Metric Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              <span>Bonus OVR Kandang</span>
            </div>
            <div className="font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
              +{baselineHomeImpact.homeCrowdOvrBoost.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500">
              Keunggulan ×{baselineHomeImpact.homeAdvantageMultiplier.toFixed(3)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
              <span>Intimidasi Tamu</span>
            </div>
            <div className="font-mono text-xl font-extrabold text-rose-300 tabular-nums">
              {baselineHomeImpact.visitorIntimidationOvrPenalty > 0
                ? `-${baselineHomeImpact.visitorIntimidationOvrPenalty.toFixed(2)}`
                : '0.00'}
            </div>
            <div className="text-[10px] text-slate-500">
              Aktif saat atmosfer ≥ 85
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Heart className="h-3.5 w-3.5 text-sky-400" />
              <span>Moral Menang Kandang</span>
            </div>
            <div className="font-mono text-xl font-extrabold text-sky-300 tabular-nums">
              +{baselineHomeImpact.homeWinMoraleBonus.toFixed(1)}
            </div>
            <div className="text-[10px] text-slate-500">
              Euforia ekstra di depan tribun
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <TrendingDown className="h-3.5 w-3.5 text-amber-400" />
              <span>Moral Kalah Kandang</span>
            </div>
            <div className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
              -{baselineHomeImpact.homeLossMoralePenalty.toFixed(1)}
            </div>
            <div className="text-[10px] text-slate-500">
              Tekanan suporter saat terpeleset
            </div>
          </div>
        </div>

        {/* Trait Suporter Klub (SPT_01 - SPT_15) & Efek Logis */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-orange-300">
              Karakter &amp; Trait Tribun Suporter
            </h3>
            <span className="font-mono text-[10px] text-slate-400">
              Bonus Kandang:{' '}
              <strong className="text-emerald-300">
                +{(aggregatedClubEffects.homeCrowdAdvantageBonus * 100).toFixed(1)}%
              </strong>{' '}
              · Komersial:{' '}
              <strong className="text-amber-300">
                {aggregatedClubEffects.commercialIncomeWeekly >= 0 ? '+' : ''}
                €{aggregatedClubEffects.commercialIncomeWeekly.toFixed(2)}M/pekan
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {supporterTraits.map((trait) => {
              const polarity = inferMasterTraitPolarity(trait);
              return (
                <div
                  key={trait.id}
                  className="rounded-xl border border-slate-800/90 bg-slate-900/90 p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${getTraitPolarityClasses(
                        polarity
                      )}`}
                    >
                      {trait.name}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {trait.subCategory}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {trait.description}
                  </p>
                  <p className="text-[10px] leading-snug text-sky-300">
                    Dampak: {trait.logicalConsequence}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Next Matchday Atmosphere Card */}
      {nextMatchImpact && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-100">
                Simulasi Atmosfer Laga Berikutnya (Pekan{' '}
                {nextMatchImpact.fixture.matchweek})
              </h3>
              <p className="text-xs text-slate-400">
                {nextMatchImpact.homeClub.name} vs{' '}
                {nextMatchImpact.awayClub.name} ·{' '}
                <strong
                  className={
                    nextMatchImpact.isGamerHome
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }
                >
                  {nextMatchImpact.isGamerHome
                    ? 'Anda Bermain di Kandang'
                    : 'Anda Bermain Tandang'}
                </strong>
              </p>
            </div>
            <span className="rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-1 font-mono text-xs font-extrabold text-orange-300 tabular-nums">
              Atmosfer {nextMatchImpact.impact.effectiveMatchdayAtmosphere}/100
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs space-y-1">
              <div className="text-[11px] text-slate-400">Stadion Pertandingan</div>
              <div className="font-bold text-slate-100">
                {nextMatchImpact.impact.homeProfile.stadiumName}
              </div>
              <div className="text-[11px] text-orange-300">
                {nextMatchImpact.impact.homeProfile.ultrasGroup}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs space-y-1">
              <div className="text-[11px] text-slate-400">Dampak Tuan Rumah</div>
              <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                +{nextMatchImpact.impact.homeCrowdOvrBoost.toFixed(2)} OVR Kandang
              </div>
              <div className="text-[11px] text-slate-400">
                Menang +{nextMatchImpact.impact.homeWinMoraleBonus.toFixed(1)} ·
                Kalah -{nextMatchImpact.impact.homeLossMoralePenalty.toFixed(1)} Moral
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs space-y-1">
              <div className="text-[11px] text-slate-400">Tekanan Tim Tamu</div>
              <div className="font-mono text-sm font-bold text-rose-300 tabular-nums">
                {nextMatchImpact.impact.visitorIntimidationOvrPenalty > 0
                  ? `-${nextMatchImpact.impact.visitorIntimidationOvrPenalty.toFixed(2)} OVR Tamu`
                  : 'Tanpa Penalti Intimidasi'}
              </div>
              <div className="text-[11px] text-slate-400">
                {nextMatchImpact.impact.homeProfile.fanaticismIndex >= 90 &&
                nextMatchImpact.impact.awayProfile.fanaticismIndex >= 90
                  ? 'Bonus rivalitas panas (+2 atmosfer)!'
                  : 'Dipengaruhi tren 5 laga kandang terakhir'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ranking of All 20 European Clubs Fanaticism */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-100">
              <Trophy className="h-4 w-4 text-orange-400" />
              <span>Peringkat Fanatisme 20 Klub Eropa</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Database stadion dan kelompok ultras dunia nyata yang memengaruhi atmosfer tiap pertandingan liga
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400">
                <th className="w-12 px-3 py-2.5 text-center">#</th>
                <th className="px-2 py-2.5">Klub</th>
                <th className="px-2 py-2.5">Stadion</th>
                <th className="px-2 py-2.5">Kelompok Ultras</th>
                <th className="px-2 py-2.5 text-center">Tingkat</th>
                <th className="w-40 px-3 py-2.5 text-right">Fanatisme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {europeRanking.map(({ club, profile }, idx) => {
                const isGamer = club.id === gamerClub.id;
                const barCls =
                  profile.fanaticismIndex >= 94
                    ? 'bg-rose-500'
                    : profile.fanaticismIndex >= 88
                      ? 'bg-orange-400'
                      : profile.fanaticismIndex >= 82
                        ? 'bg-amber-400'
                        : 'bg-sky-400';

                return (
                  <tr
                    key={club.id}
                    className={
                      isGamer
                        ? 'bg-orange-500/15'
                        : 'hover:bg-slate-800/45 transition-colors'
                    }
                  >
                    <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2 min-w-[155px]">
                        <ClubBadge
                          clubId={club.id}
                          shortName={club.shortName}
                          size="sm"
                        />
                        <span
                          className={`truncate font-semibold ${
                            isGamer ? 'text-orange-200 font-bold' : 'text-slate-100'
                          }`}
                        >
                          {club.name}
                        </span>
                        {isGamer && (
                          <span className="shrink-0 rounded bg-orange-400 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-slate-950">
                            ANDA
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-slate-200 font-medium">
                      {profile.stadiumName}
                    </td>
                    <td className="px-2 py-2.5 text-slate-400">
                      {profile.ultrasGroup}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          TIER_BADGE_STYLE[profile.tierLabel] ??
                          'border-slate-700 bg-slate-800 text-slate-300'
                        }`}
                      >
                        {profile.tierLabel}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${barCls}`}
                            style={{ width: `${profile.fanaticismIndex}%` }}
                          />
                        </div>
                        <span className="w-10 text-right font-mono font-extrabold text-orange-300 tabular-nums">
                          {profile.fanaticismIndex}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
