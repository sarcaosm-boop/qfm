// ============================================================================
// TAHAP PERBAIKAN 3B: REFINED DISPUTE & PRESS TRIGGERS, PLAYER-ID RIVALRIES,
//                     END-OF-SEASON ESCALATION, & 360PX MOBILE UX VIEW-MODELS
// Resolves: DAM-04, PEM-01, PEM-02, PEM-03, PEM-04, PEM-05, EXP-06,
//           TMP-01, TMP-02, TMP-03, TMP-05
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/triggersRivalryEscalationAndMobileUx.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import { FITNESS_THRESHOLDS } from './fitnessSystem';
import type { DynamicTrait } from './dynamicTraitsAndSalaryEngine';
import {
  ActiveInternalDispute,
  DynamicRivalryRecord,
  evaluateWeeklyInternalDisputes,
  PostMatchRivalryInput,
  evaluatePostMatchRivalryTriggers,
} from './disputesAndRivalriesEngine';
import {
  ActivePressConferenceQuestion,
  MASTER_25_PRESS_QUESTIONS,
  PressWeeklyContext,
  auditAndVerifyDisplayCopy,
} from '../data/pressConference25Engine';
import {
  resolveUnifiedTraitDefinition,
  sanitizeDisplayTextSafe,
} from './seasonResetReservesAndLegacyBridge';
import {
  extractNormalizedTraitIds,
  LEGACY_TRAIT_ID_ALIAS,
} from './balancingAndAntiExploitEngine';
import {
  CleanUiConditionalEvent,
  CleanUiNewsItem,
} from './quantumPitchGrandIntegration';

export interface CompactTraitBadgeViewModel {
  id: string;
  name: string;
  tierLabel: 'Langka' | 'Biasa';
  polarity: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
}

export interface CompactTraitListFor360px {
  visibleBadges: CompactTraitBadgeViewModel[];
  hiddenCount: number;
  allBadges: CompactTraitBadgeViewModel[];
}

export interface PlayerLineupStatusBadge {
  selectable: boolean;
  badgeText: string;
  tone: 'READY' | 'WARNING' | 'BLOCKED';
}

export interface StreamlinedPostMatchHubPacket {
  headlineScore: string;
  matchHeader: {
    userClubName: string;
    opponentClubName: string;
    userGoals: number;
    opponentGoals: number;
    resultLabel: 'Menang' | 'Imbang' | 'Kalah';
  };
  pressQuestions: ActivePressConferenceQuestion[];
  mediaArticles: CleanUiNewsItem[];
  flashEvents: CleanUiConditionalEvent[];
  choiceEvent: CleanUiConditionalEvent | null;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// ============================================================================
// 1. EVALUASI PERSELISIHAN INTERNAL V2 (PEM-01 & EXP-06)
//    - Memicu friksi bintang dicadangkan meski moral tim tinggi (PEM-01)
//    - Eskalasi berlipat & ultimatum otomatis jika digantung >= 3 pekan / akhir musim (EXP-06)
// ============================================================================
export function evaluateWeeklyInternalDisputesV2(params: {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  currentActiveDispute: ActiveInternalDispute | null;
  lastDisputeWeekByTemplate: Record<string, number>;
}): {
  updatedClub: ClubEntity;
  activeDispute: ActiveInternalDispute | null;
  updatedDisputeCooldowns: Record<string, number>;
} {
  const {
    userClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    currentActiveDispute,
    lastDisputeWeekByTemplate,
  } = params;

  let workingClub: ClubEntity = { ...userClub };
  const nextCooldowns = { ...lastDisputeWeekByTemplate };

  // EXP-06: Eskalasi perselisihan yang digantung terlalu lama atau di penghujung musim
  if (currentActiveDispute) {
    const escalationFactor = Math.min(3, currentActiveDispute.weeksActive);
    const isSeasonFinale = calendarWeek >= 37;

    if (currentActiveDispute.weeksActive >= 3 || isSeasonFinale) {
      // Ultimatum otomatis: friksi langsung menekan suasana ruang ganti & direksi lalu ditutup
      const baseBoard =
        workingClub.atmosphere?.boardTrust ??
        workingClub.atmosphere?.boardConfidence ??
        70;
      const nextBoard = clamp(baseBoard - 2 * escalationFactor, 10, 100);

      workingClub = {
        ...workingClub,
        atmosphere: {
          ...workingClub.atmosphere,
          squadMorale: clamp(
            (workingClub.atmosphere?.squadMorale ?? 70) - 3 * escalationFactor,
            10,
            100
          ),
          boardConfidence: nextBoard,
          boardTrust: nextBoard,
          supporterMood: clamp(
            (workingClub.atmosphere?.supporterMood ?? 70) - 2,
            10,
            100
          ),
        },
      };

      return {
        updatedClub: workingClub,
        activeDispute: null,
        updatedDisputeCooldowns: nextCooldowns,
      };
    }

    const baseResult = evaluateWeeklyInternalDisputes({
      userClub: workingClub,
      leagueRank,
      calendarWeek,
      winStreak,
      lossStreak,
      currentActiveDispute,
      lastDisputeWeekByTemplate: nextCooldowns,
    });

    return baseResult;
  }

  // PEM-01: Cek bintang utama (OVR >= 80) yang fit namun terus dicadangkan meski tim menang terus
  const benchedStar = workingClub.roster
    .slice(11)
    .find(
      (p) =>
        p.overall >= 80 &&
        (p.injuryMatchesRemaining ?? 0) === 0 &&
        (p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0) === 0
    );

  const lastStarDisputeWeek = nextCooldowns['DSP_STAR_BENCH'];
  const canTriggerStarDispute =
    Boolean(benchedStar) &&
    calendarWeek >= 8 &&
    (lastStarDisputeWeek === undefined ||
      Math.abs(calendarWeek - lastStarDisputeWeek) >= 16);

  if (canTriggerStarDispute && benchedStar) {
    const roll = ((calendarWeek * 29 + benchedStar.overall * 11) % 100) / 100;
    if (roll < 0.14) {
      nextCooldowns['DSP_STAR_BENCH'] = calendarWeek;
      const starDispute: ActiveInternalDispute = {
        id: `DISPUTE_W${calendarWeek}_DSP_STAR_BENCH`,
        templateId: 'DSP_STAR_BENCH',
        pair: 'PLAYERS_VS_COACH',
        pairLabel: 'Pemain & Pelatih',
        title: sanitizeDisplayTextSafe('Tuntutan Jam Bermain dari Bintang Utama'),
        renderedDescription: sanitizeDisplayTextSafe(
          `${benchedStar.name} meminta penjelasan langsung kepada ${
            workingClub.coach?.name ?? 'Pelatih Kepala'
          } karena terus memulai pertandingan dari bangku cadangan meski dalam kondisi bugar.`
        ),
        startedWeek: calendarWeek,
        weeksActive: 1,
        involvedPlayerId: benchedStar.id,
        involvedPlayerName: benchedStar.name,
        options: [
          {
            id: 'A',
            label:
              'Janji beri porsi starter pada rotasi pertandingan berikutnya',
            silentEffect: { moraleDelta: 4, boardTrustDelta: 1 },
          },
          {
            id: 'B',
            label:
              'Tegaskan bahwa tempat inti harus direbut lewat performa latihan',
            silentEffect: { boardTrustDelta: 2, moraleDelta: -3 },
          },
        ],
        weeklyUnresolvedDrain: { moraleDelta: -3 },
      };

      return {
        updatedClub: workingClub,
        activeDispute: starDispute,
        updatedDisputeCooldowns: nextCooldowns,
      };
    }
  }

  return evaluateWeeklyInternalDisputes({
    userClub: workingClub,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    currentActiveDispute: null,
    lastDisputeWeekByTemplate: nextCooldowns,
  });
}

// ============================================================================
// 2. RIVALITAS PEMAIN BERBASIS ID INDIVIDU (PEM-03)
// ============================================================================
export interface ExtendedPostMatchRivalryInput extends PostMatchRivalryInput {
  userKeyPlayerId: string;
  opponentKeyPlayerId: string;
}

export function evaluatePostMatchRivalryTriggersV2(
  input: ExtendedPostMatchRivalryInput
): DynamicRivalryRecord[] {
  const baseRivalries = evaluatePostMatchRivalryTriggers(input);

  // Perbarui kunci rivalitas pemain agar melekat pada pasangan ID pemain (tidak hilang saat transfer)
  return baseRivalries.map((r) => {
    if (r.category !== 'PLAYER_VS_PLAYER') return r;
    if (r.opponentClubId !== input.opponentClub.id) return r;

    return {
      ...r,
      id: `RIV_PLAYER_${input.userKeyPlayerId}_${input.opponentKeyPlayerId}`,
    };
  });
}

// ============================================================================
// 3. SELEKSI KONFERENSI PERS BERIMBANG & PEMICU TERKALIBRASI (DAM-04, PEM-02, PEM-04, PEM-05)
// ============================================================================
export function selectContextualPressQuestionsV2(params: {
  context: PressWeeklyContext;
  usedQuestionIds: string[];
  count?: number;
}): ActivePressConferenceQuestion[] {
  const { context, usedQuestionIds, count = 2 } = params;
  const recentSet = new Set(usedQuestionIds.slice(-14));

  const scoreText =
    typeof context.userGoals === 'number' &&
    typeof context.opponentGoals === 'number'
      ? `${context.userGoals}-${context.opponentGoals}`
      : 'imbang';

  // PEM-05: Deteksi talenta muda U-21 baik di Skuad Utama maupun Tim Cadangan
  const primaryYouth =
    context.userClub.roster.find((p) => p.age <= 21) ??
    (context.userClub.reserveAcademyRoster ?? []).find((p) => p.age <= 21);

  const enrichedContext: PressWeeklyContext = {
    ...context,
    youngPlayerName: primaryYouth?.name ?? context.youngPlayerName,
  };

  const refinedMatching = MASTER_25_PRESS_QUESTIONS.filter((q) => {
    if (recentSet.has(q.id)) return false;

    // PEM-02: Perketat pemicu topik batas gaji (€85,0 Juta)
    if (q.id === 'PCQ_21') {
      return (
        enrichedContext.calendarWeek >= 10 &&
        (enrichedContext.payroll >= 76.0 || enrichedContext.isTransferWindowOpen)
      );
    }

    return q.matchesContext(enrichedContext);
  }).sort((a, b) => b.priority - a.priority);

  const pool =
    refinedMatching.length > 0
      ? refinedMatching
      : MASTER_25_PRESS_QUESTIONS.slice(0, 8);

  const chosen = pool.slice(0, Math.min(count, pool.length));

  const fillText = (raw: string) =>
    auditAndVerifyDisplayCopy({
      text: raw
        .replace(/\{club\}/g, enrichedContext.userClub.name)
        .replace(/\{opponent\}/g, enrichedContext.opponentName)
        .replace(
          /\{coach\}/g,
          enrichedContext.userClub.coach?.name ?? 'Pelatih Kepala'
        )
        .replace(/\{player\}/g, enrichedContext.featuredPlayerName)
        .replace(/\{youth\}/g, enrichedContext.youngPlayerName ?? 'Talenta Muda')
        .replace(/\{score\}/g, scoreText)
        .replace(/\{rank\}/g, String(enrichedContext.leagueRank)),
      userGoals: enrichedContext.userGoals,
      opponentGoals: enrichedContext.opponentGoals,
    });

  return chosen.map((tpl, idx) => ({
    id: `PRESS_W${enrichedContext.calendarWeek}_${tpl.id}_${idx}`,
    templateId: tpl.id,
    journalistOutlet: tpl.journalistOutlet,
    topicTag: tpl.topicTag,
    renderedQuestion: fillText(tpl.question),
    options: tpl.options.map((opt, optIdx) => {
      // DAM-04: Beri risiko nyata apabila memilih nada jawaban keras/defensif (opsi ke-2 saat kalah)
      const isRiskyBlameOption =
        optIdx === 1 &&
        typeof enrichedContext.userGoals === 'number' &&
        typeof enrichedContext.opponentGoals === 'number' &&
        enrichedContext.userGoals < enrichedContext.opponentGoals;

      return {
        ...opt,
        label: fillText(opt.label),
        silentEffect: isRiskyBlameOption
          ? {
              ...opt.silentEffect,
              moraleDelta: Math.min(opt.silentEffect.moraleDelta ?? 0, -3),
            }
          : opt.silentEffect,
      };
    }),
  }));
}

// ============================================================================
// 4. VIEW-MODEL UX MOBILE 360PX (TMP-01, TMP-02, TMP-03, TMP-05)
// ============================================================================

/**
 * TMP-01: Meringkas daftar trait tanpa batas agar tidak mendorong tombol aksi di layar 360px
 */
export function formatCompactTraitBadgesFor360px(
  traitEntries?: ReadonlyArray<DynamicTrait | string> | null,
  maxVisible = 3
): CompactTraitListFor360px {
  const normalizedIds = extractNormalizedTraitIds(traitEntries);
  const objectFallbackById = new Map<string, DynamicTrait>();

  if (Array.isArray(traitEntries)) {
    for (const entry of traitEntries) {
      if (typeof entry === 'object' && entry !== null && entry.id) {
        const mappedId = LEGACY_TRAIT_ID_ALIAS[entry.id] ?? entry.id;
        if (!objectFallbackById.has(mappedId)) {
          objectFallbackById.set(mappedId, entry);
        }
      }
    }
  }

  const allBadges: CompactTraitBadgeViewModel[] = [];

  for (const id of normalizedIds) {
    const def = resolveUnifiedTraitDefinition(id);
    if (def) {
      allBadges.push({
        id: def.id,
        name: def.name,
        tierLabel: def.tier === 'RARE' ? 'Langka' : 'Biasa',
        polarity: def.polarity,
      });
    } else {
      const fallbackObj = objectFallbackById.get(id);
      if (fallbackObj) {
        allBadges.push({
          id,
          name: fallbackObj.name,
          tierLabel: 'Biasa',
          polarity: fallbackObj.polarity,
        });
      }
    }
  }

  // Prioritaskan trait Langka tampil lebih dulu
  allBadges.sort((a, b) => {
    if (a.tierLabel === b.tierLabel) return 0;
    return a.tierLabel === 'Langka' ? -1 : 1;
  });

  const visibleBadges = allBadges.slice(0, maxVisible);
  const hiddenCount = Math.max(0, allBadges.length - visibleBadges.length);

  return {
    visibleBadges,
    hiddenCount,
    allBadges,
  };
}

/**
 * TMP-05: Lencana status ketersediaan pemain di baris daftar pemilihan lineup
 */
export function formatPlayerLineupStatusBadge(
  player: DynastyPlayerEntity
): PlayerLineupStatusBadge {
  const injuryMatches = player.injuryMatchesRemaining ?? 0;
  if (injuryMatches > 0) {
    return {
      selectable: false,
      badgeText: `Cedera · ${injuryMatches} Laga`,
      tone: 'BLOCKED',
    };
  }

  const suspensionMatches =
    player.suspensionMatchesRemaining ?? player.suspendedMatchesRemaining ?? 0;
  if (suspensionMatches > 0) {
    return {
      selectable: false,
      badgeText: `Sanksi · ${suspensionMatches} Laga`,
      tone: 'BLOCKED',
    };
  }

  const stamina = Math.round(player.stamina ?? 100);
  if (stamina < FITNESS_THRESHOLDS.TIRED_MIN) {
    return {
      selectable: true,
      badgeText: `Kritis (${stamina}%)`,
      tone: 'WARNING',
    };
  }

  const seasonYellows = player.yellowCardsSeason ?? 0;
  if (seasonYellows > 0 && seasonYellows % 5 === 4) {
    return {
      selectable: true,
      badgeText: `${seasonYellows} Kartu Kuning`,
      tone: 'WARNING',
    };
  }

  if (stamina < FITNESS_THRESHOLDS.READY_MIN) {
    return {
      selectable: true,
      badgeText: `Lelah (${stamina}%)`,
      tone: 'WARNING',
    };
  }

  return {
    selectable: true,
    badgeText: `Bugar ${stamina}%`,
    tone: 'READY',
  };
}

/**
 * TMP-02: Menggabungkan seluruh informasi pasca-pertandingan ke dalam 1 paket hub terpadu
 */
export function buildStreamlinedPostMatchHub(params: {
  userClubName: string;
  opponentClubName: string;
  userGoals: number;
  opponentGoals: number;
  pressQuestions: ActivePressConferenceQuestion[];
  mediaArticles: CleanUiNewsItem[];
  flashEvents: CleanUiConditionalEvent[];
  choiceEvent: CleanUiConditionalEvent | null;
}): StreamlinedPostMatchHubPacket {
  const resultLabel: 'Menang' | 'Imbang' | 'Kalah' =
    params.userGoals > params.opponentGoals
      ? 'Menang'
      : params.userGoals < params.opponentGoals
        ? 'Kalah'
        : 'Imbang';

  return {
    headlineScore: `${params.userClubName} ${params.userGoals} - ${params.opponentGoals} ${params.opponentClubName}`,
    matchHeader: {
      userClubName: params.userClubName,
      opponentClubName: params.opponentClubName,
      userGoals: params.userGoals,
      opponentGoals: params.opponentGoals,
      resultLabel,
    },
    pressQuestions: params.pressQuestions,
    mediaArticles: params.mediaArticles.map((m) => ({
      ...m,
      headline: sanitizeDisplayTextSafe(m.headline),
      body: sanitizeDisplayTextSafe(m.body),
    })),
    flashEvents: params.flashEvents.map((ev) => ({
      ...ev,
      title: sanitizeDisplayTextSafe(ev.title),
      renderedDescription: sanitizeDisplayTextSafe(ev.renderedDescription),
    })),
    choiceEvent: params.choiceEvent
      ? {
          ...params.choiceEvent,
          title: sanitizeDisplayTextSafe(params.choiceEvent.title),
          renderedDescription: sanitizeDisplayTextSafe(
            params.choiceEvent.renderedDescription
          ),
          options: params.choiceEvent.options?.map((o) => ({
            ...o,
            label: sanitizeDisplayTextSafe(o.label),
          })),
        }
      : null,
  };
}
