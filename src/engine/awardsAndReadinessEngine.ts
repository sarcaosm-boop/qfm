// ============================================================================
// CALIBRATED AWARDS, ELIGIBILITY GATES, CLUB HONOURS & PRE-MATCH READINESS
// File: src/engine/awardsAndReadinessEngine.ts
// ============================================================================

import type { Coach, Player } from './quantumEngine';
import type { ClubState, LeagueStandingRow } from './seasonEngine';
import { offlineSaveStorage } from '../utils/androidBridge';

export interface AwardWinnerEntry {
  playerId?: string;
  clubId: string;
  clubName: string;
  name: string;
  position?: string;
  age?: number;
  appearances: number;
  score: number;
  statSummary: string;
  eligible: boolean;
  eligibilityLabel: string;
}

export interface CalibratedSeasonAwardsReport {
  season: number;
  totalLeagueMatches: number;
  regularMinApps: number; // >= 60%
  youngMinApps: number; // >= 50%
  mvp: AwardWinnerEntry | null;
  goldenBoot: AwardWinnerEntry | null;
  playmaker: AwardWinnerEntry | null;
  goldenGlove: AwardWinnerEntry | null;
  youngPlayer: AwardWinnerEntry | null;
  managerOfTheSeason: AwardWinnerEntry | null;
}

export interface ClubHonourRecord {
  id: string;
  clubId: string;
  clubName: string;
  season: number;
  category: 'TITLE' | 'PROMOTION' | 'INDIVIDUAL_AWARD' | 'SEASON_RECORD';
  label: string;
  detail: string;
  recordedAtIso: string;
}

const CLUB_HONOURS_STORAGE_KEY = 'qp_club_honours_v1';

function getPlayerAvgRating(p: Player): number {
  const fromTech = p.seasonTechnicalTotals?.averageRating ?? 0;
  if (fromTech > 0) return fromTech;
  const fromDirect = p.seasonAvgRating ?? 0;
  if (fromDirect > 0) return fromDirect;
  return 6.4;
}

function getMotmEstimate(p: Player): number {
  if (typeof p.seasonMotmCount === 'number') return p.seasonMotmCount;
  const rating = getPlayerAvgRating(p);
  const apps = p.seasonApps ?? 0;
  if (apps === 0 || rating < 7.0) return 0;
  return Math.max(0, Math.round((rating - 6.9) * apps * 0.45));
}

function getClubRankMap(standings: LeagueStandingRow[]): Map<string, number> {
  const map = new Map<string, number>();
  standings.forEach((row, idx) => map.set(row.clubId, idx + 1));
  return map;
}

export function computeCalibratedSeasonAwards(params: {
  season: number;
  players: Record<string, Player>;
  clubs: Record<string, ClubState>;
  coaches: Record<string, Coach>;
  standings: LeagueStandingRow[];
  totalLeagueMatches?: number;
}): CalibratedSeasonAwardsReport {
  const { season, players, clubs, coaches, standings } = params;
  const maxPlayed =
    standings.length > 0 ? Math.max(...standings.map((r) => r.played)) : 0;
  const totalLeagueMatches = Math.max(1, params.totalLeagueMatches ?? Math.max(maxPlayed, 1));
  const regularMinApps = Math.max(1, Math.ceil(totalLeagueMatches * 0.6));
  const youngMinApps = Math.max(1, Math.ceil(totalLeagueMatches * 0.5));

  const rankMap = getClubRankMap(standings);
  const allPlayers = Object.values(players).filter((p) => Boolean(clubs[p.currentClubId]));

  const regularEligible = allPlayers.filter(
    (p) => (p.seasonApps ?? 0) >= regularMinApps
  );
  const youngEligible = allPlayers.filter(
    (p) => (p.seasonApps ?? 0) >= youngMinApps && p.age <= 21
  );

  // 1. MVP: AvgRating + Gol + Asis + MOTM + Bonus Peringkat Klasemen Klub
  const mvpPool = regularEligible.length > 0 ? regularEligible : allPlayers.filter((p) => (p.seasonApps ?? 0) > 0);
  const sortedMvp = [...mvpPool].sort((a, b) => {
    const rankA = rankMap.get(a.currentClubId) ?? 20;
    const rankB = rankMap.get(b.currentClubId) ?? 20;
    const scoreA =
      getPlayerAvgRating(a) * 14 +
      (a.seasonGoals ?? 0) * 1.35 +
      (a.seasonAssists ?? 0) * 1.0 +
      getMotmEstimate(a) * 1.8 +
      ((21 - rankA) / 20) * 18;
    const scoreB =
      getPlayerAvgRating(b) * 14 +
      (b.seasonGoals ?? 0) * 1.35 +
      (b.seasonAssists ?? 0) * 1.0 +
      getMotmEstimate(b) * 1.8 +
      ((21 - rankB) / 20) * 18;
    return (
      scoreB - scoreA ||
      getPlayerAvgRating(b) - getPlayerAvgRating(a) ||
      (b.seasonGoals ?? 0) + (b.seasonAssists ?? 0) - ((a.seasonGoals ?? 0) + (a.seasonAssists ?? 0)) ||
      a.id.localeCompare(b.id)
    );
  });
  const mvpP = sortedMvp[0];
  const mvp: AwardWinnerEntry | null = mvpP
    ? (() => {
        const rank = rankMap.get(mvpP.currentClubId) ?? 20;
        const motm = getMotmEstimate(mvpP);
        const rtg = getPlayerAvgRating(mvpP);
        const score = Number(
          (
            rtg * 14 +
            (mvpP.seasonGoals ?? 0) * 1.35 +
            (mvpP.seasonAssists ?? 0) * 1.0 +
            motm * 1.8 +
            ((21 - rank) / 20) * 18
          ).toFixed(1)
        );
        return {
          playerId: mvpP.id,
          clubId: mvpP.currentClubId,
          clubName: clubs[mvpP.currentClubId]?.name ?? '-',
          name: mvpP.name,
          position: mvpP.primaryPos,
          age: mvpP.age,
          appearances: mvpP.seasonApps ?? 0,
          score,
          statSummary: `Rtg ${rtg.toFixed(2)} · ${mvpP.seasonGoals ?? 0}G ${mvpP.seasonAssists ?? 0}A · ${motm} MOTM`,
          eligible: (mvpP.seasonApps ?? 0) >= regularMinApps,
          eligibilityLabel: `Min ${regularMinApps} laga (≥60%)`,
        };
      })()
    : null;

  // 2. Golden Boot (tie-breaker: lebih sedikit laga -> asis -> rating -> id)
  const bootPool = regularEligible.length > 0 ? regularEligible : mvpPool;
  const sortedBoot = [...bootPool].sort(
    (a, b) =>
      (b.seasonGoals ?? 0) - (a.seasonGoals ?? 0) ||
      (a.seasonApps ?? 99) - (b.seasonApps ?? 99) ||
      (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0) ||
      getPlayerAvgRating(b) - getPlayerAvgRating(a) ||
      a.id.localeCompare(b.id)
  );
  const bootP = sortedBoot[0];
  const goldenBoot: AwardWinnerEntry | null = bootP
    ? {
        playerId: bootP.id,
        clubId: bootP.currentClubId,
        clubName: clubs[bootP.currentClubId]?.name ?? '-',
        name: bootP.name,
        position: bootP.primaryPos,
        age: bootP.age,
        appearances: bootP.seasonApps ?? 0,
        score: bootP.seasonGoals ?? 0,
        statSummary: `${bootP.seasonGoals ?? 0} Gol · ${bootP.seasonApps ?? 0} Laga · ${bootP.seasonAssists ?? 0} Asis`,
        eligible: (bootP.seasonApps ?? 0) >= regularMinApps,
        eligibilityLabel: `Min ${regularMinApps} laga (≥60%)`,
      }
    : null;

  // 3. Playmaker Award (tie-breaker: operan sukses -> lebih sedikit laga -> rating -> id)
  const sortedPlaymaker = [...bootPool].sort(
    (a, b) =>
      (b.seasonAssists ?? 0) - (a.seasonAssists ?? 0) ||
      (b.seasonPassesCompleted ?? 0) - (a.seasonPassesCompleted ?? 0) ||
      (a.seasonApps ?? 99) - (b.seasonApps ?? 99) ||
      getPlayerAvgRating(b) - getPlayerAvgRating(a) ||
      a.id.localeCompare(b.id)
  );
  const playP = sortedPlaymaker[0];
  const playmaker: AwardWinnerEntry | null = playP
    ? {
        playerId: playP.id,
        clubId: playP.currentClubId,
        clubName: clubs[playP.currentClubId]?.name ?? '-',
        name: playP.name,
        position: playP.primaryPos,
        age: playP.age,
        appearances: playP.seasonApps ?? 0,
        score: playP.seasonAssists ?? 0,
        statSummary: `${playP.seasonAssists ?? 0} Asis · ${playP.seasonPassesCompleted ?? 0} Operan Sukses`,
        eligible: (playP.seasonApps ?? 0) >= regularMinApps,
        eligibilityLabel: `Min ${regularMinApps} laga (≥60%)`,
      }
    : null;

  // 4. Golden Glove (GK only, >= 60% matches)
  const gkEligible = regularEligible.filter((p) => p.primaryPos === 'GK');
  const gkPool =
    gkEligible.length > 0
      ? gkEligible
      : allPlayers.filter((p) => p.primaryPos === 'GK' && (p.seasonApps ?? 0) > 0);
  const sortedGk = [...gkPool].sort(
    (a, b) =>
      (b.seasonCleanSheets ?? 0) - (a.seasonCleanSheets ?? 0) ||
      (b.seasonSaves ?? 0) - (a.seasonSaves ?? 0) ||
      getPlayerAvgRating(b) - getPlayerAvgRating(a) ||
      a.id.localeCompare(b.id)
  );
  const gkP = sortedGk[0];
  const goldenGlove: AwardWinnerEntry | null = gkP
    ? {
        playerId: gkP.id,
        clubId: gkP.currentClubId,
        clubName: clubs[gkP.currentClubId]?.name ?? '-',
        name: gkP.name,
        position: 'GK',
        age: gkP.age,
        appearances: gkP.seasonApps ?? 0,
        score: gkP.seasonCleanSheets ?? 0,
        statSummary: `${gkP.seasonCleanSheets ?? 0} Clean Sheets · ${gkP.seasonSaves ?? 0} Penyelamatan`,
        eligible: (gkP.seasonApps ?? 0) >= regularMinApps,
        eligibilityLabel: `GK · Min ${regularMinApps} laga (≥60%)`,
      }
    : null;

  // 5. Young Player / Rookie (>= 50% matches & age <= 21)
  const sortedYoung = [...youngEligible].sort((a, b) => {
    const rankA = rankMap.get(a.currentClubId) ?? 20;
    const rankB = rankMap.get(b.currentClubId) ?? 20;
    const scoreA =
      getPlayerAvgRating(a) * 12 +
      (a.seasonGoals ?? 0) * 1.2 +
      (a.seasonAssists ?? 0) * 0.9 +
      ((21 - rankA) / 20) * 10;
    const scoreB =
      getPlayerAvgRating(b) * 12 +
      (b.seasonGoals ?? 0) * 1.2 +
      (b.seasonAssists ?? 0) * 0.9 +
      ((21 - rankB) / 20) * 10;
    return (
      scoreB - scoreA ||
      getPlayerAvgRating(b) - getPlayerAvgRating(a) ||
      a.id.localeCompare(b.id)
    );
  });
  const youngP = sortedYoung[0];
  const youngPlayer: AwardWinnerEntry | null = youngP
    ? {
        playerId: youngP.id,
        clubId: youngP.currentClubId,
        clubName: clubs[youngP.currentClubId]?.name ?? '-',
        name: youngP.name,
        position: youngP.primaryPos,
        age: youngP.age,
        appearances: youngP.seasonApps ?? 0,
        score: Number(getPlayerAvgRating(youngP).toFixed(2)),
        statSummary: `Usia ${youngP.age} · Rtg ${getPlayerAvgRating(youngP).toFixed(2)} · ${youngP.seasonGoals ?? 0}G ${youngP.seasonAssists ?? 0}A`,
        eligible: true,
        eligibilityLabel: `Usia ≤21 & Min ${youngMinApps} laga (≥50%)`,
      }
    : null;

  // 6. Manager of the Season (poin + selisih gol + overperformance ekspektasi + win rate)
  const sortedManagers = [...standings].sort((a, b) => {
    const clubA = clubs[a.clubId];
    const clubB = clubs[b.clubId];
    const rankA = rankMap.get(a.clubId) ?? 20;
    const rankB = rankMap.get(b.clubId) ?? 20;
    const overA = (clubA?.initialOvrRank ?? 10) - rankA;
    const overB = (clubB?.initialOvrRank ?? 10) - rankB;
    const winRateA = a.played > 0 ? a.won / a.played : 0;
    const winRateB = b.played > 0 ? b.won / b.played : 0;
    const scoreA = a.pts * 1.0 + a.gd * 0.35 + overA * 2.2 + winRateA * 15;
    const scoreB = b.pts * 1.0 + b.gd * 0.35 + overB * 2.2 + winRateB * 15;
    return scoreB - scoreA || rankA - rankB || a.clubId.localeCompare(b.clubId);
  });
  const topMgrRow = sortedManagers[0];
  const managerOfTheSeason: AwardWinnerEntry | null = topMgrRow
    ? (() => {
        const club = clubs[topMgrRow.clubId];
        const coach = club?.coachId ? coaches[club.coachId] : undefined;
        const rank = rankMap.get(topMgrRow.clubId) ?? 1;
        const over = (club?.initialOvrRank ?? rank) - rank;
        return {
          clubId: topMgrRow.clubId,
          clubName: club?.name ?? topMgrRow.clubName,
          name: coach?.name ?? `Pelatih ${club?.shortName ?? ''}`,
          appearances: topMgrRow.played,
          score: Number(
            (
              topMgrRow.pts +
              topMgrRow.gd * 0.35 +
              over * 2.2 +
              (topMgrRow.played > 0 ? (topMgrRow.won / topMgrRow.played) * 15 : 0)
            ).toFixed(1)
          ),
          statSummary: `Peringkat #${rank} · ${topMgrRow.pts} Poin · SG ${topMgrRow.gd >= 0 ? '+' : ''}${topMgrRow.gd}`,
          eligible: topMgrRow.played >= regularMinApps,
          eligibilityLabel: `Min ${regularMinApps} laga liga (≥60%)`,
        };
      })()
    : null;

  return {
    season,
    totalLeagueMatches,
    regularMinApps,
    youngMinApps,
    mvp,
    goldenBoot,
    playmaker,
    goldenGlove,
    youngPlayer,
    managerOfTheSeason,
  };
}

// ============================================================================
// PERSISTENT CLUB HONOURS LEDGER (TROFI, PROMOSI, & REKOR MUSIMAN KLUB)
// ============================================================================

export function loadClubHonours(clubId?: string): ClubHonourRecord[] {
  try {
    let all = offlineSaveStorage.loadSync<ClubHonourRecord[] | null>(
      CLUB_HONOURS_STORAGE_KEY,
      null
    );
    if (!Array.isArray(all)) {
      const legacy = window.localStorage.getItem(CLUB_HONOURS_STORAGE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) {
          all = parsed;
          offlineSaveStorage.save(CLUB_HONOURS_STORAGE_KEY, parsed);
        }
      }
    }
    if (!Array.isArray(all)) return [];
    return clubId ? all.filter((h: ClubHonourRecord) => h.clubId === clubId) : all;
  } catch {
    return [];
  }
}

export function saveClubHonourRecord(record: ClubHonourRecord): void {
  try {
    const existing = loadClubHonours();
    if (existing.some((h) => h.id === record.id)) return;
    const next = [record, ...existing].slice(0, 250);
    offlineSaveStorage.save(CLUB_HONOURS_STORAGE_KEY, next);
  } catch {
    // Abaikan jika penyimpanan IndexedDB sementara tidak tersedia
  }
}

// ============================================================================
// PRE-MATCH READINESS BADGE HELPER
// ============================================================================

export interface PreMatchReadinessBadge {
  tone: 'rose' | 'amber' | 'emerald';
  text: string;
}

export interface PreMatchReadinessSummary {
  status: 'READY' | 'WARNING' | 'BLOCKED';
  injuredCount: number;
  suspendedCount: number;
  fatiguedCount: number;
  label: string;
  badges: PreMatchReadinessBadge[];
}

export function computePreMatchReadiness(params: {
  startingXI: string[];
  players: Record<string, Player>;
  suspendedPlayerIds?: string[];
  fatigueThreshold?: number;
}): PreMatchReadinessSummary {
  const {
    startingXI,
    players,
    suspendedPlayerIds = [],
    fatigueThreshold = 65,
  } = params;
  const suspendedSet = new Set(suspendedPlayerIds);

  let injuredCount = 0;
  let suspendedCount = 0;
  let fatiguedCount = 0;

  for (const id of startingXI) {
    const p = players[id];
    if (!p) continue;
    const injRem = p.injuryMatchesRemaining ?? 0;
    const suspRem = p.suspendedMatchesRemaining ?? 0;
    if (injRem > 0) injuredCount += 1;
    if (suspRem > 0 || suspendedSet.has(id)) suspendedCount += 1;
    if ((p.stamina ?? 100) < fatigueThreshold) fatiguedCount += 1;
  }

  const badges: PreMatchReadinessBadge[] = [];
  if (injuredCount > 0) {
    badges.push({ tone: 'rose', text: `${injuredCount} Cedera` });
  }
  if (suspendedCount > 0) {
    badges.push({ tone: 'rose', text: `${suspendedCount} Skorsing` });
  }
  if (fatiguedCount > 0) {
    badges.push({ tone: 'amber', text: `${fatiguedCount} Lelah` });
  }
  if (badges.length === 0) {
    badges.push({ tone: 'emerald', text: 'Skuad Siap' });
  }

  const status =
    injuredCount > 0 || suspendedCount > 0
      ? 'BLOCKED'
      : fatiguedCount > 0
        ? 'WARNING'
        : 'READY';
  const label =
    status === 'BLOCKED'
      ? 'Perlu Pergantian'
      : status === 'WARNING'
        ? 'Waspada Kebugaran'
        : 'Siap Tempur';

  return {
    status,
    injuredCount,
    suspendedCount,
    fatiguedCount,
    label,
    badges,
  };
}
