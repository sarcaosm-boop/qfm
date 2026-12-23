// ============================================================================
// TAHAP PERBAIKAN 1C: SINGLE-SOURCE-OF-TRUTH GRAND INTEGRATION ENGINE
// Resolves:
//  - BUG-01: Single unified weekly/post-match orchestrator (no duplicate runs)
//  - BUG-02: Universal injury & suspension countdown across live, instant, & off-weeks
//  - LOG-01: Unique per-career PRNG seed for organic trait & dispute variance
//  - EXP-01: Clears locked match session atomically after state persistence
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/quantumPitchGrandIntegration.ts
// ============================================================================

import { ClubEntity } from '../types/dynasty';
import {
  validatePreMatchLineupEligibility,
  InMatchDisciplineAndMedicalState,
  LineupEligibilityAudit,
} from './matchDisciplineVarTouchlineEngine';
import {
  advanceOrganicWeeklyVariables,
  applyOrganicDriftToAiClubs,
  TieredTraitModifiers,
  WeeklyFinancialLedger,
} from './organicProgressionAndTraitsEngine';
import {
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
  auditAndVerifyDisplayCopy,
  ActivePressConferenceQuestion,
  PressWeeklyContext,
} from '../data/pressConference25Engine';
import {
  generateUniqueCareerSeed,
  getSeededUnitFloat,
  clearMatchSessionLockAfterCompletion,
} from './careerSeedAndMatchLockEngine';
import { advanceUniversalRecoveryAndSuspensions } from './varMomentumAndMedicalFix';
import { FITNESS_THRESHOLDS } from './fitnessSystem';
import {
  aggregateTraitsWithDiminishingReturns,
  calculate52WeekBalancedFinances,
  evaluateFederationMatchDisciplineFine,
  isPlayerEligibleForWeeklyGrowthCredit,
  syncClubCashAndBoardState,
} from './balancingAndAntiExploitEngine';
import {
  evaluateWeeklyInternalDisputesV2,
  evaluatePostMatchRivalryTriggersV2,
  selectContextualPressQuestionsV2,
} from './triggersRivalryEscalationAndMobileUx';
import { simulateWeeklyReserveSquadMatches } from './seasonResetReservesAndLegacyBridge';
import type { MatchRefereeScrutinyReport } from './refereeScrutinyEngine';
import type { CoachRotationMatchReport } from './coachRotationEngine';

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
  careerSeed?: number;
  userClub: ClubEntity;
  aiClubs: ClubEntity[];
  opponentClub?: ClubEntity;
  userGoals?: number;
  opponentGoals?: number;
  isHomeMatchWeek: boolean;
  isAwayMatchWeek?: boolean;
  minutesPlayedByPlayerId?: Record<string, number>;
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
  skipStaminaRecovery?: boolean;
  refereeScrutiny?: MatchRefereeScrutinyReport | null;
  coachRotationReport?: CoachRotationMatchReport | null;
}

export interface GrandWeeklyCycleOutput {
  careerSeed: number;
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

  const traitModifiers = aggregateTraitsWithDiminishingReturns({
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

export const computeUnifiedClubTraitModifiers =
  aggregateTraitsWithDiminishingReturns;

/**
 * SATU-SATUNYA PINTU EKSEKUSI SIKLUS PASCA-PERTANDINGAN & PERPINDAHAN PEKAN (BUG-01)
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

  const resolvedCareerSeed =
    typeof input.careerSeed === 'number' && input.careerSeed > 0
      ? input.careerSeed
      : generateUniqueCareerSeed(userClub.id);

  let workingClub: ClubEntity = { ...userClub };
  let workingRivalries: DynamicRivalryRecord[] = [...dynamicRivalries];

  const hasPlayedOfficialMatch =
    typeof userGoals === 'number' &&
    typeof opponentGoals === 'number' &&
    Boolean(opponentClub);
  const resolvedIsAwayMatchWeek =
    typeof input.isAwayMatchWeek === 'boolean'
      ? input.isAwayMatchWeek
      : hasPlayedOfficialMatch && !isHomeMatchWeek;

  // --------------------------------------------------------------------------
  // LANGKAH 1 (BUG-02): HITUNG MUNDUR CEDERA & SANKSI UNIVERSAL
  // Berjalan baik pada live match, instant sim, maupun pekan jeda tanpa laga
  // --------------------------------------------------------------------------
  workingClub = advanceUniversalRecoveryAndSuspensions({
    club: workingClub,
    officialMatchPlayedThisWeek: hasPlayedOfficialMatch,
    matchDisciplineState,
  });

  // Pembaruan rivalitas (PEM-03) & denda disiplin federasi (DAM-03) jika pertandingan resmi dimainkan
  if (hasPlayedOfficialMatch && opponentClub) {
    const totalCardsInMatch = matchDisciplineState
      ? matchDisciplineState.userYellowCardPlayerIds.length +
        matchDisciplineState.userRedCardPlayerIds.length * 2 +
        matchDisciplineState.opponentRedCardCount * 2
      : 0;

    if (matchDisciplineState) {
      const fineRes = evaluateFederationMatchDisciplineFine({
        userYellowCount: matchDisciplineState.userYellowCardPlayerIds.length,
        userRedCount: matchDisciplineState.userRedCardPlayerIds.length,
      });
      if (fineRes.fineMillions > 0 || fineRes.boardTrustPenalty !== 0) {
        workingClub = syncClubCashAndBoardState({
          club: workingClub,
          cashDeltaMillions: -fineRes.fineMillions,
          boardDelta: fineRes.boardTrustPenalty,
        });
      }
    }

    const userKeyPlayer = [...workingClub.roster].sort(
      (a, b) => b.overall - a.overall
    )[0];
    const oppKeyPlayer = [...opponentClub.roster].sort(
      (a, b) => b.overall - a.overall
    )[0];

    workingRivalries = evaluatePostMatchRivalryTriggersV2({
      userClub: workingClub,
      opponentClub,
      userGoals: userGoals!,
      opponentGoals: opponentGoals!,
      userLeagueRank: leagueRank,
      opponentLeagueRank,
      calendarWeek,
      totalCardsInMatch,
      userHadInjuryInMatch: Boolean(
        matchDisciplineState &&
          matchDisciplineState.newInjuriesInMatch.length > 0
      ),
      managerProtestOrCardInMatch: Boolean(
        matchDisciplineState &&
          (matchDisciplineState.managerYellowCardsInMatch > 0 ||
            matchDisciplineState.managerSentOffInMatch)
      ),
      userKeyPlayerId: userKeyPlayer?.id ?? 'USER_KEY',
      userKeyPlayerName: userKeyPlayer?.name ?? 'Pemain Inti',
      opponentKeyPlayerId: oppKeyPlayer?.id ?? 'OPP_KEY',
      opponentKeyPlayerName: oppKeyPlayer?.name ?? 'Bintang Lawan',
      existingRivalries: workingRivalries,
    });

    // Hubungkan sorotan kinerja wasit ke panasnya rivalitas dan atmosfer klub
    const scr = input.refereeScrutiny;
    if (scr) {
      const existingIdx = workingRivalries.findIndex(
        (r) => r.opponentClubId === opponentClub.id
      );
      if (scr.level !== 'NORMAL') {
        workingClub = syncClubCashAndBoardState({
          club: workingClub,
          moraleDelta: scr.squadMoraleDelta,
          supporterDelta: scr.supporterMoodDelta,
        });
        if (existingIdx >= 0) {
          workingRivalries = workingRivalries.map((r, idx) =>
            idx === existingIdx
              ? {
                  ...r,
                  heat: Math.min(100, (r.heat ?? 50) + scr.rivalryHeatBonus),
                  lastRefereeName: scr.referee.name,
                  lastRefereeCountry: scr.referee.nationality,
                  refereeControversyCount: (r.refereeControversyCount ?? 0) + 1,
                  triggerOriginLabel:
                    scr.level === 'KONTROVERSI_BESAR'
                      ? `${r.triggerOriginLabel} · Drama wasit ${scr.referee.name}`
                      : r.triggerOriginLabel,
                }
              : r
          );
        } else if (scr.level === 'KONTROVERSI_BESAR') {
          workingRivalries = [
            {
              id: `RIV_REF_${opponentClub.id}_W${calendarWeek}`,
              category: 'CLUB_VS_CLUB' as const,
              categoryLabel: 'Klub vs Klub',
              opponentClubId: opponentClub.id,
              opponentClubName: opponentClub.name,
              subjectName: `${workingClub.name} vs ${opponentClub.name}`,
              triggerOriginLabel: `Kontroversi kepemimpinan wasit ${scr.referee.name} (${scr.referee.nationality})`,
              heat: Math.min(100, 42 + scr.rivalryHeatBonus),
              tier: 'HEATED' as const,
              tierLabel: 'Persaingan Panas',
              lastUpdatedWeek: calendarWeek,
              lastRefereeName: scr.referee.name,
              lastRefereeCountry: scr.referee.nationality,
              refereeControversyCount: 1,
            },
            ...workingRivalries,
          ].slice(0, 12);
        }
      } else if (existingIdx >= 0) {
        workingRivalries = workingRivalries.map((r, idx) =>
          idx === existingIdx
            ? {
                ...r,
                lastRefereeName: scr.referee.name,
                lastRefereeCountry: scr.referee.nationality,
              }
            : r
        );
      }
    }

    // Dampak sebab-akibat rotasi pemain oleh pelatih terhadap moral tim
    const rot = input.coachRotationReport;
    if (rot && (rot.moraleShiftDelta !== 0 || rot.harmonyDelta !== 0)) {
      workingClub = syncClubCashAndBoardState({
        club: workingClub,
        moraleDelta: rot.moraleShiftDelta,
      });
    }
  }

  // --------------------------------------------------------------------------
  // LANGKAH 2 (LOG-01, DAM-01, DAM-02, EXP-02, EXP-04, HUB-06):
  // PERUBAHAN ORGANIK, KEUANGAN 52 PEKAN, KREDIT MENIT >= 25, & CADANGAN
  // --------------------------------------------------------------------------
  const seededWeekOffset = Math.floor(
    getSeededUnitFloat(resolvedCareerSeed, `ORG_W${calendarWeek}`) * 100
  );
  const fitRosterPlayers = workingClub.roster.filter(
    (p) =>
      (p.injuryMatchesRemaining ?? 0) === 0 &&
      (p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0) === 0
  );
  const recentStarterIds = (
    input.minutesPlayedByPlayerId
      ? fitRosterPlayers.filter((p) =>
          isPlayerEligibleForWeeklyGrowthCredit({
            playerId: p.id,
            minutesPlayedByPlayerId: input.minutesPlayedByPlayerId!,
          })
        )
      : fitRosterPlayers.slice(0, 11)
  ).map((p) => p.id);

  const traitTotals = aggregateTraitsWithDiminishingReturns({
    club: workingClub,
    startingEleven: fitRosterPlayers.slice(0, 11),
  });

  const balancedLedger = calculate52WeekBalancedFinances({
    club: workingClub,
    leagueRank,
    calendarWeek,
    isHomeMatchWeek,
    isAwayMatchWeek: resolvedIsAwayMatchWeek,
    traitWeeklyCashDelta: traitTotals.weeklyCashFlowDeltaMillions,
  });

  const organicReport = advanceOrganicWeeklyVariables({
    userClub: workingClub,
    leagueRank,
    calendarWeek: calendarWeek + (seededWeekOffset % 3),
    isHomeMatchWeek,
    isAwayMatchWeek: resolvedIsAwayMatchWeek,
    recentStarterIds,
    minutesPlayedByPlayerId: input.minutesPlayedByPlayerId,
    skipStaminaRecovery: input.skipStaminaRecovery,
  });
  workingClub = {
    ...organicReport.updatedUserClub,
    ...(workingClub.reserveAcademyRoster &&
    workingClub.reserveAcademyRoster.length > 0
      ? {
          reserveAcademyRoster: simulateWeeklyReserveSquadMatches({
            reserveRoster: organicReport.updatedUserClub.reserveAcademyRoster ?? [],
            calendarWeek,
            youthGrowthMultiplier: traitTotals.youthGrowthMultiplier,
          }).updatedReserveRoster,
        }
      : {}),
  };

  // Sinkronkan saldo kas & ledger resmi menggunakan calculate52WeekBalancedFinances
  const preOrganicCash =
    userClub.cashBalance ?? userClub.finances?.treasuryCash ?? 10;
  const fineDiff =
    (workingClub.cashBalance ?? preOrganicCash) -
    (organicReport.updatedUserClub.cashBalance ?? preOrganicCash);
  const syncedCash = Math.max(
    -150,
    Math.round(
      (preOrganicCash + balancedLedger.netWeeklyCashDelta + Math.min(0, fineDiff)) *
        100
    ) / 100
  );
  workingClub = {
    ...workingClub,
    cashBalance: syncedCash,
    finances: workingClub.finances
      ? {
          ...workingClub.finances,
          treasuryCash: syncedCash,
        }
      : workingClub.finances,
  };

  const syncedFinancialLedger: WeeklyFinancialLedger = {
    matchdayGateIncome: balancedLedger.matchdayGateIncome,
    broadcastAndSolidarityIncome: balancedLedger.broadcastAndSolidarityIncome,
    weeklyWageExpense: balancedLedger.weeklyWageExpense,
    facilityAndTravelExpense: balancedLedger.facilityAndTravelExpense,
    luxuryTaxPenalty: balancedLedger.luxuryTaxPenalty,
    netWeeklyCashDelta: balancedLedger.netWeeklyCashDelta,
    totalClubPayroll: balancedLedger.totalClubPayroll,
  };

  const updatedAiClubs = applyOrganicDriftToAiClubs({
    aiClubs,
    calendarWeek,
    skipStaminaRecovery: input.skipStaminaRecovery,
  });

  // --------------------------------------------------------------------------
  // LANGKAH 3 (LOG-01, PEM-01, EXP-06): PERSELISIHAN INTERNAL V2 + SEED UNIK
  // --------------------------------------------------------------------------
  const seededDisputeSeedWeek =
    calendarWeek +
    Math.floor(
      getSeededUnitFloat(resolvedCareerSeed, `DSP_W${calendarWeek}`) * 11
    );

  const disputeOutcome = evaluateWeeklyInternalDisputesV2({
    userClub: workingClub,
    leagueRank,
    calendarWeek: seededDisputeSeedWeek,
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
  // LANGKAH 5 (TAHAP 4, DAM-04, PEM-02, PEM-05): KONFERENSI PERS V2
  // --------------------------------------------------------------------------
  const activePayroll = workingClub.roster.reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );
  const reservePayroll = (workingClub.reserveAcademyRoster ?? []).reduce(
    (sum, p) => sum + (p.contract?.annualSalary ?? 0),
    0
  );
  const payroll = activePayroll + reservePayroll;
  const featuredPlayer = [...workingClub.roster].sort(
    (a, b) => b.overall - a.overall
  )[0];
  const youngPlayer =
    workingClub.roster.find((p) => p.age <= 21) ??
    (workingClub.reserveAcademyRoster ?? []).find((p) => p.age <= 21);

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
    hadVarControversy:
      hadVarControversyInMatch ||
      input.refereeScrutiny?.pressTopicTag === 'VAR_CONTROVERSY',
    hadRedCardOrSuspension: Boolean(
      matchDisciplineState &&
        (matchDisciplineState.userRedCardPlayerIds.length > 0 ||
          matchDisciplineState.newSuspensionsInMatch.length > 0)
    ),
    hadNewInjury: Boolean(
      matchDisciplineState && matchDisciplineState.newInjuriesInMatch.length > 0
    ),
    managerCardOrProtest: Boolean(
      (matchDisciplineState &&
        (matchDisciplineState.managerYellowCardsInMatch > 0 ||
          matchDisciplineState.managerSentOffInMatch)) ||
        input.refereeScrutiny?.triggers.some(
          (t) => t.code === 'COACH_PROTEST_CLASH'
        )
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
    lowStaminaCount: workingClub.roster.filter(
      (p) => p.stamina < FITNESS_THRESHOLDS.LOW_STAMINA_ALERT_THRESHOLD
    ).length,
    featuredPlayerName: featuredPlayer?.name ?? 'Pemain Inti',
    youngPlayerName: youngPlayer?.name,
  };

  const pressQuestions = selectContextualPressQuestionsV2({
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

  // Masukkan variabel wasit ke dalam pemberitaan media mingguan
  if (input.refereeScrutiny) {
    const scr = input.refereeScrutiny;
    const isNotable = scr.level !== 'NORMAL';
    const refTraitStr = scr.traitHighlightLabel
      ? ` Karakter "${scr.traitHighlightLabel}" turut menjadi bahan analisis media.`
      : '';
    cleanNews.unshift({
      id: `NEWS_REF_W${calendarWeek}_${scr.referee.id}`,
      templateId: `REF_NEWS_${scr.level}`,
      week: calendarWeek,
      outletLabel: isNotable ? 'Sorotan Wasit Eropa' : 'Laporan Perangkat Laga',
      headline: auditAndVerifyDisplayCopy({
        text: scr.headline,
        userGoals,
        opponentGoals,
      }),
      body: auditAndVerifyDisplayCopy({
        text: `${scr.summary}${refTraitStr} ${scr.mediaAngle}`,
        userGoals,
        opponentGoals,
      }),
    });
  }

  // Masukkan laporan rotasi skuad pelatih kepala ke dalam berita media
  if (input.coachRotationReport) {
    const rot = input.coachRotationReport;
    cleanNews.unshift({
      id: `NEWS_ROT_W${calendarWeek}_${rot.clubId}`,
      templateId: `COACH_ROT_${rot.outcomeTone}`,
      week: calendarWeek,
      outletLabel: 'Analisis Taktik & Skuad',
      headline: auditAndVerifyDisplayCopy({
        text: rot.headline,
        userGoals,
        opponentGoals,
      }),
      body: auditAndVerifyDisplayCopy({
        text: rot.summary,
        userGoals,
        opponentGoals,
      }),
    });
  }

  // --------------------------------------------------------------------------
  // LANGKAH 7 (EXP-01): BUKA KUNCI SESI LAGA SETELAH SIKLUS SELESAI
  // --------------------------------------------------------------------------
  clearMatchSessionLockAfterCompletion();

  return {
    careerSeed: resolvedCareerSeed,
    updatedUserClub: workingClub,
    updatedAiClubs,
    financialLedger: syncedFinancialLedger,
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
