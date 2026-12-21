// ============================================================================
// NARRATIVE, MORALE & MEDIA ADAPTER (NON-DESTRUCTIVE WRAPPER FOR CORE ENGINE)
// Menjaga sinkronisasi Lineup <-> Match Result <-> Standings <-> Media News
// ============================================================================

import {
  validateSquadSizeCompliance,
  type SquadCompliancePlayerInput,
  type SquadSizeComplianceReport,
} from './cbaCapAndDraftEngine';

export type GameLifecyclePhase =
  | 'PERSIAPAN_LINEUP'
  | 'JALANNYA_PERTANDINGAN'
  | 'HASIL_DAN_KLASEMEN'
  | 'PEMBERITAAN_MEDIA';

export interface ClubAtmosphereState {
  squadMorale: number; // 0 - 100 (default 72)
  boardConfidence: number; // 0 - 100 (default 70)
  supporterMood: number; // 0 - 100 (default 75)
  suspendedPlayerIds: string[]; // ID pemain yang kena skorsing kartu merah pekan lalu
  recentFormStreak: Array<'W' | 'D' | 'L'>; // 5 laga terakhir
}

export interface LineupValidationReport {
  canKickoff: boolean;
  blockingErrors: string[];
  tacticalWarnings: string[];
  squadCompliance?: SquadSizeComplianceReport;
}

export interface PressConferenceOption {
  id: 'TEGAS' | 'RENDAH_HATI' | 'LINDUNGI_TIM';
  label: string;
  coachQuote: string;
  moraleDelta: number;
  boardDelta: number;
  supporterDelta: number;
}

export interface PostMatchMediaPackage {
  headline: string;
  subheadline: string;
  category:
    | 'KEJUTAN_BESAR'
    | 'DERBI'
    | 'DRAMA_MENIT_AKHIR'
    | 'KARTU_MERAH'
    | 'SOROTAN_BINTANG'
    | 'REGULER';
  motmSummary: string;
  journalistQuestion: string;
  options: PressConferenceOption[];
  baseMoraleDelta: number;
  baseBoardDelta: number;
  baseSupporterDelta: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Migrasi aman untuk save file lama agar tidak pernah undefined/crash
 */
export function ensureClubAtmosphereState(
  raw?: Partial<ClubAtmosphereState> | null
): ClubAtmosphereState {
  return {
    squadMorale: clamp(raw?.squadMorale ?? 72, 10, 100),
    boardConfidence: clamp(raw?.boardConfidence ?? 70, 10, 100),
    supporterMood: clamp(raw?.supporterMood ?? 75, 10, 100),
    suspendedPlayerIds: Array.isArray(raw?.suspendedPlayerIds)
      ? raw.suspendedPlayerIds
      : [],
    recentFormStreak: Array.isArray(raw?.recentFormStreak)
      ? raw.recentFormStreak.slice(-5)
      : [],
  };
}

/**
 * 1. GERBANG VALIDASI LINEUP (Berjalan sebelum Kick-off)
 * Memastikan tidak ada pemain skorsing/cedera yang lolos ke lapangan
 */
export function validateLineupReadiness(params: {
  startingXI: Array<{
    id: string;
    name: string;
    position: string;
    stamina?: number;
    isInjured?: boolean;
  }>;
  atmosphere: ClubAtmosphereState;
  roster?: SquadCompliancePlayerInput[];
  matchdayBenchIds?: string[];
  matchdaySquadIds?: string[];
}): LineupValidationReport {
  const { startingXI, atmosphere, roster, matchdayBenchIds, matchdaySquadIds } =
    params;
  const blockingErrors: string[] = [];
  const tacticalWarnings: string[] = [];

  if (startingXI.length < 11) {
    blockingErrors.push(
      `Susunan pemain inti baru terisi ${startingXI.length} dari 11 pemain.`
    );
  }

  const uniqueIds = new Set(startingXI.map((p) => p.id));
  if (uniqueIds.size !== startingXI.length) {
    blockingErrors.push('Terdapat pemain ganda di dalam susunan pemain inti.');
  }

  const suspendedSet = new Set(atmosphere.suspendedPlayerIds);
  for (const player of startingXI) {
    if (suspendedSet.has(player.id)) {
      blockingErrors.push(
        `${player.name} sedang menjalani skorsing kartu merah dan tidak boleh dimainkan.`
      );
    }
    if (player.isInjured) {
      blockingErrors.push(
        `${player.name} masih cedera dan harus diganti sebelum kick-off.`
      );
    }
    if ((player.stamina ?? 90) < 35) {
      tacticalWarnings.push(
        `Stamina ${player.name} kritis (${Math.round(player.stamina ?? 0)}%), berisiko cedera di babak kedua.`
      );
    }
  }

  const hasKeeper = startingXI.some((p) =>
    (p.position || '').toUpperCase().includes('GK')
  );
  if (!hasKeeper && startingXI.length === 11) {
    tacticalWarnings.push('Tidak ada kiper murni (GK) di posisi penjaga gawang.');
  }

  let squadCompliance: SquadSizeComplianceReport | undefined;
  if (roster && roster.length > 0) {
    const resolvedMatchdayIds =
      matchdaySquadIds ?? [
        ...startingXI.map((p) => p.id),
        ...(matchdayBenchIds ?? []),
      ];
    squadCompliance = validateSquadSizeCompliance(roster, {
      matchdayPlayerIds: resolvedMatchdayIds,
    });
    for (const err of squadCompliance.errors) {
      blockingErrors.push(err);
    }
    for (const warn of squadCompliance.warnings) {
      tacticalWarnings.push(warn);
    }
  }

  return {
    canKickoff: blockingErrors.length === 0,
    blockingErrors,
    tacticalWarnings,
    squadCompliance,
  };
}

/**
 * 2. ADAPTER PENGALI MORAL TERBATAS (Hard Clamp -4% s/d +4%)
 * Mengonversi moral & dukungan suporter menjadi pengali halus tanpa merusak rumus core
 */
export function computeBoundedAtmosphereMultiplier(params: {
  atmosphere: ClubAtmosphereState;
  isHomeMatch: boolean;
}): number {
  const { atmosphere, isHomeMatch } = params;
  // Moral 70 = netral (0%). Maksimal dampak moral = +/- 2.5%
  const moraleEffect = ((atmosphere.squadMorale - 70) / 30) * 0.025;
  // Dukungan suporter hanya berdampak di laga kandang, maksimal +/- 1.5%
  const homeCrowdEffect = isHomeMatch
    ? ((atmosphere.supporterMood - 70) / 30) * 0.015
    : 0;

  return 1 + clamp(moraleEffect + homeCrowdEffect, -0.04, 0.04);
}

/**
 * 3. GENERATOR BERITA MEDIA & KONFERENSI PERS (Single Source of Truth dari Timeline Laga)
 * Membaca timelineEvents yang sudah direkonsiliasi agar berita 100% akurat dengan kejadian laga
 */
export function buildPostMatchMediaPackage(params: {
  userClubName: string;
  opponentClubName: string;
  isUserHome: boolean;
  userGoals: number;
  opponentGoals: number;
  userPhilosophy: string;
  isDerby?: boolean;
  isGiantKilling?: boolean;
  timelineEvents: Array<{
    minute: number;
    type: string;
    side?: 'HOME' | 'AWAY' | 'NEUTRAL';
    animationCue?: {
      actorPlayerId?: string;
      actorPlayerName?: string;
      actorPosition?: string;
    };
  }>;
  motmName?: string;
  motmRating?: number;
}): PostMatchMediaPackage {
  const {
    userClubName,
    opponentClubName,
    isUserHome,
    userGoals,
    opponentGoals,
    userPhilosophy,
    isDerby = false,
    isGiantKilling = false,
    timelineEvents,
    motmName = 'Pemain Terbaik Laga',
    motmRating = 8.1,
  } = params;

  const userSide = isUserHome ? 'HOME' : 'AWAY';
  const isWin = userGoals > opponentGoals;
  const isDraw = userGoals === opponentGoals;
  const goalDiff = userGoals - opponentGoals;

  // Cari kejadian krusial dari timeline resmi
  const userRedCards = timelineEvents.filter(
    (e) => e.type === 'RED_CARD' && e.side === userSide
  );
  const lateUserGoals = timelineEvents.filter(
    (e) =>
      (e.type === 'GOAL_OPEN_PLAY' || e.type === 'GOAL_SET_PIECE') &&
      e.side === userSide &&
      e.minute >= 85
  );

  // Prioritas 1: Kejutan Besar (Giant Killing)
  if (isGiantKilling && (isWin || isDraw)) {
    return {
      headline: isWin
        ? `Kejutan Besar! ${userClubName} Tumbangkan ${opponentClubName} Lewat Skema ${userPhilosophy}`
        : `${userClubName} Tahan Imbang Raksasa ${opponentClubName} dengan Disiplin Tinggi`,
      subheadline: `Strategi ${userPhilosophy} meredam kekuatan ${opponentClubName} dalam laga berakhir ${userGoals}-${opponentGoals}.`,
      category: 'KEJUTAN_BESAR',
      motmSummary: `${motmName} tampil gemilang dengan rating ${motmRating.toFixed(1)}.`,
      journalistQuestion: `Banyak pengamat memprediksi ${opponentClubName} akan menang mudah hari ini. Apa kunci keberhasilan tim Anda mematahkan prediksi tersebut?`,
      baseMoraleDelta: 9,
      baseBoardDelta: 8,
      baseSupporterDelta: 8,
      options: [
        {
          id: 'TEGAS',
          label:
            'Tegas: "Kami membuktikan taktik kami mampu mengalahkan siapa saja."',
          coachQuote:
            'Kami tidak pernah gentar oleh nama besar. Rencana permainan berjalan sempurna.',
          moraleDelta: 3,
          boardDelta: 2,
          supporterDelta: 3,
        },
        {
          id: 'RENDAH_HATI',
          label:
            'Rendah Hati: "Ini baru satu laga, fokus kami tetap ke pekan depan."',
          coachQuote:
            'Hasil yang patut disyukuri, tetapi perjalanan musim masih panjang dan kami harus membumi.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 1,
        },
        {
          id: 'LINDUNGI_TIM',
          label:
            'Puji Skuad: "Kredit penuh untuk kerja keras seluruh pemain di lapangan."',
          coachQuote:
            'Para pemain berlari tanpa henti sepanjang 90 menit. Kemenangan ini milik ruang ganti.',
          moraleDelta: 4,
          boardDelta: 1,
          supporterDelta: 2,
        },
      ],
    };
  }

  // Prioritas 2: Laga Derbi
  if (isDerby) {
    return {
      headline: isWin
        ? `${userClubName} Rajai Laga Derbi! ${opponentClubName} Takluk ${userGoals}-${opponentGoals}`
        : isDraw
          ? `Derbi Panas ${userClubName} Kontra ${opponentClubName} Berakhir Sama Kuat ${userGoals}-${opponentGoals}`
          : `Pil Pahit Derbi: ${userClubName} Akui Keunggulan ${opponentClubName} ${userGoals}-${opponentGoals}`,
      subheadline: `Atmosfer stadion membara sepanjang 90 menit dalam duel penuh gengsi antarkota.`,
      category: 'DERBI',
      motmSummary: `${motmName} menjadi sorotan utama laga derbi (Rating ${motmRating.toFixed(1)}).`,
      journalistQuestion: `Laga derbi selalu menguras emosi suporter dan pemain. Bagaimana Anda menilai mentalitas skuad Anda hari ini?`,
      baseMoraleDelta: isWin ? 8 : isDraw ? 1 : -7,
      baseBoardDelta: isWin ? 7 : isDraw ? 0 : -6,
      baseSupporterDelta: isWin ? 9 : isDraw ? 1 : -7,
      options: [
        {
          id: 'TEGAS',
          label:
            'Tegas: "Derbi adalah soal harga diri, dan standar kami harus selalu di atas."',
          coachQuote:
            'Di laga sebesar ini, detail kecil menentukan segalanya. Kami akan terus menuntut standar tertinggi.',
          moraleDelta: 2,
          boardDelta: 2,
          supporterDelta: 3,
        },
        {
          id: 'RENDAH_HATI',
          label:
            'Analitis: "Kami akan mengevaluasi transisi permainan untuk laga berikutnya."',
          coachQuote:
            'Kami mencatat beberapa celah taktis yang harus segera diperbaiki di sesi latihan.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 0,
        },
        {
          id: 'LINDUNGI_TIM',
          label:
            'Bela Pemain: "Skuad sudah memberikan segalanya demi lambang di dada."',
          coachQuote:
            'Saya bangga dengan keberanian para pemain menghadapi tekanan stadion hari ini.',
          moraleDelta: 4,
          boardDelta: 0,
          supporterDelta: 2,
        },
      ],
    };
  }

  // Prioritas 3: Kartu Merah yang Memengaruhi Laga
  if (userRedCards.length > 0) {
    const offenderName =
      userRedCards[0].animationCue?.actorPlayerName || 'pemain kami';
    return {
      headline: isWin
        ? `Bermain 10 Orang, ${userClubName} Tetap Bungkam ${opponentClubName} ${userGoals}-${opponentGoals}`
        : `Petaka Kartu Merah ${offenderName} Buyarkan Rencana ${userClubName}`,
      subheadline: `Insiden kartu merah memaksa ${userClubName} mengubah pendekatan permainan di sisa waktu.`,
      category: 'KARTU_MERAH',
      motmSummary: `${motmName} mencatat rating ${motmRating.toFixed(1)} di tengah laga penuh tensi.`,
      journalistQuestion: `Kartu merah yang diterima ${offenderName} menjadi titik balik pertandingan. Bagaimana sikap Anda terhadap insiden tersebut?`,
      baseMoraleDelta: isWin ? 6 : -6,
      baseBoardDelta: isWin ? 4 : -5,
      baseSupporterDelta: isWin ? 6 : -4,
      options: [
        {
          id: 'TEGAS',
          label:
            'Disiplin: "Tidak ada toleransi untuk pelanggaran ceroboh yang merugikan tim."',
          coachQuote:
            'Kedisiplinan adalah fondasi taktik kami. Hal seperti ini tidak boleh terulang.',
          moraleDelta: -1,
          boardDelta: 4,
          supporterDelta: 2,
        },
        {
          id: 'RENDAH_HATI',
          label:
            'Netral: "Kami menghormati keputusan wasit dan fokus menyiapkan penggantinya."',
          coachQuote:
            'Hukuman skorsing sudah menanti, jadi kami langsung menyiapkan rotasi untuk pekan depan.',
          moraleDelta: 1,
          boardDelta: 2,
          supporterDelta: 1,
        },
        {
          id: 'LINDUNGI_TIM',
          label:
            'Lindungi Pemain: "Itu murni duel perebutan bola dalam tensi tinggi."',
          coachQuote: `${offenderName} hanya berusaha memenangkan bola. Ia tetap mendapat dukungan penuh tim.`,
          moraleDelta: 4,
          boardDelta: -1,
          supporterDelta: 1,
        },
      ],
    };
  }

  // Prioritas 4: Gol Penentu Menit 85'+
  if (lateUserGoals.length > 0 && (isWin || isDraw)) {
    const heroName =
      lateUserGoals[lateUserGoals.length - 1].animationCue?.actorPlayerName ||
      motmName;
    return {
      headline: isWin
        ? `Drama Menit Akhir! Gol ${heroName} Pastikan Kemenangan ${userClubName} Atas ${opponentClubName}`
        : `Gol Telat ${heroName} Selamatkan ${userClubName} dari Kekalahan`,
      subheadline: `Ketahanan fisik hingga penghujung laga membuahkan hasil krusial (${userGoals}-${opponentGoals}).`,
      category: 'DRAMA_MENIT_AKHIR',
      motmSummary: `${motmName} memimpin performa tim dengan rating ${motmRating.toFixed(1)}.`,
      journalistQuestion: `Tim Anda kembali menunjukkan determinasi tinggi di menit-menit akhir. Apakah ini bagian dari skema kebugaran dan taktik Anda?`,
      baseMoraleDelta: isWin ? 7 : 3,
      baseBoardDelta: isWin ? 5 : 2,
      baseSupporterDelta: isWin ? 7 : 4,
      options: [
        {
          id: 'TEGAS',
          label:
            'Tegas: "Pertandingan baru selesai saat peluit panjang berbunyi."',
          coachQuote:
            'Kami melatih intensitas hingga menit ke-95, dan hari ini lawan kehabisan bensin.',
          moraleDelta: 3,
          boardDelta: 2,
          supporterDelta: 2,
        },
        {
          id: 'RENDAH_HATI',
          label:
            'Evaluatif: "Kami senang dengan gol akhir, tapi seharusnya bisa mengunci laga lebih cepat."',
          coachQuote:
            'Penyelesaian akhir di babak pertama perlu lebih klinis agar tidak menunggu hingga menit akhir.',
          moraleDelta: 1,
          boardDelta: 3,
          supporterDelta: 1,
        },
        {
          id: 'LINDUNGI_TIM',
          label:
            'Apresiasi: "Mental pantang menyerah para pemain layak mendapat pujian."',
          coachQuote: `Keyakinan ${heroName} dan rekan-rekannya tidak pernah padam sedetik pun.`,
          moraleDelta: 4,
          boardDelta: 1,
          supporterDelta: 2,
        },
      ],
    };
  }

  // Default: Berita Laga Reguler
  return {
    headline: isWin
      ? `${userClubName} Petik Poin Penuh Usai Taklukkan ${opponentClubName} ${userGoals}-${opponentGoals}`
      : isDraw
        ? `${userClubName} dan ${opponentClubName} Berbagi Angka dalam Skor ${userGoals}-${opponentGoals}`
        : `${userClubName} Harus Mengakui Keunggulan ${opponentClubName} ${userGoals}-${opponentGoals}`,
    subheadline:
      goalDiff >= 3
        ? `Dominasi penuh ${userClubName} dengan pendekatan ${userPhilosophy} membuahkan kemenangan telak.`
        : `Pertarungan taktik ketat tersaji antara ${userClubName} dan ${opponentClubName}.`,
    category: goalDiff >= 3 ? 'SOROTAN_BINTANG' : 'REGULER',
    motmSummary: `${motmName} meraih predikat Pemain Terbaik dengan rating ${motmRating.toFixed(1)}.`,
    journalistQuestion: `Bagaimana evaluasi Anda terhadap penerapan taktik ${userPhilosophy} dalam pertandingan melawan ${opponentClubName} tadi?`,
    baseMoraleDelta: isWin ? 5 : isDraw ? 0 : -4,
    baseBoardDelta: isWin ? 4 : isDraw ? 0 : -3,
    baseSupporterDelta: isWin ? 5 : isDraw ? 0 : -3,
    options: [
      {
        id: 'TEGAS',
        label:
          'Tegas: "Kami akan terus mempertajam eksekusi taktik untuk naik di klasemen."',
        coachQuote:
          'Setiap pekan adalah ujian konsistensi. Kami tahu persis area mana yang harus ditingkatkan.',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
      },
      {
        id: 'RENDAH_HATI',
        label:
          'Fokus: "Kami langsung mengalihkan perhatian ke persiapan lineup pekan depan."',
        coachQuote:
          'Kebugaran pemain adalah prioritas utama kami menghadapi jadwal berikutnya.',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 1,
      },
      {
        id: 'LINDUNGI_TIM',
        label:
          'Dukung Skuad: "Komitmen para pemain di sesi latihan mulai terlihat hasilnya."',
        coachQuote:
          'Saya melihat perkembangan positif dari kekompakan antarlini tim ini.',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
      },
    ],
  };
}

/**
 * 4. KOMITMEN ATOMIK SIKLUS TERTUTUP (Menutup Fase Media -> Kembali ke Lineup Pekan Berikutnya)
 */
export function commitPostMatchCycleUpdate(params: {
  currentAtmosphere: ClubAtmosphereState;
  mediaPackage: PostMatchMediaPackage;
  selectedOption: PressConferenceOption;
  matchOutcome: 'W' | 'D' | 'L';
  newRedCardPlayerIds: string[];
}): ClubAtmosphereState {
  const {
    currentAtmosphere,
    mediaPackage,
    selectedOption,
    matchOutcome,
    newRedCardPlayerIds,
  } = params;

  const nextMorale = clamp(
    currentAtmosphere.squadMorale +
      mediaPackage.baseMoraleDelta +
      selectedOption.moraleDelta,
    15,
    98
  );
  const nextBoard = clamp(
    currentAtmosphere.boardConfidence +
      mediaPackage.baseBoardDelta +
      selectedOption.boardDelta,
    15,
    98
  );
  const nextSupporter = clamp(
    currentAtmosphere.supporterMood +
      mediaPackage.baseSupporterDelta +
      selectedOption.supporterDelta,
    20,
    98
  );

  // Hukuman kartu merah pekan sebelumnya lunas setelah 1 laga berlalu;
  // kartu merah baru dari laga ini berlaku untuk pekan berikutnya
  return {
    squadMorale: nextMorale,
    boardConfidence: nextBoard,
    supporterMood: nextSupporter,
    suspendedPlayerIds: [...new Set(newRedCardPlayerIds)],
    recentFormStreak: [...currentAtmosphere.recentFormStreak, matchOutcome].slice(
      -5
    ),
  };
}
