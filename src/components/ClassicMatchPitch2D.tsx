import React, { useEffect, useMemo, useRef, useState } from 'react';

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
  stamina?: number;
}

export interface PitchAnimationCue {
  pattern?: string;
  actorPlayerId?: string;
  actorPlayerName?: string;
  partnerPlayerId?: string;
  partnerPlayerName?: string;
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
  animationCue?: PitchAnimationCue;
}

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
  homeLineup?: PitchPlayerInfo[];
  awayLineup?: PitchPlayerInfo[];
  visibleEvents: PitchTimelineEvent[];
  latestEvent: PitchTimelineEvent | null;
  currentMinute?: number;
  isPaused?: boolean;
  playbackSpeed?: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface SimPlayerNode {
  slotIndex: number;
  playerId: string;
  shortName: string;
  shirtNumber: number;
  role: 'GK' | 'DEF' | 'MID' | 'FWD';
  stamina: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  isSentOff: boolean;
}

// Koordinat normalisasi [0..1] untuk sisi Kiri (Home: GK di kiri -> FWD di kanan)
// Untuk Away, sumbu X dicerminkan (1 - x) dan sumbu Y dicerminkan (1 - y)
const FORMATION_TEMPLATES: Record<
  string,
  Array<{ x: number; y: number; role: 'GK' | 'DEF' | 'MID' | 'FWD' }>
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

function getShortName(fullName?: string, fallbackNum = 1): string {
  if (!fullName) return `#${fallbackNum}`;
  const parts = fullName.trim().split(/\s+/);
  const last = parts[parts.length - 1] || fullName;
  return last.length > 10 ? `${last.slice(0, 9)}.` : last;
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
 * Menghitung posisi dasar pemain di lapangan (400 x 210)
 * dengan modifikasi dinamis berdasarkan filosofi/taktik dan fase serangan
 */
function getTacticalSlotCoordinate(
  formation: string,
  philosophy: string,
  slotIndex: number,
  isHome: boolean,
  attackShiftNorm: number // -1 (bertahan dalam) sampai +1 (menyerang penuh)
): Vec2 {
  const template =
    FORMATION_TEMPLATES[normalizeFormationKey(formation)] ||
    FORMATION_TEMPLATES['4-3-3'];
  const slot = template[slotIndex] || template[0];

  let nx = slot.x;
  let ny = slot.y;

  const phil = (philosophy || '').toLowerCase();

  if (slot.role !== 'GK') {
    // 1. Modifikasi Bentuk berdasarkan Taktik/Filosofi
    if (phil.includes('park the bus') || phil.includes('catenaccio')) {
      nx = nx * 0.76 + 0.03; // Blok rendah rapat di area pertahanan
      ny = 0.5 + (ny - 0.5) * 0.84; // Lebih kompak secara horizontal
    } else if (phil.includes('high-line') || phil.includes('gegenpressing')) {
      nx = Math.min(0.84, nx + 0.09); // Garis pertahanan dan pressing maju tinggi
    } else if (phil.includes('wing play')) {
      if (ny < 0.35) ny = Math.max(0.08, ny - 0.06);
      if (ny > 0.65) ny = Math.min(0.92, ny + 0.06);
    } else if (phil.includes('tiki-taka') || phil.includes('overload')) {
      ny = 0.5 + (ny - 0.5) * 0.88; // Jarak antarpemain rapat untuk segitiga operan
    } else if (phil.includes('long ball') || phil.includes('counter')) {
      if (slot.role === 'FWD') nx = Math.min(0.86, nx + 0.06);
      if (slot.role === 'DEF') nx = Math.max(0.16, nx - 0.03);
    }

    // 2. Pergeseran Kolektif Maju-Mundur sesuai Aliran Bola
    const surgeFactor =
      slot.role === 'DEF' ? 0.08 : slot.role === 'MID' ? 0.13 : 0.15;
    nx = Math.max(0.13, Math.min(0.91, nx + attackShiftNorm * surgeFactor));
  }

  // Konversi ke koordinat SVG 400 x 210 (margin lapangan x: 14..386, y: 12..198)
  const finalNormX = isHome ? nx : 1 - nx;
  const finalNormY = isHome ? ny : 1 - ny;

  return {
    x: 14 + finalNormX * 372,
    y: 12 + finalNormY * 186,
  };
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
  homeLineup = [],
  awayLineup = [],
  visibleEvents,
  latestEvent,
  currentMinute = 1,
  isPaused = false,
  playbackSpeed = 1,
}) => {
  // Deteksi formasi & taktik terkini (termasuk perubahan pelatih di tengah pertandingan)
  const activeTactics = useMemo(() => {
    let hForm = normalizeFormationKey(homeFormation);
    let aForm = normalizeFormationKey(awayFormation);
    let hPhil = homePhilosophy;
    let aPhil = awayPhilosophy;
    let recentCoachShiftBanner: string | null = null;

    for (let i = 0; i < visibleEvents.length; i++) {
      const ev = visibleEvents[i];
      const evType = ev.type || ev.kind || 'FLOW';
      if (evType === 'TACTICAL_SHIFT') {
        const nextForm = ev.newFormation
          ? normalizeFormationKey(ev.newFormation)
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
          recentCoachShiftBanner = `${teamLabel} → ${nextForm ?? ''}${ev.newPhilosophy ? ` (${ev.newPhilosophy})` : ''}`;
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

  // Lacak pergantian pemain & kartu merah dari histori komentar
  const activeRosterState = useMemo(() => {
    const homeSlots = Array.from({ length: 11 }, (_, idx) => {
      const p = homeLineup[idx];
      return {
        id: p?.id || `home_${idx}`,
        name: getShortName(p?.name, idx + 1),
        stamina: p?.stamina ?? 90,
      };
    });
    const awaySlots = Array.from({ length: 11 }, (_, idx) => {
      const p = awayLineup[idx];
      return {
        id: p?.id || `away_${idx}`,
        name: getShortName(p?.name, idx + 1),
        stamina: p?.stamina ?? 90,
      };
    });

    const sentOffIds = new Set<string>();

    for (const ev of visibleEvents) {
      const evType = ev.type || ev.kind || 'FLOW';
      if (
        (evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB') &&
        ev.playerOutId &&
        ev.playerInId
      ) {
        const targetList = ev.side === 'HOME' ? homeSlots : awaySlots;
        const slotIdx = targetList.findIndex((s) => s.id === ev.playerOutId);
        if (slotIdx !== -1) {
          targetList[slotIdx] = {
            id: ev.playerInId,
            name: getShortName(
              ev.playerInName || ev.animationCue?.partnerPlayerName,
              slotIdx + 1
            ),
            stamina: 98,
          };
        }
      }
      if (evType === 'RED_CARD' && ev.animationCue?.actorPlayerId) {
        sentOffIds.add(ev.animationCue.actorPlayerId);
      }
    }

    return { homeSlots, awaySlots, sentOffIds };
  }, [homeLineup, awayLineup, visibleEvents]);

  // Refs untuk manipulasi langsung DOM SVG pada 60fps tanpa membebani React
  const homeNodeRefs = useRef<Array<SVGGElement | null>>([]);
  const awayNodeRefs = useRef<Array<SVGGElement | null>>([]);
  const ballGroupRef = useRef<SVGGElement | null>(null);
  const ballShadowRef = useRef<SVGEllipseElement | null>(null);
  const ballCircleRef = useRef<SVGCircleElement | null>(null);
  const ballTrailRef = useRef<SVGPathElement | null>(null);
  const actionHaloRef = useRef<SVGCircleElement | null>(null);
  const activeActorLabelRef = useRef<SVGGElement | null>(null);
  const activeActorTextRef = useRef<SVGTextElement | null>(null);

  // State simulasi fisika internal di dalam ref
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
      const start = getTacticalSlotCoordinate(
        homeFormation,
        homePhilosophy,
        i,
        true,
        0
      );
      return {
        slotIndex: i,
        playerId: `home_${i}`,
        shortName: `#${i + 1}`,
        shirtNumber: i + 1,
        role: i === 0 ? 'GK' : i <= 4 ? 'DEF' : i <= 7 ? 'MID' : 'FWD',
        stamina: 90,
        x: start.x,
        y: start.y,
        vx: 0,
        vy: 0,
        phase: i * 0.9,
        isSentOff: false,
      };
    }),
    awayNodes: Array.from({ length: 11 }, (_, i) => {
      const start = getTacticalSlotCoordinate(
        awayFormation,
        awayPhilosophy,
        i,
        false,
        0
      );
      return {
        slotIndex: i,
        playerId: `away_${i}`,
        shortName: `#${i + 1}`,
        shirtNumber: i + 1,
        role: i === 0 ? 'GK' : i <= 4 ? 'DEF' : i <= 7 ? 'MID' : 'FWD',
        stamina: 90,
        x: start.x,
        y: start.y,
        vx: 0,
        vy: 0,
        phase: i * 1.1 + 0.4,
        isSentOff: false,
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

  // Sinkronkan identitas pemain ke simRef saat roster/pergantian berubah
  useEffect(() => {
    const sim = simRef.current;
    const hTemplate =
      FORMATION_TEMPLATES[activeTactics.homeForm] || FORMATION_TEMPLATES['4-3-3'];
    const aTemplate =
      FORMATION_TEMPLATES[activeTactics.awayForm] || FORMATION_TEMPLATES['4-3-3'];

    activeRosterState.homeSlots.forEach((slot, idx) => {
      if (sim.homeNodes[idx]) {
        sim.homeNodes[idx].playerId = slot.id;
        sim.homeNodes[idx].shortName = slot.name;
        sim.homeNodes[idx].stamina = slot.stamina;
        sim.homeNodes[idx].role = hTemplate[idx]?.role || 'MID';
        sim.homeNodes[idx].isSentOff =
          activeRosterState.sentOffIds.has(slot.id) ||
          (homeRedCards > 0 && idx === 10);
      }
    });

    activeRosterState.awaySlots.forEach((slot, idx) => {
      if (sim.awayNodes[idx]) {
        sim.awayNodes[idx].playerId = slot.id;
        sim.awayNodes[idx].shortName = slot.name;
        sim.awayNodes[idx].stamina = slot.stamina;
        sim.awayNodes[idx].role = aTemplate[idx]?.role || 'MID';
        sim.awayNodes[idx].isSentOff =
          activeRosterState.sentOffIds.has(slot.id) ||
          (awayRedCards > 0 && idx === 10);
      }
    });
  }, [activeRosterState, activeTactics, homeRedCards, awayRedCards]);

  // Reset siklus koreografi setiap kali baris komentar baru muncul
  useEffect(() => {
    if (!latestEvent) return;
    const evType = latestEvent.type || latestEvent.kind || 'FLOW';
    const key = `${latestEvent.key ?? latestEvent.id ?? latestEvent.minute}_${evType}_${latestEvent.commentaryText?.slice(0, 18) ?? ''}`;
    if (simRef.current.lastEventKey === key) return;

    simRef.current.lastEventKey = key;
    simRef.current.eventProgress = 0;

    const actorLabel =
      latestEvent.animationCue?.actorPlayerName ||
      latestEvent.playerInName ||
      '';
    simRef.current.activeBallHolderLabel = actorLabel
      ? getShortName(actorLabel, 9)
      : '';

    if (evType === 'GOAL_OPEN_PLAY' || evType === 'GOAL_SET_PIECE') {
      setOverlayBadge({
        text: `GOL! ${getShortName(latestEvent.animationCue?.actorPlayerName, 9)}`,
        tone: 'GOAL',
      });
    } else if (evType === 'BIG_CHANCE_SAVED') {
      setOverlayBadge({
        text: `TEPIAN KIPER! ${getShortName(latestEvent.animationCue?.goalkeeperName, 1)}`,
        tone: 'SAVE',
      });
    } else if (evType === 'RED_CARD') {
      setOverlayBadge({
        text: `KARTU MERAH • ${getShortName(latestEvent.animationCue?.actorPlayerName, 4)}`,
        tone: 'CARD',
      });
    } else if (evType === 'YELLOW_CARD') {
      setOverlayBadge({
        text: `KARTU KUNING • ${getShortName(latestEvent.animationCue?.actorPlayerName, 4)}`,
        tone: 'CARD',
      });
    } else if (evType === 'TACTICAL_SHIFT') {
      setOverlayBadge({
        text: `UBAH SKEMA → ${latestEvent.newFormation ? normalizeFormationKey(latestEvent.newFormation) : ''}`,
        tone: 'TACTICS',
      });
    } else if (evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB') {
      setOverlayBadge({
        text: 'PERGANTIAN PEMAIN',
        tone: 'SUB',
      });
    } else {
      setOverlayBadge({ text: '', tone: null });
    }
  }, [latestEvent]);

  // Loop Animasi Fisika 60fps
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const stepFrame = (now: number) => {
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const sim = simRef.current;
      if (!isPaused) {
        sim.clockSec += dt;
        const speedFactor = playbackSpeed >= 2 ? 1.65 : 1.0;
        sim.eventProgress = Math.min(1, sim.eventProgress + dt * 0.68 * speedFactor);
      }

      const p = sim.eventProgress;
      const ev = latestEvent;
      const evSide =
        ev?.side === 'HOME' || ev?.side === 'AWAY'
          ? ev.side
          : homePossession >= 50
            ? 'HOME'
            : 'AWAY';
      const isHomeAttacking = evSide === 'HOME';
      const attackDir = isHomeAttacking ? 1 : -1;

      const pattern = ev?.animationCue?.pattern || 'MIDFIELD_BUILDUP';
      const evType = ev?.type || ev?.kind || 'FLOW';
      const isLofted = Boolean(
        ev?.animationCue?.isLoftedBall ||
          pattern === 'WING_CROSS_HEADER' ||
          pattern === 'SET_PIECE_AERIAL' ||
          evType === 'GOAL_SET_PIECE'
      );

      // Cari node aktor utama & partner berdasarkan ID dari komentar
      const attackingNodes = isHomeAttacking ? sim.homeNodes : sim.awayNodes;
      const defendingNodes = isHomeAttacking ? sim.awayNodes : sim.homeNodes;

      const findNodeByIdOrRole = (
        nodes: SimPlayerNode[],
        targetId: string | undefined,
        fallbackSlot: number
      ) => {
        if (targetId) {
          const found = nodes.find((n) => n.playerId === targetId);
          if (found) return found;
        }
        return nodes[fallbackSlot] || nodes[9];
      };

      const actorNode = findNodeByIdOrRole(
        attackingNodes,
        ev?.animationCue?.actorPlayerId,
        9
      );
      const partnerNode = findNodeByIdOrRole(
        attackingNodes,
        ev?.animationCue?.partnerPlayerId,
        7
      );
      const keeperNode = defendingNodes[0];

      // 1. Tentukan Dorongan Formasi Kolektif (-1..+1)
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

      // 2. Hitung Lintasan Bola Kurva Bezier (P0 -> Control -> P2) + Ketinggian Z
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
          // Fase 1: Umpan / Crossing menuju pencetak gol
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
          // Fase 2: Tembakan / Sundulan keras menghujam ke dalam jala gawang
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
          // Bola memantul keluar setelah ditepis kiper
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
        // Komentar alur permainan: operan segitiga dinamis antar gelandang & penyerang
        const thirdNode =
          attackingNodes[(actorNode.slotIndex + 2) % attackingNodes.length] ||
          actorNode;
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

      // Ketinggian bola (parabola 0..1) untuk efek bayangan melambung
      const ballElevation =
        4 * ballProgress * (1 - ballProgress) * maxArcHeight;

      // 3. Perbarui Fisika Pegas & Gerak Individu 22 Pemain
      const updateTeamPhysics = (
        nodes: SimPlayerNode[],
        isHome: boolean,
        form: string,
        phil: string,
        surge: number
      ) => {
        const isTeamAttacking = isHome === isHomeAttacking;
        const philLower = (phil || '').toLowerCase();
        const fatigueScale = currentMinute >= 75 ? 0.82 : 1.0;

        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const base = getTacticalSlotCoordinate(form, phil, i, isHome, surge);

          // Gerak ayunan organik lembut agar pemain terlihat hidup bernapas & menjaga posisi
          const swayX = Math.sin(sim.clockSec * 1.7 + node.phase) * 3.2;
          const swayY = Math.cos(sim.clockSec * 1.35 + node.phase * 1.3) * 3.6;

          let targetX = base.x + swayX;
          let targetY = base.y + swayY;

          // A. Kiper melompat di garis gawang saat ada tembakan/penyelamatan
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

          // B. Koreografi Khusus Aktor Utama & Partner sesuai Narasi Komentator
          if (isTeamAttacking && node.playerId === actorNode.playerId) {
            if (pattern === 'DRIBBLE_SOLO_RUN') {
              // Meliuk zig-zag menembus pertahanan
              const zigZag = Math.sin(p * Math.PI * 3) * 14;
              targetX = base.x + attackDir * (38 * p * fatigueScale);
              targetY = Math.max(20, Math.min(190, base.y + zigZag));
            } else if (
              pattern === 'THROUGH_BALL_1V1' ||
              pattern === 'COUNTER_SPRINT'
            ) {
              // Sprint vertikal cepat membelah garis bek
              targetX = Math.max(
                26,
                Math.min(374, base.x + attackDir * (52 * p * fatigueScale))
              );
            } else if (
              pattern === 'WING_CROSS_HEADER' ||
              evType === 'GOAL_SET_PIECE'
            ) {
              // Striker memotong masuk ke titik penalti menyambut umpan silang
              targetX = isHome ? 336 : 64;
              targetY = 105 + (i % 2 === 0 ? -12 : 12);
            } else if (pattern === 'LONG_SHOT_THUNDERBOLT') {
              // Bergeser mencari ruang tembak di depan kotak penalti
              targetX = isHome ? 298 : 102;
              targetY = 105 + Math.sin(p * Math.PI) * 18;
            }
          }

          if (isTeamAttacking && node.playerId === partnerNode.playerId) {
            if (pattern === 'WING_CROSS_HEADER') {
              // Pemain sayap overlap menyisir garis tepi
              targetX = isHome ? 355 : 45;
              targetY = ev?.animationCue?.zone === 'RIGHT_FLANK' ? 190 : 20;
            } else if (pattern === 'TIKI_TAKA_ONE_TWO') {
              // Merapat membentuk segitiga operan satu-dua
              targetX = actorNode.x - attackDir * 22;
              targetY = Math.max(20, Math.min(190, actorNode.y + 18));
            }
          }

          // C. Perilaku Pressing Lawan (Gegenpressing mengerubungi pembawa bola)
          if (!isTeamAttacking && node.role !== 'GK') {
            const distToBall = Math.hypot(curBall.x - node.x, curBall.y - node.y);
            const pressRadius = philLower.includes('gegenpressing') ? 115 : 68;
            if (distToBall < pressRadius) {
              const pull = philLower.includes('gegenpressing') ? 0.34 : 0.18;
              targetX += (curBall.x - targetX) * pull;
              targetY += (curBall.y - targetY) * pull;
            }
          }

          // D. Pergantian Pemain berjalan ke tepi lapangan
          if (
            (evType === 'TACTICAL_SUB' || evType === 'INJURY_SUB') &&
            node.playerId === ev?.animationCue?.actorPlayerId
          ) {
            targetX = 200;
            targetY = 202;
          }

          // Fisika Pegas Teredam (Spring-Damper) -> Gerakan mulus berakselerasi tanpa patah
          const stiffness = 11.5;
          const damping = 5.4;
          const ax = (targetX - node.x) * stiffness - node.vx * damping;
          const ay = (targetY - node.y) * stiffness - node.vy * damping;

          node.vx += ax * dt;
          node.vy += ay * dt;
          node.x += node.vx * dt;
          node.y += node.vy * dt;

          // Terapkan langsung ke elemen SVG pemain
          const domList = isHome ? homeNodeRefs.current : awayNodeRefs.current;
          const gEl = domList[i];
          if (gEl) {
            gEl.setAttribute(
              'transform',
              `translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`
            );
            gEl.style.opacity = node.isSentOff ? '0.24' : '1';
          }
        }
      };

      updateTeamPhysics(
        sim.homeNodes,
        true,
        activeTactics.homeForm,
        activeTactics.homePhil,
        homeSurge
      );
      updateTeamPhysics(
        sim.awayNodes,
        false,
        activeTactics.awayForm,
        activeTactics.awayPhil,
        awaySurge
      );

      // 4. Perbarui Posisi Bola, Bayangan Ketinggian, & Label Pemain Aktif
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
        const labelTarget =
          evType === 'BIG_CHANCE_SAVED' ? keeperNode : actorNode;
        const labelStr =
          evType === 'BIG_CHANCE_SAVED'
            ? getShortName(ev?.animationCue?.goalkeeperName, 1)
            : sim.activeBallHolderLabel || labelTarget.shortName;

        activeActorLabelRef.current.setAttribute(
          'transform',
          `translate(${labelTarget.x.toFixed(1)}, ${Math.min(204, labelTarget.y + 15).toFixed(1)})`
        );
        activeActorTextRef.current.textContent = labelStr;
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
  ]);

  return (
    <div className="w-full h-40 sm:h-48 relative rounded-xl overflow-hidden border border-emerald-900/70 bg-emerald-950 shadow-inner select-none">
      {/* Bilah Info Formasi & Taktik Aktif di Atas Lapangan */}
      <div className="absolute top-1.5 left-2 right-2 z-10 flex items-center justify-between pointer-events-none text-[10px] font-semibold">
        <span className="px-2 py-0.5 rounded bg-sky-950/85 text-sky-200 border border-sky-700/50 truncate max-w-[44%]">
          {activeTactics.homeForm} • {activeTactics.homePhil}
        </span>
        <span className="px-2 py-0.5 rounded bg-amber-950/85 text-amber-200 border border-amber-700/50 truncate max-w-[44%]">
          {activeTactics.awayForm} • {activeTactics.awayPhil}
        </span>
      </div>

      {/* Pita Perubahan Skema Pelatih di Tengah Laga */}
      {activeTactics.recentCoachShiftBanner && (
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-indigo-950/90 border border-indigo-400/50 text-[10px] font-bold text-indigo-200 whitespace-nowrap shadow">
          Perubahan Pelatih: {activeTactics.recentCoachShiftBanner}
        </div>
      )}

      {/* Badge Momen Krusial Singkat */}
      {overlayBadge.tone && !activeTactics.recentCoachShiftBanner && (
        <div
          className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide whitespace-nowrap shadow ${
            overlayBadge.tone === 'GOAL'
              ? 'bg-emerald-500 text-slate-950'
              : overlayBadge.tone === 'SAVE'
                ? 'bg-cyan-400 text-slate-950'
                : overlayBadge.tone === 'CARD'
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-900/90 text-slate-100 border border-slate-600'
          }`}
        >
          {overlayBadge.text}
        </div>
      )}

      <svg
        viewBox="0 0 400 210"
        preserveAspectRatio="none"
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

        {/* Rumput & Garis Lapangan */}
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

        {/* Kotak Penalti & Gawang Kiri (Home) */}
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

        {/* Kotak Penalti & Gawang Kanan (Away) */}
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

        {/* Garis Jejak Lintasan Bola Kurva */}
        <path
          ref={ballTrailRef}
          d="M 200 105 Q 200 105 200 105"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />

        {/* Lingkaran Sorotan Pemain Beraksi */}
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

        {/* 11 Pemain Kandang (Home) */}
        {Array.from({ length: 11 }, (_, idx) => (
          <g
            key={`home-node-${idx}`}
            ref={(el) => {
              homeNodeRefs.current[idx] = el;
            }}
            transform="translate(100, 105)"
          >
            <circle
              r="7.5"
              fill={idx === 0 ? '#0284c7' : '#2563eb'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              y="2.7"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="7.5"
              fontWeight="bold"
            >
              {idx + 1}
            </text>
          </g>
        ))}

        {/* 11 Pemain Tandang (Away) */}
        {Array.from({ length: 11 }, (_, idx) => (
          <g
            key={`away-node-${idx}`}
            ref={(el) => {
              awayNodeRefs.current[idx] = el;
            }}
            transform="translate(300, 105)"
          >
            <circle
              r="7.5"
              fill={idx === 0 ? '#d97706' : '#dc2626'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              y="2.7"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="7.5"
              fontWeight="bold"
            >
              {idx + 1}
            </text>
          </g>
        ))}

        {/* Label Nama Pemain yang Sedang Menguasai Bola */}
        <g ref={activeActorLabelRef} transform="translate(200, 120)">
          <rect
            x="-26"
            y="-6"
            width="52"
            height="11"
            rx="3"
            fill="rgba(2, 6, 23, 0.78)"
          />
          <text
            ref={activeActorTextRef}
            y="2.2"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="7"
            fontWeight="bold"
          />
        </g>

        {/* Bayangan Bola di Rumput (Menunjukkan Tinggi Lambungan Bola) */}
        <ellipse
          ref={ballShadowRef}
          cx="200"
          cy="108.5"
          rx="4"
          ry="2.2"
          fill="#020617"
          opacity="0.4"
        />

        {/* Bola Utama */}
        <g ref={ballGroupRef} transform="translate(200, 105)">
          <circle
            ref={ballCircleRef}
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
