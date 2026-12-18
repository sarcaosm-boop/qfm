// src/engine/quantumEngine.ts

export type PositionCode =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'CF'
  | 'ST';

export type PitchZone =
  | 'GK'
  | 'DEF_LEFT'
  | 'DEF_CENTER'
  | 'DEF_RIGHT'
  | 'MID_CENTER'
  | 'ATT_LEFT'
  | 'ATT_CENTER'
  | 'ATT_RIGHT';

export type GoalProcessType =
  | 'PLACING_FINESSE'
  | 'HEADER'
  | 'SOLO_DRIBBLE'
  | 'LONG_RANGE_SCREAMER'
  | 'TAP_IN_CUTBACK'
  | 'VOLLEY_FIRST_TIME'
  | 'FREE_KICK_DIRECT'
  | 'COUNTER_ATTACK'
  | 'SET_PIECE_SCRAMBLE'
  | 'PENALTY'
  | 'OWN_GOAL';

export interface CareerAwards {
  goldenBoot: number;
  goldenGlove: number;
  ballonDor: number;
  playmaker?: number;
}

export interface Player {
  id: string;
  name: string;
  age: number;
  nationality: string;
  originClubId: string;
  currentClubId: string;
  primaryPos: PositionCode;
  secondaryPos: PositionCode | null;
  baseOvr: number;
  ovrProgress?: number; // Akumulator evolusi OVR (-1.0 s.d. +1.0) mencegah inflasi rating
  form: number; // -4.0 s.d. +4.0 (Proses Ornstein-Uhlenbeck)
  stamina: number; // 0 - 100
  aggression?: number; // 1 - 99
  tmYellowCards?: number;
  tmRedCards?: number;
  tmMatchesPlayed?: number;
  yellowCards: number;
  suspendedWeeks: number;
  injuryWeeks: number;
  seasonApps: number;
  seasonMinutes?: number;
  seasonSubsOn?: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  seasonConceded: number;
  seasonSaves: number;
  seasonKeyDuelsWon: number;
  seasonMotmCount: number;
  seasonYellowCards?: number;
  seasonRedCards: number;
  seasonH2hDeltaSum: number;
  seasonRatingSum?: number; // Total akumulasi Match Rating untuk menghitung rata-rata musim
  seasonOvrDelta?: number; // Total kenaikan/penurunan OVR sepanjang musim berjalan
  careerAwards: CareerAwards;
}

export interface Coach {
  id: string;
  name: string;
  nationality: string;
  age: number;
  rating: number;
  preferredFormations: string[];
  preferredTactic: string;
}

export interface FormationSlot {
  slotIndex: number;
  pos: PositionCode;
  zone: PitchZone;
  x: number;
  y: number;
}

export interface Formation {
  id: string;
  name: string;
  category: 'Attacking' | 'Balanced' | 'Control' | 'Defensive' | string;
  hasWingPresence: boolean;
  slots: FormationSlot[];
}

export interface StrategyQuantumParams {
  basePhaseRad: number;
  tunnelKappa: number;
  fermiTemp: number;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  staminaDrain: number;
  wingZoneBonus: number;
  strongAgainst: string[];
  weakAgainst: string[];
  idealFormations: string[];
  quantumParams: StrategyQuantumParams;
}

export interface QuantumMatrix {
  description?: string;
  coachAlignmentPhaseShift: {
    fullMatch: number;
    partialMatch: number;
    mismatch: number;
  };
  formationTacticHarmonyShift: {
    idealFormation: number;
    standardFormation: number;
    wingPlayWithoutWingPenalty: number;
  };
  phaseDiffMatrix: Record<string, Record<string, number>>;
}

export interface ClubSetup {
  id: string;
  name: string;
  shortName: string;
  coach: Coach;
  formation: Formation;
  strategy: Strategy;
  startingXI: Player[];
  bench?: Player[]; // Pemain cadangan untuk pergantian otomatis di dalam pertandingan
  consecutiveStrategyWeeks?: number;
  captainId?: string;
  viceCaptainId?: string;
}

export interface EvaluatedPlayerSlot {
  player: Player;
  slotIndex: number;
  assignedPos: PositionCode;
  zone: PitchZone;
  positionMultiplier: number;
  staminaMultiplier: number;
  synergyBonus: number;
  formBonus: number;
  aggressionFactor: number;
  effectiveOvr: number;
  h2hDelta: number;
  matchRating: number; // 1.0 - 10.0 (Netral 6.0)
  isCaptain: boolean;
  isViceCaptain: boolean;
  isSubstitute?: boolean;
  enteredMinute: number;
  exitedMinute: number; // 90 jika bermain hingga peluit akhir
}

export interface MatchSubstitutionEvent {
  minute: number;
  teamId: string;
  playerOutId: string;
  playerOutName: string;
  playerOutPos: PositionCode;
  playerInId: string;
  playerInName: string;
  playerInPos: PositionCode;
  reason: 'INJURY' | 'FATIGUE' | 'TACTICAL';
}

export interface PlayerMatchStatLine {
  playerId: string;
  playerName: string;
  teamId: string;
  assignedPos: PositionCode;
  isStarter: boolean;
  isCaptain: boolean;
  isViceCaptain: boolean;
  minutesPlayed: number;
  subInMinute?: number;
  subOutMinute?: number;
  subReason?: 'INJURY' | 'FATIGUE' | 'TACTICAL';
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  keyDuelsWon: number;
  foulsCommitted: number;
  saves: number;
  goalsConceded: number;
  yellowCard: boolean;
  redCard: boolean;
  ownGoals: number;
  matchRating: number; // 1.0 - 10.0 (Netral 6.0)
  ovrDelta: number; // Perubahan progres OVR dari laga ini (mis. +0.08 atau -0.05)
}

export interface LeadershipImpactSummary {
  activeLeaderId: string | null;
  activeLeaderName: string | null;
  role: 'CAPTAIN' | 'VICE_CAPTAIN' | 'NONE';
  leadershipLevel: number;
  composureBonus: number;
  decoherenceResistance: number;
}

export interface ZoneDuelSummary {
  zoneName: 'MIDFIELD' | 'LEFT_FLANK' | 'RIGHT_FLANK' | 'PENALTY_BOX';
  homeScore: number;
  awayScore: number;
  delta: number;
}

export interface GoalEvent {
  minute: number;
  teamId: string;
  scorerId: string;
  scorerName: string;
  assistId?: string;
  assistName?: string;
  assistType?: string;
  goalType: GoalProcessType;
  goalTypeLabel: string;
  isPenalty: boolean;
  isOwnGoal: boolean;
  isQuantumTunneling: boolean;
  concededPenaltyById?: string;
  concededPenaltyByName?: string;
  scoreAfterGoal: string;
  narrative: string;
}

export interface DisciplineInjuryEvent {
  minute: number;
  playerId: string;
  playerName: string;
  teamId: string;
  type: 'YELLOW_CARD' | 'RED_CARD' | 'INJURY';
  injuryWeeks?: number;
  suspendedNextWeek: boolean;
}

export interface TeamMatchStatistics {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  bigChances: number;
  saves: number;
  corners: number;
  fouls: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  passAccuracy: number;
}

export interface MatchNarrative {
  headline: string;
  summary: string;
  tacticalNote: string;
  highlights: string[];
}

export interface MatchSimulationResult {
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  bornProbabilities: {
    pHome: number;
    pDraw: number;
    pAway: number;
  };
  interferenceCosine: number;
  effectivePhaseRad: number;
  decoherenceFactor: number;
  zoneDuels: ZoneDuelSummary[];
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  substitutions: MatchSubstitutionEvent[];
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homePlayerStats: PlayerMatchStatLine[];
  awayPlayerStats: PlayerMatchStatLine[];
  homeLeadership: LeadershipImpactSummary;
  awayLeadership: LeadershipImpactSummary;
  playerStaminaLoss: Record<string, number>;
  playerStaminaRecovery: Record<string, number>;
  playerNextForm: Record<string, number>;
  playerOvrDelta: Record<string, number>;
  playerMinutesPlayed: Record<string, number>;
  homeGkSaves: number;
  awayGkSaves: number;
  matchStats: {
    home: TeamMatchStatistics;
    away: TeamMatchStatistics;
  };
  motmPlayerId: string;
  motmPlayerName: string;
  motmRating: number;
  narrative: MatchNarrative;
  staminaDrainApplied: {
    home: number;
    away: number;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function safeExp(exponent: number): number {
  return Math.exp(clamp(exponent, -50, 50));
}

function average(nums: number[]): number {
  if (nums.length === 0) return 60;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function sampleGaussian(stdDev = 1): number {
  const u1 = Math.max(1e-6, Math.random());
  const u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z0 * stdDev;
}

function samplePoissonGoals(lambda: number, maxCap = 6): number {
  const safeLambda = clamp(lambda, 0.15, 4.2);
  const L = Math.exp(-safeLambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k <= maxCap);
  return k - 1;
}

export function computePlayerTransfermarktAggression(player: Player): number {
  const posBaseAggression: Record<PositionCode, number> = {
    CDM: 76,
    CB: 74,
    LB: 68,
    RB: 68,
    CM: 64,
    ST: 60,
    CF: 56,
    CAM: 54,
    LW: 50,
    RW: 50,
    GK: 36,
  };

  let rawScore = player.aggression ?? posBaseAggression[player.primaryPos] ?? 60;

  if (player.tmYellowCards !== undefined || player.tmRedCards !== undefined) {
    const yellows = Math.max(0, player.tmYellowCards ?? 0);
    const reds = Math.max(0, player.tmRedCards ?? 0);
    const matches = Math.max(10, player.tmMatchesPlayed ?? 34);
    const disciplinePointsPerMatch = (yellows + reds * 3.0) / matches;
    const tmDerivedScore = clamp(34 + disciplinePointsPerMatch * 195, 25, 98);
    rawScore =
      player.aggression !== undefined
        ? player.aggression * 0.45 + tmDerivedScore * 0.55
        : tmDerivedScore;
  }

  return Number(clamp(0.55 + (rawScore / 100) * 1.12, 0.55, 1.7).toFixed(2));
}

export function resolveClubLeadership(
  players: Player[],
  captainId?: string,
  viceCaptainId?: string
): LeadershipImpactSummary {
  const activeCaptain = captainId
    ? players.find((p) => p.id === captainId)
    : undefined;
  if (activeCaptain) {
    const leaderBonus = clamp(
      (activeCaptain.baseOvr - 72) * 0.08 + (activeCaptain.age - 24) * 0.05,
      0.6,
      2.2
    );
    return {
      activeLeaderId: activeCaptain.id,
      activeLeaderName: activeCaptain.name,
      role: 'CAPTAIN',
      leadershipLevel: 1.0,
      composureBonus: Number(leaderBonus.toFixed(2)),
      decoherenceResistance: 1.28,
    };
  }

  const activeVice = viceCaptainId
    ? players.find((p) => p.id === viceCaptainId)
    : undefined;
  if (activeVice) {
    const viceBonus = clamp(
      (activeVice.baseOvr - 72) * 0.06 + (activeVice.age - 24) * 0.04,
      0.4,
      1.6
    );
    return {
      activeLeaderId: activeVice.id,
      activeLeaderName: activeVice.name,
      role: 'VICE_CAPTAIN',
      leadershipLevel: 0.72,
      composureBonus: Number(viceBonus.toFixed(2)),
      decoherenceResistance: 1.16,
    };
  }

  if (captainId || viceCaptainId) {
    return {
      activeLeaderId: null,
      activeLeaderName: null,
      role: 'NONE',
      leadershipLevel: 0,
      composureBonus: -1.1,
      decoherenceResistance: 0.85,
    };
  }

  let fallbackLeader = players[0];
  let bestScore = -1;
  for (const p of players) {
    const s = p.baseOvr + p.age * 0.35 + (p.originClubId === 'academy' ? -25 : 0);
    if (s > bestScore) {
      bestScore = s;
      fallbackLeader = p;
    }
  }
  return {
    activeLeaderId: fallbackLeader?.id ?? null,
    activeLeaderName: fallbackLeader?.name ?? null,
    role: 'CAPTAIN',
    leadershipLevel: 0.85,
    composureBonus: 0.9,
    decoherenceResistance: 1.15,
  };
}

export function evaluateStartingXI(
  players: Player[],
  formation: Formation,
  captainId?: string,
  viceCaptainId?: string
): EvaluatedPlayerSlot[] {
  const normalizedXI: Player[] = [...players];
  while (normalizedXI.length < 11) {
    const idx = normalizedXI.length;
    const targetSlot = formation.slots[idx];
    normalizedXI.push({
      id: `academy_standin_${idx}`,
      name: `Academy Stand-In #${idx + 1}`,
      age: 18,
      nationality: 'Local',
      originClubId: 'academy',
      currentClubId: 'academy',
      primaryPos: targetSlot ? targetSlot.pos : 'CM',
      secondaryPos: null,
      baseOvr: 55,
      form: 0,
      stamina: 100,
      aggression: 55,
      yellowCards: 0,
      suspendedWeeks: 0,
      injuryWeeks: 0,
      seasonApps: 0,
      seasonGoals: 0,
      seasonAssists: 0,
      seasonCleanSheets: 0,
      seasonConceded: 0,
      seasonSaves: 0,
      seasonKeyDuelsWon: 0,
      seasonMotmCount: 0,
      seasonRedCards: 0,
      seasonH2hDeltaSum: 0,
      careerAwards: { goldenBoot: 0, goldenGlove: 0, ballonDor: 0, playmaker: 0 },
    });
  }

  const leadership = resolveClubLeadership(normalizedXI, captainId, viceCaptainId);

  return formation.slots.map((slot, idx) => {
    const player = normalizedXI[idx];
    const assignedPos = slot.pos;

    let positionMultiplier = 0.6;
    if (player.primaryPos === assignedPos) {
      positionMultiplier = 1.0;
    } else if (player.secondaryPos === assignedPos) {
      positionMultiplier = 0.9;
    }

    const staminaNorm = clamp(player.stamina, 0, 100) / 100;
    const staminaMultiplier = 0.52 + 0.48 * Math.pow(staminaNorm, 1.15);

    let sameClubCount = 0;
    let sameNationCount = 0;
    for (let j = 0; j < 11; j++) {
      if (j === idx) continue;
      const teammate = normalizedXI[j];
      if (
        player.originClubId !== 'academy' &&
        teammate.originClubId === player.originClubId
      ) {
        sameClubCount++;
      }
      if (
        player.nationality !== 'Local' &&
        teammate.nationality === player.nationality
      ) {
        sameNationCount++;
      }
    }

    const clubSynergy = Math.min(6, sameClubCount * 2);
    const nationSynergy = Math.min(3, sameNationCount * 1);
    const synergyBonus = clubSynergy + nationSynergy;
    const formBonus = clamp(player.form ?? 0, -4, 4);
    const aggressionFactor = computePlayerTransfermarktAggression(player);

    const isCaptain =
      leadership.role === 'CAPTAIN' && leadership.activeLeaderId === player.id;
    const isViceCaptain =
      leadership.role === 'VICE_CAPTAIN' && leadership.activeLeaderId === player.id;

    let leadershipOvrBoost = 0;
    if (isCaptain) {
      leadershipOvrBoost = 1.6;
    } else if (isViceCaptain) {
      leadershipOvrBoost = 1.1;
    } else if (leadership.role !== 'NONE' && player.age <= 23) {
      leadershipOvrBoost = leadership.role === 'CAPTAIN' ? 1.1 : 0.75;
    } else if (leadership.role === 'NONE') {
      leadershipOvrBoost = -0.85;
    }

    const effectiveOvr =
      player.baseOvr * positionMultiplier * staminaMultiplier +
      synergyBonus +
      formBonus +
      leadershipOvrBoost;

    return {
      player,
      slotIndex: slot.slotIndex,
      assignedPos,
      zone: slot.zone,
      positionMultiplier,
      staminaMultiplier,
      synergyBonus,
      formBonus,
      aggressionFactor,
      effectiveOvr,
      h2hDelta: 0,
      matchRating: 6.0,
      isCaptain,
      isViceCaptain,
      isSubstitute: false,
      enteredMinute: 0,
      exitedMinute: 90,
    };
  });
}

export function evaluateTacticalTriangle(
  coach: Coach,
  formation: Formation,
  strategy: Strategy,
  quantumMatrix: QuantumMatrix
): {
  effectiveCoachRating: number;
  coachMultiplier: number;
  phaseShiftRad: number;
} {
  const formationMatchesCoach = coach.preferredFormations.includes(formation.id);
  const tacticMatchesCoach = coach.preferredTactic === strategy.id;

  let coachMultiplier = 0.8;
  let coachPhaseShift = quantumMatrix.coachAlignmentPhaseShift.mismatch;

  if (formationMatchesCoach && tacticMatchesCoach) {
    coachMultiplier = 1.0;
    coachPhaseShift = quantumMatrix.coachAlignmentPhaseShift.fullMatch;
  } else if (formationMatchesCoach || tacticMatchesCoach) {
    coachMultiplier = 0.9;
    coachPhaseShift = quantumMatrix.coachAlignmentPhaseShift.partialMatch;
  }

  const isIdealFormation = strategy.idealFormations.includes(formation.id);
  let harmonyShift = isIdealFormation
    ? quantumMatrix.formationTacticHarmonyShift.idealFormation
    : quantumMatrix.formationTacticHarmonyShift.standardFormation;

  if (strategy.id === 'wing_play' && !formation.hasWingPresence) {
    harmonyShift +=
      quantumMatrix.formationTacticHarmonyShift.wingPlayWithoutWingPenalty;
  }

  return {
    effectiveCoachRating: coach.rating * coachMultiplier,
    coachMultiplier,
    phaseShiftRad: coachPhaseShift + harmonyShift,
  };
}

export function computeFourZoneDuels(
  homeXI: EvaluatedPlayerSlot[],
  awayXI: EvaluatedPlayerSlot[],
  homeFormation: Formation,
  awayFormation: Formation,
  homeStrategy: Strategy,
  awayStrategy: Strategy,
  homeCoachMultiplier: number,
  awayCoachMultiplier: number,
  homeAdvantage = 1.04
): {
  duels: ZoneDuelSummary[];
  homeWeightedRating: number;
  awayWeightedRating: number;
  homeAttackVsAwayDefDelta: number;
  awayAttackVsHomeDefDelta: number;
  leftFlankHomeNet: number;
  leftFlankAwayNet: number;
  rightFlankHomeNet: number;
  rightFlankAwayNet: number;
} {
  const getZoneAvg = (xi: EvaluatedPlayerSlot[], zones: PitchZone[]): number => {
    const matched = xi.filter((s) => zones.includes(s.zone));
    if (matched.length > 0) {
      return average(matched.map((s) => s.effectiveOvr));
    }
    const midFallback = xi.filter((s) => s.zone === 'MID_CENTER');
    return midFallback.length > 0
      ? average(midFallback.map((s) => s.effectiveOvr)) * 0.85
      : 65;
  };

  const hDiscipline = 0.62 + 0.38 * homeCoachMultiplier;
  const aDiscipline = 0.62 + 0.38 * awayCoachMultiplier;

  const hWingBonus = homeFormation.hasWingPresence ? 1 + homeStrategy.wingZoneBonus : 1;
  const aWingBonus = awayFormation.hasWingPresence ? 1 + awayStrategy.wingZoneBonus : 1;

  const hMid = getZoneAvg(homeXI, ['MID_CENTER']) * hDiscipline * homeAdvantage;
  const aMid = getZoneAvg(awayXI, ['MID_CENTER']) * aDiscipline;
  const midDelta = hMid - aMid;

  const hAttLeft =
    getZoneAvg(homeXI, ['ATT_LEFT']) * hWingBonus * hDiscipline * homeAdvantage;
  const aDefRight = getZoneAvg(awayXI, ['DEF_RIGHT']) * aDiscipline;
  const aAttRight = getZoneAvg(awayXI, ['ATT_RIGHT']) * aWingBonus * aDiscipline;
  const hDefLeft = getZoneAvg(homeXI, ['DEF_LEFT']) * hDiscipline * homeAdvantage;

  const leftFlankHomeNet = hAttLeft - aDefRight;
  const leftFlankAwayNet = aAttRight - hDefLeft;
  const leftFlankDelta = (leftFlankHomeNet - leftFlankAwayNet) / 2;

  const hAttRight =
    getZoneAvg(homeXI, ['ATT_RIGHT']) * hWingBonus * hDiscipline * homeAdvantage;
  const aDefLeft = getZoneAvg(awayXI, ['DEF_LEFT']) * aDiscipline;
  const aAttLeft = getZoneAvg(awayXI, ['ATT_LEFT']) * aWingBonus * aDiscipline;
  const hDefRight = getZoneAvg(homeXI, ['DEF_RIGHT']) * hDiscipline * homeAdvantage;

  const rightFlankHomeNet = hAttRight - aDefLeft;
  const rightFlankAwayNet = aAttLeft - hDefRight;
  const rightFlankDelta = (rightFlankHomeNet - rightFlankAwayNet) / 2;

  const hAttCenter = getZoneAvg(homeXI, ['ATT_CENTER']) * hDiscipline * homeAdvantage;
  const aBoxDef =
    (getZoneAvg(awayXI, ['DEF_CENTER']) * 0.65 + getZoneAvg(awayXI, ['GK']) * 0.35) *
    aDiscipline;

  const aAttCenter = getZoneAvg(awayXI, ['ATT_CENTER']) * aDiscipline;
  const hBoxDef =
    (getZoneAvg(homeXI, ['DEF_CENTER']) * 0.65 + getZoneAvg(homeXI, ['GK']) * 0.35) *
    hDiscipline *
    homeAdvantage;

  const homeBoxAttackNet = hAttCenter - aBoxDef;
  const awayBoxAttackNet = aAttCenter - hBoxDef;
  const boxDelta = (homeBoxAttackNet - awayBoxAttackNet) / 2;

  for (const slot of homeXI) {
    if (slot.zone === 'MID_CENTER') slot.h2hDelta = midDelta;
    else if (slot.zone === 'ATT_LEFT') slot.h2hDelta = leftFlankHomeNet;
    else if (slot.zone === 'DEF_LEFT') slot.h2hDelta = -leftFlankAwayNet;
    else if (slot.zone === 'ATT_RIGHT') slot.h2hDelta = rightFlankHomeNet;
    else if (slot.zone === 'DEF_RIGHT') slot.h2hDelta = -rightFlankAwayNet;
    else if (slot.zone === 'ATT_CENTER') slot.h2hDelta = homeBoxAttackNet;
    else slot.h2hDelta = -awayBoxAttackNet;
  }

  for (const slot of awayXI) {
    if (slot.zone === 'MID_CENTER') slot.h2hDelta = -midDelta;
    else if (slot.zone === 'ATT_LEFT') slot.h2hDelta = rightFlankAwayNet;
    else if (slot.zone === 'DEF_LEFT') slot.h2hDelta = -rightFlankHomeNet;
    else if (slot.zone === 'ATT_RIGHT') slot.h2hDelta = leftFlankAwayNet;
    else if (slot.zone === 'DEF_RIGHT') slot.h2hDelta = -leftFlankHomeNet;
    else if (slot.zone === 'ATT_CENTER') slot.h2hDelta = awayBoxAttackNet;
    else slot.h2hDelta = -homeBoxAttackNet;
  }

  const homeWeightedRating =
    hMid * 0.35 +
    ((hAttCenter + hBoxDef) / 2) * 0.35 +
    ((hAttLeft + hDefLeft) / 2) * 0.15 +
    ((hAttRight + hDefRight) / 2) * 0.15;

  const awayWeightedRating =
    aMid * 0.35 +
    ((aAttCenter + aBoxDef) / 2) * 0.35 +
    ((aAttLeft + aDefLeft) / 2) * 0.15 +
    ((aAttRight + aDefRight) / 2) * 0.15;

  return {
    duels: [
      { zoneName: 'MIDFIELD', homeScore: hMid, awayScore: aMid, delta: midDelta },
      {
        zoneName: 'LEFT_FLANK',
        homeScore: (hAttLeft + hDefLeft) / 2,
        awayScore: (aAttRight + aDefRight) / 2,
        delta: leftFlankDelta,
      },
      {
        zoneName: 'RIGHT_FLANK',
        homeScore: (hAttRight + hDefRight) / 2,
        awayScore: (aAttLeft + aDefLeft) / 2,
        delta: rightFlankDelta,
      },
      {
        zoneName: 'PENALTY_BOX',
        homeScore: (hAttCenter + hBoxDef) / 2,
        awayScore: (aAttCenter + aBoxDef) / 2,
        delta: boxDelta,
      },
    ],
    homeWeightedRating,
    awayWeightedRating,
    homeAttackVsAwayDefDelta: homeBoxAttackNet,
    awayAttackVsHomeDefDelta: awayBoxAttackNet,
    leftFlankHomeNet,
    leftFlankAwayNet,
    rightFlankHomeNet,
    rightFlankAwayNet,
  };
}

export function computeTacticalDecoherence(
  homeStreak: number,
  awayStreak: number,
  homeResistance = 1.0,
  awayResistance = 1.0
): number {
  const gammaMin = 0.4;
  const tauH = 5.0 * homeResistance;
  const tauA = 5.0 * awayResistance;
  const gammaH = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, homeStreak) / tauH);
  const gammaA = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, awayStreak) / tauA);
  return Math.sqrt(gammaH * gammaA);
}

export function collapseMatchOutcome(
  homeWeightedRating: number,
  awayWeightedRating: number,
  phaseDiffRad: number,
  decoherenceFactor = 1.0
): {
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  probabilities: { pHome: number; pDraw: number; pAway: number };
  interferenceCosine: number;
} {
  const rH = homeWeightedRating / 100;
  const rA = awayWeightedRating / 100;
  const interferenceCosine = Math.cos(phaseDiffRad) * decoherenceFactor;

  const ampHomeSq = Math.max(
    0.04,
    Math.pow(rH, 2.2) + 0.18 * rH * rA * interferenceCosine
  );
  const ampAwaySq = Math.max(
    0.04,
    Math.pow(rA, 2.2) - 0.18 * rH * rA * interferenceCosine
  );

  const ratingGap = Math.abs(rH - rA);
  const balanceFactor = 1 - clamp(ratingGap * 2.4, 0, 1);
  const ampDrawSq = 0.28 * (0.35 + 0.65 * balanceFactor);

  const Z = ampHomeSq + ampDrawSq + ampAwaySq;
  const pHome = ampHomeSq / Z;
  const pDraw = ampDrawSq / Z;
  const pAway = ampAwaySq / Z;

  const roll = Math.random();
  let outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN' = 'AWAY_WIN';
  if (roll < pHome) {
    outcome = 'HOME_WIN';
  } else if (roll < pHome + pDraw) {
    outcome = 'DRAW';
  }

  return {
    outcome,
    probabilities: { pHome, pDraw, pAway },
    interferenceCosine,
  };
}

export function checkQuantumTunnelingGoal(
  attackerOvr: number,
  defenseGkOvr: number,
  avgAttackStamina: number,
  baseTunnelKappa: number
): boolean {
  const barrierDelta = Math.max(0, defenseGkOvr - attackerOvr);
  const effectiveKappa = baseTunnelKappa * (2 - clamp(avgAttackStamina, 0, 100) / 100);
  const tunnelProb = safeExp(-2 * effectiveKappa * barrierDelta);

  return Math.random() < tunnelProb * 0.14;
}

function sampleHawkesGoalMinutes(
  totalGoals: number,
  homeLeadership: LeadershipImpactSummary,
  awayLeadership: LeadershipImpactSummary
): number[] {
  if (totalGoals <= 0) return [];
  const minutes: number[] = [];
  const avgLeaderDamping =
    1 - ((homeLeadership.leadershipLevel + awayLeadership.leadershipLevel) / 2) * 0.22;
  const alpha = 0.45 * avgLeaderDamping;
  const beta = 0.13;

  for (let g = 0; g < totalGoals; g++) {
    let acceptedMinute = Math.floor(Math.random() * 90) + 1;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = Math.floor(Math.random() * 90) + 1;
      const baseIntensity = candidate >= 76 ? 1.42 : candidate <= 15 ? 1.12 : 1.0;
      let excitation = 0;
      for (const prevT of minutes) {
        if (candidate > prevT) {
          excitation += alpha * safeExp(-beta * (candidate - prevT));
        }
      }
      const lambdaT = baseIntensity + excitation;
      if (Math.random() < lambdaT / 2.5) {
        acceptedMinute = candidate;
        break;
      }
    }
    minutes.push(acceptedMinute);
  }

  return minutes.sort((a, b) => a - b);
}

// ============================================================================
// SISTEM PERGANTIAN OTOMATIS DI DALAM PERTANDINGAN (CEDERA & KELELAHAN)
// ============================================================================

const POSITION_COMPATIBILITY: Record<PositionCode, PositionCode[]> = {
  GK: ['GK'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  LB: ['LB', 'CB', 'LW', 'CDM'],
  RB: ['RB', 'CB', 'RW', 'CDM'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'CF', 'LW', 'RW'],
  LW: ['LW', 'LM' as PositionCode, 'CF', 'CAM', 'ST', 'RW'],
  RW: ['RW', 'RM' as PositionCode, 'CF', 'CAM', 'ST', 'LW'],
  CF: ['CF', 'ST', 'CAM', 'LW', 'RW'],
  ST: ['ST', 'CF', 'LW', 'RW'],
};

function findBestBenchReplacement(
  benchPool: Player[],
  usedBenchIds: Set<string>,
  targetPos: PositionCode
): Player | null {
  const available = benchPool.filter(
    (p) =>
      !usedBenchIds.has(p.id) &&
      p.originClubId !== 'academy' &&
      (p.injuryWeeks ?? 0) <= 0 &&
      (p.suspendedWeeks ?? 0) <= 0 &&
      p.stamina >= 52
  );
  if (available.length === 0) return null;

  // Jangan ganti pemain outfield dengan kiper kecuali targetPos === 'GK'
  const roleFiltered =
    targetPos === 'GK'
      ? available.filter((p) => p.primaryPos === 'GK' || p.secondaryPos === 'GK')
      : available.filter((p) => p.primaryPos !== 'GK');

  const pool = roleFiltered.length > 0 ? roleFiltered : available;
  const compatList = POSITION_COMPATIBILITY[targetPos] ?? [targetPos];

  let bestPlayer = pool[0];
  let bestScore = -999;

  for (const p of pool) {
    let posFit = 0.55;
    if (p.primaryPos === targetPos) posFit = 1.0;
    else if (p.secondaryPos === targetPos) posFit = 0.92;
    else if (compatList.includes(p.primaryPos)) posFit = 0.8;

    const score = p.baseOvr * posFit + (p.stamina - 70) * 0.25 + (p.form ?? 0) * 1.5;
    if (score > bestScore) {
      bestScore = score;
      bestPlayer = p;
    }
  }

  return bestPlayer;
}

function executeInMatchAutomaticSubstitutions(params: {
  club: ClubSetup;
  evaluatedXI: EvaluatedPlayerSlot[];
  teamEvents: DisciplineInjuryEvent[];
  captainId?: string;
  viceCaptainId?: string;
}): {
  allParticipants: EvaluatedPlayerSlot[];
  substitutions: MatchSubstitutionEvent[];
} {
  const { club, evaluatedXI, teamEvents, captainId, viceCaptainId } = params;
  const bench = club.bench ?? [];
  const allParticipants: EvaluatedPlayerSlot[] = [...evaluatedXI];
  const substitutions: MatchSubstitutionEvent[] = [];
  const usedBenchIds = new Set<string>();
  const subbedOutStarterIds = new Set<string>();
  const MAX_SUBS = 5;

  // 1. Evaluasi kartu merah lebih dulu (pemain kartu merah keluar tanpa bisa digantikan)
  const redCardedIds = new Set<string>();
  for (const ev of teamEvents) {
    if (ev.type === 'RED_CARD') {
      redCardedIds.add(ev.playerId);
      const slot = evaluatedXI.find((s) => s.player.id === ev.playerId);
      if (slot) {
        slot.exitedMinute = ev.minute;
      }
    }
  }

  // 2. Pergantian wajib akibat CEDERA di tengah laga
  const injuryEvents = [...teamEvents]
    .filter((e) => e.type === 'INJURY' && !redCardedIds.has(e.playerId))
    .sort((a, b) => a.minute - b.minute);

  for (const inj of injuryEvents) {
    if (substitutions.length >= MAX_SUBS) break;
    const starterSlot = evaluatedXI.find((s) => s.player.id === inj.playerId);
    if (!starterSlot || subbedOutStarterIds.has(starterSlot.player.id)) continue;

    const replacement = findBestBenchReplacement(
      bench,
      usedBenchIds,
      starterSlot.assignedPos
    );
    if (!replacement) {
      starterSlot.exitedMinute = inj.minute;
      continue;
    }

    const subMin = clamp(inj.minute, 8, 86);
    starterSlot.exitedMinute = subMin;
    subbedOutStarterIds.add(starterSlot.player.id);
    usedBenchIds.add(replacement.id);

    const posMult =
      replacement.primaryPos === starterSlot.assignedPos
        ? 1.0
        : replacement.secondaryPos === starterSlot.assignedPos
        ? 0.9
        : 0.72;
    const stamMult = 0.52 + 0.48 * Math.pow(clamp(replacement.stamina, 0, 100) / 100, 1.15);

    const subSlot: EvaluatedPlayerSlot = {
      player: replacement,
      slotIndex: starterSlot.slotIndex,
      assignedPos: starterSlot.assignedPos,
      zone: starterSlot.zone,
      positionMultiplier: posMult,
      staminaMultiplier: stamMult,
      synergyBonus: starterSlot.synergyBonus,
      formBonus: clamp(replacement.form ?? 0, -4, 4),
      aggressionFactor: computePlayerTransfermarktAggression(replacement),
      effectiveOvr:
        replacement.baseOvr * posMult * stamMult +
        starterSlot.synergyBonus +
        clamp(replacement.form ?? 0, -4, 4) +
        1.2, // Energi pemain segar
      h2hDelta: starterSlot.h2hDelta * 0.85,
      matchRating: 6.0,
      isCaptain: replacement.id === captainId,
      isViceCaptain: replacement.id === viceCaptainId,
      isSubstitute: true,
      enteredMinute: subMin,
      exitedMinute: 90,
    };

    allParticipants.push(subSlot);
    substitutions.push({
      minute: subMin,
      teamId: club.id,
      playerOutId: starterSlot.player.id,
      playerOutName: starterSlot.player.name,
      playerOutPos: starterSlot.assignedPos,
      playerInId: replacement.id,
      playerInName: replacement.name,
      playerInPos: starterSlot.assignedPos,
      reason: 'INJURY',
    });
  }

  // 3. Pergantian babak kedua (menit 58' - 82') akibat KELELAHAN atau TAKTIK
  const fatigueCandidates = evaluatedXI
    .filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        s.player.originClubId !== 'academy' &&
        !redCardedIds.has(s.player.id) &&
        !subbedOutStarterIds.has(s.player.id)
    )
    .map((s) => {
      const projectedStaminaAt60 = s.player.stamina - club.strategy.staminaDrain * 0.65;
      const hasYellow = teamEvents.some(
        (e) => e.playerId === s.player.id && e.type === 'YELLOW_CARD'
      );
      const fatigueNeed =
        (projectedStaminaAt60 < 66 ? (66 - projectedStaminaAt60) * 1.4 : 0) +
        (s.h2hDelta < -3.0 ? Math.abs(s.h2hDelta) * 0.8 : 0) +
        (hasYellow ? 5.5 : 0);
      return { slot: s, projectedStaminaAt60, fatigueNeed };
    })
    .filter((c) => c.fatigueNeed > 4.0 || Math.random() < 0.24)
    .sort((a, b) => b.fatigueNeed - a.fatigueNeed);

  const plannedSubCount = Math.min(
    MAX_SUBS - substitutions.length,
    fatigueCandidates.length,
    Math.floor(Math.random() * 3) + 2 // 2 hingga 4 pergantian babak kedua secara alami
  );

  const subWindows = [59, 65, 71, 77, 81];
  for (let i = 0; i < plannedSubCount; i++) {
    const candidate = fatigueCandidates[i];
    if (!candidate) break;

    const replacement = findBestBenchReplacement(
      bench,
      usedBenchIds,
      candidate.slot.assignedPos
    );
    if (!replacement) continue;

    const subMin = clamp(
      subWindows[i % subWindows.length] + Math.floor(Math.random() * 4) - 1,
      58,
      83
    );
    candidate.slot.exitedMinute = subMin;
    subbedOutStarterIds.add(candidate.slot.player.id);
    usedBenchIds.add(replacement.id);

    const reason: 'FATIGUE' | 'TACTICAL' =
      candidate.projectedStaminaAt60 < 66 ? 'FATIGUE' : 'TACTICAL';

    const posMult =
      replacement.primaryPos === candidate.slot.assignedPos
        ? 1.0
        : replacement.secondaryPos === candidate.slot.assignedPos
        ? 0.9
        : 0.72;
    const stamMult = 0.52 + 0.48 * Math.pow(clamp(replacement.stamina, 0, 100) / 100, 1.15);

    const subSlot: EvaluatedPlayerSlot = {
      player: replacement,
      slotIndex: candidate.slot.slotIndex,
      assignedPos: candidate.slot.assignedPos,
      zone: candidate.slot.zone,
      positionMultiplier: posMult,
      staminaMultiplier: stamMult,
      synergyBonus: candidate.slot.synergyBonus,
      formBonus: clamp(replacement.form ?? 0, -4, 4),
      aggressionFactor: computePlayerTransfermarktAggression(replacement),
      effectiveOvr:
        replacement.baseOvr * posMult * stamMult +
        candidate.slot.synergyBonus +
        clamp(replacement.form ?? 0, -4, 4) +
        1.4,
      h2hDelta: candidate.slot.h2hDelta * 0.9,
      matchRating: 6.0,
      isCaptain: replacement.id === captainId,
      isViceCaptain: replacement.id === viceCaptainId,
      isSubstitute: true,
      enteredMinute: subMin,
      exitedMinute: 90,
    };

    allParticipants.push(subSlot);
    substitutions.push({
      minute: subMin,
      teamId: club.id,
      playerOutId: candidate.slot.player.id,
      playerOutName: candidate.slot.player.name,
      playerOutPos: candidate.slot.assignedPos,
      playerInId: replacement.id,
      playerInName: replacement.name,
      playerInPos: candidate.slot.assignedPos,
      reason,
    });
  }

  substitutions.sort((a, b) => a.minute - b.minute);

  return { allParticipants, substitutions };
}

function getActiveSlotsAtMinute(
  participants: EvaluatedPlayerSlot[],
  minute: number
): EvaluatedPlayerSlot[] {
  const active = participants.filter(
    (s) => s.enteredMinute <= minute && minute <= s.exitedMinute
  );
  return active.length > 0 ? active : participants.slice(0, 11);
}

export function selectQuantumGoalScorer(
  activeXI: EvaluatedPlayerSlot[],
  fermiTemp: number,
  minute = 45
): EvaluatedPlayerSlot {
  const roleScoringMultiplier: Record<PositionCode, number> = {
    ST: 1.0,
    CF: 0.92,
    LW: 0.68,
    RW: 0.68,
    CAM: 0.52,
    CM: 0.22,
    CDM: 0.09,
    LB: 0.055,
    RB: 0.055,
    CB: 0.04,
    GK: 0.0004,
  };

  const energies = activeXI.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.22;
    const staminaFactor = clamp(slot.player.stamina, 15, 100) / 100;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    const freshSubBoost = slot.isSubstitute ? 0.55 : 0;
    const clutchLeaderBoost =
      minute >= 75 && (slot.isCaptain || slot.isViceCaptain) ? 0.55 : 0;
    return -(
      staminaFactor * 3.0 +
      h2hBoost +
      ovrFactor +
      freshSubBoost +
      clutchLeaderBoost
    );
  });

  const mu = average(energies);
  const weights = activeXI.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleScoringMultiplier[slot.assignedPos] ?? 0.15;
    return fermiOccupancy * roleMult;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return activeXI[activeXI.length - 1];

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < activeXI.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return activeXI[i];
  }
  return activeXI[activeXI.length - 1];
}

function selectPenaltyTaker(activeXI: EvaluatedPlayerSlot[]): EvaluatedPlayerSlot {
  const rolePenaltyWeight: Record<PositionCode, number> = {
    ST: 1.0,
    CF: 0.95,
    CAM: 0.88,
    LW: 0.75,
    RW: 0.75,
    CM: 0.62,
    CDM: 0.25,
    LB: 0.18,
    RB: 0.18,
    CB: 0.12,
    GK: 0.01,
  };

  let bestSlot = activeXI[0];
  let bestScore = -1;
  for (const slot of activeXI) {
    const leaderBonus = slot.isCaptain ? 4.5 : slot.isViceCaptain ? 2.5 : 0;
    const score =
      (slot.effectiveOvr + slot.formBonus * 2 + leaderBonus) *
      (rolePenaltyWeight[slot.assignedPos] ?? 0.2);
    if (score > bestScore) {
      bestScore = score;
      bestSlot = slot;
    }
  }
  return bestSlot;
}

function selectPenaltyConcedingDefender(
  defendingActiveXI: EvaluatedPlayerSlot[]
): EvaluatedPlayerSlot {
  const candidates = defendingActiveXI.filter((s) =>
    ['CB', 'LB', 'RB', 'CDM', 'GK'].includes(s.assignedPos)
  );
  const pool = candidates.length > 0 ? candidates : defendingActiveXI;
  const weights = pool.map((s) => {
    const fatigueRisk = Math.max(0.2, (110 - s.player.stamina) / 38);
    const duelLossRisk = s.h2hDelta < 0 ? Math.abs(s.h2hDelta) * 0.24 : 0.25;
    return (fatigueRisk + duelLossRisk) * Math.pow(s.aggressionFactor, 1.35);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

function selectOwnGoalUnfortunateDefender(
  defendingActiveXI: EvaluatedPlayerSlot[]
): EvaluatedPlayerSlot {
  const candidates = defendingActiveXI.filter((s) =>
    ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
  );
  const pool =
    candidates.length > 0
      ? candidates
      : defendingActiveXI.filter((s) => s.assignedPos !== 'GK');
  const weights = pool.map((s) => {
    const fatigueRisk = Math.max(0.2, (110 - s.player.stamina) / 36);
    const duelLossRisk = s.h2hDelta < 0 ? Math.abs(s.h2hDelta) * 0.26 : 0.3;
    return fatigueRisk + duelLossRisk;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

function selectQuantumAssistProvider(
  activeXI: EvaluatedPlayerSlot[],
  scorerId: string,
  fermiTemp: number
): EvaluatedPlayerSlot | null {
  if (Math.random() > 0.8) return null;

  const candidates = activeXI.filter((s) => s.player.id !== scorerId);
  if (candidates.length === 0) return null;

  const roleAssistMultiplier: Record<PositionCode, number> = {
    CAM: 1.0,
    LW: 0.84,
    RW: 0.84,
    CM: 0.72,
    LB: 0.44,
    RB: 0.44,
    CF: 0.56,
    ST: 0.35,
    CDM: 0.32,
    CB: 0.08,
    GK: 0.015,
  };

  const energies = candidates.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.2;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    const freshBoost = slot.isSubstitute ? 0.45 : 0;
    return -(h2hBoost + ovrFactor + freshBoost);
  });

  const mu = average(energies);
  const weights = candidates.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleAssistMultiplier[slot.assignedPos] ?? 0.2;
    return fermiOccupancy * roleMult;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return null;

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[0];
}

function buildRichGoalProcess(params: {
  minute: number;
  scoringClub: ClubSetup;
  defendingClub: ClubSetup;
  scorerSlot: EvaluatedPlayerSlot;
  assistSlot: EvaluatedPlayerSlot | null;
  concedingDefenderSlot: EvaluatedPlayerSlot | null;
  isQuantumTunneling: boolean;
  isPenalty: boolean;
  isOwnGoal: boolean;
  scoreAfterGoal: string;
  prevHomeGoals: number;
  prevAwayGoals: number;
  newHomeGoals: number;
  newAwayGoals: number;
  isHomeScoring: boolean;
}): {
  goalType: GoalProcessType;
  goalTypeLabel: string;
  assistType?: string;
  narrative: string;
} {
  const {
    minute,
    scoringClub,
    defendingClub,
    scorerSlot,
    assistSlot,
    concedingDefenderSlot,
    isQuantumTunneling,
    isPenalty,
    isOwnGoal,
    scoreAfterGoal,
    prevHomeGoals,
    prevAwayGoals,
    newHomeGoals,
    newAwayGoals,
    isHomeScoring,
  } = params;

  const scorerName = scorerSlot.player.name;
  const subTag = scorerSlot.isSubstitute ? ' (pemain pengganti)' : '';
  const assistName = assistSlot?.player.name;

  const totalNew = newHomeGoals + newAwayGoals;
  const teamNew = isHomeScoring ? newHomeGoals : newAwayGoals;
  const oppNew = isHomeScoring ? newAwayGoals : newHomeGoals;
  const teamPrev = isHomeScoring ? prevHomeGoals : prevAwayGoals;
  const oppPrev = isHomeScoring ? prevAwayGoals : prevHomeGoals;

  let scoreContext = `mengubah papan skor menjadi ${scoreAfterGoal}`;
  if (totalNew === 1) {
    scoreContext = `memecah kebuntuan dan membawa ${scoringClub.shortName} unggul ${scoreAfterGoal}`;
  } else if (teamNew === oppNew) {
    scoreContext = `menyamakan kedudukan menjadi ${scoreAfterGoal}`;
  } else if (teamPrev === oppPrev && teamNew > oppNew) {
    scoreContext = `membalikkan keadaan dan membawa ${scoringClub.shortName} memimpin ${scoreAfterGoal}`;
  } else if (teamNew - oppNew >= 2) {
    scoreContext = `memperlebar jarak keunggulan ${scoringClub.shortName} menjadi ${scoreAfterGoal}`;
  }

  const timeTag =
    minute <= 10
      ? `Gol kilat menit ${minute}'!`
      : minute >= 88
      ? `Drama menit akhir (${minute}')!`
      : `Menit ${minute}':`;

  if (isOwnGoal) {
    return {
      goalType: 'OWN_GOAL',
      goalTypeLabel: 'Gol Bunuh Diri',
      assistType: 'Tekanan Lini Serang',
      narrative: pickRandom([
        `${timeTag} Petaka bagi ${defendingClub.name}! Bermaksud menyapu umpan silang deras di mulut gawang, kaki ${scorerName} justru membelokkan bola ke gawang sendiri dan ${scoreContext}.`,
        `${timeTag} Salah komunikasi di kotak penalti membuat sundulan antisipasi ${scorerName} meluncur masuk ke gawang ${defendingClub.shortName}, gol bunuh diri yang ${scoreContext}.`,
      ]),
    };
  }

  if (isPenalty) {
    const foulerName = concedingDefenderSlot?.player.name;
    const foulDetail =
      foulerName && assistName
        ? `Wasit menunjuk titik putih setelah ${foulerName} melanggar ${assistName} di kotak terlarang.`
        : foulerName
        ? `Pelanggaran keras ${foulerName} di area terlarang berbuah hadiah penalti bagi ${scoringClub.shortName}.`
        : `Wasit menghadiahi penalti setelah bek ${defendingClub.shortName} menjatuhkan penyerang lawan.`;

    return {
      goalType: 'PENALTY',
      goalTypeLabel: 'Penalti',
      assistType: assistName ? `Dilanggar (${assistName})` : 'Eksekusi Titik Putih',
      narrative: pickRandom([
        `${timeTag} ${foulDetail} ${scorerName}${subTag} maju sebagai eksekutor dan mengarahkan bola dengan tenang ke pojok gawang, ${scoreContext}.`,
        `${timeTag} ${foulDetail} Sepakan penalti keras ${scorerName}${subTag} gagal dibaca kiper ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (isQuantumTunneling) {
    return {
      goalType: 'LONG_RANGE_SCREAMER',
      goalTypeLabel: 'Tembakan Jarak Jauh',
      assistType: assistName ? `Sodoran ${assistName}` : 'Spekulasi Jarak Jauh',
      narrative: pickRandom([
        `${timeTag} Spekulasi spektakuler! Dari luar kotak penalti, ${scorerName}${subTag}${assistName ? ` menerima sodoran ${assistName} lalu` : ''} melepaskan tembakan roket jarak jauh yang menghujam sudut atas gawang ${defendingClub.shortName}, ${scoreContext}.`,
        `${timeTag} Gol kejutan dari jarak 25 meter! Tembakan keras ${scorerName}${subTag} membelah padatnya pertahanan ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (['CB', 'LB', 'RB'].includes(scorerSlot.assignedPos)) {
    return {
      goalType: 'SET_PIECE_SCRAMBLE',
      goalTypeLabel: 'Bola Mati',
      assistType: assistName ? `Sepak Pojok ${assistName}` : 'Umpan Bola Mati',
      narrative: pickRandom([
        `${timeTag} Skema sepak pojok berjalan sempurna! ${assistName ? `Umpan lambung terukur ${assistName}` : 'Bola mati ke tiang jauh'} disambut tandukan bertenaga ${scorerName}${subTag} yang ${scoreContext}.`,
        `${timeTag} Memenangi duel udara di tengah kemelut depan gawang ${defendingClub.shortName}, ${scorerName}${subTag} menyambar bola mati dan ${scoreContext}.`,
      ]),
    };
  }

  const rollTech = Math.random();
  const isWingerOrCam = ['LW', 'RW', 'CAM', 'CF'].includes(scorerSlot.assignedPos);
  const isHighFormDribbler =
    scorerSlot.formBonus >= 1.2 || scorerSlot.h2hDelta >= 4.5 || Boolean(scorerSlot.isSubstitute);
  const fromFlank =
    scoringClub.strategy.id === 'wing_play' ||
    assistSlot?.zone === 'ATT_LEFT' ||
    assistSlot?.zone === 'ATT_RIGHT' ||
    assistSlot?.assignedPos === 'LB' ||
    assistSlot?.assignedPos === 'RB';

  if (!assistSlot && isWingerOrCam && scorerSlot.effectiveOvr >= 80 && rollTech < 0.16) {
    return {
      goalType: 'FREE_KICK_DIRECT',
      goalTypeLabel: 'Tendangan Bebas',
      assistType: 'Bola Mati Langsung',
      narrative: pickRandom([
        `${timeTag} Eksekusi tendangan bebas kelas dunia! ${scorerName}${subTag} melepaskan sepakan melengkung melewati pagar betis ${defendingClub.shortName} yang bersarang mulus di pojok gawang, ${scoreContext}.`,
        `${timeTag} Dari jarak ideal di depan kotak penalti, tendangan bebas terukur ${scorerName}${subTag} tak mampu dijangkau kiper ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (isHighFormDribbler && rollTech < 0.28) {
    return {
      goalType: 'SOLO_DRIBBLE',
      goalTypeLabel: 'Aksi Dribble Individu',
      assistType: assistName ? `Umpan Awal ${assistName}` : 'Aksi Individu',
      narrative: pickRandom([
        `${timeTag} Aksi individu memukau! ${scorerName}${subTag}${assistName ? ` menerima bola dari ${assistName},` : ''} melewati dua kawalan bek ${defendingClub.shortName} lewat gerakan tipu lincah sebelum menaklukkan kiper dari jarak dekat, ${scoreContext}.`,
        `${timeTag} Tusukan solo dari ${scorerName}${subTag} mengobrak-abrik pertahanan ${defendingClub.shortName}! Setelah mengecoh bek terakhir, ia menceploskan bola dengan dingin dan ${scoreContext}.`,
      ]),
    };
  }

  if (fromFlank && rollTech < 0.56) {
    return {
      goalType: 'HEADER',
      goalTypeLabel: 'Heading / Sundulan',
      assistType: assistName ? `Umpan Silang ${assistName}` : 'Umpan Lambung Sayap',
      narrative: pickRandom([
        `${timeTag} Umpan silang memanjakan dari sisi sayap! ${assistName ? `${assistName} mengirim bola lambung akurat yang` : 'Bola kiriman ke jantung pertahanan'} disambut sundulan tajam ${scorerName}${subTag} ke tiang jauh, ${scoreContext}.`,
        `${timeTag} Melompat paling tinggi di kotak penalti ${defendingClub.shortName}, ${scorerName}${subTag} menanduk umpan silang${assistName ? ` ${assistName}` : ''} dengan akurat dan ${scoreContext}.`,
      ]),
    };
  }

  if (fromFlank && assistSlot && rollTech >= 0.56 && rollTech < 0.8) {
    return {
      goalType: 'TAP_IN_CUTBACK',
      goalTypeLabel: 'Cutback Tap-In',
      assistType: `Umpan Tarik ${assistName}`,
      narrative: pickRandom([
        `${timeTag} Penetrasi hingga garis akhir! ${assistName} mengirim umpan tarik (cutback) mendatar yang disontek mudah oleh ${scorerName}${subTag} di depan gawang kosong, ${scoreContext}.`,
        `${timeTag} Kombinasi sayap cepat dibongkar lewat umpan mendatar ${assistName} kepada ${scorerName}${subTag} yang berdiri bebas untuk melakukan tap-in klinis, ${scoreContext}.`,
      ]),
    };
  }

  if (
    (scoringClub.strategy.id === 'counter_attack' || scoringClub.strategy.id === 'long_ball') &&
    rollTech < 0.72
  ) {
    return {
      goalType: 'COUNTER_ATTACK',
      goalTypeLabel: 'Serangan Balik',
      assistType: assistName ? `Umpan Terobosan ${assistName}` : 'Transisi Cepat',
      narrative: pickRandom([
        `${timeTag} Transisi serangan balik secepat kilat! ${assistName ? `Umpan terobosan jauh ${assistName} membelah garis tinggi ${defendingClub.shortName}, membuat ${scorerName}${subTag}` : `${scorerName}${subTag} berlari sendirian menembus ruang kosong dan`} menaklukkan kiper dalam duel satu lawan satu, ${scoreContext}.`,
        `${timeTag} Dari bertahan berbalik menghukum: ${scorerName}${subTag}${assistName ? ` menuntaskan umpan vertikal ${assistName} lewat` : ' melancarkan'} penyelesaian klinis yang ${scoreContext}.`,
      ]),
    };
  }

  if (rollTech >= 0.84) {
    return {
      goalType: 'VOLLEY_FIRST_TIME',
      goalTypeLabel: 'Tendangan Voli',
      assistType: assistName ? `Umpan Lambung ${assistName}` : 'Bola Pantul Kotak Penalti',
      narrative: pickRandom([
        `${timeTag} Penyelesaian akrobatik! Menyambut bola pantul di kotak penalti${assistName ? ` kiriman ${assistName}` : ''}, ${scorerName}${subTag} melepaskan tendangan voli first-time yang menghujam jala ${defendingClub.shortName}, ${scoreContext}.`,
        `${timeTag} Tanpa mengontrol bola lebih dulu, ${scorerName}${subTag} menyambar umpan${assistName ? ` ${assistName}` : ''} dengan sepakan voli keras yang ${scoreContext}.`,
      ]),
    };
  }

  return {
    goalType: 'PLACING_FINESSE',
    goalTypeLabel: 'Tembakan Placing',
    assistType: assistName ? `Umpan Terobosan ${assistName}` : 'Ruang Tembak Kotak Penalti',
    narrative: pickRandom([
      `${timeTag} Penyelesaian penuh perhitungan! ${assistName ? `Menerima umpan matang ${assistName} di tepi kotak penalti,` : 'Menemukan ruang tembak ideal,'} ${scorerName}${subTag} melepaskan tembakan placing melengkung ke tiang jauh yang tak terjangkau kiper ${defendingClub.shortName}, ${scoreContext}.`,
      `${timeTag} Aliran bola rapi ${scoringClub.shortName} diakhiri dengan sepakan placing mendatar nan terarah dari ${scorerName}${subTag}${assistName ? ` hasil kerja sama dengan ${assistName}` : ''}, ${scoreContext}.`,
    ]),
  };
}

// ============================================================================
// SISTEM EVOLUSI RATING PEMAIN (ANTI-INFLASI) & REKAP STATISTIK PER PEMAIN
// ============================================================================

/**
 * Menghitung perubahan progres OVR pemain dari satu pertandingan berdasarkan:
 * - Selisih Match Rating dari angka netral 6.0
 * - Kurva usia (pertumbuhan pemain muda vs stabilitas puncak vs penurunan veteran)
 * - Kontribusi kunci (MOTM, gol, assist, clean sheet) & kesalahan fatal (kartu merah, GBD, penalti)
 * - Diminishing returns (soft cap di atas OVR 88+) agar tidak terjadi inflasi rating liga
 */
function computeAntiInflationOvrDelta(params: {
  slot: EvaluatedPlayerSlot;
  minutesPlayed: number;
  goals: number;
  assists: number;
  ownGoals: number;
  penaltiesConceded: number;
  yellowCard: boolean;
  redCard: boolean;
  isMotm: boolean;
  teamCleanSheet: boolean;
}): number {
  const {
    slot,
    minutesPlayed,
    goals,
    assists,
    ownGoals,
    penaltiesConceded,
    yellowCard,
    redCard,
    isMotm,
    teamCleanSheet,
  } = params;

  const p = slot.player;
  if (p.originClubId === 'academy' || minutesPlayed < 15) return 0;

  const minuteFactor = clamp(minutesPlayed / 90, 0.2, 1.0);
  const ratingDiff = slot.matchRating - 6.0;

  // Baseline umur & potensi pertumbuhan
  let ageBaseline = 0;
  let growthSensitivity = 0.024;
  if (p.age <= 21) {
    ageBaseline = 0.018;
    growthSensitivity = 0.036;
  } else if (p.age <= 24) {
    ageBaseline = 0.008;
    growthSensitivity = 0.028;
  } else if (p.age <= 29) {
    ageBaseline = -0.004;
    growthSensitivity = 0.021;
  } else if (p.age <= 32) {
    ageBaseline = -0.018;
    growthSensitivity = 0.018;
  } else {
    ageBaseline = -0.034;
    growthSensitivity = 0.015;
  }

  let rawDelta = (ageBaseline + ratingDiff * growthSensitivity) * minuteFactor;

  // Bonus kontribusi nyata
  if (isMotm) rawDelta += 0.035;
  rawDelta += goals * 0.016 + assists * 0.012;
  if (teamCleanSheet && ['GK', 'CB', 'LB', 'RB'].includes(slot.assignedPos)) {
    rawDelta += 0.01;
  }

  // Penalti kesalahan fatal
  if (redCard) rawDelta -= 0.095;
  if (ownGoals > 0) rawDelta -= ownGoals * 0.085;
  if (penaltiesConceded > 0) rawDelta -= penaltiesConceded * 0.055;
  if (yellowCard) rawDelta -= 0.012;

  // Mekanisme Anti-Inflasi (Soft Cap & Diminishing Returns untuk pemain elite)
  if (rawDelta > 0) {
    if (p.baseOvr >= 92) rawDelta *= 0.12;
    else if (p.baseOvr >= 89) rawDelta *= 0.28;
    else if (p.baseOvr >= 86) rawDelta *= 0.52;
    else if (p.baseOvr >= 83) rawDelta *= 0.78;
  } else if (rawDelta < 0 && p.baseOvr >= 89) {
    // Pemain sangat elite sedikit lebih cepat terkoreksi jika tampil buruk
    rawDelta *= 1.15;
  }

  return Number(clamp(rawDelta, -0.18, 0.16).toFixed(3));
}

function buildTeamPlayerStatLines(params: {
  participants: EvaluatedPlayerSlot[];
  substitutions: MatchSubstitutionEvent[];
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  teamId: string;
  teamStats: TeamMatchStatistics;
  teamGoalsFor: number;
  teamGoalsAgainst: number;
  teamWon: boolean;
  teamDrew: boolean;
}): PlayerMatchStatLine[] {
  const {
    participants,
    substitutions,
    goals,
    events,
    teamId,
    teamStats,
    teamGoalsFor,
    teamGoalsAgainst,
    teamWon,
    teamDrew,
  } = params;

  const goalMargin = teamGoalsFor - teamGoalsAgainst;

  // Distribusi proporsional statistik tim (tembakan & pelanggaran) ke individu pemain
  const outfieldParticipants = participants.filter((s) => s.assignedPos !== 'GK');
  const shotWeights = outfieldParticipants.map((s) => {
    const mins = Math.max(5, s.exitedMinute - s.enteredMinute);
    const roleW = ['ST', 'CF'].includes(s.assignedPos)
      ? 3.2
      : ['LW', 'RW', 'CAM'].includes(s.assignedPos)
      ? 2.3
      : ['CM'].includes(s.assignedPos)
      ? 1.1
      : 0.45;
    return roleW * (mins / 90);
  });
  const totalShotW = Math.max(0.1, shotWeights.reduce((a, b) => a + b, 0));

  const foulWeights = outfieldParticipants.map((s) => {
    const mins = Math.max(5, s.exitedMinute - s.enteredMinute);
    const roleW = ['CDM', 'CB', 'LB', 'RB'].includes(s.assignedPos) ? 1.8 : 1.0;
    return roleW * s.aggressionFactor * (mins / 90);
  });
  const totalFoulW = Math.max(0.1, foulWeights.reduce((a, b) => a + b, 0));

  const lines: PlayerMatchStatLine[] = participants.map((slot) => {
    const pid = slot.player.id;
    const minutesPlayed = Math.max(1, slot.exitedMinute - slot.enteredMinute);

    const subIn = substitutions.find((sub) => sub.playerInId === pid);
    const subOut = substitutions.find((sub) => sub.playerOutId === pid);

    const nonPenGoals = goals.filter(
      (g) => g.teamId === teamId && g.scorerId === pid && !g.isOwnGoal && !g.isPenalty
    ).length;
    const penGoals = goals.filter(
      (g) => g.teamId === teamId && g.scorerId === pid && g.isPenalty
    ).length;
    const totalPlayerGoals = nonPenGoals + penGoals;

    const pAssists = goals.filter(
      (g) => g.teamId === teamId && g.assistId === pid && !g.isOwnGoal
    ).length;

    const ownGoalsCommitted = goals.filter(
      (g) => g.isOwnGoal && g.scorerId === pid
    ).length;
    const penaltiesConceded = goals.filter(
      (g) => g.isPenalty && g.concededPenaltyById === pid
    ).length;

    const yellowCard = events.some(
      (e) => e.playerId === pid && e.type === 'YELLOW_CARD'
    );
    const redCard = events.some(
      (e) => e.playerId === pid && e.type === 'RED_CARD'
    );

    const outIdx = outfieldParticipants.findIndex((o) => o.player.id === pid);
    const shareShot = outIdx >= 0 ? shotWeights[outIdx] / totalShotW : 0;
    const shareFoul = outIdx >= 0 ? foulWeights[outIdx] / totalFoulW : 0;

    const estShotsOnTarget =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            totalPlayerGoals,
            Math.round(teamStats.shotsOnTarget * shareShot)
          );
    const estShots =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            estShotsOnTarget,
            Math.round(teamStats.shots * shareShot)
          );

    const estFouls =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            (yellowCard ? 1 : 0) + (redCard ? 1 : 0) + penaltiesConceded,
            Math.round(teamStats.fouls * shareFoul)
          );

    const gkSaves = slot.assignedPos === 'GK' ? teamStats.saves : 0;
    const keyDuelsWon = Math.max(
      0,
      Math.round(
        (minutesPlayed / 90) *
          clamp(3.2 + slot.h2hDelta * 0.45 + sampleGaussian(0.8), 0, 11)
      )
    );

    // Hitung Match Rating (1.0 - 10.0, netral 6.0)
    let rating = 6.0;
    const timeWeight = clamp(minutesPlayed / 90, 0.35, 1.0);

    if (slot.assignedPos === 'GK') {
      const saveContribution = Math.min(2.8, gkSaves * 0.36);
      const concededPenalty = teamGoalsAgainst * 0.48;
      const cleanSheetBonus =
        teamGoalsAgainst === 0 ? (gkSaves >= 3 ? 0.65 : 0.2) : 0;
      rating +=
        saveContribution -
        concededPenalty +
        cleanSheetBonus +
        (teamWon ? 0.22 : teamDrew ? 0.05 : -0.1);
    } else if (['CB', 'LB', 'RB'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.085, -0.95, 0.9) * timeWeight;
      const cleanSheetMod =
        (teamGoalsAgainst === 0 ? 0.55 : -teamGoalsAgainst * 0.22) * timeWeight;
      rating +=
        duelMod +
        cleanSheetMod +
        nonPenGoals * 1.45 +
        penGoals * 0.9 +
        pAssists * 0.9 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    } else if (['CDM', 'CM', 'CAM'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.095, -0.95, 0.95) * timeWeight;
      const controlMod =
        ((teamStats.passAccuracy - 78) * 0.02 + (teamStats.possession - 50) * 0.012) *
        timeWeight;
      rating +=
        duelMod +
        controlMod +
        nonPenGoals * 1.3 +
        penGoals * 0.85 +
        pAssists * 0.9 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    } else {
      const duelMod = clamp(slot.h2hDelta * 0.08, -0.85, 0.85) * timeWeight;
      const missedChancesPenalty =
        totalPlayerGoals === 0 && teamStats.bigChances >= 3 && minutesPlayed >= 60
          ? -0.35
          : 0;
      rating +=
        duelMod +
        missedChancesPenalty +
        nonPenGoals * 1.3 +
        penGoals * 0.85 +
        pAssists * 0.85 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    }

    if ((teamWon || teamDrew) && slot.isCaptain) rating += 0.15;
    if ((teamWon || teamDrew) && slot.isViceCaptain) rating += 0.1;
    if (goalMargin <= -3) rating -= 0.35 * timeWeight;

    // Kesalahan fatal
    if (ownGoalsCommitted > 0) rating -= ownGoalsCommitted * 2.2;
    if (penaltiesConceded > 0) rating -= penaltiesConceded * 1.35;
    if (yellowCard) rating -= 0.4;
    if (redCard) rating -= 2.4;

    rating += sampleGaussian(0.11);
    slot.matchRating = Number(clamp(rating, 1.0, 10.0).toFixed(1));

    return {
      playerId: pid,
      playerName: slot.player.name,
      teamId,
      assignedPos: slot.assignedPos,
      isStarter: !slot.isSubstitute,
      isCaptain: slot.isCaptain,
      isViceCaptain: slot.isViceCaptain,
      minutesPlayed,
      subInMinute: subIn?.minute,
      subOutMinute: subOut?.minute,
      subReason: subOut?.reason,
      goals: totalPlayerGoals,
      assists: pAssists,
      shots: estShots,
      shotsOnTarget: estShotsOnTarget,
      keyDuelsWon,
      foulsCommitted: estFouls,
      saves: gkSaves,
      goalsConceded: slot.assignedPos === 'GK' ? teamGoalsAgainst : 0,
      yellowCard,
      redCard,
      ownGoals: ownGoalsCommitted,
      matchRating: slot.matchRating,
      ovrDelta: 0, // Diisi setelah MOTM ditentukan
    };
  });

  return lines;
}

function computeOrnsteinUhlenbeckNextForm(
  slot: EvaluatedPlayerSlot,
  matchRating: number,
  minutesPlayed: number
): number {
  const currentForm = clamp(slot.player.form ?? 0, -4, 4);
  const theta = 0.28;
  const sigma = 0.4;
  const gaussianNoise = sampleGaussian(0.48);

  const exposure = clamp(minutesPlayed / 90, 0.25, 1.0);
  const ratingDelta = (matchRating - 6.0) * 0.38 * exposure;
  const nextForm =
    currentForm + theta * (0 - currentForm) + ratingDelta + sigma * gaussianNoise;

  return Number(clamp(nextForm, -4.0, 4.0).toFixed(2));
}

export function evaluateQuantumDisciplineAndInjuries(
  evaluatedXI: EvaluatedPlayerSlot[],
  teamId: string,
  strategy: Strategy,
  leadership: LeadershipImpactSummary
): DisciplineInjuryEvent[] {
  const events: DisciplineInjuryEvent[] = [];
  const temp = strategy.quantumParams.fermiTemp;
  const leaderDisciplineDamping = 1 - leadership.leadershipLevel * 0.18;

  for (const slot of evaluatedXI) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const fatigue = 100 - clamp(p.stamina, 0, 100);
    const duelPressure = slot.h2hDelta < -2 ? Math.abs(slot.h2hDelta) * 0.85 : 0;

    const injuryOccupancy =
      1 / (safeExp((60 - (fatigue + duelPressure)) / (temp * 6)) + 1);
    const injuryProb = injuryOccupancy * 0.1;

    if (Math.random() < injuryProb) {
      const weeks = Math.floor(Math.random() * 2) + 1;
      const minute = Math.floor(Math.random() * 76) + 10; // Menit 10 - 85
      events.push({
        minute,
        playerId: p.id,
        playerName: p.name,
        teamId,
        type: 'INJURY',
        injuryWeeks: weeks,
        suspendedNextWeek: false,
      });
    }

    const aggroBoost = (slot.aggressionFactor - 1.0) * 24;
    const aggroEnergy =
      67 - (fatigue * 0.34 + duelPressure * 0.9 + (temp - 1) * 14 + aggroBoost);
    const cardOccupancy = 1 / (safeExp(aggroEnergy / 12) + 1);

    if (Math.random() < cardOccupancy * 0.21 * slot.aggressionFactor) {
      const minute = Math.floor(Math.random() * 82) + 8;
      const redShare = clamp(
        0.055 * slot.aggressionFactor * leaderDisciplineDamping,
        0.02,
        0.14
      );
      if (Math.random() < redShare) {
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'RED_CARD',
          suspendedNextWeek: true,
        });
      } else {
        const willSuspend = (p.yellowCards + 1) % 5 === 0;
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'YELLOW_CARD',
          suspendedNextWeek: willSuspend,
        });
      }
    }
  }

  return events;
}

/**
 * Menghitung beban stamina proporsional terhadap menit bermain riil (starter vs pemain diganti vs pemain pengganti).
 */
function computeRealisticSeasonStaminaBalance(
  participants: EvaluatedPlayerSlot[],
  strategy: Strategy,
  lossMap: Record<string, number>,
  recoveryMap: Record<string, number>
): void {
  const posExertionMod: Record<PositionCode, number> = {
    GK: 0.42,
    CB: 0.85,
    ST: 0.95,
    CF: 0.98,
    CAM: 1.02,
    CDM: 1.06,
    CM: 1.1,
    LW: 1.12,
    RW: 1.12,
    LB: 1.14,
    RB: 1.14,
  };

  for (const slot of participants) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const minutesPlayed = Math.max(1, slot.exitedMinute - slot.enteredMinute);
    const minuteFraction = clamp(minutesPlayed / 90, 0.1, 1.0);

    const baseMatchExertion = 10.5 + strategy.staminaDrain * 0.48;
    const roleLoad = posExertionMod[slot.assignedPos] ?? 1.0;
    const ageFatigueFactor =
      p.age >= 33 ? 1.24 : p.age >= 30 ? 1.12 : p.age <= 22 ? 0.92 : 1.0;
    const duelExtraDrain =
      slot.h2hDelta < -2.5 ? clamp(Math.abs(slot.h2hDelta) * 0.35, 0, 3.5) : 0;

    const matchExertion =
      (baseMatchExertion * roleLoad * ageFatigueFactor + duelExtraDrain) *
        minuteFraction +
      sampleGaussian(0.9);

    const weeklyRecoveryWhilePlaying =
      p.age >= 32 ? 7.5 : p.age <= 23 ? 10.5 : 9.0;

    // Jika pemain masuk sebentar di akhir laga (< 30 menit), pemulihan mingguannya lebih besar dari beban laga
    const netDelta = Math.round(
      clamp(matchExertion - weeklyRecoveryWhilePlaying, -6, 16)
    );

    lossMap[p.id] = netDelta;
    recoveryMap[p.id] = netDelta < 0 ? Math.abs(netDelta) : 0;
  }
}

// ============================================================================
// SISTEMATIKA SKOR REALISTIS & RELASI STATISTIK PERTANDINGAN
// ============================================================================

const STRATEGY_POSSESSION_BIAS: Record<string, number> = {
  tiki_taka: 9.5,
  total_football: 7.5,
  overload_midfield: 6.5,
  gegenpressing: 4.5,
  high_line_offside: 3.0,
  wing_play: 1.5,
  long_ball: -4.5,
  counter_attack: -6.5,
  catenaccio: -8.0,
  park_the_bus: -10.5,
};

const STRATEGY_GOAL_PROFILE: Record<
  string,
  { attackFactor: number; defenseLeakFactor: number }
> = {
  total_football: { attackFactor: 1.22, defenseLeakFactor: 1.14 },
  gegenpressing: { attackFactor: 1.18, defenseLeakFactor: 1.16 },
  high_line_offside: { attackFactor: 1.12, defenseLeakFactor: 1.18 },
  wing_play: { attackFactor: 1.06, defenseLeakFactor: 1.02 },
  tiki_taka: { attackFactor: 1.05, defenseLeakFactor: 0.88 },
  overload_midfield: { attackFactor: 1.0, defenseLeakFactor: 0.92 },
  counter_attack: { attackFactor: 0.98, defenseLeakFactor: 0.88 },
  long_ball: { attackFactor: 0.92, defenseLeakFactor: 0.95 },
  catenaccio: { attackFactor: 0.78, defenseLeakFactor: 0.74 },
  park_the_bus: { attackFactor: 0.68, defenseLeakFactor: 0.66 },
};

const STRATEGY_DIRECTNESS_BONUS: Record<string, number> = {
  gegenpressing: 2.0,
  total_football: 1.8,
  counter_attack: 2.4,
  wing_play: 1.6,
  long_ball: 1.4,
  tiki_taka: 0.5,
  overload_midfield: 0.8,
  high_line_offside: 1.2,
  catenaccio: -1.6,
  park_the_bus: -2.4,
};

const STRATEGY_OFFSIDE_TRAP_BIAS: Record<string, number> = {
  high_line_offside: 3.8,
  gegenpressing: 2.1,
  total_football: 1.8,
  tiki_taka: 1.3,
  overload_midfield: 0.9,
  wing_play: 0.6,
  counter_attack: -0.4,
  long_ball: -0.5,
  catenaccio: -1.6,
  park_the_bus: -2.2,
};

interface PreliminaryTeamFlow {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  passAccuracy: number;
  fouls: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  boxAttackNet: number;
  flankNetSum: number;
  avgSynergy: number;
  oppGkOvr: number;
}

function computePreliminaryMatchFlow(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeCoachMultiplier: number;
  awayCoachMultiplier: number;
  interferenceCosine: number;
  h2h: {
    duels: ZoneDuelSummary[];
    homeAttackVsAwayDefDelta: number;
    awayAttackVsHomeDefDelta: number;
    leftFlankHomeNet: number;
    leftFlankAwayNet: number;
    rightFlankHomeNet: number;
    rightFlankAwayNet: number;
  };
  events: DisciplineInjuryEvent[];
}): {
  home: PreliminaryTeamFlow;
  away: PreliminaryTeamFlow;
} {
  const {
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier,
    awayCoachMultiplier,
    interferenceCosine,
    h2h,
    events,
  } = params;

  const homeYellowCards = events.filter(
    (e) => e.teamId === home.id && e.type === 'YELLOW_CARD'
  ).length;
  const awayYellowCards = events.filter(
    (e) => e.teamId === away.id && e.type === 'YELLOW_CARD'
  ).length;
  const homeRedCards = events.filter(
    (e) => e.teamId === home.id && e.type === 'RED_CARD'
  ).length;
  const awayRedCards = events.filter(
    (e) => e.teamId === away.id && e.type === 'RED_CARD'
  ).length;

  const midDuel = h2h.duels.find((d) => d.zoneName === 'MIDFIELD');
  const midDelta = midDuel ? midDuel.delta : 0;

  const catBias = (cat: string) =>
    cat === 'Control' ? 3.5 : cat === 'Attacking' ? 1.5 : cat === 'Defensive' ? -3.5 : 0;

  const stratPossDiff =
    (STRATEGY_POSSESSION_BIAS[home.strategy.id] ?? 0) -
    (STRATEGY_POSSESSION_BIAS[away.strategy.id] ?? 0);
  const formCatDiff =
    catBias(home.formation.category) - catBias(away.formation.category);
  const coachControlDiff = (homeCoachMultiplier - awayCoachMultiplier) * 12;
  const phaseControlShift = interferenceCosine * 3.8;
  const redCardPossPenalty = (awayRedCards - homeRedCards) * 8.0;

  const rawHomePoss =
    50 +
    midDelta * 0.85 +
    stratPossDiff * 0.65 +
    formCatDiff +
    coachControlDiff +
    phaseControlShift +
    redCardPossPenalty +
    sampleGaussian(2.6);

  const homePossession = Math.round(clamp(rawHomePoss, 25, 75));
  const awayPossession = 100 - homePossession;

  const buildFlow = (
    xi: EvaluatedPlayerSlot[],
    oppXi: EvaluatedPlayerSlot[],
    club: ClubSetup,
    oppClub: ClubSetup,
    possession: number,
    boxAttackNet: number,
    flankNetSum: number,
    ownYellowCards: number,
    ownRedCards: number,
    oppRedCards: number,
    oppCoachMult: number
  ): PreliminaryTeamFlow => {
    const attSlots = xi.filter(
      (s) => s.zone.startsWith('ATT') || s.assignedPos === 'CAM'
    );
    const midSlots = xi.filter((s) => s.zone === 'MID_CENTER');
    const oppDefSlots = oppXi.filter(
      (s) => s.zone.startsWith('DEF') || s.zone === 'GK'
    );

    const avgAttOvr = average(attSlots.map((s) => s.effectiveOvr));
    const avgAttForm = average(attSlots.map((s) => s.formBonus));
    const avgAttStamina = average(attSlots.map((s) => s.player.stamina));
    const avgMidOvr = average(midSlots.map((s) => s.effectiveOvr));
    const avgSynergy = average(xi.map((s) => s.synergyBonus));
    const avgOppDefOvr = average(oppDefSlots.map((s) => s.effectiveOvr));
    const oppGkSlot = oppXi.find((s) => s.assignedPos === 'GK') ?? oppXi[0];
    const oppGkOvr = oppGkSlot?.effectiveOvr ?? 75;

    const possChanceFactor = (possession - 50) * 0.13;
    const zoneChanceFactor =
      clamp(boxAttackNet, -14, 18) * 0.21 + clamp(flankNetSum, -18, 24) * 0.11;
    const tempoFactor = (club.strategy.staminaDrain - 10) * 0.22;
    const styleDirectness = STRATEGY_DIRECTNESS_BONUS[club.strategy.id] ?? 0;
    const formShotBoost = avgAttForm * 0.4;
    const manAdvantageMod = oppRedCards * 2.4 - ownRedCards * 2.6;

    const expectedShots =
      11.2 +
      possChanceFactor +
      zoneChanceFactor +
      tempoFactor +
      styleDirectness +
      formShotBoost +
      manAdvantageMod +
      sampleGaussian(2.1);

    const shots = Math.max(4, Math.round(clamp(expectedShots, 4, 26)));

    const strikerAccuracyFactor =
      (avgAttOvr - avgOppDefOvr) * 0.005 +
      (avgAttStamina - 75) * 0.0018 +
      avgAttForm * 0.014 +
      avgSynergy * 0.004;

    const onTargetRatio = clamp(
      0.38 + strikerAccuracyFactor + sampleGaussian(0.05),
      0.25,
      0.62
    );

    const shotsOnTarget = clamp(Math.round(shots * onTargetRatio), 1, shots - 1);

    const stylePassMod =
      club.strategy.id === 'tiki_taka'
        ? 4.2
        : club.strategy.id === 'total_football'
        ? 2.8
        : club.strategy.id === 'long_ball'
        ? -5.2
        : club.strategy.id === 'counter_attack'
        ? -2.8
        : 0;

    const passAccuracy = Math.round(
      clamp(
        75 +
          (possession - 50) * 0.32 +
          (avgMidOvr - 75) * 0.28 +
          avgSynergy * 0.55 +
          stylePassMod +
          sampleGaussian(1.4),
        66,
        95
      )
    );

    const avgTeamAggression = average(xi.map((s) => s.aggressionFactor));
    const lostDuelsCount = xi.filter((s) => s.h2hDelta < -2.0).length;
    const avgTeamStamina = average(xi.map((s) => s.player.stamina));
    const fatigueFoulMod = Math.max(0, 78 - avgTeamStamina) * 0.11;
    const aggroFoulMod =
      (club.strategy.quantumParams.fermiTemp - 1.0) * 6.5 +
      (avgTeamAggression - 1.0) * 8.5 +
      (club.strategy.staminaDrain - 10) * 0.22;

    const minFoulsFromCards = ownYellowCards * 2 + ownRedCards * 2 + 3;
    const expectedFouls =
      7.2 +
      aggroFoulMod +
      lostDuelsCount * 0.52 +
      fatigueFoulMod +
      sampleGaussian(1.7);

    const fouls = Math.max(
      minFoulsFromCards,
      Math.round(clamp(expectedFouls, minFoulsFromCards, 24))
    );

    const oppTrapBias = STRATEGY_OFFSIDE_TRAP_BIAS[oppClub.strategy.id] ?? 0;
    const oppDisciplineFactor =
      (avgOppDefOvr - 74) * 0.12 + (oppCoachMult - 0.85) * 4.5;
    const ownVerticality =
      club.strategy.id === 'counter_attack' || club.strategy.id === 'long_ball'
        ? 1.1
        : 0.3;

    const expectedOffsides =
      1.6 +
      oppTrapBias +
      oppDisciplineFactor +
      ownVerticality +
      sampleGaussian(0.95);

    const offsides = Math.max(0, Math.round(clamp(expectedOffsides, 0, 10)));

    return {
      possession,
      shots,
      shotsOnTarget,
      passAccuracy,
      fouls,
      offsides,
      yellowCards: ownYellowCards,
      redCards: ownRedCards,
      boxAttackNet,
      flankNetSum,
      avgSynergy,
      oppGkOvr,
    };
  };

  return {
    home: buildFlow(
      homeEvaluatedXI,
      awayEvaluatedXI,
      home,
      away,
      homePossession,
      h2h.homeAttackVsAwayDefDelta,
      h2h.leftFlankHomeNet + h2h.rightFlankHomeNet,
      homeYellowCards,
      homeRedCards,
      awayRedCards,
      awayCoachMultiplier
    ),
    away: buildFlow(
      awayEvaluatedXI,
      homeEvaluatedXI,
      away,
      home,
      awayPossession,
      h2h.awayAttackVsHomeDefDelta,
      h2h.leftFlankAwayNet + h2h.rightFlankAwayNet,
      awayYellowCards,
      awayRedCards,
      homeRedCards,
      homeCoachMultiplier
    ),
  };
}

function finalizeMatchStatisticsWithConservation(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeFlow: PreliminaryTeamFlow;
  awayFlow: PreliminaryTeamFlow;
  homeGoals: number;
  awayGoals: number;
  homeOwnGoalsFor: number;
  awayOwnGoalsFor: number;
  homePenalties: number;
  awayPenalties: number;
  homeTunnelGoals: number;
  awayTunnelGoals: number;
}): {
  home: TeamMatchStatistics;
  away: TeamMatchStatistics;
} {
  const {
    home,
    away,
    homeFlow,
    awayFlow,
    homeGoals,
    awayGoals,
    homeOwnGoalsFor,
    awayOwnGoalsFor,
    homePenalties,
    awayPenalties,
    homeTunnelGoals,
    awayTunnelGoals,
  } = params;

  const finalizeSide = (
    club: ClubSetup,
    flow: PreliminaryTeamFlow,
    goalsScored: number,
    oppGoalsScored: number,
    ownGoalsBenefited: number,
    penaltiesScored: number,
    tunnelGoals: number
  ) => {
    const chasingBoost = oppGoalsScored > goalsScored ? 2 : 0;

    const nonOwnGoals = Math.max(0, goalsScored - ownGoalsBenefited);
    const gkPresenceBonus = flow.oppGkOvr >= 82 ? 1 : 0;
    const minSavesByOppGk = Math.max(
      1,
      Math.round(flow.shotsOnTarget * 0.52) + gkPresenceBonus
    );

    const shotsOnTarget = Math.max(
      flow.shotsOnTarget,
      nonOwnGoals + minSavesByOppGk,
      goalsScored
    );

    const minWideOrBlocked = Math.max(2, Math.round(shotsOnTarget * 0.55));
    const shots = Math.max(
      flow.shots + chasingBoost,
      shotsOnTarget + minWideOrBlocked
    );

    const savedByOppGk = Math.max(0, shotsOnTarget - nonOwnGoals);

    const expectedBigChances =
      shotsOnTarget * 0.4 +
      Math.max(0, flow.boxAttackNet) * 0.1 +
      flow.avgSynergy * 0.06 +
      penaltiesScored * 0.9 +
      tunnelGoals * 0.75 +
      sampleGaussian(0.45);

    const bigChances = clamp(
      Math.max(goalsScored, Math.round(expectedBigChances)),
      goalsScored,
      shots
    );

    const blockedOrWide = Math.max(0, shots - shotsOnTarget);
    const wingPressFactor =
      (club.formation.hasWingPresence ? 1.2 : 0) +
      club.strategy.wingZoneBonus * 14 +
      Math.max(0, flow.flankNetSum) * 0.13;

    const expectedCorners =
      blockedOrWide * 0.38 +
      savedByOppGk * 0.25 +
      wingPressFactor +
      (flow.possession - 50) * 0.05 +
      sampleGaussian(1.2);

    const corners = Math.max(1, Math.round(clamp(expectedCorners, 1, 16)));

    return {
      shots,
      shotsOnTarget,
      savedByOppGk,
      bigChances,
      corners,
    };
  };

  const hFinal = finalizeSide(
    home,
    homeFlow,
    homeGoals,
    awayGoals,
    homeOwnGoalsFor,
    homePenalties,
    homeTunnelGoals
  );

  const aFinal = finalizeSide(
    away,
    awayFlow,
    awayGoals,
    homeGoals,
    awayOwnGoalsFor,
    awayPenalties,
    awayTunnelGoals
  );

  return {
    home: {
      possession: homeFlow.possession,
      shots: hFinal.shots,
      shotsOnTarget: hFinal.shotsOnTarget,
      bigChances: hFinal.bigChances,
      saves: aFinal.savedByOppGk,
      corners: hFinal.corners,
      fouls: homeFlow.fouls,
      offsides: homeFlow.offsides,
      yellowCards: homeFlow.yellowCards,
      redCards: homeFlow.redCards,
      passAccuracy: homeFlow.passAccuracy,
    },
    away: {
      possession: awayFlow.possession,
      shots: aFinal.shots,
      shotsOnTarget: aFinal.shotsOnTarget,
      bigChances: aFinal.bigChances,
      saves: hFinal.savedByOppGk,
      corners: aFinal.corners,
      fouls: awayFlow.fouls,
      offsides: awayFlow.offsides,
      yellowCards: awayFlow.yellowCards,
      redCards: awayFlow.redCards,
      passAccuracy: awayFlow.passAccuracy,
    },
  };
}

function generateVariedMatchNarrative(
  home: ClubSetup,
  away: ClubSetup,
  homeGoals: number,
  awayGoals: number,
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN',
  interferenceCosine: number,
  zoneDuels: ZoneDuelSummary[],
  goals: GoalEvent[],
  events: DisciplineInjuryEvent[],
  substitutions: MatchSubstitutionEvent[],
  motmName: string,
  motmRating: number,
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics }
): MatchNarrative {
  const goalDiff = Math.abs(homeGoals - awayGoals);
  const winner = outcome === 'HOME_WIN' ? home : outcome === 'AWAY_WIN' ? away : null;
  const loser = outcome === 'HOME_WIN' ? away : outcome === 'AWAY_WIN' ? home : null;

  let headline = '';
  if (outcome === 'DRAW') {
    if (homeGoals === 0) {
      headline = pickRandom([
        `Pertahanan Baja! ${home.name} dan ${away.name} Berbagi Angka Tanpa Gol`,
        `Buntu di Depan Gawang, Duel ${home.shortName} vs ${away.shortName} Berakhir Kacamata`,
        `Disiplin Lini Belakang Redam Semua Peluang ${home.name} dan ${away.name}`,
      ]);
    } else if (homeGoals >= 3) {
      headline = pickRandom([
        `Hujan Gol! Drama ${homeGoals}-${awayGoals} Warnai Duel Sengit ${home.name} Kontra ${away.name}`,
        `Adu Serang Terbuka Tanpa Henti, ${home.shortName} dan ${away.shortName} Imbang ${homeGoals}-${awayGoals}`,
      ]);
    } else {
      headline = pickRandom([
        `Sama Kuat! ${home.name} dan ${away.name} Harus Puas Bermain Imbang ${homeGoals}-${awayGoals}`,
        `Duel Berimbang di Lapangan Tengah Berakhir ${homeGoals}-${awayGoals}`,
        `Poin Terbagi Adil Usai Pertarungan Ketat ${home.shortName} Melawan ${away.shortName}`,
      ]);
    }
  } else if (winner && loser) {
    const winnerPoss =
      outcome === 'HOME_WIN' ? matchStats.home.possession : matchStats.away.possession;

    if (winnerPoss <= 41) {
      headline = pickRandom([
        `Serangan Balik Mematikan! ${winner.name} Tumbangkan ${loser.name} ${homeGoals}-${awayGoals} Meski Kalah Penguasaan Bola`,
        `Efisiensi Tingkat Tinggi: ${winner.shortName} Curi Kemenangan ${homeGoals}-${awayGoals} dengan ${winnerPoss}% Penguasaan Bola`,
      ]);
    } else if (goalDiff >= 3) {
      headline = pickRandom([
        `Pesta Gol! ${winner.name} Tampil Digdaya Tumbangkan ${loser.name} ${homeGoals}-${awayGoals}`,
        `Dominasi Total ${winner.name} Tak Terbendung Saat Melibas ${loser.name}`,
      ]);
    } else if (outcome === 'AWAY_WIN') {
      headline = pickRandom([
        `Mencuri Poin Penuh! ${away.name} Bungkam Tuan Rumah ${home.name} ${homeGoals}-${awayGoals}`,
        `Tampil Efektif di Kandang Lawan, ${away.name} Pulang dengan Kemenangan Penting`,
      ]);
    } else {
      headline = pickRandom([
        `${home.name} Amankan Tiga Poin Berharga Usai Tekuk ${away.name} ${homeGoals}-${awayGoals}`,
        `Kemenangan Tipis Nan Krusial Diraih ${home.shortName} Atas ${away.shortName}`,
      ]);
    }
  }

  const sortedZones = [...zoneDuels].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const topZone = sortedZones[0];
  const zoneLabelMap: Record<ZoneDuelSummary['zoneName'], string> = {
    MIDFIELD: 'lini tengah',
    LEFT_FLANK: 'sektor sayap kiri',
    RIGHT_FLANK: 'sektor sayap kanan',
    PENALTY_BOX: 'area kotak penalti',
  };
  const dominantTeamName = topZone.delta >= 0 ? home.name : away.name;
  const zoneDesc = zoneLabelMap[topZone.zoneName];

  const summary = pickRandom([
    `${home.shortName} mencatatkan ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran), sementara ${away.shortName} membalas lewat ${matchStats.away.shots} percobaan peluang di laga yang dikuasai ${dominantTeamName} pada ${zoneDesc}.`,
    `Pertandingan berlangsung intens dengan total ${matchStats.home.fouls + matchStats.away.fouls} pelanggaran dan ${matchStats.home.offsides + matchStats.away.offsides} jebakan offside, di mana ${dominantTeamName} tampil lebih efektif memanfaatkan ruang di ${zoneDesc}.`,
  ]);

  let tacticalNote = '';
  if (interferenceCosine > 0.25) {
    tacticalNote = `Pendekatan ${home.strategy.name} milik ${home.name} terbukti jitu meredam pola ${away.strategy.name} yang diterapkan ${away.name}.`;
  } else if (interferenceCosine < -0.25) {
    tacticalNote = `Skema ${away.strategy.name} dari ${away.name} berhasil mengunci pergerakan dan mematahkan alur serangan ${home.strategy.name} tuan rumah.`;
  } else {
    tacticalNote = `Adu taktik antara ${home.strategy.name} dan ${away.strategy.name} berjalan seimbang sehingga efektivitas penyelesaian akhir menjadi pembeda.`;
  }

  const highlights: string[] = [
    `⭐ Man of the Match: ${motmName} (Rating ${motmRating.toFixed(1)}) tampil paling menonjol di sepanjang laga.`,
  ];

  for (const g of goals) {
    highlights.push(`⚽ [${g.goalTypeLabel}] ${g.narrative}`);
  }

  for (const sub of substitutions) {
    const teamShort = sub.teamId === home.id ? home.shortName : away.shortName;
    const reasonLabel =
      sub.reason === 'INJURY'
        ? 'cedera'
        : sub.reason === 'FATIGUE'
        ? 'kelelahan'
        : 'penyegaran taktik';
    highlights.push(
      `🔄 Pergantian (${teamShort} ${sub.minute}'): ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (${reasonLabel}).`
    );
  }

  if (matchStats.home.saves >= 5) {
    highlights.push(
      `🧤 Tembok Pertahanan: Kiper ${home.name} tampil heroik dengan ${matchStats.home.saves} penyelamatan penting!`
    );
  }
  if (matchStats.away.saves >= 5) {
    highlights.push(
      `🧤 Aksi Brilian: Kiper ${away.name} mencatatkan ${matchStats.away.saves} penyelamatan gemilang di bawah mistar!`
    );
  }

  const redCard = events.find((e) => e.type === 'RED_CARD');
  if (redCard) {
    highlights.push(
      `🟥 Kartu Merah (${redCard.minute}'): ${redCard.playerName} diusir wasit dan harus absen pada pekan berikutnya.`
    );
  }

  const injury = events.find((e) => e.type === 'INJURY');
  if (injury) {
    highlights.push(
      `🚑 Kabar Cedera (${injury.minute}'): ${injury.playerName} mengalami cedera dan diperkirakan menepi selama ${injury.injuryWeeks ?? 1} pekan.`
    );
  }

  return {
    headline,
    summary,
    tacticalNote,
    highlights,
  };
}

export function boltzmannSampleN<T>(
  items: T[],
  count: number,
  getScore: (item: T) => number,
  gachaTemp = 12
): T[] {
  const pool = [...items];
  const selected: T[] = [];
  const targetCount = Math.min(count, pool.length);

  for (let step = 0; step < targetCount; step++) {
    const scores = pool.map(getScore);
    const maxScore = Math.max(...scores);
    const weights = scores.map((s) => safeExp((s - maxScore) / Math.max(0.5, gachaTemp)));
    const Z = weights.reduce((acc, w) => acc + w, 0);

    let roll = Math.random() * Z;
    let pickedIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        pickedIdx = i;
        break;
      }
    }

    selected.push(pool[pickedIdx]);
    pool.splice(pickedIdx, 1);
  }

  return selected;
}

export function simulateQuantumMatch(
  home: ClubSetup,
  away: ClubSetup,
  quantumMatrix: QuantumMatrix
): MatchSimulationResult {
  const homeLeadership = resolveClubLeadership(
    home.startingXI,
    home.captainId,
    home.viceCaptainId
  );
  const awayLeadership = resolveClubLeadership(
    away.startingXI,
    away.captainId,
    away.viceCaptainId
  );

  const homeEvaluatedXI = evaluateStartingXI(
    home.startingXI,
    home.formation,
    home.captainId,
    home.viceCaptainId
  );
  const awayEvaluatedXI = evaluateStartingXI(
    away.startingXI,
    away.formation,
    away.captainId,
    away.viceCaptainId
  );

  const homeTacticEval = evaluateTacticalTriangle(
    home.coach,
    home.formation,
    home.strategy,
    quantumMatrix
  );
  const awayTacticEval = evaluateTacticalTriangle(
    away.coach,
    away.formation,
    away.strategy,
    quantumMatrix
  );

  const h2h = computeFourZoneDuels(
    homeEvaluatedXI,
    awayEvaluatedXI,
    home.formation,
    away.formation,
    home.strategy,
    away.strategy,
    homeTacticEval.coachMultiplier,
    awayTacticEval.coachMultiplier,
    1.04
  );

  const decoherenceFactor = computeTacticalDecoherence(
    home.consecutiveStrategyWeeks ?? 0,
    away.consecutiveStrategyWeeks ?? 0,
    homeLeadership.decoherenceResistance,
    awayLeadership.decoherenceResistance
  );

  const baseMatrixPhase =
    quantumMatrix.phaseDiffMatrix[home.strategy.id]?.[away.strategy.id] ?? 1.5708;
  const effectivePhaseRad = clamp(
    baseMatrixPhase + (homeTacticEval.phaseShiftRad - awayTacticEval.phaseShiftRad),
    0.1,
    Math.PI - 0.1
  );

  const collapsed = collapseMatchOutcome(
    h2h.homeWeightedRating,
    h2h.awayWeightedRating,
    effectivePhaseRad,
    decoherenceFactor
  );

  // 1. Evaluasi insiden disiplin & cedera untuk kedua klub
  const homeEvents = evaluateQuantumDisciplineAndInjuries(
    homeEvaluatedXI,
    home.id,
    home.strategy,
    homeLeadership
  );
  const awayEvents = evaluateQuantumDisciplineAndInjuries(
    awayEvaluatedXI,
    away.id,
    away.strategy,
    awayLeadership
  );
  const events: DisciplineInjuryEvent[] = [...homeEvents, ...awayEvents].sort(
    (a, b) => a.minute - b.minute
  );

  // 2. Jalankan pergantian pemain otomatis di tengah laga (untuk gamer maupun AI)
  const homeSubFlow = executeInMatchAutomaticSubstitutions({
    club: home,
    evaluatedXI: homeEvaluatedXI,
    teamEvents: homeEvents,
    captainId: home.captainId,
    viceCaptainId: home.viceCaptainId,
  });
  const awaySubFlow = executeInMatchAutomaticSubstitutions({
    club: away,
    evaluatedXI: awayEvaluatedXI,
    teamEvents: awayEvents,
    captainId: away.captainId,
    viceCaptainId: away.viceCaptainId,
  });
  const substitutions: MatchSubstitutionEvent[] = [
    ...homeSubFlow.substitutions,
    ...awaySubFlow.substitutions,
  ].sort((a, b) => a.minute - b.minute);

  // 3. Hitung alur permainan awal
  const prelimFlow = computePreliminaryMatchFlow({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier: homeTacticEval.coachMultiplier,
    awayCoachMultiplier: awayTacticEval.coachMultiplier,
    interferenceCosine: collapsed.interferenceCosine,
    h2h,
    events,
  });

  // 4. Evaluasi Quantum Tunneling & laju gol Poisson berbasis strategi pelatih
  let homeTunnelGoals = 0;
  let awayTunnelGoals = 0;

  const homeAttAvg = average(
    homeEvaluatedXI
      .filter((s) => s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      .map((s) => s.effectiveOvr)
  );
  const awayDefAvg = average(
    awayEvaluatedXI
      .filter((s) => s.zone.startsWith('DEF') || s.zone === 'GK')
      .map((s) => s.effectiveOvr)
  );
  const awayAttAvg = average(
    awayEvaluatedXI
      .filter((s) => s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      .map((s) => s.effectiveOvr)
  );
  const homeDefAvg = average(
    homeEvaluatedXI
      .filter((s) => s.zone.startsWith('DEF') || s.zone === 'GK')
      .map((s) => s.effectiveOvr)
  );

  const homeAvgStam = average(homeEvaluatedXI.map((s) => s.player.stamina));
  const awayAvgStam = average(awayEvaluatedXI.map((s) => s.player.stamina));

  if (
    checkQuantumTunnelingGoal(
      homeAttAvg,
      awayDefAvg,
      homeAvgStam,
      home.strategy.quantumParams.tunnelKappa
    )
  ) {
    homeTunnelGoals++;
  }
  if (
    checkQuantumTunnelingGoal(
      awayAttAvg,
      homeDefAvg,
      awayAvgStam,
      away.strategy.quantumParams.tunnelKappa
    )
  ) {
    awayTunnelGoals++;
  }

  const homeStratGoalProf = STRATEGY_GOAL_PROFILE[home.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };
  const awayStratGoalProf = STRATEGY_GOAL_PROFILE[away.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };

  const homeExpectedLambda = clamp(
    1.22 *
      homeStratGoalProf.attackFactor *
      awayStratGoalProf.defenseLeakFactor *
      (0.82 + 0.18 * homeTacticEval.coachMultiplier) +
      h2h.homeAttackVsAwayDefDelta * 0.028 +
      prelimFlow.away.redCards * 0.35 -
      prelimFlow.home.redCards * 0.25,
    0.28,
    2.65
  );

  const awayExpectedLambda = clamp(
    1.04 *
      awayStratGoalProf.attackFactor *
      homeStratGoalProf.defenseLeakFactor *
      (0.82 + 0.18 * awayTacticEval.coachMultiplier) +
      h2h.awayAttackVsHomeDefDelta * 0.028 +
      prelimFlow.home.redCards * 0.35 -
      prelimFlow.away.redCards * 0.25,
    0.24,
    2.45
  );

  let homeGoals = Math.max(homeTunnelGoals, samplePoissonGoals(homeExpectedLambda, 5));
  let awayGoals = Math.max(awayTunnelGoals, samplePoissonGoals(awayExpectedLambda, 5));

  if (collapsed.outcome === 'HOME_WIN') {
    if (homeGoals <= awayGoals) {
      if (awayGoals >= 3) {
        awayGoals = Math.random() < 0.7 ? 1 : 2;
      }
      homeGoals = Math.max(awayGoals + 1, homeTunnelGoals + 1);
    }
  } else if (collapsed.outcome === 'AWAY_WIN') {
    if (awayGoals <= homeGoals) {
      if (homeGoals >= 3) {
        homeGoals = Math.random() < 0.7 ? 1 : 2;
      }
      awayGoals = Math.max(homeGoals + 1, awayTunnelGoals + 1);
    }
  } else {
    const rawTie = Math.min(homeGoals, awayGoals);
    const maxRealisticTie =
      homeStratGoalProf.attackFactor + awayStratGoalProf.attackFactor >= 2.3 ? 3 : 2;
    const tied = clamp(
      Math.max(homeTunnelGoals, awayTunnelGoals, rawTie),
      0,
      maxRealisticTie
    );
    homeGoals = tied;
    awayGoals = tied;
  }

  // 5. Rakit proses gol dari pemain yang AKTIF berada di lapangan pada menit gol tersebut
  const allGoalMinutes = sampleHawkesGoalMinutes(
    homeGoals + awayGoals,
    homeLeadership,
    awayLeadership
  );
  const rawGoalDescriptors: Array<{
    minute: number;
    isHome: boolean;
    isTunnel: boolean;
  }> = [];

  for (let g = 0; g < homeGoals; g++) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: true,
      isTunnel: g < homeTunnelGoals,
    });
  }
  for (let g = 0; g < awayGoals; g++) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: false,
      isTunnel: g < awayTunnelGoals,
    });
  }
  rawGoalDescriptors.sort((a, b) => a.minute - b.minute);

  const awayAvgAggro = average(awayEvaluatedXI.map((s) => s.aggressionFactor));
  const homeAvgAggro = average(homeEvaluatedXI.map((s) => s.aggressionFactor));

  const homePenProb = clamp(
    0.05 +
      Math.max(0, h2h.homeAttackVsAwayDefDelta) * 0.004 +
      (awayAvgAggro - 1.0) * 0.06,
    0.035,
    0.11
  );
  const awayPenProb = clamp(
    0.05 +
      Math.max(0, h2h.awayAttackVsHomeDefDelta) * 0.004 +
      (homeAvgAggro - 1.0) * 0.06,
    0.035,
    0.11
  );

  const homeOgProb = clamp(
    0.018 * (1 - awayLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankHomeNet + h2h.rightFlankHomeNet) * 0.001,
    0.012,
    0.035
  );
  const awayOgProb = clamp(
    0.018 * (1 - homeLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankAwayNet + h2h.rightFlankAwayNet) * 0.001,
    0.012,
    0.035
  );

  const goals: GoalEvent[] = [];
  let runningHomeGoals = 0;
  let runningAwayGoals = 0;
  let homeOwnGoalsFor = 0;
  let awayOwnGoalsFor = 0;
  let homePenalties = 0;
  let awayPenalties = 0;

  for (const desc of rawGoalDescriptors) {
    const prevHome = runningHomeGoals;
    const prevAway = runningAwayGoals;

    if (desc.isHome) runningHomeGoals++;
    else runningAwayGoals++;

    const scoreAfterGoal = `${runningHomeGoals}-${runningAwayGoals}`;
    const scoringClub = desc.isHome ? home : away;
    const defendingClub = desc.isHome ? away : home;

    const activeScoringXI = getActiveSlotsAtMinute(
      desc.isHome ? homeSubFlow.allParticipants : awaySubFlow.allParticipants,
      desc.minute
    );
    const activeDefendingXI = getActiveSlotsAtMinute(
      desc.isHome ? awaySubFlow.allParticipants : homeSubFlow.allParticipants,
      desc.minute
    );

    let isPenalty = false;
    let isOwnGoal = false;

    if (!desc.isTunnel) {
      const rollSpecial = Math.random();
      const ogProb = desc.isHome ? homeOgProb : awayOgProb;
      const penProb = desc.isHome ? homePenProb : awayPenProb;

      if (
        rollSpecial < ogProb &&
        (desc.isHome ? homeOwnGoalsFor : awayOwnGoalsFor) === 0
      ) {
        isOwnGoal = true;
        if (desc.isHome) homeOwnGoalsFor++;
        else awayOwnGoalsFor++;
      } else if (
        rollSpecial < ogProb + penProb &&
        (desc.isHome ? homePenalties : awayPenalties) === 0
      ) {
        isPenalty = true;
        if (desc.isHome) homePenalties++;
        else awayPenalties++;
      }
    }

    let scorerSlot: EvaluatedPlayerSlot;
    let assistSlot: EvaluatedPlayerSlot | null = null;
    let concedingDefenderSlot: EvaluatedPlayerSlot | null = null;

    if (isOwnGoal) {
      scorerSlot = selectOwnGoalUnfortunateDefender(activeDefendingXI);
      assistSlot = null;
    } else if (isPenalty) {
      scorerSlot = selectPenaltyTaker(activeScoringXI);
      concedingDefenderSlot = selectPenaltyConcedingDefender(activeDefendingXI);
      if (Math.random() < 0.35) {
        assistSlot = selectQuantumAssistProvider(
          activeScoringXI,
          scorerSlot.player.id,
          scoringClub.strategy.quantumParams.fermiTemp
        );
      }
    } else {
      scorerSlot = selectQuantumGoalScorer(
        activeScoringXI,
        scoringClub.strategy.quantumParams.fermiTemp,
        desc.minute
      );
      assistSlot = selectQuantumAssistProvider(
        activeScoringXI,
        scorerSlot.player.id,
        scoringClub.strategy.quantumParams.fermiTemp
      );
    }

    const processInfo = buildRichGoalProcess({
      minute: desc.minute,
      scoringClub,
      defendingClub,
      scorerSlot,
      assistSlot,
      concedingDefenderSlot,
      isQuantumTunneling: desc.isTunnel,
      isPenalty,
      isOwnGoal,
      scoreAfterGoal,
      prevHomeGoals: prevHome,
      prevAwayGoals: prevAway,
      newHomeGoals: runningHomeGoals,
      newAwayGoals: runningAwayGoals,
      isHomeScoring: desc.isHome,
    });

    goals.push({
      minute: desc.minute,
      teamId: scoringClub.id,
      scorerId: scorerSlot.player.id,
      scorerName: isOwnGoal
        ? `${scorerSlot.player.name} (GBD)`
        : scorerSlot.player.name,
      assistId: assistSlot?.player.id,
      assistName: assistSlot?.player.name,
      assistType: processInfo.assistType,
      goalType: processInfo.goalType,
      goalTypeLabel: processInfo.goalTypeLabel,
      isPenalty,
      isOwnGoal,
      isQuantumTunneling: desc.isTunnel,
      concededPenaltyById: concedingDefenderSlot?.player.id,
      concededPenaltyByName: concedingDefenderSlot?.player.name,
      scoreAfterGoal,
      narrative: processInfo.narrative,
    });
  }

  // 6. Finalisasi statistik tim dengan hukum kekekalan
  const matchStats = finalizeMatchStatisticsWithConservation({
    home,
    away,
    homeFlow: prelimFlow.home,
    awayFlow: prelimFlow.away,
    homeGoals,
    awayGoals,
    homeOwnGoalsFor,
    awayOwnGoalsFor,
    homePenalties,
    awayPenalties,
    homeTunnelGoals,
    awayTunnelGoals,
  });

  const homeGkSaves = matchStats.home.saves;
  const awayGkSaves = matchStats.away.saves;

  // 7. Bangun rekap statistik pemain per pertandingan & tentukan MOTM
  const homePlayerStats = buildTeamPlayerStatLines({
    participants: homeSubFlow.allParticipants,
    substitutions: homeSubFlow.substitutions,
    goals,
    events,
    teamId: home.id,
    teamStats: matchStats.home,
    teamGoalsFor: homeGoals,
    teamGoalsAgainst: awayGoals,
    teamWon: collapsed.outcome === 'HOME_WIN',
    teamDrew: collapsed.outcome === 'DRAW',
  });

  const awayPlayerStats = buildTeamPlayerStatLines({
    participants: awaySubFlow.allParticipants,
    substitutions: awaySubFlow.substitutions,
    goals,
    events,
    teamId: away.id,
    teamStats: matchStats.away,
    teamGoalsFor: awayGoals,
    teamGoalsAgainst: homeGoals,
    teamWon: collapsed.outcome === 'AWAY_WIN',
    teamDrew: collapsed.outcome === 'DRAW',
  });

  const allParticipants = [
    ...homeSubFlow.allParticipants,
    ...awaySubFlow.allParticipants,
  ].filter((s) => s.player.originClubId !== 'academy');

  const eligibleMotmSlots = allParticipants.filter(
    (s) =>
      s.exitedMinute - s.enteredMinute >= 25 &&
      !events.some((e) => e.playerId === s.player.id && e.type === 'RED_CARD') &&
      !goals.some((g) => g.isOwnGoal && g.scorerId === s.player.id)
  );
  const motmPool = eligibleMotmSlots.length > 0 ? eligibleMotmSlots : allParticipants;
  let bestMotmSlot = motmPool[0] ?? homeEvaluatedXI[0];

  for (const slot of motmPool) {
    if (slot.matchRating > bestMotmSlot.matchRating) {
      bestMotmSlot = slot;
    }
  }

  // 8. Hitung kelelahan proporsional menit bermain, form berikutnya, & evolusi OVR anti-inflasi
  const playerStaminaLoss: Record<string, number> = {};
  const playerStaminaRecovery: Record<string, number> = {};
  computeRealisticSeasonStaminaBalance(
    homeSubFlow.allParticipants,
    home.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );
  computeRealisticSeasonStaminaBalance(
    awaySubFlow.allParticipants,
    away.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );

  const playerNextForm: Record<string, number> = {};
  const playerOvrDelta: Record<string, number> = {};
  const playerMinutesPlayed: Record<string, number> = {};

  const applyParticipantEvolution = (
    participants: EvaluatedPlayerSlot[],
    statLines: PlayerMatchStatLine[],
    teamCleanSheet: boolean
  ) => {
    for (const slot of participants) {
      const pid = slot.player.id;
      if (slot.player.originClubId === 'academy') continue;

      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      const line = statLines.find((l) => l.playerId === pid);
      const penaltiesConceded = goals.filter(
        (g) => g.isPenalty && g.concededPenaltyById === pid
      ).length;

      const ovrDelta = computeAntiInflationOvrDelta({
        slot,
        minutesPlayed: mins,
        goals: line?.goals ?? 0,
        assists: line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: line?.yellowCard ?? false,
        redCard: line?.redCard ?? false,
        isMotm: pid === bestMotmSlot.player.id,
        teamCleanSheet,
      });

      if (line) {
        line.ovrDelta = ovrDelta;
      }

      playerNextForm[pid] = computeOrnsteinUhlenbeckNextForm(
        slot,
        slot.matchRating,
        mins
      );
      playerOvrDelta[pid] = ovrDelta;
      playerMinutesPlayed[pid] = mins;
    }
  };

  applyParticipantEvolution(
    homeSubFlow.allParticipants,
    homePlayerStats,
    awayGoals === 0
  );
  applyParticipantEvolution(
    awaySubFlow.allParticipants,
    awayPlayerStats,
    homeGoals === 0
  );

  const narrative = generateVariedMatchNarrative(
    home,
    away,
    homeGoals,
    awayGoals,
    collapsed.outcome,
    collapsed.interferenceCosine,
    h2h.duels,
    goals,
    events,
    substitutions,
    bestMotmSlot.player.name,
    bestMotmSlot.matchRating,
    matchStats
  );

  return {
    homeClubId: home.id,
    awayClubId: away.id,
    homeGoals,
    awayGoals,
    outcome: collapsed.outcome,
    bornProbabilities: collapsed.probabilities,
    interferenceCosine: collapsed.interferenceCosine,
    effectivePhaseRad,
    decoherenceFactor,
    zoneDuels: h2h.duels,
    goals,
    events,
    substitutions,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homePlayerStats,
    awayPlayerStats,
    homeLeadership,
    awayLeadership,
    playerStaminaLoss,
    playerStaminaRecovery,
    playerNextForm,
    playerOvrDelta,
    playerMinutesPlayed,
    homeGkSaves,
    awayGkSaves,
    matchStats,
    motmPlayerId: bestMotmSlot.player.id,
    motmPlayerName: bestMotmSlot.player.name,
    motmRating: bestMotmSlot.matchRating,
    narrative,
    staminaDrainApplied: {
      home: home.strategy.staminaDrain,
      away: away.strategy.staminaDrain,
    },
  };
}
