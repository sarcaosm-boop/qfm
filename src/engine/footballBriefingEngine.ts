// ============================================================================
// FOOTBALL BRIEFING ENGINE — JEMBATAN INFORMASI SEPAK BOLA
// - Saran Asisten Direktur (Direktur Teknik) di Club Office & Offseason
// - Catatan Asisten Pelatih (Tactical Alignment & Analisis Pasca-Laga)
// - Portal Berita & Media Liga Dinamis (Quantum Pitch Press)
// - Tips Papan Taktik Kontekstual 1 Baris (Mobile Portrait)
// File: src/engine/footballBriefingEngine.ts
// ============================================================================

import type { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { DynastyLedger } from '../types/dynastyLedger';
import type {
  Coach,
  Formation,
  MatchSimulationResult,
  Player,
  Strategy,
} from './quantumEngine';
import type { ClubState, LeagueStandingRow } from './seasonEngine';
import {
  FFP_CONSTANTS,
  calculateClubAllSquadAndCoachPayroll,
  evaluateClubLiveFfpStatus,
} from './balancingAndAntiExploitEngine';
import {
  computeTacticalAlignment,
  type TacticalAlignmentReport,
} from './systemsAuditAndBridgeEngine';
import { CBA_CONSTANTS } from './cbaCapAndDraftEngine';
import { partitionReserveAndYouthRoster } from './squadAndStatsCoreEngine';

export type BriefingSeverity = 'CRITICAL' | 'WARNING' | 'INFO' | 'POSITIVE';

export interface DirectorBriefingItem {
  id: string;
  category: 'CBA' | 'FFP' | 'CONTRACT' | 'AWARD';
  severity: BriefingSeverity;
  title: string;
  message: string;
  badgeText?: string;
}

export interface QuantumPitchPressArticle {
  id: string;
  category: 'TRANSFER' | 'KLASEMEN' | 'DRAMA_LAGA' | 'FFP_REKOR';
  outletLabel: string;
  headline: string;
  body: string;
  weekLabel: string;
  tone: 'AMBER' | 'EMERALD' | 'ROSE' | 'SKY';
}

export interface AssistantCoachAlignmentNote {
  alignment: TacticalAlignmentReport;
  comment: string;
  adaptationEstimateLabel: string;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function formatEuro(val: number): string {
  return `€${val.toFixed(2).replace('.', ',')}M`;
}

// ============================================================================
// 1. SARAN ASISTEN DIREKTUR (DIREKTUR TEKNIK)
// ============================================================================

export function generateDirectorBriefings(params: {
  club: ClubEntity;
  currentMatchweek: number;
  currentLeagueRank?: number;
  isOffseason?: boolean;
  seasonPlayers?: Player[];
  pendingReserveCount?: number;
  pendingYouthCount?: number;
  totalLeagueMatches?: number;
}): DirectorBriefingItem[] {
  const {
    club,
    currentMatchweek,
    currentLeagueRank = 10,
    isOffseason = false,
    seasonPlayers = [],
    pendingReserveCount,
    pendingYouthCount,
    totalLeagueMatches = 38,
  } = params;

  const items: DirectorBriefingItem[] = [];
  const { reserve, youth } = partitionReserveAndYouthRoster(
    club.reserveAcademyRoster ?? []
  );

  // a. Peringatan CBA & Cap-Exempt
  const payrollTotals = calculateClubAllSquadAndCoachPayroll(club);
  const mainCapPayroll = payrollTotals.mainSquadPayroll;
  const capUtilPct = round1(
    (mainCapPayroll / Math.max(1, CBA_CONSTANTS.SOFT_SALARY_CAP)) * 100
  );
  if (mainCapPayroll > CBA_CONSTANTS.LUXURY_TAX_LINE) {
    items.push({
      id: 'dir-cba-tax',
      category: 'CBA',
      severity: 'CRITICAL',
      title: 'Beban Gaji Skuad Utama Melewati Ambang Pajak',
      message: `Tagihan gaji Tim Utama (${formatEuro(mainCapPayroll)}) sudah melewati ambang pajak mewah (${formatEuro(CBA_CONSTANTS.LUXURY_TAX_LINE)}). Ingat, ${reserve.length} pemain Reserve dan ${youth.length} pemain Youth berstatus bebas Salary Cap (Cap-Exempt), jadi Anda tetap aman menyimpan prospek di luar skuad 25.`,
      badgeText: `CBA ${capUtilPct}%`,
    });
  } else if (mainCapPayroll > CBA_CONSTANTS.SOFT_SALARY_CAP * 0.9) {
    items.push({
      id: 'dir-cba-tight',
      category: 'CBA',
      severity: 'WARNING',
      title: 'Ruang Gaji CBA Skuad Utama Mulai Sempit',
      message: `Ruang tersisa untuk kontrak utama tinggal sedikit (${formatEuro(Math.max(0, CBA_CONSTANTS.SOFT_SALARY_CAP - mainCapPayroll))}). Pemain Reserve (${reserve.length}) dan Youth (${youth.length}) tidak memotong batas gaji utama.`,
      badgeText: 'Cap-Exempt',
    });
  } else {
    items.push({
      id: 'dir-cba-ok',
      category: 'CBA',
      severity: 'POSITIVE',
      title: 'Struktur Gaji CBA Sehat & Fleksibel',
      message: `Hanya skuad utama (${club.roster.length}/25) yang dihitung ke Batas Gaji CBA (${capUtilPct}%). Seluruh ${reserve.length} pemain Reserve & ${youth.length} Akademi Youth bebas batas gaji (Cap-Exempt).`,
      badgeText: `CBA ${capUtilPct}%`,
    });
  }

  // b. Peringatan Dini Status FIFA FFP
  const liveFfp = evaluateClubLiveFfpStatus({
    club,
    currentMatchweek: Math.max(1, Math.min(totalLeagueMatches, currentMatchweek)),
    currentLeagueRank,
  });
  if (liveFfp.activeFfpSanction === 'TRANSFER_EMBARGO') {
    items.push({
      id: 'dir-ffp-embargo',
      category: 'FFP',
      severity: 'CRITICAL',
      title: 'Sanksi Berat FFP: Embargo Transfer Aktif',
      message:
        'Klub dilarang membeli pemain baru musim ini karena pelanggaran neraca 3 musim. Fokuskan penguatan lewat promosi Reserve/Youth dan perpanjangan internal sambil menyehatkan kas.',
      badgeText: 'Embargo FFP',
    });
  } else if (liveFfp.activeFfpSanction === 'SELL_TO_BUY') {
    items.push({
      id: 'dir-ffp-s2b',
      category: 'FFP',
      severity: 'CRITICAL',
      title: 'Aturan Sell-to-Buy FFP Sedang Berjalan',
      message: `Belanja transfer tidak boleh melampaui hasil penjualan pemain. Sisa ruang belanja saat ini: ${formatEuro(liveFfp.sellToBuyRemainingAllowanceMillions)}.`,
      badgeText: 'Sell-to-Buy',
    });
  } else if (
    liveFfp.squadCostRatioPct >= 85 ||
    liveFfp.isRollingDeficitBreached ||
    liveFfp.hasOverduePayables
  ) {
    items.push({
      id: 'dir-ffp-danger',
      category: 'FFP',
      severity: 'CRITICAL',
      title: 'Alarm Merah FIFA FFP — Risiko Denda & Sanksi',
      message: `Rasio biaya skuad (SCR) berada di ${liveFfp.squadCostRatioPct.toFixed(1)}% dengan saldo bergulir 3 musim ${formatEuro(liveFfp.rolling3SeasonBalanceMillions)}. Tanpa penjualan pemain atau efisiensi gaji, klub berisiko terkena sanksi Sell-to-Buy atau denda bonus klasemen.`,
      badgeText: `SCR ${liveFfp.squadCostRatioPct.toFixed(0)}%`,
    });
  } else if (
    liveFfp.squadCostRatioPct >= 70 ||
    liveFfp.isScrWarning
  ) {
    items.push({
      id: 'dir-ffp-warn',
      category: 'FFP',
      severity: 'WARNING',
      title: 'Peringatan Dini SCR Mendekati Batas Sehat 75%',
      message: `Rasio biaya skuad sudah menyentuh ${liveFfp.squadCostRatioPct.toFixed(1)}% dari proyeksi pendapatan. Pertimbangkan menahan belanja agresif agar status FFP tetap hijau (+2 Popularitas akhir musim).`,
      badgeText: `SCR ${liveFfp.squadCostRatioPct.toFixed(0)}%`,
    });
  } else {
    items.push({
      id: 'dir-ffp-ok',
      category: 'FFP',
      severity: 'INFO',
      title: 'Neraca FIFA FFP Aman untuk Musim Ini',
      message: `SCR berada di ${liveFfp.squadCostRatioPct.toFixed(1)}% (target sehat ≤ ${FFP_CONSTANTS.SCR_HEALTHY_LIMIT_PCT}%). Defisit kumulatif 3 musim terjaga aman di ${formatEuro(liveFfp.rolling3SeasonBalanceMillions)}.`,
      badgeText: 'FFP Patuh',
    });
  }

  // c. Pengingat Tenggat Kontrak Reserve & Youth
  const expiringReserve =
    typeof pendingReserveCount === 'number'
      ? pendingReserveCount
      : reserve.filter((p) => (p.contract?.yearsRemaining ?? 0) <= 1).length;
  const expiringYouth =
    typeof pendingYouthCount === 'number'
      ? pendingYouthCount
      : youth.filter((p) => (p.contract?.yearsRemaining ?? 0) <= 1).length;

  if (expiringReserve > 0 || expiringYouth > 0) {
    const parts: string[] = [];
    if (expiringReserve > 0) {
      parts.push(
        `${expiringReserve} pemain Reserve (otomatis jadi Free Agent bila tidak diperpanjang)`
      );
    }
    if (expiringYouth > 0) {
      parts.push(
        `${expiringYouth} prospek Youth (tidak bisa diperpanjang sebagai Youth — wajib promosi ke Tim Utama atau dilepas)`
      );
    }
    items.push({
      id: 'dir-contract-deadline',
      category: 'CONTRACT',
      severity: isOffseason || currentMatchweek >= 30 ? 'WARNING' : 'INFO',
      title: 'Tenggat Kontrak Reserve & Akademi Youth',
      message: `Segera siapkan keputusan untuk ${parts.join(' serta ')}. Pastikan slot skuad utama (<25) mencukupi jika berencana mempromosikan bakat muda.`,
      badgeText: `${expiringReserve + expiringYouth} Jatuh Tempo`,
    });
  }

  // d. Peringatan Syarat Kelayakan Penghargaan (Minimal 60% Laga Liga)
  const minAppsRequired = Math.ceil(totalLeagueMatches * 0.6);
  const matchesRemaining = Math.max(0, totalLeagueMatches - currentMatchweek + 1);
  if (!isOffseason && currentMatchweek >= 14 && seasonPlayers.length > 0) {
    const starAtRisk = seasonPlayers
      .filter((p) => (p.overall ?? p.baseOvr) >= 77)
      .sort((a, b) => (b.overall ?? b.baseOvr) - (a.overall ?? a.baseOvr))
      .find((p) => {
        const apps = p.seasonApps ?? 0;
        const maxPossible = apps + matchesRemaining;
        return apps < minAppsRequired && maxPossible >= minAppsRequired - 2;
      });

    if (starAtRisk) {
      const apps = starAtRisk.seasonApps ?? 0;
      const needed = Math.max(0, minAppsRequired - apps);
      items.push({
        id: 'dir-award-elig',
        category: 'AWARD',
        severity: needed >= matchesRemaining ? 'WARNING' : 'INFO',
        title: `Ambang Award: ${starAtRisk.name}`,
        message: `Bintang klub Anda baru mengoleksi ${apps} penampilan (syarat award liga minimal ${minAppsRequired} laga atau 60%). Ia perlu tampil dalam ${needed} dari ${matchesRemaining} laga tersisa agar tetap masuk nominasi akhir musim.`,
        badgeText: `${apps}/${minAppsRequired} Laga`,
      });
    }
  } else if (isOffseason) {
    items.push({
      id: 'dir-award-rule',
      category: 'AWARD',
      severity: 'INFO',
      title: 'Standar Penilaian Penghargaan Liga',
      message: `Seluruh nominasi Ballon d'Or, Sepatu Emas, Playmaker, dan Sarung Tangan Emas wajib memenuhi syarat minimal ${minAppsRequired} penampilan liga (60%) — pemain muda (≤21 thn) minimal 50%.`,
      badgeText: 'Syarat 60%',
    });
  }

  return items;
}

// ============================================================================
// 2. CATATAN ASISTEN PELATIH (TAKTIK & EVALUASI PASCA-LAGA)
// ============================================================================

export function generateAssistantCoachAlignmentNote(params: {
  formationId: string;
  formations: Record<string, Formation>;
  strategyId: string;
  strategies: Record<string, Strategy>;
  coach?: Coach;
}): AssistantCoachAlignmentNote {
  const alignment = computeTacticalAlignment(params);
  const coachName = params.coach?.name ?? 'Pelatih Kepala';

  let comment: string;
  let adaptationEstimateLabel: string;

  if (alignment.score >= 80) {
    comment = `Skuad langsung klik dengan ide bermain ${coachName}. Transisi dan pressing berjalan mulus berkat kecocokan formasi ${alignment.preferredFormationLabel} dan filosofi ${alignment.preferredPhilosophyLabel}.`;
    adaptationEstimateLabel = '0 Laga Adaptasi (Bonus +5 Kohesi)';
  } else if (alignment.score >= 60) {
    comment = `Pendekatan Anda masih sejalur dengan gaya ${coachName}, meski ada sedikit variasi detail. Beri ruang 1 pertandingan resmi agar pergerakan lini tengah semakin otomatis.`;
    adaptationEstimateLabel = 'Estimasi ~1 Laga Adaptasi';
  } else {
    comment = `Skema ini cukup bertolak belakang dengan kebiasaan ${coachName} (${alignment.preferredFormationLabel} · ${alignment.preferredPhilosophyLabel}). Anda tetap bebas memakainya, tetapi butuh 2–3 laga adaptasi sebelum kekompakan tim pulih penuh.`;
    adaptationEstimateLabel = 'Estimasi 2–3 Laga Adaptasi';
  }

  return {
    alignment,
    comment,
    adaptationEstimateLabel,
  };
}

export function generateAssistantCoachPostMatchBriefing(params: {
  result: MatchSimulationResult;
  gamerClubId: string;
}): string[] {
  const { result, gamerClubId } = params;
  const isHome = result.homeClubId === gamerClubId;
  const myGoals = isHome ? result.homeGoals : result.awayGoals;
  const oppGoals = isHome ? result.awayGoals : result.homeGoals;
  const stats = result.matchStats;
  const lines: string[] = [];

  // 1. Penguasaan bola & efektivitas pressing / peluang
  if (stats) {
    const mySide = isHome ? stats.home : stats.away;
    const oppSide = isHome ? stats.away : stats.home;
    const possDiff = mySide.possession - oppSide.possession;
    const shotsDiff = mySide.shotsOnTarget - oppSide.shotsOnTarget;
    const pressingActive = mySide.fouls >= 10 || mySide.shots >= 13;

    if (possDiff >= 8 && shotsDiff >= 1) {
      lines.push(
        `Dominasi bola sangat efektif (${mySide.possession}% vs ${oppSide.possession}%) dan langsung berbuah ${mySide.shotsOnTarget} tembakan tepat sasaran — alur build-up kita sukses mengunci lawan.`
      );
    } else if (possDiff <= -8 && myGoals >= oppGoals) {
      lines.push(
        `Meski kalah penguasaan bola (${mySide.possession}% vs ${oppSide.possession}%), pressing dan serangan balik kita tampil klinis dengan ${mySide.shotsOnTarget} tembakan tepat sasaran.`
      );
    } else if (possDiff <= -8) {
      lines.push(
        `Lawan mendominasi sirkulasi bola (${oppSide.possession}% vs ${mySide.possession}%). Pertimbangkan pressing blok menengah dan tambahan gelandang jangkar agar tidak terus digempur.`
      );
    } else if (pressingActive) {
      lines.push(
        `Intensitas pressing cukup tinggi sepanjang laga (${mySide.shots} percobaan, ${mySide.fouls} pelanggaran), membuat laga berjalan ketat di area tengah.`
      );
    } else {
      lines.push(
        `Duel penguasaan bola berimbang (${mySide.possession}% vs ${oppSide.possession}%), sehingga ketajaman penyelesaian akhir menjadi pembeda skor ${myGoals}–${oppGoals}.`
      );
    }
  } else {
    lines.push(
      `Skor akhir ${myGoals}–${oppGoals} menuntut kedisiplinan transisi dan konsentrasi tinggi di kedua kotak penalti.`
    );
  }

  // 2. Insiden VAR & drama injury time FIFA
  const matchEvents = result.matchEvents ?? [];
  const goals = result.goals ?? [];
  const varCountFromEvents = matchEvents.filter((ev) =>
    /var|saot|dianulir|disallowed|offside/i.test(
      `${ev.type ?? ''} ${ev.title ?? ''} ${ev.narrative ?? ''}`
    )
  ).length;
  const totalVarIncidents = Math.max(
    varCountFromEvents,
    result.hadVarControversyInMatch ? 1 : 0
  );
  const stoppageGoals = goals.filter(
    (g) =>
      g.displayMinuteLabel?.includes('+') ||
      g.minute > 90 ||
      Boolean(g.stoppageExtraMinute && g.stoppageExtraMinute > 0)
  );
  const lateGoalsAfter75 = goals.filter((g) => g.minute >= 75);

  if (stoppageGoals.length > 0 && totalVarIncidents > 0) {
    lines.push(
      `Laga penuh drama: terjadi ${totalVarIncidents} intervensi VAR/SAOT dan ${stoppageGoals.length} gol krusial di masa injury time FIFA yang mengubah momentum pertandingan.`
    );
  } else if (stoppageGoals.length > 0) {
    const label = stoppageGoals[0].displayMinuteLabel ?? `${stoppageGoals[0].minute}'`;
    lines.push(
      `Fokus hingga peluit panjang sangat menentukan — gol di masa tambahan waktu (${label}) membuktikan pentingnya ketenangan di injury time FIFA.`
    );
  } else if (totalVarIncidents > 0) {
    lines.push(
      `Teknologi VAR/SAOT ikut mewarnai pertandingan (${totalVarIncidents} insiden). Pastikan garis pertahanan tetap disiplin menjaga jebakan offside.`
    );
  }

  // 3. Stamina 15 menit akhir
  if (lines.length < 3) {
    const myLateConceded = lateGoalsAfter75.filter(
      (g) => g.teamId !== gamerClubId
    ).length;
    if (myLateConceded > 0) {
      lines.push(
        `Waspadai 15 menit akhir: kebobolan ${myLateConceded} gol setelah menit 75' menjadi tanda kelelahan fisik. Gunakan jendela pergantian lebih awal bagi pemain dengan stamina di bawah 70%.`
      );
    } else if (myGoals < oppGoals) {
      lines.push(
        `Daya gedor pada 15 menit akhir sedikit menurun saat mengejar ketertinggalan — maksimalkan jatah 5 pergantian (dan jeda Half-Time yang bebas jendela) untuk menjaga energi.`
      );
    } else {
      lines.push(
        `Ketahanan fisik 15 menit akhir terjaga solid tanpa kehilangan organisasi bertahan. Tetap pantau pemain dengan stamina < 65% jelang laga berikutnya.`
      );
    }
  }

  return lines.slice(0, 3);
}

// ============================================================================
// 3. PORTAL BERITA & MEDIA LIGA DINAMIS (QUANTUM PITCH PRESS)
// ============================================================================

export function generateQuantumPitchPressArticles(params: {
  season: number;
  currentWeek: number;
  matchweek: number;
  isTransferWindowOpen: boolean;
  transferWindowLabel?: string | null;
  isOffseason?: boolean;
  standings?: LeagueStandingRow[];
  clubs: Record<string, ClubState>;
  gamerClubId?: string;
  lastWeekResults?: MatchSimulationResult[];
  dynastyLedger?: DynastyLedger | null;
  ffpSanctionedClubNames?: string[];
  gamerFfpSanction?: string;
}): QuantumPitchPressArticle[] {
  const {
    season,
    currentWeek,
    matchweek,
    isTransferWindowOpen,
    transferWindowLabel,
    isOffseason = false,
    standings = [],
    clubs,
    gamerClubId,
    lastWeekResults = [],
    dynastyLedger,
    ffpSanctionedClubNames = [],
    gamerFfpSanction,
  } = params;

  const articles: QuantumPitchPressArticle[] = [];
  const weekTag = isOffseason ? `Offseason S${season}` : `Pekan ${currentWeek}`;

  // a. Jendela Transfer FIFA
  if (isOffseason) {
    articles.push({
      id: `qpp-transfer-off-${season}`,
      category: 'TRANSFER',
      outletLabel: 'Quantum Pitch Press',
      headline: 'Bursa Transfer Offseason Dibuka Resmi: Perburuan Bintang & Pelatih Memanas',
      body: 'Seluruh klub liga tertutup kini memasuki fase perombakan besar usai Rookie Draft. Manajer harus menjaga keseimbangan antara ambisi transfer, Batas Gaji CBA, dan kepatuhan FIFA FFP sebelum jendela ditutup jelang pekan perdana.',
      weekLabel: weekTag,
      tone: 'AMBER',
    });
  } else if (isTransferWindowOpen) {
    const label = transferWindowLabel || 'Jendela Transfer FIFA';
    articles.push({
      id: `qpp-transfer-open-${season}-${currentWeek}`,
      category: 'TRANSFER',
      outletLabel: 'Quantum Pitch Press',
      headline: `${label} Resmi Dibuka — Klub-Klub Siap Manuver Cepat`,
      body: 'Aktivitas negosiasi tunai dan barter antar-klub kembali legal sesuai kalender resmi FIFA. Klub dengan status patuh FFP memiliki keleluasaan lebih besar dibanding tim yang terikat pembatasan Sell-to-Buy.',
      weekLabel: weekTag,
      tone: 'EMERALD',
    });
  } else if (matchweek === 18 || matchweek === 21) {
    articles.push({
      id: `qpp-transfer-status-${season}-${currentWeek}`,
      category: 'TRANSFER',
      outletLabel: 'Quantum Pitch Press',
      headline:
        matchweek === 18
          ? 'Hitung Mundur Jendela Transfer Paruh Musim Pekan 19–20'
          : 'Bursa Transfer Paruh Musim Resmi Ditutup Hingga Akhir Musim',
      body:
        matchweek === 18
          ? 'Seluruh klub hanya punya satu pekan persiapan sebelum bursa transfer tengah musim resmi dibuka pada Pekan 19 dan 20. Direktur teknik mulai memetakan kelemahan skuad utama.'
          : 'Tidak ada lagi transfer tunai antar-klub hingga Offseason mendatang. Skuad 25 pemain utama saat ini menjadi senjata final menuju penentuan klasemen dan bonus finansial akhir musim.',
      weekLabel: weekTag,
      tone: 'SKY',
    });
  }

  // b. Dinamika Klasemen Liga Tertutup (Bonus Finansial vs Pick #1 Draft)
  if (standings.length >= 4) {
    const sorted = [...standings].sort((a, b) => a.rank - b.rank);
    const leader = sorted[0];
    const runnerUp = sorted[1];
    const bottom = sorted[sorted.length - 1];
    const secondBottom = sorted[sorted.length - 2];
    const leaderName = clubs[leader.clubId]?.name ?? leader.clubName;
    const runnerName = clubs[runnerUp.clubId]?.name ?? runnerUp.clubName;
    const bottomName = clubs[bottom.clubId]?.name ?? bottom.clubName;
    const secondBottomName =
      clubs[secondBottom.clubId]?.name ?? secondBottom.clubName;
    const gap = leader.pts - runnerUp.pts;

    articles.push({
      id: `qpp-table-${season}-${matchweek}`,
      category: 'KLASEMEN',
      outletLabel: 'Meja Redaksi Liga',
      headline: `${leaderName} Pimpin Perburuan Bonus Puncak; ${bottomName} Terdepan di Jalur Pick #1`,
      body: `Dalam format liga tertutup tanpa degradasi, ${leaderName} (${leader.pts} poin) unggul ${gap} angka atas ${runnerName} demi hadiah finansial terbesar akhir musim (2,8× lipat peringkat terbawah). Di papan bawah, ${bottomName} (${bottom.pts} poin) dan ${secondBottomName} bersaing ketat menentukan siapa pemegang hak Pick #1 Rookie Draft musim depan.`,
      weekLabel: weekTag,
      tone: 'AMBER',
    });
  }

  // c. Sorotan Drama VAR, Kartu Merah, & Injury Time Panjang
  if (lastWeekResults.length > 0) {
    let dramaticMatch: MatchSimulationResult | null = null;
    let bestDramaScore = -1;
    let dramaNotes: string[] = [];

    for (const res of lastWeekResults) {
      const matchEvents = res.matchEvents ?? [];
      const goals = res.goals ?? [];
      const varCount = Math.max(
        matchEvents.filter((ev) =>
          /var|saot|dianulir|disallowed|offside/i.test(
            `${ev.type ?? ''} ${ev.title ?? ''} ${ev.narrative ?? ''}`
          )
        ).length,
        res.hadVarControversyInMatch ? 1 : 0
      );
      const redCount = (res.homeRedCards ?? 0) + (res.awayRedCards ?? 0);
      const extraMin = Math.max(
        res.stoppageTimeSecondHalf ?? 0,
        ...goals.map((g) => g.stoppageExtraMinute ?? 0)
      );
      const lateStoppageGoals = goals.filter(
        (g) => g.minute > 90 || g.displayMinuteLabel?.includes('+')
      ).length;

      const score = varCount * 2 + redCount * 3 + lateStoppageGoals * 2 + (extraMin >= 6 ? 2 : 0);
      if (score > bestDramaScore) {
        bestDramaScore = score;
        dramaticMatch = res;
        dramaNotes = [];
        if (varCount > 0) dramaNotes.push(`${varCount} tinjauan VAR/SAOT`);
        if (redCount > 0) dramaNotes.push(`${redCount} kartu merah`);
        if (lateStoppageGoals > 0)
          dramaNotes.push(`${lateStoppageGoals} gol injury time`);
        if (extraMin >= 5) dramaNotes.push(`tambahan waktu +${extraMin}'`);
      }
    }

    if (dramaticMatch && bestDramaScore > 0) {
      const homeName = clubs[dramaticMatch.homeClubId]?.name ?? dramaticMatch.homeClubId;
      const awayName = clubs[dramaticMatch.awayClubId]?.name ?? dramaticMatch.awayClubId;
      articles.push({
        id: `qpp-drama-${season}-${currentWeek}`,
        category: 'DRAMA_LAGA',
        outletLabel: 'Sorotan Matchday',
        headline: `Drama Panas ${homeName} ${dramaticMatch.homeGoals}–${dramaticMatch.awayGoals} ${awayName}`,
        body: `Pertandingan paling menyita perhatian pekan ini diwarnai ${dramaNotes.join(', ')}. Ofisial pertandingan menegaskan seluruh tambahan waktu dihitung presisi mengikuti hukum FIFA/IFAB terbaru.`,
        weekLabel: weekTag,
        tone: 'ROSE',
      });
    }
  }

  // d. Laporan Sanksi FFP & Rekor World Hall of Fame
  const sanctionedList = [...ffpSanctionedClubNames];
  if (
    gamerClubId &&
    gamerFfpSanction &&
    gamerFfpSanction !== 'NONE' &&
    clubs[gamerClubId] &&
    !sanctionedList.includes(clubs[gamerClubId].name)
  ) {
    sanctionedList.unshift(clubs[gamerClubId].name);
  }

  if (sanctionedList.length > 0) {
    articles.push({
      id: `qpp-ffp-${season}-${currentWeek}`,
      category: 'FFP_REKOR',
      outletLabel: 'Desk Finansial UEFA/FIFA',
      headline: `Komite FFP Awasi Ketat ${sanctionedList[0]} Musim Ini`,
      body: `Laporan keberlanjutan mencatat ${sanctionedList.slice(0, 3).join(', ')} tengah berada di bawah pengawasan sanksi transfer FFP. Klub diwajibkan memperbaiki rasio biaya skuad (SCR) dan saldo kas agar terhindar dari pemotongan urutan Rookie Draft.`,
      weekLabel: weekTag,
      tone: 'ROSE',
    });
  }

  const allTimeRecords = dynastyLedger?.allTimeRecords
    ? Object.values(dynastyLedger.allTimeRecords)
    : [];
  if (allTimeRecords.length > 0) {
    const featured =
      allTimeRecords[(season + currentWeek) % allTimeRecords.length];
    articles.push({
      id: `qpp-hof-${season}-${currentWeek}-${featured.recordKey}`,
      category: 'FFP_REKOR',
      outletLabel: 'Arsip World Hall of Fame',
      headline: `Tolok Ukur Sejarah: ${featured.holderName} Pegang Rekor ${featured.label}`,
      body: `Catatan abadi liga masih menyorot pencapaian ${featured.displayValue} milik ${featured.holderName} (${featured.clubName}) pada musim ${featured.seasonLabel}. Para bintang generasi baru musim ${season} terus memburu kesempatan menembus World Hall of Fame.`,
      weekLabel: `Musim ${season}`,
      tone: 'SKY',
    });
  }

  return articles;
}

// ============================================================================
// 4. TIPS PAPAN TAKTIK KONTEKSTUAL (1 BARIS BERBAHASA SEPAK BOLA)
// ============================================================================

export function getContextualTacticsTip(params: {
  screen: 'DASHBOARD' | 'OFFSEASON';
  activeTab?: 'HOME' | 'SQUAD' | 'MATCH' | 'STANDINGS' | 'OFFICE';
  squadSubTab?: string;
  officeSubTab?: string;
  offseasonStep?: string;
}): string {
  const { screen, activeTab, squadSubTab, officeSubTab, offseasonStep } = params;

  if (screen === 'OFFSEASON') {
    if (offseasonStep === 'FINANCE_AND_AWARDS') {
      return 'Tips: Status FFP patuh memberi +2 Popularitas, sedangkan defisit 3 musim memicu embargo & turun 5 urutan Draft.';
    }
    if (offseasonStep === 'TEAM_OPTIONS_AND_EXPIRATIONS') {
      return 'Tips: Kontrak Youth tidak bisa diperpanjang sebagai Youth — pilih Promosi ke Tim Utama atau Lepas.';
    }
    if (offseasonStep === 'ROOKIE_DRAFT_NIGHT') {
      return 'Tips: Rookie Draft otomatis masuk ke skuad Reserve dengan kontrak 2 tahun bebas Salary Cap (Cap-Exempt).';
    }
    return 'Tips: Pastikan skuad utama 18–25 pemain (min. 2 kiper) sebelum kickoff musim baru dimulai.';
  }

  if (activeTab === 'MATCH') {
    return 'Tips: Pergantian saat Half-Time tidak memotong jatah 3 jendela substitusi babak kedua (maks. 5 pergantian + 1 Concussion Sub).';
  }
  if (activeTab === 'SQUAD') {
    if (squadSubTab === 'RESERVE_ACADEMY') {
      return 'Tips: Pemain Reserve & Youth berkembang otomatis tiap pekan (XP virtual) dan bebas batas Salary Cap CBA.';
    }
    if (squadSubTab === 'TACTICS') {
      return 'Tips: Selaraskan formasi & filosofi dengan Pelatih Kepala (≥80%) untuk bonus kohesi taktis langsung di lapangan.';
    }
    if (squadSubTab === 'MAIN_TEAM') {
      return 'Tips: Skuad Utama dibatasi 25 pemain; hanya pemain di tier MAIN yang memotong Batas Gaji CBA.';
    }
    return 'Tips: Simpan pemain stamina < 65% di bangku cadangan — bangku matchday menampung hingga 9 pemain.';
  }
  if (activeTab === 'OFFICE') {
    if (officeSubTab === 'TRANSFER') {
      return 'Tips: Transfer tunai resmi FIFA hanya dibuka saat Offseason, Pramusim (W29–33), dan Pekan 19–20.';
    }
    return 'Tips: Jaga rasio biaya skuad (SCR) ≤ 75% dan saldo kas positif agar aman dari sanksi FIFA FFP.';
  }
  if (activeTab === 'STANDINGS') {
    return 'Tips: Liga bersifat tertutup tanpa degradasi — papan atas kejar bonus kas terbesar, papan bawah perebutkan Pick #1 Draft.';
  }
  return 'Tips: Tekan Auto-Fix XI jika ada starter cedera, skorsing, atau stamina < 65% agar tim langsung siap tampil.';
}

// Re-export helper for convenient single import
export type { DynastyPlayerEntity };
