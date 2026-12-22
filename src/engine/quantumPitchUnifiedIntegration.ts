// ============================================================================
// QUANTUM PITCH UNIFIED INTEGRATION LAYER
// Connects all 4 core catalogs & engines into a single cohesive weekly cycle:
//   1. src/data/masterTraits100Catalog.ts      (100 Traits: PLT/COT/PRT/SPT)
//   2. src/data/conditionalEvents100Engine.ts  (100 Conditional Club Events)
//   3. src/data/mediaNews100Catalog.ts         (100 Media News Templates)
//   4. src/data/matchCommentary100Engine.ts    (100 Live Commentary + Momentum)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/quantumPitchUnifiedIntegration.ts
// ============================================================================

import type { ClubEntity } from '../types/dynasty';
import {
  MASTER_100_TRAITS_CATALOG,
  MASTER_TRAIT_BY_ID,
  aggregateCatalogEffectsForIds,
  aggregateClubLogicalTraitEffects,
  collectClubActiveCatalogTraitIds,
  deriveSupporterTraitsForClub,
  getMasterTraitById,
  pickCatalogCoachTraitIds,
  pickCatalogPlayerTraitIds,
  pickCatalogPresidentTraitIds,
  type LogicalTraitModifiers,
  type MasterTraitDefinition,
  type TraitOwnerCategory,
} from '../data/masterTraits100Catalog';
import {
  CONDITIONAL_EVENT_CATEGORY_LABEL,
  MASTER_100_CONDITIONAL_EVENTS,
  applyEventConsequenceToClub,
  evaluateWeeklyConditionalEvents,
  type ConditionalClubEvent,
  type ConditionalEventCategory,
  type ConditionalEventKind,
  type EventLogicalEffect,
  type EventTriggerCondition,
  type ManagerEventChoiceOption,
  type ResolvedTriggeredEvent,
} from '../data/conditionalEvents100Engine';
import {
  MASTER_100_MEDIA_NEWS,
  NEWS_TOPIC_CATEGORY_LABEL,
  applyMediaNewsConsequence,
  generateMediaPhaseAndTabNews,
  type LogicalNewsEffect,
  type MediaNewsTemplate,
  type MediaOutletType,
  type NewsTopicCategory,
  type NewsTriggerCondition,
  type PublishedMediaNewsItem,
} from '../data/mediaNews100Catalog';
import {
  MASTER_100_MATCH_COMMENTARY,
  createInitialMatchMomentumState,
  generateLiveCommentaryEvent,
  getLiveMomentumXgMultiplier,
  type CommentaryIntensity,
  type LiveMatchMomentumState,
  type LogicalCommentaryEffect,
  type MatchCommentaryEventType,
  type MatchCommentaryTemplate,
  type RenderedMatchCommentaryLine,
} from '../data/matchCommentary100Engine';

export {
  // 100 Traits
  MASTER_100_TRAITS_CATALOG,
  MASTER_TRAIT_BY_ID,
  aggregateCatalogEffectsForIds,
  aggregateClubLogicalTraitEffects,
  collectClubActiveCatalogTraitIds,
  deriveSupporterTraitsForClub,
  getMasterTraitById,
  pickCatalogCoachTraitIds,
  pickCatalogPlayerTraitIds,
  pickCatalogPresidentTraitIds,
  // 100 Conditional Events
  CONDITIONAL_EVENT_CATEGORY_LABEL,
  MASTER_100_CONDITIONAL_EVENTS,
  applyEventConsequenceToClub,
  evaluateWeeklyConditionalEvents,
  // 100 Media News
  MASTER_100_MEDIA_NEWS,
  NEWS_TOPIC_CATEGORY_LABEL,
  applyMediaNewsConsequence,
  generateMediaPhaseAndTabNews,
  // 100 Live Commentary & Momentum
  MASTER_100_MATCH_COMMENTARY,
  createInitialMatchMomentumState,
  generateLiveCommentaryEvent,
  getLiveMomentumXgMultiplier,
};

export type {
  LogicalTraitModifiers,
  MasterTraitDefinition,
  TraitOwnerCategory,
  ConditionalClubEvent,
  ConditionalEventCategory,
  ConditionalEventKind,
  EventLogicalEffect,
  EventTriggerCondition,
  ManagerEventChoiceOption,
  ResolvedTriggeredEvent,
  LogicalNewsEffect,
  MediaNewsTemplate,
  MediaOutletType,
  NewsTopicCategory,
  NewsTriggerCondition,
  PublishedMediaNewsItem,
  CommentaryIntensity,
  LiveMatchMomentumState,
  LogicalCommentaryEffect,
  MatchCommentaryEventType,
  MatchCommentaryTemplate,
  RenderedMatchCommentaryLine,
};

export const UNIFIED_HISTORY_LIMITS = {
  MAX_NEWS_FEED: 40,
  MAX_PUBLISHED_TEMPLATE_IDS: 50,
  MAX_EVENT_HISTORY: 30,
  EVENT_COOLDOWN_RETENTION_WEEKS: 104,
} as const;

export interface UnifiedWeeklyProgressionInput {
  userClub: ClubEntity;
  opponentName?: string;
  userGoals?: number;
  opponentGoals?: number;
  leagueRank: number;
  calendarWeek: number; // 1 - 52
  totalWeeksElapsed?: number;
  winStreak: number;
  lossStreak: number;
  isTransferWindowOpen: boolean;
  lastTriggeredWeekByEventId: Record<string, number>;
  publishedNewsTemplateIds: string[];
  existingNewsFeed: PublishedMediaNewsItem[];
  newsCount?: number; // default 2 berita pada Fase Media pasca-laga
}

export interface UnifiedWeeklyProgressionResult {
  updatedClub: ClubEntity;
  pendingChoiceEvent: ResolvedTriggeredEvent | null;
  triggeredInfoEvents: ResolvedTriggeredEvent[];
  publishedNewsItems: PublishedMediaNewsItem[];
  nextNewsFeed: PublishedMediaNewsItem[];
  nextPublishedNewsTemplateIds: string[];
  nextLastTriggeredWeekByEventId: Record<string, number>;
  clubTraitModifiers: LogicalTraitModifiers;
}

/**
 * Deduplikasi kode trait unik tanpa menambah ukuran JSON penyimpanan offline.
 */
export function dedupeUniqueTraitCodes(
  ids: readonly string[] | undefined
): string[] {
  if (!ids || ids.length === 0) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const rawId of ids) {
    const id = typeof rawId === 'string' ? rawId.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * Merapikan riwayat cooldown event kondisional agar ukuran save JSON tetap ringan.
 */
export function compactEventCooldownMap(
  map: Record<string, number> | undefined,
  currentTotalWeeks: number
): Record<string, number> {
  if (!map || typeof map !== 'object') return {};
  const minKeepWeek = Math.max(
    0,
    currentTotalWeeks - UNIFIED_HISTORY_LIMITS.EVENT_COOLDOWN_RETENTION_WEEKS
  );
  const out: Record<string, number> = {};
  for (const [eventId, weekNum] of Object.entries(map)) {
    if (
      typeof weekNum === 'number' &&
      Number.isFinite(weekNum) &&
      weekNum >= minKeepWeek
    ) {
      out[eventId] = weekNum;
    }
  }
  return out;
}

/**
 * Menginisialisasi state momentum pertandingan dari mood suporter klub.
 */
export function createInitialMomentumFromClub(
  userClub: Pick<ClubEntity, 'atmosphere'> | null | undefined
): LiveMatchMomentumState {
  return createInitialMatchMomentumState(
    userClub?.atmosphere?.supporterMood ?? 70
  );
}

/**
 * SIKLUS MINGGUAN TERPADU:
 * 1) Menghitung agregasi efek 100 trait klub
 * 2) Mengevaluasi & menerapkan Event Kondisional (INFO diterapkan langsung, CHOICE disimpan menunggu keputusan manajer)
 * 3) Membangun & menerapkan Berita Media terbaru tepat satu kali
 * 4) Mengembalikan metrik klub sinkron dan riwayat offline yang sudah dibatasi ukurannya
 */
export function executeUnifiedWeeklyProgression(
  params: UnifiedWeeklyProgressionInput
): UnifiedWeeklyProgressionResult {
  const {
    userClub,
    opponentName,
    userGoals,
    opponentGoals,
    leagueRank,
    calendarWeek,
    totalWeeksElapsed,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    lastTriggeredWeekByEventId,
    publishedNewsTemplateIds,
    existingNewsFeed,
    newsCount = 2,
  } = params;

  const monotonicWeek = totalWeeksElapsed ?? calendarWeek;
  let workingClub: ClubEntity = userClub;

  // 1. Evaluasi Event Kondisional (maksimal 1 CHOICE + 2 INFO)
  const evaluatedEvents = evaluateWeeklyConditionalEvents({
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    totalWeeksElapsed: monotonicWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    lastTriggeredWeekByEventId,
  });

  const nextLastTriggeredMap: Record<string, number> = {
    ...lastTriggeredWeekByEventId,
  };

  if (evaluatedEvents.choiceEvent) {
    nextLastTriggeredMap[evaluatedEvents.choiceEvent.eventId] = monotonicWeek;
  }

  for (const infoEv of evaluatedEvents.infoEvents) {
    nextLastTriggeredMap[infoEv.eventId] = monotonicWeek;
    workingClub = applyEventConsequenceToClub({
      club: workingClub,
      effect: infoEv.autoEffect,
      targetPlayerId: infoEv.targetPlayerId,
      eventTitle: infoEv.title,
      ledgerWeek: calendarWeek,
    });
  }

  // 2. Bangkitkan & terapkan konsekuensi Berita Media terbaru tepat satu kali
  const publishedNewsItems = generateMediaPhaseAndTabNews({
    userClub: workingClub,
    opponentName,
    userGoals,
    opponentGoals,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    publishedTemplateIds: publishedNewsTemplateIds,
    count: newsCount,
  });

  for (const article of publishedNewsItems) {
    workingClub = applyMediaNewsConsequence({
      club: workingClub,
      article,
    });
  }

  // 3. Batasi ukuran riwayat untuk penyimpanan offline ringan
  const nextNewsFeed = [...publishedNewsItems, ...existingNewsFeed].slice(
    0,
    UNIFIED_HISTORY_LIMITS.MAX_NEWS_FEED
  );

  const nextPublishedNewsTemplateIds = [
    ...publishedNewsTemplateIds,
    ...publishedNewsItems.map((a) => a.templateId),
  ].slice(-UNIFIED_HISTORY_LIMITS.MAX_PUBLISHED_TEMPLATE_IDS);

  const compactedCooldowns = compactEventCooldownMap(
    nextLastTriggeredMap,
    monotonicWeek
  );

  // 4. Agregasi akhir efek logis trait klub (deduplikasi 100 kode trait unik)
  const startingEleven = workingClub.roster.slice(0, 11);
  const rawCoachTraits = (
    (workingClub.coach as { traits?: Array<string | { id?: string }> } | null)
      ?.traits ?? []
  )
    .map((t) => (typeof t === 'string' ? t : t?.id ?? ''))
    .filter(Boolean);
  const rawPresidentTraits = (
    (
      workingClub as unknown as {
        presidentTraits?: Array<string | { id?: string }>;
      }
    ).presidentTraits ?? []
  )
    .map((t) => (typeof t === 'string' ? t : t?.id ?? ''))
    .filter(Boolean);
  const rawSupporterTraits = (
    (
      workingClub as unknown as {
        supporterTraits?: Array<string | { id?: string }>;
      }
    ).supporterTraits ?? []
  )
    .map((t) => (typeof t === 'string' ? t : t?.id ?? ''))
    .filter(Boolean);
  const collectedIds = collectClubActiveCatalogTraitIds({
    clubId: workingClub.id,
    clubName: workingClub.name,
    supporterFanaticism: workingClub.supporterFanaticism,
    marketTier: workingClub.marketTier,
    coachTraitIds: rawCoachTraits,
    presidentTraitIds: rawPresidentTraits,
    startingElevenTraitIds: startingEleven.flatMap((p) => {
      const pt = (p as unknown as { traits?: Array<string | { id?: string }> })
        .traits;
      return (pt ?? [])
        .map((t) => (typeof t === 'string' ? t : t?.id ?? ''))
        .filter(Boolean);
    }),
    includeSupporterTraits: true,
  });
  const activeTraitIds = dedupeUniqueTraitCodes([
    ...collectedIds,
    ...rawSupporterTraits,
  ]);
  const clubTraitModifiers = aggregateClubLogicalTraitEffects({
    club: workingClub,
    startingEleven,
    activeTraitIds,
  });

  return {
    updatedClub: workingClub,
    pendingChoiceEvent: evaluatedEvents.choiceEvent,
    triggeredInfoEvents: evaluatedEvents.infoEvents,
    publishedNewsItems,
    nextNewsFeed,
    nextPublishedNewsTemplateIds,
    nextLastTriggeredWeekByEventId: compactedCooldowns,
    clubTraitModifiers,
  };
}
