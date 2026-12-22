// ============================================================================
// 2D TACTICAL PITCH FORMATION COORDINATES & RESERVE LEAGUE PLAYER STATS
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/tacticalPitchAndReserveStats.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
} from '../types/dynasty';

export interface PitchSlotCoordinate {
  slotIndex: number; // 0 - 10
  role: TacticalPosition;
  xPercent: number; // 10 - 90 (kiri ke kanan lapangan)
  yPercent: number; // 12 - 90 (atas/penyerang ke bawah/kiper)
}

/**
 * 1. KOORDINAT 11 POSISI DI GAMBAR LAPANGAN 2D UNTUK 15 FORMASI
 * (yPercent: 90 = Gawang Sendiri di Bawah, 16 = Lini Serang di Atas)
 */
export const FORMATION_PITCH_COORDINATES: Record<string, PitchSlotCoordinate[]> = {
  '4-3-3': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'LB', xPercent: 16, yPercent: 72 },
    { slotIndex: 2, role: 'CB', xPercent: 38, yPercent: 75 },
    { slotIndex: 3, role: 'CB', xPercent: 62, yPercent: 75 },
    { slotIndex: 4, role: 'RB', xPercent: 84, yPercent: 72 },
    { slotIndex: 5, role: 'CDM', xPercent: 50, yPercent: 57 },
    { slotIndex: 6, role: 'CM', xPercent: 30, yPercent: 46 },
    { slotIndex: 7, role: 'CM', xPercent: 70, yPercent: 46 },
    { slotIndex: 8, role: 'LW', xPercent: 18, yPercent: 24 },
    { slotIndex: 9, role: 'ST', xPercent: 50, yPercent: 18 },
    { slotIndex: 10, role: 'RW', xPercent: 82, yPercent: 24 },
  ],
  '4-2-3-1': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'LB', xPercent: 16, yPercent: 72 },
    { slotIndex: 2, role: 'CB', xPercent: 38, yPercent: 75 },
    { slotIndex: 3, role: 'CB', xPercent: 62, yPercent: 75 },
    { slotIndex: 4, role: 'RB', xPercent: 84, yPercent: 72 },
    { slotIndex: 5, role: 'CDM', xPercent: 36, yPercent: 56 },
    { slotIndex: 6, role: 'CDM', xPercent: 64, yPercent: 56 },
    { slotIndex: 7, role: 'LW', xPercent: 18, yPercent: 36 },
    { slotIndex: 8, role: 'CAM', xPercent: 50, yPercent: 38 },
    { slotIndex: 9, role: 'RW', xPercent: 82, yPercent: 36 },
    { slotIndex: 10, role: 'ST', xPercent: 50, yPercent: 18 },
  ],
  '4-4-2': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'LB', xPercent: 16, yPercent: 72 },
    { slotIndex: 2, role: 'CB', xPercent: 38, yPercent: 75 },
    { slotIndex: 3, role: 'CB', xPercent: 62, yPercent: 75 },
    { slotIndex: 4, role: 'RB', xPercent: 84, yPercent: 72 },
    { slotIndex: 5, role: 'LW', xPercent: 16, yPercent: 48 },
    { slotIndex: 6, role: 'CM', xPercent: 38, yPercent: 50 },
    { slotIndex: 7, role: 'CM', xPercent: 62, yPercent: 50 },
    { slotIndex: 8, role: 'RW', xPercent: 84, yPercent: 48 },
    { slotIndex: 9, role: 'ST', xPercent: 36, yPercent: 20 },
    { slotIndex: 10, role: 'ST', xPercent: 64, yPercent: 20 },
  ],
  '3-5-2': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'CB', xPercent: 26, yPercent: 74 },
    { slotIndex: 2, role: 'CB', xPercent: 50, yPercent: 76 },
    { slotIndex: 3, role: 'CB', xPercent: 74, yPercent: 74 },
    { slotIndex: 4, role: 'LB', xPercent: 14, yPercent: 50 },
    { slotIndex: 5, role: 'CDM', xPercent: 36, yPercent: 56 },
    { slotIndex: 6, role: 'CDM', xPercent: 64, yPercent: 56 },
    { slotIndex: 7, role: 'RB', xPercent: 86, yPercent: 50 },
    { slotIndex: 8, role: 'CAM', xPercent: 50, yPercent: 38 },
    { slotIndex: 9, role: 'ST', xPercent: 36, yPercent: 19 },
    { slotIndex: 10, role: 'ST', xPercent: 64, yPercent: 19 },
  ],
  '3-4-3': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'CB', xPercent: 26, yPercent: 74 },
    { slotIndex: 2, role: 'CB', xPercent: 50, yPercent: 76 },
    { slotIndex: 3, role: 'CB', xPercent: 74, yPercent: 74 },
    { slotIndex: 4, role: 'LB', xPercent: 15, yPercent: 48 },
    { slotIndex: 5, role: 'CM', xPercent: 38, yPercent: 50 },
    { slotIndex: 6, role: 'CM', xPercent: 62, yPercent: 50 },
    { slotIndex: 7, role: 'RB', xPercent: 85, yPercent: 48 },
    { slotIndex: 8, role: 'LW', xPercent: 20, yPercent: 24 },
    { slotIndex: 9, role: 'ST', xPercent: 50, yPercent: 18 },
    { slotIndex: 10, role: 'RW', xPercent: 80, yPercent: 24 },
  ],
  '5-3-2': [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
    { slotIndex: 1, role: 'LB', xPercent: 14, yPercent: 68 },
    { slotIndex: 2, role: 'CB', xPercent: 32, yPercent: 75 },
    { slotIndex: 3, role: 'CB', xPercent: 50, yPercent: 76 },
    { slotIndex: 4, role: 'CB', xPercent: 68, yPercent: 75 },
    { slotIndex: 5, role: 'RB', xPercent: 86, yPercent: 68 },
    { slotIndex: 6, role: 'CDM', xPercent: 50, yPercent: 54 },
    { slotIndex: 7, role: 'CM', xPercent: 30, yPercent: 44 },
    { slotIndex: 8, role: 'CM', xPercent: 70, yPercent: 44 },
    { slotIndex: 9, role: 'ST', xPercent: 36, yPercent: 20 },
    { slotIndex: 10, role: 'ST', xPercent: 64, yPercent: 20 },
  ],
};

export function getFormationPitchLayout(
  formationName: string
): PitchSlotCoordinate[] {
  const normalizedName =
    formationName.match(/\d+(?:-\d+)+/)?.[0] ?? formationName;
  if (FORMATION_PITCH_COORDINATES[formationName]) {
    return FORMATION_PITCH_COORDINATES[formationName];
  }
  if (FORMATION_PITCH_COORDINATES[normalizedName]) {
    return FORMATION_PITCH_COORDINATES[normalizedName];
  }
  // Parser otomatis untuk formasi 3-baris atau 4-baris lainnya (mis. 4-1-4-1, 4-3-2-1, 5-4-1)
  const parts = normalizedName
    .split('-')
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0);

  if (parts.length < 3 || parts.reduce((a, b) => a + b, 0) !== 10) {
    return FORMATION_PITCH_COORDINATES['4-3-3'];
  }

  const coords: PitchSlotCoordinate[] = [
    { slotIndex: 0, role: 'GK', xPercent: 50, yPercent: 90 },
  ];

  const rowYPositions =
    parts.length === 3
      ? [73, 48, 21]
      : parts.length === 4
        ? [74, 57, 38, 19]
        : [75, 60, 46, 32, 18];

  let cursor = 1;
  parts.forEach((countInLine, lineIdx) => {
    const y = rowYPositions[lineIdx] ?? 48;
    const isDefLine = lineIdx === 0;
    const isFwdLine = lineIdx === parts.length - 1;

    for (let i = 0; i < countInLine; i++) {
      const x = Math.round(((i + 1) / (countInLine + 1)) * 84 + 8);
      let role: TacticalPosition = 'CM';
      if (isDefLine) {
        if (countInLine >= 4 && i === 0) role = 'LB';
        else if (countInLine >= 4 && i === countInLine - 1) role = 'RB';
        else role = 'CB';
      } else if (isFwdLine) {
        if (countInLine >= 3 && i === 0) role = 'LW';
        else if (countInLine >= 3 && i === countInLine - 1) role = 'RW';
        else role = 'ST';
      } else if (lineIdx === 1 && parts.length === 4) {
        role = 'CDM';
      } else if (lineIdx === 2 && parts.length === 4) {
        role =
          i === 0 && countInLine >= 3
            ? 'LW'
            : i === countInLine - 1 && countInLine >= 3
              ? 'RW'
              : 'CAM';
      }

      coords.push({
        slotIndex: cursor,
        role,
        xPercent: x,
        yPercent: y,
      });
      cursor += 1;
    }
  });

  return coords;
}

/**
 * 2. MENGHITUNG KECOCOKAN POSISI PEMAIN PADA SLOT LAPANGAN
 */
export function evaluatePitchSlotFit(
  player: Pick<DynastyPlayerEntity, 'primaryPosition' | 'secondaryPositions'>,
  slotRole: TacticalPosition
): 'PRIMARY' | 'SECONDARY' | 'OUT_OF_POSITION' {
  if (player.primaryPosition === slotRole) return 'PRIMARY';
  if (player.secondaryPositions?.includes(slotRole)) return 'SECONDARY';
  return 'OUT_OF_POSITION';
}

/**
 * 3. PAPAN PERINGKAT STATISTIK PEMAIN LIGA CADANGAN (TOP SKOR, ASSIST, CLEAN SHEET, RATING)
 */
export interface ReservePlayerLeaderboardEntry {
  playerId: string;
  playerName: string;
  clubName: string;
  position: TacticalPosition;
  age: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  averageRating: number;
}

export interface ReserveLeaguePlayerStatistics {
  topScorers: ReservePlayerLeaderboardEntry[];
  topAssists: ReservePlayerLeaderboardEntry[];
  topCleanSheets: ReservePlayerLeaderboardEntry[];
  topRatings: ReservePlayerLeaderboardEntry[];
}

export function buildReserveLeagueStatistics(
  clubs: ClubEntity[]
): ReserveLeaguePlayerStatistics {
  const allEntries: ReservePlayerLeaderboardEntry[] = [];

  for (const club of clubs) {
    for (const p of club.reserveAcademyRoster ?? []) {
      const stats = p.reserveStats;
      if (!stats || stats.appearances <= 0) continue;
      allEntries.push({
        playerId: p.id,
        playerName: p.name,
        clubName: club.name,
        position: p.primaryPosition,
        age: p.age,
        appearances: stats.appearances,
        goals: stats.goals ?? 0,
        assists: stats.assists ?? 0,
        cleanSheets: stats.cleanSheets ?? 0,
        averageRating: stats.averageRating ?? 6.5,
      });
    }
  }

  return {
    topScorers: [...allEntries]
      .sort((a, b) => b.goals - a.goals || b.averageRating - a.averageRating)
      .slice(0, 10),
    topAssists: [...allEntries]
      .sort((a, b) => b.assists - a.assists || b.averageRating - a.averageRating)
      .slice(0, 10),
    topCleanSheets: [...allEntries]
      .filter((e) => e.position === 'GK')
      .sort(
        (a, b) =>
          b.cleanSheets - a.cleanSheets || b.averageRating - a.averageRating
      )
      .slice(0, 10),
    topRatings: [...allEntries]
      .filter((e) => e.appearances >= 2)
      .sort(
        (a, b) =>
          b.averageRating - a.averageRating || b.appearances - a.appearances
      )
      .slice(0, 10),
  };
}
