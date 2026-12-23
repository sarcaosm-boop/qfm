// ============================================================================
// REFEREE SCRUTINY ENGINE (MULTI-TRIGGER OFFICIATING SPOTLIGHT)
// Mendeteksi berbagai pemicu yang membuat kinerja wasit menjadi sorotan media,
// suporter, konferensi pers, dan panasnya rivalitas pasca-pertandingan.
// ============================================================================

import { getSeededUnitFloat } from './careerSeedAndMatchLockEngine';

export type RefereeStyle = 'LONGGAR' | 'SEIMBANG' | 'TEGAS';

export type RefereeScrutinyLevel = 'NORMAL' | 'SOROTAN' | 'KONTROVERSI_BESAR';

export type RefereeScrutinyTriggerCode =
  | 'VAR_DISALLOWED_GOAL'
  | 'PENALTY_CONTROVERSY'
  | 'CARD_IMBALANCE'
  | 'CONTROVERSIAL_RED_CARD'
  | 'COACH_PROTEST_CLASH'
  | 'STOPPAGE_TIME_DRAMA'
  | 'RIVALRY_LOSS_OF_CONTROL'
  | 'UNPUNISHED_HARD_TACKLE';

export interface MatchRefereeProfile {
  id: string;
  name: string;
  style: RefereeStyle;
  styleLabel: string;
  reputationNote: string;
}

export interface RefereeScrutinyTriggerItem {
  code: RefereeScrutinyTriggerCode;
  label: string;
  severity: 'SEDANG' | 'TINGGI';
  minute?: number;
  description: string;
}

export interface MatchRefereeScrutinyReport {
  referee: MatchRefereeProfile;
  level: RefereeScrutinyLevel;
  levelLabel: string;
  scrutinyScore: number;
  triggers: RefereeScrutinyTriggerItem[];
  headline: string;
  summary: string;
  mediaAngle: string;
  pressTopicTag: 'VAR_CONTROVERSY' | 'REFEREE_BIAS' | 'DISCIPLINE_CHAOS' | 'NORMAL';
  rivalryHeatBonus: number;
  supporterMoodDelta: number;
  squadMoraleDelta: number;
}

const REFEREE_POOL: MatchRefereeProfile[] = [
  {
    id: 'REF_01',
    name: 'Hendra Wijaya',
    style: 'TEGAS',
    styleLabel: 'Tegas & Cepat Kartu',
    reputationNote: 'Dikenal tidak ragu mengeluarkan kartu saat tempo memanas.',
  },
  {
    id: 'REF_02',
    name: 'Marco Santoso',
    style: 'SEIMBANG',
    styleLabel: 'Seimbang & Komunikatif',
    reputationNote: 'Mengutamakan aliran permainan namun tetap mengandalkan tinjauan VAR.',
  },
  {
    id: 'REF_03',
    name: 'Dimas Pratama',
    style: 'LONGGAR',
    styleLabel: 'Longgar & Fisikal',
    reputationNote: 'Kerap membiarkan duel badan keras tetap berjalan tanpa peluit.',
  },
  {
    id: 'REF_04',
    name: 'Raka Mahendra',
    style: 'TEGAS',
    styleLabel: 'Disiplin Tinggi',
    reputationNote: 'Sangat ketat terhadap protes pelatih maupun pemain di lapangan.',
  },
  {
    id: 'REF_05',
    name: 'Tomasz Kowalski',
    style: 'SEIMBANG',
    styleLabel: 'Berpengalaman',
    reputationNote: 'Langganan memimpin laga besar dengan pengawasan ketat ofisial VAR.',
  },
  {
    id: 'REF_06',
    name: 'Fajar Nugroho',
    style: 'LONGGAR',
    styleLabel: 'Mengalir Cepat',
    reputationNote: 'Jarang menghentikan laga untuk pelanggaran ringan di lini tengah.',
  },
  {
    id: 'REF_07',
    name: 'Lukas Vermeer',
    style: 'SEIMBANG',
    styleLabel: 'Metodis & VAR-Aktif',
    reputationNote: 'Cenderung menunggu konfirmasi ruang VAR untuk insiden krusial di kotak penalti.',
  },
  {
    id: 'REF_08',
    name: 'Bagus Hidayat',
    style: 'TEGAS',
    styleLabel: 'Tanpa Kompromi',
    reputationNote: 'Cepat menghukum tekel terlambat serta keributan antarpemain.',
  },
];

export function assignMatchReferee(seedKey: string): MatchRefereeProfile {
  const hash = Math.abs(
    Array.from(seedKey).reduce((acc, ch) => (acc * 33 + ch.charCodeAt(0)) | 0, 5381)
  );
  const idx = Math.floor(getSeededUnitFloat(hash + 7, seedKey) * REFEREE_POOL.length);
  return REFEREE_POOL[idx % REFEREE_POOL.length];
}

export interface EvaluateRefereeScrutinyInput {
  homeClubName: string;
  awayClubName: string;
  homeGoals: number;
  awayGoals: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  isRivalry: boolean;
  hasPitchBrawl: boolean;
  hadVarControversyInMatch: boolean;
  coachBookedOrSentOff: boolean;
  hadRefereeCoachConflict: boolean;
  injuryCountInMatch: number;
  goalMinutes: number[];
  eventTexts?: string[];
  matchSeedKey?: string;
}

export function evaluateMatchRefereeScrutiny(
  input: EvaluateRefereeScrutinyInput
): MatchRefereeScrutinyReport {
  const {
    homeClubName,
    awayClubName,
    homeGoals,
    awayGoals,
    homeFouls,
    awayFouls,
    homeYellowCards,
    awayYellowCards,
    homeRedCards,
    awayRedCards,
    isRivalry,
    hasPitchBrawl,
    hadVarControversyInMatch,
    coachBookedOrSentOff,
    hadRefereeCoachConflict,
    injuryCountInMatch,
    goalMinutes,
    eventTexts = [],
    matchSeedKey,
  } = input;

  const refSeed =
    matchSeedKey ?? `${homeClubName}_${awayClubName}_${homeGoals}_${awayGoals}_${homeYellowCards}_${awayYellowCards}`;
  const referee = assignMatchReferee(refSeed);

  const combinedText = eventTexts.join(' ').toLowerCase();
  const triggers: RefereeScrutinyTriggerItem[] = [];
  let scrutinyScore = 0;

  const pushTrigger = (item: RefereeScrutinyTriggerItem, points: number) => {
    if (triggers.some((t) => t.code === item.code)) return;
    triggers.push(item);
    scrutinyScore += points;
  };

  // 1. Gol Dianulir / Kontroversi VAR
  const varMentioned =
    hadVarControversyInMatch ||
    combinedText.includes('dianulir') ||
    combinedText.includes('var ') ||
    combinedText.includes('offside tipis') ||
    combinedText.includes('tinjauan var');
  if (varMentioned) {
    pushTrigger(
      {
        code: 'VAR_DISALLOWED_GOAL',
        label: 'Keputusan VAR Disorot',
        severity: 'TINGGI',
        description: `Tinjauan VAR pada momen krusial memicu perdebatan tajam di antara kubu ${homeClubName} dan ${awayClubName}.`,
      },
      34
    );
  }

  // 2. Kontroversi Penalti
  const penaltyMentioned =
    combinedText.includes('penalti') || combinedText.includes('titik putih') || combinedText.includes('handball');
  const goalDiff = Math.abs(homeGoals - awayGoals);
  if (penaltyMentioned && (goalDiff <= 1 || hadVarControversyInMatch || isRivalry)) {
    pushTrigger(
      {
        code: 'PENALTY_CONTROVERSY',
        label: 'Keputusan Kotak Penalti',
        severity: goalDiff <= 1 ? 'TINGGI' : 'SEDANG',
        description:
          'Insiden di dalam kotak penalti memicu silang pendapat mengenai konsistensi peluit sang pengadil.',
      },
      26
    );
  }

  // 3. Ketimpangan Kartu Antartim
  const homeCardWeight = homeYellowCards + homeRedCards * 2;
  const awayCardWeight = awayYellowCards + awayRedCards * 2;
  const cardGap = Math.abs(homeCardWeight - awayCardWeight);
  const moreCardedClub = homeCardWeight > awayCardWeight ? homeClubName : awayClubName;
  if (cardGap >= 3 && Math.max(homeCardWeight, awayCardWeight) >= 4) {
    pushTrigger(
      {
        code: 'CARD_IMBALANCE',
        label: 'Ketimpangan Sanksi Kartu',
        severity: cardGap >= 4 ? 'TINGGI' : 'SEDANG',
        description: `Statistik disiplin berat sebelah dengan ${moreCardedClub} jauh lebih sering menerima kartu dibanding lawannya.`,
      },
      25
    );
  }

  // 4. Kartu Merah Mengubah Laga
  const totalReds = homeRedCards + awayRedCards;
  if (totalReds >= 1) {
    const redClub = homeRedCards > awayRedCards ? homeClubName : awayClubName;
    pushTrigger(
      {
        code: 'CONTROVERSIAL_RED_CARD',
        label: 'Kartu Merah Penentu',
        severity: goalDiff <= 1 || totalReds >= 2 ? 'TINGGI' : 'SEDANG',
        description: `Pengusiran pemain ${redClub} menjadi titik balik panas yang menyisakan perdebatan panjang soal tingkat pelanggaran.`,
      },
      totalReds >= 2 ? 32 : 24
    );
  }

  // 5. Benturan Protes Pelatih vs Wasit
  if (coachBookedOrSentOff || hadRefereeCoachConflict) {
    pushTrigger(
      {
        code: 'COACH_PROTEST_CLASH',
        label: 'Protes Keras Pelatih',
        severity: coachBookedOrSentOff ? 'TINGGI' : 'SEDANG',
        description:
          'Ketegangan antara area teknik dan perangkat pertandingan membuat kepemimpinan wasit ikut jadi sorotan kamera.',
      },
      coachBookedOrSentOff ? 28 : 18
    );
  }

  // 6. Drama Masa Injury Time (90'+)
  const lateGoalMinute = goalMinutes.find((m) => m >= 90);
  if (lateGoalMinute !== undefined && goalDiff <= 1) {
    pushTrigger(
      {
        code: 'STOPPAGE_TIME_DRAMA',
        label: 'Drama Tambahan Waktu',
        severity: 'SEDANG',
        minute: lateGoalMinute,
        description: `Gol krusial di menit ${lateGoalMinute}' membuat kubu yang kehilangan poin mempertanyakan lamanya tambahan waktu.`,
      },
      19
    );
  }

  // 7. Kehilangan Kendali pada Laga Rivalitas / Keributan
  const totalCards = homeYellowCards + awayYellowCards + totalReds * 2;
  const totalFouls = homeFouls + awayFouls;
  if (hasPitchBrawl || (isRivalry && (totalCards >= 6 || totalFouls >= 28))) {
    pushTrigger(
      {
        code: 'RIVALRY_LOSS_OF_CONTROL',
        label: 'Tensi Laga Lepas Kendali',
        severity: 'TINGGI',
        description:
          'Tingginya jumlah pelanggaran dan gesekan fisik dinilai membuktikan wasit kesulitan menjaga ketenangan sejak babak pertama.',
      },
      hasPitchBrawl ? 34 : 24
    );
  }

  // 8. Tekel Keras Berujung Cedera Minim Sanksi
  if (injuryCountInMatch >= 1 && (totalCards <= 2 || referee.style === 'LONGGAR')) {
    pushTrigger(
      {
        code: 'UNPUNISHED_HARD_TACKLE',
        label: 'Perlindungan Pemain Disorot',
        severity: 'SEDANG',
        description:
          'Terjadinya cedera pemain tanpa sanksi tegas yang sepadan memicu kritik atas perlindungan fisik di lapangan.',
      },
      22
    );
  }

  let level: RefereeScrutinyLevel = 'NORMAL';
  let levelLabel = 'Wajar & Terkendali';
  let rivalryHeatBonus = 0;
  let supporterMoodDelta = 0;
  let squadMoraleDelta = 0;
  let pressTopicTag: MatchRefereeScrutinyReport['pressTopicTag'] = 'NORMAL';

  if (scrutinyScore >= 52 || triggers.length >= 3) {
    level = 'KONTROVERSI_BESAR';
    levelLabel = 'Kontroversi Besar';
    rivalryHeatBonus = 14;
    supporterMoodDelta = -3;
    squadMoraleDelta = -1;
    pressTopicTag = varMentioned
      ? 'VAR_CONTROVERSY'
      : totalReds >= 1 || hasPitchBrawl
        ? 'DISCIPLINE_CHAOS'
        : 'REFEREE_BIAS';
  } else if (scrutinyScore >= 22 || triggers.length >= 1) {
    level = 'SOROTAN';
    levelLabel = 'Dalam Sorotan';
    rivalryHeatBonus = 6;
    supporterMoodDelta = -1;
    pressTopicTag = varMentioned ? 'VAR_CONTROVERSY' : 'REFEREE_BIAS';
  }

  const primaryTrigger = triggers[0];
  const headline =
    level === 'KONTROVERSI_BESAR'
      ? `Kepemimpinan Wasit ${referee.name} Picu Kontroversi Panas`
      : level === 'SOROTAN'
        ? `Kinerja Wasit ${referee.name} Jadi Perbincangan Usai Laga`
        : `Wasit ${referee.name} Pimpin Laga Tanpa Insiden Besar`;

  const summary =
    level === 'NORMAL'
      ? `${referee.name} memimpin duel ${homeClubName} melawan ${awayClubName} dengan cukup rapi dan minim perdebatan.`
      : `${primaryTrigger.description} Total terdapat ${triggers.length} momen utama yang menempatkan wasit ${referee.name} dalam sorotan.`;

  const mediaAngle =
    level === 'KONTROVERSI_BESAR'
      ? 'Media nasional menuntut evaluasi menyeluruh atas kepemimpinan laga serta komunikasi ruang VAR.'
      : level === 'SOROTAN'
        ? 'Pengamat menyoroti konsistensi keputusan wasit pada beberapa momen kunci yang memengaruhi tempo pertandingan.'
        : 'Fokus pemberitaan tetap tertuju penuh pada kualitas permainan dan taktik kedua tim.';

  return {
    referee,
    level,
    levelLabel,
    scrutinyScore,
    triggers,
    headline,
    summary,
    mediaAngle,
    pressTopicTag,
    rivalryHeatBonus,
    supporterMoodDelta,
    squadMoraleDelta,
  };
}
