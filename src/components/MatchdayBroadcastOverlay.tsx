// src/components/MatchdayBroadcastOverlay.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  CloudDrizzle,
  CloudRain,
  FastForward,
  Flame,
  HeartPulse,
  History,
  Newspaper,
  Pause,
  Play,
  Quote,
  Radio,
  Shield,
  ShieldAlert,
  SkipForward,
  Star,
  Sun,
  Swords,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import {
  HeadToHeadAngle,
  LiveCommentaryEntry,
  MatchPitchAndWeather,
  MatchSimulationResult,
  Player,
  RivalryDynamicTag,
} from '../engine/quantumEngine';
import {
  ClubState,
  getInjuryCauseCategoryLabel,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { getPhilosophyTierStyle } from './ClubPhilosophyCard';

type BroadcastPhase = 'PRE_MATCH' | 'LIVE_MATCH' | 'POST_MATCH';
type PlaybackSpeed = 1 | 2;

interface MatchdayBroadcastOverlayProps {
  matchResult: MatchSimulationResult;
  matchweek: number;
  clubs: Record<string, ClubState>;
  players?: Record<string, Player>;
  preMatchPlayers?: Record<string, Player>;
  gamerClubId?: string;
  onEnterPostMatch?: () => void;
  onComplete: () => void;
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
  if (speed === 2) {
    return isPunctuation ? 85 : 14;
  }
  return isPunctuation ? 170 : 32;
}

function getInterEntryPauseMs(
  entry: LiveCommentaryEntry,
  speed: PlaybackSpeed
): number {
  const isCrucial = CRUCIAL_EVENT_TYPES.has(entry.eventType);
  const isAmbient =
    entry.eventType === 'TACTICAL_NOTE' || entry.eventType === 'ATMOSPHERE';
  const base = isCrucial ? 2000 : isAmbient ? 950 : 1250;
  return speed === 2 ? Math.round(base / 2) : base;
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

export const MatchdayBroadcastOverlay: React.FC<
  MatchdayBroadcastOverlayProps
> = ({
  matchResult,
  matchweek,
  clubs,
  players,
  preMatchPlayers,
  gamerClubId,
  onEnterPostMatch,
  onComplete,
}) => {
  const [phase, setPhase] = useState<BroadcastPhase>('PRE_MATCH');
  const [currentEntryIndex, setCurrentEntryIndex] = useState<number>(0);
  const [typedCharCount, setTypedCharCount] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isScrolledUp, setIsScrolledUp] = useState<boolean>(false);
  const [h2hViewTab, setH2hViewTab] = useState<'SEASON' | 'ALL_TIME'>('SEASON');

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isUserScrolledUpRef = useRef<boolean>(false);
  const postMatchTriggeredRef = useRef<boolean>(false);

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

  // Reset state if matchResult ever changes
  useEffect(() => {
    setPhase('PRE_MATCH');
    setCurrentEntryIndex(0);
    setTypedCharCount(0);
    setIsPaused(false);
    setIsScrolledUp(false);
    setH2hViewTab('SEASON');
    isUserScrolledUpRef.current = false;
    postMatchTriggeredRef.current = false;
  }, [matchResult]);

  // Atomically commit Matchweek N results as soon as Phase 3 (POST_MATCH) opens
  useEffect(() => {
    if (phase === 'POST_MATCH' && !postMatchTriggeredRef.current) {
      postMatchTriggeredRef.current = true;
      onEnterPostMatch?.();
    }
  }, [phase, onEnterPostMatch]);

  const homeClub = clubs[matchResult.homeClubId];
  const awayClub = clubs[matchResult.awayClubId];
  const homeShort = homeClub?.shortName ?? 'HOM';
  const awayShort = awayClub?.shortName ?? 'AWY';
  const homeName = homeClub?.name ?? matchResult.homeClubId;
  const awayName = awayClub?.name ?? matchResult.awayClubId;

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

  // Progressive live discipline counts (no spoiling late cards before their minute!)
  const liveDiscipline = useMemo(() => {
    if (isLiveComplete || !latestEntry) {
      return {
        homeFouls: homeFoulsTotal,
        awayFouls: awayFoulsTotal,
        homeYellow: homeYellowTotal,
        awayYellow: awayYellowTotal,
        homeRed: homeRedTotal,
        awayRed: awayRedTotal,
      };
    }
    const maxMin = latestEntry.minute;
    const fullMin = Math.max(90, liveEntries[totalEntries - 1]?.minute ?? 90);
    const minProgress =
      latestEntry.eventType === 'KICKOFF'
        ? 0
        : Math.min(1, maxMin / fullMin);

    let homeYellow = 0;
    let awayYellow = 0;
    let homeRed = 0;
    let awayRed = 0;
    for (const ev of matchResult.events) {
      if (ev.minute > maxMin) continue;
      if (ev.type === 'YELLOW_CARD') {
        if (ev.teamId === matchResult.homeClubId) homeYellow += 1;
        else if (ev.teamId === matchResult.awayClubId) awayYellow += 1;
      } else if (ev.type === 'RED_CARD') {
        if (ev.teamId === matchResult.homeClubId) homeRed += 1;
        else if (ev.teamId === matchResult.awayClubId) awayRed += 1;
      }
    }

    return {
      homeFouls: Math.min(
        homeFoulsTotal,
        Math.max(
          homeYellow + homeRed,
          Math.round(homeFoulsTotal * minProgress)
        )
      ),
      awayFouls: Math.min(
        awayFoulsTotal,
        Math.max(
          awayYellow + awayRed,
          Math.round(awayFoulsTotal * minProgress)
        )
      ),
      homeYellow,
      awayYellow,
      homeRed,
      awayRed,
    };
  }, [
    isLiveComplete,
    latestEntry,
    liveEntries,
    totalEntries,
    matchResult.events,
    matchResult.homeClubId,
    matchResult.awayClubId,
    homeFoulsTotal,
    awayFoulsTotal,
    homeYellowTotal,
    awayYellowTotal,
    homeRedTotal,
    awayRedTotal,
  ]);

  // Smooth auto-scroll only if user hasn't scrolled up to read earlier commentary
  const scrollToLatestIfFollowing = useCallback(() => {
    if (isUserScrolledUpRef.current) return;
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const handleFeedScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 140;
    if (scrolledUp !== isUserScrolledUpRef.current) {
      isUserScrolledUpRef.current = scrolledUp;
      setIsScrolledUp(scrolledUp);
    }
  };

  const handleJumpToLatest = () => {
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  // Character-by-character typewriter effect + inter-entry reading pause
  useEffect(() => {
    if (phase !== 'LIVE_MATCH' || isPaused || isLiveComplete || !activeEntry) {
      return;
    }

    if (typedCharCount < activeText.length) {
      const prevChar =
        typedCharCount > 0 ? activeText[typedCharCount - 1] : '';
      const delayMs =
        typedCharCount === 0
          ? speed === 2
            ? 30
            : 60
          : getCharDelayMs(prevChar, speed);
      const timer = window.setTimeout(() => {
        setTypedCharCount((prev) => Math.min(activeText.length, prev + 1));
      }, delayMs);
      return () => window.clearTimeout(timer);
    }

    // Active entry finished typing 100% -> hold pause before advancing to next entry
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

  const handleStartLive = () => {
    setCurrentEntryIndex(0);
    setTypedCharCount(0);
    setIsPaused(false);
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
    setPhase('LIVE_MATCH');
  };

  const handleFinishCurrentEntry = () => {
    if (!activeEntry || isCurrentEntryTyped) return;
    setTypedCharCount(activeText.length);
  };

  const handleSkipToFulltime = () => {
    const lastIdx = Math.max(0, totalEntries - 1);
    const lastTextLen = liveEntries[lastIdx]?.commentary.length ?? 0;
    setCurrentEntryIndex(lastIdx);
    setTypedCharCount(lastTextLen);
    setIsPaused(false);
    isUserScrolledUpRef.current = false;
    setIsScrolledUp(false);
  };

  const steps: Array<{ id: BroadcastPhase; num: number; label: string }> = [
    { id: 'PRE_MATCH', num: 1, label: 'Pra-Pertandingan' },
    { id: 'LIVE_MATCH', num: 2, label: 'Jalannya Pertandingan' },
    { id: 'POST_MATCH', num: 3, label: 'Pasca-Pertandingan' },
  ];

  const phaseOrder: Record<BroadcastPhase, number> = {
    PRE_MATCH: 1,
    LIVE_MATCH: 2,
    POST_MATCH: 3,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Siaran & Berita Hari Pertandingan"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      {/* Top 3-Phase Stepper Bar */}
      <div className="shrink-0 border-b border-slate-800 bg-slate-950/95 px-3 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-wide text-slate-200">
            <Radio
              className={`h-4 w-4 shrink-0 ${
                phase === 'LIVE_MATCH' && !isLiveComplete
                  ? 'animate-pulse text-rose-400'
                  : 'text-emerald-400'
              }`}
            />
            <span>Siaran Hari Pertandingan · Pekan {matchweek}</span>
            {matchResult.rivalry.isRivalry && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                <Swords className="h-3 w-3" />
                {matchResult.rivalry.rivalryName}
              </span>
            )}
            {renderRivalryAtmosphereBadge()}
          </div>

          <ol className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2">
            {steps.map((step) => {
              const currentNum = phaseOrder[phase];
              const isActive = phase === step.id;
              const isDone = step.num < currentNum;
              const canClick =
                step.num < currentNum ||
                (step.id === 'POST_MATCH' && isLiveComplete) ||
                step.id === 'PRE_MATCH';
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && setPhase(step.id)}
                    className={`flex w-full items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold transition-colors sm:px-2.5 sm:text-[11px] ${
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
        onScroll={handleFeedScroll}
        className="flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-7"
      >
        <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
          {/* ============================================================= */}
          {/* FASE 1: PRA-PERTANDINGAN (EDISI MENJELANG KICK-OFF)           */}
          {/* ============================================================= */}
          {phase === 'PRE_MATCH' && (
            <div className="space-y-5">
              {/* Portal Hero Masthead */}
              <article className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
                <div className="border-b border-slate-800/80 bg-slate-950/70 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      {broadcast.phase1PreMatch.kicker}
                    </span>
                    {renderPitchWeatherBadge()}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    Edisi Pra-Laga · Pekan {matchweek} / 38
                  </span>
                </div>

                <div className="p-5 sm:p-7 space-y-6">
                  <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                    {broadcast.phase1PreMatch.headline}
                  </h1>

                  {/* Matchup Emblem Strip */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5">
                    <div className="flex flex-1 flex-col items-center gap-2 text-center min-w-0">
                      <ClubBadge
                        clubId={matchResult.homeClubId}
                        shortName={homeShort}
                        size="lg"
                      />
                      <div className="truncate max-w-full font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {homeName}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                        Tuan Rumah
                      </span>
                    </div>

                    <div className="shrink-0 text-center px-2">
                      <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 font-display text-xl font-extrabold text-amber-300 sm:text-2xl">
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
                        size="lg"
                      />
                      <div className="truncate max-w-full font-display text-sm font-bold text-slate-100 sm:text-lg">
                        {awayName}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-400">
                        Tim Tamu
                      </span>
                    </div>
                  </div>

                  {/* Pre-Match Editorial Grid */}
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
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
                        {matchResult.supporterImpact
                          .visitorIntimidationOvrPenalty > 0 && (
                          <span className="rounded border border-rose-500/35 bg-rose-950/40 px-2 py-0.5 text-rose-300">
                            Tamu -{matchResult.supporterImpact.visitorIntimidationOvrPenalty.toFixed(2)} OVR
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rivalry Story */}
                    <div
                      className={`space-y-2 rounded-xl border p-4 ${
                        matchResult.rivalry.isRivalry
                          ? 'border-rose-500/40 bg-rose-950/25'
                          : 'border-slate-800 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-300">
                          <Swords className="h-4 w-4 text-rose-400" />
                          {matchResult.rivalry.isRivalry
                            ? matchResult.rivalry.rivalryName
                            : 'Konteks Pertandingan'}
                        </span>
                        {renderRivalryAtmosphereBadge()}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200">
                        {broadcast.phase1PreMatch.rivalryStory}
                      </p>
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
                            {homeShort} ·{' '}
                            {matchResult.homePhilosophy.profile.philosophyName}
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
                            {awayShort} ·{' '}
                            {matchResult.awayPhilosophy.profile.philosophyName}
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
                  <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      Sorotan Pemain Kunci
                    </div>
                    <p className="text-xs leading-relaxed text-amber-50/90">
                      {broadcast.phase1PreMatch.keyPlayersSpotlight}
                    </p>
                  </div>
                </div>
              </article>

              {/* Head-to-Head Season & All-Time Record Card */}
              <section
                aria-label="Catatan Rekor Pertemuan"
                className={`overflow-hidden rounded-2xl border p-4 sm:p-5 space-y-4 ${h2hStyle.cardCls}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <History className={`h-4 w-4 shrink-0 ${h2hStyle.iconCls}`} />
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 sm:text-sm">
                      Catatan Rekor Pertemuan
                    </h2>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-extrabold tracking-wide sm:text-[11px] ${h2hStyle.badgeCls}`}
                  >
                    {isRevengeFixture && <Flame className="h-3 w-3 shrink-0" />}
                    <span>
                      {broadcast.phase1PreMatch.headToHeadBadge ||
                        headToHead.angleBadge}
                    </span>
                  </span>
                </div>

                {/* Comparison Tabs: Rekor Musim Ini vs All-Time H2H */}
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
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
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
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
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
                            <span className="text-slate-600" aria-hidden="true">
                              •
                            </span>
                            <span className="text-slate-100">
                              {m.homeClubName}{' '}
                              <strong className="font-mono text-white tabular-nums">
                                {m.homeGoals} - {m.awayGoals}
                              </strong>{' '}
                              {m.awayClubName}
                            </span>
                          </div>
                        ))}

                        {isRevengeFixture && revengeSeekerName && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-[10px] font-bold text-rose-200">
                            <Swords className="h-3 w-3 shrink-0" />
                            <span>Pengusung Misi: {revengeSeekerName}</span>
                          </span>
                        )}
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
                          <span className="text-emerald-300">
                            {allTimeH2hNormalized.homeGoals}
                          </span>{' '}
                          -{' '}
                          <span className="text-sky-300">
                            {allTimeH2hNormalized.awayGoals}
                          </span>{' '}
                          {awayShort}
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

                {headToHead.allTimeMilestoneNote && (
                  <div className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200">
                    🏆 {headToHead.allTimeMilestoneNote}
                  </div>
                )}

                {/* Sports News Column Narrative */}
                <p
                  className={`border-l-2 pl-3.5 text-xs leading-relaxed text-slate-200 sm:text-sm ${h2hStyle.editorialBorderCls}`}
                >
                  {broadcast.phase1PreMatch.headToHeadStory}
                </p>
              </section>

              {/* Phase 1 Primary Action */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleStartLive}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 sm:w-auto"
                >
                  <span>Peluit Kick-Off — Masuk ke Jalannya Pertandingan</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* FASE 2: JALANNYA PERTANDINGAN (LIVE TYPEWRITER COMMENTARY)    */}
          {/* ============================================================= */}
          {phase === 'LIVE_MATCH' && (
            <div className="space-y-4">
              {/* Live Scoreboard */}
              <div className="sticky top-0 z-10 space-y-3 rounded-2xl border border-slate-700/90 bg-slate-900/95 p-3.5 shadow-xl shadow-black/40 backdrop-blur-md sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="truncate font-bold uppercase tracking-wide text-slate-300">
                      {broadcast.phase2LiveMatch.broadcastTitle}
                    </span>
                    {renderRivalryAtmosphereBadge()}
                    {renderPitchWeatherBadge('text-[9px] sm:text-[10px]')}
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-extrabold ${
                      isLiveComplete
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : latestEntry.eventType === 'HALFTIME'
                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                          : isPaused
                            ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                            : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {!isLiveComplete && !isPaused && (
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                    )}
                    {isLiveComplete
                      ? 'SELESAI'
                      : isPaused
                        ? 'DIJEDA'
                        : latestEntry.periodLabel}{' '}
                    · {latestEntry.minute}&apos;
                  </span>
                </div>

                {/* Score Row */}
                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  <div className="flex flex-1 items-center justify-end gap-2 min-w-0 text-right sm:gap-2.5">
                    <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                      {homeName}
                    </span>
                    <ClubBadge
                      clubId={matchResult.homeClubId}
                      shortName={homeShort}
                      size="md"
                    />
                  </div>

                  <div
                    className={`shrink-0 rounded-xl border px-3.5 py-1.5 font-mono text-2xl font-extrabold tabular-nums transition-colors sm:px-5 sm:text-3xl ${
                      latestEntry.eventType === 'GOAL'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-white'
                    }`}
                  >
                    {latestEntry.runningHomeGoals} -{' '}
                    {latestEntry.runningAwayGoals}
                  </div>

                  <div className="flex flex-1 items-center gap-2 min-w-0 text-left sm:gap-2.5">
                    <ClubBadge
                      clubId={matchResult.awayClubId}
                      shortName={awayShort}
                      size="md"
                    />
                    <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                      {awayName}
                    </span>
                  </div>
                </div>

                {/* Live Discipline Strip (Fouls, Yellow Cards, Red Cards) */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/75 px-3 py-1.5 font-mono text-[10px] sm:text-[11px]">
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="text-slate-400">
                      <span className="font-bold text-emerald-300">{homeShort}</span>
                    </span>
                    <span className="text-slate-200" title="Pelanggaran">
                      Pel.{' '}
                      <strong className="text-white">
                        {liveDiscipline.homeFouls}
                      </strong>
                    </span>
                    <span className="text-amber-200" title="Kartu Kuning">
                      🟨 <strong>{liveDiscipline.homeYellow}</strong>
                    </span>
                    <span className="text-rose-300" title="Kartu Merah">
                      🟥 <strong>{liveDiscipline.homeRed}</strong>
                    </span>
                  </div>

                  <span className="hidden text-[9px] font-bold uppercase tracking-wider text-slate-500 sm:inline">
                    {isLiveComplete ? 'Statistik Disiplin Akhir' : 'Disiplin Langsung'}
                  </span>

                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="text-rose-300" title="Kartu Merah">
                      🟥 <strong>{liveDiscipline.awayRed}</strong>
                    </span>
                    <span className="text-amber-200" title="Kartu Kuning">
                      🟨 <strong>{liveDiscipline.awayYellow}</strong>
                    </span>
                    <span className="text-slate-200" title="Pelanggaran">
                      Pel.{' '}
                      <strong className="text-white">
                        {liveDiscipline.awayFouls}
                      </strong>
                    </span>
                    <span className="text-slate-400">
                      <span className="font-bold text-sky-300">{awayShort}</span>
                    </span>
                  </div>
                </div>

                {/* Progress bar + entry count */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                    <span>
                      Linimasa {Math.min(safeCurrentIdx + 1, totalEntries)} / {totalEntries} momen
                    </span>
                    <span>{liveProgressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-150"
                      style={{ width: `${liveProgressPct}%` }}
                    />
                  </div>
                </div>

                {/* Typewriter Playback Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isLiveComplete && (
                      <>
                        {/* Speed Toggle Group: 1x (Normal) vs 2x (Cepat) */}
                        <div
                          className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5"
                          role="group"
                          aria-label="Kecepatan ketik komentar"
                        >
                          <button
                            type="button"
                            onClick={() => setSpeed(1)}
                            className={`inline-flex min-h-[30px] items-center rounded-md px-2.5 text-[11px] font-bold transition-colors ${
                              speed === 1
                                ? 'bg-emerald-500 text-slate-950'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            1x (Normal)
                          </button>
                          <button
                            type="button"
                            onClick={() => setSpeed(2)}
                            className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2.5 text-[11px] font-bold transition-colors ${
                              speed === 2
                                ? 'bg-amber-400 text-slate-950'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            <FastForward className="h-3 w-3" />
                            <span>2x (Cepat)</span>
                          </button>
                        </div>

                        {/* Pause / Resume */}
                        <button
                          type="button"
                          onClick={() => setIsPaused((p) => !p)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-slate-100 hover:border-emerald-400/50"
                        >
                          {isPaused ? (
                            <>
                              <Play className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Lanjut</span>
                            </>
                          ) : (
                            <>
                              <Pause className="h-3.5 w-3.5 text-amber-300" />
                              <span>Jeda</span>
                            </>
                          )}
                        </button>

                        {/* Finish Current Entry Typing Immediately */}
                        {!isCurrentEntryTyped && (
                          <button
                            type="button"
                            onClick={handleFinishCurrentEntry}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                          >
                            <Zap className="h-3.5 w-3.5" />
                            <span>Selesaikan Ketikan</span>
                          </button>
                        )}
                      </>
                    )}

                    <span className="ml-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                      {safeCurrentIdx + 1} / {totalEntries} momen
                      {!isLiveComplete && (
                        <span className="ml-1.5 text-slate-500">
                          ·{' '}
                          {isPaused
                            ? 'terjeda'
                            : isCurrentEntryTyped
                              ? 'jeda baca...'
                              : 'mengetik...'}
                        </span>
                      )}
                    </span>
                  </div>

                  {!isLiveComplete && (
                    <button
                      type="button"
                      onClick={handleSkipToFulltime}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Langsung ke Peluit Panjang</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Chronological Live Text Commentary Feed */}
              <div className="space-y-2.5">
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
                          isActiveTypingCard
                            ? handleFinishCurrentEntry
                            : undefined
                        }
                        title={
                          isActiveTypingCard
                            ? 'Klik untuk langsung menampilkan penuh'
                            : undefined
                        }
                        className={`my-4 space-y-2 rounded-2xl border-2 border-amber-400/50 bg-slate-900/95 p-4 text-center shadow-lg ${
                          isActiveTypingCard ? 'cursor-pointer ring-1 ring-amber-400/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <span className="h-px flex-1 bg-amber-500/35" />
                          <span className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                            ⏸️ Turun Minum · 45&apos; · Skor{' '}
                            {entry.runningHomeGoals}-{entry.runningAwayGoals}
                          </span>
                          <span className="h-px flex-1 bg-amber-500/35" />
                        </div>
                        <div className="font-display text-sm font-extrabold text-white">
                          {entry.headline}
                        </div>
                        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-slate-300">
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
                      </div>
                    );
                  }

                  const grounded = isGroundedFlowEntry(entry);
                  const displayBadge = getCommentaryDisplayBadge(entry);

                  return (
                    <div
                      key={`live-${entry.minute}-${entry.eventType}-${idx}`}
                      onClick={
                        isActiveTypingCard
                          ? handleFinishCurrentEntry
                          : undefined
                      }
                      title={
                        isActiveTypingCard
                          ? 'Klik untuk langsung menyelesaikan ketikan momen ini'
                          : undefined
                      }
                      className={`flex items-start gap-3 rounded-xl border transition-all ${
                        grounded ? 'px-3 py-2.5' : 'p-3.5'
                      } ${vis.cardCls} ${
                        isActiveTypingCard
                          ? 'cursor-pointer ring-1 ring-emerald-400/35'
                          : ''
                      }`}
                    >
                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <span
                          className={`w-10 rounded-lg py-0.5 text-center font-mono text-xs tabular-nums ${
                            grounded ? 'font-bold' : 'font-extrabold'
                          } ${vis.minCls}`}
                        >
                          {entry.minute}&apos;
                        </span>
                        <span
                          className={`${
                            grounded ? 'text-sm opacity-80' : 'text-base'
                          } leading-none`}
                          aria-hidden="true"
                        >
                          {vis.icon}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] tracking-wide ${
                                grounded ? 'font-semibold' : 'font-extrabold'
                              } ${vis.badgeCls}`}
                            >
                              {displayBadge}
                            </span>
                            <span
                              className={`${
                                grounded
                                  ? 'text-xs font-semibold sm:text-[13px]'
                                  : 'text-xs font-extrabold sm:text-sm'
                              } ${vis.headlineCls}`}
                            >
                              {entry.headline}
                            </span>
                          </div>
                          {entry.eventType === 'GOAL' && (
                            <span className="shrink-0 rounded-lg border border-amber-300/50 bg-slate-950 px-2 py-0.5 font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                              {homeShort} {entry.runningHomeGoals}-
                              {entry.runningAwayGoals} {awayShort}
                            </span>
                          )}
                        </div>
                        <p
                          className={`min-h-[1.25rem] text-xs leading-relaxed sm:text-[13px] ${
                            grounded ? 'text-slate-300/90' : 'text-slate-200'
                          }`}
                        >
                          {displayedCommentary}
                          {isActiveTypingCard && (
                            <span
                              className="ml-0.5 inline-block animate-pulse font-mono font-bold text-emerald-300"
                              aria-hidden="true"
                            >
                              ▍
                            </span>
                          )}
                        </p>
                        {isActiveTypingCard && (
                          <div className="pt-0.5 text-[10px] text-slate-400">
                            Ketuk kartu untuk selesaikan ketikan
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>

              {/* Non-intrusive Follow Latest pill when user scrolled up */}
              {isScrolledUp && !isLiveComplete && (
                <div className="sticky bottom-3 flex justify-center pointer-events-none">
                  <button
                    type="button"
                    onClick={handleJumpToLatest}
                    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-slate-900/95 px-4 py-1.5 text-xs font-bold text-emerald-200 shadow-lg shadow-black/50 hover:bg-slate-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                    <span>Ikuti komentar terbaru</span>
                  </button>
                </div>
              )}

              {/* Phase 2 Completion Action */}
              {isLiveComplete && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setPhase('POST_MATCH')}
                    className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-950/50 transition-colors hover:bg-amber-300 sm:w-auto"
                  >
                    <span>
                      Peluit Panjang — Baca Berita Pasca-Pertandingan
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* FASE 3: PASCA-PERTANDINGAN (HALAMAN DEPAN KORAN OLAHRAGA)     */}
          {/* ============================================================= */}
          {phase === 'POST_MATCH' && (
            <div className="space-y-5">
              {/* Front-page Sports Newspaper Article */}
              <article className="overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900 shadow-2xl">
                {/* Masthead */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-400/70 bg-slate-950 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                      <Newspaper className="h-4 w-4" />
                      {broadcast.phase3PostMatch.newspaperKicker}
                    </span>
                    {renderRivalryAtmosphereBadge()}
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Edisi Pekan {matchweek} ·{' '}
                    {matchResult.supporterImpact.homeProfile.stadiumName}
                  </span>
                </div>

                <div className="p-5 sm:p-8 space-y-6">
                  {/* Headline & Deck */}
                  <header className="space-y-3 border-b border-slate-800 pb-5">
                    {broadcast.phase3PostMatch.uniqueAngleBadge && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 bg-gradient-to-r from-amber-500/25 via-rose-500/20 to-amber-500/20 px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                          <Zap className="h-3 w-3 text-amber-300" />
                          <span>{broadcast.phase3PostMatch.uniqueAngleBadge}</span>
                        </span>
                      </div>
                    )}
                    <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                      {broadcast.phase3PostMatch.mediaHeadlines?.[0] ||
                        broadcast.phase3PostMatch.newspaperHeadline}
                    </h1>
                    <p className="text-sm font-medium leading-relaxed text-slate-300">
                      {broadcast.phase3PostMatch.subHeadline}
                    </p>
                    {broadcast.phase3PostMatch.mediaHeadlines &&
                      broadcast.phase3PostMatch.mediaHeadlines.length > 1 && (
                        <div className="grid grid-cols-1 gap-2 pt-1.5 sm:grid-cols-2">
                          {broadcast.phase3PostMatch.mediaHeadlines
                            .slice(1, 3)
                            .map((colHeadline, idx) => (
                              <div
                                key={`media-col-${idx}`}
                                className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5 text-xs text-slate-200"
                              >
                                <Newspaper className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                                <div className="min-w-0">
                                  <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300/90">
                                    Kolom Media #{idx + 1}
                                  </div>
                                  <div className="mt-0.5 font-semibold leading-snug text-slate-100">
                                    &ldquo;{colHeadline}&rdquo;
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                  </header>

                  {/* Final Scoreboard Strip + Discipline Comparison */}
                  <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/85 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-1 items-center justify-end gap-2.5 min-w-0 text-right">
                        <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                          {homeName}
                        </span>
                        <ClubBadge
                          clubId={matchResult.homeClubId}
                          shortName={homeShort}
                          size="md"
                        />
                      </div>
                      <div className="shrink-0 rounded-xl border border-amber-400/40 bg-slate-900 px-5 py-2 text-center">
                        <div className="font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                          {matchResult.homeGoals} - {matchResult.awayGoals}
                        </div>
                        <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                          Skor Akhir
                        </div>
                      </div>
                      <div className="flex flex-1 items-center gap-2.5 min-w-0 text-left">
                        <ClubBadge
                          clubId={matchResult.awayClubId}
                          shortName={awayShort}
                          size="md"
                        />
                        <span className="truncate font-display text-sm font-bold text-slate-100 sm:text-lg">
                          {awayName}
                        </span>
                      </div>
                    </div>

                    {isRevengeCompleted && (
                      <div className="flex justify-center pt-0.5">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/65 bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold tracking-wide text-emerald-200 shadow-sm shadow-emerald-950/40"
                          title={
                            revengeSeekerName
                              ? `${revengeSeekerName} sukses menuntaskan misi balas dendam`
                              : undefined
                          }
                        >
                          <span>
                            ✓ Misi Balas Dendam Tuntas
                            {revengeSeekerName ? ` · ${revengeSeekerName}` : ''}
                          </span>
                        </span>
                      </div>
                    )}

                    {/* Fouls & Cards Comparison Highlight */}
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-center font-mono text-[11px]">
                      <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Pelanggaran
                        </div>
                        <div className="mt-0.5 font-extrabold tabular-nums">
                          <span className="text-emerald-300">{homeFoulsTotal}</span>
                          <span className="mx-1.5 text-slate-600">-</span>
                          <span className="text-sky-300">{awayFoulsTotal}</span>
                        </div>
                      </div>
                      <div className="rounded-lg border border-amber-500/25 bg-amber-950/15 px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300/90">
                          🟨 Kartu Kuning
                        </div>
                        <div className="mt-0.5 font-extrabold tabular-nums">
                          <span className="text-amber-200">{homeYellowTotal}</span>
                          <span className="mx-1.5 text-slate-600">-</span>
                          <span className="text-amber-200">{awayYellowTotal}</span>
                        </div>
                      </div>
                      <div className="rounded-lg border border-rose-500/25 bg-rose-950/15 px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-rose-300/90">
                          🟥 Kartu Merah
                        </div>
                        <div className="mt-0.5 font-extrabold tabular-nums">
                          <span className="text-rose-200">{homeRedTotal}</span>
                          <span className="mx-1.5 text-slate-600">-</span>
                          <span className="text-rose-200">{awayRedTotal}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Lead + Body Paragraphs */}
                  <div className="space-y-4 text-sm leading-relaxed text-slate-200">
                    <p className="font-semibold text-slate-50">
                      {broadcast.phase3PostMatch.leadParagraph}
                    </p>
                    {broadcast.phase3PostMatch.bodyParagraphs.map(
                      (para, idx) => (
                        <p key={`news-body-${idx}`} className="text-slate-300">
                          {para}
                        </p>
                      )
                    )}
                  </div>

                  {/* Supporter Reaction Quote */}
                  <blockquote className="space-y-1.5 rounded-xl border border-orange-500/35 bg-orange-950/20 p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-orange-300">
                      <Quote className="h-3.5 w-3.5" />
                      Reaksi Tribun Suporter
                    </div>
                    <p className="text-sm italic leading-relaxed text-orange-50/95">
                      &ldquo;{broadcast.phase3PostMatch.supporterReaction}&rdquo;
                    </p>
                  </blockquote>

                  {/* Tactical Verdict */}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-300">
                      Vonis Taktis Redaksi
                    </div>
                    <p className="text-xs leading-relaxed text-emerald-100/95">
                      {broadcast.phase3PostMatch.tacticalVerdict}
                    </p>
                  </div>

                  {/* MOTM & Match Stats Summary Grid */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-slate-950 p-4">
                      <div className="space-y-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-300">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          Man of the Match
                        </span>
                        <div className="flex items-end justify-between gap-2">
                          <div className="font-display text-lg font-extrabold text-white">
                            {matchResult.motmPlayerName}
                          </div>
                          <span className="rounded-lg border border-amber-400/50 bg-amber-400 px-2.5 py-0.5 font-mono text-sm font-extrabold text-slate-950 tabular-nums">
                            {matchResult.motmRating.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-amber-50/90">
                          {broadcast.phase3PostMatch.motmSummary}
                        </p>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Pergantian pemain: {matchResult.substitutions.length} ·
                        Pelanggaran: {homeFoulsTotal + awayFoulsTotal} · Kartu:{' '}
                        {homeYellowTotal +
                          awayYellowTotal +
                          homeRedTotal +
                          awayRedTotal}
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                        <span>{homeShort}</span>
                        <span>Statistik Ringkas</span>
                        <span>{awayShort}</span>
                      </div>
                      {statRows.map((row) => (
                        <div key={`p3-stat-${row.label}`} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="w-16 font-mono font-bold text-emerald-300 tabular-nums">
                              {row.hText}
                            </span>
                            <span className="text-center text-slate-400">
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
                  </div>

                  {/* Defensive Heroes & Blunder Spotlight */}
                  {defensiveSpotlight.length > 0 && (
                    <div className="space-y-2.5 rounded-xl border border-teal-500/30 bg-slate-950/75 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-300">
                          <Shield className="h-3.5 w-3.5 text-teal-400" />
                          Catatan Bertahan, Sweeper &amp; Momen Kritis Pemain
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
                              key={`def-spot-${item.line.playerId}`}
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

                  {/* Dampak Disiplin & Medis ke Pekan Berikutnya */}
                  <div className="space-y-3 rounded-xl border border-amber-500/35 bg-slate-950/85 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                        Dampak Disiplin &amp; Medis ke Pekan Berikutnya
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Skorsing · Cedera · Progres OVR
                      </span>
                    </div>

                    {nextWeekConsequences.length === 0 ? (
                      <p className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
                        Tidak ada skorsing baru, cedera baru, atau perubahan OVR ekstrem dari pertandingan ini. Skuad siap menatap pekan berikutnya.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {nextWeekConsequences.map((item) => (
                          <div
                            key={`next-impact-${item.playerId}`}
                            className={`flex flex-col justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                              item.suspendedMatches > 0 || item.injuredMatches > 0
                                ? 'border-rose-500/40 bg-rose-950/25'
                                : item.ovrLevelChange > 0 || item.ovrProgressDelta > 0
                                  ? 'border-emerald-500/35 bg-emerald-950/20'
                                  : 'border-amber-500/35 bg-amber-950/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 truncate font-bold text-slate-100">
                                {item.playerName}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                {item.isGamerClub && (
                                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                                    SKUAD ANDA
                                  </span>
                                )}
                                {item.teamShort && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-300">
                                    {item.teamShort}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col gap-1.5 text-[11px] font-semibold">
                              {item.suspendedMatches > 0 && (
                                <div
                                  title={item.suspensionReason ?? undefined}
                                  className="flex items-start gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/20 px-2.5 py-1.5 text-rose-100 leading-snug"
                                >
                                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                                  <span>
                                    🟥 <strong>{item.playerName}</strong> — Skorsing{' '}
                                    {item.suspendedMatches} Laga
                                    {item.suspensionReason
                                      ? ` (${item.suspensionReason})`
                                      : ''}
                                  </span>
                                </div>
                              )}

                              {item.injuredMatches > 0 && (
                                <div
                                  title={`${item.injuryReason ?? 'Cedera'} (${item.injuryCauseLabel ?? 'Medis'})`}
                                  className="flex items-start gap-1.5 rounded-md border border-orange-500/50 bg-orange-500/20 px-2.5 py-1.5 text-orange-100 leading-snug"
                                >
                                  <HeartPulse className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-300" />
                                  <span>
                                    🏥 <strong>{item.playerName}</strong> —{' '}
                                    {item.injuryReason ?? 'Cedera Laga'} (Absen{' '}
                                    {item.injuredMatches} Laga
                                    {item.injuryCauseLabel
                                      ? ` • ${item.injuryCauseLabel}`
                                      : ''}
                                    )
                                  </span>
                                </div>
                              )}

                              {item.ovrLevelChange !== 0 &&
                                item.preOvr !== null &&
                                item.postOvr !== null && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono ${
                                      item.ovrLevelChange > 0
                                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                        : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                    }`}
                                  >
                                    {item.ovrLevelChange > 0 ? (
                                      <TrendingUp className="h-3 w-3 shrink-0" />
                                    ) : (
                                      <TrendingDown className="h-3 w-3 shrink-0" />
                                    )}
                                    <span>
                                      OVR {item.preOvr} → {item.postOvr} (
                                      {item.ovrLevelChange > 0
                                        ? `+${item.ovrLevelChange}`
                                        : item.ovrLevelChange}
                                      )
                                    </span>
                                  </span>
                                )}

                              {item.ovrLevelChange === 0 &&
                                Math.abs(item.ovrProgressDelta) >= 0.14 && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono ${
                                      item.ovrProgressDelta > 0
                                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                                        : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                    }`}
                                  >
                                    {item.ovrProgressDelta > 0 ? (
                                      <TrendingUp className="h-3 w-3 shrink-0" />
                                    ) : (
                                      <TrendingDown className="h-3 w-3 shrink-0" />
                                    )}
                                    <span>
                                      Progres OVR{' '}
                                      {item.ovrProgressDelta > 0
                                        ? `+${item.ovrProgressDelta.toFixed(2)}`
                                        : item.ovrProgressDelta.toFixed(2)}
                                    </span>
                                  </span>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>

              {/* Final Commit Button */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onComplete}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Selesai &amp; Lanjut ke Pekan Berikutnya</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
