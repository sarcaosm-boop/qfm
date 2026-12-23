// ============================================================================
// REFEREE SCRUTINY & OFFICIATING ENGINE
// - Generator 25 Wasit Eropa dengan rotasi giliran adil tiap pekan
// - Katalog lengkap 25 Trait Wasit (Positif, Netral, Negatif)
// - Evaluasi 8 pemicu sorotan wasit yang terhubung ke kartu, pelanggaran,
//   protes pelatih, berita media, konferensi pers, dan rivalitas dinamis.
// ============================================================================

import { getSeededUnitFloat } from './careerSeedAndMatchLockEngine';

export type RefereeStyle = 'LONGGAR' | 'SEIMBANG' | 'TEGAS';
export type RefereeTraitPolarity = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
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

export interface RefereeTraitModifiers {
  cardRateMult?: number;
  foulRateMult?: number;
  varTriggerBonus?: number;
  penaltyControversyBonus?: number;
  coachToleranceDelta?: number; // positif = sabar, negatif = mudah menghukum pelatih
  stoppageTimeBias?: number;
  injuryProtectionFactor?: number;
  scrutinyScoreDelta?: number;
  homeBiasFactor?: number;
}

export interface RefereeTraitDefinition {
  id: string;
  name: string;
  polarity: RefereeTraitPolarity;
  description: string;
  modifiers: RefereeTraitModifiers;
}

export interface MatchRefereeProfile {
  id: string;
  name: string;
  nationality: string;
  style: RefereeStyle;
  styleLabel: string;
  reputationNote: string;
  traits: RefereeTraitDefinition[];
  matchesOfficiated?: number;
  controversyCount?: number;
  lastMatchweekAssigned?: number;
}

export interface RefereeTraitAggregatedModifiers {
  cardRateMult: number;
  foulRateMult: number;
  varTriggerBonus: number;
  penaltyControversyBonus: number;
  coachToleranceDelta: number;
  stoppageTimeBias: number;
  injuryProtectionFactor: number;
  scrutinyScoreDelta: number;
  homeBiasFactor: number;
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
  traitHighlightLabel?: string;
}

// ============================================================================
// KATALOG 25 TRAIT WASIT (9 POSITIF, 7 NETRAL, 9 NEGATIF)
// ============================================================================
export const REFEREE_TRAITS_25: RefereeTraitDefinition[] = [
  // POSITIF (9)
  {
    id: 'RF_POS_CALM_COMMUNICATOR',
    name: 'Komunikator Tenang',
    polarity: 'POSITIVE',
    description: 'Meredam ketegangan lewat dialog singkat dengan kapten sebelum mencabut kartu.',
    modifiers: { cardRateMult: 0.9, coachToleranceDelta: 0.14, scrutinyScoreDelta: -6 },
  },
  {
    id: 'RF_POS_EAGLE_EYE',
    name: 'Mata Elang Posisi',
    polarity: 'POSITIVE',
    description: 'Selalu berada di sudut pandang ideal sehingga minim kesalahan offside maupun pelanggaran.',
    modifiers: { varTriggerBonus: -0.06, scrutinyScoreDelta: -8 },
  },
  {
    id: 'RF_POS_DERBY_CONTROLLER',
    name: 'Pengendali Derbi',
    polarity: 'POSITIVE',
    description: 'Berpengalaman memimpin laga rivalitas panas tanpa kehilangan wibawa.',
    modifiers: { cardRateMult: 0.94, coachToleranceDelta: 0.12, scrutinyScoreDelta: -7 },
  },
  {
    id: 'RF_POS_SKILL_PROTECTOR',
    name: 'Pelindung Pemain Kreatif',
    polarity: 'POSITIVE',
    description: 'Cepat memutus tekel berbahaya yang mengancam keselamatan pemain lawan.',
    modifiers: { injuryProtectionFactor: 0.85, foulRateMult: 1.04 },
  },
  {
    id: 'RF_POS_VAR_TRANSPARENT',
    name: 'Transparan di Ruang VAR',
    polarity: 'POSITIVE',
    description: 'Jelas memberi isyarat alasan tinjauan layar sehingga jarang memicu salah paham.',
    modifiers: { penaltyControversyBonus: -0.08, scrutinyScoreDelta: -6 },
  },
  {
    id: 'RF_POS_SMOOTH_FLOW',
    name: 'Aliran Bola Cepat',
    polarity: 'POSITIVE',
    description: 'Menjaga tempo laga tetap hidup dengan keputusan keuntungan yang tepat.',
    modifiers: { foulRateMult: 0.92, stoppageTimeBias: -0.5, scrutinyScoreDelta: -4 },
  },
  {
    id: 'RF_POS_CONSISTENT_WHISTLE',
    name: 'Konsisten Sepanjang Laga',
    polarity: 'POSITIVE',
    description: 'Memakai standar pelanggaran yang seragam bagi kedua tim sejak menit pertama.',
    modifiers: { homeBiasFactor: -0.05, scrutinyScoreDelta: -7 },
  },
  {
    id: 'RF_POS_NATURAL_AUTHORITY',
    name: 'Otoritas Alami',
    polarity: 'POSITIVE',
    description: 'Dihormati pemain dan staf pelatih tanpa perlu berlebihan menunjukkan emosi.',
    modifiers: { coachToleranceDelta: 0.1, cardRateMult: 0.93, scrutinyScoreDelta: -5 },
  },
  {
    id: 'RF_POS_ELITE_FITNESS',
    name: 'Kebugaran Prima',
    polarity: 'POSITIVE',
    description: 'Mampu mengikuti serangan balik cepat di menit akhir dengan jarak ideal dari bola.',
    modifiers: { penaltyControversyBonus: -0.05, stoppageTimeBias: 0, scrutinyScoreDelta: -4 },
  },

  // NETRAL (7)
  {
    id: 'RF_NEU_CLASSIC_PHYSICAL',
    name: 'Fisikal Klasik',
    polarity: 'NEUTRAL',
    description: 'Membiarkan duel bahu-membahu selama masih dalam koridor wajar.',
    modifiers: { foulRateMult: 0.9, cardRateMult: 0.92, injuryProtectionFactor: 1.06 },
  },
  {
    id: 'RF_NEU_STOPPAGE_METHODIC',
    name: 'Kalkulasi Waktu Ketat',
    polarity: 'NEUTRAL',
    description: 'Mencatat setiap jeda secara presisi sehingga tambahan waktu kerap cukup panjang.',
    modifiers: { stoppageTimeBias: 1.5, scrutinyScoreDelta: 2 },
  },
  {
    id: 'RF_NEU_CENTRAL_EUROPE',
    name: 'Gaya Eropa Tengah',
    polarity: 'NEUTRAL',
    description: 'Cenderung disiplin pada posisi blok bertahan dan pelanggaran taktis lini tengah.',
    modifiers: { foulRateMult: 1.03, cardRateMult: 1.04 },
  },
  {
    id: 'RF_NEU_ADVANTAGE_FIRST',
    name: 'Utamakan Keuntungan',
    polarity: 'NEUTRAL',
    description: 'Sering menunda peluit saat tim menyerang masih menguasai momentum bola.',
    modifiers: { foulRateMult: 0.95, varTriggerBonus: 0.02 },
  },
  {
    id: 'RF_NEU_BOX_STRICT',
    name: 'Ketat di Kotak Penalti',
    polarity: 'NEUTRAL',
    description: 'Mengawasi ketat tarikan kaus dan kontak tangan pada setiap situasi bola mati.',
    modifiers: { penaltyControversyBonus: 0.08, foulRateMult: 1.02 },
  },
  {
    id: 'RF_NEU_TOUCHLINE_BY_BOOK',
    name: 'Kaku Area Teknik',
    polarity: 'NEUTRAL',
    description: 'Disiplin menjaga batas area teknik sesuai buku panduan federasi.',
    modifiers: { coachToleranceDelta: -0.06, cardRateMult: 1.02 },
  },
  {
    id: 'RF_NEU_FOURTH_OFFICIAL_SYNC',
    name: 'Kolektif Tim Ofisial',
    polarity: 'NEUTRAL',
    description: 'Aktif berdiskusi dengan asisten garis dan ofisial keempat sebelum keputusan final.',
    modifiers: { varTriggerBonus: 0.03, stoppageTimeBias: 0.8 },
  },

  // NEGATIF (9)
  {
    id: 'RF_NEG_TRIGGER_HAPPY',
    name: 'Cepat Emosi Kartu',
    polarity: 'NEGATIVE',
    description: 'Mudah mengacungkan kartu kuning sejak awal laga bahkan untuk pelanggaran ringan.',
    modifiers: { cardRateMult: 1.24, foulRateMult: 1.08, scrutinyScoreDelta: 7 },
  },
  {
    id: 'RF_NEG_VAR_HESITANT',
    name: 'Ragu Tanpa VAR',
    polarity: 'NEGATIVE',
    description: 'Kerap menunda keputusan penting dan terlalu bergantung pada intervensi monitor VAR.',
    modifiers: { varTriggerBonus: 0.14, scrutinyScoreDelta: 8 },
  },
  {
    id: 'RF_NEG_HOME_SWAYED',
    name: 'Terpengaruh Sorak Tuan Rumah',
    polarity: 'NEGATIVE',
    description: 'Keputusan tipis dalam atmosfer penuh tekanan terkadang condong ke tuan rumah.',
    modifiers: { homeBiasFactor: 0.14, scrutinyScoreDelta: 9 },
  },
  {
    id: 'RF_NEG_THIN_SKINNED',
    name: 'Mudah Terpancing Protes',
    polarity: 'NEGATIVE',
    description: 'Reaktif terhadap gestur pelatih maupun pemain di pinggir lapangan.',
    modifiers: { coachToleranceDelta: -0.22, cardRateMult: 1.1, scrutinyScoreDelta: 8 },
  },
  {
    id: 'RF_NEG_SLOW_VAR_CHECK',
    name: 'Tinjauan Berlarut-larut',
    polarity: 'NEGATIVE',
    description: 'Lama mengambil keputusan di layar tepi lapangan sehingga memutus ritme laga.',
    modifiers: { varTriggerBonus: 0.08, stoppageTimeBias: 2.2, scrutinyScoreDelta: 6 },
  },
  {
    id: 'RF_NEG_TOO_LENIENT',
    name: 'Toleran Tekel Keras',
    polarity: 'NEGATIVE',
    description: 'Sering melewatkan kontak keras yang berpotensi memicu cedera pemain.',
    modifiers: { cardRateMult: 0.84, injuryProtectionFactor: 1.2, scrutinyScoreDelta: 8 },
  },
  {
    id: 'RF_NEG_ERRATIC_ADDED_TIME',
    name: 'Tambahan Waktu Berlebih',
    polarity: 'NEGATIVE',
    description: 'Durasi injury time kerap memicu pertanyaan kubu yang sedang unggul tipis.',
    modifiers: { stoppageTimeBias: 2.6, scrutinyScoreDelta: 7 },
  },
  {
    id: 'RF_NEG_SPOTLIGHT_SEEKER',
    name: 'Gemar Mencari Sorotan',
    polarity: 'NEGATIVE',
    description: 'Kerap tampil teatrikal saat menghukum pemain atau pelatih di tengah tensi tinggi.',
    modifiers: { cardRateMult: 1.15, coachToleranceDelta: -0.14, scrutinyScoreDelta: 10 },
  },
  {
    id: 'RF_NEG_PENALTY_INCONSISTENT',
    name: 'Ragu di Kotak Penalti',
    polarity: 'NEGATIVE',
    description: 'Standar pelanggaran kotak penalti kerap memicu silang pendapat tajam kedua tim.',
    modifiers: { penaltyControversyBonus: 0.16, scrutinyScoreDelta: 9 },
  },
];

// ============================================================================
// GENERATOR NAMA EROPA & PEMBANGUNAN DAFTAR 25 WASIT
// ============================================================================
const EUROPEAN_NAME_BANKS: Array<{
  nationality: string;
  firstNames: string[];
  lastNames: string[];
}> = [
  { nationality: 'Inggris', firstNames: ['Arthur', 'Oliver', 'Graham', 'Callum'], lastNames: ['Bennett', 'Hawkins', 'Fletcher', 'Ward'] },
  { nationality: 'Spanyol', firstNames: ['Mateo', 'Javier', 'Diego', 'Sergio'], lastNames: ['Navarro', 'Delgado', 'Herrera', 'Molina'] },
  { nationality: 'Jerman', firstNames: ['Lukas', 'Stefan', 'Felix', 'Jonas'], lastNames: ['Bauer', 'Hoffmann', 'Richter', 'Vogel'] },
  { nationality: 'Italia', firstNames: ['Marco', 'Andrea', 'Davide', 'Matteo'], lastNames: ['Conti', 'Moretti', 'Rinaldi', 'Ferrari'] },
  { nationality: 'Prancis', firstNames: ['Antoine', 'Julien', 'Hugo', 'Benoit'], lastNames: ['Laurent', 'Mercier', 'Moreau', 'Girard'] },
  { nationality: 'Belanda', firstNames: ['Daan', 'Sander', 'Bram', 'Pieter'], lastNames: ['Vermeer', 'De Vries', 'Bakker', 'Visser'] },
  { nationality: 'Portugal', firstNames: ['Tiago', 'Bruno', 'Diogo', 'Rui'], lastNames: ['Mendes', 'Almeida', 'Carvalho', 'Ferreira'] },
  { nationality: 'Polandia', firstNames: ['Tomasz', 'Piotr', 'Marek', 'Jakub'], lastNames: ['Kowalski', 'Nowak', 'Zielinski', 'Wojcik'] },
  { nationality: 'Swedia', firstNames: ['Anders', 'Emil', 'Henrik', 'Viktor'], lastNames: ['Lindqvist', 'Bergstrom', 'Holm', 'Nystrom'] },
  { nationality: 'Norwegia', firstNames: ['Magnus', 'Sindre', 'Espen', 'Erik'], lastNames: ['Solberg', 'Bakken', 'Haugen', 'Strand'] },
  { nationality: 'Denmark', firstNames: ['Mikkel', 'Kasper', 'Rasmus', 'Mads'], lastNames: ['Jensen', 'Madsen', 'Krogh', 'Damgaard'] },
  { nationality: 'Kroasia', firstNames: ['Ivan', 'Luka', 'Marko', 'Filip'], lastNames: ['Kovacic', 'Babic', 'Horvat', 'Vukovic'] },
  { nationality: 'Serbia', firstNames: ['Nikola', 'Stefan', 'Dusan', 'Milos'], lastNames: ['Petrovic', 'Jovanovic', 'Markovic', 'Nikolic'] },
  { nationality: 'Austria', firstNames: ['Tobias', 'Florian', 'Philipp', 'Christoph'], lastNames: ['Gruber', 'Huber', 'Steiner', 'Winkler'] },
  { nationality: 'Swiss', firstNames: ['Fabian', 'Sandro', 'Nico', 'Dominik'], lastNames: ['Keller', 'Frei', 'Gerber', 'Baumann'] },
  { nationality: 'Belgia', firstNames: ['Wouter', 'Bram', 'Laurent', 'Thibault'], lastNames: ['Peeters', 'Janssens', 'Maes', 'Jacobs'] },
  { nationality: 'Republik Ceko', firstNames: ['Jan', 'Ondrej', 'Karel', 'Michal'], lastNames: ['Dvorak', 'Novotny', 'Svoboda', 'Prochazka'] },
  { nationality: 'Yunani', firstNames: ['Nikos', 'Kostas', 'Giorgos', 'Petros'], lastNames: ['Papadopoulos', 'Georgiou', 'Vasilakis', 'Karalis'] },
  { nationality: 'Skotlandia', firstNames: ['Hamish', 'Callum', 'Ewan', 'Gavin'], lastNames: ['MacLeod', 'Campbell', 'Fraser', 'Stewart'] },
  { nationality: 'Irlandia', firstNames: ['Cillian', 'Ronan', 'Conor', 'Declan'], lastNames: ['Murphy', 'Gallagher', 'Byrne', 'OConnor'] },
  { nationality: 'Hungaria', firstNames: ['Balazs', 'Gabor', 'Tamás', 'László'], lastNames: ['Szabo', 'Kovacs', 'Varga', 'Toth'] },
  { nationality: 'Rumania', firstNames: ['Andrei', 'Radu', 'Cristian', 'Marius'], lastNames: ['Popescu', 'Ionescu', 'Stan', 'Dumitrescu'] },
  { nationality: 'Ukraina', firstNames: ['Oleh', 'Taras', 'Dmytro', 'Serhiy'], lastNames: ['Kovalenko', 'Bondarenko', 'Melnyk', 'Shevchenko'] },
  { nationality: 'Finlandia', firstNames: ['Mikko', 'Aleksi', 'Joonas', 'Olli'], lastNames: ['Virtanen', 'Korhonen', 'Makinen', 'Koskinen'] },
  { nationality: 'Wales', firstNames: ['Gareth', 'Owain', 'Rhys', 'Dylan'], lastNames: ['Davies', 'Williams', 'Evans', 'Hughes'] },
];

const POSITIVE_TRAITS = REFEREE_TRAITS_25.filter((t) => t.polarity === 'POSITIVE');
const NEUTRAL_TRAITS = REFEREE_TRAITS_25.filter((t) => t.polarity === 'NEUTRAL');
const NEGATIVE_TRAITS = REFEREE_TRAITS_25.filter((t) => t.polarity === 'NEGATIVE');

export function generateEuropeanRefereePool25(seed = 2026): MatchRefereeProfile[] {
  const usedNames = new Set<string>();
  const pool: MatchRefereeProfile[] = [];

  for (let i = 0; i < 25; i++) {
    const bank = EUROPEAN_NAME_BANKS[i % EUROPEAN_NAME_BANKS.length];
    let name = '';
    for (let attempt = 0; attempt < 12; attempt++) {
      const fIdx = Math.floor(
        getSeededUnitFloat(seed, `REF_FN_${i}_${attempt}`) * bank.firstNames.length
      );
      const lIdx = Math.floor(
        getSeededUnitFloat(seed, `REF_LN_${i}_${attempt}`) * bank.lastNames.length
      );
      const candidate = `${bank.firstNames[fIdx]} ${bank.lastNames[lIdx]}`;
      if (!usedNames.has(candidate)) {
        name = candidate;
        usedNames.add(candidate);
        break;
      }
    }
    if (!name) {
      name = `${bank.firstNames[0]} ${bank.lastNames[0]}`;
    }

    const styleRoll = getSeededUnitFloat(seed, `REF_STYLE_${i}`);
    const style: RefereeStyle =
      styleRoll < 0.3 ? 'LONGGAR' : styleRoll < 0.68 ? 'SEIMBANG' : 'TEGAS';
    const styleLabel =
      style === 'TEGAS'
        ? 'Tegas & Disiplin'
        : style === 'LONGGAR'
          ? 'Longgar & Mengalir'
          : 'Seimbang & Metodis';

    // Pilih 2–3 trait seimbang dari katalog 25 trait (positif, netral, negatif)
    const archetypeRoll = getSeededUnitFloat(seed, `REF_ARCH_${i}`);
    const traitSet: RefereeTraitDefinition[] = [];
    const pickFrom = (arr: RefereeTraitDefinition[], tag: string) => {
      const idx = Math.floor(getSeededUnitFloat(seed, `REF_TR_${i}_${tag}`) * arr.length);
      const chosen = arr[idx % arr.length];
      if (!traitSet.some((t) => t.id === chosen.id)) traitSet.push(chosen);
    };

    if (archetypeRoll < 0.38) {
      // Profil cenderung positif
      pickFrom(POSITIVE_TRAITS, 'P1');
      pickFrom(NEUTRAL_TRAITS, 'N1');
      if (getSeededUnitFloat(seed, `REF_T3_${i}`) > 0.55) pickFrom(NEGATIVE_TRAITS, 'G1');
    } else if (archetypeRoll < 0.72) {
      // Profil seimbang / campuran
      pickFrom(POSITIVE_TRAITS, 'P1');
      pickFrom(NEGATIVE_TRAITS, 'G1');
      if (getSeededUnitFloat(seed, `REF_T3_${i}`) > 0.45) pickFrom(NEUTRAL_TRAITS, 'N1');
    } else {
      // Profil cenderung ketat / kontroversial
      pickFrom(NEGATIVE_TRAITS, 'G1');
      pickFrom(NEUTRAL_TRAITS, 'N1');
      if (getSeededUnitFloat(seed, `REF_T3_${i}`) > 0.4) pickFrom(NEGATIVE_TRAITS, 'G2');
    }

    const repParts = traitSet.map((t) => t.name).join(', ');
    pool.push({
      id: `REF_EU_${String(i + 1).padStart(2, '0')}`,
      name,
      nationality: bank.nationality,
      style,
      styleLabel,
      reputationNote: `Wasit asal ${bank.nationality} dengan karakter: ${repParts}.`,
      traits: traitSet,
      matchesOfficiated: 0,
      controversyCount: 0,
      lastMatchweekAssigned: 0,
    });
  }

  return pool;
}

const DEFAULT_REFEREE_POOL_25 = generateEuropeanRefereePool25(202607);

export function getDefaultRefereePool25(): MatchRefereeProfile[] {
  return DEFAULT_REFEREE_POOL_25.map((r) => ({ ...r, traits: [...r.traits] }));
}

export function aggregateRefereeTraitModifiers(
  traits?: ReadonlyArray<RefereeTraitDefinition>
): RefereeTraitAggregatedModifiers {
  const agg: RefereeTraitAggregatedModifiers = {
    cardRateMult: 1,
    foulRateMult: 1,
    varTriggerBonus: 0,
    penaltyControversyBonus: 0,
    coachToleranceDelta: 0,
    stoppageTimeBias: 0,
    injuryProtectionFactor: 1,
    scrutinyScoreDelta: 0,
    homeBiasFactor: 0,
  };
  if (!Array.isArray(traits)) return agg;

  for (const t of traits) {
    const m = t.modifiers;
    if (m.cardRateMult) agg.cardRateMult *= m.cardRateMult;
    if (m.foulRateMult) agg.foulRateMult *= m.foulRateMult;
    if (m.varTriggerBonus) agg.varTriggerBonus += m.varTriggerBonus;
    if (m.penaltyControversyBonus) agg.penaltyControversyBonus += m.penaltyControversyBonus;
    if (m.coachToleranceDelta) agg.coachToleranceDelta += m.coachToleranceDelta;
    if (m.stoppageTimeBias) agg.stoppageTimeBias += m.stoppageTimeBias;
    if (m.injuryProtectionFactor) agg.injuryProtectionFactor *= m.injuryProtectionFactor;
    if (m.scrutinyScoreDelta) agg.scrutinyScoreDelta += m.scrutinyScoreDelta;
    if (m.homeBiasFactor) agg.homeBiasFactor += m.homeBiasFactor;
  }

  agg.cardRateMult = Math.max(0.75, Math.min(1.4, agg.cardRateMult));
  agg.foulRateMult = Math.max(0.8, Math.min(1.3, agg.foulRateMult));
  agg.injuryProtectionFactor = Math.max(0.75, Math.min(1.35, agg.injuryProtectionFactor));
  agg.coachToleranceDelta = Math.max(-0.32, Math.min(0.28, agg.coachToleranceDelta));
  return agg;
}

/**
 * Penugasan wasit dengan sistem rotasi giliran adil (menghindari pengulangan beruntun).
 */
export function assignRotatedMatchReferee(params: {
  pool?: MatchRefereeProfile[];
  matchweek: number;
  matchSlotIndex?: number;
  homeClubId: string;
  awayClubId: string;
  lastAssignedMatchweekByRefId?: Record<string, number>;
  careerSeed?: number;
}): MatchRefereeProfile {
  const {
    pool = DEFAULT_REFEREE_POOL_25,
    matchweek,
    matchSlotIndex = 0,
    homeClubId,
    awayClubId,
    lastAssignedMatchweekByRefId,
    careerSeed = 202607,
  } = params;

  const activePool = pool.length >= 25 ? pool : DEFAULT_REFEREE_POOL_25;

  if (lastAssignedMatchweekByRefId) {
    // Urutkan berdasarkan paling lama tidak bertugas + offset deterministik
    const scored = activePool.map((ref, idx) => {
      const lastWk = lastAssignedMatchweekByRefId[ref.id] ?? 0;
      const idleGap = Math.max(0, matchweek - lastWk);
      const jitter = getSeededUnitFloat(
        careerSeed,
        `ROT_${matchweek}_${matchSlotIndex}_${homeClubId}_${awayClubId}_${ref.id}`
      );
      // Slotindex mendorong distribusi unik tiap laga pada pekan yang sama
      const slotBonus = ((idx + matchweek * 7) % activePool.length === matchSlotIndex % activePool.length) ? 3 : 0;
      return { ref, score: idleGap * 2 + slotBonus + jitter };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].ref;
  }

  // Fallback rotasi deterministik modular 25 wasit per pekan & slot
  const pairHash = Math.abs(
    Array.from(`${homeClubId}_${awayClubId}`).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
      7
    )
  );
  const rotatedIndex =
    (Math.max(1, matchweek) * 10 + matchSlotIndex + (pairHash % 5)) %
    activePool.length;
  return activePool[rotatedIndex];
}

// Kompatibilitas mundur bagi pemanggil lama
export function assignMatchReferee(seedKey: string): MatchRefereeProfile {
  const hash = Math.abs(
    Array.from(seedKey).reduce((acc, ch) => (acc * 33 + ch.charCodeAt(0)) | 0, 5381)
  );
  return assignRotatedMatchReferee({
    matchweek: (hash % 38) + 1,
    matchSlotIndex: hash % 10,
    homeClubId: seedKey,
    awayClubId: `OPP_${hash % 20}`,
  });
}

export interface EvaluateRefereeScrutinyInput {
  referee?: MatchRefereeProfile;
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
    referee: providedReferee,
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
  const referee = providedReferee ?? assignMatchReferee(refSeed);
  const traitMods = aggregateRefereeTraitModifiers(referee.traits);

  const combinedText = eventTexts.join(' ').toLowerCase();
  const triggers: RefereeScrutinyTriggerItem[] = [];
  let scrutinyScore = Math.max(0, Math.round(traitMods.scrutinyScoreDelta));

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
        description: `Tinjauan VAR oleh wasit ${referee.name} (${referee.nationality}) pada momen krusial memicu perdebatan tajam di antara kubu ${homeClubName} dan ${awayClubName}.`,
      },
      34
    );
  }

  // 2. Kontroversi Penalti
  const penaltyMentioned =
    combinedText.includes('penalti') || combinedText.includes('titik putih') || combinedText.includes('handball');
  const goalDiff = Math.abs(homeGoals - awayGoals);
  if (
    penaltyMentioned &&
    (goalDiff <= 1 || hadVarControversyInMatch || isRivalry || traitMods.penaltyControversyBonus > 0.06)
  ) {
    pushTrigger(
      {
        code: 'PENALTY_CONTROVERSY',
        label: 'Keputusan Kotak Penalti',
        severity: goalDiff <= 1 ? 'TINGGI' : 'SEDANG',
        description: `Insiden di dalam kotak penalti memicu silang pendapat mengenai konsistensi peluit ${referee.name}.`,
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
        description: `Statistik disiplin berat sebelah dengan ${moreCardedClub} jauh lebih sering menerima kartu dari ${referee.name}.`,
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
        description: `Pengusiran pemain ${redClub} menjadi titik balik panas yang menyisakan perdebatan panjang soal standar sanksi.`,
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
        description: `Ketegangan antara area teknik dan wasit ${referee.name} membuat kepemimpinan laga ikut jadi sorotan utama.`,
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
        severity: traitMods.stoppageTimeBias >= 1.5 ? 'TINGGI' : 'SEDANG',
        minute: lateGoalMinute,
        description: `Gol krusial di menit ${lateGoalMinute}' membuat kubu yang kehilangan poin mempertanyakan perhitungan waktu tambahan ${referee.name}.`,
      },
      traitMods.stoppageTimeBias >= 1.5 ? 24 : 19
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
        description: `Tingginya gesekan fisik dinilai membuktikan ${referee.name} kesulitan meredam emosi sejak babak pertama.`,
      },
      hasPitchBrawl ? 34 : 24
    );
  }

  // 8. Tekel Keras Berujung Cedera Minim Sanksi
  if (injuryCountInMatch >= 1 && (totalCards <= 2 || referee.style === 'LONGGAR' || traitMods.injuryProtectionFactor > 1.1)) {
    pushTrigger(
      {
        code: 'UNPUNISHED_HARD_TACKLE',
        label: 'Perlindungan Pemain Disorot',
        severity: 'SEDANG',
        description: `Terjadinya cedera tanpa sanksi tegas sepadan dari ${referee.name} memicu kritik keras soal keselamatan pemain.`,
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
    rivalryHeatBonus = 15;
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
    rivalryHeatBonus = 7;
    supporterMoodDelta = -1;
    pressTopicTag = varMentioned ? 'VAR_CONTROVERSY' : 'REFEREE_BIAS';
  }

  const negTrait = referee.traits.find((t) => t.polarity === 'NEGATIVE');
  const posTrait = referee.traits.find((t) => t.polarity === 'POSITIVE');
  const traitHighlightLabel =
    level !== 'NORMAL' ? negTrait?.name ?? referee.traits[0]?.name : posTrait?.name ?? referee.traits[0]?.name;

  const primaryTrigger = triggers[0];
  const headline =
    level === 'KONTROVERSI_BESAR'
      ? `Wasit ${referee.name} (${referee.nationality}) Picu Kontroversi Panas`
      : level === 'SOROTAN'
        ? `Kinerja Wasit ${referee.name} (${referee.nationality}) Jadi Sorotan Usai Laga`
        : `Wasit ${referee.name} (${referee.nationality}) Pimpin Laga Secara Rapi`;

  const summary =
    level === 'NORMAL'
      ? `${referee.name} asal ${referee.nationality} memimpin duel ${homeClubName} melawan ${awayClubName} dengan cukup terkendali${posTrait ? ` berkat gaya ${posTrait.name.toLowerCase()}` : ''}.`
      : `${primaryTrigger.description}${negTrait ? ` Karakter "${negTrait.name}" yang melekat padanya turut disorot pengamat.` : ''} Total terdapat ${triggers.length} momen utama dalam sorotan.`;

  const mediaAngle =
    level === 'KONTROVERSI_BESAR'
      ? `Media menuntut evaluasi atas penugasan ${referee.name} dan komunikasi perangkat pertandingan di laga berikutnya.`
      : level === 'SOROTAN'
        ? `Pengamat memperdebatkan konsistensi peluit ${referee.name} pada momen-momen penentu.`
        : 'Pemberitaan tetap berfokus penuh pada jalannya taktik dan performa kedua kesebelasan.';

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
    traitHighlightLabel,
  };
}
