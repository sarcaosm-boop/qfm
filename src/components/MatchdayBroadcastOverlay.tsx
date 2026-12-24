// src/components/MatchdayBroadcastOverlay.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateAssistantCoachPostMatchBriefing } from '../engine/footballBriefingEngine';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudDrizzle,
  CloudRain,
  FastForward,
  Flame,
  Heart,
  HeartPulse,
  History,
  MessageSquare,
  Newspaper,
  Pause,
  Play,
  Quote,
  Radio,
  Repeat2,
  Settings,
  Shield,
  ShieldAlert,
  SkipForward,
  Star,
  Sun,
  Swords,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ClubSetup,
  Coach,
  Formation,
  HeadToHeadAngle,
  LiveCommentaryEntry,
  LiveMatchTimelineEvent,
  MatchPitchAndWeather,
  MatchSimulationResult,
  MatchTeamContext,
  Player,
  PlayerMatchStatLine,
  RivalryDynamicTag,
  Strategy,
  TriggeredQuantumSeasonEvent,
  applyResimulationToMatchResult,
  computeEffectiveInMatchStamina,
  createLiveTimelineFromMatchResult,
  freezeMatchSnapshotAtMinute,
  getActivePitchPlayersAtMinute,
  getIndonesianPositionLabel,
  resimulateRemainingMatchSegment,
} from '../engine/quantumEngine';
import {
  MatchDualAudioEngine,
  type EnglishMatchCueType,
} from '../engine/matchDualAudioEngine';
import { setEnglishCommentaryMuted } from '../engine/englishMaleCommentatorEngine';
import {
  ClubState,
  Fixture,
  LeagueNewsArticle,
  LeagueSocialMediaPost,
  WeeklyLeagueMediaDigest,
  computeLeagueStandings,
  getInjuryCauseCategoryLabel,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { getPhilosophyTierStyle } from './ClubPhilosophyCard';
import {
  ClassicMatchPitch2D,
  MatchTimelineEvent,
  MatchTimelineEventKind,
} from './ClassicMatchPitch2D';
import {
  MatchAudioMode,
  offlineSaveStorage,
  processMatchEventAudio,
  stadiumAudioEngine,
  stopAllMatchAudio,
  stopEnglishCommentaryVoice,
  testMatchAudioSuite,
} from '../utils/androidBridge';
import {
  ClubAtmosphereState,
  LineupSlotAssignment,
  PressConferenceOption,
  buildPostMatchMediaPackage,
  commitPostMatchCycleUpdate,
  commitPostMatchCycleWithRoster,
  ensureClubAtmosphereState,
} from '../engine/narrativeAdapter';
import type { DynastyPlayerEntity } from '../types/dynasty';
import { resolveMatchdayClubKits } from '../data/clubIdentityAndKitTheme';
import {
  NEWS_TOPIC_CATEGORY_LABEL,
  type PublishedMediaNewsItem,
} from '../data/mediaNews100Catalog';
import {
  createInitialInMatchDisciplineState,
  evaluateTacticalSubstitutionEffect,
  type InMatchDisciplineAndMedicalState,
  type ManagerTouchlineExpression,
} from '../engine/matchDisciplineVarTouchlineEngine';
import {
  getTouchlineAvailabilityStatus,
  triggerManagerTouchlineReactionV2,
  type TouchlineCooldownState,
} from '../engine/balancingAndAntiExploitEngine';
import { buildStreamlinedPostMatchHub } from '../engine/triggersRivalryEscalationAndMobileUx';
import type {
  CleanUiConditionalEvent,
  CleanUiNewsItem,
} from '../engine/quantumPitchGrandIntegration';
import type { ActivePressConferenceQuestion } from '../data/pressConference25Engine';
import type { MatchSessionLockRecord } from '../engine/careerSeedAndMatchLockEngine';
import {
  createInitialMatchMomentumState,
  type LiveMatchMomentumState,
} from '../data/matchCommentary100Engine';

const COMMENTARY_AUDIO_STORAGE_KEY = 'ecfm_commentary_audio_en';
const MATCH_AUDIO_MODE_STORAGE_KEY = 'ecfm_match_audio_mode';
const PITCH_SHOW_NAMES_STORAGE_KEY = 'ecfm_pitch_show_names';
const MATCH_DISPLAY_SETTINGS_STORAGE_KEY = 'ecfm_match_display_settings';

export interface MatchDisplaySettings {
  layoutMode: 'KOMBINASI' | 'FOKUS_KOMENTAR' | 'FOKUS_LAPANGAN';
  commentaryFontSize: 'NORMAL' | 'BESAR' | 'EKSTRA';
  showPlayerNamesOnPitch: boolean;
  audioMode: MatchAudioMode;
}

const DEFAULT_MATCH_DISPLAY_SETTINGS: MatchDisplaySettings = {
  layoutMode: 'KOMBINASI',
  commentaryFontSize: 'BESAR',
  showPlayerNamesOnPitch: true,
  audioMode: 'LENGKAP',
};

const COMMENTARY_FONT_SIZE_CLASS: Record<
  MatchDisplaySettings['commentaryFontSize'],
  string
> = {
  NORMAL: 'text-sm',
  BESAR: 'text-[15px]',
  EKSTRA: 'text-[17px]',
};

type BroadcastPhase = 'PRE_MATCH' | 'LIVE_MATCH' | 'POST_MATCH' | 'MEDIA_SOCIAL';
type PlaybackSpeed = 1 | 2 | 3;

interface MatchdayBroadcastOverlayProps {
  matchResult: MatchSimulationResult;
  matchweek: number;
  clubs: Record<string, ClubState>;
  players?: Record<string, Player>;
  preMatchPlayers?: Record<string, Player>;
  gamerClubId?: string;
  weeklyMediaDigest?: WeeklyLeagueMediaDigest;
  publishedMediaNews?: PublishedMediaNewsItem[];
  triggeredQuantumEvents?: TriggeredQuantumSeasonEvent[];
  fixtures?: Fixture[];
  pauseSignal?: number;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
  onEnterPostMatch?: () => void;
  onEnterMediaPhase?: () => void;
  clubAtmosphere?: ClubAtmosphereState;
  totalCapPayroll?: number;
  onCommitAtmosphere?: (
    nextAtmosphere: ClubAtmosphereState,
    selectedOption: PressConferenceOption,
    nextRoster?: DynastyPlayerEntity[],
    disciplinaryNotices?: string[]
  ) => void;
  formations?: Record<string, Formation>;
  strategies?: Record<string, Strategy>;
  coaches?: Record<string, Coach>;
  homeRoster?: DynastyPlayerEntity[];
  awayRoster?: DynastyPlayerEntity[];
  homeStartingXI?: LineupSlotAssignment[];
  awayStartingXI?: LineupSlotAssignment[];
  dualAudioEngineRef?: React.MutableRefObject<MatchDualAudioEngine | null>;
  isCoachTouchlineBanned?: boolean;
  pressConferenceQuestions?: ActivePressConferenceQuestion[];
  flashEvents?: CleanUiConditionalEvent[];
  choiceEvent?: CleanUiConditionalEvent | null;
  onAnswerPressQuestion?: (
    question: ActivePressConferenceQuestion,
    optionId: 'A' | 'B' | 'C'
  ) => void;
  onApplyMidMatchIntervention?: (updatedResult: MatchSimulationResult) => void;
  lockedMatchSession?: MatchSessionLockRecord | null;
  onKickoffLockMatch?: (payload: {
    initialMomentumState: LiveMatchMomentumState;
    initialDisciplineState: InMatchDisciplineAndMedicalState;
  }) => MatchSessionLockRecord | null;
  onCheckpointLockedMatch?: (patch: {
    currentMinute: number;
    userGoals: number;
    opponentGoals: number;
    momentumState: LiveMatchMomentumState;
    disciplineState: InMatchDisciplineAndMedicalState;
    commentaryLog: string[];
  }) => void;
  onComplete: () => void;
}

function resolveLockedResumeEntryIndex(
  entries: LiveCommentaryEntry[],
  locked: MatchSessionLockRecord
): number {
  if (entries.length === 0) return 0;
  if (
    locked.currentMinute >= 90 &&
    locked.commentaryLog.some(
      (l) =>
        l.toUpperCase().includes('FULL-TIME') ||
        l.toUpperCase().includes('PELUIT PANJANG')
    )
  ) {
    return entries.length - 1;
  }
  const lastLog = locked.commentaryLog[locked.commentaryLog.length - 1];
  if (lastLog) {
    const exactIdx = entries.findIndex((e) => e.commentary === lastLog);
    if (exactIdx >= 0) return exactIdx;
  }
  let bestIdx = 0;
  for (let i = 0; i < entries.length; i += 1) {
    if (entries[i].minute <= locked.currentMinute) {
      bestIdx = i;
    } else {
      break;
    }
  }
  return bestIdx;
}

const CRUCIAL_EVENT_TYPES = new Set<LiveCommentaryEntry['eventType']>([
  'GOAL',
  'BIG_CHANCE_MISSED',
  'WOODWORK',
  'GREAT_SAVE',
  'BLUNDER',
  'PITCH_BRAWL',
  'INJURY',
  'CARD',
  'HALFTIME',
]);

const PUNCTUATION_PAUSE_CHARS = new Set(['.', '!', '?', '—']);

function getCharDelayMs(char: string, speed: PlaybackSpeed): number {
  const isPunctuation = PUNCTUATION_PAUSE_CHARS.has(char);
  if (speed === 3) return 0;
  if (speed === 2) return 0;
  return isPunctuation ? 45 : 10;
}

function getInterEntryIntervalMs(speed: PlaybackSpeed): number {
  if (speed === 3) return 480;
  if (speed === 2) return 1100;
  return 2400;
}

function getInterEntryPauseMs(
  entry: LiveCommentaryEntry,
  speed: PlaybackSpeed
): number {
  if (speed === 3) return 480;
  if (speed === 2) return 1100;
  const estTypingMs = Math.min(1650, (entry.commentary?.length ?? 80) * 11);
  return Math.max(700, 2400 - estTypingMs);
}

function getRivalryDynamicBadge(tag?: RivalryDynamicTag): {
  label: string;
  cls: string;
  icon: 'warzone' | 'deadlock' | 'derby';
} | null {
  switch (tag) {
    case 'HIGH_CARD_WARZONE':
      return {
        label: 'Derbi Panas Hujan Kartu',
        cls: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
        icon: 'warzone',
      };
    case 'GRITTY_DEADLOCK':
      return {
        label: 'Derbi Alot & Ketat',
        cls: 'border-amber-400/55 bg-slate-800/90 text-amber-200',
        icon: 'deadlock',
      };
    case 'BALANCED_DERBY':
      return {
        label: 'Derbi Penuh Gengsi',
        cls: 'border-orange-400/50 bg-orange-500/15 text-orange-200',
        icon: 'derby',
      };
    default:
      return null;
  }
}

function getPitchWeatherVisual(weather?: MatchPitchAndWeather) {
  switch (weather?.weather) {
    case 'LIGHT_RAIN_SLICK':
      return {
        Icon: CloudDrizzle,
        cls: 'border-sky-400/35 bg-sky-950/45 text-sky-200',
        iconCls: 'text-sky-300',
      };
    case 'HEAVY_DOWNPOUR':
      return {
        Icon: CloudRain,
        cls: 'border-cyan-400/40 bg-cyan-950/50 text-cyan-200',
        iconCls: 'text-cyan-300',
      };
    case 'GUSTY_WIND':
      return {
        Icon: Wind,
        cls: 'border-slate-600/60 bg-slate-800/75 text-slate-200',
        iconCls: 'text-slate-300',
      };
    case 'HUMID_WARM':
      return {
        Icon: Thermometer,
        cls: 'border-orange-400/35 bg-orange-950/40 text-orange-200',
        iconCls: 'text-orange-300',
      };
    case 'CLEAR_CRISP':
    default:
      return {
        Icon: Sun,
        cls: 'border-amber-400/35 bg-amber-950/35 text-amber-200',
        iconCls: 'text-amber-300',
      };
  }
}

const GROUNDED_FLOW_BADGE_MAP: Record<string, string> = {
  'AREA TEKNIS': 'Taktik Pelatih',
  'KONTROL WASIT': 'Ofisial Wasit',
  TRIBUN: 'Atmosfer Tribun',
  'TENSI DERBI': 'Atmosfer Tribun',
  'DETIK AKHIR': 'Atmosfer Tribun',
  'KONDISI LAPANGAN': 'Kondisi Lapangan',
  'KONTEKS LINEUP': 'Sorotan Musim',
  'ANALISIS BUNTU': 'Analisis Buntu',
};

function isGroundedFlowEntry(entry: LiveCommentaryEntry): boolean {
  return (
    entry.eventType === 'TACTICAL_NOTE' || entry.eventType === 'ATMOSPHERE'
  );
}

function getCommentaryDisplayBadge(entry: LiveCommentaryEntry): string {
  if (entry.eventType === 'INJURY' || entry.badge === 'CEDERA') {
    return '🏥 CEDERA';
  }
  return GROUNDED_FLOW_BADGE_MAP[entry.badge] ?? entry.badge;
}

function getGroundedFlowIcon(badge: string): string {
  switch (badge) {
    case 'AREA TEKNIS':
      return '📋';
    case 'KONTROL WASIT':
      return '🟨';
    case 'TRIBUN':
    case 'TENSI DERBI':
    case 'DETIK AKHIR':
      return '🏟️';
    case 'KONDISI LAPANGAN':
      return '🌦️';
    case 'KONTEKS LINEUP':
      return '📊';
    case 'ANALISIS BUNTU':
      return '🧭';
    default:
      return '📋';
  }
}

function getHeadToHeadAngleStyle(angle: HeadToHeadAngle): {
  cardCls: string;
  badgeCls: string;
  editorialBorderCls: string;
  iconCls: string;
} {
  switch (angle) {
    case 'HUMILIATION_REVENGE':
      return {
        cardCls:
          'border-rose-500/55 bg-gradient-to-br from-rose-950/45 via-slate-950/90 to-orange-950/30 shadow-lg shadow-rose-950/25',
        badgeCls:
          'border-rose-300/75 bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-sm shadow-rose-950/40',
        editorialBorderCls: 'border-rose-400/75',
        iconCls: 'text-rose-400',
      };
    case 'CLOSE_REVENGE':
      return {
        cardCls:
          'border-orange-500/50 bg-gradient-to-br from-orange-950/40 via-slate-950/90 to-amber-950/20 shadow-md shadow-orange-950/20',
        badgeCls:
          'border-orange-300/70 bg-orange-500/25 text-orange-100',
        editorialBorderCls: 'border-orange-400/70',
        iconCls: 'text-orange-400',
      };
    case 'STALEMATE_REMATCH':
      return {
        cardCls:
          'border-sky-500/45 bg-gradient-to-br from-sky-950/35 via-slate-950/90 to-slate-950',
        badgeCls: 'border-sky-300/65 bg-sky-500/25 text-sky-100',
        editorialBorderCls: 'border-sky-400/70',
        iconCls: 'text-sky-400',
      };
    case 'DOMINANCE_SWEEP':
      return {
        cardCls:
          'border-emerald-500/45 bg-gradient-to-br from-emerald-950/30 via-slate-950/90 to-slate-950',
        badgeCls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100',
        editorialBorderCls: 'border-emerald-400/70',
        iconCls: 'text-emerald-400',
      };
    case 'FIRST_MEETING':
    default:
      return {
        cardCls: 'border-slate-700/85 bg-slate-950/85',
        badgeCls: 'border-slate-500/70 bg-slate-800/90 text-slate-200',
        editorialBorderCls: 'border-slate-500/70',
        iconCls: 'text-slate-300',
      };
  }
}

function getLiveEntryVisual(entry: LiveCommentaryEntry) {
  switch (entry.eventType) {
    case 'GOAL':
      return {
        cardCls:
          'border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-emerald-950/35 to-slate-900/90 shadow-md shadow-amber-950/20',
        badgeCls: 'border-amber-300/60 bg-amber-400 text-slate-950',
        minCls: 'bg-amber-400 text-slate-950',
        headlineCls: 'text-amber-200',
        icon: '⚽',
      };
    case 'WOODWORK':
      return {
        cardCls: 'border-orange-400/55 bg-orange-950/30',
        badgeCls: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
        minCls: 'bg-orange-500/25 text-orange-200',
        headlineCls: 'text-orange-200',
        icon: '🥅',
      };
    case 'BIG_CHANCE_MISSED':
      return {
        cardCls: 'border-orange-500/45 bg-orange-950/20',
        badgeCls: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
        minCls: 'bg-orange-500/20 text-orange-200',
        headlineCls: 'text-orange-100',
        icon: '🔥',
      };
    case 'GREAT_SAVE':
      return {
        cardCls: 'border-sky-400/50 bg-sky-950/30',
        badgeCls: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
        minCls: 'bg-sky-500/25 text-sky-200',
        headlineCls: 'text-sky-200',
        icon: '🧤',
      };
    case 'CARD':
      return {
        cardCls: 'border-rose-500/50 bg-rose-950/30',
        badgeCls: 'border-rose-400/50 bg-rose-500/25 text-rose-200',
        minCls: 'bg-rose-500/25 text-rose-200',
        headlineCls: 'text-rose-200',
        icon:
          entry.badge === 'KARTU MERAH'
            ? '🟥'
            : entry.badge === 'KARTU KUNING'
              ? '🟨'
              : '💥',
      };
    case 'INJURY':
      return {
        cardCls: 'border-rose-500/45 bg-rose-950/30',
        badgeCls: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
        minCls: 'bg-rose-500/25 text-rose-200',
        headlineCls: 'text-rose-100',
        icon: '🏥',
      };
    case 'HARD_TACKLE':
      return {
        cardCls: 'border-rose-500/25 bg-slate-900/55',
        badgeCls: 'border-rose-400/35 bg-rose-950/40 text-rose-200/90',
        minCls: 'bg-slate-800/80 text-rose-200/90',
        headlineCls: 'text-slate-200',
        icon: entry.badge === 'CEDERA' ? '🏥' : '💥',
      };
    case 'SUBSTITUTION':
      return {
        cardCls: 'border-slate-700/80 bg-slate-900/80',
        badgeCls: 'border-slate-500/50 bg-slate-700/60 text-slate-200',
        minCls: 'bg-slate-800 text-slate-300',
        headlineCls: 'text-slate-100',
        icon: '🔄',
      };
    case 'KICKOFF':
      return {
        cardCls: 'border-emerald-500/45 bg-emerald-950/25',
        badgeCls: 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
        minCls: 'bg-emerald-500/25 text-emerald-200',
        headlineCls: 'text-emerald-200',
        icon: '🟢',
      };
    case 'FULLTIME':
      return {
        cardCls:
          'border-emerald-400/60 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-emerald-950/40',
        badgeCls: 'border-emerald-300/60 bg-emerald-400 text-slate-950',
        minCls: 'bg-emerald-400 text-slate-950',
        headlineCls: 'text-emerald-200',
        icon: '🏁',
      };
    case 'PITCH_BRAWL':
      return {
        cardCls:
          'border-red-400/85 bg-gradient-to-r from-red-950/90 via-rose-900/60 to-slate-950 shadow-lg shadow-red-900/50 ring-1 ring-red-400/55',
        badgeCls: 'border-red-200/80 bg-red-600 text-white shadow-sm shadow-red-950/60',
        minCls: 'bg-red-600 text-white',
        headlineCls: 'text-red-100',
        icon: '🚨',
      };
    case 'BLUNDER':
      return {
        cardCls:
          'border-red-600/75 bg-gradient-to-r from-red-950/80 via-slate-950 to-amber-950/25 shadow-md shadow-red-950/40',
        badgeCls: 'border-red-400/75 bg-red-800 text-red-50',
        minCls: 'bg-red-800 text-red-50',
        headlineCls: 'text-red-200',
        icon: '⚠️',
      };
    case 'GK_SWEEPER_RUSH':
      return {
        cardCls:
          'border-indigo-400/55 bg-gradient-to-r from-indigo-950/45 via-violet-950/30 to-slate-900/90',
        badgeCls: 'border-violet-400/55 bg-indigo-500/30 text-indigo-100',
        minCls: 'bg-indigo-500/30 text-indigo-100',
        headlineCls: 'text-indigo-200',
        icon: '🏃',
      };
    case 'INTERCEPT':
    case 'CLEARANCE':
    case 'SHOT_BLOCKED':
      return {
        cardCls: 'border-emerald-500/45 bg-teal-950/30',
        badgeCls: 'border-emerald-400/50 bg-teal-500/20 text-emerald-200',
        minCls: 'bg-teal-500/25 text-emerald-200',
        headlineCls: 'text-emerald-200',
        icon: entry.eventType === 'SHOT_BLOCKED' ? '🛡️' : '🧱',
      };
    case 'TACTICAL_SHIFT':
      return {
        cardCls:
          'border-violet-400/50 border-l-4 border-l-violet-400 bg-violet-950/35 p-3',
        badgeCls:
          'border-violet-300/60 bg-violet-500/25 text-violet-100 font-extrabold',
        minCls: 'bg-violet-500/35 text-violet-100',
        headlineCls: 'text-violet-100',
        icon: '📋',
      };
    case 'TACTICAL_NOTE':
    case 'ATMOSPHERE':
      return {
        cardCls: 'border-slate-800/80 bg-slate-900/40',
        badgeCls: 'border-slate-700/70 bg-slate-800/60 text-slate-300',
        minCls: 'bg-slate-800/75 text-slate-400',
        headlineCls: 'text-slate-300',
        icon: getGroundedFlowIcon(entry.badge),
      };
    case 'HALFTIME':
    default:
      return {
        cardCls: 'border-amber-400/50 bg-slate-900/95',
        badgeCls: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
        minCls: 'bg-amber-500/25 text-amber-200',
        headlineCls: 'text-amber-200',
        icon: '⏸️',
      };
  }
}

function getNewsCategoryStyle(badge: LeagueNewsArticle['categoryBadge']): {
  badgeCls: string;
  cardCls: string;
} {
  switch (badge) {
    case 'DINAMIKA KLUB':
    case 'MOMEN LANGKA':
    case 'KEJADIAN KUANTUM':
      return {
        badgeCls:
          'border-amber-400/75 bg-gradient-to-r from-amber-500/30 to-violet-500/30 text-amber-200',
        cardCls:
          'border-amber-400/65 bg-gradient-to-br from-amber-950/35 via-slate-900 to-violet-950/30 shadow-lg shadow-amber-950/25 ring-1 ring-amber-400/25',
      };
    case 'KABAR KLUB ANDA':
      return {
        badgeCls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
        cardCls: 'border-emerald-500/45 bg-emerald-950/15',
      };
    case 'HEADLINE LIGA':
      return {
        badgeCls: 'border-sky-400/55 bg-sky-500/20 text-sky-200',
        cardCls: 'border-slate-700/90 bg-slate-900/90',
      };
    case 'DISIPLIN & MEDIS':
      return {
        badgeCls: 'border-rose-400/55 bg-rose-500/20 text-rose-200',
        cardCls: 'border-rose-500/35 bg-rose-950/15',
      };
    case 'BURSA STATISTIK':
      return {
        badgeCls: 'border-indigo-400/55 bg-indigo-500/20 text-indigo-200',
        cardCls: 'border-slate-800 bg-slate-900/80',
      };
    case 'SOROTAN RIVAL AI':
    default:
      return {
        badgeCls: 'border-orange-400/55 bg-orange-500/15 text-orange-200',
        cardCls: 'border-slate-800 bg-slate-900/80',
      };
  }
}

function getSocialRoleVisual(role: LeagueSocialMediaPost['roleBadge']): {
  avatarCls: string;
  badgeCls: string;
} {
  switch (role) {
    case 'Jurnalis':
      return {
        avatarCls: 'border-sky-400/60 bg-sky-500/20 text-sky-200',
        badgeCls: 'border-sky-500/45 bg-sky-500/15 text-sky-300',
      };
    case 'Analis Taktik':
      return {
        avatarCls: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
        badgeCls: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
      };
    case 'Akun Statistik':
      return {
        avatarCls: 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200',
        badgeCls: 'border-indigo-500/45 bg-indigo-500/15 text-indigo-300',
      };
    case 'Akun Klub':
      return {
        avatarCls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
        badgeCls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
      };
    case 'Suporter':
    default:
      return {
        avatarCls: 'border-orange-400/60 bg-orange-500/20 text-orange-200',
        badgeCls: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
      };
  }
}

function getAuthorInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'LG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const MatchdayBroadcastOverlay: React.FC<
  MatchdayBroadcastOverlayProps
> = ({
  matchResult,
  matchweek,
  clubs,
  players,
  preMatchPlayers,
  gamerClubId,
  weeklyMediaDigest,
  publishedMediaNews = [],
  triggeredQuantumEvents,
  fixtures,
  pauseSignal,
  onRegisterBackHandler,
  onEnterPostMatch,
  onEnterMediaPhase,
  clubAtmosphere,
  totalCapPayroll,
  onCommitAtmosphere,
  formations,
  strategies,
  coaches,
  homeRoster,
  awayRoster,
  homeStartingXI,
  awayStartingXI,
  dualAudioEngineRef,
  isCoachTouchlineBanned = false,
  pressConferenceQuestions = [],
  flashEvents = [],
  choiceEvent = null,
  onAnswerPressQuestion,
  onApplyMidMatchIntervention,
  lockedMatchSession = null,
  onKickoffLockMatch,
  onCheckpointLockedMatch,
  onComplete,
}) => {
  const localDualAudioRef = useRef<MatchDualAudioEngine | null>(null);
  const getDualAudio = useCallback((): MatchDualAudioEngine => {
    if (dualAudioEngineRef) {
      if (!dualAudioEngineRef.current) {
        dualAudioEngineRef.current = new MatchDualAudioEngine();
      }
      return dualAudioEngineRef.current;
    }
    if (!localDualAudioRef.current) {
      localDualAudioRef.current = new MatchDualAudioEngine();
    }
    return localDualAudioRef.current;
  }, [dualAudioEngineRef]);
  const [phase, setPhase] = useState<BroadcastPhase>(() =>
    lockedMatchSession ? 'LIVE_MATCH' : 'PRE_MATCH'
  );
  const [currentEntryIndex, setCurrentEntryIndex] = useState<number>(() =>
    lockedMatchSession
      ? resolveLockedResumeEntryIndex(
          matchResult.threePhaseBroadcast.phase2LiveMatch.entries,
          lockedMatchSession
        )
      : 0
  );
  const [typedCharCount, setTypedCharCount] = useState<number>(() => {
    if (!lockedMatchSession) return 0;
    const entries = matchResult.threePhaseBroadcast.phase2LiveMatch.entries;
    const idx = resolveLockedResumeEntryIndex(entries, lockedMatchSession);
    return entries[idx]?.commentary.length ?? 0;
  });
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isScrolledUp, setIsScrolledUp] = useState<boolean>(false);
  const [h2hViewTab, setH2hViewTab] = useState<'SEASON' | 'ALL_TIME'>('SEASON');
  const [selectedPressOptionId, setSelectedPressOptionId] = useState<
    PressConferenceOption['id'] | null
  >(null);
  const [draftPressOptionId, setDraftPressOptionId] = useState<
    PressConferenceOption['id'] | null
  >(null);
  const [answeredPressByQuestionId, setAnsweredPressByQuestionId] = useState<
    Record<string, 'A' | 'B' | 'C'>
  >({});
  const [postMatchSubTab, setPostMatchSubTab] = useState<
    'RESULT_STATS' | 'PRESS_CONF' | 'MEDIA_PHASE'
  >('RESULT_STATS');
  const [pressOptionHint, setPressOptionHint] = useState<boolean>(false);
  const [preMatchModalOpen, setPreMatchModalOpen] = useState<boolean>(false);
  const [postStatsModalOpen, setPostStatsModalOpen] = useState<boolean>(false);
  const [postRatingsModalOpen, setPostRatingsModalOpen] = useState<boolean>(false);
  const [mediaNewsModalOpen, setMediaNewsModalOpen] = useState<boolean>(false);
  const [ratingsTeamTab, setRatingsTeamTab] = useState<'HOME' | 'AWAY'>('HOME');
  const [showLiveDetails, setShowLiveDetails] = useState<boolean>(false);
  const [liveViewTab, setLiveViewTab] = useState<
    'PITCH' | 'COMMENTARY' | 'STATS'
  >('COMMENTARY');
  const [liveStatsSide, setLiveStatsSide] = useState<'HOME' | 'AWAY'>('HOME');
  const [displaySettingsOpen, setDisplaySettingsOpen] = useState<boolean>(false);
  const [tacticsModalOpen, setTacticsModalOpen] = useState<boolean>(false);
  const [selectedFormationInput, setSelectedFormationInput] = useState<string>('');
  const [selectedPhilosophyInput, setSelectedPhilosophyInput] = useState<string>('');
  const [pendingSubOutId, setPendingSubOutId] = useState<string | null>(null);
  const [pendingSubPairs, setPendingSubPairs] = useState<
    Array<{ playerOutId: string; playerInId: string }>
  >([]);
  const [liveFormOverride, setLiveFormOverride] = useState<{
    home?: string;
    away?: string;
  }>({});
  const [livePhilOverride, setLivePhilOverride] = useState<{
    home?: string;
    away?: string;
  }>({});
  const [interventionBanner, setInterventionBanner] = useState<string | null>(null);
  const [matchDisciplineState, setMatchDisciplineState] =
    useState<InMatchDisciplineAndMedicalState>(
      () =>
        lockedMatchSession?.disciplineState ??
        matchResult.matchDisciplineState ??
        createInitialInMatchDisciplineState()
    );
  const [touchlineMomentumOffset, setTouchlineMomentumOffset] = useState<number>(0);
  const [touchlineTickerNote, setTouchlineTickerNote] = useState<string | null>(null);
  const [touchlineCooldownState, setTouchlineCooldownState] =
    useState<TouchlineCooldownState>({
      lastExpressionMinute: null,
      expressionsUsedInMatch: 0,
    });
  const autoOpenedInjurySubIdsRef = useRef<Set<string>>(new Set());
  const [frozenModalState, setFrozenModalState] = useState<{
    minute: number;
    homeScore: number;
    awayScore: number;
    homeTeamContext: MatchTeamContext;
    awayTeamContext: MatchTeamContext;
    stoppageTimeSecondHalf: number;
    preservedRawEntries: LiveCommentaryEntry[];
    allTimelineEvents: ReturnType<typeof createLiveTimelineFromMatchResult>['events'];
    userSide: 'HOME' | 'AWAY';
  } | null>(null);
  const [matchDisplaySettings, setMatchDisplaySettings] =
    useState<MatchDisplaySettings>(() => {
      const saved = offlineSaveStorage.loadSync<Partial<MatchDisplaySettings> | null>(
        MATCH_DISPLAY_SETTINGS_STORAGE_KEY,
        null
      );
      if (saved && typeof saved === 'object') {
        const layoutMode: MatchDisplaySettings['layoutMode'] =
          saved.layoutMode === 'FOKUS_KOMENTAR' ||
          saved.layoutMode === 'FOKUS_LAPANGAN'
            ? saved.layoutMode
            : 'KOMBINASI';
        const commentaryFontSize: MatchDisplaySettings['commentaryFontSize'] =
          saved.commentaryFontSize === 'NORMAL' ||
          saved.commentaryFontSize === 'EKSTRA'
            ? saved.commentaryFontSize
            : 'BESAR';
        const audioMode: MatchAudioMode =
          saved.audioMode === 'SUPORTER_SAJA' || saved.audioMode === 'SENYAP'
            ? saved.audioMode
            : 'LENGKAP';
        return {
          layoutMode,
          commentaryFontSize,
          showPlayerNamesOnPitch: saved.showPlayerNamesOnPitch !== false,
          audioMode,
        };
      }
      const legacyAudio = offlineSaveStorage.loadSync<MatchAudioMode | null>(
        MATCH_AUDIO_MODE_STORAGE_KEY,
        null
      );
      const legacyAudioBool = offlineSaveStorage.loadSync<boolean>(
        COMMENTARY_AUDIO_STORAGE_KEY,
        true
      );
      const legacyNames = offlineSaveStorage.loadSync<boolean>(
        PITCH_SHOW_NAMES_STORAGE_KEY,
        true
      );
      return {
        ...DEFAULT_MATCH_DISPLAY_SETTINGS,
        showPlayerNamesOnPitch: legacyNames,
        audioMode:
          legacyAudio === 'LENGKAP' ||
          legacyAudio === 'SUPORTER_SAJA' ||
          legacyAudio === 'SENYAP'
            ? legacyAudio
            : legacyAudioBool
              ? 'LENGKAP'
              : 'SENYAP',
      };
    });

  const audioMode = matchDisplaySettings.audioMode;
  const showPitch2D = matchDisplaySettings.layoutMode !== 'FOKUS_KOMENTAR';
  const isPitchExpanded = matchDisplaySettings.layoutMode === 'FOKUS_LAPANGAN';
  const showPitchPlayerNames = matchDisplaySettings.showPlayerNamesOnPitch;
  const commentaryTextSizeClass =
    COMMENTARY_FONT_SIZE_CLASS[matchDisplaySettings.commentaryFontSize];

  useEffect(() => {
    let active = true;
    void offlineSaveStorage
      .loadAsync<Partial<MatchDisplaySettings> | null>(
        MATCH_DISPLAY_SETTINGS_STORAGE_KEY,
        null
      )
      .then((saved) => {
        if (!active || !saved || typeof saved !== 'object') return;
        setMatchDisplaySettings((prev) => ({
          layoutMode:
            saved.layoutMode === 'FOKUS_KOMENTAR' ||
            saved.layoutMode === 'FOKUS_LAPANGAN' ||
            saved.layoutMode === 'KOMBINASI'
              ? saved.layoutMode
              : prev.layoutMode,
          commentaryFontSize:
            saved.commentaryFontSize === 'NORMAL' ||
            saved.commentaryFontSize === 'BESAR' ||
            saved.commentaryFontSize === 'EKSTRA'
              ? saved.commentaryFontSize
              : prev.commentaryFontSize,
          showPlayerNamesOnPitch:
            typeof saved.showPlayerNamesOnPitch === 'boolean'
              ? saved.showPlayerNamesOnPitch
              : prev.showPlayerNamesOnPitch,
          audioMode:
            saved.audioMode === 'LENGKAP' ||
            saved.audioMode === 'SUPORTER_SAJA' ||
            saved.audioMode === 'SENYAP'
              ? saved.audioMode
              : prev.audioMode,
        }));
      });
    return () => {
      active = false;
    };
  }, []);

  const updateMatchDisplaySettings = useCallback(
    (patch: Partial<MatchDisplaySettings>) => {
      setMatchDisplaySettings((prev) => {
        const next: MatchDisplaySettings = { ...prev, ...patch };
        offlineSaveStorage.save(MATCH_DISPLAY_SETTINGS_STORAGE_KEY, next);
        if (patch.audioMode !== undefined) {
          offlineSaveStorage.save(MATCH_AUDIO_MODE_STORAGE_KEY, patch.audioMode);
          offlineSaveStorage.save(
            COMMENTARY_AUDIO_STORAGE_KEY,
            patch.audioMode !== 'SENYAP'
          );
        }
        if (patch.showPlayerNamesOnPitch !== undefined) {
          offlineSaveStorage.save(
            PITCH_SHOW_NAMES_STORAGE_KEY,
            patch.showPlayerNamesOnPitch
          );
        }
        return next;
      });
    },
    []
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const commentaryScrollRef = useRef<HTMLDivElement | null>(null);
  const isUserScrolledUpRef = useRef<boolean>(false);
  const postMatchTriggeredRef = useRef<boolean>(false);
  const lastSpokenEntryKeyRef = useRef<string | null>(null);

  const broadcast = matchResult.threePhaseBroadcast;
  const liveEntries = broadcast.phase2LiveMatch.entries;
  const totalEntries = liveEntries.length;

  const safeCurrentIdx = Math.min(
    Math.max(0, currentEntryIndex),
    Math.max(0, totalEntries - 1)
  );
  const activeEntry = liveEntries[safeCurrentIdx];
  const activeText = activeEntry?.commentary ?? '';
  const isCurrentEntryTyped = typedCharCount >= activeText.length;
  const isLastEntry = safeCurrentIdx >= totalEntries - 1;
  const isLiveComplete = totalEntries === 0 || (isLastEntry && isCurrentEntryTyped);

  const matchIdentityKey = `${matchweek}_${matchResult.homeClubId}_${matchResult.awayClubId}`;
  const lastMatchIdentityKeyRef = useRef<string>(matchIdentityKey);
  const appliedMatchLockIdRef = useRef<string | null>(
    lockedMatchSession?.matchId ?? null
  );
  const lastCheckpointKeyRef = useRef<string>('');

  // Pulihkan state siaran langsung apabila match lock session dimuat setelah mount
  useEffect(() => {
    if (!lockedMatchSession) return;
    if (appliedMatchLockIdRef.current === lockedMatchSession.matchId) return;
    appliedMatchLockIdRef.current = lockedMatchSession.matchId;
    if (
      phase === 'LIVE_MATCH' &&
      lockedMatchSession.currentMinute === 0 &&
      lockedMatchSession.commentaryLog.length === 0
    ) {
      return;
    }
    const resumeIdx = resolveLockedResumeEntryIndex(
      liveEntries,
      lockedMatchSession
    );
    setPhase('LIVE_MATCH');
    setCurrentEntryIndex(resumeIdx);
    setTypedCharCount(liveEntries[resumeIdx]?.commentary.length ?? 0);
    setMatchDisciplineState(lockedMatchSession.disciplineState);
    setIsPaused(false);
  }, [lockedMatchSession, liveEntries, phase]);

  // Reset state only when switching to a NEW match fixture (do NOT reset on mid-match intervention updates)
  useEffect(() => {
    if (lastMatchIdentityKeyRef.current === matchIdentityKey) return;
    lastMatchIdentityKeyRef.current = matchIdentityKey;
    const resumeIdx = lockedMatchSession
      ? resolveLockedResumeEntryIndex(liveEntries, lockedMatchSession)
      : 0;
    appliedMatchLockIdRef.current = lockedMatchSession?.matchId ?? null;
    lastCheckpointKeyRef.current = '';
    setPhase(lockedMatchSession ? 'LIVE_MATCH' : 'PRE_MATCH');
    setCurrentEntryIndex(resumeIdx);
    setTypedCharCount(
      lockedMatchSession ? liveEntries[resumeIdx]?.commentary.length ?? 0 : 0
    );
    setIsPaused(false);
    setIsScrolledUp(false);
    setH2hViewTab('SEASON');
    setSelectedPressOptionId(null);
    setDraftPressOptionId(null);
    setPostMatchSubTab('RESULT_STATS');
    setPressOptionHint(false);
    setPreMatchModalOpen(false);
    setPostStatsModalOpen(false);
    setPostRatingsModalOpen(false);
    setMediaNewsModalOpen(false);
    setRatingsTeamTab('HOME');
    setShowLiveDetails(false);
    setDisplaySettingsOpen(false);
    setTacticsModalOpen(false);
    setPendingSubPairs([]);
    setPendingSubOutId(null);
    setLiveFormOverride({});
    setLivePhilOverride({});
    setInterventionBanner(null);
    setFrozenModalState(null);
    isUserScrolledUpRef.current = false;
    postMatchTriggeredRef.current = false;
    lastSpokenEntryKeyRef.current = null;
    stopAllMatchAudio();
  }, [matchIdentityKey, lockedMatchSession, liveEntries]);

  // Atomically commit Matchweek N results as soon as Phase 3 (POST_MATCH) or Phase 4 opens
  useEffect(() => {
    if (
      (phase === 'POST_MATCH' || phase === 'MEDIA_SOCIAL') &&
      !postMatchTriggeredRef.current
    ) {
      postMatchTriggeredRef.current = true;
      onEnterPostMatch?.();
    }
  }, [phase, onEnterPostMatch]);

  // Auto-pause live commentary & stop all match audio when Android app moves to background
  useEffect(() => {
    if (!pauseSignal) return;
    stopAllMatchAudio();
    dualAudioEngineRef?.current?.setPlaybackState({
      speed,
      isPaused: true,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    localDualAudioRef.current?.setPlaybackState({
      speed,
      isPaused: true,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    if (phase === 'LIVE_MATCH') {
      setIsPaused(true);
    }
  }, [pauseSignal, phase, speed, audioMode, dualAudioEngineRef]);

  // Stop voice and stadium ambience automatically when unmounting or leaving LIVE_MATCH phase
  useEffect(() => {
    if (phase !== 'LIVE_MATCH') {
      stopAllMatchAudio();
      dualAudioEngineRef?.current?.setPlaybackState({
        speed,
        isPaused: true,
        isMuted: audioMode === 'SENYAP',
        enableCommentary: audioMode === 'LENGKAP',
      });
      localDualAudioRef.current?.setPlaybackState({
        speed,
        isPaused: true,
        isMuted: audioMode === 'SENYAP',
        enableCommentary: audioMode === 'LENGKAP',
      });
    }
  }, [phase, speed, audioMode, dualAudioEngineRef]);

  useEffect(() => {
    return () => {
      stopAllMatchAudio();
      localDualAudioRef.current?.dispose();
      localDualAudioRef.current = null;
    };
  }, []);

  // Register Android hardware Back button handler for overlay modals & live match
  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(() => {
      if (preMatchModalOpen) {
        setPreMatchModalOpen(false);
        return true;
      }
      if (postStatsModalOpen) {
        setPostStatsModalOpen(false);
        return true;
      }
      if (postRatingsModalOpen) {
        setPostRatingsModalOpen(false);
        return true;
      }
      if (tacticsModalOpen) {
        setTacticsModalOpen(false);
        setPendingSubOutId(null);
        return true;
      }
      if (phase === 'LIVE_MATCH' && showLiveDetails) {
        setShowLiveDetails(false);
        return true;
      }
      if (phase === 'LIVE_MATCH' && !isLiveComplete && !isPaused) {
        setIsPaused(true);
        return true;
      }
      if (
        (phase === 'POST_MATCH' || phase === 'MEDIA_SOCIAL') &&
        pressConferenceQuestions.length === 0 &&
        !selectedPressOptionId
      ) {
        setPressOptionHint(true);
        return false;
      }
      return false;
    });
    return () => {
      onRegisterBackHandler(null);
    };
  }, [
    onRegisterBackHandler,
    preMatchModalOpen,
    postStatsModalOpen,
    postRatingsModalOpen,
    tacticsModalOpen,
    phase,
    showLiveDetails,
    isLiveComplete,
    isPaused,
    pressConferenceQuestions.length,
    selectedPressOptionId,
  ]);

  const homeClub = clubs[matchResult.homeClubId];
  const awayClub = clubs[matchResult.awayClubId];
  const homeShort = homeClub?.shortName ?? 'HOM';
  const awayShort = awayClub?.shortName ?? 'AWY';
  const homeName = homeClub?.name ?? matchResult.homeClubId;
  const awayName = awayClub?.name ?? matchResult.awayClubId;

  const { homeKit, awayKit } = useMemo(
    () =>
      resolveMatchdayClubKits({
        homeClub: homeClub ?? { id: matchResult.homeClubId, name: homeName },
        awayClub: awayClub ?? { id: matchResult.awayClubId, name: awayName },
      }),
    [
      homeClub,
      awayClub,
      matchResult.homeClubId,
      matchResult.awayClubId,
      homeName,
      awayName,
    ]
  );

  const homeFoulsTotal =
    matchResult.homeFouls ?? matchResult.matchStats.home.fouls;
  const awayFoulsTotal =
    matchResult.awayFouls ?? matchResult.matchStats.away.fouls;
  const homeYellowTotal =
    matchResult.homeYellowCards ?? matchResult.matchStats.home.yellowCards;
  const awayYellowTotal =
    matchResult.awayYellowCards ?? matchResult.matchStats.away.yellowCards;
  const homeRedTotal =
    matchResult.homeRedCards ?? matchResult.matchStats.home.redCards;
  const awayRedTotal =
    matchResult.awayRedCards ?? matchResult.matchStats.away.redCards;

  const rivalryBadge = getRivalryDynamicBadge(matchResult.rivalryDynamicTag);
  const headToHead = matchResult.headToHead;
  const h2hStyle = getHeadToHeadAngleStyle(headToHead.angle);
  const isRevengeFixture =
    headToHead.angle === 'HUMILIATION_REVENGE' ||
    headToHead.angle === 'CLOSE_REVENGE';
  const revengeSeekerName =
    headToHead.revengeSeekerSide === 'HOME'
      ? homeName
      : headToHead.revengeSeekerSide === 'AWAY'
        ? awayName
        : '';
  const isRevengeCompleted =
    isRevengeFixture &&
    ((headToHead.revengeSeekerSide === 'HOME' &&
      matchResult.outcome === 'HOME_WIN') ||
      (headToHead.revengeSeekerSide === 'AWAY' &&
        matchResult.outcome === 'AWAY_WIN'));

  const visibleEntries = useMemo(
    () => liveEntries.slice(0, Math.min(safeCurrentIdx + 1, totalEntries)),
    [liveEntries, safeCurrentIdx, totalEntries]
  );

  const latestEntry =
    visibleEntries[visibleEntries.length - 1] ?? liveEntries[0];

  // Derive live red card count, initial philosophies, & full visibleEvents array for ClassicMatchPitch2D
  const {
    latestPitchEvent,
    visiblePitchEvents,
    liveRedCards,
    homeInitialPhilosophy,
    awayInitialPhilosophy,
    homePitchLineup,
    awayPitchLineup,
  } = useMemo(() => {
    const tacticToPhilLabel = (tacticId?: string): string => {
      switch ((tacticId ?? '').toLowerCase()) {
        case 'gegenpressing':
          return 'Gegenpressing';
        case 'tiki_taka':
          return 'Tiki-Taka';
        case 'counter_attack':
          return 'Counter-Attack';
        case 'wing_play':
          return 'Wing Play';
        case 'park_the_bus':
          return 'Park the Bus';
        case 'total_football':
          return 'Total Football';
        case 'long_ball':
          return 'Direct Long Ball';
        case 'catenaccio':
          return 'Catenaccio';
        case 'overload_midfield':
          return 'Overload Midfield';
        case 'high_line_offside':
          return 'High Line & Offside Trap';
        default:
          return 'Balanced';
      }
    };

    const hNameL = homeName.toLowerCase();
    const aNameL = awayName.toLowerCase();
    const hShortL = homeShort.toLowerCase();
    const aShortL = awayShort.toLowerCase();
    const homeFirstWord = hNameL.split(/\s+/)[0] ?? '';
    const awayFirstWord = aNameL.split(/\s+/)[0] ?? '';

    const detectSide = (
      entry: LiveCommentaryEntry,
      prevEntry?: LiveCommentaryEntry
    ): 'HOME' | 'AWAY' | 'NEUTRAL' => {
      if (entry.teamSide && entry.teamSide !== 'NEUTRAL') {
        return entry.teamSide;
      }
      if (entry.eventType === 'GOAL') {
        if (prevEntry) {
          if (entry.runningHomeGoals > prevEntry.runningHomeGoals) return 'HOME';
          if (entry.runningAwayGoals > prevEntry.runningAwayGoals) return 'AWAY';
        }
        const matchedGoal = matchResult.goals.find(
          (g) => Math.abs(g.minute - entry.minute) <= 1
        );
        if (matchedGoal) {
          return matchedGoal.teamId === matchResult.homeClubId ? 'HOME' : 'AWAY';
        }
      }

      const text = `${entry.headline} ${entry.commentary}`.toLowerCase();
      const homeHit =
        (hNameL.length > 2 && text.includes(hNameL)) ||
        (homeFirstWord.length > 3 && text.includes(homeFirstWord)) ||
        (hShortL.length >= 3 &&
          new RegExp(
            `\\b${hShortL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`
          ).test(text));
      const awayHit =
        (aNameL.length > 2 && text.includes(aNameL)) ||
        (awayFirstWord.length > 3 && text.includes(awayFirstWord)) ||
        (aShortL.length >= 3 &&
          new RegExp(
            `\\b${aShortL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`
          ).test(text));

      if (homeHit && !awayHit) return 'HOME';
      if (awayHit && !homeHit) return 'AWAY';
      if (homeHit && awayHit) {
        return text.indexOf(homeFirstWord) < text.indexOf(awayFirstWord)
          ? 'HOME'
          : 'AWAY';
      }
      return 'NEUTRAL';
    };

    const mapEntryToPitchEvent = (
      raw: LiveCommentaryEntry,
      idx: number
    ): MatchTimelineEvent => {
      const combinedText = `${raw.headline} ${raw.commentary}`.toLowerCase();
      let kind: MatchTimelineEventKind = 'FLOW';
      if (raw.eventType === 'GOAL') {
        const isSetPiece =
          combinedText.includes('pojok') ||
          combinedText.includes('sudut') ||
          combinedText.includes('corner') ||
          combinedText.includes('tendangan bebas') ||
          combinedText.includes('bola mati') ||
          combinedText.includes('penalti');
        kind = isSetPiece ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY';
      } else if (raw.eventType === 'TACTICAL_SHIFT') {
        kind = 'TACTICAL_SHIFT';
      } else if (raw.eventType === 'GREAT_SAVE') {
        kind = 'BIG_CHANCE_SAVED';
      } else if (raw.eventType === 'WOODWORK') {
        kind = 'WOODWORK';
      } else if (raw.eventType === 'BIG_CHANCE_MISSED') {
        kind = 'BIG_CHANCE_MISSED';
      } else if (raw.eventType === 'CARD') {
        const isRed =
          (raw.badge ?? '').toUpperCase().includes('MERAH') ||
          combinedText.includes('kartu merah');
        kind = isRed ? 'RED_CARD' : 'YELLOW_CARD';
      } else if (raw.eventType === 'SUBSTITUTION') {
        kind =
          combinedText.includes('cedera') || combinedText.includes('terpincang')
            ? 'INJURY_SUB'
            : 'TACTICAL_SUB';
      } else if (raw.eventType === 'INJURY') {
        kind = 'INJURY_SUB';
      } else if (raw.eventType === 'KICKOFF') {
        kind = 'KICKOFF';
      } else if (raw.eventType === 'HALFTIME') {
        kind = 'HALFTIME';
      } else if (raw.eventType === 'FULLTIME') {
        kind = 'FULLTIME';
      } else if (
        combinedText.includes('sepak pojok') ||
        combinedText.includes('tendangan sudut') ||
        combinedText.includes('corner')
      ) {
        kind = 'CORNER';
      }

      const rawSide = detectSide(raw, visibleEntries[idx - 1]);
      const side: 'HOME' | 'AWAY' | 'NEUTRAL' =
        kind === 'BIG_CHANCE_SAVED' &&
        (combinedText.includes('kiper') || combinedText.includes('penjaga gawang'))
          ? rawSide === 'HOME'
            ? 'AWAY'
            : rawSide === 'AWAY'
              ? 'HOME'
              : rawSide
          : rawSide;

      return {
        id: `${idx}-${raw.minute}-${raw.eventType}`,
        minute: raw.minute,
        type: kind,
        kind,
        side,
        label: raw.badge,
        key: `${idx}-${raw.eventType}`,
        commentaryText: raw.commentary,
        ...(raw.newFormation ? { newFormation: raw.newFormation } : {}),
        ...(raw.newPhilosophy ? { newPhilosophy: raw.newPhilosophy } : {}),
        ...(raw.animationCue
          ? (() => {
              const rosterLookup = preMatchPlayers ?? players ?? {};
              const actorPos = raw.animationCue.actorPlayerId
                ? rosterLookup[raw.animationCue.actorPlayerId]?.primaryPos
                : undefined;
              const partnerPos = raw.animationCue.partnerPlayerId
                ? rosterLookup[raw.animationCue.partnerPlayerId]?.primaryPos
                : undefined;
              const partnerShirt = raw.animationCue.partnerPlayerId
                ? rosterLookup[raw.animationCue.partnerPlayerId]?.shirtNumber
                : undefined;
              return {
                animationCue: {
                  ...raw.animationCue,
                  ...(actorPos ? { actorPosition: actorPos } : {}),
                  ...(partnerPos ? { partnerPosition: partnerPos } : {}),
                },
                ...(kind === 'TACTICAL_SUB' || kind === 'INJURY_SUB'
                  ? {
                      playerOutId: raw.animationCue.actorPlayerId,
                      playerInId: raw.animationCue.partnerPlayerId,
                      playerInName: raw.animationCue.partnerPlayerName,
                      ...(partnerPos ? { playerInPosition: partnerPos } : {}),
                      ...(partnerShirt !== undefined
                        ? { playerInShirtNumber: partnerShirt }
                        : {}),
                    }
                  : {}),
              };
            })()
          : {}),
      };
    };

    let homeReds = 0;
    let awayReds = 0;
    const mappedEvents: MatchTimelineEvent[] = [];

    for (let i = 0; i < visibleEntries.length; i++) {
      const e = visibleEntries[i];
      const pitchEv = mapEntryToPitchEvent(e, i);
      mappedEvents.push(pitchEv);
      if (pitchEv.kind === 'RED_CARD') {
        if (pitchEv.side === 'HOME') homeReds++;
        else if (pitchEv.side === 'AWAY') awayReds++;
      }
    }

    if (isLiveComplete) {
      homeReds = Math.max(homeReds, homeRedTotal);
      awayReds = Math.max(awayReds, awayRedTotal);
    }

    const mapLineup = (club?: ClubState) => {
      const roster = preMatchPlayers ?? players ?? {};
      return (club?.startingXI ?? []).slice(0, 11).map((pid, idx) => {
        const p = roster[pid];
        return {
          id: p?.id ?? pid,
          name: p?.name ?? `Pemain ${idx + 1}`,
          position: p?.primaryPos ?? 'CM',
          shirtNumber: p?.shirtNumber ?? idx + 1,
          stamina: p?.stamina ?? 90,
        };
      });
    };

    return {
      latestPitchEvent:
        mappedEvents.length > 0 ? mappedEvents[mappedEvents.length - 1] : null,
      visiblePitchEvents: mappedEvents,
      liveRedCards: { home: homeReds, away: awayReds },
      homeInitialPhilosophy: tacticToPhilLabel(homeClub?.tacticId),
      awayInitialPhilosophy: tacticToPhilLabel(awayClub?.tacticId),
      homePitchLineup: mapLineup(homeClub),
      awayPitchLineup: mapLineup(awayClub),
    };
  }, [
    visibleEntries,
    homeName,
    awayName,
    homeShort,
    awayShort,
    homeClub?.tacticId,
    awayClub?.tacticId,
    homeClub?.startingXI,
    awayClub?.startingXI,
    preMatchPlayers,
    players,
    matchResult.goals,
    matchResult.homeClubId,
    isLiveComplete,
    homeRedTotal,
    awayRedTotal,
  ]);

  // Daftar 15 Formasi & 10 Filosofi Bermain untuk Panel Intervensi Taktik Tengah Laga
  const formationOptionList = useMemo<Array<{ id: string; label: string }>>(() => {
    const entries = Object.values(formations ?? {});
    if (entries.length > 0) {
      return entries.map((f) => ({ id: f.id, label: f.name || f.id }));
    }
    return [
      '4-3-3-attack',
      '4-3-3-holding',
      '4-2-3-1',
      '4-4-2-flat',
      '4-4-2-diamond',
      '3-5-2',
      '3-4-3',
      '5-3-2',
      '4-1-4-1',
      '4-3-2-1',
      '4-2-2-2',
      '3-4-2-1',
      '3-4-1-2',
      '5-4-1',
      '4-5-1',
    ].map((id) => ({ id, label: id.toUpperCase() }));
  }, [formations]);

  const philosophyOptionList = useMemo<string[]>(() => {
    const entries = Object.values(strategies ?? {});
    if (entries.length > 0) {
      return entries.map((s) => s.name);
    }
    return [
      'Gegenpressing',
      'Tiki-Taka',
      'Counter-Attack',
      'Wing Play',
      'Park the Bus',
      'Total Football',
      'Direct Long Ball',
      'Catenaccio',
      'Overload Midfield',
      'High Line & Offside Trap',
    ];
  }, [strategies]);

  const buildLocalClubSetup = useCallback(
    (club: ClubState | undefined, fallbackId: string, fallbackName: string): ClubSetup => {
      const rosterLookup = preMatchPlayers ?? players ?? {};
      const allFormList = Object.values(formations ?? {});
      const allStratList = Object.values(strategies ?? {});
      const coachObj =
        (club?.coachId ? coaches?.[club.coachId] : undefined) ??
        Object.values(coaches ?? {})[0] ??
        ({
          id: 'default_coach',
          name: 'Pelatih Kepala',
          preferredFormation: club?.formationId ?? '4-3-3-attack',
          preferredStrategy: club?.tacticId ?? 'gegenpressing',
          tacticalRating: 75,
          manManagement: 75,
          experience: 75,
        } as unknown as Coach);
      const formObj =
        (club?.formationId ? formations?.[club.formationId] : undefined) ??
        allFormList[0] ??
        ({
          id: club?.formationId ?? '4-3-3-attack',
          name: club?.formationId ?? '4-3-3 Attack',
          slots: [],
        } as unknown as Formation);
      const stratObj =
        (club?.tacticId ? strategies?.[club.tacticId] : undefined) ??
        allStratList[0] ??
        ({
          id: club?.tacticId ?? 'gegenpressing',
          name: 'Gegenpressing',
          quantumParams: { fermiTemp: 1.0 },
        } as unknown as Strategy);

      const startingXI = (club?.startingXI ?? [])
        .map((id) => rosterLookup[id])
        .filter((p): p is Player => Boolean(p));
      const bench = (club?.bench ?? [])
        .map((id) => rosterLookup[id])
        .filter((p): p is Player => Boolean(p));

      return {
        id: club?.id ?? fallbackId,
        name: club?.name ?? fallbackName,
        shortName: club?.shortName ?? fallbackName.slice(0, 3).toUpperCase(),
        coach: coachObj,
        formation: formObj,
        strategy: stratObj,
        startingXI,
        bench,
        captainId: club?.captainId,
        viceCaptainId: club?.viceCaptainId,
        isGamer: Boolean(club?.isGamer),
      };
    },
    [preMatchPlayers, players, formations, strategies, coaches]
  );

  const handleOpenTacticsModal = useCallback(() => {
    stopAllMatchAudio();
    getDualAudio().setPlaybackState({
      speed,
      isPaused: true,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    setIsPaused(true);
    setShowLiveDetails(false);

    const userSide: 'HOME' | 'AWAY' =
      gamerClubId && matchResult.awayClubId === gamerClubId ? 'AWAY' : 'HOME';
    const currentMin = Math.max(1, Math.min(89, latestEntry?.minute ?? 1));
    const homeSetup = buildLocalClubSetup(homeClub, matchResult.homeClubId, homeName);
    const awaySetup = buildLocalClubSetup(awayClub, matchResult.awayClubId, awayName);

    const preservedRawEntries = liveEntries.slice(0, safeCurrentIdx + 1).map((e) => ({ ...e }));
    const { events, homeTeamContext, awayTeamContext, stoppageTimeSecondHalf } =
      createLiveTimelineFromMatchResult({
        result: matchResult,
        homeClub: homeSetup,
        awayClub: awaySetup,
        cutoffMinute: currentMin,
      });

    const lastRaw = preservedRawEntries[preservedRawEntries.length - 1];
    setFrozenModalState({
      minute: currentMin,
      homeScore: lastRaw?.runningHomeGoals ?? 0,
      awayScore: lastRaw?.runningAwayGoals ?? 0,
      homeTeamContext,
      awayTeamContext,
      stoppageTimeSecondHalf,
      preservedRawEntries,
      allTimelineEvents: events,
      userSide,
    });

    setSelectedFormationInput(
      userSide === 'HOME'
        ? liveFormOverride.home ?? homeClub?.formationId ?? formationOptionList[0]?.id ?? '4-3-3-attack'
        : liveFormOverride.away ?? awayClub?.formationId ?? formationOptionList[0]?.id ?? '4-3-3-attack'
    );
    setSelectedPhilosophyInput(
      userSide === 'HOME'
        ? livePhilOverride.home ?? homeInitialPhilosophy
        : livePhilOverride.away ?? awayInitialPhilosophy
    );
    setPendingSubPairs([]);
    setPendingSubOutId(null);
    setTacticsModalOpen(true);
  }, [
    gamerClubId,
    matchResult,
    latestEntry?.minute,
    homeClub,
    awayClub,
    homeName,
    awayName,
    liveEntries,
    safeCurrentIdx,
    buildLocalClubSetup,
    liveFormOverride,
    livePhilOverride,
    homeInitialPhilosophy,
    awayInitialPhilosophy,
    formationOptionList,
  ]);

  const handleApplyTacticalIntervention = useCallback(() => {
    if (!frozenModalState) return;
    const {
      minute,
      homeTeamContext,
      awayTeamContext,
      stoppageTimeSecondHalf,
      preservedRawEntries,
      allTimelineEvents,
      userSide,
    } = frozenModalState;

    let nextSubState = matchDisciplineState;
    if (pendingSubPairs.length > 0) {
      const isHalfTimeBreak = minute === 45;
      const currentGoalDiff =
        userSide === 'HOME'
          ? frozenModalState.homeScore - frozenModalState.awayScore
          : frozenModalState.awayScore - frozenModalState.homeScore;
      const userRosterCtx =
        userSide === 'HOME' ? homeTeamContext : awayTeamContext;
      for (const pair of pendingSubPairs) {
        const pOut =
          userRosterCtx.participants.find((p) => p.player.id === pair.playerOutId)
            ?.player ?? players?.[pair.playerOutId];
        const pIn =
          userRosterCtx.participants.find((p) => p.player.id === pair.playerInId)
            ?.player ?? players?.[pair.playerInId];
        const subAudit = evaluateTacticalSubstitutionEffect({
          minute,
          playerOut: {
            id: pair.playerOutId,
            name: pOut?.name ?? 'Pemain',
            age: (pOut as { age?: number } | undefined)?.age ?? 25,
            shirtNumber: 10,
            primaryPosition: 'CM',
            secondaryPositions: [],
            attributes: {
              pace: 70,
              shooting: 70,
              passing: 70,
              dribbling: 70,
              defending: 70,
              physical: 70,
              vision: 70,
              heading: 70,
              goalkeeping: 15,
            },
            overall: 75,
            potential: 78,
            stamina: (pOut as { stamina?: number } | undefined)?.stamina ?? 65,
            injuryMatchesRemaining: 0,
            yellowCardsAccumulated: 0,
            suspendedMatchesRemaining: 0,
            seasonStats: {
              appearances: 0,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              averageRating: 6.5,
            },
            contract: {} as DynastyPlayerEntity['contract'],
          },
          playerIn: {
            id: pair.playerInId,
            name: pIn?.name ?? 'Pemain Pengganti',
            age: (pIn as { age?: number } | undefined)?.age ?? 23,
            shirtNumber: 18,
            primaryPosition: 'CM',
            secondaryPositions: [],
            attributes: {
              pace: 70,
              shooting: 70,
              passing: 70,
              dribbling: 70,
              defending: 70,
              physical: 70,
              vision: 70,
              heading: 70,
              goalkeeping: 15,
            },
            overall: 74,
            potential: 78,
            stamina: (pIn as { stamina?: number } | undefined)?.stamina ?? 92,
            injuryMatchesRemaining: 0,
            yellowCardsAccumulated: 0,
            suspendedMatchesRemaining: 0,
            seasonStats: {
              appearances: 0,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              averageRating: 6.5,
            },
            contract: {} as DynastyPlayerEntity['contract'],
          },
          isHalfTimeBreak,
          isPlayerOutInjuredOrBooked:
            Boolean(latestEntry?.forceImmediateSub) ||
            nextSubState.userYellowCardPlayerIds.includes(pair.playerOutId),
          currentGoalDiff,
          state: nextSubState,
        });
        if (!subAudit.allowed) {
          setInterventionBanner(
            subAudit.blockReason ?? 'Batas pergantian pemain telah tercapai.'
          );
          window.setTimeout(() => setInterventionBanner(null), 3500);
          return;
        }
        nextSubState = subAudit.nextState;
      }
      setMatchDisciplineState(nextSubState);
    }

    const homeSetup = buildLocalClubSetup(homeClub, matchResult.homeClubId, homeName);
    const awaySetup = buildLocalClubSetup(awayClub, matchResult.awayClubId, awayName);
    const aiSetup = userSide === 'HOME' ? awaySetup : homeSetup;
    const aiRating =
      (aiSetup.coach as { tacticalRating?: number; tactical?: number })
        ?.tacticalRating ??
      (aiSetup.coach as { tacticalRating?: number; tactical?: number })?.tactical ??
      76;

    const curHomeForm = liveFormOverride.home ?? homeClub?.formationId ?? '4-3-3-attack';
    const curAwayForm = liveFormOverride.away ?? awayClub?.formationId ?? '4-4-2-flat';
    const curHomePhil = livePhilOverride.home ?? homeInitialPhilosophy;
    const curAwayPhil = livePhilOverride.away ?? awayInitialPhilosophy;

    const snapshot = freezeMatchSnapshotAtMinute({
      allCurrentEvents: allTimelineEvents,
      currentMinute: minute,
      homeTeamContext,
      awayTeamContext,
      homeFormation: curHomeForm,
      awayFormation: curAwayForm,
      homePhilosophy: curHomePhil,
      awayPhilosophy: curAwayPhil,
      stoppageTimeSecondHalf,
      randomSeed:
        matchweek * 997 +
        minute * 37 +
        homeSetup.id.length * 17 +
        awaySetup.id.length * 13,
    });

    const resim = resimulateRemainingMatchSegment({
      snapshot,
      userSide,
      intervention: {
        currentMinute: minute,
        newFormation: selectedFormationInput || undefined,
        newPhilosophy: selectedPhilosophyInput || undefined,
        substitutions: pendingSubPairs,
      },
      aiCoachTacticalRating: aiRating,
    });

    const updatedResult = applyResimulationToMatchResult({
      baseResult: matchResult,
      preservedRawEntries,
      frozenMinute: snapshot.frozenMinute,
      updatedEvents: resim.updatedEvents,
      homeClub: homeSetup,
      awayClub: awaySetup,
      activeHomeFormation: resim.activeHomeFormation,
      activeAwayFormation: resim.activeAwayFormation,
      activeHomePhilosophy: resim.activeHomePhilosophy,
      activeAwayPhilosophy: resim.activeAwayPhilosophy,
      userSide,
      appliedNotices: resim.appliedNotices,
    });

    setLiveFormOverride({
      home: resim.activeHomeFormation,
      away: resim.activeAwayFormation,
    });
    setLivePhilOverride({
      home: resim.activeHomePhilosophy,
      away: resim.activeAwayPhilosophy,
    });

    const baseSimDiscipline =
      updatedResult.matchDisciplineState ?? matchResult.matchDisciplineState;
    const syncedDisciplineForResult: InMatchDisciplineAndMedicalState = {
      ...(baseSimDiscipline ?? createInitialInMatchDisciplineState()),
      userSubsUsedCount: Math.max(
        baseSimDiscipline?.userSubsUsedCount ?? 0,
        nextSubState.userSubsUsedCount
      ),
      userSubWindowsUsed: Math.max(
        baseSimDiscipline?.userSubWindowsUsed ?? 0,
        nextSubState.userSubWindowsUsed
      ),
      lastSubMinute:
        nextSubState.lastSubMinute ?? baseSimDiscipline?.lastSubMinute ?? null,
      managerYellowCardsInMatch: Math.max(
        baseSimDiscipline?.managerYellowCardsInMatch ?? 0,
        matchDisciplineState.managerYellowCardsInMatch
      ),
      managerSentOffInMatch: Boolean(
        baseSimDiscipline?.managerSentOffInMatch ||
          matchDisciplineState.managerSentOffInMatch
      ),
    };

    const updatedFinalResult: MatchSimulationResult = {
      ...updatedResult,
      matchDisciplineState: syncedDisciplineForResult,
    };
    onApplyMidMatchIntervention?.(updatedFinalResult);

    // Posisikan indeks komentar langsung tepat di momen intervensi pertama (atau lanjutan setelah menit beku)
    const nextIdx = Math.min(
      Math.max(0, updatedResult.threePhaseBroadcast.phase2LiveMatch.entries.length - 1),
      preservedRawEntries.length
    );
    const nextEntries = updatedResult.threePhaseBroadcast.phase2LiveMatch.entries;
    const nextCheckpointEntry = nextEntries[nextIdx];
    const isUserH = userSide === 'HOME';
    const nextMomSnap = nextCheckpointEntry?.liveMomentumSnapshot;
    const baseMom = createInitialMatchMomentumState(
      matchResult.supporterImpact?.effectiveMatchdayAtmosphere ?? 75
    );
    onCheckpointLockedMatch?.({
      currentMinute: nextCheckpointEntry?.minute ?? minute,
      userGoals: isUserH
        ? nextCheckpointEntry?.runningHomeGoals ?? frozenModalState.homeScore
        : nextCheckpointEntry?.runningAwayGoals ?? frozenModalState.awayScore,
      opponentGoals: isUserH
        ? nextCheckpointEntry?.runningAwayGoals ?? frozenModalState.awayScore
        : nextCheckpointEntry?.runningHomeGoals ?? frozenModalState.homeScore,
      momentumState: {
        ...baseMom,
        userMomentum: nextMomSnap?.userMomentum ?? baseMom.userMomentum,
        stadiumEnergy: nextMomSnap?.stadiumEnergy ?? baseMom.stadiumEnergy,
        opponentComposure:
          nextMomSnap?.opponentComposure ?? baseMom.opponentComposure,
      },
      disciplineState: syncedDisciplineForResult,
      commentaryLog: nextEntries
        .slice(Math.max(0, nextIdx - 29), nextIdx + 1)
        .map((e) => e.commentary),
    });

    setCurrentEntryIndex(nextIdx);
    setTypedCharCount(0);
    setTacticsModalOpen(false);
    setPendingSubPairs([]);
    setPendingSubOutId(null);
    setFrozenModalState(null);

    if (resim.appliedNotices.length > 0) {
      setInterventionBanner(resim.appliedNotices[0]);
      window.setTimeout(() => setInterventionBanner(null), 4200);
    } else {
      setInterventionBanner(
        `Taktik menit ${minute}' diperbarui — simulasi dilanjutkan.`
      );
      window.setTimeout(() => setInterventionBanner(null), 3200);
    }

    setIsPaused(false);
  }, [
    frozenModalState,
    buildLocalClubSetup,
    homeClub,
    awayClub,
    matchResult,
    homeName,
    awayName,
    liveFormOverride,
    livePhilOverride,
    homeInitialPhilosophy,
    awayInitialPhilosophy,
    matchweek,
    selectedFormationInput,
    selectedPhilosophyInput,
    pendingSubPairs,
    onApplyMidMatchIntervention,
    onCheckpointLockedMatch,
  ]);

  // Compute estimated xG and Open-Play vs Set-Piece breakdown from real match stats & goal types
  const xgBreakdown = useMemo(() => {
    const computeSide = (side: 'home' | 'away') => {
      const s = matchResult.matchStats[side];
      const teamId =
        side === 'home' ? matchResult.homeClubId : matchResult.awayClubId;
      const teamGoals = matchResult.goals.filter(
        (g) => g.teamId === teamId && !g.isOwnGoal
      );
      const penaltyGoals = teamGoals.filter((g) => g.isPenalty).length;
      const setPieceGoals = teamGoals.filter(
        (g) =>
          g.goalType === 'FREE_KICK_DIRECT' ||
          g.goalType === 'SET_PIECE_SCRAMBLE' ||
          g.goalType === 'PENALTY'
      ).length;
      const openPlayGoals = Math.max(0, teamGoals.length - setPieceGoals);

      const nonBigShotsOn = Math.max(0, s.shotsOnTarget - s.bigChances);
      const offTargetShots = Math.max(0, s.shots - s.shotsOnTarget);
      const rawOpenPlay =
        s.bigChances * 0.34 + nonBigShotsOn * 0.09 + offTargetShots * 0.03;
      const rawSetPiece =
        penaltyGoals * 0.78 +
        Math.max(0, s.corners) * 0.032 +
        Math.max(0, setPieceGoals - penaltyGoals) * 0.22;
      const total = Math.max(0.05, Number((rawOpenPlay + rawSetPiece).toFixed(2)));
      return {
        openPlayXg: Number(rawOpenPlay.toFixed(2)),
        setPieceXg: Number(rawSetPiece.toFixed(2)),
        totalXg: total,
        openPlayGoals,
        setPieceGoals,
        penaltyGoals,
      };
    };

    const home = computeSide('home');
    const away = computeSide('away');
    const totalHomeDef =
      (matchResult.matchStats.home.interceptions ?? 0) +
      (matchResult.matchStats.home.clearances ?? 0) +
      matchResult.matchStats.home.fouls;
    const totalAwayDef =
      (matchResult.matchStats.away.interceptions ?? 0) +
      (matchResult.matchStats.away.clearances ?? 0) +
      matchResult.matchStats.away.fouls;

    const homePpda = Number(
      Math.max(
        5.5,
        Math.min(19.5, 16 - totalHomeDef * 0.22 + (matchResult.matchStats.away.possession - 50) * 0.08)
      ).toFixed(1)
    );
    const awayPpda = Number(
      Math.max(
        5.5,
        Math.min(19.5, 16 - totalAwayDef * 0.22 + (matchResult.matchStats.home.possession - 50) * 0.08)
      ).toFixed(1)
    );

    const firstHalfHomeChances = matchResult.goals.filter(
      (g) => g.teamId === matchResult.homeClubId && g.minute <= 45
    ).length;
    const firstHalfAwayChances = matchResult.goals.filter(
      (g) => g.teamId === matchResult.awayClubId && g.minute <= 45
    ).length;

    const homeBigFirst = Math.max(
      firstHalfHomeChances,
      Math.round(matchResult.matchStats.home.bigChances * 0.44)
    );
    const awayBigFirst = Math.max(
      firstHalfAwayChances,
      Math.round(matchResult.matchStats.away.bigChances * 0.44)
    );

    const surpriseScore = Math.min(
      99,
      Math.max(
        10,
        Math.round(
          (matchResult.decoherenceFactor ?? 0.35) * 65 +
            Math.abs(matchResult.interferenceCosine ?? 0) * 28
        )
      )
    );

    return {
      home,
      away,
      homePpda,
      awayPpda,
      homeBigFirst,
      homeBigSecond: Math.max(0, matchResult.matchStats.home.bigChances - homeBigFirst),
      awayBigFirst,
      awayBigSecond: Math.max(0, matchResult.matchStats.away.bigChances - awayBigFirst),
      surpriseScore,
      surpriseLabel:
        surpriseScore >= 65
          ? 'Tinggi (Drama & Kejutan Besar)'
          : surpriseScore >= 40
            ? 'Sedang (Laga Dinamis)'
            : 'Rendah (Laga Terkendali)',
    };
  }, [matchResult]);

  // Paket Konferensi Pers & Media resmi dari timeline penuh pertandingan
  const safeAtmosphere = useMemo(
    () => ensureClubAtmosphereState(clubAtmosphere),
    [clubAtmosphere]
  );

  const isUserHome = Boolean(
    gamerClubId
      ? matchResult.homeClubId === gamerClubId
      : clubs[matchResult.homeClubId]?.isGamer ?? true
  );
  const userClubIdForMedia = isUserHome
    ? matchResult.homeClubId
    : matchResult.awayClubId;
  const userClubObj = clubs[userClubIdForMedia];
  const oppClubObj = clubs[
    isUserHome ? matchResult.awayClubId : matchResult.homeClubId
  ];

  const coachTouchlineBanRemaining =
    (userClubObj?.coachId
      ? coaches?.[userClubObj.coachId]?.touchlineBanRemaining
      : 0) ?? 0;
  const isEffectiveCoachTouchlineBanned = Boolean(
    isCoachTouchlineBanned ||
      coachTouchlineBanRemaining > 0 ||
      matchDisciplineState.managerSentOffInMatch
  );
  const touchlineAvailability = useMemo(
    () =>
      getTouchlineAvailabilityStatus({
        currentMinute: latestEntry?.minute ?? 1,
        isCoachTouchlineBanned: isEffectiveCoachTouchlineBanned,
        managerSentOffInMatch: matchDisciplineState.managerSentOffInMatch,
        cooldownState: touchlineCooldownState,
      }),
    [
      latestEntry?.minute,
      isEffectiveCoachTouchlineBanned,
      matchDisciplineState.managerSentOffInMatch,
      touchlineCooldownState,
    ]
  );

  useEffect(() => {
    if (
      isLiveComplete ||
      tacticsModalOpen ||
      !latestEntry?.forceImmediateSub
    ) {
      return;
    }
    const key = latestEntry.id ?? `inj_${latestEntry.minute}`;
    if (autoOpenedInjurySubIdsRef.current.has(key)) return;
    autoOpenedInjurySubIdsRef.current.add(key);
    handleOpenTacticsModal();
    setInterventionBanner(
      'Cedera di lapangan — silakan lakukan pergantian pemain.'
    );
    window.setTimeout(() => setInterventionBanner(null), 4200);
  }, [
    handleOpenTacticsModal,
    isLiveComplete,
    latestEntry?.forceImmediateSub,
    latestEntry?.id,
    latestEntry?.minute,
    tacticsModalOpen,
  ]);

  const handleTouchlineReaction = useCallback(
    (expression: ManagerTouchlineExpression) => {
      if (isLiveComplete || isEffectiveCoachTouchlineBanned) {
        return;
      }
      const curMin = latestEntry?.minute ?? 1;
      const coachName =
        (userClubObj?.coachId ? coaches?.[userClubObj.coachId]?.name : undefined) ??
        'Pelatih Kepala';
      const roll = ((curMin * 37 + matchweek * 19 + expression.length * 11) % 100) / 100;
      const reactionRes = triggerManagerTouchlineReactionV2({
        minute: curMin,
        coachName,
        expression,
        isCoachTouchlineBanned: isEffectiveCoachTouchlineBanned,
        cooldownState: touchlineCooldownState,
        disciplineState: matchDisciplineState,
        randomRoll: roll,
      });
      if (!reactionRes.triggered || !reactionRes.outcome) {
        setInterventionBanner(
          `Instruksi pinggir lapangan belum tersedia (${touchlineAvailability.statusBadge}).`
        );
        window.setTimeout(() => setInterventionBanner(null), 2200);
        return;
      }
      const outcome = reactionRes.outcome;
      const nextState = reactionRes.nextDisciplineState;
      const simDisc = matchResult.matchDisciplineState;
      const mergedDiscipline: InMatchDisciplineAndMedicalState = {
        ...nextState,
        userYellowCardPlayerIds: Array.from(
          new Set([
            ...(simDisc?.userYellowCardPlayerIds ?? []),
            ...nextState.userYellowCardPlayerIds,
          ])
        ),
        userRedCardPlayerIds: Array.from(
          new Set([
            ...(simDisc?.userRedCardPlayerIds ?? []),
            ...nextState.userRedCardPlayerIds,
          ])
        ),
        opponentRedCardCount: Math.max(
          simDisc?.opponentRedCardCount ?? 0,
          nextState.opponentRedCardCount
        ),
        newInjuriesInMatch:
          simDisc?.newInjuriesInMatch && simDisc.newInjuriesInMatch.length > 0
            ? simDisc.newInjuriesInMatch
            : nextState.newInjuriesInMatch,
        newSuspensionsInMatch:
          simDisc?.newSuspensionsInMatch &&
          simDisc.newSuspensionsInMatch.length > 0
            ? simDisc.newSuspensionsInMatch
            : nextState.newSuspensionsInMatch,
      };
      setMatchDisciplineState(mergedDiscipline);
      setTouchlineCooldownState(reactionRes.nextCooldownState);
      onApplyMidMatchIntervention?.({
        ...matchResult,
        matchDisciplineState: mergedDiscipline,
      });
      const baseMom = createInitialMatchMomentumState(
        matchResult.supporterImpact?.effectiveMatchdayAtmosphere ?? 75
      );
      const curMomSnap = latestEntry?.liveMomentumSnapshot;
      onCheckpointLockedMatch?.({
        currentMinute: curMin,
        userGoals: isUserHome
          ? latestEntry?.runningHomeGoals ?? 0
          : latestEntry?.runningAwayGoals ?? 0,
        opponentGoals: isUserHome
          ? latestEntry?.runningAwayGoals ?? 0
          : latestEntry?.runningHomeGoals ?? 0,
        momentumState: {
          ...baseMom,
          userMomentum: curMomSnap?.userMomentum ?? baseMom.userMomentum,
          stadiumEnergy: curMomSnap?.stadiumEnergy ?? baseMom.stadiumEnergy,
          opponentComposure:
            curMomSnap?.opponentComposure ?? baseMom.opponentComposure,
        },
        disciplineState: mergedDiscipline,
        commentaryLog: visibleEntries.slice(-30).map((e) => e.commentary),
      });
      setTouchlineMomentumOffset((prev) =>
        Math.max(-20, Math.min(20, prev + outcome.silentMomentumDelta))
      );
      setTouchlineTickerNote(outcome.tickerText);
      const alertPrefix = outcome.managerRedCardIssued
        ? 'KARTU MERAH PELATIH — '
        : outcome.managerYellowCardIssued
          ? 'KARTU KUNING PELATIH — '
          : '';
      setInterventionBanner(`${alertPrefix}${outcome.tickerText}`);
      window.setTimeout(() => setInterventionBanner(null), 4600);
    },
    [
      coaches,
      isEffectiveCoachTouchlineBanned,
      isLiveComplete,
      isUserHome,
      latestEntry,
      matchDisciplineState,
      matchResult,
      matchweek,
      onApplyMidMatchIntervention,
      onCheckpointLockedMatch,
      touchlineAvailability.statusBadge,
      touchlineCooldownState,
      userClubObj?.coachId,
      visibleEntries,
    ]
  );

  const postMatchMediaPackage = useMemo(() => {
    const timelineEvents = liveEntries.map((entry) => {
      const text = `${entry.headline} ${entry.commentary}`.toLowerCase();
      let type = 'FLOW';
      if (entry.eventType === 'GOAL') {
        const isSetPiece =
          text.includes('pojok') ||
          text.includes('sudut') ||
          text.includes('corner') ||
          text.includes('tendangan bebas') ||
          text.includes('bola mati') ||
          text.includes('penalti');
        type = isSetPiece ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY';
      } else if (entry.eventType === 'CARD') {
        const isRed =
          (entry.badge ?? '').toUpperCase().includes('MERAH') ||
          text.includes('kartu merah');
        type = isRed ? 'RED_CARD' : 'YELLOW_CARD';
      }
      return {
        minute: entry.minute,
        type,
        side: entry.teamSide ?? 'NEUTRAL',
        animationCue: entry.animationCue
          ? {
              actorPlayerId: entry.animationCue.actorPlayerId,
              actorPlayerName: entry.animationCue.actorPlayerName,
              actorPosition: entry.animationCue.actorPosition,
            }
          : undefined,
      };
    });

    const calcAvgOvr = (xi: typeof matchResult.homeEvaluatedXI) => {
      if (!xi || xi.length === 0) return 70;
      const sum = xi.reduce((acc, s) => acc + (s.player.baseOvr ?? 70), 0);
      return sum / xi.length;
    };
    const userAvgOvr = calcAvgOvr(
      isUserHome ? matchResult.homeEvaluatedXI : matchResult.awayEvaluatedXI
    );
    const oppAvgOvr = calcAvgOvr(
      isUserHome ? matchResult.awayEvaluatedXI : matchResult.homeEvaluatedXI
    );

    const userCoachObj = userClubObj?.coachId
      ? coaches?.[userClubObj.coachId]
      : undefined;
    const userCoachTraits = userCoachObj?.traits ?? [];
    const userPresidentTraits = userClubObj?.presidentTraits ?? [];
    const userEvalXI = isUserHome
      ? matchResult.homeEvaluatedXI
      : matchResult.awayEvaluatedXI;
    const hasYoungStarter = (userEvalXI ?? []).some(
      (s) => (s.player?.age ?? 25) <= 21
    );
    const userRosterForInj = isUserHome ? homeRoster : awayRoster;
    const injuredCount = (userRosterForInj ?? []).filter(
      (p) => (p.injuryMatchesRemaining ?? 0) > 0
    ).length;
    const htHomeGoals = liveEntries.filter(
      (e) =>
        e.minute <= 45 &&
        e.eventType === 'GOAL' &&
        e.teamSide === 'HOME'
    ).length;
    const htAwayGoals = liveEntries.filter(
      (e) =>
        e.minute <= 45 &&
        e.eventType === 'GOAL' &&
        e.teamSide === 'AWAY'
    ).length;
    const isLeadingAtHalfTime = isUserHome
      ? htHomeGoals > htAwayGoals
      : htAwayGoals > htHomeGoals;

    return buildPostMatchMediaPackage({
      userClubName: userClubObj?.name ?? (isUserHome ? homeName : awayName),
      opponentClubName: oppClubObj?.name ?? (isUserHome ? awayName : homeName),
      isUserHome,
      userGoals: isUserHome ? matchResult.homeGoals : matchResult.awayGoals,
      opponentGoals: isUserHome ? matchResult.awayGoals : matchResult.homeGoals,
      userPhilosophy:
        (isUserHome
          ? matchResult.homePhilosophy?.profile?.philosophyName
          : matchResult.awayPhilosophy?.profile?.philosophyName) ||
        'Permainan Seimbang',
      isDerby: Boolean(matchResult.rivalry?.isRivalry),
      isGiantKilling: oppAvgOvr - userAvgOvr >= 3.5,
      totalCapPayroll,
      matchweek,
      previousHeadline: safeAtmosphere.lastMediaHeadline,
      timelineEvents,
      motmName: matchResult.motmPlayerName,
      motmRating: matchResult.motmRating,
      coachName: userCoachObj?.name ?? 'Pelatih Kepala',
      hasYoungStarter,
      injuredCount,
      coachTraits: userCoachTraits,
      presidentTraits: userPresidentTraits,
      isLeadingAtHalfTime,
      clubId: userClubObj?.id,
      supporterFanaticism: userClubObj?.supporterFanaticism,
      marketTier: userClubObj?.marketTier,
    });
  }, [
    liveEntries,
    matchResult,
    matchweek,
    totalCapPayroll,
    safeAtmosphere.lastMediaHeadline,
    isUserHome,
    homeRoster,
    awayRoster,
    userClubObj?.id,
    userClubObj?.name,
    userClubObj?.coachId,
    userClubObj?.presidentTraits,
    userClubObj?.supporterFanaticism,
    userClubObj?.marketTier,
    coaches,
    oppClubObj?.name,
    homeName,
    awayName,
  ]);

  const selectedPressOption = useMemo(
    () =>
      postMatchMediaPackage.options.find(
        (opt) => opt.id === selectedPressOptionId
      ) ?? null,
    [postMatchMediaPackage.options, selectedPressOptionId]
  );

  const pressCommitPreview = useMemo(() => {
    const userGoals = isUserHome
      ? matchResult.homeGoals
      : matchResult.awayGoals;
    const oppGoals = isUserHome
      ? matchResult.awayGoals
      : matchResult.homeGoals;
    const matchOutcome: 'W' | 'D' | 'L' =
      userGoals > oppGoals ? 'W' : userGoals < oppGoals ? 'L' : 'D';
    const userEvents = (matchResult.events ?? []).filter(
      (e) => e.teamId === userClubIdForMedia
    );
    const newRedCardPlayerIds = userEvents
      .filter((e) => e.type === 'RED_CARD')
      .map((e) => e.playerId);
    const newYellowCardPlayerIds = userEvents
      .filter((e) => e.type === 'YELLOW_CARD')
      .map((e) => e.playerId);

    const participatedSet = new Set<string>();
    const userEvaluatedXI = isUserHome
      ? matchResult.homeEvaluatedXI
      : matchResult.awayEvaluatedXI;
    for (const s of userEvaluatedXI ?? []) {
      if (s.player?.id) participatedSet.add(s.player.id);
    }
    for (const [pid, mins] of Object.entries(
      matchResult.playerMinutesPlayed ?? {}
    )) {
      if (mins > 0) participatedSet.add(pid);
    }
    for (const sub of matchResult.substitutions ?? []) {
      if (sub.teamId === userClubIdForMedia && sub.playerInId) {
        participatedSet.add(sub.playerInId);
      }
    }

    const userRoster = isUserHome ? homeRoster : awayRoster;
    const optionForCalc =
      selectedPressOption ??
      postMatchMediaPackage.options.find((o) => o.id === 'RENDAH_HATI') ??
      postMatchMediaPackage.options[0];

    if (userRoster && userRoster.length > 0) {
      const preMatchRoster = userRoster.map((dp) => {
        const pre = preMatchPlayers?.[dp.id];
        if (!pre) return dp;
        return {
          ...dp,
          suspendedMatchesRemaining:
            pre.suspendedMatchesRemaining ?? pre.suspendedWeeks ?? 0,
          yellowCardsAccumulated:
            pre.yellowCardsAccumulated ?? pre.yellowCards ?? 0,
        };
      });
      return commitPostMatchCycleWithRoster({
        currentAtmosphere: safeAtmosphere,
        mediaPackage: postMatchMediaPackage,
        selectedOption: optionForCalc,
        matchOutcome,
        roster: preMatchRoster,
        participatedPlayerIds: Array.from(participatedSet),
        newRedCardPlayerIds,
        newYellowCardPlayerIds,
      });
    }

    const nextAtmosphere = commitPostMatchCycleUpdate({
      currentAtmosphere: safeAtmosphere,
      mediaPackage: postMatchMediaPackage,
      selectedOption: optionForCalc,
      matchOutcome,
      newRedCardPlayerIds,
    });
    return {
      nextAtmosphere,
      nextRoster: [] as DynastyPlayerEntity[],
      disciplinaryNotices: [] as string[],
    };
  }, [
    isUserHome,
    homeRoster,
    awayRoster,
    preMatchPlayers,
    matchResult,
    userClubIdForMedia,
    safeAtmosphere,
    postMatchMediaPackage,
    selectedPressOption,
  ]);

  const activePressQuestionsList = useMemo(
    () => pressConferenceQuestions.slice(0, 2),
    [pressConferenceQuestions]
  );
  const areAllContextualPressAnswered = useMemo(
    () =>
      activePressQuestionsList.length > 0 &&
      activePressQuestionsList.every((q) =>
        Boolean(answeredPressByQuestionId[q.id])
      ),
    [activePressQuestionsList, answeredPressByQuestionId]
  );
  const streamlinedPostMatchHub = useMemo(() => {
    const cleanMediaArticles: CleanUiNewsItem[] = publishedMediaNews
      .slice(0, 3)
      .map((art) => ({
        id: art.id,
        templateId: art.templateId,
        week: art.week,
        outletLabel: art.outletLabel,
        headline: art.headline,
        body: art.body,
      }));
    return buildStreamlinedPostMatchHub({
      userClubName: userClubObj?.name ?? (isUserHome ? homeName : awayName),
      opponentClubName: oppClubObj?.name ?? (isUserHome ? awayName : homeName),
      userGoals: isUserHome ? matchResult.homeGoals : matchResult.awayGoals,
      opponentGoals: isUserHome ? matchResult.awayGoals : matchResult.homeGoals,
      pressQuestions: activePressQuestionsList,
      mediaArticles: cleanMediaArticles,
      flashEvents,
      choiceEvent,
    });
  }, [
    activePressQuestionsList,
    awayName,
    choiceEvent,
    flashEvents,
    homeName,
    isUserHome,
    matchResult.awayGoals,
    matchResult.homeGoals,
    oppClubObj?.name,
    publishedMediaNews,
    userClubObj?.name,
  ]);

  const handleFinishMatchdayWithAtmosphere = () => {
    if (activePressQuestionsList.length > 0) {
      if (!areAllContextualPressAnswered) {
        setPressOptionHint(true);
        setPostMatchSubTab('PRESS_CONF');
        setPhase('POST_MATCH');
        return;
      }
      onComplete();
      return;
    }
    if (!selectedPressOption) {
      setPressOptionHint(true);
      setPostMatchSubTab('PRESS_CONF');
      setPhase('POST_MATCH');
      return;
    }
    if (onCommitAtmosphere) {
      onCommitAtmosphere(
        pressCommitPreview.nextAtmosphere,
        selectedPressOption,
        pressCommitPreview.nextRoster.length > 0
          ? pressCommitPreview.nextRoster
          : undefined,
        pressCommitPreview.disciplinaryNotices
      );
    }
    onComplete();
  };

  // Progressive live core indicators for Fase 2 (diakumulasi ketat dari visibleEntries agar statistik 90' tidak bocor lebih awal)
  const liveCoreStats = useMemo(() => {
    const hFinal = matchResult.matchStats.home;
    const aFinal = matchResult.matchStats.away;
    if (isLiveComplete) {
      return {
        homeGoals: matchResult.homeGoals,
        awayGoals: matchResult.awayGoals,
        homePoss: hFinal.possession,
        awayPoss: aFinal.possession,
        homeShots: hFinal.shots,
        awayShots: aFinal.shots,
        homeYellows: homeYellowTotal,
        awayYellows: awayYellowTotal,
        homeReds: homeRedTotal,
        awayReds: awayRedTotal,
        homeXg: xgBreakdown.home.totalXg,
        awayXg: xgBreakdown.away.totalXg,
      };
    }

    let homeGoals = 0;
    let awayGoals = 0;
    let homeShots = 0;
    let awayShots = 0;
    let homeYellows = 0;
    let awayYellows = 0;
    let homeReds = 0;
    let awayReds = 0;
    let homeXg = 0;
    let awayXg = 0;
    let homeTouches = 1;
    let awayTouches = 1;

    for (const e of visibleEntries) {
      const side = e.teamSide;
      if (e.eventType === 'GOAL') {
        if (side === 'HOME') {
          homeGoals += 1;
          homeShots += 1;
          homeXg += 0.34;
          homeTouches += 1.5;
        } else if (side === 'AWAY') {
          awayGoals += 1;
          awayShots += 1;
          awayXg += 0.34;
          awayTouches += 1.5;
        }
      } else if (e.eventType === 'GREAT_SAVE') {
        // GREAT_SAVE carries defending/saving club in teamSide, so shot belongs to opposing club
        if (side === 'HOME') {
          awayShots += 1;
          awayXg += 0.19;
          awayTouches += 1.0;
        } else if (side === 'AWAY') {
          homeShots += 1;
          homeXg += 0.19;
          homeTouches += 1.0;
        }
      } else if (e.eventType === 'BIG_CHANCE_MISSED') {
        if (side === 'HOME') {
          homeShots += 1;
          homeXg += 0.24;
          homeTouches += 1.2;
        } else if (side === 'AWAY') {
          awayShots += 1;
          awayXg += 0.24;
          awayTouches += 1.2;
        }
      } else if (e.eventType === 'WOODWORK') {
        if (side === 'HOME') {
          homeShots += 1;
          homeXg += 0.18;
          homeTouches += 1.1;
        } else if (side === 'AWAY') {
          awayShots += 1;
          awayXg += 0.18;
          awayTouches += 1.1;
        }
      } else if (e.eventType === 'SHOT_BLOCKED') {
        // Defensive block by side implies a shot by opposing attacking team
        if (side === 'HOME') {
          awayShots += 1;
          awayXg += 0.07;
          awayTouches += 0.6;
        } else if (side === 'AWAY') {
          homeShots += 1;
          homeXg += 0.07;
          homeTouches += 0.6;
        }
      } else if (e.eventType === 'CARD') {
        const badgeUp = (e.badge ?? '').toUpperCase();
        const isRed =
          badgeUp.includes('MERAH') ||
          badgeUp.includes('RED') ||
          badgeUp.includes('KEDUA');
        if (isRed) {
          if (side === 'HOME') homeReds += 1;
          else if (side === 'AWAY') awayReds += 1;
        } else {
          if (side === 'HOME') homeYellows += 1;
          else if (side === 'AWAY') awayYellows += 1;
        }
      } else if (
        e.eventType === 'TACTICAL_NOTE' ||
        e.eventType === 'INTERCEPT' ||
        e.eventType === 'CLEARANCE'
      ) {
        if (side === 'HOME') homeTouches += 1.0;
        else if (side === 'AWAY') awayTouches += 1.0;
      }
    }

    const totalTouches = Math.max(1, homeTouches + awayTouches);
    const rawPoss = Math.round((homeTouches / totalTouches) * 100);
    const homePoss = Math.max(25, Math.min(75, rawPoss));
    const awayPoss = 100 - homePoss;

    return {
      homeGoals,
      awayGoals,
      homePoss,
      awayPoss,
      homeShots,
      awayShots,
      homeYellows,
      awayYellows,
      homeReds,
      awayReds,
      homeXg: Number(homeXg.toFixed(2)),
      awayXg: Number(awayXg.toFixed(2)),
    };
  }, [
    isLiveComplete,
    visibleEntries,
    matchResult.homeGoals,
    matchResult.awayGoals,
    matchResult.matchStats,
    homeYellowTotal,
    awayYellowTotal,
    homeRedTotal,
    awayRedTotal,
    xgBreakdown,
  ]);

  // Standings rank & last 5 M-S-K form chips for Phase 1
  const teamStandingsSummary = useMemo(() => {
    const mapForm = (clubId: string): Array<'M' | 'S' | 'K'> => {
      if (fixtures && fixtures.length > 0) {
        const played = fixtures
          .filter(
            (f) =>
              f.played &&
              (f.homeClubId === clubId || f.awayClubId === clubId) &&
              typeof f.homeGoals === 'number' &&
              typeof f.awayGoals === 'number'
          )
          .sort((a, b) => b.matchweek - a.matchweek)
          .slice(0, 5)
          .reverse();
        if (played.length > 0) {
          return played.map((f) => {
            const isHome = f.homeClubId === clubId;
            const gf = isHome ? f.homeGoals ?? 0 : f.awayGoals ?? 0;
            const ga = isHome ? f.awayGoals ?? 0 : f.homeGoals ?? 0;
            if (gf > ga) return 'M';
            if (gf === ga) return 'S';
            return 'K';
          });
        }
      }
      const fallback = clubs[clubId]?.recentForm ?? [];
      return fallback.slice(-5).map((rf) =>
        rf.result === 'W' ? 'M' : rf.result === 'D' ? 'S' : 'K'
      );
    };

    const standings =
      fixtures && fixtures.length > 0
        ? computeLeagueStandings(clubs, fixtures)
        : [];
    const homeRow = standings.find((r) => r.clubId === matchResult.homeClubId);
    const awayRow = standings.find((r) => r.clubId === matchResult.awayClubId);

    return {
      homeRank: homeRow?.rank ?? null,
      awayRank: awayRow?.rank ?? null,
      homePts: homeRow?.pts ?? null,
      awayPts: awayRow?.pts ?? null,
      homeForm: mapForm(matchResult.homeClubId),
      awayForm: mapForm(matchResult.awayClubId),
    };
  }, [clubs, fixtures, matchResult.homeClubId, matchResult.awayClubId]);

  // Smooth auto-scroll inside commentary container only if user hasn't scrolled up
  const scrollToLatestIfFollowing = useCallback(() => {
    if (isUserScrolledUpRef.current) return;
    const container = commentaryScrollRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, []);

  const handleCommentaryScroll = () => {
    const el = commentaryScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 110;
    if (scrolledUp !== isUserScrolledUpRef.current) {
      isUserScrolledUpRef.current = scrolledUp;
      setIsScrolledUp(scrolledUp);
    }
  };

  const handleJumpToLatest = () => {
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
    const container = commentaryScrollRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  };

  // Safe React-node highlighter for scorer/assist names inside goal commentary
  const renderCommentaryText = useCallback(
    (entry: LiveCommentaryEntry, text: string) => {
      if (entry.eventType !== 'GOAL') return text;
      const names: string[] = [];
      for (const g of matchResult.goals) {
        if (Math.abs(g.minute - entry.minute) <= 1) {
          if (g.scorerName) names.push(g.scorerName);
          if (g.assistName) names.push(g.assistName);
        }
      }
      if (names.length === 0) return text;
      const uniqueNames = Array.from(new Set(names)).sort(
        (a, b) => b.length - a.length
      );
      const escaped = uniqueNames.map((n) =>
        n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      );
      const regex = new RegExp(`(${escaped.join('|')})`, 'g');
      const parts = text.split(regex);
      return parts.map((part, i) =>
        uniqueNames.includes(part) ? (
          <strong key={`hl-${i}`} className="font-extrabold text-amber-200">
            {part}
          </strong>
        ) : (
          <React.Fragment key={`tx-${i}`}>{part}</React.Fragment>
        )
      );
    },
    [matchResult.goals]
  );

  // Character-by-character typewriter effect (1x) & exact 2400ms / 1100ms / 480ms pacing
  useEffect(() => {
    if (phase !== 'LIVE_MATCH' || isPaused || isLiveComplete || !activeEntry) {
      return;
    }

    // Pada 2x (1100ms) dan 3x (480ms), tampilkan baris penuh secara instan agar terbaca jelas & tepat tempo
    if (speed >= 2) {
      if (typedCharCount < activeText.length) {
        setTypedCharCount(activeText.length);
      }
      if (!isLastEntry) {
        const timer = window.setTimeout(() => {
          setCurrentEntryIndex((prev) => Math.min(totalEntries - 1, prev + 1));
          setTypedCharCount(0);
        }, getInterEntryIntervalMs(speed));
        return () => window.clearTimeout(timer);
      }
      return;
    }

    if (typedCharCount < activeText.length) {
      const prevChar =
        typedCharCount > 0 ? activeText[typedCharCount - 1] : '';
      const delayMs =
        typedCharCount === 0 ? 35 : getCharDelayMs(prevChar, speed);
      const timer = window.setTimeout(() => {
        setTypedCharCount((prev) => Math.min(activeText.length, prev + 1));
      }, delayMs);
      return () => window.clearTimeout(timer);
    }

    // Active entry finished typing -> hold remaining pause to ~2400ms total before advancing
    if (!isLastEntry) {
      const pauseMs = getInterEntryPauseMs(activeEntry, speed);
      const timer = window.setTimeout(() => {
        setCurrentEntryIndex((prev) => Math.min(totalEntries - 1, prev + 1));
        setTypedCharCount(0);
      }, pauseMs);
      return () => window.clearTimeout(timer);
    }
  }, [
    phase,
    isPaused,
    isLiveComplete,
    isLastEntry,
    activeEntry,
    activeText,
    typedCharCount,
    speed,
    totalEntries,
  ]);

  // Smooth auto-scroll when a new entry appears or finishes typing
  useEffect(() => {
    if (phase !== 'LIVE_MATCH') return;
    scrollToLatestIfFollowing();
  }, [phase, safeCurrentIdx, isCurrentEntryTyped, scrollToLatestIfFollowing]);

  // Reset scroll to top when switching phases
  useEffect(() => {
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase]);

  const matchFanaticism =
    matchResult.supporterImpact?.effectiveMatchdayAtmosphere ?? 75;
  const isDerbyFixture = Boolean(matchResult.rivalry?.isRivalry);

  // Simpan checkpoint laga terkunci pada kejadian krusial (GOL, KARTU, CEDERA, HALFTIME, FULLTIME)
  useEffect(() => {
    if (phase !== 'LIVE_MATCH' || !onCheckpointLockedMatch || !activeEntry) {
      return;
    }
    const isCrucialCheckpoint =
      activeEntry.eventType === 'GOAL' ||
      activeEntry.eventType === 'CARD' ||
      activeEntry.eventType === 'INJURY' ||
      activeEntry.eventType === 'HALFTIME' ||
      activeEntry.eventType === 'FULLTIME' ||
      isLiveComplete;
    if (!isCrucialCheckpoint) return;

    const cpKey = `${safeCurrentIdx}_${activeEntry.minute}_${activeEntry.eventType}_${isLiveComplete ? 1 : 0}`;
    if (lastCheckpointKeyRef.current === cpKey) return;
    lastCheckpointKeyRef.current = cpKey;

    const baseMom = createInitialMatchMomentumState(matchFanaticism);
    const snap = activeEntry.liveMomentumSnapshot;
    onCheckpointLockedMatch({
      currentMinute: activeEntry.minute,
      userGoals: isUserHome
        ? activeEntry.runningHomeGoals
        : activeEntry.runningAwayGoals,
      opponentGoals: isUserHome
        ? activeEntry.runningAwayGoals
        : activeEntry.runningHomeGoals,
      momentumState: {
        ...baseMom,
        userMomentum: snap?.userMomentum ?? baseMom.userMomentum,
        stadiumEnergy: snap?.stadiumEnergy ?? baseMom.stadiumEnergy,
        opponentComposure:
          snap?.opponentComposure ?? baseMom.opponentComposure,
      },
      disciplineState: matchDisciplineState,
      commentaryLog: visibleEntries.slice(-30).map((e) => e.commentary),
    });
  }, [
    phase,
    activeEntry,
    safeCurrentIdx,
    isLiveComplete,
    isUserHome,
    matchFanaticism,
    matchDisciplineState,
    visibleEntries,
    onCheckpointLockedMatch,
  ]);

  const handleStartLive = () => {
    const engine = getDualAudio();
    engine.unlockFromUserGesture();
    engine.setPlaybackState({
      speed,
      isPaused: false,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    const initialMom = createInitialMatchMomentumState(matchFanaticism);
    onKickoffLockMatch?.({
      initialMomentumState: initialMom,
      initialDisciplineState: matchDisciplineState,
    });
    lastSpokenEntryKeyRef.current = null;
    setCurrentEntryIndex(0);
    setTypedCharCount(0);
    setIsPaused(false);
    setShowLiveDetails(false);
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
    setPhase('LIVE_MATCH');
  };

  const handleFinishCurrentEntry = () => {
    if (!activeEntry || isCurrentEntryTyped) return;
    setTypedCharCount(activeText.length);
  };

  const handleSkipToFulltime = () => {
    stopAllMatchAudio();
    getDualAudio().setPlaybackState({
      speed,
      isPaused: true,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    const lastIdx = Math.max(0, totalEntries - 1);
    const lastEntry = liveEntries[lastIdx];
    const lastTextLen = lastEntry?.commentary.length ?? 0;
    lastSpokenEntryKeyRef.current = `${lastIdx}-${lastEntry?.minute ?? ''}-${lastEntry?.eventType ?? ''}`;
    if (onCheckpointLockedMatch && lastEntry) {
      const baseMom = createInitialMatchMomentumState(matchFanaticism);
      const snap = lastEntry.liveMomentumSnapshot;
      onCheckpointLockedMatch({
        currentMinute: lastEntry.minute,
        userGoals: isUserHome
          ? lastEntry.runningHomeGoals
          : lastEntry.runningAwayGoals,
        opponentGoals: isUserHome
          ? lastEntry.runningAwayGoals
          : lastEntry.runningHomeGoals,
        momentumState: {
          ...baseMom,
          userMomentum: snap?.userMomentum ?? baseMom.userMomentum,
          stadiumEnergy: snap?.stadiumEnergy ?? baseMom.stadiumEnergy,
          opponentComposure:
            snap?.opponentComposure ?? baseMom.opponentComposure,
        },
        disciplineState: matchDisciplineState,
        commentaryLog: liveEntries.slice(-30).map((e) => e.commentary),
      });
    }
    setCurrentEntryIndex(lastIdx);
    setTypedCharCount(lastTextLen);
    setIsPaused(false);
    setShowLiveDetails(false);
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
  };

  const handleSetAudioMode = (next: MatchAudioMode) => {
    updateMatchDisplaySettings({ audioMode: next });
    setEnglishCommentaryMuted(next !== 'LENGKAP');
    const engine = getDualAudio();
    engine.unlockFromUserGesture();

    if (next === 'SENYAP') {
      stopAllMatchAudio();
      engine.setPlaybackState({
        speed,
        isPaused: true,
        isMuted: true,
        enableCommentary: false,
      });
    } else {
      if (next === 'SUPORTER_SAJA') {
        stopEnglishCommentaryVoice();
      }
      engine.setPlaybackState({
        speed,
        isPaused: phase !== 'LIVE_MATCH' || isPaused || isLiveComplete,
        isMuted: false,
        enableCommentary: next === 'LENGKAP',
      });
    }
  };

  const handleCycleAudioMode = () => {
    const next: MatchAudioMode =
      audioMode === 'LENGKAP'
        ? 'SUPORTER_SAJA'
        : audioMode === 'SUPORTER_SAJA'
          ? 'SENYAP'
          : 'LENGKAP';
    handleSetAudioMode(next);
  };

  const handleChangeSpeed = (nextSpeed: PlaybackSpeed) => {
    const engine = getDualAudio();
    engine.unlockFromUserGesture();
    engine.setPlaybackState({
      speed: nextSpeed,
      isPaused: phase !== 'LIVE_MATCH' || isLiveComplete,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
    setSpeed(nextSpeed);
    setIsPaused(false);
    setShowLiveDetails(false);
  };

  // Sinkronkan status audio ganda (1x komentator TTS vs 2x/3x atmosfer stadion SFX)
  useEffect(() => {
    const engine = getDualAudio();
    const shouldPauseAudio =
      phase !== 'LIVE_MATCH' || isPaused || isLiveComplete;
    engine.setPlaybackState({
      speed,
      isPaused: shouldPauseAudio,
      isMuted: audioMode === 'SENYAP',
      enableCommentary: audioMode === 'LENGKAP',
    });
  }, [phase, isPaused, audioMode, isLiveComplete, speed, getDualAudio]);

  // Teruskan setiap kejadian baru ke MatchDualAudioEngine
  useEffect(() => {
    if (phase !== 'LIVE_MATCH' || isPaused || audioMode === 'SENYAP') {
      return;
    }
    const idx = visibleEntries.length - 1;
    if (idx < 0) return;
    const entry = visibleEntries[idx];
    const pitchEv = latestPitchEvent;
    const entryKey = `${idx}-${entry.minute}-${entry.eventType}`;
    if (lastSpokenEntryKeyRef.current === entryKey) return;
    lastSpokenEntryKeyRef.current = entryKey;

    const kind = pitchEv?.kind ?? 'FLOW';
    let timelineType: LiveMatchTimelineEvent['type'] = 'TACTICAL_SHIFT';
    if (kind === 'GOAL_SET_PIECE') timelineType = 'GOAL_SET_PIECE';
    else if (kind === 'GOAL_OPEN_PLAY' || entry.eventType === 'GOAL') {
      timelineType = 'GOAL';
    } else if (kind === 'BIG_CHANCE_SAVED' || entry.eventType === 'GREAT_SAVE') {
      timelineType = 'SHOT_SAVED';
    } else if (
      kind === 'BIG_CHANCE_MISSED' ||
      kind === 'WOODWORK' ||
      entry.eventType === 'BIG_CHANCE_MISSED' ||
      entry.eventType === 'WOODWORK'
    ) {
      timelineType = 'SHOT_OFF_TARGET';
    } else if (kind === 'RED_CARD') {
      timelineType = 'RED_CARD';
    } else if (kind === 'YELLOW_CARD') {
      timelineType = 'YELLOW_CARD';
    } else if (
      kind === 'TACTICAL_SUB' ||
      kind === 'INJURY_SUB' ||
      entry.eventType === 'SUBSTITUTION'
    ) {
      timelineType = 'SUBSTITUTION';
    } else if (kind === 'HALFTIME' || entry.eventType === 'HALFTIME') {
      timelineType = 'HALF_TIME';
    } else if (kind === 'FULLTIME' || entry.eventType === 'FULLTIME') {
      timelineType = 'FULL_TIME';
    }

    let englishCueType: EnglishMatchCueType = 'TACKLE';
    const rawCommLower = `${entry.headline ?? ''} ${entry.commentary ?? ''}`.toLowerCase();
    if (kind === 'KICKOFF' || entry.eventType === 'KICKOFF') {
      englishCueType = 'KICKOFF';
    } else if (kind === 'GOAL_SET_PIECE' || kind === 'GOAL_OPEN_PLAY' || entry.eventType === 'GOAL') {
      englishCueType = 'GOAL';
    } else if (kind === 'BIG_CHANCE_SAVED' || entry.eventType === 'GREAT_SAVE') {
      englishCueType = 'SAVE';
    } else if (
      kind === 'BIG_CHANCE_MISSED' ||
      kind === 'WOODWORK' ||
      entry.eventType === 'BIG_CHANCE_MISSED' ||
      entry.eventType === 'WOODWORK'
    ) {
      englishCueType = 'MISS';
    } else if (kind === 'RED_CARD') {
      englishCueType = 'RED_CARD';
    } else if (kind === 'YELLOW_CARD' || entry.eventType === 'CARD') {
      englishCueType = rawCommLower.includes('merah') ? 'RED_CARD' : 'YELLOW_CARD';
    } else if (kind === 'HALFTIME' || entry.eventType === 'HALFTIME') {
      englishCueType = 'HALFTIME';
    } else if (kind === 'FULLTIME' || entry.eventType === 'FULLTIME') {
      englishCueType = 'FULLTIME';
    } else if (
      rawCommLower.includes('dribble') ||
      rawCommLower.includes('giring') ||
      rawCommLower.includes('melewati') ||
      rawCommLower.includes('lari')
    ) {
      englishCueType = 'DRIBBLE_RUN';
    } else {
      englishCueType = 'TACKLE';
    }

    const activeSideName = pitchEv?.side === 'AWAY' ? awayName : homeName;
    const actorName =
      pitchEv?.animationCue?.actorPlayerName ??
      (pitchEv?.side === 'AWAY' ? awayName : homeName);

    const dualEvent: LiveMatchTimelineEvent = {
      id: entryKey,
      minute: entry.minute,
      side: pitchEv?.side === 'AWAY' ? 'AWAY' : 'HOME',
      type: timelineType,
      primaryPlayerId: pitchEv?.animationCue?.actorPlayerId,
      primaryPlayerName: actorName,
      secondaryPlayerId: pitchEv?.animationCue?.partnerPlayerId,
      secondaryPlayerName: pitchEv?.animationCue?.partnerPlayerName,
      commentaryText: `${entry.headline ? `${entry.headline}. ` : ''}${entry.commentary}`,
      homeScoreAfter: entry.runningHomeGoals,
      awayScoreAfter: entry.runningAwayGoals,
    };

    getDualAudio().handleMatchEvent(dualEvent, {
      homeName,
      awayName,
      clubName: activeSideName,
      playerName: actorName,
      englishCueType,
      expressiveEnglishLine: entry.expressiveCommentaryEn ?? entry.voiceCueEn,
      commentaryIntensity: entry.commentaryIntensity,
    });
  }, [
    phase,
    isPaused,
    audioMode,
    speed,
    visibleEntries,
    latestPitchEvent,
    homeName,
    awayName,
    getDualAudio,
  ]);

  const steps: Array<{ id: BroadcastPhase; num: number; label: string }> = [
    { id: 'PRE_MATCH', num: 1, label: 'Pra-Pertandingan' },
    { id: 'LIVE_MATCH', num: 2, label: 'Jalannya Pertandingan' },
    { id: 'POST_MATCH', num: 3, label: 'Pasca-Pertandingan' },
    { id: 'MEDIA_SOCIAL', num: 4, label: 'Sorotan Media & Medsos Liga' },
  ];

  const phaseOrder: Record<BroadcastPhase, number> = {
    PRE_MATCH: 1,
    LIVE_MATCH: 2,
    POST_MATCH: 3,
    MEDIA_SOCIAL: 4,
  };

  const currentEntryFraction =
    activeText.length > 0
      ? Math.min(1, typedCharCount / activeText.length)
      : 1;
  const liveProgressPct =
    totalEntries > 0
      ? Math.round(((safeCurrentIdx + currentEntryFraction) / totalEntries) * 100)
      : 100;

  const statRows = useMemo(() => {
    const h = matchResult.matchStats.home;
    const a = matchResult.matchStats.away;
    const pct = (hv: number, av: number) => {
      const t = hv + av;
      if (t <= 0) return { hPct: 50, aPct: 50 };
      const hPct = Math.round((hv / t) * 100);
      return { hPct, aPct: 100 - hPct };
    };
    return [
      {
        label: 'Penguasaan Bola',
        hText: `${h.possession}%`,
        aText: `${a.possession}%`,
        ...pct(h.possession, a.possession),
      },
      {
        label: 'Tembakan (Tepat)',
        hText: `${h.shots} (${h.shotsOnTarget})`,
        aText: `${a.shots} (${a.shotsOnTarget})`,
        ...pct(h.shots, a.shots),
      },
      {
        label: 'Peluang Emas',
        hText: `${h.bigChances}`,
        aText: `${a.bigChances}`,
        ...pct(h.bigChances, a.bigChances),
      },
      {
        label: 'Penyelamatan Kiper',
        hText: `${h.saves}`,
        aText: `${a.saves}`,
        ...pct(h.saves, a.saves),
      },
      {
        label: 'Pelanggaran (Fouls)',
        hText: `${homeFoulsTotal}`,
        aText: `${awayFoulsTotal}`,
        ...pct(homeFoulsTotal, awayFoulsTotal),
      },
      {
        label: 'Kartu Kuning',
        hText: `${homeYellowTotal}`,
        aText: `${awayYellowTotal}`,
        ...pct(homeYellowTotal, awayYellowTotal),
      },
      {
        label: 'Kartu Merah',
        hText: `${homeRedTotal}`,
        aText: `${awayRedTotal}`,
        ...pct(homeRedTotal, awayRedTotal),
      },
      {
        label: 'Intersep Outfield',
        hText: `${h.interceptions ?? 0}`,
        aText: `${a.interceptions ?? 0}`,
        ...pct(h.interceptions ?? 0, a.interceptions ?? 0),
      },
      {
        label: 'Sapuan & Blok',
        hText: `${(h.clearances ?? 0) + (h.shotsBlocked ?? 0)}`,
        aText: `${(a.clearances ?? 0) + (a.shotsBlocked ?? 0)}`,
        ...pct(
          (h.clearances ?? 0) + (h.shotsBlocked ?? 0),
          (a.clearances ?? 0) + (a.shotsBlocked ?? 0)
        ),
      },
      {
        label: 'Sweeper Keeper',
        hText: `${h.sweeperRushes ?? 0}`,
        aText: `${a.sweeperRushes ?? 0}`,
        ...pct(h.sweeperRushes ?? 0, a.sweeperRushes ?? 0),
      },
    ];
  }, [
    matchResult.matchStats,
    homeFoulsTotal,
    awayFoulsTotal,
    homeYellowTotal,
    awayYellowTotal,
    homeRedTotal,
    awayRedTotal,
  ]);

  const defensiveSpotlight = useMemo(() => {
    const countsByPlayer = new Map<
      string,
      { interceptions: number; clearances: number; blocks: number; sweeper: number; blunder: boolean }
    >();
    const ensure = (pid: string) => {
      let row = countsByPlayer.get(pid);
      if (!row) {
        row = { interceptions: 0, clearances: 0, blocks: 0, sweeper: 0, blunder: false };
        countsByPlayer.set(pid, row);
      }
      return row;
    };
    for (const ev of matchResult.matchEvents) {
      if (!ev.playerId) continue;
      if (ev.type === 'INTERCEPT') ensure(ev.playerId).interceptions += 1;
      else if (ev.type === 'CLEARANCE') ensure(ev.playerId).clearances += 1;
      else if (ev.type === 'SHOT_BLOCKED') ensure(ev.playerId).blocks += 1;
      else if (ev.type === 'GK_SWEEPER_RUSH') ensure(ev.playerId).sweeper += 1;
      else if (ev.type === 'BLUNDER') ensure(ev.playerId).blunder = true;
    }

    const allLines = [
      ...(matchResult.homePlayerStats ?? []),
      ...(matchResult.awayPlayerStats ?? []),
    ];
    return allLines
      .map((line) => {
        const d = countsByPlayer.get(line.playerId) ?? {
          interceptions: 0,
          clearances: 0,
          blocks: 0,
          sweeper: 0,
          blunder: false,
        };
        const totalDef = d.interceptions + d.clearances + d.blocks + d.sweeper;
        return { line, ...d, totalDef };
      })
      .filter((item) => item.totalDef > 0 || item.blunder)
      .sort((a, b) => {
        if (a.blunder !== b.blunder) return a.blunder ? -1 : 1;
        if (b.totalDef !== a.totalDef) return b.totalDef - a.totalDef;
        return b.line.matchRating - a.line.matchRating;
      })
      .slice(0, 8);
  }, [
    matchResult.matchEvents,
    matchResult.homePlayerStats,
    matchResult.awayPlayerStats,
  ]);

  const nextWeekConsequences = useMemo(() => {
    const teamByPlayerId = new Map<
      string,
      { teamId: string; teamShort: string; isGamerClub: boolean }
    >();
    const registerClubPlayers = (
      clubId: string,
      shortName: string,
      club?: ClubState
    ) => {
      if (!club) return;
      const isGamer = gamerClubId === clubId;
      for (const pid of [...club.startingXI, ...club.bench]) {
        teamByPlayerId.set(pid, {
          teamId: clubId,
          teamShort: shortName,
          isGamerClub: isGamer,
        });
      }
    };
    registerClubPlayers(matchResult.homeClubId, homeShort, homeClub);
    registerClubPlayers(matchResult.awayClubId, awayShort, awayClub);
    for (const line of matchResult.homePlayerStats ?? []) {
      teamByPlayerId.set(line.playerId, {
        teamId: matchResult.homeClubId,
        teamShort: homeShort,
        isGamerClub: gamerClubId === matchResult.homeClubId,
      });
    }
    for (const line of matchResult.awayPlayerStats ?? []) {
      teamByPlayerId.set(line.playerId, {
        teamId: matchResult.awayClubId,
        teamShort: awayShort,
        isGamerClub: gamerClubId === matchResult.awayClubId,
      });
    }

    const disciplineNoteByPlayer = new Map<string, string>();
    const accumulationSuspendedIds = new Set<string>();
    for (const ev of matchResult.events) {
      if (ev.type === 'YELLOW_CARD' && ev.suspendedNextWeek) {
        accumulationSuspendedIds.add(ev.playerId);
        disciplineNoteByPlayer.set(
          ev.playerId,
          'Akumulasi 5 Kartu Kuning'
        );
      } else if (ev.type === 'RED_CARD') {
        disciplineNoteByPlayer.set(
          ev.playerId,
          ev.isSecondYellow ? 'Kartu Kuning Kedua' : 'Kartu Merah Langsung'
        );
      }
    }

    const consequencesMap = matchResult.postMatchConsequences ?? {};
    const playerIds = Array.from(
      new Set([
        ...Object.keys(consequencesMap),
        ...Array.from(accumulationSuspendedIds),
      ])
    );

    const injuryEventByPlayer = new Map<
      string,
      (typeof matchResult.events)[number]
    >();
    const cardEventByPlayer = new Map<
      string,
      (typeof matchResult.events)[number]
    >();
    for (const ev of matchResult.events) {
      if (ev.type === 'INJURY') {
        injuryEventByPlayer.set(ev.playerId, ev);
      } else if (
        ev.type === 'RED_CARD' ||
        (ev.type === 'YELLOW_CARD' && ev.suspendedNextWeek)
      ) {
        cardEventByPlayer.set(ev.playerId, ev);
      }
    }

    type ImpactItem = {
      playerId: string;
      playerName: string;
      teamShort: string;
      isGamerClub: boolean;
      suspendedMatches: number;
      suspensionReason: string | null;
      injuredMatches: number;
      injuryReason: string | null;
      injuryCauseLabel: string | null;
      preOvr: number | null;
      postOvr: number | null;
      ovrLevelChange: number;
      ovrProgressDelta: number;
      severityRank: number;
    };

    const items: ImpactItem[] = [];

    for (const pid of playerIds) {
      const cons = consequencesMap[pid];
      const teamInfo = teamByPlayerId.get(pid);
      const preP = preMatchPlayers?.[pid];
      const postP = players?.[pid];

      const playerName =
        cons?.playerName ?? postP?.name ?? preP?.name ?? pid;
      const isGamer = teamInfo?.isGamerClub ?? false;
      const teamShort = teamInfo?.teamShort ?? '';

      const preYellows = preP
        ? preP.seasonYellowCards ?? preP.yellowCards ?? 0
        : 0;
      const yellowAccTriggered =
        accumulationSuspendedIds.has(pid) ||
        (cons &&
          cons.yellowCardsEarned > 0 &&
          Math.floor((preYellows + cons.yellowCardsEarned) / 5) >
            Math.floor(preYellows / 5));

      const suspendedFromCons = cons?.suspendedMatchesAdded ?? 0;
      const postSuspRemaining =
        postP?.suspendedMatchesRemaining ?? postP?.suspendedWeeks ?? 0;
      const suspendedMatches =
        suspendedFromCons > 0
          ? Math.max(suspendedFromCons, postSuspRemaining)
          : yellowAccTriggered
            ? Math.max(1, postSuspRemaining)
            : 0;

      const cardEv = cardEventByPlayer.get(pid);
      const cardIncident = cons?.cardIncident ?? cardEv?.cardIncident;
      const baseNote = disciplineNoteByPlayer.get(pid);
      let suspensionReason: string | null = null;
      if (suspendedMatches > 0) {
        if (yellowAccTriggered && !cons?.redCardEarned && cardEv?.type !== 'RED_CARD') {
          suspensionReason = 'Akumulasi 5 Kartu Kuning';
        } else if (cardIncident?.disciplineLabel) {
          const kindPrefix =
            cardIncident.cardKind === 'SECOND_YELLOW'
              ? 'Kartu Kuning Kedua'
              : cardIncident.cardKind === 'RED'
                ? 'Kartu Merah Langsung'
                : baseNote;
          suspensionReason =
            kindPrefix &&
            !cardIncident.disciplineLabel
              .toLowerCase()
              .includes(kindPrefix.toLowerCase())
              ? `${kindPrefix}: ${cardIncident.disciplineLabel}`
              : cardIncident.disciplineLabel;
        } else {
          suspensionReason =
            baseNote ??
            (suspendedFromCons >= 3
              ? 'Kartu Merah Langsung: Kerusuhan Lapangan'
              : cons?.redCardEarned
                ? 'Kartu Merah Langsung'
                : 'Akumulasi Kartu Kuning');
        }
      }

      const injuredFromCons = cons?.injuredMatchesAdded ?? 0;
      const postInjRemaining =
        postP?.injuredMatchesRemaining ?? postP?.injuryWeeks ?? 0;
      const injuredMatches =
        injuredFromCons > 0
          ? Math.max(injuredFromCons, postInjRemaining)
          : 0;
      const injEv = injuryEventByPlayer.get(pid);
      const injuryReport = cons?.injuryReport ?? injEv?.injuryReport;
      const injuryReason =
        injuredMatches > 0
          ? injuryReport?.diagnosisLabel ??
            cons?.injuryReason ??
            'Cedera dalam pertandingan'
          : null;
      const injuryCauseLabel =
        injuredMatches > 0
          ? getInjuryCauseCategoryLabel(
              injuryReport?.cause ??
                (injEv?.injurySource === 'OPPONENT_FOUL'
                  ? 'TACKLE_IMPACT'
                  : 'MUSCLE_OVEREXERTION')
            )
          : null;

      const preOvr = typeof preP?.baseOvr === 'number' ? preP.baseOvr : null;
      const postOvr = typeof postP?.baseOvr === 'number' ? postP.baseOvr : null;
      const ovrLevelChange =
        preOvr !== null && postOvr !== null ? postOvr - preOvr : 0;
      const ovrProgressDelta = cons?.ovrDelta ?? 0;
      const hasNotableOvrChange =
        ovrLevelChange !== 0 || Math.abs(ovrProgressDelta) >= 0.14;

      if (
        suspendedMatches === 0 &&
        injuredMatches === 0 &&
        !hasNotableOvrChange
      ) {
        continue;
      }

      const severityRank =
        (isGamer ? 100 : 0) +
        (suspendedMatches > 0 ? 40 : 0) +
        (injuredMatches > 0 ? 35 : 0) +
        (ovrLevelChange !== 0 ? 25 : 0) +
        Math.abs(ovrProgressDelta);

      items.push({
        playerId: pid,
        playerName,
        teamShort,
        isGamerClub: isGamer,
        suspendedMatches,
        suspensionReason,
        injuredMatches,
        injuryReason,
        injuryCauseLabel,
        preOvr,
        postOvr,
        ovrLevelChange,
        ovrProgressDelta,
        severityRank,
      });
    }

    return items.sort((a, b) => b.severityRank - a.severityRank);
  }, [
    matchResult.postMatchConsequences,
    matchResult.homePlayerStats,
    matchResult.awayPlayerStats,
    matchResult.homeClubId,
    matchResult.awayClubId,
    matchResult.events,
    homeShort,
    awayShort,
    gamerClubId,
    preMatchPlayers,
    players,
    clubs,
  ]);

  const allTimeH2hNormalized = useMemo(() => {
    const rec = headToHead.allTimeRecord;
    if (!rec) return null;
    const isHomeA = rec.clubAId === matchResult.homeClubId;
    const homeWins = isHomeA ? rec.clubAWins : rec.clubBWins;
    const awayWins = isHomeA ? rec.clubBWins : rec.clubAWins;
    const homeGoals = isHomeA ? rec.clubAGoals : rec.clubBGoals;
    const awayGoals = isHomeA ? rec.clubBGoals : rec.clubAGoals;
    const streakClubName =
      rec.unbeatenStreakClubId === matchResult.homeClubId
        ? homeName
        : rec.unbeatenStreakClubId === matchResult.awayClubId
          ? awayName
          : null;
    return {
      totalMatches: rec.totalMatches,
      homeWins,
      awayWins,
      draws: rec.draws,
      homeGoals,
      awayGoals,
      biggestWinSummary: rec.biggestWinSummary,
      lastResultSummary: rec.lastResultSummary,
      streakClubName,
      unbeatenStreakCount: rec.unbeatenStreakCount,
    };
  }, [headToHead.allTimeRecord, matchResult.homeClubId, matchResult.awayClubId, homeName, awayName]);

  const homePhilStyle = getPhilosophyTierStyle(matchResult.homePhilosophy.tier);
  const awayPhilStyle = getPhilosophyTierStyle(matchResult.awayPhilosophy.tier);

  const renderRivalryAtmosphereBadge = (extraCls = '') => {
    if (!rivalryBadge) return null;
    const Icon =
      rivalryBadge.icon === 'warzone'
        ? Flame
        : rivalryBadge.icon === 'deadlock'
          ? Shield
          : Swords;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${rivalryBadge.cls} ${extraCls}`}
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span>{rivalryBadge.label}</span>
      </span>
    );
  };

  const renderPitchWeatherBadge = (extraCls = '') => {
    const pw = matchResult.pitchAndWeather;
    if (!pw) return null;
    const { Icon, cls, iconCls } = getPitchWeatherVisual(pw);
    return (
      <span
        title={pw.tempoNote}
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${cls} ${extraCls}`}
      >
        <Icon className={`h-3 w-3 shrink-0 ${iconCls}`} />
        <span className="truncate">
          {pw.weatherLabel} • {pw.pitchConditionLabel}
        </span>
      </span>
    );
  };

  if (phase === 'LIVE_MATCH') {
    const formatSlug = (raw?: string) =>
      raw
        ? raw
            .replace(/-/g, ' ')
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase())
        : '—';

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Siaran Langsung Pertandingan"
        className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-slate-950"
      >
        {/* 1. Header Skor Ringkas (flex-none, tanpa sticky/fixed menumpuk komentar) */}
        <header className="safe-top flex-none border-b border-slate-800 bg-slate-900 px-3 py-2">
          {/* Baris 1: Nama Klub Kandang, Skor Besar, Menit Berjalan (pill hijau), Nama Klub Tandang */}
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
              <span className="truncate font-display text-xs font-bold text-slate-100 sm:text-base">
                {homeName}
              </span>
              <ClubBadge
                clubId={matchResult.homeClubId}
                shortName={homeShort}
                clubName={homeName}
                size="sm"
              />
            </div>

            <div className="flex shrink-0 flex-col items-center gap-0.5">
              <div
                className={`rounded-lg border px-2.5 py-0.5 font-mono text-2xl font-extrabold leading-none tabular-nums transition-colors ${
                  latestEntry?.eventType === 'GOAL'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-950 text-white'
                }`}
              >
                {liveCoreStats.homeGoals}-{liveCoreStats.awayGoals}
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold leading-none tabular-nums ${
                  isLiveComplete
                    ? 'bg-emerald-500 text-slate-950'
                    : isPaused
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                }`}
              >
                {!isLiveComplete && !isPaused && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                )}
                {isLiveComplete
                  ? matchResult.walkoverResult?.triggered
                    ? `WO ${matchResult.walkoverResult.minute}'`
                    : `FT ${latestEntry?.displayMinuteLabel ?? `${latestEntry?.minute ?? 90}'`}`
                  : isPaused
                    ? `JEDA ${latestEntry?.displayMinuteLabel ?? `${latestEntry?.minute ?? 0}'`}`
                    : `${latestEntry?.displayMinuteLabel ?? `${latestEntry?.minute ?? 0}'`}`}
              </span>
              {(latestEntry?.minute ?? 0) >= 45 &&
                (latestEntry?.minute ?? 0) <= 45 &&
                (matchResult.stoppageTimeFirstHalf ?? 0) > 0 && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                    +{matchResult.stoppageTimeFirstHalf}&apos;
                  </span>
                )}
              {(latestEntry?.minute ?? 0) >= 90 &&
                !matchResult.walkoverResult?.triggered &&
                (matchResult.stoppageTimeSecondHalf ?? 0) > 0 && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                    +{matchResult.stoppageTimeSecondHalf}&apos;
                  </span>
                )}
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
              <ClubBadge
                clubId={matchResult.awayClubId}
                shortName={awayShort}
                clubName={awayName}
                size="sm"
              />
              <span className="truncate font-display text-xs font-bold text-slate-100 sm:text-base">
                {awayName}
              </span>
            </div>
          </div>

          {isLiveComplete && matchResult.walkoverResult?.triggered && (
            <div className="mx-auto mt-1.5 max-w-4xl rounded-xl border border-rose-500/55 bg-rose-950/60 px-3 py-1.5 text-center text-[11px] font-bold text-rose-100">
              ⚖️ WALKOVER {matchResult.walkoverResult.awardedScore}: {matchResult.walkoverResult.reason}
            </div>
          )}

          {/* Baris 2: 3 Statistik Utama Ringkas + tombol lipat Detail Laga */}
          <div className="mx-auto mt-1.5 flex max-w-4xl items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-300">
              <span>
                Bola{' '}
                <strong className="text-emerald-300">{liveCoreStats.homePoss}%</strong>
                <span className="text-slate-500">-</span>
                <strong className="text-sky-300">{liveCoreStats.awayPoss}%</strong>
              </span>
              <span className="text-slate-700">|</span>
              <span>
                Tembakan{' '}
                <strong className="text-emerald-300">{liveCoreStats.homeShots}</strong>
                <span className="text-slate-500">-</span>
                <strong className="text-sky-300">{liveCoreStats.awayShots}</strong>
              </span>
              <span className="text-slate-700">|</span>
              <span>
                Peluang{' '}
                <strong className="text-emerald-300">{liveCoreStats.homeXg.toFixed(2)}</strong>
                <span className="text-slate-500">-</span>
                <strong className="text-sky-300">{liveCoreStats.awayXg.toFixed(2)}</strong>
              </span>
              {(liveCoreStats.homeYellows > 0 ||
                liveCoreStats.awayYellows > 0 ||
                liveCoreStats.homeReds > 0 ||
                liveCoreStats.awayReds > 0) && (
                <>
                  <span className="text-slate-700">|</span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <span className="text-amber-300">
                      K {liveCoreStats.homeYellows}-{liveCoreStats.awayYellows}
                    </span>
                    {(liveCoreStats.homeReds > 0 || liveCoreStats.awayReds > 0) && (
                      <span className="text-rose-400">
                        M {liveCoreStats.homeReds}-{liveCoreStats.awayReds}
                      </span>
                    )}
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleCycleAudioMode}
                title="Aktif/nonaktifkan Suara Komentator Inggris & audio stadion"
                className={`inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-sans text-[10px] font-bold whitespace-nowrap transition-colors sm:text-[11px] ${
                  audioMode === 'LENGKAP'
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                    : audioMode === 'SUPORTER_SAJA'
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                <span>
                  {audioMode === 'LENGKAP'
                    ? '🔊 Suara Komentator'
                    : audioMode === 'SUPORTER_SAJA'
                      ? '🥁 Suporter'
                      : '🔇 Bisu'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDisplaySettingsOpen(true)}
                aria-expanded={displaySettingsOpen}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-1 font-sans text-[11px] font-bold text-sky-200 transition-colors hover:bg-sky-500/25"
              >
                <Settings className="h-3.5 w-3.5 shrink-0" />
                <span>Layar</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLiveDetails((open) => !open)}
                aria-expanded={showLiveDetails}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-sans text-[11px] font-bold text-slate-200 transition-colors hover:border-emerald-400/50 hover:text-white"
              >
                <span className="hidden sm:inline">Detail Laga</span>
                <span className="sm:hidden">Detail</span>
                {showLiveDetails ? (
                  <ChevronUp className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Progress Bar Tipis */}
          <div className="mx-auto mt-1.5 h-1 max-w-4xl overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-150"
              style={{ width: `${liveProgressPct}%` }}
            />
          </div>

          {/* Strip Momentum, Energi Stadion & Mental Lawan (360px-friendly) */}
          {(() => {
            const snap =
              latestEntry?.liveMomentumSnapshot ??
              matchResult.liveMomentumState ??
              null;
            if (!snap) return null;
            const bal = Math.max(
              -50,
              Math.min(50, snap.userMomentum + touchlineMomentumOffset)
            );
            const crowd = Math.max(15, Math.min(100, snap.stadiumEnergy));
            const composure = Math.max(20, Math.min(100, snap.opponentComposure));
            const userShort = isUserHome ? homeShort : awayShort;
            const oppShort = isUserHome ? awayShort : homeShort;
            const momLeader =
              bal >= 8 ? userShort : bal <= -8 ? oppShort : 'Seimbang';
            const momPct = Math.round(((bal + 50) / 100) * 100);
            const momTone =
              bal >= 8
                ? 'text-emerald-300'
                : bal <= -8
                  ? 'text-rose-300'
                  : 'text-slate-300';
            return (
              <div className="mx-auto mt-1.5 grid max-w-4xl grid-cols-3 gap-1.5 text-[10px]">
                <div className="rounded-lg border border-slate-800/90 bg-slate-950/85 px-2 py-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold text-slate-400">
                      Momentum
                    </span>
                    <span
                      className={`truncate font-bold ${momTone}`}
                    >
                      {momLeader}
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        bal >= 8
                          ? 'bg-emerald-400'
                          : bal <= -8
                            ? 'bg-rose-400'
                            : 'bg-slate-400'
                      }`}
                      style={{ width: `${momPct}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-slate-950/85 px-2 py-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold text-slate-400">
                      Energi Stadion
                    </span>
                    <span className="shrink-0 font-mono font-bold text-amber-300 tabular-nums">
                      {crowd}%
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-200"
                      style={{ width: `${crowd}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-slate-950/85 px-2 py-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold text-slate-400">
                      Mental Lawan
                    </span>
                    <span
                      className={`shrink-0 font-mono font-bold tabular-nums ${
                        composure <= 45
                          ? 'text-rose-300'
                          : composure >= 75
                            ? 'text-sky-300'
                            : 'text-slate-200'
                      }`}
                    >
                      {composure}%
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        composure <= 45 ? 'bg-rose-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${composure}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Kendali Penuh Pelatih Kepala — Arahan Taktik Otomatis Tengah Laga */}
          {!isLiveComplete && (latestEntry?.minute ?? 1) < 95 && (() => {
            const curMin = latestEntry?.minute ?? 1;
            const userSideTag: 'HOME' | 'AWAY' = isUserHome ? 'HOME' : 'AWAY';
            const visibleDirectives = (
              matchResult.coachDirectives?.directives ?? []
            )
              .filter((d) => d.side === userSideTag && d.minute <= curMin)
              .slice(-2);
            const activeCoachName =
              (userClubObj?.coachId ? coaches?.[userClubObj.coachId]?.name : undefined) ??
              'Pelatih Kepala';
            return (
              <div className="mx-auto mt-1.5 max-w-4xl space-y-1">
                <div className="flex items-center justify-between gap-2 px-0.5 text-[10px]">
                  <span className="font-bold uppercase tracking-wider text-slate-400">
                    Arahan Langsung · {isEffectiveCoachTouchlineBanned ? 'Asisten Pelatih' : activeCoachName}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-bold ${
                      isEffectiveCoachTouchlineBanned
                        ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {isEffectiveCoachTouchlineBanned
                      ? 'Pelatih Sanksi Tribun'
                      : 'Kendali Penuh Pelatih'}
                  </span>
                </div>
                {visibleDirectives.length === 0 ? (
                  <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-center text-[10px] text-slate-400">
                    Pelatih sedang membaca tempo permainan sebelum mengeluarkan instruksi taktik.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {visibleDirectives.map((dir) => (
                      <div
                        key={dir.id}
                        className={`rounded-lg border px-2.5 py-1.5 text-[10px] leading-snug ${
                          dir.outcomeTone === 'POSITIF'
                            ? 'border-emerald-500/40 bg-emerald-950/45 text-emerald-100'
                            : dir.outcomeTone === 'NEGATIF'
                              ? 'border-rose-500/45 bg-rose-950/45 text-rose-100'
                              : 'border-slate-700 bg-slate-900/80 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-extrabold">
                            {dir.minute}&apos; · {dir.orderLabel}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                              dir.outcomeTone === 'POSITIF'
                                ? 'bg-emerald-500/25 text-emerald-200'
                                : dir.outcomeTone === 'NEGATIF'
                                  ? 'bg-rose-500/25 text-rose-200'
                                  : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {dir.outcomeTone === 'POSITIF'
                              ? 'Efektif'
                              : dir.outcomeTone === 'NEGATIF'
                                ? 'Berbalik Buruk'
                                : 'Berimbang'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] opacity-90">{dir.narrative}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Panel Lipat Detail Laga (Tersembunyi secara default, tertutup otomatis saat siaran dilanjutkan) */}
          {showLiveDetails && (
            <div className="mx-auto mt-2 max-w-4xl space-y-2 rounded-xl border border-slate-700/90 bg-slate-950/95 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderPitchWeatherBadge('text-[10px]')}
                  {renderRivalryAtmosphereBadge()}
                </div>
                <span className="text-[11px] text-slate-400">
                  {matchResult.supporterImpact.homeProfile.stadiumName}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-2">
                <div className="space-y-0.5 rounded-lg border border-slate-800 bg-slate-900/75 px-2.5 py-1.5">
                  <div className="truncate font-bold text-emerald-300">
                    {homeShort}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {formatSlug(homeClub?.formationId)} · {formatSlug(homeClub?.tacticId)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Kecocokan Taktik: {matchResult.homePhilosophy.alignmentScore}%
                  </div>
                </div>

                <div className="space-y-0.5 rounded-lg border border-slate-800 bg-slate-900/75 px-2.5 py-1.5 text-right">
                  <div className="truncate font-bold text-sky-300">
                    {awayShort}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {formatSlug(awayClub?.formationId)} · {formatSlug(awayClub?.tacticId)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Kecocokan Taktik: {matchResult.awayPhilosophy.alignmentScore}%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono tabular-nums">
                  Momen {Math.min(safeCurrentIdx + 1, totalEntries)} / {totalEntries}
                </span>
                <button
                  type="button"
                  onClick={() => setShowLiveDetails(false)}
                  className="font-semibold text-emerald-300 hover:underline"
                >
                  Tutup Detail
                </button>
              </div>
            </div>
          )}
        </header>

        {/* 1a. Sub-Sub-Tab Siaran Laga: Lapangan 2D | Komentar | Statistik Pemain */}
        <div className="flex-none border-b border-slate-800 bg-slate-900/95 px-3 py-1.5">
          <div className="mx-auto grid max-w-4xl grid-cols-3 gap-1.5">
            {(
              [
                { id: 'PITCH', label: 'Lapangan 2D' },
                { id: 'COMMENTARY', label: 'Komentar' },
                { id: 'STATS', label: 'Statistik Pemain' },
              ] as const
            ).map((tab) => {
              const active = liveViewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLiveViewTab(tab.id)}
                  className={`min-h-[48px] rounded-xl px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                    active
                      ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                      : 'border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-slate-500 active:scale-95'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 1b. Animasi Lapangan 2D Klasik */}
        {liveViewTab === 'PITCH' && (
          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-3 py-2">
            <div className="mx-auto w-full max-w-5xl">
              <ClassicMatchPitch2D
                homeClubName={homeName}
                awayClubName={awayName}
                homeFormation={
                  liveFormOverride.home ?? homeClub?.formationId ?? '4-3-3'
                }
                awayFormation={
                  liveFormOverride.away ?? awayClub?.formationId ?? '4-4-2'
                }
                homePhilosophy={livePhilOverride.home ?? homeInitialPhilosophy}
                awayPhilosophy={livePhilOverride.away ?? awayInitialPhilosophy}
                homePossession={liveCoreStats.homePoss}
                homeRedCards={liveRedCards.home}
                awayRedCards={liveRedCards.away}
                homeRoster={homeRoster}
                awayRoster={awayRoster}
                homeStartingXI={homeStartingXI}
                awayStartingXI={awayStartingXI}
                homeLineup={homePitchLineup}
                awayLineup={awayPitchLineup}
                latestEvent={latestPitchEvent}
                visibleEvents={visiblePitchEvents}
                currentMinute={latestEntry?.minute ?? 1}
                isPaused={isPaused}
                playbackSpeed={speed}
                isExpandedView
                showPlayerNames={showPitchPlayerNames}
                homeKit={homeKit}
                awayKit={awayKit}
              />
            </div>
          </div>
        )}

        {/* 1c. Statistik Teknis Pemain (Operan, Dribble, Tekel, Penyelamatan, Rating) */}
        {liveViewTab === 'STATS' && (
          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-950 px-3 py-3">
            <div className="mx-auto max-w-3xl space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
                <button
                  type="button"
                  onClick={() => setLiveStatsSide('HOME')}
                  className={`min-h-[48px] truncate rounded-xl border px-2 text-xs font-bold transition-colors ${
                    liveStatsSide === 'HOME'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  {homeShort}
                </button>
                <button
                  type="button"
                  onClick={() => setLiveStatsSide('AWAY')}
                  className={`min-h-[48px] truncate rounded-xl border px-2 text-xs font-bold transition-colors ${
                    liveStatsSide === 'AWAY'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  {awayShort}
                </button>
              </div>

              <div className="space-y-1.5">
                {(liveStatsSide === 'HOME'
                  ? matchResult.homePlayerStats
                  : matchResult.awayPlayerStats
                )
                  .slice()
                  .sort((a, b) => b.matchRating - a.matchRating)
                  .map((line: PlayerMatchStatLine) => (
                    <div
                      key={line.playerId}
                      className="rounded-2xl border border-slate-800 bg-slate-900/95 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs font-bold text-slate-100">
                            {line.playerName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {line.assignedPos} · {line.minutesPlayed}&apos;
                            {line.goals > 0 ? ` · ${line.goals} Gol` : ''}
                            {line.assists > 0 ? ` · ${line.assists} Ast` : ''}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-lg border px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums ${
                            line.matchRating >= 7.5
                              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                              : line.matchRating >= 6.5
                                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                                : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {line.matchRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1.5 border-t border-slate-800/80 pt-2 text-center font-mono text-[10px] tabular-nums">
                        <div>
                          <div className="text-[9px] text-slate-500">Operan</div>
                          <div className="font-bold text-slate-200">
                            {line.passesCompleted ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500">Dribble</div>
                          <div className="font-bold text-slate-200">
                            {line.dribblesCompleted ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500">Tekel</div>
                          <div className="font-bold text-slate-200">
                            {line.tacklesAndInterceptions ?? line.keyDuelsWon ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500">
                            Penyelamatan
                          </div>
                          <div className="font-bold text-sky-300">
                            {line.saves ?? 0}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. Area Komentar Utama */}
        <div
          className={`relative flex-col bg-slate-950 ${
            liveViewTab === 'COMMENTARY' ? 'flex min-h-0 flex-1' : 'hidden'
          }`}
        >
          <div
            ref={commentaryScrollRef}
            onScroll={handleCommentaryScroll}
            data-selectable="true"
            className="flex-1 min-h-0 select-text space-y-2.5 overflow-y-auto px-3 py-3 pb-8"
          >
            <div className="mx-auto max-w-3xl space-y-2.5">
              {visibleEntries.map((entry, idx) => {
                const vis = getLiveEntryVisual(entry);
                const isActiveTypingCard =
                  idx === safeCurrentIdx && !isCurrentEntryTyped;
                const displayedCommentary = isActiveTypingCard
                  ? entry.commentary.slice(0, typedCharCount)
                  : entry.commentary;

                if (entry.eventType === 'HALFTIME') {
                  return (
                    <div
                      key={`live-ht-${idx}`}
                      onClick={
                        isActiveTypingCard ? handleFinishCurrentEntry : undefined
                      }
                      className={`my-2 space-y-1.5 rounded-xl border border-amber-400/50 bg-slate-900/95 p-3.5 text-center ${
                        isActiveTypingCard
                          ? 'cursor-pointer ring-1 ring-amber-400/40'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <span className="h-px flex-1 bg-amber-500/35" />
                        <span className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                          Turun Minum · 45&apos; · Skor {entry.runningHomeGoals}-
                          {entry.runningAwayGoals}
                        </span>
                        <span className="h-px flex-1 bg-amber-500/35" />
                      </div>
                      <div className="font-display text-sm font-extrabold text-white">
                        {entry.headline}
                      </div>
                      <p
                        className={`${commentaryTextSizeClass} leading-relaxed text-slate-100`}
                      >
                        {displayedCommentary}
                        {isActiveTypingCard && (
                          <span
                            className="ml-0.5 inline-block animate-pulse font-mono font-bold text-amber-300"
                            aria-hidden="true"
                          >
                            ▍
                          </span>
                        )}
                      </p>
                      {!isActiveTypingCard && entry.expressiveCommentaryEn && (
                        <p className="text-[11px] italic leading-snug text-amber-200/85">
                          &ldquo;{entry.expressiveCommentaryEn}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                }

                const grounded = isGroundedFlowEntry(entry);
                const displayBadge = getCommentaryDisplayBadge(entry);
                const isGoal = entry.eventType === 'GOAL';
                const isCard = entry.eventType === 'CARD';
                const isRedCard = isCard && entry.badge === 'KARTU MERAH';
                const isCooling = Boolean(entry.isCoolingBreak);
                const isVarSaot = Boolean(entry.isVarEvent || entry.isSaotOffside);
                const isSkyAccent =
                  entry.eventType === 'SUBSTITUTION' ||
                  entry.eventType === 'INJURY' ||
                  entry.eventType === 'GREAT_SAVE' ||
                  isCooling;

                const cardShellCls = isGoal
                  ? 'border border-emerald-400/40 border-l-4 border-l-emerald-400 bg-emerald-950/50 p-3'
                  : isCard
                    ? isRedCard
                      ? 'border border-rose-500/45 border-l-4 border-l-rose-500 bg-rose-950/35 p-3'
                      : 'border border-amber-400/45 border-l-4 border-l-amber-400 bg-amber-950/25 p-3'
                    : isVarSaot
                      ? 'border border-violet-400/45 border-l-4 border-l-violet-400 bg-violet-950/35 p-3'
                      : isSkyAccent
                        ? 'border border-sky-400/40 border-l-4 border-l-sky-400 bg-sky-950/30 p-3'
                        : grounded
                          ? 'border border-slate-800/80 bg-slate-900/55 px-3 py-2.5'
                          : `border p-3 ${vis.cardCls}`;

                const badgeStyleCls = isGoal
                  ? 'border-emerald-300/60 bg-emerald-400 text-slate-950 font-extrabold'
                  : isCard
                    ? isRedCard
                      ? 'border-rose-300/70 bg-rose-600 text-white font-extrabold'
                      : 'border-amber-300/70 bg-amber-400 text-slate-950 font-extrabold'
                    : isVarSaot
                      ? 'border-violet-300/70 bg-violet-500/30 text-violet-100 font-extrabold'
                      : isSkyAccent
                        ? 'border-sky-300/60 bg-sky-500/25 text-sky-100 font-extrabold'
                        : `${vis.badgeCls} ${grounded ? 'font-semibold' : 'font-extrabold'}`;

                const minBadgeCls = isGoal
                  ? 'bg-emerald-400 text-slate-950'
                  : isCard
                    ? isRedCard
                      ? 'bg-rose-500 text-white'
                      : 'bg-amber-400 text-slate-950'
                    : isVarSaot
                      ? 'bg-violet-500/35 text-violet-100'
                      : isSkyAccent
                        ? 'bg-sky-500/30 text-sky-100'
                        : vis.minCls;

                const minuteChipLabel =
                  entry.displayMinuteLabel ?? `${entry.minute}'`;

                return (
                  <div
                    key={`live-${entry.minute}-${entry.stoppageExtraMinute ?? 0}-${entry.eventType}-${idx}`}
                    onClick={
                      isActiveTypingCard ? handleFinishCurrentEntry : undefined
                    }
                    className={`flex items-start gap-2.5 rounded-xl transition-all ${cardShellCls} ${
                      isActiveTypingCard
                        ? 'cursor-pointer ring-1 ring-emerald-400/40'
                        : ''
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-full px-1 font-mono text-[10px] font-extrabold tabular-nums ${minBadgeCls}`}
                    >
                      {minuteChipLabel}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] tracking-wide ${badgeStyleCls}`}
                          >
                            {displayBadge}
                          </span>
                          <span
                            className={`${
                              grounded
                                ? 'text-xs font-semibold text-slate-200'
                                : 'text-sm font-extrabold'
                            } ${grounded ? '' : vis.headlineCls}`}
                          >
                            {entry.headline}
                          </span>
                        </div>
                        {isGoal && (
                          <span className="shrink-0 rounded-md border border-emerald-300/60 bg-slate-950 px-2 py-0.5 font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                            {homeShort} {entry.runningHomeGoals}-
                            {entry.runningAwayGoals} {awayShort}
                          </span>
                        )}
                      </div>
                      <p
                        className={`${commentaryTextSizeClass} leading-relaxed text-slate-100`}
                      >
                        {renderCommentaryText(entry, displayedCommentary)}
                        {isActiveTypingCard && (
                          <span
                            className="ml-0.5 inline-block animate-pulse font-mono font-bold text-emerald-300"
                            aria-hidden="true"
                          >
                            ▍
                          </span>
                        )}
                      </p>
                      {!isActiveTypingCard && entry.expressiveCommentaryEn && (
                        <p className="text-[11px] italic leading-snug text-amber-200/80">
                          &ldquo;{entry.expressiveCommentaryEn}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {isScrolledUp && !isLiveComplete && (
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
              <button
                type="button"
                onClick={handleJumpToLatest}
                className="pointer-events-auto inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-emerald-400/70 bg-slate-900/95 px-4 py-1.5 text-xs font-bold text-emerald-200 shadow-lg shadow-black/60 hover:bg-slate-800"
              >
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                <span>Ke Menit Terbaru</span>
              </button>
            </div>
          )}
        </div>

        {/* 3. Bilah Kontrol Bawah (flex-none, rapi di bawah komentar) */}
        <footer className="flex-none border-t border-slate-800 bg-slate-900 px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {isLiveComplete ? (
            <div className="mx-auto flex max-w-4xl items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPostMatchSubTab('RESULT_STATS');
                  setPhase('POST_MATCH');
                }}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
              >
                <span>Peluit Panjang — Baca Pasca-Pertandingan</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          ) : (
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !isPaused;
                    const engine = getDualAudio();
                    engine.unlockFromUserGesture();
                    if (next) {
                      stopAllMatchAudio();
                      engine.setPlaybackState({
                        speed,
                        isPaused: true,
                        isMuted: audioMode === 'SENYAP',
                        enableCommentary: audioMode === 'LENGKAP',
                      });
                    } else {
                      engine.setPlaybackState({
                        speed,
                        isPaused: false,
                        isMuted: audioMode === 'SENYAP',
                        enableCommentary: audioMode === 'LENGKAP',
                      });
                      setShowLiveDetails(false);
                    }
                    setIsPaused(next);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-xs font-bold text-slate-100 hover:border-emerald-400/50"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-4 w-4 text-emerald-400" />
                      <span>Lanjut</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4 text-amber-300" />
                      <span>Jeda</span>
                    </>
                  )}
                </button>

                <div
                  className="inline-flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950"
                  role="group"
                  aria-label="Kecepatan komentar"
                >
                  <button
                    type="button"
                    onClick={() => handleChangeSpeed(1)}
                    className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center px-2.5 text-xs font-bold transition-colors ${
                      speed === 1
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeSpeed(2)}
                    className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center px-2.5 text-xs font-bold transition-colors ${
                      speed === 2
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    2x
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeSpeed(3)}
                    className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center px-2.5 text-xs font-bold transition-colors ${
                      speed === 3
                        ? 'bg-rose-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    3x
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isLiveComplete && (latestEntry?.minute ?? 1) < 90 && (
                  <div className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-950/50 px-3 text-[11px] font-bold text-indigo-200">
                    <Users className="h-4 w-4 text-indigo-300" />
                    <span>Taktik Dipegang Pelatih</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSkipToFulltime}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <SkipForward className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Langsung Hasil Akhir</span>
                  <span className="sm:hidden">Hasil Akhir</span>
                </button>
              </div>
            </div>
          )}
        </footer>

        {/* Modal Pengaturan Layar Pertandingan */}
        {displaySettingsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setDisplaySettingsOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Pengaturan Layar Pertandingan"
              className="w-full max-w-md space-y-4 rounded-t-3xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-extrabold text-white">
                    Pengaturan Layar Pertandingan
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDisplaySettingsOpen(false)}
                  aria-label="Tutup pengaturan layar"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 1. Tata Letak Layar */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Tata Letak Layar
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'KOMBINASI',
                        label: 'Kombinasi',
                        desc: 'Lapangan + Komentar',
                      },
                      {
                        id: 'FOKUS_KOMENTAR',
                        label: 'Fokus Komentar',
                        desc: 'Teks Penuh',
                      },
                      {
                        id: 'FOKUS_LAPANGAN',
                        label: 'Fokus Lapangan 2D',
                        desc: 'Besar + 2 Baris',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = matchDisplaySettings.layoutMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateMatchDisplaySettings({ layoutMode: opt.id })
                        }
                        className={`flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="text-xs font-extrabold">{opt.label}</span>
                        <span className="text-[10px] opacity-75">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Ukuran Huruf Komentar */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ukuran Huruf Komentar
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'NORMAL', label: 'Normal' },
                      { id: 'BESAR', label: 'Besar' },
                      { id: 'EKSTRA', label: 'Ekstra' },
                    ] as const
                  ).map((opt) => {
                    const active =
                      matchDisplaySettings.commentaryFontSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateMatchDisplaySettings({
                            commentaryFontSize: opt.id,
                          })
                        }
                        className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                          active
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Label Nama Pemain di Lapangan */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-100">
                    Label Nama Pemain di Lapangan
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Tampilkan nama pemain aktif di dekat bola
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={matchDisplaySettings.showPlayerNamesOnPitch}
                  onClick={() =>
                    updateMatchDisplaySettings({
                      showPlayerNamesOnPitch:
                        !matchDisplaySettings.showPlayerNamesOnPitch,
                    })
                  }
                  className={`min-h-[48px] shrink-0 rounded-xl border px-3.5 text-xs font-extrabold transition-colors ${
                    matchDisplaySettings.showPlayerNamesOnPitch
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {matchDisplaySettings.showPlayerNamesOnPitch
                    ? 'Aktif'
                    : 'Nonaktif'}
                </button>
              </div>

              {/* 4. Suara Pertandingan */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Suara Pertandingan
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      {
                        id: 'LENGKAP',
                        label: 'Lengkap (1x Komentator + Suporter)',
                      },
                      {
                        id: 'SUPORTER_SAJA',
                        label: 'Hanya Suporter & Efek',
                      },
                      {
                        id: 'SENYAP',
                        label: 'Senyap',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = matchDisplaySettings.audioMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSetAudioMode(opt.id)}
                        className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 text-left text-xs font-bold transition-colors ${
                          active
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEnglishCommentaryMuted(false);
                    handleSetAudioMode('LENGKAP');
                    testMatchAudioSuite();
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 text-xs font-extrabold text-emerald-200 transition-colors hover:bg-emerald-500/25"
                >
                  <span>🔊 Tes Audio</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Banner Konfirmasi Intervensi Taktik Tengah Laga */}
        {interventionBanner && (
          <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/60 bg-slate-900/95 px-4 py-2 text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur">
            {interventionBanner}
          </div>
        )}

        {/* Panel Intervensi Taktik Tengah Laga */}
        {tacticsModalOpen && frozenModalState && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => {
              setTacticsModalOpen(false);
              setPendingSubOutId(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Taktik & Pergantian Tengah Laga"
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-700 bg-slate-900 shadow-2xl sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
                    Taktik Tengah Laga · Menit {frozenModalState.minute}&apos;
                  </h2>
                  <p className="text-xs text-slate-400">
                    {homeName}{' '}
                    <strong className="font-mono text-white">
                      {frozenModalState.homeScore}-{frozenModalState.awayScore}
                    </strong>{' '}
                    {awayName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold text-emerald-200">
                    Sisa Pergantian:{' '}
                    {Math.max(
                      0,
                      5 -
                        (frozenModalState.userSide === 'HOME'
                          ? frozenModalState.homeTeamContext.subsUsed
                          : frozenModalState.awayTeamContext.subsUsed) -
                        pendingSubPairs.length
                    )}
                    /5
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTacticsModalOpen(false);
                      setPendingSubOutId(null);
                    }}
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                    aria-label="Tutup Panel Taktik"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
                {/* Formasi (15) & Filosofi (10) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                      Formasi Aktif (15 Pilihan)
                    </span>
                    <select
                      value={selectedFormationInput}
                      onChange={(e) => setSelectedFormationInput(e.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {formationOptionList.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                      Filosofi Bermain (10 Pilihan)
                    </span>
                    <select
                      value={selectedPhilosophyInput}
                      onChange={(e) => setSelectedPhilosophyInput(e.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {philosophyOptionList.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Daftar Antrean Pergantian */}
                {pendingSubPairs.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-200">
                      Antrean Pergantian ({pendingSubPairs.length})
                    </div>
                    <div className="space-y-1.5">
                      {pendingSubPairs.map((pair, idx) => {
                        const userCtx =
                          frozenModalState.userSide === 'HOME'
                            ? frozenModalState.homeTeamContext
                            : frozenModalState.awayTeamContext;
                        const pOut = userCtx.participants.find(
                          (pt) => pt.player.id === pair.playerOutId
                        );
                        const pIn = userCtx.participants.find(
                          (pt) => pt.player.id === pair.playerInId
                        );
                        return (
                          <div
                            key={`${pair.playerOutId}_${pair.playerInId}`}
                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <span className="min-w-0 truncate text-slate-200">
                              <span className="font-bold text-rose-300">
                                {pOut?.player.name ?? 'Keluar'}
                              </span>{' '}
                              →{' '}
                              <span className="font-bold text-emerald-300">
                                {pIn?.player.name ?? 'Masuk'}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingSubPairs((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="shrink-0 text-[11px] font-bold text-amber-300 hover:underline"
                            >
                              Batal
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 11 Pemain Aktif + 9 Cadangan (Aturan FIFA/IFAB) */}
                {(() => {
                  const userCtx =
                    frozenModalState.userSide === 'HOME'
                      ? frozenModalState.homeTeamContext
                      : frozenModalState.awayTeamContext;
                  const activeOnPitch = getActivePitchPlayersAtMinute(
                    userCtx,
                    frozenModalState.minute
                  );
                  const benchAvailable = userCtx.participants
                    .filter(
                      (pt) =>
                        pt.enteredMinute < 0 &&
                        !pendingSubPairs.some(
                          (pair) => pair.playerInId === pt.player.id
                        )
                    )
                    .slice(0, 9);
                  const subsRemaining = Math.max(
                    0,
                    5 - userCtx.subsUsed - pendingSubPairs.length
                  );
                  const activePhil = selectedPhilosophyInput || 'Balanced';

                  return (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                            Pemain Aktif di Lapangan ({activeOnPitch.length})
                          </h3>
                          {pendingSubOutId && (
                            <span className="text-[10px] font-bold text-amber-300">
                              Pilih pemain cadangan →
                            </span>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {activeOnPitch.map((pt) => {
                            const stamina = computeEffectiveInMatchStamina({
                              baseStamina: pt.player.stamina,
                              age: pt.player.age,
                              enteredMinute: pt.enteredMinute,
                              currentMinute: frozenModalState.minute,
                              philosophy: activePhil,
                              position: pt.assignedPosition,
                            });
                            const queuedOut = pendingSubPairs.some(
                              (pair) => pair.playerOutId === pt.player.id
                            );
                            const isSelectedOut = pendingSubOutId === pt.player.id;
                            const staminaColor =
                              stamina >= 65
                                ? 'bg-emerald-500'
                                : stamina >= 50
                                  ? 'bg-amber-400'
                                  : 'bg-rose-500';
                            const shirt =
                              (preMatchPlayers ?? players)?.[pt.player.id]?.shirtNumber ??
                              pt.player.shirtNumber ??
                              pt.slotIndex + 1;
                            const roleLabel = getIndonesianPositionLabel(
                              pt.assignedPosition
                            );

                            return (
                              <button
                                key={pt.player.id}
                                type="button"
                                disabled={queuedOut || subsRemaining <= 0}
                                onClick={() =>
                                  setPendingSubOutId((prev) =>
                                    prev === pt.player.id ? null : pt.player.id
                                  )
                                }
                                className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                                  isSelectedOut
                                    ? 'border-amber-400 bg-amber-500/20'
                                    : queuedOut
                                      ? 'border-slate-800 bg-slate-950/40 opacity-50'
                                      : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-200">
                                      #{shirt}
                                    </span>
                                    <span className="truncate">{pt.player.name}</span>
                                  </div>
                                  <div className="mt-0.5 text-[10px] text-slate-400">
                                    {roleLabel} · OVR {pt.player.overall}
                                    {stamina < 45 && (
                                      <span className="ml-1.5 font-bold text-rose-400">
                                        Kelelahan
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="w-20 shrink-0 space-y-1">
                                  <div className="flex justify-between font-mono text-[10px] font-bold">
                                    <span className="text-slate-400">Stm</span>
                                    <span
                                      className={
                                        stamina >= 65
                                          ? 'text-emerald-300'
                                          : stamina >= 45
                                            ? 'text-amber-300'
                                            : 'text-rose-400'
                                      }
                                    >
                                      {stamina}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                    <div
                                      className={`h-full rounded-full ${staminaColor}`}
                                      style={{ width: `${stamina}%` }}
                                    />
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                          Bangku Cadangan ({benchAvailable.length})
                        </h3>
                        <div className="space-y-1.5">
                          {benchAvailable.length === 0 ? (
                            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                              Seluruh pemain cadangan telah dimasukkan.
                            </div>
                          ) : (
                            benchAvailable.map((pt) => {
                              const shirt =
                                (preMatchPlayers ?? players)?.[pt.player.id]
                                  ?.shirtNumber ??
                                pt.player.shirtNumber ??
                                pt.slotIndex + 1;
                              const roleLabel = getIndonesianPositionLabel(
                                pt.player.primaryPosition
                              );
                              const canSelect = Boolean(pendingSubOutId && subsRemaining > 0);
                              return (
                                <button
                                  key={pt.player.id}
                                  type="button"
                                  disabled={!canSelect}
                                  onClick={() => {
                                    if (!pendingSubOutId || subsRemaining <= 0) return;
                                    setPendingSubPairs((prev) => [
                                      ...prev,
                                      {
                                        playerOutId: pendingSubOutId,
                                        playerInId: pt.player.id,
                                      },
                                    ]);
                                    setPendingSubOutId(null);
                                  }}
                                  className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                                    canSelect
                                      ? 'border-sky-500/60 bg-sky-500/15 hover:bg-sky-500/25'
                                      : 'border-slate-800 bg-slate-950/70 opacity-75'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-slate-800 px-1 font-mono text-[10px] text-sky-200">
                                        #{shirt}
                                      </span>
                                      <span className="truncate">{pt.player.name}</span>
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-slate-400">
                                      {roleLabel} · OVR {pt.player.overall}
                                    </div>
                                  </div>
                                  <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-extrabold text-emerald-300">
                                    Segar {pt.player.stamina}%
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Footer Actions */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/90 px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => {
                    setTacticsModalOpen(false);
                    setPendingSubOutId(null);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleApplyTacticalIntervention}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-xs font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-emerald-400 sm:flex-initial"
                >
                  <Play className="h-4 w-4" />
                  <span>Terapkan &amp; Lanjutkan Laga</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Siaran & Berita Hari Pertandingan"
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-slate-950/95 backdrop-blur-md"
    >
      {/* Top 4-Phase Stepper Bar */}
      <div className="safe-top shrink-0 border-b border-slate-800 bg-slate-950/95 px-3 py-2 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-wide text-slate-200">
            <Radio className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Siaran Hari Pertandingan ·{' '}
              {matchweek === 0 || matchResult.isFriendlyMatch
                ? 'Pra-Musim · Uji Coba'
                : `Pekan ${matchweek}`}
            </span>
            {matchResult.rivalry.isRivalry && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                <Swords className="h-3 w-3" />
                {matchResult.rivalry.rivalryName}
              </span>
            )}
            {renderRivalryAtmosphereBadge()}
          </div>

          <ol className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            {steps.map((step) => {
              const currentNum = phaseOrder[phase];
              const isActive = phase === step.id;
              const isDone = step.num < currentNum;
              const canClick =
                step.id === 'PRE_MATCH'
                  ? phase === 'PRE_MATCH'
                  : step.num < currentNum ||
                    ((step.id === 'POST_MATCH' || step.id === 'MEDIA_SOCIAL') &&
                      isLiveComplete);
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => {
                      if (!canClick) return;
                      if (step.id === 'POST_MATCH') {
                        setPostMatchSubTab('RESULT_STATS');
                      } else if (step.id === 'MEDIA_SOCIAL') {
                        onEnterMediaPhase?.();
                        setPostMatchSubTab('PRESS_CONF');
                      }
                      setPhase(step.id);
                    }}
                    className={`flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-lg border px-2 text-[10px] font-bold whitespace-nowrap transition-colors sm:min-h-[48px] sm:px-3 sm:text-[11px] ${
                      isActive
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : isDone
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                          : 'border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                    ) : (
                      <span className="font-mono">{step.num}.</span>
                    )}
                    <span className="truncate">{step.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Scrollable Broadcast Body */}
      <div
        ref={scrollContainerRef}
        className={`safe-bottom flex-1 min-h-0 ${
          phase === 'POST_MATCH' || phase === 'MEDIA_SOCIAL'
            ? 'flex flex-col overflow-hidden'
            : 'overflow-y-auto px-3 py-5 sm:px-6 sm:py-7'
        }`}
      >
        <div
          className={`mx-auto w-full ${
            phase === 'POST_MATCH' || phase === 'MEDIA_SOCIAL'
              ? 'flex flex-1 min-h-0 max-w-5xl flex-col overflow-hidden'
              : 'max-w-4xl space-y-5 pb-10'
          }`}
        >
          {/* ============================================================= */}
          {/* FASE 1: PRA-PERTANDINGAN (RINGKAS + MODAL H2H & TAKTIK)       */}
          {/* ============================================================= */}
          {phase === 'PRE_MATCH' && (
            <div className="space-y-5">
              <article className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/70 px-5 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      {broadcast.phase1PreMatch.kicker}
                    </span>
                    {renderPitchWeatherBadge()}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {matchweek === 0 || matchResult.isFriendlyMatch
                      ? 'Pra-Laga · Pra-Musim · Uji Coba'
                      : `Pra-Laga · Pekan ${matchweek} / 38`}
                  </span>
                </div>

                <div className="space-y-5 p-5 sm:p-7">
                  <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                    {broadcast.phase1PreMatch.headline}
                  </h1>

                  {/* Matchup Emblem Strip + Standings Rank & Last 5 Form Chips */}
                  <div className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/85 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="flex flex-1 flex-col items-center gap-2 text-center min-w-0">
                      <ClubBadge
                        clubId={matchResult.homeClubId}
                        shortName={homeShort}
                        clubName={homeName}
                        size="lg"
                      />
                      <div className="max-w-full truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {homeName}
                      </div>
                      <span
                        style={{
                          backgroundColor: homeKit.bgHex,
                          color: homeKit.textHex,
                          borderColor: homeKit.trimHex,
                        }}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold"
                      >
                        Jersey Kandang
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                        <span className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-300 tabular-nums">
                          {teamStandingsSummary.homeRank
                            ? `Peringkat #${teamStandingsSummary.homeRank}`
                            : 'Tuan Rumah'}
                        </span>
                        {teamStandingsSummary.homePts !== null && (
                          <span className="font-mono text-slate-400 tabular-nums">
                            {teamStandingsSummary.homePts} Poin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1" aria-label="Performa 5 laga terakhir tuan rumah">
                        {teamStandingsSummary.homeForm.length > 0 ? (
                          teamStandingsSummary.homeForm.map((res, i) => (
                            <span
                              key={`hf-${i}`}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[10px] font-extrabold ${
                                res === 'M'
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                                  : res === 'S'
                                    ? 'bg-slate-700/70 text-slate-200 border border-slate-600'
                                    : 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              {res}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-500">Belum ada laga</span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-center px-2">
                      <div className="mx-auto inline-block rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 font-display text-xl font-extrabold text-amber-300 sm:text-2xl">
                        VS
                      </div>
                      <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                        {matchResult.supporterImpact.homeProfile.stadiumName}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col items-center gap-2 text-center min-w-0">
                      <ClubBadge
                        clubId={matchResult.awayClubId}
                        shortName={awayShort}
                        clubName={awayName}
                        size="lg"
                      />
                      <div className="max-w-full truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {awayName}
                      </div>
                      <span
                        style={{
                          backgroundColor: awayKit.bgHex,
                          color: awayKit.textHex,
                          borderColor: awayKit.trimHex,
                        }}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold"
                      >
                        {awayKit.isUsingAwayKit
                          ? 'Jersey Tandang (Anti-Bentrok)'
                          : 'Jersey Utama'}
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                        <span className="rounded-md border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono font-bold text-sky-300 tabular-nums">
                          {teamStandingsSummary.awayRank
                            ? `Peringkat #${teamStandingsSummary.awayRank}`
                            : 'Tim Tamu'}
                        </span>
                        {teamStandingsSummary.awayPts !== null && (
                          <span className="font-mono text-slate-400 tabular-nums">
                            {teamStandingsSummary.awayPts} Poin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1" aria-label="Performa 5 laga terakhir tim tamu">
                        {teamStandingsSummary.awayForm.length > 0 ? (
                          teamStandingsSummary.awayForm.map((res, i) => (
                            <span
                              key={`af-${i}`}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[10px] font-extrabold ${
                                res === 'M'
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                                  : res === 'S'
                                    ? 'bg-slate-700/70 text-slate-200 border border-slate-600'
                                    : 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              {res}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-500">Belum ada laga</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Brief Story / Rivalry Warning Strip */}
                  <div
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      matchResult.rivalry.isRivalry
                        ? 'border-rose-500/40 bg-rose-950/25'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-300">
                          <Swords className="h-3.5 w-3.5 text-rose-400" />
                          {matchResult.rivalry.isRivalry
                            ? matchResult.rivalry.rivalryName
                            : 'Catatan Jelang Laga'}
                        </span>
                        {renderRivalryAtmosphereBadge()}
                        {isRevengeFixture && revengeSeekerName && (
                          <span className="rounded-md border border-rose-500/40 bg-rose-950/40 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                            Misi Balas Dendam: {revengeSeekerName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                        {broadcast.phase1PreMatch.rivalryStory}
                      </p>
                    </div>
                  </div>

                  {/* Drill-down Button to Full H2H, Atmosphere, & Formation Advantage Modal */}
                  <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setPreMatchModalOpen(true)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/20 sm:w-auto"
                    >
                      <History className="h-4 w-4 shrink-0" />
                      <span>Gali Head-to-Head &amp; Keunggulan Formasi →</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleStartLive}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 sm:w-auto"
                    >
                      <span>Peluit Kick-Off — Mulai Laga</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Modal Detail Head-to-Head, Atmosfer Stadion, Taktik & Pemain Kunci */}
              {preMatchModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                  onClick={() => setPreMatchModalOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Head-to-Head dan Keunggulan Formasi"
                    className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6 space-y-5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          Head-to-Head &amp; Keunggulan Formasi
                        </h2>
                        <p className="text-xs text-slate-400">
                          {homeName} vs {awayName} ·{' '}
                          {matchweek === 0 || matchResult.isFriendlyMatch
                            ? 'Pra-Musim · Uji Coba'
                            : `Pekan ${matchweek}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreMatchModalOpen(false)}
                        aria-label="Tutup detail pra-laga"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    {/* Stadium Atmosphere */}
                    <div className="space-y-2 rounded-xl border border-orange-500/30 bg-orange-950/20 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-orange-300">
                          <Flame className="h-4 w-4 text-orange-400" />
                          Atmosfer Stadion &amp; Suporter
                        </span>
                        <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-200">
                          {matchResult.supporterImpact.effectiveMatchdayAtmosphere}/100
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-orange-50/90">
                        {broadcast.phase1PreMatch.stadiumAtmosphere}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                        <span className="rounded border border-emerald-500/35 bg-emerald-950/40 px-2 py-0.5 text-emerald-300">
                          Kandang +{matchResult.supporterImpact.homeCrowdOvrBoost.toFixed(2)} OVR
                        </span>
                        {matchResult.supporterImpact.visitorIntimidationOvrPenalty > 0 && (
                          <span className="rounded border border-rose-500/35 bg-rose-950/40 px-2 py-0.5 text-rose-300">
                            Tamu -{matchResult.supporterImpact.visitorIntimidationOvrPenalty.toFixed(2)} OVR
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Tactical & Philosophy Preview */}
                    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                        Adu Taktik &amp; Identitas Filosofi Klub
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200">
                        {broadcast.phase1PreMatch.tacticalAndPhilosophyPreview}
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] ${homePhilStyle.cardBorderCls}`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-100">
                              {homeShort} · {matchResult.homePhilosophy.profile.philosophyName}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {matchResult.homePhilosophy.tierLabel}
                            </div>
                          </div>
                          <span
                            className={`ml-2 shrink-0 font-mono text-sm font-extrabold tabular-nums ${homePhilStyle.scoreCls}`}
                          >
                            {matchResult.homePhilosophy.alignmentScore}%
                          </span>
                        </div>
                        <div
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] ${awayPhilStyle.cardBorderCls}`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-100">
                              {awayShort} · {matchResult.awayPhilosophy.profile.philosophyName}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {matchResult.awayPhilosophy.tierLabel}
                            </div>
                          </div>
                          <span
                            className={`ml-2 shrink-0 font-mono text-sm font-extrabold tabular-nums ${awayPhilStyle.scoreCls}`}
                          >
                            {matchResult.awayPhilosophy.alignmentScore}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Key Players Spotlight */}
                    <div className="space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-950/15 p-4">
                      <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-300">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        Sorotan Pemain Kunci
                      </div>
                      <p className="text-xs leading-relaxed text-amber-50/90">
                        {broadcast.phase1PreMatch.keyPlayersSpotlight}
                      </p>
                    </div>

                    {/* Head-to-Head Season & All-Time Tabs */}
                    <section
                      aria-label="Catatan Rekor Pertemuan"
                      className={`overflow-hidden rounded-2xl border p-4 space-y-4 ${h2hStyle.cardCls}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/80 pb-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <History className={`h-4 w-4 shrink-0 ${h2hStyle.iconCls}`} />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 sm:text-sm">
                            Catatan Rekor Pertemuan
                          </h3>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${h2hStyle.badgeCls}`}
                        >
                          {isRevengeFixture && <Flame className="h-3 w-3 shrink-0" />}
                          <span>
                            {broadcast.phase1PreMatch.headToHeadBadge || headToHead.angleBadge}
                          </span>
                        </span>
                      </div>

                      <div
                        role="tablist"
                        aria-label="Pilih periode rekor pertemuan"
                        className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800/90 bg-slate-950/80 p-1"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={h2hViewTab === 'SEASON'}
                          onClick={() => setH2hViewTab('SEASON')}
                          className={`min-h-[48px] rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                            h2hViewTab === 'SEASON'
                              ? 'bg-emerald-500 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          }`}
                        >
                          Musim Ini ({headToHead.meetings.length})
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={h2hViewTab === 'ALL_TIME'}
                          onClick={() => setH2hViewTab('ALL_TIME')}
                          className={`min-h-[48px] rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                            h2hViewTab === 'ALL_TIME'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          }`}
                        >
                          Sepanjang Masa ({allTimeH2hNormalized?.totalMatches ?? 0})
                        </button>
                      </div>

                      {h2hViewTab === 'SEASON' ? (
                        headToHead.meetings.length > 0 ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800/90 bg-slate-950/75 p-2.5 text-center sm:p-3">
                              <div className="min-w-0">
                                <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums sm:text-xl">
                                  {headToHead.homeWins}
                                </div>
                                <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  Menang {homeShort}
                                </div>
                              </div>
                              <div className="border-x border-slate-800/90">
                                <div className="font-mono text-lg font-extrabold text-sky-300 tabular-nums sm:text-xl">
                                  {headToHead.draws}
                                </div>
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  Seri
                                </div>
                              </div>
                              <div className="min-w-0">
                                <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums sm:text-xl">
                                  {headToHead.awayWins}
                                </div>
                                <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  Menang {awayShort}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {headToHead.meetings.map((m, idx) => (
                                <div
                                  key={`h2h-chip-${m.matchweek}-${m.homeClubId}-${idx}`}
                                  className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-[11px] font-semibold text-slate-200"
                                >
                                  <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                                    Pekan {m.matchweek}
                                  </span>
                                  <span className="text-slate-600" aria-hidden="true">•</span>
                                  <span className="text-slate-100">
                                    {m.homeClubName}{' '}
                                    <strong className="font-mono text-white tabular-nums">
                                      {m.homeGoals} - {m.awayGoals}
                                    </strong>{' '}
                                    {m.awayClubName}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300">
                            Belum ada pertemuan kedua klub di musim berjalan ini.
                          </div>
                        )
                      ) : allTimeH2hNormalized ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-3 gap-2 rounded-xl border border-amber-500/25 bg-slate-950/80 p-2.5 text-center sm:p-3">
                            <div className="min-w-0">
                              <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums sm:text-xl">
                                {allTimeH2hNormalized.homeWins}
                              </div>
                              <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                Menang {homeShort}
                              </div>
                            </div>
                            <div className="border-x border-slate-800/90">
                              <div className="font-mono text-lg font-extrabold text-sky-300 tabular-nums sm:text-xl">
                                {allTimeH2hNormalized.draws}
                              </div>
                              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                Seri
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums sm:text-xl">
                                {allTimeH2hNormalized.awayWins}
                              </div>
                              <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                Menang {awayShort}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
                              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Total Pertemuan &amp; Agregat Gol
                              </div>
                              <div className="mt-0.5 font-mono font-extrabold text-slate-100 tabular-nums">
                                {allTimeH2hNormalized.totalMatches} Laga · {homeShort}{' '}
                                <span className="text-emerald-300">{allTimeH2hNormalized.homeGoals}</span> -{' '}
                                <span className="text-sky-300">{allTimeH2hNormalized.awayGoals}</span> {awayShort}
                              </div>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
                              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Rentetan Tak Terkalahkan
                              </div>
                              <div className="mt-0.5 font-bold text-amber-200">
                                {allTimeH2hNormalized.streakClubName &&
                                allTimeH2hNormalized.unbeatenStreakCount > 0
                                  ? `${allTimeH2hNormalized.streakClubName} (${allTimeH2hNormalized.unbeatenStreakCount} laga beruntun)`
                                  : 'Belum ada dominasi beruntun'}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            {allTimeH2hNormalized.biggestWinSummary && (
                              <span className="rounded-lg border border-amber-500/35 bg-amber-950/25 px-2.5 py-1 text-amber-100">
                                Rekor Menang Terbesar:{' '}
                                <strong>{allTimeH2hNormalized.biggestWinSummary}</strong>
                              </span>
                            )}
                            {allTimeH2hNormalized.lastResultSummary && (
                              <span className="rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-slate-200">
                                Hasil Terakhir:{' '}
                                <strong>{allTimeH2hNormalized.lastResultSummary}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300">
                          Laga ini akan memulai catatan sejarah pertemuan sepanjang masa antara{' '}
                          <strong className="text-slate-100">{homeName}</strong> dan{' '}
                          <strong className="text-slate-100">{awayName}</strong>.
                        </div>
                      )}

                      <p
                        className={`border-l-2 pl-3.5 text-xs leading-relaxed text-slate-200 sm:text-sm ${h2hStyle.editorialBorderCls}`}
                      >
                        {broadcast.phase1PreMatch.headToHeadStory}
                      </p>
                    </section>

                    <button
                      type="button"
                      onClick={() => setPreMatchModalOpen(false)}
                      className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Tutup Detail
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FASE 2 dirender melalui layout khusus 100dvh flexbox di atas */}

          {/* ============================================================= */}
          {/* FASE 3, 4 & 5: PASCA-LAGA SEKUENSIAL (3 LANGKAH h-[100dvh])   */}
          {/* ============================================================= */}
          {(phase === 'POST_MATCH' || phase === 'MEDIA_SOCIAL') && (
            <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
              {/* Sub-Tab Bar: 1. Hasil & Statistik | 2. Konferensi Pers | 3. Fase Media */}
              <div className="shrink-0 border-b border-slate-800 bg-slate-900/95 px-3 py-2 sm:px-6">
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPostMatchSubTab('RESULT_STATS');
                      setPhase('POST_MATCH');
                    }}
                    className={`min-h-[48px] rounded-lg px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                      postMatchSubTab === 'RESULT_STATS'
                        ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                        : 'border border-transparent bg-slate-900 font-semibold text-slate-300 hover:text-white'
                    }`}
                  >
                    1. Skor &amp; Laga
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPostMatchSubTab('PRESS_CONF');
                      setPhase('POST_MATCH');
                    }}
                    className={`min-h-[48px] rounded-lg px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                      postMatchSubTab === 'PRESS_CONF'
                        ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                        : 'border border-transparent bg-slate-900 font-semibold text-slate-300 hover:text-white'
                    }`}
                  >
                    2. Konferensi Pers
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pressReady =
                        activePressQuestionsList.length > 0
                          ? areAllContextualPressAnswered
                          : Boolean(selectedPressOption);
                      if (!pressReady) {
                        setPressOptionHint(true);
                        setPostMatchSubTab('PRESS_CONF');
                        setPhase('POST_MATCH');
                        return;
                      }
                      onEnterMediaPhase?.();
                      setPostMatchSubTab('MEDIA_PHASE');
                      setPhase('MEDIA_SOCIAL');
                    }}
                    className={`min-h-[48px] rounded-lg px-1.5 text-[11px] leading-tight transition-all sm:text-xs ${
                      postMatchSubTab === 'MEDIA_PHASE'
                        ? 'border border-emerald-400 bg-emerald-600 font-bold text-white shadow-sm'
                        : 'border border-transparent bg-slate-900 font-semibold text-slate-300 hover:text-white'
                    }`}
                  >
                    3. Fase Media
                  </button>
                </div>
              </div>

              {/* Scrollable Sub-Tab Viewport */}
              <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 sm:px-6">
                {/* SUB-TAB 1: HASIL & STATISTIK */}
                {postMatchSubTab === 'RESULT_STATS' && (
                  <div className="space-y-3">
                    {/* Final Scoreboard */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
                          <span className="truncate font-display text-xs font-bold text-slate-100 sm:text-base">
                            {homeName}
                          </span>
                          <ClubBadge
                            clubId={matchResult.homeClubId}
                            shortName={homeShort}
                            size="sm"
                          />
                        </div>
                        <div className="shrink-0 rounded-xl border border-amber-400/40 bg-slate-950 px-3.5 py-1.5 text-center">
                          <div className="font-mono text-2xl font-extrabold text-white tabular-nums">
                            {matchResult.homeGoals} - {matchResult.awayGoals}
                          </div>
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                            Skor Akhir
                          </div>
                        </div>
                        <div className="flex min-w-0 flex-1 items-center gap-2 text-left">
                          <ClubBadge
                            clubId={matchResult.awayClubId}
                            shortName={awayShort}
                            size="sm"
                          />
                          <span className="truncate font-display text-xs font-bold text-slate-100 sm:text-base">
                            {awayName}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 border-t border-slate-800/80 pt-2 text-center text-[11px] font-semibold leading-snug text-slate-200">
                        {broadcast.phase3PostMatch.mediaHeadlines?.[0] ||
                          broadcast.phase3PostMatch.newspaperHeadline}
                      </p>
                    </div>

                    {/* Evaluasi Asisten Pelatih (2-3 baris otomatis) */}
                    {(() => {
                      const reviewLines = generateAssistantCoachPostMatchBriefing({
                        result: matchResult,
                        gamerClubId: gamerClubId ?? matchResult.homeClubId,
                      });
                      if (reviewLines.length === 0) return null;
                      return (
                        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-3 text-xs">
                          <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                            Evaluasi Asisten Pelatih
                          </div>
                          <ul className="space-y-1 text-[11px] leading-relaxed text-slate-200">
                            {reviewLines.map((line, i) => (
                              <li key={i} className="flex gap-1.5">
                                <span className="text-emerald-400">•</span>
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })()}

                    {/* Sorotan Kinerja Wasit (Multi-Trigger Referee Scrutiny) */}
                    {matchResult.refereeScrutiny && (
                      <div
                        className={`space-y-2 rounded-2xl border p-3.5 ${
                          matchResult.refereeScrutiny.level === 'KONTROVERSI_BESAR'
                            ? 'border-rose-500/50 bg-rose-950/30'
                            : matchResult.refereeScrutiny.level === 'SOROTAN'
                              ? 'border-amber-500/45 bg-amber-950/25'
                              : 'border-slate-800 bg-slate-900/90'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                              Sorotan Kinerja Wasit
                            </span>
                            <h4 className="truncate font-display text-sm font-extrabold text-white">
                              {matchResult.refereeScrutiny.referee.name}{' '}
                              <span className="font-sans text-[11px] font-semibold text-slate-300">
                                ({matchResult.refereeScrutiny.referee.nationality}) · {matchResult.refereeScrutiny.referee.styleLabel}
                              </span>
                            </h4>
                          </div>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                              matchResult.refereeScrutiny.level === 'KONTROVERSI_BESAR'
                                ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                : matchResult.refereeScrutiny.level === 'SOROTAN'
                                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                            }`}
                          >
                            {matchResult.refereeScrutiny.levelLabel}
                          </span>
                        </div>
                        {matchResult.refereeScrutiny.referee.traits &&
                          matchResult.refereeScrutiny.referee.traits.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {matchResult.refereeScrutiny.referee.traits.map((tr) => (
                                <span
                                  key={tr.id}
                                  title={tr.description}
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                    tr.polarity === 'POSITIVE'
                                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                                      : tr.polarity === 'NEGATIVE'
                                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                                        : 'border-slate-600 bg-slate-800 text-slate-200'
                                  }`}
                                >
                                  {tr.name}
                                </span>
                              ))}
                            </div>
                          )}
                        <p className="text-xs font-bold text-white">
                          {matchResult.refereeScrutiny.headline}
                        </p>
                        <p className="text-[11px] leading-relaxed text-slate-200">
                          {matchResult.refereeScrutiny.summary}
                        </p>
                        {matchResult.refereeScrutiny.triggers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {matchResult.refereeScrutiny.triggers.map((trg) => (
                              <span
                                key={trg.code}
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                  trg.severity === 'TINGGI'
                                    ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                                    : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                }`}
                              >
                                {trg.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Catatan Rotasi Skuad oleh Pelatih Kepala */}
                    {matchResult.coachRotationSummary &&
                      matchResult.coachRotationSummary.swaps.length > 0 && (
                        <div
                          className={`space-y-2 rounded-2xl border p-3.5 ${
                            matchResult.coachRotationSummary.outcomeTone === 'POSITIF'
                              ? 'border-emerald-500/40 bg-emerald-950/25'
                              : matchResult.coachRotationSummary.outcomeTone === 'NEGATIF'
                                ? 'border-rose-500/40 bg-rose-950/25'
                                : 'border-slate-800 bg-slate-900/90'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                              Rotasi Skuad · {matchResult.coachRotationSummary.coachName}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                                matchResult.coachRotationSummary.outcomeTone === 'POSITIF'
                                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                  : matchResult.coachRotationSummary.outcomeTone === 'NEGATIF'
                                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                    : 'border-slate-600 bg-slate-800 text-slate-200'
                              }`}
                            >
                              {matchResult.coachRotationSummary.outcomeTone === 'POSITIF'
                                ? 'Rotasi Efektif'
                                : matchResult.coachRotationSummary.outcomeTone === 'NEGATIF'
                                  ? 'Berisiko'
                                  : 'Terukur'}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-white">
                            {matchResult.coachRotationSummary.headline}
                          </p>
                          <p className="text-[11px] leading-relaxed text-slate-200">
                            {matchResult.coachRotationSummary.summary}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {matchResult.coachRotationSummary.swaps.map((sw) => (
                              <span
                                key={`${sw.outPlayerId}_${sw.inPlayerId}`}
                                className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-0.5 text-[10px] text-slate-200"
                              >
                                {sw.inPosition}: {sw.inPlayerName} ↔ {sw.outPlayerName} ({sw.reasonLabel})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Evaluasi Instruksi Pelatih Selama Laga */}
                    {matchResult.coachDirectives &&
                      matchResult.coachDirectives.directives.length > 0 && (
                        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                              Catatan Keputusan Pelatih di Lapangan
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {matchResult.coachDirectives.directives.length} instruksi terekam
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {matchResult.coachDirectives.directives.map((dir) => (
                              <div
                                key={dir.id}
                                className={`rounded-xl border px-3 py-2 text-[11px] leading-snug ${
                                  dir.outcomeTone === 'POSITIF'
                                    ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-50'
                                    : dir.outcomeTone === 'NEGATIF'
                                      ? 'border-rose-500/40 bg-rose-950/30 text-rose-50'
                                      : 'border-slate-800 bg-slate-950/70 text-slate-200'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="font-extrabold">
                                    {dir.minute}&apos; · {dir.orderLabel} ({dir.clubName})
                                  </span>
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                                      dir.outcomeTone === 'POSITIF'
                                        ? 'bg-emerald-500/25 text-emerald-200'
                                        : dir.outcomeTone === 'NEGATIF'
                                          ? 'bg-rose-500/25 text-rose-200'
                                          : 'bg-slate-700 text-slate-200'
                                    }`}
                                  >
                                    {dir.outcomeTone === 'POSITIF'
                                      ? 'Berdampak Positif'
                                      : dir.outcomeTone === 'NEGATIF'
                                        ? 'Berdampak Negatif'
                                        : 'Netral'}
                                  </span>
                                </div>
                                <p className="mt-1 text-[10px] text-slate-300">
                                  {dir.narrative}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* MOTM + 2-Column Main Stats */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {/* Kolom 1: MOTM & Catatan Taktis */}
                      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-slate-950 p-3.5">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            Man of the Match
                          </span>
                          <div className="flex items-center justify-between gap-2">
                            <div className="truncate font-display text-base font-extrabold text-white">
                              {matchResult.motmPlayerName}
                            </div>
                            <span className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-400 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-950 tabular-nums">
                              {matchResult.motmRating.toFixed(1)}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-amber-50/90">
                            {broadcast.phase3PostMatch.motmSummary}
                          </p>
                        </div>

                        <div className="border-t border-amber-500/20 pt-2">
                          <div className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-300">
                            Vonis Taktis
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-200">
                            {broadcast.phase3PostMatch.tacticalVerdict}
                          </p>
                        </div>
                      </div>

                      {/* Kolom 2: 2-Column Key Match Stats */}
                      <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
                          <span className="text-emerald-300">{homeShort}</span>
                          <span>Statistik Utama</span>
                          <span className="text-sky-300">{awayShort}</span>
                        </div>
                        {(() => {
                          const h = matchResult.matchStats.home;
                          const a = matchResult.matchStats.away;
                          const pct = (hv: number, av: number) => {
                            const t = hv + av;
                            if (t <= 0) return { hPct: 50, aPct: 50 };
                            const hPct = Math.round((hv / t) * 100);
                            return { hPct, aPct: 100 - hPct };
                          };
                          const homeCards = homeYellowTotal + homeRedTotal;
                          const awayCards = awayYellowTotal + awayRedTotal;
                          const coreRows = [
                            {
                              label: 'Penguasaan Bola',
                              hText: `${h.possession}%`,
                              aText: `${a.possession}%`,
                              ...pct(h.possession, a.possession),
                            },
                            {
                              label: 'Tembakan',
                              hText: `${h.shots}`,
                              aText: `${a.shots}`,
                              ...pct(h.shots, a.shots),
                            },
                            {
                              label: 'Tepat Sasaran',
                              hText: `${h.shotsOnTarget}`,
                              aText: `${a.shotsOnTarget}`,
                              ...pct(h.shotsOnTarget, a.shotsOnTarget),
                            },
                            {
                              label: 'Peluang Gol (xG)',
                              hText: xgBreakdown.home.totalXg.toFixed(2),
                              aText: xgBreakdown.away.totalXg.toFixed(2),
                              ...pct(
                                xgBreakdown.home.totalXg,
                                xgBreakdown.away.totalXg
                              ),
                            },
                            {
                              label: 'Pelanggaran (Kartu)',
                              hText: `${homeFoulsTotal} (${homeCards})`,
                              aText: `${awayFoulsTotal} (${awayCards})`,
                              ...pct(homeFoulsTotal, awayFoulsTotal),
                            },
                          ];
                          return (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1">
                              {coreRows.map((row) => (
                                <div key={`core-stat-${row.label}`} className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="w-16 font-mono font-bold text-emerald-300 tabular-nums">
                                      {row.hText}
                                    </span>
                                    <span className="text-center text-[10px] text-slate-400">
                                      {row.label}
                                    </span>
                                    <span className="w-16 text-right font-mono font-bold text-sky-300 tabular-nums">
                                      {row.aText}
                                    </span>
                                  </div>
                                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                    <div
                                      className="bg-emerald-500"
                                      style={{ width: `${row.hPct}%` }}
                                    />
                                    <div
                                      className="bg-sky-500"
                                      style={{ width: `${row.aPct}%` }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Ringkasan Dampak Disiplin & Medis */}
                    {nextWeekConsequences.length > 0 && (
                      <div className="rounded-xl border border-amber-500/35 bg-slate-900/90 p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Dampak Pekan Berikutnya</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {nextWeekConsequences.slice(0, 6).map((item) => (
                            <span
                              key={`impact-pill-${item.playerId}`}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                                item.suspendedMatches > 0 || item.injuredMatches > 0
                                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                                  : 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                              }`}
                            >
                              {item.playerName}
                              {item.suspendedMatches > 0
                                ? ` · Skorsing ${item.suspendedMatches}x`
                                : ''}
                              {item.injuredMatches > 0
                                ? ` · Cedera ${item.injuredMatches}x`
                                : ''}
                              {item.ovrLevelChange !== 0
                                ? ` · OVR ${item.ovrLevelChange > 0 ? `+${item.ovrLevelChange}` : item.ovrLevelChange}`
                                : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Hub Terpadu Pasca-Laga Menuju Kantor Klub (TMP-02) */}
                    {(streamlinedPostMatchHub.flashEvents.length > 0 ||
                      streamlinedPostMatchHub.choiceEvent ||
                      streamlinedPostMatchHub.mediaArticles.length > 0) && (
                      <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            Hub Pasca-Laga · {streamlinedPostMatchHub.headlineScore}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {streamlinedPostMatchHub.pressQuestions.length} Sesi Pers
                          </span>
                        </div>
                        {streamlinedPostMatchHub.choiceEvent && (
                          <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-2.5 py-2 text-[11px]">
                            <div className="font-bold text-amber-200">
                              Agenda Kantor Klub: {streamlinedPostMatchHub.choiceEvent.title}
                            </div>
                            <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                              {streamlinedPostMatchHub.choiceEvent.renderedDescription}
                            </p>
                          </div>
                        )}
                        {streamlinedPostMatchHub.flashEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded-xl border border-slate-800 bg-slate-950/75 px-2.5 py-2 text-[11px]"
                          >
                            <div className="font-bold text-slate-100">{ev.title}</div>
                            <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                              {ev.renderedDescription}
                            </p>
                          </div>
                        ))}
                        {streamlinedPostMatchHub.mediaArticles.slice(0, 1).map((art) => (
                          <div
                            key={art.id}
                            className="rounded-xl border border-slate-800 bg-slate-950/75 px-2.5 py-2 text-[11px]"
                          >
                            <div className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
                              {art.outletLabel}
                            </div>
                            <div className="mt-0.5 font-bold text-white">
                              {art.headline}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Modal Detail Opsional */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPostStatsModalOpen(true)}
                        className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/10 px-2 text-[11px] font-bold text-sky-200 hover:bg-sky-500/20"
                      >
                        <Shield className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Statistik</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPostRatingsModalOpen(true)}
                        className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
                      >
                        <Star className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Rating</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onEnterMediaPhase?.();
                          setMediaNewsModalOpen(true);
                        }}
                        className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <Newspaper className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Berita Liga</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: KONFERENSI PERS (2 PERTANYAAN KONTEKSTUAL DARI 25 MODEL) */}
                {postMatchSubTab === 'PRESS_CONF' && (
                  <div className="space-y-3">
                    {/* Baris Suasana Klub + MOTM */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/95 px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                        <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300">
                          Moral{' '}
                          <strong className="text-emerald-300">
                            {safeAtmosphere.squadMorale}
                          </strong>
                        </span>
                        <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300">
                          Direksi{' '}
                          <strong className="text-sky-300">
                            {safeAtmosphere.boardConfidence}
                          </strong>
                        </span>
                        <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300">
                          Suporter{' '}
                          <strong className="text-amber-300">
                            {safeAtmosphere.supporterMood}
                          </strong>
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        <Star className="h-3 w-3 shrink-0" />
                        <span>{postMatchMediaPackage.motmBadgeText}</span>
                      </span>
                    </div>

                    {activePressQuestionsList.length > 0 ? (
                      <div className="space-y-3">
                        {activePressQuestionsList.map((q, qIdx) => {
                          const pickedOptId = answeredPressByQuestionId[q.id];
                          return (
                            <div
                              key={q.id}
                              className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                  Pertanyaan {qIdx + 1}/{activePressQuestionsList.length} ·{' '}
                                  {q.journalistOutlet}
                                </span>
                                <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                                  {q.topicTag}
                                </span>
                              </div>
                              <p className="whitespace-normal break-words text-xs font-medium leading-snug text-slate-100 sm:text-sm">
                                &ldquo;{q.renderedQuestion}&rdquo;
                              </p>
                              <div className="space-y-2">
                                {q.options.map((opt) => {
                                  const isChosen = pickedOptId === opt.id;
                                  const isLockedOut = Boolean(
                                    pickedOptId && pickedOptId !== opt.id
                                  );
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      disabled={Boolean(pickedOptId)}
                                      onClick={() => {
                                        if (pickedOptId) return;
                                        setAnsweredPressByQuestionId((prev) => ({
                                          ...prev,
                                          [q.id]: opt.id,
                                        }));
                                        setPressOptionHint(false);
                                        onAnswerPressQuestion?.(q, opt.id);
                                      }}
                                      className={`flex min-h-[48px] w-full items-start gap-2.5 whitespace-normal break-words rounded-xl border p-3 text-left text-xs leading-snug transition-all ${
                                        isChosen
                                          ? 'border-emerald-400 bg-emerald-500/20 font-semibold text-white ring-1 ring-emerald-400/50'
                                          : isLockedOut
                                            ? 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-500 opacity-60'
                                            : 'border-slate-700/90 bg-slate-950/85 font-medium text-slate-200 hover:border-amber-400/60 hover:bg-slate-800/80'
                                      }`}
                                    >
                                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 font-mono text-[10px] font-extrabold text-amber-300">
                                        {opt.id}
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        &ldquo;{opt.label}&rdquo;
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                        {pressOptionHint && !areAllContextualPressAnswered && (
                          <p className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-200">
                            Jawab seluruh pertanyaan jurnalis di atas terlebih dahulu sebelum masuk ke Fase Media.
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Pertanyaan Jurnalis Ringkas (Fallback) */}
                        <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-3">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            {postMatchMediaPackage.journalistOutlet
                              ? `${postMatchMediaPackage.journalistOutlet} · Konferensi Pers`
                              : 'Konferensi Pers Pasca Laga'}
                          </div>
                          <p className="mt-1 whitespace-normal break-words text-xs font-medium leading-snug text-slate-100 sm:text-sm">
                            &ldquo;{postMatchMediaPackage.journalistQuestion}&rdquo;
                          </p>
                        </div>

                        {/* 3 Kartu Opsi Jawaban Manajer */}
                        {!selectedPressOption ? (
                          <div className="space-y-2">
                            {postMatchMediaPackage.options.map((opt) => {
                              const isPicked = draftPressOptionId === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    setDraftPressOptionId(opt.id);
                                    setPressOptionHint(false);
                                  }}
                                  className={`min-h-[48px] w-full whitespace-normal break-words rounded-xl border p-3 text-left text-xs leading-snug transition-all ${
                                    isPicked
                                      ? 'border-emerald-400 bg-emerald-500/20 font-semibold text-white ring-2 ring-emerald-400/50'
                                      : 'border-slate-700/90 bg-slate-900/95 font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-800/80'
                                  }`}
                                >
                                  &ldquo;{opt.buttonLabel}&rdquo;
                                </button>
                              );
                            })}
                            {pressOptionHint && (
                              <p className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-200">
                                Ketuk salah satu jawaban manajer di atas, lalu tekan Sampaikan Jawaban.
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-950/30 p-3.5">
                            {selectedPressOption.mediaHeadline && (
                              <div>
                                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                  Tajuk Berita Media
                                </span>
                                <p className="mt-0.5 font-display text-sm font-extrabold leading-snug text-white">
                                  {selectedPressOption.mediaHeadline}
                                </p>
                              </div>
                            )}
                            <p className="whitespace-normal break-words text-xs italic leading-snug text-emerald-100">
                              &ldquo;{selectedPressOption.coachQuote}&rdquo;
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* SUB-TAB 3: FASE MEDIA (2 BERITA TERBARU) */}
                {postMatchSubTab === 'MEDIA_PHASE' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                          <Newspaper className="h-3.5 w-3.5 shrink-0" />
                          <span>Liputan Media Pasca Laga</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {matchweek === 0 || matchResult.isFriendlyMatch
                            ? 'Pra-Musim · Uji Coba'
                            : `Pekan ${matchweek}`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        Berikut dua sorotan berita utama yang terbit setelah pertandingan dan konferensi pers usai.
                      </p>
                    </div>

                    {publishedMediaNews.length > 0 ? (
                      <div className="space-y-2.5">
                        {publishedMediaNews.slice(0, 2).map((art) => (
                          <article
                            key={art.id}
                            className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                              <span className="rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 font-bold uppercase tracking-wide text-amber-200">
                                {art.outletLabel}
                              </span>
                              <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-semibold text-slate-300">
                                {NEWS_TOPIC_CATEGORY_LABEL[art.category] ??
                                  'Sorotan Media'}
                              </span>
                            </div>
                            <h4 className="font-display text-xs font-extrabold leading-snug text-white break-words sm:text-sm">
                              {art.headline}
                            </h4>
                            <p className="whitespace-normal break-words text-[11px] leading-relaxed text-slate-300">
                              {art.body}
                            </p>
                          </article>
                        ))}
                      </div>
                    ) : weeklyMediaDigest &&
                      weeklyMediaDigest.newsArticles.length > 0 ? (
                      <div className="space-y-2.5">
                        {weeklyMediaDigest.newsArticles
                          .slice(0, 2)
                          .map((article) => (
                            <article
                              key={article.id}
                              className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5"
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-amber-300">
                                  {article.outletName}
                                </span>
                                <span className="font-mono text-slate-400">
                                  {article.categoryBadge}
                                </span>
                              </div>
                              <h4 className="font-display text-xs font-extrabold leading-snug text-white break-words sm:text-sm">
                                {article.headline}
                              </h4>
                              <p className="whitespace-normal break-words text-[11px] leading-relaxed text-slate-300">
                                {article.summary}
                              </p>
                            </article>
                          ))}
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setMediaNewsModalOpen(true)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-bold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
                    >
                      <Newspaper className="h-4 w-4 shrink-0 text-amber-300" />
                      <span>Lihat Hasil Lengkap &amp; Berita Liga</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Sticky Bottom Confirmation Bar */}
              <div className="shrink-0 border-t border-slate-800 bg-slate-950/95 px-3 py-2.5 sm:px-6">
                {postMatchSubTab === 'RESULT_STATS' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPostMatchSubTab('PRESS_CONF');
                      setPhase('POST_MATCH');
                    }}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-amber-300"
                  >
                    <span>Lanjut ke Konferensi Pers →</span>
                  </button>
                ) : postMatchSubTab === 'PRESS_CONF' ? (
                  activePressQuestionsList.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!areAllContextualPressAnswered) {
                          setPressOptionHint(true);
                          return;
                        }
                        onEnterMediaPhase?.();
                        setPostMatchSubTab('MEDIA_PHASE');
                        setPhase('MEDIA_SOCIAL');
                      }}
                      className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold transition-colors ${
                        areAllContextualPressAnswered
                          ? 'bg-emerald-500 text-slate-950 shadow-lg hover:bg-emerald-400'
                          : 'border border-slate-700 bg-slate-800/80 text-slate-300'
                      }`}
                    >
                      <span>Lanjut ke Fase Media →</span>
                    </button>
                  ) : !selectedPressOption ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!draftPressOptionId) {
                          setPressOptionHint(true);
                          return;
                        }
                        setSelectedPressOptionId(draftPressOptionId);
                        setPressOptionHint(false);
                      }}
                      disabled={!draftPressOptionId}
                      className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold transition-colors ${
                        draftPressOptionId
                          ? 'bg-emerald-500 text-slate-950 shadow-lg hover:bg-emerald-400'
                          : 'cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-400'
                      }`}
                    >
                      <span>Sampaikan Jawaban</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onEnterMediaPhase?.();
                        setPostMatchSubTab('MEDIA_PHASE');
                        setPhase('MEDIA_SOCIAL');
                      }}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-amber-300"
                    >
                      <span>Lanjut ke Fase Media →</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishMatchdayWithAtmosphere}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-emerald-400"
                  >
                    <span>Selesai &amp; Kembali ke Dasbor →</span>
                  </button>
                )}
              </div>

              {/* Modal 1: Rincian Statistik & Bola Mati */}
              {postStatsModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                  onClick={() => setPostStatsModalOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Rincian Statistik dan Bola Mati"
                    className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          Rincian Statistik &amp; Bola Mati
                        </h2>
                        <p className="text-xs text-slate-400">
                          {homeName} {matchResult.homeGoals} - {matchResult.awayGoals} {awayName} ·{' '}
                          {matchweek === 0 || matchResult.isFriendlyMatch
                            ? 'Pra-Musim · Uji Coba'
                            : `Pekan ${matchweek}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPostStatsModalOpen(false)}
                        aria-label="Tutup rincian statistik"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs">
                        <div className="font-bold uppercase tracking-wide text-amber-300">
                          Open Play vs Bola Mati (xG &amp; Gol)
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">xG Open Play</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.home.openPlayXg.toFixed(2)}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.away.openPlayXg.toFixed(2)}</span>
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">xG Bola Mati</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.home.setPieceXg.toFixed(2)}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.away.setPieceXg.toFixed(2)}</span>
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Gol Open Play</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.home.openPlayGoals}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.away.openPlayGoals}</span>
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Gol Bola Mati (Penalti)</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">
                              {xgBreakdown.home.setPieceGoals} ({xgBreakdown.home.penaltyGoals})
                            </span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">
                              {xgBreakdown.away.setPieceGoals} ({xgBreakdown.away.penaltyGoals})
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs">
                        <div className="font-bold uppercase tracking-wide text-emerald-300">
                          Intensitas Pressing &amp; Ritme Laga
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Estimasi PPDA</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.homePpda}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.awayPpda}</span>
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Peluang Emas Babak 1</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.homeBigFirst}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.awayBigFirst}</span>
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Peluang Emas Babak 2</span>
                          <span className="font-mono font-bold tabular-nums">
                            <span className="text-emerald-300">{xgBreakdown.homeBigSecond}</span>
                            <span className="mx-1.5 text-slate-600">-</span>
                            <span className="text-sky-300">{xgBreakdown.awayBigSecond}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                          <span className="text-slate-300">Faktor Kejutan Laga</span>
                          <span className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                            {xgBreakdown.surpriseScore}/100 · {xgBreakdown.surpriseLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                        <span>{homeShort}</span>
                        <span>Perbandingan Statistik Lengkap</span>
                        <span>{awayShort}</span>
                      </div>
                      {statRows.map((row) => (
                        <div key={`modal-stat-${row.label}`} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="w-20 font-mono font-bold text-emerald-300 tabular-nums">
                              {row.hText}
                            </span>
                            <span className="text-center text-slate-400">
                              {row.label}
                            </span>
                            <span className="w-20 text-right font-mono font-bold text-sky-300 tabular-nums">
                              {row.aText}
                            </span>
                          </div>
                          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="bg-emerald-500"
                              style={{ width: `${row.hPct}%` }}
                            />
                            <div
                              className="bg-sky-500"
                              style={{ width: `${row.aPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {defensiveSpotlight.length > 0 && (
                      <div className="space-y-2.5 rounded-xl border border-teal-500/30 bg-slate-950/75 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-300">
                            <Shield className="h-3.5 w-3.5 text-teal-400" />
                            Catatan Bertahan, Sweeper &amp; Momen Kritis
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            INT · SAP · BLK · SWP
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {defensiveSpotlight.map((item) => {
                            const teamShort =
                              item.line.teamId === matchResult.homeClubId
                                ? homeShort
                                : awayShort;
                            return (
                              <div
                                key={`modal-def-${item.line.playerId}`}
                                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                                  item.blunder
                                    ? 'border-red-500/50 bg-red-950/30'
                                    : 'border-slate-800 bg-slate-900/75'
                                }`}
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="truncate font-bold text-slate-100">
                                    {item.line.playerName}{' '}
                                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                                      ({teamShort} · {item.line.assignedPos})
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1 font-mono text-[9px] font-bold">
                                    {item.interceptions > 0 && (
                                      <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-emerald-200">
                                        {item.interceptions} INT
                                      </span>
                                    )}
                                    {item.clearances > 0 && (
                                      <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-emerald-200">
                                        {item.clearances} SAP
                                      </span>
                                    )}
                                    {item.blocks > 0 && (
                                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-200">
                                        {item.blocks} BLK
                                      </span>
                                    )}
                                    {item.sweeper > 0 && (
                                      <span className="rounded bg-indigo-500/25 px-1.5 py-0.5 text-indigo-200">
                                        {item.sweeper} SWP
                                      </span>
                                    )}
                                    {item.blunder && (
                                      <span className="rounded bg-red-700/80 px-1.5 py-0.5 text-red-50">
                                        BLUNDER
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-xs font-extrabold tabular-nums ${
                                    item.line.matchRating >= 7.5
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : item.line.matchRating >= 6.5
                                        ? 'bg-sky-500/20 text-sky-300'
                                        : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {item.line.matchRating.toFixed(1)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPostStatsModalOpen(false)}
                      className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Tutup Rincian Statistik
                    </button>
                  </div>
                </div>
              )}

              {/* Modal 2: Rating Lengkap Semua Pemain */}
              {postRatingsModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                  onClick={() => setPostRatingsModalOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Rating Lengkap Semua Pemain"
                    className="max-h-[90vh] w-full max-w-4xl space-y-4 overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          Rating Lengkap Semua Pemain
                        </h2>
                        <p className="text-xs text-slate-400">
                          Skala 1.0–10.0 berdasarkan kontribusi di lapangan ·{' '}
                          {matchweek === 0 || matchResult.isFriendlyMatch
                            ? 'Pra-Musim · Uji Coba'
                            : `Pekan ${matchweek}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPostRatingsModalOpen(false)}
                        aria-label="Tutup rating pemain"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Pilih tim"
                      className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={ratingsTeamTab === 'HOME'}
                        onClick={() => setRatingsTeamTab('HOME')}
                        className={`min-h-[48px] rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
                          ratingsTeamTab === 'HOME'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {homeName} ({matchResult.homeGoals})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={ratingsTeamTab === 'AWAY'}
                        onClick={() => setRatingsTeamTab('AWAY')}
                        className={`min-h-[48px] rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
                          ratingsTeamTab === 'AWAY'
                            ? 'bg-sky-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {awayName} ({matchResult.awayGoals})
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/80">
                      <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 bg-slate-900/90 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                            <th className="px-3 py-2.5">Pemain</th>
                            <th className="px-2 py-2.5 text-center">Pos</th>
                            <th className="px-2 py-2.5 text-center">Mnt</th>
                            <th className="px-2 py-2.5 text-center">Gol</th>
                            <th className="px-2 py-2.5 text-center">Ast</th>
                            <th className="px-2 py-2.5 text-center">Tmb</th>
                            <th className="px-2 py-2.5 text-center">Duel</th>
                            <th className="px-2 py-2.5 text-center">Save</th>
                            <th className="px-2 py-2.5 text-center">Kartu</th>
                            <th className="px-3 py-2.5 text-right">Rating</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {(
                            (ratingsTeamTab === 'HOME'
                              ? matchResult.homePlayerStats
                              : matchResult.awayPlayerStats) ?? []
                          )
                            .slice()
                            .sort((a, b) => {
                              if (a.isStarter !== b.isStarter) {
                                return a.isStarter ? -1 : 1;
                              }
                              return b.matchRating - a.matchRating;
                            })
                            .map((line: PlayerMatchStatLine) => {
                              const ratingCls =
                                line.matchRating >= 8.0
                                  ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                                  : line.matchRating >= 7.2
                                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                    : line.matchRating >= 6.4
                                      ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                                      : 'border-rose-400/40 bg-rose-500/15 text-rose-200';
                              return (
                                <tr
                                  key={`rt-${line.playerId}`}
                                  className="hover:bg-slate-900/60"
                                >
                                  <td className="px-3 py-2 font-semibold text-slate-100">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span>{line.playerName}</span>
                                      {line.isCaptain && (
                                        <span className="rounded bg-amber-400 px-1 py-0.2 font-mono text-[9px] font-extrabold text-slate-950">
                                          C
                                        </span>
                                      )}
                                      {!line.isStarter && (
                                        <span className="rounded bg-slate-800 px-1 font-mono text-[9px] text-slate-300">
                                          SUB
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono text-[11px] text-slate-400">
                                    {line.assignedPos}
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono tabular-nums text-slate-300">
                                    {line.minutesPlayed}&apos;
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono font-bold tabular-nums text-emerald-300">
                                    {line.goals || '—'}
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono font-bold tabular-nums text-sky-300">
                                    {line.assists || '—'}
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono tabular-nums text-slate-300">
                                    {line.shots || '—'}
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono tabular-nums text-slate-300">
                                    {line.keyDuelsWon || '—'}
                                  </td>
                                  <td className="px-2 py-2 text-center font-mono tabular-nums text-slate-300">
                                    {line.saves || '—'}
                                  </td>
                                  <td className="px-2 py-2 text-center">
                                    {line.redCard
                                      ? '🟥'
                                      : line.yellowCard
                                        ? '🟨'
                                        : '—'}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    <span
                                      className={`inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums ${ratingCls}`}
                                    >
                                      {line.matchRating.toFixed(1)}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPostRatingsModalOpen(false)}
                      className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Tutup Rating Pemain
                    </button>
                  </div>
                </div>
              )}

              {/* Modal 3: Portal Berita & Medsos Liga */}
              {mediaNewsModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                  onClick={() => setMediaNewsModalOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Sorotan Media & Medsos Liga"
                    className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          {weeklyMediaDigest?.editionTitle ??
                            (matchweek === 0 || matchResult.isFriendlyMatch
                              ? 'Berita & Medsos Pra-Musim · Uji Coba'
                              : `Berita & Medsos Pekan ${matchweek}`)}
                        </h2>
                        <p className="text-xs text-slate-400">
                          Hasil lengkap liga &amp; sorotan berita pekan ini
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMediaNewsModalOpen(false)}
                        aria-label="Tutup berita liga"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    {!weeklyMediaDigest ? (
                      <p className="text-xs text-slate-300">
                        Menyiapkan rangkuman berita{' '}
                        {matchweek === 0 || matchResult.isFriendlyMatch
                          ? 'Pra-Musim · Uji Coba'
                          : `liga Pekan ${matchweek}`}
                        ...
                      </p>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {weeklyMediaDigest.allMatchResultsSummary.map((m, idx) => (
                            <div
                              key={`modal-res-${idx}-${m.homeClubName}`}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                m.isGamerMatch
                                  ? 'border-emerald-400/50 bg-emerald-950/30'
                                  : 'border-slate-800 bg-slate-950/75'
                              }`}
                            >
                              <span className="min-w-0 flex-1 truncate font-semibold text-slate-200">
                                {m.homeClubName}
                              </span>
                              <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono font-extrabold text-white">
                                {m.homeGoals}-{m.awayGoals}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-right font-semibold text-slate-200">
                                {m.awayClubName}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2.5">
                          {weeklyMediaDigest.newsArticles.slice(0, 6).map((article) => (
                            <article
                              key={`modal-art-${article.id}`}
                              className="space-y-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-amber-300">
                                  {article.outletName}
                                </span>
                                <span className="font-mono text-slate-400">
                                  {article.categoryBadge}
                                </span>
                              </div>
                              <h3 className="font-display text-sm font-bold text-white">
                                {article.headline}
                              </h3>
                              <p className="text-xs leading-relaxed text-slate-300">
                                {article.summary}
                              </p>
                            </article>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setMediaNewsModalOpen(false)}
                      className="min-h-[48px] w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Tutup Berita Liga
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
