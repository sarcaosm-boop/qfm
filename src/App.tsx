// src/App.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  CalendarDays,
  Trophy,
  Compass,
  Users,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { createInitialGameDatabase } from './data/database';
import {
  Coach,
  Formation,
  FormationSlot,
  MatchSimulationResult,
  Player,
  PositionCode,
  SYSTEM_MECHANICS_FYI_TIPS,
  boltzmannSampleN,
  computeSquadPositionNeeds,
  simulateQuantumMatch,
} from './engine/quantumEngine';
import {
  ClubState,
  TRANSFER_CP_COSTS,
  applyCoachMasteryEvolutionForMatch,
  applyMatchResultToPlayers,
  applyRestedBenchStaminaRecovery,
  arrangeBestSymmetricClubSquad,
  attemptPlayerBarterWithProbability,
  buildClubSetupForMatch,
  computeLeagueStandings,
  createEmptyLeagueHistory,
  drawRookieDraftCandidates,
  executeDirectCoachBarter,
  finalizeRegenDistributionToAI,
  generate38WeekSchedule,
  getPlayerBarterCPCost,
  pickDefaultClubCaptains,
  prepareOffseasonTransition,
  recordMatchRecentFormForClubs,
  recordMatchdayIntoLeagueHistory,
  runAiOffseasonBarters,
} from './engine/seasonEngine';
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
  normalizeLoadedGameState,
  readAllSaveSlotSummaries,
  readSaveSlotState,
  writeSaveSlot,
} from './utils/saveStorage';
import { TopHeader } from './components/TopHeader';
import { ClubSelectionScreen } from './components/ClubSelectionScreen';
import { InitialDraftScreen } from './components/InitialDraftScreen';
import { TacticsSquadTab } from './components/TacticsSquadTab';
import { GachaScoutingTab } from './components/GachaScoutingTab';
import { SquadRotationTab } from './components/SquadRotationTab';
import { ScheduleSimulationTab } from './components/ScheduleSimulationTab';
import { StandingsStatsTab } from './components/StandingsStatsTab';
import { HallOfFameTab } from './components/HallOfFameTab';
import { OffseasonScreen } from './components/OffseasonScreen';
import { SystemFyiModal } from './components/SystemFyiGuide';

function createInitialState(): GameState {
  const db = createInitialGameDatabase();
  return {
    screen: 'SETUP',
    season: 1,
    currentWeek: 1,
    cp: 0,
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
    gachaClubCandidateIds: [],
    draftState: null,
    offseasonState: null,
    offseasonAwardsDisplay: null,
    offseasonStage: 'AWARDS_REPORT',
    offseasonRookieCandidates: [],
    offseasonAiRegensDistributed: false,
    lastAiTransferLogs: [],
    leagueHistory: createEmptyLeagueHistory(db.clubs),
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
  players: Record<string, Player>,
  gamerClubId: string,
  unassignedPool: Player[]
): [string, string] {
  const allClubs = Object.values(clubs);
  const sampled = boltzmannSampleN(
    allClubs,
    2,
    (c) => {
      if (c.id === gamerClubId) {
        const assigned = [...c.startingXI, ...c.bench]
          .map((id) => players[id])
          .filter(Boolean);
        const combined = [...assigned, ...unassignedPool];
        if (combined.length === 0) return 78;
        return (
          combined.reduce((acc, p) => acc + p.baseOvr, 0) / combined.length
        );
      }
      return getClubAverageOvr(c, players);
    },
    16
  );

  const first = sampled[0] ?? allClubs[0];
  const second =
    sampled[1] ?? allClubs.find((c) => c.id !== first.id) ?? allClubs[1] ?? first;
  return [first.id, second.id];
}

export function App() {
  const [state, setState] = useState<GameState>(createInitialState);
  const [activeTab, setActiveTab] = useState<DashboardTab>('TACTICS');
  const [fyiModalOpen, setFyiModalOpen] = useState(false);
  const [showAiTransferSummary, setShowAiTransferSummary] = useState(false);
  const [saveSummaries, setSaveSummaries] = useState(() =>
    readAllSaveSlotSummaries()
  );
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const gamerClub = useMemo(
    () => Object.values(state.clubs).find((c) => c.isGamer) ?? null,
    [state.clubs]
  );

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
    setState(loaded);
    setActiveTab('TACTICS');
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
      anchor.download = `quantum-fm-musim${state.season}-pekan${state.currentWeek}.json`;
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
      setState(normalized);
      setActiveTab('TACTICS');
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
    setActiveTab('TACTICS');
    notify('success', 'Karier baru dimulai. Silakan pilih klub.');
  };

  // ============================================================================
  // SCREEN 1: CLUB SELECTION -> INITIAL DRAFT
  // ============================================================================

  const handleDrawGachaClubs = () => {
    setState((prev) => {
      if (prev.gachaClubCandidateIds.length > 0) return prev;
      const getClubAvgOvr = (c: ClubState) =>
        getClubAverageOvr(c, prev.players);
      const sampled = boltzmannSampleN(
        Object.values(prev.clubs),
        3,
        (c) => getClubAvgOvr(c),
        18
      );
      return {
        ...prev,
        gachaClubCandidateIds: sampled.map((c) => c.id),
      };
    });
  };

  const handleSelectClub = (clubId: string) => {
    setState((prev) => {
      if (
        prev.gachaClubCandidateIds.length === 0 ||
        !prev.gachaClubCandidateIds.includes(clubId)
      ) {
        return prev;
      }
      const nextClubs: Record<string, ClubState> = {};
      for (const c of Object.values(prev.clubs)) {
        nextClubs[c.id] = {
          ...c,
          startingXI: [...c.startingXI],
          bench: [...c.bench],
          isGamer: c.id === clubId,
        };
      }
      const chosen = nextClubs[clubId];
      if (!chosen) return prev;

      const originIds = [...chosen.startingXI, ...chosen.bench];
      const unassignedGamerOriginPool = originIds
        .map((id) => prev.players[id])
        .filter((p): p is Player => Boolean(p))
        .map((p) => ({ ...p }));

      // Kosongkan skuad aktif klub gamer sebelum masuk ke Gacha 5 Tahap
      chosen.startingXI = [];
      chosen.bench = [];

      return {
        ...prev,
        screen: 'INITIAL_DRAFT',
        cp: 0,
        clubs: nextClubs,
        unlockedFormationIds: [],
        unlockedStrategyIds: [],
        gachaClubCandidateIds: [],
        draftState: {
          stage: 2,
          coachCandidateIds: [],
          selectedCoachId: null,
          formationCandidateIds: [],
          selectedFormationIds: [],
          strategyCandidateIds: [],
          selectedStrategyIds: [],
          unassignedGamerOriginPool,
          draftSlots: [],
          activeSlotIndex: 0,
          drawnClubIds: null,
          logs: [],
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 2: GACHA PELATIH (3 DRAWN, PICK 1)
  // ============================================================================

  const handleDrawCoaches = () => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 2 || draft.coachCandidateIds.length > 0) {
        return prev;
      }
      const sampled = boltzmannSampleN(
        Object.values(prev.coaches),
        3,
        (co) => co.rating,
        14
      );
      return {
        ...prev,
        draftState: {
          ...draft,
          coachCandidateIds: sampled.map((c) => c.id),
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
  // PRE-SEASON STAGE 3: GACHA FORMASI (5 DRAWN, PICK 3)
  // ============================================================================

  const handleDrawFormations = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 3 ||
        draft.formationCandidateIds.length > 0
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const sampled = boltzmannSampleN(
        Object.values(prev.formations),
        5,
        (f) => (coach?.preferredFormations.includes(f.id) ? 85 : 75),
        14
      );
      return {
        ...prev,
        draftState: {
          ...draft,
          formationCandidateIds: sampled.map((f) => f.id),
          selectedFormationIds: [],
        },
      };
    });
  };

  const handleToggleFormationCandidate = (formationId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 3) return prev;
      if (!draft.formationCandidateIds.includes(formationId)) return prev;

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
      const activeFormationId =
        draft.selectedFormationIds.find((fid) =>
          coach?.preferredFormations.includes(fid)
        ) ?? draft.selectedFormationIds[0];

      return {
        ...prev,
        unlockedFormationIds: [...draft.selectedFormationIds],
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            formationId: activeFormationId,
          },
        },
        draftState: {
          ...draft,
          stage: 4,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 4: GACHA STRATEGI (4 DRAWN, PICK 2)
  // ============================================================================

  const handleDrawStrategies = () => {
    setState((prev) => {
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      const draft = prev.draftState;
      if (
        !gClub ||
        !draft ||
        draft.stage !== 4 ||
        draft.strategyCandidateIds.length > 0
      ) {
        return prev;
      }
      const coach = prev.coaches[gClub.coachId];
      const sampled = boltzmannSampleN(
        Object.values(prev.strategies),
        4,
        (s) => (coach?.preferredTactic === s.id ? 85 : 75),
        14
      );
      return {
        ...prev,
        draftState: {
          ...draft,
          strategyCandidateIds: sampled.map((s) => s.id),
          selectedStrategyIds: [],
        },
      };
    });
  };

  const handleToggleStrategyCandidate = (strategyId: string) => {
    setState((prev) => {
      const draft = prev.draftState;
      if (!draft || draft.stage !== 4) return prev;
      if (!draft.strategyCandidateIds.includes(strategyId)) return prev;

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
      const activeTacticId =
        draft.selectedStrategyIds.find((sid) => coach?.preferredTactic === sid) ??
        draft.selectedStrategyIds[0];

      const activeFormation =
        prev.formations[gClub.formationId] ?? Object.values(prev.formations)[0];
      const unlockedFormIds =
        prev.unlockedFormationIds.length > 0
          ? prev.unlockedFormationIds
          : draft.selectedFormationIds;
      const draftSlots = buildStage5DraftSlots(
        activeFormation.slots,
        unlockedFormIds,
        prev.formations
      );

      return {
        ...prev,
        unlockedStrategyIds: [...draft.selectedStrategyIds],
        clubs: {
          ...prev.clubs,
          [gClub.id]: {
            ...gClub,
            tacticId: activeTacticId,
          },
        },
        draftState: {
          ...draft,
          stage: 5,
          draftSlots,
          activeSlotIndex: 0,
          drawnClubIds: null,
        },
      };
    });
  };

  // ============================================================================
  // PRE-SEASON STAGE 5: GACHA PEMAIN 23 SLOT (2 KLUB PER SLOT)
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
        cp: 0,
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
        draftState: null,
      };
    });
    notify(
      'success',
      'Musim 1 dimulai! Jadwal 38 pekan dirilis (0 CP awal; bonus CP didapat di akhir musim).'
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
    setState((prev) => {
      const weekFixtures = prev.fixtures.filter(
        (f) => f.matchweek === prev.currentWeek && !f.played
      );
      if (weekFixtures.length === 0) return prev;

      const nextPlayers: Record<string, Player> = {};
      const canPlayThisWeek: Record<string, boolean> = {};

      // 1. Catat kelayakan bermain pekan ini & kurangi 1 pekan absen sebelum laga
      for (const [id, p] of Object.entries(prev.players)) {
        const available = p.injuryWeeks === 0 && p.suspendedWeeks === 0;
        canPlayThisWeek[id] = available;
        nextPlayers[id] = {
          ...p,
          injuryWeeks: p.injuryWeeks > 0 ? p.injuryWeeks - 1 : 0,
          suspendedWeeks: p.suspendedWeeks > 0 ? p.suspendedWeeks - 1 : 0,
          careerAwards: { ...p.careerAwards },
        };
      }

      const nextClubs: Record<string, ClubState> = {};
      for (const c of Object.values(prev.clubs)) {
        nextClubs[c.id] = {
          ...c,
          startingXI: [...c.startingXI],
          bench: [...c.bench],
          stats: { ...c.stats },
          recentForm: c.recentForm ? [...c.recentForm] : [],
        };
      }

      // Snapshot peringkat klasemen sebelum pekan ini dimainkan (untuk indikator ▲/▼)
      const preMatchStandings = computeLeagueStandings(nextClubs, prev.fixtures);
      for (const row of preMatchStandings) {
        if (nextClubs[row.clubId]) {
          nextClubs[row.clubId].previousRank = row.rank;
        }
      }

      const nextCoaches: Record<string, Coach> = { ...prev.coaches };
      const allFormationIds = Object.keys(prev.formations);
      const allStrategyIds = Object.keys(prev.strategies);

      const buildClubSetup = (club: ClubState) =>
        buildClubSetupForMatch({
          club,
          players: nextPlayers,
          coaches: nextCoaches,
          formations: prev.formations,
          strategies: prev.strategies,
          canPlayThisWeek,
        });

      const weekResults: MatchSimulationResult[] = [];
      const participatingPlayerIds = new Set<string>();
      const fixtureResultMap = new Map<
        string,
        { homeGoals: number; awayGoals: number }
      >();

      for (const fix of weekFixtures) {
        const homeClub = nextClubs[fix.homeClubId];
        const awayClub = nextClubs[fix.awayClubId];
        if (!homeClub || !awayClub) continue;

        const homeSetup = buildClubSetup(homeClub);
        const awaySetup = buildClubSetup(awayClub);

        // Sinkronkan susunan simetris AI agar penguasaan pelatih & detail klub akurat
        if (!homeClub.isGamer) {
          const allHomeIds = Array.from(
            new Set([...homeClub.startingXI, ...homeClub.bench])
          );
          const nextHomeXI = homeSetup.startingXI.map((p) => p.id);
          const homeXiSet = new Set(nextHomeXI);
          homeClub.formationId = homeSetup.formation.id;
          homeClub.tacticId = homeSetup.strategy.id;
          homeClub.startingXI = nextHomeXI;
          homeClub.bench = allHomeIds.filter((id) => !homeXiSet.has(id));
          homeClub.captainId = homeSetup.captainId;
          homeClub.viceCaptainId = homeSetup.viceCaptainId;
        }
        if (!awayClub.isGamer) {
          const allAwayIds = Array.from(
            new Set([...awayClub.startingXI, ...awayClub.bench])
          );
          const nextAwayXI = awaySetup.startingXI.map((p) => p.id);
          const awayXiSet = new Set(nextAwayXI);
          awayClub.formationId = awaySetup.formation.id;
          awayClub.tacticId = awaySetup.strategy.id;
          awayClub.startingXI = nextAwayXI;
          awayClub.bench = allAwayIds.filter((id) => !awayXiSet.has(id));
          awayClub.captainId = awaySetup.captainId;
          awayClub.viceCaptainId = awaySetup.viceCaptainId;
        }

        const res = simulateQuantumMatch(
          homeSetup,
          awaySetup,
          prev.quantumMatrix
        );
        weekResults.push(res);
        fixtureResultMap.set(fix.id, {
          homeGoals: res.homeGoals,
          awayGoals: res.awayGoals,
        });

        homeClub.consecutiveStrategyWeeks =
          homeClub.lastStrategyId === homeClub.tacticId
            ? (homeClub.consecutiveStrategyWeeks ?? 0) + 1
            : 0;
        homeClub.lastStrategyId = homeClub.tacticId;

        awayClub.consecutiveStrategyWeeks =
          awayClub.lastStrategyId === awayClub.tacticId
            ? (awayClub.consecutiveStrategyWeeks ?? 0) + 1
            : 0;
        awayClub.lastStrategyId = awayClub.tacticId;

        // Evolusi penguasaan formasi & taktik pelatih untuk kedua klub (Gamer & AI)
        applyCoachMasteryEvolutionForMatch({
          coaches: nextCoaches,
          homeClub,
          awayClub,
          outcome: res.outcome,
          allFormationIds,
          allStrategyIds,
        });

        // Update club stats
        homeClub.stats.played += 1;
        homeClub.stats.gf += res.homeGoals;
        homeClub.stats.ga += res.awayGoals;
        awayClub.stats.played += 1;
        awayClub.stats.gf += res.awayGoals;
        awayClub.stats.ga += res.homeGoals;

        if (res.outcome === 'HOME_WIN') {
          homeClub.stats.won += 1;
          homeClub.stats.pts += 3;
          awayClub.stats.lost += 1;
        } else if (res.outcome === 'AWAY_WIN') {
          awayClub.stats.won += 1;
          awayClub.stats.pts += 3;
          homeClub.stats.lost += 1;
        } else {
          homeClub.stats.drawn += 1;
          awayClub.stats.drawn += 1;
          homeClub.stats.pts += 1;
          awayClub.stats.pts += 1;
        }

        // Catat 5 hasil terakhir kedua klub (simetri Gamer & AI)
        recordMatchRecentFormForClubs({
          homeClub,
          awayClub,
          homeGoals: res.homeGoals,
          awayGoals: res.awayGoals,
          outcome: res.outcome,
        });

        // Akumulasi penuh statistik pemain (homePlayerStats & awayPlayerStats),
        // evolusi OVR anti-inflasi, stamina, form, dan disiplin untuk Gamer & AI
        applyMatchResultToPlayers({
          players: nextPlayers,
          result: res,
          participatingPlayerIds,
        });
      }

      // Pemulihan pemain cadangan yang tidak bermain sama sekali (+20 s.d. +25 stamina, maks 100)
      applyRestedBenchStaminaRecovery(
        nextPlayers,
        nextClubs,
        participatingPlayerIds
      );

      const updatedLeagueHistory = recordMatchdayIntoLeagueHistory({
        history: prev.leagueHistory,
        season: prev.season,
        week: prev.currentWeek,
        weekResults,
        clubs: nextClubs,
        players: nextPlayers,
      });

      const nextFixtures = prev.fixtures.map((f) => {
        const res = fixtureResultMap.get(f.id);
        if (!res) return f;
        return {
          ...f,
          played: true,
          homeGoals: res.homeGoals,
          awayGoals: res.awayGoals,
        };
      });

      const nextWeek = prev.currentWeek < 38 ? prev.currentWeek + 1 : 38;

      return {
        ...prev,
        currentWeek: nextWeek,
        clubs: nextClubs,
        coaches: nextCoaches,
        players: nextPlayers,
        fixtures: nextFixtures,
        lastWeekResults: weekResults,
        leagueHistory: updatedLeagueHistory,
      };
    });
  };

  // ============================================================================
  // SCREEN 4: OFFSEASON HANDLERS
  // ============================================================================

  const handleEnterOffseason = () => {
    setState((prev) => {
      const prep = prepareOffseasonTransition(
        prev.season,
        prev.players,
        prev.clubs,
        prev.coaches,
        prev.leagueHistory,
        prev.fixtures
      );
      const candidates =
        prep.gamerRookieDraftRoundsRemaining > 0 && prep.regenPool.length > 0
          ? drawRookieDraftCandidates(prep.regenPool, prep.gachaTemperature)
          : [];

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

      return {
        ...prev,
        screen: 'OFFSEASON',
        cp: prev.cp + prep.gamerAllocatedCP,
        players: prep.updatedPlayers,
        coaches: prep.updatedCoaches,
        clubs: prep.updatedClubs,
        offseasonState: prep,
        offseasonAwardsDisplay,
        offseasonStage: 'AWARDS_REPORT',
        offseasonRookieCandidates: candidates,
        offseasonAiRegensDistributed: false,
        leagueHistory: prep.updatedLeagueHistory ?? prev.leagueHistory,
      };
    });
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

  const handlePickRookie = (rookieId: string, replaceGamerPlayerId?: string) => {
    setState((prev) => {
      const off = prev.offseasonState;
      const gClub = Object.values(prev.clubs).find((c) => c.isGamer);
      if (!off || !gClub) return prev;

      const rookie = off.regenPool.find((r) => r.id === rookieId);
      if (!rookie) return prev;

      const remainingRegens = off.regenPool.filter((r) => r.id !== rookieId);
      const nextPlayers = { ...prev.players };
      const nextClubs = {
        ...prev.clubs,
        [gClub.id]: {
          ...gClub,
          startingXI: [...gClub.startingXI],
          bench: [...gClub.bench],
        },
      };
      const gamerTarget = nextClubs[gClub.id];

      const finalizedRookie: Player = {
        ...rookie,
        originClubId: gClub.id,
        currentClubId: gClub.id,
      };
      nextPlayers[finalizedRookie.id] = finalizedRookie;

      if (replaceGamerPlayerId) {
        const released = nextPlayers[replaceGamerPlayerId];
        if (released) {
          remainingRegens.push({
            ...released,
            currentClubId: 'unassigned_regen',
          });
          delete nextPlayers[replaceGamerPlayerId];
        }
        const xiIdx = gamerTarget.startingXI.indexOf(replaceGamerPlayerId);
        if (xiIdx !== -1) {
          gamerTarget.startingXI[xiIdx] = finalizedRookie.id;
        } else {
          const bIdx = gamerTarget.bench.indexOf(replaceGamerPlayerId);
          if (bIdx !== -1) {
            gamerTarget.bench[bIdx] = finalizedRookie.id;
          }
        }
      } else {
        if (gamerTarget.startingXI.length < 11) {
          gamerTarget.startingXI.push(finalizedRookie.id);
        } else {
          gamerTarget.bench.push(finalizedRookie.id);
        }
      }

      const nextRounds = Math.max(0, off.gamerRookieDraftRoundsRemaining - 1);
      const nextCandidates =
        nextRounds > 0 && remainingRegens.length > 0
          ? drawRookieDraftCandidates(remainingRegens, off.gachaTemperature)
          : [];

      return {
        ...prev,
        players: nextPlayers,
        clubs: nextClubs,
        offseasonState: {
          ...off,
          regenPool: remainingRegens,
          gamerRookieDraftRoundsRemaining: nextRounds,
        },
        offseasonRookieCandidates: nextCandidates,
      };
    });
    notify('success', 'Prospek rookie akademi berhasil direkrut ke skuad!');
  };

  const handleSkipRookieDraft = () => {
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
          gamerRookieDraftRoundsRemaining: 0,
        },
        offseasonRookieCandidates: [],
        offseasonAiRegensDistributed: true,
        offseasonStage: 'TRANSFER_MARKET',
      };
    });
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

  const handleBarterPlayer = (gamerOutId: string, targetInId: string) => {
    if (!gamerClub) return;
    const target = state.players[targetInId];
    if (!target) return;
    const cost = getPlayerBarterCPCost(target.baseOvr);
    if (state.cp < cost) {
      notify('error', `CP tidak mencukupi (butuh ${cost} CP).`);
      return;
    }
    const attempt = attemptPlayerBarterWithProbability(
      state.players,
      state.clubs,
      gamerClub.id,
      gamerOutId,
      targetInId,
      state.cp
    );
    setState((prev) => ({
      ...prev,
      cp: Math.max(0, prev.cp - attempt.cpSpent),
      players: attempt.players,
      clubs: attempt.clubs,
    }));
    notify(attempt.accepted ? 'success' : 'error', attempt.message);
  };

  const handleBarterCoach = (targetCoachId: string) => {
    if (!gamerClub) return;
    const cost = TRANSFER_CP_COSTS.COACH_BARTER;
    if (state.cp < cost) {
      notify('error', `CP tidak mencukupi (butuh ${cost} CP).`);
      return;
    }
    const coach = state.coaches[targetCoachId];
    setState((prev) => ({
      ...prev,
      cp: prev.cp - cost,
      clubs: executeDirectCoachBarter(prev.clubs, gamerClub.id, targetCoachId),
    }));
    notify('success', `Pelatih ${coach?.name ?? targetCoachId} resmi bergabung (-${cost} CP).`);
  };

  const handleGachaFormation = () => {
    const cost = TRANSFER_CP_COSTS.FORMATION_GACHA;
    if (state.cp < cost) {
      notify('error', `CP tidak mencukupi (butuh ${cost} CP).`);
      return;
    }
    const locked = Object.values(state.formations).filter(
      (f) => !state.unlockedFormationIds.includes(f.id)
    );
    if (locked.length === 0) return;

    const coach = gamerClub ? state.coaches[gamerClub.coachId] : null;
    const temp = state.offseasonState?.gachaTemperature ?? 12;
    const [picked] = boltzmannSampleN(
      locked,
      1,
      (f) => (coach?.preferredFormations.includes(f.id) ? 85 : 75),
      temp
    );
    if (!picked) return;

    setState((prev) => ({
      ...prev,
      cp: prev.cp - cost,
      unlockedFormationIds: [...prev.unlockedFormationIds, picked.id],
    }));
    notify('success', `Formasi baru terbuka: ${picked.name} (-${cost} CP)!`);
  };

  const handleGachaStrategy = () => {
    const cost = TRANSFER_CP_COSTS.STRATEGY_GACHA;
    if (state.cp < cost) {
      notify('error', `CP tidak mencukupi (butuh ${cost} CP).`);
      return;
    }
    const locked = Object.values(state.strategies).filter(
      (s) => !state.unlockedStrategyIds.includes(s.id)
    );
    if (locked.length === 0) return;

    const coach = gamerClub ? state.coaches[gamerClub.coachId] : null;
    const temp = state.offseasonState?.gachaTemperature ?? 12;
    const [picked] = boltzmannSampleN(
      locked,
      1,
      (s) => (coach?.preferredTactic === s.id ? 85 : 75),
      temp
    );
    if (!picked) return;

    setState((prev) => ({
      ...prev,
      cp: prev.cp - cost,
      unlockedStrategyIds: [...prev.unlockedStrategyIds, picked.id],
    }));
    notify('success', `Strategi baru terbuka: ${picked.name} (-${cost} CP)!`);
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
        offseasonState: null,
        offseasonAwardsDisplay: null,
        offseasonStage: 'AWARDS_REPORT',
        offseasonRookieCandidates: [],
        offseasonAiRegensDistributed: false,
        lastAiTransferLogs: aiRes.transferLogs,
      };
    });
    setActiveTab('TACTICS');
    setShowAiTransferSummary(true);
    notify('success', 'Musim baru dimulai! Jadwal 38 pekan telah dirilis.');
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <TopHeader
        state={state}
        autoSaveSummary={saveSummaries.autoSave}
        manualSlotSummaries={saveSummaries.manualSlots}
        gamerRank={dashboardHudMetrics.gamerRank}
        avgMorale={dashboardHudMetrics.avgMorale}
        avgStamina={dashboardHudMetrics.avgStamina}
        isSeasonFinished={dashboardHudMetrics.isSeasonFinished}
        onOpenFyiModal={() => setFyiModalOpen(true)}
        onSimulateCurrentWeek={handleSimulateCurrentWeek}
        onEnterOffseason={handleEnterOffseason}
        onSaveToManualSlot={handleSaveToManualSlot}
        onLoadFromSlot={handleLoadFromSlot}
        onDeleteManualSlot={handleDeleteManualSlot}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onResetGame={handleResetGame}
      />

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
            candidateClubIds={state.gachaClubCandidateIds}
            continueSaveSummary={continueSaveSummary}
            onContinueCareer={handleContinueCareer}
            onDrawGachaClubs={handleDrawGachaClubs}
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
            onDrawFormations={handleDrawFormations}
            onToggleFormationCandidate={handleToggleFormationCandidate}
            onConfirmFormationStage={handleConfirmFormationStage}
            onDrawStrategies={handleDrawStrategies}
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

            {/* 5 Structured Dashboard Navigation Tabs */}
            <nav
              aria-label="Navigasi Dasbor"
              className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5 sm:grid-cols-5"
            >
              <button
                type="button"
                onClick={() => setActiveTab('TACTICS')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors ${
                  activeTab === 'TACTICS'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" />
                <span>Markas &amp; Taktik</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('SCOUTING')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors ${
                  activeTab === 'SCOUTING'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Compass className="h-4 w-4 shrink-0" />
                <span>Gacha Scouting</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('SQUAD')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors ${
                  activeTab === 'SQUAD'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" />
                <span>Skuad &amp; Rotasi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('STANDINGS')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors ${
                  activeTab === 'STANDINGS'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <CalendarDays className="h-4 w-4 shrink-0" />
                <span>Klasemen &amp; Jadwal</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('REPORTS')}
                className={`col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors sm:col-span-1 ${
                  activeTab === 'REPORTS'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300'
                }`}
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span>Laporan &amp; Award</span>
              </button>
            </nav>

            {activeTab === 'TACTICS' && (
              <TacticsSquadTab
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
                onAutoArrangeBestXI={handleAutoArrangeBestXI}
                onOpenAllFyiModal={() => setFyiModalOpen(true)}
              />
            )}

            {activeTab === 'SCOUTING' && (
              <GachaScoutingTab
                gamerClub={gamerClub}
                clubs={state.clubs}
                players={state.players}
                coaches={state.coaches}
                formations={state.formations}
                unlockedFormationIds={state.unlockedFormationIds}
                gamerRank={dashboardHudMetrics.gamerRank ?? 10}
                cp={state.cp}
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
              />
            )}

            {activeTab === 'STANDINGS' && (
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
                  showStandings
                  showLeaders={false}
                />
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
                  onSimulateCurrentWeek={handleSimulateCurrentWeek}
                  onEnterOffseason={handleEnterOffseason}
                  viewMode="SCHEDULE"
                />
              </div>
            )}

            {activeTab === 'REPORTS' && (
              <div className="space-y-6">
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
                  onSimulateCurrentWeek={handleSimulateCurrentWeek}
                  onEnterOffseason={handleEnterOffseason}
                  viewMode="REPORTS"
                />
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

        {state.screen === 'OFFSEASON' && gamerClub && state.offseasonState && (
          <OffseasonScreen
            cp={state.cp}
            gamerClub={gamerClub}
            clubs={state.clubs}
            players={state.players}
            coaches={state.coaches}
            formations={state.formations}
            strategies={state.strategies}
            unlockedFormationIds={state.unlockedFormationIds}
            unlockedStrategyIds={state.unlockedStrategyIds}
            offseasonState={state.offseasonState}
            awardsDisplay={state.offseasonAwardsDisplay}
            offseasonStage={state.offseasonStage}
            rookieCandidates={state.offseasonRookieCandidates}
            onProceedToRegenDraft={handleProceedToRegenDraft}
            onSelectReplacementCoach={handleSelectReplacementCoach}
            onPickRookie={handlePickRookie}
            onSkipRookieDraft={handleSkipRookieDraft}
            onProceedToMarket={handleProceedToMarket}
            onBarterPlayer={handleBarterPlayer}
            onBarterCoach={handleBarterCoach}
            onGachaFormation={handleGachaFormation}
            onGachaStrategy={handleGachaStrategy}
            onStartNextSeason={handleStartNextSeason}
          />
        )}
      </main>

      {/* Modal Panduan Lengkap 10 Rahasia Sistem Simulasi */}
      <SystemFyiModal
        open={fyiModalOpen && SYSTEM_MECHANICS_FYI_TIPS.length > 0}
        onClose={() => setFyiModalOpen(false)}
      />
    </div>
  );
}

export default App;
