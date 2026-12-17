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
  form: number; // -4.0 s.d. +4.0 (Proses Ornstein-Uhlenbeck)
  stamina: number; // 0 - 100
  yellowCards: number;
  suspendedWeeks: number;
  injuryWeeks: number;
  seasonApps: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  seasonConceded: number;
  seasonSaves: number;
  seasonKeyDuelsWon: number;
  seasonMotmCount: number;
  seasonRedCards: number;
  seasonH2hDeltaSum: number;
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
  consecutiveStrategyWeeks?: number;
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
  effectiveOvr: number;
  h2hDelta: number;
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
  isQuantumTunneling: boolean;
}

export interface DisciplineInjuryEvent {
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
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  playerStaminaLoss: Record<string, number>;
  playerStaminaRecovery: Record<string, number>;
  playerNextForm: Record<string, number>;
  homeGkSaves: number;
  awayGkSaves: number;
  matchStats: {
    home: TeamMatchStatistics;
    away: TeamMatchStatistics;
  };
  motmPlayerId: string;
  motmPlayerName: string;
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

/**
 * Distribusi Gaussian (Box-Muller ringan) untuk variasi organik yang berpusat di 0.
 */
function sampleGaussian(stdDev = 1): number {
  const u1 = Math.max(1e-6, Math.random());
  const u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z0 * stdDev;
}

export function evaluateStartingXI(
  players: Player[],
  formation: Formation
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

  return formation.slots.map((slot, idx) => {
    const player = normalizedXI[idx];
    const assignedPos = slot.pos;

    let positionMultiplier = 0.6;
    if (player.primaryPos === assignedPos) {
      positionMultiplier = 1.0;
    } else if (player.secondaryPos === assignedPos) {
      positionMultiplier = 0.9;
    }

    const staminaMultiplier = 0.5 + 0.5 * (clamp(player.stamina, 0, 100) / 100);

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

    const effectiveOvr =
      player.baseOvr * positionMultiplier * staminaMultiplier +
      synergyBonus +
      formBonus;

    return {
      player,
      slotIndex: slot.slotIndex,
      assignedPos,
      zone: slot.zone,
      positionMultiplier,
      staminaMultiplier,
      synergyBonus,
      formBonus,
      effectiveOvr,
      h2hDelta: 0,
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
  homeAdvantage = 1.05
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

  const hDiscipline = 0.6 + 0.4 * homeCoachMultiplier;
  const aDiscipline = 0.6 + 0.4 * awayCoachMultiplier;

  const hWingBonus = homeFormation.hasWingPresence ? 1 + homeStrategy.wingZoneBonus : 1;
  const aWingBonus = awayFormation.hasWingPresence ? 1 + awayStrategy.wingZoneBonus : 1;

  const hMid = getZoneAvg(homeXI, ['MID_CENTER']) * hDiscipline * homeAdvantage;
  const aMid = getZoneAvg(awayXI, ['MID_CENTER']) * aDiscipline;
  const midDelta = hMid - aMid;

  const hAttLeft = getZoneAvg(homeXI, ['ATT_LEFT']) * hWingBonus * hDiscipline * homeAdvantage;
  const aDefRight = getZoneAvg(awayXI, ['DEF_RIGHT']) * aDiscipline;
  const aAttRight = getZoneAvg(awayXI, ['ATT_RIGHT']) * aWingBonus * aDiscipline;
  const hDefLeft = getZoneAvg(homeXI, ['DEF_LEFT']) * hDiscipline * homeAdvantage;

  const leftFlankHomeNet = hAttLeft - aDefRight;
  const leftFlankAwayNet = aAttRight - hDefLeft;
  const leftFlankDelta = (leftFlankHomeNet - leftFlankAwayNet) / 2;

  const hAttRight = getZoneAvg(homeXI, ['ATT_RIGHT']) * hWingBonus * hDiscipline * homeAdvantage;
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
  awayStreak: number
): number {
  const gammaMin = 0.4;
  const tauD = 5.0;
  const gammaH = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, homeStreak) / tauD);
  const gammaA = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, awayStreak) / tauD);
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
  const ampDrawSq = 0.26 * (0.35 + 0.65 * balanceFactor);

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

  return Math.random() < tunnelProb * 0.16;
}

function sampleHawkesGoalMinutes(totalGoals: number): number[] {
  if (totalGoals <= 0) return [];
  const minutes: number[] = [];
  const alpha = 0.55;
  const beta = 0.12;

  for (let g = 0; g < totalGoals; g++) {
    let acceptedMinute = Math.floor(Math.random() * 90) + 1;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = Math.floor(Math.random() * 90) + 1;
      const baseIntensity = candidate >= 75 ? 1.45 : candidate <= 15 ? 1.15 : 1.0;
      let excitation = 0;
      for (const prevT of minutes) {
        if (candidate > prevT) {
          excitation += alpha * safeExp(-beta * (candidate - prevT));
        }
      }
      const lambdaT = baseIntensity + excitation;
      if (Math.random() < lambdaT / 2.6) {
        acceptedMinute = candidate;
        break;
      }
    }
    minutes.push(acceptedMinute);
  }

  return minutes.sort((a, b) => a - b);
}

function computeOrnsteinUhlenbeckNextForm(
  slot: EvaluatedPlayerSlot,
  goalsScored: number,
  assistsMade: number,
  teamWon: boolean
): number {
  const currentForm = clamp(slot.player.form ?? 0, -4, 4);
  const theta = 0.28;
  const sigma = 0.55;
  const gaussianNoise = sampleGaussian(0.65);

  const performanceShock =
    goalsScored * 0.85 +
    assistsMade * 0.55 +
    clamp(slot.h2hDelta * 0.12, -0.9, 1.1) +
    (teamWon ? 0.25 : -0.15);

  const nextForm =
    currentForm + theta * (0 - currentForm) + performanceShock * 0.45 + sigma * gaussianNoise;

  return Number(clamp(nextForm, -4.0, 4.0).toFixed(2));
}

export function selectQuantumGoalScorer(
  evaluatedXI: EvaluatedPlayerSlot[],
  fermiTemp: number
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

  const energies = evaluatedXI.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.22;
    const staminaFactor = clamp(slot.player.stamina, 15, 100) / 100;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    return -(staminaFactor * 3.0 + h2hBoost + ovrFactor);
  });

  const mu = average(energies);
  const weights = evaluatedXI.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleScoringMultiplier[slot.assignedPos] ?? 0.15;
    return fermiOccupancy * roleMult;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return evaluatedXI[evaluatedXI.length - 1];

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < evaluatedXI.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return evaluatedXI[i];
  }
  return evaluatedXI[evaluatedXI.length - 1];
}

function selectQuantumAssistProvider(
  evaluatedXI: EvaluatedPlayerSlot[],
  scorerId: string,
  fermiTemp: number
): EvaluatedPlayerSlot | null {
  if (Math.random() > 0.82) return null;

  const candidates = evaluatedXI.filter((s) => s.player.id !== scorerId);
  if (candidates.length === 0) return null;

  const roleAssistMultiplier: Record<PositionCode, number> = {
    CAM: 1.0,
    LW: 0.82,
    RW: 0.82,
    CM: 0.72,
    LB: 0.42,
    RB: 0.42,
    CF: 0.55,
    ST: 0.35,
    CDM: 0.32,
    CB: 0.08,
    GK: 0.015,
  };

  const energies = candidates.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.2;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    return -(h2hBoost + ovrFactor);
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

export function evaluateQuantumDisciplineAndInjuries(
  evaluatedXI: EvaluatedPlayerSlot[],
  teamId: string,
  strategy: Strategy
): DisciplineInjuryEvent[] {
  const events: DisciplineInjuryEvent[] = [];
  const temp = strategy.quantumParams.fermiTemp;

  for (const slot of evaluatedXI) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const fatigue = 100 - clamp(p.stamina, 0, 100);
    const injuryOccupancy = 1 / (safeExp((62 - fatigue) / (temp * 6)) + 1);
    const injuryProb = injuryOccupancy * 0.1;

    if (Math.random() < injuryProb) {
      const weeks = Math.floor(Math.random() * 2) + 1;
      events.push({
        playerId: p.id,
        playerName: p.name,
        teamId,
        type: 'INJURY',
        injuryWeeks: weeks,
        suspendedNextWeek: false,
      });
    }

    const aggroEnergy = 68 - (fatigue * 0.35 + (temp - 1) * 14);
    const cardOccupancy = 1 / (safeExp(aggroEnergy / 12) + 1);

    if (Math.random() < cardOccupancy * 0.2) {
      if (Math.random() < 0.07) {
        events.push({
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'RED_CARD',
          suspendedNextWeek: true,
        });
      } else {
        const willSuspend = (p.yellowCards + 1) % 5 === 0;
        events.push({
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

function computeConditionalStaminaBalance(
  evaluatedXI: EvaluatedPlayerSlot[],
  strategy: Strategy,
  lossMap: Record<string, number>,
  recoveryMap: Record<string, number>
): void {
  const randomFatigueProb = clamp(0.05 + strategy.staminaDrain / 160, 0.08, 0.16);

  for (const slot of evaluatedXI) {
    if (slot.player.originClubId === 'academy') continue;

    let loss = 0;

    if (slot.h2hDelta <= -5.5) {
      const deficit = Math.abs(slot.h2hDelta) - 5.5;
      loss += Math.round(clamp(5 + deficit * 1.15, 5, 13));
    }

    if (Math.random() < randomFatigueProb) {
      loss += Math.floor(Math.random() * 4) + 3;
    }

    if (loss > 0) {
      const clampedLoss = clamp(loss, 1, 16);
      lossMap[slot.player.id] = clampedLoss;
      recoveryMap[slot.player.id] = 0;
    } else {
      const gain = Math.floor(Math.random() * 5) + 5;
      lossMap[slot.player.id] = -gain;
      recoveryMap[slot.player.id] = gain;
    }
  }
}

// ============================================================================
// SISTEMATIKA STATISTIK PERTANDINGAN ORGANIK BERBASIS VARIABEL MESIN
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

const STRATEGY_DIRECTNESS_BONUS: Record<string, number> = {
  gegenpressing: 2.2,
  total_football: 2.0,
  counter_attack: 2.8,
  wing_play: 1.8,
  long_ball: 1.6,
  tiki_taka: 0.6,
  overload_midfield: 0.9,
  high_line_offside: 1.4,
  catenaccio: -1.4,
  park_the_bus: -2.2,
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

function computeOrganicMatchStatistics(params: {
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
  homeGoals: number;
  awayGoals: number;
  homeTunnelGoals: number;
  awayTunnelGoals: number;
  events: DisciplineInjuryEvent[];
}): {
  home: TeamMatchStatistics;
  away: TeamMatchStatistics;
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
    homeGoals,
    awayGoals,
    homeTunnelGoals,
    awayTunnelGoals,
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

  // 1. PENGUASAAN BOLA (Possession):
  // Menggabungkan duel MIDFIELD, kategori formasi, bias strategi, harmoni pelatih,
  // interferensi fase taktik, pengurangan akibat kartu merah, dan noise Gaussian.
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
  const redCardPossPenalty = (awayRedCards - homeRedCards) * 7.5;

  const rawHomePoss =
    50 +
    midDelta * 0.85 +
    stratPossDiff * 0.65 +
    formCatDiff +
    coachControlDiff +
    phaseControlShift +
    redCardPossPenalty +
    sampleGaussian(2.8);

  const homePossession = Math.round(clamp(rawHomePoss, 24, 76));
  const awayPossession = 100 - homePossession;

  // 2. VOLUME TEMBAKAN (Shots):
  // Ditentukan oleh penguasaan bola, keunggulan 3 zona serang (Box + Left/Right Flank),
  // intensitas tempo (staminaDrain), directness strategi, dan tren form penyerang.
  const calcAttackMetrics = (
    xi: EvaluatedPlayerSlot[],
    oppXi: EvaluatedPlayerSlot[],
    club: ClubSetup,
    oppClub: ClubSetup,
    possession: number,
    boxAttackNet: number,
    flankNetSum: number,
    ownRedCards: number,
    goalsScored: number,
    tunnelGoals: number
  ) => {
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

    const possChanceFactor = (possession - 50) * 0.16;
    const zoneChanceFactor =
      clamp(boxAttackNet, -15, 18) * 0.24 + clamp(flankNetSum, -20, 25) * 0.12;
    const tempoFactor = (club.strategy.staminaDrain - 10) * 0.25;
    const styleDirectness = STRATEGY_DIRECTNESS_BONUS[club.strategy.id] ?? 0;
    const formShotBoost = avgAttForm * 0.45;
    const redCardShotPenalty = ownRedCards * -2.6;

    const expectedShots =
      10.8 +
      possChanceFactor +
      zoneChanceFactor +
      tempoFactor +
      styleDirectness +
      formShotBoost +
      redCardShotPenalty +
      sampleGaussian(2.4);

    const rawShots = Math.max(goalsScored, Math.round(clamp(expectedShots, 2, 28)));

    // 3. TEMBAKAN TEPAT SASARAN (Shots on Target):
    // Rasio akurasi ditentukan oleh kualitas & form penyerang, stamina (kelelahan menurunkan akurasi),
    // serta kualitas barisan pertahanan/kiper lawan.
    const qualityGap = (avgAttOvr - avgOppDefOvr) * 0.0055;
    const staminaAccuracyMod = (avgAttStamina - 75) * 0.0018;
    const formAccuracyMod = avgAttForm * 0.015;
    const baseShotAcc = clamp(
      0.36 + qualityGap + staminaAccuracyMod + formAccuracyMod + sampleGaussian(0.055),
      0.18,
      0.68
    );

    const shotsOnTarget = clamp(
      Math.max(goalsScored, Math.round(rawShots * baseShotAcc)),
      goalsScored,
      rawShots
    );

    // 4. PELUANG EMAS (Big Chances):
    // Muncul dari penetrasi kotak penalti (boxAttackNet), chemistry umpan (avgSynergy), dan tunnelGoals.
    const expectedBigChances =
      shotsOnTarget * 0.38 +
      Math.max(0, boxAttackNet) * 0.11 +
      avgSynergy * 0.08 +
      tunnelGoals * 0.8 +
      sampleGaussian(0.65);

    const bigChances = Math.max(
      goalsScored,
      Math.round(clamp(expectedBigChances, 0, Math.max(goalsScored, shotsOnTarget + 1)))
    );

    // 5. TENDANGAN SUDUT (Corners):
    // Dipengaruhi dominasi sayap, wingZoneBonus formasi/strategi, dan tembakan melenceng/diblok bek.
    const blockedOrDeflectedShots = Math.max(0, rawShots - shotsOnTarget);
    const wingPressFactor =
      (club.formation.hasWingPresence ? 1.2 : 0) +
      club.strategy.wingZoneBonus * 14 +
      Math.max(0, flankNetSum) * 0.14;

    const expectedCorners =
      blockedOrDeflectedShots * 0.44 +
      wingPressFactor +
      (possession - 50) * 0.06 +
      sampleGaussian(1.35);

    const corners = Math.max(0, Math.round(clamp(expectedCorners, 0, 16)));

    // 6. AKURASI UMPAN (Pass Accuracy):
    // Dipengaruhi chemistry tim (avgSynergy), kualitas gelandang (avgMidOvr),
    // penguasaan bola, dan gaya operan pendek vs bola panjang.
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

    // 7. PELANGGARAN (Fouls):
    // Dipengaruhi agresivitas strategi (fermiTemp & staminaDrain), pemain yang kalah duel H2H,
    // kelelahan skuad, dan konsistensi dengan jumlah kartu kuning/merah.
    const lostDuelsCount = xi.filter((s) => s.h2hDelta < -2.0).length;
    const avgTeamStamina = average(xi.map((s) => s.player.stamina));
    const fatigueFoulMod = Math.max(0, 78 - avgTeamStamina) * 0.11;
    const aggroFoulMod =
      (club.strategy.quantumParams.fermiTemp - 1.0) * 7.5 +
      (club.strategy.staminaDrain - 10) * 0.25;

    const minFoulsFromCards =
      (club.id === home.id ? homeYellowCards : awayYellowCards) * 2 +
      ownRedCards * 2 +
      2;

    const expectedFouls =
      7.5 +
      aggroFoulMod +
      lostDuelsCount * 0.55 +
      fatigueFoulMod +
      sampleGaussian(1.8);

    const fouls = Math.max(
      minFoulsFromCards,
      Math.round(clamp(expectedFouls, minFoulsFromCards, 24))
    );

    // 8. JEBAKAN OFFSIDE (Offsides):
    // Sangat ditentukan oleh strategi garis pertahanan LAWAN + disiplin bek/pelatih lawan,
    // dikombinasikan dengan kecenderungan serangan vertikal tim sendiri.
    const oppTrapBias = STRATEGY_OFFSIDE_TRAP_BIAS[oppClub.strategy.id] ?? 0;
    const oppDisciplineFactor =
      (avgOppDefOvr - 74) * 0.12 +
      ((oppClub.id === home.id ? awayCoachMultiplier : homeCoachMultiplier) - 0.85) * 4.5;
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
      shots: rawShots,
      shotsOnTarget,
      bigChances,
      corners,
      passAccuracy,
      fouls,
      offsides,
      oppGkOvr,
    };
  };

  const homeMetrics = calcAttackMetrics(
    homeEvaluatedXI,
    awayEvaluatedXI,
    home,
    away,
    homePossession,
    h2h.homeAttackVsAwayDefDelta,
    h2h.leftFlankHomeNet + h2h.rightFlankHomeNet,
    homeRedCards,
    homeGoals,
    homeTunnelGoals
  );

  const awayMetrics = calcAttackMetrics(
    awayEvaluatedXI,
    homeEvaluatedXI,
    away,
    home,
    awayPossession,
    h2h.awayAttackVsHomeDefDelta,
    h2h.leftFlankAwayNet + h2h.rightFlankAwayNet,
    awayRedCards,
    awayGoals,
    awayTunnelGoals
  );

  // Hukum Kekekalan Tembakan Tepat Sasaran -> Penyelamatan Kiper 100% akurat
  const homeSaves = Math.max(0, awayMetrics.shotsOnTarget - awayGoals);
  const awaySaves = Math.max(0, homeMetrics.shotsOnTarget - homeGoals);

  return {
    home: {
      possession: homePossession,
      shots: homeMetrics.shots,
      shotsOnTarget: homeMetrics.shotsOnTarget,
      bigChances: homeMetrics.bigChances,
      saves: homeSaves,
      corners: homeMetrics.corners,
      fouls: homeMetrics.fouls,
      offsides: homeMetrics.offsides,
      yellowCards: homeYellowCards,
      redCards: homeRedCards,
      passAccuracy: homeMetrics.passAccuracy,
    },
    away: {
      possession: awayPossession,
      shots: awayMetrics.shots,
      shotsOnTarget: awayMetrics.shotsOnTarget,
      bigChances: awayMetrics.bigChances,
      saves: awaySaves,
      corners: awayMetrics.corners,
      fouls: awayMetrics.fouls,
      offsides: awayMetrics.offsides,
      yellowCards: awayYellowCards,
      redCards: awayRedCards,
      passAccuracy: awayMetrics.passAccuracy,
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
  motmName: string,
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
        `Aksi Gemilang Kedua Kiper Redam Semua Peluang ${home.name} dan ${away.name}`,
      ]);
    } else if (homeGoals >= 3) {
      headline = pickRandom([
        `Hujan Gol! Drama ${homeGoals}-${awayGoals} Warnai Duel Sengit ${home.name} Kontra ${away.name}`,
        `Adu Serang Terbuka Tanpa Henti, ${home.shortName} dan ${away.shortName} Imbang ${homeGoals}-${awayGoals}`,
        `Laga Klasik Penuh Drama: ${home.name} dan ${away.name} Saling Balas Gol`,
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
        `${winner.shortName} Tunjukkan Kelasnya dengan Kemenangan Telak Atas ${loser.shortName}`,
      ]);
    } else if (outcome === 'AWAY_WIN') {
      headline = pickRandom([
        `Mencuri Poin Penuh! ${away.name} Bungkam Tuan Rumah ${home.name} ${homeGoals}-${awayGoals}`,
        `Tampil Efektif di Kandang Lawan, ${away.name} Pulang dengan Kemenangan Penting`,
        `Kejutan Tandang: ${away.shortName} Sukses Taklukkan Tekanan Publik ${home.shortName}`,
      ]);
    } else {
      headline = pickRandom([
        `${home.name} Amankan Tiga Poin Berharga Usai Tekuk ${away.name} ${homeGoals}-${awayGoals}`,
        `Dukungan Kandang Bakar Semangat ${home.name} Tundukkan ${away.name}`,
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
    `Kunci jalannya laga terlihat jelas di ${zoneDesc}: kiper ${home.shortName} melakukan ${matchStats.home.saves} penyelamatan krusial dan kiper ${away.shortName} menggagalkan ${matchStats.away.saves} tembakan tepat sasaran.`,
  ]);

  let tacticalNote = '';
  if (interferenceCosine > 0.25) {
    tacticalNote = pickRandom([
      `Pendekatan ${home.strategy.name} milik ${home.name} terbukti jitu meredam pola ${away.strategy.name} yang diterapkan ${away.name}.`,
      `Keunggulan racikan taktik terlihat jelas: ${home.name} mampu mengeksploitasi celah dari skema ${away.strategy.name} lawan.`,
    ]);
  } else if (interferenceCosine < -0.25) {
    tacticalNote = pickRandom([
      `Skema ${away.strategy.name} dari ${away.name} berhasil mengunci pergerakan dan mematahkan alur serangan ${home.strategy.name} tuan rumah.`,
      `${home.name} kesulitan mengembangkan permainan karena taktik mereka terbaca rapat oleh disiplin ${away.strategy.name} tim tamu.`,
    ]);
  } else {
    tacticalNote = pickRandom([
      `Adu taktik antara ${home.strategy.name} dan ${away.strategy.name} berjalan seimbang sehingga efektivitas penyelesaian akhir menjadi pembeda.`,
      `Kedua pelatih saling mengantisipasi perubahan bentuk permainan dengan tingkat akurasi umpan ${matchStats.home.passAccuracy}% berbanding ${matchStats.away.passAccuracy}%.`,
    ]);
  }

  const highlights: string[] = [
    `⭐ Pemain Terbaik Laga: ${motmName} tampil paling menonjol di sepanjang pertandingan.`,
  ];

  if (matchStats.home.saves >= 4) {
    highlights.push(
      `🧤 Tembok Pertahanan: Kiper ${home.name} tampil heroik dengan ${matchStats.home.saves} penyelamatan penting!`
    );
  }
  if (matchStats.away.saves >= 4) {
    highlights.push(
      `🧤 Aksi Brilian: Kiper ${away.name} mencatatkan ${matchStats.away.saves} penyelamatan gemilang di bawah mistar!`
    );
  }

  if (matchStats.home.offsides >= 5) {
    highlights.push(
      `🚩 Jebakan Offside Rapat: Garis pertahanan ${away.name} sukses menjebak penyerang ${home.name} offside sebanyak ${matchStats.home.offsides} kali.`
    );
  }
  if (matchStats.away.offsides >= 5) {
    highlights.push(
      `🚩 Jebakan Offside Rapat: Garis pertahanan ${home.name} sukses menjebak penyerang ${away.name} offside sebanyak ${matchStats.away.offsides} kali.`
    );
  }

  const tunnelGoals = goals.filter((g) => g.isQuantumTunneling);
  for (const tg of tunnelGoals) {
    highlights.push(
      `⚡ Gol Kejutan! ${tg.scorerName} (menit ${tg.minute}') mencetak gol tak terduga menembus rapatnya kawalan pertahanan lawan.`
    );
  }

  const goalCounts = new Map<string, { name: string; count: number }>();
  for (const g of goals) {
    const prev = goalCounts.get(g.scorerId) ?? { name: g.scorerName, count: 0 };
    goalCounts.set(g.scorerId, { name: g.scorerName, count: prev.count + 1 });
  }
  for (const entry of goalCounts.values()) {
    if (entry.count >= 3) {
      highlights.push(`🔥 Bintang Lapangan: ${entry.name} memborong hat-trick (${entry.count} gol) dalam laga ini!`);
    } else if (entry.count === 2) {
      highlights.push(`⚽ Penampilan Tajam: ${entry.name} menyumbang brace (2 gol) untuk timnya.`);
    }
  }

  const lateGoal = [...goals].reverse().find((g) => g.minute >= 85);
  if (lateGoal) {
    highlights.push(
      `⏱️ Drama Menit Akhir: ${lateGoal.scorerName} menggetarkan jala gawang pada menit ke-${lateGoal.minute}'!`
    );
  }

  const redCard = events.find((e) => e.type === 'RED_CARD');
  if (redCard) {
    highlights.push(`🟥 Kartu Merah: ${redCard.playerName} diusir wasit dan harus absen pada pekan berikutnya.`);
  }

  const injury = events.find((e) => e.type === 'INJURY');
  if (injury) {
    highlights.push(
      `🚑 Kabar Cedera: ${injury.playerName} mengalami cedera dan diperkirakan menepi selama ${injury.injuryWeeks ?? 1} pekan.`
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
  const homeEvaluatedXI = evaluateStartingXI(home.startingXI, home.formation);
  const awayEvaluatedXI = evaluateStartingXI(away.startingXI, away.formation);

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
    1.05
  );

  const decoherenceFactor = computeTacticalDecoherence(
    home.consecutiveStrategyWeeks ?? 0,
    away.consecutiveStrategyWeeks ?? 0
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

  let homeGoals = 0;
  let awayGoals = 0;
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

  const extraGoals = () => (Math.random() < 0.35 ? 2 : Math.random() < 0.75 ? 1 : 0);

  if (collapsed.outcome === 'HOME_WIN') {
    awayGoals = awayTunnelGoals + (Math.random() < 0.3 ? 1 : 0);
    homeGoals = Math.max(awayGoals + 1, homeTunnelGoals + 1 + extraGoals());
  } else if (collapsed.outcome === 'AWAY_WIN') {
    homeGoals = homeTunnelGoals + (Math.random() < 0.3 ? 1 : 0);
    awayGoals = Math.max(homeGoals + 1, awayTunnelGoals + 1 + extraGoals());
  } else {
    const baseDraw = Math.max(homeTunnelGoals, awayTunnelGoals, Math.random() < 0.55 ? 1 : 0);
    homeGoals = baseDraw;
    awayGoals = baseDraw;
  }

  const allGoalMinutes = sampleHawkesGoalMinutes(homeGoals + awayGoals);
  const goals: GoalEvent[] = [];

  for (let g = 0; g < homeGoals; g++) {
    const scorerSlot = selectQuantumGoalScorer(
      homeEvaluatedXI,
      home.strategy.quantumParams.fermiTemp
    );
    const assistSlot = selectQuantumAssistProvider(
      homeEvaluatedXI,
      scorerSlot.player.id,
      home.strategy.quantumParams.fermiTemp
    );
    goals.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      teamId: home.id,
      scorerId: scorerSlot.player.id,
      scorerName: scorerSlot.player.name,
      assistId: assistSlot?.player.id,
      assistName: assistSlot?.player.name,
      isQuantumTunneling: g < homeTunnelGoals,
    });
  }

  for (let g = 0; g < awayGoals; g++) {
    const scorerSlot = selectQuantumGoalScorer(
      awayEvaluatedXI,
      away.strategy.quantumParams.fermiTemp
    );
    const assistSlot = selectQuantumAssistProvider(
      awayEvaluatedXI,
      scorerSlot.player.id,
      away.strategy.quantumParams.fermiTemp
    );
    goals.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      teamId: away.id,
      scorerId: scorerSlot.player.id,
      scorerName: scorerSlot.player.name,
      assistId: assistSlot?.player.id,
      assistName: assistSlot?.player.name,
      isQuantumTunneling: g < awayTunnelGoals,
    });
  }

  goals.sort((a, b) => a.minute - b.minute);

  const events: DisciplineInjuryEvent[] = [
    ...evaluateQuantumDisciplineAndInjuries(homeEvaluatedXI, home.id, home.strategy),
    ...evaluateQuantumDisciplineAndInjuries(awayEvaluatedXI, away.id, away.strategy),
  ];

  const matchStats = computeOrganicMatchStatistics({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier: homeTacticEval.coachMultiplier,
    awayCoachMultiplier: awayTacticEval.coachMultiplier,
    interferenceCosine: collapsed.interferenceCosine,
    h2h,
    homeGoals,
    awayGoals,
    homeTunnelGoals,
    awayTunnelGoals,
    events,
  });

  const homeGkSaves = matchStats.home.saves;
  const awayGkSaves = matchStats.away.saves;

  const playerStaminaLoss: Record<string, number> = {};
  const playerStaminaRecovery: Record<string, number> = {};
  computeConditionalStaminaBalance(
    homeEvaluatedXI,
    home.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );
  computeConditionalStaminaBalance(
    awayEvaluatedXI,
    away.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );

  const playerNextForm: Record<string, number> = {};
  const allSlots = [...homeEvaluatedXI, ...awayEvaluatedXI].filter(
    (s) => s.player.originClubId !== 'academy'
  );
  let bestMotmSlot = allSlots[0] ?? homeEvaluatedXI[0];
  let bestMotmScore = -999;

  for (const slot of allSlots) {
    const pid = slot.player.id;
    const pGoals = goals.filter((g) => g.scorerId === pid).length;
    const pAssists = goals.filter((g) => g.assistId === pid).length;
    const isHome = homeEvaluatedXI.some((s) => s.player.id === pid);
    const teamCleanSheet = isHome ? awayGoals === 0 : homeGoals === 0;
    const teamWon =
      (isHome && collapsed.outcome === 'HOME_WIN') ||
      (!isHome && collapsed.outcome === 'AWAY_WIN');

    playerNextForm[pid] = computeOrnsteinUhlenbeckNextForm(
      slot,
      pGoals,
      pAssists,
      teamWon
    );

    const gkBonus =
      slot.assignedPos === 'GK'
        ? (teamCleanSheet ? 4.5 : 0) + (isHome ? homeGkSaves : awayGkSaves) * 0.65
        : 0;
    const winBonus = teamWon ? 2.0 : 0;
    const redPenalty = events.some((e) => e.playerId === pid && e.type === 'RED_CARD')
      ? -8
      : 0;

    const score =
      pGoals * 5.5 +
      pAssists * 3.5 +
      slot.h2hDelta * 0.9 +
      gkBonus +
      winBonus +
      redPenalty +
      Math.random() * 1.5;

    if (score > bestMotmScore) {
      bestMotmScore = score;
      bestMotmSlot = slot;
    }
  }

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
    bestMotmSlot.player.name,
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
    homeEvaluatedXI,
    awayEvaluatedXI,
    playerStaminaLoss,
    playerStaminaRecovery,
    playerNextForm,
    homeGkSaves,
    awayGkSaves,
    matchStats,
    motmPlayerId: bestMotmSlot.player.id,
    motmPlayerName: bestMotmSlot.player.name,
    narrative,
    staminaDrainApplied: {
      home: home.strategy.staminaDrain,
      away: away.strategy.staminaDrain,
    },
  };
}
