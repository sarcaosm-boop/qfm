// ============================================================================
// TAHAP 4A: 25 CONTEXTUAL PRESS CONFERENCE QUESTIONS & DISPLAY TEXT AUDITOR
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/pressConference25Engine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';

export interface SilentPressEffect {
  moraleDelta?: number;
  boardTrustDelta?: number;
  supporterMoodDelta?: number;
  rivalryHeatDelta?: number;
  targetPlayerStaminaDelta?: number;
}

export interface PressConferenceAnswerOption {
  id: 'A' | 'B' | 'C';
  label: string; // Kalimat jawaban manajer tanpa label angka atau narasi efek
  silentEffect: SilentPressEffect;
}

export interface PressWeeklyContext {
  userClub: ClubEntity;
  opponentName: string;
  userGoals?: number;
  opponentGoals?: number;
  isHomeMatch: boolean;
  leagueRank: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  isTransferWindowOpen: boolean;
  hadVarControversy: boolean;
  hadRedCardOrSuspension: boolean;
  hadNewInjury: boolean;
  managerCardOrProtest: boolean;
  hasActiveRivalry: boolean;
  hasActiveDispute: boolean;
  payroll: number;
  morale: number;
  boardTrust: number;
  supporterMood: number;
  lowStaminaCount: number;
  featuredPlayerName: string;
  youngPlayerName?: string;
}

export interface PressConferenceQuestionTemplate {
  id: string;
  journalistOutlet: string;
  topicTag: string;
  question: string; // Token: {club}, {opponent}, {coach}, {player}, {youth}, {score}, {rank}
  priority: number;
  matchesContext: (ctx: PressWeeklyContext) => boolean;
  options: PressConferenceAnswerOption[];
}

export interface ActivePressConferenceQuestion {
  id: string;
  templateId: string;
  journalistOutlet: string;
  topicTag: string;
  renderedQuestion: string;
  options: PressConferenceAnswerOption[];
}

/**
 * 0. AUDITOR AKURASI KALIMAT TAMPILAN (POIN 7)
 * Membersihkan placeholder tersisa, istilah teknis developer, serta memverifikasi
 * konsistensi kata menang/seri/kalah terhadap skor aktual pertandingan.
 */
export function auditAndVerifyDisplayCopy(params: {
  text: string;
  userGoals?: number;
  opponentGoals?: number;
}): string {
  let cleaned = params.text
    .replace(/\{[a-zA-Z0-9_]+\}/g, '')
    .replace(/\b(payload|state|schema|engine|templateId|delta|OVR|xG)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (
    typeof params.userGoals === 'number' &&
    typeof params.opponentGoals === 'number'
  ) {
    const isWin = params.userGoals > params.opponentGoals;
    const isLoss = params.userGoals < params.opponentGoals;
    const isDraw = params.userGoals === params.opponentGoals;

    if (isDraw) {
      cleaned = cleaned
        .replace(/kemenangan telak/gi, 'hasil imbang ketat')
        .replace(/kekalahan telak/gi, 'hasil imbang ketat');
    } else if (isWin) {
      cleaned = cleaned.replace(/kekalahan telak/gi, 'kemenangan meyakinkan');
    } else if (isLoss) {
      cleaned = cleaned.replace(/kemenangan meyakinkan/gi, 'kekalahan berat');
    }
  }

  return cleaned;
}

// ============================================================================
// 1. KATALOG 25 PERTANYAAN KONFERENSI PERS KONTEKSTUAL (PCQ_01 - PCQ_25)
// ============================================================================
export const MASTER_25_PRESS_QUESTIONS: PressConferenceQuestionTemplate[] = [
  // --- 1-9: HASIL PERTANDINGAN & TREN SKOR ---
  {
    id: 'PCQ_01',
    journalistOutlet: 'Gazetta Sportiva',
    topicTag: 'Kemenangan Telak',
    priority: 92,
    question:
      'Kemenangan besar {score} atas {opponent} menunjukkan ketajaman luar biasa {club}. Apakah ini standar permainan yang Anda tuntut setiap pekan?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals - ctx.opponentGoals >= 3,
    options: [
      {
        id: 'A',
        label: 'Para pemain mengeksekusi rencana permainan dengan disiplin penuh sejak menit awal.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Hasil ini bagus, tetapi kami harus segera membumi karena lawan berikutnya sudah menunggu.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Atmosfer luar biasa dari tribun hari ini mendorong tim tampil tanpa rasa takut.',
        silentEffect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_02',
    journalistOutlet: 'Continental Football Daily',
    topicTag: 'Kemenangan Tipis',
    priority: 82,
    question:
      'Pertandingan melawan {opponent} berjalan sangat ketat sebelum {club} mengunci skor {score}. Apa faktor penentu di balik tiga poin ini?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals - ctx.opponentGoals === 1,
    options: [
      {
        id: 'A',
        label: 'Kesabaran menjaga struktur posisi dan ketenangan di momen penentuan.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kami memang menang, namun penyelesaian akhir masih harus lebih klinis lagi.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: -1 },
      },
      {
        id: 'C',
        label: 'Mentalitas bertarung seluruh skuad sampai peluit panjang patut mendapat pujian.',
        silentEffect: { moraleDelta: 3, supporterMoodDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_03',
    journalistOutlet: 'Tactical Board Review',
    topicTag: 'Catatan Nirbobol',
    priority: 80,
    question:
      '{club} berhasil menjaga gawang tetap nirbobol saat menghadapi {opponent} ({score}). Seberapa puas Anda dengan organisasi lini belakang?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals > ctx.opponentGoals &&
      ctx.opponentGoals === 0,
    options: [
      {
        id: 'A',
        label: 'Pertahanan dimulai dari kerja keras penyerang hingga penjaga gawang sebagai satu kesatuan.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kuartet bek dan kiper tampil sangat fokus menutup ruang tembak lawan.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'C',
        label: 'Nirbobol adalah fondasi penting untuk menjaga konsistensi papan klasemen.',
        silentEffect: { boardTrustDelta: 3 },
      },
    ],
  },
  {
    id: 'PCQ_04',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Tren Kemenangan',
    priority: 88,
    question:
      'Rangkaian kemenangan beruntun membawa {club} berada dalam momentum terbaik musim ini. Bagaimana cara menjaga fokus ruang ganti?',
    matchesContext: (ctx) => ctx.winStreak >= 3,
    options: [
      {
        id: 'A',
        label: 'Persaingan sehat di sesi latihan membuat tidak ada pemain yang cepat merasa puas.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kami menikmati setiap kemenangan bersama suporter, lalu fokus satu laga demi satu laga.',
        silentEffect: { supporterMoodDelta: 3, moraleDelta: 2 },
      },
      {
        id: 'C',
        label: 'Konsistensi adalah ujian sesungguhnya; kami ingin memperpanjang laju positif ini.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_05',
    journalistOutlet: 'Gazetta Sportiva',
    topicTag: 'Kekalahan Telak',
    priority: 95,
    question:
      'Kekalahan {score} dari {opponent} menjadi pukulan berat bagi {club}. Apa yang berjalan keliru di atas lapangan hari ini?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals - ctx.opponentGoals <= -3,
    options: [
      {
        id: 'A',
        label: 'Saya bertanggung jawab penuh atas pendekatan taktik hari ini dan kami akan segera memperbaikinya.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 2, boardTrustDelta: -1 },
      },
      {
        id: 'B',
        label: 'Intensitas duel dan konsentrasi bertahan kami jauh di bawah standar klub ini.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: -2 },
      },
      {
        id: 'C',
        label: 'Kami meminta maaf kepada para pendukung; reaksi nyata harus terlihat di laga berikutnya.',
        silentEffect: { supporterMoodDelta: 3, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_06',
    journalistOutlet: 'Tactical Board Review',
    topicTag: 'Kekalahan Tipis',
    priority: 83,
    question:
      '{club} menciptakan sejumlah momentum berbahaya namun tetap takluk {score} dari {opponent}. Bagaimana Anda menilai efektivitas tim?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals - ctx.opponentGoals === -1,
    options: [
      {
        id: 'A',
        label: 'Detail kecil di kedua kotak penalti menjadi pembeda dalam pertandingan seketat ini.',
        silentEffect: { moraleDelta: 1, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Permainan tim sudah berada di jalur benar; kami hanya perlu lebih tenang saat mengeksekusi peluang.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 1 },
      },
      {
        id: 'C',
        label: 'Kehilangan poin seperti ini menyakitkan, dan semua pemain harus meningkatkan fokus.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: -1 },
      },
    ],
  },
  {
    id: 'PCQ_07',
    journalistOutlet: 'Continental Football Daily',
    topicTag: 'Tren Negatif',
    priority: 91,
    question:
      'Rentetan hasil tanpa kemenangan mulai memunculkan tanda tanya besar di sekitar {club}. Bagaimana Anda merespons tekanan ini?',
    matchesContext: (ctx) => ctx.lossStreak >= 2,
    options: [
      {
        id: 'A',
        label: 'Dalam sepak bola, masa sulit menguji karakter sejati tim. Kami tetap bersatu di ruang ganti.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Kami sedang mengevaluasi ulang susunan pemain dan struktur pertahanan secara menyeluruh.',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: 1 },
      },
      {
        id: 'C',
        label: 'Saya memahami kekecewaan suporter dan kami bekerja keras membalikkan keadaan pekan depan.',
        silentEffect: { supporterMoodDelta: 2, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_08',
    journalistOutlet: 'Curva & Tribun',
    topicTag: 'Imbang di Kandang',
    priority: 79,
    question:
      'Bermain di depan pendukung sendiri, {club} harus puas berbagi angka {score} dengan {opponent}. Apakah ini terasa seperti dua poin yang hilang?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals === ctx.opponentGoals &&
      ctx.isHomeMatch,
    options: [
      {
        id: 'A',
        label: 'Di kandang sendiri kami selalu mengincar kemenangan, jadi hasil imbang ini tentu mengecewakan.',
        silentEffect: { supporterMoodDelta: 2, moraleDelta: -1 },
      },
      {
        id: 'B',
        label: '{opponent} bertahan sangat rapat; kami harus lebih kreatif membongkar blok rendah lawan.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Tambahan satu poin tetap berharga dalam perjalanan kompetisi yang panjang.',
        silentEffect: { moraleDelta: 1, supporterMoodDelta: -1 },
      },
    ],
  },
  {
    id: 'PCQ_09',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Imbang Tandang',
    priority: 78,
    question:
      '{club} membawa pulang satu poin dari markas {opponent} dengan skor {score}. Bagaimana Anda memandang hasil tandang ini?',
    matchesContext: (ctx) =>
      typeof ctx.userGoals === 'number' &&
      typeof ctx.opponentGoals === 'number' &&
      ctx.userGoals === ctx.opponentGoals &&
      !ctx.isHomeMatch,
    options: [
      {
        id: 'A',
        label: 'Bermain tandang di atmosfer sulit dan pulang dengan poin adalah bukti kedewasaan tim.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Sebenarnya kami punya peluang untuk mencuri kemenangan penuh di babak kedua.',
        silentEffect: { supporterMoodDelta: 2, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Organisasi tim cukup solid, meski transisi menyerang masih bisa ditingkatkan.',
        silentEffect: { boardTrustDelta: 1 },
      },
    ],
  },

  // --- 10-13: VAR, KARTU, CEDERA, & EKSPRESI PELATIH ---
  {
    id: 'PCQ_10',
    journalistOutlet: 'Gazetta Sportiva',
    topicTag: 'Kontroversi VAR',
    priority: 94,
    question:
      'Intervensi VAR dalam pertandingan melawan {opponent} memicu perdebatan sengit di stadion. Bagaimana pandangan Anda soal keputusan tersebut?',
    matchesContext: (ctx) => ctx.hadVarControversy,
    options: [
      {
        id: 'A',
        label: 'Keputusan sudah diambil; yang terpenting tim kami tetap menjaga fokus mental di lapangan.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Momen krusial seperti itu mengubah ritme laga, dan wajar jika suporter merasa frustrasi.',
        silentEffect: { supporterMoodDelta: 3, boardTrustDelta: -1 },
      },
      {
        id: 'C',
        label: 'Kami tidak ingin mencari alasan di luar permainan sendiri dan memilih fokus memperbaiki tim.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_11',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Disiplin & Sanksi Kartu',
    priority: 90,
    question:
      'Hukuman kartu dan absennya pemain akibat sanksi memengaruhi komposisi {club}. Bagaimana Anda menyikapi masalah disiplin ini?',
    matchesContext: (ctx) => ctx.hadRedCardOrSuspension,
    options: [
      {
        id: 'A',
        label: 'Kami harus bermain dengan intensitas tinggi namun tetap menjaga kendali emosi di duel keras.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Ini menjadi kesempatan bagi pemain pelapis untuk membuktikan kualitas mereka di laga berikutnya.',
        silentEffect: { moraleDelta: 3 },
      },
      {
        id: 'C',
        label: 'Saya selalu membela semangat juang pemain saya selama mereka berjuang demi lambang klub.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 2, boardTrustDelta: -1 },
      },
    ],
  },
  {
    id: 'PCQ_12',
    journalistOutlet: 'Continental Football Daily',
    topicTag: 'Kondisi Cedera Skuad',
    priority: 92,
    question:
      'Kabar cedera pemain membuat ruang perawatan {club} mendapat perhatian penuh. Seberapa besar dampaknya terhadap rencana taktik Anda?',
    matchesContext: (ctx) => ctx.hadNewInjury,
    options: [
      {
        id: 'A',
        label: 'Kesehatan pemain adalah prioritas utama; tim medis kami bekerja maksimal untuk pemulihannya.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Kekuatan {club} terletak pada kolektivitas skuad, bukan bergantung pada satu individu saja.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'C',
        label: 'Kami akan menyesuaikan beban latihan pekan ini agar kebugaran seluruh pemain tetap terjaga.',
        silentEffect: { targetPlayerStaminaDelta: 3, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_13',
    journalistOutlet: 'Curva & Tribun',
    topicTag: 'Reaksi Pinggir Lapangan',
    priority: 89,
    question:
      'Kamera menyorot reaksi emosional Anda di area teknis saat laga berlangsung. Apa yang memicu ekspresi keras tersebut?',
    matchesContext: (ctx) => ctx.managerCardOrProtest,
    options: [
      {
        id: 'A',
        label: 'Saya hidup dalam setiap detik pertandingan dan ingin pemain merasakan energi yang sama.',
        silentEffect: { supporterMoodDelta: 3, moraleDelta: 2, boardTrustDelta: -1 },
      },
      {
        id: 'B',
        label: 'Tensi laga sangat tinggi, tetapi ke depan saya akan menyalurkan emosi lebih terukur.',
        silentEffect: { boardTrustDelta: 3 },
      },
      {
        id: 'C',
        label: 'Ada momen yang merugikan ritme tim kami, namun fokus sekarang sepenuhnya ke laga berikut.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 1 },
      },
    ],
  },

  // --- 14-17: KLASEMEN, RIVALITAS, & PERSELISIHAN INTERNAL ---
  {
    id: 'PCQ_14',
    journalistOutlet: 'Gazetta Sportiva',
    topicTag: 'Persaingan Papan Atas',
    priority: 87,
    question:
      '{club} kini bertengger di peringkat {rank} klasemen liga. Apakah Anda mulai membicarakan peluang gelar juara di ruang ganti?',
    matchesContext: (ctx) => ctx.leagueRank <= 3 && ctx.calendarWeek >= 10,
    options: [
      {
        id: 'A',
        label: 'Kami layak berada di papan atas berkat kerja keras, dan kami siap bersaing hingga akhir.',
        silentEffect: { moraleDelta: 3, supporterMoodDelta: 3 },
      },
      {
        id: 'B',
        label: 'Klasemen baru bermakna di pekan terakhir; tugas kami sekarang adalah memenangkan laga terdekat.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Tekanan di puncak justru menjadi bahan bakar motivasi bagi seluruh elemen klub.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_15',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Tekanan Papan Bawah',
    priority: 93,
    question:
      'Posisi {club} di peringkat {rank} memicu kekhawatiran soal zona degradasi. Bagaimana Anda meyakinkan publik bahwa tim akan bangkit?',
    matchesContext: (ctx) => ctx.leagueRank >= 16 && ctx.calendarWeek >= 12,
    options: [
      {
        id: 'A',
        label: 'Kami tahu persis apa yang harus dibenahi, dan skuad ini punya kualitas untuk segera keluar dari papan bawah.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Setiap pertandingan sisa adalah final bagi kami; kami membutuhkan dukungan penuh stadion.',
        silentEffect: { supporterMoodDelta: 3, moraleDelta: 2 },
      },
      {
        id: 'C',
        label: 'Fokus utama kami adalah merapatkan pertahanan dan mengamankan poin demi poin secara disiplin.',
        silentEffect: { boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_16',
    journalistOutlet: 'Curva & Tribun',
    topicTag: 'Tensi Rivalitas',
    priority: 90,
    question:
      'Atmosfer rivalitas panas terasa begitu kental di sekitar {club} pekan ini. Bagaimana menjaga emosi pemain agar tidak terpancing?',
    matchesContext: (ctx) => ctx.hasActiveRivalry,
    options: [
      {
        id: 'A',
        label: 'Bermain dengan hati yang panas tetapi kepala yang tetap dingin adalah kunci di laga penuh gengsi.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Rivalitas ini membuat sepak bola terasa hidup; kami siap memberikan kebanggaan bagi tribun.',
        silentEffect: { supporterMoodDelta: 4, rivalryHeatDelta: 4 },
      },
      {
        id: 'C',
        label: 'Bagi kami, nilai kemenangan tetap tiga poin apa pun sejarah atau tensi di luar lapangan.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_17',
    journalistOutlet: 'Continental Football Daily',
    topicTag: 'Dinamika Internal Klub',
    priority: 91,
    question:
      'Beredar kabar mengenai dinamika internal di tubuh {club} belakangan ini. Seberapa solid hubungan antara manajemen, pelatih, dan pemain?',
    matchesContext: (ctx) => ctx.hasActiveDispute,
    options: [
      {
        id: 'A',
        label: 'Perbedaan pandangan adalah hal wajar dalam klub ambisius, dan semua pihak tetap satu tujuan.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kami menyelesaikannya secara profesional di dalam ruang rapat, bukan melalui spekulasi media.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Fokus seluruh pemain tetap 100 persen pada prestasi tim di atas lapangan.',
        silentEffect: { moraleDelta: 2, supporterMoodDelta: 1 },
      },
    ],
  },

  // --- 18-21: TALENTA MUDA, ROTASI, BURSA TRANSFER, & BATAS GAJI ---
  {
    id: 'PCQ_18',
    journalistOutlet: 'Tactical Board Review',
    topicTag: 'Talenta Muda U-21',
    priority: 81,
    question:
      'Perkembangan {youth} menarik perhatian banyak pengamat musim ini. Seberapa besar perannya dalam rencana jangka panjang {club}?',
    matchesContext: (ctx) => Boolean(ctx.youngPlayerName),
    options: [
      {
        id: 'A',
        label: 'Ia bekerja keras setiap hari dan membuktikan bahwa jalur pembinaan klub berjalan di arah tepat.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kami akan memberinya porsi bermain bertahap agar ia tumbuh matang tanpa tekanan berlebihan.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
      {
        id: 'C',
        label: 'Pintu Skuad Utama selalu terbuka bagi pemain muda yang menunjukkan kualitas di latihan.',
        silentEffect: { moraleDelta: 3 },
      },
    ],
  },
  {
    id: 'PCQ_19',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Kebugaran & Rotasi',
    priority: 84,
    question:
      'Sejumlah pemain {club} terlihat mulai terkuras staminanya di jadwal padat. Apakah Anda berencana melakukan rotasi besar pekan depan?',
    matchesContext: (ctx) => ctx.lowStaminaCount >= 4,
    options: [
      {
        id: 'A',
        label: 'Kami memiliki kedalaman skuad yang siap dirotasi agar intensitas permainan tetap tinggi.',
        silentEffect: { moraleDelta: 2, targetPlayerStaminaDelta: 3 },
      },
      {
        id: 'B',
        label: 'Tim medis dan pelatih fisik memantau kondisi setiap pemain sebelum susunan inti ditentukan.',
        silentEffect: { boardTrustDelta: 2, targetPlayerStaminaDelta: 2 },
      },
      {
        id: 'C',
        label: 'Komitmen para pemain bermain meski jadwal padat menunjukkan dedikasi luar biasa.',
        silentEffect: { moraleDelta: 3, supporterMoodDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_20',
    journalistOutlet: 'Mercato Insider',
    topicTag: 'Bursa Transfer',
    priority: 86,
    question:
      'Dengan dibukanya bursa transfer, area mana yang menjadi prioritas penguatan {club} dalam beberapa pekan ke depan?',
    matchesContext: (ctx) => ctx.isTransferWindowOpen,
    options: [
      {
        id: 'A',
        label: 'Kami hanya akan mendatangkan pemain yang benar-benar meningkatkan kualitas dan karakter tim.',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Saya percaya penuh pada skuad saat ini, meski kami tetap memantau peluang cerdas di pasar.',
        silentEffect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'C',
        label: 'Keseimbangan antara Skuad Utama dan Tim Cadangan menjadi acuan utama kebijakan transfer kami.',
        silentEffect: { boardTrustDelta: 3 },
      },
    ],
  },
  {
    id: 'PCQ_21',
    journalistOutlet: 'Mercato Insider',
    topicTag: 'Struktur Gaji & Finansial',
    priority: 82,
    question:
      'Regulasi batas gaji €85,0 Juta menjadi tantangan tersendiri bagi klub-klub liga. Bagaimana {club} menjaga daya saing sekaligus kesehatan finansial?',
    matchesContext: (ctx) => ctx.calendarWeek >= 14,
    options: [
      {
        id: 'A',
        label: 'Perencanaan skuad yang terukur memungkinkan kami bersaing tanpa mengorbankan masa depan klub.',
        silentEffect: { boardTrustDelta: 3 },
      },
      {
        id: 'B',
        label: 'Investasi terbaik selalu datang dari pengembangan pemain dan kerja kolektif di lapangan.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
      {
        id: 'C',
        label: 'Manajemen dan staf pelatih terus berkoordinasi agar komposisi tim tetap kompetitif.',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: 1 },
      },
    ],
  },

  // --- 22-25: SUPORTER, DIREKSI, PARUH MUSIM, & AKHIR MUSIM ---
  {
    id: 'PCQ_22',
    journalistOutlet: 'Curva & Tribun',
    topicTag: 'Suara Tribun',
    priority: 80,
    question:
      'Dukungan maupun tuntutan dari tribun stadion selalu menyertai langkah {club}. Pesan apa yang ingin Anda sampaikan kepada para pendukung?',
    matchesContext: (ctx) => ctx.supporterMood >= 74 || ctx.supporterMood <= 52,
    options: [
      {
        id: 'A',
        label: 'Energi dari tribun memberi perbedaan nyata; teruslah bersama tim di setiap situasi.',
        silentEffect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Cara terbaik membalas dukungan suporter adalah dengan kerja keras dan sepak bola berani.',
        silentEffect: { supporterMoodDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'C',
        label: 'Kami mendengar setiap aspirasi pendukung dan berkomitmen menjaga kehormatan klub ini.',
        silentEffect: { supporterMoodDelta: 3, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'PCQ_23',
    journalistOutlet: 'Buletin Resmi Liga',
    topicTag: 'Hubungan dengan Direksi',
    priority: 83,
    question:
      'Presiden Klub dan jajaran direksi menaruh ekspektasi jelas pada musim ini. Seberapa selaras visi Anda dengan pimpinan {club}?',
    matchesContext: (ctx) => ctx.boardTrust <= 56 || ctx.boardTrust >= 78,
    options: [
      {
        id: 'A',
        label: 'Komunikasi kami dengan Presiden Klub berjalan terbuka dan konstruktif demi kemajuan {club}.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Target yang tinggi justru menunjukkan bahwa klub ini memiliki ambisi besar untuk berkembang.',
        silentEffect: { boardTrustDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'C',
        label: 'Hasil di lapangan adalah jawaban terbaik atas kepercayaan yang diberikan manajemen.',
        silentEffect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'PCQ_24',
    journalistOutlet: 'Gazetta Sportiva',
    topicTag: 'Evaluasi Paruh Musim',
    priority: 85,
    question:
      'Memasuki pertengahan musim di peringkat {rank}, bagaimana Anda menilai pencapaian {club} sejauh ini?',
    matchesContext: (ctx) => ctx.calendarWeek >= 18 && ctx.calendarWeek <= 21,
    options: [
      {
        id: 'A',
        label: 'Banyak kemajuan positif yang sudah terlihat, namun paruh kedua musim menuntut konsistensi lebih tinggi.',
        silentEffect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kami masih menyimpan ruang besar untuk berkembang dan siap tampil lebih tajam di putaran kedua.',
        silentEffect: { moraleDelta: 3, supporterMoodDelta: 2 },
      },
      {
        id: 'C',
        label: 'Fondasi taktik tim sudah terbentuk kuat untuk menghadapi pekan-pekan krusial berikutnya.',
        silentEffect: { boardTrustDelta: 3 },
      },
    ],
  },
  {
    id: 'PCQ_25',
    journalistOutlet: 'Continental Football Daily',
    topicTag: 'Fase Penentuan Akhir Musim',
    priority: 92,
    question:
      'Kompetisi memasuki pekan-pekan terakhir dengan {club} di posisi {rank}. Bagaimana mempersiapkan mental skuad di momen penentuan?',
    matchesContext: (ctx) => ctx.calendarWeek >= 34,
    options: [
      {
        id: 'A',
        label: 'Seluruh musim bermuara pada pekan-pekan ini; kami siap mengerahkan segalanya di lapangan.',
        silentEffect: { moraleDelta: 4, supporterMoodDelta: 3 },
      },
      {
        id: 'B',
        label: 'Ketenangan dan disiplin menjalankan detail taktik akan menentukan hasil akhir kami.',
        silentEffect: { boardTrustDelta: 3, moraleDelta: 2 },
      },
      {
        id: 'C',
        label: 'Kami ingin menutup musim ini dengan cara yang membuat seluruh pendukung {club} bangga.',
        silentEffect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
    ],
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * 2. MEMILIH PERTANYAAN KONFERENSI PERS YANG AKURAT SESUAI KONDISI PEKAN
 */
export function selectWeeklyPressConferenceQuestions(params: {
  context: PressWeeklyContext;
  usedQuestionIds: string[];
  count?: number;
}): ActivePressConferenceQuestion[] {
  const { context, usedQuestionIds, count = 2 } = params;
  const recentSet = new Set(usedQuestionIds.slice(-14));

  const scoreText =
    typeof context.userGoals === 'number' &&
    typeof context.opponentGoals === 'number'
      ? `${context.userGoals}-${context.opponentGoals}`
      : 'imbang';

  const matching = MASTER_25_PRESS_QUESTIONS.filter(
    (q) => !recentSet.has(q.id) && q.matchesContext(context)
  ).sort((a, b) => b.priority - a.priority);

  const fallbackPool = MASTER_25_PRESS_QUESTIONS.filter((q) =>
    q.matchesContext(context)
  );
  const seenPoolIds = new Set<string>();
  const orderedPool: PressConferenceQuestionTemplate[] = [];
  for (const q of [...matching, ...fallbackPool, ...MASTER_25_PRESS_QUESTIONS]) {
    if (!seenPoolIds.has(q.id)) {
      seenPoolIds.add(q.id);
      orderedPool.push(q);
    }
  }

  const chosen: PressConferenceQuestionTemplate[] = [];
  const primaryPoolSize =
    matching.length > 0
      ? matching.length
      : fallbackPool.length > 0
        ? fallbackPool.length
        : orderedPool.length;
  for (let i = 0; i < Math.min(count, orderedPool.length); i++) {
    const startIdx =
      i === 0
        ? 0
        : (context.calendarWeek + i * 3) % Math.max(1, primaryPoolSize);
    let picked: PressConferenceQuestionTemplate | undefined;
    for (let offset = 0; offset < orderedPool.length; offset++) {
      const candidate =
        orderedPool[(startIdx + offset) % orderedPool.length];
      if (!chosen.some((c) => c.id === candidate.id)) {
        picked = candidate;
        break;
      }
    }
    if (picked) {
      chosen.push(picked);
    }
  }

  const fillCopy = (raw: string) =>
    auditAndVerifyDisplayCopy({
      text: raw
        .replace(/\{club\}/g, context.userClub.name)
        .replace(/\{opponent\}/g, context.opponentName)
        .replace(/\{coach\}/g, context.userClub.coach?.name ?? 'Pelatih Kepala')
        .replace(/\{player\}/g, context.featuredPlayerName)
        .replace(/\{youth\}/g, context.youngPlayerName ?? 'Talenta Muda')
        .replace(/\{score\}/g, scoreText)
        .replace(/\{rank\}/g, String(context.leagueRank)),
      userGoals: context.userGoals,
      opponentGoals: context.opponentGoals,
    });

  return chosen.map((tpl, idx) => ({
    id: `PRESS_W${context.calendarWeek}_${tpl.id}_${idx}`,
    templateId: tpl.id,
    journalistOutlet: tpl.journalistOutlet,
    topicTag: tpl.topicTag,
    renderedQuestion: fillCopy(tpl.question),
    options: tpl.options.map((opt) => ({
      ...opt,
      label: fillCopy(opt.label),
    })),
  }));
}

/**
 * 3. MENERAPKAN EFEK JAWABAN KONFERENSI PERS DI BALIK LAYAR
 */
export function applyPressConferenceAnswerSilently(params: {
  club: ClubEntity;
  question: ActivePressConferenceQuestion;
  optionId: 'A' | 'B' | 'C';
}): {
  updatedClub: ClubEntity;
  rivalryHeatDelta: number;
} {
  const { club, question, optionId } = params;
  const chosen = question.options.find((o) => o.id === optionId);
  if (!chosen) {
    return { updatedClub: club, rivalryHeatDelta: 0 };
  }

  const eff = chosen.silentEffect;
  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    if (!eff.targetPlayerStaminaDelta) return p;
    return {
      ...p,
      stamina: clamp(
        Math.round(p.stamina + eff.targetPlayerStaminaDelta),
        20,
        100
      ),
    };
  };

  const baseBoardTrust =
    club.atmosphere?.boardTrust ?? club.atmosphere?.boardConfidence ?? 70;
  const nextBoardTrust = clamp(
    Math.round(baseBoardTrust + (eff.boardTrustDelta ?? 0)),
    10,
    100
  );

  return {
    updatedClub: {
      ...club,
      atmosphere: {
        ...club.atmosphere,
        squadMorale: clamp(
          Math.round(
            (club.atmosphere?.squadMorale ?? 70) + (eff.moraleDelta ?? 0)
          ),
          10,
          100
        ),
        boardConfidence: nextBoardTrust,
        boardTrust: nextBoardTrust,
        supporterMood: clamp(
          Math.round(
            (club.atmosphere?.supporterMood ?? 70) +
              (eff.supporterMoodDelta ?? 0)
          ),
          10,
          100
        ),
      },
      roster: club.roster.map(updatePlayer),
      reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(updatePlayer),
    },
    rivalryHeatDelta: eff.rivalryHeatDelta ?? 0,
  };
}
