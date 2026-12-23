// ============================================================================
// DEPRECATION SHIM (BUG-01 FIX): REDIRECTS TO quantumPitchGrandIntegration.ts
// Prevents duplicate weekly/post-match event, news, and financial execution.
// File: src/engine/quantumPitchUnifiedIntegration.ts
// ============================================================================

export {
  buildPreMatchReadinessPacket,
  executeGrandUnifiedWeeklyCycle,
  computeUnifiedClubTraitModifiers,
} from './quantumPitchGrandIntegration';

export {
  CONDITIONAL_EVENT_CATEGORY_LABEL,
  MASTER_100_CONDITIONAL_EVENTS,
  applyEventConsequenceToClub,
  type ConditionalClubEvent,
  type ConditionalEventCategory,
  type ConditionalEventKind,
  type EventLogicalEffect,
  type EventTriggerCondition,
  type ManagerEventChoiceOption,
  type ResolvedTriggeredEvent,
} from '../data/conditionalEvents100Engine';

export {
  MASTER_100_MEDIA_NEWS,
  NEWS_TOPIC_CATEGORY_LABEL,
  type LogicalNewsEffect,
  type MediaNewsTemplate,
  type MediaOutletType,
  type NewsTopicCategory,
  type NewsTriggerCondition,
  type PublishedMediaNewsItem,
} from '../data/mediaNews100Catalog';

export const UNIFIED_HISTORY_LIMITS = {
  MAX_NEWS_FEED: 40,
  MAX_PUBLISHED_TEMPLATE_IDS: 50,
  MAX_EVENT_HISTORY: 30,
  EVENT_COOLDOWN_RETENTION_WEEKS: 104,
} as const;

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
