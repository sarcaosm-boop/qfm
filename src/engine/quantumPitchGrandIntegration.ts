// ============================================================================
// TAHAP 4B: GRAND UNIFIED INTEGRATION ENGINE (TAHAP 1 - TAHAP 4)
// Connects:
//  - Tahap 1: Match Injury, Card Suspensions, VAR, Touchline Reactions, Sub Audit
//  - Tahap 2: Unlimited Tiered Traits (Common/Rare), Organic Drift, Financial Balance
//  - Tahap 3: Internal Disputes (Realistic Prob) & Multi-Trigger Dynamic Rivalries
//  - Tahap 4: 25 Contextual Press Conference Questions & Display Copy Auditor
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/quantumPitchGrandIntegration.ts
// ============================================================================

import { ClubEntity } from '../types/dynasty';
import {
  validatePreMatchLineupEligibility,
  advancePostMatchDisciplineAndMedical,
  InMatchDisciplineAndMedicalState,
  LineupEligibilityAudit,
} from './matchDisciplineVarTouchlineEngine';
import {
  aggregateUnlimitedEntityTraits,
  advanceOrganicWeeklyVariables,
  applyOrganicDriftToAiClubs,
  TieredTraitModifiers,
  WeeklyFinancialLedger,
} from './organicProgressionAndTraitsEngine';
import {
  evaluateWeeklyInternalDisputes,
  evaluatePostMatchRivalryTriggers,
  getRivalryModifiersForOpponent,
  ActiveInternalDispute,
  DynamicRivalryRecord,
} from './disputesAndRivalriesEngine';
import {
  evaluateWeeklyConditionalEvents,
  applyEventConsequenceToClub,
  ResolvedTriggeredEvent,
} from '../data/conditionalEvents100Engine';
import {
  generateMediaPhaseAndTabNews,
  applyMediaNewsConsequence,
} from '../data/mediaNews100Catalog';
import {
  selectWeeklyPressConferenceQuestions,
  auditAndVerifyDisplayCopy,
  ActivePressConferenceQuestion,
  PressWeeklyContext,
} from '../data/pressConference25Engine';

export interface CleanUiEventOption {
  id: 'A' | 'B' | 'C';
  label: string;
}

export interface CleanUiConditionalEvent {
  id: string;
  eventId: string;
  kind: 'MANAGER_CHOICE' | 'AUTO_INFO';
  category: string;
  title: string;
  renderedDescription: string;
  options?: CleanUiEventOption[];
  targetPlayerId?: string;
}

export interface CleanUiNewsItem {
  id: string;
  templateId: string;
  week: number;
  outletLabel: string;
  headline: string;
  body: string;
}

export interface PreMatchReadinessPacket {
  lineupAudit: LineupEligibilityAudit;
  traitModifiers: Required<TieredTraitModifiers>;
  rivalryModifiers: ReturnType<typeof getRivalryModifiersForOpponent>;
  isCoachTouchlineBanned: boolean;
}

export interface GrandWeeklyCycleInput {
  userClub: ClubEntity;
  aiClubs: ClubEntity[];
  opponentClub?: ClubEntity;
  userGoals?: number;
  opponentGoals?: number;
  isHomeMatchWeek: boolean;
  leagueRank: number;
  opponentLeagueRank?: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  isTransferWindowOpen: boolean;
  matchDisciplineState?: InMatchDisciplineAndMedicalState;
  hadVarControversyInMatch?: boolean;
  activeDispute: ActiveInternalDispute | null;
  lastDisputeWeekByTemplate: Record<string, number>;
  dynamicRivalries: DynamicRivalryRecord[];
  lastTriggeredWeekByEventId: Record<string, number>;
  publishedNewsTemplateIds: string[];
  usedPressQuestionIds: string[];
}

export interface GrandWeeklyCycleOutput {
  updatedUserClub: ClubEntity;
  updatedAiClubs: ClubEntity[];
  financialLedger: WeeklyFinancialLedger;
  pressConferenceQuestions: ActivePressConferenceQuestion[];
  publishedNewsItems: CleanUiNewsItem[];
  pendingChoiceEvent: CleanUiConditionalEvent | null;
  flashNewsEvents: CleanUiConditionalEvent[];
  activeDispute: ActiveInternalDispute | null;
  updatedDynamicRivalries: DynamicRivalryRecord[];
  updatedEventCooldownMap: Record<string, number>;
  updatedDisputeCooldownMap: Record<string, number>;
  updatedPublishedNewsIds: string[];
  updatedUsedPressQuestionIds: string[];
}

/**
 * 1. AUDIT & PERSIAPAN PRA-PERTANDINGAN (TAHAP 1 + 2 + 3)
 */
export function buildPreMatchReadinessPacket(params: {
  userClub: ClubEntity;
  selectedLineupIds: string[];
  opponentClubId: string;
  rivalries: DynamicRivalryRecord[];
}): PreMatchReadinessPacket {
  const { userClub, selectedLineupIds, opponentClubId, rivalries } = params;

  const lineupAudit = validatePreMatchLineupEligibility({
    selectedLineupIds,
    roster: userClub.roster,
  });

  const startingEleven = userClub.roster.filter((p) =>
    selectedLineupIds.slice(0, 11).includes(p.id)
  );

  const traitModifiers = aggregateUnlimitedEntityTraits({
    club: userClub,
    startingEleven:
      startingEleven.length > 0 ? startingEleven : userClub.roster.slice(0, 11),
  });

  const rivalryModifiers = getRivalryModifiersForOpponent({
    opponentClubId,
    rivalries,
  });

  const isCoachTouchlineBanned =
    (userClub.coach?.touchlineBanRemaining ?? 0) > 0;

  return {
    lineupAudit,
    traitModifiers,
    rivalryModifiers,
    isCoachTouchlineBanned,
  };
}

/**
 * 2. SIKLUS TERPADU PASCA-PERTANDINGAN & PERPINDAHAN PEKAN (TAHAP 1 -> 2 -> 3 -> 4)
 */
export function executeGrandUnifiedWeeklyCycle(
  input: GrandWeeklyCycleInput
): GrandWeeklyCycleOutput {
  const {
    userClub,
    aiClubs,
    opponentClub,
    userGoals,
    opponentGoals,
    isHomeMatchWeek,
    leagueRank,
    opponentLeagueRank = 10,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    matchDisciplineState,
    hadVarControversyInMatch = false,
    activeDispute,
    lastDisputeWeekByTemplate,
    dynamicRivalries,
    lastTriggeredWeekByEventId,
    publishedNewsTemplateIds,
    usedPressQuestionIds,
  } = input;

  let workingClub: ClubEntity = { ...userClub };
  let workingRivalries: DynamicRivalryRecord[] = [...dynamicRivalries];

  const hasPlayedMatch =
    typeof userGoals === 'number' &&
    typeof opponentGoals === 'number' &&
    Boolean(opponentClub);

  // --------------------------------------------------------------------------
  // LANGKAH 1 (TAHAP 1 & 3): DISIPLIN KARTU, CEDERA MEDIS, & RIVALITAS LAGA
  // --------------------------------------------------------------------------
  if (hasPlayedMatch && matchDisciplineState && opponentClub) {
    workingClub = advancePostMatchDisciplineAndMedical({
      club: workingClub,
      matchDisciplineState,
    });

    const totalCardsInMatch =
      matchDisciplineState.userYellowCardPlayerIds.length +
      matchDisciplineState.userRedCardPlayerIds.length * 2 +
      matchDisciplineState.opponentRedCardCount * 2;

    const userKeyPlayer = [...workingClub.roster].sort(
      (a, b) => b.overall - a.overall
    )[0];
    const oppKeyPlayer = [...opponentClub.roster].sort(
      (a, b) => b.overall - a.overall
    )[0];

    workingRivalries = evaluatePostMatchRivalryTriggers({
      userClub: workingClub,
      opponentClub,
      userGoals: userGoals!,
      opponentGoals: opponentGoals!,
      userLeagueRank: leagueRank,
      opponentLeagueRank,
      calendarWeek,
      totalCardsInMatch,
      userHadInjuryInMatch: matchDisciplineState.newInjuriesInMatch.length > 0,
      managerProtestOrCardInMatch:
        matchDisciplineState.managerYellowCardsInMatch > 0 ||
        matchDisciplineState.managerSentOffInMatch,
      userKeyPlayerName: userKeyPlayer?.name ?? 'Pemain Inti',
      opponentKeyPlayerName: oppKeyPlayer?.name ?? 'Bintang Lawan',
      existingRivalries: workingRivalries,
    });
  }

  // --------------------------------------------------------------------------
  // LANGKAH 2 (TAHAP 2): PERUBAHAN ORGANIK VARIABEL, TRAIT TANPA BATAS, & KAS
  // --------------------------------------------------------------------------
  const recentStarterIds = workingClub.roster.slice(0, 11).map((p) => p.id);
  const organicReport = advanceOrganicWeeklyVariables({
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    isHomeMatchWeek,
    recentStarterIds,
  });
  workingClub = organicReport.updatedUserClub;

  const updatedAiClubs = applyOrganicDriftToAiClubs({
    aiClubs,
    calendarWeek,
  });

  // --------------------------------------------------------------------------
  // LANGKAH 3 (TAHAP 3): EVALUASI PERSELISIHAN INTERNAL (PROBABILITAS WAJAR)
  // --------------------------------------------------------------------------
  const disputeOutcome = evaluateWeeklyInternalDisputes({
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    currentActiveDispute: activeDispute,
    lastDisputeWeekByTemplate,
  });
  workingClub = disputeOutcome.updatedClub;

  // --------------------------------------------------------------------------
  // LANGKAH 4 (EVENT KONDISIONAL): 1 PILIHAN MANAJER + MAKS 2 FLASH NEWS
  // --------------------------------------------------------------------------
  const nextEventCooldowns = { ...lastTriggeredWeekByEventId };
  const eventEval = evaluateWeeklyConditionalEvents({
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    lastTriggeredWeekByEventId: nextEventCooldowns,
  });

  for (const infoEv of eventEval.infoEvents) {
    workingClub = applyEventConsequenceToClub({
      club: workingClub,
      effect: infoEv.autoEffect,
      targetPlayerId: infoEv.targetPlayerId,
    });
    nextEventCooldowns[infoEv.eventId] = calendarWeek;
  }

  if (eventEval.choiceEvent) {
    nextEventCooldowns[eventEval.choiceEvent.eventId] = calendarWeek;
  }

  const sanitizeEvent = (
    ev: ResolvedTriggeredEvent
  ): CleanUiConditionalEvent => ({
    id: `EVT_W${calendarWeek}_${ev.eventId}`,
    eventId: ev.eventId,
    kind: ev.kind === 'CHOICE' ? 'MANAGER_CHOICE' : 'AUTO_INFO',
    category: ev.category,
    title: auditAndVerifyDisplayCopy({
      text: ev.title,
      userGoals,
      opponentGoals,
    }),
    renderedDescription: auditAndVerifyDisplayCopy({
      text: ev.renderedDescription,
      userGoals,
      opponentGoals,
    }),
    options: ev.options?.map((o) => ({
      id: o.id,
      label: auditAndVerifyDisplayCopy({
        text: o.label,
        userGoals,
        opponentGoals,
      }),
    })),
    targetPlayerId: ev.targetPlayerId,
  });

  // --------------------------------------------------------------------------
  // LANGKAH 5 (TAHAP 4): 25 PERTANYAAN KONFERENSI PERS KONTEKSTUAL
  // --------------------------------------------------------------------------
  const payroll = workingClub.roster.reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );
  const featuredPlayer = [...workingClub.roster].sort(
    (a, b) => b.overall - a.overall
  )[0];
  const youngPlayer = (workingClub.reserveAcademyRoster ?? []).find(
    (p) => p.age <= 21
  );

  const pressContext: PressWeeklyContext = {
    userClub: workingClub,
    opponentName: opponentClub?.name ?? 'Pesaing Liga',
    userGoals,
    opponentGoals,
    isHomeMatch: isHomeMatchWeek,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    hadVarControversy: hadVarControversyInMatch,
    hadRedCardOrSuspension: Boolean(
      matchDisciplineState &&
        (matchDisciplineState.userRedCardPlayerIds.length > 0 ||
          matchDisciplineState.newSuspensionsInMatch.length > 0)
    ),
    hadNewInjury: Boolean(
      matchDisciplineState && matchDisciplineState.newInjuriesInMatch.length > 0
    ),
    managerCardOrProtest: Boolean(
      matchDisciplineState &&
        (matchDisciplineState.managerYellowCardsInMatch > 0 ||
          matchDisciplineState.managerSentOffInMatch)
    ),
    hasActiveRivalry: Boolean(
      opponentClub &&
        workingRivalries.some((r) => r.opponentClubId === opponentClub.id)
    ),
    hasActiveDispute: Boolean(disputeOutcome.activeDispute),
    payroll,
    morale: workingClub.atmosphere?.squadMorale ?? 70,
    boardTrust:
      workingClub.atmosphere?.boardTrust ??
      workingClub.atmosphere?.boardConfidence ??
      70,
    supporterMood: workingClub.atmosphere?.supporterMood ?? 70,
    lowStaminaCount: workingClub.roster.filter((p) => p.stamina < 72).length,
    featuredPlayerName: featuredPlayer?.name ?? 'Pemain Inti',
    youngPlayerName: youngPlayer?.name,
  };

  const pressQuestions = selectWeeklyPressConferenceQuestions({
    context: pressContext,
    usedQuestionIds: usedPressQuestionIds,
    count: 2,
  });

  // --------------------------------------------------------------------------
  // LANGKAH 6 (BERITA MEDIA): 2 BERITA FASE MEDIA & TAB BERITA (TERAUDIT)
  // --------------------------------------------------------------------------
  const rawNews = generateMediaPhaseAndTabNews({
    userClub: workingClub,
    opponentName: opponentClub?.name,
    userGoals,
    opponentGoals,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    publishedTemplateIds: publishedNewsTemplateIds,
    count: 2,
  });

  const nextPublishedNewsIds = [...publishedNewsTemplateIds];
  const cleanNews: CleanUiNewsItem[] = [];

  for (const article of rawNews) {
    workingClub = applyMediaNewsConsequence({
      club: workingClub,
      article,
    });
    nextPublishedNewsIds.push(article.templateId);
    cleanNews.push({
      id: article.id,
      templateId: article.templateId,
      week: article.week,
      outletLabel: article.outletLabel,
      headline: auditAndVerifyDisplayCopy({
        text: article.headline,
        userGoals,
        opponentGoals,
      }),
      body: auditAndVerifyDisplayCopy({
        text: article.body,
        userGoals,
        opponentGoals,
      }),
    });
  }

  return {
    updatedUserClub: workingClub,
    updatedAiClubs,
    financialLedger: organicReport.financialLedger,
    pressConferenceQuestions: pressQuestions,
    publishedNewsItems: cleanNews,
    pendingChoiceEvent: eventEval.choiceEvent
      ? sanitizeEvent(eventEval.choiceEvent)
      : null,
    flashNewsEvents: eventEval.infoEvents.map(sanitizeEvent),
    activeDispute: disputeOutcome.activeDispute,
    updatedDynamicRivalries: workingRivalries,
    updatedEventCooldownMap: nextEventCooldowns,
    updatedDisputeCooldownMap: disputeOutcome.updatedDisputeCooldowns,
    updatedPublishedNewsIds: nextPublishedNewsIds.slice(-60),
    updatedUsedPressQuestionIds: [
      ...usedPressQuestionIds,
      ...pressQuestions.map((q) => q.templateId),
    ].slice(-30),
  };
}
