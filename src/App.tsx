// src/App.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Compass,
  Flame,
  Swords,
  Trophy,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { createInitialGameDatabase } from './data/database';
import {
  AllTimeHeadToHeadRecord,
  Coach,
  Formation,
  FormationSlot,
  MatchPitchAndWeather,
  MatchSimulationResult,
  Player,
  PositionCode,
  TriggeredQuantumSeasonEvent,
  computeMatchSupporterImpact,
  computeSquadPositionNeeds,
  evaluateClubPhilosophyAlignment,
  evaluateClubRivalry,
  evaluateSeasonHeadToHead,
  getCanonicalPairKey,
  getClubPhilosophyProfile,
  simulateQuantumMatch,
  validateSelectedTacticalLoadout,
} from './engine/quantumEngine';
import { MANAGER_AUTO_TIPS_100 } from './data/autoTips100';
import {
  ClubState,
  WeeklyLeagueMediaDigest,
  arrangeBestSymmetricClubSquad,
  autoSanitizeAiMatchdaySquad,
  buildClubSetupForMatch,
  buildPlayerSeasonContextMap,
  calculateMatchTicketRevenue,
  commitMatchweekResultsToSeason,
  computeLeagueStandings,
  createEmptyLeagueHistory,
  ensureLeagueClubsSquadCompliance,
  executeDirectCoachBarter,
  extractSeasonHeadToHeadFromFixtures,
  finalizeRegenDistributionToAI,
  generate38WeekSchedule,
  getMatchweekCommitKey,
  getPlayerInjuredRemaining,
  getPlayerSuspendedRemaining,
  pickDefaultClubCaptains,
  prepareOffseasonTransition,
  runAiOffseasonBarters,
  validateMatchdaySquadEligibility,
} from './engine/seasonEngine';
import {
  CBA_CONSTANTS,
  ClubCbaState,
  DraftProspect,
  DynastyPlayer,
  advanceRosterToNewSeason,
  calculateMaxAllowedSalary,
  checkFinancialSolvencyAndApron,
  createDefaultDraftPicks,
  draftProspectToRoster,
  enrichPlayerBaselineFields,
  ensureExtendedClubFinances,
  estimateFairMarketSalary,
  evaluateClubCapStatus,
  evaluateTradeProposal,
  generateFreeAgentPool,
  isTwoWayPlayerMatchdayEligible,
  promoteTwoWayToMainRoster,
  recordTwoWayMatchdayAppearances,
  seedClubCbaState,
  validateContractSigning,
  type SquadCompliancePlayerInput,
} from './engine/cbaCapAndDraftEngine';
import {
  DashboardTab,
  DraftSlot,
  DraftTransactionLog,
  EnrichedSeasonAwards,
  GameState,
  SaveSlotSummary,
} from './types/game';
import { getClubAverageOvr, getPositionLine } from './utils/clubVisuals';
import {
  AUTOSAVE_KEY,
  MANUAL_SLOT_KEYS,
  deleteSaveSlot,
  hydrateAllSavesFromNative,
  mergeAllTimeHeadToHeadMaps,
  normalizeLoadedGameState,
  readAllSaveSlotSummaries,
  readAllTimeHeadToHeadStorage,
  readSaveSlotState,
  writeAllTimeHeadToHeadStorage,
  writeSaveSlot,
} from './utils/saveStorage';
import {
  exitAndroidApp,
  initAndroidStatusBar,
  isRunningOnAndroidApk,
  offlineSaveStorage,
  registerAndroidAppStateListener,
  registerAndroidBackButton,
  stadiumAudioEngine,
  stopAllMatchAudio,
} from './utils/androidBridge';
import { TopHeader } from './components/TopHeader';
import { ClubSelectionScreen } from './components/ClubSelectionScreen';
import { InitialDraftScreen } from './components/InitialDraftScreen';
import { TacticsSquadTab } from './components/TacticsSquadTab';
import { SquadRotationTab } from './components/SquadRotationTab';
import { CbaFinanceTab } from './components/CbaFinanceTab';
import { StadiumSupporterTab } from './components/StadiumSupporterTab';
import { ScheduleSimulationTab } from './components/ScheduleSimulationTab';
import { StandingsStatsTab } from './components/StandingsStatsTab';
import { HallOfFameTab } from './components/HallOfFameTab';
import { OffseasonScreen } from './components/OffseasonScreen';
import { getPhilosophyTierStyle } from './components/ClubPhilosophyCard';
import { MatchdayBroadcastOverlay } from './components/MatchdayBroadcastOverlay';
import {
  FlashNewsTicker,
  SystemFyiModal,
} from './components/SystemFyiGuide';
import {
  ClubAtmosphereState,
  GameLifecyclePhase,
  PressConferenceOption,
  computeBoundedAtmosphereMultiplier,
  ensureClubAtmosphereState,
  validateLineupReadiness,
} from './engine/narrativeAdapter';

const CLUB_ATMOSPHERE_STORAGE_KEY = 'ecfm_club_atmosphere_v1';
const CBA_STATE_STORAGE_KEY = 'ecfm_cba_state_v1';

function createInitialState(): GameState {
  const db = createInitialGameDatabase();
  return {
    screen: 'SETUP',
    season: 1,
    currentWeek: 1,
    clubs: db.clubs,
    players: db.players,
    coaches: db.coaches,
    formations: db.formations,
    strategies: db.strategies,
    quantumMatrix: db.quantumMatrix,
    fixtures: [],
    unlockedFormationIds: [],
    unlockedStrategyIds: [],
    lastWeekResults: [],
    lastWeekMediaDigest: null,
    draftState: null,
    offseasonState: null,
    offseasonAwardsDisplay: null,
    offseasonStage: 'AWARDS_REPORT',
    offseasonRookieCandidates: [],
    offseasonAiRegensDistributed: false,
    lastAiTransferLogs: [],
    committedMatchweekKeys: [],
    leagueHistory: {
      ...createEmptyLeagueHistory(db.clubs),
      allTimeHeadToHead: readAllTimeHeadToHeadStorage(),
      committedMatchweekKeys: [],
    },
  };
}

function buildMissingPositionQueue(
  unlockedFormationIds: string[],
  formations: Record<string, Formation>,
  recruitedPlayers: Player[]
): PositionCode[] {
  const activeFormations = unlockedFormationIds
    .map((fid) => formations[fid])
    .filter((f): f is Formation => Boolean(f));

  if (activeFormations.length === 0) return ['CM'];

  const report = computeSquadPositionNeeds(activeFormations, recruitedPlayers, 23);
  const queue: PositionCode[] = [];
  for (const item of report.positions) {
    for (let i = 0; i < item.remainingNeeded; i++) {
      queue.push(item.pos);
    }
  }
  if (queue.length > 0) return queue;

  const fallbackSorted = [...report.positions].sort(
    (a, b) => b.neededTotal - a.neededTotal
  );
  return fallbackSorted.length > 0 ? [fallbackSorted[0].pos] : ['CM'];
}

function syncEmptyBenchSlotTargets(
  slots: DraftSlot[],
  unlockedFormationIds: string[],
  formations: Record<string, Formation>,
  players: Record<string, Player>
): DraftSlot[] {
  const recruited = slots
    .map((s) => (s.playerId ? players[s.playerId] : null))
    .filter((p): p is Player => Boolean(p));
  const queue = buildMissingPositionQueue(
    unlockedFormationIds,
    formations,
    recruited
  );
  let qIdx = 0;
  return slots.map((s) => {
    if (!s.isStarter && s.playerId === null) {
      const nextPos = queue[qIdx] ?? queue[queue.length - 1] ?? 'CM';
      qIdx++;
      return { ...s, pos: nextPos };
    }
    return s;
  });
}

function buildStage5DraftSlots(
  formationSlots: FormationSlot[],
  unlockedFormationIds: string[],
  formations: Record<string, Formation>
): DraftSlot[] {
  const starterSlots: DraftSlot[] = Array.from({ length: 11 }, (_, idx) => ({
    slotIndex: idx,
    pos: formationSlots[idx]?.pos ?? 'CM',
    isStarter: true,
    playerId: null,
  }));

  const remainingQueue = [...buildMissingPositionQueue(unlockedFormationIds, formations, [])];
  for (const starter of starterSlots) {
    const idx = remainingQueue.indexOf(starter.pos);
    if (idx !== -1) {
      remainingQueue.splice(idx, 1);
    }
  }

  const benchSlots: DraftSlot[] = Array.from({ length: 12 }, (_, idx) => ({
    slotIndex: 11 + idx,
    pos: remainingQueue[idx] ?? remainingQueue[0] ?? 'CM',
    isStarter: false,
    playerId: null,
  }));

  return [...starterSlots, ...benchSlots];
}

function drawTwoClubsFromAll20(
  clubs: Record<string, ClubState>,
  _players: Record<string, Player>,
  gamerClubId: string,
  _unassignedPool: Player[]
): [string, string] {
  const allClubs = Object.values(clubs);
  const first =
    allClubs.find((c) => c.id === gamerClubId) ?? allClubs[0];
  const second =
    allClubs.find((c) => c.id !== first.id) ?? allClubs[1] ?? first;
  return [first.id, second.id];
}

type ActiveMatchdayBroadcast = {
  matchweek: number;
  season: number;
  gamerClubId: string;
  gamerResult: MatchSimulationResult;
  weekResults: MatchSimulationResult[];
  preCommitClubs: Record<string, ClubState>;
  preMatchPlayers: Record<string, Player>;
  mergedAllTimeHeadToHead: Record<string, AllTimeHeadToHeadRecord>;
  allFormationIds: string[];
  allStrategyIds: string[];
  pitchAndWeather?: MatchPitchAndWeather;
  weeklyMediaDigest?: WeeklyLeagueMediaDigest;
  triggeredQuantumEvents?: TriggeredQuantumSeasonEvent[];
  committed: boolean;
};

export function App() {
  const [state, setState] = useState<GameState>(createInitialState);
  const [activeTab, setActiveTab] = useState<DashboardTab>('LINEUP');
  const [fyiModalOpen, setFyiModalOpen] = useState(false);
  const [showAiTransferSummary, setShowAiTransferSummary] = useState(false);
  const [activeMatchdayBroadcast, setActiveMatchdayBroadcast] =
    useState<ActiveMatchdayBroadcast | null>(null);
  const [saveSummaries, setSaveSummaries] = useState(() =>
    readAllSaveSlotSummaries()
  );
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [broadcastPauseSignal, setBroadcastPauseSignal] = useState(0);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [clubAtmosphere, setClubAtmosphere] = useState<ClubAtmosphereState>(
    () =>
      ensureClubAtmosphereState(
        offlineSaveStorage.loadSync<Partial<ClubAtmosphereState> | null>(
          CLUB_ATMOSPHERE_STORAGE_KEY,
          null
        )
      )
  );
  const [lifecyclePhase, setLifecyclePhase] =
    useState<GameLifecyclePhase>('PERSIAPAN_LINEUP');
  const [cbaStore, setCbaStore] = useState<Record<string, ClubCbaState>>(() =>
    offlineSaveStorage.loadSync<Record<string, ClubCbaState>>(
      CBA_STATE_STORAGE_KEY,
      {}
    )
  );

  const broadcastBackHandlerRef = useRef<(() => boolean) | null>(null);
  const latestStateRef = useRef<GameState>(state);
  const latestGamerClubRef = useRef<ClubState | null>(null);
  const backButtonHandlerRef = useRef<() => void>(() => {});

  const handleSelectTab = (nextTab: DashboardTab) => {
    setActiveTab(nextTab);
  };

  const gamerClub = useMemo(
    () => Object.values(state.clubs).find((c) => c.isGamer) ?? null,
    [state.clubs]
  );

  const activeCbaState = useMemo<ClubCbaState | null>(() => {
    if (!gamerClub) return null;
    const saved = cbaStore[gamerClub.id];
    if (saved && Array.isArray(saved.roster) && saved.finances) {
      return saved;
    }
    return seedClubCbaState(gamerClub, state.players, state.season);
  }, [gamerClub, cbaStore, state.players, state.season]);

  const gamerCapReport = useMemo(
    () =>
      activeCbaState
        ? evaluateClubCapStatus(activeCbaState.roster, activeCbaState.finances)
        : null,
    [activeCbaState]
  );

  const updateGamerCba = (updater: (prev: ClubCbaState) => ClubCbaState) => {
    if (!gamerClub) return;
    setCbaStore((prevStore) => {
      const current =
        prevStore[gamerClub.id] ??
        seedClubCbaState(gamerClub, state.players, state.season);
      const nextClubCba = updater(current);
      const nextStore = { ...prevStore, [gamerClub.id]: nextClubCba };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
      return nextStore;
    });
  };

  const gamerPhilosophyProfile = useMemo(
    () =>
      gamerClub ? getClubPhilosophyProfile(gamerClub.id, gamerClub.name) : null,
    [gamerClub]
  );

  const gamerPhilosophyEval = useMemo(() => {
    if (!gamerClub) return null;
    const formation = state.formations[gamerClub.formationId];
    const strategy = state.strategies[gamerClub.tacticId];
    const coach = state.coaches[gamerClub.coachId];
    if (!formation || !strategy || !coach) return null;
    return evaluateClubPhilosophyAlignment({
      clubId: gamerClub.id,
      clubName: gamerClub.name,
      formation,
      strategy,
      coach,
    });
  }, [gamerClub, state.formations, state.strategies, state.coaches]);

  const nextMatchPreview = useMemo(() => {
    if (!gamerClub) return null;
    const fix = state.fixtures.find(
      (f) =>
        f.matchweek === state.currentWeek &&
        !f.played &&
        (f.homeClubId === gamerClub.id || f.awayClubId === gamerClub.id)
    );
    if (!fix) return null;
    const home = state.clubs[fix.homeClubId];
    const away = state.clubs[fix.awayClubId];
    if (!home || !away) return null;
    const rivalry = evaluateClubRivalry(home, away);
    const recentWins = (home.recentForm ?? []).filter(
      (rf) => rf.result === 'W'
    ).length;
    const supporterImpact = computeMatchSupporterImpact({
      homeClubId: home.id,
      homeClubName: home.name,
      awayClubId: away.id,
      awayClubName: away.name,
      homeRecentWins: recentWins,
    });
    return { fixture: fix, home, away, rivalry, supporterImpact };
  }, [gamerClub, state.fixtures, state.currentWeek, state.clubs]);

  const gamerSquadEligibility = useMemo(() => {
    if (!gamerClub) return null;
    return validateMatchdaySquadEligibility({
      club: gamerClub,
      players: state.players,
      coaches: state.coaches,
      formations: state.formations,
      strategies: state.strategies,
    });
  }, [
    gamerClub,
    state.players,
    state.coaches,
    state.formations,
    state.strategies,
  ]);

  const gamerTwoWayPlayers = useMemo(
    () =>
      activeCbaState
        ? activeCbaState.roster.filter((p) => p.contract.isTwoWay)
        : [],
    [activeCbaState]
  );

  const buildComplianceRosterForClub = (
    club: ClubState,
    playersMap: Record<string, Player>,
    cbaRoster?: DynastyPlayer[]
  ): SquadCompliancePlayerInput[] => {
    const cbaById = new Map<string, DynastyPlayer>();
    if (cbaRoster) {
      for (const dp of cbaRoster) {
        cbaById.set(dp.id, dp);
      }
    }
    const orderedIds = Array.from(
      new Set([
        ...club.startingXI,
        ...club.bench,
        ...(club.reserveIds ?? []),
        ...(cbaRoster ? cbaRoster.map((dp) => dp.id) : []),
      ])
    );
    const list: SquadCompliancePlayerInput[] = [];
    for (const id of orderedIds) {
      const sim = playersMap[id];
      const dp = cbaById.get(id);
      if (!sim && !dp) continue;
      list.push({
        id,
        name: sim?.name ?? dp?.name ?? id,
        age: sim?.age ?? dp?.age ?? 22,
        position: sim?.primaryPos ?? dp?.position ?? 'CM',
        primaryPosition: sim?.primaryPosition ?? sim?.primaryPos ?? dp?.position,
        primaryPos: sim?.primaryPos ?? dp?.position,
        contract: dp?.contract ?? sim?.contract,
      });
    }
    return list;
  };

  const lineupReadinessReport = useMemo(() => {
    if (!gamerClub) {
      return {
        canKickoff: true,
        blockingErrors: [] as string[],
        tacticalWarnings: [] as string[],
      };
    }
    const mergedSuspended = Array.from(
      new Set([
        ...clubAtmosphere.suspendedPlayerIds.filter((pid) =>
          Boolean(state.players[pid])
        ),
        ...gamerClub.startingXI.filter((pid) => {
          const p = state.players[pid];
          return p ? getPlayerSuspendedRemaining(p) > 0 : false;
        }),
      ])
    );
    const complianceRoster = buildComplianceRosterForClub(
      gamerClub,
      state.players,
      activeCbaState?.roster
    );
    return validateLineupReadiness({
      startingXI: gamerClub.startingXI
        .map((pid) => state.players[pid])
        .filter((p): p is Player => Boolean(p))
        .map((p) => ({
          id: p.id,
          name: p.name,
          position: p.primaryPos,
          stamina: p.stamina,
          isInjured: getPlayerInjuredRemaining(p) > 0,
        })),
      atmosphere: {
        ...clubAtmosphere,
        suspendedPlayerIds: mergedSuspended,
      },
      roster: complianceRoster,
      matchdayBenchIds: gamerClub.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
    });
  }, [gamerClub, state.players, clubAtmosphere, activeCbaState]);

  const dashboardHudMetrics = useMemo(() => {
    if (!gamerClub) {
      return {
        gamerRank: null as number | null,
        avgMorale: 68,
        avgStamina: 100,
        isSeasonFinished: false,
      };
    }
    const standings = computeLeagueStandings(state.clubs, state.fixtures);
    const rankRow = standings.find((r) => r.clubId === gamerClub.id);
    const squadPlayers = Array.from(
      new Set([...gamerClub.startingXI, ...gamerClub.bench])
    )
      .map((id) => state.players[id])
      .filter((p): p is Player => Boolean(p));

    const avgMorale =
      squadPlayers.length > 0
        ? Math.round(
            squadPlayers.reduce((sum, p) => sum + (p.morale ?? 68), 0) /
              squadPlayers.length
          )
        : 68;
    const avgStamina =
      squadPlayers.length > 0
        ? Math.round(
            squadPlayers.reduce((sum, p) => sum + p.stamina, 0) /
              squadPlayers.length
          )
        : 100;

    const week38Fixtures = state.fixtures.filter((f) => f.matchweek === 38);
    const isSeasonFinished =
      state.currentWeek === 38 &&
      week38Fixtures.length > 0 &&
      week38Fixtures.every((f) => f.played);

    return {
      gamerRank: rankRow?.rank ?? null,
      avgMorale,
      avgStamina,
      isSeasonFinished,
    };
  }, [gamerClub, state.clubs, state.fixtures, state.players, state.currentWeek]);

  const continueSaveSummary = useMemo<SaveSlotSummary | null>(() => {
    const candidates = [
      saveSummaries.autoSave,
      ...saveSummaries.manualSlots,
    ].filter((s): s is SaveSlotSummary => Boolean(s));
    if (candidates.length === 0) return null;
    return [...candidates].sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    )[0];
  }, [saveSummaries]);

  const refreshSaveSummaries = () => {
    setSaveSummaries(readAllSaveSlotSummaries());
  };

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Auto-Save otomatis ke localStorage setiap ada perubahan progres karier aktif
  useEffect(() => {
    if (state.screen === 'SETUP' || !gamerClub) return;
    writeSaveSlot(AUTOSAVE_KEY, 0, state);
    setSaveSummaries(readAllSaveSlotSummaries());
  }, [state, gamerClub]);

  // Sinkronkan rekor pertemuan lintas musim (All-Time H2H) ke key khusus localStorage
  useEffect(() => {
    const currentMap = state.leagueHistory.allTimeHeadToHead;
    if (!currentMap || Object.keys(currentMap).length === 0) return;
    const merged = mergeAllTimeHeadToHeadMaps(
      currentMap,
      readAllTimeHeadToHeadStorage()
    );
    writeAllTimeHeadToHeadStorage(merged);
  }, [state.leagueHistory.allTimeHeadToHead]);

  // Simpan referensi terbaru untuk listener native Android tanpa stale closure
  useEffect(() => {
    latestStateRef.current = state;
    latestGamerClubRef.current = gamerClub;
  }, [state, gamerClub]);

  useEffect(() => {
    backButtonHandlerRef.current = () => {
      if (exitConfirmOpen) {
        setExitConfirmOpen(false);
        return;
      }
      if (fyiModalOpen) {
        setFyiModalOpen(false);
        return;
      }
      if (showAiTransferSummary) {
        setShowAiTransferSummary(false);
        return;
      }
      if (activeMatchdayBroadcast) {
        const handledByOverlay = broadcastBackHandlerRef.current?.() ?? false;
        if (!handledByOverlay) {
          setToast({
            type: 'success',
            message: 'Selesaikan atau tutup siaran laga sebelum keluar.',
          });
        }
        return;
      }
      if (state.screen === 'DASHBOARD' && activeTab !== 'LINEUP') {
        setActiveTab('LINEUP');
        return;
      }

      setExitConfirmOpen(true);
    };
  }, [
    exitConfirmOpen,
    fyiModalOpen,
    showAiTransferSummary,
    activeMatchdayBroadcast,
    state.screen,
    activeTab,
  ]);

  // Inisialisasi Android APK Native Bridge (Status Bar, Hydrate Offline Save, Lifecycle, Back Button)
  useEffect(() => {
    void initAndroidStatusBar('#020617');

    if (isRunningOnAndroidApk()) {
      void Promise.all([
        offlineSaveStorage.hydrateFromNative(AUTOSAVE_KEY),
        hydrateAllSavesFromNative(),
      ]).then(([autoRestored, anyRestored]) => {
        if (autoRestored || anyRestored) {
          setSaveSummaries(readAllSaveSlotSummaries());
        }
      });
    }

    const cleanupBack = registerAndroidBackButton(() => {
      backButtonHandlerRef.current();
    });

    const cleanupAppState = registerAndroidAppStateListener((isActive) => {
      if (!isActive) {
        // Jeda simulasi live, hentikan suara komentator & stadion, dan pastikan progres tersimpan saat pindah aplikasi
        stopAllMatchAudio();
        setBroadcastPauseSignal((n) => n + 1);
        const snap = latestStateRef.current;
        if (snap.screen !== 'SETUP' && latestGamerClubRef.current) {
          writeSaveSlot(AUTOSAVE_KEY, 0, snap);
        }
      }
    });

    return () => {
      cleanupBack();
      cleanupAppState();
    };
  }, []);

  // ============================================================================
  // SAVE / LOAD (LOCALSTORAGE SLOTS & JSON) + RESET
  // ============================================================================

  const handleSaveToManualSlot = (slotIndex: number) => {
    const slotKey = MANUAL_SLOT_KEYS[slotIndex];
    if (!slotKey || !gamerClub) return;
    const saved = writeSaveSlot(slotKey, slotIndex + 1, state);
    if (saved) {
      refreshSaveSummaries();
      notify(
        'success',
        `Karier disimpan ke Slot ${slotIndex + 1} (${saved.clubName} · M${saved.season} P${saved.currentWeek}).`
      );
    } else {
      notify('error', `Gagal menyimpan ke Slot ${slotIndex + 1}.`);
    }
  };

  const handleLoadFromSlot = (slotKey: string, label: string) => {
    const loaded = readSaveSlotState(slotKey);
    if (!loaded) {
      notify('error', `Data pada ${label} tidak ditemukan atau rusak.`);
      return;
    }
    const mergedAllTime = mergeAllTimeHeadToHeadMaps(
      readAllTimeHeadToHeadStorage(),
      loaded.leagueHistory.allTimeHeadToHead
    );
    writeAllTimeHeadToHeadStorage(mergedAllTime);
    setState({
      ...loaded,
      leagueHistory: {
        ...loaded.leagueHistory,
        allTimeHeadToHead: mergedAllTime,
      },
    });
    setActiveTab('LINEUP');
    notify(
      'success',
      `${label} berhasil dimuat: Musim ${loaded.season}, Pekan ${loaded.currentWeek}.`
    );
  };

  const handleDeleteManualSlot = (slotIndex: number) => {
    const slotKey = MANUAL_SLOT_KEYS[slotIndex];
    if (!slotKey) return;
    deleteSaveSlot(slotKey);
    refreshSaveSummaries();
    notify('success', `Slot ${slotIndex + 1} berhasil dihapus.`);
  };

  const handleContinueCareer = () => {
    if (!continueSaveSummary) return;
    handleLoadFromSlot(
      continueSaveSummary.slotKey,
      `Karier ${continueSaveSummary.clubName}`
    );
  };

  const handleExportSave = () => {
    try {
      const json = JSON.stringify(state, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `euro-club-fm-musim${state.season}-pekan${state.currentWeek}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      notify('success', 'File save (.json) berhasil diekspor.');
    } catch {
      notify('error', 'Gagal mengekspor save file.');
    }
  };

  const handleImportSave = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<GameState>;
      const normalized = normalizeLoadedGameState(parsed);
      if (!normalized) {
        notify('error', 'Format file save (.json) tidak valid atau rusak.');
        return;
      }
      const mergedAllTime = mergeAllTimeHeadToHeadMaps(
        readAllTimeHeadToHeadStorage(),
        normalized.leagueHistory.allTimeHeadToHead
      );
      writeAllTimeHeadToHeadStorage(mergedAllTime);
      setState({
        ...normalized,
        leagueHistory: {
          ...normalized.leagueHistory,
          allTimeHeadToHead: mergedAllTime,
        },
      });
      setActiveTab('LINEUP');
      notify(
        'success',
        `Save berhasil dimuat: Musim ${normalized.season}, Pekan ${normalized.currentWeek}.`
      );
    } catch {
      notify('error', 'Gagal membaca file save (.json). Pastikan format JSON benar.');
    }
  };

  const handleResetGame = () => {
    deleteSaveSlot(AUTOSAVE_KEY);
    refreshSaveSummaries();
    setState(createInitialState());
    setActiveTab('LINEUP');
    notify('success', 'Karier baru dimulai. Silakan pilih klub.');
  };

  // ============================================================================
  // SCREEN 1: DIRECT CLUB SELECTION -> DASHBOARD
  // ============================================================================

  const handleSelectClub = (clubId: string) => {
    const selectedClub = state.clubs[clubId];
    if (!selectedClub) return;

    const nextClubs: Record<string, ClubState> = {};
    for (const c of Object.values(state.clubs)) {
      nextClubs[c.id] = {
        ...c,
        startingXI: [...c.startingXI],
        bench: [...c.bench],
        isGamer: c.id === clubId,
      };
    }

    const chosen = nextClubs[clubId];
    const allIds = Array.from(new Set([...chosen.startingXI, ...chosen.bench]));
    const caps = pickDefaultClubCaptains(allIds, state.players);
    chosen.captainId = chosen.captainId ?? caps.captainId;
    chosen.viceCaptainId = chosen.viceCaptainId ?? caps.viceCaptainId;

    const unlockedFormations =
      chosen.selectedFormationIds && chosen.selectedFormationIds.length > 0
        ? [...chosen.selectedFormationIds]
        : [chosen.formationId];
    const unlockedStrategies =
      chosen.selectedTacticIds && chosen.selectedTacticIds.length > 0
        ? [...chosen.selectedTacticIds]
        : [chosen.tacticId];

    const fixtures = generate38WeekSchedule(Object.keys(nextClubs));
    const freshCba = seedClubCbaState(chosen, state.players, 1);

    setCbaStore((prevStore) => {
      const nextStore = { ...prevStore, [chosen.id]: freshCba };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, nextStore);
      return nextStore;
    });

    setState((prev) => ({
      ...prev,
      screen: 'DASHBOARD',
      season: 1,
      currentWeek: 1,
      clubs: nextClubs,
      fixtures,
      unlockedFormationIds: unlockedFormations,
      unlockedStrategyIds: unlockedStrategies,
      lastWeekResults: [],
      lastWeekMediaDigest: null,
      draftState: null,
    }));

    setActiveTab('LINEUP');
    notify(
      'success',
      `${chosen.name} siap memulai Musim 1 dengan sistem Salary Cap (€110M Soft Cap).`
    );
  };

  // ============================================================================
  // LEGACY INITIAL DRAFT HANDLERS
  // ============================================================================

  const handleDrawCoaches = () => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 2 || draft.coachCandidateIds.length > 0) {
        return prev;
      }
      const picked = Object.values(prev.coaches)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 3);
      return {
        ...prev,
        draftState: {
          ...draft,
          coachCandidateIds: picked.map((c) => c.id),
          selectedCoachId: null,
        },
      };
    });
  };

  const handleSelectCoachCandidate = (coachId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 2) return prev;
      if (!draft.coachCandidateIds.includes(coachId)) return prev;
      return {
        ...prev,
        draftState: {
          ...draft,
          selectedCoachId: coachId,
        },
      };
    });
  };

  const handleConfirmCoachStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (!gClub || !draft || draft.stage !== 2 || !draft.selectedCoachId) {
        return prev;
      }
      const chosenCoachId = draft.selectedCoachId;
      const isOwnedByAi = Object.values(prev.clubs).some(
        (c) => c.id !== gClub.id && c.coachId === chosenCoachId
      );
      const nextClubs = isOwnedByAi
        ? executeDirectCoachBarter(prev.clubs, gClub.id, chosenCoachId)
        : {
            ...prev.clubs,
            [gClub.id]: {
              ...gClub,
              coachId: chosenCoachId,
            },
          };

      return {
        ...prev,
        clubs: nextClubs,
        draftState: {
          ...draft,
          stage: 3,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 3: PILIH LANGSUNG 3 FORMASI
  // ============================================================================

  const handleToggleFormationCandidate = (formationId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 3 || !prev.formations[formationId]) {
        return prev;
      }

      const exists = draft.selectedFormationIds.includes(formationId);
      let nextSelected = draft.selectedFormationIds;
      if (exists) {
        nextSelected = draft.selectedFormationIds.filter(
          (id) => id !== formationId
        );
      } else if (draft.selectedFormationIds.length < 3) {
        nextSelected = [...draft.selectedFormationIds, formationId];
      }

      return {
        ...prev,
        draftState: {
          ...draft,
          selectedFormationIds: nextSelected,
        },
      };
    });
  };

  const handleConfirmFormationStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 3 ||
        draft.selectedFormationIds.length !== 3
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const preferredPick =
        draft.selectedFormationIds.find((fid) =>
          coach?.preferredFormations.includes(fid)
        ) ?? draft.selectedFormationIds[0];
      const loadout = validateSelectedTacticalLoadout({
        selectedFormationIds: draft.selectedFormationIds,
        selectedTacticIds: draft.selectedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: preferredPick,
        activeStrategyId: gClub.tacticId,
      });

      const chosenFormIds = loadout.selectedFormations.map((f) => f.id);

      return {
        ...prev,
        unlockedFormationIds: chosenFormIds,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            formationId: loadout.activeFormation.id,
            selectedFormationIds: chosenFormIds,
          },
        },
        draftState: {
          ...draft,
          selectedFormationIds: chosenFormIds,
          stage: 4,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 4: PILIH LANGSUNG 2 TAKTIK
  // ============================================================================

  const handleToggleStrategyCandidate = (strategyId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 4 || !prev.strategies[strategyId]) {
        return prev;
      }

      const exists = draft.selectedStrategyIds.includes(strategyId);
      let nextSelected = draft.selectedStrategyIds;
      if (exists) {
        nextSelected = draft.selectedStrategyIds.filter(
          (id) => id !== strategyId
        );
      } else if (draft.selectedStrategyIds.length < 2) {
        nextSelected = [...draft.selectedStrategyIds, strategyId];
      }

      return {
        ...prev,
        draftState: {
          ...draft,
          selectedStrategyIds: nextSelected,
        },
      };
    });
  };

  const handleConfirmStrategyStage = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 4 ||
        draft.selectedStrategyIds.length !== 2
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const preferredTac =
        draft.selectedStrategyIds.find((sid) => coach?.preferredTactic === sid) ??
        draft.selectedStrategyIds[0];

      const loadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          gClub.selectedFormationIds ?? draft.selectedFormationIds,
        selectedTacticIds: draft.selectedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: gClub.formationId,
        activeStrategyId: preferredTac,
      });

      const chosenFormIds = loadout.selectedFormations.map((f) => f.id);
      const chosenTacIds = loadout.selectedTactics.map((s) => s.id);
      const activeFormation = loadout.activeFormation;
      const draftSlots = buildStage5DraftSlots(
        activeFormation.slots,
        chosenFormIds,
        prev.formations
      );

      return {
        ...prev,
        unlockedFormationIds: chosenFormIds,
        unlockedStrategyIds: chosenTacIds,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            formationId: activeFormation.id,
            tacticId: loadout.activeStrategy.id,
            selectedFormationIds: chosenFormIds,
            selectedTacticIds: chosenTacIds,
          },
        },
        draftState: {
          ...draft,
          selectedFormationIds: chosenFormIds,
          selectedStrategyIds: chosenTacIds,
          stage: 5,
          draftSlots,
          activeSlotIndex: 0,
          drawnClubIds: null,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 5: SUSUN PEMAIN 23 SLOT
  // ============================================================================

  const handleSelectActiveDraftSlot = (slotIndex: number) => {
    setState((prev) => {
      if (!prev.draftState || prev.draftState.stage !== 5) return prev;
      if (prev.draftState.drawnClubIds) return prev;
      const slot = prev.draftState.draftSlots[slotIndex];
      if (!slot || slot.playerId !== null) return prev;
      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : prev.draftState.selectedFormationIds;
      const syncedSlots = syncEmptyBenchSlotTargets(
        prev.draftState.draftSlots,
        unlockedFormIds,
        prev.formations,
        prev.players
      );
      return {
        ...prev,
        draftState: {
          ...prev.draftState,
          draftSlots: syncedSlots,
          activeSlotIndex: slotIndex,
        },
      };
    });
  };

  const handleDrawTwoClubsForActiveSlot = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (!gClub || !draft || draft.stage !== 5 || draft.drawnClubIds) {
        return prev;
      }

      const activeSlot =
        draft.draftSlots[draft.activeSlotIndex] ??
        draft.draftSlots.find((s) => s.playerId === null);
      if (!activeSlot || activeSlot.playerId !== null) return prev;

      const drawnPair = drawTwoClubsFromAll20(
        prev.clubs,
        prev.players,
        gClub.id,
        draft.unassignedGamerOriginPool
      );

      return {
        ...prev,
        draftState: {
          ...draft,
          activeSlotIndex: activeSlot.slotIndex,
          drawnClubIds: drawnPair,
        },
      };
    });
  };

  const applySelfPoolSelection = (
    players: Record<string, Player>,
    clubs: Record<string, ClubState>,
    draft: NonNullable<GameState['draftState']>,
    gamerClubId: string,
    slotIndex: number,
    pickedPlayerId: string,
    unlockedFormationIds: string[],
    formations: Record<string, Formation>
  ): {
    players: Record<string, Player>;
    clubs: Record<string, ClubState>;
    draft: NonNullable<GameState['draftState']>;
  } => {
    const slot = draft.draftSlots[slotIndex];
    const picked = draft.unassignedGamerOriginPool.find(
      (p) => p.id === pickedPlayerId
    );
    if (!slot || !picked) return { players, clubs, draft };

    const nextPool = draft.unassignedGamerOriginPool.filter(
      (p) => p.id !== pickedPlayerId
    );
    const rawNextSlots = draft.draftSlots.map((s) =>
      s.slotIndex === slotIndex ? { ...s, playerId: picked.id } : s
    );

    const gClub = clubs[gamerClubId];
    const nextClubs: Record<string, ClubState> = {
      ...clubs,
      [gamerClubId]: {
        ...gClub,
        startingXI: rawNextSlots
          .slice(0, 11)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
        bench: rawNextSlots
          .slice(11, 23)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
      },
    };

    const nextPlayers: Record<string, Player> = {
      ...players,
      [picked.id]: {
        ...picked,
        currentClubId: gamerClubId,
      },
    };

    const nextSlots = syncEmptyBenchSlotTargets(
      rawNextSlots,
      unlockedFormationIds,
      formations,
      nextPlayers
    );

    const log: DraftTransactionLog = {
      slotNumber: slot.slotIndex + 1,
      slotPos: slot.pos,
      sourceClubId: gamerClubId,
      sourceClubName: gClub.name,
      isSelfClub: true,
      message: `${picked.name} (${picked.primaryPos}) direkrut dari pool asli ${gClub.name} tanpa barter.`,
    };

    const nextEmpty = nextSlots.find((s) => s.playerId === null);

    return {
      players: nextPlayers,
      clubs: nextClubs,
      draft: {
        ...draft,
        unassignedGamerOriginPool: nextPool,
        draftSlots: nextSlots,
        activeSlotIndex: nextEmpty ? nextEmpty.slotIndex : slotIndex,
        drawnClubIds: null,
        logs: [...draft.logs, log],
      },
    };
  };

  const applyAiClubSelection = (
    players: Record<string, Player>,
    clubs: Record<string, ClubState>,
    draft: NonNullable<GameState['draftState']>,
    gamerClubId: string,
    aiClubId: string,
    slotIndex: number,
    pickedPlayerId: string,
    unlockedFormationIds: string[],
    formations: Record<string, Formation>
  ): {
    players: Record<string, Player>;
    clubs: Record<string, ClubState>;
    draft: NonNullable<GameState['draftState']>;
  } => {
    const slot = draft.draftSlots[slotIndex];
    const picked = players[pickedPlayerId];
    const aiClub = clubs[aiClubId];
    const gClub = clubs[gamerClubId];
    if (!slot || !picked || !aiClub || !gClub) {
      return { players, clubs, draft };
    }

    // Prioritaskan pengganti dari unassignedGamerOriginPool yang cocok posisi utama pemain yang diambil
    const pickedLine = getPositionLine(picked.primaryPos);
    let repIdx = draft.unassignedGamerOriginPool.findIndex(
      (p) => p.primaryPos === picked.primaryPos
    );
    if (repIdx === -1) {
      repIdx = draft.unassignedGamerOriginPool.findIndex(
        (p) =>
          p.secondaryPos === picked.primaryPos ||
          getPositionLine(p.primaryPos) === pickedLine
      );
    }
    if (repIdx === -1) repIdx = 0;

    const replacement = draft.unassignedGamerOriginPool[repIdx];
    if (!replacement) {
      return { players, clubs, draft };
    }

    const nextPool = draft.unassignedGamerOriginPool.filter(
      (p) => p.id !== replacement.id
    );
    const rawNextSlots = draft.draftSlots.map((s) =>
      s.slotIndex === slotIndex ? { ...s, playerId: picked.id } : s
    );

    const nextAiXI = [...aiClub.startingXI];
    const nextAiBench = [...aiClub.bench];
    const xiIdx = slot.isStarter ? nextAiXI.indexOf(picked.id) : -1;
    if (xiIdx !== -1) {
      nextAiXI[xiIdx] = replacement.id;
    } else {
      const bIdx = nextAiBench.indexOf(picked.id);
      if (bIdx !== -1) {
        nextAiBench[bIdx] = replacement.id;
      }
    }

    const nextClubs: Record<string, ClubState> = {
      ...clubs,
      [gamerClubId]: {
        ...gClub,
        startingXI: rawNextSlots
          .slice(0, 11)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
        bench: rawNextSlots
          .slice(11, 23)
          .map((s) => s.playerId)
          .filter((id): id is string => Boolean(id)),
      },
      [aiClub.id]: {
        ...aiClub,
        startingXI: nextAiXI,
        bench: nextAiBench,
      },
    };

    const nextPlayers: Record<string, Player> = {
      ...players,
      [picked.id]: {
        ...picked,
        currentClubId: gamerClubId,
      },
      [replacement.id]: {
        ...replacement,
        currentClubId: aiClub.id,
      },
    };

    const nextSlots = syncEmptyBenchSlotTargets(
      rawNextSlots,
      unlockedFormationIds,
      formations,
      nextPlayers
    );

    const log: DraftTransactionLog = {
      slotNumber: slot.slotIndex + 1,
      slotPos: slot.pos,
      sourceClubId: aiClub.id,
      sourceClubName: aiClub.name,
      isSelfClub: false,
      message: `${picked.name} (${picked.primaryPos}) bergabung <-> ${replacement.name} (${replacement.primaryPos}) mengisi posisinya di ${aiClub.name}.`,
    };

    const nextEmpty = nextSlots.find((s) => s.playerId === null);

    return {
      players: nextPlayers,
      clubs: nextClubs,
      draft: {
        ...draft,
        unassignedGamerOriginPool: nextPool,
        draftSlots: nextSlots,
        activeSlotIndex: nextEmpty ? nextEmpty.slotIndex : slotIndex,
        drawnClubIds: null,
        logs: [...draft.logs, log],
      },
    };
  };

  const handlePickPlayerForActiveSlot = (
    sourceClubId: string,
    playerId: string
  ) => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 5 ||
        !draft.drawnClubIds ||
        !draft.drawnClubIds.includes(sourceClubId)
      ) {
        return prev;
      }

      const activeSlot = draft.draftSlots[draft.activeSlotIndex];
      if (!activeSlot || activeSlot.playerId !== null) return prev;
      if (
        !activeSlot.isStarter &&
        sourceClubId !== gClub.id &&
        !prev.clubs[sourceClubId]?.bench.includes(playerId)
      ) {
        return prev;
      }

      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : draft.selectedFormationIds;

      const updated =
        sourceClubId === gClub.id
          ? applySelfPoolSelection(
              prev.players,
              prev.clubs,
              draft,
              gClub.id,
              draft.activeSlotIndex,
              playerId,
              unlockedFormIds,
              prev.formations
            )
          : applyAiClubSelection(
              prev.players,
              prev.clubs,
              draft,
              gClub.id,
              sourceClubId,
              draft.activeSlotIndex,
              playerId,
              unlockedFormIds,
              prev.formations
            );

      return {
        ...prev,
        players: updated.players,
        clubs: updated.clubs,
        draftState: updated.draft,
      };
    });
  };

  const handleAutoFillRemainingSlots = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const initialDraft = prev.draftState;
      if (!gClub || !initialDraft || initialDraft.stage !== 5) return prev;

      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : initialDraft.selectedFormationIds;

      let curDraft: NonNullable<GameState['draftState']> = initialDraft;
      let curPlayers = { ...prev.players };
      let curClubs = { ...prev.clubs };

      for (let i = 0; i < curDraft.draftSlots.length; i++) {
        const slot = curDraft.draftSlots[i];
        if (!slot || slot.playerId !== null) continue;

        const targetPos = slot.pos;

        const pair: [string, string] =
          slot.slotIndex === curDraft.activeSlotIndex && curDraft.drawnClubIds
            ? curDraft.drawnClubIds
            : drawTwoClubsFromAll20(
                curClubs,
                curPlayers,
                gClub.id,
                curDraft.unassignedGamerOriginPool
              );

        const candidates: Array<{
          sourceClubId: string;
          player: Player;
          projectedScore: number;
        }> = [];

        for (const cid of pair) {
          const isSelf = cid === gClub.id;
          // Slot 1-11: tampilkan seluruh 23 pemain klub AI; Slot 12-23: eliminasi 11 starter klub AI (hanya 12 bench)
          const poolPlayers = isSelf
            ? curDraft.unassignedGamerOriginPool
            : (slot.isStarter
                ? [...curClubs[cid].startingXI, ...curClubs[cid].bench]
                : curClubs[cid].bench
              )
                .map((id) => curPlayers[id])
                .filter((p): p is Player => Boolean(p));

          for (const p of poolPlayers) {
            const fitMult =
              p.primaryPos === targetPos
                ? 1.0
                : p.secondaryPos === targetPos
                  ? 0.9
                  : 0.6;
            const projectedScore = p.baseOvr * fitMult + (isSelf ? 0.25 : 0);
            candidates.push({ sourceClubId: cid, player: p, projectedScore });
          }
        }

        candidates.sort((a, b) => b.projectedScore - a.projectedScore);
        const best = candidates[0];
        if (!best) break;

        const res =
          best.sourceClubId === gClub.id
            ? applySelfPoolSelection(
                curPlayers,
                curClubs,
                curDraft,
                gClub.id,
                slot.slotIndex,
                best.player.id,
                unlockedFormIds,
                prev.formations
              )
            : applyAiClubSelection(
                curPlayers,
                curClubs,
                curDraft,
                gClub.id,
                best.sourceClubId,
                slot.slotIndex,
                best.player.id,
                unlockedFormIds,
                prev.formations
              );

        curPlayers = res.players;
        curClubs = res.clubs;
        curDraft = res.draft;
      }

      return {
        ...prev,
        players: curPlayers,
        clubs: curClubs,
        draftState: curDraft,
      };
    });
    notify('success', 'Seluruh slot kosong berhasil diisi secara otomatis.');
  };

  const handleCompleteDraft = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        gClub.startingXI.length !== 11 ||
        gClub.bench.length !== 12
      ) {
        return prev;
      }
      const nextPlayers = { ...prev.players };
      for (const leftover of draft.unassignedGamerOriginPool) {
        if (
          !gClub.startingXI.includes(leftover.id) &&
          !gClub.bench.includes(leftover.id)
        ) {
          delete nextPlayers[leftover.id];
        }
      }
      const defaultCaptains = pickDefaultClubCaptains(
        [...gClub.startingXI, ...gClub.bench],
        nextPlayers
      );
      const fixtures = generate38WeekSchedule(Object.keys(prev.clubs));
      return {
        ...prev,
        screen: 'DASHBOARD',
        currentWeek: 1,
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            captainId: defaultCaptains.captainId,
            viceCaptainId: defaultCaptains.viceCaptainId,
          },
        },
        players: nextPlayers,
        fixtures,
        lastWeekResults: [],
        lastWeekMediaDigest: null,
        draftState: null,
      };
    });
    notify(
      'success',
      'Musim 1 dimulai! Jadwal 38 pekan dirilis.'
    );
  };

  // ============================================================================
  // DASHBOARD TAB 1: TACTICS & SQUAD HANDLERS
  // ============================================================================

  const handleChangeFormation = (formationId: string) => {
    if (!gamerClub) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          formationId,
        },
      },
    }));
  };

  const handleChangeStrategy = (strategyId: string) => {
    if (!gamerClub) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          tacticId: strategyId,
        },
      },
    }));
  };

  const handleToggleSelectedFormation = (formationId: string) => {
    if (!gamerClub) return;
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club || !prev.formations[formationId]) return prev;
      const currentLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          club.selectedFormationIds && club.selectedFormationIds.length > 0
            ? club.selectedFormationIds
            : prev.unlockedFormationIds,
        selectedTacticIds:
          club.selectedTacticIds && club.selectedTacticIds.length > 0
            ? club.selectedTacticIds
            : prev.unlockedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: club.tacticId,
      });
      const currentIds = currentLoadout.selectedFormations.map((f) => f.id);
      if (currentIds.includes(formationId)) {
        // Jika sudah aktif dalam 3 pilihan, langsung jadikan formasi aktif
        return {
          ...prev,
          clubs: {
            ...prev.clubs,
            [club.id]: {
              ...club,
              formationId,
              selectedFormationIds: currentIds,
            },
          },
        };
      }
      // Ganti slot tertua agar selalu tepat 3 formasi terpilih
      const nextIds = [...currentIds.slice(1), formationId];
      const nextLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds: nextIds,
        selectedTacticIds: currentLoadout.selectedTactics.map((s) => s.id),
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: formationId,
        activeStrategyId: club.tacticId,
      });
      const finalFormIds = nextLoadout.selectedFormations.map((f) => f.id);
      return {
        ...prev,
        unlockedFormationIds: finalFormIds,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            formationId: nextLoadout.activeFormation.id,
            selectedFormationIds: finalFormIds,
          },
        },
      };
    });
  };

  const handleToggleSelectedStrategy = (strategyId: string) => {
    if (!gamerClub) return;
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club || !prev.strategies[strategyId]) return prev;
      const currentLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds:
          club.selectedFormationIds && club.selectedFormationIds.length > 0
            ? club.selectedFormationIds
            : prev.unlockedFormationIds,
        selectedTacticIds:
          club.selectedTacticIds && club.selectedTacticIds.length > 0
            ? club.selectedTacticIds
            : prev.unlockedStrategyIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: club.tacticId,
      });
      const currentIds = currentLoadout.selectedTactics.map((s) => s.id);
      if (currentIds.includes(strategyId)) {
        return {
          ...prev,
          clubs: {
            ...prev.clubs,
            [club.id]: {
              ...club,
              tacticId: strategyId,
              selectedTacticIds: currentIds,
            },
          },
        };
      }
      // Ganti slot tertua agar selalu tepat 2 taktik terpilih
      const nextIds = [...currentIds.slice(1), strategyId];
      const nextLoadout = validateSelectedTacticalLoadout({
        selectedFormationIds: currentLoadout.selectedFormations.map((f) => f.id),
        selectedTacticIds: nextIds,
        allFormations: Object.values(prev.formations),
        allStrategies: Object.values(prev.strategies),
        activeFormationId: club.formationId,
        activeStrategyId: strategyId,
      });
      const finalTacIds = nextLoadout.selectedTactics.map((s) => s.id);
      return {
        ...prev,
        unlockedStrategyIds: finalTacIds,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            tacticId: nextLoadout.activeStrategy.id,
            selectedTacticIds: finalTacIds,
          },
        },
      };
    });
  };

  const handleSetCaptain = (playerId: string) => {
    if (!gamerClub) return;
    const pName = state.players[playerId]?.name ?? 'Pemain';
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      if (club.captainId === playerId) return prev;
      const nextVice =
        club.viceCaptainId === playerId
          ? club.captainId && club.captainId !== playerId
            ? club.captainId
            : undefined
          : club.viceCaptainId;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            captainId: playerId,
            viceCaptainId: nextVice,
          },
        },
      };
    });
    notify('success', `${pName} ditunjuk sebagai Kapten (C) klub.`);
  };

  const handleSetViceCaptain = (playerId: string) => {
    if (!gamerClub) return;
    const pName = state.players[playerId]?.name ?? 'Pemain';
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      if (club.viceCaptainId === playerId) return prev;
      const nextCaptain =
        club.captainId === playerId
          ? club.viceCaptainId && club.viceCaptainId !== playerId
            ? club.viceCaptainId
            : undefined
          : club.captainId;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            captainId: nextCaptain,
            viceCaptainId: playerId,
          },
        },
      };
    });
    notify('success', `${pName} ditunjuk sebagai Wakil Kapten (VC) klub.`);
  };

  const handleSwapPlayers = (
    source: { list: 'startingXI' | 'bench'; index: number },
    target: { list: 'startingXI' | 'bench'; index: number }
  ) => {
    if (!gamerClub) return;
    const srcList =
      source.list === 'startingXI' ? gamerClub.startingXI : gamerClub.bench;
    const tgtList =
      target.list === 'startingXI' ? gamerClub.startingXI : gamerClub.bench;
    const srcId = srcList[source.index];
    const tgtId = tgtList[target.index];
    if (!srcId || !tgtId || srcId === tgtId) return;

    const playerEnteringXI =
      source.list === 'bench' && target.list === 'startingXI'
        ? state.players[srcId]
        : source.list === 'startingXI' && target.list === 'bench'
          ? state.players[tgtId]
          : null;

    if (playerEnteringXI) {
      const susp = getPlayerSuspendedRemaining(playerEnteringXI);
      const inj = getPlayerInjuredRemaining(playerEnteringXI);
      if (susp > 0 || inj > 0) {
        const reason =
          susp > 0 && inj > 0
            ? `Skorsing (${susp} Laga) & Cedera (${inj} Laga)`
            : susp > 0
              ? `Skorsing (${susp} Laga)`
              : `Cedera (${inj} Laga)`;
        notify(
          'error',
          `${playerEnteringXI.name} sedang ${reason} dan tidak dapat dipindahkan ke Starting XI.`
        );
        return;
      }
    }

    // Validasi aturan Two-Way jika pemain masuk ke daftar 18 pemain hari laga (XI atau 7 Bench)
    const twoWayCheckPairs: Array<{ pid: string; enteringMatchday: boolean }> = [
      {
        pid: srcId,
        enteringMatchday:
          target.list === 'startingXI' ||
          (target.list === 'bench' && target.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      },
      {
        pid: tgtId,
        enteringMatchday:
          source.list === 'startingXI' ||
          (source.list === 'bench' && source.index < CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
      },
    ];
    for (const pair of twoWayCheckPairs) {
      if (!pair.enteringMatchday) continue;
      const dp = activeCbaState?.roster.find((r) => r.id === pair.pid);
      if (dp?.contract.isTwoWay) {
        const twCheck = isTwoWayPlayerMatchdayEligible(dp);
        if (!twCheck.eligible) {
          notify(
            'error',
            twCheck.reason ??
              `${dp.name} tidak memenuhi syarat panggilan Two-Way.`
          );
          return;
        }
      }
    }

    const srcName = state.players[srcId]?.name ?? 'Pemain A';
    const tgtName = state.players[tgtId]?.name ?? 'Pemain B';

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = [...club.startingXI];
      const nextBench = [...club.bench];

      const getArr = (list: 'startingXI' | 'bench') =>
        list === 'startingXI' ? nextXI : nextBench;

      const srcArr = getArr(source.list);
      const tgtArr = getArr(target.list);
      if (
        source.index < 0 ||
        source.index >= srcArr.length ||
        target.index < 0 ||
        target.index >= tgtArr.length
      ) {
        return prev;
      }

      const temp = srcArr[source.index];
      srcArr[source.index] = tgtArr[target.index];
      tgtArr[target.index] = temp;

      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify('success', `Ditukar: ${srcName} ⇄ ${tgtName}`);
  };

  const handleAutoReplaceUnavailableStarters = () => {
    if (!gamerClub) return;
    const formation =
      state.formations[gamerClub.formationId] ??
      Object.values(state.formations)[0];

    const nextXI = [...gamerClub.startingXI];
    const nextBench = [...gamerClub.bench];
    const replacements: string[] = [];

    for (let xiIdx = 0; xiIdx < nextXI.length; xiIdx++) {
      const starterId = nextXI[xiIdx];
      const starter = state.players[starterId];
      if (!starter) continue;

      const susp = getPlayerSuspendedRemaining(starter);
      const inj = getPlayerInjuredRemaining(starter);
      if (susp === 0 && inj === 0) continue;

      const targetPos = formation?.slots[xiIdx]?.pos ?? starter.primaryPos;
      const targetLine = getPositionLine(targetPos);

      let bestBenchIdx = -1;
      let bestScore = -Infinity;

      for (let bIdx = 0; bIdx < nextBench.length; bIdx++) {
        const candId = nextBench[bIdx];
        const cand = state.players[candId];
        if (!cand) continue;
        if (
          getPlayerSuspendedRemaining(cand) > 0 ||
          getPlayerInjuredRemaining(cand) > 0
        ) {
          continue;
        }

        const posFitScore =
          cand.primaryPos === targetPos
            ? 40
            : cand.secondaryPos === targetPos
              ? 26
              : getPositionLine(cand.primaryPos) === targetLine
                ? 12
                : 0;
        const score = posFitScore + cand.baseOvr * 0.6 + cand.stamina * 0.28;
        if (score > bestScore) {
          bestScore = score;
          bestBenchIdx = bIdx;
        }
      }

      if (bestBenchIdx !== -1) {
        const readyId = nextBench[bestBenchIdx];
        const readyName = state.players[readyId]?.name ?? readyId;
        nextXI[xiIdx] = readyId;
        nextBench[bestBenchIdx] = starterId;
        replacements.push(`${starter.name} → ${readyName}`);
      }
    }

    if (replacements.length === 0) {
      notify(
        'error',
        'Tidak ditemukan pemain cadangan yang siap untuk menggantikan starter absen.'
      );
      return;
    }

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `Starter absen diganti otomatis: ${replacements.join(', ')}.`
    );
  };

  const handleAutoArrangeBestXI = () => {
    if (!gamerClub) return;
    const formation =
      state.formations[gamerClub.formationId] ??
      Object.values(state.formations)[0];
    if (!formation) return;

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const arranged = arrangeBestSymmetricClubSquad({
        club,
        players: prev.players,
        coaches: prev.coaches,
        formations: prev.formations,
        strategies: prev.strategies,
      });
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            startingXI: arranged.startingXI,
            bench: arranged.bench,
            captainId: arranged.captainId,
            viceCaptainId: arranged.viceCaptainId,
          },
        },
      };
    });

    notify(
      'success',
      `XI terbaik & kapten disusun otomatis (${formation.name}).`
    );
  };

  // ============================================================================
  // DASHBOARD TAB 2: SIMULATE MATCHWEEK
  // ============================================================================

  const handleSimulateCurrentWeek = () => {
    stadiumAudioEngine.unlockAudioContext();
    if (activeMatchdayBroadcast) return;
    const prev = state;
    const weekFixtures = prev.fixtures.filter(
      (f) => f.matchweek === prev.currentWeek && !f.played
    );
    if (weekFixtures.length === 0) return;

    const weekKey = getMatchweekCommitKey(prev.season, prev.currentWeek);
    const existingCommitted =
      prev.committedMatchweekKeys ??
      prev.leagueHistory.committedMatchweekKeys ??
      [];
    if (existingCommitted.includes(weekKey)) {
      return;
    }

    const gamerClubEntry = Object.values(prev.clubs).find((c) => c.isGamer);
    if (gamerClubEntry) {
      const eligibility = validateMatchdaySquadEligibility({
        club: gamerClubEntry,
        players: prev.players,
        coaches: prev.coaches,
        formations: prev.formations,
        strategies: prev.strategies,
      });
      if (!eligibility.isEligible) {
        const errorWarning = eligibility.warnings.find(
          (w) => w.severity === 'error'
        );
        notify(
          'error',
          errorWarning?.message ??
            'Starting XI masih memiliki pemain yang terkena skors atau cedera. Ganti terlebih dahulu sebelum bertanding.'
        );
        setActiveTab('LINEUP');
        return;
      }

      const activeSuspendedIds = clubAtmosphere.suspendedPlayerIds.filter(
        (pid) => Boolean(prev.players[pid]) && getPlayerSuspendedRemaining(prev.players[pid]) > 0
      );
      const complianceRoster = buildComplianceRosterForClub(
        gamerClubEntry,
        prev.players,
        activeCbaState?.roster
      );
      const lineupReport = validateLineupReadiness({
        startingXI: gamerClubEntry.startingXI
          .map((pid) => prev.players[pid])
          .filter((p): p is Player => Boolean(p))
          .map((p) => ({
            id: p.id,
            name: p.name,
            position: p.primaryPos,
            stamina: p.stamina,
            isInjured: getPlayerInjuredRemaining(p) > 0,
          })),
        atmosphere: {
          ...clubAtmosphere,
          suspendedPlayerIds: activeSuspendedIds,
        },
        roster: complianceRoster,
        matchdayBenchIds: gamerClubEntry.bench.slice(
          0,
          CBA_CONSTANTS.MATCHDAY_BENCH_MAX
        ),
      });
      if (!lineupReport.canKickoff) {
        notify('error', lineupReport.blockingErrors[0]);
        setActiveTab('LINEUP');
        return;
      }
      if (lineupReport.tacticalWarnings.length > 0) {
        notify('error', lineupReport.tacticalWarnings[0]);
      }
    }

    // Pastikan seluruh 19 klub AI mematuhi aturan 18–23 pemain utama + >=2 GK murni sebelum kickoff
    const leagueCompliance = ensureLeagueClubsSquadCompliance({
      clubs: prev.clubs,
      players: prev.players,
      season: prev.season,
    });
    const simPlayers = leagueCompliance.players;
    if (leagueCompliance.repairedClubIds.length > 0) {
      setState((curr) => ({
        ...curr,
        players: { ...curr.players, ...simPlayers },
      }));
    }

    const canPlayThisWeek: Record<string, boolean> = {};
    for (const [id, p] of Object.entries(simPlayers)) {
      canPlayThisWeek[id] =
        getPlayerInjuredRemaining(p) === 0 &&
        getPlayerSuspendedRemaining(p) === 0;
    }

    const nextClubs: Record<string, ClubState> = {};
    for (const c of Object.values(leagueCompliance.clubs)) {
      const cloned: ClubState = {
        ...c,
        startingXI: [...c.startingXI],
        bench: [...c.bench],
        reserveIds: c.reserveIds ? [...c.reserveIds] : [],
        tacticExposureScore: { ...(c.tacticExposureScore ?? {}) },
        stats: { ...c.stats },
        recentForm: c.recentForm ? [...c.recentForm] : [],
      };
      if (!cloned.isGamer) {
        const sanitized = autoSanitizeAiMatchdaySquad({
          club: cloned,
          players: simPlayers,
          coaches: prev.coaches,
          formations: prev.formations,
          strategies: prev.strategies,
        });
        nextClubs[c.id] = sanitized.club;
      } else {
        nextClubs[c.id] = cloned;
      }
    }

    const allFormationIds = Object.keys(prev.formations);
    const allStrategyIds = Object.keys(prev.strategies);

    const buildClubSetup = (club: ClubState, isHomeMatch: boolean) => {
      if (!club.isGamer) {
        return buildClubSetupForMatch({
          club,
          players: simPlayers,
          coaches: prev.coaches,
          formations: prev.formations,
          strategies: prev.strategies,
          canPlayThisWeek,
          preserveClubTactics: true,
        });
      }
      const boundedMult = computeBoundedAtmosphereMultiplier({
        atmosphere: clubAtmosphere,
        isHomeMatch,
      });
      const moraleShift = Math.round((boundedMult - 1) * 100);
      const adjustedPlayers: Record<string, Player> = { ...simPlayers };
      if (moraleShift !== 0) {
        for (const pid of club.startingXI) {
          const p = adjustedPlayers[pid];
          if (!p) continue;
          adjustedPlayers[pid] = {
            ...p,
            morale: Math.max(10, Math.min(100, (p.morale ?? 70) + moraleShift)),
          };
        }
      }
      return buildClubSetupForMatch({
        club,
        players: adjustedPlayers,
        coaches: prev.coaches,
        formations: prev.formations,
        strategies: prev.strategies,
        canPlayThisWeek,
        preserveClubTactics: false,
      });
    };

    const weekResults: MatchSimulationResult[] = [];
    const seasonHeadToHead =
      prev.leagueHistory.headToHeadHistory &&
      prev.leagueHistory.headToHeadHistory.length > 0
        ? prev.leagueHistory.headToHeadHistory
        : extractSeasonHeadToHeadFromFixtures(prev.fixtures, leagueCompliance.clubs);
    const mergedAllTimeHeadToHead = mergeAllTimeHeadToHeadMaps(
      readAllTimeHeadToHeadStorage(),
      prev.leagueHistory.allTimeHeadToHead
    );
    const playerSeasonContexts = buildPlayerSeasonContextMap(
      nextClubs,
      simPlayers
    );

    for (const fix of weekFixtures) {
      const homeClub = nextClubs[fix.homeClubId];
      const awayClub = nextClubs[fix.awayClubId];
      if (!homeClub || !awayClub) continue;

      const homeSetup = buildClubSetup(homeClub, true);
      const awaySetup = buildClubSetup(awayClub, false);

      const allTimeRecord =
        mergedAllTimeHeadToHead[getCanonicalPairKey(homeClub.id, awayClub.id)];
      const headToHeadEval = evaluateSeasonHeadToHead(
        homeClub.id,
        homeClub.name,
        awayClub.id,
        awayClub.name,
        seasonHeadToHead,
        allTimeRecord
      );
      const res = simulateQuantumMatch(
        homeSetup,
        awaySetup,
        prev.quantumMatrix,
        seasonHeadToHead,
        allTimeRecord,
        playerSeasonContexts
      );
      if (headToHeadEval.allTimeRecord && !res.headToHead.allTimeRecord) {
        res.headToHead.allTimeRecord = headToHeadEval.allTimeRecord;
      }
      weekResults.push(res);
    }

    const commitBundle = (
      bundle: ActiveMatchdayBroadcast,
      baseState: GameState
    ): GameState => {
      const commitResult = commitMatchweekResultsToSeason({
        season: bundle.season,
        matchweek: bundle.matchweek,
        clubs: bundle.preCommitClubs,
        players: baseState.players,
        coaches: baseState.coaches,
        fixtures: baseState.fixtures,
        weekResults: bundle.weekResults,
        leagueHistory: {
          ...baseState.leagueHistory,
          allTimeHeadToHead: bundle.mergedAllTimeHeadToHead,
        },
        allFormationIds: bundle.allFormationIds,
        allStrategyIds: bundle.allStrategyIds,
        committedMatchweekKeys: baseState.committedMatchweekKeys,
        formations: baseState.formations,
        strategies: baseState.strategies,
        pitchAndWeather:
          bundle.pitchAndWeather ?? bundle.gamerResult?.pitchAndWeather,
      });

      writeAllTimeHeadToHeadStorage(
        commitResult.leagueHistory.allTimeHeadToHead ??
          bundle.mergedAllTimeHeadToHead
      );

      const nextWeek = bundle.matchweek < 38 ? bundle.matchweek + 1 : 38;

      const nextState: GameState = {
        ...baseState,
        currentWeek: nextWeek,
        clubs: commitResult.clubs,
        coaches: commitResult.coaches,
        players: commitResult.players,
        fixtures: commitResult.fixtures,
        lastWeekResults: bundle.weekResults,
        lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
        leagueHistory: commitResult.leagueHistory,
        committedMatchweekKeys: commitResult.committedMatchweekKeys,
      };

      writeSaveSlot(AUTOSAVE_KEY, 0, nextState);
      setSaveSummaries(readAllSaveSlotSummaries());
      return nextState;
    };

    const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
    const gamerResult =
      (gClub
        ? weekResults.find(
            (r) => r.homeClubId === gClub.id || r.awayClubId === gClub.id
          )
        : undefined) ?? weekResults[0];

    const draftBroadcast: ActiveMatchdayBroadcast = {
      matchweek: prev.currentWeek,
      season: prev.season,
      gamerClubId: gClub?.id ?? '',
      gamerResult,
      weekResults,
      preCommitClubs: nextClubs,
      preMatchPlayers: simPlayers,
      mergedAllTimeHeadToHead,
      allFormationIds,
      allStrategyIds,
      pitchAndWeather: gamerResult?.pitchAndWeather,
      committed: false,
    };

    if (gamerResult) {
      // Anti-spoiler: jangan ubah state papan skor / klasemen selama Fase 1 & 2 berlangsung
      setLifecyclePhase('JALANNYA_PERTANDINGAN');
      setActiveMatchdayBroadcast(draftBroadcast);
    } else {
      const committedState = commitBundle(draftBroadcast, prev);
      setState(committedState);
      setLifecyclePhase('PERSIAPAN_LINEUP');
    }
  };

  const commitActiveBroadcastAtomic = () => {
    if (!activeMatchdayBroadcast || activeMatchdayBroadcast.committed) return;
    const bundle = activeMatchdayBroadcast;

    const preCommitWithLatestFinances: Record<string, ClubState> = {
      ...bundle.preCommitClubs,
    };
    const gamerPre = preCommitWithLatestFinances[bundle.gamerClubId];
    if (gamerPre) {
      preCommitWithLatestFinances[bundle.gamerClubId] = {
        ...gamerPre,
        finances: activeCbaState?.finances ?? gamerPre.finances,
        atmosphere: { ...clubAtmosphere },
      };
    }

    const commitResult = commitMatchweekResultsToSeason({
      season: bundle.season,
      matchweek: bundle.matchweek,
      clubs: preCommitWithLatestFinances,
      players: { ...bundle.preMatchPlayers, ...state.players },
      coaches: state.coaches,
      fixtures: state.fixtures,
      weekResults: bundle.weekResults,
      leagueHistory: {
        ...state.leagueHistory,
        allTimeHeadToHead: bundle.mergedAllTimeHeadToHead,
      },
      allFormationIds: bundle.allFormationIds,
      allStrategyIds: bundle.allStrategyIds,
      committedMatchweekKeys: state.committedMatchweekKeys,
      formations: state.formations,
      strategies: state.strategies,
      pitchAndWeather:
        bundle.pitchAndWeather ?? bundle.gamerResult?.pitchAndWeather,
    });

    writeAllTimeHeadToHeadStorage(
      commitResult.leagueHistory.allTimeHeadToHead ??
        bundle.mergedAllTimeHeadToHead
    );

    const preCommitGamerClub = bundle.preCommitClubs[bundle.gamerClubId];
    const gamerMatchday18Ids = preCommitGamerClub
      ? [
          ...preCommitGamerClub.startingXI.slice(0, 11),
          ...preCommitGamerClub.bench.slice(0, CBA_CONSTANTS.MATCHDAY_BENCH_MAX),
        ]
      : [];
    const twoWayCallUpAudit = activeCbaState
      ? recordTwoWayMatchdayAppearances({
          roster: activeCbaState.roster,
          matchdayPlayerIds: gamerMatchday18Ids,
        })
      : null;

    const committedGamerFinances =
      commitResult.clubs[bundle.gamerClubId]?.finances;

    updateGamerCba((prev) => {
      const twRes = recordTwoWayMatchdayAppearances({
        roster: prev.roster,
        matchdayPlayerIds: gamerMatchday18Ids,
      });
      const updatedFin = committedGamerFinances
        ? ensureExtendedClubFinances({
            ...prev.finances,
            treasuryCash: committedGamerFinances.treasuryCash,
            seasonTicketRevenue: committedGamerFinances.seasonTicketRevenue,
            seasonCommercialRevenue:
              committedGamerFinances.seasonCommercialRevenue,
            seasonPrizeAndTaxShare:
              committedGamerFinances.seasonPrizeAndTaxShare,
            ledgerHistory: committedGamerFinances.ledgerHistory,
          })
        : prev.finances;
      return {
        ...prev,
        roster: twRes.updatedRoster,
        finances: updatedFin,
      };
    });

    const syncedPlayers = { ...commitResult.players };
    if (twoWayCallUpAudit && twoWayCallUpAudit.incrementedPlayerIds.length > 0) {
      for (const pid of twoWayCallUpAudit.incrementedPlayerIds) {
        const dp = twoWayCallUpAudit.updatedRoster.find((x) => x.id === pid);
        if (dp && syncedPlayers[pid]) {
          syncedPlayers[pid] = {
            ...syncedPlayers[pid],
            contract: { ...dp.contract },
          };
        }
      }
    }

    const syncedClubs = { ...commitResult.clubs };
    const targetGamerClub = syncedClubs[bundle.gamerClubId];
    if (targetGamerClub) {
      syncedClubs[bundle.gamerClubId] = {
        ...targetGamerClub,
        atmosphere: { ...clubAtmosphere },
      };
    }

    const nextWeek = bundle.matchweek < 38 ? bundle.matchweek + 1 : 38;
    const nextState: GameState = {
      ...state,
      currentWeek: nextWeek,
      clubs: syncedClubs,
      coaches: commitResult.coaches,
      players: syncedPlayers,
      fixtures: commitResult.fixtures,
      lastWeekResults: bundle.weekResults,
      lastWeekMediaDigest: commitResult.weeklyMediaDigest ?? null,
      leagueHistory: commitResult.leagueHistory,
      committedMatchweekKeys: commitResult.committedMatchweekKeys,
    };

    setState(nextState);
    writeSaveSlot(AUTOSAVE_KEY, 0, nextState);
    setSaveSummaries(readAllSaveSlotSummaries());
    setActiveMatchdayBroadcast((curr) =>
      curr && curr.matchweek === bundle.matchweek
        ? {
            ...curr,
            committed: true,
            weeklyMediaDigest: commitResult.weeklyMediaDigest,
            triggeredQuantumEvents: commitResult.triggeredQuantumEvents,
          }
        : curr
    );
  };

  const handleEnterBroadcastPostMatch = () => {
    setLifecyclePhase('HASIL_DAN_KLASEMEN');
    commitActiveBroadcastAtomic();
  };

  const handleEnterBroadcastMediaPhase = () => {
    setLifecyclePhase('PEMBERITAAN_MEDIA');
  };

  const handleCommitAtmosphere = (
    nextAtmosphere: ClubAtmosphereState,
    _selectedOption: PressConferenceOption
  ) => {
    const safeNext = ensureClubAtmosphereState(nextAtmosphere);
    setClubAtmosphere(safeNext);
    offlineSaveStorage.save(CLUB_ATMOSPHERE_STORAGE_KEY, safeNext);
  };

  const handleCompleteMatchdayBroadcast = () => {
    if (!activeMatchdayBroadcast) return;
    const { matchweek, committed } = activeMatchdayBroadcast;
    if (!committed) {
      commitActiveBroadcastAtomic();
    }
    const ticketEarned = calculateMatchTicketRevenue({
      isHomeMatch:
        activeMatchdayBroadcast.gamerResult?.homeClubId ===
        activeMatchdayBroadcast.gamerClubId,
      supporterMood: clubAtmosphere.supporterMood,
    });
    setActiveMatchdayBroadcast(null);
    setLifecyclePhase('PERSIAPAN_LINEUP');
    notify(
      'success',
      `Pekan ${matchweek} selesai! Klasemen diperbarui & Kas Klub +€${ticketEarned.toFixed(2)}M (${
        activeMatchdayBroadcast.gamerResult?.homeClubId ===
        activeMatchdayBroadcast.gamerClubId
          ? 'tiket kandang'
          : 'bagian tandang'
      }).`
    );
  };

  // ============================================================================
  // FRONT OFFICE (CBA SALARY CAP, KONTRAK, DRAFT POOL, FREE AGENCY, TRADE)
  // ============================================================================

  const toSimPlayer = (dp: DynastyPlayer, clubId: string): Player => {
    const existing = state.players[dp.id];
    if (existing) {
      return enrichPlayerBaselineFields({
        ...existing,
        currentClubId: clubId,
        baseOvr: dp.overall,
        overall: dp.overall,
        potential: dp.potential ?? existing.potential,
        age: dp.age,
        contract: { ...dp.contract },
      }) as Player;
    }
    const pos = dp.position as PositionCode;
    return enrichPlayerBaselineFields({
      id: dp.id,
      name: dp.name,
      age: dp.age,
      nationality: 'International',
      originClubId: clubId,
      currentClubId: clubId,
      primaryPos: pos,
      primaryPosition: pos,
      secondaryPos: null,
      secondaryPositions: [],
      baseOvr: dp.overall,
      overall: dp.overall,
      potential: dp.potential,
      form: 75,
      stamina: dp.stamina,
      yellowCards: 0,
      yellowCardsAccumulated: 0,
      suspendedWeeks: 0,
      suspendedMatchesRemaining: 0,
      injuryWeeks: 0,
      injuredMatchesRemaining: 0,
      injuryMatchesRemaining: 0,
      contract: { ...dp.contract },
      seasonApps: 0,
      seasonGoals: 0,
      seasonAssists: 0,
      seasonCleanSheets: 0,
      seasonConceded: 0,
      seasonSaves: 0,
      seasonKeyDuelsWon: 0,
      seasonMotmCount: 0,
      seasonRedCards: 0,
      seasonH2hDeltaSum: 0,
      seasonRatingSum: 0,
      careerAwards: {
        goldenBoot: 0,
        playmaker: 0,
        goldenGlove: 0,
        ballonDor: 0,
      },
      weeksAtClub: dp.contract.yearsWithClub * 38,
    }) as Player;
  };

  const handleExtendContract = (
    playerId: string,
    offeredSalary: number,
    years: number
  ) => {
    if (!activeCbaState) return;
    const player = activeCbaState.roster.find((p) => p.id === playerId);
    if (!player) return;

    const cleanSalary = Math.round(offeredSalary * 100) / 100;
    const maxAllowed = calculateMaxAllowedSalary(player.contract.yearsWithClub);
    if (!Number.isFinite(cleanSalary) || cleanSalary <= 0) {
      notify('error', 'Nominal gaji harus lebih besar dari €0M.');
      return;
    }
    if (cleanSalary > maxAllowed) {
      notify(
        'error',
        `Gaji melebihi batas maksimum CBA (€${maxAllowed.toFixed(2)}M).`
      );
      return;
    }

    const isBird = player.contract.yearsWithClub >= 2;
    const validation = validateContractSigning({
      roster: activeCbaState.roster.filter((p) => p.id !== playerId),
      finances: activeCbaState.finances,
      offeredSalary: cleanSalary,
      isBirdRightsExtension: isBird,
      isTwoWaySigning: false,
    });

    if (!validation.allowed || !validation.methodUsed) {
      notify('error', validation.reason || 'Perpanjangan kontrak ditolak CBA.');
      return;
    }

    const solvencyCheck = checkFinancialSolvencyAndApron({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      additionalAnnualSalary: Math.max(
        0,
        cleanSalary - player.contract.annualSalary
      ),
    });
    if (!solvencyCheck.allowed) {
      notify(
        'error',
        solvencyCheck.warning || 'Kas klub tidak mencukupi untuk beban Luxury Tax.'
      );
      return;
    }

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.map((p) =>
        p.id === playerId
          ? {
              ...p,
              contract: {
                ...p.contract,
                annualSalary: cleanSalary,
                yearsRemaining: years,
                contractType:
                  cleanSalary >= maxAllowed * 0.95
                    ? 'MAX_CONTRACT'
                    : validation.methodUsed || 'STANDARD',
                hasTeamOption: false,
                isTwoWay: false,
              },
            }
          : p
      ),
      finances: {
        ...prev.finances,
        mleRemaining:
          validation.methodUsed === 'MID_LEVEL_EXCEPTION'
            ? Math.max(0, Math.round((prev.finances.mleRemaining - cleanSalary) * 100) / 100)
            : prev.finances.mleRemaining,
      },
    }));

    notify(
      'success',
      `Kontrak ${player.name} diperpanjang ${years} tahun (€${cleanSalary.toFixed(2)}M/thn${isBird ? ', Bird Rights' : ''}).`
    );
  };

  const handleWaivePlayer = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const target = activeCbaState.roster.find((p) => p.id === playerId);
    if (!target) return;

    const deadCapAdd = target.contract.isTwoWay
      ? 0
      : Math.round(target.contract.annualSalary * 0.5 * 100) / 100;

    updateGamerCba((prev) => ({
      ...prev,
      roster: prev.roster.filter((p) => p.id !== playerId),
      finances: {
        ...prev.finances,
        deadCapPenalty:
          Math.round((prev.finances.deadCapPenalty + deadCapAdd) * 100) / 100,
      },
    }));

    // Sinkronkan penghapusan dari skuad klub aktif
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = club.startingXI.filter((id) => id !== playerId);
      const nextBench = club.bench.filter((id) => id !== playerId);
      if (nextXI.length < 11 && nextBench.length > 0) {
        const promoted = nextBench.shift()!;
        nextXI.push(promoted);
      }
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `${target.name} dilepas (Waive). Dead Cap bertambah €${deadCapAdd.toFixed(2)}M.`
    );
  };

  const handlePromoteTwoWay = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const res = promoteTwoWayToMainRoster({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      playerId,
    });
    if (!res.allowed || !res.promotedPlayer) {
      notify('error', res.reason ?? 'Gagal mempromosikan pemain Two-Way.');
      return;
    }

    const promoted = res.promotedPlayer;
    updateGamerCba((prev) => {
      const next = promoteTwoWayToMainRoster({
        roster: prev.roster,
        finances: prev.finances,
        playerId,
      });
      return next.allowed
        ? { ...prev, roster: next.updatedRoster }
        : prev;
    });

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextPlayers = {
        ...prev.players,
        [playerId]: toSimPlayer(promoted, gamerClub.id),
      };
      const alreadyIn =
        club.startingXI.includes(playerId) || club.bench.includes(playerId);
      return {
        ...prev,
        players: nextPlayers,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: alreadyIn ? club.bench : [...club.bench, playerId],
          },
        },
      };
    });

    notify(
      'success',
      `${promoted.name} dipromosikan dari Akademi Two-Way ke Skuad Utama (€${promoted.contract.annualSalary.toFixed(2)}M/thn)!`
    );
  };

  const handleCallUpTwoWayToMatchday = (playerId: string) => {
    if (!activeCbaState || !gamerClub) return;
    const tw = activeCbaState.roster.find(
      (p) => p.id === playerId && p.contract.isTwoWay
    );
    if (!tw) return;
    const check = isTwoWayPlayerMatchdayEligible(tw);
    if (!check.eligible) {
      notify(
        'error',
        check.reason ?? `${tw.name} tidak dapat dipanggil ke daftar 18 pemain laga.`
      );
      return;
    }

    const simPlayer = toSimPlayer(tw, gamerClub.id);
    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = club.startingXI.filter((id) => id !== playerId);
      const nextBench = club.bench.filter((id) => id !== playerId);
      const insertAt = Math.min(
        CBA_CONSTANTS.MATCHDAY_BENCH_MAX - 1,
        nextBench.length
      );
      nextBench.splice(insertAt, 0, playerId);
      return {
        ...prev,
        players: {
          ...prev.players,
          [playerId]: simPlayer,
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI.length === club.startingXI.length ? nextXI : club.startingXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `${tw.name} dipanggil ke 7 Pemain Cadangan Hari Laga (Sisa kuota: ${check.remainingCallUps}/12 laga).`
    );
  };

  const handleRecallTwoWayFromMatchday = (playerId: string) => {
    if (!gamerClub) return;
    const playerName =
      state.players[playerId]?.name ??
      activeCbaState?.roster.find((p) => p.id === playerId)?.name ??
      'Pemain Two-Way';

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      const nextXI = [...club.startingXI];
      const nextBench = club.bench.filter((id) => id !== playerId);

      const xiIdx = nextXI.indexOf(playerId);
      if (xiIdx !== -1) {
        const replacementIdx = nextBench.findIndex((id) => {
          const p = prev.players[id];
          return (
            p &&
            !p.contract?.isTwoWay &&
            getPlayerSuspendedRemaining(p) === 0 &&
            getPlayerInjuredRemaining(p) === 0
          );
        });
        if (replacementIdx !== -1) {
          nextXI[xiIdx] = nextBench[replacementIdx];
          nextBench.splice(replacementIdx, 1);
        } else {
          nextXI.splice(xiIdx, 1);
        }
      }

      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            startingXI: nextXI,
            bench: nextBench,
          },
        },
      };
    });

    notify(
      'success',
      `${playerName} dikembalikan ke slot Akademi Two-Way (di luar 18 pemain hari laga).`
    );
  };

  const handleDraftProspect = (prospect: DraftProspect) => {
    if (!activeCbaState || !gamerClub) return;
    if (activeCbaState.draftedIds.includes(prospect.id)) {
      notify('error', `${prospect.name} sudah direkrut.`);
      return;
    }
    const status = evaluateClubCapStatus(
      activeCbaState.roster,
      activeCbaState.finances
    );
    if (status.activeRosterCount >= CBA_CONSTANTS.ROSTER_MAX) {
      notify(
        'error',
        `Skuad utama penuh (${CBA_CONSTANTS.ROSTER_MAX}/${CBA_CONSTANTS.ROSTER_MAX}).`
      );
      return;
    }
    const pickIdx = activeCbaState.finances.draftPicks.findIndex(
      (pick) => pick.round === prospect.projectedRound
    );
    const chosenIdx =
      pickIdx >= 0
        ? pickIdx
        : activeCbaState.finances.draftPicks.length > 0
          ? 0
          : -1;
    if (chosenIdx < 0) {
      notify('error', 'Draft Pick klub musim ini sudah habis.');
      return;
    }

    const { updatedRoster, draftedPlayer } = draftProspectToRoster({
      prospect,
      roster: activeCbaState.roster,
    });

    updateGamerCba((prev) => ({
      ...prev,
      roster: updatedRoster,
      draftedIds: [...prev.draftedIds, prospect.id],
      finances: {
        ...prev.finances,
        draftPicks: prev.finances.draftPicks.filter((_, i) => i !== chosenIdx),
      },
    }));

    setState((prev) => {
      const club = prev.clubs[gamerClub.id];
      if (!club) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [draftedPlayer.id]: toSimPlayer(draftedPlayer, gamerClub.id),
        },
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...club,
            bench: [...club.bench, draftedPlayer.id],
          },
        },
      };
    });

    notify(
      'success',
      `${draftedPlayer.name} (${draftedPlayer.position}, OVR ${draftedPlayer.overall}) resmi didraft dengan kontrak Rookie Scale!`
    );
  };

  const handleSignFreeAgent = (
    fa: DynastyPlayer,
    offeredSalary: number,
    years: number,
    asTwoWay = false
  ) => {
    if (!activeCbaState || !gamerClub) return;
    const validation = validateContractSigning({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      offeredSalary,
      isBirdRightsExtension: false,
      isTwoWaySigning: asTwoWay,
      candidateAge: fa.age,
    });
    if (!validation.allowed || !validation.methodUsed) {
      notify('error', validation.reason || 'Perekrutan Free Agent ditolak CBA.');
      return;
    }

    if (!asTwoWay) {
      const solvencyCheck = checkFinancialSolvencyAndApron({
        roster: activeCbaState.roster,
        finances: activeCbaState.finances,
        additionalAnnualSalary: offeredSalary,
      });
      if (!solvencyCheck.allowed) {
        notify(
          'error',
          solvencyCheck.warning ||
            'Kas klub terlalu tipis untuk menanggung beban Luxury Tax.'
        );
        return;
      }
    }

    const signed: DynastyPlayer = {
      ...fa,
      contract: {
        annualSalary: asTwoWay ? CBA_CONSTANTS.TWO_WAY_SALARY : offeredSalary,
        yearsRemaining: years,
        contractType: validation.methodUsed,
        yearsWithClub: 0,
        hasTeamOption: false,
        isTwoWay: asTwoWay,
        twoWayCallUpsUsed: 0,
      },
    };

    updateGamerCba((prev) => ({
      ...prev,
      roster: [...prev.roster, signed],
      freeAgentPool: prev.freeAgentPool.filter((p) => p.id !== fa.id),
      finances: {
        ...prev.finances,
        mleRemaining:
          validation.methodUsed === 'MID_LEVEL_EXCEPTION'
            ? Math.max(
                0,
                Math.round(
                  (prev.finances.mleRemaining - offeredSalary) * 100
                ) / 100
              )
            : prev.finances.mleRemaining,
      },
    }));

    if (!asTwoWay) {
      setState((prev) => {
        const club = prev.clubs[gamerClub.id];
        if (!club) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [signed.id]: toSimPlayer(signed, gamerClub.id),
          },
          clubs: {
            ...prev.clubs,
            [gamerClub.id]: {
              ...club,
              bench: [...club.bench, signed.id],
            },
          },
        };
      });
    }

    notify(
      'success',
      `${signed.name} resmi bergabung (${validation.methodUsed.replace(/_/g, ' ')}, €${signed.contract.annualSalary.toFixed(2)}M/thn)!`
    );
  };

  const handleExecuteCbaTrade = (params: {
    partnerClubId: string;
    outgoingPlayers: DynastyPlayer[];
    incomingPlayers: DynastyPlayer[];
    outgoingPickIds: string[];
  }) => {
    if (!activeCbaState || !gamerClub) return;
    const status = evaluateClubCapStatus(
      activeCbaState.roster,
      activeCbaState.finances
    );
    const check = evaluateTradeProposal({
      userCapStatus: status,
      outgoingPlayers: params.outgoingPlayers,
      incomingPlayers: params.incomingPlayers,
      draftPicks: activeCbaState.finances.draftPicks,
      currentSeasonYear: activeCbaState.seasonYear,
    });
    if (!check.isLegal) {
      notify('error', check.reason);
      return;
    }

    const outIds = new Set(params.outgoingPlayers.map((p) => p.id));
    const inIds = new Set(params.incomingPlayers.map((p) => p.id));
    const nextStandardCount =
      activeCbaState.roster.filter(
        (p) => !p.contract.isTwoWay && !outIds.has(p.id)
      ).length + params.incomingPlayers.length;

    if (nextStandardCount > CBA_CONSTANTS.ROSTER_MAX) {
      notify(
        'error',
        `Trade membuat skuad melebihi ${CBA_CONSTANTS.ROSTER_MAX} pemain (${nextStandardCount}).`
      );
      return;
    }

    updateGamerCba((prev) => {
      const basePicks = check.updatedDraftPicks ?? prev.finances.draftPicks;
      return {
        ...prev,
        roster: [
          ...prev.roster.filter((p) => !outIds.has(p.id)),
          ...params.incomingPlayers.map((p) => ({
            ...p,
            contract: { ...p.contract, yearsWithClub: 0 },
          })),
        ],
        finances: {
          ...prev.finances,
          draftPicks: basePicks.filter(
            (pick) => !params.outgoingPickIds.includes(pick.id)
          ),
          secondApronPickFrozen: Boolean(
            prev.finances.secondApronPickFrozen || check.freezeNextFirstRoundPick
          ),
        },
      };
    });

    setState((prev) => {
      const gClub = prev.clubs[gamerClub.id];
      const pClub = prev.clubs[params.partnerClubId];
      if (!gClub || !pClub) return prev;
      const nextPlayers = { ...prev.players };
      for (const id of outIds) {
        if (nextPlayers[id]) {
          nextPlayers[id] = {
            ...nextPlayers[id],
            currentClubId: params.partnerClubId,
            weeksAtClub: 0,
          };
        }
      }
      for (const id of inIds) {
        if (nextPlayers[id]) {
          nextPlayers[id] = {
            ...nextPlayers[id],
            currentClubId: gamerClub.id,
            weeksAtClub: 0,
          };
        }
      }

      const gAll = [
        ...gClub.startingXI.filter((id) => !outIds.has(id)),
        ...gClub.bench.filter((id) => !outIds.has(id)),
        ...Array.from(inIds),
      ];
      const pAll = [
        ...pClub.startingXI.filter((id) => !inIds.has(id)),
        ...pClub.bench.filter((id) => !inIds.has(id)),
        ...Array.from(outIds),
      ];

      return {
        ...prev,
        players: nextPlayers,
        clubs: {
          ...prev.clubs,
          [gamerClub.id]: {
            ...gClub,
            startingXI: gAll.slice(0, 11),
            bench: gAll.slice(11),
          },
          [params.partnerClubId]: {
            ...pClub,
            startingXI: pAll.slice(0, 11),
            bench: pAll.slice(11),
          },
        },
      };
    });

    notify(
      'success',
      `Trade selesai bersama ${state.clubs[params.partnerClubId]?.name ?? 'klub AI'}!`
    );
  };

  const handleResolveTeamOption = (playerId: string, exercise: boolean) => {
    if (!activeCbaState) return;
    const target = activeCbaState.pendingTeamOptions.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    updateGamerCba((prev) => ({
      ...prev,
      pendingTeamOptions: prev.pendingTeamOptions.filter(
        (p) => p.id !== playerId
      ),
      roster: exercise
        ? [
            ...prev.roster,
            {
              ...target,
              contract: {
                ...target.contract,
                yearsRemaining: 1,
                hasTeamOption: false,
              },
            },
          ]
        : prev.roster,
    }));
    notify(
      'success',
      exercise
        ? `Opsi tim ${target.name} diaktifkan (+1 musim).`
        : `Opsi tim ${target.name} dilepas.`
    );
  };

  const handleResignExpiredFa = (playerId: string) => {
    if (!activeCbaState) return;
    const target = activeCbaState.pendingFreeAgents.find(
      (p) => p.id === playerId
    );
    if (!target) return;
    const fair = estimateFairMarketSalary({
      overall: target.overall,
      age: target.age,
      yearsWithClub: target.contract.yearsWithClub,
    });
    const isBird = target.contract.yearsWithClub >= 2;
    const check = validateContractSigning({
      roster: activeCbaState.roster,
      finances: activeCbaState.finances,
      offeredSalary: fair,
      isBirdRightsExtension: isBird,
    });
    if (!check.allowed) {
      notify('error', check.reason || 'Kontrak baru ditolak CBA.');
      return;
    }
    updateGamerCba((prev) => ({
      ...prev,
      pendingFreeAgents: prev.pendingFreeAgents.filter(
        (p) => p.id !== playerId
      ),
      roster: [
        ...prev.roster,
        {
          ...target,
          contract: {
            ...target.contract,
            annualSalary: fair,
            yearsRemaining: 2,
            contractType: check.methodUsed || 'STANDARD',
            hasTeamOption: false,
          },
        },
      ],
    }));
    notify(
      'success',
      `${target.name} memperpanjang kontrak 2 musim (€${fair.toFixed(2)}M/thn${isBird ? ', Bird Rights' : ''}).`
    );
  };

  const handleDismissExpiredFa = (playerId: string) => {
    updateGamerCba((prev) => ({
      ...prev,
      pendingFreeAgents: prev.pendingFreeAgents.filter(
        (p) => p.id !== playerId
      ),
    }));
  };

  const handleResetCbaFromSquad = () => {
    if (!gamerClub) return;
    const fresh = seedClubCbaState(gamerClub, state.players, state.season);
    setCbaStore((prev) => {
      const next = { ...prev, [gamerClub.id]: fresh };
      offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, next);
      return next;
    });
    notify('success', 'Kontrak & Salary Cap disinkronkan ulang dari skuad.');
  };

  // ============================================================================
  // SCREEN 4: OFFSEASON HANDLERS (SIKLUS CBA AKHIR PEKAN 38)
  // ============================================================================

  const handleEnterOffseason = () => {
    const prep = prepareOffseasonTransition(
      state.season,
      state.players,
      state.clubs,
      state.coaches,
      state.leagueHistory,
      state.fixtures,
      activeCbaState
        ? {
            roster: activeCbaState.roster,
            finances: activeCbaState.finances,
          }
        : undefined
    );

    if (gamerClub && activeCbaState) {
      const cbaResult = advanceRosterToNewSeason({
        roster: activeCbaState.roster,
        finances: activeCbaState.finances,
        seasonPrizeAndTicketRevenue: prep.seasonRevenueEstimate,
      });
      const nextYear = prep.newSeasonNumber;
      const freezeNewRound1 = Boolean(cbaResult.nextFinances.secondApronPickFrozen);
      const nextSeasonPicks = createDefaultDraftPicks(gamerClub, nextYear).map(
        (pk) =>
          freezeNewRound1 && pk.round === 1
            ? { ...pk, frozenToEndOfRound: true }
            : pk
      );
      const nextFinancesForClub = {
        ...cbaResult.nextFinances,
        draftPicks: nextSeasonPicks,
        secondApronPickFrozen: false,
      };
      const gamerSettlement = prep.leagueTaxSettlements?.[gamerClub.id];
      const settlementNote = gamerSettlement
        ? `Pool Pajak Liga: Hak Siar TV €${gamerSettlement.tvPrize.toFixed(2)}M + Rebate Non-Taxpayer €${gamerSettlement.taxRebateReceived.toFixed(2)}M - Pajak Mewah €${gamerSettlement.taxPaid.toFixed(2)}M.`
        : null;
      const nextCbaState: ClubCbaState = {
        clubId: gamerClub.id,
        seasonYear: nextYear,
        roster: cbaResult.nextRoster,
        finances: nextFinancesForClub,
        freeAgentPool: generateFreeAgentPool(nextYear, 16),
        draftedIds: [],
        pendingFreeAgents: cbaResult.expiredFreeAgents,
        pendingTeamOptions: cbaResult.teamOptionDecisions,
        lastSeasonLog: [
          `Finis peringkat #${prep.gamerFinalRank} • Transisi ke Musim #${nextYear}.`,
          ...(settlementNote ? [settlementNote] : []),
          ...cbaResult.summaryLog,
          `${cbaResult.expiredFreeAgents.length} kontrak habis, ${cbaResult.teamOptionDecisions.length} Team Option menunggu keputusan.`,
        ],
      };
      if (prep.updatedClubs[gamerClub.id]) {
        prep.updatedClubs[gamerClub.id] = {
          ...prep.updatedClubs[gamerClub.id],
          finances: nextFinancesForClub,
        };
      }
      setCbaStore((prev) => {
        const next = { ...prev, [gamerClub.id]: nextCbaState };
        offlineSaveStorage.save(CBA_STATE_STORAGE_KEY, next);
        return next;
      });
    }

    const offseasonAwardsDisplay: EnrichedSeasonAwards = {
      goldenBoot: { ...prep.awards.goldenBoot },
      playmaker: { ...prep.awards.playmaker },
      goldenGlove: { ...prep.awards.goldenGlove },
      ballonDor: { ...prep.awards.ballonDor },
      ballonDorTop5: prep.awards.ballonDorTop5.map((cand) => ({
        playerId: cand.playerId,
        playerName: cand.playerName,
        clubName: cand.clubName,
        primaryPos: cand.primaryPos,
        indexScore: cand.indexScore,
        statLine: cand.statLine,
      })),
    };

    setState((prev) => ({
      ...prev,
      screen: 'OFFSEASON',
      players: prep.updatedPlayers,
      coaches: prep.updatedCoaches,
      clubs: prep.updatedClubs,
      offseasonState: prep,
      offseasonAwardsDisplay,
      offseasonStage: 'AWARDS_REPORT',
      offseasonRookieCandidates: [],
      offseasonAiRegensDistributed: false,
      leagueHistory: prep.updatedLeagueHistory ?? prev.leagueHistory,
    }));
  };

  const handleSelectReplacementCoach = (coachId: string) => {
    if (!gamerClub) return;
    const chosen = state.coaches[coachId];
    if (!chosen) return;
    setState((prev) => ({
      ...prev,
      clubs: {
        ...prev.clubs,
        [gamerClub.id]: {
          ...prev.clubs[gamerClub.id],
          coachId,
        },
      },
    }));
    notify('success', `Pelatih baru ${chosen.name} resmi ditunjuk.`);
  };

  const handleProceedToRegenDraft = () => {
    setState((prev) => ({
      ...prev,
      offseasonStage: 'REGEN_DRAFT',
    }));
  };

  const handleProceedToMarket = () => {
    setState((prev) => {
      if (!prev.offseasonState || !gamerClub) return prev;
      const dist = !prev.offseasonAiRegensDistributed
        ? finalizeRegenDistributionToAI(
            prev.players,
            prev.clubs,
            prev.offseasonState.regenPool,
            gamerClub.id
          )
        : { players: prev.players, clubs: prev.clubs };

      return {
        ...prev,
        players: dist.players,
        clubs: dist.clubs,
        offseasonState: {
          ...prev.offseasonState,
          regenPool: [],
        },
        offseasonAiRegensDistributed: true,
        offseasonStage: 'TRANSFER_MARKET',
      };
    });
  };

  const handleStartNextSeason = () => {
    setState((prev) => {
      const off = prev.offseasonState;
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      if (!off || !gClub) return prev;

      const dist = !prev.offseasonAiRegensDistributed
        ? finalizeRegenDistributionToAI(
            prev.players,
            prev.clubs,
            off.regenPool,
            gClub.id
          )
        : { players: prev.players, clubs: prev.clubs };

      const aiRes = runAiOffseasonBarters(
        dist.players,
        dist.clubs,
        off.standings,
        gClub.id
      );

      // Pastikan setiap klub AI tetap memiliki 11 Starting XI (mengambil dari cadangan jika ada starter pensiun)
      const balancedClubs: Record<string, ClubState> = {};
      for (const c of Object.values(aiRes.clubs)) {
        if (c.id === gClub.id || c.isGamer) {
          const gSquadIds = [...c.startingXI, ...c.bench].filter((id) =>
            Boolean(aiRes.players[id])
          );
          const gCaps = pickDefaultClubCaptains(gSquadIds, aiRes.players);
          const validCap =
            c.captainId && gSquadIds.includes(c.captainId)
              ? c.captainId
              : gCaps.captainId;
          const validVice =
            c.viceCaptainId &&
            gSquadIds.includes(c.viceCaptainId) &&
            c.viceCaptainId !== validCap
              ? c.viceCaptainId
              : gCaps.viceCaptainId !== validCap
                ? gCaps.viceCaptainId
                : gCaps.captainId !== validCap
                  ? gCaps.captainId
                  : undefined;

          balancedClubs[c.id] = {
            ...c,
            captainId: validCap,
            viceCaptainId: validVice,
            consecutiveStrategyWeeks: 0,
            lastStrategyId: c.tacticId,
          };
          continue;
        }
        const allIds = Array.from(new Set([...c.startingXI, ...c.bench])).filter(
          (id) => Boolean(aiRes.players[id])
        );
        const squadPlayers = allIds.map((id) => aiRes.players[id]);
        const gk =
          squadPlayers.find((p) => p.primaryPos === 'GK') ?? squadPlayers[0];
        const outfield = squadPlayers
          .filter((p) => p.id !== gk?.id)
          .sort((a, b) => b.baseOvr - a.baseOvr);
        const nextXI = gk
          ? [gk.id, ...outfield.slice(0, 10).map((p) => p.id)]
          : outfield.slice(0, 11).map((p) => p.id);
        const xiSet = new Set(nextXI);
        const nextBench = allIds.filter((id) => !xiSet.has(id));
        const aiCaps = pickDefaultClubCaptains(allIds, aiRes.players);

        balancedClubs[c.id] = {
          ...c,
          captainId: aiCaps.captainId,
          viceCaptainId: aiCaps.viceCaptainId,
          startingXI: nextXI,
          bench: nextBench,
          consecutiveStrategyWeeks: 0,
          lastStrategyId: c.tacticId,
        };
      }

      const newFixtures = generate38WeekSchedule(Object.keys(balancedClubs));

      return {
        ...prev,
        screen: 'DASHBOARD',
        season: off.newSeasonNumber,
        currentWeek: 1,
        players: aiRes.players,
        clubs: balancedClubs,
        fixtures: newFixtures,
        lastWeekResults: [],
        lastWeekMediaDigest: null,
        offseasonState: null,
        offseasonAwardsDisplay: null,
        offseasonStage: 'AWARDS_REPORT',
        offseasonRookieCandidates: [],
        offseasonAiRegensDistributed: false,
        lastAiTransferLogs: aiRes.transferLogs,
      };
    });
    setActiveTab('LINEUP');
    setShowAiTransferSummary(true);
    notify('success', 'Musim baru dimulai! Jadwal 38 pekan telah dirilis.');
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="safe-bottom min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Unified Sticky Top Shell: TopHeader + Single Persistent Matchday Action Bar */}
      <div className="sticky top-0 z-30">
        <TopHeader
          state={state}
          autoSaveSummary={saveSummaries.autoSave}
          manualSlotSummaries={saveSummaries.manualSlots}
          gamerRank={dashboardHudMetrics.gamerRank}
          avgMorale={dashboardHudMetrics.avgMorale}
          avgStamina={dashboardHudMetrics.avgStamina}
          capSpace={gamerCapReport?.availableCapSpace}
          treasuryCash={activeCbaState?.finances.treasuryCash}
          activeRosterCount={gamerCapReport?.activeRosterCount}
          twoWayCount={gamerCapReport?.twoWayCount}
          liveBroadcastWeek={
            activeMatchdayBroadcast ? activeMatchdayBroadcast.matchweek : null
          }
          onOpenFyiModal={() => setFyiModalOpen(true)}
          onSaveToManualSlot={handleSaveToManualSlot}
          onLoadFromSlot={handleLoadFromSlot}
          onDeleteManualSlot={handleDeleteManualSlot}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onResetGame={handleResetGame}
        />

        {state.screen === 'DASHBOARD' && gamerClub && (
          <div className="border-b border-slate-800/90 bg-slate-900/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-2 sm:px-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                  {activeMatchdayBroadcast ? (
                    <>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-200">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                        SIARAN LANGSUNG • PEKAN {activeMatchdayBroadcast.matchweek}
                      </span>
                      <span className="truncate font-semibold text-slate-300">
                        Menyiarkan pertandingan secara langsung — skor &amp; klasemen diperbarui pada Fase 3
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="shrink-0 rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300 tabular-nums">
                        Pekan {state.currentWeek} / 38
                      </span>
                      {dashboardHudMetrics.isSeasonFinished ? (
                        <span className="truncate font-semibold text-amber-300">
                          Seluruh 38 pekan musim reguler telah selesai
                        </span>
                      ) : nextMatchPreview ? (
                        <>
                          <span className="truncate font-bold text-slate-100">
                            {nextMatchPreview.home.name} vs{' '}
                            {nextMatchPreview.away.name}
                          </span>
                          {nextMatchPreview.rivalry.isRivalry && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                              <Swords className="h-3 w-3" />
                              {nextMatchPreview.rivalry.rivalryName}
                            </span>
                          )}
                          {gamerSquadEligibility &&
                            gamerSquadEligibility.isEligible &&
                            (() => {
                              const lowCount =
                                gamerSquadEligibility.lowStaminaStarterIds.length;
                              const philTier =
                                gamerSquadEligibility.philosophyEvaluation?.tier;
                              const philLabel =
                                philTier === 'BENTURAN_FILOSOFI'
                                  ? 'Benturan Filosofi'
                                  : philTier === 'KURANG_COCOK'
                                    ? 'Filosofi Kompromi'
                                    : null;
                              if (lowCount === 0 && !philLabel) return null;
                              const parts: string[] = [];
                              if (lowCount > 0) {
                                parts.push(`${lowCount} Starter Lelah (<65%)`);
                              }
                              if (philLabel) {
                                parts.push(philLabel);
                              }
                              return (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                                  <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" />
                                  <span>⚠️ {parts.join(' • ')}</span>
                                </span>
                              );
                            })()}
                        </>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="shrink-0">
                  {activeMatchdayBroadcast ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex min-h-[40px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 text-xs font-extrabold text-rose-200 sm:w-auto"
                    >
                      <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                      <span>
                        SIARAN LANGSUNG • PEKAN {activeMatchdayBroadcast.matchweek}
                      </span>
                    </button>
                  ) : dashboardHudMetrics.isSeasonFinished ? (
                    <button
                      type="button"
                      onClick={handleEnterOffseason}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 shadow-sm transition-colors hover:bg-amber-300 sm:w-auto"
                    >
                      <Trophy className="h-4 w-4 shrink-0" />
                      <span>Akhir Musim — Masuk Evaluasi &amp; Bursa</span>
                    </button>
                  ) : nextMatchPreview ? (
                    (() => {
                      const opponent =
                        nextMatchPreview.home.id === gamerClub.id
                          ? nextMatchPreview.away
                          : nextMatchPreview.home;
                      const isBlocked = Boolean(
                        (gamerSquadEligibility && !gamerSquadEligibility.isEligible) ||
                          !lineupReadinessReport.canKickoff
                      );
                      return (
                        <button
                          type="button"
                          disabled={isBlocked}
                          onClick={handleSimulateCurrentWeek}
                          title={
                            isBlocked
                              ? lineupReadinessReport.blockingErrors[0] ??
                                'Ganti starter yang terkena skorsing atau cedera terlebih dahulu'
                              : undefined
                          }
                          className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition-colors sm:w-auto ${
                            isBlocked
                              ? 'cursor-not-allowed border border-rose-500/40 bg-slate-800 text-slate-400 opacity-70'
                              : 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/50 hover:bg-emerald-400'
                          }`}
                        >
                          <span className="truncate">
                            ⚽ Mainkan Laga — Pekan {state.currentWeek}:{' '}
                            {gamerClub.shortName} vs {opponent.shortName}
                          </span>
                        </button>
                      );
                    })()
                  ) : null}
                </div>
              </div>

              {/* 3 Indikator Ringkas Atmosfer Klub & Siklus Musim */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-1.5 text-[11px] font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-slate-300">
                    Moral Skuad{' '}
                    <strong className="text-emerald-300">
                      {clubAtmosphere.squadMorale}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-slate-300">
                    Kepercayaan Manajemen{' '}
                    <strong className="text-sky-300">
                      {clubAtmosphere.boardConfidence}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-slate-300">
                    Dukungan Suporter{' '}
                    <strong className="text-amber-300">
                      {clubAtmosphere.supporterMood}
                    </strong>
                  </span>
                </div>
                <span className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-300">
                  Fase: {lifecyclePhase.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Peringatan Merah Pemblokir Kick-Off saat Starter Skorsing / Cedera */}
              {!activeMatchdayBroadcast &&
                !dashboardHudMetrics.isSeasonFinished &&
                ((gamerSquadEligibility && !gamerSquadEligibility.isEligible) ||
                  !lineupReadinessReport.canKickoff) && (
                  <div className="flex flex-col gap-2 rounded-xl border border-rose-500/55 bg-rose-950/55 px-3 py-2 text-xs text-rose-100 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-2 sm:items-center">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400 sm:mt-0" />
                      <div className="min-w-0">
                        <span className="font-bold text-rose-200">
                          Kick-off diblokir:
                        </span>{' '}
                        <span className="text-rose-100">
                          {lineupReadinessReport.blockingErrors.length > 0
                            ? lineupReadinessReport.blockingErrors.join(' · ')
                            : (gamerSquadEligibility?.ineligibleStarterIds ?? [])
                                .map((pid) => {
                                  const p = state.players[pid];
                                  if (!p) return pid;
                                  const susp = getPlayerSuspendedRemaining(p);
                                  const inj = getPlayerInjuredRemaining(p);
                                  const tags: string[] = [];
                                  if (susp > 0) {
                                    tags.push(
                                      `Skorsing ${susp} Laga${p.activeSuspensionReason ? ` • ${p.activeSuspensionReason}` : ''}`
                                    );
                                  }
                                  if (inj > 0) {
                                    tags.push(
                                      `Cedera ${inj} Laga${p.activeInjuryDiagnosis ? ` • ${p.activeInjuryDiagnosis}` : ''}`
                                    );
                                  }
                                  return `${p.name} (${tags.join(', ')})`;
                                })
                                .join(' · ')}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoReplaceUnavailableStarters}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-rose-500 px-3.5 text-[11px] font-extrabold text-white transition-colors hover:bg-rose-400"
                      >
                        Ganti Otomatis dengan Pemain Siap
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('LINEUP')}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-rose-400/50 bg-slate-950/80 px-3.5 text-[11px] font-bold text-rose-200 transition-colors hover:bg-slate-900"
                      >
                        Buka Lineup
                      </button>
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>

      {/* Flash News Auto-Tips Bar (Normal document flow, non-intrusive) */}
      {state.screen === 'DASHBOARD' && !activeMatchdayBroadcast && (
        <FlashNewsTicker onOpenAllTipsModal={() => setFyiModalOpen(true)} />
      )}

      {/* Notification Banner */}
      {toast && (
        <div className="mx-auto mt-3 w-full max-w-[1200px] px-4 sm:px-6">
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/60 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-1 hover:bg-white/10"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {state.screen === 'SETUP' && (
          <ClubSelectionScreen
            clubs={state.clubs}
            players={state.players}
            coaches={state.coaches}
            formations={state.formations}
            strategies={state.strategies}
            continueSaveSummary={continueSaveSummary}
            onContinueCareer={handleContinueCareer}
            onSelectClub={handleSelectClub}
          />
        )}

        {state.screen === 'INITIAL_DRAFT' && gamerClub && state.draftState && (
          <InitialDraftScreen
            gamerClub={gamerClub}
            clubs={state.clubs}
            players={state.players}
            coaches={state.coaches}
            formations={state.formations}
            strategies={state.strategies}
            draftState={state.draftState}
            onDrawCoaches={handleDrawCoaches}
            onSelectCoachCandidate={handleSelectCoachCandidate}
            onConfirmCoachStage={handleConfirmCoachStage}
            onToggleFormationCandidate={handleToggleFormationCandidate}
            onConfirmFormationStage={handleConfirmFormationStage}
            onToggleStrategyCandidate={handleToggleStrategyCandidate}
            onConfirmStrategyStage={handleConfirmStrategyStage}
            onSelectActiveSlot={handleSelectActiveDraftSlot}
            onDrawTwoClubsForActiveSlot={handleDrawTwoClubsForActiveSlot}
            onPickPlayerForActiveSlot={handlePickPlayerForActiveSlot}
            onAutoFillRemainingSlots={handleAutoFillRemainingSlots}
            onCompleteDraft={handleCompleteDraft}
          />
        )}

        {state.screen === 'DASHBOARD' && gamerClub && (
          <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 sm:py-6 space-y-5">
            {/* Offseason Inter-Club Transfer Summary Banner */}
            {showAiTransferSummary && state.lastAiTransferLogs.length > 0 && (
              <div className="rounded-2xl border border-amber-500/40 bg-slate-900/95 p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>
                      Ringkasan Transfer Liga Pra-Musim {state.season} (
                      {state.lastAiTransferLogs.length} Transaksi)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAiTransferSummary(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                  >
                    <X className="h-3 w-3" />
                    <span>Tutup</span>
                  </button>
                </div>
                <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto text-xs sm:grid-cols-2 lg:grid-cols-3">
                  {state.lastAiTransferLogs.map((log, idx) => (
                    <div
                      key={`${log.clubAId}-${log.clubBId}-${idx}`}
                      className="rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2"
                    >
                      <span className="mr-1.5 font-mono text-[10px] font-semibold text-emerald-300">
                        {log.position}
                      </span>
                      <span className="font-medium text-slate-200">
                        {log.playerFromA}
                      </span>{' '}
                      <span className="text-slate-500">({log.clubAName})</span>{' '}
                      <span className="text-amber-300">↔</span>{' '}
                      <span className="font-medium text-slate-200">
                        {log.playerFromB}
                      </span>{' '}
                      <span className="text-slate-500">({log.clubBName})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compact Club Philosophy DNA Status Bar */}
            {gamerPhilosophyProfile && gamerPhilosophyEval && (() => {
              const pStyle = getPhilosophyTierStyle(gamerPhilosophyEval.tier);
              const fmtSigned = (n: number) =>
                `${n > 0 ? '+' : ''}${Number.isInteger(n) ? n : n.toFixed(1)}`;
              return (
                <button
                  type="button"
                  onClick={() => handleSelectTab('TACTICS')}
                  className={`flex w-full flex-col gap-2 rounded-2xl border px-4 py-2.5 text-left transition-colors hover:brightness-110 sm:flex-row sm:items-center sm:justify-between ${pStyle.cardBorderCls}`}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                    <Compass className="h-4 w-4 shrink-0 text-amber-400" />
                    <span className="truncate font-bold text-slate-100">
                      {gamerPhilosophyProfile.philosophyName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${pStyle.badgeCls}`}
                    >
                      {gamerPhilosophyEval.tier === 'BENTURAN_FILOSOFI' && (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {gamerPhilosophyEval.tierLabel}
                    </span>
                    {gamerPhilosophyEval.clashWarnings.length > 0 && (
                      <span className="text-[11px] font-medium text-amber-300">
                        · {gamerPhilosophyEval.clashWarnings.length} peringatan
                        ketidakselarasan
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs">
                    <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                      OVR {fmtSigned(gamerPhilosophyEval.ovrMod)} · Harmoni{' '}
                      {fmtSigned(gamerPhilosophyEval.harmonyMod)}
                    </span>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums ${pStyle.scoreCls}`}
                    >
                      {gamerPhilosophyEval.alignmentScore}%
                    </span>
                  </div>
                </button>
              );
            })()}

            {/* Compact Pre-Match Rivalry & Stadium Atmosphere Teaser */}
            {nextMatchPreview &&
              activeTab !== 'SCHEDULE' &&
              activeTab !== 'REPORTS' && (
                <button
                  type="button"
                  onClick={() => handleSelectTab('SCHEDULE')}
                  className={`flex w-full flex-col gap-2 rounded-2xl border px-4 py-2.5 text-left transition-colors hover:brightness-110 sm:flex-row sm:items-center sm:justify-between ${
                    nextMatchPreview.rivalry.isRivalry
                      ? nextMatchPreview.rivalry.intensity === 'HISTORIC_DERBY'
                        ? 'border-amber-500/50 bg-gradient-to-r from-rose-950/45 via-slate-900/95 to-amber-950/35'
                        : 'border-orange-500/40 bg-gradient-to-r from-orange-950/35 via-slate-900/95 to-slate-900/95'
                      : 'border-slate-800 bg-slate-900/80'
                  }`}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                    {nextMatchPreview.rivalry.isRivalry ? (
                      <Swords className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <Flame className="h-4 w-4 shrink-0 text-orange-400" />
                    )}
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Pekan {state.currentWeek}
                    </span>
                    <span className="truncate font-bold text-slate-100">
                      {nextMatchPreview.home.shortName} vs{' '}
                      {nextMatchPreview.away.shortName}
                    </span>
                    {nextMatchPreview.rivalry.isRivalry && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                        🔥 {nextMatchPreview.rivalry.rivalryName}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                      {nextMatchPreview.supporterImpact.homeProfile.stadiumName}
                    </span>
                    <span className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-200 tabular-nums">
                      Atmosfer{' '}
                      {nextMatchPreview.supporterImpact.effectiveMatchdayAtmosphere}
                    </span>
                    <span className="hidden font-semibold text-emerald-300 sm:inline">
                      Lihat Pra-Laga →
                    </span>
                  </div>
                </button>
              )}

            {/* 9 Focused Dashboard Navigation Tabs */}
            <nav
              aria-label="Navigasi Dasbor"
              className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/90 p-2 lg:grid lg:grid-cols-9"
            >
              {(
                [
                  { id: 'LINEUP', label: '⚽ Lapangan & Lineup' },
                  { id: 'TACTICS', label: '🧠 Taktik & Pelatih' },
                  { id: 'SQUAD', label: '👥 Skuad 23 Pemain' },
                  { id: 'MANAJEMEN_SKUAD', label: '💼 Front Office' },
                  { id: 'STADIUM', label: '🏟️ Stadion & Suporter' },
                  { id: 'SCHEDULE', label: '📅 Jadwal & Laga' },
                  { id: 'STANDINGS', label: '🏆 Klasemen Liga' },
                  { id: 'REPORTS', label: '📋 Laporan & Linimasa' },
                  { id: 'AWARDS', label: '🥇 Statistik & Award' },
                ] as Array<{ id: DashboardTab; label: string }>
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                const isGold = tab.id === 'AWARDS';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl px-3.5 text-[11px] font-bold transition-colors lg:whitespace-normal lg:px-2 lg:text-center lg:leading-tight ${
                      isActive
                        ? isGold
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                        : isGold
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-amber-300'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {activeTab === 'LINEUP' && (
              <TacticsSquadTab
                mode="LINEUP"
                gamerClub={gamerClub}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                strategies={state.strategies}
                quantumMatrix={state.quantumMatrix}
                unlockedFormationIds={state.unlockedFormationIds}
                unlockedStrategyIds={state.unlockedStrategyIds}
                lastWeekResults={state.lastWeekResults}
                onChangeFormation={handleChangeFormation}
                onChangeStrategy={handleChangeStrategy}
                onSetCaptain={handleSetCaptain}
                onSetViceCaptain={handleSetViceCaptain}
                onSwapPlayers={handleSwapPlayers}
                onBlockedSwapWarning={(msg) => notify('error', msg)}
                onAutoArrangeBestXI={handleAutoArrangeBestXI}
                onOpenAllFyiModal={() => setFyiModalOpen(true)}
                suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
                twoWayPlayers={gamerTwoWayPlayers}
                squadCompliance={lineupReadinessReport.squadCompliance}
                onPromoteTwoWay={handlePromoteTwoWay}
                onCallUpTwoWayToMatchday={handleCallUpTwoWayToMatchday}
                onRecallTwoWayFromMatchday={handleRecallTwoWayFromMatchday}
              />
            )}

            {activeTab === 'TACTICS' && (
              <TacticsSquadTab
                mode="TACTICS"
                gamerClub={gamerClub}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                strategies={state.strategies}
                quantumMatrix={state.quantumMatrix}
                unlockedFormationIds={state.unlockedFormationIds}
                unlockedStrategyIds={state.unlockedStrategyIds}
                lastWeekResults={state.lastWeekResults}
                onChangeFormation={handleChangeFormation}
                onChangeStrategy={handleChangeStrategy}
                onToggleSelectedFormation={handleToggleSelectedFormation}
                onToggleSelectedStrategy={handleToggleSelectedStrategy}
                onSetCaptain={handleSetCaptain}
                onSetViceCaptain={handleSetViceCaptain}
                onSwapPlayers={handleSwapPlayers}
                onAutoArrangeBestXI={handleAutoArrangeBestXI}
                onOpenAllFyiModal={() => setFyiModalOpen(true)}
                suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
              />
            )}

            {activeTab === 'SQUAD' && (
              <SquadRotationTab
                gamerClub={gamerClub}
                players={state.players}
                formations={state.formations}
                onSetCaptain={handleSetCaptain}
                onSetViceCaptain={handleSetViceCaptain}
                onSwapPlayers={handleSwapPlayers}
                onAutoArrangeBestXI={handleAutoArrangeBestXI}
                suspendedPlayerIds={clubAtmosphere.suspendedPlayerIds}
              />
            )}

            {activeTab === 'MANAJEMEN_SKUAD' && activeCbaState && (
              <CbaFinanceTab
                gamerClub={gamerClub}
                clubs={state.clubs}
                players={state.players}
                season={state.season}
                cbaState={activeCbaState}
                onExtendContract={handleExtendContract}
                onWaivePlayer={handleWaivePlayer}
                onPromoteTwoWay={handlePromoteTwoWay}
                onDraftProspect={handleDraftProspect}
                onSignFreeAgent={handleSignFreeAgent}
                onExecuteTrade={handleExecuteCbaTrade}
                onResolveTeamOption={handleResolveTeamOption}
                onResignExpiredFa={handleResignExpiredFa}
                onDismissExpiredFa={handleDismissExpiredFa}
                onResetCbaFromSquad={handleResetCbaFromSquad}
              />
            )}

            {activeTab === 'STADIUM' && (
              <StadiumSupporterTab
                gamerClub={gamerClub}
                clubs={state.clubs}
                fixtures={state.fixtures}
                currentWeek={state.currentWeek}
              />
            )}

            {activeTab === 'SCHEDULE' && (
              <ScheduleSimulationTab
                currentWeek={state.currentWeek}
                gamerClubId={gamerClub.id}
                clubs={state.clubs}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                strategies={state.strategies}
                quantumMatrix={state.quantumMatrix}
                fixtures={state.fixtures}
                lastWeekResults={state.lastWeekResults}
                viewMode="SCHEDULE"
              />
            )}

            {activeTab === 'STANDINGS' && (
              <StandingsStatsTab
                clubs={state.clubs}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                strategies={state.strategies}
                fixtures={state.fixtures}
                currentWeek={state.currentWeek}
                gamerClubId={gamerClub.id}
                showStandings
                showLeaders={false}
              />
            )}

            {activeTab === 'REPORTS' && (
              <ScheduleSimulationTab
                currentWeek={state.currentWeek}
                gamerClubId={gamerClub.id}
                clubs={state.clubs}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                strategies={state.strategies}
                quantumMatrix={state.quantumMatrix}
                fixtures={state.fixtures}
                lastWeekResults={state.lastWeekResults}
                lastWeekMediaDigest={state.lastWeekMediaDigest ?? null}
                viewMode="REPORTS"
              />
            )}

            {activeTab === 'AWARDS' && (
              <div className="space-y-6">
                <StandingsStatsTab
                  clubs={state.clubs}
                  players={state.players}
                  coaches={state.coaches}
                  formations={state.formations}
                  strategies={state.strategies}
                  fixtures={state.fixtures}
                  currentWeek={state.currentWeek}
                  gamerClubId={gamerClub.id}
                  showStandings={false}
                  showLeaders
                />
                <HallOfFameTab
                  currentSeason={state.season}
                  gamerClubId={gamerClub.id}
                  clubs={state.clubs}
                  leagueHistory={state.leagueHistory}
                />
              </div>
            )}
          </div>
        )}

        {state.screen === 'OFFSEASON' &&
          gamerClub &&
          state.offseasonState &&
          activeCbaState && (
            <OffseasonScreen
              gamerClub={gamerClub}
              clubs={state.clubs}
              players={state.players}
              coaches={state.coaches}
              offseasonState={state.offseasonState}
              awardsDisplay={state.offseasonAwardsDisplay}
              offseasonStage={state.offseasonStage}
              cbaState={activeCbaState}
              onProceedToRegenDraft={handleProceedToRegenDraft}
              onSelectReplacementCoach={handleSelectReplacementCoach}
              onDraftProspect={handleDraftProspect}
              onProceedToMarket={handleProceedToMarket}
              onResolveTeamOption={handleResolveTeamOption}
              onResignExpiredFa={handleResignExpiredFa}
              onDismissExpiredFa={handleDismissExpiredFa}
              onSignFreeAgent={handleSignFreeAgent}
              onStartNextSeason={handleStartNextSeason}
            />
          )}
      </main>

      {/* Siaran & Berita Hari Pertandingan 4 Fase */}
      {activeMatchdayBroadcast && (
        <MatchdayBroadcastOverlay
          matchResult={activeMatchdayBroadcast.gamerResult}
          matchweek={activeMatchdayBroadcast.matchweek}
          clubs={state.clubs}
          players={state.players}
          preMatchPlayers={activeMatchdayBroadcast.preMatchPlayers}
          gamerClubId={activeMatchdayBroadcast.gamerClubId}
          weeklyMediaDigest={activeMatchdayBroadcast.weeklyMediaDigest}
          triggeredQuantumEvents={activeMatchdayBroadcast.triggeredQuantumEvents}
          fixtures={state.fixtures}
          pauseSignal={broadcastPauseSignal}
          onRegisterBackHandler={(fn) => {
            broadcastBackHandlerRef.current = fn;
          }}
          onEnterPostMatch={handleEnterBroadcastPostMatch}
          onEnterMediaPhase={handleEnterBroadcastMediaPhase}
          clubAtmosphere={clubAtmosphere}
          onCommitAtmosphere={handleCommitAtmosphere}
          onComplete={handleCompleteMatchdayBroadcast}
        />
      )}

      {/* Modal Panduan Lengkap 100 Auto-Tips Manajer */}
      <SystemFyiModal
        open={fyiModalOpen && MANAGER_AUTO_TIPS_100.length > 0}
        onClose={() => setFyiModalOpen(false)}
      />

      {/* Modal Konfirmasi Keluar (Tombol Back Fisik Android) */}
      {exitConfirmOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setExitConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Keluar"
            className="safe-bottom w-full max-w-sm space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5 text-center">
              <h2 className="font-display text-lg font-extrabold text-white">
                Keluar dari Permainan?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Keluar dari permainan? Progres karier telah tersimpan otomatis.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitConfirmOpen(false);
                  void exitAndroidApp();
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-500"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
