import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  POSITION_INDONESIAN_LABELS,
  type LiveMatchTimelineEvent,
  type TacticalPosition,
} from '../engine/quantumEngine';
import type { DynastyPlayerEntity } from '../types/dynasty';
import type { LineupSlotAssignment } from '../engine/narrativeAdapter';
import {
  getReadableTextOnColor,
  type ResolvedKitColors,
} from '../data/clubIdentityAndKitTheme';

export type MatchTimelineEventKind =
  | 'KICKOFF'
  | 'GOAL_OPEN_PLAY'
  | 'GOAL_SET_PIECE'
  | 'BIG_CHANCE_SAVED'
  | 'BIG_CHANCE_MISSED'
  | 'WOODWORK'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'TACTICAL_SUB'
  | 'INJURY_SUB'
  | 'TACTICAL_SHIFT'
  | 'CORNER'
  | 'HALFTIME'
  | 'FULLTIME'
  | 'FLOW';

export interface PitchPlayerInfo {
  id: string;
  name: string;
  position: string;
  shirtNumber?: number;
  stamina?: number;
}

export interface PitchAnimationCue {
  pattern?: string;
  actorPlayerId?: string;
  actorPlayerName?: string;
  actorPosition?: string;
  partnerPlayerId?: string;
  partnerPlayerName?: string;
  partnerPosition?: string;
  goalkeeperId?: string;
  goalkeeperName?: string;
  zone?: string;
  isLoftedBall?: boolean;
}

export interface PitchTimelineEvent {
  id?: string;
  minute: number;
  type: string;
  kind?: MatchTimelineEventKind;
  side?: 'HOME' | 'AWAY' | 'NEUTRAL';
  label?: string;
  key?: string;
  commentaryText?: string;
  newFormation?: string;
  newPhilosophy?: string;
  playerOutId?: string;
  playerInId?: string;
  playerInName?: string;
  playerInPosition?: string;
  playerInShirtNumber?: number;
  primaryPlayerId?: string;
  primaryPlayerName?: string;
  secondaryPlayerId?: string;
  secondaryPlayerName?: string;
  homeScoreAfter?: number;
  awayScoreAfter?: number;
  animationCue?: PitchAnimationCue;
}

export type AnyPitchTimelineEvent = PitchTimelineEvent | LiveMatchTimelineEvent;

// Backward-compatible alias for MatchdayBroadcastOverlay
export type MatchTimelineEvent = PitchTimelineEvent & {
  kind: MatchTimelineEventKind;
};

interface ClassicMatchPitch2DProps {
  homeClubName: string;
  awayClubName: string;
  homeFormation: string;
  awayFormation: string;
  homePhilosophy?: string;
  awayPhilosophy?: string;
  homePossession: number;
  homeRedCards?: number;
  awayRedCards?: number;
  homeRoster?: DynastyPlayerEntity[];
  awayRoster?: DynastyPlayerEntity[];
  homeStartingXI?: LineupSlotAssignment[];
  awayStartingXI?: LineupSlotAssignment[];
  homeLineup?: PitchPlayerInfo[];
  awayLineup?: PitchPlayerInfo[];
  visibleEvents: AnyPitchTimelineEvent[];
  latestEvent: AnyPitchTimelineEvent | null;
  currentMinute?: number;
  isPaused?: boolean;
  playbackSpeed?: number;
  isExpandedView?: boolean;
  showPlayerNames?: boolean;
  homeKit?: ResolvedKitColors;
  awayKit?: ResolvedKitColors;
}

interface Vec2 {
  x: number;
  y: number;
}

type TacticalRole = 'GK' | 'DEF' | 'MID' | 'FWD';

interface SimPlayerNode {
  slotIndex: number;
  playerId: string;
  fullName: string;
  shortName: string;
  positionCode: string;
  roleLabelId: string;
  shirtNumber: number;
  role: TacticalRole;
  stamina: number;
  targetNormX: number;
  targetNormY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  isSentOff: boolean;
  subEntryTimer: number;
}

const FORMATION_TEMPLATES: Record<
  string,
  Array<{ x: number; y: number; role: TacticalRole }>
> = {
  '4-3-3': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.42, y: 0.5, role: 'MID' },
    { x: 0.48, y: 0.28, role: 'MID' },
    { x: 0.48, y: 0.72, role: 'MID' },
    { x: 0.72, y: 0.16, role: 'FWD' },
    { x: 0.76, y: 0.5, role: 'FWD' },
    { x: 0.72, y: 0.84, role: 'FWD' },
  ],
  '4-2-3-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.39, y: 0.36, role: 'MID' },
    { x: 0.39, y: 0.64, role: 'MID' },
    { x: 0.6, y: 0.18, role: 'MID' },
    { x: 0.62, y: 0.5, role: 'MID' },
    { x: 0.6, y: 0.82, role: 'MID' },
    { x: 0.78, y: 0.5, role: 'FWD' },
  ],
  '4-4-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.48, y: 0.15, role: 'MID' },
    { x: 0.46, y: 0.39, role: 'MID' },
    { x: 0.46, y: 0.61, role: 'MID' },
    { x: 0.48, y: 0.85, role: 'MID' },
    { x: 0.74, y: 0.36, role: 'FWD' },
    { x: 0.74, y: 0.64, role: 'FWD' },
  ],
  '4-4-2 Diamond': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.37, y: 0.5, role: 'MID' },
    { x: 0.49, y: 0.27, role: 'MID' },
    { x: 0.49, y: 0.73, role: 'MID' },
    { x: 0.6, y: 0.5, role: 'MID' },
    { x: 0.75, y: 0.36, role: 'FWD' },
    { x: 0.75, y: 0.64, role: 'FWD' },
  ],
  '4-1-4-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.23, y: 0.14, role: 'DEF' },
    { x: 0.2, y: 0.38, role: 'DEF' },
    { x: 0.2, y: 0.62, role: 'DEF' },
    { x: 0.23, y: 0.86, role: 'DEF' },
    { x: 0.35, y: 0.5, role: 'MID' },
    { x: 0.52, y: 0.15, role: 'MID' },
    { x: 0.5, y: 0.38, role: 'MID' },
    { x: 0.5, y: 0.62, role: 'MID' },
    { x: 0.52, y: 0.85, role: 'MID' },
    { x: 0.77, y: 0.5, role: 'FWD' },
  ],
  '4-3-2-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.42, y: 0.26, role: 'MID' },
    { x: 0.4, y: 0.5, role: 'MID' },
    { x: 0.42, y: 0.74, role: 'MID' },
    { x: 0.6, y: 0.34, role: 'MID' },
    { x: 0.6, y: 0.66, role: 'MID' },
    { x: 0.77, y: 0.5, role: 'FWD' },
  ],
  '4-2-2-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.14, role: 'DEF' },
    { x: 0.21, y: 0.38, role: 'DEF' },
    { x: 0.21, y: 0.62, role: 'DEF' },
    { x: 0.24, y: 0.86, role: 'DEF' },
    { x: 0.39, y: 0.36, role: 'MID' },
    { x: 0.39, y: 0.64, role: 'MID' },
    { x: 0.58, y: 0.25, role: 'MID' },
    { x: 0.58, y: 0.75, role: 'MID' },
    { x: 0.75, y: 0.36, role: 'FWD' },
    { x: 0.75, y: 0.64, role: 'FWD' },
  ],
  '4-5-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.22, y: 0.14, role: 'DEF' },
    { x: 0.19, y: 0.38, role: 'DEF' },
    { x: 0.19, y: 0.62, role: 'DEF' },
    { x: 0.22, y: 0.86, role: 'DEF' },
    { x: 0.45, y: 0.12, role: 'MID' },
    { x: 0.42, y: 0.31, role: 'MID' },
    { x: 0.39, y: 0.5, role: 'MID' },
    { x: 0.42, y: 0.69, role: 'MID' },
    { x: 0.45, y: 0.88, role: 'MID' },
    { x: 0.74, y: 0.5, role: 'FWD' },
  ],
  '3-5-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.22, y: 0.25, role: 'DEF' },
    { x: 0.2, y: 0.5, role: 'DEF' },
    { x: 0.22, y: 0.75, role: 'DEF' },
    { x: 0.46, y: 0.11, role: 'MID' },
    { x: 0.41, y: 0.35, role: 'MID' },
    { x: 0.41, y: 0.65, role: 'MID' },
    { x: 0.46, y: 0.89, role: 'MID' },
    { x: 0.57, y: 0.5, role: 'MID' },
    { x: 0.75, y: 0.36, role: 'FWD' },
    { x: 0.75, y: 0.64, role: 'FWD' },
  ],
  '3-4-3': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.23, y: 0.24, role: 'DEF' },
    { x: 0.21, y: 0.5, role: 'DEF' },
    { x: 0.23, y: 0.76, role: 'DEF' },
    { x: 0.48, y: 0.13, role: 'MID' },
    { x: 0.45, y: 0.38, role: 'MID' },
    { x: 0.45, y: 0.62, role: 'MID' },
    { x: 0.48, y: 0.87, role: 'MID' },
    { x: 0.73, y: 0.17, role: 'FWD' },
    { x: 0.77, y: 0.5, role: 'FWD' },
    { x: 0.73, y: 0.83, role: 'FWD' },
  ],
  '3-4-1-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.22, y: 0.25, role: 'DEF' },
    { x: 0.2, y: 0.5, role: 'DEF' },
    { x: 0.22, y: 0.75, role: 'DEF' },
    { x: 0.46, y: 0.13, role: 'MID' },
    { x: 0.42, y: 0.38, role: 'MID' },
    { x: 0.42, y: 0.62, role: 'MID' },
    { x: 0.46, y: 0.87, role: 'MID' },
    { x: 0.6, y: 0.5, role: 'MID' },
    { x: 0.76, y: 0.36, role: 'FWD' },
    { x: 0.76, y: 0.64, role: 'FWD' },
  ],
  '3-1-4-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.22, y: 0.25, role: 'DEF' },
    { x: 0.2, y: 0.5, role: 'DEF' },
    { x: 0.22, y: 0.75, role: 'DEF' },
    { x: 0.34, y: 0.5, role: 'MID' },
    { x: 0.51, y: 0.13, role: 'MID' },
    { x: 0.5, y: 0.37, role: 'MID' },
    { x: 0.5, y: 0.63, role: 'MID' },
    { x: 0.51, y: 0.87, role: 'MID' },
    { x: 0.75, y: 0.36, role: 'FWD' },
    { x: 0.75, y: 0.64, role: 'FWD' },
  ],
  '5-3-2': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.24, y: 0.12, role: 'DEF' },
    { x: 0.19, y: 0.31, role: 'DEF' },
    { x: 0.18, y: 0.5, role: 'DEF' },
    { x: 0.19, y: 0.69, role: 'DEF' },
    { x: 0.24, y: 0.88, role: 'DEF' },
    { x: 0.43, y: 0.28, role: 'MID' },
    { x: 0.4, y: 0.5, role: 'MID' },
    { x: 0.43, y: 0.72, role: 'MID' },
    { x: 0.72, y: 0.36, role: 'FWD' },
    { x: 0.72, y: 0.64, role: 'FWD' },
  ],
  '5-4-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.23, y: 0.12, role: 'DEF' },
    { x: 0.18, y: 0.31, role: 'DEF' },
    { x: 0.17, y: 0.5, role: 'DEF' },
    { x: 0.18, y: 0.69, role: 'DEF' },
    { x: 0.23, y: 0.88, role: 'DEF' },
    { x: 0.42, y: 0.15, role: 'MID' },
    { x: 0.39, y: 0.38, role: 'MID' },
    { x: 0.39, y: 0.62, role: 'MID' },
    { x: 0.42, y: 0.85, role: 'MID' },
    { x: 0.71, y: 0.5, role: 'FWD' },
  ],
  '3-6-1': [
    { x: 0.06, y: 0.5, role: 'GK' },
    { x: 0.21, y: 0.25, role: 'DEF' },
    { x: 0.19, y: 0.5, role: 'DEF' },
    { x: 0.21, y: 0.75, role: 'DEF' },
    { x: 0.37, y: 0.37, role: 'MID' },
    { x: 0.37, y: 0.63, role: 'MID' },
    { x: 0.52, y: 0.12, role: 'MID' },
    { x: 0.53, y: 0.37, role: 'MID' },
    { x: 0.53, y: 0.63, role: 'MID' },
    { x: 0.52, y: 0.88, role: 'MID' },
    { x: 0.75, y: 0.5, role: 'FWD' },
  ],
};

function normalizeFormationKey(raw?: string): string {
  const clean = (raw ?? '4-3-3').trim();
  if (FORMATION_TEMPLATES[clean]) return clean;
  const lower = clean.toLowerCase();
  if (lower.includes('diamond')) return '4-4-2 Diamond';
  if (lower.startsWith('4-3-3')) return '4-3-3';
  if (lower.startsWith('4-2-3-1')) return '4-2-3-1';
  if (lower.startsWith('4-4-2')) return '4-4-2';
  if (lower.startsWith('4-1-4-1')) return '4-1-4-1';
  if (lower.startsWith('4-3-2-1')) return '4-3-2-1';
  if (lower.startsWith('4-2-2-2')) return '4-2-2-2';
  if (lower.startsWith('4-5-1')) return '4-5-1';
  if (lower.startsWith('3-5-2')) return '3-5-2';
  if (lower.startsWith('3-4-3')) return '3-4-3';
  if (lower.startsWith('3-4-1-2') || lower.startsWith('3-4-2-1')) return '3-4-1-2';
  if (lower.startsWith('3-1-4-2')) return '3-1-4-2';
  if (lower.startsWith('5-3-2')) return '5-3-2';
  if (lower.startsWith('5-4-1')) return '5-4-1';
  if (lower.startsWith('3-6-1')) return '3-6-1';
  return '4-3-3';
}

function classifyPlayerRole(rawPosition?: string): TacticalRole {
  const pos = (rawPosition || '').toUpperCase().trim();
  if (pos === 'GK' || pos.includes('KIPER') || pos.includes('GOAL')) return 'GK';
  if (
    pos === 'CB' ||
    pos === 'LB' ||
    pos === 'RB' ||
    pos === 'LWB' ||
    pos === 'RWB' ||
    pos === 'DEF' ||
    pos.includes('BEK')
  ) {
    return 'DEF';
  }
  if (
    pos === 'ST' ||
    pos === 'CF' ||
    pos === 'LW' ||
    pos === 'RW' ||
    pos === 'SS' ||
    pos === 'FWD' ||
    pos.includes('PENYERANG') ||
    pos.includes('STRIKER')
  ) {
    return 'FWD';
  }
  return 'MID';
}

function formatShortPositionCode(
  rawPosition?: string,
  fallbackRole?: TacticalRole
): string {
  const pos = (rawPosition || '').toUpperCase().trim();
  if (!pos) return fallbackRole || 'MID';
  if (pos.includes('KIPER')) return 'GK';
  if (pos.includes('BEK')) return 'DEF';
  if (pos.includes('GELANDANG')) return 'MID';
  if (pos.includes('PENYERANG')) return 'FWD';
  return pos.slice(0, 3);
}

function getIndonesianPositionLabel(
  rawPosition?: string,
  fallbackRole?: TacticalRole
): string {
  const pos = (rawPosition || '').toUpperCase().trim();
  if (pos && pos in POSITION_INDONESIAN_LABELS) {
    return POSITION_INDONESIAN_LABELS[pos as TacticalPosition];
  }
  if (pos === 'DEF') return 'pemain bertahan';
  if (pos === 'MID') return 'gelandang';
  if (pos === 'FWD' || pos === 'SS') return 'penyerang';
  if (pos.includes('KIPER')) return 'kiper';
  if (pos.includes('BEK')) return 'pemain bertahan';
  if (pos.includes('GELANDANG')) return 'gelandang';
  if (pos.includes('PENYERANG') || pos.includes('STRIKER')) return 'penyerang';
  if (fallbackRole === 'GK') return 'kiper';
  if (fallbackRole === 'DEF') return 'pemain bertahan';
  if (fallbackRole === 'FWD') return 'penyerang';
  return 'gelandang';
}

function getShortName(fullName?: string, fallbackNum = 1): string {
  if (!fullName) return `#${fallbackNum}`;
  const parts = fullName.trim().split(/\s+/);
  const last = parts[parts.length - 1] || fullName;
  return last.length > 10 ? `${last.slice(0, 9)}.` : last;
}

function getNormalizedEventType(ev?: AnyPitchTimelineEvent | null): string {
  if (!ev) return 'FLOW';
  const asPitch = ev as PitchTimelineEvent;
  const raw = asPitch.type || asPitch.kind || 'FLOW';
  if (raw === 'GOAL') return 'GOAL_OPEN_PLAY';
  if (raw === 'SHOT_SAVED') return 'BIG_CHANCE_SAVED';
  if (raw === 'SHOT_OFF_TARGET') return 'BIG_CHANCE_MISSED';
  if (raw === 'SUBSTITUTION') return 'TACTICAL_SUB';
  if (raw === 'HALF_TIME') return 'HALFTIME';
  if (raw === 'FULL_TIME') return 'FULLTIME';
  return raw;
}

/**
 * Memetakan 11 pemain inti ke slot koordinat formasi yang benar (GK -> DEF -> MID -> FWD)
 * sehingga lingkaran di lapangan selalu sesuai dengan posisi asli pemain
 */
function alignLineupToFormation(
  lineup: PitchPlayerInfo[],
  formation: string,
  prefix: string
): Array<{
  id: string;
  fullName: string;
  name: string;
  positionCode: string;
  roleLabelId: string;
  shirtNumber: number;
  role: TacticalRole;
  stamina: number;
}> {
  const template =
    FORMATION_TEMPLATES[normalizeFormationKey(formation)] ||
    FORMATION_TEMPLATES['4-3-3'];
  const pool = lineup.slice(0, 11).map((p, i) => {
    const role = classifyPlayerRole(p.position);
    return {
      id: p.id || `${prefix}_${i}`,
      fullName: p.name || `#${p.shirtNumber ?? i + 1}`,
      name: getShortName(p.name, p.shirtNumber ?? i + 1),
      positionCode: formatShortPositionCode(p.position, role),
      roleLabelId: getIndonesianPositionLabel(p.position, role),
      shirtNumber: p.shirtNumber ?? i + 1,
      role,
      stamina: p.stamina ?? 90,
      assigned: false,
    };
  });

  const result: Array<{
    id: string;
    fullName: string;
    name: string;
    positionCode: string;
    roleLabelId: string;
    shirtNumber: number;
    role: TacticalRole;
    stamina: number;
  }> = new Array(11);

  // Tahap 1: Cocokkan pemain dengan slot yang perannya identik (GK, DEF, MID, FWD)
  for (let slotIdx = 0; slotIdx < 11; slotIdx++) {
    const targetRole = template[slotIdx]?.role || 'MID';
    const match = pool.find((p) => !p.assigned && p.role === targetRole);
    if (match) {
      match.assigned = true;
      result[slotIdx] = {
        id: match.id,
        fullName: match.fullName,
        name: match.name,
        positionCode: match.positionCode,
        roleLabelId: match.roleLabelId,
        shirtNumber: match.shirtNumber,
        role: targetRole,
        stamina: match.stamina,
      };
    }
  }

  // Tahap 2: Isi sisa slot kosong dengan pemain yang belum terpetakan
  for (let slotIdx = 0; slotIdx < 11; slotIdx++) {
    if (!result[slotIdx]) {
      const targetRole = template[slotIdx]?.role || 'MID';
      const fallback = pool.find((p) => !p.assigned);
      if (fallback) {
        fallback.assigned = true;
        result[slotIdx] = {
          id: fallback.id,
          fullName: fallback.fullName,
          name: fallback.name,
          positionCode: fallback.positionCode,
          roleLabelId: fallback.roleLabelId,
          shirtNumber: fallback.shirtNumber,
          role: targetRole,
          stamina: fallback.stamina,
        };
      } else {
        result[slotIdx] = {
          id: `${prefix}_${slotIdx}`,
          fullName: `#${slotIdx + 1}`,
          name: `#${slotIdx + 1}`,
          positionCode: targetRole,
          roleLabelId: getIndonesianPositionLabel(targetRole, targetRole),
          shirtNumber: slotIdx + 1,
          role: targetRole,
          stamina: 88,
        };
      }
    }
  }

  return result;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function evalQuadraticBezier(p0: Vec2, pc: Vec2, p2: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * pc.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * pc.y + t * t * p2.y,
  };
}

/**
 * Mengonversi koordinat normalisasi slot (0..1) menjadi titik lapangan SVG (400x210)
 * dengan mempertimbangkan filosofi bermain, arah serangan, dan pengurangan pemain kartu merah
 */
function computeTacticalTargetPoint(params: {
  normX: number;
  normY: number;
  role: TacticalRole;
  philosophy: string;
  isHome: boolean;
  attackSurge: number;
  activePlayerCount: number;
}): Vec2 {
  const {
    normX,
    normY,
    role,
    philosophy,
    isHome,
    attackSurge,
    activePlayerCount,
  } = params;

  let nx = normX;
  let ny = normY;
  const phil = (philosophy || '').toLowerCase();

  if (role !== 'GK') {
    if (phil.includes('park the bus') || phil.includes('catenaccio')) {
      nx = nx * 0.76 + 0.03;
      ny = 0.5 + (ny - 0.5) * 0.84;
    } else if (phil.includes('high-line') || phil.includes('gegenpressing')) {
      nx = Math.min(0.84, nx + 0.09);
    } else if (phil.includes('wing play')) {
      if (ny < 0.35) ny = Math.max(0.08, ny - 0.06);
      if (ny > 0.65) ny = Math.min(0.92, ny + 0.06);
    } else if (phil.includes('tiki-taka') || phil.includes('overload')) {
      ny = 0.5 + (ny - 0.5) * 0.88;
    } else if (phil.includes('long ball') || phil.includes('counter')) {
      if (role === 'FWD') nx = Math.min(0.86, nx + 0.06);
      if (role === 'DEF') nx = Math.max(0.16, nx - 0.03);
    }

    // Jika tim bermain kurang dari 11 orang (kartu merah), rapatkan kerapatan ke poros tengah
    if (activePlayerCount < 11) {
      ny = 0.5 + (ny - 0.5) * 0.86;
      nx = Math.max(0.14, nx - 0.04);
    }

    const surgeFactor = role === 'DEF' ? 0.08 : role === 'MID' ? 0.13 : 0.15;
    nx = Math.max(0.13, Math.min(0.91, nx + attackSurge * surgeFactor));
  }

  const finalNormX = isHome ? nx : 1 - nx;
  const finalNormY = isHome ? ny : 1 - ny;

  return {
    x: 14 + finalNormX * 372,
    y: 12 + finalNormY * 186,
  };
}

/**
 * Memetakan 11 pemain aktif ke koordinat formasi baru TANPA menukar nomor punggung
 * dengan mencocokkan sektor peran dan jarak terdekat di atas lapangan
 */
function resolveIdentityPreservingSlots<
  T extends {
    id: string;
    role: TacticalRole;
    prevNormX: number;
    prevNormY: number;
  },
>(params: {
  players: T[];
  formation: string;
  sentOffIds: Set<string>;
}): Array<T & { targetNormX: number; targetNormY: number }> {
  const { players, formation, sentOffIds } = params;
  const template =
    FORMATION_TEMPLATES[normalizeFormationKey(formation)] ||
    FORMATION_TEMPLATES['4-3-3'];
  const takenSlotIndices = new Set<number>();

  // Pastikan kiper aktif (termasuk kiper darurat setelah kartu merah) lebih dulu terkunci ke slot 0
  const activeGkIndex = players.findIndex(
    (p) => !sentOffIds.has(p.id) && p.role === 'GK'
  );

  const mapped: Array<T & { targetNormX: number; targetNormY: number }> =
    new Array(players.length);

  if (activeGkIndex !== -1) {
    takenSlotIndices.add(0);
    mapped[activeGkIndex] = {
      ...players[activeGkIndex],
      targetNormX: template[0].x,
      targetNormY: template[0].y,
    };
  }

  for (let idx = 0; idx < players.length; idx++) {
    if (mapped[idx]) continue;
    const p = players[idx];

    if (sentOffIds.has(p.id)) {
      mapped[idx] = {
        ...p,
        targetNormX: template[idx]?.x ?? p.prevNormX,
        targetNormY: template[idx]?.y ?? p.prevNormY,
      };
      continue;
    }

    if (activeGkIndex === -1 && (idx === 0 || p.role === 'GK') && !takenSlotIndices.has(0)) {
      takenSlotIndices.add(0);
      mapped[idx] = {
        ...p,
        targetNormX: template[0].x,
        targetNormY: template[0].y,
      };
      continue;
    }

    let bestSlotIdx = -1;
    let bestCost = 999;

    for (let sIdx = 1; sIdx < template.length; sIdx++) {
      if (takenSlotIndices.has(sIdx)) continue;
      const spec = template[sIdx];
      const roleMismatchPenalty = spec.role === p.role ? 0 : 0.45;
      const dist = Math.hypot(spec.x - p.prevNormX, spec.y - p.prevNormY);
      const cost = roleMismatchPenalty + dist;
      if (cost < bestCost) {
        bestCost = cost;
        bestSlotIdx = sIdx;
      }
    }

    const chosenIdx = bestSlotIdx !== -1 ? bestSlotIdx : idx;
    takenSlotIndices.add(chosenIdx);
    const chosenSpec = template[chosenIdx] || template[idx] || template[1];

    mapped[idx] = {
      ...p,
      targetNormX: chosenSpec.x,
      targetNormY: chosenSpec.y,
    };
  }

  return mapped;
}

export const ClassicMatchPitch2D: React.FC<ClassicMatchPitch2DProps> = ({
  homeClubName,
  awayClubName,
  homeFormation,
  awayFormation,
  homePhilosophy = 'Total Football',
  awayPhilosophy = 'Counter-Attack',
  homePossession,
  homeRedCards = 0,
  awayRedCards = 0,
  homeRoster = [],
  awayRoster = [],
  homeStartingXI = [],
  awayStartingXI = [],
  homeLineup = [],
  awayLineup = [],
  visibleEvents,
  latestEvent,
  currentMinute = 1,
  isPaused = false,
  playbackSpeed = 1,
  isExpandedView = false,
  showPlayerNames = true,
  homeKit,
  awayKit,
}) => {
  const lastNormCoordsRef = useRef<{
    home: Record<string, Vec2>;
    away: Record<string, Vec2>;
    matchSig: string;
  }>({ home: {}, away: {}, matchSig: '' });

  const activeTactics = useMemo(() => {
    let hForm = normalizeFormationKey(homeFormation);
    let aForm = normalizeFormationKey(awayFormation);
    let hPhil = homePhilosophy;
    let aPhil = awayPhilosophy;
    let recentCoachShiftBanner: string | null = null;

    for (let i = 0; i < visibleEvents.length; i++) {
      const ev = visibleEvents[i] as PitchTimelineEvent;
      const evType = getNormalizedEventType(ev);
      if (evType === 'TACTICAL_SHIFT') {
        const extractedFormMatch = ev.commentaryText?.match(
          /formasi\s+([0-9]+-[0-9]+(?:-[0-9]+)*)/i
        );
        const extractedForm = extractedFormMatch?.[1];
        const nextForm = ev.newFormation
          ? normalizeFormationKey(ev.newFormation)
          : extractedForm && FORMATION_TEMPLATES[extractedForm]
            ? extractedForm
            : undefined;
        if (ev.side === 'HOME') {
          if (nextForm) hForm = nextForm;
          if (ev.newPhilosophy) hPhil = ev.newPhilosophy;
        } else if (ev.side === 'AWAY') {
          if (nextForm) aForm = nextForm;
          if (ev.newPhilosophy) aPhil = ev.newPhilosophy;
        }
        if (i >= visibleEvents.length - 2) {
          const teamLabel = ev.side === 'HOME' ? homeClubName : awayClubName;
          recentCoachShiftBanner = `${teamLabel} → ${nextForm ?? (ev.side === 'HOME' ? hForm : aForm)}${ev.newPhilosophy ? ` (${ev.newPhilosophy})` : ''}`;
        }
      }
    }

    return {
      homeForm: hForm,
      awayForm: aForm,
      homePhil: hPhil,
      awayPhil: aPhil,
      recentCoachShiftBanner,
    };
  }, [
    homeFormation,
    awayFormation,
    homePhilosophy,
    awayPhilosophy,
    visibleEvents,
    homeClubName,
    awayClubName,
  ]);

  const activeRosterState = useMemo(() => {
    const baseHomeKey = normalizeFormationKey(homeFormation);
    const baseAwayKey = normalizeFormationKey(awayFormation);
    const baseHomeTemplate =
      FORMATION_TEMPLATES[baseHomeKey] || FORMATION_TEMPLATES['4-3-3'];
    const baseAwayTemplate =
      FORMATION_TEMPLATES[baseAwayKey] || FORMATION_TEMPLATES['4-3-3'];

    const homeRosterMap = new Map(homeRoster.map((p) => [p.id, p]));
    const awayRosterMap = new Map(awayRoster.map((p) => [p.id, p]));

    const matchSig = `${homeClubName}_${awayClubName}`;
    const isSameMatch = lastNormCoordsRef.current.matchSig === matchSig;
    const prevHomeCoords = isSameMatch ? lastNormCoordsRef.current.home : {};
    const prevAwayCoords = isSameMatch ? lastNormCoordsRef.current.away : {};

    const buildBaseSlots = (
      startingXI: LineupSlotAssignment[],
      rosterMap: Map<string, DynastyPlayerEntity>,
      fallbackLineup: PitchPlayerInfo[],
      baseKey: string,
      template: Array<{ x: number; y: number; role: TacticalRole }>,
      prevCoords: Record<string, Vec2>,
      prefix: string
    ) => {
      if (startingXI.length > 0 && rosterMap.size > 0) {
        return Array.from({ length: 11 }, (_, idx) => {
          const assignment =
            startingXI.find((s) => s.slotIndex === idx) || startingXI[idx];
          const player = assignment
            ? rosterMap.get(assignment.playerId)
            : undefined;
          const fallback = fallbackLineup[idx];
          const spec = template[idx] || template[0];
          const rawPos =
            assignment?.assignedPosition ??
            player?.primaryPosition ??
            fallback?.position ??
            spec.role;
          const role = classifyPlayerRole(rawPos);
          const shirt = player?.shirtNumber ?? fallback?.shirtNumber ?? idx + 1;
          const fullName = player?.name ?? fallback?.name ?? `#${shirt}`;
          const id = player?.id ?? assignment?.playerId ?? fallback?.id ?? `${prefix}_${idx}`;
          const prev = prevCoords[id];
          return {
            id,
            fullName,
            name: getShortName(fullName, shirt),
            positionCode: formatShortPositionCode(rawPos, role),
            roleLabelId: getIndonesianPositionLabel(rawPos, role),
            shirtNumber: shirt,
            role,
            stamina: player?.stamina ?? fallback?.stamina ?? 90,
            prevNormX: prev?.x ?? spec.x,
            prevNormY: prev?.y ?? spec.y,
          };
        });
      }

      return alignLineupToFormation(fallbackLineup, baseKey, prefix).map(
        (slot, idx) => {
          const prev = prevCoords[slot.id];
          return {
            ...slot,
            prevNormX: prev?.x ?? template[idx]?.x ?? 0.25,
            prevNormY: prev?.y ?? template[idx]?.y ?? 0.5,
          };
        }
      );
    };

    const homeSlots = buildBaseSlots(
      homeStartingXI,
      homeRosterMap,
      homeLineup,
      baseHomeKey,
      baseHomeTemplate,
      prevHomeCoords,
      'home'
    );
    const awaySlots = buildBaseSlots(
      awayStartingXI,
      awayRosterMap,
      awayLineup,
      baseAwayKey,
      baseAwayTemplate,
      prevAwayCoords,
      'away'
    );

    const sentOffIds = new Set<string>();
    const subCount: Record<'HOME' | 'AWAY', number> = { HOME: 0, AWAY: 0 };
    const subbedOutIds = new Set<string>();
    const enteredSubIds = new Set<string>();
    const recentSubInIds = new Set<string>();

    for (let i = 0; i < visibleEvents.length; i++) {
      const ev = visibleEvents[i] as PitchTimelineEvent;
      const evType = getNormalizedEventType(ev);
      const outId = ev.playerOutId || ev.secondaryPlayerId;
      const inId = ev.playerInId || ev.primaryPlayerId;

      if (
        (evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB') &&
        outId &&
        inId
      ) {
        const sideKey: 'HOME' | 'AWAY' = ev.side === 'AWAY' ? 'AWAY' : 'HOME';
        if (
          subCount[sideKey] >= 5 ||
          subbedOutIds.has(inId) ||
          enteredSubIds.has(inId)
        ) {
          continue;
        }
        const targetList = sideKey === 'HOME' ? homeSlots : awaySlots;
        const rosterMap = sideKey === 'HOME' ? homeRosterMap : awayRosterMap;
        const slotIdx = targetList.findIndex(
          (s) => s.id === outId && !sentOffIds.has(s.id)
        );
        if (slotIdx !== -1) {
          const subInPlayer = rosterMap.get(inId);
          const newName =
            ev.playerInName ||
            ev.animationCue?.partnerPlayerName ||
            ev.primaryPlayerName ||
            subInPlayer?.name ||
            `#${slotIdx + 1}`;
          const newPos =
            ev.playerInPosition ||
            ev.animationCue?.partnerPosition ||
            subInPlayer?.primaryPosition ||
            targetList[slotIdx].positionCode;
          const nextShirt =
            ev.playerInShirtNumber ??
            subInPlayer?.shirtNumber ??
            targetList[slotIdx].shirtNumber;
          const nextRole = classifyPlayerRole(newPos);
          subCount[sideKey] += 1;
          subbedOutIds.add(outId);
          enteredSubIds.add(inId);
          targetList[slotIdx] = {
            ...targetList[slotIdx],
            id: inId,
            fullName: newName,
            name: getShortName(newName, nextShirt),
            positionCode: formatShortPositionCode(newPos, nextRole),
            roleLabelId: getIndonesianPositionLabel(newPos, nextRole),
            shirtNumber: nextShirt,
            role: nextRole,
            stamina: subInPlayer?.stamina ?? 98,
          };
          if (i >= visibleEvents.length - 1) {
            recentSubInIds.add(inId);
          }
        }
      }
      if (evType === 'RED_CARD') {
        const redId =
          ev.animationCue?.actorPlayerId ||
          ev.primaryPlayerId ||
          ev.playerOutId;
        if (redId) {
          sentOffIds.add(redId);
          const sideList = ev.side === 'AWAY' ? awaySlots : homeSlots;
          const redIdx = sideList.findIndex((s) => s.id === redId);
          if (
            redIdx !== -1 &&
            sideList[redIdx].role === 'GK' &&
            !sideList.some(
              (s, idx) =>
                idx !== redIdx && !sentOffIds.has(s.id) && s.role === 'GK'
            )
          ) {
            const emergencyIdx = sideList.findIndex(
              (s, idx) => idx !== redIdx && !sentOffIds.has(s.id)
            );
            if (emergencyIdx !== -1) {
              sideList[emergencyIdx] = {
                ...sideList[emergencyIdx],
                role: 'GK',
                roleLabelId: 'kiper',
              };
            }
          }
        }
      }
    }

    return {
      homeSlots: resolveIdentityPreservingSlots({
        players: homeSlots,
        formation: activeTactics.homeForm,
        sentOffIds,
      }),
      awaySlots: resolveIdentityPreservingSlots({
        players: awaySlots,
        formation: activeTactics.awayForm,
        sentOffIds,
      }),
      sentOffIds,
      recentSubInIds,
      matchSig,
    };
  }, [
    homeClubName,
    awayClubName,
    homeRoster,
    awayRoster,
    homeStartingXI,
    awayStartingXI,
    homeLineup,
    awayLineup,
    homeFormation,
    awayFormation,
    activeTactics,
    visibleEvents,
  ]);

  const homeNodeRefs = useRef<Array<SVGGElement | null>>([]);
  const awayNodeRefs = useRef<Array<SVGGElement | null>>([]);
  const ballGroupRef = useRef<SVGGElement | null>(null);
  const ballShadowRef = useRef<SVGEllipseElement | null>(null);
  const ballTrailRef = useRef<SVGPathElement | null>(null);
  const actionHaloRef = useRef<SVGCircleElement | null>(null);
  const activeActorLabelRef = useRef<SVGGElement | null>(null);
  const activeActorTextRef = useRef<SVGTextElement | null>(null);

  const simRef = useRef<{
    homeNodes: SimPlayerNode[];
    awayNodes: SimPlayerNode[];
    ballPos: Vec2;
    eventProgress: number;
    lastEventKey: string;
    clockSec: number;
    activeBallHolderLabel: string;
  }>({
    homeNodes: Array.from({ length: 11 }, (_, i) => {
      const template =
        FORMATION_TEMPLATES[normalizeFormationKey(homeFormation)] ||
        FORMATION_TEMPLATES['4-3-3'];
      const spec = template[i] || template[0];
      const start = computeTacticalTargetPoint({
        normX: spec.x,
        normY: spec.y,
        role: spec.role,
        philosophy: homePhilosophy,
        isHome: true,
        attackSurge: 0,
        activePlayerCount: 11,
      });
      return {
        slotIndex: i,
        playerId: `home_${i}`,
        fullName: `#${i + 1}`,
        shortName: `#${i + 1}`,
        positionCode: i === 0 ? 'GK' : 'MID',
        roleLabelId:
          i === 0
            ? 'kiper'
            : i <= 4
              ? 'bek tengah'
              : i <= 7
                ? 'gelandang tengah'
                : 'penyerang utama',
        shirtNumber: i + 1,
        role: spec.role,
        stamina: 90,
        targetNormX: spec.x,
        targetNormY: spec.y,
        x: start.x,
        y: start.y,
        vx: 0,
        vy: 0,
        phase: i * 0.9,
        isSentOff: false,
        subEntryTimer: 0,
      };
    }),
    awayNodes: Array.from({ length: 11 }, (_, i) => {
      const template =
        FORMATION_TEMPLATES[normalizeFormationKey(awayFormation)] ||
        FORMATION_TEMPLATES['4-3-3'];
      const spec = template[i] || template[0];
      const start = computeTacticalTargetPoint({
        normX: spec.x,
        normY: spec.y,
        role: spec.role,
        philosophy: awayPhilosophy,
        isHome: false,
        attackSurge: 0,
        activePlayerCount: 11,
      });
      return {
        slotIndex: i,
        playerId: `away_${i}`,
        fullName: `#${i + 1}`,
        shortName: `#${i + 1}`,
        positionCode: i === 0 ? 'GK' : 'MID',
        roleLabelId:
          i === 0
            ? 'kiper'
            : i <= 4
              ? 'bek tengah'
              : i <= 7
                ? 'gelandang tengah'
                : 'penyerang utama',
        shirtNumber: i + 1,
        role: spec.role,
        stamina: 90,
        targetNormX: spec.x,
        targetNormY: spec.y,
        x: start.x,
        y: start.y,
        vx: 0,
        vy: 0,
        phase: i * 1.1 + 0.4,
        isSentOff: false,
        subEntryTimer: 0,
      };
    }),
    ballPos: { x: 200, y: 105 },
    eventProgress: 0,
    lastEventKey: '',
    clockSec: 0,
    activeBallHolderLabel: '',
  });

  const [overlayBadge, setOverlayBadge] = useState<{
    text: string;
    tone: 'GOAL' | 'SAVE' | 'CARD' | 'TACTICS' | 'SUB' | null;
  }>({ text: '', tone: null });

  // Sinkronkan identitas pemain, posisi, nomor punggung, & status kartu merah ke lingkaran SVG
  useEffect(() => {
    const sim = simRef.current;

    const homeTrackedReds = activeRosterState.homeSlots.filter((slot) =>
      activeRosterState.sentOffIds.has(slot.id)
    ).length;
    const awayTrackedReds = activeRosterState.awaySlots.filter((slot) =>
      activeRosterState.sentOffIds.has(slot.id)
    ).length;

    let extraHomeReds = Math.max(0, homeRedCards - homeTrackedReds);
    let extraAwayReds = Math.max(0, awayRedCards - awayTrackedReds);

    activeRosterState.homeSlots.forEach((slot, idx) => {
      const node = sim.homeNodes[idx];
      if (!node) return;
      if (
        node.playerId !== slot.id &&
        activeRosterState.recentSubInIds.has(slot.id)
      ) {
        node.x = 200;
        node.y = 203;
        node.vx = 0;
        node.vy = -18;
        node.subEntryTimer = 1.2;
      }
      node.playerId = slot.id;
      node.fullName = slot.fullName;
      node.shortName = slot.name;
      node.positionCode = slot.positionCode;
      node.roleLabelId = slot.roleLabelId;
      node.shirtNumber = slot.shirtNumber;
      node.stamina = slot.stamina;
      node.role = slot.role;
      node.targetNormX = slot.targetNormX;
      node.targetNormY = slot.targetNormY;
      const byId = activeRosterState.sentOffIds.has(slot.id);
      let isFallbackOut = false;
      if (!byId && extraHomeReds > 0 && idx === 10) {
        isFallbackOut = true;
        extraHomeReds--;
      }
      node.isSentOff = byId || isFallbackOut;

      const textEl = homeNodeRefs.current[idx]?.querySelector('text');
      if (textEl) {
        textEl.textContent = String(slot.shirtNumber);
      }
    });

    activeRosterState.awaySlots.forEach((slot, idx) => {
      const node = sim.awayNodes[idx];
      if (!node) return;
      if (
        node.playerId !== slot.id &&
        activeRosterState.recentSubInIds.has(slot.id)
      ) {
        node.x = 200;
        node.y = 203;
        node.vx = 0;
        node.vy = -18;
        node.subEntryTimer = 1.2;
      }
      node.playerId = slot.id;
      node.fullName = slot.fullName;
      node.shortName = slot.name;
      node.positionCode = slot.positionCode;
      node.roleLabelId = slot.roleLabelId;
      node.shirtNumber = slot.shirtNumber;
      node.stamina = slot.stamina;
      node.role = slot.role;
      node.targetNormX = slot.targetNormX;
      node.targetNormY = slot.targetNormY;
      const byId = activeRosterState.sentOffIds.has(slot.id);
      let isFallbackOut = false;
      if (!byId && extraAwayReds > 0 && idx === 10) {
        isFallbackOut = true;
        extraAwayReds--;
      }
      node.isSentOff = byId || isFallbackOut;

      const textEl = awayNodeRefs.current[idx]?.querySelector('text');
      if (textEl) {
        textEl.textContent = String(slot.shirtNumber);
      }
    });
    const nextHomeCoords: Record<string, Vec2> = {};
    const nextAwayCoords: Record<string, Vec2> = {};
    activeRosterState.homeSlots.forEach((slot) => {
      nextHomeCoords[slot.id] = { x: slot.targetNormX, y: slot.targetNormY };
    });
    activeRosterState.awaySlots.forEach((slot) => {
      nextAwayCoords[slot.id] = { x: slot.targetNormX, y: slot.targetNormY };
    });
    lastNormCoordsRef.current = {
      home: nextHomeCoords,
      away: nextAwayCoords,
      matchSig: activeRosterState.matchSig,
    };
  }, [activeRosterState, homeRedCards, awayRedCards]);

  useEffect(() => {
    if (!latestEvent) return;
    const ev = latestEvent as PitchTimelineEvent;
    const evType = getNormalizedEventType(ev);
    const key = `${ev.key ?? ev.id ?? ev.minute}_${evType}_${ev.commentaryText?.slice(0, 18) ?? ''}`;
    if (simRef.current.lastEventKey === key) return;

    simRef.current.lastEventKey = key;
    simRef.current.eventProgress = 0;

    const isSubEvent = evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB';
    const actorName = isSubEvent
      ? ev.playerInName ||
        ev.animationCue?.partnerPlayerName ||
        ev.primaryPlayerName ||
        ''
      : ev.animationCue?.actorPlayerName ||
        ev.primaryPlayerName ||
        ev.playerInName ||
        '';
    const matchedRosterNode = (() => {
      const targetId = isSubEvent
        ? ev.playerInId || ev.animationCue?.partnerPlayerId || ev.primaryPlayerId
        : ev.animationCue?.actorPlayerId || ev.primaryPlayerId;
      if (!targetId) return undefined;
      return [...simRef.current.homeNodes, ...simRef.current.awayNodes].find(
        (n) => n.playerId === targetId
      );
    })();
    const actorPos = isSubEvent
      ? ev.playerInPosition ||
        ev.animationCue?.partnerPosition ||
        matchedRosterNode?.positionCode ||
        ''
      : ev.animationCue?.actorPosition ||
        matchedRosterNode?.positionCode ||
        ev.playerInPosition ||
        '';
    const actorRoleLabel = actorPos ? getIndonesianPositionLabel(actorPos) : '';
    const fullActorLabel = actorName
      ? actorRoleLabel
        ? `${actorName} (${actorRoleLabel})`
        : actorName
      : '';
    simRef.current.activeBallHolderLabel = fullActorLabel;

    if (evType === 'GOAL_OPEN_PLAY' || evType === 'GOAL_SET_PIECE') {
      setOverlayBadge({
        text: fullActorLabel ? `GOL! ${fullActorLabel}` : 'GOL!',
        tone: 'GOAL',
      });
    } else if (evType === 'BIG_CHANCE_SAVED') {
      const gkName =
        ev.animationCue?.goalkeeperName ||
        ev.secondaryPlayerName ||
        'Penjaga Gawang';
      setOverlayBadge({
        text: `TEPIAN KIPER! ${gkName} (kiper)`,
        tone: 'SAVE',
      });
    } else if (evType === 'RED_CARD') {
      setOverlayBadge({
        text: fullActorLabel ? `KARTU MERAH • ${fullActorLabel}` : 'KARTU MERAH',
        tone: 'CARD',
      });
    } else if (evType === 'YELLOW_CARD') {
      setOverlayBadge({
        text: fullActorLabel ? `KARTU KUNING • ${fullActorLabel}` : 'KARTU KUNING',
        tone: 'CARD',
      });
    } else if (evType === 'TACTICAL_SHIFT') {
      setOverlayBadge({
        text: `UBAH SKEMA → ${ev.newFormation ? normalizeFormationKey(ev.newFormation) : ev.side === 'AWAY' ? activeTactics.awayForm : activeTactics.homeForm}`,
        tone: 'TACTICS',
      });
    } else if (isSubEvent) {
      setOverlayBadge({
        text: fullActorLabel ? `MASUK: ${fullActorLabel}` : 'PERGANTIAN PEMAIN',
        tone: 'SUB',
      });
    } else {
      setOverlayBadge({ text: '', tone: null });
    }
  }, [latestEvent, activeTactics.homeForm, activeTactics.awayForm]);

  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const stepFrame = (now: number) => {
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const baseDt = Math.min(0.05, Math.max(0.001, rawDt));

      const sim = simRef.current;
      const speedMult =
        playbackSpeed >= 3 ? 3.0 : playbackSpeed >= 2 ? 2.0 : 1.0;

      if (!isPaused) {
        sim.clockSec += baseDt * speedMult;
        sim.eventProgress = Math.min(
          1,
          sim.eventProgress + baseDt * 0.68 * speedMult
        );
      }

      const p = sim.eventProgress;
      const ev = latestEvent as PitchTimelineEvent | null;
      const evSide =
        ev?.side === 'HOME' || ev?.side === 'AWAY'
          ? ev.side
          : homePossession >= 50
            ? 'HOME'
            : 'AWAY';
      const isHomeAttacking = evSide === 'HOME';
      const attackDir = isHomeAttacking ? 1 : -1;

      const pattern = ev?.animationCue?.pattern || 'MIDFIELD_BUILDUP';
      const evType = getNormalizedEventType(ev);
      const isLofted = Boolean(
        ev?.animationCue?.isLoftedBall ||
          pattern === 'WING_CROSS_HEADER' ||
          pattern === 'SET_PIECE_AERIAL' ||
          evType === 'GOAL_SET_PIECE'
      );

      const attackingNodes = isHomeAttacking ? sim.homeNodes : sim.awayNodes;
      const defendingNodes = isHomeAttacking ? sim.awayNodes : sim.homeNodes;

      // Cari lingkaran pemain berdasarkan ID -> Nama -> Peran Posisi
      const findMatchingNode = (
        nodes: SimPlayerNode[],
        targetId: string | undefined,
        targetName: string | undefined,
        preferredRole: TacticalRole
      ): SimPlayerNode => {
        const activeNodes = nodes.filter((n) => !n.isSentOff);
        const pool = activeNodes.length > 0 ? activeNodes : nodes;

        if (targetId) {
          const byId = pool.find((n) => n.playerId === targetId);
          if (byId) return byId;
        }
        if (targetName) {
          const fullTarget = targetName.toLowerCase().trim();
          const shortTarget = getShortName(targetName).toLowerCase();
          const byFullName = pool.find(
            (n) => n.fullName.toLowerCase().trim() === fullTarget
          );
          if (byFullName) return byFullName;
          const byName = pool.find(
            (n) => n.shortName.toLowerCase() === shortTarget
          );
          if (byName) return byName;
        }
        const byRole = pool.find((n) => n.role === preferredRole);
        return byRole || pool[pool.length - 1] || nodes[0];
      };

      const actorPreferredRole: TacticalRole =
        evType === 'GOAL_OPEN_PLAY' ||
        evType === 'GOAL_SET_PIECE' ||
        evType === 'BIG_CHANCE_SAVED'
          ? 'FWD'
          : pattern === 'SLIDE_TACKLE_FOUL'
            ? 'DEF'
            : 'MID';

      const isSubEv = evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB';
      const targetActorId = isSubEv
        ? ev?.playerInId || ev?.animationCue?.partnerPlayerId || ev?.primaryPlayerId
        : ev?.animationCue?.actorPlayerId || ev?.primaryPlayerId;
      const targetActorName = isSubEv
        ? ev?.playerInName || ev?.animationCue?.partnerPlayerName || ev?.primaryPlayerName
        : ev?.animationCue?.actorPlayerName || ev?.primaryPlayerName;
      const actorOnDefendingSide =
        Boolean(targetActorId) &&
        !attackingNodes.some((n) => !n.isSentOff && n.playerId === targetActorId) &&
        defendingNodes.some((n) => !n.isSentOff && n.playerId === targetActorId);

      const actorNode = findMatchingNode(
        actorOnDefendingSide ? defendingNodes : attackingNodes,
        targetActorId,
        targetActorName,
        actorPreferredRole
      );
      const partnerNode = findMatchingNode(
        attackingNodes,
        ev?.animationCue?.partnerPlayerId || ev?.secondaryPlayerId,
        ev?.animationCue?.partnerPlayerName || ev?.secondaryPlayerName,
        'MID'
      );
      const keeperNode =
        defendingNodes.find((n) => !n.isSentOff && n.role === 'GK') ??
        defendingNodes.find((n) => !n.isSentOff) ??
        defendingNodes[0];

      let homeSurge = isHomeAttacking ? 0.45 : -0.35;
      let awaySurge = !isHomeAttacking ? 0.45 : -0.35;

      if (
        evType === 'GOAL_OPEN_PLAY' ||
        evType === 'GOAL_SET_PIECE' ||
        evType === 'BIG_CHANCE_SAVED'
      ) {
        homeSurge = isHomeAttacking ? 0.85 : -0.65;
        awaySurge = !isHomeAttacking ? 0.85 : -0.65;
      } else if (
        evType === 'KICKOFF' ||
        evType === 'HALFTIME' ||
        evType === 'FULLTIME'
      ) {
        homeSurge = 0;
        awaySurge = 0;
      }

      const goalTarget: Vec2 = isHomeAttacking
        ? { x: 391, y: 105 + Math.sin(sim.clockSec * 2.1) * 10 }
        : { x: 9, y: 105 + Math.cos(sim.clockSec * 2.1) * 10 };

      let ballStart: Vec2 = { x: partnerNode.x, y: partnerNode.y };
      let ballEnd: Vec2 = { x: actorNode.x, y: actorNode.y };
      let controlOffsetY = isLofted ? -36 : (actorNode.y - partnerNode.y) * 0.25;
      let ballProgress = easeInOutCubic(p);
      let maxArcHeight = isLofted ? 1.0 : 0.15;

      if (evType === 'GOAL_OPEN_PLAY' || evType === 'GOAL_SET_PIECE') {
        if (p < 0.52) {
          const subT = easeInOutCubic(p / 0.52);
          ballStart =
            evType === 'GOAL_SET_PIECE'
              ? { x: isHomeAttacking ? 384 : 16, y: 16 }
              : { x: partnerNode.x, y: partnerNode.y };
          ballEnd = {
            x: isHomeAttacking ? 336 : 64,
            y: 105 + (actorNode.slotIndex % 2 === 0 ? -16 : 16),
          };
          ballProgress = subT;
          maxArcHeight = isLofted ? 1.0 : 0.2;
        } else {
          const subT = easeInOutCubic((p - 0.52) / 0.48);
          ballStart = {
            x: isHomeAttacking ? 336 : 64,
            y: 105 + (actorNode.slotIndex % 2 === 0 ? -16 : 16),
          };
          ballEnd = goalTarget;
          controlOffsetY = -8;
          ballProgress = subT;
          maxArcHeight = 0.25;
        }
      } else if (evType === 'BIG_CHANCE_SAVED') {
        if (p < 0.62) {
          const subT = easeInOutCubic(p / 0.62);
          ballStart = { x: actorNode.x, y: actorNode.y };
          ballEnd = { x: isHomeAttacking ? 382 : 18, y: 98 };
          ballProgress = subT;
          maxArcHeight = 0.3;
        } else {
          const subT = easeInOutCubic((p - 0.62) / 0.38);
          ballStart = { x: isHomeAttacking ? 382 : 18, y: 98 };
          ballEnd = { x: isHomeAttacking ? 348 : 52, y: 24 };
          controlOffsetY = -22;
          ballProgress = subT;
          maxArcHeight = 0.75;
        }
      } else if (
        evType === 'KICKOFF' ||
        evType === 'HALFTIME' ||
        evType === 'FULLTIME'
      ) {
        ballStart = { x: 200, y: 105 };
        ballEnd = {
          x: 200 + attackDir * 28,
          y: 105 + Math.sin(sim.clockSec * 2) * 14,
        };
        maxArcHeight = 0.05;
      } else {
        const activeCandidates = attackingNodes.filter(
          (n) => !n.isSentOff && n.role !== 'GK'
        );
        const thirdNode =
          activeCandidates[
            (actorNode.slotIndex + 2) % Math.max(1, activeCandidates.length)
          ] || actorNode;
        if (p < 0.5) {
          ballStart = { x: partnerNode.x, y: partnerNode.y };
          ballEnd = { x: actorNode.x, y: actorNode.y };
          ballProgress = easeInOutCubic(p * 2);
        } else {
          ballStart = { x: actorNode.x, y: actorNode.y };
          ballEnd = { x: thirdNode.x, y: thirdNode.y };
          ballProgress = easeInOutCubic((p - 0.5) * 2);
        }
      }

      const controlPt: Vec2 = {
        x: (ballStart.x + ballEnd.x) * 0.5,
        y: Math.max(
          8,
          Math.min(202, (ballStart.y + ballEnd.y) * 0.5 + controlOffsetY)
        ),
      };
      const curBall = evalQuadraticBezier(
        ballStart,
        controlPt,
        ballEnd,
        ballProgress
      );
      sim.ballPos = curBall;
      const ballElevation =
        4 * ballProgress * (1 - ballProgress) * maxArcHeight;

      const physicsSubSteps = Math.max(1, Math.round(speedMult));
      const subStepDt = baseDt;
      const homeActiveCount = sim.homeNodes.filter((n) => !n.isSentOff).length;
      const awayActiveCount = sim.awayNodes.filter((n) => !n.isSentOff).length;

      const updateTeamPhysics = (
        nodes: SimPlayerNode[],
        isHome: boolean,
        phil: string,
        surge: number,
        activeCount: number
      ) => {
        const isTeamAttacking = isHome === isHomeAttacking;
        const philLower = (phil || '').toLowerCase();
        const fatigueScale = currentMinute >= 75 ? 0.84 : 1.0;

        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];

          // Pemain kartu merah ditarik keluar ke luar garis lapangan
          if (node.isSentOff) {
            node.x = 200;
            node.y = 207;
            continue;
          }

          if (node.subEntryTimer > 0) {
            node.subEntryTimer = Math.max(
              0,
              node.subEntryTimer - baseDt * speedMult
            );
          }

          const base = computeTacticalTargetPoint({
            normX: node.targetNormX,
            normY: node.targetNormY,
            role: node.role,
            philosophy: phil,
            isHome,
            attackSurge: surge,
            activePlayerCount: activeCount,
          });
          const swayX = Math.sin(sim.clockSec * 1.65 + node.phase) * 3.0;
          const swayY = Math.cos(sim.clockSec * 1.3 + node.phase * 1.25) * 3.4;

          let targetX = base.x + swayX;
          let targetY = base.y + swayY;

          if (node.role === 'GK') {
            targetY = 105 + Math.max(-16, Math.min(16, (curBall.y - 105) * 0.35));
            if (
              !isTeamAttacking &&
              (evType === 'BIG_CHANCE_SAVED' ||
                evType === 'GOAL_OPEN_PLAY' ||
                evType === 'GOAL_SET_PIECE') &&
              p > 0.45
            ) {
              targetY = 105 + (curBall.y < 105 ? -15 : 15);
            }
          }

          if (isTeamAttacking && node.playerId === actorNode.playerId) {
            if (pattern === 'DRIBBLE_SOLO_RUN') {
              const zigZag = Math.sin(p * Math.PI * 3) * 14;
              targetX = base.x + attackDir * (38 * p * fatigueScale);
              targetY = Math.max(20, Math.min(190, base.y + zigZag));
            } else if (
              pattern === 'THROUGH_BALL_1V1' ||
              pattern === 'COUNTER_SPRINT'
            ) {
              targetX = Math.max(
                26,
                Math.min(374, base.x + attackDir * (52 * p * fatigueScale))
              );
            } else if (
              pattern === 'WING_CROSS_HEADER' ||
              evType === 'GOAL_SET_PIECE'
            ) {
              targetX = isHome ? 336 : 64;
              targetY = 105 + (i % 2 === 0 ? -12 : 12);
            } else if (pattern === 'LONG_SHOT_THUNDERBOLT') {
              targetX = isHome ? 298 : 102;
              targetY = 105 + Math.sin(p * Math.PI) * 18;
            }
          }

          if (isTeamAttacking && node.playerId === partnerNode.playerId) {
            if (pattern === 'WING_CROSS_HEADER') {
              targetX = isHome ? 355 : 45;
              targetY = ev?.animationCue?.zone === 'RIGHT_FLANK' ? 190 : 20;
            } else if (pattern === 'TIKI_TAKA_ONE_TWO') {
              targetX = actorNode.x - attackDir * 22;
              targetY = Math.max(20, Math.min(190, actorNode.y + 18));
            }
          }

          if (!isTeamAttacking && node.role !== 'GK') {
            const distToBall = Math.hypot(curBall.x - node.x, curBall.y - node.y);
            const pressRadius = philLower.includes('gegenpressing') ? 112 : 66;
            if (distToBall < pressRadius) {
              const pull = philLower.includes('gegenpressing') ? 0.32 : 0.16;
              targetX += (curBall.x - targetX) * pull;
              targetY += (curBall.y - targetY) * pull;
            }
          }

          const stiffness = 12.2;
          const damping = 5.6;
          for (let step = 0; step < physicsSubSteps; step++) {
            const ax = (targetX - node.x) * stiffness - node.vx * damping;
            const ay = (targetY - node.y) * stiffness - node.vy * damping;
            node.vx += ax * subStepDt;
            node.vy += ay * subStepDt;
            node.x += node.vx * subStepDt;
            node.y += node.vy * subStepDt;
          }
        }
      };

      updateTeamPhysics(
        sim.homeNodes,
        true,
        activeTactics.homePhil,
        homeSurge,
        homeActiveCount
      );
      updateTeamPhysics(
        sim.awayNodes,
        false,
        activeTactics.awayPhil,
        awaySurge,
        awayActiveCount
      );

      // Gaya Tolak Jarak Dekat (Pairwise Soft Separation >= 13.5px) agar lingkaran tidak bertumpuk
      const allActiveNodes = [...sim.homeNodes, ...sim.awayNodes].filter(
        (n) => !n.isSentOff
      );
      const minSeparation = 13.5;
      for (let i = 0; i < allActiveNodes.length; i++) {
        for (let j = i + 1; j < allActiveNodes.length; j++) {
          const a = allActiveNodes[i];
          const b = allActiveNodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.01 && dist < minSeparation) {
            const push = (minSeparation - dist) * 0.35;
            const nx = dx / dist;
            const ny = dy / dist;
            if (a.role !== 'GK') {
              a.x = Math.max(14, Math.min(386, a.x - nx * push));
              a.y = Math.max(12, Math.min(198, a.y - ny * push));
            }
            if (b.role !== 'GK') {
              b.x = Math.max(14, Math.min(386, b.x + nx * push));
              b.y = Math.max(12, Math.min(198, b.y + ny * push));
            }
          }
        }
      }

      // Render langsung ke atribut SVG DOM setelah pemisahan anti-tumpuk
      sim.homeNodes.forEach((node, idx) => {
        const gEl = homeNodeRefs.current[idx];
        if (!gEl) return;
        gEl.setAttribute(
          'transform',
          `translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`
        );
        gEl.style.opacity = node.isSentOff ? '0.22' : '1';
      });

      sim.awayNodes.forEach((node, idx) => {
        const gEl = awayNodeRefs.current[idx];
        if (!gEl) return;
        gEl.setAttribute(
          'transform',
          `translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`
        );
        gEl.style.opacity = node.isSentOff ? '0.22' : '1';
      });

      if (ballGroupRef.current) {
        const scale = 1 + ballElevation * 0.42;
        ballGroupRef.current.setAttribute(
          'transform',
          `translate(${curBall.x.toFixed(1)}, ${(curBall.y - ballElevation * 11).toFixed(1)}) scale(${scale.toFixed(2)})`
        );
      }
      if (ballShadowRef.current) {
        ballShadowRef.current.setAttribute('cx', curBall.x.toFixed(1));
        ballShadowRef.current.setAttribute('cy', (curBall.y + 3.5).toFixed(1));
        ballShadowRef.current.setAttribute(
          'rx',
          (3.6 + ballElevation * 2.2).toFixed(1)
        );
        ballShadowRef.current.setAttribute(
          'opacity',
          (0.45 - ballElevation * 0.22).toFixed(2)
        );
      }
      if (ballTrailRef.current) {
        ballTrailRef.current.setAttribute(
          'd',
          `M ${ballStart.x.toFixed(1)} ${ballStart.y.toFixed(1)} Q ${controlPt.x.toFixed(1)} ${controlPt.y.toFixed(1)} ${curBall.x.toFixed(1)} ${curBall.y.toFixed(1)}`
        );
      }
      if (actionHaloRef.current) {
        const haloTarget =
          evType === 'BIG_CHANCE_SAVED' ? keeperNode : actorNode;
        actionHaloRef.current.setAttribute('cx', haloTarget.x.toFixed(1));
        actionHaloRef.current.setAttribute('cy', haloTarget.y.toFixed(1));
        actionHaloRef.current.setAttribute(
          'r',
          (10.5 + Math.sin(sim.clockSec * 9) * 2.5).toFixed(1)
        );
      }
      if (activeActorLabelRef.current && activeActorTextRef.current) {
        if (!showPlayerNames) {
          activeActorLabelRef.current.style.display = 'none';
        } else {
          activeActorLabelRef.current.style.display = 'block';
          const labelTarget =
            evType === 'BIG_CHANCE_SAVED' ? keeperNode : actorNode;
          const labelStr =
            evType === 'BIG_CHANCE_SAVED'
              ? `${getShortName(ev?.animationCue?.goalkeeperName || labelTarget.fullName, labelTarget.shirtNumber)} · kiper`
              : `${labelTarget.shortName} · ${labelTarget.roleLabelId}`;

          activeActorLabelRef.current.setAttribute(
            'transform',
            `translate(${labelTarget.x.toFixed(1)}, ${Math.min(204, labelTarget.y + 15).toFixed(1)})`
          );
          activeActorTextRef.current.textContent = labelStr;
        }
      }

      rafId = window.requestAnimationFrame(stepFrame);
    };

    rafId = window.requestAnimationFrame(stepFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isPaused,
    playbackSpeed,
    latestEvent,
    homePossession,
    currentMinute,
    activeTactics,
    showPlayerNames,
  ]);

  return (
    <div
      className={`w-full ${isExpandedView ? 'h-60 sm:h-72' : 'h-40 sm:h-48'} relative rounded-xl overflow-hidden border border-emerald-900/70 bg-emerald-950 shadow-inner select-none`}
    >
      <div className="absolute top-1.5 left-2 right-2 z-10 flex items-center justify-between pointer-events-none text-[10px] font-semibold">
        <span
          style={
            homeKit
              ? {
                  backgroundColor: homeKit.bgHex,
                  color: homeKit.textHex,
                  borderColor: homeKit.trimHex,
                }
              : undefined
          }
          className={`px-2 py-0.5 rounded border truncate max-w-[46%] shadow-sm ${
            homeKit ? '' : 'bg-sky-950/85 text-sky-200 border-sky-700/50'
          }`}
        >
          {homeClubName} · {activeTactics.homeForm} ({activeTactics.homePhil})
        </span>
        <span
          style={
            awayKit
              ? {
                  backgroundColor: awayKit.bgHex,
                  color: awayKit.textHex,
                  borderColor: awayKit.trimHex,
                }
              : undefined
          }
          className={`px-2 py-0.5 rounded border truncate max-w-[46%] shadow-sm ${
            awayKit ? '' : 'bg-amber-950/85 text-amber-200 border-amber-700/50'
          }`}
        >
          {awayClubName}
          {awayKit?.isUsingAwayKit ? ' (Tandang)' : ''} · {activeTactics.awayForm} ({activeTactics.awayPhil})
        </span>
      </div>

      {activeTactics.recentCoachShiftBanner && (
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-indigo-950/90 border border-indigo-400/50 text-[10px] font-bold text-indigo-200 whitespace-nowrap shadow">
          Perubahan Pelatih: {activeTactics.recentCoachShiftBanner}
        </div>
      )}

      {overlayBadge.tone && !activeTactics.recentCoachShiftBanner && (
        <div
          className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide whitespace-nowrap shadow ${
            overlayBadge.tone === 'GOAL'
              ? 'bg-emerald-500 text-slate-950'
              : overlayBadge.tone === 'SAVE'
                ? 'bg-cyan-400 text-slate-950'
                : overlayBadge.tone === 'CARD'
                  ? 'bg-rose-500 text-white'
                  : overlayBadge.tone === 'SUB'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900/90 text-slate-100 border border-slate-600'
          }`}
        >
          {overlayBadge.text}
        </div>
      )}

      <svg
        viewBox="0 0 400 210"
        preserveAspectRatio={isExpandedView ? 'xMidYMid meet' : 'none'}
        className="w-full h-full block"
      >
        <defs>
          <pattern
            id="pitchStripes"
            width="40"
            height="210"
            patternUnits="userSpaceOnUse"
          >
            <rect x="0" y="0" width="20" height="210" fill="#065f46" />
            <rect x="20" y="0" width="20" height="210" fill="#047857" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="400" height="210" fill="url(#pitchStripes)" />
        <rect
          x="12"
          y="10"
          width="376"
          height="190"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
        />
        <line
          x1="200"
          y1="10"
          x2="200"
          y2="200"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
        />
        <circle
          cx="200"
          cy="105"
          r="26"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
        />
        <circle cx="200" cy="105" r="2.2" fill="rgba(255,255,255,0.65)" />

        <rect
          x="12"
          y="55"
          width="54"
          height="100"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.3"
        />
        <rect
          x="12"
          y="78"
          width="20"
          height="54"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
        />
        <rect
          x="5"
          y="91"
          width="7"
          height="28"
          fill="rgba(255,255,255,0.22)"
          stroke="#ffffff"
          strokeWidth="1.4"
        />

        <rect
          x="334"
          y="55"
          width="54"
          height="100"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.3"
        />
        <rect
          x="368"
          y="78"
          width="20"
          height="54"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
        />
        <rect
          x="388"
          y="91"
          width="7"
          height="28"
          fill="rgba(255,255,255,0.22)"
          stroke="#ffffff"
          strokeWidth="1.4"
        />

        <path
          ref={ballTrailRef}
          d="M 200 105 Q 200 105 200 105"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />

        <circle
          ref={actionHaloRef}
          cx="200"
          cy="105"
          r="11"
          fill="none"
          stroke="#fde047"
          strokeWidth="1.6"
          opacity="0.85"
        />

        {Array.from({ length: 11 }, (_, idx) => {
          const isGk = idx === 0;
          const fillHex = isGk
            ? homeKit?.accentHex ?? '#0284c7'
            : homeKit?.bgHex ?? '#2563eb';
          const strokeHex = isGk
            ? homeKit?.bgHex ?? '#ffffff'
            : homeKit?.trimHex ?? '#ffffff';
          const numberHex = isGk
            ? homeKit
              ? getReadableTextOnColor(homeKit.accentHex)
              : '#ffffff'
            : homeKit?.textHex ?? '#ffffff';
          return (
            <g
              key={`home-node-${idx}`}
              ref={(el) => {
                homeNodeRefs.current[idx] = el;
              }}
              transform="translate(100, 105)"
            >
              <circle
                r="7.5"
                fill={fillHex}
                stroke={strokeHex}
                strokeWidth="1.6"
              />
              <text
                y="2.7"
                textAnchor="middle"
                fill={numberHex}
                fontSize="7.5"
                fontWeight="bold"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        {Array.from({ length: 11 }, (_, idx) => {
          const isGk = idx === 0;
          const fillHex = isGk
            ? awayKit?.accentHex ?? '#d97706'
            : awayKit?.bgHex ?? '#dc2626';
          const strokeHex = isGk
            ? awayKit?.bgHex ?? '#ffffff'
            : awayKit?.trimHex ?? '#ffffff';
          const numberHex = isGk
            ? awayKit
              ? getReadableTextOnColor(awayKit.accentHex)
              : '#ffffff'
            : awayKit?.textHex ?? '#ffffff';
          return (
            <g
              key={`away-node-${idx}`}
              ref={(el) => {
                awayNodeRefs.current[idx] = el;
              }}
              transform="translate(300, 105)"
            >
              <circle
                r="7.5"
                fill={fillHex}
                stroke={strokeHex}
                strokeWidth="1.6"
              />
              <text
                y="2.7"
                textAnchor="middle"
                fill={numberHex}
                fontSize="7.5"
                fontWeight="bold"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        <g ref={activeActorLabelRef} transform="translate(200, 120)">
          <rect
            x="-58"
            y="-6"
            width="116"
            height="11"
            rx="3"
            fill="rgba(2, 6, 23, 0.82)"
          />
          <text
            ref={activeActorTextRef}
            y="2.2"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="6.8"
            fontWeight="bold"
          />
        </g>

        <ellipse
          ref={ballShadowRef}
          cx="200"
          cy="108.5"
          rx="4"
          ry="2.2"
          fill="#020617"
          opacity="0.4"
        />

        <g ref={ballGroupRef} transform="translate(200, 105)">
          <circle
            r="4.2"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="1.3"
          />
          <circle cx="-1" cy="-1" r="1.2" fill="#0f172a" />
        </g>
      </svg>
    </div>
  );
};
