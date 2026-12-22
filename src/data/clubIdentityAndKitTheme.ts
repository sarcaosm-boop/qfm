// ============================================================================
// CLUB SIGNATURE COLOR PALETTE, CREST SPEC & MATCH KIT CLASH RESOLVER
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/clubIdentityAndKitTheme.ts
// ============================================================================

import type { ClubEntity } from '../types/dynasty';

export type CrestShapeType =
  | 'ROYAL_SHIELD'
  | 'CLASSIC_CREST'
  | 'MODERN_CIRCLE'
  | 'STRIPED_OVAL'
  | 'ANGULAR_SHIELD';

export type CrestIconType =
  | 'CROWN'
  | 'FOOTBALL_STRIPES'
  | 'SAILING_SHIP'
  | 'CANNON'
  | 'PHOENIX_BIRD'
  | 'DIAMOND_CHECK'
  | 'STAR_EMBLEM'
  | 'CROSS_STRIPES'
  | 'CHARGING_BULL'
  | 'TOWER_SPIRE'
  | 'ROYAL_LION'
  | 'TRIDENT'
  | 'LIGHTNING_BOLT'
  | 'CASTLE_TOWER';

export interface ClubVisualIdentity {
  clubKey: string;
  matchKeywords: string[];
  primaryHex: string; // Warna utama jersey kandang & tema UI
  secondaryHex: string; // Warna kedua / jersey tandang
  accentHex: string; // Warna lis / bintang / mahkota
  patternStyle: 'SOLID' | 'VERTICAL_STRIPES' | 'HALF_AND_HALF' | 'CHEST_BAND';
  crestShape: CrestShapeType;
  crestIcon: CrestIconType;
  monogram: string;
}

export interface ResolvedKitColors {
  bgHex: string;
  trimHex: string;
  accentHex: string;
  textHex: '#FFFFFF' | '#0F172A';
  isUsingAwayKit: boolean;
}

export type ClubVisualInput =
  | (Pick<ClubEntity, 'id' | 'name'> & {
      primaryColor?: string;
      secondaryColor?: string;
    })
  | null
  | undefined;

/**
 * 1. DATABASE IDENTITAS WARNA & LAMBANG UNTUK 20+ KLUB
 */
export const CLUB_VISUAL_IDENTITIES: ClubVisualIdentity[] = [
  {
    clubKey: 'real_madrid',
    matchKeywords: ['real madrid', 'madrid'],
    primaryHex: '#FFFFFF',
    secondaryHex: '#1E3A8A',
    accentHex: '#D4AF37',
    patternStyle: 'SOLID',
    crestShape: 'ROYAL_SHIELD',
    crestIcon: 'CROWN',
    monogram: 'RM',
  },
  {
    clubKey: 'fc_barcelona',
    matchKeywords: ['barcelona', 'barca', 'catalan'],
    primaryHex: '#A50044',
    secondaryHex: '#004D98',
    accentHex: '#EDBB00',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'FOOTBALL_STRIPES',
    monogram: 'FCB',
  },
  {
    clubKey: 'manchester_city',
    matchKeywords: ['manchester city', 'man city', 'man_city', 'manchester ship', 'manchester ct'],
    primaryHex: '#6CABDD',
    secondaryHex: '#1C2C5B',
    accentHex: '#FFC659',
    patternStyle: 'SOLID',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'SAILING_SHIP',
    monogram: 'MC',
  },
  {
    clubKey: 'arsenal',
    matchKeywords: ['arsenal', 'meriam'],
    primaryHex: '#EF0107',
    secondaryHex: '#FFFFFF',
    accentHex: '#9C824A',
    patternStyle: 'SOLID',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'CANNON',
    monogram: 'AFC',
  },
  {
    clubKey: 'liverpool',
    matchKeywords: ['liverpool', 'red liverpool'],
    primaryHex: '#C8102E',
    secondaryHex: '#00B2A9',
    accentHex: '#F6EB61',
    patternStyle: 'SOLID',
    crestShape: 'ANGULAR_SHIELD',
    crestIcon: 'PHOENIX_BIRD',
    monogram: 'LFC',
  },
  {
    clubKey: 'bayern_munich',
    matchKeywords: ['bayern', 'munich', 'munchen'],
    primaryHex: '#DC052D',
    secondaryHex: '#0066B2',
    accentHex: '#FFFFFF',
    patternStyle: 'HALF_AND_HALF',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'DIAMOND_CHECK',
    monogram: 'FCB',
  },
  {
    clubKey: 'inter_milan',
    matchKeywords: ['inter', 'lombardia'],
    primaryHex: '#010E80',
    secondaryHex: '#0B0F19',
    accentHex: '#D4AF37',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'STAR_EMBLEM',
    monogram: 'IM',
  },
  {
    clubKey: 'ac_milan',
    matchKeywords: ['ac milan', 'ac_milan', 'milan', 'rosso'],
    primaryHex: '#FB090B',
    secondaryHex: '#0B0F19',
    accentHex: '#FFFFFF',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'STRIPED_OVAL',
    crestIcon: 'CROSS_STRIPES',
    monogram: 'ACM',
  },
  {
    clubKey: 'juventus',
    matchKeywords: ['juventus', 'juve', 'turin'],
    primaryHex: '#111827',
    secondaryHex: '#FFFFFF',
    accentHex: '#D4AF37',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'ANGULAR_SHIELD',
    crestIcon: 'CHARGING_BULL',
    monogram: 'JUV',
  },
  {
    clubKey: 'paris_saint_germain',
    matchKeywords: ['paris', 'psg'],
    primaryHex: '#004170',
    secondaryHex: '#DA291C',
    accentHex: '#FFFFFF',
    patternStyle: 'CHEST_BAND',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'TOWER_SPIRE',
    monogram: 'PSG',
  },
  {
    clubKey: 'chelsea',
    matchKeywords: ['chelsea', 'lion london'],
    primaryHex: '#034694',
    secondaryHex: '#FFFFFF',
    accentHex: '#DBA111',
    patternStyle: 'SOLID',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'ROYAL_LION',
    monogram: 'CFC',
  },
  {
    clubKey: 'manchester_united',
    matchKeywords: ['manchester united', 'man united', 'man_united', 'manchester devil', 'manchester unified'],
    primaryHex: '#DA291C',
    secondaryHex: '#111827',
    accentHex: '#FBE122',
    patternStyle: 'SOLID',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'TRIDENT',
    monogram: 'MU',
  },
  {
    clubKey: 'atletico_madrid',
    matchKeywords: ['atletico', 'atlético'],
    primaryHex: '#CB3524',
    secondaryHex: '#FFFFFF',
    accentHex: '#272E61',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'STAR_EMBLEM',
    monogram: 'ATM',
  },
  {
    clubKey: 'borussia_dortmund',
    matchKeywords: ['dortmund', 'bvb'],
    primaryHex: '#FDE100',
    secondaryHex: '#111827',
    accentHex: '#FFFFFF',
    patternStyle: 'SOLID',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'LIGHTNING_BOLT',
    monogram: 'BVB',
  },
  {
    clubKey: 'bayer_leverkusen',
    matchKeywords: ['leverkusen', 'bayer'],
    primaryHex: '#E32221',
    secondaryHex: '#111827',
    accentHex: '#FFFFFF',
    patternStyle: 'CHEST_BAND',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'ROYAL_LION',
    monogram: 'B04',
  },
  {
    clubKey: 'tottenham_hotspur',
    matchKeywords: ['tottenham', 'spurs', 'bird london'],
    primaryHex: '#FFFFFF',
    secondaryHex: '#132257',
    accentHex: '#95BFE5',
    patternStyle: 'SOLID',
    crestShape: 'ANGULAR_SHIELD',
    crestIcon: 'PHOENIX_BIRD',
    monogram: 'THFC',
  },
  {
    clubKey: 'ssc_napoli',
    matchKeywords: ['napoli'],
    primaryHex: '#12A0D7',
    secondaryHex: '#003C82',
    accentHex: '#FFFFFF',
    patternStyle: 'SOLID',
    crestShape: 'MODERN_CIRCLE',
    crestIcon: 'STAR_EMBLEM',
    monogram: 'NAP',
  },
  {
    clubKey: 'aston_villa',
    matchKeywords: ['aston villa', 'villa'],
    primaryHex: '#670E36',
    secondaryHex: '#95BFE5',
    accentHex: '#FEE505',
    patternStyle: 'HALF_AND_HALF',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'ROYAL_LION',
    monogram: 'AVFC',
  },
  {
    clubKey: 'newcastle_united',
    matchKeywords: ['newcastle'],
    primaryHex: '#111827',
    secondaryHex: '#FFFFFF',
    accentHex: '#41B6E6',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'CASTLE_TOWER',
    monogram: 'NUFC',
  },
  {
    clubKey: 'rb_leipzig',
    matchKeywords: ['leipzig'],
    primaryHex: '#DD0741',
    secondaryHex: '#FFFFFF',
    accentHex: '#001F47',
    patternStyle: 'SOLID',
    crestShape: 'ANGULAR_SHIELD',
    crestIcon: 'CHARGING_BULL',
    monogram: 'RBL',
  },
  {
    clubKey: 'sl_benfica',
    matchKeywords: ['benfica', 'slb'],
    primaryHex: '#E11D48',
    secondaryHex: '#FFFFFF',
    accentHex: '#FACC15',
    patternStyle: 'SOLID',
    crestShape: 'ROYAL_SHIELD',
    crestIcon: 'PHOENIX_BIRD',
    monogram: 'SLB',
  },
  {
    clubKey: 'fc_porto',
    matchKeywords: ['porto', 'por'],
    primaryHex: '#004494',
    secondaryHex: '#FFFFFF',
    accentHex: '#FACC15',
    patternStyle: 'VERTICAL_STRIPES',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'CROWN',
    monogram: 'FCP',
  },
  {
    clubKey: 'as_roma',
    matchKeywords: ['roma', 'as_roma'],
    primaryHex: '#8E1F2F',
    secondaryHex: '#F0BC42',
    accentHex: '#FFFFFF',
    patternStyle: 'SOLID',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'CASTLE_TOWER',
    monogram: 'ASR',
  },
];

/**
 * 2. PENGHITUNG KONTRAS TEKS OTOMATIS AGAR SELALU TERBACA TAJAM DI LAYAR HP
 */
function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getReadableTextOnColor(hex: string): '#FFFFFF' | '#0F172A' {
  const { r, g, b } = parseHexRgb(hex);
  // Luminansi perseptual standar
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

function colorDistance(hexA: string, hexB: string): number {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2)
  );
}

/**
 * 3. MENDAPATKAN IDENTITAS VISUAL KLUB BERDASARKAN ID / NAMA KLUB
 */
export function getClubVisualIdentity(club?: ClubVisualInput): ClubVisualIdentity {
  if (!club) {
    return CLUB_VISUAL_IDENTITIES[0];
  }

  const normId = (club.id || '').toLowerCase().trim();
  const normName = (club.name || '').toLowerCase().trim();

  const exactMatch = CLUB_VISUAL_IDENTITIES.find(
    (item) => item.clubKey === normId || item.matchKeywords.includes(normName)
  );
  if (exactMatch) return exactMatch;

  const found = CLUB_VISUAL_IDENTITIES.find(
    (item) =>
      (normId && normId.includes(item.clubKey)) ||
      item.matchKeywords.some(
        (kw) =>
          (kw === 'madrid'
            ? normId === 'real_madrid' || normName.includes('real madrid')
            : normId.includes(kw) || normName.includes(kw))
      )
  );

  if (found) return found;

  // Fallback dinamis apabila ada klub kustom
  const letters = (club.name || 'CLB')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 3);

  return {
    clubKey: normId || 'custom_club',
    matchKeywords: [normName],
    primaryHex: club.primaryColor || '#10B981',
    secondaryHex: club.secondaryColor || '#0F172A',
    accentHex: '#FBBF24',
    patternStyle: 'SOLID',
    crestShape: 'CLASSIC_CREST',
    crestIcon: 'STAR_EMBLEM',
    monogram: letters || 'FC',
  };
}

/**
 * 4. DETEKSI & PENYELESAIAN BENTROK SERAGAM SAAT PERTANDINGAN (HOME VS AWAY KIT)
 */
export function resolveMatchdayClubKits(params: {
  homeClub: ClubVisualInput;
  awayClub: ClubVisualInput;
}): {
  homeKit: ResolvedKitColors;
  awayKit: ResolvedKitColors;
} {
  const homeId = getClubVisualIdentity(params.homeClub);
  const awayId = getClubVisualIdentity(params.awayClub);

  const homeKit: ResolvedKitColors = {
    bgHex: homeId.primaryHex,
    trimHex: homeId.secondaryHex,
    accentHex: homeId.accentHex,
    textHex: getReadableTextOnColor(homeId.primaryHex),
    isUsingAwayKit: false,
  };

  // Jika jarak warna utama kedua klub terlalu mirip (< 115), tim tandang memakai warna kedua
  const hasKitClash =
    colorDistance(homeId.primaryHex, awayId.primaryHex) < 115;

  const awayBg = hasKitClash ? awayId.secondaryHex : awayId.primaryHex;
  const awayTrim = hasKitClash ? awayId.primaryHex : awayId.secondaryHex;

  const awayKit: ResolvedKitColors = {
    bgHex: awayBg,
    trimHex: awayTrim,
    accentHex: awayId.accentHex,
    textHex: getReadableTextOnColor(awayBg),
    isUsingAwayKit: hasKitClash,
  };

  return { homeKit, awayKit };
}

/**
 * 5. MENERAPKAN VARIABEL TEMA WARNA KLUB AKTIF KE SELURUH LAYAR APLIKASI
 */
export function applyClubThemeToDocument(
  club?: ClubVisualInput
): ClubVisualIdentity {
  const identity = getClubVisualIdentity(club);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--club-primary', identity.primaryHex);
    root.style.setProperty('--club-secondary', identity.secondaryHex);
    root.style.setProperty('--club-accent', identity.accentHex);
    root.style.setProperty(
      '--club-on-primary',
      getReadableTextOnColor(identity.primaryHex)
    );
    root.style.setProperty(
      '--club-on-secondary',
      getReadableTextOnColor(identity.secondaryHex)
    );
  }
  return identity;
}
