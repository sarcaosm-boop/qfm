// ============================================================================
// DYNASTY LEDGER ENGINE (INDEXEDDB, LIVE RECORDS, ANTI-DOUBLE COUNT & LEGENDS)
// File: src/engine/dynastyLedgerEngine.ts
// ============================================================================

import type { Coach, MatchSimulationResult, Player } from './quantumEngine';
import type { ClubState, Fixture, LeagueStandingRow } from './seasonEngine';
import { offlineSaveStorage } from '../utils/androidBridge';
import {
  computeCalibratedSeasonAwards,
  saveClubHonourRecord,
  type AwardWinnerEntry,
} from './awardsAndReadinessEngine';
import type {
  AllTimeRecordEntry,
  AwardWinnerSnapshot,
  DynastyLedger,
  LockedDraftSlotSnapshot,
  PlayerCareerStats,
  RetiredLegendEntry,
  SeasonArchiveEntry,
  StandingsSeasonImpactSummary,
} from '../types/dynastyLedger';

export const DYNASTY_LEDGER_STORAGE_KEY = 'qp_dynasty_ledger_v1';
export const PLAYER_CAREER_STATS_STORAGE_KEY = 'qp_player_career_stats_v1';

export type PlayerWithCareerStats = Player & {
  careerStats?: PlayerCareerStats;
};

export function createEmptyDynastyLedger(): DynastyLedger {
  return {
    archivedSeasons: [],
    allTimeRecords: {},
    clubAllTimeRecords: {},
    retiredLegends: [],
    careerStatsAccumulatedForSeason: null,
  };
}

export function formatSeasonLabel(seasonNumber: number): string {
  const startYear = seasonNumber >= 2000 ? seasonNumber : 2025 + Math.max(1, seasonNumber);
  return `${startYear}/${startYear + 1}`;
}

function normalizeLedger(raw: unknown): DynastyLedger {
  if (!raw || typeof raw !== 'object') return createEmptyDynastyLedger();
  const parsed = raw as Partial<DynastyLedger>;
  return {
    archivedSeasons: Array.isArray(parsed.archivedSeasons)
      ? parsed.archivedSeasons
      : [],
    allTimeRecords:
      parsed.allTimeRecords && typeof parsed.allTimeRecords === 'object'
        ? parsed.allTimeRecords
        : {},
    clubAllTimeRecords:
      parsed.clubAllTimeRecords && typeof parsed.clubAllTimeRecords === 'object'
        ? parsed.clubAllTimeRecords
        : {},
    retiredLegends: Array.isArray(parsed.retiredLegends)
      ? parsed.retiredLegends
      : [],
    careerStatsAccumulatedForSeason:
      typeof parsed.careerStatsAccumulatedForSeason === 'number'
        ? parsed.careerStatsAccumulatedForSeason
        : null,
  };
}

export function loadDynastyLedger(): DynastyLedger {
  try {
    const idbData = offlineSaveStorage.loadSync<DynastyLedger | null>(
      DYNASTY_LEDGER_STORAGE_KEY,
      null
    );
    if (idbData) return normalizeLedger(idbData);
    // Fallback migrasi satu kali dari localStorage lama bila ada
    const legacy = window.localStorage.getItem(DYNASTY_LEDGER_STORAGE_KEY);
    if (legacy) {
      const migrated = normalizeLedger(JSON.parse(legacy));
      offlineSaveStorage.save(DYNASTY_LEDGER_STORAGE_KEY, migrated);
      return migrated;
    }
    return createEmptyDynastyLedger();
  } catch {
    return createEmptyDynastyLedger();
  }
}

export async function loadDynastyLedgerAsync(): Promise<DynastyLedger> {
  try {
    const idbData = await offlineSaveStorage.loadAsync<DynastyLedger | null>(
      DYNASTY_LEDGER_STORAGE_KEY,
      null
    );
    if (idbData) return normalizeLedger(idbData);
    return loadDynastyLedger();
  } catch {
    return createEmptyDynastyLedger();
  }
}

export function saveDynastyLedger(ledger: DynastyLedger): void {
  try {
    offlineSaveStorage.save(DYNASTY_LEDGER_STORAGE_KEY, ledger);
  } catch {
    // Abaikan jika penyimpanan IndexedDB sementara tidak tersedia
  }
}

export async function saveDynastyLedgerAsync(
  ledger: DynastyLedger
): Promise<boolean> {
  try {
    return await offlineSaveStorage.saveAsync(DYNASTY_LEDGER_STORAGE_KEY, ledger);
  } catch {
    return false;
  }
}

export function loadPlayerCareerStatsMap(): Record<string, PlayerCareerStats> {
  try {
    const idbData = offlineSaveStorage.loadSync<Record<string, PlayerCareerStats> | null>(
      PLAYER_CAREER_STATS_STORAGE_KEY,
      null
    );
    if (idbData && typeof idbData === 'object') return idbData;
    const legacy = window.localStorage.getItem(PLAYER_CAREER_STATS_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (parsed && typeof parsed === 'object') {
        offlineSaveStorage.save(PLAYER_CAREER_STATS_STORAGE_KEY, parsed);
        return parsed;
      }
    }
    return {};
  } catch {
    return {};
  }
}

export function savePlayerCareerStatsMap(
  map: Record<string, PlayerCareerStats>
): void {
  try {
    offlineSaveStorage.save(PLAYER_CAREER_STATS_STORAGE_KEY, map);
  } catch {
    // Abaikan jika penyimpanan IndexedDB sementara tidak tersedia
  }
}

export function toAwardSnapshot(
  entry: AwardWinnerEntry | null
): AwardWinnerSnapshot | null {
  if (!entry || !entry.playerId) return null;
  return {
    playerId: entry.playerId,
    name: entry.name,
    position: entry.position ?? '-',
    clubId: entry.clubId,
    clubName: entry.clubName,
    appearances: entry.appearances,
    statLabel: entry.statSummary,
    score: entry.score,
  };
}

export function computeAwardsSnapshotFromCalibrated(params: {
  seasonNumber: number;
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
  coaches: Record<string, Coach>;
  standings: LeagueStandingRow[];
  totalLeagueMatches?: number;
}): SeasonArchiveEntry['awards'] {
  const calibrated = computeCalibratedSeasonAwards({
    season: params.seasonNumber,
    players: params.players,
    clubs: params.clubs,
    coaches: params.coaches,
    standings: params.standings,
    totalLeagueMatches: params.totalLeagueMatches ?? 38,
  });

  return {
    mvp: toAwardSnapshot(calibrated.mvp),
    goldenBoot: toAwardSnapshot(calibrated.goldenBoot),
    playmaker: toAwardSnapshot(calibrated.playmaker),
    goldenGlove: toAwardSnapshot(calibrated.goldenGlove),
    youngPlayer: toAwardSnapshot(calibrated.youngPlayer),
    managerOfSeason: calibrated.managerOfTheSeason
      ? {
          managerName: calibrated.managerOfTheSeason.name,
          clubName: calibrated.managerOfTheSeason.clubName,
          points:
            params.standings.find(
              (r) => r.clubId === calibrated.managerOfTheSeason?.clubId
            )?.pts ?? 0,
        }
      : null,
  };
}

function maybeUpdateRecord(
  bucket: Record<string, AllTimeRecordEntry>,
  candidate: AllTimeRecordEntry
): boolean {
  if (candidate.value <= 0) return false;
  const existing = bucket[candidate.recordKey];
  if (!existing || candidate.value > existing.value) {
    bucket[candidate.recordKey] = candidate;
    return true;
  }
  return false;
}

/**
 * Live Matchday Record Hook: dipanggil setiap pekan pertandingan selesai
 * untuk langsung mencatat rekor pertandingan tunggal ke IndexedDB.
 */
export function recordLiveMatchdayRecordsToDynastyLedger(params: {
  seasonNumber: number;
  matchweek: number;
  weekResults: MatchSimulationResult[];
  clubs: Record<string, ClubState>;
  players?: Record<string, Player>;
}): { updated: boolean; ledger: DynastyLedger } {
  const { seasonNumber, matchweek, weekResults, clubs, players } = params;
  if (!weekResults || weekResults.length === 0) {
    return { updated: false, ledger: loadDynastyLedger() };
  }

  const seasonLabel = `${formatSeasonLabel(seasonNumber)} (P${matchweek})`;
  const ledger = loadDynastyLedger();
  const nextAllTime = { ...ledger.allTimeRecords };
  const nextClubRecords = { ...ledger.clubAllTimeRecords };
  let updated = false;

  const ensureClubBucket = (cid: string) => {
    if (!nextClubRecords[cid]) nextClubRecords[cid] = {};
    else nextClubRecords[cid] = { ...nextClubRecords[cid] };
    return nextClubRecords[cid];
  };

  for (const res of weekResults) {
    const home = clubs[res.homeClubId];
    const away = clubs[res.awayClubId];
    const hName = home?.shortName ?? home?.name ?? 'HOME';
    const aName = away?.shortName ?? away?.name ?? 'AWAY';
    const hg = res.homeGoals ?? 0;
    const ag = res.awayGoals ?? 0;
    const margin = Math.abs(hg - ag);
    const totalGoals = hg + ag;

    // 1. Margin kemenangan terbesar
    if (margin > 0) {
      const winner = hg > ag ? home : away;
      const loserShort = hg > ag ? aName : hName;
      const winnerGoals = Math.max(hg, ag);
      const loserGoals = Math.min(hg, ag);
      const winRec: AllTimeRecordEntry = {
        recordKey: 'BIGGEST_WIN_MARGIN',
        label: 'Margin Kemenangan Terbesar',
        value: margin,
        displayValue: `+${margin} (${winnerGoals}-${loserGoals} vs ${loserShort})`,
        holderName: winner?.name ?? (hg > ag ? hName : aName),
        clubName: winner?.name ?? (hg > ag ? hName : aName),
        seasonLabel,
      };
      if (maybeUpdateRecord(nextAllTime, winRec)) updated = true;
      if (winner) {
        if (maybeUpdateRecord(ensureClubBucket(winner.id), winRec)) updated = true;
      }
    }

    // 2. Skor pertandingan tertinggi (total gol dalam 1 laga)
    if (totalGoals > 0) {
      const scoreRec: AllTimeRecordEntry = {
        recordKey: 'HIGHEST_MATCH_SCORE',
        label: 'Skor Pertandingan Tertinggi',
        value: totalGoals,
        displayValue: `${totalGoals} Gol (${hName} ${hg}-${ag} ${aName})`,
        holderName: `${hName} vs ${aName}`,
        clubName: hg >= ag ? (home?.name ?? hName) : (away?.name ?? aName),
        seasonLabel,
      };
      if (maybeUpdateRecord(nextAllTime, scoreRec)) updated = true;
    }

    // 3. Rating pemain tertinggi dalam 1 laga (dari MOTM)
    if (typeof res.motmRating === 'number' && res.motmRating > 0 && res.motmPlayerName) {
      const motmPlayer = res.motmPlayerId && players ? players[res.motmPlayerId] : undefined;
      const motmClub = motmPlayer ? clubs[motmPlayer.currentClubId] : home;
      const ratingVal = Number(res.motmRating.toFixed(2));
      const ratingRec: AllTimeRecordEntry = {
        recordKey: 'HIGHEST_PLAYER_RATING_MATCH',
        label: 'Rating Pemain Tertinggi (1 Laga)',
        value: ratingVal,
        displayValue: `${ratingVal.toFixed(1)} (${hName} ${hg}-${ag} ${aName})`,
        holderName: res.motmPlayerName,
        clubName: motmClub?.name ?? hName,
        seasonLabel,
      };
      if (maybeUpdateRecord(nextAllTime, ratingRec)) updated = true;
      if (motmClub) {
        if (maybeUpdateRecord(ensureClubBucket(motmClub.id), ratingRec)) updated = true;
      }
    }
  }

  if (updated) {
    const nextLedger: DynastyLedger = {
      ...ledger,
      allTimeRecords: nextAllTime,
      clubAllTimeRecords: nextClubRecords,
    };
    saveDynastyLedger(nextLedger);
    return { updated: true, ledger: nextLedger };
  }

  return { updated: false, ledger };
}

export interface ClubSeasonExtremeMetrics {
  biggestWinMargin: number;
  biggestWinDisplay: string;
  longestUnbeatenStreak: number;
}

export function computeClubSeasonStreaksAndMargins(
  fixtures: Fixture[],
  clubId: string,
  clubs: Record<string, ClubState>
): ClubSeasonExtremeMetrics {
  const clubFixtures = fixtures
    .filter(
      (f) => f.played && (f.homeClubId === clubId || f.awayClubId === clubId)
    )
    .sort((a, b) => a.matchweek - b.matchweek);

  let biggestWinMargin = 0;
  let biggestWinDisplay = '';
  let currentStreak = 0;
  let longestUnbeatenStreak = 0;

  for (const f of clubFixtures) {
    const hg = f.homeGoals ?? 0;
    const ag = f.awayGoals ?? 0;
    const isHome = f.homeClubId === clubId;
    const gf = isHome ? hg : ag;
    const ga = isHome ? ag : hg;
    const margin = gf - ga;

    if (margin > biggestWinMargin) {
      biggestWinMargin = margin;
      const oppId = isHome ? f.awayClubId : f.homeClubId;
      const oppShort = clubs[oppId]?.shortName ?? 'OPP';
      biggestWinDisplay = `+${margin} (${gf}-${ga} vs ${oppShort})`;
    }

    if (gf >= ga) {
      currentStreak += 1;
      if (currentStreak > longestUnbeatenStreak) {
        longestUnbeatenStreak = currentStreak;
      }
    } else {
      currentStreak = 0;
    }
  }

  return {
    biggestWinMargin,
    biggestWinDisplay: biggestWinMargin > 0 ? biggestWinDisplay : '-',
    longestUnbeatenStreak,
  };
}

function getSafeAvgRating(p: Player): number {
  const fromTech = p.seasonTechnicalTotals?.averageRating ?? 0;
  if (fromTech > 0) return fromTech;
  const fromDirect = p.seasonAvgRating ?? 0;
  if (fromDirect > 0) return fromDirect;
  return 0;
}

export function evaluateSeasonalAllTimeRecords(
  currentRecords: Record<string, AllTimeRecordEntry>,
  players: Player[],
  clubs: Record<string, ClubState>,
  seasonLabel: string,
  standings?: LeagueStandingRow[],
  fixtures?: Fixture[]
): Record<string, AllTimeRecordEntry> {
  const next: Record<string, AllTimeRecordEntry> = { ...currentRecords };

  for (const p of players) {
    const club = clubs[p.currentClubId];
    if (!club) continue;
    const goals = p.seasonGoals ?? 0;
    const assists = p.seasonAssists ?? 0;
    const cleanSheets = p.seasonCleanSheets ?? 0;
    const apps = p.seasonApps ?? 0;
    const avgRating = getSafeAvgRating(p);

    if (goals > 0) {
      maybeUpdateRecord(next, {
        recordKey: 'MOST_GOALS_SEASON',
        label: 'Gol Terbanyak Semusim',
        value: goals,
        displayValue: `${goals} Gol`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (assists > 0) {
      maybeUpdateRecord(next, {
        recordKey: 'MOST_ASSISTS_SEASON',
        label: 'Asis Terbanyak Semusim',
        value: assists,
        displayValue: `${assists} Asis`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (p.primaryPos === 'GK' && cleanSheets > 0) {
      maybeUpdateRecord(next, {
        recordKey: 'MOST_CLEAN_SHEETS_SEASON',
        label: 'Clean Sheet Terbanyak Semusim',
        value: cleanSheets,
        displayValue: `${cleanSheets} CS`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (apps >= 15 && avgRating > 0) {
      const rounded = Number(avgRating.toFixed(2));
      maybeUpdateRecord(next, {
        recordKey: 'HIGHEST_AVG_RATING_SEASON',
        label: 'Rating Rata-rata Tertinggi',
        value: rounded,
        displayValue: `${rounded.toFixed(2)} (${apps} laga)`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
  }

  if (standings) {
    for (const row of standings) {
      const club = clubs[row.clubId];
      if (!club) continue;
      maybeUpdateRecord(next, {
        recordKey: 'MOST_POINTS_CLUB_SEASON',
        label: 'Poin Klub Terbanyak Semusim',
        value: row.pts,
        displayValue: `${row.pts} Poin`,
        holderName: club.name,
        clubName: club.name,
        seasonLabel,
      });
      maybeUpdateRecord(next, {
        recordKey: 'MOST_GOALS_CLUB_SEASON',
        label: 'Gol Klub Terbanyak Semusim',
        value: row.gf,
        displayValue: `${row.gf} Gol`,
        holderName: club.name,
        clubName: club.name,
        seasonLabel,
      });
      if (fixtures) {
        const extremes = computeClubSeasonStreaksAndMargins(fixtures, club.id, clubs);
        if (extremes.biggestWinMargin > 0) {
          maybeUpdateRecord(next, {
            recordKey: 'BIGGEST_WIN_MARGIN',
            label: 'Margin Kemenangan Terbesar',
            value: extremes.biggestWinMargin,
            displayValue: extremes.biggestWinDisplay,
            holderName: club.name,
            clubName: club.name,
            seasonLabel,
          });
        }
        if (extremes.longestUnbeatenStreak > 0) {
          maybeUpdateRecord(next, {
            recordKey: 'LONGEST_UNBEATEN_STREAK',
            label: 'Rekor Tak Terkalahkan Terpanjang',
            value: extremes.longestUnbeatenStreak,
            displayValue: `${extremes.longestUnbeatenStreak} Laga`,
            holderName: club.name,
            clubName: club.name,
            seasonLabel,
          });
        }
      }
    }
  }

  return next;
}

export function evaluateClubAllTimeRecords(
  currentClubRecords: Record<string, Record<string, AllTimeRecordEntry>>,
  players: Player[],
  clubs: Record<string, ClubState>,
  seasonLabel: string,
  standings?: LeagueStandingRow[],
  fixtures?: Fixture[]
): Record<string, Record<string, AllTimeRecordEntry>> {
  const next: Record<string, Record<string, AllTimeRecordEntry>> = {
    ...currentClubRecords,
  };
  const getBucket = (clubId: string) => {
    if (!next[clubId]) next[clubId] = {};
    else next[clubId] = { ...next[clubId] };
    return next[clubId];
  };

  for (const p of players) {
    const club = clubs[p.currentClubId];
    if (!club) continue;
    const bucket = getBucket(club.id);
    const goals = p.seasonGoals ?? 0;
    const assists = p.seasonAssists ?? 0;
    const cleanSheets = p.seasonCleanSheets ?? 0;
    const apps = p.seasonApps ?? 0;
    const avgRating = getSafeAvgRating(p);

    if (goals > 0) {
      maybeUpdateRecord(bucket, {
        recordKey: 'MOST_GOALS_SEASON',
        label: 'Gol Terbanyak Semusim',
        value: goals,
        displayValue: `${goals} Gol`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (assists > 0) {
      maybeUpdateRecord(bucket, {
        recordKey: 'MOST_ASSISTS_SEASON',
        label: 'Asis Terbanyak Semusim',
        value: assists,
        displayValue: `${assists} Asis`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (p.primaryPos === 'GK' && cleanSheets > 0) {
      maybeUpdateRecord(bucket, {
        recordKey: 'MOST_CLEAN_SHEETS_SEASON',
        label: 'Clean Sheet Terbanyak Semusim',
        value: cleanSheets,
        displayValue: `${cleanSheets} CS`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
    if (apps >= 15 && avgRating > 0) {
      const rounded = Number(avgRating.toFixed(2));
      maybeUpdateRecord(bucket, {
        recordKey: 'HIGHEST_AVG_RATING_SEASON',
        label: 'Rating Rata-rata Tertinggi',
        value: rounded,
        displayValue: `${rounded.toFixed(2)} (${apps} laga)`,
        holderName: p.name,
        clubName: club.name,
        seasonLabel,
      });
    }
  }

  if (standings) {
    for (const row of standings) {
      const club = clubs[row.clubId];
      if (!club) continue;
      const bucket = getBucket(club.id);
      maybeUpdateRecord(bucket, {
        recordKey: 'MOST_POINTS_CLUB_SEASON',
        label: 'Poin Klub Terbanyak Semusim',
        value: row.pts,
        displayValue: `${row.pts} Poin`,
        holderName: club.name,
        clubName: club.name,
        seasonLabel,
      });
      maybeUpdateRecord(bucket, {
        recordKey: 'MOST_GOALS_CLUB_SEASON',
        label: 'Gol Klub Terbanyak Semusim',
        value: row.gf,
        displayValue: `${row.gf} Gol`,
        holderName: club.name,
        clubName: club.name,
        seasonLabel,
      });
      if (fixtures) {
        const extremes = computeClubSeasonStreaksAndMargins(fixtures, club.id, clubs);
        if (extremes.biggestWinMargin > 0) {
          maybeUpdateRecord(bucket, {
            recordKey: 'BIGGEST_WIN_MARGIN',
            label: 'Margin Kemenangan Terbesar',
            value: extremes.biggestWinMargin,
            displayValue: extremes.biggestWinDisplay,
            holderName: club.name,
            clubName: club.name,
            seasonLabel,
          });
        }
        if (extremes.longestUnbeatenStreak > 0) {
          maybeUpdateRecord(bucket, {
            recordKey: 'LONGEST_UNBEATEN_STREAK',
            label: 'Rekor Tak Terkalahkan Terpanjang',
            value: extremes.longestUnbeatenStreak,
            displayValue: `${extremes.longestUnbeatenStreak} Laga`,
            holderName: club.name,
            clubName: club.name,
            seasonLabel,
          });
        }
      }
    }
  }

  return next;
}

export function buildSeasonArchiveEntry(params: {
  seasonNumber: number;
  seasonLabel?: string;
  userClubId: string;
  clubs: Record<string, ClubState>;
  standings: LeagueStandingRow[];
  computedAwards: SeasonArchiveEntry['awards'];
  divisionId?: string;
  divisionName?: string;
  userTrophiesWon?: string[];
}): SeasonArchiveEntry {
  const {
    seasonNumber,
    userClubId,
    clubs,
    standings,
    computedAwards,
    divisionId = 'DIV_1',
    divisionName = 'Quantum Premier League',
    userTrophiesWon,
  } = params;
  const seasonLabel = params.seasonLabel ?? formatSeasonLabel(seasonNumber);
  const championRow = standings[0];
  const runnerUpRow = standings[1];
  const userRowIndex = standings.findIndex((r) => r.clubId === userClubId);
  const userRow = userRowIndex >= 0 ? standings[userRowIndex] : undefined;
  const userClub = clubs[userClubId];

  const trophiesWon: string[] = [...(userTrophiesWon ?? [])];
  if (
    championRow &&
    championRow.clubId === userClubId &&
    !trophiesWon.includes('Juara Liga Quantum')
  ) {
    trophiesWon.push('Juara Liga Quantum');
  }
  const awardEntries: Array<[string, AwardWinnerSnapshot | null]> = [
    ['MVP Musim Ini', computedAwards.mvp],
    ['Golden Boot', computedAwards.goldenBoot],
    ['Playmaker Award', computedAwards.playmaker],
    ['Golden Glove', computedAwards.goldenGlove],
    ['Young Player of the Season', computedAwards.youngPlayer],
  ];
  for (const [label, snap] of awardEntries) {
    if (snap && snap.clubId === userClubId && !trophiesWon.includes(label)) {
      trophiesWon.push(label);
    }
  }
  if (
    computedAwards.managerOfSeason &&
    computedAwards.managerOfSeason.clubName === userClub?.name &&
    !trophiesWon.includes('Manager of the Season')
  ) {
    trophiesWon.push('Manager of the Season');
  }

  return {
    seasonNumber,
    seasonLabel,
    sealedAtTimestamp: Date.now(),
    divisionWinners: championRow
      ? [
          {
            divisionId,
            divisionName,
            championClubId: championRow.clubId,
            championClubName: championRow.clubName,
            championPoints: championRow.pts,
            runnerUpClubName: runnerUpRow?.clubName ?? '-',
          },
        ]
      : [],
    userClubSummary: {
      clubId: userClubId,
      clubName: userClub?.name ?? userRow?.clubName ?? '-',
      divisionName,
      finalRank: userRowIndex >= 0 ? userRowIndex + 1 : 0,
      played: userRow?.played ?? 0,
      won: userRow?.won ?? 0,
      drawn: userRow?.drawn ?? 0,
      lost: userRow?.lost ?? 0,
      goalsFor: userRow?.gf ?? 0,
      goalsAgainst: userRow?.ga ?? 0,
      points: userRow?.pts ?? 0,
      trophiesWon,
    },
    awards: computedAwards,
  };
}

export function buildRetiredLegendEntry(params: {
  player: PlayerWithCareerStats;
  club: ClubState | undefined;
  seasonNumber: number;
  trophiesWon?: number;
}): RetiredLegendEntry {
  const { player, club, seasonNumber, trophiesWon = 0 } = params;
  const savedCareerMap = loadPlayerCareerStatsMap();
  const storedCareer = player.careerStats ?? savedCareerMap[player.id];
  const careerStats: PlayerCareerStats = storedCareer
    ? {
        ...storedCareer,
        trophies: Math.max(storedCareer.trophies, trophiesWon),
      }
    : {
        apps: Math.max(player.careerApps ?? 0, player.seasonApps ?? 0),
        goals: Math.max(player.careerGoals ?? 0, player.seasonGoals ?? 0),
        assists: Math.max(player.careerAssists ?? 0, player.seasonAssists ?? 0),
        cleanSheets: Math.max(
          player.careerCleanSheets ?? 0,
          player.seasonCleanSheets ?? 0
        ),
        motm: Math.max(player.careerMotm ?? 0, player.seasonMotmCount ?? 0),
        trophies: trophiesWon,
      };

  const isWorldLegend = careerStats.trophies >= 3 || careerStats.goals >= 120;
  const isClubLegend =
    isWorldLegend || careerStats.apps >= 150 || careerStats.trophies >= 3;

  return {
    playerId: player.id,
    name: player.name,
    position: player.primaryPos,
    nationality: player.nationality ?? 'Unknown',
    retiredAge: player.age,
    retiredSeason: formatSeasonLabel(seasonNumber),
    primaryClubId: club?.id ?? player.currentClubId,
    primaryClubName: club?.name ?? 'Free Agent',
    careerStats,
    isClubLegend,
    isWorldLegend,
  };
}

/**
 * Mengarsipkan pemain pensiun yang memenuhi kriteria legenda
 * (minimal 150 penampilan karier atau 3 trofi utama) SEBELUM dihapus dari skuad.
 */
export function archiveRetiredLegendsToDynastyLedger(params: {
  retiredPlayers: Player[];
  clubs: Record<string, ClubState>;
  seasonNumber: number;
  championClubId?: string | null;
}): { addedCount: number; ledger: DynastyLedger } {
  const { retiredPlayers, clubs, seasonNumber, championClubId } = params;
  const ledger = loadDynastyLedger();
  if (!retiredPlayers || retiredPlayers.length === 0) {
    return { addedCount: 0, ledger };
  }

  const existingIds = new Set(ledger.retiredLegends.map((l) => l.playerId));
  const careerMap = loadPlayerCareerStatsMap();
  const additions: RetiredLegendEntry[] = [];

  for (const p of retiredPlayers) {
    if (existingIds.has(p.id)) continue;
    const entry = buildRetiredLegendEntry({
      player: { ...p, careerStats: careerMap[p.id] ?? p.careerStats },
      club: clubs[p.currentClubId],
      seasonNumber,
      trophiesWon: championClubId && championClubId === p.currentClubId ? 1 : 0,
    });
    if (entry.isClubLegend || entry.isWorldLegend) {
      additions.push(entry);
      existingIds.add(p.id);
    }
  }

  if (additions.length === 0) {
    return { addedCount: 0, ledger };
  }

  const nextLedger: DynastyLedger = {
    ...ledger,
    retiredLegends: [...additions, ...ledger.retiredLegends].slice(0, 300),
  };
  saveDynastyLedger(nextLedger);
  return { addedCount: additions.length, ledger: nextLedger };
}

export function calculateStandingsEndOfSeasonPrizeBonus(
  rank: number,
  totalClubs = 20
): number {
  const clampedRank = Math.max(1, Math.min(totalClubs, rank));
  // Bonus Klasemen Akhir Musim (rasio 2,8x): #1 mendapat €28.00M hingga #20 mendapat €10.00M
  const bonus = 10.0 + ((totalClubs - clampedRank) / Math.max(1, totalClubs - 1)) * 18.0;
  return Math.round(bonus * 100) / 100;
}

export function calculateStandingsPopularityDelta(rank: number): number {
  if (rank === 1) return 6;
  if (rank <= 4) return 4;
  if (rank <= 8) return 2;
  if (rank <= 12) return 0;
  if (rank <= 16) return -2;
  return -4;
}

export function buildReverseStandingsDraftOrderSnapshots(
  standings: LeagueStandingRow[]
): LockedDraftSlotSnapshot[] {
  const reverseOrdered = [...standings].reverse(); // #20 -> #1
  const slots: LockedDraftSlotSnapshot[] = [];
  reverseOrdered.forEach((row, idx) => {
    slots.push({
      pickNumber: idx + 1,
      round: 1,
      clubId: row.clubId,
      clubName: row.clubName,
      originalClubName: row.clubName,
    });
  });
  reverseOrdered.forEach((row, idx) => {
    slots.push({
      pickNumber: reverseOrdered.length + idx + 1,
      round: 2,
      clubId: row.clubId,
      clubName: row.clubName,
      originalClubName: row.clubName,
    });
  });
  return slots;
}

/**
 * Mensegel musim secara idempoten ke dalam DynastyLedger (IndexedDB):
 * 1) Idempotency Guard (cek archivedSeasons untuk seasonNumber)
 * 2) Eksekusi 3 Dampak Murni Klasemen (Bonus Finansial, Popularitas Klub, & Urutan Draft Reverse-Standings)
 * 3) Akumulasi careerStats musiman ke player.careerStats SEBELUM reset
 * 4) Evaluasi pemecahan rekor all-time liga & klub + simpan SeasonArchiveEntry ke IndexedDB
 */
export function autoSealSeasonIntoDynastyLedger(params: {
  seasonNumber: number;
  seasonLabel?: string;
  userClubId: string;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  standings: LeagueStandingRow[];
  fixtures: Fixture[];
  computedAwards: SeasonArchiveEntry['awards'];
  ledger?: DynastyLedger;
  retiredPlayers?: Player[];
  divisionId?: string;
  divisionName?: string;
  userTrophiesWon?: string[];
}): {
  ledger: DynastyLedger;
  careerStatsByPlayerId: Record<string, PlayerCareerStats>;
  updatedClubs: Record<string, ClubState>;
  updatedPlayers: Record<string, Player>;
  standingsImpacts: StandingsSeasonImpactSummary[];
  lockedDraftOrder: LockedDraftSlotSnapshot[];
  didSeal: boolean;
} {
  const {
    seasonNumber,
    userClubId,
    clubs,
    players,
    standings,
    fixtures,
    computedAwards,
    retiredPlayers = [],
    divisionId,
    divisionName,
    userTrophiesWon,
  } = params;
  const seasonLabel = params.seasonLabel ?? formatSeasonLabel(seasonNumber);
  const ledger = params.ledger ?? loadDynastyLedger();
  const careerMap = loadPlayerCareerStatsMap();

  // 1. Idempotency Guard
  const alreadySealed = ledger.archivedSeasons.some(
    (s) => s.seasonNumber === seasonNumber
  );
  if (alreadySealed) {
    return {
      ledger,
      careerStatsByPlayerId: careerMap,
      updatedClubs: clubs,
      updatedPlayers: players,
      standingsImpacts:
        ledger.archivedSeasons.find((s) => s.seasonNumber === seasonNumber)
          ?.standingsImpacts ?? [],
      lockedDraftOrder: ledger.lockedNextSeasonDraftOrder ?? [],
      didSeal: false,
    };
  }

  // 2. 3 Dampak Murni Klasemen: Bonus Finansial, Popularitas Klub, & Urutan Draft Reverse-Standings
  const totalClubs = Math.max(1, standings.length);
  const lockedDraftOrder = buildReverseStandingsDraftOrderSnapshots(standings);
  const round1PickByClub = new Map<string, number>();
  const round2PickByClub = new Map<string, number>();
  for (const slot of lockedDraftOrder) {
    if (slot.round === 1) round1PickByClub.set(slot.clubId, slot.pickNumber);
    else round2PickByClub.set(slot.clubId, slot.pickNumber);
  }

  const updatedClubs: Record<string, ClubState> = { ...clubs };
  const standingsImpacts: StandingsSeasonImpactSummary[] = [];

  standings.forEach((row, idx) => {
    const rank = idx + 1;
    const club = clubs[row.clubId];
    if (!club) return;

    const prizeBonusMillions = calculateStandingsEndOfSeasonPrizeBonus(
      rank,
      totalClubs
    );
    const popularityDelta = calculateStandingsPopularityDelta(rank);
    const baseFanaticism = club.supporterFanaticism ?? 70;
    const nextFanaticism = Math.max(
      30,
      Math.min(100, baseFanaticism + popularityDelta)
    );
    const baseMood = club.atmosphere?.supporterMood ?? 72;
    const nextMood = Math.max(25, Math.min(100, baseMood + popularityDelta));

    const prevFinances = club.finances;
    const nextFinances = prevFinances
      ? {
          ...prevFinances,
          treasuryCash:
            Math.round((prevFinances.treasuryCash + prizeBonusMillions) * 100) /
            100,
          seasonPrizeAndTaxShare:
            Math.round(
              ((prevFinances.seasonPrizeAndTaxShare ?? 0) + prizeBonusMillions) *
                100
            ) / 100,
          ledgerHistory: [
            ...(prevFinances.ledgerHistory ?? []),
            {
              week: 38,
              label: `Hadiah Peringkat #${rank} Musim ${seasonNumber}`,
              amount: prizeBonusMillions,
            },
          ].slice(-30),
        }
      : undefined;

    updatedClubs[row.clubId] = {
      ...club,
      supporterFanaticism: nextFanaticism,
      atmosphere: club.atmosphere
        ? { ...club.atmosphere, supporterMood: nextMood }
        : club.atmosphere,
      finances: nextFinances,
    };

    standingsImpacts.push({
      clubId: row.clubId,
      clubName: row.clubName,
      finalRank: rank,
      prizeBonusMillions,
      popularityDelta,
      nextPopularity: nextFanaticism,
      round1DraftPick: round1PickByClub.get(row.clubId) ?? rank,
      round2DraftPick: round2PickByClub.get(row.clubId) ?? totalClubs + rank,
    });
  });

  // 3. Akumulasi statistik musiman ke player.careerStats SEBELUM reset
  const shouldAccumulateCareer =
    ledger.careerStatsAccumulatedForSeason !== seasonNumber;
  const championClubId = standings[0]?.clubId ?? null;
  const playerList = Object.values(players);
  const nextCareerMap: Record<string, PlayerCareerStats> = { ...careerMap };
  const updatedPlayers: Record<string, Player> = { ...players };

  if (shouldAccumulateCareer) {
    for (const p of playerList) {
      const prevCareer: PlayerCareerStats =
        p.careerStats ??
        nextCareerMap[p.id] ?? {
          apps: 0,
          goals: 0,
          assists: 0,
          cleanSheets: 0,
          motm: 0,
          trophies: 0,
        };
      const wonTitleThisSeason =
        championClubId !== null && p.currentClubId === championClubId ? 1 : 0;
      const accumulated: PlayerCareerStats = {
        apps: prevCareer.apps + (p.seasonApps ?? 0),
        goals: prevCareer.goals + (p.seasonGoals ?? 0),
        assists: prevCareer.assists + (p.seasonAssists ?? 0),
        cleanSheets: prevCareer.cleanSheets + (p.seasonCleanSheets ?? 0),
        motm: prevCareer.motm + (p.seasonMotmCount ?? 0),
        trophies: prevCareer.trophies + wonTitleThisSeason,
      };
      nextCareerMap[p.id] = accumulated;
      updatedPlayers[p.id] = {
        ...p,
        careerStats: accumulated,
      };
    }
    savePlayerCareerStatsMap(nextCareerMap);
  }

  // 4. Evaluasi rekor all-time liga & klub
  const nextAllTimeRecords = evaluateSeasonalAllTimeRecords(
    ledger.allTimeRecords,
    Object.values(updatedPlayers),
    updatedClubs,
    seasonLabel,
    standings,
    fixtures
  );

  const nextClubRecords = evaluateClubAllTimeRecords(
    ledger.clubAllTimeRecords,
    Object.values(updatedPlayers),
    updatedClubs,
    seasonLabel,
    standings,
    fixtures
  );

  // 5. Susun arsip musim lengkap
  const userImpact = standingsImpacts.find((i) => i.clubId === userClubId);
  const seasonEntry = buildSeasonArchiveEntry({
    seasonNumber,
    seasonLabel,
    userClubId,
    clubs: updatedClubs,
    standings,
    computedAwards,
    divisionId,
    divisionName,
    userTrophiesWon,
  });
  seasonEntry.standingsImpacts = standingsImpacts;
  if (userImpact) {
    seasonEntry.userClubSummary.prizeBonusMillions = userImpact.prizeBonusMillions;
    seasonEntry.userClubSummary.popularityDelta = userImpact.popularityDelta;
    seasonEntry.userClubSummary.round1DraftPick = userImpact.round1DraftPick;
  }

  // Catat trofi klub juara klasemen ke ClubHonours (IndexedDB)
  const recordedAtIso = new Date().toISOString();
  const championRow = standings[0];
  if (championRow) {
    saveClubHonourRecord({
      id: `s${seasonNumber}_title_${championRow.clubId}`,
      clubId: championRow.clubId,
      clubName: championRow.clubName,
      season: seasonNumber,
      category: 'TITLE',
      label: 'Juara Liga Quantum',
      detail: `${championRow.pts} Poin · ${championRow.won}M ${championRow.drawn}S ${championRow.lost}K · SG ${championRow.gd >= 0 ? '+' : ''}${championRow.gd}`,
      recordedAtIso,
    });
  }

  const existingLegendIds = new Set(ledger.retiredLegends.map((l) => l.playerId));
  const nextLegends: RetiredLegendEntry[] = [...ledger.retiredLegends];
  for (const rp of retiredPlayers) {
    if (existingLegendIds.has(rp.id)) continue;
    const entry = buildRetiredLegendEntry({
      player: { ...rp, careerStats: nextCareerMap[rp.id] },
      club: updatedClubs[rp.currentClubId],
      seasonNumber,
      trophiesWon: championClubId === rp.currentClubId ? 1 : 0,
    });
    if (entry.isClubLegend || entry.isWorldLegend) {
      nextLegends.unshift(entry);
      existingLegendIds.add(rp.id);
    }
  }

  const nextLedger: DynastyLedger = {
    ...ledger,
    archivedSeasons: [seasonEntry, ...ledger.archivedSeasons].sort(
      (a, b) => b.seasonNumber - a.seasonNumber
    ),
    allTimeRecords: nextAllTimeRecords,
    clubAllTimeRecords: nextClubRecords,
    retiredLegends: nextLegends.slice(0, 300),
    careerStatsAccumulatedForSeason: seasonNumber,
    lockedNextSeasonDraftOrder: lockedDraftOrder,
    lockedDraftOrderForSeason: seasonNumber + 1,
  };

  saveDynastyLedger(nextLedger);
  return {
    ledger: nextLedger,
    careerStatsByPlayerId: nextCareerMap,
    updatedClubs,
    updatedPlayers,
    standingsImpacts,
    lockedDraftOrder,
    didSeal: true,
  };
}

export async function autoSealSeasonIntoDynastyLedgerAsync(
  params: Parameters<typeof autoSealSeasonIntoDynastyLedger>[0]
): Promise<ReturnType<typeof autoSealSeasonIntoDynastyLedger>> {
  const result = autoSealSeasonIntoDynastyLedger(params);
  if (result.didSeal) {
    await saveDynastyLedgerAsync(result.ledger);
  }
  return result;
}
