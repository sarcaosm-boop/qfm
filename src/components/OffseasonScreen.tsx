// src/components/OffseasonScreen.tsx

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  LayoutGrid,
  Play,
  Search,
  SkipForward,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import {
  Coach,
  Formation,
  Player,
  PositionCode,
  Strategy,
} from '../engine/quantumEngine';
import {
  ClubState,
  OffseasonPreparationState,
  TRANSFER_CP_COSTS,
  evaluatePlayerBarterApproval,
  getPlayerBarterCPCost,
} from '../engine/seasonEngine';
import { EnrichedSeasonAwards, OffseasonStage } from '../types/game';
import { getClubSquadPlayers } from '../utils/clubVisuals';
import { ClubBadge } from './ClubBadge';
import { PrimaryCtaButton } from './PrimaryCtaButton';

interface OffseasonScreenProps {
  cp: number;
  gamerClub: ClubState;
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  coaches: Record<string, Coach>;
  formations: Record<string, Formation>;
  strategies: Record<string, Strategy>;
  unlockedFormationIds: string[];
  unlockedStrategyIds: string[];
  offseasonState: OffseasonPreparationState;
  awardsDisplay?: EnrichedSeasonAwards | null;
  offseasonStage: OffseasonStage;
  rookieCandidates: Player[];
  onProceedToRegenDraft: () => void;
  onSelectReplacementCoach?: (coachId: string) => void;
  onPickRookie: (rookieId: string, replaceGamerPlayerId?: string) => void;
  onSkipRookieDraft: () => void;
  onProceedToMarket: () => void;
  onBarterPlayer: (gamerOutId: string, targetInId: string) => void;
  onBarterCoach: (targetCoachId: string) => void;
  onGachaFormation: () => void;
  onGachaStrategy: () => void;
  onStartNextSeason: () => void;
}

const ALL_POSITIONS: PositionCode[] = [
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

const CP_RANK_TIERS = [
  { label: 'Juara (#1)', min: 1, max: 1, cp: 75 },
  { label: 'Peringkat 2–4', min: 2, max: 4, cp: 85 },
  { label: 'Peringkat 5–10', min: 5, max: 10, cp: 100 },
  { label: 'Peringkat 11–16', min: 11, max: 16, cp: 115 },
  { label: 'Peringkat 17–20', min: 17, max: 20, cp: 130 },
];

export const OffseasonScreen: React.FC<OffseasonScreenProps> = ({
  cp,
  gamerClub,
  clubs,
  players,
  coaches,
  formations,
  strategies,
  unlockedFormationIds,
  unlockedStrategyIds,
  offseasonState,
  awardsDisplay,
  offseasonStage,
  rookieCandidates,
  onProceedToRegenDraft,
  onSelectReplacementCoach,
  onPickRookie,
  onSkipRookieDraft,
  onProceedToMarket,
  onBarterPlayer,
  onBarterCoach,
  onGachaFormation,
  onGachaStrategy,
  onStartNextSeason,
}) => {
  const [progressionFilter, setProgressionFilter] = useState<'GAMER' | 'ALL'>('GAMER');
  const [joinedOptionalDraft, setJoinedOptionalDraft] = useState(false);
  const [replaceOutId, setReplaceOutId] = useState<string>('');
  const [marketTab, setMarketTab] = useState<
    'PLAYERS' | 'COACHES' | 'FORMATIONS' | 'STRATEGIES'
  >('PLAYERS');
  const [playerSearch, setPlayerSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | PositionCode>('ALL');
  const [minOvrFilter, setMinOvrFilter] = useState<number>(60);
  const [selectedTargetInId, setSelectedTargetInId] = useState<string>('');
  const [selectedGamerOutId, setSelectedGamerOutId] = useState<string>('');

  const gamerSquad = useMemo(
    () =>
      getClubSquadPlayers(gamerClub, players).sort((a, b) => b.baseOvr - a.baseOvr),
    [gamerClub, players]
  );

  const visibleProgressions = useMemo(() => {
    const base =
      progressionFilter === 'GAMER'
        ? offseasonState.ageProgressions.filter((a) => a.clubId === gamerClub.id)
        : offseasonState.ageProgressions;
    return [...base].sort((a, b) => b.newOvr - a.newOvr);
  }, [offseasonState.ageProgressions, gamerClub.id, progressionFilter]);

  const gamerRetirements = useMemo(
    () => offseasonState.retiredPlayers.filter((r) => r.clubId === gamerClub.id),
    [offseasonState.retiredPlayers, gamerClub.id]
  );

  const aiTransferTargets = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return Object.values(players)
      .filter((p) => {
        if (
          p.originClubId === 'academy' ||
          p.currentClubId === gamerClub.id ||
          !clubs[p.currentClubId]
        ) {
          return false;
        }
        if (posFilter !== 'ALL' && p.primaryPos !== posFilter) return false;
        if (p.baseOvr < minOvrFilter) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !clubs[p.currentClubId].name.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.baseOvr - a.baseOvr)
      .slice(0, 60);
  }, [players, clubs, gamerClub.id, playerSearch, posFilter, minOvrFilter]);

  const aiCoaches = useMemo(() => {
    return Object.values(clubs)
      .filter((c) => c.id !== gamerClub.id)
      .map((c) => ({ club: c, coach: coaches[c.coachId] }))
      .filter((item): item is { club: ClubState; coach: Coach } => Boolean(item.coach))
      .sort((a, b) => b.coach.rating - a.coach.rating);
  }, [clubs, coaches, gamerClub.id]);

  const lockedFormations = Object.values(formations).filter(
    (f) => !unlockedFormationIds.includes(f.id)
  );
  const lockedStrategies = Object.values(strategies).filter(
    (s) => !unlockedStrategyIds.includes(s.id)
  );

  const selectedTargetPlayer = selectedTargetInId
    ? players[selectedTargetInId]
    : null;
  const targetBarterCost = selectedTargetPlayer
    ? getPlayerBarterCPCost(selectedTargetPlayer.baseOvr)
    : 0;

  const steps: Array<{ id: OffseasonStage; num: number; label: string }> = [
    { id: 'AWARDS_REPORT', num: 1, label: 'Penghargaan & Pensiun' },
    { id: 'REGEN_DRAFT', num: 2, label: 'Rekrut Talenta Muda' },
    { id: 'TRANSFER_MARKET', num: 3, label: 'Bursa Transfer CP' },
  ];

  const currentIdx = steps.findIndex((st) => st.id === offseasonStage);

  const resolvedAwards = useMemo<EnrichedSeasonAwards>(() => {
    if (awardsDisplay) return awardsDisplay;
    const rawAwards = offseasonState.awards as unknown as Record<string, any>;
    const fallbackBoot = offseasonState.awards.goldenBoot;
    const fallbackGlove = offseasonState.awards.goldenGlove;
    const fallbackBallon = offseasonState.awards.ballonDor;
    const fallbackPlaymaker = rawAwards.playmaker ?? {
      playerId: fallbackBallon.playerId,
      playerName: fallbackBallon.playerName,
      clubId: fallbackBallon.clubId,
      clubName: fallbackBallon.clubName,
      primaryPos: fallbackBallon.primaryPos,
      metricLabel: 'Assist',
      metricValue: 0,
      ovrBonus: 1,
      secondaryStatText: 'Assist & Duel Kunci terbaik musim ini',
    };

    return {
      goldenBoot: {
        ...fallbackBoot,
        secondaryStatText: `${fallbackBoot.metricValue} ${fallbackBoot.metricLabel}`,
      },
      playmaker: {
        ...fallbackPlaymaker,
        secondaryStatText:
          fallbackPlaymaker.secondaryStatText ??
          `${fallbackPlaymaker.metricValue} ${fallbackPlaymaker.metricLabel}`,
      },
      goldenGlove: {
        ...fallbackGlove,
        secondaryStatText: `${fallbackGlove.metricValue} ${fallbackGlove.metricLabel}`,
      },
      ballonDor: {
        ...fallbackBallon,
        secondaryStatText: `${fallbackBallon.metricValue} Poin Terbaik`,
      },
      ballonDorTop5: offseasonState.awards.ballonDorTop5.map((cand) => ({
        playerId: cand.playerId,
        playerName: cand.playerName,
        clubName: cand.clubName,
        primaryPos: players[cand.playerId]?.primaryPos ?? 'CM',
        indexScore: cand.indexScore,
        statLine: `${cand.indexScore.toFixed(1)} pts`,
      })),
    };
  }, [awardsDisplay, offseasonState.awards, players]);

  const awardCards = [
    {
      title: 'Golden Boot',
      award: resolvedAwards.goldenBoot,
      color: 'text-amber-300',
    },
    {
      title: 'Playmaker Terbaik',
      award: resolvedAwards.playmaker,
      color: 'text-sky-300',
    },
    {
      title: 'Golden Glove',
      award: resolvedAwards.goldenGlove,
      color: 'text-emerald-300',
    },
    {
      title: "Ballon d'Or",
      award: resolvedAwards.ballonDor,
      color: 'text-violet-300',
    },
  ];

  return (
    <section className="mx-auto max-w-[1140px] space-y-6 px-4 py-6 pb-28 sm:px-6 sm:pb-10">
      {/* Clean 3-Step Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-400">
              Akhir Musim {offseasonState.newSeasonNumber - 1}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-50">
              {steps[currentIdx]?.num}. {steps[currentIdx]?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
            <Coins className="h-4 w-4 text-amber-400" />
            <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
              {cp} CP
            </span>
          </div>
        </div>

        {/* 3-Step Horizontal Bar */}
        <div className="flex items-center justify-between gap-2">
          {steps.map((s, idx) => {
            const isActive = s.id === offseasonStage;
            const isDone = idx < currentIdx;
            return (
              <React.Fragment key={s.id}>
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                      isActive
                        ? 'bg-emerald-400 text-slate-950'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <span
                    className={`hidden text-xs font-semibold sm:inline ${
                      isActive
                        ? 'text-emerald-300'
                        : isDone
                          ? 'text-slate-300'
                          : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 rounded-full ${
                      isDone ? 'bg-emerald-600/70' : 'bg-slate-800'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* LANGKAH 1: PENGHARGAAN, PENSIUN & BONUS CP                            */}
      {/* ===================================================================== */}
      {offseasonStage === 'AWARDS_REPORT' && (
        <div className="space-y-5">
          {/* 4 Award Winner Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {awardCards.map(({ title, award, color }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-bold ${color}`}>{title}</span>
                  <span className="font-mono font-semibold text-emerald-300">
                    +{award.ovrBonus} OVR
                  </span>
                </div>
                <div className="font-display text-base font-bold text-slate-50 truncate">
                  {award.playerName}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {award.clubName} · {award.primaryPos}
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-200">
                  {award.secondaryStatText}
                </div>
              </div>
            ))}
          </div>

          {/* Penghargaan Posisi, U-23 & Manajer Terbaik */}
          {offseasonState.awards.defenderOfSeason && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: 'Defender of the Season',
                  name: offseasonState.awards.defenderOfSeason.playerName,
                  sub: `${offseasonState.awards.defenderOfSeason.clubName} · ${offseasonState.awards.defenderOfSeason.primaryPos}`,
                  stat: offseasonState.awards.defenderOfSeason.secondaryStatText,
                  cls: 'text-emerald-300',
                },
                {
                  title: 'Midfielder of the Season',
                  name: offseasonState.awards.midfielderOfSeason.playerName,
                  sub: `${offseasonState.awards.midfielderOfSeason.clubName} · ${offseasonState.awards.midfielderOfSeason.primaryPos}`,
                  stat: offseasonState.awards.midfielderOfSeason.secondaryStatText,
                  cls: 'text-sky-300',
                },
                {
                  title: 'Young Player (U-23)',
                  name: offseasonState.awards.youngPlayerOfSeason.playerName,
                  sub: `${offseasonState.awards.youngPlayerOfSeason.clubName} · ${offseasonState.awards.youngPlayerOfSeason.primaryPos}`,
                  stat: offseasonState.awards.youngPlayerOfSeason.secondaryStatText,
                  cls: 'text-amber-300',
                },
                {
                  title: 'Manager of the Season',
                  name: offseasonState.awards.managerOfSeason.coachName,
                  sub: `${offseasonState.awards.managerOfSeason.clubName} · Rating ${offseasonState.awards.managerOfSeason.rating}`,
                  stat: offseasonState.awards.managerOfSeason.detail,
                  cls: 'text-violet-300',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-1.5"
                >
                  <div className={`text-[11px] font-bold ${item.cls}`}>
                    {item.title}
                  </div>
                  <div className="truncate font-display text-sm font-bold text-slate-50">
                    {item.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {item.sub}
                  </div>
                  <div className="rounded-lg bg-slate-950/70 px-2 py-1 text-[11px] text-slate-200">
                    {item.stat}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Penghargaan Klub & Team of the Season (Best XI) */}
          {offseasonState.awards.clubAwards && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-sm font-bold text-slate-100">
                    Penghargaan Klub Musim Ini
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  {[
                    {
                      label: '🏆 Juara Liga',
                      item: offseasonState.awards.clubAwards.champion,
                      highlight: true,
                    },
                    {
                      label: '🥈 Runner-Up',
                      item: offseasonState.awards.clubAwards.runnerUp,
                    },
                    {
                      label: '⚔️ Serangan Terbaik',
                      item: offseasonState.awards.clubAwards.bestAttack,
                    },
                    {
                      label: '🛡️ Pertahanan Terbaik',
                      item: offseasonState.awards.clubAwards.bestDefense,
                    },
                    {
                      label: '🤝 Fair Play Award',
                      item: offseasonState.awards.clubAwards.fairPlay,
                    },
                    {
                      label: '🚀 Kejutan Musim Ini',
                      item: offseasonState.awards.clubAwards.overachiever,
                    },
                  ].map((ca) => (
                    <div
                      key={ca.label}
                      className={`rounded-xl border p-3 ${
                        ca.highlight
                          ? 'border-amber-500/45 bg-amber-950/25'
                          : 'border-slate-800/80 bg-slate-950/60'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-amber-300">
                        {ca.label}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <ClubBadge
                          clubId={ca.item.clubId}
                          shortName={ca.item.shortName}
                          size="sm"
                        />
                        <span className="truncate font-bold text-slate-100">
                          {ca.item.clubName}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {ca.item.metricText}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs">
                  <span className="font-bold text-emerald-300">Zona Top 4: </span>
                  <span className="text-slate-300">
                    {offseasonState.awards.clubAwards.topFour
                      .map((c, idx) => `#${idx + 1} ${c.clubName}`)
                      .join(' · ')}
                  </span>
                </div>
              </div>

              {/* Team of the Season (Best XI) */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <h2 className="font-display text-sm font-bold text-slate-100">
                      Team of the Season (Best XI)
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    1 GK · 4 DEF · 3 MID · 3 FWD
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs">
                  {offseasonState.awards.teamOfTheSeason.map((slot) => (
                    <div
                      key={`tots-${slot.playerId}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/65 px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-8 shrink-0 rounded bg-slate-800 py-0.5 text-center font-mono text-[10px] font-bold text-emerald-300">
                          {slot.primaryPos}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-100">
                            {slot.playerName}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {slot.shortName} · {slot.statSummary}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                        {slot.avgRating.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Ballon d'Or Top 5 & CP Bonus */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-violet-400" />
                <h2 className="font-display text-sm font-bold text-slate-100">
                  5 Besar Ballon d&apos;Or
                </h2>
              </div>
              <div className="divide-y divide-slate-800/70">
                {resolvedAwards.ballonDorTop5.map((cand, idx) => (
                  <div
                    key={cand.playerId}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-5 shrink-0 font-mono font-bold text-slate-400">
                        #{idx + 1}
                      </span>
                      <span className="w-9 shrink-0 rounded-md border border-slate-700 bg-slate-950 py-0.5 text-center font-mono text-[10px] font-bold text-slate-300">
                        {cand.primaryPos}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-100">
                          {cand.playerName}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {cand.clubName} · {cand.statLine}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-bold text-violet-300 tabular-nums">
                      {cand.indexScore.toFixed(1)} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-sm font-bold text-slate-100">
                    Bonus CP Klasemen
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  Peringkat #{offseasonState.gamerFinalRank} (+
                  {offseasonState.gamerAllocatedCP} CP)
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                {CP_RANK_TIERS.map((tier) => {
                  const isGamerTier =
                    offseasonState.gamerFinalRank >= tier.min &&
                    offseasonState.gamerFinalRank <= tier.max;
                  return (
                    <div
                      key={tier.label}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                        isGamerTier
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-100'
                          : 'border-slate-800/80 bg-slate-950/60 text-slate-400'
                      }`}
                    >
                      <span className="font-medium">
                        {tier.label} {isGamerTier ? '(Klub Anda)' : ''}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isGamerTier ? 'text-amber-300' : 'text-slate-200'
                        }`}
                      >
                        +{tier.cp} CP
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Age Progressions & Retirements */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Perkembangan Usia ({visibleProgressions.length})
                </h3>
                <div className="flex rounded-lg bg-slate-950 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setProgressionFilter('GAMER')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      progressionFilter === 'GAMER'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Klub Anda
                  </button>
                  <button
                    type="button"
                    onClick={() => setProgressionFilter('ALL')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      progressionFilter === 'ALL'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Semua
                  </button>
                </div>
              </div>
              <div className="max-h-64 divide-y divide-slate-800/70 overflow-y-auto text-xs">
                {visibleProgressions.map((prog) => (
                  <div
                    key={prog.playerId}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-medium ${
                          prog.clubId === gamerClub.id
                            ? 'text-emerald-300'
                            : 'text-slate-100'
                        }`}
                      >
                        {prog.playerName}
                      </span>
                      <span className="ml-2 text-slate-400">
                        {clubs[prog.clubId]?.shortName} · {prog.newAge} thn
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                      <span className="text-slate-400">{prog.oldOvr}</span>
                      <span>→</span>
                      <span className="font-bold text-slate-100">{prog.newOvr}</span>
                      <span
                        className={`w-8 text-right font-bold ${
                          prog.deltaOvr > 0
                            ? 'text-emerald-300'
                            : prog.deltaOvr < 0
                              ? 'text-rose-300'
                              : 'text-slate-400'
                        }`}
                      >
                        {prog.deltaOvr > 0 ? `+${prog.deltaOvr}` : prog.deltaOvr}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
              <h3 className="mb-3 font-display text-sm font-bold text-slate-100">
                Pemain Pensiun ({offseasonState.retiredPlayers.length} Liga ·{' '}
                {gamerRetirements.length} Klub Anda)
              </h3>
              {offseasonState.retiredPlayers.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Tidak ada pemain yang pensiun musim ini.
                </p>
              ) : (
                <div className="max-h-64 divide-y divide-slate-800/70 overflow-y-auto text-xs">
                  {offseasonState.retiredPlayers.map((ret) => (
                    <div
                      key={ret.player.id}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <div className="min-w-0">
                        <span
                          className={`font-medium ${
                            ret.clubId === gamerClub.id
                              ? 'text-amber-300'
                              : 'text-slate-100'
                          }`}
                        >
                          {ret.player.name}
                        </span>
                        <span className="ml-2 text-slate-400">
                          {ret.clubName}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-slate-400 tabular-nums">
                        {ret.player.primaryPos} · OVR {ret.player.baseOvr}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Coach Retirements & Replacement Picker */}
          {offseasonState.retiredCoaches &&
            offseasonState.retiredCoaches.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Pelatih Pensiun &amp; Pelatih Muda Baru (
                    {offseasonState.retiredCoaches.length} Klub)
                  </h3>
                  {offseasonState.gamerCoachRetired && (
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                      Pelatih Klub Anda Pensiun
                    </span>
                  )}
                </div>

                {offseasonState.gamerCoachRetired &&
                  offseasonState.gamerCoachCandidates.length > 0 && (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 space-y-2.5">
                      <div className="text-xs font-semibold text-emerald-300">
                        Pelatih Anda Pensiun — Pilih Pelatih Baru (Gratis)
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {offseasonState.gamerCoachCandidates.map((cand) => {
                          const isSelected = gamerClub.coachId === cand.id;
                          const stratName =
                            strategies[cand.preferredTactic]?.name ??
                            cand.preferredTactic;
                          return (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => onSelectReplacementCoach?.(cand.id)}
                              className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                                isSelected
                                  ? 'border-emerald-400 bg-emerald-500/15'
                                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-bold text-slate-100">
                                  {cand.name}
                                </span>
                                <span className="font-mono font-bold text-amber-300">
                                  {cand.rating}
                                </span>
                              </div>
                              <div className="mt-1 text-[11px] text-slate-400">
                                {cand.nationality} · {cand.age} thn · {stratName}
                              </div>
                              {isSelected && (
                                <div className="mt-1.5 text-[11px] font-semibold text-emerald-300">
                                  ✓ Dipilih
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div className="max-h-48 divide-y divide-slate-800/70 overflow-y-auto text-xs">
                  {offseasonState.retiredCoaches.map((rc) => (
                    <div
                      key={rc.oldCoach.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2"
                    >
                      <div className="min-w-0">
                        <span
                          className={`font-semibold ${
                            rc.isGamerClub ? 'text-amber-300' : 'text-slate-200'
                          }`}
                        >
                          {rc.clubName}
                        </span>
                        <span className="ml-2 text-slate-400">
                          {rc.oldCoach.name} ({rc.oldCoach.age} thn) Pensiun
                        </span>
                      </div>
                      <span className="text-emerald-300 font-medium">
                        → {rc.newCoach.name} (Rating {rc.newCoach.rating})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          <div className="hidden justify-end sm:flex">
            <PrimaryCtaButton
              label="Lanjut: Rekrut Talenta Muda"
              showArrow
              onClick={onProceedToRegenDraft}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LANGKAH 2: REKRUT TALENTA MUDA                                        */}
      {/* ===================================================================== */}
      {offseasonStage === 'REGEN_DRAFT' && (
        <div className="space-y-5">
          {offseasonState.gamerRookieDraftRoundsRemaining > 0 &&
          rookieCandidates.length > 0 ? (
            offseasonState.isOptionalRookieDraft && !joinedOptionalDraft ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-5">
                <Sparkles className="mx-auto h-10 w-10 text-amber-400" />
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-100">
                    Draft Talenta Muda Opsional
                  </h2>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    Skuad {gamerClub.name} masih lengkap ({gamerSquad.length} pemain). Anda bisa melewati tahap ini atau menukar 1 pemain lama dengan talenta muda baru.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onSkipRookieDraft}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span>Lewati</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setJoinedOptionalDraft(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Lihat 3 Talenta Muda</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-100">
                      Pilih 1 Talenta Muda ({offseasonState.gamerRookieDraftRoundsRemaining}{' '}
                      putaran tersisa)
                    </h2>
                    <p className="text-xs text-slate-400">
                      {offseasonState.isOptionalRookieDraft
                        ? 'Pilih pemain skuad yang akan dilepas terlebih dahulu, lalu rekrut talenta muda pilihan Anda.'
                        : `Isi kekosongan ${offseasonState.gamerRetiredCount} pemain yang pensiun.`}
                    </p>
                  </div>

                  {offseasonState.isOptionalRookieDraft && (
                    <button
                      type="button"
                      onClick={onSkipRookieDraft}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Lewati</span>
                    </button>
                  )}
                </div>

                {offseasonState.isOptionalRookieDraft && (
                  <div>
                    <label
                      htmlFor="replace-out-select"
                      className="mb-1.5 block text-xs font-semibold text-amber-300"
                    >
                      Pemain yang Dilepas:
                    </label>
                    <select
                      id="replace-out-select"
                      value={replaceOutId}
                      onChange={(e) => setReplaceOutId(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 sm:w-96"
                    >
                      <option value="">-- Pilih 1 Pemain untuk Dilepas --</option>
                      {gamerSquad.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.primaryPos} · OVR {p.baseOvr} · {p.age} thn)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {rookieCandidates.map((r) => {
                    const disabled =
                      offseasonState.isOptionalRookieDraft && !replaceOutId;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-4"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-emerald-300">
                              {r.primaryPos}
                            </span>
                            <span className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
                              {r.baseOvr} OVR
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-base font-bold text-slate-100">
                            {r.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {r.nationality} · {r.age} tahun
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            onPickRookie(
                              r.id,
                              offseasonState.isOptionalRookieDraft
                                ? replaceOutId
                                : undefined
                            );
                            setReplaceOutId('');
                          }}
                          className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold ${
                            disabled
                              ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          }`}
                        >
                          <UserPlus className="h-4 w-4" />
                          <span>Rekrut Pemain</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/40 bg-slate-900/90 p-8 text-center space-y-5">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100">
                  Rekrutmen Talenta Muda Selesai
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Skuad siap. Lanjutkan ke Bursa Transfer CP untuk memperkuat tim sebelum musim baru.
                </p>
              </div>
              <div className="hidden justify-center sm:flex">
                <PrimaryCtaButton
                  label="Lanjut: Bursa Transfer CP"
                  showArrow
                  onClick={onProceedToMarket}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* LANGKAH 3: BURSA TRANSFER CP                                          */}
      {/* ===================================================================== */}
      {offseasonStage === 'TRANSFER_MARKET' && (
        <div className="space-y-5">
          {/* Clean 4 Market Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-2 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setMarketTab('PLAYERS')}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                marketTab === 'PLAYERS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Tukar Pemain</span>
            </button>

            <button
              type="button"
              onClick={() => setMarketTab('COACHES')}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                marketTab === 'COACHES'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Pelatih ({TRANSFER_CP_COSTS.COACH_BARTER} CP)</span>
            </button>

            <button
              type="button"
              onClick={() => setMarketTab('FORMATIONS')}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                marketTab === 'FORMATIONS'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Formasi ({TRANSFER_CP_COSTS.FORMATION_GACHA} CP)</span>
            </button>

            <button
              type="button"
              onClick={() => setMarketTab('STRATEGIES')}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                marketTab === 'STRATEGIES'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Strategi ({TRANSFER_CP_COSTS.STRATEGY_GACHA} CP)</span>
            </button>
          </div>

          {/* Tab 1: Player Barter */}
          {marketTab === 'PLAYERS' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 lg:col-span-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    1. Target Pemain Klub Lain
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        value={playerSearch}
                        onChange={(e) => setPlayerSearch(e.target.value)}
                        placeholder="Cari nama / klub..."
                        className="min-h-[38px] w-36 rounded-xl border border-slate-700 bg-slate-950 py-1 pl-8 pr-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <select
                      value={posFilter}
                      onChange={(e) =>
                        setPosFilter(e.target.value as 'ALL' | PositionCode)
                      }
                      className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                    >
                      <option value="ALL">Semua Posisi</option>
                      {ALL_POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                    <select
                      value={minOvrFilter}
                      onChange={(e) => setMinOvrFilter(Number(e.target.value))}
                      className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                    >
                      <option value={60}>OVR ≥ 60</option>
                      <option value={78}>OVR ≥ 78</option>
                      <option value={82}>OVR ≥ 82 (35 CP)</option>
                      <option value={88}>OVR ≥ 88 (50 CP)</option>
                    </select>
                  </div>
                </div>

                <div className="max-h-96 divide-y divide-slate-800/70 overflow-y-auto">
                  {aiTransferTargets.map((p) => {
                    const cost = getPlayerBarterCPCost(p.baseOvr);
                    const isSelected = selectedTargetInId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedTargetInId(p.id)}
                        className={`flex min-h-[52px] w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-emerald-500/15'
                            : 'hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="w-8 shrink-0 font-mono font-bold text-slate-400">
                            {p.primaryPos}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-slate-100">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {clubs[p.currentClubId]?.name} · {p.age} thn
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                          <span className="font-bold text-slate-100">
                            {p.baseOvr}
                          </span>
                          <span
                            className={`font-bold ${
                              cp >= cost ? 'text-amber-300' : 'text-rose-400'
                            }`}
                          >
                            {cost} CP
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 lg:col-span-5">
                <h3 className="mb-3 font-display text-sm font-bold text-slate-100">
                  2. Pemain Anda yang Ditukar
                </h3>
                <div className="max-h-72 divide-y divide-slate-800/70 overflow-y-auto">
                  {gamerSquad.map((p) => {
                    const isSelected = selectedGamerOutId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedGamerOutId(p.id)}
                        className={`flex min-h-[46px] w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-amber-500/15'
                            : 'hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-8 shrink-0 font-mono font-bold text-slate-400">
                            {p.primaryPos}
                          </span>
                          <span className="truncate font-medium text-slate-100">
                            {p.name}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-200 tabular-nums">
                          {p.baseOvr}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedTargetPlayer &&
                  selectedGamerOutId &&
                  players[selectedGamerOutId] &&
                  clubs[selectedTargetPlayer.currentClubId] && (() => {
                    const evalRes = evaluatePlayerBarterApproval(
                      players[selectedGamerOutId],
                      selectedTargetPlayer,
                      clubs[selectedTargetPlayer.currentClubId],
                      players
                    );
                    const pct = Math.round(evalRes.probability * 100);
                    const badgeCls =
                      pct >= 78
                        ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15'
                        : pct >= 58
                          ? 'text-sky-300 border-sky-500/40 bg-sky-500/15'
                          : pct >= 35
                            ? 'text-amber-300 border-amber-500/40 bg-amber-500/15'
                            : 'text-rose-300 border-rose-500/40 bg-rose-500/15';
                    return (
                      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400">
                            Peluang Persetujuan
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold ${badgeCls}`}
                          >
                            {pct}% · {evalRes.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {evalRes.reasonHint}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Jika ditolak, biaya negosiasi {TRANSFER_CP_COSTS.NEGOTIATION_REJECT_FEE} CP.
                        </p>
                      </div>
                    );
                  })()}

                <div className="mt-4 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    disabled={
                      !selectedTargetInId ||
                      !selectedGamerOutId ||
                      cp < targetBarterCost
                    }
                    onClick={() => {
                      onBarterPlayer(selectedGamerOutId, selectedTargetInId);
                      setSelectedGamerOutId('');
                      setSelectedTargetInId('');
                    }}
                    className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors ${
                      selectedTargetInId &&
                      selectedGamerOutId &&
                      cp >= targetBarterCost
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>
                      {selectedTargetPlayer
                        ? `Ajukan Penawaran Barter (${targetBarterCost} CP)`
                        : 'Pilih Target & Pemain Keluar'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Coach Barter */}
          {marketTab === 'COACHES' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-100">
                  Tukar Pelatih ({TRANSFER_CP_COSTS.COACH_BARTER} CP)
                </h3>
                <p className="text-xs text-slate-400">
                  Pelatih saat ini:{' '}
                  <strong className="text-emerald-300">
                    {coaches[gamerClub.coachId]?.name} (Rating{' '}
                    {coaches[gamerClub.coachId]?.rating})
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {aiCoaches.map(({ club, coach }) => {
                  const canAfford = cp >= TRANSFER_CP_COSTS.COACH_BARTER;
                  return (
                    <div
                      key={coach.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <ClubBadge
                              clubId={club.id}
                              shortName={club.shortName}
                              size="sm"
                            />
                            <span className="truncate text-xs text-slate-400">
                              {club.name}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                            {coach.rating}
                          </span>
                        </div>
                        <h4 className="font-display text-sm font-bold text-slate-100">
                          {coach.name}
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Formasi:{' '}
                          {coach.preferredFormations
                            .map((f) => formations[f]?.name ?? f)
                            .join(', ')}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Gaya Main:{' '}
                          {strategies[coach.preferredTactic]?.name ??
                            coach.preferredTactic}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBarterCoach(coach.id)}
                        className={`mt-4 min-h-[42px] w-full rounded-xl px-3 text-xs font-bold ${
                          canAfford
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            : 'cursor-not-allowed bg-slate-800 text-slate-500'
                        }`}
                      >
                        Rekrut ({TRANSFER_CP_COSTS.COACH_BARTER} CP)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Unlock Formation */}
          {marketTab === 'FORMATIONS' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-100">
                    Buka Formasi Baru ({TRANSFER_CP_COSTS.FORMATION_GACHA} CP)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Tersisa {lockedFormations.length} formasi terkunci.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={
                    lockedFormations.length === 0 ||
                    cp < TRANSFER_CP_COSTS.FORMATION_GACHA
                  }
                  onClick={onGachaFormation}
                  className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold ${
                    lockedFormations.length > 0 &&
                    cp >= TRANSFER_CP_COSTS.FORMATION_GACHA
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-not-allowed bg-slate-800 text-slate-500'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {lockedFormations.length === 0
                      ? 'Semua Terbuka'
                      : `Undi Formasi (${TRANSFER_CP_COSTS.FORMATION_GACHA} CP)`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.values(formations).map((f) => {
                  const isUnlocked = unlockedFormationIds.includes(f.id);
                  return (
                    <div
                      key={f.id}
                      className={`rounded-xl border p-3.5 text-xs ${
                        isUnlocked
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-950/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-100">
                          {f.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isUnlocked ? 'text-emerald-300' : 'text-slate-500'
                          }`}
                        >
                          {isUnlocked ? 'Terbuka' : 'Terkunci'}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {f.category}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: Unlock Strategy */}
          {marketTab === 'STRATEGIES' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-100">
                    Buka Strategi Baru ({TRANSFER_CP_COSTS.STRATEGY_GACHA} CP)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Tersisa {lockedStrategies.length} strategi terkunci.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={
                    lockedStrategies.length === 0 ||
                    cp < TRANSFER_CP_COSTS.STRATEGY_GACHA
                  }
                  onClick={onGachaStrategy}
                  className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold ${
                    lockedStrategies.length > 0 &&
                    cp >= TRANSFER_CP_COSTS.STRATEGY_GACHA
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-not-allowed bg-slate-800 text-slate-500'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {lockedStrategies.length === 0
                      ? 'Semua Terbuka'
                      : `Undi Strategi (${TRANSFER_CP_COSTS.STRATEGY_GACHA} CP)`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Object.values(strategies).map((s) => {
                  const isUnlocked = unlockedStrategyIds.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3.5 text-xs ${
                        isUnlocked
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-950/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-slate-100">
                          {s.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isUnlocked ? 'text-emerald-300' : 'text-slate-500'
                          }`}
                        >
                          {isUnlocked ? 'Terbuka' : 'Terkunci'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">
                        {s.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="hidden justify-end pt-2 sm:flex">
            <PrimaryCtaButton
              label="Mulai Musim Baru"
              icon={<Play className="h-4 w-4" />}
              showArrow
              variant="amber"
              onClick={onStartNextSeason}
            />
          </div>
        </div>
      )}

      {/* Sticky Mobile Bottom CTA */}
      {(offseasonStage === 'AWARDS_REPORT' ||
        (offseasonStage === 'REGEN_DRAFT' &&
          offseasonState.gamerRookieDraftRoundsRemaining === 0) ||
        offseasonStage === 'TRANSFER_MARKET') && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md sm:hidden">
          {offseasonStage === 'AWARDS_REPORT' && (
            <PrimaryCtaButton
              label="Lanjut: Rekrut Talenta Muda"
              showArrow
              fullWidth
              onClick={onProceedToRegenDraft}
            />
          )}
          {offseasonStage === 'REGEN_DRAFT' &&
            offseasonState.gamerRookieDraftRoundsRemaining === 0 && (
              <PrimaryCtaButton
                label="Lanjut: Bursa Transfer CP"
                showArrow
                fullWidth
                onClick={onProceedToMarket}
              />
            )}
          {offseasonStage === 'TRANSFER_MARKET' && (
            <PrimaryCtaButton
              label="Mulai Musim Baru"
              icon={<Play className="h-4 w-4" />}
              showArrow
              variant="amber"
              fullWidth
              onClick={onStartNextSeason}
            />
          )}
        </div>
      )}
    </section>
  );
};
