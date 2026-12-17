// src/utils/clubVisuals.ts

import { Player, PositionCode } from '../engine/quantumEngine';
import { ClubState } from '../engine/seasonEngine';

export interface ClubPalette {
  bg: string;
  border: string;
  text: string;
  hex: string;
}

const CLUB_PALETTES: ClubPalette[] = [
  { bg: 'bg-emerald-600/20', border: 'border-emerald-500/50', text: 'text-emerald-300', hex: '#10b981' },
  { bg: 'bg-rose-600/20', border: 'border-rose-500/50', text: 'text-rose-300', hex: '#f43f5e' },
  { bg: 'bg-sky-600/20', border: 'border-sky-500/50', text: 'text-sky-300', hex: '#0ea5e9' },
  { bg: 'bg-amber-600/20', border: 'border-amber-500/50', text: 'text-amber-300', hex: '#f59e0b' },
  { bg: 'bg-indigo-600/20', border: 'border-indigo-500/50', text: 'text-indigo-300', hex: '#6366f1' },
  { bg: 'bg-teal-600/20', border: 'border-teal-500/50', text: 'text-teal-300', hex: '#14b8a6' },
  { bg: 'bg-orange-600/20', border: 'border-orange-500/50', text: 'text-orange-300', hex: '#f97316' },
  { bg: 'bg-cyan-600/20', border: 'border-cyan-500/50', text: 'text-cyan-300', hex: '#06b6d4' },
  { bg: 'bg-violet-600/20', border: 'border-violet-500/50', text: 'text-violet-300', hex: '#8b5cf6' },
  { bg: 'bg-lime-600/20', border: 'border-lime-500/50', text: 'text-lime-300', hex: '#84cc16' },
];

export function getClubPalette(clubId: string): ClubPalette {
  let hash = 0;
  for (let i = 0; i < clubId.length; i++) {
    hash = (hash * 31 + clubId.charCodeAt(i)) >>> 0;
  }
  return CLUB_PALETTES[hash % CLUB_PALETTES.length];
}

export function getClubSquadPlayers(
  club: ClubState,
  players: Record<string, Player>
): Player[] {
  return [...club.startingXI, ...club.bench]
    .map((id) => players[id])
    .filter(Boolean);
}

export function getClubAverageOvr(
  club: ClubState,
  players: Record<string, Player>
): number {
  const squad = getClubSquadPlayers(club, players);
  if (squad.length === 0) return 75;
  const total = squad.reduce((acc, p) => acc + p.baseOvr, 0);
  return Number((total / squad.length).toFixed(1));
}

export function getPositionGroupColor(pos: PositionCode): string {
  if (pos === 'GK') return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB') {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
  }
  if (pos === 'CDM' || pos === 'CM' || pos === 'CAM') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  }
  return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
}

export type PositionLine = 'GK' | 'DEF' | 'MID' | 'ATT';

export function getPositionLine(pos: PositionCode): PositionLine {
  if (pos === 'GK') return 'GK';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB') return 'DEF';
  if (pos === 'CDM' || pos === 'CM' || pos === 'CAM') return 'MID';
  return 'ATT';
}
