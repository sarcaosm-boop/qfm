// ============================================================================
// QUANTUM PITCH SHARED TYPES BARREL
// File: src/types.ts
// ============================================================================

export type {
  AllTimeRecordEntry,
  AwardWinnerSnapshot,
  DynastyLedger,
  LockedDraftSlotSnapshot,
  PlayerCareerStats,
  RetiredLegendEntry,
  SeasonArchiveEntry,
  StandingsSeasonImpactSummary,
} from './types/dynastyLedger';

export type { Player, Coach, StrictPositionFitResult, StrictPositionFitTier } from './engine/quantumEngine';
export type {
  ClubState,
  Fixture,
  LeagueHistoryState,
  LeagueStandingRow,
  MatchType,
} from './engine/seasonEngine';
export type { SquadTier } from './engine/contractRolloverEngine';
export type {
  CoachRotationEvaluation,
  CoachRotationMatchReport,
  CoachRotationSwapDetail,
} from './engine/coachRotationEngine';

export type {
  FfpSanctionEvaluation,
  FfpSeasonBalanceRecord,
  FfpStatusTier,
  FfpTransferSanction,
} from './engine/cbaCapAndDraftEngine';


