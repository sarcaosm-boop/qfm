// ============================================================================
// DYNASTY LEDGER CANONICAL TYPES
// File: src/types/dynastyLedger.ts
// ============================================================================

export interface PlayerCareerStats {
  apps: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  motm: number;
  trophies: number;
}

export interface AwardWinnerSnapshot {
  playerId: string;
  name: string;
  position: string;
  clubId: string;
  clubName: string;
  appearances: number;
  statLabel: string;
  score: number;
}

export interface StandingsSeasonImpactSummary {
  clubId: string;
  clubName: string;
  finalRank: number;
  prizeBonusMillions: number;
  popularityDelta: number;
  nextPopularity: number;
  round1DraftPick: number;
  round2DraftPick: number;
}

export interface LockedDraftSlotSnapshot {
  pickNumber: number;
  round: 1 | 2;
  clubId: string;
  clubName: string;
  originalClubName: string;
}

export interface SeasonArchiveEntry {
  seasonNumber: number;
  seasonLabel: string; // misal: "2026/2027"
  sealedAtTimestamp: number;
  divisionWinners: {
    divisionId: string;
    divisionName: string;
    championClubId: string;
    championClubName: string;
    championPoints: number;
    runnerUpClubName: string;
  }[];
  userClubSummary: {
    clubId: string;
    clubName: string;
    divisionName: string;
    finalRank: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
    trophiesWon: string[];
    prizeBonusMillions?: number;
    popularityDelta?: number;
    round1DraftPick?: number;
  };
  standingsImpacts?: StandingsSeasonImpactSummary[];
  awards: {
    mvp: AwardWinnerSnapshot | null;
    goldenBoot: AwardWinnerSnapshot | null;
    playmaker: AwardWinnerSnapshot | null;
    goldenGlove: AwardWinnerSnapshot | null;
    youngPlayer: AwardWinnerSnapshot | null;
    managerOfSeason: {
      managerName: string;
      clubName: string;
      points: number;
    } | null;
  };
}

export interface AllTimeRecordEntry {
  recordKey:
    | 'MOST_GOALS_SEASON'
    | 'MOST_ASSISTS_SEASON'
    | 'MOST_CLEAN_SHEETS_SEASON'
    | 'HIGHEST_AVG_RATING_SEASON'
    | 'MOST_POINTS_CLUB_SEASON'
    | 'MOST_GOALS_CLUB_SEASON'
    | 'BIGGEST_WIN_MARGIN'
    | 'LONGEST_UNBEATEN_STREAK'
    | 'HIGHEST_MATCH_SCORE'
    | 'HIGHEST_PLAYER_RATING_MATCH';
  label: string;
  value: number;
  displayValue: string;
  holderName: string;
  clubName: string;
  seasonLabel: string;
}

export interface RetiredLegendEntry {
  playerId: string;
  name: string;
  position: string;
  nationality: string;
  retiredAge: number;
  retiredSeason: string;
  primaryClubId: string;
  primaryClubName: string;
  careerStats: PlayerCareerStats;
  isClubLegend: boolean;
  isWorldLegend: boolean;
}

export interface DynastyLedger {
  archivedSeasons: SeasonArchiveEntry[];
  allTimeRecords: Record<string, AllTimeRecordEntry>;
  clubAllTimeRecords: Record<string, Record<string, AllTimeRecordEntry>>; // key: clubId
  retiredLegends: RetiredLegendEntry[];
  careerStatsAccumulatedForSeason: number | null; // Guard anti-double counting
  lockedNextSeasonDraftOrder?: LockedDraftSlotSnapshot[];
  lockedDraftOrderForSeason?: number | null;
}
