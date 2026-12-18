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

export interface SystemMechanicTip {
  id: string;
  category: 'TAKTIK' | 'SKUAD' | 'PELATIH' | 'PERTANDINGAN' | 'DISIPLIN';
  title: string;
  fyiText: string;
  proTip: string;
}

export const SYSTEM_MECHANICS_FYI_TIPS: SystemMechanicTip[] = [
  {
    id: 'tip_decoherence',
    category: 'TAKTIK',
    title: 'Waspada Pola Taktik Terbaca Lawan',
    fyiText:
      'Memakai taktik yang sama terus-menerus memang mendongkrak kekompakan tim pada pekan ke-3 hingga ke-8, tetapi jika dipakai terlalu lama tanpa variasi, lawan mulai membaca pola permainan Anda.',
    proTip:
      'Ubah pendekatan taktik setiap 6–8 pekan atau sesuaikan dengan gaya lawan untuk menjaga kejutan di lapangan.',
  },
  {
    id: 'tip_captaincy',
    category: 'SKUAD',
    title: 'Efek Tersembunyi Kapten & Wakil Kapten',
    fyiText:
      'Kapten senior dengan OVR tinggi bukan sekadar ban di lengan—ia meningkatkan ketenangan tim pada 15 menit terakhir, menekan kartu merah konyol, dan mempercepat adaptasi pemain muda (≤ 23 tahun).',
    proTip:
      'Pastikan Kapten dan Wakil Kapten tidak absen bersamaan; jika keduanya tidak bermain, tim terkena penalti ketenangan dan harmoni.',
  },
  {
    id: 'tip_coach_mastery',
    category: 'PELATIH',
    title: 'Pelatih Bisa Mempelajari Formasi & Taktik Baru',
    fyiText:
      'Penguasaan pelatih terhadap formasi dan taktik bersifat dinamis. Jika Anda rutin memainkan formasi di luar keahlian awalnya dan meraih hasil positif, penguasaannya akan terus naik.',
    proTip:
      'Begitu penguasaan formasi menyentuh 82%, formasi tersebut resmi masuk ke daftar keahlian tetap pelatih Anda.',
  },
  {
    id: 'tip_gk_no_duel',
    category: 'PERTANDINGAN',
    title: 'Kiper Bebas Duel Lapangan & Peran Bek Tengah',
    fyiText:
      'Kiper tidak ikut dalam perhitungan duel lini tengah maupun sayap; kiper bekerja murni sebagai tembok terakhir yang menguji setiap tembakan tepat sasaran (Shots on Target).',
    proTip:
      'Bek tengah (CB) dengan duel kotak penalti kuat akan memangkas jumlah tembakan tepat sasaran lawan sebelum bola sempat menguji kiper.',
  },
  {
    id: 'tip_hidden_chemistry',
    category: 'SKUAD',
    title: 'Chemistry Tersembunyi Klub Asal & Kebangsaan',
    fyiText:
      'Menurunkan pemain yang berasal dari klub nyata yang sama atau satu negara dalam satu Starting XI memberikan bonus harmoni otomatis tanpa harus berada di posisi bersebelahan.',
    proTip:
      'Kombinasi 3 pemain dari klub asal yang sama sudah memberikan bonus harmoni maksimal dari ikatan klub.',
  },
  {
    id: 'tip_aggression_discipline',
    category: 'DISIPLIN',
    title: 'Agresivitas Taktik vs Kecerdasan Disiplin Pelatih',
    fyiText:
      'Taktik berintensitas tinggi seperti Gegenpressing dan Catenaccio meningkatkan risiko pemain lawan mengalami cedera benturan, namun juga menaikkan jumlah pelanggaran tim Anda.',
    proTip:
      'Pelatih dengan rating tinggi memiliki disiplin taktik lebih baik sehingga tekel keras tim Anda lebih jarang berbuah kartu merah atau penalti.',
  },
  {
    id: 'tip_super_sub',
    category: 'PERTANDINGAN',
    title: 'Dampak Kaki Segar Pemain Pengganti',
    fyiText:
      'Sistem otomatis melakukan pergantian pemain saat terjadi cedera atau ketika stamina starter merosot di babak kedua. Pemain pengganti mendapat dorongan determinasi ekstra di menit akhir.',
    proTip:
      'Selalu isi bangku cadangan dengan minimal 1 bek, 1 gelandang, dan 1 penyerang berstamina penuh agar rotasi otomatis berjalan optimal.',
  },
  {
    id: 'tip_age_curve',
    category: 'SKUAD',
    title: 'Kurva Usia & Stamina Musiman',
    fyiText:
      'Pemain muda (≤ 21 tahun) mengalami kenaikan OVR jauh lebih cepat ketika meraih rating pertandingan di atas 6.0, sementara pemain berusia 32+ tahun terkuras staminanya 24% lebih cepat.',
    proTip:
      'Istirahatkan pemain senior ketika staminanya turun di bawah 65% agar performa dan OVR dasarnya tidak tergerus.',
  },
  {
    id: 'tip_wing_presence',
    category: 'TAKTIK',
    title: 'Penalti Taktik Sayap Tanpa Pemain Lebar',
    fyiText:
      'Mengaktifkan taktik Wing Play pada formasi sempit tanpa penyerang sayap murni (LW/RW) atau bek sayap aktif akan memicu penalti harmoni dan menurunkan kualitas umpan silang.',
    proTip:
      'Padukan Wing Play dengan formasi 4-3-3, 4-2-3-1, atau 3-4-3 untuk memaksimalkan umpan silang dan cutback.',
  },
  {
    id: 'tip_yellow_suspension',
    category: 'DISIPLIN',
    title: 'Akumulasi 5 Kartu Kuning',
    fyiText:
      'Setiap kelipatan 5 kartu kuning di liga otomatis membuat pemain terkena skorsing larangan bermain pada pekan berikutnya, selain kartu merah langsung.',
    proTip:
      'Pantau indikator kartu kuning pemain kunci sebelum menghadapi laga besar agar tidak kehilangan starter utama secara mendadak.',
  },
];

export interface CareerAwards {
  goldenBoot: number;
  goldenGlove: number;
  ballonDor: number;
  playmaker?: number;
  defenderOfSeason?: number;
  midfielderOfSeason?: number;
  youngPlayerOfSeason?: number;
  teamOfTheSeason?: number;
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
  ovrProgress?: number;
  form: number; // -4.0 s.d. +4.0
  morale?: number; // 25 - 98 (Netral 68)
  weeksAtClub?: number;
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
  seasonRatingSum?: number;
  seasonOvrDelta?: number;
  careerApps?: number;
  careerGoals?: number;
  careerAssists?: number;
  careerCleanSheets?: number;
  careerMotm?: number;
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
  aggressionRating?: number; // 25 - 95
  formationMastery?: Record<string, number>; // 0 - 100 per formation.id
  tacticMastery?: Record<string, number>; // 0 - 100 per strategy.id
  formationUsageCount?: Record<string, number>;
  tacticUsageCount?: Record<string, number>;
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
  bench?: Player[];
  consecutiveStrategyWeeks?: number;
  captainId?: string;
  viceCaptainId?: string;
}

export interface PositionNeedSummary {
  pos: PositionCode;
  maxStartersIn3Formations: number;
  benchAllocation: number;
  neededTotal: number;
  ownedPrimary: number;
  ownedSecondary: number;
  remainingNeeded: number;
}

export interface SquadNeedsReport {
  totalTarget: number;
  totalOwned: number;
  totalRemaining: number;
  positions: PositionNeedSummary[];
  compactTargetLabel: string;
  compactProgressLabel: string;
}

export interface ClubAggressionProfile {
  overallAggression: number; // 25 - 96 (Netral 55)
  strategyAggression: number;
  coachAggression: number;
  squadAggression: number;
  tacticalDiscipline: number;
}

export interface EvaluatedPlayerSlot {
  player: Player;
  slotIndex: number;
  assignedPos: PositionCode;
  zone: PitchZone;
  positionMultiplier: number;
  staminaMultiplier: number;
  synergyBonus: number;
  harmonyScore: number;
  moraleScore: number;
  formBonus: number;
  aggressionFactor: number;
  effectiveOvr: number;
  h2hDelta: number; // Selalu 0 untuk GK
  matchRating: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  isSubstitute?: boolean;
  enteredMinute: number;
  exitedMinute: number;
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

export interface ChronologicalHighlightEvent {
  minute: number;
  category: 'GOAL' | 'SUB' | 'CARD' | 'INJURY' | 'SAVE';
  teamId: string;
  icon: string;
  title: string;
  narrative: string;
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
  harmonyScore: number;
  moraleBefore: number;
  moraleAfter: number;
  matchRating: number;
  ovrDelta: number;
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
  injurySource?: 'OPPONENT_FOUL' | 'MATCH_STRAIN';
  causedByTeamId?: string;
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
  teamHarmony: number;
  teamMorale: number;
  teamAggression: number;
  coachFormationMastery: number;
  coachTacticMastery: number;
}

export interface MatchNarrative {
  headline: string;
  summary: string;
  tacticalNote: string;
  highlights: string[];
  chronologicalHighlights: ChronologicalHighlightEvent[];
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
  playerNextMorale: Record<string, number>;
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

function samplePoissonOrganic(mean: number, minVal = 0, maxVal = 28): number {
  const safeLambda = clamp(mean, 0.05, maxVal);
  const L = Math.exp(-safeLambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k <= maxVal + 1);
  return clamp(k - 1, minVal, maxVal);
}

// ============================================================================
// 1. KEBUTUHAN POSISI GACHA BERDASARKAN 3 FORMASI PILIHAN + CADANGAN (23 PEMAIN)
// ============================================================================

const POSITION_DISPLAY_ORDER: PositionCode[] = [
  'GK',
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'CF',
  'ST',
];

const POSITION_COMPATIBILITY: Record<PositionCode, PositionCode[]> = {
  GK: ['GK'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  LB: ['LB', 'CB', 'LW', 'CDM'],
  RB: ['RB', 'CB', 'RW', 'CDM'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'CF', 'LW', 'RW'],
  LW: ['LW', 'CF', 'CAM', 'ST', 'RW'],
  RW: ['RW', 'CF', 'CAM', 'ST', 'LW'],
  CF: ['CF', 'ST', 'CAM', 'LW', 'RW'],
  ST: ['ST', 'CF', 'LW', 'RW'],
};

export function computeSquadPositionNeeds(
  selectedFormations: Formation[],
  currentRoster: Player[],
  totalSquadTarget = 23
): SquadNeedsReport {
  const activeFormations = selectedFormations.slice(0, 3);
  const maxStartersMap: Record<PositionCode, number> = {
    GK: 1,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  const appearanceCountMap: Record<PositionCode, number> = {
    GK: activeFormations.length,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  for (const form of activeFormations) {
    const countsInForm: Partial<Record<PositionCode, number>> = {};
    for (const slot of form.slots) {
      countsInForm[slot.pos] = (countsInForm[slot.pos] ?? 0) + 1;
    }
    for (const pos of POSITION_DISPLAY_ORDER) {
      const c = countsInForm[pos] ?? 0;
      if (c > maxStartersMap[pos]) {
        maxStartersMap[pos] = c;
      }
      if (c > 0) {
        appearanceCountMap[pos] += 1;
      }
    }
  }

  const activePositions = POSITION_DISPLAY_ORDER.filter(
    (pos) => maxStartersMap[pos] > 0
  );

  const benchMap: Record<PositionCode, number> = {
    GK: 2,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  for (const pos of activePositions) {
    if (pos === 'GK') continue;
    benchMap[pos] = 1;
  }

  const currentSum = () =>
    activePositions.reduce(
      (acc, pos) => acc + maxStartersMap[pos] + benchMap[pos],
      0
    );

  const priorityWeight: Record<PositionCode, number> = {
    CB: 10,
    CM: 9,
    ST: 8,
    CDM: 7,
    LB: 6,
    RB: 6,
    LW: 5,
    RW: 5,
    CAM: 4,
    CF: 3,
    GK: 1,
  };

  while (currentSum() < totalSquadTarget && activePositions.length > 0) {
    const candidates = activePositions
      .filter((pos) => pos !== 'GK')
      .sort((a, b) => {
        const ratioA =
          (maxStartersMap[a] + benchMap[a]) / Math.max(1, maxStartersMap[a]);
        const ratioB =
          (maxStartersMap[b] + benchMap[b]) / Math.max(1, maxStartersMap[b]);
        if (Math.abs(ratioA - ratioB) > 0.15) return ratioA - ratioB;
        if (appearanceCountMap[b] !== appearanceCountMap[a]) {
          return appearanceCountMap[b] - appearanceCountMap[a];
        }
        return priorityWeight[b] - priorityWeight[a];
      });
    const pick = candidates[0] ?? 'CM';
    benchMap[pick] += 1;
  }

  while (currentSum() > totalSquadTarget) {
    const trimCandidates = activePositions
      .filter((pos) => pos !== 'GK' && benchMap[pos] > 0)
      .sort((a, b) => {
        if (benchMap[b] !== benchMap[a]) return benchMap[b] - benchMap[a];
        return priorityWeight[a] - priorityWeight[b];
      });
    if (trimCandidates.length === 0) break;
    benchMap[trimCandidates[0]] -= 1;
  }

  const validRoster = currentRoster.filter((p) => p.originClubId !== 'academy');

  const positions: PositionNeedSummary[] = activePositions.map((pos) => {
    const neededTotal = maxStartersMap[pos] + benchMap[pos];
    const ownedPrimary = validRoster.filter((p) => p.primaryPos === pos).length;
    const ownedSecondary = validRoster.filter(
      (p) => p.primaryPos !== pos && p.secondaryPos === pos
    ).length;
    const remainingNeeded = Math.max(0, neededTotal - ownedPrimary);

    return {
      pos,
      maxStartersIn3Formations: maxStartersMap[pos],
      benchAllocation: benchMap[pos],
      neededTotal,
      ownedPrimary,
      ownedSecondary,
      remainingNeeded,
    };
  });

  const compactTargetLabel = positions
    .map((item) => `${item.pos}: ${item.neededTotal}`)
    .join(' / ');

  const compactProgressLabel = positions
    .map((item) => `${item.pos}: ${item.ownedPrimary}/${item.neededTotal}`)
    .join(' · ');

  return {
    totalTarget: totalSquadTarget,
    totalOwned: validRoster.length,
    totalRemaining: Math.max(0, totalSquadTarget - validRoster.length),
    positions,
    compactTargetLabel,
    compactProgressLabel,
  };
}

// ============================================================================
// PENYUSUNAN SKUAD SIMETRIS (100% ADIL UNTUK KLUB AI MAUPUN KLUB GAMER)
// ============================================================================

export function prepareSymmetricClubMatchSetup(params: {
  club: ClubSetup;
  fullRoster: Player[];
  allFormations: Formation[];
  allStrategies: Strategy[];
  isAiControlled: boolean;
}): ClubSetup {
  const { club, fullRoster, allFormations, allStrategies, isAiControlled } = params;

  // 1. Jika klub AI, pilih formasi & taktik terbaik sesuai penguasaan pelatihnya
  let chosenFormation = club.formation;
  let chosenStrategy = club.strategy;

  if (isAiControlled && allFormations.length > 0 && allStrategies.length > 0) {
    chosenFormation = [...allFormations].sort(
      (a, b) =>
        getCoachFormationMastery(club.coach, b.id) -
        getCoachFormationMastery(club.coach, a.id)
    )[0] ?? club.formation;

    const compatibleStrategies = [...allStrategies].sort((a, b) => {
      const aScore =
        getCoachTacticMastery(club.coach, a.id) +
        (a.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (a.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0);
      const bScore =
        getCoachTacticMastery(club.coach, b.id) +
        (b.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (b.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0);
      return bScore - aScore;
    });
    chosenStrategy = compatibleStrategies[0] ?? club.strategy;
  }

  // 2. Saring pemain yang siap bertanding (tidak cedera & tidak diskors)
  const eligibleRoster = fullRoster.filter(
    (p) =>
      p.originClubId !== 'academy' &&
      (p.injuryWeeks ?? 0) <= 0 &&
      (p.suspendedWeeks ?? 0) <= 0
  );

  // 3. Susun 11 starter terbaik sesuai posisi slot & kebugaran stamina
  const usedIds = new Set<string>();
  const selectedXI: Player[] = new Array(chosenFormation.slots.length);

  // Urutkan slot dari posisi paling spesifik (GK dulu, lalu bek, gelandang, penyerang)
  const slotOrder = chosenFormation.slots
    .map((slot, idx) => ({ slot, idx }))
    .sort((a, b) => (a.slot.pos === 'GK' ? -1 : b.slot.pos === 'GK' ? 1 : a.idx - b.idx));

  for (const { slot, idx } of slotOrder) {
    // Jika gamer sudah memasang starter yang valid & bugar (stamina >= 52), pertahankan pilihan gamer
    if (!isAiControlled && club.startingXI[idx]) {
      const preset = eligibleRoster.find((p) => p.id === club.startingXI[idx].id);
      if (preset && !usedIds.has(preset.id) && preset.stamina >= 52) {
        selectedXI[idx] = preset;
        usedIds.add(preset.id);
        continue;
      }
    }

    const compat = POSITION_COMPATIBILITY[slot.pos] ?? [slot.pos];
    const candidates = eligibleRoster.filter((p) => !usedIds.has(p.id));
    if (candidates.length === 0) continue;

    let bestPlayer = candidates[0];
    let bestScore = -9999;

    for (const p of candidates) {
      let posFit = 0.58;
      if (p.primaryPos === slot.pos) posFit = 1.0;
      else if (p.secondaryPos === slot.pos) posFit = 0.91;
      else if (compat.includes(p.primaryPos)) posFit = 0.78;
      else if (slot.pos === 'GK' || p.primaryPos === 'GK') posFit = 0.25;

      const staminaPenalty = p.stamina < 60 ? (60 - p.stamina) * 0.45 : 0;
      const score =
        p.baseOvr * posFit +
        (p.stamina - 75) * 0.18 -
        staminaPenalty +
        (p.form ?? 0) * 1.4 +
        ((p.morale ?? 68) - 68) * 0.08;

      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }

    selectedXI[idx] = bestPlayer;
    usedIds.add(bestPlayer.id);
  }

  const finalXI = selectedXI.filter(Boolean);

  // 4. Bangku cadangan berisi pemain bugar terbaik yang belum masuk Starting XI
  const bench = eligibleRoster
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => b.baseOvr + b.stamina * 0.15 - (a.baseOvr + a.stamina * 0.15))
    .slice(0, 12);

  // 5. Pastikan Kapten & Wakil Kapten selalu terisi oleh pemain terbaik di Starting XI
  const sortedLeaders = [...finalXI].sort(
    (a, b) => b.baseOvr + b.age * 0.4 - (a.baseOvr + a.age * 0.4)
  );
  const validCaptain =
    finalXI.find((p) => p.id === club.captainId)?.id ?? sortedLeaders[0]?.id;
  const validViceCaptain =
    finalXI.find((p) => p.id === club.viceCaptainId && p.id !== validCaptain)?.id ??
    sortedLeaders.find((p) => p.id !== validCaptain)?.id;

  return {
    ...club,
    formation: chosenFormation,
    strategy: chosenStrategy,
    startingXI: finalXI,
    bench,
    captainId: validCaptain,
    viceCaptainId: validViceCaptain,
  };
}

// ============================================================================
// EVOLUSI PENGUASAAN PELATIH & PROFIL AGRESIVITAS KLUB
// ============================================================================

const STRATEGY_AGGRESSION_INDEX: Record<string, number> = {
  gegenpressing: 82,
  high_line_offside: 73,
  catenaccio: 71,
  total_football: 67,
  long_ball: 65,
  park_the_bus: 62,
  overload_midfield: 58,
  wing_play: 54,
  counter_attack: 51,
  tiki_taka: 41,
};

export function getCoachFormationMastery(coach: Coach, formationId: string): number {
  if (coach.formationMastery && coach.formationMastery[formationId] !== undefined) {
    return clamp(coach.formationMastery[formationId], 25, 100);
  }
  return coach.preferredFormations.includes(formationId) ? 88 : 54;
}

export function getCoachTacticMastery(coach: Coach, strategyId: string): number {
  if (coach.tacticMastery && coach.tacticMastery[strategyId] !== undefined) {
    return clamp(coach.tacticMastery[strategyId], 25, 100);
  }
  return coach.preferredTactic === strategyId ? 90 : 52;
}

export function updateCoachMasteryAfterMatch(params: {
  coach: Coach;
  usedFormationId: string;
  usedStrategyId: string;
  allFormationIds: string[];
  allStrategyIds: string[];
  matchOutcome: 'WIN' | 'DRAW' | 'LOSS';
}): Coach {
  const {
    coach,
    usedFormationId,
    usedStrategyId,
    allFormationIds,
    allStrategyIds,
    matchOutcome,
  } = params;

  const outcomeMult =
    matchOutcome === 'WIN' ? 1.25 : matchOutcome === 'DRAW' ? 1.0 : 0.78;
  const intelligenceMult = 0.8 + (clamp(coach.rating, 60, 99) - 60) * 0.01;

  const nextFormationMastery: Record<string, number> = {};
  for (const fid of allFormationIds) {
    const current = getCoachFormationMastery(coach, fid);
    const innateFloor = coach.preferredFormations.includes(fid) ? 84 : 42;
    if (fid === usedFormationId) {
      const learningHeadroom = Math.max(0.18, (100 - current) / 48);
      const gain = 3.2 * learningHeadroom * outcomeMult * intelligenceMult;
      nextFormationMastery[fid] = Number(clamp(current + gain, 25, 100).toFixed(1));
    } else {
      const decay = current > innateFloor ? 0.65 : 0;
      nextFormationMastery[fid] = Number(
        Math.max(innateFloor, current - decay).toFixed(1)
      );
    }
  }

  const nextTacticMastery: Record<string, number> = {};
  for (const sid of allStrategyIds) {
    const current = getCoachTacticMastery(coach, sid);
    const innateFloor = coach.preferredTactic === sid ? 86 : 40;
    if (sid === usedStrategyId) {
      const learningHeadroom = Math.max(0.18, (100 - current) / 48);
      const gain = 3.4 * learningHeadroom * outcomeMult * intelligenceMult;
      nextTacticMastery[sid] = Number(clamp(current + gain, 25, 100).toFixed(1));
    } else {
      const decay = current > innateFloor ? 0.7 : 0;
      nextTacticMastery[sid] = Number(
        Math.max(innateFloor, current - decay).toFixed(1)
      );
    }
  }

  const masteredFormations = allFormationIds.filter(
    (fid) => nextFormationMastery[fid] >= 82
  );
  const updatedPreferredFormations = Array.from(
    new Set([...coach.preferredFormations, ...masteredFormations])
  );

  let updatedPreferredTactic = coach.preferredTactic;
  const usedTacticScore = nextTacticMastery[usedStrategyId] ?? 50;
  const oldTacticScore = nextTacticMastery[coach.preferredTactic] ?? 86;
  if (usedTacticScore >= 86 && usedTacticScore > oldTacticScore + 2) {
    updatedPreferredTactic = usedStrategyId;
  }

  return {
    ...coach,
    preferredFormations: updatedPreferredFormations,
    preferredTactic: updatedPreferredTactic,
    formationMastery: nextFormationMastery,
    tacticMastery: nextTacticMastery,
    formationUsageCount: {
      ...(coach.formationUsageCount ?? {}),
      [usedFormationId]: (coach.formationUsageCount?.[usedFormationId] ?? 0) + 1,
    },
    tacticUsageCount: {
      ...(coach.tacticUsageCount ?? {}),
      [usedStrategyId]: (coach.tacticUsageCount?.[usedStrategyId] ?? 0) + 1,
    },
  };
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

export function computeClubAggressionProfile(
  coach: Coach,
  strategy: Strategy,
  evaluatedXI: EvaluatedPlayerSlot[]
): ClubAggressionProfile {
  const strategyAggression = STRATEGY_AGGRESSION_INDEX[strategy.id] ?? 58;
  const coachBaseAggro =
    coach.aggressionRating ??
    (STRATEGY_AGGRESSION_INDEX[coach.preferredTactic] ?? 58);

  const outfieldSlots = evaluatedXI.filter((s) => s.assignedPos !== 'GK');
  const avgSquadAggroFactor = average(
    outfieldSlots.map((s) => s.aggressionFactor)
  );
  const squadAggression = clamp(30 + ((avgSquadAggroFactor - 0.55) / 1.15) * 65, 30, 95);

  const overallAggression = Math.round(
    clamp(
      strategyAggression * 0.48 + coachBaseAggro * 0.27 + squadAggression * 0.25,
      25,
      96
    )
  );

  const tacticMastery = getCoachTacticMastery(coach, strategy.id);
  const tacticalDiscipline = clamp(
    0.55 + (coach.rating - 65) * 0.012 + (tacticMastery - 50) * 0.004,
    0.5,
    1.25
  );

  return {
    overallAggression,
    strategyAggression,
    coachAggression: Math.round(coachBaseAggro),
    squadAggression: Math.round(squadAggression),
    tacticalDiscipline: Number(tacticalDiscipline.toFixed(2)),
  };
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
      decoherenceResistance: 1.25,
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
      decoherenceResistance: 1.15,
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
  const autoBonus = fallbackLeader
    ? clamp((fallbackLeader.baseOvr - 72) * 0.08 + (fallbackLeader.age - 24) * 0.05, 0.6, 2.2)
    : 0.9;
  return {
    activeLeaderId: fallbackLeader?.id ?? null,
    activeLeaderName: fallbackLeader?.name ?? null,
    role: 'CAPTAIN',
    leadershipLevel: 1.0,
    composureBonus: Number(autoBonus.toFixed(2)),
    decoherenceResistance: 1.25,
  };
}

export function computePlayerHarmonyScore(params: {
  player: Player;
  assignedPos: PositionCode;
  sameClubCount: number;
  sameNationCount: number;
  coach: Coach;
  formation: Formation;
  strategy: Strategy;
  leadershipRole: 'CAPTAIN' | 'VICE_CAPTAIN' | 'NONE';
  consecutiveStrategyWeeks: number;
}): number {
  const {
    player,
    assignedPos,
    sameClubCount,
    sameNationCount,
    coach,
    formation,
    strategy,
    leadershipRole,
    consecutiveStrategyWeeks,
  } = params;

  let harmony = 52;

  if (player.primaryPos === assignedPos) {
    harmony += 13;
  } else if (player.secondaryPos === assignedPos) {
    harmony += 7;
  } else {
    harmony -= 11;
  }

  harmony += Math.min(10, sameClubCount * 2.5) + Math.min(6, sameNationCount * 1.5);

  const fMastery = getCoachFormationMastery(coach, formation.id);
  const tMastery = getCoachTacticMastery(coach, strategy.id);
  harmony += (fMastery - 65) * 0.14 + (tMastery - 65) * 0.16;

  if (strategy.idealFormations.includes(formation.id)) {
    harmony += 4;
  }
  if (strategy.id === 'wing_play' && !formation.hasWingPresence) {
    harmony -= 7;
  }

  const weeksAtClub = player.weeksAtClub ?? 12;
  if (weeksAtClub < 4 && player.originClubId !== 'academy') {
    harmony -= (4 - weeksAtClub) * 2.6;
  }
  if (consecutiveStrategyWeeks === 0) {
    harmony -= 3.5;
  } else if (consecutiveStrategyWeeks >= 3 && consecutiveStrategyWeeks <= 8) {
    harmony += 2.5;
  }

  if (leadershipRole === 'CAPTAIN') harmony += 4.5;
  else if (leadershipRole === 'VICE_CAPTAIN') harmony += 2.5;
  else if (leadershipRole === 'NONE') harmony -= 5.5;

  const morale = clamp(player.morale ?? 68, 25, 98);
  harmony += (morale - 68) * 0.16;

  return Math.round(clamp(harmony, 22, 98));
}

export function evaluateStartingXI(
  players: Player[],
  formation: Formation,
  coach: Coach,
  strategy: Strategy,
  consecutiveStrategyWeeks = 2,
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
      morale: 65,
      weeksAtClub: 12,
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

    let positionMultiplier = 0.62;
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
    const moraleScore = clamp(player.morale ?? 68, 25, 98);
    const aggressionFactor = computePlayerTransfermarktAggression(player);

    const harmonyScore = computePlayerHarmonyScore({
      player,
      assignedPos,
      sameClubCount,
      sameNationCount,
      coach,
      formation,
      strategy,
      leadershipRole: leadership.role,
      consecutiveStrategyWeeks,
    });

    const isCaptain =
      leadership.role === 'CAPTAIN' && leadership.activeLeaderId === player.id;
    const isViceCaptain =
      leadership.role === 'VICE_CAPTAIN' && leadership.activeLeaderId === player.id;

    let leadershipOvrBoost = 0;
    if (isCaptain) {
      leadershipOvrBoost = 1.5;
    } else if (isViceCaptain) {
      leadershipOvrBoost = 1.0;
    } else if (leadership.role !== 'NONE' && player.age <= 23) {
      leadershipOvrBoost = leadership.role === 'CAPTAIN' ? 1.0 : 0.7;
    } else if (leadership.role === 'NONE') {
      leadershipOvrBoost = -0.85;
    }

    const harmonyOvrMod = (harmonyScore - 65) * 0.11;
    const moraleOvrMod = (moraleScore - 68) * 0.08;

    const effectiveOvr =
      player.baseOvr * positionMultiplier * staminaMultiplier +
      synergyBonus * 0.5 +
      formBonus +
      leadershipOvrBoost +
      harmonyOvrMod +
      moraleOvrMod;

    return {
      player,
      slotIndex: slot.slotIndex,
      assignedPos,
      zone: slot.zone,
      positionMultiplier,
      staminaMultiplier,
      synergyBonus,
      harmonyScore,
      moraleScore,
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
  formationMastery: number;
  tacticMastery: number;
} {
  const fMastery = getCoachFormationMastery(coach, formation.id);
  const tMastery = getCoachTacticMastery(coach, strategy.id);
  const avgMastery = (fMastery + tMastery) / 2;

  const coachMultiplier = clamp(0.68 + (avgMastery / 100) * 0.36, 0.75, 1.04);

  const masteryNormalized = clamp((avgMastery - 45) / 45, 0, 1);
  const coachPhaseShift =
    quantumMatrix.coachAlignmentPhaseShift.mismatch * (1 - masteryNormalized) +
    quantumMatrix.coachAlignmentPhaseShift.fullMatch * masteryNormalized;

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
    formationMastery: fMastery,
    tacticMastery: tMastery,
  };
}

// ============================================================================
// DUEL ZONA KHUSUS PEMAIN DI DALAM PITCH (KIPER TIDAK DILIBATKAN)
// ============================================================================

export function computeFourZoneDuels(
  homeXI: EvaluatedPlayerSlot[],
  awayXI: EvaluatedPlayerSlot[],
  homeFormation: Formation,
  awayFormation: Formation,
  homeStrategy: Strategy,
  awayStrategy: Strategy,
  homeCoachMultiplier: number,
  awayCoachMultiplier: number,
  homeAdvantage = 1.015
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
  const getOutfieldZoneAvg = (
    xi: EvaluatedPlayerSlot[],
    zones: PitchZone[],
    fallbackZones: PitchZone[] = ['MID_CENTER']
  ): number => {
    const matched = xi.filter(
      (s) => s.assignedPos !== 'GK' && s.zone !== 'GK' && zones.includes(s.zone)
    );
    if (matched.length > 0) {
      return average(matched.map((s) => s.effectiveOvr));
    }
    const fallback = xi.filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        s.zone !== 'GK' &&
        fallbackZones.includes(s.zone)
    );
    return fallback.length > 0
      ? average(fallback.map((s) => s.effectiveOvr)) * 0.88
      : 65;
  };

  const hDiscipline = 0.64 + 0.36 * homeCoachMultiplier;
  const aDiscipline = 0.64 + 0.36 * awayCoachMultiplier;

  const hWingBonus = homeFormation.hasWingPresence ? 1 + homeStrategy.wingZoneBonus : 1;
  const aWingBonus = awayFormation.hasWingPresence ? 1 + awayStrategy.wingZoneBonus : 1;

  const hMid = getOutfieldZoneAvg(homeXI, ['MID_CENTER']) * hDiscipline * homeAdvantage;
  const aMid = getOutfieldZoneAvg(awayXI, ['MID_CENTER']) * aDiscipline;
  const midDelta = hMid - aMid;

  const hAttLeft =
    getOutfieldZoneAvg(homeXI, ['ATT_LEFT']) * hWingBonus * hDiscipline * homeAdvantage;
  const aDefRight = getOutfieldZoneAvg(awayXI, ['DEF_RIGHT'], ['DEF_CENTER']) * aDiscipline;
  const aAttRight =
    getOutfieldZoneAvg(awayXI, ['ATT_RIGHT']) * aWingBonus * aDiscipline;
  const hDefLeft =
    getOutfieldZoneAvg(homeXI, ['DEF_LEFT'], ['DEF_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const leftFlankHomeNet = hAttLeft - aDefRight;
  const leftFlankAwayNet = aAttRight - hDefLeft;
  const leftFlankDelta = (leftFlankHomeNet - leftFlankAwayNet) / 2;

  const hAttRight =
    getOutfieldZoneAvg(homeXI, ['ATT_RIGHT']) *
    hWingBonus *
    hDiscipline *
    homeAdvantage;
  const aDefLeft = getOutfieldZoneAvg(awayXI, ['DEF_LEFT'], ['DEF_CENTER']) * aDiscipline;
  const aAttLeft =
    getOutfieldZoneAvg(awayXI, ['ATT_LEFT']) * aWingBonus * aDiscipline;
  const hDefRight =
    getOutfieldZoneAvg(homeXI, ['DEF_RIGHT'], ['DEF_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const rightFlankHomeNet = hAttRight - aDefLeft;
  const rightFlankAwayNet = aAttLeft - hDefRight;
  const rightFlankDelta = (rightFlankHomeNet - rightFlankAwayNet) / 2;

  const hAttCenter =
    getOutfieldZoneAvg(homeXI, ['ATT_CENTER']) * hDiscipline * homeAdvantage;
  const aBoxDef =
    getOutfieldZoneAvg(awayXI, ['DEF_CENTER'], ['MID_CENTER']) * aDiscipline;

  const aAttCenter = getOutfieldZoneAvg(awayXI, ['ATT_CENTER']) * aDiscipline;
  const hBoxDef =
    getOutfieldZoneAvg(homeXI, ['DEF_CENTER'], ['MID_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const homeBoxAttackNet = hAttCenter - aBoxDef;
  const awayBoxAttackNet = aAttCenter - hBoxDef;
  const boxDelta = (homeBoxAttackNet - awayBoxAttackNet) / 2;

  for (const slot of homeXI) {
    if (slot.assignedPos === 'GK' || slot.zone === 'GK') {
      slot.h2hDelta = 0;
    } else if (slot.zone === 'MID_CENTER') {
      slot.h2hDelta = midDelta;
    } else if (slot.zone === 'ATT_LEFT') {
      slot.h2hDelta = leftFlankHomeNet;
    } else if (slot.zone === 'DEF_LEFT') {
      slot.h2hDelta = -leftFlankAwayNet;
    } else if (slot.zone === 'ATT_RIGHT') {
      slot.h2hDelta = rightFlankHomeNet;
    } else if (slot.zone === 'DEF_RIGHT') {
      slot.h2hDelta = -rightFlankAwayNet;
    } else if (slot.zone === 'ATT_CENTER') {
      slot.h2hDelta = homeBoxAttackNet;
    } else {
      slot.h2hDelta = -awayBoxAttackNet;
    }
  }

  for (const slot of awayXI) {
    if (slot.assignedPos === 'GK' || slot.zone === 'GK') {
      slot.h2hDelta = 0;
    } else if (slot.zone === 'MID_CENTER') {
      slot.h2hDelta = -midDelta;
    } else if (slot.zone === 'ATT_LEFT') {
      slot.h2hDelta = rightFlankAwayNet;
    } else if (slot.zone === 'DEF_LEFT') {
      slot.h2hDelta = -rightFlankHomeNet;
    } else if (slot.zone === 'ATT_RIGHT') {
      slot.h2hDelta = leftFlankAwayNet;
    } else if (slot.zone === 'DEF_RIGHT') {
      slot.h2hDelta = -leftFlankHomeNet;
    } else if (slot.zone === 'ATT_CENTER') {
      slot.h2hDelta = awayBoxAttackNet;
    } else {
      slot.h2hDelta = -homeBoxAttackNet;
    }
  }

  const homeWeightedRating =
    hMid * 0.36 +
    ((hAttCenter + hBoxDef) / 2) * 0.34 +
    ((hAttLeft + hDefLeft) / 2) * 0.15 +
    ((hAttRight + hDefRight) / 2) * 0.15;

  const awayWeightedRating =
    aMid * 0.36 +
    ((aAttCenter + aBoxDef) / 2) * 0.34 +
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

export function computePreMatchQuantumProbabilities(
  homeWeightedRating: number,
  awayWeightedRating: number,
  phaseDiffRad: number,
  decoherenceFactor = 1.0
): {
  probabilities: { pHome: number; pDraw: number; pAway: number };
  interferenceCosine: number;
} {
  const rH = homeWeightedRating / 100;
  const rA = awayWeightedRating / 100;
  const interferenceCosine = Math.cos(phaseDiffRad) * decoherenceFactor;

  const ampHomeSq = Math.max(
    0.04,
    Math.pow(rH, 2.2) + 0.14 * rH * rA * interferenceCosine
  );
  const ampAwaySq = Math.max(
    0.04,
    Math.pow(rA, 2.2) - 0.14 * rH * rA * interferenceCosine
  );

  const ratingGap = Math.abs(rH - rA);
  const balanceFactor = 1 - clamp(ratingGap * 2.4, 0, 1);
  const ampDrawSq = 0.28 * (0.35 + 0.65 * balanceFactor);

  const Z = ampHomeSq + ampDrawSq + ampAwaySq;
  const pHome = ampHomeSq / Z;
  const pDraw = ampDrawSq / Z;
  const pAway = ampAwaySq / Z;

  return {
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

  return Math.random() < tunnelProb * 0.055;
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
// PERGANTIAN OTOMATIS DI DALAM PERTANDINGAN (CEDERA & KELELAHAN)
// ============================================================================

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
      p.stamina >= 48
  );
  if (available.length === 0) return null;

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

    const score =
      p.baseOvr * posFit +
      (p.stamina - 70) * 0.25 +
      (p.form ?? 0) * 1.5 +
      ((p.morale ?? 68) - 68) * 0.1;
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
    const stamMult =
      0.52 + 0.48 * Math.pow(clamp(replacement.stamina, 0, 100) / 100, 1.15);

    const subHarmony = computePlayerHarmonyScore({
      player: replacement,
      assignedPos: starterSlot.assignedPos,
      sameClubCount: 1,
      sameNationCount: 1,
      coach: club.coach,
      formation: club.formation,
      strategy: club.strategy,
      leadershipRole: 'CAPTAIN',
      consecutiveStrategyWeeks: club.consecutiveStrategyWeeks ?? 2,
    });

    const subSlot: EvaluatedPlayerSlot = {
      player: replacement,
      slotIndex: starterSlot.slotIndex,
      assignedPos: starterSlot.assignedPos,
      zone: starterSlot.zone,
      positionMultiplier: posMult,
      staminaMultiplier: stamMult,
      synergyBonus: starterSlot.synergyBonus,
      harmonyScore: subHarmony,
      moraleScore: clamp(replacement.morale ?? 68, 25, 98),
      formBonus: clamp(replacement.form ?? 0, -4, 4),
      aggressionFactor: computePlayerTransfermarktAggression(replacement),
      effectiveOvr:
        replacement.baseOvr * posMult * stamMult +
        starterSlot.synergyBonus * 0.5 +
        clamp(replacement.form ?? 0, -4, 4) +
        (subHarmony - 65) * 0.1 +
        1.1,
      h2hDelta: starterSlot.assignedPos === 'GK' ? 0 : starterSlot.h2hDelta * 0.85,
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
        (projectedStaminaAt60 < 68 ? (68 - projectedStaminaAt60) * 1.4 : 0) +
        (s.h2hDelta < -2.5 ? Math.abs(s.h2hDelta) * 0.8 : 0) +
        (s.harmonyScore < 55 ? (55 - s.harmonyScore) * 0.35 : 0) +
        (hasYellow ? 5.5 : 0);
      return { slot: s, projectedStaminaAt60, fatigueNeed };
    })
    .filter((c) => c.fatigueNeed > 3.5 || Math.random() < 0.25)
    .sort((a, b) => b.fatigueNeed - a.fatigueNeed);

  const plannedSubCount = Math.min(
    MAX_SUBS - substitutions.length,
    fatigueCandidates.length,
    Math.floor(Math.random() * 3) + 2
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
      candidate.projectedStaminaAt60 < 68 ? 'FATIGUE' : 'TACTICAL';

    const posMult =
      replacement.primaryPos === candidate.slot.assignedPos
        ? 1.0
        : replacement.secondaryPos === candidate.slot.assignedPos
        ? 0.9
        : 0.72;
    const stamMult =
      0.52 + 0.48 * Math.pow(clamp(replacement.stamina, 0, 100) / 100, 1.15);

    const subHarmony = computePlayerHarmonyScore({
      player: replacement,
      assignedPos: candidate.slot.assignedPos,
      sameClubCount: 1,
      sameNationCount: 1,
      coach: club.coach,
      formation: club.formation,
      strategy: club.strategy,
      leadershipRole: 'CAPTAIN',
      consecutiveStrategyWeeks: club.consecutiveStrategyWeeks ?? 2,
    });

    const subSlot: EvaluatedPlayerSlot = {
      player: replacement,
      slotIndex: candidate.slot.slotIndex,
      assignedPos: candidate.slot.assignedPos,
      zone: candidate.slot.zone,
      positionMultiplier: posMult,
      staminaMultiplier: stamMult,
      synergyBonus: candidate.slot.synergyBonus,
      harmonyScore: subHarmony,
      moraleScore: clamp(replacement.morale ?? 68, 25, 98),
      formBonus: clamp(replacement.form ?? 0, -4, 4),
      aggressionFactor: computePlayerTransfermarktAggression(replacement),
      effectiveOvr:
        replacement.baseOvr * posMult * stamMult +
        candidate.slot.synergyBonus * 0.5 +
        clamp(replacement.form ?? 0, -4, 4) +
        (subHarmony - 65) * 0.1 +
        1.2,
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
    GK: 0.0001,
  };

  const outfieldActive = activeXI.filter((s) => s.assignedPos !== 'GK');
  const pool = outfieldActive.length > 0 ? outfieldActive : activeXI;

  const energies = pool.map((slot) => {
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
  const weights = pool.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleScoringMultiplier[slot.assignedPos] ?? 0.15;
    return fermiOccupancy * roleMult;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return pool[pool.length - 1];

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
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
  defendingActiveXI: EvaluatedPlayerSlot[],
  defendingAggression: ClubAggressionProfile
): EvaluatedPlayerSlot {
  const candidates = defendingActiveXI.filter((s) =>
    ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
  );
  const pool =
    candidates.length > 0
      ? candidates
      : defendingActiveXI.filter((s) => s.assignedPos !== 'GK');
  const weights = pool.map((s) => {
    const fatigueRisk = Math.max(0.2, (110 - s.player.stamina) / 38);
    const duelLossRisk = s.h2hDelta < 0 ? Math.abs(s.h2hDelta) * 0.24 : 0.25;
    const clubAggroWeight = defendingAggression.overallAggression / 55;
    return (
      (fatigueRisk + duelLossRisk) *
      Math.pow(s.aggressionFactor, 1.35) *
      clubAggroWeight
    );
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
  if (Math.random() > 0.78) return null;

  const candidates = activeXI.filter(
    (s) => s.player.id !== scorerId && s.assignedPos !== 'GK'
  );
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
    GK: 0.005,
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
// MORAL PEMAIN & EVOLUSI RATING ANTI-INFLASI
// ============================================================================

export function computeNextPlayerMorale(params: {
  player: Player;
  minutesPlayed: number;
  isStarter: boolean;
  matchRating: number;
  goals: number;
  assists: number;
  ownGoals: number;
  penaltiesConceded: number;
  yellowCard: boolean;
  redCard: boolean;
  isMotm: boolean;
  teamWon: boolean;
  teamDrew: boolean;
  teamOvrDiff: number;
  harmonyScore: number;
  leadershipComposure: number;
}): number {
  const {
    player,
    minutesPlayed,
    isStarter,
    matchRating,
    goals,
    assists,
    ownGoals,
    penaltiesConceded,
    yellowCard,
    redCard,
    isMotm,
    teamWon,
    teamDrew,
    teamOvrDiff,
    harmonyScore,
    leadershipComposure,
  } = params;

  const currentMorale = clamp(player.morale ?? 68, 25, 98);
  const neutralBaseline = 68;
  const meanReversion = 0.22 * (neutralBaseline - currentMorale);

  let rawShift = 0;

  if (teamWon) {
    rawShift += teamOvrDiff < -3 ? 5.5 : 3.5;
  } else if (teamDrew) {
    rawShift += teamOvrDiff < -4 ? 2.2 : teamOvrDiff > 5 ? -1.5 : 0.6;
  } else {
    rawShift += teamOvrDiff > 5 ? -4.8 : teamOvrDiff < -4 ? -1.8 : -3.4;
  }

  if (minutesPlayed === 0) {
    if (player.baseOvr >= 81) rawShift -= 2.4;
    else if (player.baseOvr >= 75) rawShift -= 1.1;
    else rawShift -= 0.3;
  } else {
    if (!isStarter) {
      rawShift += 2.2;
    }
    rawShift += (matchRating - 6.0) * 2.1;
    rawShift += goals * 2.4 + assists * 1.7;
    if (isMotm) rawShift += 3.5;
    if (redCard) rawShift -= 6.5;
    if (ownGoals > 0) rawShift -= ownGoals * 7.5;
    if (penaltiesConceded > 0) rawShift -= penaltiesConceded * 4.5;
    if (yellowCard) rawShift -= 0.8;
  }

  rawShift += (harmonyScore - 65) * 0.08;
  rawShift += leadershipComposure * 0.35;
  rawShift += sampleGaussian(1.4);

  if (currentMorale < 48) {
    if (rawShift < 0) rawShift *= 0.42;
    else rawShift *= 1.35;
  } else if (currentMorale > 88 && rawShift > 0) {
    rawShift *= 0.45;
  }

  const nextMorale = currentMorale + meanReversion + rawShift;
  return Math.round(clamp(nextMorale, 25, 98));
}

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

  if (isMotm) rawDelta += 0.035;
  rawDelta += goals * 0.016 + assists * 0.012;
  if (teamCleanSheet && ['GK', 'CB', 'LB', 'RB'].includes(slot.assignedPos)) {
    rawDelta += 0.01;
  }

  if (redCard) rawDelta -= 0.095;
  if (ownGoals > 0) rawDelta -= ownGoals * 0.085;
  if (penaltiesConceded > 0) rawDelta -= penaltiesConceded * 0.055;
  if (yellowCard) rawDelta -= 0.012;

  if (rawDelta > 0) {
    if (p.baseOvr >= 92) rawDelta *= 0.12;
    else if (p.baseOvr >= 89) rawDelta *= 0.28;
    else if (p.baseOvr >= 86) rawDelta *= 0.52;
    else if (p.baseOvr >= 83) rawDelta *= 0.78;
  } else if (rawDelta < 0 && p.baseOvr >= 89) {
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

  return participants.map((slot) => {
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
    const keyDuelsWon =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            0,
            Math.round(
              (minutesPlayed / 90) *
                clamp(3.2 + slot.h2hDelta * 0.45 + sampleGaussian(0.7), 0, 11)
            )
          );

    let rating = 6.0;
    const timeWeight = clamp(minutesPlayed / 90, 0.35, 1.0);
    const harmonyRatingMod = (slot.harmonyScore - 65) * 0.014 * timeWeight;
    const moraleRatingMod = (slot.moraleScore - 68) * 0.008 * timeWeight;

    if (slot.assignedPos === 'GK') {
      const saveContribution = Math.min(3.0, gkSaves * 0.38);
      const concededPenalty = teamGoalsAgainst * 0.48;
      const cleanSheetBonus =
        teamGoalsAgainst === 0 ? (gkSaves >= 2 ? 0.65 : 0.25) : 0;
      rating +=
        saveContribution -
        concededPenalty +
        cleanSheetBonus +
        harmonyRatingMod +
        moraleRatingMod +
        (teamWon ? 0.22 : teamDrew ? 0.05 : -0.1);
    } else if (['CB', 'LB', 'RB'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.085, -0.95, 0.9) * timeWeight;
      const cleanSheetMod =
        (teamGoalsAgainst === 0 ? 0.55 : -teamGoalsAgainst * 0.22) * timeWeight;
      rating +=
        duelMod +
        cleanSheetMod +
        harmonyRatingMod +
        moraleRatingMod +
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
        harmonyRatingMod +
        moraleRatingMod +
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
        harmonyRatingMod +
        moraleRatingMod +
        nonPenGoals * 1.3 +
        penGoals * 0.85 +
        pAssists * 0.85 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    }

    if ((teamWon || teamDrew) && slot.isCaptain) rating += 0.15;
    if ((teamWon || teamDrew) && slot.isViceCaptain) rating += 0.1;
    if (goalMargin <= -3) rating -= 0.35 * timeWeight;

    if (ownGoalsCommitted > 0) rating -= ownGoalsCommitted * 2.2;
    if (penaltiesConceded > 0) rating -= penaltiesConceded * 1.35;
    if (yellowCard) rating -= 0.4;
    if (redCard) rating -= 2.4;

    rating += sampleGaussian(0.1);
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
      harmonyScore: slot.harmonyScore,
      moraleBefore: slot.moraleScore,
      moraleAfter: slot.moraleScore,
      matchRating: slot.matchRating,
      ovrDelta: 0,
    };
  });
}

function computeOrnsteinUhlenbeckNextForm(
  slot: EvaluatedPlayerSlot,
  matchRating: number,
  minutesPlayed: number
): number {
  const currentForm = clamp(slot.player.form ?? 0, -4, 4);
  const theta = 0.28;
  const sigma = 0.4;
  const gaussianNoise = sampleGaussian(0.45);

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
  leadership: LeadershipImpactSummary,
  ownAggression: ClubAggressionProfile,
  opponentClubId: string,
  opponentAggression: ClubAggressionProfile
): DisciplineInjuryEvent[] {
  const events: DisciplineInjuryEvent[] = [];
  const temp = strategy.quantumParams.fermiTemp;
  const leaderDisciplineDamping = 1 - leadership.leadershipLevel * 0.16;

  const oppAggroExcess = (opponentAggression.overallAggression - 55) / 45;
  const ownAggroFactor = ownAggression.overallAggression / 55;

  for (const slot of evaluatedXI) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const fatigue = 100 - clamp(p.stamina, 0, 100);
    const duelPressure = slot.h2hDelta < -2 ? Math.abs(slot.h2hDelta) * 0.7 : 0;

    const isExposedOutfield = slot.assignedPos !== 'GK';
    const tackleContactRisk = isExposedOutfield
      ? Math.max(0.004, 0.013 + oppAggroExcess * 0.018)
      : 0.003;
    const muscleFatigueRisk =
      (1 / (safeExp((66 - (fatigue + duelPressure)) / (temp * 6)) + 1)) * 0.065;

    const totalInjuryProb = clamp(
      tackleContactRisk + muscleFatigueRisk,
      0.01,
      0.13
    );

    if (Math.random() < totalInjuryProb) {
      const weeks = Math.floor(Math.random() * 2) + 1;
      const minute = Math.floor(Math.random() * 78) + 8;
      const causedByFoul =
        isExposedOutfield &&
        Math.random() < tackleContactRisk / Math.max(0.001, totalInjuryProb);

      events.push({
        minute,
        playerId: p.id,
        playerName: p.name,
        teamId,
        type: 'INJURY',
        injurySource: causedByFoul ? 'OPPONENT_FOUL' : 'MATCH_STRAIN',
        causedByTeamId: causedByFoul ? opponentClubId : undefined,
        injuryWeeks: weeks,
        suspendedNextWeek: false,
      });
    }

    const aggroBoost =
      (slot.aggressionFactor - 1.0) * 22 +
      (ownAggression.overallAggression - 55) * 0.45;
    const aggroEnergy =
      68 - (fatigue * 0.3 + duelPressure * 0.8 + (temp - 1) * 12 + aggroBoost);
    const cardOccupancy = 1 / (safeExp(aggroEnergy / 12) + 1);

    const cardTriggerProb =
      cardOccupancy * 0.2 * slot.aggressionFactor * Math.pow(ownAggroFactor, 0.65);

    if (Math.random() < cardTriggerProb) {
      const minute = Math.floor(Math.random() * 82) + 8;
      const redShare = clamp(
        (0.052 * slot.aggressionFactor * leaderDisciplineDamping * ownAggroFactor) /
          ownAggression.tacticalDiscipline,
        0.015,
        0.15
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
      sampleGaussian(0.8);

    const weeklyRecoveryWhilePlaying =
      p.age >= 32 ? 7.5 : p.age <= 23 ? 10.5 : 9.0;

    const netDelta = Math.round(
      clamp(matchExertion - weeklyRecoveryWhilePlaying, -6, 16)
    );

    lossMap[p.id] = netDelta;
    recoveryMap[p.id] = netDelta < 0 ? Math.abs(netDelta) : 0;
  }
}

// ============================================================================
// KALIBRASI STATISTIK PERTANDINGAN EROPA REALISTIS (~2.75 GOL TOTAL/LAGA)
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
  total_football: { attackFactor: 1.14, defenseLeakFactor: 1.1 },
  gegenpressing: { attackFactor: 1.11, defenseLeakFactor: 1.1 },
  high_line_offside: { attackFactor: 1.07, defenseLeakFactor: 1.12 },
  wing_play: { attackFactor: 1.03, defenseLeakFactor: 1.01 },
  tiki_taka: { attackFactor: 1.03, defenseLeakFactor: 0.91 },
  overload_midfield: { attackFactor: 1.0, defenseLeakFactor: 0.93 },
  counter_attack: { attackFactor: 0.98, defenseLeakFactor: 0.9 },
  long_ball: { attackFactor: 0.93, defenseLeakFactor: 0.95 },
  catenaccio: { attackFactor: 0.82, defenseLeakFactor: 0.78 },
  park_the_bus: { attackFactor: 0.74, defenseLeakFactor: 0.72 },
};

const STRATEGY_DIRECTNESS_BONUS: Record<string, number> = {
  gegenpressing: 1.4,
  total_football: 1.3,
  counter_attack: 1.6,
  wing_play: 1.1,
  long_ball: 0.9,
  tiki_taka: 0.3,
  overload_midfield: 0.5,
  high_line_offside: 0.8,
  catenaccio: -1.3,
  park_the_bus: -1.9,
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

interface CausalTeamFlow {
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
  avgHarmony: number;
  avgMorale: number;
  gkEffectiveOvr: number;
}

function computeCausalMatchFlow(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeCoachMultiplier: number;
  awayCoachMultiplier: number;
  homeAggression: ClubAggressionProfile;
  awayAggression: ClubAggressionProfile;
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
  home: CausalTeamFlow;
  away: CausalTeamFlow;
} {
  const {
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier,
    awayCoachMultiplier,
    homeAggression,
    awayAggression,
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
  const coachControlDiff = (homeCoachMultiplier - awayCoachMultiplier) * 11;
  const phaseControlShift = interferenceCosine * 3.2;
  const redCardPossPenalty = (awayRedCards - homeRedCards) * 8.0;

  const rawHomePoss =
    50 +
    midDelta * 0.85 +
    stratPossDiff * 0.65 +
    formCatDiff +
    coachControlDiff +
    phaseControlShift +
    redCardPossPenalty +
    sampleGaussian(1.4);

  const homePossession = Math.round(clamp(rawHomePoss, 24, 76));
  const awayPossession = 100 - homePossession;

  const buildFlow = (
    xi: EvaluatedPlayerSlot[],
    oppXi: EvaluatedPlayerSlot[],
    club: ClubSetup,
    oppClub: ClubSetup,
    possession: number,
    boxAttackNet: number,
    flankNetSum: number,
    ownAggression: ClubAggressionProfile,
    ownYellowCards: number,
    ownRedCards: number,
    oppRedCards: number,
    ownCoachMult: number,
    oppCoachMult: number
  ): CausalTeamFlow => {
    const outfieldXI = xi.filter((s) => s.assignedPos !== 'GK');
    const attSlots = outfieldXI.filter(
      (s) => s.zone.startsWith('ATT') || s.assignedPos === 'CAM'
    );
    const midSlots = outfieldXI.filter((s) => s.zone === 'MID_CENTER');
    const oppOutfieldDefSlots = oppXi.filter(
      (s) => s.assignedPos !== 'GK' && s.zone.startsWith('DEF')
    );

    const avgAttOvr = average(attSlots.map((s) => s.effectiveOvr));
    const avgAttForm = average(attSlots.map((s) => s.formBonus));
    const avgAttStamina = average(attSlots.map((s) => s.player.stamina));
    const avgMidOvr = average(midSlots.map((s) => s.effectiveOvr));
    const avgHarmony = average(outfieldXI.map((s) => s.harmonyScore));
    const avgMorale = average(outfieldXI.map((s) => s.moraleScore));
    const avgOppDefOvr = average(oppOutfieldDefSlots.map((s) => s.effectiveOvr));

    const ownGkSlot = xi.find((s) => s.assignedPos === 'GK') ?? xi[0];
    const gkEffectiveOvr = ownGkSlot?.effectiveOvr ?? 75;

    // Volume tembakan realistis sepak bola Eropa (rata-rata 9 - 14 per tim)
    const possChanceFactor = (possession - 50) * 0.13;
    const zoneChanceFactor =
      clamp(boxAttackNet, -14, 16) * 0.19 + clamp(flankNetSum, -18, 20) * 0.09;
    const tempoFactor = (club.strategy.staminaDrain - 10) * 0.14;
    const styleDirectness = STRATEGY_DIRECTNESS_BONUS[club.strategy.id] ?? 0;
    const coachChanceFactor = (ownCoachMult - 0.85) * 6.5;
    const harmonyShotBoost = (avgHarmony - 65) * 0.05 + (avgMorale - 68) * 0.03;
    const manAdvantageMod = oppRedCards * 2.1 - ownRedCards * 2.4;

    const expectedShots =
      8.8 +
      possChanceFactor +
      zoneChanceFactor +
      tempoFactor +
      styleDirectness +
      coachChanceFactor +
      avgAttForm * 0.28 +
      harmonyShotBoost +
      manAdvantageMod;

    const shots = samplePoissonOrganic(expectedShots, 2, 24);

    // Akurasi tembakan realistis (31% - 46% mengarah ke gawang -> ~3 - 6 Shots on Target)
    const strikerAccuracyProb = clamp(
      0.32 +
        (avgAttOvr - avgOppDefOvr) * 0.0055 +
        (avgAttStamina - 75) * 0.0015 +
        (avgHarmony - 65) * 0.002 +
        (avgMorale - 68) * 0.0014 +
        avgAttForm * 0.012,
      0.16,
      0.55
    );

    let shotsOnTarget = 0;
    for (let s = 0; s < shots; s++) {
      if (Math.random() < strikerAccuracyProb) {
        shotsOnTarget++;
      }
    }
    shotsOnTarget = clamp(shotsOnTarget, 0, shots);

    const stylePassMod =
      club.strategy.id === 'tiki_taka'
        ? 4.4
        : club.strategy.id === 'total_football'
        ? 2.8
        : club.strategy.id === 'long_ball'
        ? -5.4
        : club.strategy.id === 'counter_attack'
        ? -2.8
        : 0;

    const passAccuracy = Math.round(
      clamp(
        75 +
          (possession - 50) * 0.32 +
          (avgMidOvr - 75) * 0.28 +
          (avgHarmony - 65) * 0.16 +
          (ownCoachMult - 0.85) * 14 +
          stylePassMod +
          sampleGaussian(1.1),
        64,
        96
      )
    );

    const lostDuelsCount = outfieldXI.filter((s) => s.h2hDelta < -2.0).length;
    const avgTeamStamina = average(outfieldXI.map((s) => s.player.stamina));
    const fatigueFoulMod = Math.max(0, 78 - avgTeamStamina) * 0.11;
    const clubAggroFoulMod = (ownAggression.overallAggression - 55) * 0.19;

    const minFoulsFromCards = ownYellowCards * 2 + ownRedCards * 2 + 2;
    const expectedFouls =
      8.2 + clubAggroFoulMod + lostDuelsCount * 0.55 + fatigueFoulMod;
    const fouls = samplePoissonOrganic(expectedFouls, minFoulsFromCards, 26);

    const oppTrapBias = STRATEGY_OFFSIDE_TRAP_BIAS[oppClub.strategy.id] ?? 0;
    const oppDisciplineFactor =
      (avgOppDefOvr - 74) * 0.12 + (oppCoachMult - 0.85) * 5.0;
    const ownVerticality =
      club.strategy.id === 'counter_attack' || club.strategy.id === 'long_ball'
        ? 1.1
        : 0.3;

    const expectedOffsides =
      1.6 + oppTrapBias + oppDisciplineFactor + ownVerticality;
    const offsides = samplePoissonOrganic(expectedOffsides, 0, 10);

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
      avgHarmony,
      avgMorale,
      gkEffectiveOvr,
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
      homeAggression,
      homeYellowCards,
      homeRedCards,
      awayRedCards,
      homeCoachMultiplier,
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
      awayAggression,
      awayYellowCards,
      awayRedCards,
      homeRedCards,
      awayCoachMultiplier,
      homeCoachMultiplier
    ),
  };
}

function buildChronologicalMatchHighlights(params: {
  home: ClubSetup;
  away: ClubSetup;
  goals: GoalEvent[];
  substitutions: MatchSubstitutionEvent[];
  events: DisciplineInjuryEvent[];
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics };
}): ChronologicalHighlightEvent[] {
  const { home, away, goals, substitutions, events, matchStats } = params;
  const timeline: ChronologicalHighlightEvent[] = [];

  for (const g of goals) {
    const teamShort = g.teamId === home.id ? home.shortName : away.shortName;
    timeline.push({
      minute: g.minute,
      category: 'GOAL',
      teamId: g.teamId,
      icon: '⚽',
      title: `${g.minute}' GOL (${teamShort}) — ${g.scorerName} [${g.goalTypeLabel}]`,
      narrative: g.narrative,
    });
  }

  for (const sub of substitutions) {
    const teamShort = sub.teamId === home.id ? home.shortName : away.shortName;
    const reasonLabel =
      sub.reason === 'INJURY'
        ? 'cedera'
        : sub.reason === 'FATIGUE'
        ? 'kelelahan'
        : 'penyegaran taktik';
    timeline.push({
      minute: sub.minute,
      category: 'SUB',
      teamId: sub.teamId,
      icon: '🔄',
      title: `${sub.minute}' Pergantian (${teamShort})`,
      narrative: `Menit ${sub.minute}': ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (${reasonLabel}).`,
    });
  }

  for (const ev of events) {
    const teamShort = ev.teamId === home.id ? home.shortName : away.shortName;
    const oppShort = ev.teamId === home.id ? away.shortName : home.shortName;
    if (ev.type === 'RED_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟥',
        title: `${ev.minute}' Kartu Merah (${teamShort})`,
        narrative: `Menit ${ev.minute}': Wasit mengacungkan kartu merah langsung kepada ${ev.playerName} (${teamShort})!`,
      });
    } else if (ev.type === 'YELLOW_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟨',
        title: `${ev.minute}' Kartu Kuning (${teamShort})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamShort}) diganjar kartu kuning akibat pelanggaran keras.`,
      });
    } else if (ev.type === 'INJURY') {
      const causeText =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai menerima tekel keras pemain ${oppShort}`
          : `akibat ketegangan otot di tengah intensitas laga`;
      timeline.push({
        minute: ev.minute,
        category: 'INJURY',
        teamId: ev.teamId,
        icon: '🚑',
        title: `${ev.minute}' Cedera (${teamShort})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamShort}) mengalami cedera ${causeText} dan diperkirakan menepi ${ev.injuryWeeks ?? 1} pekan.`,
      });
    }
  }

  if (matchStats.home.saves >= 4) {
    const saveMin = Math.floor(Math.random() * 22) + 64;
    timeline.push({
      minute: saveMin,
      category: 'SAVE',
      teamId: home.id,
      icon: '🧤',
      title: `${saveMin}' Penyelamatan Krusial (${home.shortName})`,
      narrative: `Menit ${saveMin}': Kiper ${home.name} melakukan refleks gemilang menggagalkan peluang emas lawan (total ${matchStats.home.saves} penyelamatan).`,
    });
  }

  if (matchStats.away.saves >= 4) {
    const saveMin = Math.floor(Math.random() * 22) + 66;
    timeline.push({
      minute: saveMin,
      category: 'SAVE',
      teamId: away.id,
      icon: '🧤',
      title: `${saveMin}' Penyelamatan Krusial (${away.shortName})`,
      narrative: `Menit ${saveMin}': Kiper ${away.name} tampil heroik menahan gempuran tuan rumah (total ${matchStats.away.saves} penyelamatan).`,
    });
  }

  const priorityOrder: Record<ChronologicalHighlightEvent['category'], number> = {
    GOAL: 1,
    CARD: 2,
    INJURY: 3,
    SUB: 4,
    SAVE: 5,
  };

  timeline.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    return priorityOrder[a.category] - priorityOrder[b.category];
  });

  return timeline;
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

  const summary = `${home.shortName} mencatatkan ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran), sementara ${away.shortName} membalas lewat ${matchStats.away.shots} tembakan (${matchStats.away.shotsOnTarget} tepat sasaran) di laga yang dikuasai ${dominantTeamName} pada ${zoneDesc}. ⭐ Man of the Match: ${motmName} (${motmRating.toFixed(1)}).`;

  let tacticalNote = '';
  if (interferenceCosine > 0.25) {
    tacticalNote = `Pendekatan ${home.strategy.name} milik ${home.name} (penguasaan taktik ${Math.round(matchStats.home.coachTacticMastery)}%) terbukti jitu meredam pola ${away.strategy.name} yang diterapkan ${away.name}.`;
  } else if (interferenceCosine < -0.25) {
    tacticalNote = `Skema ${away.strategy.name} dari ${away.name} (penguasaan taktik ${Math.round(matchStats.away.coachTacticMastery)}%) berhasil mengunci pergerakan dan mematahkan alur serangan ${home.strategy.name} tuan rumah.`;
  } else {
    tacticalNote = `Adu taktik antara ${home.strategy.name} dan ${away.strategy.name} berjalan seimbang sehingga efektivitas penyelesaian akhir serta ketangguhan kiper menjadi pembeda.`;
  }

  const chronologicalHighlights = buildChronologicalMatchHighlights({
    home,
    away,
    goals,
    substitutions,
    events,
    matchStats,
  });

  const highlights = chronologicalHighlights.map(
    (item) => `${item.icon} ${item.narrative}`
  );

  return {
    headline,
    summary,
    tacticalNote,
    highlights,
    chronologicalHighlights,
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

// ============================================================================
// SIMULASI PERTANDINGAN UTAMA (SKOR REALISTIS EROPA & 100% BEBAS BIAS)
// ============================================================================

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
    home.coach,
    home.strategy,
    home.consecutiveStrategyWeeks ?? 2,
    home.captainId,
    home.viceCaptainId
  );
  const awayEvaluatedXI = evaluateStartingXI(
    away.startingXI,
    away.formation,
    away.coach,
    away.strategy,
    away.consecutiveStrategyWeeks ?? 2,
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

  const homeAggression = computeClubAggressionProfile(
    home.coach,
    home.strategy,
    homeEvaluatedXI
  );
  const awayAggression = computeClubAggressionProfile(
    away.coach,
    away.strategy,
    awayEvaluatedXI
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
    1.015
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

  const preMatchQuantum = computePreMatchQuantumProbabilities(
    h2h.homeWeightedRating,
    h2h.awayWeightedRating,
    effectivePhaseRad,
    decoherenceFactor
  );

  const homeEvents = evaluateQuantumDisciplineAndInjuries(
    homeEvaluatedXI,
    home.id,
    home.strategy,
    homeLeadership,
    homeAggression,
    away.id,
    awayAggression
  );
  const awayEvents = evaluateQuantumDisciplineAndInjuries(
    awayEvaluatedXI,
    away.id,
    away.strategy,
    awayLeadership,
    awayAggression,
    home.id,
    homeAggression
  );
  const events: DisciplineInjuryEvent[] = [...homeEvents, ...awayEvents].sort(
    (a, b) => a.minute - b.minute
  );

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

  const causalFlow = computeCausalMatchFlow({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier: homeTacticEval.coachMultiplier,
    awayCoachMultiplier: awayTacticEval.coachMultiplier,
    homeAggression,
    awayAggression,
    interferenceCosine: preMatchQuantum.interferenceCosine,
    h2h,
    events,
  });

  const homeOutfieldAttAvg = average(
    homeEvaluatedXI
      .filter(
        (s) =>
          s.assignedPos !== 'GK' &&
          (s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      )
      .map((s) => s.effectiveOvr)
  );
  const awayOutfieldAttAvg = average(
    awayEvaluatedXI
      .filter(
        (s) =>
          s.assignedPos !== 'GK' &&
          (s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      )
      .map((s) => s.effectiveOvr)
  );

  const homeAvgStam = average(
    homeEvaluatedXI.filter((s) => s.assignedPos !== 'GK').map((s) => s.player.stamina)
  );
  const awayAvgStam = average(
    awayEvaluatedXI.filter((s) => s.assignedPos !== 'GK').map((s) => s.player.stamina)
  );

  let homeTunnelGoals = 0;
  let awayTunnelGoals = 0;
  if (
    causalFlow.home.shotsOnTarget > 0 &&
    checkQuantumTunnelingGoal(
      homeOutfieldAttAvg,
      causalFlow.away.gkEffectiveOvr,
      homeAvgStam,
      home.strategy.quantumParams.tunnelKappa
    )
  ) {
    homeTunnelGoals = 1;
  }
  if (
    causalFlow.away.shotsOnTarget > 0 &&
    checkQuantumTunnelingGoal(
      awayOutfieldAttAvg,
      causalFlow.home.gkEffectiveOvr,
      awayAvgStam,
      away.strategy.quantumParams.tunnelKappa
    )
  ) {
    awayTunnelGoals = 1;
  }

  const homeStratGoalProf = STRATEGY_GOAL_PROFILE[home.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };
  const awayStratGoalProf = STRATEGY_GOAL_PROFILE[away.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };

  // Tingkat penyelamatan kiper realistis (~73% - 78% tembakan tepat sasaran berhasil ditepis)
  const pHomeShotBeatsGk = clamp(
    0.215 *
      homeStratGoalProf.attackFactor *
      awayStratGoalProf.defenseLeakFactor +
      h2h.homeAttackVsAwayDefDelta * 0.0055 +
      (causalFlow.home.avgHarmony - 65) * 0.0014 +
      (causalFlow.home.avgMorale - 68) * 0.001 +
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.away.gkEffectiveOvr - 76) * 0.0075,
    0.09,
    0.43
  );

  const pAwayShotBeatsGk = clamp(
    0.215 *
      awayStratGoalProf.attackFactor *
      homeStratGoalProf.defenseLeakFactor +
      h2h.awayAttackVsHomeDefDelta * 0.0055 +
      (causalFlow.away.avgHarmony - 65) * 0.0014 +
      (causalFlow.away.avgMorale - 68) * 0.001 -
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.home.gkEffectiveOvr - 76) * 0.0075,
    0.09,
    0.43
  );

  let homeRegularGoals = 0;
  for (let i = 0; i < causalFlow.home.shotsOnTarget; i++) {
    if (Math.random() < pHomeShotBeatsGk) homeRegularGoals++;
  }
  homeRegularGoals = clamp(
    Math.max(homeTunnelGoals, homeRegularGoals),
    0,
    causalFlow.home.shotsOnTarget
  );

  let awayRegularGoals = 0;
  for (let i = 0; i < causalFlow.away.shotsOnTarget; i++) {
    if (Math.random() < pAwayShotBeatsGk) awayRegularGoals++;
  }
  awayRegularGoals = clamp(
    Math.max(awayTunnelGoals, awayRegularGoals),
    0,
    causalFlow.away.shotsOnTarget
  );

  const homeOgProb = clamp(
    0.014 * (1 - awayLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankHomeNet + h2h.rightFlankHomeNet) * 0.0008,
    0.008,
    0.028
  );
  const awayOgProb = clamp(
    0.014 * (1 - homeLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankAwayNet + h2h.rightFlankAwayNet) * 0.0008,
    0.008,
    0.028
  );

  const homeOwnGoalsFor =
    causalFlow.home.shots >= 5 && Math.random() < homeOgProb ? 1 : 0;
  const awayOwnGoalsFor =
    causalFlow.away.shots >= 5 && Math.random() < awayOgProb ? 1 : 0;

  const homeGoals = homeRegularGoals + homeOwnGoalsFor;
  const awayGoals = awayRegularGoals + awayOwnGoalsFor;

  const awayGkSaves = Math.max(0, causalFlow.home.shotsOnTarget - homeRegularGoals);
  const homeGkSaves = Math.max(0, causalFlow.away.shotsOnTarget - awayRegularGoals);

  const outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN' =
    homeGoals > awayGoals
      ? 'HOME_WIN'
      : awayGoals > homeGoals
      ? 'AWAY_WIN'
      : 'DRAW';

  const allGoalMinutes = sampleHawkesGoalMinutes(
    homeGoals + awayGoals,
    homeLeadership,
    awayLeadership
  );

  const rawGoalDescriptors: Array<{
    minute: number;
    isHome: boolean;
    isTunnel: boolean;
    isOwnGoal: boolean;
  }> = [];

  for (let g = 0; g < homeRegularGoals; g++) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: true,
      isTunnel: g < homeTunnelGoals,
      isOwnGoal: false,
    });
  }
  if (homeOwnGoalsFor > 0) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: true,
      isTunnel: false,
      isOwnGoal: true,
    });
  }

  for (let g = 0; g < awayRegularGoals; g++) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: false,
      isTunnel: g < awayTunnelGoals,
      isOwnGoal: false,
    });
  }
  if (awayOwnGoalsFor > 0) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: false,
      isTunnel: false,
      isOwnGoal: true,
    });
  }

  rawGoalDescriptors.sort((a, b) => a.minute - b.minute);

  const homePenProb = clamp(
    0.045 +
      Math.max(0, h2h.homeAttackVsAwayDefDelta) * 0.004 +
      (((awayAggression.overallAggression - 55) / 45) * 0.055) /
        awayAggression.tacticalDiscipline,
    0.025,
    0.14
  );
  const awayPenProb = clamp(
    0.045 +
      Math.max(0, h2h.awayAttackVsHomeDefDelta) * 0.004 +
      (((homeAggression.overallAggression - 55) / 45) * 0.055) /
        homeAggression.tacticalDiscipline,
    0.025,
    0.14
  );

  const goals: GoalEvent[] = [];
  let runningHomeGoals = 0;
  let runningAwayGoals = 0;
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
    const defendingAggression = desc.isHome ? awayAggression : homeAggression;

    const activeScoringXI = getActiveSlotsAtMinute(
      desc.isHome ? homeSubFlow.allParticipants : awaySubFlow.allParticipants,
      desc.minute
    );
    const activeDefendingXI = getActiveSlotsAtMinute(
      desc.isHome ? awaySubFlow.allParticipants : homeSubFlow.allParticipants,
      desc.minute
    );

    let isPenalty = false;
    const isOwnGoal = desc.isOwnGoal;

    if (!desc.isTunnel && !isOwnGoal) {
      const penProb = desc.isHome ? homePenProb : awayPenProb;
      if (
        Math.random() < penProb &&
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
      concedingDefenderSlot = selectPenaltyConcedingDefender(
        activeDefendingXI,
        defendingAggression
      );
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

  const computeTeamBigChancesAndCorners = (
    club: ClubSetup,
    flow: CausalTeamFlow,
    nonOwnGoals: number,
    penaltiesScored: number,
    tunnelGoals: number,
    oppGkSaves: number
  ) => {
    const expectedBigChances =
      flow.shotsOnTarget * 0.4 +
      Math.max(0, flow.boxAttackNet) * 0.07 +
      penaltiesScored * 0.85 +
      tunnelGoals * 0.7;

    const bigChances = clamp(
      Math.max(nonOwnGoals, samplePoissonOrganic(expectedBigChances, 0, flow.shots)),
      nonOwnGoals,
      flow.shots
    );

    const blockedOrWide = Math.max(0, flow.shots - flow.shotsOnTarget);
    const wingPressFactor =
      (club.formation.hasWingPresence ? 1.1 : 0) +
      club.strategy.wingZoneBonus * 14 +
      Math.max(0, flow.flankNetSum) * 0.12;

    const expectedCorners =
      blockedOrWide * 0.36 +
      oppGkSaves * 0.24 +
      wingPressFactor +
      (flow.possession - 50) * 0.05;

    const corners = samplePoissonOrganic(expectedCorners, 0, 16);
    return { bigChances, corners };
  };

  const hMisc = computeTeamBigChancesAndCorners(
    home,
    causalFlow.home,
    homeRegularGoals,
    homePenalties,
    homeTunnelGoals,
    awayGkSaves
  );
  const aMisc = computeTeamBigChancesAndCorners(
    away,
    causalFlow.away,
    awayRegularGoals,
    awayPenalties,
    awayTunnelGoals,
    homeGkSaves
  );

  const matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics } = {
    home: {
      possession: causalFlow.home.possession,
      shots: causalFlow.home.shots,
      shotsOnTarget: causalFlow.home.shotsOnTarget,
      bigChances: hMisc.bigChances,
      saves: homeGkSaves,
      corners: hMisc.corners,
      fouls: causalFlow.home.fouls,
      offsides: causalFlow.home.offsides,
      yellowCards: causalFlow.home.yellowCards,
      redCards: causalFlow.home.redCards,
      passAccuracy: causalFlow.home.passAccuracy,
      teamHarmony: Math.round(causalFlow.home.avgHarmony),
      teamMorale: Math.round(causalFlow.home.avgMorale),
      teamAggression: homeAggression.overallAggression,
      coachFormationMastery: Math.round(homeTacticEval.formationMastery),
      coachTacticMastery: Math.round(homeTacticEval.tacticMastery),
    },
    away: {
      possession: causalFlow.away.possession,
      shots: causalFlow.away.shots,
      shotsOnTarget: causalFlow.away.shotsOnTarget,
      bigChances: aMisc.bigChances,
      saves: awayGkSaves,
      corners: aMisc.corners,
      fouls: causalFlow.away.fouls,
      offsides: causalFlow.away.offsides,
      yellowCards: causalFlow.away.yellowCards,
      redCards: causalFlow.away.redCards,
      passAccuracy: causalFlow.away.passAccuracy,
      teamHarmony: Math.round(causalFlow.away.avgHarmony),
      teamMorale: Math.round(causalFlow.away.avgMorale),
      teamAggression: awayAggression.overallAggression,
      coachFormationMastery: Math.round(awayTacticEval.formationMastery),
      coachTacticMastery: Math.round(awayTacticEval.tacticMastery),
    },
  };

  const homePlayerStats = buildTeamPlayerStatLines({
    participants: homeSubFlow.allParticipants,
    substitutions: homeSubFlow.substitutions,
    goals,
    events,
    teamId: home.id,
    teamStats: matchStats.home,
    teamGoalsFor: homeGoals,
    teamGoalsAgainst: awayGoals,
    teamWon: outcome === 'HOME_WIN',
    teamDrew: outcome === 'DRAW',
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
    teamWon: outcome === 'AWAY_WIN',
    teamDrew: outcome === 'DRAW',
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
  const playerNextMorale: Record<string, number> = {};
  const playerOvrDelta: Record<string, number> = {};
  const playerMinutesPlayed: Record<string, number> = {};

  const homeAvgOvr = average(homeEvaluatedXI.map((s) => s.player.baseOvr));
  const awayAvgOvr = average(awayEvaluatedXI.map((s) => s.player.baseOvr));

  const applyParticipantEvolution = (
    participants: EvaluatedPlayerSlot[],
    statLines: PlayerMatchStatLine[],
    teamCleanSheet: boolean,
    teamWon: boolean,
    teamDrew: boolean,
    teamOvrDiff: number,
    leadershipComposure: number
  ) => {
    for (const slot of participants) {
      const pid = slot.player.id;
      if (slot.player.originClubId === 'academy') continue;

      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      const line = statLines.find((l) => l.playerId === pid);
      const penaltiesConceded = goals.filter(
        (g) => g.isPenalty && g.concededPenaltyById === pid
      ).length;
      const isMotm = pid === bestMotmSlot.player.id;

      const ovrDelta = computeAntiInflationOvrDelta({
        slot,
        minutesPlayed: mins,
        goals: line?.goals ?? 0,
        assists: line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: line?.yellowCard ?? false,
        redCard: line?.redCard ?? false,
        isMotm,
        teamCleanSheet,
      });

      const nextMorale = computeNextPlayerMorale({
        player: slot.player,
        minutesPlayed: mins,
        isStarter: !slot.isSubstitute,
        matchRating: slot.matchRating,
        goals: line?.goals ?? 0,
        assists: line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: line?.yellowCard ?? false,
        redCard: line?.redCard ?? false,
        isMotm,
        teamWon,
        teamDrew,
        teamOvrDiff,
        harmonyScore: slot.harmonyScore,
        leadershipComposure,
      });

      if (line) {
        line.ovrDelta = ovrDelta;
        line.moraleAfter = nextMorale;
      }

      playerNextForm[pid] = computeOrnsteinUhlenbeckNextForm(
        slot,
        slot.matchRating,
        mins
      );
      playerNextMorale[pid] = nextMorale;
      playerOvrDelta[pid] = ovrDelta;
      playerMinutesPlayed[pid] = mins;
    }
  };

  applyParticipantEvolution(
    homeSubFlow.allParticipants,
    homePlayerStats,
    awayGoals === 0,
    outcome === 'HOME_WIN',
    outcome === 'DRAW',
    homeAvgOvr - awayAvgOvr,
    homeLeadership.composureBonus
  );
  applyParticipantEvolution(
    awaySubFlow.allParticipants,
    awayPlayerStats,
    homeGoals === 0,
    outcome === 'AWAY_WIN',
    outcome === 'DRAW',
    awayAvgOvr - homeAvgOvr,
    awayLeadership.composureBonus
  );

  const updateUnusedBenchMorale = (
    club: ClubSetup,
    teamWon: boolean,
    teamDrew: boolean,
    teamOvrDiff: number,
    leadershipComposure: number
  ) => {
    for (const p of club.bench ?? []) {
      if (playerMinutesPlayed[p.id] !== undefined || p.originClubId === 'academy') continue;
      playerNextMorale[p.id] = computeNextPlayerMorale({
        player: p,
        minutesPlayed: 0,
        isStarter: false,
        matchRating: 6.0,
        goals: 0,
        assists: 0,
        ownGoals: 0,
        penaltiesConceded: 0,
        yellowCard: false,
        redCard: false,
        isMotm: false,
        teamWon,
        teamDrew,
        teamOvrDiff,
        harmonyScore: 65,
        leadershipComposure,
      });
    }
  };

  updateUnusedBenchMorale(
    home,
    outcome === 'HOME_WIN',
    outcome === 'DRAW',
    homeAvgOvr - awayAvgOvr,
    homeLeadership.composureBonus
  );
  updateUnusedBenchMorale(
    away,
    outcome === 'AWAY_WIN',
    outcome === 'DRAW',
    awayAvgOvr - homeAvgOvr,
    awayLeadership.composureBonus
  );

  const narrative = generateVariedMatchNarrative(
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    preMatchQuantum.interferenceCosine,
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
    outcome,
    bornProbabilities: preMatchQuantum.probabilities,
    interferenceCosine: preMatchQuantum.interferenceCosine,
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
    playerNextMorale,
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
