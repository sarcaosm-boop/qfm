// ============================================================================
// TAHAP PERBAIKAN 1B: VAR GOAL ROLLBACK MOMENTUM SYNC (HUB-01) &
//                     UNIVERSAL INJURY/SUSPENSION COUNTDOWN (BUG-02)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/varMomentumAndMedicalFix.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import {
  generateLiveCommentaryEvent,
  LiveMatchMomentumState,
  MatchCommentaryEventType,
} from '../data/matchCommentary100Engine';
import {
  evaluateVarReviewIncident,
  InMatchDisciplineAndMedicalState,
} from './matchDisciplineVarTouchlineEngine';

export interface GoalPreVarSnapshot {
  userGoalsBefore: number;
  opponentGoalsBefore: number;
  momentumBefore: LiveMatchMomentumState;
}

export interface GoalWithVarResolutionResult {
  goalConfirmed: boolean;
  finalUserGoals: number;
  finalOpponentGoals: number;
  finalMomentumState: LiveMatchMomentumState;
  tickerLines: string[];
  hadVarCheck: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * 1. PENYELESAIAN GOL + SINKRONISASI ROLLBACK MOMENTUM SAAT VAR MEMBATALKAN GOL (HUB-01)
 * Mencegah kebocoran lonjakan momentum (+11..+15) apabila gol dibatalkan oleh VAR.
 */
export function resolveGoalAttemptWithVarSync(params: {
  minute: number;
  isUserTeamGoal: boolean;
  goalEventType: Extract<
    MatchCommentaryEventType,
    'GOAL_OPEN_PLAY' | 'GOAL_SET_PIECE'
  >;
  userTeamName: string;
  opponentTeamName: string;
  scorerName: string;
  assisterName?: string;
  currentUserGoals: number;
  currentOpponentGoals: number;
  momentumState: LiveMatchMomentumState;
  triggerVarCheck: boolean;
  varRandomRoll: number; // 0 - 1
}): GoalWithVarResolutionResult {
  const {
    minute,
    isUserTeamGoal,
    goalEventType,
    userTeamName,
    opponentTeamName,
    scorerName,
    assisterName,
    currentUserGoals,
    currentOpponentGoals,
    momentumState,
    triggerVarCheck,
    varRandomRoll,
  } = params;

  // Simpan snapshot mutlak sebelum gol dan komentar gol dieksekusi
  const preGoalSnapshot: GoalPreVarSnapshot = {
    userGoalsBefore: currentUserGoals,
    opponentGoalsBefore: currentOpponentGoals,
    momentumBefore: {
      userMomentum: momentumState.userMomentum,
      stadiumEnergy: momentumState.stadiumEnergy,
      opponentComposure: momentumState.opponentComposure,
      usedTemplateIds: [...momentumState.usedTemplateIds],
    },
  };

  const tentativeUserGoals = currentUserGoals + (isUserTeamGoal ? 1 : 0);
  const tentativeOpponentGoals =
    currentOpponentGoals + (isUserTeamGoal ? 0 : 1);
  const tentativeScoreText = `${tentativeUserGoals}-${tentativeOpponentGoals}`;

  // Bangkitkan komentar gol tentatif
  const goalCommentary = generateLiveCommentaryEvent({
    minute,
    eventType: goalEventType,
    isUserTeamAction: isUserTeamGoal,
    teamName: userTeamName,
    opponentName: opponentTeamName,
    primaryPlayerName: scorerName,
    secondaryPlayerName: assisterName,
    scoreText: tentativeScoreText,
    momentumState: preGoalSnapshot.momentumBefore,
  });

  // Jika tidak ada tinjauan VAR, sahkan gol beserta momentumnya
  if (!triggerVarCheck) {
    return {
      goalConfirmed: true,
      finalUserGoals: tentativeUserGoals,
      finalOpponentGoals: tentativeOpponentGoals,
      finalMomentumState: goalCommentary.nextMomentumState,
      tickerLines: [goalCommentary.line.text],
      hadVarCheck: false,
    };
  }

  // Jalankan tinjauan VAR
  const originalScoreText = `${preGoalSnapshot.userGoalsBefore}-${preGoalSnapshot.opponentGoalsBefore}`;
  const attackingTeamName = isUserTeamGoal ? userTeamName : opponentTeamName;

  const varReview = evaluateVarReviewIncident({
    minute,
    incidentContext: 'BORDERLINE_GOAL',
    attackingTeamName,
    scorerOrPlayerName: scorerName,
    currentScoreText: originalScoreText,
    randomRoll: varRandomRoll,
  });

  // KASUS A: GOL SAH SETELAH CEK VAR
  if (!varReview.goalCancelled) {
    const polarity = isUserTeamGoal ? 1 : -1;
    const confirmedMomentum: LiveMatchMomentumState = {
      ...goalCommentary.nextMomentumState,
      userMomentum: clamp(
        goalCommentary.nextMomentumState.userMomentum +
          varReview.silentMomentumDelta * polarity,
        -50,
        50
      ),
    };

    return {
      goalConfirmed: true,
      finalUserGoals: tentativeUserGoals,
      finalOpponentGoals: tentativeOpponentGoals,
      finalMomentumState: confirmedMomentum,
      tickerLines: [
        goalCommentary.line.text,
        varReview.checkTickerText,
        varReview.verdictTickerText,
      ],
      hadVarCheck: true,
    };
  }

  // KASUS B: GOL DIANULIR VAR -> TARIK KEMBALI (ROLLBACK) MOMENTUM GOL TENTATIF
  const polarity = isUserTeamGoal ? 1 : -1;
  const rolledBackMomentum: LiveMatchMomentumState = {
    userMomentum: clamp(
      preGoalSnapshot.momentumBefore.userMomentum +
        varReview.silentMomentumDelta * polarity,
      -50,
      50
    ),
    stadiumEnergy: clamp(
      preGoalSnapshot.momentumBefore.stadiumEnergy - 3 * polarity,
      15,
      100
    ),
    opponentComposure: clamp(
      preGoalSnapshot.momentumBefore.opponentComposure + 4 * polarity,
      20,
      100
    ),
    usedTemplateIds: [...goalCommentary.nextMomentumState.usedTemplateIds],
  };

  return {
    goalConfirmed: false,
    finalUserGoals: preGoalSnapshot.userGoalsBefore,
    finalOpponentGoals: preGoalSnapshot.opponentGoalsBefore,
    finalMomentumState: rolledBackMomentum,
    tickerLines: [
      goalCommentary.line.text,
      varReview.checkTickerText,
      varReview.verdictTickerText,
    ],
    hadVarCheck: true,
  };
}

/**
 * 2. HITUNG MUNDUR UNIVERSAL CEDERA & SANKSI KARTU (BUG-02)
 * Berjalan konsisten pada:
 *  - Laga langsung (live match)
 *  - Laga simulasi cepat (instant sim tanpa object matchDisciplineState)
 *  - Pekan jeda kompetisi (off-week: cedera pulih 1 pekan, sanksi laga resmi menunggu laga resmi)
 */
export function advanceUniversalRecoveryAndSuspensions(params: {
  club: ClubEntity;
  officialMatchPlayedThisWeek: boolean;
  matchDisciplineState?: InMatchDisciplineAndMedicalState;
}): ClubEntity {
  const { club, officialMatchPlayedThisWeek, matchDisciplineState } = params;

  const bookedSet = new Set(
    matchDisciplineState?.userYellowCardPlayerIds ?? []
  );
  const redSet = new Set(matchDisciplineState?.userRedCardPlayerIds ?? []);
  const newInjuryMap = new Map(
    (matchDisciplineState?.newInjuriesInMatch ?? []).map((i) => [
      i.playerId,
      i,
    ])
  );
  const newSuspensionMap = new Map(
    (matchDisciplineState?.newSuspensionsInMatch ?? []).map((s) => [
      s.playerId,
      s,
    ])
  );

  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    // 1. Cedera medis selalu pulih 1 unit setiap pergantian pekan maupun pertandingan
    let nextInjury = Math.max(0, (p.injuryMatchesRemaining ?? 0) - 1);
    let nextInjuryLabel = nextInjury > 0 ? p.injuryLabel : undefined;

    // 2. Sanksi kartu berkurang 1 setiap kali tim menjalani pertandingan resmi (live maupun instan)
    const prevSuspension =
      p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0;
    let nextSuspension = officialMatchPlayedThisWeek
      ? Math.max(0, prevSuspension - 1)
      : prevSuspension;

    // 3. Terapkan cedera baru jika terjadi di pertandingan ini
    const freshInjury = newInjuryMap.get(p.id);
    if (freshInjury) {
      nextInjury = freshInjury.matchesRemaining;
      nextInjuryLabel = freshInjury.injuryLabel;
    }

    // 4. Perbarui catatan kartu musim & sanksi baru dari pertandingan ini
    const prevYellows = p.yellowCardsSeason ?? p.yellowCardsAccumulated ?? 0;
    const nextYellows = prevYellows + (bookedSet.has(p.id) ? 1 : 0);
    const nextReds = (p.redCardsSeason ?? 0) + (redSet.has(p.id) ? 1 : 0);

    const freshSuspension = newSuspensionMap.get(p.id);
    if (freshSuspension) {
      nextSuspension = Math.max(
        nextSuspension,
        freshSuspension.matchesRemaining
      );
    }

    return {
      ...p,
      injuryMatchesRemaining: nextInjury,
      injuryLabel: nextInjuryLabel,
      suspendedMatchesRemaining: nextSuspension,
      suspensionMatchesRemaining: nextSuspension,
      yellowCardsAccumulated: nextYellows,
      yellowCardsSeason: nextYellows,
      redCardsSeason: nextReds,
    };
  };

  // Larangan mendampingi tim (touchline ban) pelatih berkurang 1 setiap pertandingan resmi
  const existingCoachBan = officialMatchPlayedThisWeek
    ? Math.max(0, (club.coach?.touchlineBanRemaining ?? 0) - 1)
    : club.coach?.touchlineBanRemaining ?? 0;

  const nextCoachBan = matchDisciplineState?.managerSentOffInMatch
    ? Math.max(1, existingCoachBan)
    : existingCoachBan;

  return {
    ...club,
    coach: club.coach
      ? {
          ...club.coach,
          touchlineBanRemaining: nextCoachBan,
        }
      : club.coach,
    roster: club.roster.map(updatePlayer),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(updatePlayer),
  };
}
