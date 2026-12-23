// ============================================================================
// TAHAP PERBAIKAN 2A: ACTUAL STARTING XI, MIN-7 PLAYER FORFEIT, EMERGENCY GK,
//                     TRAIT+RIVALRY CARD/INJURY MULTIPLIERS, & CONTEXT PENALTIES
// Resolves: BUG-03, BUG-05, LOG-02, LOG-03, HUB-02, HUB-04, HUB-05
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/matchRulesAndContextModifiers.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import {
  ActivePlayerInjuryRecord,
  ActivePlayerSuspensionRecord,
  InMatchDisciplineAndMedicalState,
  InjurySeverityTier,
} from './matchDisciplineVarTouchlineEngine';
import { ActiveInternalDispute } from './disputesAndRivalriesEngine';
import { computeFatigueInjuryRiskFactor } from './fitnessSystem';

export interface ResolvedLineupPacket {
  startingEleven: DynastyPlayerEntity[];
  benchPlayers: DynastyPlayerEntity[];
  minutesPlayedByPlayerId: Record<string, number>;
}

export interface FieldHeadcountAndKeeperStatus {
  activeUserPlayersOnPitch: number;
  activeOpponentPlayersOnPitch: number;
  matchAbandonedByForfeit: boolean;
  forfeitWinner: 'USER' | 'OPPONENT' | null;
  forfeitScore: { userGoals: number; opponentGoals: number } | null;
  userUsingEmergencyOutfieldGk: boolean;
  emergencyGkPlayerName?: string;
  userGkSaveMultiplier: number; // 1.0 normal, 0.42 kiper darurat outfield
  tickerNotice?: string;
}

export interface InMatchContextTacticalModifiers {
  passingCohesionMultiplier: number; // 0.85 - 1.0
  pressingSyncMultiplier: number; // 0.85 - 1.0
  tacticalAdaptationMultiplier: number; // 0.85 - 1.0
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function isPlayerAvailableForMatch(p: DynastyPlayerEntity): boolean {
  return (
    (p.injuryMatchesRemaining ?? 0) <= 0 &&
    (p.suspensionMatchesRemaining ?? p.suspendedMatchesRemaining ?? 0) <= 0
  );
}

/**
 * 1. PENYUSUN STARTING XI AKTUAL YANG BEBAS CEDERA/SANKSI (BUG-03)
 * Memastikan pemain yang absen tidak pernah masuk lapangan sebagai starter maupun cadangan.
 */
export function resolveActualStartingEleven(params: {
  club: ClubEntity;
  selectedLineupIds?: string[];
}): ResolvedLineupPacket {
  const { club, selectedLineupIds = [] } = params;
  const availableRoster = club.roster.filter(isPlayerAvailableForMatch);
  const availableMap = new Map(availableRoster.map((p) => [p.id, p]));

  const startingEleven: DynastyPlayerEntity[] = [];
  const usedIds = new Set<string>();

  // Masukkan pilihan user yang valid terlebih dahulu
  for (const id of selectedLineupIds) {
    if (startingEleven.length >= 11) break;
    const found = availableMap.get(id);
    if (found && !usedIds.has(found.id)) {
      startingEleven.push(found);
      usedIds.add(found.id);
    }
  }

  // Pastikan minimal 1 GK tersedia jika masih kurang dari 11
  const hasGk = startingEleven.some((p) => p.primaryPosition === 'GK');
  if (!hasGk && startingEleven.length < 11) {
    const bestGk = availableRoster
      .filter((p) => p.primaryPosition === 'GK' && !usedIds.has(p.id))
      .sort((a, b) => b.overall - a.overall)[0];
    if (bestGk) {
      startingEleven.push(bestGk);
      usedIds.add(bestGk.id);
    }
  }

  // Lengkapi sisa slot Starting XI dari pemain terbaik yang bugar
  const remainingBest = availableRoster
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => b.overall - a.overall);

  for (const p of remainingBest) {
    if (startingEleven.length >= 11) break;
    startingEleven.push(p);
    usedIds.add(p.id);
  }

  const benchPlayers = availableRoster
    .filter((p) => !usedIds.has(p.id))
    .slice(0, 9);

  const minutesPlayedByPlayerId: Record<string, number> = {};
  for (const starter of startingEleven) {
    minutesPlayedByPlayerId[starter.id] = 0;
  }

  return {
    startingEleven,
    benchPlayers,
    minutesPlayedByPlayerId,
  };
}

/**
 * 2. AUDIT JUMLAH PEMAIN MINIMAL 7 ORANG & KIPER DARURAT OUTFIELD (LOG-02 & LOG-03)
 */
export function evaluateFieldHeadcountAndKeeperStatus(params: {
  minute: number;
  userClubName: string;
  opponentClubName: string;
  activeUserOnPitch: DynastyPlayerEntity[];
  userRedCardCount: number;
  opponentRedCardCount: number;
}): FieldHeadcountAndKeeperStatus {
  const {
    minute,
    userClubName,
    opponentClubName,
    activeUserOnPitch,
    userRedCardCount,
    opponentRedCardCount,
  } = params;

  const activeUserCount = Math.max(
    0,
    Math.min(activeUserOnPitch.length, 11 - userRedCardCount)
  );
  const activeOpponentCount = Math.max(0, 11 - opponentRedCardCount);

  // Aturan FIFA/IFAB: Tim dengan kurang dari 7 pemain di lapangan dinyatakan kalah WO 0-3
  if (activeUserCount < 7) {
    return {
      activeUserPlayersOnPitch: activeUserCount,
      activeOpponentPlayersOnPitch: activeOpponentCount,
      matchAbandonedByForfeit: true,
      forfeitWinner: 'OPPONENT',
      forfeitScore: { userGoals: 0, opponentGoals: 3 },
      userUsingEmergencyOutfieldGk: false,
      userGkSaveMultiplier: 0.42,
      tickerNotice: `${minute}' MATCH ABANDONED! ${userClubName} are reduced to fewer than seven players on the pitch—the referee blows for full-time and awards a 3-0 forfeit to ${opponentClubName}!`,
    };
  }

  if (activeOpponentCount < 7) {
    return {
      activeUserPlayersOnPitch: activeUserCount,
      activeOpponentPlayersOnPitch: activeOpponentCount,
      matchAbandonedByForfeit: true,
      forfeitWinner: 'USER',
      forfeitScore: { userGoals: 3, opponentGoals: 0 },
      userUsingEmergencyOutfieldGk: false,
      userGkSaveMultiplier: 1.0,
      tickerNotice: `${minute}' MATCH ABANDONED! ${opponentClubName} drop below seven eligible players on the field—the match is awarded 3-0 to ${userClubName}!`,
    };
  }

  // Cek apakah masih ada penjaga gawang murni di antara pemain aktif di lapangan
  const activeGoalkeeper = activeUserOnPitch.find(
    (p) => p.primaryPosition === 'GK'
  );
  if (!activeGoalkeeper && activeUserOnPitch.length > 0) {
    const emergencyCandidate = [...activeUserOnPitch].sort(
      (a, b) => b.overall - a.overall
    )[0];

    return {
      activeUserPlayersOnPitch: activeUserCount,
      activeOpponentPlayersOnPitch: activeOpponentCount,
      matchAbandonedByForfeit: false,
      forfeitWinner: null,
      forfeitScore: null,
      userUsingEmergencyOutfieldGk: true,
      emergencyGkPlayerName: emergencyCandidate.name,
      userGkSaveMultiplier: 0.42,
      tickerNotice: `${minute}' EMERGENCY GOALKEEPER! With no specialist keeper left on the pitch, ${emergencyCandidate.name} pulls on the gloves for ${userClubName}!`,
    };
  }

  return {
    activeUserPlayersOnPitch: activeUserCount,
    activeOpponentPlayersOnPitch: activeOpponentCount,
    matchAbandonedByForfeit: false,
    forfeitWinner: null,
    forfeitScore: null,
    userUsingEmergencyOutfieldGk: false,
    userGkSaveMultiplier: 1.0,
  };
}

/**
 * 3. EVALUASI KARTU DENGAN PENGALI TRAIT + RIVALITAS & GUARD SANKSI GANDA (BUG-05 & HUB-02)
 */
export function evaluateMatchCardIncidentV2(params: {
  minute: number;
  player: DynastyPlayerEntity;
  isUserTeam: boolean;
  foulSeverity: 'TACTICAL' | 'RECKLESS' | 'SERIOUS_FOUL_PLAY';
  traitCardRiskMultiplier: number;
  rivalryCardRiskMultiplier: number;
  cardRoll: number; // 0 - 1
  state: InMatchDisciplineAndMedicalState;
}): {
  cardIssued: 'NONE' | 'YELLOW' | 'SECOND_YELLOW_RED' | 'STRAIGHT_RED';
  nextState: InMatchDisciplineAndMedicalState;
  suspensionAdded?: ActivePlayerSuspensionRecord;
  tickerText?: string;
} {
  const {
    minute,
    player,
    isUserTeam,
    foulSeverity,
    traitCardRiskMultiplier,
    rivalryCardRiskMultiplier,
    cardRoll,
    state,
  } = params;

  const baseChance =
    foulSeverity === 'SERIOUS_FOUL_PLAY'
      ? 0.85
      : foulSeverity === 'RECKLESS'
        ? 0.58
        : 0.34;
  const effectiveCardChance = clamp(
    baseChance * traitCardRiskMultiplier * rivalryCardRiskMultiplier,
    0.15,
    0.96
  );

  if (cardRoll > effectiveCardChance) {
    return { cardIssued: 'NONE', nextState: state };
  }

  const alreadyBookedInMatch = isUserTeam
    ? state.userYellowCardPlayerIds.includes(player.id)
    : false;

  const nextState: InMatchDisciplineAndMedicalState = {
    ...state,
    userYellowCardPlayerIds: [...state.userYellowCardPlayerIds],
    userRedCardPlayerIds: [...state.userRedCardPlayerIds],
    newSuspensionsInMatch: [...state.newSuspensionsInMatch],
  };

  // Helper anti-duplikasi sanksi dalam pertandingan yang sama (BUG-05)
  const upsertSingleMatchSuspension = (
    record: ActivePlayerSuspensionRecord
  ) => {
    const existingIdx = nextState.newSuspensionsInMatch.findIndex(
      (s) => s.playerId === record.playerId
    );
    if (existingIdx === -1) {
      nextState.newSuspensionsInMatch.push(record);
    } else {
      const prev = nextState.newSuspensionsInMatch[existingIdx];
      nextState.newSuspensionsInMatch[existingIdx] = {
        ...record,
        matchesRemaining: Math.max(
          prev.matchesRemaining,
          record.matchesRemaining
        ),
      };
    }
  };

  // A. Kartu Merah Langsung
  if (foulSeverity === 'SERIOUS_FOUL_PLAY') {
    const banMatches = 2 + (minute % 2);
    const suspensionRecord: ActivePlayerSuspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'STRAIGHT_RED',
      reasonLabel: `Kartu Merah Langsung (Absen ${banMatches} laga)`,
      matchesRemaining: banMatches,
    };

    if (isUserTeam) {
      nextState.userRedCardPlayerIds.push(player.id);
      upsertSingleMatchSuspension(suspensionRecord);
    } else {
      nextState.opponentRedCardCount += 1;
    }

    return {
      cardIssued: 'STRAIGHT_RED',
      nextState,
      suspensionAdded: suspensionRecord,
      tickerText: `${minute}' STRAIGHT RED CARD! ${player.name} is sent off immediately for serious foul play! Down to ten men!`,
    };
  }

  // B. Kartu Kuning Kedua -> Kartu Merah (menggabungkan sanksi akumulasi bila ada)
  if (alreadyBookedInMatch) {
    const hadAccumulationInMatch = nextState.newSuspensionsInMatch.some(
      (s) => s.playerId === player.id && s.reason === 'YELLOW_ACCUMULATION'
    );
    const totalBanMatches = hadAccumulationInMatch ? 2 : 1;

    const suspensionRecord: ActivePlayerSuspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'SECOND_YELLOW_RED',
      reasonLabel: `Kartu Kuning Kedua / Merah (Absen ${totalBanMatches} laga)`,
      matchesRemaining: totalBanMatches,
    };

    if (isUserTeam) {
      nextState.userRedCardPlayerIds.push(player.id);
      upsertSingleMatchSuspension(suspensionRecord);
    } else {
      nextState.opponentRedCardCount += 1;
    }

    return {
      cardIssued: 'SECOND_YELLOW_RED',
      nextState,
      suspensionAdded: suspensionRecord,
      tickerText: `${minute}' SECOND YELLOW—RED CARD! ${player.name} receives his marching orders! Reduced to ten men!`,
    };
  }

  // C. Kartu Kuning Pertama dalam Laga
  if (isUserTeam) {
    nextState.userYellowCardPlayerIds.push(player.id);
  }

  const projectedSeasonYellows = (player.yellowCardsSeason ?? 0) + 1;
  const triggersAccumulation =
    projectedSeasonYellows === 5 ||
    projectedSeasonYellows === 10 ||
    (projectedSeasonYellows > 10 && projectedSeasonYellows % 5 === 0);
  const suspensionMatches =
    projectedSeasonYellows === 10 ? 2 : 1;
  let suspensionRecord: ActivePlayerSuspensionRecord | undefined;

  if (triggersAccumulation) {
    suspensionRecord = {
      playerId: player.id,
      playerName: player.name,
      reason: 'YELLOW_ACCUMULATION',
      reasonLabel: `Akumulasi ${projectedSeasonYellows} Kartu Kuning (Absen ${suspensionMatches} laga)`,
      matchesRemaining: suspensionMatches,
    };
    if (isUserTeam) {
      upsertSingleMatchSuspension(suspensionRecord);
    }
  }

  const tickerText = triggersAccumulation
    ? `${minute}' KARTU KUNING! ${player.name} menerima kartu kuning ke-${projectedSeasonYellows} musim ini — otomatis absen ${suspensionMatches} laga berikutnya!`
    : `${minute}' KARTU KUNING! ${player.name} dicatat dalam buku wasit.`;

  return {
    cardIssued: 'YELLOW',
    nextState,
    suspensionAdded: suspensionRecord,
    tickerText,
  };
}

/**
 * 4. EVALUASI CEDERA LAGA DENGAN PENGALI TRAIT & RIVALITAS (HUB-02)
 */
export function evaluateInMatchInjuryIncidentV2(params: {
  minute: number;
  player: DynastyPlayerEntity;
  pressingIntensity: number;
  isHardTackleContext: boolean;
  traitInjuryRiskMultiplier: number;
  rivalryIntensityMultiplier: number;
  randomSeed: number; // 0 - 1
}): {
  injured: boolean;
  injuryRecord?: ActivePlayerInjuryRecord;
  forceImmediateSub: boolean;
  tickerText?: string;
} {
  const {
    minute,
    player,
    pressingIntensity,
    isHardTackleContext,
    traitInjuryRiskMultiplier,
    rivalryIntensityMultiplier,
    randomSeed,
  } = params;

  const fatigueBase = computeFatigueInjuryRiskFactor({
    stamina: player.stamina,
    position: player.primaryPosition,
  });
  const ageBase = player.age >= 33 ? 0.014 : player.age >= 30 ? 0.008 : 0.003;
  const intensityBase = pressingIntensity >= 75 ? 0.011 : 0.004;
  const contactBase = isHardTackleContext ? 0.024 : 0;

  const combinedProbability = clamp(
    (fatigueBase + ageBase + intensityBase + contactBase) *
      traitInjuryRiskMultiplier *
      rivalryIntensityMultiplier,
    0.004,
    0.16
  );

  if (randomSeed > combinedProbability) {
    return { injured: false, forceImmediateSub: false };
  }

  const severityScore = (randomSeed / combinedProbability) * 100;
  let severity: InjurySeverityTier = 'MINOR_KNOCK';
  let injuryLabel = 'Memar Otot Ringan';
  let matchesRemaining = 1;
  let forceImmediateSub = false;

  if (severityScore >= 90) {
    severity = 'SEVERE_TEAR';
    injuryLabel = 'Robekan Ligamen Lutut';
    matchesRemaining = 8 + (minute % 5);
    forceImmediateSub = true;
  } else if (severityScore >= 70) {
    severity = 'LIGAMENT_SPRAIN';
    injuryLabel = 'Keseleo Pergelangan Kaki';
    matchesRemaining = 4 + (minute % 3);
    forceImmediateSub = true;
  } else if (severityScore >= 40) {
    severity = 'MUSCLE_STRAIN';
    injuryLabel = 'Ketegangan Otot Hamstring';
    matchesRemaining = 2 + (minute % 2);
    forceImmediateSub = true;
  } else {
    severity = 'MINOR_KNOCK';
    injuryLabel = 'Benturan Ringan';
    matchesRemaining = 1;
    forceImmediateSub = player.stamina < 58;
  }

  const tickerText = forceImmediateSub
    ? `${minute}' INJURY BLOW! ${player.name} pulls up sharply and signals to the bench—he has to be replaced!`
    : `${minute}' KNOCK SUFFERED! ${player.name} shakes off a heavy challenge after quick treatment on the touchline.`;

  return {
    injured: true,
    injuryRecord: {
      playerId: player.id,
      playerName: player.name,
      injuryLabel,
      severity,
      matchesRemaining,
      occurredInMinute: minute,
    },
    forceImmediateSub,
    tickerText,
  };
}

/**
 * 5. DAMPAK SANKSI PELATIH DI TRIBUN & PERSELISIHAN INTERNAL KE LAGA (HUB-04 & HUB-05)
 */
export function computeInMatchContextTacticalModifiers(params: {
  isCoachTouchlineBanned: boolean;
  activeDispute: ActiveInternalDispute | null;
}): InMatchContextTacticalModifiers {
  const { isCoachTouchlineBanned, activeDispute } = params;

  let passingCohesionMultiplier = 1.0;
  let pressingSyncMultiplier = 1.0;
  let tacticalAdaptationMultiplier = 1.0;

  // Pelatih dilarang mendampingi di pinggir lapangan (HUB-04)
  if (isCoachTouchlineBanned) {
    tacticalAdaptationMultiplier -= 0.08;
    pressingSyncMultiplier -= 0.04;
  }

  // Perselisihan internal yang belum diselesaikan mengganggu kekompakan lapangan (HUB-05)
  if (activeDispute) {
    if (
      activeDispute.pair === 'PLAYERS_VS_COACH' ||
      activeDispute.pair === 'PLAYER_VS_PLAYER'
    ) {
      passingCohesionMultiplier -= 0.06;
      pressingSyncMultiplier -= 0.05;
    } else if (activeDispute.pair === 'SUPPORTERS_VS_COACH') {
      tacticalAdaptationMultiplier -= 0.04;
    } else {
      passingCohesionMultiplier -= 0.03;
    }
  }

  return {
    passingCohesionMultiplier: clamp(passingCohesionMultiplier, 0.85, 1.0),
    pressingSyncMultiplier: clamp(pressingSyncMultiplier, 0.85, 1.0),
    tacticalAdaptationMultiplier: clamp(
      tacticalAdaptationMultiplier,
      0.85,
      1.0
    ),
  };
}
