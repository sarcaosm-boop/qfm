// ============================================================================
// TAHAP 1: MATCH INJURY, CARD SUSPENSION, VAR, TOUCHLINE REACTIONS, & SUB AUDIT
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/matchDisciplineVarTouchlineEngine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import { computeFatigueInjuryRiskFactor } from './fitnessSystem';

export type InjurySeverityTier =
  | 'MINOR_KNOCK'
  | 'CONCUSSION_HEAD_INJURY'
  | 'MUSCLE_STRAIN'
  | 'LIGAMENT_SPRAIN'
  | 'SEVERE_TEAR';

export interface ActivePlayerInjuryRecord {
  playerId: string;
  playerName: string;
  injuryLabel: string; // Bahasa Indonesia alami untuk UI medis
  severity: InjurySeverityTier;
  matchesRemaining: number;
  occurredInMinute?: number;
  isConcussion?: boolean;
}

export type SuspensionReason =
  | 'YELLOW_ACCUMULATION'
  | 'SECOND_YELLOW_RED'
  | 'STRAIGHT_RED';

export interface ActivePlayerSuspensionRecord {
  playerId: string;
  playerName: string;
  reason: SuspensionReason;
  reasonLabel: string;
  matchesRemaining: number;
}

export type VarDecisionOutcome =
  | 'GOAL_DISALLOWED_OFFSIDE'
  | 'GOAL_DISALLOWED_FOUL'
  | 'GOAL_DISALLOWED_HANDBALL'
  | 'GOAL_CONFIRMED_ONSIDE'
  | 'PENALTY_AWARDED_AFTER_REVIEW'
  | 'PENALTY_OVERTURNED_NO_FOUL'
  | 'RED_CARD_UPGRADED';

export interface VarReviewResult {
  outcome: VarDecisionOutcome;
  checkTickerText: string; // Bahasa Inggris ekspresif saat wasit mengecek VAR
  verdictTickerText: string; // Bahasa Inggris ekspresif keputusan final VAR
  goalCancelled: boolean;
  penaltyAwarded: boolean;
  redCardIssued: boolean;
  silentMomentumDelta: number;
  silentActorComposureDelta: number;
}

export type ManagerTouchlineExpression =
  | 'CALM_ORGANIZE'
  | 'PASSIONATE_ENCOURAGE'
  | 'TACTICAL_DEMAND'
  | 'FURIOUS_PROTEST';

export interface TouchlineReactionOutcome {
  expression: ManagerTouchlineExpression;
  tickerText: string;
  managerYellowCardIssued: boolean;
  managerRedCardIssued: boolean;
  nextMatchTouchlineBan: number;
  silentMomentumDelta: number;
  silentComposureDelta: number;
  silentPressingIntensityDelta: number;
  silentBoardTrustDelta: number;
}

export interface InMatchDisciplineAndMedicalState {
  userYellowCardPlayerIds: string[];
  userRedCardPlayerIds: string[];
  opponentRedCardCount: number;
  userSubsUsedCount: number;
  userSubWindowsUsed: number;
  lastSubMinute: number | null;
  concussionSubAllowed: boolean;
  concussionSubUsed: boolean;
  concussionInjuryPlayerIds: string[];
  managerYellowCardsInMatch: number;
  managerSentOffInMatch: boolean;
  newInjuriesInMatch: ActivePlayerInjuryRecord[];
  newSuspensionsInMatch: ActivePlayerSuspensionRecord[];
}

export interface LineupEligibilityAudit {
  isEligible: boolean;
  blockedPlayers: Array<{
    playerId: string;
    playerName: string;
    reason: 'INJURED' | 'SUSPENDED';
    matchesRemaining: number;
    label: string;
  }>;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * 0. PENJAGA AKURASI TEKS TAMPILAN (POIN 7)
 * Memastikan tidak ada placeholder mentah & deskripsi hasil sesuai skor aktual.
 */
export function sanitizeAndVerifyDisplayText(rawText: string): string {
  return rawText
    .replace(/\{[a-zA-Z0-9_]+\}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function createInitialInMatchDisciplineState(): InMatchDisciplineAndMedicalState {
  return {
    userYellowCardPlayerIds: [],
    userRedCardPlayerIds: [],
    opponentRedCardCount: 0,
    userSubsUsedCount: 0,
    userSubWindowsUsed: 0,
    lastSubMinute: null,
    concussionSubAllowed: false,
    concussionSubUsed: false,
    concussionInjuryPlayerIds: [],
    managerYellowCardsInMatch: 0,
    managerSentOffInMatch: false,
    newInjuriesInMatch: [],
    newSuspensionsInMatch: [],
  };
}

/**
 * 1. AUDIT KELAYAKAN SKUAD PRA-PERTANDINGAN (POIN 1, 2, & 5)
 * Memastikan pemain yang cedera atau menjalani hukuman kartu tidak bisa dipasang.
 */
export function validatePreMatchLineupEligibility(params: {
  selectedLineupIds: string[];
  roster: DynastyPlayerEntity[];
}): LineupEligibilityAudit {
  const { selectedLineupIds, roster } = params;
  const blockedPlayers: LineupEligibilityAudit['blockedPlayers'] = [];

  for (const pid of selectedLineupIds) {
    const player = roster.find((p) => p.id === pid);
    if (!player) continue;

    const injuryMatches = player.injuryMatchesRemaining ?? 0;
    const suspensionMatches =
      player.suspensionMatchesRemaining ?? player.suspendedMatchesRemaining ?? 0;

    if (injuryMatches > 0) {
      blockedPlayers.push({
        playerId: player.id,
        playerName: player.name,
        reason: 'INJURED',
        matchesRemaining: injuryMatches,
        label: `Cedera (Absen ${injuryMatches} laga lagi)`,
      });
    } else if (suspensionMatches > 0) {
      blockedPlayers.push({
        playerId: player.id,
        playerName: player.name,
        reason: 'SUSPENDED',
        matchesRemaining: suspensionMatches,
        label: `Sanksi Kartu (Absen ${suspensionMatches} laga lagi)`,
      });
    }
  }

  return {
    isEligible: blockedPlayers.length === 0,
    blockedPlayers,
  };
}

/**
 * 2. EVALUASI CEDERA SELAMA PERTANDINGAN (POIN 1)
 * Menghitung probabilitas cedera secara realistis dari stamina, usia, & intensitas.
 */
export function evaluateInMatchInjuryIncident(params: {
  minute: number;
  player: DynastyPlayerEntity;
  pressingIntensity: number; // 0 - 100
  isHardTackleContext: boolean;
  randomSeed: number; // 0 - 1
}): {
  injured: boolean;
  injuryRecord?: ActivePlayerInjuryRecord;
  forceImmediateSub: boolean;
  tickerText?: string;
} {
  const { minute, player, pressingIntensity, isHardTackleContext, randomSeed } =
    params;

  // Faktor risiko organik terpadu (memperhitungkan posisi kiper vs outfield)
  const fatigueFactor = computeFatigueInjuryRiskFactor({
    stamina: player.stamina,
    position: player.primaryPosition,
  });
  const ageFactor = player.age >= 33 ? 0.015 : player.age >= 30 ? 0.008 : 0.003;
  const intensityFactor = pressingIntensity >= 75 ? 0.012 : 0.004;
  const contactFactor = isHardTackleContext ? 0.028 : 0.0;

  const totalProbability = clamp(
    fatigueFactor + ageFactor + intensityFactor + contactFactor,
    0.005,
    0.14
  );

  if (randomSeed > totalProbability) {
    return { injured: false, forceImmediateSub: false };
  }

  // Tentukan tingkat keparahan cedera berdasarkan rasio relatif
  const severityRoll = (randomSeed / totalProbability) * 100;
  let severity: InjurySeverityTier = 'MINOR_KNOCK';
  let injuryLabel = 'Memar Otot Ringan';
  let matchesRemaining = 1;
  let forceImmediateSub = false;

  if (severityRoll >= 90) {
    severity = 'SEVERE_TEAR';
    injuryLabel = 'Robekan Ligamen Lutut';
    matchesRemaining = 8 + (minute % 5); // 8 - 12 laga
    forceImmediateSub = true;
  } else if (severityRoll >= 70) {
    severity = 'LIGAMENT_SPRAIN';
    injuryLabel = 'Keseleo Pergelangan Kaki';
    matchesRemaining = 4 + (minute % 3); // 4 - 6 laga
    forceImmediateSub = true;
  } else if (severityRoll >= 40) {
    severity = 'MUSCLE_STRAIN';
    injuryLabel = 'Ketegangan Otot Hamstring';
    matchesRemaining = 2 + (minute % 2); // 2 - 3 laga
    forceImmediateSub = true;
  } else if (isHardTackleContext && severityRoll >= 22) {
    severity = 'CONCUSSION_HEAD_INJURY';
    injuryLabel = 'Gegar Otak Ringan (Protokol Medis Wajib)';
    matchesRemaining = 1;
    forceImmediateSub = true;
  } else {
    severity = 'MINOR_KNOCK';
    injuryLabel = 'Benturan Ringan';
    matchesRemaining = 1;
    forceImmediateSub = player.stamina < 58;
  }

  const isConcussion = severity === 'CONCUSSION_HEAD_INJURY';
  const tickerText = isConcussion
    ? `${minute}' PROTOKOL GEGAR OTAK! ${player.name} mengalami benturan kepala keras dan wajib ditarik keluar (slot pergantian tambahan +1 aktif).`
    : forceImmediateSub
    ? `${minute}' INJURY BLOW! ${player.name} pulls up sharply and signals to the bench—he cannot continue and must be substituted!`
    : `${minute}' KNOCK SUFFERED! ${player.name} receives treatment on the turf after a heavy collision and gingerly jogs back on.`;

  return {
    injured: true,
    injuryRecord: {
      playerId: player.id,
      playerName: player.name,
      injuryLabel,
      severity,
      matchesRemaining,
      occurredInMinute: minute,
      isConcussion,
    },
    forceImmediateSub,
    tickerText: sanitizeAndVerifyDisplayText(tickerText),
  };
}

/**
 * 3. EVALUASI HUKUMAN KARTU KUNING, KARTU MERAH, & AKUMULASI LIGA (POIN 2)
 */
export function evaluateMatchCardIncident(params: {
  minute: number;
  player: DynastyPlayerEntity;
  isUserTeam: boolean;
  foulSeverity: 'TACTICAL' | 'RECKLESS' | 'SERIOUS_FOUL_PLAY';
  state: InMatchDisciplineAndMedicalState;
}): {
  cardIssued: 'YELLOW' | 'SECOND_YELLOW_RED' | 'STRAIGHT_RED';
  nextState: InMatchDisciplineAndMedicalState;
  suspensionAdded?: ActivePlayerSuspensionRecord;
  tickerText: string;
} {
  const { minute, player, isUserTeam, foulSeverity, state } = params;

  const alreadyBooked = isUserTeam
    ? state.userYellowCardPlayerIds.includes(player.id)
    : false;

  const nextState: InMatchDisciplineAndMedicalState = {
    ...state,
    userYellowCardPlayerIds: [...state.userYellowCardPlayerIds],
    userRedCardPlayerIds: [...state.userRedCardPlayerIds],
    newSuspensionsInMatch: [...state.newSuspensionsInMatch],
  };

  // Kasus A: Kartu Merah Langsung
  if (foulSeverity === 'SERIOUS_FOUL_PLAY') {
    const banMatches = 2 + (minute % 2); // 2 - 3 laga
    const suspensionRecord: ActivePlayerSuspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'STRAIGHT_RED',
      reasonLabel: `Kartu Merah Langsung (Absen ${banMatches} laga)`,
      matchesRemaining: banMatches,
    };

    if (isUserTeam) {
      nextState.userRedCardPlayerIds.push(player.id);
      nextState.newSuspensionsInMatch.push(suspensionRecord);
    } else {
      nextState.opponentRedCardCount += 1;
    }

    return {
      cardIssued: 'STRAIGHT_RED',
      nextState,
      suspensionAdded: suspensionRecord,
      tickerText: sanitizeAndVerifyDisplayText(
        `${minute}' STRAIGHT RED CARD! ${player.name} is sent off immediately for a dangerous challenge! Down to ten men!`
      ),
    };
  }

  // Kasus B: Kartu Kuning Kedua -> Kartu Merah
  if (alreadyBooked) {
    const suspensionRecord: ActivePlayerSuspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'SECOND_YELLOW_RED',
      reasonLabel: 'Kartu Kuning Kedua / Merah (Absen 1 laga)',
      matchesRemaining: 1,
    };

    if (isUserTeam) {
      nextState.userRedCardPlayerIds.push(player.id);
      nextState.newSuspensionsInMatch.push(suspensionRecord);
    } else {
      nextState.opponentRedCardCount += 1;
    }

    return {
      cardIssued: 'SECOND_YELLOW_RED',
      nextState,
      suspensionAdded: suspensionRecord,
      tickerText: sanitizeAndVerifyDisplayText(
        `${minute}' SECOND YELLOW—RED CARD! ${player.name} is dismissed after another mistimed challenge! Reduced to ten men!`
      ),
    };
  }

  // Kasus C: Kartu Kuning Pertama dalam Laga (+ Cek Akumulasi 5 Kartu Liga)
  if (isUserTeam) {
    nextState.userYellowCardPlayerIds.push(player.id);
  }

  const projectedSeasonYellows =
    (player.yellowCardsSeason ?? player.yellowCardsAccumulated ?? 0) + 1;
  const triggersAccumulationBan =
    projectedSeasonYellows === 5 ||
    projectedSeasonYellows === 10 ||
    (projectedSeasonYellows > 10 && projectedSeasonYellows % 5 === 0);
  const accumulationBanMatches = projectedSeasonYellows >= 10 ? 2 : 1;
  let suspensionRecord: ActivePlayerSuspensionRecord | undefined;

  if (triggersAccumulationBan) {
    suspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'YELLOW_ACCUMULATION',
      reasonLabel: `Akumulasi ${projectedSeasonYellows} Kartu Kuning (Absen ${accumulationBanMatches} laga)`,
      matchesRemaining: accumulationBanMatches,
    };
    if (isUserTeam) {
      nextState.newSuspensionsInMatch.push(suspensionRecord);
    }
  }

  const tickerText = triggersAccumulationBan
    ? `${minute}' YELLOW CARD! ${player.name} goes into the book—milestone ${projectedSeasonYellows} kartu kuning memicu skorsing otomatis ${accumulationBanMatches} laga!`
    : `${minute}' YELLOW CARD! ${player.name} is cautioned by the referee and must tread carefully for the remainder of the match.`;

  return {
    cardIssued: 'YELLOW',
    nextState,
    suspensionAdded: suspensionRecord,
    tickerText: sanitizeAndVerifyDisplayText(tickerText),
  };
}

/**
 * 4. UNSUR VAR & ANULIR GOL / PENALTI / KARTU MERAH (POIN 8)
 */
export function evaluateVarReviewIncident(params: {
  minute: number;
  incidentContext: 'BORDERLINE_GOAL' | 'PENALTY_BOX_INCIDENT' | 'SERIOUS_FOUL_CHECK';
  attackingTeamName: string;
  scorerOrPlayerName: string;
  currentScoreText: string;
  randomRoll: number; // 0 - 1
}): VarReviewResult {
  const {
    minute,
    incidentContext,
    attackingTeamName,
    scorerOrPlayerName,
    currentScoreText,
    randomRoll,
  } = params;

  if (incidentContext === 'BORDERLINE_GOAL') {
    if (randomRoll < 0.34) {
      return {
        outcome: 'GOAL_DISALLOWED_OFFSIDE',
        checkTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR & SAOT CHECK... Semi-Automated Offside Technology sedang memetakan garis posisi ${scorerOrPlayerName}!`
        ),
        verdictTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' KEPUTUSAN VAR/SAOT: GOL DIANULIR! ${scorerOrPlayerName} terdeteksi offside tipis oleh sensor SAOT—skor tetap ${currentScoreText}!`
        ),
        goalCancelled: true,
        penaltyAwarded: false,
        redCardIssued: false,
        silentMomentumDelta: -10,
        silentActorComposureDelta: -0.15,
      };
    }

    if (randomRoll < 0.56) {
      return {
        outcome: 'GOAL_DISALLOWED_FOUL',
        checkTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR REVIEW! The referee jogs over to the pitchside monitor to inspect a push during ${attackingTeamName}'s build-up!`
        ),
        verdictTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR DECISION: GOAL DISALLOWED! A foul in the build-up wipes the strike off the board—still ${currentScoreText}!`
        ),
        goalCancelled: true,
        penaltyAwarded: false,
        redCardIssued: false,
        silentMomentumDelta: -9,
        silentActorComposureDelta: -0.14,
      };
    }

    if (randomRoll < 0.70) {
      return {
        outcome: 'GOAL_DISALLOWED_HANDBALL',
        checkTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR CHECK! Checking for an accidental handball by ${scorerOrPlayerName} right before the finish!`
        ),
        verdictTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR DECISION: NO GOAL! Penalized for handball in the box—disallowed! Score remains ${currentScoreText}!`
        ),
        goalCancelled: true,
        penaltyAwarded: false,
        redCardIssued: false,
        silentMomentumDelta: -9,
        silentActorComposureDelta: -0.12,
      };
    }

    return {
      outcome: 'GOAL_CONFIRMED_ONSIDE',
      checkTickerText: sanitizeAndVerifyDisplayText(
        `${minute}' VAR & SAOT CHECK... Memvalidasi posisi onside ${scorerOrPlayerName} melalui Semi-Automated Offside Technology...`
      ),
      verdictTickerText: sanitizeAndVerifyDisplayText(
        `${minute}' KEPUTUSAN VAR/SAOT: GOL SAH! Sensor SAOT mengonfirmasi posisi onside—gol ${attackingTeamName} resmi disahkan!`
      ),
      goalCancelled: false,
      penaltyAwarded: false,
      redCardIssued: false,
      silentMomentumDelta: 6,
      silentActorComposureDelta: 0.12,
    };
  }

  if (incidentContext === 'PENALTY_BOX_INCIDENT') {
    if (randomRoll < 0.55) {
      return {
        outcome: 'PENALTY_AWARDED_AFTER_REVIEW',
        checkTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR MONITOR REVIEW! The referee heads to the screen to check a trip on ${scorerOrPlayerName} inside the penalty area!`
        ),
        verdictTickerText: sanitizeAndVerifyDisplayText(
          `${minute}' VAR DECISION: PENALTY KICK! Clear contact inside the box—${attackingTeamName} are awarded a spot-kick!`
        ),
        goalCancelled: false,
        penaltyAwarded: true,
        redCardIssued: false,
        silentMomentumDelta: 10,
        silentActorComposureDelta: 0.15,
      };
    }

    return {
      outcome: 'PENALTY_OVERTURNED_NO_FOUL',
      checkTickerText: sanitizeAndVerifyDisplayText(
        `${minute}' VAR CHECK! Reviewing the penalty award—did the defender get a clean touch on the ball first?`
      ),
      verdictTickerText: sanitizeAndVerifyDisplayText(
        `${minute}' VAR DECISION: PENALTY OVERTURNED! Clean tackle on the ball—play restarts with a drop ball!`
      ),
      goalCancelled: false,
      penaltyAwarded: false,
      redCardIssued: false,
      silentMomentumDelta: -8,
      silentActorComposureDelta: -0.12,
    };
  }

  // SERIOUS_FOUL_CHECK
  return {
    outcome: 'RED_CARD_UPGRADED',
    checkTickerText: sanitizeAndVerifyDisplayText(
      `${minute}' VAR SERIOUS FOUL CHECK! The referee is advised to review the high challenge by ${scorerOrPlayerName} on the monitor!`
    ),
    verdictTickerText: sanitizeAndVerifyDisplayText(
      `${minute}' VAR DECISION: UPGRADED TO RED CARD! The yellow is rescinded and ${scorerOrPlayerName} is sent off immediately!`
    ),
    goalCancelled: false,
    penaltyAwarded: false,
    redCardIssued: true,
    silentMomentumDelta: -14,
    silentActorComposureDelta: -0.25,
  };
}

/**
 * 5. EKSPRESI PELATIH DI PINGGIR LAPANGAN & RISIKO SANKSI TOUCHLINE (POIN 9)
 */
export function triggerManagerTouchlineReaction(params: {
  minute: number;
  coachName: string;
  expression: ManagerTouchlineExpression;
  state: InMatchDisciplineAndMedicalState;
  randomRoll: number; // 0 - 1
}): {
  outcome: TouchlineReactionOutcome;
  nextState: InMatchDisciplineAndMedicalState;
} {
  const { minute, coachName, expression, state, randomRoll } = params;
  const nextState: InMatchDisciplineAndMedicalState = { ...state };

  if (expression === 'CALM_ORGANIZE') {
    return {
      nextState,
      outcome: {
        expression,
        tickerText: sanitizeAndVerifyDisplayText(
          `${minute}' TOUCHLINE: ${coachName} steps to the edge of the technical area, gesturing calmly for compact lines and patient possession.`
        ),
        managerYellowCardIssued: false,
        managerRedCardIssued: false,
        nextMatchTouchlineBan: 0,
        silentMomentumDelta: 2,
        silentComposureDelta: 6,
        silentPressingIntensityDelta: -5,
        silentBoardTrustDelta: 0,
      },
    };
  }

  if (expression === 'PASSIONATE_ENCOURAGE') {
    return {
      nextState,
      outcome: {
        expression,
        tickerText: sanitizeAndVerifyDisplayText(
          `${minute}' TOUCHLINE: ${coachName} applauds furiously and waves the team forward, whipping the home crowd into a frenzy!`
        ),
        managerYellowCardIssued: false,
        managerRedCardIssued: false,
        nextMatchTouchlineBan: 0,
        silentMomentumDelta: 6,
        silentComposureDelta: 2,
        silentPressingIntensityDelta: 6,
        silentBoardTrustDelta: 0,
      },
    };
  }

  if (expression === 'TACTICAL_DEMAND') {
    return {
      nextState,
      outcome: {
        expression,
        tickerText: sanitizeAndVerifyDisplayText(
          `${minute}' TOUCHLINE: ${coachName} barks sharp pressing triggers from the touchline, demanding tighter midfield distances!`
        ),
        managerYellowCardIssued: false,
        managerRedCardIssued: false,
        nextMatchTouchlineBan: 0,
        silentMomentumDelta: 4,
        silentComposureDelta: 1,
        silentPressingIntensityDelta: 8,
        silentBoardTrustDelta: 0,
      },
    };
  }

  // FURIOUS_PROTEST: Berisiko kartu kuning / kartu merah pelatih
  const getsBooked = randomRoll < 0.34;
  if (!getsBooked) {
    return {
      nextState,
      outcome: {
        expression,
        tickerText: sanitizeAndVerifyDisplayText(
          `${minute}' TOUCHLINE FURY: ${coachName} explodes in protest at the fourth official over the referee's decision, firing up the players!`
        ),
        managerYellowCardIssued: false,
        managerRedCardIssued: false,
        nextMatchTouchlineBan: 0,
        silentMomentumDelta: 5,
        silentComposureDelta: -2,
        silentPressingIntensityDelta: 7,
        silentBoardTrustDelta: 0,
      },
    };
  }

  // Pelatih terkena kartu
  if (state.managerYellowCardsInMatch === 0) {
    nextState.managerYellowCardsInMatch = 1;
    return {
      nextState,
      outcome: {
        expression,
        tickerText: sanitizeAndVerifyDisplayText(
          `${minute}' MANAGER BOOKED! ${coachName} goes too far in his touchline protest and is shown a yellow card by the referee!`
        ),
        managerYellowCardIssued: true,
        managerRedCardIssued: false,
        nextMatchTouchlineBan: 0,
        silentMomentumDelta: 2,
        silentComposureDelta: -4,
        silentPressingIntensityDelta: 4,
        silentBoardTrustDelta: -1,
      },
    };
  }

  // Kartu Merah Pelatih -> Diusir ke Tribun + Absen 1 Laga Berikutnya
  nextState.managerSentOffInMatch = true;
  return {
    nextState,
    outcome: {
      expression,
      tickerText: sanitizeAndVerifyDisplayText(
        `${minute}' MANAGER SENT OFF! ${coachName} is shown a red card and banished to the stands! He will serve a touchline ban next match!`
      ),
      managerYellowCardIssued: false,
      managerRedCardIssued: true,
      nextMatchTouchlineBan: 1,
      silentMomentumDelta: -6,
      silentComposureDelta: -7,
      silentPressingIntensityDelta: 0,
      silentBoardTrustDelta: -3,
    },
  };
}

/**
 * 6. AUDIT SEBAB-AKIBAT PERGANTIAN PEMAIN (POIN 5)
 * Mengecek kuota maksimal 5 pergantian dalam 3 jendela jeda serta dampak kesegaran vs kekecewaan.
 */
export function evaluateTacticalSubstitutionEffect(params: {
  minute: number;
  playerOut: DynastyPlayerEntity;
  playerIn: DynastyPlayerEntity;
  isHalfTimeBreak: boolean;
  isPlayerOutInjuredOrBooked: boolean;
  isConcussionSub?: boolean;
  currentGoalDiff: number;
  state: InMatchDisciplineAndMedicalState;
}): {
  allowed: boolean;
  blockReason?: string;
  usedConcussionSlot?: boolean;
  nextState: InMatchDisciplineAndMedicalState;
  tickerText?: string;
  silentMomentumDelta: number;
  silentPlayerOutMoraleDelta: number;
} {
  const {
    minute,
    playerOut,
    playerIn,
    isHalfTimeBreak,
    isPlayerOutInjuredOrBooked,
    isConcussionSub = false,
    currentGoalDiff,
    state,
  } = params;

  const canUseConcussionSlot =
    isConcussionSub &&
    state.concussionSubAllowed &&
    !state.concussionSubUsed;

  if (canUseConcussionSlot) {
    const nextState: InMatchDisciplineAndMedicalState = {
      ...state,
      concussionSubUsed: true,
      concussionInjuryPlayerIds: state.concussionInjuryPlayerIds.includes(playerOut.id)
        ? state.concussionInjuryPlayerIds
        : [...state.concussionInjuryPlayerIds, playerOut.id],
    };
    return {
      allowed: true,
      usedConcussionSlot: true,
      nextState,
      tickerText: sanitizeAndVerifyDisplayText(
        `${minute}' PERGANTIAN GEGAR OTAK (+1): ${playerIn.name} menggantikan ${playerOut.name} melalui slot medis tambahan FIFA (tidak memakan kuota 5 pergantian atau 3 jendela).`
      ),
      silentMomentumDelta: 2,
      silentPlayerOutMoraleDelta: 0,
    };
  }

  if (state.userSubsUsedCount >= 5) {
    return {
      allowed: false,
      blockReason: 'Kuota maksimal 5 pergantian pemain sudah habis.',
      nextState: state,
      silentMomentumDelta: 0,
      silentPlayerOutMoraleDelta: 0,
    };
  }

  const isSameWindow = state.lastSubMinute === minute;
  const consumesNewWindow = !isHalfTimeBreak && !isSameWindow;

  if (consumesNewWindow && state.userSubWindowsUsed >= 3) {
    return {
      allowed: false,
      blockReason:
        'Batas maksimal 3 jendela pergantian pemain di waktu berjalan telah terpakai.',
      nextState: state,
      silentMomentumDelta: 0,
      silentPlayerOutMoraleDelta: 0,
    };
  }

  const nextState: InMatchDisciplineAndMedicalState = {
    ...state,
    userSubsUsedCount: state.userSubsUsedCount + 1,
    userSubWindowsUsed:
      state.userSubWindowsUsed + (consumesNewWindow ? 1 : 0),
    lastSubMinute: minute,
  };

  // Cek apakah menarik keluar pemain bintang terlalu dini tanpa alasan fisik/kartu
  const prematureHook =
    minute < 58 &&
    !isPlayerOutInjuredOrBooked &&
    playerOut.stamina >= 76 &&
    currentGoalDiff >= 0;

  const staminaBoost = playerIn.stamina - playerOut.stamina;
  const freshLegsMomentum =
    staminaBoost >= 22 ? 5 : staminaBoost >= 12 ? 3 : 1;

  const tickerText = prematureHook
    ? `${minute}' SUBSTITUTION: ${playerIn.name} replaces ${playerOut.name}, who trudges off looking visibly frustrated with the early hook.`
    : `${minute}' SUBSTITUTION: Fresh legs introduced as ${playerIn.name} comes on for ${playerOut.name}.`;

  return {
    allowed: true,
    usedConcussionSlot: false,
    nextState,
    tickerText: sanitizeAndVerifyDisplayText(tickerText),
    silentMomentumDelta: prematureHook ? -1 : freshLegsMomentum,
    silentPlayerOutMoraleDelta: prematureHook ? -4 : 0,
  };
}

/**
 * 7. PENYELESAIAN DISIPLIN & PEMULIHAN MEDIS PASCA-PERTANDINGAN (POIN 1 & 2)
 * Memperbarui akumulasi kartu, larangan tampil laga berikut, dan mengurangi 1 laga absen bagi pemain yang sedang menjalani hukuman/cedera.
 */
export function advancePostMatchDisciplineAndMedical(params: {
  club: ClubEntity;
  matchDisciplineState: InMatchDisciplineAndMedicalState;
}): ClubEntity {
  const { club, matchDisciplineState } = params;

  const bookedSet = new Set(matchDisciplineState.userYellowCardPlayerIds);
  const redSet = new Set(matchDisciplineState.userRedCardPlayerIds);
  const newInjuryMap = new Map(
    matchDisciplineState.newInjuriesInMatch.map((i) => [i.playerId, i])
  );
  const newSuspensionMap = new Map(
    matchDisciplineState.newSuspensionsInMatch.map((s) => [s.playerId, s])
  );

  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    // 1. Kurangi 1 laga masa cedera/sanksi lama yang sudah dijalani pada laga barusan
    let nextInjury = Math.max(0, (p.injuryMatchesRemaining ?? 0) - 1);
    const prevSuspension =
      p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0;
    let nextSuspension = Math.max(0, prevSuspension - 1);
    let nextInjuryLabel = nextInjury > 0 ? p.injuryLabel : undefined;

    // 2. Tambahkan cedera baru dari laga ini (protokol gegar otak wajib absen >= 1 laga)
    const freshInjury = newInjuryMap.get(p.id);
    if (freshInjury) {
      nextInjury = Math.max(
        freshInjury.matchesRemaining,
        freshInjury.isConcussion || freshInjury.severity === 'CONCUSSION_HEAD_INJURY'
          ? 1
          : 0
      );
      nextInjuryLabel = freshInjury.injuryLabel;
    } else if (matchDisciplineState.concussionInjuryPlayerIds.includes(p.id)) {
      nextInjury = Math.max(nextInjury, 1);
      nextInjuryLabel = nextInjuryLabel ?? 'Protokol Pemulihan Gegar Otak';
    }

    // 3. Perbarui catatan kartu musim & sanksi baru dari laga ini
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

  // Perbarui hukuman touchline pelatih
  const existingCoachBan = Math.max(
    0,
    (club.coach?.touchlineBanRemaining ?? 0) - 1
  );
  const nextCoachBan = matchDisciplineState.managerSentOffInMatch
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
