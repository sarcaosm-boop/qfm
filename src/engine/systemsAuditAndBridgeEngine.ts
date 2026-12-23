// ============================================================================
// SYSTEMS AUDIT & BRIDGE ENGINE
// - Weekly Virtual Reserve & Youth Match XP + seasonOvrDelta
// - Tactical Alignment (Manager vs Head Coach) & Cohesion Adaptation
// - End-of-Season Cash Projection & Auto-Fix Starting XI
// - Assistant Coach Post-Match Evaluation (2-3 lines)
// File: src/engine/systemsAuditAndBridgeEngine.ts
// ============================================================================

import type { Coach, Formation, MatchSimulationResult, Player, Strategy } from './quantumEngine';
import type { ClubState } from './seasonEngine';
import { offlineSaveStorage } from '../utils/androidBridge';

export const SEASON_OVR_DELTA_STORAGE_KEY = 'qp_season_ovr_delta_v1';
export const TACTICAL_ADAPTATION_STORAGE_KEY = 'qp_tactical_adaptation_v1';

export interface SeasonOvrDeltaEntry {
  startSeason: number;
  startOvr: number;
  currentOvr: number;
  delta: number;
  xpProgress: number; // 0..100 menuju kenaikan +1 OVR
}

export function loadSeasonOvrDeltaMap(): Record<string, SeasonOvrDeltaEntry> {
  try {
    const raw = offlineSaveStorage.loadSync<Record<string, SeasonOvrDeltaEntry> | null>(
      SEASON_OVR_DELTA_STORAGE_KEY,
      null
    );
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function getPlayerSeasonOvrDelta(
  playerId: string,
  currentOvr?: number
): number {
  const map = loadSeasonOvrDeltaMap();
  const entry = map[playerId];
  if (!entry) return 0;
  if (typeof currentOvr === 'number') {
    return currentOvr - entry.startOvr;
  }
  return entry.delta;
}

/**
 * Simulasi perkembangan mingguan otomatis (Virtual Reserve/Academy Match XP)
 * untuk seluruh pemain di squadTier 'RESERVE' dan 'YOUTH' setiap pekan selesai.
 */
export function runWeeklyReserveAndYouthProgression(params: {
  season: number;
  matchweek: number;
  clubs: Record<string, ClubState>;
  coaches: Record<string, Coach>;
  players: Record<string, Player>;
}): {
  clubs: Record<string, ClubState>;
  players: Record<string, Player>;
  deltaMap: Record<string, SeasonOvrDeltaEntry>;
  upgradedCount: number;
} {
  const { season, matchweek, clubs, coaches, players } = params;
  const prevMap = loadSeasonOvrDeltaMap();
  const nextMap: Record<string, SeasonOvrDeltaEntry> = { ...prevMap };
  const nextClubs: Record<string, ClubState> = { ...clubs };
  const nextPlayers: Record<string, Player> = { ...players };
  let upgradedCount = 0;

  for (const club of Object.values(clubs)) {
    const roster = club.reserveAcademyRoster;
    if (!roster || roster.length === 0) continue;

    const coach = coaches[club.coachId];
    const youthDevAttr =
      coach?.playerDevelopment ??
      Math.round(Math.min(95, Math.max(55, (coach?.tacticalRating ?? coach?.rating ?? 72) * 0.94)));

    const updatedRoster = roster.map((rp) => {
      const existing = nextMap[rp.id];
      const baseEntry: SeasonOvrDeltaEntry =
        existing && existing.startSeason === season
          ? { ...existing }
          : {
              startSeason: season,
              startOvr: rp.overall,
              currentOvr: rp.overall,
              delta: 0,
              xpProgress: 0,
            };

      const potGap = Math.max(0, (rp.potential ?? rp.overall + 4) - rp.overall);
      if (potGap === 0 || rp.age >= 26) {
        baseEntry.currentOvr = rp.overall;
        baseEntry.delta = rp.overall - baseEntry.startOvr;
        nextMap[rp.id] = baseEntry;
        return rp;
      }

      // Faktor usia, gap potensi, dan youthDevelopment pelatih
      const ageFactor =
        rp.age <= 18 ? 1.45 : rp.age <= 20 ? 1.25 : rp.age <= 22 ? 0.95 : 0.6;
      const coachFactor = 0.7 + (youthDevAttr / 100) * 0.75;
      const deterministicJitter = ((rp.id.charCodeAt(0) + matchweek * 7) % 5) * 0.6;
      const xpGain = Math.round(
        Math.min(34, (10 + potGap * 0.9) * ageFactor * coachFactor + deterministicJitter)
      );

      let nextXp = baseEntry.xpProgress + xpGain;
      let nextOvr = rp.overall;
      if (nextXp >= 100 && nextOvr < (rp.potential ?? 95)) {
        nextXp -= 100;
        nextOvr += 1;
        upgradedCount += 1;
      }

      baseEntry.xpProgress = Math.min(99, nextXp);
      baseEntry.currentOvr = nextOvr;
      baseEntry.delta = nextOvr - baseEntry.startOvr;
      nextMap[rp.id] = baseEntry;

      if (nextOvr === rp.overall) return rp;

      if (nextPlayers[rp.id]) {
        nextPlayers[rp.id] = {
          ...nextPlayers[rp.id],
          baseOvr: nextOvr,
          overall: nextOvr,
        };
      }
      return {
        ...rp,
        overall: nextOvr,
      };
    });

    nextClubs[club.id] = {
      ...club,
      reserveAcademyRoster: updatedRoster,
    };
  }

  offlineSaveStorage.save(SEASON_OVR_DELTA_STORAGE_KEY, nextMap);
  return {
    clubs: nextClubs,
    players: nextPlayers,
    deltaMap: nextMap,
    upgradedCount,
  };
}

// ============================================================================
// TACTICAL ALIGNMENT (MANAGER VS HEAD COACH)
// ============================================================================

export interface TacticalAlignmentReport {
  score: number; // 0..100
  status: 'ALIGNED' | 'PARTIAL' | 'ADAPTING';
  label: string;
  cohesionDelta: number;
  adaptationWeeksLeft: number;
  preferredFormationLabel: string;
  preferredPhilosophyLabel: string;
  explanation: string;
}

function normalizeToken(s: string | undefined): string {
  return (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function computeTacticalAlignment(params: {
  formationId: string;
  formations: Record<string, Formation>;
  strategyId: string;
  strategies: Record<string, Strategy>;
  coach?: Coach;
}): TacticalAlignmentReport {
  const { formationId, formations, strategyId, strategies, coach } = params;
  const activeFormationName = formations[formationId]?.name ?? formationId;
  const activeStrategy = strategies[strategyId];
  const activeStrategyName = activeStrategy?.name ?? strategyId;

  const prefFormation =
    coach?.preferredFormations?.[0] ?? activeFormationName;

  const prefFormList = (coach?.preferredFormations ?? [activeFormationName]).map(
    normalizeToken
  );

  const prefPhilosophy =
    coach?.preferredPhilosophy ?? coach?.preferredTactic ?? 'Seimbang';

  const normActiveForm = normalizeToken(activeFormationName);
  const normActiveFormId = normalizeToken(formationId);
  const exactFormMatch = prefFormList.some(
    (pf) => pf && (normActiveForm.includes(pf) || pf.includes(normActiveForm) || normActiveFormId.includes(pf))
  );
  const activeBackLine = activeFormationName.match(/\d/)?.[0] ?? '4';
  const prefBackLine = String(prefFormation).match(/\d/)?.[0] ?? '4';
  const formationScore = exactFormMatch ? 55 : activeBackLine === prefBackLine ? 34 : 18;

  const normActiveStrat = normalizeToken(activeStrategyName + ' ' + strategyId);
  const normPrefPhil = normalizeToken(prefPhilosophy);
  const exactPhilMatch =
    Boolean(normPrefPhil) &&
    (normActiveStrat.includes(normPrefPhil.slice(0, 5)) ||
      normPrefPhil.includes(normActiveStrat.slice(0, 5)));
  const philosophyScore = exactPhilMatch
    ? 45
    : normActiveStrat.includes('balanced') || normPrefPhil.includes('balanced') || normPrefPhil.includes('seimbang')
      ? 30
      : 20;

  const score = Math.max(25, Math.min(100, formationScore + philosophyScore));

  if (score >= 80) {
    return {
      score,
      status: 'ALIGNED',
      label: 'Selaras Penuh',
      cohesionDelta: 5,
      adaptationWeeksLeft: 0,
      preferredFormationLabel: String(prefFormation),
      preferredPhilosophyLabel: String(prefPhilosophy),
      explanation: 'Taktik selaras dengan filosofi pelatih kepala (+5 Kohesi Taktis).',
    };
  }
  if (score >= 60) {
    return {
      score,
      status: 'PARTIAL',
      label: 'Adaptasi Ringan',
      cohesionDelta: 0,
      adaptationWeeksLeft: 1,
      preferredFormationLabel: String(prefFormation),
      preferredPhilosophyLabel: String(prefPhilosophy),
      explanation: 'Cukup selaras; skuad hanya butuh 1 laga penyesuaian ringan.',
    };
  }
  return {
    score,
    status: 'ADAPTING',
    label: 'Fase Adaptasi',
    cohesionDelta: -3,
    adaptationWeeksLeft: 3,
    preferredFormationLabel: String(prefFormation),
    preferredPhilosophyLabel: String(prefPhilosophy),
    explanation: 'Berbeda dari preferensi pelatih; adaptasi bertahap berlangsung 2–3 laga (taktik tetap bebas diubah).',
  };
}

// ============================================================================
// END-OF-SEASON CASH PROJECTION
// ============================================================================

export function computeEndOfSeasonCashProjection(params: {
  treasuryCash: number;
  currentWeek: number;
  annualMainWagePayroll: number;
  weeklyNetNonWageEstimate?: number;
}): {
  remainingWeeks: number;
  weeklyWageBill: number;
  projectedEndCash: number;
  isHealthy: boolean;
} {
  const {
    treasuryCash,
    currentWeek,
    annualMainWagePayroll,
    weeklyNetNonWageEstimate = 1.65,
  } = params;
  const remainingWeeks = Math.max(0, 38 - currentWeek + 1);
  const weeklyWageBill = annualMainWagePayroll / 38;
  const projectedEndCash = Number(
    (
      treasuryCash +
      (weeklyNetNonWageEstimate - weeklyWageBill) * remainingWeeks
    ).toFixed(2)
  );
  return {
    remainingWeeks,
    weeklyWageBill: Number(weeklyWageBill.toFixed(2)),
    projectedEndCash,
    isHealthy: projectedEndCash >= 0,
  };
}

// ============================================================================
// AUTO-FIX STARTING XI (1-KETUK)
// ============================================================================

export function computeAutoFixStartingXI(params: {
  club: ClubState;
  players: Record<string, Player>;
  fatigueThreshold?: number;
}): {
  nextStartingXI: string[];
  nextBench: string[];
  swaps: Array<{ outName: string; inName: string; reason: string }>;
} {
  const { club, players, fatigueThreshold = 65 } = params;
  const nextXI = [...club.startingXI];
  const xiSet = new Set(nextXI);
  const pool = club.bench
    .map((id) => players[id])
    .filter((p): p is Player => Boolean(p) && !xiSet.has(p.id))
    .filter(
      (p) =>
        (p.injuryMatchesRemaining ?? 0) <= 0 &&
        (p.suspendedMatchesRemaining ?? 0) <= 0 &&
        (p.stamina ?? 100) >= fatigueThreshold
    );
  const usedIds = new Set<string>();
  const swaps: Array<{ outName: string; inName: string; reason: string }> = [];

  for (let i = 0; i < nextXI.length; i++) {
    const pid = nextXI[i];
    const p = players[pid];
    if (!p) continue;
    const isInj = (p.injuryMatchesRemaining ?? 0) > 0;
    const isSusp = (p.suspendedMatchesRemaining ?? 0) > 0;
    const isTired = (p.stamina ?? 100) < fatigueThreshold;
    if (!isInj && !isSusp && !isTired) continue;

    const candidates = pool
      .filter((c) => !usedIds.has(c.id))
      .sort((a, b) => {
        const samePosA = a.primaryPos === p.primaryPos ? 1 : 0;
        const samePosB = b.primaryPos === p.primaryPos ? 1 : 0;
        if (samePosA !== samePosB) return samePosB - samePosA;
        const isGkA = a.primaryPos === 'GK' ? 1 : 0;
        const isGkB = b.primaryPos === 'GK' ? 1 : 0;
        if (p.primaryPos === 'GK' && isGkA !== isGkB) return isGkB - isGkA;
        const scoreA = (a.overall ?? a.baseOvr) * 0.7 + (a.stamina ?? 85) * 0.3;
        const scoreB = (b.overall ?? b.baseOvr) * 0.7 + (b.stamina ?? 85) * 0.3;
        return scoreB - scoreA;
      });
    const replacement = candidates[0];
    if (!replacement) continue;

    usedIds.add(replacement.id);
    nextXI[i] = replacement.id;
    swaps.push({
      outName: p.name,
      inName: replacement.name,
      reason: isInj ? 'Cedera' : isSusp ? 'Skorsing' : 'Lelah',
    });
  }

  const finalXiSet = new Set(nextXI);
  const allSquadIds = [...club.startingXI, ...club.bench];
  const nextBench = Array.from(new Set(allSquadIds)).filter(
    (id) => !finalXiSet.has(id)
  );

  return { nextStartingXI: nextXI, nextBench, swaps };
}

// ============================================================================
// EVALUASI ASISTEN PELATIH PASCA-LAGA (2-3 BARIS)
// ============================================================================

export function generateAssistantCoachPostMatchReview(params: {
  result: MatchSimulationResult;
  gamerClubId: string;
}): string[] {
  const { result, gamerClubId } = params;
  const isHome = result.homeClubId === gamerClubId;
  const myGoals = isHome ? result.homeGoals : result.awayGoals;
  const oppGoals = isHome ? result.awayGoals : result.homeGoals;
  const stats = result.matchStats;

  const lines: string[] = [];

  if (stats) {
    const myPoss = isHome ? stats.home.possession : stats.away.possession;
    const oppPoss = isHome ? stats.away.possession : stats.home.possession;
    const possDiff = myPoss - oppPoss;
    if (possDiff >= 8) {
      lines.push(
        `Penguasaan bola dominan (${myPoss}% vs ${oppPoss}%): sirkulasi lini tengah berjalan efektif dan membatasi transisi lawan.`
      );
    } else if (possDiff <= -8) {
      lines.push(
        `Penguasaan bola kalah (${myPoss}% vs ${oppPoss}%): pertimbangkan pressing lebih rapi atau gelandang jangkar tambahan agar tidak terus tertekan.`
      );
    } else {
      lines.push(
        `Duel lini tengah berimbang (${myPoss}% vs ${oppPoss}%): efektivitas penyelesaian akhir menjadi pembeda utama skor ${myGoals}-${oppGoals}.`
      );
    }

    const myShots = isHome ? stats.home.shotsOnTarget : stats.away.shotsOnTarget;
    const oppShots = isHome ? stats.away.shotsOnTarget : stats.home.shotsOnTarget;
    if (myShots > oppShots + 1) {
      lines.push(
        `Kualitas peluang unggul (${myShots} vs ${oppShots} tepat sasaran) — pertahankan variasi serangan ke kotak penalti.`
      );
    } else if (oppShots > myShots + 1) {
      lines.push(
        `Lawan mencatat lebih banyak tembakan tepat sasaran (${oppShots} vs ${myShots}) — rapatkan blok pertahanan di zona half-space.`
      );
    }
  } else {
    lines.push(
      `Skor akhir ${myGoals}-${oppGoals}: ritme pertandingan menuntut konsentrasi penuh sepanjang dua babak.`
    );
  }

  // Evaluasi stamina babak kedua & penutup
  const myStaminaDropNote =
    myGoals < oppGoals
      ? 'Intensitas menurun pada 20 menit akhir — siapkan rotasi lebih awal bagi pemain dengan stamina di bawah 70%.'
      : 'Disiplin fisik babak kedua terjaga baik; pantau kebugaran Starting XI sebelum laga berikutnya.';
  lines.push(myStaminaDropNote);

  return lines.slice(0, 3);
}
